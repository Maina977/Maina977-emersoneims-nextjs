'use client';

/**
 * Client side of the restored surfaces: every request carries the STOPs latched in this
 * browser, and every STOP in an answer is latched (review section 5, steps 1-3), so a later,
 * milder question can never replace it (review scenario 5).
 */
import { addLatchedStops, openLatchedStops } from '@/lib/generator-oracle/diagnostics/stopLatch';
import type { SafeAnswer } from '@/lib/generator-oracle/safety/safeAnswer';

export type OracleResult<T> = { withdrawn: true } | { withdrawn: false; ok: boolean; data: T; status: number };

export function latchedForRequest(): Array<{ message: string; from: string; label?: string }> {
  try { return openLatchedStops(); } catch { return []; }
}

/** Latches the answer's STOPs (except those already latched). `from` names the screen. */
export function latchAnswer(answer: SafeAnswer | undefined | null, screen: string): void {
  if (!answer?.stopActive) return;
  try {
    addLatchedStops(answer.stops.map((s) => ({
      message: s.message,
      from: s.from === 'Safety screen' ? 'Safety screen' : `${screen} (${s.from})`,
      ...(s.label ? { label: s.label } : {}),
      screen: s.from === 'Safety screen',
    })));
  } catch { /* storage refused: the next read gives the SAFETY HOLD */ }
}

export async function oracleFetch<T>(url: string, init?: RequestInit): Promise<OracleResult<T>> {
  const r = await fetch(url, { cache: 'no-store', ...init, headers: { 'content-type': 'application/json', ...(init?.headers ?? {}) } });
  if (r.status === 503) {
    const j = await r.json().catch(() => null);
    if (j && (j as { error?: string }).error === 'temporarily_unavailable') return { withdrawn: true };
  }
  const data = (await r.json().catch(() => ({}))) as T;
  return { withdrawn: false, ok: r.ok, data, status: r.status };
}

export async function postOracle<T>(url: string, body: Record<string, unknown>): Promise<OracleResult<T>> {
  return oracleFetch<T>(url, { method: 'POST', body: JSON.stringify({ ...body, latchedStops: latchedForRequest() }) });
}
