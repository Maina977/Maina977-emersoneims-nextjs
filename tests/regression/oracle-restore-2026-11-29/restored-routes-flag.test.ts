/**
 * Kill switch ORACLE_RESTORED_SURFACES (owner decision 2026-11-29): default ON serves the corrected
 * implementation; "off" keeps the exact 503 withdrawal for every method of every route.
 */
// Generous per-test timeout: the first route import is slow when the suite runs with --maxWorkers=2.
import { vi as __vi } from 'vitest';
__vi.setConfig({ testTimeout: 60_000 });
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { callRoute, ROUTE_FILES, type RouteKey } from './helpers';
import { restoredSurfacesOn, ORACLE_SAFETY_WITHDRAWN_MESSAGE } from '@/lib/generator-oracle/safety/withdrawal';

beforeEach(() => { vi.stubGlobal('fetch', async () => { throw new Error('network disabled in tests'); }); });
afterEach(() => { delete process.env.ORACLE_RESTORED_SURFACES; });

const SAMPLE: Record<RouteKey, { method: 'GET' | 'POST'; body?: unknown; query?: string }> = {
  diagnose: { method: 'POST', body: { symptoms: ['cranks but will not start'] } },
  'fault-code': { method: 'GET', query: 'code=SPN%20100%20FMI%201' },
  search: { method: 'GET', query: 'q=oil%20pressure' },
  'ai-diagnose': { method: 'POST', body: { readings: { oilPressure: { value: 300, unit: 'kPa' } } } },
  'expert-chat': { method: 'POST', body: { message: 'cranks but will not start' } },
  'ai-visual-diagnose': { method: 'POST', body: { symptom: 'black smoke' } },
  'ai-chat': { method: 'POST', body: { message: 'SPN 100 FMI 1' } },
  'ai-chat-stream': { method: 'POST', body: { message: 'generator will not crank' } },
  'ai-diagnose-legacy': { method: 'POST', body: { query: 'overheating', mode: 'analyze' } },
};

describe('restoredSurfacesOn()', () => {
  it('is on by default and for any value except off/0/false/no/withdrawn', () => {
    expect(restoredSurfacesOn({})).toBe(true);
    expect(restoredSurfacesOn({ ORACLE_RESTORED_SURFACES: 'on' })).toBe(true);
    expect(restoredSurfacesOn({ ORACLE_RESTORED_SURFACES: '' })).toBe(true);
    for (const v of ['off', 'OFF', ' 0 ', 'false', 'no', 'withdrawn']) expect(restoredSurfacesOn({ ORACLE_RESTORED_SURFACES: v })).toBe(false);
  });
});

describe('every re-enabled route', () => {
  for (const key of Object.keys(ROUTE_FILES) as RouteKey[]) {
    it(`${key}: default (flag unset) serves the corrected implementation`, async () => {
      const s = SAMPLE[key];
      const r = await callRoute(key, s.method, { body: s.body, query: s.query });
      expect(r.status).toBe(200);
      expect(r.text).not.toContain('temporarily_unavailable');
      if (key === 'ai-chat-stream') expect(r.text).toContain('data: [DONE]');
      else expect(r.json).toBeTruthy();
    });
    it(`${key}: ORACLE_RESTORED_SURFACES=off answers the 503 withdrawal for all seven methods`, async () => {
      process.env.ORACLE_RESTORED_SURFACES = 'off';
      const mod: Record<string, (r: Request) => Promise<Response>> = await import(/* @vite-ignore */ pathToFileURL(path.resolve(`${ROUTE_FILES[key]}.ts`)).href);
      for (const m of ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS']) {
        const res = await mod[m](new Request(`http://localhost/x?code=SPN%20100%20FMI%201`, { method: m, ...(m === 'GET' || m === 'HEAD' ? {} : { body: JSON.stringify({ message: 'engine knocking' }) }) }));
        expect(res.status, `${key} ${m}`).toBe(503);
        expect(res.headers.get('cache-control')).toBe('no-store');
        expect(await res.json()).toEqual({ error: 'temporarily_unavailable', message: ORACLE_SAFETY_WITHDRAWN_MESSAGE });
      }
    });
  }
  it('unsupported methods answer 405 with Allow when on', async () => {
    const r = await callRoute('fault-code', 'GET', { query: 'code=SPN%20100%20FMI%201' });
    expect(r.status).toBe(200);
    const mod = (await import('@/app/api/generator-oracle/fault-code/route')) as unknown as Record<string, (r: Request) => Promise<Response>>;
    const res = await mod.DELETE(new Request('http://localhost/x', { method: 'DELETE' }));
    expect(res.status).toBe(405);
    expect(res.headers.get('allow')).toMatch(/GET/);
  });
  it('/api/generator-oracle/restored-status reports the switch', async () => {
    const mod = await import('@/app/api/generator-oracle/restored-status/route');
    expect(await (await mod.GET()).json()).toEqual({ restored: true });
    process.env.ORACLE_RESTORED_SURFACES = 'off';
    expect(await (await mod.GET()).json()).toEqual({ restored: false });
  });
});
