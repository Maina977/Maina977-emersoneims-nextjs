/**
 * Building Suite Pro stage 6 data sources (2026-12-11): the remote GeoTIFF point reader, the GloFAS tile and
 * GSW granule naming, and the observed-flood extents. Fixtures:
 *  - tests/fixtures/geotiff: rasters written by tifffile (scripts/data/make-geotiff-fixtures.py), every pixel
 *    predictable from the rule in expected.json;
 *  - tests/fixtures/flood/observed-extent-reference-points.json: points inside / outside the ORIGINAL
 *    UNOSAT and Kenya Red Cross polygons, chosen by shapely at least 500 m (VIIRS) or 60 m (Sentinel-2 /
 *    merged) from any edge (scripts/data/make-flood-reference-points.py).
 * Live checks against the JRC servers run only with LIVE_FLOOD=1 (never in the gate).
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { readPoint, readHeader, pixelOf, GeoTiffError, _clearGeoTiffCacheForTests, type Fetcher } from '@/lib/data-sources/geotiffPoint';
import { glofasTile, glofasAt } from '@/lib/data-sources/glofasHazard';
import { gswGranule, surfaceWaterAt } from '@/lib/data-sources/globalSurfaceWater';
import { observedFloodsAt, insideCoverage, OBSERVED_EXTENTS_INFO } from '@/lib/flood/floodExtents';

const FIX = path.join(process.cwd(), 'tests/fixtures/geotiff');
const expected = JSON.parse(readFileSync(path.join(FIX, 'expected.json'), 'utf8')) as {
  cases: { file: string; originX: number; originY: number; scale: number; pixelIsPoint: boolean; nodata: number | null; w: number; h: number }[];
};

/** Serves HTTP Range requests from local files, counting the requests. */
function rangeServer(opts: { ignoreRange?: boolean } = {}) {
  const calls: string[] = [];
  const fetchImpl: Fetcher = async (url, init) => {
    calls.push(`${url} ${init.headers.Range}`);
    const file = url.replace('fixture://', '');
    let bytes: Uint8Array;
    try { bytes = new Uint8Array(readFileSync(path.join(FIX, file))); } catch { return new Response('missing', { status: 404 }); }
    if (opts.ignoreRange) return new Response(bytes as BodyInit, { status: 200 });
    const m = /bytes=(\d+)-(\d+)/.exec(init.headers.Range)!;
    const a = Number(m[1]), b = Math.min(Number(m[2]), bytes.length - 1);
    return new Response(bytes.slice(a, b + 1) as BodyInit, { status: 206 });
  };
  return { fetchImpl, calls };
}

const f32 = (v: number) => Math.fround(v);
function expectedValue(file: string, row: number, col: number): number | null {
  if (file.startsWith('a-')) return (row + col) % 7 === 0 ? f32(row * 0.01 + col * 0.001) : null; // numpy: float64 sum, then float32
  if (file.startsWith('b-')) return row % 50 === 0 ? 255 : (row * 3 + col) % 101;
  if (file.startsWith('d-')) return (row * 7 + col * 13) % 256;
  if (file.startsWith('e-')) return (row * 37 + col * 1009) % 65536;
  return row * 100 - col;
}

beforeEach(() => _clearGeoTiffCacheForTests());

describe('remote GeoTIFF point reader (against tifffile output)', () => {
  for (const c of expected.cases) {
    it(`${c.file}: 300 pixels, corners included, read exactly`, async () => {
      const { fetchImpl } = rangeServer();
      const h = await readHeader(`fixture://${c.file}`, { fetchImpl });
      expect(h.originX).toBeCloseTo(c.originX, 9);
      expect(h.originY).toBeCloseTo(c.originY, 9);
      expect(h.width).toBe(c.w);
      expect(h.height).toBe(c.h);
      let seed = 7;
      const rnd = (n: number) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
      const pix: [number, number][] = [[0, 0], [0, c.w - 1], [c.h - 1, 0], [c.h - 1, c.w - 1], [255, 255], [256, 256]].filter(([r, k]) => r < c.h && k < c.w) as [number, number][];
      while (pix.length < 300) pix.push([rnd(c.h), rnd(c.w)]);
      for (const [row, col] of pix) {
        const lon = c.originX + (col + 0.5) * c.scale, lat = c.originY - (row + 0.5) * c.scale;
        expect(pixelOf(h, lon, lat)).toEqual({ col, row });
        const v = await readPoint(`fixture://${c.file}`, lon, lat, { fetchImpl });
        const want = expectedValue(c.file, row, col);
        if (want === null) expect(v).toEqual({ status: 'nodata' });
        else expect(v).toEqual({ status: 'value', value: want });
      }
    });
  }

  it('a point off the raster is "outside", not a value', async () => {
    const { fetchImpl } = rangeServer();
    const c = expected.cases[0];
    expect(await readPoint(`fixture://${c.file}`, c.originX - 0.001, c.originY - 0.001, { fetchImpl })).toEqual({ status: 'outside' });
  });

  it('reads one pixel with a handful of small requests (header cached after the first)', async () => {
    const { fetchImpl, calls } = rangeServer();
    const c = expected.cases[0];
    await readPoint(`fixture://${c.file}`, c.originX + 0.01, c.originY - 0.01, { fetchImpl });
    const first = calls.length;
    await readPoint(`fixture://${c.file}`, c.originX + 0.2, c.originY - 0.2, { fetchImpl });
    expect(first).toBeLessThanOrEqual(5);
    expect(calls.length - first).toBeLessThanOrEqual(3);
  });

  it('a server that ignores Range (sends the whole file) is refused, never read as data', async () => {
    const { fetchImpl } = rangeServer({ ignoreRange: true });
    await expect(readHeader(`fixture://${expected.cases[0].file}`, { fetchImpl })).rejects.toThrow(GeoTiffError);
  });

  it('a missing file is NOT_FOUND', async () => {
    const { fetchImpl } = rangeServer();
    await expect(readHeader('fixture://nope.tif', { fetchImpl })).rejects.toThrow('NOT_FOUND');
  });
});

describe('tile and granule naming (published tile extents; GSW top-left corner names)', () => {
  it('GloFAS tiles', () => {
    expect(glofasTile(36.8219, -1.2921)).toEqual({ name: 'N0_E30', id: 151 }); // Nairobi
    expect(glofasTile(34.05, 0.13)).toEqual({ name: 'N10_E30', id: 150 }); // Budalangi, north of the equator
    expect(glofasTile(39.99, -2.0)).toEqual({ name: 'N0_E40', id: 162 }); // tiles start at 39.981251 E, not 40
    expect(glofasTile(40.114168, -2.24585)).toEqual({ name: 'N0_E40', id: 162 }); // Tana at Garsen
  });
  it('GSW granules', () => {
    expect(gswGranule(36.8219, -1.2921)).toBe('30E_0N');
    expect(gswGranule(34.05, 0.13)).toBe('30E_10N');
    expect(gswGranule(40, 0)).toBe('40E_0N');
    expect(gswGranule(30, -10)).toBe('30E_10S');
    expect(gswGranule(-0.5, 51.5)).toBe('10W_60N');
  });
});

describe('observed flood extents (UNOSAT, Kenya Red Cross) against the original polygons', () => {
  const pts = JSON.parse(readFileSync(path.join(process.cwd(), 'tests/fixtures/flood/observed-extent-reference-points.json'), 'utf8')) as { lon: number; lat: number; inside: boolean; layer: string }[];
  const match: Record<string, { source: string; event: string; date: string }> = {
    'UNOSAT VIIRS 24-28 Apr 2024': { source: 'UNOSAT', event: 'FL20240426KEN', date: '24-28 Apr 2024' },
    'KRCS FL20180508KEN Garsen': { source: 'Kenya Red Cross Society', event: 'FL20180508KEN', date: '4 May 2018' },
    'UNOSAT S2 29 Apr 2024': { source: 'UNOSAT', event: 'FL20240426KEN', date: '29 Apr 2024' },
  };
  it('the file holds 10 events from the three published datasets', () => {
    expect(OBSERVED_EXTENTS_INFO.events).toBe(10);
  });
  it(`all ${pts.length} reference points agree with the original geometry`, () => {
    expect(pts.length).toBe(110);
    const wrong: string[] = [];
    for (const p of pts) {
      const r = observedFloodsAt(p.lon, p.lat);
      // Points inside a flood polygon are in Kenya; an "outside" point may also be outside Kenya.
      if (p.inside || r.status !== 'checked') expect(r.status === 'checked' || !p.inside).toBe(true);
      const m = match[p.layer];
      const has = r.status === 'checked' && r.events.some((e) => e.source === m.source && e.event === m.event && e.date === m.date);
      if (has !== p.inside) wrong.push(`${p.layer} ${p.lon},${p.lat} expected ${p.inside}`);
    }
    expect(wrong).toEqual([]);
  });
  it('coverage is Kenya: Kampala and Dar es Salaam are outside, Nairobi and Lamu inside', () => {
    expect(insideCoverage(32.5825, 0.3476)).toBe(false);
    expect(insideCoverage(39.2083, -6.7924)).toBe(false);
    expect(insideCoverage(36.8219, -1.2921)).toBe(true);
    expect(insideCoverage(40.902, -2.2717)).toBe(true);
    expect(observedFloodsAt(32.5825, 0.3476)).toEqual({ status: 'outside-coverage' });
  });
});

describe.runIf(process.env.LIVE_FLOOD === '1')('LIVE: JRC servers (run by hand with LIVE_FLOOD=1)', () => {
  it('GloFAS at the Tana floodplain cell (-2.24585, 40.114168) matches the Python reading of 2026-12-11', async () => {
    const r = await glofasAt(40.114168, -2.24585, [20, 100, 500]);
    expect(r.status).toBe('ok');
    if (r.status !== 'ok') return;
    expect(r.depthM[20]).toBeCloseTo(0.529, 3);
    expect(r.depthM[100]).toBeCloseTo(0.737, 3);
    expect(r.depthM[500]).toBeCloseTo(0.908, 3);
  }, 60000);
  it('GloFAS: Nairobi CBD is dry at every return period read', async () => {
    const r = await glofasAt(36.8167, -1.2833);
    expect(r).toMatchObject({ status: 'ok', depthM: { 20: null, 100: null, 500: null }, permanentWater: false, spurious: false });
  }, 60000);
  it('GloFAS: Lake Victoria open water is permanent water', async () => {
    const r = await glofasAt(33.0, -1.0);
    expect(r).toMatchObject({ status: 'ok', permanentWater: true });
  }, 60000);
  it('GSW: Lake Victoria open water is 99 % occurrence (v1.5; same value decoded independently with imagecodecs 2026-12-11); Nairobi CBD is 0 %', async () => {
    expect(await surfaceWaterAt(33.0, -1.0)).toEqual({ status: 'ok', occurrencePct: 99, everWater: true });
    expect(await surfaceWaterAt(36.8167, -1.2833)).toEqual({ status: 'ok', occurrencePct: 0, everWater: false });
  }, 60000);
});
