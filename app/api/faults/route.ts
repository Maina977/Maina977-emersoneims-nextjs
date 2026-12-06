/**
 * SolarGeniusPro fault catalogue endpoint.
 *
 * Serves the fault-codes catalogue (lib/solar-genius/data/fault-codes.json).
 * Since 2026-12-06 the Deye codes are copied from Deye's own manual and marked
 * verified: true with the source; every other brand is marked verified: false
 * until checked against that maker's manual. See `_provenance` in the payload.
 */
import { NextRequest } from 'next/server';
import { handleSolarGenius } from '@/lib/solar-genius/adapter';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  return handleSolarGenius(req, 'faults', []);
}
