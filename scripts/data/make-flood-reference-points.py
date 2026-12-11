# Usage: python make-flood-reference-points.py <dir with krcs/, un2024/ unzipped> tests/fixtures/flood/observed-extent-reference-points.json (needs pyshp, shapely 2, numpy)
"""Reference points for the observed-flood-extent test: inside / outside the ORIGINAL polygons, >= 500 m (VIIRS) or 60 m (Sentinel-2 / merged) from any edge."""
import sys, json, random, shapefile
import numpy as np
import shapely
from shapely.geometry import shape
from shapely.validation import make_valid
src, out = sys.argv[1], sys.argv[2]
rng = np.random.default_rng(20261211)
cases = []
def layer(path, rec_idx, label, n_in, n_out, margin):
    r = shapefile.Reader(src + '/' + path)
    g = shape(r.shape(rec_idx).__geo_interface__)
    g = g if g.is_valid else make_valid(g)
    bd = g.boundary
    shapely.prepare(g); shapely.prepare(bd)
    minx, miny, maxx, maxy = g.bounds
    got_in = got_out = 0
    for _ in range(40):
        xs = rng.uniform(minx, maxx, 4000); ys = rng.uniform(miny, maxy, 4000)
        pts = shapely.points(xs, ys)
        far = ~shapely.dwithin(bd, pts, margin)
        ins = shapely.contains(g, pts)
        for x, y, f, i in zip(xs, ys, far, ins):
            if not f: continue
            if i and got_in < n_in: got_in += 1; cases.append({'lon': round(float(x), 6), 'lat': round(float(y), 6), 'inside': True, 'layer': label})
            elif not i and got_out < n_out: got_out += 1; cases.append({'lon': round(float(x), 6), 'lat': round(float(y), 6), 'inside': False, 'layer': label})
        if got_in >= n_in and got_out >= n_out: break
    print(label, got_in, got_out, file=sys.stderr, flush=True)
layer('un2024/FL20240426KEN_SHP/VIIRS_20240424_20240428_MaximumFloodWaterExtent_Kenya.shp', 0, 'UNOSAT VIIRS 24-28 Apr 2024', 25, 25, 0.0045)
layer('krcs/FloodExtent01.shp', 3, 'KRCS FL20180508KEN Garsen', 15, 15, 0.00055)
layer('un2024/FL20240426KEN_SHP/S2_20240429_FloodExtent_AlongTanaRiver_GalanaRiver.shp', 0, 'UNOSAT S2 29 Apr 2024', 15, 15, 0.00055)
json.dump(cases, open(out, 'w'), indent=0)
