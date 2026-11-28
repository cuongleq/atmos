#!/usr/bin/env python3
"""
Collect a complete, compact Vietnam named river/canal/stream gazetteer from OpenStreetMap
(Overpass API across 8 mainland bounding-box tiles) so ATMOS can identify rivers around any
coordinate in Vietnam instantaneously (0 ms) before falling back to live Photon OSM lookup.

Output: dist/vn-rivers.json (< 600 KB target)
Schema:
  {
    "generatedAt": "...",
    "source": "OpenStreetMap Vietnam Waterways",
    "count": N,
    "pointsCount": M,
    "rivers": [ [name, typeCode, [[lat, lon], ...]], ... ]  # typeCode: r=river, c=canal, s=stream
  }
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from collections import defaultdict
from pathlib import Path
from typing import Any

if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

OVERPASS_URLS = [
    "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
    "https://overpass-api.de/api/interpreter",
]

# 8 mainland Vietnam bbox tiles (south, west, north, east)
VN_TILES: list[tuple[str, tuple[float, float, float, float]]] = [
    ("dbscl_south", (8.3, 104.3, 11.2, 107.6)),
    ("dongnambo_lamdong", (10.5, 105.8, 12.2, 109.5)),
    ("taynguyen_namtrungbo", (12.0, 107.0, 14.6, 109.6)),
    ("trungtrungbo", (14.5, 106.5, 17.2, 109.3)),
    ("bactrungbo", (17.0, 103.8, 19.8, 107.2)),
    ("dbsh_hoa_binh", (19.6, 102.8, 21.6, 108.2)),
    ("taybac_ha_giang", (21.5, 102.1, 23.5, 105.5)),
    ("dongbac_cao_lang", (21.5, 105.4, 23.5, 108.2)),
]

BAD_PREFIX_RE = re.compile(
    r"^(Đường|Quốc lộ|Tỉnh lộ|Hương lộ|Đại lộ|Cầu|Phố|Ngõ|Hẻm|Tuyến|QL\b|TL\b|ĐT\b|Hồ|Ao|Đập|Đầm|Phá|Vũng|Vịnh)\b",
    re.IGNORECASE,
)
GENERIC_RE = re.compile(r"^(Sông|Rạch|Kênh|Suối|Ngòi|Lạch)\s*\d*$", re.IGNORECASE)
NON_LATIN_RE = re.compile(r"[\u0E00-\u0EFF\u1780-\u17FF\u4E00-\u9FFF\u0400-\u04FF]")
TYPE_PRIORITY = {"r": 3, "c": 2, "s": 1}


def query_tile(name: str, bbox: tuple[float, float, float, float], cache_dir: Path, sleep_s: float) -> dict[str, Any]:
    cache_file = cache_dir / f"tile_{name}.json"
    if cache_file.exists() and cache_file.stat().st_size > 200:
        try:
            return json.loads(cache_file.read_text(encoding="utf-8"))
        except Exception:
            pass

    s, w, n, e = bbox
    ql = (
        f"[out:json][timeout:35];("
        f'way["waterway"~"^(river|canal)$"]["name"]({s},{w},{n},{e});'
        f'way["waterway"="stream"]["name"~"^(Sông|Suối|Krông|Ngòi|Rạch|Kênh|Ea |Ia |Đắk )"]({s},{w},{n},{e});'
        f");out tags center;"
    )
    body_bytes = urllib.parse.urlencode({"data": ql}).encode("utf-8")
    last_err: Exception | None = None
    for url in OVERPASS_URLS:
        for attempt in range(2):
            try:
                print(f"  [{name}] Fetching from {url} (attempt {attempt + 1})...")
                req = urllib.request.Request(
                    url,
                    data=body_bytes,
                    headers={"User-Agent": "ATMOS-RiverCatalog/1.0"},
                )
                with urllib.request.urlopen(req, timeout=42) as resp:
                    raw = resp.read().decode("utf-8", errors="replace")
                data = json.loads(raw)
                if "elements" in data:
                    cache_file.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
                    if sleep_s > 0:
                        time.sleep(sleep_s)
                    return data
            except (urllib.error.HTTPError, urllib.error.URLError, TimeoutError, json.JSONDecodeError, OSError) as exc:
                last_err = exc
                print(f"    warn {name} ({url}): {exc}")
                time.sleep(2.5)
    raise RuntimeError(f"Failed Overpass tile {name}: {last_err}")


def clean_river_name(tags: dict[str, Any]) -> str | None:
    nm = (tags.get("name:vi") or tags.get("name") or "").strip()
    if not nm or len(nm) < 3 or len(nm) > 64:
        return None
    if NON_LATIN_RE.search(nm):
        nm_alt = (tags.get("name:en") or "").strip()
        if not nm_alt or NON_LATIN_RE.search(nm_alt):
            return None
        nm = nm_alt
    if BAD_PREFIX_RE.search(nm) or GENERIC_RE.match(nm):
        return None
    return nm


def build_gazetteer(grid_deg: float = 0.025, out_path: Path = Path("dist/vn-rivers.json"), sleep_s: float = 1.5) -> None:
    cache_dir = Path("raw/vn_rivers_cache")
    cache_dir.mkdir(parents=True, exist_ok=True)

    raw_ways = 0
    buckets: dict[str, dict[str, Any]] = {}

    for tname, bbox in VN_TILES:
        data = query_tile(tname, bbox, cache_dir, sleep_s)
        els = data.get("elements", [])
        raw_ways += len(els)
        for el in els:
            tags = el.get("tags") or {}
            center = el.get("center")
            if not center:
                continue
            lat, lon = float(center["lat"]), float(center["lon"])
            if not (8.2 <= lat <= 23.5 and 102.0 <= lon <= 109.7):
                continue
            nm = clean_river_name(tags)
            if not nm:
                continue
            ww = (tags.get("waterway") or "river").lower()
            tcode = "r" if ww == "river" else ("c" if ww == "canal" else "s")
            key = nm.lower()
            rec = buckets.get(key)
            if rec is None:
                buckets[key] = {"name": nm, "type": tcode, "cells": {}}
                rec = buckets[key]
            elif TYPE_PRIORITY[tcode] > TYPE_PRIORITY[rec["type"]]:
                rec["type"] = tcode
                if len(nm) >= len(rec["name"]):
                    rec["name"] = nm

            gy = int(round(lat / grid_deg))
            gx = int(round(lon / grid_deg))
            cell_key = (gy, gx)
            if cell_key not in rec["cells"]:
                rec["cells"][cell_key] = [round(lat, 3), round(lon, 3)]

    def serialize(drop_single_streams: bool = False, thin_deg: float | None = None) -> tuple[list[list[Any]], int]:
        rows: list[list[Any]] = []
        pts_total = 0
        for rec in buckets.values():
            if drop_single_streams and rec["type"] == "s" and len(rec["cells"]) <= 1:
                continue
            if thin_deg is not None and thin_deg > grid_deg:
                seen: set[tuple[int, int]] = set()
                pts = []
                for p in rec["cells"].values():
                    ck = (int(round(p[0] / thin_deg)), int(round(p[1] / thin_deg)))
                    if ck not in seen:
                        seen.add(ck)
                        pts.append(p)
            else:
                pts = list(rec["cells"].values())
            if not pts:
                continue
            pts.sort()
            rows.append([rec["name"], rec["type"], pts])
            pts_total += len(pts)
        rows.sort(key=lambda x: (-TYPE_PRIORITY[x[1]], -len(x[2]), x[0]))
        return rows, pts_total

    rivers_list, pts_count = serialize()
    payload = {
        "generatedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "source": "OpenStreetMap Vietnam Waterways (8 bbox tiles)",
        "count": len(rivers_list),
        "pointsCount": pts_count,
        "rivers": rivers_list,
    }
    text = json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
    size_kb = len(text.encode("utf-8")) / 1024.0
    if size_kb > 600.0:
        rivers_list, pts_count = serialize(drop_single_streams=True, thin_deg=0.035)
        payload["count"] = len(rivers_list)
        payload["pointsCount"] = pts_count
        payload["rivers"] = rivers_list
        text = json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
        size_kb = len(text.encode("utf-8")) / 1024.0
        if size_kb > 600.0:
            rivers_list, pts_count = serialize(drop_single_streams=True, thin_deg=0.045)
            payload["count"] = len(rivers_list)
            payload["pointsCount"] = pts_count
            payload["rivers"] = rivers_list
            text = json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
            size_kb = len(text.encode("utf-8")) / 1024.0

    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(text, encoding="utf-8")
    print(f"\nSaved {out_path}: {payload['count']} rivers/canals/streams, {payload['pointsCount']} waypoints, {size_kb:.1f} KB (from {raw_ways} raw OSM ways)")

    # Spot check coverage across key cities
    checks = [
        ("Buon Ma Thuot", 12.6675, 108.0378),
        ("Tuy Hoa", 13.0955, 109.3209),
        ("Song Cau", 13.4556, 109.2235),
        ("Ha Noi", 21.0285, 105.8542),
        ("TP.HCM", 10.8231, 106.6297),
        ("Da Nang", 16.0544, 108.2022),
        ("Hue", 16.4015, 107.7026),
        ("Can Tho", 10.0452, 105.7469),
        ("Sa Pa", 22.3364, 103.8438),
    ]
    for label, lat0, lon0 in checks:
        near = []
        for nm, tc, pts in rivers_list:
            dmin = min(((p[0] - lat0) * 111.2) ** 2 + ((p[1] - lon0) * 107.0) ** 2 for p in pts) ** 0.5
            if dmin <= 25.0:
                near.append((round(dmin, 1), tc, nm))
        near.sort()
        print(f"  {label:14s} (<=25km): {len(near):3d} named -> {near[:6]}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Collect complete Vietnam OSM river gazetteer")
    parser.add_argument("--out", default="dist/vn-rivers.json", help="Output compact JSON path")
    parser.add_argument("--sleep", type=float, default=1.2, help="Sleep seconds between Overpass tiles")
    args = parser.parse_args()
    build_gazetteer(out_path=Path(args.out), sleep_s=args.sleep)


if __name__ == "__main__":
    main()
