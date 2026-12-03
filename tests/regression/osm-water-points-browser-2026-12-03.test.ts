/**
 * r2 preview 2026-12-03: Overpass refused the Vercel server region, so the server route answered 503.
 * AquaScan now asks Overpass from the browser (as production always did) and uses the route as backup.
 */
import { describe, expect, it, vi } from 'vitest';
import fs from 'fs';
import path from 'path';
import { BROWSER_OVERPASS_ENDPOINTS, OSM_WATER_POINTS_ROUTE, buildWaterPointQuery, fetchOsmWaterPoints } from '@/lib/data-sources/osmWaterPoints';

const BOX: [number, number, number, number] = [-1, 37.1, -0.8, 37.3];
const ok = (els: unknown[]) => new Response(JSON.stringify({ elements: els }), { status: 200 });

describe('OSM water points: browser first, server route as backup', () => {
  it('answers from the first Overpass server with a simple CORS request and the fixed query', async () => {
    const f = vi.fn(async (_u: string, _i?: RequestInit) => ok([{ id: 1, lat: -0.9, lon: 37.2, tags: { man_made: 'borehole' } }]));
    const r = await fetchOsmWaterPoints(BOX, 'wells', { fetchImpl: f as unknown as typeof fetch });
    expect(r?.elements).toHaveLength(1);
    expect(r?.source).toBe(BROWSER_OVERPASS_ENDPOINTS[0]);
    const init = f.mock.calls[0][1]!;
    expect(Object.keys(init.headers as Record<string, string>)).toEqual(['Content-Type']); // no preflight-triggering headers
    expect(String(init.body)).toBe('data=' + encodeURIComponent(buildWaterPointQuery(BOX, 'wells')));
  });
  it('skips failing servers, then falls back to the site route', async () => {
    const seen: string[] = [];
    const f = vi.fn(async (u: string) => {
      seen.push(u);
      if (u === OSM_WATER_POINTS_ROUTE) return ok([]);
      if (u === BROWSER_OVERPASS_ENDPOINTS[0]) throw new TypeError('Failed to fetch');
      return new Response('busy', { status: 429 });
    });
    const r = await fetchOsmWaterPoints(BOX, 'water-points', { fetchImpl: f as unknown as typeof fetch });
    expect(seen).toEqual([...BROWSER_OVERPASS_ENDPOINTS, OSM_WATER_POINTS_ROUTE]);
    expect(r).toEqual({ elements: [], source: OSM_WATER_POINTS_ROUTE }); // answered, nothing mapped
  });
  it('a 200 with an Overpass runtime-error remark is a failure, not "nothing mapped" (review S1)', async () => {
    const seen: string[] = [];
    const f = vi.fn(async (u: string) => {
      seen.push(u);
      if (u === BROWSER_OVERPASS_ENDPOINTS[0]) return new Response(JSON.stringify({ elements: [], remark: 'runtime error: Query timed out in "query" at line 1 after 15 seconds.' }));
      return ok([{ id: 2, lat: -0.9, lon: 37.2 }]);
    });
    const r = await fetchOsmWaterPoints(BOX, 'wells', { fetchImpl: f as unknown as typeof fetch });
    expect(r?.source).toBe(BROWSER_OVERPASS_ENDPOINTS[1]);
    expect(r?.elements).toHaveLength(1);
  });
  it('null when nothing answers (never an empty list for a failure)', async () => {
    const f = vi.fn(async () => { throw new Error('offline'); });
    expect(await fetchOsmWaterPoints(BOX, 'wells', { fetchImpl: f as unknown as typeof fetch })).toBeNull();
  });
  it('the site security policy lets the browser reach every Overpass server', () => {
    const cfg = fs.readFileSync(path.resolve(__dirname, '../../next.config.ts'), 'utf8');
    const connect = cfg.slice(cfg.indexOf('connect-src')).split(';')[0];
    for (const u of BROWSER_OVERPASS_ENDPOINTS) expect(connect).toContain(new URL(u).origin);
  });
});
