#!/usr/bin/env python3
"""Extract the verified Buckeye Hills layout from Ariad public GeoJSON.

Usage:
  python3 -m pip install ijson
  python3 extract_ariad_course.py

Downloads the published 759 MB archive, verifies its published SHA-256,
then streams only the Buckeye Hills layout to a small GeoJSON file.
Requires: Python 3.9+ and ijson. The course ID is verified against Ariad's
Buckeye Hills course page and remains stable across releases.
"""
import csv
import hashlib
import json
import os
import sys
import urllib.request
import zipfile

URL = "https://www.ariad.golf/releases/2026-12-18/ariad-2d-course-geometry.zip"
SHA256 = "22cc5b0aef1ac8a797df6f73addf40bc3a80389dbda855ef39eb01eece1a3549"
COURSE_ID = "109d0449-7da6-5835-8c80-b0bc1bdfd441"
ZIP_PATH = "ariad-course-data.zip"
OUT_PATH = "buckeye-hills.geojson"
INFO_PATH = "buckeye-hills-info.json"

def download():
    if os.path.exists(ZIP_PATH):
        print("Using existing", ZIP_PATH)
        return
    print("Downloading Ariad public course geometry (about 759 MB)…")
    req = urllib.request.Request(URL, headers={
        "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        "Referer": "https://www.ariad.golf/courses/open-data",
        "Accept": "application/zip,application/octet-stream,*/*",
    })
    with urllib.request.urlopen(req, timeout=90) as response, open(ZIP_PATH, "wb") as out:
        total = int(response.headers.get("Content-Length", "0") or 0)
        done = 0
        while True:
            block = response.read(1024 * 1024)
            if not block:
                break
            out.write(block)
            done += len(block)
            if total:
                print("\rDownloaded %.1f / %.1f MB" % (done/1048576, total/1048576), end="", flush=True)
    print("\nDownload complete.")

def verify():
    print("Verifying archive checksum…")
    h = hashlib.sha256()
    with open(ZIP_PATH, "rb") as f:
        for block in iter(lambda: f.read(4 * 1024 * 1024), b""):
            h.update(block)
    actual = h.hexdigest()
    if actual != SHA256:
        raise RuntimeError("SHA-256 mismatch. Expected %s, got %s" % (SHA256, actual))
    print("Checksum verified.")

def main():
    download()
    verify()
    with zipfile.ZipFile(ZIP_PATH) as z:
        names = z.namelist()
        csv_name = next((n for n in names if n.endswith("courses.csv")), None)
        geo_name = next((n for n in names if n.endswith("courses.geojson")), None)
        if not csv_name or not geo_name:
            raise RuntimeError("Archive does not contain courses.csv and courses.geojson")
        with z.open(csv_name) as raw:
            rows = list(csv.DictReader(line.decode("utf-8-sig") for line in raw))
        matches = [r for r in rows if COURSE_ID in r.values()]
        if not matches:
            raise RuntimeError("Course ID not found in courses.csv. Check release/course ID.")
        print("Matched course directory row:")
        print(json.dumps(matches[0], indent=2))
        counts = {}
        holes = set()
        sample_properties = []
        written = 0
        with z.open(geo_name) as src, open(OUT_PATH, "w", encoding="utf-8") as dst:
            dst.write('{"type":"FeatureCollection","features":[\n')
            first = True
            # Stream top-level GeoJSON features without loading the 759 MB dataset.
            try:
                import ijson
            except ImportError:
                raise RuntimeError("Missing ijson. Install it with: python3 -m pip install --user ijson")
            for feature in ijson.items(src, "features.item"):
                props = feature.get("properties") or {}
                cid = props.get("course_id", props.get("courseId", props.get("layout_id")))
                if str(cid) != COURSE_ID:
                    continue
                if len(sample_properties) < 5:
                    sample_properties.append(props)
                kind = str(props.get("kind", props.get("feature_type", "unknown")))
                counts[kind] = counts.get(kind, 0) + 1
                hn = props.get("hole", props.get("hole_number", props.get("hole_no")))
                if isinstance(hn, list):
                    holes.update(str(x) for x in hn)
                elif hn is not None:
                    holes.add(str(hn))
                if not first:
                    dst.write(",\n")
                json.dump(feature, dst, separators=(",", ":"))
                first = False
                written += 1
            dst.write("\n]}\n")
        info = {
            "course": matches[0],
            "course_id": COURSE_ID,
            "feature_count": written,
            "counts_by_kind": counts,
            "hole_values_seen": sorted(holes),
            "sample_properties": sample_properties,
            "source": "Ariad Open Golf Course Data, December 18 2026",
            "license": "ODbL 1.0",
            "source_url": "https://www.ariad.golf/courses/open-data"
        }
        with open(INFO_PATH, "w", encoding="utf-8") as f:
            json.dump(info, f, indent=2)
        print("\nExtraction complete.")
        print(json.dumps({k: info[k] for k in ("feature_count", "counts_by_kind", "hole_values_seen")}, indent=2))
        print("Created:", OUT_PATH, "and", INFO_PATH)
        print("Send both files back or add them to gps/courses/ after reviewing the report.")

if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print("\nERROR:", exc, file=sys.stderr)
        sys.exit(1)
