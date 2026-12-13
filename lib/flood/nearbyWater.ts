/**
 * Mapped water near a point, from OpenStreetMap (Building Suite Pro stage 6, 2026-12-11).
 *
 * Distances are to the nearest point of each mapped line or shore, not to a way's "centre": the former
 * lookup (out center) measured to the middle of each way, which for a long river can be kilometres from the
 * part of the river beside the site. Geometry is requested clipped to a box around the point
 * (out geom(bbox)), so a large lake such as Victoria does not send its whole shoreline.
 */
import { overpassQuery } from '@/lib/data-sources/overpass';
import { circleInsideKenyaExtract } from '@/lib/osm/kenyaCoverage';
import { decodeLine, tileFeatures, tileSetDir, type TileFeature, type TileManifest } from '@/lib/osm/kenyaTiles';
import type { NearbyWater, WaterKind } from './riparianLaw';

export const WATER_RADIUS_M = 2000;

interface LatLon { lat: number; lon: number }
interface OsmElement { type: 'node' | 'way' | 'relation'; lat?: number; lon?: number; tags?: Record<string, string>; geometry?: (LatLon | null)[]; members?: { type: string; role: string; geometry?: (LatLon | null)[] }[] }

export function waterQuery(lat: number, lon: number, radiusM = WATER_RADIUS_M): string {
  const dLat = radiusM / 111320, dLon = radiusM / (111320 * Math.max(0.05, Math.cos((lat * Math.PI) / 180)));
  const bbox = `${(lat - dLat).toFixed(6)},${(lon - dLon).toFixed(6)},${(lat + dLat).toFixed(6)},${(lon + dLon).toFixed(6)}`;
  const a = `(around:${radiusM},${lat},${lon})`;
  return `[out:json][timeout:20];(way["waterway"~"^(river|stream|brook|tidal_channel|canal|drain|ditch)$"]${a};way["natural"="water"]${a};relation["natural"="water"]${a};way["waterway"="riverbank"]${a};way["natural"="coastline"]${a};node["natural"="spring"]${a};way["natural"="wetland"]${a};relation["natural"="wetland"]${a};);out geom(${bbox});`;
}

/** OSM tags -> the kind of water the regulations name. null = not water for this purpose. */
export function classify(tags: Record<string, string> = {}): WaterKind | null {
  const ww = tags.waterway, nat = tags.natural, water = tags.water;
  if (ww === 'tidal_channel' || (ww && tags.tidal === 'yes')) return 'tidal watercourse';
  if (ww === 'river' || ww === 'stream' || ww === 'brook' || ww === 'riverbank') return 'watercourse';
  if (ww === 'canal' || ww === 'drain' || ww === 'ditch') return 'artificial channel';
  if (nat === 'coastline') return 'ocean';
  if (nat === 'spring') return 'spring';
  if (nat === 'wetland') return 'wetland';
  if (nat === 'water') {
    if (water === 'river' || water === 'stream' || water === 'oxbow' || water === 'rapids') return tags.tidal === 'yes' ? 'tidal watercourse' : 'watercourse';
    if (water === 'canal' || water === 'ditch' || water === 'drain') return 'artificial channel';
    if (water === 'lagoon' && tags.salt === 'yes') return 'ocean';
    if (water === 'wastewater' || water === 'basin' || water === 'fishpond' || water === 'pond' || water === 'reflecting_pool' || water === 'moat') return 'lake or reservoir';
    return 'lake or reservoir'; // lake, reservoir, untagged standing water
  }
  return null;
}

/** Metres between a point and a segment, on a local flat projection (errors under 0.5 % within 2 km). */
export function pointSegmentM(p: LatLon, a: LatLon, b: LatLon): number {
  const k = Math.cos((p.lat * Math.PI) / 180) * 111320;
  const ax = (a.lon - p.lon) * k, ay = (a.lat - p.lat) * 111320, bx = (b.lon - p.lon) * k, by = (b.lat - p.lat) * 111320;
  const dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len2));
  return Math.hypot(ax + t * dx, ay + t * dy);
}

function minDistance(p: LatLon, lines: LatLon[][]): number {
  let best = Infinity;
  for (const l of lines) {
    if (l.length === 1) best = Math.min(best, pointSegmentM(p, l[0], l[0]));
    for (let i = 0; i + 1 < l.length; i++) best = Math.min(best, pointSegmentM(p, l[i], l[i + 1]));
  }
  return best;
}

/** Even-odd test over closed rings (a lake drawn as a closed way or a multipolygon's outer and inner rings). */
function insideRings(p: LatLon, rings: LatLon[][]): boolean {
  let inside = false;
  for (const r of rings) {
    if (r.length < 4 || r[0].lat !== r[r.length - 1].lat || r[0].lon !== r[r.length - 1].lon) continue;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      if ((r[i].lat > p.lat) !== (r[j].lat > p.lat) && p.lon < ((r[j].lon - r[i].lon) * (p.lat - r[i].lat)) / (r[j].lat - r[i].lat) + r[i].lon) inside = !inside;
    }
  }
  return inside;
}

/** Splits a clipped geometry (nulls mark points outside the bbox) into continuous runs. */
function runs(g: (LatLon | null)[] | undefined): LatLon[][] {
  const out: LatLon[][] = [];
  let cur: LatLon[] = [];
  for (const q of g ?? []) { if (q) cur.push(q); else { if (cur.length) out.push(cur); cur = []; } }
  if (cur.length) out.push(cur);
  return out;
}

export function waterFromElements(p: LatLon, elements: OsmElement[]): NearbyWater[] {
  const out: NearbyWater[] = [];
  for (const e of elements) {
    const kind = classify(e.tags);
    if (!kind) continue;
    let lines: LatLon[][] = [];
    let isArea = false;
    if (e.type === 'node' && e.lat != null && e.lon != null) lines = [[{ lat: e.lat, lon: e.lon }]];
    else if (e.type === 'way') { lines = runs(e.geometry); isArea = (e.tags?.natural === 'water' || e.tags?.natural === 'wetland' || e.tags?.waterway === 'riverbank'); }
    else if (e.type === 'relation') { lines = (e.members ?? []).flatMap((mb) => runs(mb.geometry)); isArea = true; }
    if (!lines.length) continue;
    // A point inside a lake, wetland or river-surface polygon is at distance 0. Rings clipped by the box are not
    // closed, so for a point far inside a very large lake no shore may be returned at all; the satellite water
    // record (open water) reports that case in the flood rating.
    const inside = isArea && insideRings(p, lines);
    const d = inside ? 0 : minDistance(p, lines);
    if (!Number.isFinite(d)) continue;
    out.push({ kind, distanceM: Math.round(d), name: e.tags?.name ?? null, osmTag: e.tags?.waterway ? `waterway=${e.tags.waterway}` : `natural=${e.tags?.natural}${e.tags?.water ? `, water=${e.tags.water}` : ''}` });
  }
  return out.sort((a, b) => a.distanceM - b.distanceM);
}

/** Offline Kenya water index (2026-12-13): scripts/osm/build_kenya_water.py, Geofabrik extract, ODbL. */
export const KENYA_WATER_SET = 'kenya-water-v1';

/**
 * Water near the point from tile features: lines give distances (real lines and real shores only,
 * never the edges where an area was cut to the tile); rings say whether the point is inside an area.
 */
export function waterFromTile(p: LatLon, features: TileFeature[]): NearbyWater[] {
  const out: NearbyWater[] = [];
  for (const f of features) {
    const kind = classify(f.t);
    if (!kind) continue;
    const inside = !!f.r?.length && insideRings(p, f.r.map(decodeLine));
    const d = inside ? 0 : minDistance(p, f.l.map(decodeLine));
    if (!Number.isFinite(d)) continue;
    out.push({ kind, distanceM: Math.round(d), name: f.t.name ?? null, osmTag: f.t.waterway ? `waterway=${f.t.waterway}` : `natural=${f.t.natural}${f.t.water ? `, water=${f.t.water}` : ''}` });
  }
  return out.sort((a, b) => a.distanceM - b.distanceM);
}

/** null when the point's search circle is not wholly inside the Kenya extract, or the index cannot be read. */
export function nearbyWaterOffline(lat: number, lon: number, dir = tileSetDir(KENYA_WATER_SET)): { status: 'ok'; water: NearbyWater[]; offline: TileManifest } | null {
  if (!circleInsideKenyaExtract(lat, lon, WATER_RADIUS_M)) return null;
  const t = tileFeatures(dir, lat, lon);
  if (!t) return null;
  return { status: 'ok', water: waterFromTile({ lat, lon }, t.features).filter((w) => w.distanceM <= WATER_RADIUS_M), offline: t.manifest };
}

export async function nearbyWater(lat: number, lon: number, opts: { fetchImpl?: typeof fetch; offlineDir?: string | null } = {}): Promise<{ status: 'ok'; water: NearbyWater[]; offline?: TileManifest } | { status: 'failed' }> {
  // Inside Kenya the offline index answers; no outside service is called (Overpass banned/failing, 13 Dec).
  if (opts.offlineDir !== null) {
    const off = nearbyWaterOffline(lat, lon, opts.offlineDir ?? undefined);
    if (off) return off;
  }
  const r = await overpassQuery<OsmElement>(waterQuery(lat, lon), { timeoutMs: 15000, fetchImpl: opts.fetchImpl });
  if (!r) return { status: 'failed' };
  return { status: 'ok', water: waterFromElements({ lat, lon }, r.elements).filter((w) => w.distanceM <= WATER_RADIUS_M) };
}
