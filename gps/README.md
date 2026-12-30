# Golf GPS

Separate GPS prototype for the Golf Swing Analyzer repository. The swing analyzer is untouched.

## Prototype features
- iOS 10-compatible plain JavaScript page using Leaflet 1.7.1.
- Esri World Imagery satellite basemap.
- Hole 1–18 navigation.
- Live Safari GPS tracking via watchPosition.
- Tap map to set/replace a temporary target and calculate straight-line yards.

## Buckeye Hills course geometry import

Ariad publishes open course geometry as GeoJSON under ODbL 1.0. The December 18, 2026 archive is 759 MB. The extractor in `data-tools/extract_ariad_course.py` downloads it, verifies the published SHA-256, looks up the Buckeye Hills layout ID, and streams only that layout's features into a small GeoJSON file. It requires Python 3 and the `ijson` package.

On Ubuntu, run:

```bash
cd ~/GolfSwingAnalyzer/gps/data-tools
python3 -m pip install --user ijson
python3 extract_ariad_course.py
```

The script creates `buckeye-hills.geojson` and `buckeye-hills-info.json` in that folder. The info file reports actual feature types, hole numbers and properties. Add the resulting files to `gps/courses/` only after inspecting that report; the map page must use the actual field names and mapped hole coverage rather than guessing.

## Current data status
The initial map center is an approximate course location, not a surveyed tee or green. Front/center/back distances remain blank until the extracted green polygons are verified and integrated. Hole switching is currently navigation only; it does not yet select verified hole geometry.

## Map credits
Satellite tiles are served by Esri World Imagery. Ariad geometry must retain ODbL 1.0 attribution and source notices. See https://www.ariad.golf/courses/open-data.
