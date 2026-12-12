import { NextResponse } from 'next/server';
import { ENGINE_CODES } from '@/lib/plant-oracle/engineCodes';
import { OEM_FAULT_CODES } from '@/lib/plant-oracle/oemFaultCodes';
import type { OfflinePack } from '@/lib/plant-oracle/offline';

/**
 * Plant Oracle offline pack (2026-12-12): every sourced code the search holds,
 * in one file the phone saves for use with no signal (lib/plant-oracle/offline.ts).
 *
 * force-static: built once at deploy and served from the CDN like a file, so
 * it costs no function invocations. About 110 KB compressed.
 */
export const dynamic = 'force-static';

export function GET() {
  const pack: OfflinePack = {
    v: `${ENGINE_CODES.length}-${OEM_FAULT_CODES.length}`,
    engine: ENGINE_CODES as OfflinePack['engine'],
    oem: OEM_FAULT_CODES.map((r) => ({ brand: r.brand, family: r.family, code: r.code, description: r.description })),
  };
  return NextResponse.json(pack, { headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=86400' } });
}
