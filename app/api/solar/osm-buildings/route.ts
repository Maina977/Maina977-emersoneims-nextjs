/**
 * OpenStreetMap buildings around a point, for the Solar Genius 3D view
 * (components/solar-modules/crc/core/calculator/3DVisualizationEngine.ts).
 *
 * 2026-12-03: the 3D view called overpass-api.de from the browser. It now
 * calls this route, which builds the query from a validated box (at most
 * 0.02° a side; the view asks for ±0.005°) and runs it through the server
 * Overpass client lib/data-sources/overpass.ts (identifying User-Agent,
 * mirrors, cache). The browser cannot send Overpass QL.
 *
 * POST { bbox: [south, west, north, east] }
 * → 200 { status, elements: [{ type, id, center, tags }], attribution }
 * → 503 SERVICE UNAVAILABLE when no Overpass server answered.
 * OSM data © OpenStreetMap contributors, ODbL 1.0.
 */
import { NextRequest, NextResponse } from 'next/server';
import { overpassQuery, OSM_ATTRIBUTION } from '@/lib/data-sources/overpass';
import { limitPaidKeyRoute } from '@/lib/security/requestGuard';
import { NO_STORE } from '@/lib/http/edgeCache';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_SPAN_DEG = 0.02;
/** Most elements returned (review N3). */
const MAX_ELEMENTS = 5000;

export async function POST(req: NextRequest) {
  const limited = limitPaidKeyRoute(req, 'solar-osm-buildings', 30);
  if (limited) return limited;
  let body: { bbox?: unknown };
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Request body is not valid JSON' }, { status: 400, headers: NO_STORE }); }
  const b = body?.bbox;
  const n = Array.isArray(b) && b.length === 4 ? b.map(Number) : null;
  const ok = n && n.every(Number.isFinite)
    && Math.abs(n[0]) <= 90 && Math.abs(n[2]) <= 90 && Math.abs(n[1]) <= 180 && Math.abs(n[3]) <= 180
    && n[2] > n[0] && n[3] > n[1] && n[2] - n[0] <= MAX_SPAN_DEG && n[3] - n[1] <= MAX_SPAN_DEG;
  if (!ok) return NextResponse.json({ error: `bbox must be [south, west, north, east] in degrees, at most ${MAX_SPAN_DEG}° on each side` }, { status: 400, headers: NO_STORE });
  const bb = (n as number[]).map((v) => v.toFixed(5)).join(',');
  const r = await overpassQuery<{ type: string; id: number; center?: { lat: number; lon: number }; tags?: Record<string, string> }>(
    `[out:json][timeout:25];(way["building"](${bb});relation["building"](${bb}););out center tags;`,
    { budgetMs: 20000 },
  );
  if (!r) return NextResponse.json({ status: 'SERVICE UNAVAILABLE', error: 'No OpenStreetMap Overpass server answered. Try again later.', attribution: OSM_ATTRIBUTION }, { status: 503, headers: NO_STORE });
  const all = r.elements.filter((e) => e.type === 'way' || e.type === 'relation');
  // Capped so a dense box stays far below the 4.5 MB response limit (review N3).
  const elements = all.slice(0, MAX_ELEMENTS).map((e) => ({ type: e.type, id: e.id, center: e.center, tags: e.tags ?? {} }));
  return NextResponse.json({ status: r.status, elements, truncated: all.length > MAX_ELEMENTS, attribution: OSM_ATTRIBUTION }, { headers: NO_STORE });
}
