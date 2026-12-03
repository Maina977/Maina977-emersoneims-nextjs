/**
 * Licences of IGRAC GGIS well records, read on the server from each record's
 * public page (lib/data-sources/igracLicence.ts; the WFS layer has no licence
 * field). AquaScan shows a GGIS record only with its stated licence and drops
 * records with none (FREE-DATA-SOURCES-2026-11-29.md §6 item 6).
 *
 * POST { ids: number[] }  (1-25 GGIS record ids)
 * → 200 { licences: { [id]: string | null } }  null = no licence stated;
 *   an id that could not be read is omitted (unknown, so the caller drops it).
 */
import { NextRequest, NextResponse } from 'next/server';
import { limitPaidKeyRoute } from '@/lib/security/requestGuard';
import { NO_STORE } from '@/lib/http/edgeCache';
import { fetchIgracLicences } from '@/lib/data-sources/igracLicence';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_IDS = 25;

export async function POST(req: NextRequest) {
  const limited = limitPaidKeyRoute(req, 'aquascan-igrac-licences', 30);
  if (limited) return limited;
  let body: { ids?: unknown };
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Request body is not valid JSON' }, { status: 400, headers: NO_STORE }); }
  const ids = body?.ids;
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > MAX_IDS || !ids.every((x) => Number.isInteger(x) && x > 0 && x < 1e10)) {
    return NextResponse.json({ error: `ids must be 1 to ${MAX_IDS} positive integer GGIS record ids` }, { status: 400, headers: NO_STORE });
  }
  const got = await fetchIgracLicences([...new Set(ids as number[])]);
  const licences: Record<string, string | null> = {};
  for (const [id, l] of Object.entries(got)) if (l !== undefined) licences[id] = l;
  return NextResponse.json({ licences }, { headers: NO_STORE });
}
