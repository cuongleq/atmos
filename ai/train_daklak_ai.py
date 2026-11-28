#!/usr/bin/env python3
"""
Train & benchmark Hybrid Residual AI (EMOS-8M + LightGBM Residual + Split-Conformal CQR)
for 6 microclimate sub-regions of merged Dak Lak province (Dak Lak + Phu Yen),
merging their local inference bundles into dist/ai-models.json["regionalStations"]
and writing dist/daklak-benchmark.json.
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

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent))
from train_ai_postproc import (  # noqa: E402
    DEFAULT_SPLIT,
    PHYSICS_MODELS,
    VARIABLES,
    build_features,
    train_and_evaluate_bundle,
)


def main() -> None:
    parser = argparse.ArgumentParser(description="Train 6-subregion Dak Lak Hybrid AI & update dist JSONs")
    parser.add_argument("--data-dir", default="raw/daklak_obs", help="Aligned Dak Lak CSV directory")
    parser.add_argument("--bench-out", default="dist/daklak-benchmark.json", help="Dak Lak benchmark JSON path")
    parser.add_argument("--models-json", default="dist/ai-models.json", help="Main browser AI models JSON path")
    args = parser.parse_args()

    data_dir = Path(args.data_dir)
    bench_out = Path(args.bench_out)
    models_json_path = Path(args.models_json)

    manifest_path = data_dir / "manifest.json"
    station_meta: dict[str, dict[str, Any]] = {}
    if manifest_path.exists():
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        station_meta = manifest.get("stations", {})

    csv_files = sorted(data_dir.glob("*_aligned.csv"))
    if not csv_files:
        raise SystemExit(f"No *_aligned.csv found in {data_dir}. Run ai/collect_daklak.py first.")

    regional_stations: dict[str, Any] = {}
    results: list[dict[str, Any]] = []

    for csv_path in csv_files:
        sid = csv_path.stem.replace("_aligned", "")
        meta = station_meta.get(sid, {})
        sname = meta.get("name", sid)
        df = pd.read_csv(csv_path).sort_values("time_utc").reset_index(drop=True)
        dates = df["time_utc"].str.slice(0, 10)
        print(f"\n=== Training Hybrid AI for Dak Lak sub-region {sid}: {sname} ({len(df)} rows) ===")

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
            test_mask = (
                usable & (dates >= DEFAULT_SPLIT["test_start"]).to_numpy() & (dates <= DEFAULT_SPLIT["test_end"]).to_numpy()
            )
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

            cut = int(len(train_idx) * 0.80)
            fit_idx, val_idx = train_idx[:cut], train_idx[cut:]
            bundle, metrics = train_and_evaluate_bundle(
                X_feat, y_raw, fit_idx, val_idx, test_idx, spec, f"{sid}/{var_name}"
            )
            st_models[var_name] = bundle
            assert metrics is not None

            row_res = {
                "stationId": sid,
                "stationName": sname,
                "zone": meta.get("zone", ""),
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
            regional_stations[sid] = {
                "name": sname,
                "lat": meta.get("lat"),
                "lon": meta.get("lon"),
                "radiusKm": 35,
                "sourceTag": "Đắk Lắk mới · 9km+IMERG",
                "models": st_models,
            }

    if not results:
        raise SystemExit("No Dak Lak sub-region benchmarks succeeded.")

    # Merge regionalStations into dist/ai-models.json without touching WMO stations
    if not models_json_path.exists():
        raise SystemExit(f"Missing {models_json_path}. Run ai/train_ai_postproc.py first.")
    ai_models_payload = json.loads(models_json_path.read_text(encoding="utf-8"))
    ai_models_payload["regionalStations"] = regional_stations
    ai_models_payload["generatedAt"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    models_json_path.write_text(json.dumps(ai_models_payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    size_kb = round(models_json_path.stat().st_size / 1024.0, 1)
    print(f"\nUpdated {models_json_path} with {len(regional_stations)} Dak Lak regionalStations (total size: {size_kb} KB)")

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
        "province": "Tỉnh Đắk Lắk mới (Đắk Lắk + Phú Yên)",
        "groundTruthSource": "ERA5-Land 9 km (Nhiệt/Ẩm) + NASA GPM IMERG (Mưa vệ tinh) + ERA5 Seamless (Gió)",
        "forecastSource": "Open-Meteo Previous-Runs (+24h lead · 12 tháng · 7 Vật lý + ECMWF AIFS 0.25°)",
        "aiModel": "AI Hybrid (EMOS 8 mô hình + LightGBM phần dư + Conformal CQR 10–90%)",
        "split": DEFAULT_SPLIT,
        "headline": {
            "stations": len(regional_stations),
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
    print(f"Saved {bench_out}")
    print(json.dumps(bench_payload["headline"], ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
