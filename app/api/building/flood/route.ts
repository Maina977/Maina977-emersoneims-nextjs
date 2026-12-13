/**
 * Flood and riparian screening API (Building Suite Pro stage 6, directive v2, 2026-12-11). Not a flood study.
 *
 * Rating HIGH / MODERATE / LOW MAPPED / UNKNOWN from separate evidence (lib/flood/floodEvidence.ts):
 * modelled river flooding (JRC GloFAS hazard maps), observed surface water (JRC Global Surface Water),
 * mapped flood events (Kenya Red Cross, UNOSAT) and ground elevation (Copernicus DEM, for low coastal land).
 * River presence and the Kenyan riparian rules are reported separately (lib/flood/riparianLaw.ts).
 * Rainfall history (NASA POWER, or licensed Open-Meteo) is shown as context and never sets the rating.
 *
 * Replaced 2026-12-11 (directive v2 section 6): the 0-100 "risk score" from elevation above sea level,
 * distance to the CENTRE of the nearest OSM water way and rainfall totals. It rated inland floodplains LOW
 * (every inland Kenyan site got the minimum elevation points) and measured river distance to the middle of a
 * way, which can be kilometres from the bank beside the site. A failed source now gives UNKNOWN, never LOW.
 */

import { NextRequest, NextResponse } from 'next/server';
import { ipHeaders, limitPaidKeyRoute } from '@/lib/security/requestGuard';
import { licensedOpenMeteoUrl, OPEN_METEO_DISABLED_MESSAGE } from '@/lib/data-sources/openMeteo';
import { fetchNasaPowerPrecipitation } from '@/lib/data-sources/nasaPower';
import { fetchPointElevation } from '@/lib/data-sources/elevation';
import { dataSources, type SourceKey } from '@/lib/data-sources/attribution';
import { glofasAt } from '@/lib/data-sources/glofasHazard';
import { surfaceWaterAt } from '@/lib/data-sources/globalSurfaceWater';
import { observedFloodsAt, insideCoverage } from '@/lib/flood/floodExtents';
import { rateFlood, type FloodRating } from '@/lib/flood/floodEvidence';
import { nearbyWater } from '@/lib/flood/nearbyWater';
import { riparianFor } from '@/lib/flood/riparianLaw';

export const maxDuration = 30;

const OPEN_METEO_HISTORICAL_URL = 'https://archive-api.open-meteo.com/v1/archive';

type Rainfall = { annual: number; maxDaily: number; extremeDays: number; source?: string; note?: string };

async function fetchHistoricalPrecipitation(lat: number, lng: number): Promise<Rainfall | null> {
  try {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setFullYear(startDate.getFullYear() - 10);
    const params = new URLSearchParams({
      latitude: lat.toString(), longitude: lng.toString(),
      start_date: startDate.toISOString().split('T')[0], end_date: endDate.toISOString().split('T')[0],
      daily: 'precipitation_sum',
    });
    // Licence gate (2026-11-14): Open-Meteo only when licensed; otherwise NASA POWER daily corrected precipitation.
    const url = licensedOpenMeteoUrl(`${OPEN_METEO_HISTORICAL_URL}?${params}`);
    if (!url) {
      console.warn(OPEN_METEO_DISABLED_MESSAGE);
      return await fetchNasaPowerPrecipitation(lat, lng, startDate, endDate);
    }
    const response = await fetch(url, { signal: AbortSignal.timeout(20000) });
    if (response?.ok) {
      const data = await response.json();
      const valid = ((data.daily?.precipitation_sum || []) as (number | null)[]).filter((p): p is number => p !== null && p >= 0);
      if (valid.length === 0) return null;
      const years = valid.length / 365;
      return {
        source: 'Open-Meteo Historical (licensed)',
        annual: Math.round(valid.reduce((a, b) => a + b, 0) / years),
        maxDaily: Math.round(Math.max(...valid) * 10) / 10,
        extremeDays: Math.round(valid.filter((p) => p > 50).length / years),
      };
    }
  } catch (error) {
    console.error('[Flood] Historical precipitation fetch failed:', error);
  }
  return null;
}

/** What to do, by rating. No heights or foundation types: those follow a survey, local flood records and design. */
function advice(rating: FloodRating): string[] {
  if (rating === 'HIGH') return [
    'Get the local flood history before buying or designing: county records, the Water Resources Authority, neighbours and flood marks on walls and trees.',
    'Set the ground-floor level above the highest flood level known locally; a site survey fixes the height.',
    'Ask a structural engineer whether a raised floor or raised structure is needed; the foundation type follows a soil investigation.',
    'Avoid basements; keep bedrooms, electrical boards, sockets and meters above the likely flood level.',
    'Lead surface water away from the building with perimeter drains, and keep storm runoff on site where possible (soakaways or a detention area sized by an engineer).',
  ];
  if (rating === 'MODERATE') return [
    'Ask the county and neighbours about past floods, and have the site surveyed before setting floor levels.',
    'Raise the floor above the surrounding ground and grade the land to fall away from the building.',
    'Provide surface drainage sized for the site; any basement needs waterproofing (tanking) and a pump.',
  ];
  if (rating === 'LOW MAPPED') return [
    'No mapped river flooding here, but drainage still matters: grade the ground away from the building and provide roof gutters and site drainage.',
    'Look at the ground for low points, gullies and signs of standing water after rain; ask neighbours.',
  ];
  return [
    'Treat flood risk as unknown until the missing sources answer or the site is checked on the ground: look for low points, watercourses and flood marks, and ask the county and neighbours.',
  ];
}

const LIMITATIONS = [
  'The result is for the point entered (one map cell of about 30-90 m), not the whole plot. Check the lowest part of the plot too.',
  'Modelled flooding covers rivers draining more than 500 km2 only. Small streams, blocked drains, rain-on-ground (pluvial) and sea flooding are not modelled.',
  'The model assumes no flood defences, uses global terrain data and is "not an official flood hazard map" (JRC).',
  'Satellites see water only when they pass over in clear weather; short floods, floods under cloud and water under trees or roofs are missed.',
  'For design, confirm with a site survey, the county flood records and a qualified engineer.',
];

export async function POST(request: NextRequest) {
  const limited = limitPaidKeyRoute(request, 'building-flood', 60);
  if (limited) return limited;
  try {
    const body = await request.json();
    const { latitude, longitude } = body ?? {};
    if (typeof latitude !== 'number' || typeof longitude !== 'number' || !Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
      return NextResponse.json({ success: false, error: 'Invalid coordinates' }, { status: 400 });
    }

    const [modelled, observed, ground, water, rainfall] = await Promise.all([
      glofasAt(longitude, latitude),
      surfaceWaterAt(longitude, latitude),
      fetchPointElevation(latitude, longitude),
      nearbyWater(latitude, longitude),
      fetchHistoricalPrecipitation(latitude, longitude),
    ]);
    const history = observedFloodsAt(longitude, latitude);
    const inKenya = insideCoverage(longitude, latitude);
    const flood = rateFlood({ modelled, observed, history, groundElevationM: ground?.elevationM ?? null });
    const riparian = riparianFor(water, inKenya);

    const keys: SourceKey[] = ['glofas', 'gsw', 'osm'];
    if (history.status === 'checked') keys.push('krcsFlood', 'unosatFlood');
    if (ground) keys.push('copernicusDem');
    if (rainfall && /NASA/i.test(rainfall.source ?? '')) keys.push('nasaPower');
    const credits = dataSources(keys);
    // An answer given while any source was down must not be kept by the edge cache
    // (the site-wide header in next.config.ts would hold it for 10 min + stale): a
    // passing outage would otherwise be served to the next visitors as the result.
    const degraded = flood.missing.length > 0 || riparian.status === 'lookup failed' || !ground || !rainfall;

    return NextResponse.json({
      success: true,
      data: {
        rating: flood.rating,
        basis: flood.basis,
        missing: flood.missing,
        evidence: flood.lines,
        openWater: flood.openWater,
        riparian,
        ground: ground ? { elevationM: ground.elevationM, source: ground.source } : null,
        rainfall: rainfall ? { annualMm: rainfall.annual, wettestDayMm: rainfall.maxDaily, source: rainfall.source ?? 'Rainfall history', note: rainfall.note ?? null, role: 'context only; not used in the rating' } : null,
        advice: advice(flood.rating),
        limitations: LIMITATIONS,
        method: 'Screening from separate evidence: modelled river flooding, observed surface water, mapped flood events and ground elevation. Not a flood study; no depths for design.',
        version: flood.version,
        source: `GloFAS v2.1.2 + JRC Global Surface Water v1.5${history.status === 'checked' ? ' + Kenya Red Cross / UNOSAT flood extents' : ''}${ground ? ` + ${ground.source}` : ''} + OpenStreetMap water${water.status === 'ok' && water.offline ? ` (Kenya extract built ${water.offline.builtOn})` : ''}`,
        dataSourcesCredit: credits.line,
        credits: credits.credits,
      },
    }, degraded ? { headers: { 'Cache-Control': 'no-store' } } : undefined);
  } catch (error) {
    console.error('[Flood API] Error:', error);
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : 'Failed to assess flood risk' }, { status: 500, headers: { 'Cache-Control': 'no-store' } });
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const lat = searchParams.get('lat');
  const lng = searchParams.get('lng');
  if (!lat || !lng) {
    return NextResponse.json({ success: false, error: 'Missing lat and lng parameters' }, { status: 400 });
  }
  const mockRequest = new Request(request.url, {
    method: 'POST',
    body: JSON.stringify({ latitude: parseFloat(lat), longitude: parseFloat(lng) }),
    headers: { 'Content-Type': 'application/json', ...ipHeaders(request) },
  });
  return POST(mockRequest as NextRequest);
}
