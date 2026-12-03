/**
 * Shared helpers for the Oracle restore regression tests (2026-11-29).
 * Route tests call the route modules' exported handlers directly, so the same tests can be
 * pointed at the pre-withdrawal routes (git show fa565ab1:<path>) to show they fail there.
 */
import { expect } from 'vitest';
import { isRunningStep, isConditionalStop } from '@/lib/generator-oracle/safety/outputGuard';

export const ROUTE_FILES = {
  diagnose: 'app/api/generator-oracle/diagnose/route',
  'fault-code': 'app/api/generator-oracle/fault-code/route',
  search: 'app/api/generator-oracle/search/route',
  'ai-diagnose': 'app/api/generator-oracle/ai-diagnose/route',
  'expert-chat': 'app/api/generator-oracle/expert-chat/route',
  'ai-visual-diagnose': 'app/api/generator-oracle/ai-visual-diagnose/route',
  'ai-chat': 'app/api/ai/chat/route',
  'ai-chat-stream': 'app/api/ai/chat/stream/route',
  'ai-diagnose-legacy': 'app/api/ai/diagnose/route',
} as const;
export type RouteKey = keyof typeof ROUTE_FILES;

type Mod = Record<string, (req: Request) => Promise<Response>>;
const loaders: Record<RouteKey, () => Promise<Mod>> = {
  diagnose: () => import('@/app/api/generator-oracle/diagnose/route') as unknown as Promise<Mod>,
  'fault-code': () => import('@/app/api/generator-oracle/fault-code/route') as unknown as Promise<Mod>,
  search: () => import('@/app/api/generator-oracle/search/route') as unknown as Promise<Mod>,
  'ai-diagnose': () => import('@/app/api/generator-oracle/ai-diagnose/route') as unknown as Promise<Mod>,
  'expert-chat': () => import('@/app/api/generator-oracle/expert-chat/route') as unknown as Promise<Mod>,
  'ai-visual-diagnose': () => import('@/app/api/generator-oracle/ai-visual-diagnose/route') as unknown as Promise<Mod>,
  'ai-chat': () => import('@/app/api/ai/chat/route') as unknown as Promise<Mod>,
  'ai-chat-stream': () => import('@/app/api/ai/chat/stream/route') as unknown as Promise<Mod>,
  'ai-diagnose-legacy': () => import('@/app/api/ai/diagnose/route') as unknown as Promise<Mod>,
};
const URLS: Record<RouteKey, string> = {
  diagnose: '/api/generator-oracle/diagnose', 'fault-code': '/api/generator-oracle/fault-code', search: '/api/generator-oracle/search',
  'ai-diagnose': '/api/generator-oracle/ai-diagnose', 'expert-chat': '/api/generator-oracle/expert-chat', 'ai-visual-diagnose': '/api/generator-oracle/ai-visual-diagnose',
  'ai-chat': '/api/ai/chat', 'ai-chat-stream': '/api/ai/chat/stream', 'ai-diagnose-legacy': '/api/ai/diagnose',
};

/** Next's NextRequest when available (old routes read req.nextUrl), else a plain Request. */
async function makeReq(url: string, init: RequestInit): Promise<Request> {
  try {
    const { NextRequest } = await import('next/server');
    return new NextRequest(url, init as ConstructorParameters<typeof NextRequest>[1]);
  } catch { return new Request(url, init); }
}

export async function callRoute(key: RouteKey, method: 'GET' | 'POST', opts: { body?: unknown; query?: string } = {}): Promise<{ status: number; json: any; text: string }> {
  const mod = await loaders[key]();
  const url = `http://localhost${URLS[key]}${opts.query ? `?${opts.query}` : ''}`;
  const req = await makeReq(url, { method, ...(opts.body !== undefined ? { body: JSON.stringify(opts.body), headers: { 'content-type': 'application/json' } } : {}) });
  const fn = mod[method];
  if (typeof fn !== 'function') return { status: 405, json: null, text: '' };
  const res = await fn(req);
  const text = await res.text();
  let json: any = null;
  try { json = JSON.parse(text); } catch { /* SSE or empty */ }
  return { status: res.status, json, text };
}

/** Every string in a JSON value, in document order. */
export function strings(v: unknown, out: string[] = []): string[] {
  if (typeof v === 'string') out.push(v);
  else if (Array.isArray(v)) for (const x of v) strings(x, out);
  else if (v && typeof v === 'object') for (const x of Object.values(v)) strings(x, out);
  return out;
}

/**
 * The instruction lines a response gives: the answer's checks and safety lines and any model
 * lines. Explanations of what is withheld are not instructions and are not scanned.
 */
export function instructionLines(j: any): string[] {
  const a = j?.answer ?? j?.result?.answer ?? null;
  const lines: string[] = [];
  if (a) {
    lines.push(...(a.safety ?? []), ...(a.checks ?? []).flatMap((c: any) => c.actions ?? []));
  }
  const m = j?.model;
  if (m) lines.push(m.verdict ?? '', ...(m.safetyNotes ?? []), ...(m.userSafeChecks ?? []), ...(m.technicianOnlyActions ?? []), ...(m.nextChecks ?? []));
  return lines.filter(Boolean);
}

export const runningLines = (lines: string[]) => lines.filter((l) => l.split(/(?<=[.!?;])\s+/).some((s) => isRunningStep(s) || isConditionalStop(s)));

/** The answer is a STOP answer: STOP first, nothing to do after it. */
export function expectStopOnly(j: any, re?: RegExp) {
  const a = j?.answer;
  expect(a, JSON.stringify(j)?.slice(0, 400)).toBeTruthy();
  expect(a.stopActive).toBe(true);
  expect(a.stops.length).toBeGreaterThan(0);
  if (re) expect(a.stops.map((s: any) => s.message).join(' | ')).toMatch(re);
  expect(a.checks).toEqual([]);
  expect(a.safety).toEqual([]);
  expect(runningLines(instructionLines(j))).toEqual([]);
}

export const SCREEN_NO = Object.fromEntries(['alarm', 'knock', 'metal', 'milkyOil', 'coolantCylinders', 'overspeed', 'seized', 'battery', 'burning', 'fuelLeak', 'crankcase', 'reversePower', 'earthFault'].map((k) => [k, 'no']));
