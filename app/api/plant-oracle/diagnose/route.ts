import { NextRequest, NextResponse } from 'next/server';
import { diagnose, parseSession } from '@/lib/plant-oracle/diagnostics';

/**
 * Plant & Equipment Oracle diagnosis backend (2026-12-11).
 * Runs the same engine as the browser console (lib/plant-oracle/diagnostics.ts).
 * Nothing is stored or logged; the body is capped and strictly validated.
 * Called only when the technician presses "Run diagnosis" (Vercel usage control).
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const MAX_BODY = 16 * 1024;

export async function POST(req: NextRequest) {
  const text = await req.text();
  if (text.length > MAX_BODY) return NextResponse.json({ ok: false, error: 'body_too_large' }, { status: 413 });
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { return NextResponse.json({ ok: false, error: 'invalid_json' }, { status: 400 }); }
  try {
    const session = parseSession(raw);
    return NextResponse.json({ ok: true, diagnosis: diagnose(session) }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    return NextResponse.json({ ok: false, error: 'invalid_session', message: (e as Error).message }, { status: 400 });
  }
}
