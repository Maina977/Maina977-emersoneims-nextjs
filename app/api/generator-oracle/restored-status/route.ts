/**
 * Whether the restored Oracle surfaces are on (owner decision 2026-11-29: on by default;
 * kill switch ORACLE_RESTORED_SURFACES=off). The screens ask this before showing a
 * restored panel; the routes enforce the same switch themselves on every request.
 */
import { restoredSurfacesOn } from '@/lib/generator-oracle/safety/withdrawal';

export const dynamic = 'force-dynamic';

export async function GET() {
  return new Response(JSON.stringify({ restored: restoredSurfacesOn() }), {
    status: 200,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}
