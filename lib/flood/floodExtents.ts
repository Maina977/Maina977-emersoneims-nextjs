/**
 * Observed flood extents in Kenya (Building Suite Pro stage 6, 2026-12-11).
 *
 * data/flood/kenya-observed-flood-extents.json is built by scripts/data/build-kenya-flood-extents.py from
 * the Kenya Red Cross Society flood extents (HDX, CC BY) and UNOSAT FL20231124KEN and FL20240426KEN
 * (HDX, CC BY-SA). Only the flood-water layers are included, never the permanent / pre-flood water.
 *
 * Rings keep the shapefile orientation (outer clockwise, holes anticlockwise), so the signed winding
 * number over all rings of a feature is non-zero inside the flooded area and zero in a hole or outside.
 */
import extents from '@/data/flood/kenya-observed-flood-extents.json';

export interface FloodEvent { source: string; event: string; sensor: string; date: string }
interface Feature { e: number; b: [number, number, number, number]; r: number[][] }
interface ExtentFile { format: string; version: number; events: FloodEvent[]; coverage: number[][]; features: Feature[] }

const FILE = extents as unknown as ExtentFile;

/** Bounding box of the analysed area (UNOSAT VIIRS "AnalysisExtent_Kenya", 33.91-41.906 E, 4.677 S-5.414 N), rounded out. */
export const OBSERVED_EXTENTS_COVERAGE = { west: 33.9, south: -4.7, east: 41.95, north: 5.45 } as const;

export const OBSERVED_EXTENTS_SOURCES = [
  'Kenya Red Cross Society, Kenya - Flood extent for Kilifi, Garissa and Tana River (2018, 2019, 2023), HDX, licence CC BY as listed on HDX',
  'UNOSAT FL20231124KEN and FL20240426KEN satellite-detected flood water, HDX, licence CC BY-SA as listed on HDX',
] as const;

const decode = (enc: number[]) => {
  const n = enc.length / 2;
  const xy = new Float64Array(enc.length);
  let x = enc[0], y = enc[1];
  xy[0] = x / 1e5; xy[1] = y / 1e5;
  for (let k = 1; k < n; k++) { x += enc[2 * k]; y += enc[2 * k + 1]; xy[2 * k] = x / 1e5; xy[2 * k + 1] = y / 1e5; }
  return xy;
};
const decoded = new Map<number, Float64Array[]>();
function rings(i: number): Float64Array[] {
  const hit = decoded.get(i);
  if (hit) return hit;
  const out = FILE.features[i].r.map(decode);
  decoded.set(i, out);
  return out;
}
let coverageRings: Float64Array[] | null = null;
/** Inside the area UNOSAT analysed (Kenya, simplified at about 220 m). */
export function insideCoverage(lon: number, lat: number): boolean {
  const c = OBSERVED_EXTENTS_COVERAGE;
  if (lon < c.west || lon > c.east || lat < c.south || lat > c.north) return false;
  coverageRings ??= FILE.coverage.map(decode);
  return insideFeature(coverageRings, lon, lat);
}

/** Signed winding number of one closed ring around (x, y) (Sunday's crossing rule). */
export function winding(xy: ArrayLike<number>, x: number, y: number): number {
  let wn = 0;
  const n = xy.length / 2;
  for (let k = 0; k < n - 1; k++) {
    const x1 = xy[2 * k], y1 = xy[2 * k + 1], x2 = xy[2 * k + 2], y2 = xy[2 * k + 3];
    const side = (x2 - x1) * (y - y1) - (x - x1) * (y2 - y1);
    if (y1 <= y) { if (y2 > y && side > 0) wn++; }
    else if (y2 <= y && side < 0) wn--;
  }
  return wn;
}

export function insideFeature(featureRings: ArrayLike<number>[], x: number, y: number): boolean {
  let total = 0;
  for (const r of featureRings) total += winding(r, x, y);
  return total !== 0;
}

export type ObservedFloodResult =
  | { status: 'outside-coverage' }
  | { status: 'checked'; events: FloodEvent[] };

/** Every mapped flood event whose extent contains the point (longitude, latitude). */
export function observedFloodsAt(lon: number, lat: number): ObservedFloodResult {
  if (!insideCoverage(lon, lat)) return { status: 'outside-coverage' };
  const hits = new Set<number>();
  FILE.features.forEach((f, i) => {
    if (hits.has(f.e)) return;
    const [w, s, e, n] = f.b;
    if (lon < w || lon > e || lat < s || lat > n) return;
    if (insideFeature(rings(i), lon, lat)) hits.add(f.e);
  });
  return { status: 'checked', events: [...hits].sort((a, b) => a - b).map((k) => FILE.events[k]) };
}

export const OBSERVED_EXTENTS_INFO = { format: FILE.format, version: FILE.version, events: FILE.events.length, features: FILE.features.length };
