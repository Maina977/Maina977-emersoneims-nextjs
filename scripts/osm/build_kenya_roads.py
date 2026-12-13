"""
Builds the offline Kenya road index (ways a vehicle can use) from a Geofabrik
extract, in the tile format of build_kenya_water.py. 2026-12-13.

Only vehicle roads and tracks count as road access: footpaths, steps, cycleways and the like
(about 160,000 of Kenya's 740,000 highway ways) do not give a site road access, though the
Overpass version counted them. Roads under construction are left out too. Misspelt
residential tags (resdential, resdiential) are kept as residential.

Used by the Building Suite site analysis for road access within 500 m: the distance is
to the nearest point of the road line (the Overpass version measured to each way's
centre, which for a long road can be far from the part beside the site).

Input:  kenya-<date>.osm.pbf (Geofabrik, ODbL 1.0) and its .md5.
Output: <out_dir>/tiles/<i>_<j>.json.gz and <out_dir>/manifest.json.
Each feature: {"t": {"highway"}, "l": lines} (the site analysis uses only the road type and
distance, so names and surfaces are not kept); coordinates as in
build_kenya_water.py (1e-6 degree, delta-encoded). Simplified with a 1e-5 degree
(about 1.1 m) tolerance. Margin 0.01 degree (about 1.1 km) covers a 500 m search.

Usage (tools venv):
    python scripts/osm/build_kenya_roads.py <kenya.osm.pbf> <out_dir>

Licence of the output: ODbL 1.0 (derived database). Credit: "© OpenStreetMap contributors".
"""
import gzip, hashlib, json, math, os, sys, time
import osmium
from shapely import wkb
from shapely.geometry import box

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_kenya_water import parts, enc  # noqa: E402

TILE = 0.2
MARGIN = 0.01
SIMPLIFY = 0.00001
WKB = osmium.geom.WKBFactory()
VEHICLE = {"motorway", "motorway_link", "trunk", "trunk_link", "primary", "primary_link", "secondary", "secondary_link",
           "tertiary", "tertiary_link", "unclassified", "residential", "living_street", "service", "track", "road", "minor"}
FIX = {"resdential": "residential", "resdiential": "residential", "Unmaintained Track Road": "track"}


class Roads(osmium.SimpleHandler):
    def __init__(self):
        super().__init__()
        self.lines = []
        self.bad = 0

    def way(self, w):
        hw = w.tags.get("highway")
        hw = FIX.get(hw, hw)
        if hw not in VEHICLE:
            return
        try:
            g = wkb.loads(WKB.create_linestring(w), hex=True)
        except Exception:
            self.bad += 1
            return
        self.lines.append(({"highway": hw}, g))


def main(pbf, out_dir):
    t0 = time.time()
    md5_expected = open(pbf + ".md5").read().split()[0] if os.path.exists(pbf + ".md5") else None
    h = hashlib.md5()
    with open(pbf, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    if md5_expected and h.hexdigest() != md5_expected:
        sys.exit(f"MD5 mismatch: {h.hexdigest()} != {md5_expected}")
    r = Roads()
    r.apply_file(pbf, locations=True, idx="flex_mem")
    print(f"read: {len(r.lines)} roads, {r.bad} unbuildable; {time.time() - t0:.0f}s", flush=True)

    tiles = {}
    for tags, g in r.lines:
        g = g.simplify(SIMPLIFY, preserve_topology=False)
        minx, miny, maxx, maxy = g.bounds
        for i in range(math.floor((miny - MARGIN) / TILE), math.floor((maxy + MARGIN) / TILE) + 1):
            for j in range(math.floor((minx - MARGIN) / TILE), math.floor((maxx + MARGIN) / TILE) + 1):
                gb = box(j * TILE - MARGIN, i * TILE - MARGIN, (j + 1) * TILE + MARGIN, (i + 1) * TILE + MARGIN)
                ls = parts(g.intersection(gb), "l") if not gb.contains(g) else [g]
                if ls:
                    tiles.setdefault((i, j), []).append({"t": tags, "l": [enc(list(x.coords)) for x in ls]})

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
    for t, _ in r.lines:
        kinds[t["highway"]] = kinds.get(t["highway"], 0) + 1
    manifest = {
        "dataset": os.path.basename(os.path.normpath(out_dir)),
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
        "roads": len(r.lines),
        "byHighway": dict(sorted(kinds.items(), key=lambda kv: -kv[1])),
        "unbuildable": r.bad,
        "tilesSha256": sha.hexdigest(),
        "outputBytes": total,
        "coverage": "Geofabrik kenya.poly outline (lib/osm/kenyaCoverage.ts)",
        "note": "Vehicle roads and tracks only (no footpaths, steps or cycleways). Only mapped roads; rural tracks are often missing from OpenStreetMap.",
        "buildSeconds": round(time.time() - t0, 1),
    }
    with open(os.path.join(out_dir, "manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=1, ensure_ascii=False)
    print(json.dumps(manifest, indent=1, ensure_ascii=False))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
