/**
 * 2026-12-13: building outlines (8 million in Kenya, too many to ship offline) are asked from the
 * visitor's browser first, then from the site's server route; and the roof autofill now takes the
 * building at the point (or the nearest), not the largest one within the radius.
 * Geometry is hand-made: at the equator 10 m = 10 / 111,320 degree.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { browserOverpass, _resetBrowserOverpass } from '@/lib/osm/browserOverpass';
import { roofFromElements, roofParams, polygonAreaM2, type RoofElement } from '@/lib/solar/roofFromOsm';
import { fetchSiteContext } from '@/lib/site/osmSiteBrowser';

const m = (x: number) => x / 111320;
const square = (x0: number, y0: number, size: number) => {
  const a = m(x0), b = m(y0), s = m(size);
  return [{ lat: b, lon: a }, { lat: b, lon: a + s }, { lat: b + s, lon: a + s }, { lat: b + s, lon: a }, { lat: b, lon: a }];
};
const json = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status, headers: { 'Content-Type': 'application/json' } });

describe('roof autofill picks the building at the point, not the largest', () => {
  const house: RoofElement = { type: 'way', id: 1, tags: { building: 'house' }, geometry: square(-5, -5, 10) }; // 100 m² around the point
  const warehouse: RoofElement = { type: 'way', id: 2, tags: { building: 'warehouse' }, geometry: square(10, -20, 40) }; // 1,600 m², 10 m east
  it('the point is inside the 10 m x 10 m house: about 100 m², matched at the point (the old code chose the 1,600 m² warehouse)', () => {
    const r = roofFromElements([warehouse, house], 0, 0, 50, 15);
    expect(r.found).toBe(true);
    if (!r.found) return;
    expect(r.osmId).toBe(1);
    expect(r.roofAreaM2).toBeGreaterThan(99);
    expect(r.roofAreaM2).toBeLessThan(101);
    expect(r.matchedBy).toBe('building at the point');
    expect(r.distanceM).toBe(0);
    expect(r.usableRoofM2).toBe(Math.round(r.roofAreaM2 * 0.7));
  });
  it('no outline contains the point: the nearest one, with its distance stated (warehouse edge 10 m east)', () => {
    const r = roofFromElements([warehouse], 0, 0, 50, 15);
    expect(r.found && r.osmId).toBe(2);
    if (!r.found) return;
    expect(r.distanceM).toBe(10);
    expect(r.matchedBy).toBe('nearest building');
    expect(r.usableNote).toMatch(/nearest one, 10 m away/);
  });
  it('an outline beyond the search radius is not used; nothing mapped → null area, never a default roof', () => {
    expect(roofFromElements([{ ...warehouse, geometry: square(60, -20, 40) }], 0, 0, 50, 15)).toMatchObject({ found: false, roofAreaM2: null, status: 'INSUFFICIENT EVIDENCE' });
    expect(roofFromElements([], 0, 0, 50, 15)).toMatchObject({ found: false, roofAreaM2: null, status: 'NO MATCH FOUND' });
  });
  it('a multipolygon building counts its outer ring; 40 m x 40 m gives 1,600 m² within 1 % (sphere vs ellipsoid: 1,596.4)', () => {
    // The fixture uses 111,320 m per degree (equatorial longitude); the formula's sphere uses 111,195:
    // (40 x 111,195 / 111,320)^2 = 1,596.4 m².
    expect(polygonAreaM2(square(0, 0, 40))).toBeCloseTo(1596.4, 0);
    const rel: RoofElement = { type: 'relation', id: 3, tags: { building: 'yes' }, members: [{ role: 'outer', geometry: square(-20, -20, 40) }, { role: 'inner', geometry: square(-5, -5, 10) }] };
    const r = roofFromElements([rel], 0, 0, 50, 15);
    expect(r.found && r.osmId).toBe(3);
  });
  it('values going into the query are validated', () => {
    expect(roofParams({ lat: -1.29, lon: 36.82 })).toMatchObject({ ok: true, searchRadiusM: 50, assumedPitchDegrees: 15 });
    expect(roofParams({ lat: -1.29, lon: 36.82, searchRadiusM: '50);out;' }).ok).toBe(false);
    expect(roofParams({ lat: 91, lon: 0 }).ok).toBe(false);
  });
});

describe('browser Overpass lookup', () => {
  afterEach(() => { _resetBrowserOverpass(); vi.useRealTimers(); });
  it('the first server that answers wins; busy servers are skipped', async () => {
    const f = vi.fn(async (url: string) => (url.includes('a.test') ? json({}, 503) : json({ elements: [{ id: 9 }] })));
    const r = await browserOverpass('Q1', { fetchImpl: f as unknown as typeof fetch, servers: ['https://a.test/i', 'https://b.test/i'], staggerMs: 10 });
    expect(r).toEqual({ elements: [{ id: 9 }], server: 'https://b.test/i' });
  });
  it('a 200 carrying a runtime-error remark is a failure, not "nothing mapped"', async () => {
    const f = vi.fn(async () => json({ elements: [], remark: 'runtime error: Query timed out' }));
    expect(await browserOverpass('Q2', { fetchImpl: f as unknown as typeof fetch, servers: ['https://a.test/i'], staggerMs: 10 })).toBeNull();
  });
  it('each server gets at most one quick retry (no hammering)', async () => {
    const f = vi.fn(async () => json({}, 429));
    expect(await browserOverpass('Q3', { fetchImpl: f as unknown as typeof fetch, servers: ['https://a.test/i', 'https://b.test/i'], staggerMs: 10 })).toBeNull();
    expect(f).toHaveBeenCalledTimes(4);
  });
  it('a repeat of the same query is answered from memory', async () => {
    const f = vi.fn(async () => json({ elements: [] }));
    await browserOverpass('Q4', { fetchImpl: f as unknown as typeof fetch, servers: ['https://a.test/i'] });
    await browserOverpass('Q4', { fetchImpl: f as unknown as typeof fetch, servers: ['https://a.test/i'] });
    expect(f).toHaveBeenCalledTimes(1);
  });
});

describe('site context: browser first, then the server route, and a failure is never "no buildings"', () => {
  it('browser answer → parsed buildings, credited as from the browser', async () => {
    const browser = (async () => ({ elements: [{ type: 'way', id: 7, tags: { building: 'yes', 'building:levels': '2' }, geometry: square(-5, -5, 10) }], server: 'x' })) as never;
    const r = await fetchSiteContext(0, 0, 80, { browser });
    expect(r.success).toBe(true);
    if (!r.success) return;
    expect(r.data.count).toBe(1);
    expect(r.data.buildings[0].heightM).toBe(6); // 2 levels x 3 m
    expect(r.data.provenance.source).toMatch(/from your browser/);
  });
  it('browser fails → server route; route fails → an error, not an empty list', async () => {
    const browser = (async () => null) as never;
    const ok = await fetchSiteContext(0, 0, 80, { browser, fetchImpl: (async () => json({ success: true, data: { buildings: [], obstacles: [], count: 0, provenance: { source: 'server', radiusMeters: 80 } } })) as unknown as typeof fetch });
    expect(ok).toMatchObject({ success: true, data: { count: 0 } });
    const down = await fetchSiteContext(0, 0, 80, { browser, fetchImpl: (async () => json({ success: false, error: 'SERVICE UNAVAILABLE: OpenStreetMap (Overpass) did not answer' }, 502)) as unknown as typeof fetch });
    expect(down).toMatchObject({ success: false });
    if (!down.success) expect(down.error).toMatch(/SERVICE UNAVAILABLE/);
  });
});
