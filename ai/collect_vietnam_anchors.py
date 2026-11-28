#!/usr/bin/env python3
"""
Collect 12 months of hourly multi-source reference observations + 8-model +24h forecasts
for 7 strategic Vietnam territory anchors filling every remaining climate, terrain,
delta, and island gap (Sa Pa, Ha Giang, Da Lat, Can Tho, Con Dao, Hoang Sa, Truong Sa):
  - ECMWF ERA5-Land 9km (temp, relative humidity, dew point)
  - ECMWF ERA5 Seamless (10m wind speed + island/coastal fallback)
  - NASA POWER Hourly (GPM IMERG satellite precipitation PRECTOTCORR + island fallback)
  - Open-Meteo Previous-Runs (+24h lead _previous_day1) for 7 physics models + ECMWF AIFS 0.25°
"""

from __future__ import annotations

import argparse
import json
import sys
import time
from pathlib import Path
from typing import Any

import pandas as pd

if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

sys.path.insert(0, str(Path(__file__).resolve().parent))
from collect_ground_history import (  # noqa: E402
    ALL_MODELS,
    PHYSICS_MODELS,
    AI_MODELS,
    fetch_previous_runs_model,
)
from collect_daklak import fetch_era5_reference, fetch_nasa_power  # noqa: E402

VIETNAM_ANCHORS: dict[str, dict[str, Any]] = {
    "vn_sapa": {
        "name": "Sa Pa (Lào Cai · Tây Bắc)",
        "lat": 22.3364,
        "lon": 103.8438,
        "elev_m": 1514,
        "radiusKm": 35,
        "zone": "Núi cao Tây Bắc",
    },
    "vn_hagiang": {
        "name": "Hà Giang (Đông Bắc Bộ)",
        "lat": 22.8233,
        "lon": 104.9836,
        "elev_m": 120,
        "radiusKm": 40,
        "zone": "Vùng núi cực Bắc",
    },
    "vn_dalat": {
        "name": "Đà Lạt (Lâm Đồng · Cao nguyên)",
        "lat": 11.9469,
        "lon": 108.4583,
        "elev_m": 1511,
        "radiusKm": 35,
        "zone": "Cao nguyên Langbiang",
    },
    "vn_cantho": {
        "name": "Cần Thơ (ĐBSCL Trung tâm)",
        "lat": 10.0452,
        "lon": 105.7469,
        "elev_m": 3,
        "radiusKm": 45,
        "zone": "Đồng bằng sông Cửu Long",
    },
    "vn_condao": {
        "name": "Côn Đảo (Bà Rịa – Vũng Tàu)",
        "lat": 8.6860,
        "lon": 106.6050,
        "elev_m": 6,
        "radiusKm": 50,
        "zone": "Hải đảo Nam Biển Đông",
    },
    "vn_hoangsa": {
        "name": "Quần đảo Hoàng Sa (Đà Nẵng)",
        "lat": 16.5333,
        "lon": 111.6167,
        "elev_m": 3,
        "radiusKm": 90,
        "zone": "Hải đảo Bắc Biển Đông",
    },
    "vn_truongsa": {
        "name": "Quần đảo Trường Sa (Khánh Hòa)",
        "lat": 8.6440,
        "lon": 111.9200,
        "elev_m": 4,
        "radiusKm": 120,
        "zone": "Hải đảo Nam Biển Đông",
    },
}


def collect(args: argparse.Namespace) -> None:
    out_dir = Path(args.out)
    cache_dir = out_dir / "cache"
    out_dir.mkdir(parents=True, exist_ok=True)
    cache_dir.mkdir(parents=True, exist_ok=True)

    selected = (
        list(VIETNAM_ANCHORS.keys())
        if args.stations.strip().lower() == "all"
        else [s.strip() for s in args.stations.split(",") if s.strip()]
    )
    unknown = [s for s in selected if s not in VIETNAM_ANCHORS]
    if unknown:
        raise SystemExit(f"Unknown anchor ids: {unknown}. Valid: {list(VIETNAM_ANCHORS.keys())}")

    manifest_path = out_dir / "manifest.json"
    existing_stations: dict[str, Any] = {}
    if manifest_path.exists():
        try:
            existing_stations = json.loads(manifest_path.read_text(encoding="utf-8")).get("stations", {})
        except Exception:
            existing_stations = {}

    manifest: dict[str, Any] = {
        "generatedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "scope": "7 Điểm neo chiến lược toàn quốc (Tây Bắc, Cực Bắc, Tây Nguyên, ĐBSCL, Côn Đảo, Hoàng Sa, Trường Sa)",
        "startDate": args.start,
        "endDate": args.end,
        "models": {"physics": PHYSICS_MODELS, "ai": AI_MODELS},
        "stations": existing_stations,
    }

    for sid in selected:
        info = VIETNAM_ANCHORS[sid]
        print(f"\n=== Collecting Vietnam Anchor {sid}: {info['name']} ===")
        era_df = fetch_era5_reference(sid, info, args.start, args.end, cache_dir)
        nasa_df = fetch_nasa_power(sid, info, args.start, args.end, cache_dir)
        merged = era_df.merge(nasa_df, on="time_utc", how="inner")

        # Island / tiny-atoll safety fallback using NASA POWER if ERA5 had gaps
        merged["obs_temp"] = pd.to_numeric(merged["obs_temp"], errors="coerce").combine_first(
            pd.to_numeric(merged["nasa_temp"], errors="coerce")
        )
        merged["obs_rhum"] = pd.to_numeric(merged["obs_rhum"], errors="coerce").combine_first(
            pd.to_numeric(merged["nasa_rhum"], errors="coerce")
        )
        merged["obs_wspd"] = pd.to_numeric(merged["obs_wspd"], errors="coerce").combine_first(
            pd.to_numeric(merged["nasa_wspd"], errors="coerce")
        )

        loaded_models: list[str] = []
        for model in ALL_MODELS:
            mdf = fetch_previous_runs_model(sid, info, model, args.start, args.end, cache_dir, args.sleep)
            if mdf is not None:
                merged = merged.merge(mdf, on="time_utc", how="left")
                loaded_models.append(model)

        merged = merged.sort_values("time_utc").reset_index(drop=True)
        aligned_path = out_dir / f"{sid}_aligned.csv"
        merged.to_csv(aligned_path, index=False)

        n_rows = int(len(merged))
        aifs_col = "temp_ecmwf_aifs025_single"
        manifest["stations"][sid] = {
            "name": info["name"],
            "zone": info["zone"],
            "lat": info["lat"],
            "lon": info["lon"],
            "elev_m": info["elev_m"],
            "radiusKm": info["radiusKm"],
            "rows": n_rows,
            "first": str(merged["time_utc"].iloc[0]) if n_rows else None,
            "last": str(merged["time_utc"].iloc[-1]) if n_rows else None,
            "modelsLoaded": loaded_models,
            "coverage": {
                "obs_temp": int(merged["obs_temp"].notna().sum()),
                "obs_rhum": int(merged["obs_rhum"].notna().sum()),
                "obs_wspd": int(merged["obs_wspd"].notna().sum()),
                "obs_prcp": int(merged["obs_prcp"].notna().sum()),
                "ecmwf_aifs025_single": int(merged[aifs_col].notna().sum()) if aifs_col in merged else 0,
            },
            "file": str(aligned_path).replace("\\", "/"),
        }
        print(
            f"  -> Saved {aligned_path} ({n_rows} rows, "
            f"models={len(loaded_models)}/{len(ALL_MODELS)}, "
            f"temp={manifest['stations'][sid]['coverage']['obs_temp']}, "
            f"prcp_imerg={manifest['stations'][sid]['coverage']['obs_prcp']}, "
            f"aifs={manifest['stations'][sid]['coverage']['ecmwf_aifs025_single']})"
        )

    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\nVietnam anchors manifest saved to {manifest_path}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Collect 12m strategic Vietnam anchors (mainland, highlands, islands)")
    parser.add_argument("--stations", default="all", help="Comma-separated anchor IDs or 'all'")
    parser.add_argument("--start", default="2025-03-01", help="Start date YYYY-MM-DD")
    parser.add_argument("--end", default="2026-02-25", help="End date YYYY-MM-DD")
    parser.add_argument("--out", default="raw/vietnam_anchors", help="Output directory")
    parser.add_argument("--sleep", type=float, default=1.2, help="Pause between Open-Meteo requests")
    args = parser.parse_args()
    collect(args)


if __name__ == "__main__":
    main()
