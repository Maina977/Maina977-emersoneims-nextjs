/**
 * Batch terrain heights for the browser tools (AquaScan's elevationService).
 *
 * Copernicus DEM GLO-30 read on the server from the public AWS Open Data copy
 * (lib/data-sources/copernicusDem.ts). 2026-11-29: replaces the browser calls
 * to Open-Elevation (no commercial terms) and Open-Meteo's elevation API
 * (non-commercial; already answered 451 by the licence gate), per
 * FREE-DATA-SOURCES-2026-11-29.md §6 item 5.
 *
 * POST { points: [{ lat, lon }, ...] }  (1-100 points)
 * → 200 { elevations: (number|null)[], source, resolution, dataSources }
 * → 503 when no height at all could be read. Never a guessed value.
 */
import { NextRequest, NextResponse } from 'next/server';
import { limitPaidKeyRoute } from '@/lib/security/requestGuard';
import { copernicusElevations, batchTooWide } from '@/lib/data-sources/copernicusDem';
import { dataSources } from '@/lib/data-sources/attribution';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_POINTS = 100;

export async function POST(req: NextRequest) {
  // Each request reads megabytes from the DEM host: per-IP limit like the other quota routes.
  const limited = limitPaidKeyRoute(req, 'terrain-elevation', 30);
  if (limited) return limited;
  let body: unknown;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Request body is not valid JSON' }, { status: 400 }); }
  const raw = (body as { points?: unknown })?.points;
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > MAX_POINTS) {
    return NextResponse.json({ error: `points must be an array of 1 to ${MAX_POINTS} { lat, lon } objects` }, { status: 400 });
  }
  const points: { lat: number; lon: number }[] = [];
  for (const p of raw) {
    const lat = Number((p as { lat?: unknown })?.lat), lon = Number((p as { lon?: unknown })?.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
      return NextResponse.json({ error: 'each point needs a numeric lat (-90..90) and lon (-180..180)' }, { status: 400 });
    }
    points.push({ lat, lon });
  }
  // Points far apart would pull many 1-3 MB tiles (review S1): callers ask for a few km.
  const wide = batchTooWide(points);
  if (wide) return NextResponse.json({ error: wide }, { status: 400 });
  const r = await copernicusElevations(points);
  if (r.elevations.every((v) => v === null)) {
    return NextResponse.json({ error: 'The Copernicus DEM could not be read for these points (service unavailable, or open sea).', available: false }, { status: 503 });
  }
  return NextResponse.json({
    elevations: r.elevations,
    source: r.source,
    resolution: r.resolution,
    dataSources: dataSources(['copernicusDem']),
  });
}
