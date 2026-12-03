"""
Builds the offline Kenya WATER-POINT index that AquaScan reads in the visitor's browser.

2026-12-03 (owner: "this should be solved"): the public Overpass servers answered 4 of 18
water-point lookups in a check that evening (even with a browser identity), so AquaScan's mapped
water points failed most of the time. Inside Kenya AquaScan now reads this static file instead:
no live third-party call, no Vercel function, the same answer every time. Overpass is used only
for boxes outside Kenya.

Input:  kenya-latest.osm.pbf (Geofabrik, ODbL 1.0) and its .md5.
Output: public/data/osm-kenya-water-points-v1.json (+ manifest) served as a static file.

Each row is [lat, lon, kind, tags | null, osmNodeId]. `tags` keeps only what a mapper recorded among the tags
AquaScan reads (name, operator, depth fields, yield fields, water level fields). Nothing is inferred.

Kinds and their OSM tags (the same feature set as lib/data-sources/osmWaterPoints.ts):
  water_well       man_made=water_well
  borehole         man_made=borehole
  monitoring_well  man_made=monitoring_well
  pumping_station  man_made=pumping_station
  spring           natural=spring
  waterway_borehole waterway=borehole

Usage (tools venv):
    PBF_LAST_MODIFIED="<Last-Modified header>" python scripts/osm/build_kenya_water_points.py <pbf> <out_dir>

Licence of the output: ODbL 1.0 (derived database). Credit: "(c) OpenStreetMap contributors".
"""
import hashlib, json, os, sys, time
import osmium

KEEP = (
    "name", "name:en", "operator",
    "depth", "pump:depth", "well:depth", "borehole:depth",
    "pump:output", "flow_rate", "yield",
    "water_level", "static_water_level", "water:depth",
    "start_date", "operational_status", "drinking_water",
)


def classify(t):
    mm = t.get("man_made")
    if mm in ("water_well", "borehole", "monitoring_well", "pumping_station"):
        return mm
    if t.get("natural") == "spring":
        return "spring"
    if t.get("waterway") == "borehole":
        return "waterway_borehole"
    return None


class Points(osmium.SimpleHandler):
    def __init__(self):
        super().__init__()
        self.rows = []

    def node(self, n):
        if not n.tags:
            return
        t = {k: v for k, v in n.tags}
        kind = classify(t)
        if not kind or not n.location.valid():
            return
        keep = {k: t[k] for k in KEEP if k in t} or None
        self.rows.append([round(n.location.lat, 6), round(n.location.lon, 6), kind, keep, n.id])


def main(pbf, out_dir):
    t0 = time.time()
    md5_expected = open(pbf + ".md5").read().split()[0] if os.path.exists(pbf + ".md5") else None
    h = hashlib.md5()
    with open(pbf, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    if md5_expected and h.hexdigest() != md5_expected:
        sys.exit(f"MD5 mismatch: {h.hexdigest()} != {md5_expected}")
    p = Points()
    p.apply_file(pbf, locations=False)
    p.rows.sort(key=lambda r: (r[0], r[1]))
    counts = {}
    for r in p.rows:
        counts[r[2]] = counts.get(r[2], 0) + 1
    meta = {
        "dataset": "osm-kenya-water-points-v1",
        "source": "OpenStreetMap via Geofabrik kenya-latest.osm.pbf",
        "sourceUrl": "https://download.geofabrik.de/africa/kenya/kenya-latest.osm.pbf",
        "sourceMd5": h.hexdigest(),
        "sourceBytes": os.path.getsize(pbf),
        "sourceLastModified": os.environ.get("PBF_LAST_MODIFIED", ""),
        "licence": "ODbL 1.0 (derived database)",
        "attribution": "(c) OpenStreetMap contributors",
        "builtOn": time.strftime("%Y-%m-%d"),
        "points": len(p.rows),
        "byKind": counts,
        "row": "[lat, lon, kind, tags|null, osmNodeId]",
        "coverage": "Geofabrik's Kenya extract (Kenya plus a narrow border buffer)",
        "note": "Only mapped features; most Kenyan boreholes are not in OpenStreetMap. Values only as tagged by mappers.",
    }
    body = {"meta": meta, "rows": p.rows}
    data = json.dumps(body, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    os.makedirs(out_dir, exist_ok=True)
    with open(os.path.join(out_dir, "osm-kenya-water-points-v1.json"), "wb") as f:
        f.write(data)
    meta2 = dict(meta, outputSha256=hashlib.sha256(data).hexdigest(), outputBytes=len(data), buildSeconds=round(time.time() - t0, 1))
    with open(os.path.join(out_dir, "osm-kenya-water-points-v1.manifest.json"), "w", encoding="utf-8") as f:
        json.dump(meta2, f, indent=1, ensure_ascii=False)
    print(json.dumps(meta2, indent=1))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
