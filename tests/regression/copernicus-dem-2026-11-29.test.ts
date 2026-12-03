/**
 * Copernicus DEM GLO-30 replaces Open-Elevation / Open Topo Data
 * (FREE-DATA-SOURCES-2026-11-29.md §6 item 5). Network is mocked: the tiles
 * are synthetic COGs in the same format as the AWS files (Float32, DEFLATE,
 * floating-point predictor, 1024-style internal tiles, NW-corner tie point).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import {
  tileFor, copernicusElevations, copernicusElevation, _resetCopernicusDemForTests,
  COPDEM_ATTRIBUTION, COPDEM_LIABILITY,
} from '@/lib/data-sources/copernicusDem';
import { buildSyntheticCog, cogFetch } from '@/tests/utils/syntheticCog';

const NAIROBI = 'Copernicus_DSM_COG_10_S02_00_E036_00_DEM';
// 64 x 64 pixels over 1°, four 32 x 32 internal tiles; height = 1000 + 10·row + col/10.
const W = 64;
const gridTile = () => buildSyntheticCog({ latFloor: -2, lonFloor: 36, width: W, height: W, tileSize: 32, value: (r, c) => 1000 + 10 * r + c / 10 });
const centre = (row: number, col: number) => ({ lat: -1 - (row + 0.5) / W, lon: 36 + (col + 0.5) / W });

beforeEach(() => _resetCopernicusDemForTests());
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('tile naming (AWS bucket copernicus-dem-30m)', () => {
  it('names the 1° file by its south-west corner', () => {
    expect(tileFor(-1.2864, 36.8172).name).toBe(NAIROBI);
    expect(tileFor(-4.06, 39.68).name).toBe('Copernicus_DSM_COG_10_S05_00_E039_00_DEM');
    expect(tileFor(0.5, 37.3).name).toBe('Copernicus_DSM_COG_10_N00_00_E037_00_DEM');
    expect(tileFor(51.5, -0.12).name).toBe('Copernicus_DSM_COG_10_N51_00_W001_00_DEM');
    expect(tileFor(-1.2864, 36.8172).url).toBe(`https://copernicus-dem-30m.s3.amazonaws.com/${NAIROBI}/${NAIROBI}.tif`);
  });
});

describe('COG reader', () => {
  it('reads the right pixel in every internal tile, with range requests only', async () => {
    const calls: string[] = [];
    const ranges: string[] = [];
    const base = cogFetch({ [NAIROBI]: gridTile() }, calls);
    const f = (async (u: string, init?: RequestInit) => { ranges.push(new Headers(init?.headers).get('Range') ?? 'NONE'); return base(u, init); }) as typeof fetch;
    const cells = [[0, 0], [5, 40], [40, 5], [63, 63], [31, 32], [32, 31]] as const;
    const r = await copernicusElevations(cells.map(([row, col]) => centre(row, col)), { fetchImpl: f });
    cells.forEach(([row, col], k) => expect(r.elevations[k]).toBeCloseTo(1000 + 10 * row + col / 10, 1));
    expect(ranges.every((h) => /^bytes=\d+-\d+$/.test(h))).toBe(true);
    // one header read + four distinct internal tiles, each fetched once
    expect(calls.length).toBe(5);
    expect(r.source).toMatch(/Copernicus DEM GLO-30/);
    expect(r.attribution).toBe(COPDEM_ATTRIBUTION);
  });
  it('caches the header and tile: a second point in the same tile costs no request', async () => {
    const calls: string[] = [];
    const f = cogFetch({ [NAIROBI]: gridTile() }, calls);
    await copernicusElevation(centre(3, 3).lat, centre(3, 3).lon, { fetchImpl: f });
    const n = calls.length;
    expect(await copernicusElevation(centre(4, 4).lat, centre(4, 4).lon, { fetchImpl: f })).toBeCloseTo(1040.4, 1);
    expect(calls.length).toBe(n);
  });
  it('missing file (open sea) → null, not 0 m', async () => {
    expect(await copernicusElevation(-4.2, 40.2, { fetchImpl: cogFetch({}) })).toBeNull();
  });
  it('a server that ignores Range (HTTP 200, whole 40 MB file) is refused, not downloaded', async () => {
    const cancel = vi.fn();
    const f = vi.fn(async () => ({ status: 200, ok: true, body: { cancel }, arrayBuffer: vi.fn() }) as unknown as Response);
    expect(await copernicusElevation(-1.29, 36.82, { fetchImpl: f as unknown as typeof fetch })).toBeNull();
    expect(cancel).toHaveBeenCalled();
  });
  it('network failure and implausible values → null; failures are not cached', async () => {
    const down = vi.fn(async () => { throw new Error('offline'); });
    expect(await copernicusElevation(-1.29, 36.82, { fetchImpl: down as unknown as typeof fetch })).toBeNull();
    // the next call retries and succeeds
    expect(await copernicusElevation(centre(0, 0).lat, centre(0, 0).lon, { fetchImpl: cogFetch({ [NAIROBI]: gridTile() }) })).toBeCloseTo(1000, 1);
    _resetCopernicusDemForTests();
    const bad = buildSyntheticCog({ latFloor: -2, lonFloor: 36, value: () => -32767 });
    expect(await copernicusElevation(-1.29, 36.82, { fetchImpl: cogFetch({ [NAIROBI]: bad }) })).toBeNull();
  });
  it('out-of-range coordinates → null without any request', async () => {
    const f = vi.fn();
    expect(await copernicusElevation(95, 36, { fetchImpl: f as unknown as typeof fetch })).toBeNull();
    expect(f).not.toHaveBeenCalled();
  });
  it('licence notices are the Copernicus WorldDEM-30 wording', () => {
    expect(COPDEM_ATTRIBUTION).toBe('Produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved');
    expect(COPDEM_LIABILITY).toMatch(/do not incur any liability for any use of the Copernicus WorldDEM-30/);
  });
});

describe('routes use the DEM, never the public test APIs', () => {
  const noPublicApis = (spy: ReturnType<typeof vi.fn>) =>
    expect(spy.mock.calls.map((c) => String(c[0])).filter((u) => /open-elevation|opentopodata|open-meteo|googleapis/.test(u))).toEqual([]);

  it('/api/terrain/elevation: batch heights + credit; 400 on bad input; 503 when nothing reads', async () => {
    const spy = vi.fn(cogFetch({ [NAIROBI]: gridTile() }));
    vi.stubGlobal('fetch', spy);
    const { POST } = await import('@/app/api/terrain/elevation/route');
    const post = (b: unknown, ip = '203.0.113.10') => POST(new NextRequest('https://site.test/api/terrain/elevation', { method: 'POST', headers: { 'x-forwarded-for': ip }, body: JSON.stringify(b) }));
    const ok = await post({ points: [centre(1, 1), centre(2, 2)] });
    expect(ok.status).toBe(200);
    const j = await ok.json();
    expect(j.elevations[0]).toBeCloseTo(1010.1, 1);
    expect(j.elevations[1]).toBeCloseTo(1020.2, 1);
    expect(j.dataSources.line).toMatch(/^Data sources: Produced using Copernicus WorldDEM-30/);
    expect(j.dataSources.line).toMatch(/do not incur any liability/);
    for (const bad of [{}, { points: [] }, { points: Array(101).fill({ lat: 0, lon: 0 }) }, { points: [{ lat: 'x', lon: 1 }] }, { points: [{ lat: 91, lon: 0 }] }]) {
      expect((await post(bad, '203.0.113.11')).status).toBe(400);
    }
    expect((await post({ points: [{ lat: -4.2, lon: 40.2 }] }, '203.0.113.12')).status).toBe(503);
    noPublicApis(spy);
  });

  it('/api/solar/elevation: Copernicus value, source and credit', async () => {
    const spy = vi.fn(cogFetch({ [NAIROBI]: gridTile() }));
    vi.stubGlobal('fetch', spy);
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const { POST } = await import('@/app/api/solar/elevation/route');
    const p = centre(20, 20);
    const res = await POST(new NextRequest('https://site.test/api/solar/elevation', { method: 'POST', headers: { 'x-forwarded-for': '203.0.113.20' }, body: JSON.stringify({ latitude: p.lat, longitude: p.lon }) }));
    expect(res.status).toBe(200);
    const j = await res.json();
    expect(j.data.location.elevation).toBeCloseTo(1202, 0);
    expect(j.data.location.source).toMatch(/Copernicus DEM GLO-30/);
    expect(j.data.dataSources.credits[0].key).toBe('copernicusDem');
    noPublicApis(spy);
  });

  it('/api/building/elevation: height and slope from one 3 x 3 DEM read; open sea → 503', async () => {
    const spy = vi.fn(cogFetch({ [NAIROBI]: gridTile() }));
    vi.stubGlobal('fetch', spy);
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const { POST } = await import('@/app/api/building/elevation/route');
    const call = (lat: number, lon: number) => POST(new NextRequest('https://site.test/api/building/elevation', { method: 'POST', body: JSON.stringify({ latitude: lat, longitude: lon }) }));
    const p = centre(30, 30);
    const res = await call(p.lat, p.lon);
    expect(res.status).toBe(200);
    const j = await res.json();
    expect(j.data.elevation).toBe(1303);
    expect(typeof j.data.slope).toBe('number');
    expect(j.data.source).toMatch(/Copernicus DEM GLO-30/);
    expect(j.data.dataSources.line).toMatch(/Copernicus WorldDEM-30/);
    expect((await call(-4.2, 40.2)).status).toBe(503);
    noPublicApis(spy);
  });
});

describe('AquaScan elevationService → server route', () => {
  it('posts to /api/terrain/elevation (no browser call to a third-party host) and returns heights', async () => {
    const spy = vi.fn(async (_u: string, init?: RequestInit) => {
      const pts = JSON.parse(String(init?.body)).points as unknown[];
      return new Response(JSON.stringify({ elevations: pts.map((_, i) => 1600 + i), source: 'Copernicus DEM GLO-30 (30-metre grid), AWS Open Data copy' }), { status: 200 });
    });
    vi.stubGlobal('fetch', spy);
    const { fetchElevations } = await import('@/external/borehole-ai-engine/src/elevationService');
    const pts = Array.from({ length: 150 }, (_, i) => ({ lat: -1.29 + i * 1e-4, lon: 36.82 }));
    const r = await fetchElevations(pts);
    expect(r?.elevations).toHaveLength(150);
    expect(r?.source).toMatch(/Copernicus/);
    expect(spy.mock.calls.map((c) => c[0])).toEqual(['/api/terrain/elevation', '/api/terrain/elevation']); // 100 + 50
  });
  it('a gap or an error → null (callers then say the terrain is unavailable)', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ elevations: [1600, null] }), { status: 200 })));
    const { fetchElevations } = await import('@/external/borehole-ai-engine/src/elevationService');
    expect(await fetchElevations([{ lat: 0, lon: 0 }, { lat: 0, lon: 0.1 }])).toBeNull();
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 503 })));
    expect(await fetchElevations([{ lat: 0, lon: 0 }])).toBeNull();
  });
});
