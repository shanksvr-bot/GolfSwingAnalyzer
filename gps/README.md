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

The public GeoJSON archive was downloaded and filtered locally. The resulting 77 features include 18 green polygons, 17 tee boxes, 17 centerlines, 15 fairways, 8 bunkers, and 2 course-boundary features. The app currently uses the 18 green polygons, simplified slightly to reduce mobile download size, in `data/buckeye-hills-greens.geojson`. Each polygon is explicitly associated with its hole number.

### Green distances

When Safari supplies a live GPS position, the app calculates:

- **Front:** shortest distance to the green polygon boundary (0 yd while the GPS point is inside the green).
- **Center:** distance to the average of the green polygon vertices.
- **Back:** distance to the farthest polygon boundary vertex.

These are straight-line distances, not slope-adjusted playing distances. GPS accuracy and the source imagery's tracing accuracy affect the result. Tap-to-set-target remains available independently of the green measurements.

The hole reference information is in `data/buckeye-hills.json`. It is separate from the mapped geometry. Ariad geometry is published under ODbL 1.0; preserve source attribution when redistributing the data. The green polygons' feature source is marked `naip` in the original archive.

## Map credits

Satellite tiles are served by Esri World Imagery. Ariad geometry is published under ODbL 1.0 and must retain Ariad and its upstream source notices. See https://www.ariad.golf/courses/open-data.
