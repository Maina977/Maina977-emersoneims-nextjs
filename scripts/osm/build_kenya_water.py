"""
Builds the offline Kenya water index (rivers, streams, channels, lakes, wetlands,
coastline, springs) from a Geofabrik OSM extract. 2026-12-13.

Why: the public Overpass servers are unusable for the site (overpass-api.de banned
the office IP on 13 Dec; the two mirrors fail with a database error), so the flood
and riparian check could not see nearby water. This index needs no service at run time.

Input:  kenya-<date>.osm.pbf (Geofabrik, ODbL 1.0) and its .md5.
Output: <out_dir>/tiles/<i>_<j>.json.gz and <out_dir>/manifest.json.

Tiles are TILE degrees square, indexed i = floor(lat / TILE), j = floor(lon / TILE).
Each tile holds every water feature that comes within MARGIN degrees (about 2.8 km)
of the tile, cut to the tile grown by MARGIN, so a search of up to 2 km around any
point in the tile needs that one tile only.

Each feature: {"t": tags, "l": lines, "r": rings}
- t: the tags the classifier reads (waterway, natural, water, tidal, salt, name);
- l: the real lines (a river, or the real shore of a lake), cut to the grown tile, used
  for distances. Cut ends are not shores, so no artificial edge is ever measured;
- r: areas only: the polygon cut to the grown tile, closed rings (outer and holes),
  used to say whether the point is inside the water.
Coordinates: lat, lon pairs as integers of 1e-6 degree, delta-encoded within each
line or ring (first pair absolute).
Geometry is simplified with a 1e-5 degree (about 1.1 m) tolerance.

Usage (tools venv):
    python scripts/osm/build_kenya_water.py <kenya.osm.pbf> <out_dir>

Licence of the output: ODbL 1.0 (derived database). Credit: "© OpenStreetMap contributors".
"""
import gzip, hashlib, json, math, os, sys, time
import osmium
from shapely import wkb
from shapely.geometry import box, LineString, MultiLineString, Polygon, MultiPolygon, GeometryCollection, Point

TILE = 0.2
MARGIN = 0.025
SIMPLIFY = 0.00001
WATERWAY_LINES = {"river", "stream", "brook", "tidal_channel", "canal", "drain", "ditch"}
KEEP_TAGS = ("waterway", "natural", "water", "tidal", "salt", "name")
WKB = osmium.geom.WKBFactory()


def keep(tags):
    return {k: tags.get(k) for k in KEEP_TAGS if tags.get(k)}


def is_area_tags(t):
    return t.get("natural") in ("water", "wetland") or t.get("waterway") == "riverbank"


class Water(osmium.SimpleHandler):
    def __init__(self):
        super().__init__()
        self.lines = []   # (tags, LineString)
        self.areas = []   # (tags, Polygon/MultiPolygon)
        self.points = []  # (tags, Point)
        self.bad = 0

    def node(self, n):
        if n.tags.get("natural") == "spring" and n.location.valid():
            self.points.append((keep(n.tags), Point(n.location.lon, n.location.lat)))

    def way(self, w):
        t = w.tags
        ww = t.get("waterway")
        line = ww in WATERWAY_LINES or t.get("natural") == "coastline"
        # Area-tagged ways that are not closed cannot be built as areas: keep them as lines (Overpass did too).
        open_area = is_area_tags(t) and not w.is_closed()
        if not (line or open_area):
            return
        try:
            g = wkb.loads(WKB.create_linestring(w), hex=True)
        except Exception:
            self.bad += 1
            return
        self.lines.append((keep(t), g))

    def area(self, a):
        t = a.tags
        if not is_area_tags(t):
            return
        try:
            g = wkb.loads(WKB.create_multipolygon(a), hex=True)
        except Exception:
            self.bad += 1
            return
        self.areas.append((keep(t), g))


def parts(g, kind):
    """Flatten a shapely result into lines (kind 'l') or polygons (kind 'p')."""
    if g.is_empty:
        return []
    if isinstance(g, GeometryCollection) or hasattr(g, "geoms"):
        out = []
        for x in g.geoms:
            out += parts(x, kind)
        return out
    if kind == "l" and isinstance(g, LineString):
        return [g]
    if kind == "p" and isinstance(g, Polygon):
        return [g]
    return []


def enc(coords):
    """[(lon, lat), ...] -> delta-encoded [lat, lon, dlat, dlon, ...] in 1e-6 degree."""
    out, plat, plon = [], 0, 0
    for i, (x, y) in enumerate(coords):
        la, lo = round(y * 1e6), round(x * 1e6)
        if i == 0:
            out += [la, lo]
        else:
            out += [la - plat, lo - plon]
        plat, plon = la, lo
    return out


def tiles_for(bounds):
    minx, miny, maxx, maxy = bounds
    for i in range(math.floor((miny - MARGIN) / TILE), math.floor((maxy + MARGIN) / TILE) + 1):
        for j in range(math.floor((minx - MARGIN) / TILE), math.floor((maxx + MARGIN) / TILE) + 1):
            yield i, j


def grown(i, j):
    return box(j * TILE - MARGIN, i * TILE - MARGIN, (j + 1) * TILE + MARGIN, (i + 1) * TILE + MARGIN)


def main(pbf, out_dir):
    t0 = time.time()
    md5_expected = open(pbf + ".md5").read().split()[0] if os.path.exists(pbf + ".md5") else None
    h = hashlib.md5()
    with open(pbf, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    if md5_expected and h.hexdigest() != md5_expected:
        sys.exit(f"MD5 mismatch: {h.hexdigest()} != {md5_expected}")

    w = Water()
    w.apply_file(pbf, locations=True, idx="flex_mem")
    print(f"read: {len(w.lines)} lines, {len(w.areas)} areas, {len(w.points)} springs, {w.bad} unbuildable; {time.time() - t0:.0f}s", flush=True)

    tiles = {}
    def put(k, feat):
        tiles.setdefault(k, []).append(feat)

    for tags, g in w.lines:
        g = g.simplify(SIMPLIFY, preserve_topology=False)
        for k in tiles_for(g.bounds):
            ls = parts(g.intersection(grown(*k)), "l")
            if ls:
                put(k, {"t": tags, "l": [enc(list(x.coords)) for x in ls]})
    for tags, g in w.areas:
        g = g.simplify(SIMPLIFY, preserve_topology=True)
        if g.is_empty:
            continue
        if not g.is_valid:
            g = g.buffer(0)
        shore = g.boundary
        for k in tiles_for(g.bounds):
            gb = grown(*k)
            polys = parts(g.intersection(gb), "p")
            if not polys:
                continue
            ls = parts(shore.intersection(gb), "l")
            rings = []
            for p in polys:
                rings.append(enc(list(p.exterior.coords)))
                rings += [enc(list(r.coords)) for r in p.interiors]
            put(k, {"t": tags, "l": [enc(list(x.coords)) for x in ls], "r": rings})
    for tags, p in w.points:
        for k in tiles_for(p.bounds):
            put(k, {"t": tags, "l": [enc([(p.x, p.y)])]})

    os.makedirs(os.path.join(out_dir, "tiles"), exist_ok=True)
    total, sha = 0, hashlib.sha256()
    for (i, j) in sorted(tiles):
        data = json.dumps(tiles[(i, j)], separators=(",", ":"), ensure_ascii=False).encode("utf-8")
        gz = gzip.compress(data, compresslevel=9, mtime=0)
        name = f"{i}_{j}.json.gz"
        with open(os.path.join(out_dir, "tiles", name), "wb") as f:
            f.write(gz)
        sha.update(name.encode() + hashlib.sha256(gz).digest())
        total += len(gz)

    kinds = {}
    for tags, _ in w.lines + w.areas + w.points:
        k = tags.get("waterway") or tags.get("natural")
        kinds[k] = kinds.get(k, 0) + 1
    manifest = {
        "dataset": "kenya-water-v1",
        "source": f"OpenStreetMap via Geofabrik {os.path.basename(pbf)}",
        "sourceMd5": h.hexdigest(),
        "sourceBytes": os.path.getsize(pbf),
        "licence": "ODbL 1.0 (derived database)",
        "attribution": "© OpenStreetMap contributors",
        "builtOn": time.strftime("%Y-%m-%d"),
        "tileDeg": TILE,
        "marginDeg": MARGIN,
        "simplifyDeg": SIMPLIFY,
        "tiles": len(tiles),
        "features": {"lines": len(w.lines), "areas": len(w.areas), "springs": len(w.points)},
        "byKind": kinds,
        "unbuildable": w.bad,
        "tilesSha256": sha.hexdigest(),
        "outputBytes": total,
        "coverage": "Geofabrik kenya.poly outline (lib/osm/kenyaCoverage.ts)",
        "note": "Only mapped water. Seasonal and small streams are often missing from OpenStreetMap.",
        "buildSeconds": round(time.time() - t0, 1),
    }
    with open(os.path.join(out_dir, "manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=1, ensure_ascii=False)
    print(json.dumps(manifest, indent=1, ensure_ascii=False))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
