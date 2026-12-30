# Golf GPS

Separate GPS prototype for the Golf Swing Analyzer repository. The existing swing analyzer files are untouched.

## Current prototype
- iOS 10-era Safari-compatible JavaScript (no modules or modern framework).
- Esri World Imagery satellite basemap.
- Hole 1–18 cycling.
- Safari geolocation and live position marker.
- Tap map to set/replace a temporary target and calculate straight-line yards.

## Important data status
The initial map center is the published approximate course location (39.38071, -83.44823), not a surveyed tee or green. Front/center/back green distances are intentionally blank until verified per-hole green geometry is imported. Hole switching is navigation only at this stage; it does not yet zoom to a verified hole boundary.

Ariad's public open-data release is GeoJSON under ODbL 1.0, but its full archive is 759 MB. We should extract only Buckeye Hills after confirming the course/layout ID and mapped-feature coverage. Do not treat the course-center coordinate or scorecard yardages as GPS target coordinates.

## Map credits
Satellite tiles are served by Esri World Imagery. Ariad/OSM geometry, when added, must retain the applicable ODbL and source attribution.
