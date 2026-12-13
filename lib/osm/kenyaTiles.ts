/**
 * Reader for the offline Kenya OpenStreetMap tile sets (2026-12-13), built by
 * scripts/osm/build_kenya_water.py from Geofabrik's Kenya extract (ODbL 1.0).
 *
 * A tile set is <dir>/manifest.json plus <dir>/tiles/<i>_<j>.json.gz, where
 * i = floor(lat / tileDeg) and j = floor(lon / tileDeg). Each tile holds every
 * feature within marginDeg of the tile, cut to the grown tile, so a search of up
 * to the margin around a point needs only the point's own tile.
 *
 * No service is called at run time. Returns null when the set is missing or
 * damaged, so callers can say the lookup failed instead of "nothing mapped".
 * A tile that is absent from a complete set means nothing is mapped there.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

export interface LatLon { lat: number; lon: number }
export interface TileFeature { t: Record<string, string>; l: number[][]; r?: number[][] }
export interface TileManifest { dataset: string; builtOn: string; tileDeg: number; marginDeg: number; tiles: number; attribution: string; licence: string; sourceMd5: string }

const manifests = new Map<string, TileManifest | null>();
const tileCache = new Map<string, TileFeature[]>();
const TILE_CACHE_MAX = 64;

export function tileSetDir(name: string) {
  return path.join(process.cwd(), 'data', 'osm', name);
}

export function loadManifest(dir: string): TileManifest | null {
  if (manifests.has(dir)) return manifests.get(dir)!;
  let m: TileManifest | null = null;
  try {
    const j = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8')) as TileManifest;
    if (j && j.tileDeg > 0 && j.marginDeg > 0 && j.tiles > 0) m = j;
  } catch { m = null; }
  manifests.set(dir, m);
  return m;
}
export function _resetKenyaTiles() { manifests.clear(); tileCache.clear(); }

/**
 * Features of the tile holding the point; [] when no tile file exists (nothing mapped there);
 * null when the set is missing or the tile cannot be read.
 */
export function tileFeatures(dir: string, lat: number, lon: number): { features: TileFeature[]; manifest: TileManifest } | null {
  const m = loadManifest(dir);
  if (!m) return null;
  const name = `${Math.floor(lat / m.tileDeg)}_${Math.floor(lon / m.tileDeg)}.json.gz`;
  const key = `${dir}|${name}`;
  const hit = tileCache.get(key);
  if (hit) return { features: hit, manifest: m };
  const file = path.join(dir, 'tiles', name);
  let features: TileFeature[];
  if (!fs.existsSync(file)) features = [];
  else {
    try {
      const j = JSON.parse(zlib.gunzipSync(fs.readFileSync(file)).toString('utf8'));
      if (!Array.isArray(j)) return null;
      features = j as TileFeature[];
    } catch { return null; }
  }
  if (tileCache.size >= TILE_CACHE_MAX) tileCache.delete(tileCache.keys().next().value as string);
  tileCache.set(key, features);
  return { features, manifest: m };
}

/** Delta-encoded [lat, lon, dlat, dlon, ...] in 1e-6 degree -> points. */
export function decodeLine(a: number[]): LatLon[] {
  const out: LatLon[] = [];
  let la = 0, lo = 0;
  for (let i = 0; i + 1 < a.length; i += 2) {
    la += a[i]; lo += a[i + 1];
    out.push({ lat: la / 1e6, lon: lo / 1e6 });
  }
  return out;
}

/** Metres from p to the nearest point of any of the lines (local flat projection; errors under 0.5 % within 2 km). */
export function lineDistanceM(p: LatLon, lines: LatLon[][]): number {
  const k = Math.cos((p.lat * Math.PI) / 180) * 111320;
  let best = Infinity;
  for (const l of lines) {
    // Segments i..i+1; a one-point line is a zero-length segment.
    for (let i = 0; i < Math.max(1, l.length - 1); i++) {
      const a = l[i], b = l[Math.min(i + 1, l.length - 1)];
      const ax = (a.lon - p.lon) * k, ay = (a.lat - p.lat) * 111320, bx = (b.lon - p.lon) * k, by = (b.lat - p.lat) * 111320;
      const dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy;
      const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len2));
      best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy));
    }
  }
  return best;
}
