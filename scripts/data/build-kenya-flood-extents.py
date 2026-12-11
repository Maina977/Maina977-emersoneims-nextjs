"""
Build data/flood/kenya-observed-flood-extents.json (Building Suite Pro stage 6, 2026-12-11).

Observed flood water only (never the permanent / pre-flood water layers), from:
  - Kenya Red Cross Society, "Kenya - Flood extent for Kilifi, Garissa and Tana river" (HDX, CC BY):
    https://data.humdata.org/dataset/43a7c291-1df5-43c9-afe0-ef99b5beac33  (FloodExtent01.zip). The dataset
    describes every record as flood extent; each record keeps its own UNOSAT event code and image date.
  - UNOSAT FL20231124KEN (HDX, CC BY-SA): https://unosat.org/static/unosat_filesystem/3755/FL20231124KEN_SHP.zip
  - UNOSAT FL20240426KEN (HDX, CC BY-SA): https://unosat.org/static/unosat_filesystem/3828/FL20240426KEN_SHP.zip

Usage: python build-kenya-flood-extents.py <dir with krcs/, un2023/, un2024/ unzipped> <out.json>
Needs: pyshp, shapely. Every layer's .prj is geographic WGS 84 (checked below).

Geometry: the shapefile rings are kept with their orientation (outer rings clockwise, holes anticlockwise,
as the shapefile specification requires), so a signed winding-number test (lib/flood/floodExtents.ts)
handles holes and overlapping parts without repairing invalid polygons. Each ring is simplified on its own
(Douglas-Peucker, 0.0001 deg = about 11 m for Sentinel-2 / merged layers, 0.0005 deg = about 55 m for
VIIRS, whose pixels are 375 m) and rounded to 5 decimals (about 1 m). Rings that collapse are dropped.
Size control (the raw rings were 15.7 MB): tolerance 0.0002 deg (about 22 m) for Sentinel / merged layers and
0.001 deg (about 110 m) for VIIRS; rings under MIN_HA hectares are dropped. A dropped hole makes the extent
slightly larger (errs towards "flooded"); a dropped outer ring is a speck below the mapping unit.
Coordinates are stored as integers of 1e-5 deg, delta-encoded per ring: [x0, y0, dx1, dy1, ...].
"""
import json
import math
import os
import sys

import shapefile
from shapely.geometry import LineString

SRC, OUT = sys.argv[1], sys.argv[2]
MIN_HA = 1.0


def ring_ha(ring):
    # Shoelace area in deg^2 converted at the ring's mean latitude (1 deg = 111.32 km).
    a = 0.0
    for (x1, y1), (x2, y2) in zip(ring, ring[1:]):
        a += x1 * y2 - x2 * y1
    lat = sum(p[1] for p in ring) / len(ring)
    return abs(a) / 2 * (111320.0 ** 2) * math.cos(math.radians(lat)) / 10000.0

LAYERS = [
    # (path, source, event (None = per record), sensor (None = not stated), date (None = per record), tolerance deg)
    ('krcs/FloodExtent01.shp', 'Kenya Red Cross Society', None, None, None, 0.0002),
    ('un2023/FL20231124KEN_SHP/VIIRS_20231119_20231123_MaximumFloodWaterExtent_KEN.shp', 'UNOSAT', 'FL20231124KEN', 'NOAA-VIIRS (375 m)', '19-23 Nov 2023', 0.001),
    ('un2023/FL20231124KEN_SHP/VIIRS_20231124_20231128_MaximumFloodWaterExtent_KEN.shp', 'UNOSAT', 'FL20231124KEN', 'NOAA-VIIRS (375 m)', '24-28 Nov 2023', 0.001),
    ('un2023/FL20231124KEN_SHP/LS8_20231121_S2_20231126_FloodExtent_Dadaab.shp', 'UNOSAT', 'FL20231124KEN', 'Landsat-8 / Sentinel-2', '21-26 Nov 2023', 0.0002),
    ('un2023/FL20231124KEN_SHP/S2_20231126_FloodExtent_GarissaCity.shp', 'UNOSAT', 'FL20231124KEN', 'Sentinel-2', '26 Nov 2023', 0.0002),
    ('un2023/FL20231124KEN_SHP/S2_20231201_FloodExtent_Dadaab.shp', 'UNOSAT', 'FL20231124KEN', 'Sentinel-2', '1 Dec 2023', 0.0002),
    ('un2023/FL20231124KEN_SHP/S2_20231201_FloodExtent_GarissaCity.shp', 'UNOSAT', 'FL20231124KEN', 'Sentinel-2', '1 Dec 2023', 0.0002),
    ('un2024/FL20240426KEN_SHP/VIIRS_20240424_20240428_MaximumFloodWaterExtent_Kenya.shp', 'UNOSAT', 'FL20240426KEN', 'NOAA-VIIRS (375 m)', '24-28 Apr 2024', 0.001),
    ('un2024/FL20240426KEN_SHP/S2_20240429_FloodExtent_AlongTanaRiver_GalanaRiver.shp', 'UNOSAT', 'FL20240426KEN', 'Sentinel-2', '29 Apr 2024', 0.0002),
]


def simplify(ring, tol):
    if len(ring) < 4:
        return None
    s = list(LineString(ring).simplify(tol, preserve_topology=False).coords)
    out = []
    for x, y in s:
        p = [round(x, 5), round(y, 5)]
        if not out or out[-1] != p:
            out.append(p)
    if out[0] != out[-1]:
        out.append(out[0])
    return out if len(out) >= 4 else None


events, features = [], []
for path, src, event, sensor, date, tol in LAYERS:
    full = os.path.join(SRC, path)
    prj = open(full[:-4] + '.prj').read()
    assert 'WGS_1984' in prj and 'PROJCS' not in prj, f'{path}: not geographic WGS 84'
    r = shapefile.Reader(full)
    n_pts = 0
    for shp, rec in zip(r.shapes(), r.records()):
        if not shp.points:
            continue
        d = rec.as_dict()
        ev = event or d.get('EventCode') or 'not stated'
        dt = date or (d['Sensor_Dat'].strftime('%d %b %Y').lstrip('0') if d.get('Sensor_Dat') else 'date not stated')
        key = (src, ev, sensor or 'sensor not stated', dt)
        if key not in events:
            events.append(key)
        bounds = list(shp.parts) + [len(shp.points)]
        rings = []
        for a, b in zip(bounds[:-1], bounds[1:]):
            s = simplify([tuple(p) for p in shp.points[a:b]], tol)
            if s and ring_ha(s) >= MIN_HA:
                rings.append(s)
        if not rings:
            continue
        n_pts += sum(len(x) for x in rings)
        xs = [p[0] for ring in rings for p in ring]
        ys = [p[1] for ring in rings for p in ring]
        enc = []
        for ring in rings:
            ints = [(round(x * 100000), round(y * 100000)) for x, y in ring]
            flat = [ints[0][0], ints[0][1]]
            for (px, py), (qx, qy) in zip(ints, ints[1:]):
                flat += [qx - px, qy - py]
            enc.append(flat)
        features.append({'e': events.index(key), 'b': [min(xs), min(ys), max(xs), max(ys)], 'r': enc})
    print(path, 'points kept', n_pts, file=sys.stderr, flush=True)

# Coverage: the UNOSAT VIIRS analysis extent (Kenya), simplified at 0.002 deg (about 220 m), same encoding.
cov = shapefile.Reader(os.path.join(SRC, 'un2024/FL20240426KEN_SHP/VIIRS_20240424_20240428_AnalysisExtent_Kenya.shp')).shapes()[0]
cb = list(cov.parts) + [len(cov.points)]
coverage = []
for a, b in zip(cb[:-1], cb[1:]):
    ring = simplify([tuple(p) for p in cov.points[a:b]], 0.002)
    if ring and ring_ha(ring) >= MIN_HA:
        ints = [(round(x * 100000), round(y * 100000)) for x, y in ring]
        flat = [ints[0][0], ints[0][1]]
        for (px, py), (qx, qy) in zip(ints, ints[1:]):
            flat += [qx - px, qy - py]
        coverage.append(flat)

doc = {
    'format': 'emersoneims/observed-flood-extents',
    'version': 1,
    'encoding': 'rings of integers in 1e-5 deg: x0, y0, then dx, dy pairs',
    'minRingHa': MIN_HA,
    'built': '2026-12-11',
    'note': 'Observed flood water (not permanent water). Signed winding number over all rings of a feature.',
    'events': [{'source': s, 'event': e, 'sensor': se, 'date': d} for s, e, se, d in events],
    'coverage': coverage,
    'features': features,
}
os.makedirs(os.path.dirname(OUT), exist_ok=True)
with open(OUT, 'w') as f:
    json.dump(doc, f, separators=(',', ':'))
print('features', len(features), 'events', len(events), 'bytes', os.path.getsize(OUT), file=sys.stderr)
