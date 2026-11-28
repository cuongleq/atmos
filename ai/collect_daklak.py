#!/usr/bin/env python3
"""
Collect 12 months of hourly reference observations + multi-model +24h forecasts
for 6 representative sub-regions of the merged Dak Lak province (Dak Lak + Phu Yen):
  - High-resolution ECMWF ERA5-Land 9km (temp, relative humidity, dew point)
  - ECMWF ERA5 Seamless (10m wind speed, fallback temp/rhum for coastal cells)
  - NASA POWER Hourly (GPM IMERG satellite precipitation PRECTOTCORR, plus T2M/RH2M/WS10M)
  - Open-Meteo Previous-Runs (+24h lead _previous_day1) for 7 physics models + ECMWF AIFS 0.25°
"""

from __future__ import annotations

import argparse
import json
import sys
import time
import urllib.parse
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
    fetch_bytes,
    fetch_previous_runs_model,
)

DAKLAK_SUBREGIONS: dict[str, dict[str, Any]] = {
    "dl_bmt": {
        "name": "Buôn Ma Thuột (Tây Nguyên)",
        "lat": 12.6675,
        "lon": 108.0378,
        "zone": "Cao nguyên trung tâm",
    },
    "dl_buonho": {
        "name": "Buôn Hồ (Bắc Đắk Lắk)",
        "lat": 12.9195,
        "lon": 108.2630,
        "zone": "Cao nguyên phía Bắc",
    },
    "dl_mdrak": {
        "name": "M'Đrắk (Đông Trường Sơn)",
        "lat": 12.7420,
        "lon": 108.7650,
        "zone": "Đèo Phượng Hoàng · giáp duyên hải",
    },
    "dl_songhinh": {
        "name": "Sông Hinh (Trung du Đắk Lắk mới)",
        "lat": 12.9780,
        "lon": 108.9260,
        "zone": "Lưu vực sông Ba · chuyển tiếp núi–biển",
    },
    "dl_tuyhoa": {
        "name": "Tuy Hòa (Ven biển Đắk Lắk mới)",
        "lat": 13.0955,
        "lon": 109.3209,
        "zone": "Đồng bằng ven biển Phú Yên cũ",
    },
    "dl_songcau": {
        "name": "P. Sông Cầu (Vịnh Xuân Đài)",
        "lat": 13.4556,
        "lon": 109.2235,
        "zone": "Ven biển phía Đông Bắc",
    },
}


def fetch_json_cached(url: str, cache_file: Path, label: str, timeout: int = 35, sleep_s: float = 0.8) -> dict[str, Any]:
    if cache_file.exists() and cache_file.stat().st_size > 100:
        try:
            return json.loads(cache_file.read_text(encoding="utf-8"))
        except Exception:
            pass
    print(f"  {label}...")
    raw = fetch_bytes(url, timeout=timeout, retries=3)
    data = json.loads(raw.decode("utf-8"))
    cache_file.write_text(json.dumps(data), encoding="utf-8")
    if sleep_s > 0:
        time.sleep(sleep_s)
    return data


def fetch_era5_reference(
    sid: str,
    info: dict[str, Any],
    start: str,
    end: str,
    cache_dir: Path,
) -> pd.DataFrame:
    """Fetch ERA5-Land 9km (temp/rhum/dwpt) and ERA5 Seamless (wind + coastal fallback)."""
    p_land = urllib.parse.urlencode(
        {
            "latitude": info["lat"],
            "longitude": info["lon"],
            "start_date": start,
            "end_date": end,
            "hourly": "temperature_2m,relative_humidity_2m,dew_point_2m",
            "models": "era5_land",
            "timezone": "GMT",
        }
    )
    land_data = fetch_json_cached(
        f"https://archive-api.open-meteo.com/v1/archive?{p_land}",
        cache_dir / f"era5land_{sid}_{start}_{end}.json",
        f"[ERA5-Land 9km] Fetching {sid} ({start}..{end})",
    )

    p_seam = urllib.parse.urlencode(
        {
            "latitude": info["lat"],
            "longitude": info["lon"],
            "start_date": start,
            "end_date": end,
            "hourly": "temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation",
            "models": "era5_seamless",
            "timezone": "GMT",
        }
    )
    seam_data = fetch_json_cached(
        f"https://archive-api.open-meteo.com/v1/archive?{p_seam}",
        cache_dir / f"era5seam_{sid}_{start}_{end}.json",
        f"[ERA5 Seamless] Fetching {sid} ({start}..{end})",
    )

    hl = land_data.get("hourly", {})
    hs = seam_data.get("hourly", {})
    times = [str(t)[:16] for t in (hl.get("time") or hs.get("time") or [])]
    df_land = pd.DataFrame(
        {
            "time_utc": [str(t)[:16] for t in hl.get("time", [])],
            "land_temp": hl.get("temperature_2m", []),
            "land_rhum": hl.get("relative_humidity_2m", []),
            "obs_dwpt": hl.get("dew_point_2m", []),
        }
    )
    df_seam = pd.DataFrame(
        {
            "time_utc": [str(t)[:16] for t in hs.get("time", [])],
            "seam_temp": hs.get("temperature_2m", []),
            "seam_rhum": hs.get("relative_humidity_2m", []),
            "obs_wspd": hs.get("wind_speed_10m", []),
            "era5_prcp": hs.get("precipitation", []),
        }
    )
    merged = pd.merge(df_land, df_seam, on="time_utc", how="outer").sort_values("time_utc").reset_index(drop=True)
    if merged.empty and times:
        merged = pd.DataFrame({"time_utc": times})
    # Prefer ERA5-Land 9km; fill with ERA5 Seamless only if ocean/land-mask cell returned null
    merged["obs_temp"] = pd.to_numeric(merged["land_temp"], errors="coerce").combine_first(
        pd.to_numeric(merged["seam_temp"], errors="coerce")
    )
    merged["obs_rhum"] = pd.to_numeric(merged["land_rhum"], errors="coerce").combine_first(
        pd.to_numeric(merged["seam_rhum"], errors="coerce")
    )
    return merged[["time_utc", "obs_temp", "obs_rhum", "obs_dwpt", "obs_wspd", "era5_prcp"]]


def fetch_nasa_power(
    sid: str,
    info: dict[str, Any],
    start: str,
    end: str,
    cache_dir: Path,
) -> pd.DataFrame:
    """Fetch NASA POWER hourly GPM IMERG satellite precipitation & surface meteorology."""
    s_compact = start.replace("-", "")
    e_compact = end.replace("-", "")
    url = (
        f"https://power.larc.nasa.gov/api/temporal/hourly/point"
        f"?parameters=T2M,RH2M,PRECTOTCORR,WS10M"
        f"&community=RE&longitude={info['lon']}&latitude={info['lat']}"
        f"&start={s_compact}&end={e_compact}&format=JSON"
    )
    data = fetch_json_cached(
        url,
        cache_dir / f"nasa_power_{sid}_{start}_{end}.json",
        f"[NASA POWER + GPM IMERG] Fetching {sid} ({start}..{end})",
        timeout=40,
        sleep_s=0.6,
    )
    param = data.get("properties", {}).get("parameter", {})
    pr = param.get("PRECTOTCORR", {})
    t2 = param.get("T2M", {})
    rh = param.get("RH2M", {})
    ws = param.get("WS10M", {})

    def clean(val: Any, mult: float = 1.0) -> float | None:
        if val is None:
            return None
        try:
            f = float(val)
            if f <= -900.0:
                return None
            return f * mult
        except (TypeError, ValueError):
            return None

    rows = []
    for k in sorted(pr.keys()):
        if len(k) != 10 or not k.isdigit():
            continue
        ts = f"{k[0:4]}-{k[4:6]}-{k[6:8]}T{k[8:10]}:00"
        rows.append(
            {
                "time_utc": ts,
                "obs_prcp": clean(pr.get(k)),
                "nasa_temp": clean(t2.get(k)),
                "nasa_rhum": clean(rh.get(k)),
                "nasa_wspd": clean(ws.get(k), 3.6),
            }
        )
    return pd.DataFrame(rows).drop_duplicates(subset=["time_utc"]).sort_values("time_utc").reset_index(drop=True)


def collect(args: argparse.Namespace) -> None:
    out_dir = Path(args.out)
    cache_dir = out_dir / "cache"
    out_dir.mkdir(parents=True, exist_ok=True)
    cache_dir.mkdir(parents=True, exist_ok=True)

    selected = (
        list(DAKLAK_SUBREGIONS.keys())
        if args.stations.strip().lower() == "all"
        else [s.strip() for s in args.stations.split(",") if s.strip()]
    )
    unknown = [s for s in selected if s not in DAKLAK_SUBREGIONS]
    if unknown:
        raise SystemExit(f"Unknown subregion ids: {unknown}. Valid: {list(DAKLAK_SUBREGIONS.keys())}")

    manifest: dict[str, Any] = {
        "generatedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "province": "Đắk Lắk mới (Đắk Lắk + Phú Yên)",
        "startDate": args.start,
        "endDate": args.end,
        "models": {"physics": PHYSICS_MODELS, "ai": AI_MODELS},
        "stations": {},
    }

    for sid in selected:
        info = DAKLAK_SUBREGIONS[sid]
        print(f"\n=== Collecting Dak Lak Sub-region {sid}: {info['name']} ===")
        era_df = fetch_era5_reference(sid, info, args.start, args.end, cache_dir)
        nasa_df = fetch_nasa_power(sid, info, args.start, args.end, cache_dir)
        merged = era_df.merge(nasa_df, on="time_utc", how="inner")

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
            f"temp={manifest['stations'][sid]['coverage']['obs_temp']}, "
            f"prcp_imerg={manifest['stations'][sid]['coverage']['obs_prcp']}, "
            f"aifs={manifest['stations'][sid]['coverage']['ecmwf_aifs025_single']})"
        )

    manifest_path = out_dir / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\nDak Lak manifest saved to {manifest_path}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Collect 12m Dak Lak province sub-region reference obs + forecasts")
    parser.add_argument("--start", default="2025-03-01", help="Start UTC date YYYY-MM-DD")
    parser.add_argument("--end", default="2026-02-25", help="End UTC date YYYY-MM-DD")
    parser.add_argument("--stations", default="all", help="Comma-separated sub-region IDs or 'all'")
    parser.add_argument("--sleep", type=float, default=1.5, help="Polite sleep seconds between uncached API calls")
    parser.add_argument("--out", default="raw/daklak_obs", help="Output directory")
    collect(parser.parse_args())


if __name__ == "__main__":
    main()
