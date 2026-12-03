/**
 * S13 photo check: withdrawn 2026-11-25 (ORACLE-SURFACES-REVIEW.md), corrected and restored 2026-11-29.
 *
 * Default: the corrected implementation in lib/generator-oracle/restored/routes.ts ("ai-visual-diagnose"):
 * every answer goes through the guided engine, STOP first and nothing after a STOP, no
 * running/cranking/live-circuit step, no figure without a cited source, unknown codes said plainly.
 * Kill switch: ORACLE_RESTORED_SURFACES=off answers HTTP 503 { error: 'temporarily_unavailable',
 * message } for every method before any work, exactly as during the withdrawal.
 *
 * The implementation before the withdrawal is at commit fa565ab1:
 *   git show fa565ab1:app/api/generator-oracle/ai-visual-diagnose/route.ts
 */
import { gatedHandlers } from '@/lib/generator-oracle/safety/withdrawal';

export const dynamic = 'force-dynamic';

const h = gatedHandlers('ai-visual-diagnose');
export const GET = h.GET;
export const POST = h.POST;
export const PUT = h.PUT;
export const PATCH = h.PATCH;
export const DELETE = h.DELETE;
export const HEAD = h.HEAD;
export const OPTIONS = h.OPTIONS;
