#!/usr/bin/env python3
"""
Phase 2: Download real historical hourly station observations from Meteostat Bulk v2
and align them with +24h lead forecasts (_previous_day1) from Open-Meteo Previous-Runs
for all 7 deterministic physics models plus ECMWF AIFS 0.25° AI (ecmwf_aifs025_single).
"""

from __future__ import annotations

import argparse
import csv
import gzip
import io
import json
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

import pandas as pd

if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

STATIONS: dict[str, dict[str, Any]] = {
    "caobang": {
        "name": "Cao Bằng",
        "wmo": "48808",
        "icao": None,
        "lat": 22.6700,
        "lon": 106.2500,
    },
    "langson": {
        "name": "Lạng Sơn",
        "wmo": "48830",
        "icao": None,
        "lat": 21.8300,
        "lon": 106.7700,
    },
    "sonla": {
        "name": "Sơn La",
        "wmo": "48806",
        "icao": None,
        "lat": 21.3300,
        "lon": 103.9000,
    },
    "hanoi": {
        "name": "Hà Nội (Nội Bài)",
        "wmo": "48820",
        "icao": "VVNB",
        "lat": 21.0285,
        "lon": 105.8542,
    },
    "haiphong": {
        "name": "Hải Phòng (Phù Liễn)",
        "wmo": "48826",
        "icao": None,
        "lat": 20.8000,
        "lon": 106.6300,
    },
    "thanhhoa": {
        "name": "Thanh Hóa",
        "wmo": "48840",
        "icao": None,
        "lat": 19.8000,
        "lon": 105.7800,
    },
    "vinh": {
        "name": "Vinh (Nghệ An)",
        "wmo": "48845",
        "icao": "VVVH",
        "lat": 18.7000,
        "lon": 105.6700,
    },
    "donghoi": {
        "name": "Đồng Hới (Quảng Bình)",
        "wmo": "48848",
        "icao": "VVDH",
        "lat": 17.5200,
        "lon": 106.5800,
    },
    "hue": {
        "name": "Huế (Phú Bài)",
        "wmo": "48852",
        "icao": "VVPB",
        "lat": 16.4015,
        "lon": 107.7026,
    },
    "danang": {
        "name": "Đà Nẵng",
        "wmo": "48855",
        "icao": "VVDN",
        "lat": 16.0544,
        "lon": 108.2022,
    },
    "pleiku": {
        "name": "Pleiku (Gia Lai)",
        "wmo": "48866",
        "icao": "VVPK",
        "lat": 13.9800,
        "lon": 108.0000,
    },
    "quynhon": {
        "name": "Quy Nhơn",
        "wmo": "48870",
        "icao": "VVQN",
        "lat": 13.7700,
        "lon": 109.2200,
    },
    "nhatrang": {
        "name": "Nha Trang",
        "wmo": "48877",
        "icao": "VVNT",
        "lat": 12.2395,
        "lon": 109.1960,
    },
    "phanthiet": {
        "name": "Phan Thiết (Bình Thuận)",
        "wmo": "48887",
        "icao": "VVPT",
        "lat": 10.9300,
        "lon": 108.1000,
    },
    "hcm": {
        "name": "TP. Hồ Chí Minh (Tân Sơn Nhất)",
        "wmo": "48900",
        "icao": "VVTS",
        "lat": 10.8231,
        "lon": 106.6297,
    },
    "phuquoc": {
        "name": "Phú Quốc (Kiên Giang)",
        "wmo": "48917",
        "icao": "VVPQ",
        "lat": 10.2200,
        "lon": 103.9700,
    },
    "camau": {
        "name": "Cà Mau",
        "wmo": "48914",
        "icao": "VVCM",
        "lat": 9.1700,
        "lon": 105.1700,
    },
}

PHYSICS_MODELS = [
    "ecmwf_ifs025",
    "gfs_global",
    "icon_global",
    "jma_seamless",
    "gem_seamless",
    "meteofrance_seamless",
    "ukmo_seamless",
]
AI_MODELS = ["ecmwf_aifs025_single"]
ALL_MODELS = PHYSICS_MODELS + AI_MODELS

HOURLY_VAR_MAP = {
    "temperature_2m_previous_day1": "temp",
    "relative_humidity_2m_previous_day1": "rhum",
    "precipitation_previous_day1": "prcp",
    "wind_speed_10m_previous_day1": "wspd",
    "pressure_msl_previous_day1": "pres",
    "cloud_cover_previous_day1": "cloud",
}

METEOSTAT_COLS = [
    "date",
    "hour",
    "temp",
    "dwpt",
    "rhum",
    "prcp",
    "snow",
    "wdir",
    "wspd",
    "wpgt",
    "pres",
    "tsun",
    "coco",
]

USER_AGENT = "ATMOS-AI-Research/1.0"


def fetch_bytes(url: str, timeout: int = 45, retries: int = 3) -> bytes:
    """Fetch raw bytes with exponential backoff retries."""
    backoffs = [5, 15, 30]
    last_err: Exception | None = None
    for attempt in range(retries + 1):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return resp.read()
        except (urllib.error.HTTPError, urllib.error.URLError, TimeoutError, OSError) as exc:
            last_err = exc
            if isinstance(exc, urllib.error.HTTPError) and exc.code == 404:
                raise
            if attempt < retries:
                wait_s = backoffs[min(attempt, len(backoffs) - 1)]
                print(f"    retry {attempt + 1}/{retries} after {wait_s}s ({exc})")
                time.sleep(wait_s)
    assert last_err is not None
    raise last_err


def _to_float(val: str) -> float | None:
    s = val.strip()
    if not s:
        return None
    try:
        return float(s)
    except ValueError:
        return None


def fetch_meteostat_station(
    sid: str,
    info: dict[str, Any],
    start: str,
    end: str,
    cache_dir: Path,
) -> pd.DataFrame:
    """Download/cache Meteostat Bulk v2 hourly gzipped CSV and parse into clean obs columns."""
    wmo = info["wmo"]
    cache_file = cache_dir / f"meteostat_{wmo}.csv.gz"
    if cache_file.exists() and cache_file.stat().st_size > 0:
        gz_bytes = cache_file.read_bytes()
    else:
        url = f"https://bulk.meteostat.net/v2/hourly/{wmo}.csv.gz"
        print(f"  [Meteostat] Downloading {sid} ({wmo})...")
        gz_bytes = fetch_bytes(url, timeout=45, retries=3)
        cache_file.write_bytes(gz_bytes)

    text = gzip.decompress(gz_bytes).decode("utf-8", errors="replace")
    rows: list[dict[str, Any]] = []
    reader = csv.reader(io.StringIO(text))
    for parts in reader:
        if len(parts) < 11:
            continue
        date_str = parts[0].strip()
        if not (start <= date_str <= end):
            continue
        hour_str = parts[1].strip()
        if not hour_str.isdigit():
            continue
        hour_int = int(hour_str)
        if not (0 <= hour_int <= 23):
            continue
        # Normalize to Open-Meteo ISO format YYYY-MM-DDTHH:00 (UTC)
        rows.append(
            {
                "time_utc": f"{date_str}T{hour_int:02d}:00",
                "obs_temp": _to_float(parts[2]),
                "obs_dwpt": _to_float(parts[3]),
                "obs_rhum": _to_float(parts[4]),
                "obs_prcp": _to_float(parts[5]),
                "obs_wdir": _to_float(parts[7]),
                "obs_wspd": _to_float(parts[8]),
                "obs_pres": _to_float(parts[10]),
            }
        )

    df = pd.DataFrame(rows)
    if df.empty:
        raise RuntimeError(f"Meteostat returned 0 rows for {sid} ({wmo}) in {start}..{end}")
    df = df.drop_duplicates(subset=["time_utc"]).sort_values("time_utc").reset_index(drop=True)
    return df


def _fetch_previous_runs_chunk(
    sid: str,
    info: dict[str, Any],
    model: str,
    start: str,
    end: str,
    cache_dir: Path,
    sleep_s: float,
) -> pd.DataFrame | None:
    """Fetch 1 model's +24h lead (_previous_day1) hourly series for a single contiguous chunk."""
    cache_file = cache_dir / f"prev_{sid}_{model}_{start}_{end}.json"
    data: dict[str, Any] | None = None
    if cache_file.exists() and cache_file.stat().st_size > 100:
        try:
            data = json.loads(cache_file.read_text(encoding="utf-8"))
        except Exception:
            data = None

    if data is None:
        params = urllib.parse.urlencode(
            {
                "latitude": info["lat"],
                "longitude": info["lon"],
                "start_date": start,
                "end_date": end,
                "hourly": ",".join(HOURLY_VAR_MAP.keys()),
                "models": model,
                "timezone": "GMT",
            }
        )
        url = f"https://previous-runs-api.open-meteo.com/v1/forecast?{params}"
        print(f"  [Open-Meteo] Fetching {sid} · {model} ({start}..{end})...")
        try:
            raw = fetch_bytes(url, timeout=45, retries=3)
            data = json.loads(raw.decode("utf-8"))
            if "hourly" not in data or not data["hourly"].get("time"):
                raise ValueError(f"Missing hourly payload for {sid}/{model}: {str(data)[:160]}")
            cache_file.write_text(json.dumps(data), encoding="utf-8")
            time.sleep(sleep_s)
        except Exception as exc:
            print(f"  [WARN] Skipping {sid}/{model} ({start}..{end}): {exc}")
            return None

    hourly = data.get("hourly", {})
    times = hourly.get("time", [])
    if not times:
        return None
    out: dict[str, Any] = {"time_utc": [str(t)[:16] for t in times]}
    for api_col, short_var in HOURLY_VAR_MAP.items():
        vals = hourly.get(api_col)
        if vals is None:
            vals = hourly.get(f"{api_col}_{model}")
        if vals is None:
            vals = [None] * len(times)
        out[f"{short_var}_{model}"] = vals
    return pd.DataFrame(out).drop_duplicates(subset=["time_utc"])


def fetch_previous_runs_model(
    sid: str,
    info: dict[str, Any],
    model: str,
    start: str,
    end: str,
    cache_dir: Path,
    sleep_s: float = 1.5,
) -> pd.DataFrame | None:
    """Fetch 1 model's +24h lead series, splitting 12m requests at 2025-09-01 to reuse cached 6m chunks."""
    start_dt = pd.Timestamp(start)
    end_dt = pd.Timestamp(end)
    if (end_dt - start_dt).days > 190 and start < "2025-09-01" <= end:
        chunks = [(start, "2025-08-31"), ("2025-09-01", end)]
    else:
        chunks = [(start, end)]

    frames = []
    for c_start, c_end in chunks:
        df_c = _fetch_previous_runs_chunk(sid, info, model, c_start, c_end, cache_dir, sleep_s)
        if df_c is not None and not df_c.empty:
            frames.append(df_c)
    if not frames:
        return None
    if len(frames) == 1:
        return frames[0]
    return pd.concat(frames, ignore_index=True).drop_duplicates(subset=["time_utc"]).sort_values("time_utc")


def fetch_live_metar(out_dir: Path) -> dict[str, Any]:
    """Best-effort live AviationWeather METAR snapshot for VN stations."""
    icaos = ",".join(v["icao"] for v in STATIONS.values() if v.get("icao"))
    if not icaos:
        return {"ok": False, "error": "No ICAO codes"}
    url = f"https://aviationweather.gov/api/data/metar?ids={icaos}&hours=24&format=json"
    out_path = out_dir / "live_metar.json"
    try:
        raw = fetch_bytes(url, timeout=20, retries=2)
        items = json.loads(raw.decode("utf-8"))
        out_path.write_text(json.dumps(items, ensure_ascii=False, indent=2), encoding="utf-8")
        return {"ok": True, "count": len(items), "path": str(out_path)}
    except Exception as exc:
        print(f"  [WARN] Live METAR snapshot failed (non-fatal): {exc}")
        return {"ok": False, "error": str(exc)}


def collect(args: argparse.Namespace) -> None:
    out_dir = Path(args.out)
    cache_dir = out_dir / "cache"
    out_dir.mkdir(parents=True, exist_ok=True)
    cache_dir.mkdir(parents=True, exist_ok=True)

    selected = (
        list(STATIONS.keys())
        if args.stations.strip().lower() == "all"
        else [s.strip() for s in args.stations.split(",") if s.strip()]
    )
    unknown = [s for s in selected if s not in STATIONS]
    if unknown:
        raise SystemExit(f"Unknown station ids: {unknown}. Valid: {list(STATIONS.keys())}")

    manifest: dict[str, Any] = {
        "generatedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "startDate": args.start,
        "endDate": args.end,
        "models": {"physics": PHYSICS_MODELS, "ai": AI_MODELS},
        "stations": {},
    }

    for sid in selected:
        info = STATIONS[sid]
        print(f"\n=== Collecting {sid}: {info['name']} (WMO {info['wmo']}) ===")
        obs_df = fetch_meteostat_station(sid, info, args.start, args.end, cache_dir)
        merged = obs_df.copy()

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
            "wmo": info["wmo"],
            "icao": info["icao"],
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
            f"obs_temp={manifest['stations'][sid]['coverage']['obs_temp']}, "
            f"obs_prcp={manifest['stations'][sid]['coverage']['obs_prcp']}, "
            f"aifs={manifest['stations'][sid]['coverage']['ecmwf_aifs025_single']})"
        )

    if args.live_metar:
        manifest["liveMetar"] = fetch_live_metar(out_dir)

    manifest_path = out_dir / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\nManifest saved to {manifest_path}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Collect real historical station obs + Open-Meteo previous-runs forecasts")
    parser.add_argument("--start", default="2025-03-01", help="Start UTC date YYYY-MM-DD")
    parser.add_argument("--end", default="2026-02-25", help="End UTC date YYYY-MM-DD")
    parser.add_argument("--stations", default="all", help="Comma-separated station IDs or 'all'")
    parser.add_argument("--sleep", type=float, default=1.5, help="Polite sleep seconds between uncached API calls")
    parser.add_argument("--out", default="raw/ground_history", help="Output directory")
    parser.add_argument("--no-live-metar", dest="live_metar", action="store_false", help="Skip live METAR fetch")
    parser.set_defaults(live_metar=True)
    collect(parser.parse_args())


if __name__ == "__main__":
    main()
