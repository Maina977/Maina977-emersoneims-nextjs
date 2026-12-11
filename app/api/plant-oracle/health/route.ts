import { NextResponse } from 'next/server';
import { PLANT_DIAG_VERSION, SOURCES, TESTS, TREES } from '@/lib/plant-oracle/diagnostics';
import { getStats } from '@/lib/plant-oracle/coverage';
import { getJ1939Stats } from '@/lib/plant-oracle/j1939';

/**
 * Plant & Equipment Oracle backend status. Counts are read from the live
 * modules, never typed in. Cached at the CDN for a day: it only changes on deploy.
 */
export const runtime = 'nodejs';
export const revalidate = 86400;

export async function GET() {
  const s = getStats(), j = getJ1939Stats();
  return NextResponse.json({
    ok: true,
    engine: PLANT_DIAG_VERSION,
    totals: { faultCodes: s.codes, brands: s.brands, j1939Spns: j.spns, j1939Fmis: j.fmis, measurementTests: TESTS.length, guidedTests: TREES.length, sources: SOURCES.length },
  }, { headers: { 'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=3600' } });
}
