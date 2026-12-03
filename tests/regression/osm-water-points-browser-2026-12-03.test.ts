/**
 * r2 preview 2026-12-03: Overpass refused the Vercel server region, so the server route answered 503.
 * AquaScan asks Overpass from the browser (as production always did). Later the same day (owner:
 * "this should be solved") the wider 50 km search still failed when one server hung, so the servers
 * are now raced in a stagger with one retry for fast failures, answers are kept for the visit, and the
 * server route (always refused from Vercel) is no longer called.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import fs from 'fs';
import path from 'path';
import { BROWSER_OVERPASS_ENDPOINTS, KENYA_WATER_POINTS_URL, OSM_WATER_POINTS_ROUTE, _resetKenyaExtract, _resetOsmWaterPointsCache, boxInsideKenya, buildWaterPointQuery, fetchOsmWaterPoints } from '@/lib/data-sources/osmWaterPoints';

// Live-server tests use a box OUTSIDE Kenya (Kampala, Uganda); inside Kenya the static extract answers.
const BOX: [number, number, number, number] = [0.2, 32.4, 0.4, 32.6];
const ok = (els: unknown[]) => new Response(JSON.stringify({ elements: els }), { status: 200 });
const hang = (init?: RequestInit) => new Promise<Response>((_, reject) => { init?.signal?.addEventListener('abort', () => reject(new Error('aborted'))); });

beforeEach(() => { _resetOsmWaterPointsCache(); _resetKenyaExtract(); });

describe('OSM water points: browser lookup, servers raced in a stagger', () => {
  it('answers from the first Overpass server with a simple CORS request and the fixed query', async () => {
    const f = vi.fn(async (_u: string, _i?: RequestInit) => ok([{ id: 1, lat: -0.9, lon: 37.2, tags: { man_made: 'borehole' } }]));
    const r = await fetchOsmWaterPoints(BOX, 'wells', { fetchImpl: f as unknown as typeof fetch });
    expect(r?.elements).toHaveLength(1);
    expect(r?.source).toBe(BROWSER_OVERPASS_ENDPOINTS[0]);
    const init = f.mock.calls[0][1]!;
    expect(Object.keys(init.headers as Record<string, string>)).toEqual(['Content-Type']); // no preflight-triggering headers
    expect(String(init.body)).toBe('data=' + encodeURIComponent(buildWaterPointQuery(BOX, 'wells')));
  });

  it('a hanging first server does not block the search: the next server answers after the stagger and wins', async () => {
    const seen: string[] = [];
    const f = vi.fn((u: string, init?: RequestInit) => {
      seen.push(u);
      if (u === BROWSER_OVERPASS_ENDPOINTS[0]) return hang(init);
      return Promise.resolve(ok([{ id: 3, lat: -0.9, lon: 37.2 }]));
    });
    const t0 = Date.now();
    const r = await fetchOsmWaterPoints(BOX, 'wells', { fetchImpl: f as unknown as typeof fetch, staggerMs: 100 });
    expect(r?.source).toBe(BROWSER_OVERPASS_ENDPOINTS[1]);
    expect(Date.now() - t0).toBeLessThan(1500);
    expect(seen).toEqual(BROWSER_OVERPASS_ENDPOINTS.slice(0, 2)); // the third is never asked
    expect((f.mock.calls[0][1] as RequestInit).signal!.aborted).toBe(true); // the hanging request is cancelled
  });

  it('a busy server (429) is retried once; the site route is never called', async () => {
    const seen: string[] = [];
    let first = true;
    const f = vi.fn(async (u: string) => {
      seen.push(u);
      if (u === BROWSER_OVERPASS_ENDPOINTS[0] && first) { first = false; return new Response('busy', { status: 429 }); }
      if (u === BROWSER_OVERPASS_ENDPOINTS[0]) return ok([]);
      throw new TypeError('Failed to fetch');
    });
    const r = await fetchOsmWaterPoints(BOX, 'water-points', { fetchImpl: f as unknown as typeof fetch, staggerMs: 50 });
    expect(r).toEqual({ elements: [], source: BROWSER_OVERPASS_ENDPOINTS[0] }); // answered, nothing mapped
    expect(seen).not.toContain(OSM_WATER_POINTS_ROUTE);
    expect(seen.filter((u) => u === BROWSER_OVERPASS_ENDPOINTS[0])).toHaveLength(2);
  });

  it('a 200 with an Overpass runtime-error remark is a failure, not "nothing mapped" (review S1)', async () => {
    const f = vi.fn(async (u: string) => {
      if (u === BROWSER_OVERPASS_ENDPOINTS[0]) return new Response(JSON.stringify({ elements: [], remark: 'runtime error: Query timed out in "query" at line 1 after 15 seconds.' }));
      return ok([{ id: 2, lat: -0.9, lon: 37.2 }]);
    });
    const r = await fetchOsmWaterPoints(BOX, 'wells', { fetchImpl: f as unknown as typeof fetch, staggerMs: 50 });
    expect(r?.source).toBe(BROWSER_OVERPASS_ENDPOINTS[1]);
    expect(r?.elements).toHaveLength(1);
  });

  it('null when nothing answers (never an empty list for a failure), within the budget', async () => {
    const f = vi.fn(async () => { throw new Error('offline'); });
    expect(await fetchOsmWaterPoints(BOX, 'wells', { fetchImpl: f as unknown as typeof fetch, staggerMs: 20 })).toBeNull();
    const h = vi.fn((_u: string, init?: RequestInit) => hang(init));
    const t0 = Date.now();
    expect(await fetchOsmWaterPoints(BOX, 'water-points', { fetchImpl: h as unknown as typeof fetch, staggerMs: 50, perServerMs: 400, budgetMs: 2000 })).toBeNull();
    expect(Date.now() - t0).toBeLessThan(2600);
  });

  it('an answered lookup is reused for the same box during the visit (no second request)', async () => {
    const f = vi.fn(async () => ok([{ id: 9, lat: -0.9, lon: 37.2 }]));
    await fetchOsmWaterPoints(BOX, 'wells', { fetchImpl: f as unknown as typeof fetch });
    const again = await fetchOsmWaterPoints(BOX, 'wells', { fetchImpl: f as unknown as typeof fetch });
    expect(again?.elements).toHaveLength(1);
    expect(f).toHaveBeenCalledTimes(1);
  });

  it('inside Kenya the static extract answers: no Overpass call, real OSM ids, set filtering, dated source', async () => {
    const extract = {
      meta: { sourceLastModified: 'Tue, 02 Dec 2026 21:00:00 GMT' },
      rows: [
        [-0.9, 37.2, 'water_well', { name: 'Kenol Well', depth: '80' }, 111],
        [-0.91, 37.21, 'spring', null, 222],
        [-0.95, 37.25, 'borehole', null, 333],
        [-2.5, 37.2, 'water_well', null, 444], // outside the box
      ],
    };
    const seen: string[] = [];
    const f = vi.fn(async (u: string) => { seen.push(u); return new Response(JSON.stringify(extract)); });
    const kenyaBox: [number, number, number, number] = [-1, 37.1, -0.8, 37.3];
    expect(boxInsideKenya(kenyaBox)).toBe(true);
    const wells = await fetchOsmWaterPoints(kenyaBox, 'wells', { fetchImpl: f as unknown as typeof fetch });
    expect(wells?.elements.map((e) => e.id)).toEqual([111, 333]); // spring excluded from 'wells'
    expect(wells?.elements[0].tags).toEqual({ name: 'Kenol Well', depth: '80', man_made: 'water_well' });
    expect(wells?.source).toMatch(/OpenStreetMap Kenya extract via Geofabrik \(Tue, 02 Dec 2026/);
    const all = await fetchOsmWaterPoints(kenyaBox, 'water-points', { fetchImpl: f as unknown as typeof fetch });
    expect(all?.elements.map((e) => e.id)).toEqual([111, 222, 333]);
    expect(all?.elements[1].tags).toEqual({ natural: 'spring' });
    expect(seen).toEqual([KENYA_WATER_POINTS_URL]); // loaded once; no Overpass, no site route
  });

  it('inside Kenya, if the extract cannot load, the live servers are asked instead', async () => {
    const f = vi.fn(async (u: string) => (u === KENYA_WATER_POINTS_URL ? new Response('missing', { status: 404 }) : ok([{ id: 5, lat: -0.9, lon: 37.2 }])));
    const r = await fetchOsmWaterPoints([-1, 37.1, -0.8, 37.3], 'wells', { fetchImpl: f as unknown as typeof fetch, staggerMs: 50 });
    expect(r?.source).toBe(BROWSER_OVERPASS_ENDPOINTS[0]);
  });

  it('a box reaching outside Kenya uses the live servers', () => {
    expect(boxInsideKenya([4.6, 35.0, 5.4, 35.8])).toBe(false); // crosses into South Sudan / Ethiopia
    expect(boxInsideKenya(BOX)).toBe(false);
  });

  it('the site security policy lets the browser reach every Overpass server', () => {
    const cfg = fs.readFileSync(path.resolve(__dirname, '../../next.config.ts'), 'utf8');
    const connect = cfg.slice(cfg.indexOf('connect-src')).split(';')[0];
    for (const u of BROWSER_OVERPASS_ENDPOINTS) expect(connect).toContain(new URL(u).origin);
  });
});
