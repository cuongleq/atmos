#!/usr/bin/env python3
"""
Phase 3: Train and benchmark LightGBM Quantile AI Post-Processing against
ECMWF IFS, ECMWF AIFS (AI), Equal-Weight 7-Model Mean, and Linear EMOS Ridge
using real historical Vietnam WMO station observations (Meteostat Bulk v2)
and +24h Open-Meteo Previous-Runs forecasts.

Enforces strict chronological train/test split with a 7-day purge gap.
Outputs compact evaluation metrics to dist/ai-benchmark.json.
"""

from __future__ import annotations

import argparse
import json
import pickle
import sys
import time
from pathlib import Path
from typing import Any

if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

import lightgbm as lgb
import numpy as np
import pandas as pd
from sklearn.impute import SimpleImputer
from sklearn.linear_model import RidgeCV
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

PHYSICS_MODELS = [
    "ecmwf_ifs025",
    "gfs_global",
    "icon_global",
    "jma_seamless",
    "gem_seamless",
    "meteofrance_seamless",
    "ukmo_seamless",
]
AI_MODEL = "ecmwf_aifs025_single"
ALL_MODELS = PHYSICS_MODELS + [AI_MODEL]

VARIABLES: dict[str, dict[str, Any]] = {
    "temperature_2m": {
        "obs_col": "obs_temp",
        "prefix": "temp",
        "label": "Nhiệt độ 2 m",
        "unit": "°C",
        "digits": 2,
        "clip": (None, None),
        "log1p": False,
    },
    "relative_humidity_2m": {
        "obs_col": "obs_rhum",
        "prefix": "rhum",
        "label": "Độ ẩm 2 m",
        "unit": "%",
        "digits": 1,
        "clip": (0.0, 100.0),
        "log1p": False,
    },
    "wind_speed_10m": {
        "obs_col": "obs_wspd",
        "prefix": "wspd",
        "label": "Gió 10 m",
        "unit": "km/h",
        "digits": 2,
        "clip": (0.0, None),
        "log1p": False,
    },
    "precipitation": {
        "obs_col": "obs_prcp",
        "prefix": "prcp",
        "label": "Lượng mưa",
        "unit": "mm/giờ",
        "digits": 2,
        "clip": (0.0, None),
        "log1p": True,
    },
}

DEFAULT_SPLIT = {
    "train_end": "2025-12-25",
    "purge_days": 7,
    "test_start": "2026-01-02",
    "test_end": "2026-02-25",
}


def clip_bounds(arr: np.ndarray, bounds: tuple[float | None, float | None]) -> np.ndarray:
    lo, hi = bounds
    out = arr.copy()
    if lo is not None:
        out = np.maximum(out, lo)
    if hi is not None:
        out = np.minimum(out, hi)
    return out


def point_metrics(y_true: np.ndarray, y_pred: np.ndarray) -> dict[str, Any]:
    mask = np.isfinite(y_true) & np.isfinite(y_pred)
    n = int(mask.sum())
    if n < 10:
        return {"n": n, "rmse": None, "mae": None, "bias": None}
    err = y_pred[mask] - y_true[mask]
    return {
        "n": n,
        "rmse": round(float(np.sqrt(np.mean(err ** 2))), 4),
        "mae": round(float(np.mean(np.abs(err))), 4),
        "bias": round(float(np.mean(err)), 4),
    }


def pinball_loss(y_true: np.ndarray, q_pred: np.ndarray, alpha: float) -> float:
    diff = y_true - q_pred
    return float(np.mean(np.maximum(alpha * diff, (alpha - 1.0) * diff)))


def build_features(df: pd.DataFrame, prefix: str) -> tuple[pd.DataFrame, list[str], pd.Series]:
    """Construct purely causal forecast + harmonic feature matrix."""
    d = df.sort_values("time_utc").reset_index(drop=True)
    feat = pd.DataFrame(index=d.index)

    phys_cols = [f"{prefix}_{m}" for m in PHYSICS_MODELS if f"{prefix}_{m}" in d.columns]
    for col in phys_cols:
        feat[col] = pd.to_numeric(d[col], errors="coerce")

    phys_mat = feat[phys_cols]
    phys_mean = phys_mat.mean(axis=1, skipna=True)
    feat["phys_mean"] = phys_mean
    feat["phys_median"] = phys_mat.median(axis=1, skipna=True)
    feat["phys_std"] = phys_mat.std(axis=1, skipna=True).fillna(0.0)
    feat["phys_min"] = phys_mat.min(axis=1, skipna=True)
    feat["phys_max"] = phys_mat.max(axis=1, skipna=True)
    feat["phys_iqr"] = phys_mat.quantile(0.75, axis=1) - phys_mat.quantile(0.25, axis=1)

    aifs_col = f"{prefix}_{AI_MODEL}"
    if aifs_col in d.columns:
        feat["aifs_val"] = pd.to_numeric(d[aifs_col], errors="coerce")
        feat["aifs_minus_phys"] = feat["aifs_val"] - phys_mean
        all8_mat = pd.concat([phys_mat, feat[["aifs_val"]]], axis=1)
    else:
        feat["aifs_val"] = np.nan
        feat["aifs_minus_phys"] = np.nan
        all8_mat = phys_mat

    feat["all8_mean"] = all8_mat.mean(axis=1, skipna=True)
    feat["all8_std"] = all8_mat.std(axis=1, skipna=True).fillna(0.0)

    # Cross-variable forecast means across available models
    for cv in ["temp", "rhum", "wspd", "pres", "cloud", "prcp"]:
        c_cols = [f"{cv}_{m}" for m in ALL_MODELS if f"{cv}_{m}" in d.columns]
        if c_cols:
            feat[f"x_{cv}"] = d[c_cols].apply(pd.to_numeric, errors="coerce").mean(axis=1, skipna=True)
        else:
            feat[f"x_{cv}"] = np.nan

    feat["x_rh_temp"] = feat["x_rhum"] * feat["x_temp"] / 100.0

    # Purely forecast-side temporal tendencies within the aligned forecast timeline
    feat["phys_diff_m3h"] = phys_mean - phys_mean.shift(3)
    feat["phys_diff_p3h"] = phys_mean.shift(-3) - phys_mean
    feat["phys_roll6h_delta"] = phys_mean.rolling(6, min_periods=1).mean() - phys_mean

    # Diurnal and seasonal cyclical features (UTC)
    dt = pd.to_datetime(d["time_utc"], format="%Y-%m-%dT%H:%M", errors="coerce")
    hour = dt.dt.hour.fillna(0).to_numpy(dtype=float)
    doy = dt.dt.dayofyear.fillna(1).to_numpy(dtype=float)
    feat["sin_h"] = np.sin(2.0 * np.pi * hour / 24.0)
    feat["cos_h"] = np.cos(2.0 * np.pi * hour / 24.0)
    feat["sin_2h"] = np.sin(4.0 * np.pi * hour / 24.0)
    feat["cos_2h"] = np.cos(4.0 * np.pi * hour / 24.0)
    feat["sin_doy"] = np.sin(2.0 * np.pi * doy / 365.25)
    feat["cos_doy"] = np.cos(2.0 * np.pi * doy / 365.25)

    return feat, phys_cols, phys_mean


def train_lgbm_model(
    X_fit: pd.DataFrame,
    y_fit: np.ndarray,
    X_val: pd.DataFrame,
    y_val: np.ndarray,
    objective: str = "regression",
    alpha: float | None = None,
) -> lgb.LGBMRegressor:
    params: dict[str, Any] = {
        "objective": objective,
        "n_estimators": 500,
        "learning_rate": 0.04,
        "num_leaves": 31,
        "min_child_samples": 40,
        "subsample": 0.8,
        "subsample_freq": 1,
        "colsample_bytree": 0.8,
        "reg_alpha": 1.0,
        "reg_lambda": 5.0,
        "random_state": 42,
        "n_jobs": 4,
        "verbose": -1,
    }
    if alpha is not None:
        params["alpha"] = alpha
    model = lgb.LGBMRegressor(**params)
    model.fit(
        X_fit,
        y_fit,
        eval_set=[(X_val, y_val)],
        callbacks=[lgb.early_stopping(40, verbose=False)],
    )
    return model


def eval_station_variable(
    sid: str,
    station_name: str,
    df: pd.DataFrame,
    var_name: str,
    spec: dict[str, Any],
    split: dict[str, Any],
    model_dir: Path,
) -> dict[str, Any] | None:
    obs_col = spec["obs_col"]
    prefix = spec["prefix"]
    if obs_col not in df.columns:
        return None

    feat, phys_cols, phys_mean = build_features(df, prefix)
    if len(phys_cols) < 2:
        return None

    dates = df.sort_values("time_utc")["time_utc"].str.slice(0, 10).reset_index(drop=True)
    y_raw = pd.to_numeric(df.sort_values("time_utc")[obs_col], errors="coerce").reset_index(drop=True)
    phys_valid_cnt = feat[phys_cols].notna().sum(axis=1)
    usable = y_raw.notna() & (phys_valid_cnt >= 2)

    train_mask = usable & (dates <= split["train_end"])
    test_mask = usable & (dates >= split["test_start"]) & (dates <= split["test_end"])

    n_train = int(train_mask.sum())
    n_test = int(test_mask.sum())
    if n_train < 400 or n_test < 200:
        return None

    y_test = y_raw[test_mask].to_numpy(dtype=float)
    if spec["log1p"]:
        wet_test = int((y_test >= 0.5).sum())
        wet_train = int((y_raw[train_mask] >= 0.5).sum())
        if wet_test < 8 or wet_train < 15:
            return None

    # Chronological early-stopping validation inside train window ONLY (last 15% of train rows)
    train_idx = np.where(train_mask.to_numpy())[0]
    cut = max(200, int(len(train_idx) * 0.85))
    fit_idx = train_idx[:cut]
    val_idx = train_idx[cut:]
    if len(val_idx) < 80:
        cut = max(150, int(len(train_idx) * 0.8))
        fit_idx = train_idx[:cut]
        val_idx = train_idx[cut:]

    X_train = feat.iloc[train_idx]
    X_fit = feat.iloc[fit_idx]
    X_val = feat.iloc[val_idx]
    X_test = feat[test_mask]

    y_train_raw = y_raw.iloc[train_idx].to_numpy(dtype=float)
    y_fit_raw = y_raw.iloc[fit_idx].to_numpy(dtype=float)
    y_val_raw = y_raw.iloc[val_idx].to_numpy(dtype=float)

    use_log = bool(spec["log1p"])
    y_train_t = np.log1p(np.maximum(0.0, y_train_raw)) if use_log else y_train_raw
    y_fit_t = np.log1p(np.maximum(0.0, y_fit_raw)) if use_log else y_fit_raw
    y_val_t = np.log1p(np.maximum(0.0, y_val_raw)) if use_log else y_val_raw

    inv = (lambda a: np.expm1(np.maximum(0.0, a))) if use_log else (lambda a: a)

    # 1. Baseline: single top physics model (ecmwf_ifs025)
    ifs_col = f"{prefix}_ecmwf_ifs025"
    pred_ifs = X_test[ifs_col].to_numpy(dtype=float) if ifs_col in X_test else np.full(n_test, np.nan)

    # 2. Baseline: standalone ECMWF AIFS 0.25° (AI)
    pred_aifs = X_test["aifs_val"].to_numpy(dtype=float)

    # 3. Baseline: Equal-weight 7 physics models
    pred_equal = phys_mean[test_mask].to_numpy(dtype=float)

    # 4. Baseline: Linear EMOS Ridge on physics models + cyclical features
    emos_cols = phys_cols + ["sin_h", "cos_h", "sin_2h", "cos_2h", "sin_doy", "cos_doy"]
    if use_log:
        X_emos_train = feat.iloc[train_idx][emos_cols].copy()
        X_emos_test = X_test[emos_cols].copy()
        for c in phys_cols:
            X_emos_train[c] = np.log1p(np.maximum(0.0, X_emos_train[c]))
            X_emos_test[c] = np.log1p(np.maximum(0.0, X_emos_test[c]))
    else:
        X_emos_train = feat.iloc[train_idx][emos_cols]
        X_emos_test = X_test[emos_cols]

    emos_pipe = make_pipeline(
        SimpleImputer(strategy="median"),
        StandardScaler(),
        RidgeCV(alphas=[0.1, 1.0, 10.0, 100.0]),
    )
    emos_pipe.fit(X_emos_train, y_train_t)
    pred_emos = clip_bounds(inv(emos_pipe.predict(X_emos_test)), spec["clip"])

    # 5. AI LightGBM Post-Processing (mean + quantile p10/p50/p90)
    lgb_mean = train_lgbm_model(X_fit, y_fit_t, X_val, y_val_t, objective="regression")
    lgb_p10 = train_lgbm_model(X_fit, y_fit_t, X_val, y_val_t, objective="quantile", alpha=0.10)
    lgb_p50 = train_lgbm_model(X_fit, y_fit_t, X_val, y_val_t, objective="quantile", alpha=0.50)
    lgb_p90 = train_lgbm_model(X_fit, y_fit_t, X_val, y_val_t, objective="quantile", alpha=0.90)

    pred_ai = clip_bounds(inv(lgb_mean.predict(X_test)), spec["clip"])
    q10_raw = inv(lgb_p10.predict(X_test))
    q50_raw = inv(lgb_p50.predict(X_test))
    q90_raw = inv(lgb_p90.predict(X_test))
    q_stack = np.sort(np.vstack([q10_raw, q50_raw, q90_raw]), axis=0)
    q10 = clip_bounds(q_stack[0], spec["clip"])
    q50 = clip_bounds(q_stack[1], spec["clip"])
    q90 = clip_bounds(q_stack[2], spec["clip"])

    m_ifs = point_metrics(y_test, pred_ifs)
    m_aifs = point_metrics(y_test, pred_aifs)
    m_equal = point_metrics(y_test, pred_equal)
    m_emos = point_metrics(y_test, pred_emos)
    m_ai = point_metrics(y_test, pred_ai)

    cov80 = float(np.mean((y_test >= q10) & (y_test <= q90)) * 100.0)
    pb_mean = float(
        (pinball_loss(y_test, q10, 0.10) + pinball_loss(y_test, q50, 0.50) + pinball_loss(y_test, q90, 0.90)) / 3.0
    )

    skill_vs_eq = (
        round((1.0 - m_ai["rmse"] / m_equal["rmse"]) * 100.0, 2)
        if m_ai["rmse"] and m_equal["rmse"]
        else None
    )
    skill_vs_emos = (
        round((1.0 - m_ai["rmse"] / m_emos["rmse"]) * 100.0, 2)
        if m_ai["rmse"] and m_emos["rmse"]
        else None
    )
    skill_aifs_vs_ifs = (
        round((1.0 - m_aifs["rmse"] / m_ifs["rmse"]) * 100.0, 2)
        if m_aifs["rmse"] and m_ifs["rmse"]
        else None
    )

    # Top feature importances from LightGBM
    imps = lgb_mean.feature_importances_
    tot_imp = max(1, int(np.sum(imps)))
    top_idx = np.argsort(imps)[::-1][:5]
    top_features = [
        {"name": str(feat.columns[i]), "sharePct": round(float(imps[i]) * 100.0 / tot_imp, 1)}
        for i in top_idx
        if imps[i] > 0
    ]

    extra: dict[str, Any] = {}
    if use_log:
        y_bin_fit = (y_fit_raw >= 0.5).astype(int)
        y_bin_val = (y_val_raw >= 0.5).astype(int)
        y_bin_test = (y_test >= 0.5).astype(int)
        if len(np.unique(y_bin_fit)) == 2 and len(np.unique(y_bin_val)) == 2:
            clf = lgb.LGBMClassifier(
                n_estimators=400,
                learning_rate=0.04,
                num_leaves=23,
                min_child_samples=30,
                subsample=0.8,
                colsample_bytree=0.8,
                random_state=42,
                n_jobs=4,
                verbose=-1,
            )
            clf.fit(
                X_fit,
                y_bin_fit,
                eval_set=[(X_val, y_bin_val)],
                callbacks=[lgb.early_stopping(35, verbose=False)],
            )
            p_val = clf.predict_proba(X_val)[:, 1]
            p_test = clf.predict_proba(X_test)[:, 1]
            brier = float(np.mean((p_test - y_bin_test) ** 2))
            clim = float(np.mean(y_bin_test))
            brier_clim = max(1e-9, clim * (1.0 - clim))
            bss = float(1.0 - brier / brier_clim)
            # Optimal CSI probability threshold tuned strictly on val set
            best_th, best_val_csi = 0.35, -1.0
            for th in np.linspace(0.15, 0.65, 11):
                hits = int(((p_val >= th) & (y_bin_val == 1)).sum())
                fa = int(((p_val >= th) & (y_bin_val == 0)).sum())
                miss = int(((p_val < th) & (y_bin_val == 1)).sum())
                csi_v = hits / max(1, hits + fa + miss)
                if csi_v > best_val_csi:
                    best_val_csi, best_th = csi_v, float(th)
            hits = int(((p_test >= best_th) & (y_bin_test == 1)).sum())
            fa = int(((p_test >= best_th) & (y_bin_test == 0)).sum())
            miss = int(((p_test < best_th) & (y_bin_test == 1)).sum())
            csi_test = hits / max(1, hits + fa + miss)
            extra["rainEvents"] = {
                "thresholdMmH": 0.5,
                "wetTestHours": int(y_bin_test.sum()),
                "brier": round(brier, 4),
                "bss": round(bss, 3),
                "csi": round(csi_test, 3),
                "tunedProbThreshold": round(best_th, 2),
            }

    # Persist trained bundle locally (under git-ignored raw/ai_models)
    model_dir.mkdir(parents=True, exist_ok=True)
    with open(model_dir / f"{sid}_{var_name}.pkl", "wb") as fh:
        pickle.dump(
            {
                "station": sid,
                "variable": var_name,
                "features": list(feat.columns),
                "mean": lgb_mean,
                "p10": lgb_p10,
                "p50": lgb_p50,
                "p90": lgb_p90,
            },
            fh,
        )

    return {
        "stationId": sid,
        "stationName": station_name,
        "variable": var_name,
        "label": spec["label"],
        "unit": spec["unit"],
        "nTrain": n_train,
        "nTest": n_test,
        "methods": {
            "ecmwf_ifs": m_ifs,
            "ecmwf_aifs": m_aifs,
            "equal_weight": m_equal,
            "emos_ridge": m_emos,
            "ai_lgbm": m_ai,
        },
        "skillAiVsEqualPct": skill_vs_eq,
        "skillAiVsEmosPct": skill_vs_emos,
        "skillAifsVsIfsPct": skill_aifs_vs_ifs,
        "coverage80Pct": round(cov80, 1),
        "pinballLoss": round(pb_mean, 4),
        "topFeatures": top_features,
        **extra,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Train & evaluate LightGBM AI weather post-processing")
    parser.add_argument("--data-dir", default="raw/ground_history", help="Aligned station CSV directory")
    parser.add_argument("--model-dir", default="raw/ai_models", help="Output dir for trained pickle bundles")
    parser.add_argument("--out", default="dist/ai-benchmark.json", help="Compact benchmark JSON output path")
    args = parser.parse_args()

    data_dir = Path(args.data_dir)
    model_dir = Path(args.model_dir)
    out_path = Path(args.out)

    manifest_path = data_dir / "manifest.json"
    station_names: dict[str, str] = {}
    if manifest_path.exists():
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        for sid, info in manifest.get("stations", {}).items():
            station_names[sid] = info.get("name", sid)

    csv_files = sorted(data_dir.glob("*_aligned.csv"))
    if not csv_files:
        raise SystemExit(f"No *_aligned.csv found in {data_dir}. Run ai/collect_ground_history.py first.")

    results: list[dict[str, Any]] = []
    for csv_path in csv_files:
        sid = csv_path.stem.replace("_aligned", "")
        sname = station_names.get(sid, sid)
        df = pd.read_csv(csv_path)
        print(f"\n=== Training & evaluating AI models for {sid} ({sname}, {len(df)} rows) ===")
        for var_name, spec in VARIABLES.items():
            res = eval_station_variable(sid, sname, df, var_name, spec, DEFAULT_SPLIT, model_dir)
            if res is None:
                print(f"  - {var_name}: skipped (insufficient valid obs or wet hours)")
                continue
            results.append(res)
            m = res["methods"]
            print(
                f"  - {var_name:22s} | nTest={res['nTest']:4d} | "
                f"IFS={m['ecmwf_ifs']['rmse']:.3f}  AIFS={m['ecmwf_aifs']['rmse']:.3f}  "
                f"TB7={m['equal_weight']['rmse']:.3f}  EMOS={m['emos_ridge']['rmse']:.3f}  "
                f"AI-LGBM={m['ai_lgbm']['rmse']:.3f} ({res['skillAiVsEqualPct']:+.1f}% vs TB7, cov80={res['coverage80Pct']}%)"
            )

    if not results:
        raise SystemExit("No station/variable benchmarks succeeded.")

    n_eval = len(results)
    better_eq = sum(1 for r in results if (r["skillAiVsEqualPct"] or 0) > 0)
    better_emos = sum(1 for r in results if (r["skillAiVsEmosPct"] or 0) > 0)
    aifs_wins_ifs = sum(1 for r in results if (r["skillAifsVsIfsPct"] or 0) > 0)
    mean_skill_eq = round(float(np.mean([r["skillAiVsEqualPct"] for r in results if r["skillAiVsEqualPct"] is not None])), 2)
    mean_skill_emos = round(float(np.mean([r["skillAiVsEmosPct"] for r in results if r["skillAiVsEmosPct"] is not None])), 2)
    mean_cov80 = round(float(np.mean([r["coverage80Pct"] for r in results])), 1)
    total_test_hours = sum(int(r["nTest"]) for r in results)

    report = {
        "stub": False,
        "generatedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "groundTruthSource": "Quan trắc trạm khí tượng WMO theo giờ (Meteostat Bulk v2)",
        "forecastSource": "Open-Meteo Previous-Runs (+24h lead · 7 mô hình vật lý + ECMWF AIFS 0.25°)",
        "aiModel": "LightGBM Gradient Boosting + Quantile (p10/p50/p90) + ECMWF AIFS feature",
        "split": DEFAULT_SPLIT,
        "headline": {
            "stations": len({r["stationId"] for r in results}),
            "evaluated": n_eval,
            "totalTestHours": total_test_hours,
            "aiBetterThanEqualWeight": better_eq,
            "aiBetterThanEmos": better_emos,
            "aifsBetterThanIfs": aifs_wins_ifs,
            "meanSkillAiVsEqualPct": mean_skill_eq,
            "meanSkillAiVsEmosPct": mean_skill_emos,
            "meanCoverage80Pct": mean_cov80,
        },
        "results": results,
    }

    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\nBenchmark summary written to {out_path}")
    print(json.dumps(report["headline"], ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
