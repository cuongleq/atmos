#!/usr/bin/env python3
"""
Sanctioned partner REST client for WATEC Vrain Open API (dev.vrain.vn / openapi.vrain.vn).

Requires an official partner API Key obtained from WATEC (passed via VRAIN_API_KEY
environment variable or --api-key) sent over HTTPS using header `x-api-key`.
Automatically splits queries into <= 7-day chunks per Vrain API rate/window limits and
exports standardized station rainfall CSVs for Dak Lak & Phu Yen (new Dak Lak province).
"""

from __future__ import annotations

import argparse
import csv
import datetime as dt
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

DEFAULT_BASE_URL = "https://openapi.vrain.vn/v1"
DEFAULT_PROVINCES = ["Đắk Lắk", "Phú Yên"]
MAX_CHUNK_DAYS = 7


def date_chunks(start_str: str, end_str: str, max_days: int = MAX_CHUNK_DAYS) -> list[tuple[str, str]]:
    """Split YYYY-MM-DD..YYYY-MM-DD into <= max_days slices per Vrain API rules."""
    s = dt.date.fromisoformat(start_str)
    e = dt.date.fromisoformat(end_str)
    if s > e:
        raise ValueError(f"start ({start_str}) > end ({end_str})")
    chunks: list[tuple[str, str]] = []
    cur = s
    while cur <= e:
        nxt = min(e, cur + dt.timedelta(days=max_days - 1))
        chunks.append((cur.isoformat(), nxt.isoformat()))
        cur = nxt + dt.timedelta(days=1)
    return chunks


def api_get(base_url: str, path: str, api_key: str, params: dict[str, Any] | None = None) -> Any:
    url = base_url.rstrip("/") + "/" + path.lstrip("/")
    if params:
        url += "?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(
        url,
        headers={
            "x-api-key": api_key,
            "Content-Type": "application/json",
            "Accept": "application/json",
            "User-Agent": "ATMOS-Vrain-Client/1.0",
        },
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.loads(resp.read().decode("utf-8"))


def normalize_station_row(st: dict[str, Any], rec: dict[str, Any]) -> dict[str, Any]:
    ts = str(rec.get("time") or rec.get("datetime") or rec.get("timestamp") or "")[:16].replace(" ", "T")
    rain = rec.get("rainfall", rec.get("rain", rec.get("value", rec.get("total"))))
    return {
        "time_utc": ts,
        "station_id": st.get("id") or st.get("station_id") or st.get("code"),
        "station_name": st.get("name") or st.get("station_name") or "",
        "province": st.get("province") or st.get("province_name") or "",
        "lat": st.get("lat") or st.get("latitude") or "",
        "lon": st.get("lon") or st.get("longitude") or "",
        "obs_prcp": rain if rain is not None else "",
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Sanctioned WATEC Vrain Open API rainfall collector")
    parser.add_argument("--base-url", default=os.environ.get("VRAIN_API_BASE", DEFAULT_BASE_URL))
    parser.add_argument("--api-key", default=os.environ.get("VRAIN_API_KEY", ""))
    parser.add_argument("--start", default=(dt.date.today() - dt.timedelta(days=14)).isoformat())
    parser.add_argument("--end", default=dt.date.today().isoformat())
    parser.add_argument("--provinces", default=",".join(DEFAULT_PROVINCES))
    parser.add_argument("--out", default="raw/vrain_obs")
    parser.add_argument("--dry-run", action="store_true", help="Print planned chunked API calls & schema without sending")
    args = parser.parse_args()

    provinces = [p.strip().lower() for p in args.provinces.split(",") if p.strip()]
    chunks = date_chunks(args.start, args.end, MAX_CHUNK_DAYS)

    if args.dry_run:
        print("=== Vrain Open API Dry-Run Plan ===")
        print(f"Base URL : {args.base_url}")
        print(f"Header   : x-api-key: <VRAIN_API_KEY> | Accept: application/json")
        print(f"Provinces: {', '.join(provinces)}")
        print(f"Chunks   : {len(chunks)} window(s) of <= {MAX_CHUNK_DAYS} days: {chunks}")
        print("Planned endpoints:")
        print(f"  1) GET {args.base_url.rstrip('/')}/stations")
        for c0, c1 in chunks:
            print(f"  2) GET {args.base_url.rstrip('/')}/stations/stats?start_time={c0}T00:00:00Z&end_time={c1}T23:59:59Z")
        print(f"Output CSV schema -> {args.out}/daklak_vrain_rainfall.csv:")
        print("  time_utc,station_id,station_name,province,lat,lon,obs_prcp")
        return

    if not args.api_key:
        print(
            "Missing VRAIN_API_KEY. Set VRAIN_API_KEY env var or pass --api-key with an official\n"
            "WATEC partner key from https://dev.vrain.vn/ (or run with --dry-run to inspect the plan)."
        )
        return

    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)

    try:
        st_payload = api_get(args.base_url, "/stations", args.api_key)
    except urllib.error.HTTPError as exc:
        raise SystemExit(f"Vrain API /stations failed ({exc.code}): {exc.read().decode('utf-8', errors='replace')[:200]}")

    stations_raw = st_payload.get("data", st_payload) if isinstance(st_payload, dict) else st_payload
    filtered = []
    for st in stations_raw or []:
        prov = str(st.get("province") or st.get("province_name") or "").lower()
        if any(p in prov for p in provinces):
            filtered.append(st)
    print(f"Matched {len(filtered)} Vrain station(s) for {', '.join(provinces)}")

    out_rows: list[dict[str, Any]] = []
    for c0, c1 in chunks:
        stats_payload = api_get(
            args.base_url,
            "/stations/stats",
            args.api_key,
            params={
                "start_time": f"{c0}T00:00:00Z",
                "end_time": f"{c1}T23:59:59Z",
            },
        )
        items = stats_payload.get("data", stats_payload) if isinstance(stats_payload, dict) else stats_payload
        by_id = {str(s.get("id") or s.get("station_id") or s.get("code")): s for s in filtered}
        for item in items or []:
            sid = str(item.get("station_id") or item.get("id") or item.get("code") or "")
            if sid not in by_id:
                continue
            series = item.get("records") or item.get("data") or item.get("hourly") or [item]
            for rec in series:
                out_rows.append(normalize_station_row(by_id[sid], rec))

    csv_path = out_dir / "daklak_vrain_rainfall.csv"
    fields = ["time_utc", "station_id", "station_name", "province", "lat", "lon", "obs_prcp"]
    with open(csv_path, "w", newline="", encoding="utf-8") as fh:
        writer = csv.DictWriter(fh, fieldnames=fields)
        writer.writeheader()
        writer.writerows(out_rows)
    print(f"Exported {len(out_rows)} Vrain observation rows to {csv_path}")


if __name__ == "__main__":
    main()
