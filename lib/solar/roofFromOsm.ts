/**
 * Roof footprint at a coordinate from OpenStreetMap building outlines (shared by the
 * /api/solar/roof-autofill route and the browser lookup, 2026-12-13).
 *
 * 2026-12-13 fix: the route took the LARGEST building within the search radius, so a house next
 * to a warehouse got the warehouse's roof. Now: the building whose outline contains the point;
 * if none does, the nearest outline within the radius, and the answer says how far away it is.
 * No outline, or no answer, gives roofAreaM2 null (never a default roof).
 */
export const OSM_ROOF_ATTRIBUTION = '© OpenStreetMap contributors (ODbL)';

type Pt = { lat: number; lon: number };
export type RoofElement = { type: string; id: number; tags?: Record<string, string>; geometry?: Pt[]; members?: { role?: string; geometry?: Pt[] }[] };

export type RoofStatus = 'OK' | 'NO MATCH FOUND' | 'SERVICE UNAVAILABLE' | 'INSUFFICIENT EVIDENCE';

export function roofNotFound(assumedPitchDegrees: number, note: string, status: Exclude<RoofStatus, 'OK'> = 'NO MATCH FOUND') {
  return { status, found: false as const, roofAreaM2: null, usableRoofM2: null, pitchDegrees: assumedPitchDegrees, roofType: 'unknown', source: 'none', note };
}

/** Validation shared by the route and the browser (security sweep 2026-11-26: values go into the query). */
export function roofParams(body: { lat?: unknown; lon?: unknown; searchRadiusM?: unknown; assumedPitchDegrees?: unknown }):
  { ok: true; lat: number; lon: number; searchRadiusM: number; assumedPitchDegrees: number } | { ok: false; error: string } {
  const { lat, lon } = body;
  const searchRadiusM = body.searchRadiusM === undefined ? 50 : body.searchRadiusM;
  const assumedPitchDegrees = body.assumedPitchDegrees === undefined ? 15 : body.assumedPitchDegrees;
  if (typeof lat !== 'number' || typeof lon !== 'number' || !Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) return { ok: false, error: 'lat and lon must be numbers' };
  if (typeof searchRadiusM !== 'number' || !Number.isFinite(searchRadiusM) || searchRadiusM < 5 || searchRadiusM > 200) return { ok: false, error: 'searchRadiusM must be a number from 5 to 200' };
  if (typeof assumedPitchDegrees !== 'number' || !Number.isFinite(assumedPitchDegrees) || assumedPitchDegrees < 0 || assumedPitchDegrees > 60) return { ok: false, error: 'assumedPitchDegrees must be a number from 0 to 60' };
  return { ok: true, lat, lon, searchRadiusM, assumedPitchDegrees };
}

export function roofQuery(lat: number, lon: number, searchRadiusM: number): string {
  return `[out:json][timeout:15];(way["building"](around:${searchRadiusM},${lat},${lon});relation["building"](around:${searchRadiusM},${lat},${lon}););out geom;`;
}

/**
 * Shoelace area of a ring in square metres ((lon, lat) degrees on a sphere of radius 6,371 km, cos-corrected).
 * Against the WGS84 ellipsoid the error is within about 1 % (0.3 % at the equator), well inside a roof survey's tolerance.
 */
export function polygonAreaM2(ring: Pt[]): number {
  if (ring.length < 3) return 0;
  const mPerLat = (Math.PI / 180) * 6371000;
  const mPerLon = mPerLat * Math.cos(((ring.reduce((s, p) => s + p.lat, 0) / ring.length) * Math.PI) / 180);
  let a = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) a += ring[j].lon * mPerLon * ring[i].lat * mPerLat - ring[i].lon * mPerLon * ring[j].lat * mPerLat;
  return Math.abs(a / 2);
}

function inside(p: Pt, ring: Pt[]): boolean {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    if ((ring[i].lat > p.lat) !== (ring[j].lat > p.lat) && p.lon < ((ring[j].lon - ring[i].lon) * (p.lat - ring[i].lat)) / (ring[j].lat - ring[i].lat) + ring[i].lon) c = !c;
  }
  return c;
}

function edgeDistanceM(p: Pt, ring: Pt[]): number {
  const k = Math.cos((p.lat * Math.PI) / 180) * 111320;
  let best = Infinity;
  for (let i = 0; i + 1 < ring.length; i++) {
    const ax = (ring[i].lon - p.lon) * k, ay = (ring[i].lat - p.lat) * 111320, bx = (ring[i + 1].lon - p.lon) * k, by = (ring[i + 1].lat - p.lat) * 111320;
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l2));
    best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy));
  }
  return best;
}

/** Closed outer rings of a way or a multipolygon relation (outer members that close on themselves). */
function outerRings(e: RoofElement): Pt[][] {
  const closed = (g?: Pt[]) => !!g && g.length >= 4 && g[0].lat === g[g.length - 1].lat && g[0].lon === g[g.length - 1].lon;
  if (e.type === 'way') return closed(e.geometry) ? [e.geometry as Pt[]] : [];
  if (e.type === 'relation') return (e.members ?? []).filter((m) => m.role !== 'inner' && closed(m.geometry)).map((m) => m.geometry as Pt[]);
  return [];
}

export function roofFromElements(elements: RoofElement[], lat: number, lon: number, searchRadiusM: number, assumedPitchDegrees: number, attribution = OSM_ROOF_ATTRIBUTION) {
  if (!elements.length) return roofNotFound(assumedPitchDegrees, `No building footprint is mapped within ${searchRadiusM} m: measure or draw the roof.`);
  const p = { lat, lon };
  let best: { e: RoofElement; area: number; d: number } | null = null;
  for (const e of elements) {
    for (const ring of outerRings(e)) {
      const area = polygonAreaM2(ring);
      if (!(area > 0)) continue;
      const d = inside(p, ring) ? 0 : edgeDistanceM(p, ring);
      if (d > searchRadiusM) continue;
      // Containing outlines first (the smallest, for a building inside a compound outline), then the nearest.
      if (!best || d < best.d || (d === 0 && best.d === 0 && area < best.area)) best = { e, area, d };
    }
  }
  if (!best) return roofNotFound(assumedPitchDegrees, 'A building is mapped here but without a usable outline: measure or draw the roof.', 'INSUFFICIENT EVIDENCE');
  const roofAreaM2 = Math.round(best.area);
  const tags = best.e.tags ?? {};
  const distanceM = Math.round(best.d);
  return {
    status: 'OK' as const,
    found: true as const,
    roofAreaM2,
    usableRoofM2: Math.round(roofAreaM2 * 0.7), // planning assumption: 70 % usable after setbacks
    pitchDegrees: assumedPitchDegrees,
    roofType: tags['roof:shape'] ?? tags['building:roof'] ?? 'unknown',
    levels: tags['building:levels'] ? parseInt(tags['building:levels'], 10) : null,
    osmId: best.e.id,
    osmType: best.e.type,
    matchedBy: distanceM === 0 ? 'building at the point' : 'nearest building',
    distanceM,
    source: 'osm',
    attribution,
    usableNote: `Usable area assumes 70 % of the footprint after edge setbacks; confirm on site.${distanceM > 0 ? ` No outline contains the point; this is the nearest one, ${distanceM} m away: check it is the right building.` : ''}`,
  };
}
