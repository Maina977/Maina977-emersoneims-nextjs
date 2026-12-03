/**
 * Mapped water points (wells, boreholes, springs…) in a bounding box, from
 * OpenStreetMap via the server Overpass client lib/data-sources/overpass.ts.
 *
 * 2026-11-29 (FREE-DATA-SOURCES-2026-11-29.md §6): AquaScan's
 * advancedHydroEngine called overpass-api.de straight from the browser,
 * without the identifying User-Agent that server requires (it answers 406),
 * with no mirror fallback and no caching. The browser now calls this route.
 * The query is built here from a validated box and a fixed feature set; the
 * client cannot send Overpass QL.
 *
 * POST { bbox: [south, west, north, east], set?: 'water-points' | 'wells' }
 * → 200 { status: 'OK' | 'NO MATCH FOUND', elements: [{ id, lat, lon, tags }], attribution }
 * → 503 SERVICE UNAVAILABLE when no Overpass server answered (never an empty list).
 * OSM data © OpenStreetMap contributors, ODbL 1.0.
 */
import { NextRequest, NextResponse } from 'next/server';
import { overpassQuery, OSM_ATTRIBUTION } from '@/lib/data-sources/overpass';
import { limitPaidKeyRoute } from '@/lib/security/requestGuard';
import { NO_STORE } from '@/lib/http/edgeCache';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Widest box accepted on either axis (the engine asks for ±50 km ≈ 0.9°). */
const MAX_SPAN_DEG = 1.0;
/** Most elements returned (review N3). */
const MAX_ELEMENTS = 5000;

const SETS = {
  'water-points': ['node["man_made"="water_well"]', 'node["man_made"="borehole"]', 'node["man_made"="monitoring_well"]', 'node["man_made"="pumping_station"]', 'node["natural"="spring"]', 'node["waterway"="borehole"]'],
  wells: ['node["man_made"="water_well"]', 'node["man_made"="borehole"]'],
} as const;
type SetName = keyof typeof SETS;

function buildWaterPointQuery(bbox: [number, number, number, number], set: SetName): string {
  const bb = bbox.map((v) => v.toFixed(4)).join(',');
  return `[out:json][timeout:15];(${SETS[set].map((s) => `${s}(${bb});`).join('')});out body;`;
}

export async function POST(req: NextRequest) {
  // Shared public Overpass servers: per-IP limit like the other quota routes.
  const limited = limitPaidKeyRoute(req, 'aquascan-osm-water-points', 30);
  if (limited) return limited;
  let body: { bbox?: unknown; set?: unknown };
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Request body is not valid JSON' }, { status: 400, headers: NO_STORE }); }
  const b = body?.bbox;
  const set = (body?.set ?? 'water-points') as SetName;
  if (!Object.prototype.hasOwnProperty.call(SETS, set)) {
    return NextResponse.json({ error: `set must be one of ${Object.keys(SETS).join(', ')}` }, { status: 400, headers: NO_STORE });
  }
  const nums = Array.isArray(b) && b.length === 4 ? b.map(Number) : null;
  const okBox = nums && nums.every(Number.isFinite)
    && Math.abs(nums[0]) <= 90 && Math.abs(nums[2]) <= 90 && Math.abs(nums[1]) <= 180 && Math.abs(nums[3]) <= 180
    && nums[2] > nums[0] && nums[3] > nums[1]
    && nums[2] - nums[0] <= MAX_SPAN_DEG && nums[3] - nums[1] <= MAX_SPAN_DEG;
  if (!okBox) {
    return NextResponse.json({ error: `bbox must be [south, west, north, east] in degrees, at most ${MAX_SPAN_DEG}° on each side` }, { status: 400, headers: NO_STORE });
  }
  const r = await overpassQuery<{ id: number; lat: number; lon: number; tags?: Record<string, string> }>(
    buildWaterPointQuery(nums as [number, number, number, number], set),
    { budgetMs: 20000 },
  );
  if (!r) {
    return NextResponse.json({ status: 'SERVICE UNAVAILABLE', error: 'No OpenStreetMap Overpass server answered. Try again later.', attribution: OSM_ATTRIBUTION }, { status: 503, headers: NO_STORE });
  }
  const all = r.elements.filter((e) => typeof e.lat === 'number' && typeof e.lon === 'number');
  // Capped so a dense box stays far below the 4.5 MB response limit (review N3).
  const elements = all.slice(0, MAX_ELEMENTS).map((e) => ({ id: e.id, lat: e.lat, lon: e.lon, tags: e.tags ?? {} }));
  return NextResponse.json({ status: r.status, elements, truncated: all.length > MAX_ELEMENTS, attribution: OSM_ATTRIBUTION }, { headers: NO_STORE });
}
