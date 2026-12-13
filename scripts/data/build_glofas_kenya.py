"""
Offline Kenya extract of the GloFAS global river flood hazard maps v2.1.2 (JRC, CC BY 4.0). 2026-12-13.

Why: the flood rating read the JRC open-data server cell by cell at run time, and that server was
unreachable twice on 13 Dec 2026 (rating UNKNOWN for every visitor while it was down). This extract
holds the same cell values for Kenya, so no service is called at run time.

Input:  the 20 source GeoTIFFs for the four 10-degree tiles over Kenya (ID150_N10_E30, ID151_N0_E30,
        ID161_N10_E40, ID162_N0_E40): RP20, RP100, RP500 depth, permanent water, spurious depths.
Output: <out_dir>/manifest.json and <out_dir>/blocks/<tileId>_<blockRow>_<blockCol>.bin.gz

Cells are addressed exactly as lib/data-sources/geotiffPoint.ts does (same origin from the
tie point and pixel scale, the same half-cell shift for PixelIsPoint rasters, the same floor),
so an offline answer is the very cell the live reader would read. Blocks are BLOCK x BLOCK cells.
Only cells whose centre lies inside Geofabrik's kenya.poly grown by POLY_BUFFER degrees are kept
(the reader answers only for points inside kenya.poly, and a cell centre is at most 0.0006 deg from
any point of its cell, so every cell the reader can ask for is kept). A block with no kept wet,
permanent-water or spurious cell is not written (absent block = all dry, all layers false).

Block file (little-endian), one section per layer in LAYERS order:
  u32 count, then count x u16 cell index (row * BLOCK + col), then for depth layers count x u16
  depth in whole centimetres.
Depth layers keep cells with value > 0 (the live reader's test); flag layers keep cells equal to 1.
Depth is stored as max(1, floor(value * 100 + 0.5)) cm: the very digits the site shows (it prints
depth with toFixed(2), which rounds the same way), and a wet cell always stays wet (never rounded to 0). The build stops if any depth
exceeds 655.35 m (u16 range).

Usage: python scripts/data/build_glofas_kenya.py <src_dir> <out_dir> <kenya.poly>
"""
import gzip, hashlib, json, math, os, struct, sys, time
import numpy as np
import tifffile
import shapely
from shapely.geometry import Polygon

TILES = {"N10_E30": 150, "N0_E30": 151, "N10_E40": 161, "N0_E40": 162}
LAYERS = [("rp20", "RP20_depth", True), ("rp100", "RP100_depth", True), ("rp500", "RP500_depth", True),
          ("perm", "permanent_water", False), ("spur", "spurious_depth_areas", False)]
KENYA = (33.8, -4.95, 42.05, 4.7)  # west, south, east, north (covers Geofabrik's kenya.poly)
MARGIN = 0.05
BLOCK = 240
POLY_BUFFER = 0.005


def read_poly(fn):
    pts = []
    with open(fn, encoding="utf-8") as f:
        for line in f:
            parts = line.split()
            if len(parts) == 2:
                try:
                    pts.append((float(parts[0]), float(parts[1])))
                except ValueError:
                    pass
    if len(pts) < 3:
        sys.exit(f"{fn}: no polygon")
    return Polygon(pts)


def header(tf):
    p = tf.pages[0]
    tags = p.tags
    sx, sy = tags["ModelPixelScaleTag"].value[:2]
    tie = tags["ModelTiepointTag"].value
    ox, oy = tie[3] - tie[0] * sx, tie[4] + tie[1] * sy
    gk = tags.get("GeoKeyDirectoryTag")
    if gk is not None:
        v = gk.value
        for k in range(4, len(v), 4):
            if v[k] == 1025 and v[k + 1] == 0 and v[k + 3] == 2:  # RasterPixelIsPoint
                ox -= sx / 2
                oy += sy / 2
    nd = tags.get("GDAL_NODATA")
    nodata = None
    if nd is not None:
        try:
            nodata = float(str(nd.value).strip().strip("\x00"))
        except ValueError:
            nodata = None
    return {"originX": ox, "originY": oy, "scaleX": sx, "scaleY": sy, "width": p.imagewidth, "height": p.imagelength, "nodata": nodata}


def main(src, out, polyfile):
    t0 = time.time()
    poly = read_poly(polyfile)
    area = poly.buffer(POLY_BUFFER)
    shapely.prepare(area)
    os.makedirs(os.path.join(out, "blocks"), exist_ok=True)
    manifest_tiles = {}
    blocks = {}  # (tile, br, bc) -> {layer: (idx array, values array|None)}
    sources = {}
    for name, tid in TILES.items():
        hdr0 = None
        for key, suffix, is_depth in LAYERS:
            fn = os.path.join(src, f"ID{tid}_{name}_{suffix}.tif")
            with open(fn, "rb") as fh:
                sources[os.path.basename(fn)] = hashlib.md5(fh.read()).hexdigest()
            with tifffile.TiffFile(fn) as tf:
                h = header(tf)
                if hdr0 is None:
                    hdr0 = h
                elif any(abs(h[k] - hdr0[k]) > 1e-12 for k in ("originX", "originY", "scaleX", "scaleY")) or h["width"] != hdr0["width"] or h["height"] != hdr0["height"]:
                    sys.exit(f"{fn}: grid differs from the tile's other layers")
                c0 = max(0, math.floor((KENYA[0] - MARGIN - h["originX"]) / h["scaleX"]))
                c1 = min(h["width"], math.floor((KENYA[2] + MARGIN - h["originX"]) / h["scaleX"]) + 1)
                r0 = max(0, math.floor((h["originY"] - (KENYA[3] + MARGIN)) / h["scaleY"]))
                r1 = min(h["height"], math.floor((h["originY"] - (KENYA[1] - MARGIN)) / h["scaleY"]) + 1)
                if c0 >= c1 or r0 >= r1:
                    continue
                a = tf.pages[0].asarray()[r0:r1, c0:c1]
                if is_depth:
                    keep = np.isfinite(a) & (a > 0)
                    if h["nodata"] is not None:
                        keep &= a != np.float32(h["nodata"])
                else:
                    keep = a == 1
                rows, cols = np.nonzero(keep)
                vals = a[rows, cols] if is_depth else None
                rows = rows + r0
                cols = cols + c0
                inside = shapely.contains_xy(area, h["originX"] + (cols + 0.5) * h["scaleX"], h["originY"] - (rows + 0.5) * h["scaleY"])
                rows, cols = rows[inside], cols[inside]
                if vals is not None:
                    vals = vals[inside].astype(np.float64)
                    if vals.size and vals.max() > 655.35:
                        sys.exit(f"{fn}: depth {vals.max()} m exceeds the u16 centimetre range")
                    # floor(v * 100 + 0.5): v is a float32, so v * 100 and + 0.5 are exact in float64, and this is
                    # exactly the n JavaScript's v.toFixed(2) shows (nearest, ties to the larger n).
                    vals = np.maximum(1, np.floor(vals * 100 + 0.5)).astype("<u2")
                br, bc = rows // BLOCK, cols // BLOCK
                order = np.lexsort((cols, rows, bc, br))
                rows, cols, br, bc = rows[order], cols[order], br[order], bc[order]
                if vals is not None:
                    vals = vals[order]
                keys = br.astype(np.int64) * 100000 + bc
                uniq, starts = np.unique(keys, return_index=True)
                ends = list(starts[1:]) + [len(keys)]
                for u, s, e in zip(uniq, starts, ends):
                    k = (name, int(u // 100000), int(u % 100000))
                    idx = ((rows[s:e] % BLOCK) * BLOCK + (cols[s:e] % BLOCK)).astype("<u2")
                    blocks.setdefault(k, {})[key] = (idx, vals[s:e] if vals is not None else None)
                print(f"{name} {key}: window {r1 - r0}x{c1 - c0}, positive {int(keep.sum())}, kept in Kenya {len(rows)}", flush=True)
                del a, keep
        manifest_tiles[name] = {"id": tid, **hdr0}

    total, sha = 0, hashlib.sha256()
    for (name, br, bc) in sorted(blocks):
        parts = []
        for key, _, is_depth in LAYERS:
            idx, vals = blocks[(name, br, bc)].get(key, (np.zeros(0, "<u2"), np.zeros(0, "<u2") if is_depth else None))
            parts.append(struct.pack("<I", len(idx)))
            parts.append(idx.tobytes())
            if is_depth:
                parts.append((vals if vals is not None else np.zeros(0, "<u2")).tobytes())
        gz = gzip.compress(b"".join(parts), compresslevel=9, mtime=0)
        fname = f"{TILES[name]}_{br}_{bc}.bin.gz"
        with open(os.path.join(out, "blocks", fname), "wb") as f:
            f.write(gz)
        sha.update(fname.encode() + hashlib.sha256(gz).digest())
        total += len(gz)

    manifest = {
        "dataset": os.path.basename(os.path.normpath(out)),
        "source": "GloFAS global river flood hazard maps v2.1.2 (JRC / Copernicus EMS), jeodpp.jrc.ec.europa.eu/ftp/jrc-opendata/CEMS-GLOFAS/flood_hazard",
        "licence": "CC BY 4.0",
        "builtOn": time.strftime("%Y-%m-%d"),
        "block": BLOCK,
        "layers": [k for k, _, _ in LAYERS],
        "kenyaBox": KENYA,
        "kenyaPoly": os.path.basename(polyfile),
        "polyBufferDeg": POLY_BUFFER,
        "depthUnit": "cm",
        "marginDeg": MARGIN,
        "tiles": manifest_tiles,
        "blocks": len(blocks),
        "blocksSha256": sha.hexdigest(),
        "outputBytes": total,
        "sourceMd5": sources,
        "buildSeconds": round(time.time() - t0, 1),
    }
    with open(os.path.join(out, "manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=1)
    print(json.dumps({k: manifest[k] for k in ("blocks", "outputBytes", "buildSeconds")}))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2], sys.argv[3])
