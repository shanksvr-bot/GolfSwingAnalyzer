# Golf GPS

Separate GPS prototype for the Golf Swing Analyzer repository. The swing analyzer at the repository root is kept separate and untouched.

## Prototype features

- iOS 10-compatible plain JavaScript page using Leaflet 1.7.1.
- Esri World Imagery satellite basemap.
- Hole 1–18 navigation and hole reference details.
- Live Safari GPS tracking via `watchPosition`.
- Tap map to set/replace a temporary target and calculate straight-line yards.
- No account or saved pins.

## Buckeye Hills course geometry

The course has been positively identified in Ariad's public course atlas:

- Course: Buckeye Hills Country Club, Greenfield, Ohio.
- Ariad layout ID: `109d0449-7da6-5835-8c80-b0bc1bdfd441`.
- Ariad confirms mapped geometry for all 18 holes and green maps for all 18 greens.
- Course page: https://www.ariad.golf/courses/buckeye-hills-country-club-greenfield-oh--109d0449-7da6-5835-8c80-b0bc1bdfd441

Ariad publishes its 2D outlines and hole routes in GeoJSON under ODbL 1.0. The December 18, 2026 public archive is 759 MB. Its published SHA-256 is:

`22cc5b0aef1ac8a797df6f73addf40bc3a80389dbda855ef39eb01eece1a3549`

The archive contains `courses.geojson`, `courses.csv`, `manifest.json`, and `README.txt`. The extractor in `data-tools/extract_ariad_course.py` filters by the verified layout ID and writes only matching features. It requires Python 3 and `ijson`; it downloads the full archive because the source does not currently offer a per-course geometry download.

The extractor has **not yet been run successfully in this environment**. The map page therefore does not yet have actual hole/green coordinates, and front/center/back green distances remain blank. Do not treat the scorecard's playing directions or green dimensions as coordinate data.

When the geometry is extracted, inspect its feature properties and coverage before integrating it. Use the GeoJSON WGS84 coordinates (longitude first), preserve source and ODbL attribution, and verify each green against the aerial basemap before enabling distances.

## Current data status

`data/buckeye-hills.json` contains the 18-hole scorecard/reference information and the verified Ariad layout ID and coverage. Its hole yardages/descriptions are reference information; they are not substitutes for traced tee, route, or green coordinates. The initial map center is approximate, not a surveyed tee or green.

## Map credits

Satellite tiles are served by Esri World Imagery. Ariad geometry is published under ODbL 1.0 and must retain Ariad and its upstream source notices. See https://www.ariad.golf/courses/open-data.
