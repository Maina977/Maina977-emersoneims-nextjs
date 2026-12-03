/**
 * Review of 3a3ff558 (REVIEW-DATA-LICENCES-3a3ff558.md): S1-S3 and notes
 * N1, N3, N4, N5, N6, N7. Network mocked throughout.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { NextRequest } from 'next/server';
import {
  copernicusElevations, copernicusElevation, decodeTile, parseHeader, batchTooWide, _resetCopernicusDemForTests,
  MAX_SUBTILES_PER_REQUEST, MAX_TILE_BYTES,
} from '@/lib/data-sources/copernicusDem';
import { licencePermitsCommercialUse, fetchIgracLicences, _resetIgracLicenceCacheForTests, IGRAC_MAX_PAGE_BYTES } from '@/lib/data-sources/igracLicence';
import { _resetOverpassForTests } from '@/lib/data-sources/overpass';
import { buildSyntheticCog, cogFetch } from '@/tests/utils/syntheticCog';

const NAIROBI = 'Copernicus_DSM_COG_10_S02_00_E036_00_DEM';
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { 'content-type': 'application/json' } });
let ipN = 0;
const post = (url: string, body: unknown, ip = `198.21.0.${++ipN}`) => new NextRequest(url, { method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': ip }, body: JSON.stringify(body) });
const code = (file: string) => readFileSync(file, 'utf8').split(/\r?\n/).filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');

beforeEach(() => { _resetCopernicusDemForTests(); _resetIgracLicenceCacheForTests(); _resetOverpassForTests(); });
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); vi.useRealTimers(); });

describe('S1: DEM requests cannot fan out into a large download', () => {
  it('batches wider than 0.25° or touching more than 4 DEM files are refused', () => {
    expect(batchTooWide([{ lat: -1.29, lon: 36.82 }, { lat: -1.28, lon: 36.83 }])).toBeNull();
    expect(batchTooWide([{ lat: -1.29, lon: 36.82 }, { lat: -1.0, lon: 36.82 }])).toMatch(/within 0\.25°/);
    // 0.25° box straddling a corner touches 4 files: allowed
    expect(batchTooWide([{ lat: -0.1, lon: 36.9 }, { lat: 0.1, lon: 37.1 }, { lat: -0.1, lon: 37.1 }, { lat: 0.1, lon: 36.9 }])).toBeNull();
  });
  it('/api/terrain/elevation answers 400 for a spread-out batch, before any request', async () => {
    const spy = vi.fn();
    vi.stubGlobal('fetch', spy);
    const { POST } = await import('@/app/api/terrain/elevation/route');
    const pts = Array.from({ length: 10 }, (_, i) => ({ lat: -4 + i, lon: 34 + i }));
    const res = await POST(post('https://site.test/api/terrain/elevation', { points: pts }));
    expect(res.status).toBe(400);
    expect(spy).not.toHaveBeenCalled();
  });
  it(`at most ${MAX_SUBTILES_PER_REQUEST} internal tiles are read per request; further points come back null`, async () => {
    // 64 x 64 px with 16 px internal tiles = 16 tiles in one file
    const cog = buildSyntheticCog({ latFloor: -2, lonFloor: 36, width: 64, height: 64, tileSize: 16, value: () => 1500 });
    const calls: string[] = [];
    // Centres of internal tiles (0,0) (0,1) (0,2) (0,3) (1,0) (1,1): six distinct tiles.
    const pts = [[0, 0], [0, 1], [0, 2], [0, 3], [1, 0], [1, 1]].map(([tr, tc]) => ({ lat: -1 - (tr * 16 + 8.5) / 64, lon: 36 + (tc * 16 + 8.5) / 64 }));
    const r = await copernicusElevations(pts, { fetchImpl: cogFetch({ [NAIROBI]: cog }, calls) });
    expect(r.elevations.filter((v) => v === 1500)).toHaveLength(MAX_SUBTILES_PER_REQUEST);
    expect(r.elevations.filter((v) => v === null)).toHaveLength(2);
    expect(calls.length).toBe(1 + MAX_SUBTILES_PER_REQUEST); // header + 4 tiles
  });
  it('inflate output is capped at the tile size', () => {
    const big = deflateSync(Buffer.alloc(8 * 8 * 4 + 4096));
    expect(() => decodeTile(new Uint8Array(big), { tileWidth: 8, tileHeight: 8, compression: 8, predictor: 1, littleEndian: true })).toThrow();
  });
  it(`a tile byte count above ${MAX_TILE_BYTES / 1048576} MB is refused without reading it`, async () => {
    const cog = buildSyntheticCog({ latFloor: -2, lonFloor: 36, value: () => 1500 });
    const h = parseHeader(cog);
    const dv = new DataView(cog.buffer, cog.byteOffset, cog.byteLength);
    for (let k = 0; k < h.countsAt.count; k++) dv.setUint32(h.countsAt.pos + 4 * k, MAX_TILE_BYTES + 1, true);
    const calls: string[] = [];
    expect(await copernicusElevation(-1.29, 36.82, { fetchImpl: cogFetch({ [NAIROBI]: cog }, calls) })).toBeNull();
    expect(calls.length).toBe(1); // header only
  });
});

describe('S2: one deadline per request', () => {
  it('every DEM read of a request carries the same signal, and a stalled read ends at the deadline', async () => {
    const signals = new Set<AbortSignal | null | undefined>();
    const base = cogFetch({ [NAIROBI]: buildSyntheticCog({ latFloor: -2, lonFloor: 36, value: () => 1600 }) });
    const f = (async (u: string, init?: RequestInit) => { signals.add(init?.signal); return base(u, init); }) as typeof fetch;
    await copernicusElevations([{ lat: -1.29, lon: 36.82 }, { lat: -1.3, lon: 36.83 }], { fetchImpl: f });
    expect(signals.size).toBe(1);
    _resetCopernicusDemForTests();
    const stall = vi.fn((_u: string, init?: RequestInit) => new Promise<Response>((_, rej) => init?.signal?.addEventListener('abort', () => rej(new Error('aborted')))));
    const t0 = Date.now();
    expect(await copernicusElevation(-1.29, 36.82, { fetchImpl: stall as unknown as typeof fetch, deadlineMs: 150 })).toBeNull();
    expect(Date.now() - t0).toBeLessThan(2000);
  });
  it('IGRAC: pages read in parallel under one deadline; unread ones are unknown (dropped by the caller)', async () => {
    const page = '<select name="license" disabled id="id_license"><option value="7" selected>Attribution 4.0 International (CC BY 4.0)</option></select>';
    const f = vi.fn((u: string, init?: RequestInit) => {
      expect(init?.redirect).toBe('error');
      if (/\/(1|2)\/$/.test(u)) return Promise.resolve(new Response(page, { status: 200 }));
      return new Promise<Response>((_, rej) => init?.signal?.addEventListener('abort', () => rej(new Error('aborted'))));
    });
    const t0 = Date.now();
    const out = await fetchIgracLicences([1, 2, 3, 4, 5, 6, 7], f as unknown as typeof fetch, 200);
    expect(Date.now() - t0).toBeLessThan(2000);
    expect(out[1]).toBe('Attribution 4.0 International (CC BY 4.0)');
    expect(out[2]).toBe('Attribution 4.0 International (CC BY 4.0)');
    for (const id of [3, 4, 5, 6, 7]) expect(out[id]).toBeUndefined();
  });
  it('IGRAC: a page larger than the cap is not read (N4)', async () => {
    const huge = 'x'.repeat(IGRAC_MAX_PAGE_BYTES + 10);
    const out = await fetchIgracLicences([9], vi.fn(async () => new Response(huge, { status: 200 })) as unknown as typeof fetch);
    expect(out[9]).toBeUndefined();
  });
});

describe('S3: IGRAC licences are allow-listed', () => {
  it.each([
    ['Attribution 4.0 International (CC BY 4.0)', true],
    ['Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)', true],
    ['Attribution-ShareAlike 3.0 Intergovernmental Organization (CC BY-SA 3.0 IGO)', true],
    ['Creative Commons Zero v1.0 Universal (CC0 1.0)', true],
    ['Open Data Commons Open Database License (ODbL)', true],
    ['Open Data Commons Attribution License (ODC-By)', true],
    ['Open Data Commons Public Domain Dedication and License (PDDL)', true],
    ['Open Government Licence v3.0', true],
    ['Public domain', true],
    ['Attribution-NonCommercial 4.0 International (CC BY-NC 4.0)', false],
    ['Attribution-NoDerivatives 4.0 International (CC BY-ND 4.0)', false],
    ['Attribution-NonCommercial-ShareAlike 4.0 International (CC BY-NC-SA 4.0)', false],
    ['All rights reserved', false],
    ['Other', false],
    ['Proprietary', false],
    ['Data licence Germany – attribution – version 2.0', false],
    ['Norwegian Licence for Open Government Data (NLOD)', false],
    ['', false],
  ])('%s → %s', (l, ok) => expect(licencePermitsCommercialUse(l)).toBe(ok));
  it('the engine uses the same shared function', () => {
    const src = code('external/borehole-ai-engine/src/openGroundwaterData.ts');
    expect(src).toMatch(/import \{ licencePermitsCommercialUse \} from '\.\.\/\.\.\/\.\.\/lib\/data-sources\/igracLicence'/);
    expect(src).toMatch(/licencePermitsCommercialUse\(w\.licence\)/);
  });
});

describe('N1: PixelIsPoint (GeoKey 1025 = 2) shifts the grid by half a pixel', () => {
  const grid = (pixelIsPoint: boolean) => buildSyntheticCog({ latFloor: -2, lonFloor: 36, width: 64, height: 64, tileSize: 32, pixelIsPoint, value: (_r, c) => 1000 + c });
  it('a point 0.6 px east of pixel 10 belongs to pixel 11 when the tie is a centre, to pixel 10 when it is a corner', async () => {
    const lat = -1 - 5.5 / 64;
    const lon = 36 + 10.6 / 64;
    expect(await copernicusElevation(lat, lon, { fetchImpl: cogFetch({ [NAIROBI]: grid(true) }) })).toBe(1011);
    _resetCopernicusDemForTests();
    expect(await copernicusElevation(lat, lon, { fetchImpl: cogFetch({ [NAIROBI]: grid(false) }) })).toBe(1010);
  });
});

describe('N5: /api/building/elevation has a per-IP limit', () => {
  it('60 per minute per IP, then 429', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 404 })));
    const { POST } = await import('@/app/api/building/elevation/route');
    const call = () => POST(post('https://site.test/api/building/elevation', { latitude: -4.2, longitude: 40.2 }, '198.21.9.9'));
    for (let i = 0; i < 60; i++) expect((await call()).status).not.toBe(429);
    expect((await call()).status).toBe(429);
    expect((await POST(post('https://site.test/api/building/elevation', { latitude: 95, longitude: 0 }))).status).toBe(400);
  }, 60_000);
});

describe('N3: Overpass element counts are capped', () => {
  it('osm-water-points returns at most 5,000 elements and says truncated', async () => {
    const elements = Array.from({ length: 6000 }, (_, i) => ({ type: 'node', id: i, lat: -1.3, lon: 36.8, tags: {} }));
    vi.stubGlobal('fetch', vi.fn(async () => json({ elements })));
    const { POST } = await import('@/app/api/aquascan/osm-water-points/route');
    const j = await (await POST(post('https://site.test/x', { bbox: [-1.75, 36.37, -0.85, 37.27] }))).json();
    expect(j.elements).toHaveLength(5000);
    expect(j.truncated).toBe(true);
  });
  it('osm-buildings likewise', async () => {
    const elements = Array.from({ length: 5001 }, (_, i) => ({ type: 'way', id: i, center: { lat: -1.29, lon: 36.82 }, tags: {} }));
    vi.stubGlobal('fetch', vi.fn(async () => json({ elements })));
    const { POST } = await import('@/app/api/solar/osm-buildings/route');
    const j = await (await POST(post('https://site.test/x', { bbox: [-1.295, 36.815, -1.285, 36.825] }))).json();
    expect(j.elements).toHaveLength(5000);
    expect(j.truncated).toBe(true);
  });
});

describe('N6 / N7: 3D terrain gaps and FX source labels', () => {
  it('a missing DEM sample is a gap filled from neighbours, never 0 m', () => {
    const src = code('components/solar-modules/crc/core/calculator/3DVisualizationEngine.ts');
    expect(src).toMatch(/typeof r\.elevation === 'number' \? r\.elevation : NaN/);
    expect(src).not.toMatch(/isNaN\(best\) \? 0 : best/);
  });
  it('the live FX source references name InforEuro (KES), not CBK', () => {
    for (const f of ['public/eims-pro-console.html', 'public/eims-building-suite-v20261105.html']) {
      const s = readFileSync(f, 'utf8');
      expect(s, f).toMatch(/European Commission InforEuro monthly rates \(KES and other non-ECB currencies; © EU, CC BY 4\.0\)/);
      expect(s, f).not.toMatch(/CBK indicative rates \(KES, link only\)/);
    }
    expect(code('components/solar-modules/crc/src/pages/ProToolsPage.tsx')).not.toMatch(/open\.er-api\.com/);
    expect(code('components/solar-modules/crc/components/AdvancedFeaturesDashboard.tsx')).not.toMatch(/useState\(130\)/);
  });
});
