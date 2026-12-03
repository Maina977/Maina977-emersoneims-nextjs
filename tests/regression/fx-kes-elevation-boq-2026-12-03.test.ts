/**
 * Follow-ups 2026-12-03 (owner: tools must work fully). Network mocked.
 * 1. KES works: European Commission InforEuro monthly rates (CC BY 4.0) for
 *    currencies the ECB does not quote; source, month and credit shown.
 * 2. AquaScan: no latitude-based elevation; without a DEM value the
 *    dependent figures say NOT COMPUTED (no 500 / 1200 / 1500 / 0 m stand-ins).
 * 3. Solar priced BOQ: no hard-coded 130 KES/USD; live rate with source/date,
 *    else the BOQ asks for a rate.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { NextRequest } from 'next/server';
import { convertAmount, fetchMonthlyUsdRates, _resetFxCacheForTests, INFOREURO_URL, FRANKFURTER_LATEST_URL } from '@/lib/data-sources/fx';
import { computeWellDesign } from '@/external/borehole-ai-engine/src/wellDesignEngine';
import { RiskAnalyzer } from '@/external/borehole-ai-engine/src/riskAnalyzer';

const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { 'content-type': 'application/json' } });
// Shapes of the real answers; values illustrative.
const ECB = { amount: 1, base: 'USD', date: '2026-12-02', rates: { EUR: 0.9, GBP: 0.8 } };
const INFOREURO = [
  { country: 'Belgium', isoA3Code: 'EUR', value: 1 },
  { country: 'United States', isoA3Code: 'USD', value: 1.1 },
  { country: 'Ecuador', isoA3Code: 'USD', value: 1.1 },
  { country: 'Kenya', isoA3Code: 'KES', value: 143 },
  { country: 'Uganda', isoA3Code: 'UGX', value: 4400 },
];
const code = (file: string) => readFileSync(file, 'utf8').split(/\r?\n/).filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');

type Mode = { ecb: 'ok' | 'down'; ie: 'ok' | 'down' | 'only-previous' };
function stub(m: Mode) {
  const spy = vi.fn(async (u: string) => {
    const url = String(u);
    if (url.startsWith(FRANKFURTER_LATEST_URL)) return m.ecb === 'ok' ? json(ECB) : new Response('', { status: 503 });
    if (url.startsWith(INFOREURO_URL)) {
      if (m.ie === 'down') return new Response('', { status: 503 });
      const now = new Date();
      const isCurrent = url.includes(`year=${now.getUTCFullYear()}&month=${now.getUTCMonth() + 1}`);
      if (m.ie === 'only-previous' && isCurrent) return json({ code: 5, message: 'No rates published for period' }, 500);
      return json(INFOREURO);
    }
    return new Response('', { status: 599 });
  });
  vi.stubGlobal('fetch', spy);
  return spy;
}

beforeEach(() => _resetFxCacheForTests());
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('1. KES from the European Commission InforEuro monthly rates', () => {
  it('USD→KES: 143 / 1.1 = 130 per USD, monthly basis, InforEuro source with the CC BY credit', async () => {
    stub({ ecb: 'ok', ie: 'ok' });
    const c = await convertAmount(100, 'USD', 'KES');
    expect(c.available).toBe(true);
    if (c.available) {
      expect(c.rate).toBeCloseTo(130, 6);
      expect(c.converted).toBeCloseTo(13000, 3);
      expect(c.basis).toBe('monthly');
      expect(c.date).toMatch(/^\d{4}-\d{2}$/);
      expect(c.source).toMatch(/InforEuro.*© European Union, CC BY 4\.0.*computed by EmersonEIMS/);
    }
    // ECB currencies stay on the daily ECB rate
    const e = await convertAmount(100, 'USD', 'EUR');
    expect(e.available && e.basis).toBe('daily');
  });
  it('falls back to the previous month while the current one is unpublished', async () => {
    stub({ ecb: 'ok', ie: 'only-previous' });
    const m = await fetchMonthlyUsdRates();
    const now = new Date();
    const prev = now.getUTCMonth() === 0 ? `${now.getUTCFullYear() - 1}-12` : `${now.getUTCFullYear()}-${String(now.getUTCMonth()).padStart(2, '0')}`;
    expect(m?.month).toBe(prev);
    expect(m?.rates.KES).toBeCloseTo(130, 6);
  });
  it('InforEuro down → KES unavailable with the reason (never a guessed rate)', async () => {
    stub({ ecb: 'ok', ie: 'down' });
    const c = await convertAmount(100, 'USD', 'KES');
    expect(c.available).toBe(false);
    if (!c.available) expect(c.message).toMatch(/InforEuro rate service did not answer.*Central Bank of Kenya/);
  });
  it('Building Suite /api/global/fx/rates shows KES per USD with month, source and both credits', async () => {
    stub({ ecb: 'ok', ie: 'ok' });
    const { dispatch } = await import('@/lib/wizard-api/dispatcher');
    const res = await dispatch(new NextRequest('https://site.test/api/global/fx/rates'), ['fx', 'rates'], 'global');
    const j = await res.json();
    const b = j.data ?? j;
    expect(b.kesPerUsd.rate).toBeCloseTo(130, 6);
    expect(b.kesPerUsd.basis).toBe('monthly');
    expect(b.monthlyRates.KES).toBeCloseTo(130, 6);
    expect(b.monthlyRates.EUR).toBeUndefined(); // daily ECB wins where both exist
    expect(b.dataSources.line).toMatch(/European Central Bank.*InforEuro monthly accounting rates, © European Union, CC BY 4\.0/);
    const html = readFileSync('public/eims-building-suite-v20261105.html', 'utf8');
    const fn = html.slice(html.indexOf('function proRender_FX'), html.indexOf('function proRender_PaletteAnchors'));
    expect(fn).toMatch(/main\.kesPerUsd/);
    expect(fn).toMatch(/main\.monthlyRates/);
  });
  it('Solar Genius USD→KES shows a rate again (InforEuro), with provenance and month', async () => {
    stub({ ecb: 'ok', ie: 'ok' });
    const f = await import('@/lib/solar-genius/server/financial.js');
    f._resetFxCacheForTests();
    const r = await f.convertCurrency(100, 'USD', 'KES');
    expect(r.available).toBe(true);
    expect(r.rate).toBeCloseTo(130, 6);
    expect(r.amount).toBeCloseTo(13000, 3);
    expect(r.basis).toBe('monthly');
    expect(r.provenance?.source).toMatch(/InforEuro/);
    expect(r.provenance?.license).toBe('CC BY 4.0');
  });
});

describe('3. Solar priced BOQ: live FX with source and date, never a silent 130', () => {
  it('no rate given → reads the live KES rate and states its source', async () => {
    stub({ ecb: 'ok', ie: 'ok' });
    const f = await import('@/lib/solar-genius/server/financial.js');
    f._resetFxCacheForTests();
    const e = await import('@/lib/solar-genius/server/engineering-pro.js');
    const r = (await e.pricedBoqFx({ systemKw: 5 })) as Record<string, any>;
    expect(r.inputs.fxKesPerUsd).toBeCloseTo(130, 3);
    expect(r.fx.basis).toBe('monthly');
    expect(r.fx.source).toMatch(/InforEuro/);
    expect(r.provenance.reference).not.toMatch(/default 130/);
    expect(r.totals.totalIncVatKes).toBeGreaterThan(0);
  });
  it('a given rate is used and labelled as supplied', async () => {
    const spy = stub({ ecb: 'down', ie: 'down' });
    const e = await import('@/lib/solar-genius/server/engineering-pro.js');
    const r = (await e.pricedBoqFx({ systemKw: 5, fxKesPerUsd: 129.5 })) as Record<string, any>;
    expect(r.inputs.fxKesPerUsd).toBe(129.5);
    expect(r.fx.source).toBe('Rate supplied with the request');
    expect(spy).not.toHaveBeenCalled();
  });
  it('no rate given and no service answers → FX RATE REQUIRED, no prices', async () => {
    stub({ ecb: 'down', ie: 'down' });
    // engineering-pro require()s its own copy of financial.js; move the clock
    // past its 6-hour rate cache so the earlier test's rates have expired.
    const t = Date.now() + 7 * 3600 * 1000;
    vi.spyOn(Date, 'now').mockReturnValue(t);
    const e = await import('@/lib/solar-genius/server/engineering-pro.js');
    const r = (await e.pricedBoqFx({ systemKw: 5 })) as Record<string, any>;
    expect(r.status).toBe('FX RATE REQUIRED');
    expect(r.totals).toBeNull();
    expect(r.lineItems).toBeNull();
    expect(r.message).toMatch(/Enter the rate/);
    expect(code('lib/solar-genius/server/engineering-pro.js')).not.toMatch(/fxKesPerUsd = 130/);
  });
});

describe('2. AquaScan: no invented elevation', () => {
  it('the latitude-based elevation estimate is gone; the DEM is retried once', () => {
    const src = code('external/borehole-ai-engine/src/boreholeAnalyzer.ts');
    expect(src).not.toMatch(/Latitude-based elevation estimate/);
    expect(src).not.toMatch(/Math\.abs\(lat\) > 40 \? 350/);
    expect(src).not.toMatch(/elevation\?\.elevation \?\? (500|0)\b/);
    expect(src).toMatch(/await fetchElevation\(effectiveLat, effectiveLon\)/);
    expect(src).toMatch(/Site elevation UNAVAILABLE/);
    expect(src).toMatch(/Subsurface model and aquifer simulation: NOT COMPUTED/);
    for (const f of ['pinnExplainableEngine.ts', 'surfaceGeophysicsEngine.ts', 'advancedRockMapper.ts', 'satelliteRemoteSensingEngine.ts', 'wellDesignEngine.ts']) {
      expect(code(`external/borehole-ai-engine/src/${f}`), f).not.toMatch(/elevation[_a-zA-Z]*\s*\?\?\s*(500|1200|1500|0)\b/);
    }
  });
  const well = { recommendedDepth_m: 100, estimatedYield_m3hr: 3, staticWaterLevel_m: 30, aquiferType: 'Fractured basement', primaryRockType: 'gneiss', soilType: 'Sandy clay', hasPumpTestData: false, isFieldValidated: false };
  it('well design without elevation: NPSH NOT COMPUTED (was a 1200 m default)', () => {
    const r = computeWellDesign(well as never);
    expect(r.npshCheck).toBeUndefined();
    expect(JSON.stringify(r)).toMatch(/NPSH \(pump cavitation check\): NOT COMPUTED — site elevation unavailable/);
  });
  it('well design with the DEM elevation: NPSH computed', () => {
    const r = computeWellDesign({ ...well, elevation_m: 1661 } as never);
    expect(r.npshCheck).toBeDefined();
  });
  it('risk analysis adds no elevation term without an elevation', () => {
    const ra = new RiskAnalyzer() as unknown as { calculateGeologicalRiskFromRealData: (d: unknown, t: string) => number };
    const soil = { soilGrids: { clay: 200, sand: 400, bulkDensity: 140, phH2O: 65 } };
    const none = ra.calculateGeologicalRiskFromRealData({ ...soil, elevation: null }, 'flat');
    const high = ra.calculateGeologicalRiskFromRealData({ ...soil, elevation: { elevation: 2200 } }, 'flat');
    expect(high - none).toBeCloseTo(0.15, 6);
  });
});

describe('CSP no longer allows hosts no client code calls', () => {
  it('next.config connect-src drops api.open-elevation.com and overpass-api.de', () => {
    const cfg = readFileSync('next.config.ts', 'utf8');
    expect(cfg).not.toMatch(/api\.open-elevation\.com/);
    expect(cfg).not.toMatch(/https:\/\/overpass-api\.de/);
  });
  it('the live Solar Genius 3D view uses the site routes, not Open Topo Data / overpass-api.de', () => {
    const src = code('components/solar-modules/crc/core/calculator/3DVisualizationEngine.ts');
    expect(src).not.toMatch(/api\.opentopodata\.org|overpass-api\.de/);
    expect(src).toMatch(/fetch\('\/api\/terrain\/elevation'/);
    expect(src).toMatch(/fetch\('\/api\/solar\/osm-buildings'/);
  });
  it('/api/solar/osm-buildings: server Overpass with UA, validated box, 503 when down', async () => {
    const { _resetOverpassForTests, OVERPASS_USER_AGENT } = await import('@/lib/data-sources/overpass');
    _resetOverpassForTests();
    const spy = vi.fn(async () => json({ elements: [{ type: 'way', id: 1, center: { lat: -1.29, lon: 36.82 }, tags: { building: 'yes', 'building:levels': '3' } }, { type: 'node', id: 2 }] }));
    vi.stubGlobal('fetch', spy);
    const { POST } = await import('@/app/api/solar/osm-buildings/route');
    const req = (b: unknown, ip: string) => new NextRequest('https://site.test/api/solar/osm-buildings', { method: 'POST', headers: { 'x-forwarded-for': ip }, body: JSON.stringify(b) });
    const res = await POST(req({ bbox: [-1.295, 36.815, -1.285, 36.825] }, '198.20.0.1'));
    expect(res.status).toBe(200);
    expect((await res.json()).elements).toEqual([{ type: 'way', id: 1, center: { lat: -1.29, lon: 36.82 }, tags: { building: 'yes', 'building:levels': '3' } }]);
    const [, init] = spy.mock.calls[0] as unknown as [string, RequestInit];
    expect((init.headers as Record<string, string>)['User-Agent']).toBe(OVERPASS_USER_AGENT);
    expect((await POST(req({ bbox: [-1.4, 36.7, -1.2, 36.9] }, '198.20.0.2'))).status).toBe(400);
    _resetOverpassForTests();
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 504 })));
    expect((await POST(req({ bbox: [-1.295, 36.815, -1.285, 36.825] }, '198.20.0.3'))).status).toBe(503);
  });
});
