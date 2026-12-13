import { NextRequest, NextResponse } from 'next/server';
import { overpassQuery, OSM_ATTRIBUTION } from '@/lib/data-sources/overpass';
import { roofFromElements, roofNotFound, roofParams, roofQuery, type RoofElement } from '@/lib/solar/roofFromOsm';

// Building footprints near a coordinate from OSM Overpass. No footprint, or no
// answer, gives roofAreaM2 null (2026-11-14: a default 120 m² "typical Kenyan
// residential" roof, or 80 m² for an unmeasurable footprint, was returned instead).
// 2026-12-13: the selection and area logic moved to lib/solar/roofFromOsm.ts, shared with the
// browser lookup; it now takes the building at the point (or the nearest), not the largest.
// Security sweep 2026-11-26: every value written into the query is validated (roofParams).

export async function POST(request: NextRequest) {
  try {
    const p = roofParams(await request.json());
    if (!p.ok) return NextResponse.json({ error: p.error }, { status: 400 });
    const data = await overpassQuery<RoofElement>(roofQuery(p.lat, p.lon, p.searchRadiusM), { timeoutMs: 12000 });
    if (!data) {
      return NextResponse.json(roofNotFound(p.assumedPitchDegrees, 'SERVICE UNAVAILABLE: OpenStreetMap did not answer. Measure or draw the roof.', 'SERVICE UNAVAILABLE'));
    }
    return NextResponse.json(roofFromElements(data.elements, p.lat, p.lon, p.searchRadiusM, p.assumedPitchDegrees, OSM_ATTRIBUTION));
  } catch (err) {
    console.error('[solar/roof-autofill]', err);
    return NextResponse.json(roofNotFound(15, err instanceof Error ? err.message : 'Roof lookup failed: measure or draw the roof.', 'SERVICE UNAVAILABLE'));
  }
}
