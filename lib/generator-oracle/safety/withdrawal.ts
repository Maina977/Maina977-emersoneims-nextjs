/**
 * Generator Oracle: safety withdrawal (management rule, 2026-11-25).
 *
 * An instruction-giving workflow that is not safe stays unavailable until it is
 * corrected and independently re-verified. The independent review of
 * 2026-11-25 (ORACLE-SURFACES-REVIEW.md, surfaces S1-S8, S10-S15) found that
 * these surfaces gave running, cranking or live-circuit steps under STOP
 * conditions, used invented thresholds, or omitted STOPs. Each withdrawn
 * screen shows OracleSafetyWithdrawnNotice and each withdrawn API route
 * answers `withdrawnRouteResponse()` (HTTP 503) before doing any work.
 *
 * This file is server-safe (no React) so API routes can use it. Routes import only this file;
 * the corrected implementations are loaded from here when the kill switch is not off.
 */

export const ORACLE_SAFETY_WITHDRAWN_MESSAGE =
  'This part of Generator Oracle is temporarily unavailable while safety checks are being updated. Please consult the applicable OEM service manual and a qualified technician.';

export const ORACLE_WITHDRAWN_ERROR = 'temporarily_unavailable' as const;

/** The body every withdrawn route returns. */
export function withdrawnRouteBody(): { error: typeof ORACLE_WITHDRAWN_ERROR; message: string } {
  return { error: ORACLE_WITHDRAWN_ERROR, message: ORACLE_SAFETY_WITHDRAWN_MESSAGE };
}

/** HTTP 503 with the withdrawal notice. Never cached. */
export function withdrawnRouteResponse(): Response {
  return new Response(JSON.stringify(withdrawnRouteBody()), {
    status: 503,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

/**
 * Restored surfaces (owner decision 2026-11-29). The corrected implementations of the
 * routes withdrawn on 2026-11-25 (lib/generator-oracle/restored/routes.ts) are served by
 * default. Kill switch: ORACLE_RESTORED_SURFACES=off (any value other than on/true/1/yes) puts every
 * one of them back to the 503 withdrawal above, before any work, and the screens back to
 * the withdrawal notice. Read on every request, so no rebuild is needed for the routes.
 */
export function restoredSurfacesOn(env: Record<string, string | undefined> = process.env): boolean {
  // Review e6cf26cc S-5: fails CLOSED. Unset (or blank) = on, per the owner decision of 2026-11-29;
  // only on/true/1/yes keep it on when set; any other value ("off", "disabled", a typo) withdraws.
  const v = (env.ORACLE_RESTORED_SURFACES ?? '').trim().toLowerCase();
  return v === '' || ['on', 'true', '1', 'yes'].includes(v);
}

export type RestoredRouteName =
  | 'diagnose' | 'fault-code' | 'search' | 'ai-diagnose' | 'expert-chat' | 'ai-visual-diagnose'
  | 'ai-chat' | 'ai-chat-stream' | 'ai-diagnose-legacy';

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD' | 'OPTIONS';

function methodNotAllowed(allow: string[]): Response {
  return new Response(JSON.stringify({ error: 'method_not_allowed', allow }), {
    status: 405,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', Allow: allow.join(', ') },
  });
}

/**
 * Every method of a withdrawn route. Kill switch off → 503 withdrawal before any work.
 * Otherwise the corrected implementation is loaded and run.
 */
export function gatedHandlers(name: RestoredRouteName): Record<Method, (req: Request) => Promise<Response>> {
  const run = (m: Method) => async (req: Request): Promise<Response> => {
    if (!restoredSurfacesOn()) return withdrawnRouteResponse();
    const { RESTORED_ROUTES } = await import('@/lib/generator-oracle/restored/routes');
    const impl = RESTORED_ROUTES[name] as Partial<Record<Method, (r: Request) => Promise<Response>>>;
    const allow = (Object.keys(impl) as Method[]);
    const h = impl[m];
    if (h) return h(req);
    if (m === 'OPTIONS') return new Response(null, { status: 204, headers: { Allow: allow.join(', '), 'Cache-Control': 'no-store' } });
    if (m === 'HEAD' && impl.GET) { const r = await impl.GET(req); return new Response(null, { status: r.status, headers: r.headers }); }
    return methodNotAllowed(allow);
  };
  return { GET: run('GET'), POST: run('POST'), PUT: run('PUT'), PATCH: run('PATCH'), DELETE: run('DELETE'), HEAD: run('HEAD'), OPTIONS: run('OPTIONS') };
}
