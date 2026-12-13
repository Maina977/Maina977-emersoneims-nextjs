"""
Builds the offline Kenya point-feature index from a Geofabrik OSM extract.

Free; no service calls at run time. Introduced 2026-11-20 because the public
Overpass servers timed out for six days running.

Input:  kenya-latest.osm.pbf (Geofabrik, ODbL 1.0) and its .md5.
Output: data/osm/<dataset>/points.json.gz and manifest.json (dataset = last part of out_dir).
2026-12-13 (v2): adds springs, monitoring wells, pumping stations and man_made=borehole.

Each point is [lat, lon, kind, name | null, extra | null], where extra holds
only the tags a mapper recorded (depth, pump:output, water_level,
start_date, operational_status). Nothing is inferred or filled.

Kinds:
- water_well, borehole, hand_pump, powered_pump: the nearby-boreholes tool;
- spring, monitoring_well, pumping_station (v2): mapped water points;
- water_tap, power_pole, manhole: site-analysis infrastructure;
- hospital, school, shop, police, bus_stop: site-analysis amenities.

Usage (tools venv):
    python scripts/osm/build_kenya_points.py <kenya-latest.osm.pbf> <out_dir>

Licence of the output: ODbL 1.0 (derived database). Credit:
"© OpenStreetMap contributors".
"""
import gzip, hashlib, json, os, sys, time
import osmium

KEEP_EXTRA = ("depth", "pump:output", "water_level", "start_date", "operational_status")


def classify(tags):
    t = {k: v for k, v in tags}
    if t.get("man_made") == "water_well":
        return "water_well", t
    if t.get("waterway") == "borehole" or t.get("man_made") == "borehole":
        return "borehole", t
    if t.get("man_made") == "monitoring_well":
        return "monitoring_well", t
    if t.get("man_made") == "pumping_station":
        return "pumping_station", t
    if t.get("natural") == "spring":
        return "spring", t
    if t.get("pump") == "manual":
        return "hand_pump", t
    if t.get("pump") == "powered":
        return "powered_pump", t
    if t.get("man_made") == "water_tap":
        return "water_tap", t
    if t.get("power") == "pole":
        return "power_pole", t
    if t.get("man_made") == "manhole":
        return "manhole", t
    a = t.get("amenity")
    if a in ("hospital", "school", "police"):
        return a, t
    if "shop" in t:
        return "shop", t
    if t.get("highway") == "bus_stop":
        return "bus_stop", t
    return None, t


class Points(osmium.SimpleHandler):
    def __init__(self):
        super().__init__()
        self.rows = []

    def node(self, n):
        if not n.tags:
            return
        kind, t = classify(n.tags)
        if not kind or not n.location.valid():
            return
        extra = {k: t[k] for k in KEEP_EXTRA if k in t} or None
        self.rows.append([round(n.location.lat, 6), round(n.location.lon, 6), kind, t.get("name"), extra])

    # v2: amenities are often mapped as outlines (a school compound, a hospital), not points; the
    # outline's vertex average stands in for its position. Only amenity kinds, never water points
    # or poles, which are points by nature.
    def way(self, w):
        if not w.tags or not w.is_closed():
            return
        kind, t = classify(w.tags)
        if kind not in ("hospital", "school", "police", "shop"):
            return
        nodes = list(w.nodes)[:-1]  # closed way: the last node repeats the first
        pts = [(nd.location.lat, nd.location.lon) for nd in nodes if nd.location.valid()]
        if not pts:
            return
        lat = sum(p[0] for p in pts) / len(pts)
        lon = sum(p[1] for p in pts) / len(pts)
        self.rows.append([round(lat, 6), round(lon, 6), kind, t.get("name"), None])


def main(pbf, out_dir):
    t0 = time.time()
    md5_expected = None
    if os.path.exists(pbf + ".md5"):
        md5_expected = open(pbf + ".md5").read().split()[0]
    h = hashlib.md5()
    with open(pbf, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    if md5_expected and h.hexdigest() != md5_expected:
        sys.exit(f"MD5 mismatch: {h.hexdigest()} != {md5_expected}")
    p = Points()
    p.apply_file(pbf, locations=True, idx="flex_mem")
    os.makedirs(out_dir, exist_ok=True)
    data = json.dumps(p.rows, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    gz = gzip.compress(data, compresslevel=9, mtime=0)
    with open(os.path.join(out_dir, "points.json.gz"), "wb") as f:
        f.write(gz)
    counts = {}
    for r in p.rows:
        counts[r[2]] = counts.get(r[2], 0) + 1
    manifest = {
        "dataset": os.path.basename(os.path.normpath(out_dir)),
        "source": "OpenStreetMap via Geofabrik kenya-latest.osm.pbf",
        "sourceMd5": h.hexdigest(),
        "sourceBytes": os.path.getsize(pbf),
        "sourceLastModified": os.environ.get("PBF_LAST_MODIFIED", ""),
        "licence": "ODbL 1.0 (derived database)",
        "attribution": "© OpenStreetMap contributors",
        "builtOn": time.strftime("%Y-%m-%d"),
        "points": len(p.rows),
        "byKind": counts,
        "outputSha256": hashlib.sha256(gz).hexdigest(),
        "outputBytes": len(gz),
        "row": "[lat, lon, kind, name|null, extra|null]",
        "note": "Only mapped features; most Kenyan boreholes are not in OpenStreetMap. Values only as tagged by mappers.",
        "buildSeconds": round(time.time() - t0, 1),
    }
    with open(os.path.join(out_dir, "manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=1, ensure_ascii=False)
    print(json.dumps(manifest, indent=1))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
