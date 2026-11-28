#!/usr/bin/env python3
"""
Official partner REST client for WATEC VRain Open API (https://dev.vrain.vn/#apistation_get).

Notes from official VRain Open API documentation:
  - VRain Open API does NOT support browser CORS, so requests must run server-side (Python/Node CLI).
  - Every HTTPS request requires a partner API key via header `x-api-key`
    (the `123456` shown on dev.vrain.vn is an illustrative docs placeholder only).
  - Documented endpoint: GET https://openapi.vrain.vn/v1/stations/stats
  - Mutually exclusive parameters:
      * last_x_records=<N>  (default: 10)
      * start_time="yyyy-MM-dd HH:mm:ss" & end_time="yyyy-MM-dd HH:mm:ss" (span <= 7 days)
  - Response format:
      { "<Station Name>": [{ "time_point": "HH:mm dd/MM", "depth": 10.0 }, ...], ... }
"""

from __future__ import annotations

import argparse
import csv
import datetime as dt
import json
import os
import re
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

OFFICIAL_STATS_URL = "https://openapi.vrain.vn/v1/stations/stats"
MAX_CHUNK_DAYS = 7
TIME_POINT_RE = re.compile(r"^(\d{2}):(\d{2})\s+(\d{2})/(\d{2})$")


def date_chunks(start_str: str, end_str: str, max_days: int = MAX_CHUNK_DAYS) -> list[tuple[str, str]]:
    """Split YYYY-MM-DD..YYYY-MM-DD into <= max_days windows formatted as yyyy-MM-dd HH:mm:ss."""
    s = dt.date.fromisoformat(start_str)
    e = dt.date.fromisoformat(end_str)
    if s > e:
        raise ValueError(f"start ({start_str}) > end ({end_str})")
    chunks: list[tuple[str, str]] = []
    cur = s
    while cur <= e:
        nxt = min(e, cur + dt.timedelta(days=max_days - 1))
        chunks.append((f"{cur.isoformat()} 00:00:00", f"{nxt.isoformat()} 23:59:59"))
        cur = nxt + dt.timedelta(days=1)
    return chunks


def fetch_vrain_stats(url: str, api_key: str, params: dict[str, Any]) -> Any:
    """Call GET /v1/stations/stats over HTTPS with `x-api-key` authentication."""
    full_url = url.split("?")[0] + "?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(
        full_url,
        headers={
            "x-api-key": api_key,
            "Content-Type": "application/json; charset=utf-8",
            "Accept": "application/json",
            "User-Agent": "ATMOS-Vrain-Client/1.0",
        },
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.loads(resp.read().decode("utf-8"))


def normalize_time_point(raw_tp: str, ref_date: dt.date) -> str:
    """Convert 'HH:mm dd/MM' into 'YYYY-MM-DD HH:MM' handling Dec/Jan rollover cleanly."""
    tp = str(raw_tp or "").strip()
    m = TIME_POINT_RE.match(tp)
    if not m:
        return tp
    hh, mm, dd, mo = int(m.group(1)), int(m.group(2)), int(m.group(3)), int(m.group(4))
    year = ref_date.year
    # If querying in January and seeing December records, assign previous year (or vice versa)
    if ref_date.month == 1 and mo == 12:
        year -= 1
    elif ref_date.month == 12 and mo == 1:
        year += 1
    return f"{year:04d}-{mo:02d}-{dd:02d} {hh:02d}:{mm:02d}"


def parse_vrain_stats_payload(
    payload: Any,
    ref_date: dt.date | None = None,
    station_filters: list[str] | None = None,
) -> list[dict[str, Any]]:
    """Parse official `{station_name: [{time_point, depth}]}` response into flat clean rows."""
    rdate = ref_date or dt.date.today()
    filters = [f.strip().lower() for f in (station_filters or []) if f.strip()]
    rows: list[dict[str, Any]] = []

    if isinstance(payload, dict):
        # Unwrap optional {"data": {...}} envelope if a proxy wraps it
        mapping = payload.get("data") if ("data" in payload and isinstance(payload["data"], (dict, list))) else payload
        if isinstance(mapping, dict):
            for st_name, series in mapping.items():
                if not isinstance(series, list):
                    continue
                if filters and not any(f in st_name.lower() for f in filters):
                    continue
                for rec in series:
                    if not isinstance(rec, dict):
                        continue
                    depth = rec.get("depth", rec.get("rainfall", rec.get("value")))
                    if depth is None:
                        continue
                    tp = rec.get("time_point") or rec.get("time") or ""
                    rows.append(
                        {
                            "time_vn": normalize_time_point(str(tp), rdate),
                            "station_name": st_name,
                            "depth_mm": float(depth),
                        }
                    )
            rows.sort(key=lambda r: (r["station_name"], r["time_vn"]))
            return rows

    if isinstance(payload, list):
        for item in payload:
            if not isinstance(item, dict):
                continue
            st_name = str(item.get("station_name") or item.get("name") or item.get("station_id") or "").strip()
            if not st_name or (filters and not any(f in st_name.lower() for f in filters)):
                continue
            depth = item.get("depth", item.get("rainfall", item.get("value")))
            if depth is None:
                continue
            tp = item.get("time_point") or item.get("time") or ""
            rows.append(
                {
                    "time_vn": normalize_time_point(str(tp), rdate),
                    "station_name": st_name,
                    "depth_mm": float(depth),
                }
            )
    rows.sort(key=lambda r: (r["station_name"], r["time_vn"]))
    return rows


def main() -> None:
    parser = argparse.ArgumentParser(description="Official WATEC VRain Open API client (dev.vrain.vn/#apistation_get)")
    parser.add_argument("--endpoint", default=os.environ.get("VRAIN_API_URL", OFFICIAL_STATS_URL))
    parser.add_argument("--api-key", default=os.environ.get("VRAIN_API_KEY", ""))
    parser.add_argument("--start", default=None, help="Start date YYYY-MM-DD (mutually exclusive with --last-x-records)")
    parser.add_argument("--end", default=None, help="End date YYYY-MM-DD (default: today when --start is given)")
    parser.add_argument("--last-x-records", type=int, default=None, help="Latest N records per station (mutually exclusive with --start)")
    parser.add_argument("--station-filter", default="", help="Optional comma-separated substrings to filter station names")
    parser.add_argument("--out", default="raw/vrain_obs")
    parser.add_argument("--dry-run", action="store_true", help="Print official curl-equivalent calls & test schema parser")
    args = parser.parse_args()

    if args.last_x_records is not None and (args.start is not None or args.end is not None):
        raise SystemExit("Spec error (dev.vrain.vn): start_time and last_x_records cannot be used together in the same request.")

    station_filters = [s.strip() for s in args.station_filter.split(",") if s.strip()]
    use_last_x = args.last_x_records is not None or (args.start is None and args.end is None)
    last_n = args.last_x_records if args.last_x_records is not None else 10

    chunks: list[tuple[str, str]] = []
    if not use_last_x:
        start_s = args.start or (dt.date.today() - dt.timedelta(days=6)).isoformat()
        end_s = args.end or dt.date.today().isoformat()
        chunks = date_chunks(start_s, end_s, MAX_CHUNK_DAYS)

    if args.dry_run:
        print("=== VRain Open API Dry-Run (https://dev.vrain.vn/#apistation_get) ===")
        print(f"Endpoint : GET {args.endpoint}")
        print("Headers  : x-api-key: <VRAIN_API_KEY> | Content-Type: application/json; charset=utf-8")
        if use_last_x:
            qs = urllib.parse.urlencode({"last_x_records": last_n})
            print(f"Call 1/1 : {args.endpoint}?{qs}")
        else:
            print(f"Windows  : {len(chunks)} chunk(s) <= {MAX_CHUNK_DAYS} days")
            for idx, (st, en) in enumerate(chunks, 1):
                qs = urllib.parse.urlencode({"start_time": st, "end_time": en})
                print(f"Call {idx}/{len(chunks)} : {args.endpoint}?{qs}")

        # Verify parser against exact sample payload published on https://dev.vrain.vn/#apistation_get
        sample = {
            "Station A": [{"time_point": "16:00 09/11", "depth": 10.0}, {"time_point": "15:00 09/11", "depth": 12.0}],
            "Station B": [{"time_point": "16:00 09/11", "depth": 0}],
        }
        parsed = parse_vrain_stats_payload(sample, ref_date=dt.date(2026, 11, 9), station_filters=station_filters)
        print(f"Parser OK: {len(parsed)} row(s) -> {parsed[:2]}")
        return

    if not args.api_key:
        print(
            "Missing VRAIN_API_KEY. Set VRAIN_API_KEY env var or pass --api-key with your\n"
            "WATEC partner key (note: `123456` on dev.vrain.vn is only a documentation placeholder).\n"
            "Run with --dry-run to verify endpoint parameters and parser."
        )
        return

    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)
    all_rows: list[dict[str, Any]] = []

    try:
        if use_last_x:
            payload = fetch_vrain_stats(args.endpoint, args.api_key, {"last_x_records": last_n})
            all_rows.extend(parse_vrain_stats_payload(payload, dt.date.today(), station_filters))
        else:
            for st, en in chunks:
                ref_d = dt.date.fromisoformat(en[:10])
                payload = fetch_vrain_stats(args.endpoint, args.api_key, {"start_time": st, "end_time": en})
                all_rows.extend(parse_vrain_stats_payload(payload, ref_d, station_filters))
    except urllib.error.HTTPError as exc:
        err_body = exc.read().decode("utf-8", errors="replace")[:300]
        raise SystemExit(f"VRain API failed ({exc.code}): {err_body}")

    # Deduplicate (station_name, time_vn) in chronological order
    dedup: dict[tuple[str, str], dict[str, Any]] = {}
    for row in all_rows:
        dedup[(row["station_name"], row["time_vn"])] = row
    final_rows = sorted(dedup.values(), key=lambda r: (r["station_name"], r["time_vn"]))

    csv_path = out_dir / "vrain_stations_stats.csv"
    with open(csv_path, "w", newline="", encoding="utf-8") as fh:
        writer = csv.DictWriter(fh, fieldnames=["time_vn", "station_name", "depth_mm"])
        writer.writeheader()
        writer.writerows(final_rows)
    print(f"Exported {len(final_rows)} VRain records across {len({r['station_name'] for r in final_rows})} station(s) -> {csv_path}")


if __name__ == "__main__":
    main()
