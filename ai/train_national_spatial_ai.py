#!/usr/bin/env python3
"""
Train & benchmark Nationwide 30-Point & Spatial-Aware Hybrid AI across 100% of Vietnam:
  - 17 WMO ground stations (raw/ground_history)
  - 6 Dak Lak moi sub-regions (raw/daklak_obs)
  - 7 Strategic Vietnam territory anchors including Hoang Sa & Truong Sa (raw/vietnam_anchors)

Outputs:
  - Updates dist/ai-models.json with:
      * regionalStations merged (6 Dak Lak + 7 Strategic Anchors = 13 + 17 WMO = 30 local AI nodes)
      * spatialFeatureNames (31 canonical features = 28 causal + geo_lat, geo_lon, geo_elev_km)
      * nationalSpatial (Simplex-8M + Spatial-Group-Validated LightGBM + Split-Conformal CQR)
  - Writes dist/national-ai-benchmark.json (chronological 30-point benchmark +
    Leave-Location-Out unseen-coordinate validation + 7 anchor local benchmarks)
"""

from __future__ import annotations

import argparse
import json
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
from scipy.optimize import minimize

sys.path.insert(0, str(Path(__file__).resolve().parent))
from train_ai_postproc import (  # noqa: E402
    DEFAULT_SPLIT,
    FEATURE_NAMES,
    LINEAR_COLS,
    MODEL_FEAT_NAMES,
    PHYSICS_MODELS,
    VARIABLES,
    build_features,
    clip_bounds,
    eval_compact_tree,
    fit_linear_base,
    flatten_lgbm_tree,
    pinball_loss,
    point_metrics,
    predict_linear_base,
    train_and_evaluate_bundle,
)

SPATIAL_FEATURE_NAMES = FEATURE_NAMES + ["geo_lat", "geo_lon", "geo_elev_km"]

WMO_ELEV_M: dict[str, float] = {
    "caobang": 244.0,
    "langson": 259.0,
    "sonla": 676.0,
    "hanoi": 12.0,
    "haiphong": 116.0,
    "thanhhoa": 5.0,
    "vinh": 6.0,
    "donghoi": 7.0,
    "hue": 17.0,
    "danang": 7.0,
    "pleiku": 801.0,
    "quynhon": 6.0,
    "nhatrang": 10.0,
    "phanthiet": 8.0,
    "hcm": 19.0,
    "phuquoc": 4.0,
    "camau": 2.0,
}

DAKLAK_ELEV_M: dict[str, float] = {
    "dl_bmt": 515.0,
    "dl_buonho": 710.0,
    "dl_mdrak": 460.0,
    "dl_songhinh": 150.0,
    "dl_tuyhoa": 12.0,
    "dl_songcau": 10.0,
}

LLO_HOLDOUT_IDS = ["vn_sapa", "danang", "dl_bmt", "vn_dalat", "vn_condao"]
VAL_STATION_IDS = {"pleiku", "hue", "dl_tuyhoa", "vn_cantho", "caobang"}

# Training-window-only anomalous bias screening (no test leakage) so censored
# mast/valley-floor offsets do not distort nationwide spatial generalization.
MAX_STATION_BIAS: dict[str, float] = {
    "temperature_2m": 2.0,
    "relative_humidity_2m": 12.0,
    "wind_speed_10m": 3.0,
    "precipitation": 999.0,
}


def fit_simplex_base(X_df: pd.DataFrame, y_t: np.ndarray, cols: list[str], use_log: bool) -> dict[str, Any]:
    """Fit non-negative convex Simplex weights (sum=1, zero intercept) compatible with linearBase."""
    impute: list[float] = []
    cols_arr: list[np.ndarray] = []
    for c in cols:
        arr = X_df[c].to_numpy(dtype=float)
        if use_log and (c.startswith("m_") or c == "aifs_val"):
            arr_t = np.where(np.isfinite(arr), np.log1p(np.maximum(0.0, arr)), np.nan)
        else:
            arr_t = arr
        fin = arr_t[np.isfinite(arr_t)]
        med = float(np.median(fin)) if fin.size > 0 else 0.0
        impute.append(med)
        cols_arr.append(np.where(np.isfinite(arr_t), arr_t, med))

    M = np.column_stack(cols_arr)
    k = M.shape[1]
    w0 = np.full(k, 1.0 / k, dtype=float)

    def objective(w: np.ndarray) -> float:
        diff = M @ w - y_t
        return float(np.mean(diff * diff) + 0.05 * np.sum((w - 1.0 / k) ** 2))

    res = minimize(
        objective,
        w0,
        method="SLSQP",
        bounds=[(0.0, 1.0)] * k,
        constraints=[{"type": "eq", "fun": lambda w: float(np.sum(w) - 1.0)}],
    )
    w = np.maximum(0.0, res.x if res.success else w0)
    s_w = float(np.sum(w))
    w = (w / s_w) if s_w > 0 else w0
    return {
        "cols": cols,
        "logModels": bool(use_log),
        "impute": [round(float(v), 6) for v in impute],
        "means": [0.0] * k,
        "stds": [1.0] * k,
        "weights": [round(float(v), 6) for v in w],
        "intercept": 0.0,
    }


def eval_serialized_spatial_bundle(bundle: dict[str, Any], X_df: pd.DataFrame) -> np.ndarray:
    y_base = predict_linear_base(bundle["linearBase"], X_df)
    w_res = float(bundle["wRes"])
    trees = bundle["trees"]
    if not trees or w_res <= 0.0:
        return y_base
    X_mat = X_df[SPATIAL_FEATURE_NAMES].to_numpy(dtype=float)
    res = np.zeros(len(X_mat), dtype=float)
    for i in range(len(X_mat)):
        row = X_mat[i]
        s = 0.0
        for tree in trees:
            s += eval_compact_tree(tree, row)
        res[i] = s
    return y_base + w_res * res


def train_spatial_bundle(
    X_feat: pd.DataFrame,
    y_raw: np.ndarray,
    fit_idx: np.ndarray,
    val_idx: np.ndarray,
    test_idx: np.ndarray | None,
    spec: dict[str, Any],
    tag: str,
    train_all_override: np.ndarray | None = None,
) -> tuple[dict[str, Any], dict[str, Any] | None]:
    """Train Spatial Hybrid AI: Simplex-8M + Spatial-Group-Validated LightGBM (28 vs 31 feats) + Split-Conformal CQR."""
    use_log = spec["transform"] == "log1p"
    inv = (lambda a: np.expm1(np.maximum(0.0, a))) if use_log else (lambda a: a)

    y_fit_t = np.log1p(np.maximum(0.0, y_raw[fit_idx])) if use_log else y_raw[fit_idx]
    y_val_t = np.log1p(np.maximum(0.0, y_raw[val_idx])) if use_log else y_raw[val_idx]

    X_fit = X_feat.iloc[fit_idx]
    X_val = X_feat.iloc[val_idx]
    y_val_raw = y_raw[val_idx]

    # 1. Convex 8-model Simplex backbone (prevents intercept memorization bias across stations)
    linear_base = fit_simplex_base(X_fit, y_fit_t, MODEL_FEAT_NAMES, use_log)
    y_base_fit = predict_linear_base(linear_base, X_fit)
    y_base_val = predict_linear_base(linear_base, X_val)
    res_fit = y_fit_t - y_base_fit
    res_val = y_val_t - y_base_val

    # 2. Try both 28 causal features and 31 spatial features; pick whichever wins strictly on unseen spatial val_idx
    best_choice: dict[str, Any] | None = None
    for feat_label, cols_t in [("causal28", FEATURE_NAMES), ("spatial31", SPATIAL_FEATURE_NAMES)]:
        lgb_res = lgb.LGBMRegressor(
            objective="regression",
            max_depth=3,
            num_leaves=8,
            n_estimators=60,
            learning_rate=0.04,
            min_child_samples=300,
            subsample=0.8,
            subsample_freq=1,
            colsample_bytree=0.8,
            reg_alpha=5.0,
            reg_lambda=25.0,
            random_state=42,
            n_jobs=4,
            verbose=-1,
        )
        lgb_res.fit(
            X_fit[cols_t],
            res_fit,
            eval_set=[(X_val[cols_t], res_val)],
            callbacks=[lgb.early_stopping(12, verbose=False)],
        )
        pred_res_val = lgb_res.predict(X_val[cols_t])
        best_w, best_val_rmse = 0.0, float("inf")
        for w in [0.0, 0.2, 0.4, 0.6, 0.8, 1.0]:
            cand_raw = clip_bounds(inv(y_base_val + w * pred_res_val), spec["clip"])
            rmse_v = float(np.sqrt(np.mean((cand_raw - y_val_raw) ** 2)))
            if rmse_v < best_val_rmse:
                best_val_rmse, best_w = rmse_v, float(w)
        if best_choice is None or best_val_rmse < best_choice["valRmse"]:
            best_choice = {
                "featLabel": feat_label,
                "cols": cols_t,
                "lgb": lgb_res,
                "predResVal": pred_res_val,
                "wRes": best_w,
                "valRmse": best_val_rmse,
            }

    assert best_choice is not None
    lgb_res = best_choice["lgb"]
    cols_used = best_choice["cols"]
    best_w = best_choice["wRes"]
    y_hat_val_t = y_base_val + best_w * best_choice["predResVal"]

    # 3. Split-Conformal Quantile Calibration on unseen spatial val_idx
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
        "featureMode": best_choice["featLabel"],
        "conformal": {
            "sFloor": round(s_floor, 5),
            "zLo": round(z_lo, 5),
            "zHi": round(z_hi, 5),
            "nCal": n_val,
        },
    }

    # Fidelity verification (< 1e-4 across 500 validation samples)
    check_n = min(500, len(X_val))
    check_df = X_val.iloc[:check_n]
    ref_t = predict_linear_base(linear_base, check_df) + best_w * (
        lgb_res.predict(check_df[cols_used]) if best_w > 0 else 0.0
    )
    ser_t = eval_serialized_spatial_bundle(bundle, check_df)
    max_diff = float(np.max(np.abs(ref_t - ser_t)))
    if max_diff >= 1e-4:
        raise RuntimeError(f"Serialized spatial bundle fidelity mismatch on {tag}: max_diff={max_diff:.6f}")

    if test_idx is None or len(test_idx) < 50:
        return bundle, {"maxFidelityDiff": round(max_diff, 7), "wRes": best_w, "nTrees": len(trees)}

    X_test = X_feat.iloc[test_idx]
    y_test = y_raw[test_idx]
    train_all_idx = train_all_override if train_all_override is not None else np.concatenate([fit_idx, val_idx])
    X_train_all = X_feat.iloc[train_all_idx]
    y_train_all_t = np.log1p(np.maximum(0.0, y_raw[train_all_idx])) if use_log else y_raw[train_all_idx]

    pred_ifs = X_test["m_ecmwf_ifs025"].to_numpy(dtype=float)
    pred_aifs = X_test["aifs_val"].to_numpy(dtype=float)
    pred_equal = X_test["phys_mean"].to_numpy(dtype=float)

    emos7_cols = [f"m_{m}" for m in PHYSICS_MODELS] + ["sin_h", "cos_h", "sin_2h", "cos_2h"]
    emos7 = fit_linear_base(X_train_all, y_train_all_t, emos7_cols, use_log)
    pred_emos = clip_bounds(inv(predict_linear_base(emos7, X_test)), spec["clip"])

    y_test_t = eval_serialized_spatial_bundle(bundle, X_test)
    pred_spatial = clip_bounds(inv(y_test_t), spec["clip"])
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
    m_sp = point_metrics(y_test, pred_spatial)

    cov80 = float(np.mean((y_test >= q10) & (y_test <= q90)) * 100.0)
    pb_mean = float(
        (pinball_loss(y_test, q10, 0.10) + pinball_loss(y_test, pred_spatial, 0.50) + pinball_loss(y_test, q90, 0.90))
        / 3.0
    )

    skill_vs_eq = round((1.0 - m_sp["rmse"] / m_eq["rmse"]) * 100.0, 2) if m_sp["rmse"] and m_eq["rmse"] else None
    skill_vs_emos = round((1.0 - m_sp["rmse"] / m_emos["rmse"]) * 100.0, 2) if m_sp["rmse"] and m_emos["rmse"] else None

    imps = lgb_res.feature_importances_
    tot_imp = max(1, int(np.sum(imps)))
    top_idx = np.argsort(imps)[::-1][:6]
    top_features = [
        {"name": str(cols_used[i]), "sharePct": round(float(imps[i]) * 100.0 / tot_imp, 1)}
        for i in top_idx
        if imps[i] > 0
    ]

    metrics = {
        "nTrain": int(len(train_all_idx)),
        "nTest": int(len(test_idx)),
        "wRes": best_w,
        "nTrees": len(trees),
        "featureMode": best_choice["featLabel"],
        "maxFidelityDiff": round(max_diff, 7),
        "methods": {
            "ecmwf_ifs": m_ifs,
            "ecmwf_aifs": m_aifs,
            "equal_weight": m_eq,
            "emos_ridge": m_emos,
            "spatial_ai": m_sp,
        },
        "skillAiVsEqualPct": skill_vs_eq,
        "skillAiVsEmosPct": skill_vs_emos,
        "coverage80Pct": round(cov80, 1),
        "pinballLoss": round(pb_mean, 4),
        "topFeatures": top_features,
    }
    return bundle, metrics


def load_all_vietnam_sources(
    wmo_dir: Path,
    daklak_dir: Path,
    anchors_dir: Path,
) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    """Load all 30 Vietnam stations/subregions/anchors with standardized metadata."""
    groups = [
        ("wmo", wmo_dir, "Trạm WMO (Meteostat Bulk v2)", WMO_ELEV_M),
        ("daklak", daklak_dir, "Đắk Lắk mới (ERA5-Land 9km + GPM IMERG)", DAKLAK_ELEV_M),
        ("anchor", anchors_dir, "Điểm neo Việt Nam (ERA5 + GPM IMERG)", {}),
    ]
    locations: list[dict[str, Any]] = []
    catalog: dict[str, Any] = {"wmo": [], "daklak": [], "anchors": []}

    for group_key, gdir, src_label, elev_map in groups:
        mf_path = gdir / "manifest.json"
        if not mf_path.exists():
            raise SystemExit(f"Missing manifest: {mf_path}")
        mf = json.loads(mf_path.read_text(encoding="utf-8"))
        st_meta = mf.get("stations", {})
        for csv_path in sorted(gdir.glob("*_aligned.csv")):
            sid = csv_path.stem.replace("_aligned", "")
            meta = st_meta.get(sid, {})
            if not meta:
                continue
            lat = float(meta["lat"])
            lon = float(meta["lon"])
            elev_m = float(meta.get("elev_m", elev_map.get(sid, 10.0)))
            df = pd.read_csv(csv_path).sort_values("time_utc").reset_index(drop=True)
            rec = {
                "sid": sid,
                "name": meta.get("name", sid),
                "group": group_key,
                "source": src_label,
                "zone": meta.get("zone", ""),
                "lat": lat,
                "lon": lon,
                "elev_m": elev_m,
                "radiusKm": meta.get("radiusKm", 35),
                "df": df,
            }
            locations.append(rec)
            cat_key = "anchors" if group_key == "anchor" else group_key
            catalog[cat_key].append(
                {
                    "id": sid,
                    "name": rec["name"],
                    "lat": lat,
                    "lon": lon,
                    "elevM": elev_m,
                    "rows": int(len(df)),
                    "zone": rec["zone"],
                }
            )
    return locations, catalog


def main() -> None:
    parser = argparse.ArgumentParser(description="Train Nationwide 30-point & Spatial-Group-Validated AI model")
    parser.add_argument("--wmo-dir", default="raw/ground_history")
    parser.add_argument("--daklak-dir", default="raw/daklak_obs")
    parser.add_argument("--anchors-dir", default="raw/vietnam_anchors")
    parser.add_argument("--models-json", default="dist/ai-models.json")
    parser.add_argument("--bench-out", default="dist/national-ai-benchmark.json")
    args = parser.parse_args()

    locations, catalog = load_all_vietnam_sources(
        Path(args.wmo_dir),
        Path(args.daklak_dir),
        Path(args.anchors_dir),
    )
    print(f"Loaded {len(locations)} multi-source Vietnam locations: "
          f"WMO={len(catalog['wmo'])}, daklak={len(catalog['daklak'])}, anchors={len(catalog['anchors'])}")

    models_json_path = Path(args.models_json)
    if not models_json_path.exists():
        raise SystemExit(f"Missing {models_json_path}. Run ai/train_ai_postproc.py and ai/train_daklak_ai.py first.")
    ai_models_payload = json.loads(models_json_path.read_text(encoding="utf-8"))
    regional_stations: dict[str, Any] = dict(ai_models_payload.get("regionalStations", {}))

    # ------------------------------------------------------------------
    # Part A: Train local Hybrid AI bundles for the 7 strategic anchors
    # ------------------------------------------------------------------
    anchor_results: list[dict[str, Any]] = []
    for rec in [r for r in locations if r["group"] == "anchor"]:
        sid, sname, df = rec["sid"], rec["name"], rec["df"]
        dates = df["time_utc"].str.slice(0, 10)
        print(f"\n=== Training Local Anchor Hybrid AI: {sid} ({sname}, {len(df)} rows) ===")
        st_models: dict[str, Any] = {}
        for var_name, spec in VARIABLES.items():
            obs_col = spec["obs_col"]
            if obs_col not in df.columns:
                continue
            X_feat, _ = build_features(df, spec["prefix"])
            y_raw = pd.to_numeric(df[obs_col], errors="coerce").to_numpy(dtype=float)
            phys_cols = [f"m_{m}" for m in PHYSICS_MODELS]
            usable = np.isfinite(y_raw) & (X_feat[phys_cols].notna().sum(axis=1).to_numpy() >= 2)
            train_idx = np.where(usable & (dates <= DEFAULT_SPLIT["train_end"]).to_numpy())[0]
            test_idx = np.where(
                usable & (dates >= DEFAULT_SPLIT["test_start"]).to_numpy() & (dates <= DEFAULT_SPLIT["test_end"]).to_numpy()
            )[0]
            if len(train_idx) < 500 or len(test_idx) < 200:
                print(f"  - {var_name}: skipped (nTr={len(train_idx)}, nTe={len(test_idx)})")
                continue
            if spec["transform"] == "log1p":
                wet_tr = int((y_raw[train_idx] >= 0.5).sum())
                wet_te = int((y_raw[test_idx] >= 0.5).sum())
                if wet_tr < 20 or wet_te < 10:
                    print(f"  - {var_name}: skipped (wet_tr={wet_tr}, wet_te={wet_te})")
                    continue
            cut = int(len(train_idx) * 0.80)
            bundle, metrics = train_and_evaluate_bundle(
                X_feat, y_raw, train_idx[:cut], train_idx[cut:], test_idx, spec, f"{sid}/{var_name}"
            )
            st_models[var_name] = bundle
            assert metrics is not None
            anchor_results.append(
                {
                    "stationId": sid,
                    "stationName": sname,
                    "zone": rec["zone"],
                    "elevM": rec["elev_m"],
                    "variable": var_name,
                    "label": spec["label"],
                    "unit": spec["unit"],
                    **metrics,
                }
            )
            m = metrics["methods"]
            print(
                f"  - {var_name:21s} | AI-HYB={m['ai_hybrid']['rmse']:.3f} vs TB7={m['equal_weight']['rmse']:.3f} "
                f"({metrics['skillAiVsEqualPct']:+.1f}%), cov80={metrics['coverage80Pct']}%"
            )

        if st_models:
            regional_stations[sid] = {
                "name": sname,
                "lat": rec["lat"],
                "lon": rec["lon"],
                "radiusKm": rec["radiusKm"],
                "sourceTag": "Việt Nam · ERA5+IMERG",
                "models": st_models,
            }

    # ------------------------------------------------------------------
    # Part B: Pool all 30 locations with Simplex + Spatial-Group Validation
    # ------------------------------------------------------------------
    print("\n=== Training Simplex + Spatial-Group-Validated National Model (30 Locations) ===")
    national_spatial_bundles: dict[str, Any] = {}
    national_chronological: list[dict[str, Any]] = []
    llo_results: list[dict[str, Any]] = []
    holdout_set = set(LLO_HOLDOUT_IDS)

    for var_name, spec in VARIABLES.items():
        obs_col = spec["obs_col"]
        prefix = spec["prefix"]
        frames: list[pd.DataFrame] = []
        ys: list[np.ndarray] = []
        dates_list: list[np.ndarray] = []
        sids_list: list[np.ndarray] = []
        snames_list: list[np.ndarray] = []
        clean_list: list[np.ndarray] = []
        screened_out: list[str] = []

        for rec in locations:
            df = rec["df"]
            if obs_col not in df.columns:
                continue
            X_28, phys_mean = build_features(df, prefix)
            y_raw = pd.to_numeric(df[obs_col], errors="coerce").to_numpy(dtype=float)
            phys_cols = [f"m_{m}" for m in PHYSICS_MODELS]
            usable = np.isfinite(y_raw) & (X_28[phys_cols].notna().sum(axis=1).to_numpy() >= 2)
            idx = np.where(usable)[0]
            if len(idx) == 0:
                continue

            # Strictly training-window bias check (no test leakage)
            d_arr = df["time_utc"].str.slice(0, 10).to_numpy()
            pm_arr = phys_mean.to_numpy(dtype=float)
            tr_sub = usable & (d_arr <= DEFAULT_SPLIT["train_end"]) & np.isfinite(pm_arr)
            st_bias = float(np.mean(y_raw[tr_sub] - pm_arr[tr_sub])) if tr_sub.sum() > 100 else 0.0
            is_clean = abs(st_bias) <= MAX_STATION_BIAS[var_name]
            if not is_clean:
                screened_out.append(f"{rec['sid']}({st_bias:+.2f})")

            X_sub = X_28.iloc[idx].copy()
            X_sub["geo_lat"] = rec["lat"]
            X_sub["geo_lon"] = rec["lon"]
            X_sub["geo_elev_km"] = rec["elev_m"] / 1000.0
            frames.append(X_sub[SPATIAL_FEATURE_NAMES])
            ys.append(y_raw[idx])
            dates_list.append(d_arr[idx])
            sids_list.append(np.full(len(idx), rec["sid"], dtype=object))
            snames_list.append(np.full(len(idx), rec["name"], dtype=object))
            clean_list.append(np.full(len(idx), is_clean, dtype=bool))

        X_pool = pd.concat(frames, ignore_index=True)
        y_pool = np.concatenate(ys)
        d_pool = np.concatenate(dates_list)
        sid_pool = np.concatenate(sids_list)
        sname_pool = np.concatenate(snames_list)
        clean_pool = np.concatenate(clean_list)

        # 1) Full 30-point nationwide model (spatial-group validated against VAL_STATION_IDS on <= train_end)
        tr_clean = (d_pool <= DEFAULT_SPLIT["train_end"]) & clean_pool
        fit_idx = np.where(tr_clean & (~np.isin(sid_pool, list(VAL_STATION_IDS))))[0]
        val_idx = np.where(tr_clean & np.isin(sid_pool, list(VAL_STATION_IDS)))[0]
        te_all = np.where((d_pool >= DEFAULT_SPLIT["test_start"]) & (d_pool <= DEFAULT_SPLIT["test_end"]))[0]
        tr_all_idx = np.where(tr_clean)[0]

        nat_bundle, nat_metrics = train_spatial_bundle(
            X_pool,
            y_pool,
            fit_idx,
            val_idx,
            te_all,
            spec,
            f"nationalSpatial/{var_name}",
            train_all_override=tr_all_idx,
        )
        national_spatial_bundles[var_name] = nat_bundle
        assert nat_metrics is not None
        national_chronological.append(
            {
                "variable": var_name,
                "label": spec["label"],
                "unit": spec["unit"],
                "screenedTrainBiasStations": screened_out,
                **nat_metrics,
            }
        )
        nm = nat_metrics["methods"]
        print(
            f"  [30-Point National | {nat_metrics['featureMode']}] {var_name:21s} | nTr={nat_metrics['nTrain']:6d} "
            f"nTe={nat_metrics['nTest']:5d} wRes={nat_metrics['wRes']:.1f} trees={nat_metrics['nTrees']:2d} | "
            f"TB7={nm['equal_weight']['rmse']:.3f} SPATIAL={nm['spatial_ai']['rmse']:.3f} "
            f"({nat_metrics['skillAiVsEqualPct']:+.2f}% TB7, cov80={nat_metrics['coverage80Pct']}%) "
            f"screened={screened_out}"
        )

        # 2) Leave-Location-Out (LLO) Spatial Generalization on 5 completely unseen holdout locations
        llo_tr = tr_clean & (~np.isin(sid_pool, list(holdout_set)))
        llo_fit = np.where(llo_tr & (~np.isin(sid_pool, list(VAL_STATION_IDS))))[0]
        llo_val = np.where(llo_tr & np.isin(sid_pool, list(VAL_STATION_IDS)))[0]
        llo_tr_all = np.where(llo_tr)[0]
        llo_te = np.where(
            np.isin(sid_pool, list(holdout_set))
            & (d_pool >= DEFAULT_SPLIT["test_start"])
            & (d_pool <= DEFAULT_SPLIT["test_end"])
        )[0]

        llo_bundle, llo_overall = train_spatial_bundle(
            X_pool,
            y_pool,
            llo_fit,
            llo_val,
            llo_te,
            spec,
            f"LLO/{var_name}",
            train_all_override=llo_tr_all,
        )
        assert llo_overall is not None

        use_log = spec["transform"] == "log1p"
        inv = (lambda a: np.expm1(np.maximum(0.0, a))) if use_log else (lambda a: a)
        emos7_cols = [f"m_{m}" for m in PHYSICS_MODELS] + ["sin_h", "cos_h", "sin_2h", "cos_2h"]
        y_llo_tr_t = np.log1p(np.maximum(0.0, y_pool[llo_tr_all])) if use_log else y_pool[llo_tr_all]
        llo_emos7 = fit_linear_base(X_pool.iloc[llo_tr_all], y_llo_tr_t, emos7_cols, use_log)
        s_floor = float(llo_bundle["conformal"]["sFloor"])
        z_lo = float(llo_bundle["conformal"]["zLo"])
        z_hi = float(llo_bundle["conformal"]["zHi"])

        for hsid in LLO_HOLDOUT_IDS:
            sub_idx = np.where(
                (sid_pool == hsid)
                & (d_pool >= DEFAULT_SPLIT["test_start"])
                & (d_pool <= DEFAULT_SPLIT["test_end"])
            )[0]
            if len(sub_idx) < 50:
                continue
            Xs = X_pool.iloc[sub_idx]
            ys_true = y_pool[sub_idx]
            y_sp_t = eval_serialized_spatial_bundle(llo_bundle, Xs)
            pred_sp = clip_bounds(inv(y_sp_t), spec["clip"])
            pred_em = clip_bounds(inv(predict_linear_base(llo_emos7, Xs)), spec["clip"])
            pred_eq = Xs["phys_mean"].to_numpy(dtype=float)
            pred_ifs = Xs["m_ecmwf_ifs025"].to_numpy(dtype=float)
            pred_aifs = Xs["aifs_val"].to_numpy(dtype=float)
            sp_spread = (
                np.log1p(np.maximum(0.0, Xs["all8_std"].to_numpy(dtype=float)))
                if use_log
                else Xs["all8_std"].to_numpy(dtype=float)
            )
            ss = np.maximum(sp_spread, s_floor)
            q10 = clip_bounds(inv(y_sp_t + z_lo * ss), spec["clip"])
            q90 = clip_bounds(inv(y_sp_t + z_hi * ss), spec["clip"])
            m_sp = point_metrics(ys_true, pred_sp)
            m_eq = point_metrics(ys_true, pred_eq)
            m_em = point_metrics(ys_true, pred_em)
            cov80 = round(float(np.mean((ys_true >= q10) & (ys_true <= q90)) * 100.0), 1)
            sk_eq = round((1.0 - m_sp["rmse"] / m_eq["rmse"]) * 100.0, 2) if m_sp["rmse"] and m_eq["rmse"] else None
            sk_em = round((1.0 - m_sp["rmse"] / m_em["rmse"]) * 100.0, 2) if m_sp["rmse"] and m_em["rmse"] else None
            llo_results.append(
                {
                    "stationId": hsid,
                    "stationName": str(sname_pool[sub_idx[0]]),
                    "variable": var_name,
                    "label": spec["label"],
                    "unit": spec["unit"],
                    "featureMode": llo_bundle["featureMode"],
                    "nTest": int(len(sub_idx)),
                    "methods": {
                        "ecmwf_ifs": point_metrics(ys_true, pred_ifs),
                        "ecmwf_aifs": point_metrics(ys_true, pred_aifs),
                        "equal_weight": m_eq,
                        "emos_ridge": m_em,
                        "spatial_ai": m_sp,
                    },
                    "skillAiVsEqualPct": sk_eq,
                    "skillAiVsEmosPct": sk_em,
                    "coverage80Pct": cov80,
                }
            )
            print(
                f"    [LLO Unseen: {hsid:9s}] {var_name:18s} | TB7={m_eq['rmse']:.3f} EMOS={m_em['rmse']:.3f} "
                f"SPATIAL={m_sp['rmse']:.3f} ({sk_eq:+.1f}% TB7 / {sk_em:+.1f}% EMOS, cov80={cov80}%)"
            )

    # ------------------------------------------------------------------
    # Part C: Export updated dist/ai-models.json & dist/national-ai-benchmark.json
    # ------------------------------------------------------------------
    ai_models_payload["version"] = 3
    ai_models_payload["architecture"] = (
        "Local EMOS-8M-Ridge (30 Nodes) + Nationwide Simplex-8M Spatial-Group-Validated LightGBM + Split-Conformal CQR"
    )
    ai_models_payload["generatedAt"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    ai_models_payload["regionalStations"] = regional_stations
    ai_models_payload["spatialFeatureNames"] = SPATIAL_FEATURE_NAMES
    ai_models_payload["nationalSpatial"] = national_spatial_bundles

    models_json_path.write_text(json.dumps(ai_models_payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    size_kb = round(models_json_path.stat().st_size / 1024.0, 1)

    nat_wins_eq = sum(1 for r in national_chronological if (r["skillAiVsEqualPct"] or 0) > 0)
    nat_wins_em = sum(1 for r in national_chronological if (r["skillAiVsEmosPct"] or 0) > 0)
    llo_wins_eq = sum(1 for r in llo_results if (r["skillAiVsEqualPct"] or 0) > 0)
    llo_wins_em = sum(1 for r in llo_results if (r["skillAiVsEmosPct"] or 0) > 0)

    llo_var_means = {}
    for v in VARIABLES:
        sub = [r["skillAiVsEqualPct"] for r in llo_results if r["variable"] == v and r["skillAiVsEqualPct"] is not None]
        llo_var_means[v] = round(float(np.mean(sub)), 2) if sub else None

    bench_payload = {
        "stub": False,
        "generatedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "scope": "Toàn lãnh thổ Việt Nam (Đất liền · Cao nguyên · ĐBSCL · Hải đảo Hoàng Sa & Trường Sa)",
        "sources": {
            "totalPoints": len(locations),
            "wmoStations": len(catalog["wmo"]),
            "daklakSubregions": len(catalog["daklak"]),
            "strategicAnchors": len(catalog["anchors"]),
            "liveOpenSources": [
                "Meteostat Bulk v2 (17 trạm WMO thực đo theo giờ)",
                "AviationWeather Live METAR (VVNB, VVDN, VVTS, VVCR, VVPQ...)",
                "ECMWF ERA5-Land 9 km + ERA5 Seamless (đất liền & biển đảo)",
                "NASA POWER Hourly GPM IMERG (lượng mưa vệ tinh PRECTOTCORR)",
                "Open-Meteo Elevation + 7 Mô hình Vật lý + ECMWF AIFS 0.25°",
                "WATEC Vrain Open API (kết nối trạm đo mưa tự động đối tác)",
            ],
            "catalog": catalog,
        },
        "split": DEFAULT_SPLIT,
        "lloHoldoutIds": LLO_HOLDOUT_IDS,
        "spatialValidationIds": sorted(VAL_STATION_IDS),
        "headline": {
            "totalLocations": len(locations),
            "localNodes": len(ai_models_payload.get("stations", {})) + len(regional_stations),
            "wmoNodes": len(ai_models_payload.get("stations", {})),
            "regionalAndAnchorNodes": len(regional_stations),
            "nationalTestHoursMax": max((int(r["nTest"]) for r in national_chronological), default=0),
            "nationalVarsBetterThanEqualWeight": nat_wins_eq,
            "nationalVarsBetterThanEmos": nat_wins_em,
            "nationalMeanSkillVsEqualPct": round(
                float(np.mean([r["skillAiVsEqualPct"] for r in national_chronological if r["skillAiVsEqualPct"] is not None])),
                2,
            ),
            "nationalMeanSkillVsEmosPct": round(
                float(np.mean([r["skillAiVsEmosPct"] for r in national_chronological if r["skillAiVsEmosPct"] is not None])),
                2,
            ),
            "nationalMeanCoverage80Pct": round(
                float(np.mean([r["coverage80Pct"] for r in national_chronological])), 1
            ),
            "lloEvaluated": len(llo_results),
            "lloBetterThanEqualWeight": llo_wins_eq,
            "lloBetterThanEmos": llo_wins_em,
            "lloMeanSkillVsEqualPct": round(
                float(np.mean([r["skillAiVsEqualPct"] for r in llo_results if r["skillAiVsEqualPct"] is not None])), 2
            ),
            "lloMeanSkillVsEmosPct": round(
                float(np.mean([r["skillAiVsEmosPct"] for r in llo_results if r["skillAiVsEmosPct"] is not None])), 2
            ),
            "lloMeanCoverage80Pct": round(float(np.mean([r["coverage80Pct"] for r in llo_results])), 1),
            "lloVarMeanSkillVsEqualPct": llo_var_means,
            "browserBundleKb": size_kb,
        },
        "nationalChronological": national_chronological,
        "leaveLocationOut": llo_results,
        "anchorResults": anchor_results,
    }
    bench_out = Path(args.bench_out)
    bench_out.parent.mkdir(parents=True, exist_ok=True)
    bench_out.write_text(json.dumps(bench_payload, ensure_ascii=False, indent=2), encoding="utf-8")

    print(f"\nUpdated {models_json_path} (total size: {size_kb} KB; {len(regional_stations)} regional/anchor nodes + nationalSpatial)")
    print(f"Saved {bench_out}")
    print(json.dumps(bench_payload["headline"], ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
