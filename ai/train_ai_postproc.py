#!/usr/bin/env python3
"""
Phase 3 + 4A/4B: Train and benchmark Hybrid Residual AI (EMOS 8-Model Ridge +
LightGBM Residual + Split-Conformal CQR 10-90% Intervals) on 12 months of
real Vietnam WMO station observations (Meteostat Bulk v2) across 8 stations.

Exports:
  - dist/ai-benchmark.json : Honest chronological out-of-sample benchmark
  - dist/ai-models.json    : Compact browser-executable linear + tree bundles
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
from sklearn.linear_model import RidgeCV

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

MODEL_FEAT_NAMES = [f"m_{m}" for m in PHYSICS_MODELS] + ["aifs_val"]
LINEAR_COLS = MODEL_FEAT_NAMES + ["sin_h", "cos_h", "sin_2h", "cos_2h"]

# Canonical 28 causal features mirrored 1:1 in browser TypeScript inference
FEATURE_NAMES = (
    MODEL_FEAT_NAMES
    + [
        "phys_mean",
        "phys_median",
        "phys_std",
        "phys_min",
        "phys_max",
        "aifs_minus_phys",
        "all8_mean",
        "all8_std",
        "x_temp",
        "x_rhum",
        "x_wspd",
        "x_pres",
        "x_cloud",
        "x_prcp",
        "phys_diff_m3h",
        "phys_diff_p3h",
        "sin_h",
        "cos_h",
        "sin_2h",
        "cos_2h",
    ]
)

VARIABLES: dict[str, dict[str, Any]] = {
    "temperature_2m": {
        "obs_col": "obs_temp",
        "prefix": "temp",
        "label": "Nhiệt độ 2 m",
        "unit": "°C",
        "transform": "identity",
        "clip": (None, None),
    },
    "relative_humidity_2m": {
        "obs_col": "obs_rhum",
        "prefix": "rhum",
        "label": "Độ ẩm 2 m",
        "unit": "%",
        "transform": "identity",
        "clip": (0.0, 100.0),
    },
    "wind_speed_10m": {
        "obs_col": "obs_wspd",
        "prefix": "wspd",
        "label": "Gió 10 m",
        "unit": "km/h",
        "transform": "identity",
        "clip": (0.0, None),
    },
    "precipitation": {
        "obs_col": "obs_prcp",
        "prefix": "prcp",
        "label": "Lượng mưa",
        "unit": "mm/giờ",
        "transform": "log1p",
        "clip": (0.0, None),
    },
}

DEFAULT_SPLIT = {
    "train_end": "2025-11-30",
    "purge_days": 7,
    "test_start": "2025-12-08",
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


def build_features(df: pd.DataFrame, prefix: str) -> tuple[pd.DataFrame, pd.Series]:
    """Build exact canonical 28-feature matrix in FEATURE_NAMES order."""
    d = df.sort_values("time_utc").reset_index(drop=True)
    feat = pd.DataFrame(index=d.index)

    phys_cols = []
    for m in PHYSICS_MODELS:
        src = f"{prefix}_{m}"
        dst = f"m_{m}"
        feat[dst] = pd.to_numeric(d[src], errors="coerce") if src in d.columns else np.nan
        phys_cols.append(dst)

    aifs_src = f"{prefix}_{AI_MODEL}"
    feat["aifs_val"] = pd.to_numeric(d[aifs_src], errors="coerce") if aifs_src in d.columns else np.nan

    phys_mat = feat[phys_cols]
    phys_mean = phys_mat.mean(axis=1, skipna=True)
    feat["phys_mean"] = phys_mean
    feat["phys_median"] = phys_mat.median(axis=1, skipna=True)
    feat["phys_std"] = phys_mat.std(axis=1, skipna=True).fillna(0.0)
    feat["phys_min"] = phys_mat.min(axis=1, skipna=True)
    feat["phys_max"] = phys_mat.max(axis=1, skipna=True)
    feat["aifs_minus_phys"] = feat["aifs_val"] - phys_mean

    all8_mat = feat[MODEL_FEAT_NAMES]
    feat["all8_mean"] = all8_mat.mean(axis=1, skipna=True)
    feat["all8_std"] = all8_mat.std(axis=1, skipna=True).fillna(0.0)

    for cv in ["temp", "rhum", "wspd", "pres", "cloud", "prcp"]:
        c_cols = [f"{cv}_{m}" for m in ALL_MODELS if f"{cv}_{m}" in d.columns]
        if c_cols:
            feat[f"x_{cv}"] = d[c_cols].apply(pd.to_numeric, errors="coerce").mean(axis=1, skipna=True)
        else:
            feat[f"x_{cv}"] = np.nan

    feat["phys_diff_m3h"] = phys_mean - phys_mean.shift(3)
    feat["phys_diff_p3h"] = phys_mean.shift(-3) - phys_mean

    dt = pd.to_datetime(d["time_utc"], format="%Y-%m-%dT%H:%M", errors="coerce")
    hour = dt.dt.hour.fillna(0).to_numpy(dtype=float)
    feat["sin_h"] = np.sin(2.0 * np.pi * hour / 24.0)
    feat["cos_h"] = np.cos(2.0 * np.pi * hour / 24.0)
    feat["sin_2h"] = np.sin(4.0 * np.pi * hour / 24.0)
    feat["cos_2h"] = np.cos(4.0 * np.pi * hour / 24.0)

    return feat[FEATURE_NAMES], phys_mean


def fit_linear_base(X_df: pd.DataFrame, y_t: np.ndarray, cols: list[str], use_log_models: bool) -> dict[str, Any]:
    """Fit manual impute + z-score + RidgeCV linear model with exact exportable params."""
    impute: list[float] = []
    cols_arr: list[np.ndarray] = []
    for c in cols:
        arr = X_df[c].to_numpy(dtype=float)
        if use_log_models and (c.startswith("m_") or c == "aifs_val"):
            valid_mask = np.isfinite(arr)
            arr_t = np.where(valid_mask, np.log1p(np.maximum(0.0, arr)), np.nan)
        else:
            arr_t = arr
        finite = arr_t[np.isfinite(arr_t)]
        med = float(np.median(finite)) if finite.size > 0 else 0.0
        impute.append(med)
        cols_arr.append(np.where(np.isfinite(arr_t), arr_t, med))

    X_imp = np.column_stack(cols_arr)
    means = X_imp.mean(axis=0)
    stds = X_imp.std(axis=0)
    stds = np.where(stds < 1e-8, 1.0, stds)
    X_std = (X_imp - means) / stds

    ridge = RidgeCV(alphas=[0.5, 2.0, 10.0, 50.0, 200.0])
    ridge.fit(X_std, y_t)

    return {
        "cols": cols,
        "logModels": bool(use_log_models),
        "impute": [round(float(v), 6) for v in impute],
        "means": [round(float(v), 6) for v in means],
        "stds": [round(float(v), 6) for v in stds],
        "weights": [round(float(v), 6) for v in ridge.coef_],
        "intercept": round(float(ridge.intercept_), 6),
    }


def predict_linear_base(base: dict[str, Any], X_df: pd.DataFrame) -> np.ndarray:
    cols = base["cols"]
    use_log = bool(base["logModels"])
    impute = base["impute"]
    means = base["means"]
    stds = base["stds"]
    weights = base["weights"]
    out = np.full(len(X_df), float(base["intercept"]), dtype=float)
    for j, c in enumerate(cols):
        arr = X_df[c].to_numpy(dtype=float)
        if use_log and (c.startswith("m_") or c == "aifs_val"):
            arr = np.where(np.isfinite(arr), np.log1p(np.maximum(0.0, arr)), impute[j])
        else:
            arr = np.where(np.isfinite(arr), arr, impute[j])
        out += weights[j] * ((arr - means[j]) / stds[j])
    return out


def flatten_lgbm_tree(node: dict[str, Any]) -> list[list[Any]]:
    """Serialize LightGBM tree_structure into compact flat nodes for zero-dependency evaluation."""
    nodes: list[list[Any]] = []

    def walk(cur: dict[str, Any]) -> int:
        idx = len(nodes)
        if "leaf_value" in cur:
            nodes.append([round(float(cur["leaf_value"]), 6)])
            return idx
        # Reserve slot for internal node: [featIdx, threshold, leftIdx, rightIdx, defaultLeft]
        nodes.append([])
        left_idx = walk(cur["left_child"])
        right_idx = walk(cur["right_child"])
        nodes[idx] = [
            int(cur["split_feature"]),
            float(cur["threshold"]),
            left_idx,
            right_idx,
            1 if cur.get("default_left", True) else 0,
        ]
        return idx

    walk(node)
    return nodes


def eval_compact_tree(nodes: list[list[Any]], row: np.ndarray) -> float:
    idx = 0
    while True:
        cur = nodes[idx]
        if len(cur) == 1:
            return float(cur[0])
        f_idx, thresh, l_idx, r_idx, def_left = cur
        val = row[f_idx]
        if not np.isfinite(val):
            idx = l_idx if def_left else r_idx
        elif val <= thresh:
            idx = l_idx
        else:
            idx = r_idx


def eval_serialized_bundle(bundle: dict[str, Any], X_df: pd.DataFrame) -> np.ndarray:
    y_base = predict_linear_base(bundle["linearBase"], X_df)
    w_res = float(bundle["wRes"])
    trees = bundle["trees"]
    if not trees or w_res <= 0.0:
        return y_base
    X_mat = X_df[FEATURE_NAMES].to_numpy(dtype=float)
    res = np.zeros(len(X_mat), dtype=float)
    for i in range(len(X_mat)):
        row = X_mat[i]
        s = 0.0
        for tree in trees:
            s += eval_compact_tree(tree, row)
        res[i] = s
    return y_base + w_res * res


def train_and_evaluate_bundle(
    X_feat: pd.DataFrame,
    y_raw: np.ndarray,
    fit_idx: np.ndarray,
    val_idx: np.ndarray,
    test_idx: np.ndarray | None,
    spec: dict[str, Any],
    tag: str,
) -> tuple[dict[str, Any], dict[str, Any] | None]:
    """Train EMOS-8M Ridge + Residual LightGBM + Split-Conformal CQR and verify test scores."""
    use_log = spec["transform"] == "log1p"
    inv = (lambda a: np.expm1(np.maximum(0.0, a))) if use_log else (lambda a: a)

    y_fit_t = np.log1p(np.maximum(0.0, y_raw[fit_idx])) if use_log else y_raw[fit_idx]
    y_val_t = np.log1p(np.maximum(0.0, y_raw[val_idx])) if use_log else y_raw[val_idx]

    X_fit = X_feat.iloc[fit_idx]
    X_val = X_feat.iloc[val_idx]

    # 1. Fit 8-model Ridge linear backbone strictly on fit_idx
    linear_base = fit_linear_base(X_fit, y_fit_t, LINEAR_COLS, use_log)
    y_base_fit = predict_linear_base(linear_base, X_fit)
    y_base_val = predict_linear_base(linear_base, X_val)

    # 2. Fit shallow regularized LightGBM on linear residuals (early stopped on val_idx)
    res_fit = y_fit_t - y_base_fit
    res_val = y_val_t - y_base_val
    lgb_res = lgb.LGBMRegressor(
        objective="regression",
        max_depth=4,
        num_leaves=12,
        n_estimators=55,
        learning_rate=0.05,
        min_child_samples=60,
        subsample=0.8,
        subsample_freq=1,
        colsample_bytree=0.8,
        reg_alpha=2.0,
        reg_lambda=15.0,
        random_state=42,
        n_jobs=4,
        verbose=-1,
    )
    lgb_res.fit(
        X_fit,
        res_fit,
        eval_set=[(X_val, res_val)],
        callbacks=[lgb.early_stopping(15, verbose=False)],
    )

    pred_res_val = lgb_res.predict(X_val)

    # 3. Validation-tuned shrinkage w_res in transformed/raw evaluation space
    best_w, best_val_rmse = 0.0, float("inf")
    y_val_raw = y_raw[val_idx]
    for w in [0.0, 0.2, 0.4, 0.6, 0.8, 1.0]:
        cand_raw = clip_bounds(inv(y_base_val + w * pred_res_val), spec["clip"])
        rmse_v = float(np.sqrt(np.mean((cand_raw - y_val_raw) ** 2)))
        if rmse_v < best_val_rmse:
            best_val_rmse, best_w = rmse_v, float(w)

    # Re-fit final 8-model Ridge on full train (fit + val) if we didn't need separate val;
    # KEEP linear_base & lgb_res calibrated against val_idx so Conformal CQR scores remain strictly out-of-sample on val_idx!
    y_hat_val_t = y_base_val + best_w * pred_res_val

    # 4. Split-Conformal Quantile Calibration (finite-sample 80% target interval)
    if use_log:
        val_spread = np.log1p(np.maximum(0.0, X_val["all8_std"].to_numpy(dtype=float)))
    else:
        val_spread = X_val["all8_std"].to_numpy(dtype=float)
    s_floor = max(0.15 if not use_log else 0.08, float(np.median(val_spread)))
    s_val = np.maximum(val_spread, s_floor)
    z_scores = np.sort((y_val_t - y_hat_val_t) / s_val)
    n_val = len(z_scores)
    k_lo = max(0, min(n_val - 1, int(np.floor(0.10 * (n_val + 1))) - 1))
    k_hi = max(0, min(n_val - 1, int(np.ceil(0.90 * (n_val + 1))) - 1))
    z_lo = float(z_scores[k_lo])
    z_hi = float(z_scores[k_hi])
    if z_hi < z_lo:
        z_lo, z_hi = z_hi, z_lo

    trees: list[list[list[Any]]] = []
    if best_w > 0.0:
        dumped = lgb_res.booster_.dump_model(num_iteration=lgb_res.best_iteration_ or None)
        trees = [flatten_lgbm_tree(t["tree_structure"]) for t in dumped.get("tree_info", [])]

    bundle = {
        "transform": spec["transform"],
        "clipLo": spec["clip"][0],
        "clipHi": spec["clip"][1],
        "linearBase": linear_base,
        "wRes": round(best_w, 2),
        "trees": trees,
        "conformal": {
            "sFloor": round(s_floor, 5),
            "zLo": round(z_lo, 5),
            "zHi": round(z_hi, 5),
            "nCal": n_val,
        },
    }

    # Fidelity verification between sklearn+LightGBM and flat JSON bundle
    check_df = X_val.iloc[: min(100, len(X_val))]
    ref_t = predict_linear_base(linear_base, check_df) + best_w * (lgb_res.predict(check_df) if best_w > 0 else 0.0)
    ser_t = eval_serialized_bundle(bundle, check_df)
    max_diff = float(np.max(np.abs(ref_t - ser_t)))
    if max_diff >= 1e-2:
        raise RuntimeError(f"Serialized bundle fidelity mismatch on {tag}: max_diff={max_diff:.5f}")

    if test_idx is None or len(test_idx) < 50:
        return bundle, None

    # 5. Honest Out-of-Sample Evaluation on Test Window
    X_test = X_feat.iloc[test_idx]
    y_test = y_raw[test_idx]
    train_all_idx = np.concatenate([fit_idx, val_idx])
    X_train_all = X_feat.iloc[train_all_idx]
    y_train_all_t = np.log1p(np.maximum(0.0, y_raw[train_all_idx])) if use_log else y_raw[train_all_idx]

    # Baselines on identical test rows
    pred_ifs = X_test["m_ecmwf_ifs025"].to_numpy(dtype=float)
    pred_aifs = X_test["aifs_val"].to_numpy(dtype=float)
    pred_equal = X_test["phys_mean"].to_numpy(dtype=float)

    # Pure 7-model EMOS Ridge fit on full train window (fair benchmark baseline)
    emos7_cols = [f"m_{m}" for m in PHYSICS_MODELS] + ["sin_h", "cos_h", "sin_2h", "cos_2h"]
    emos7 = fit_linear_base(X_train_all, y_train_all_t, emos7_cols, use_log)
    pred_emos = clip_bounds(inv(predict_linear_base(emos7, X_test)), spec["clip"])

    # Serialized AI Hybrid prediction (linearBase + wRes*trees + Conformal interval)
    y_test_t = eval_serialized_bundle(bundle, X_test)
    pred_hybrid = clip_bounds(inv(y_test_t), spec["clip"])
    test_spread = (
        np.log1p(np.maximum(0.0, X_test["all8_std"].to_numpy(dtype=float)))
        if use_log
        else X_test["all8_std"].to_numpy(dtype=float)
    )
    s_test = np.maximum(test_spread, s_floor)
    q10 = clip_bounds(inv(y_test_t + z_lo * s_test), spec["clip"])
    q90 = clip_bounds(inv(y_test_t + z_hi * s_test), spec["clip"])

    m_ifs = point_metrics(y_test, pred_ifs)
    m_aifs = point_metrics(y_test, pred_aifs)
    m_eq = point_metrics(y_test, pred_equal)
    m_emos = point_metrics(y_test, pred_emos)
    m_hyb = point_metrics(y_test, pred_hybrid)

    cov80 = float(np.mean((y_test >= q10) & (y_test <= q90)) * 100.0)
    pb_mean = float(
        (pinball_loss(y_test, q10, 0.10) + pinball_loss(y_test, pred_hybrid, 0.50) + pinball_loss(y_test, q90, 0.90)) / 3.0
    )

    skill_vs_eq = round((1.0 - m_hyb["rmse"] / m_eq["rmse"]) * 100.0, 2) if m_hyb["rmse"] and m_eq["rmse"] else None
    skill_vs_emos = round((1.0 - m_hyb["rmse"] / m_emos["rmse"]) * 100.0, 2) if m_hyb["rmse"] and m_emos["rmse"] else None
    skill_aifs_vs_ifs = round((1.0 - m_aifs["rmse"] / m_ifs["rmse"]) * 100.0, 2) if m_aifs["rmse"] and m_ifs["rmse"] else None

    imps = lgb_res.feature_importances_
    tot_imp = max(1, int(np.sum(imps)))
    top_idx = np.argsort(imps)[::-1][:5]
    top_features = [
        {"name": str(FEATURE_NAMES[i]), "sharePct": round(float(imps[i]) * 100.0 / tot_imp, 1)}
        for i in top_idx
        if imps[i] > 0
    ]

    metrics = {
        "nTrain": int(len(train_all_idx)),
        "nTest": int(len(test_idx)),
        "wRes": best_w,
        "nTrees": len(trees),
        "methods": {
            "ecmwf_ifs": m_ifs,
            "ecmwf_aifs": m_aifs,
            "equal_weight": m_eq,
            "emos_ridge": m_emos,
            "ai_hybrid": m_hyb,
        },
        "skillAiVsEqualPct": skill_vs_eq,
        "skillAiVsEmosPct": skill_vs_emos,
        "skillAifsVsIfsPct": skill_aifs_vs_ifs,
        "coverage80Pct": round(cov80, 1),
        "pinballLoss": round(pb_mean, 4),
        "topFeatures": top_features,
    }
    return bundle, metrics


def main() -> None:
    parser = argparse.ArgumentParser(description="Train & export Hybrid AI post-processing + Conformal CQR")
    parser.add_argument("--data-dir", default="raw/ground_history", help="Aligned CSV folder")
    parser.add_argument("--model-dir", default="raw/ai_models", help="Pickle output folder")
    parser.add_argument("--bench-out", default="dist/ai-benchmark.json", help="Benchmark JSON output")
    parser.add_argument("--models-out", default="dist/ai-models.json", help="Browser inference JSON output")
    args = parser.parse_args()

    data_dir = Path(args.data_dir)
    model_dir = Path(args.model_dir)
    bench_out = Path(args.bench_out)
    models_out = Path(args.models_out)
    model_dir.mkdir(parents=True, exist_ok=True)

    manifest_path = data_dir / "manifest.json"
    station_meta: dict[str, dict[str, Any]] = {}
    if manifest_path.exists():
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        station_meta = manifest.get("stations", {})

    csv_files = sorted(data_dir.glob("*_aligned.csv"))
    if not csv_files:
        raise SystemExit(f"No *_aligned.csv found in {data_dir}. Run ai/collect_ground_history.py first.")

    browser_stations: dict[str, Any] = {}
    pooled_frames: dict[str, list[tuple[pd.DataFrame, np.ndarray, pd.Series]]] = {v: [] for v in VARIABLES}
    results: list[dict[str, Any]] = []

    for csv_path in csv_files:
        sid = csv_path.stem.replace("_aligned", "")
        meta = station_meta.get(sid, {})
        sname = meta.get("name", sid)
        df = pd.read_csv(csv_path).sort_values("time_utc").reset_index(drop=True)
        dates = df["time_utc"].str.slice(0, 10)
        print(f"\n=== Training Hybrid AI for {sid} ({sname}, {len(df)} rows) ===")

        st_models: dict[str, Any] = {}
        for var_name, spec in VARIABLES.items():
            obs_col = spec["obs_col"]
            if obs_col not in df.columns:
                continue
            X_feat, _ = build_features(df, spec["prefix"])
            y_raw = pd.to_numeric(df[obs_col], errors="coerce").to_numpy(dtype=float)
            phys_cols = [f"m_{m}" for m in PHYSICS_MODELS]
            usable = np.isfinite(y_raw) & (X_feat[phys_cols].notna().sum(axis=1).to_numpy() >= 2)

            train_mask = usable & (dates <= DEFAULT_SPLIT["train_end"]).to_numpy()
            test_mask = usable & (dates >= DEFAULT_SPLIT["test_start"]).to_numpy() & (dates <= DEFAULT_SPLIT["test_end"]).to_numpy()

            train_idx = np.where(train_mask)[0]
            test_idx = np.where(test_mask)[0]
            if len(train_idx) < 500 or len(test_idx) < 200:
                print(f"  - {var_name}: skipped (nTrain={len(train_idx)}, nTest={len(test_idx)})")
                continue

            if spec["transform"] == "log1p":
                wet_tr = int((y_raw[train_idx] >= 0.5).sum())
                wet_te = int((y_raw[test_idx] >= 0.5).sum())
                if wet_tr < 20 or wet_te < 10:
                    print(f"  - {var_name}: skipped (insufficient wet hours tr={wet_tr}, te={wet_te})")
                    continue

            # Save train slice for national pooled AI model
            pooled_frames[var_name].append((X_feat.iloc[train_idx], y_raw[train_idx], dates.iloc[train_idx]))

            cut = int(len(train_idx) * 0.80)
            fit_idx, val_idx = train_idx[:cut], train_idx[cut:]
            bundle, metrics = train_and_evaluate_bundle(X_feat, y_raw, fit_idx, val_idx, test_idx, spec, f"{sid}/{var_name}")
            st_models[var_name] = bundle
            assert metrics is not None

            row_res = {
                "stationId": sid,
                "stationName": sname,
                "variable": var_name,
                "label": spec["label"],
                "unit": spec["unit"],
                **metrics,
            }
            results.append(row_res)
            m = metrics["methods"]
            print(
                f"  - {var_name:21s} | nTr={metrics['nTrain']:4d} nTe={metrics['nTest']:4d} wRes={metrics['wRes']:.1f} | "
                f"IFS={m['ecmwf_ifs']['rmse']:.3f} AIFS={m['ecmwf_aifs']['rmse']:.3f} "
                f"TB7={m['equal_weight']['rmse']:.3f} EMOS={m['emos_ridge']['rmse']:.3f} "
                f"AI-HYB={m['ai_hybrid']['rmse']:.3f} ({metrics['skillAiVsEqualPct']:+.1f}% TB7 / "
                f"{metrics['skillAiVsEmosPct']:+.1f}% EMOS, cov80={metrics['coverage80Pct']}%)"
            )

        if st_models:
            browser_stations[sid] = {
                "name": sname,
                "lat": meta.get("lat"),
                "lon": meta.get("lon"),
                "models": st_models,
            }

    # Train national pooled Hybrid AI bundles for uncalibrated/arbitrary coordinates
    print("\n=== Training National Pooled Hybrid AI Models (all stations <= train_end) ===")
    pooled_models: dict[str, Any] = {}
    for var_name, spec in VARIABLES.items():
        chunks = pooled_frames[var_name]
        if not chunks:
            continue
        X_all = pd.concat([c[0] for c in chunks], ignore_index=True)
        y_all = np.concatenate([c[1] for c in chunks])
        d_all = pd.concat([c[2] for c in chunks], ignore_index=True)
        order = np.argsort(d_all.to_numpy())
        cut = int(len(order) * 0.80)
        fit_idx, val_idx = order[:cut], order[cut:]
        bundle, _ = train_and_evaluate_bundle(X_all, y_all, fit_idx, val_idx, None, spec, f"pooled/{var_name}")
        pooled_models[var_name] = bundle
        print(f"  - pooled/{var_name:21s}: nRows={len(order)}, wRes={bundle['wRes']:.2f}, trees={len(bundle['trees'])}, cov=[{bundle['conformal']['zLo']:.2f}, {bundle['conformal']['zHi']:.2f}]")

    models_payload = {
        "stub": False,
        "generatedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "version": 2,
        "architecture": "EMOS-8M-Ridge + Residual LightGBM + Split-Conformal CQR (80%)",
        "featureNames": FEATURE_NAMES,
        "physicsModels": PHYSICS_MODELS,
        "aiModel": AI_MODEL,
        "linearCols": LINEAR_COLS,
        "stations": browser_stations,
        "pooled": pooled_models,
    }
    models_out.parent.mkdir(parents=True, exist_ok=True)
    models_json = json.dumps(models_payload, ensure_ascii=False, separators=(",", ":"))
    models_out.write_text(models_json, encoding="utf-8")
    size_kb = round(models_out.stat().st_size / 1024.0, 1)
    print(f"\nExported browser AI inference bundle: {models_out} ({size_kb} KB)")

    if not results:
        raise SystemExit("No station benchmarks evaluated.")

    n_eval = len(results)
    better_eq = sum(1 for r in results if (r["skillAiVsEqualPct"] or 0) > 0)
    better_emos = sum(1 for r in results if (r["skillAiVsEmosPct"] or 0) > 0)
    aifs_wins_ifs = sum(1 for r in results if (r["skillAifsVsIfsPct"] or 0) > 0)
    mean_skill_eq = round(float(np.mean([r["skillAiVsEqualPct"] for r in results if r["skillAiVsEqualPct"] is not None])), 2)
    mean_skill_emos = round(float(np.mean([r["skillAiVsEmosPct"] for r in results if r["skillAiVsEmosPct"] is not None])), 2)
    mean_cov80 = round(float(np.mean([r["coverage80Pct"] for r in results])), 1)
    total_test_hours = sum(int(r["nTest"]) for r in results)

    bench_payload = {
        "stub": False,
        "generatedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "groundTruthSource": "Quan trắc trạm khí tượng WMO theo giờ (Meteostat Bulk v2)",
        "forecastSource": "Open-Meteo Previous-Runs (+24h lead · 12 tháng · 7 Vật lý + ECMWF AIFS 0.25°)",
        "aiModel": "AI Hybrid (EMOS 8 mô hình + LightGBM phần dư + Conformal CQR 10–90%)",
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
            "browserBundleKb": size_kb,
        },
        "results": results,
    }
    bench_out.parent.mkdir(parents=True, exist_ok=True)
    bench_out.write_text(json.dumps(bench_payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Benchmark summary saved to {bench_out}")
    print(json.dumps(bench_payload["headline"], ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
