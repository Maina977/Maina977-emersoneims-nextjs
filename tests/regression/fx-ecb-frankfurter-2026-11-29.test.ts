/**
 * FX licence fix (FREE-DATA-SOURCES-2026-11-29.md §6 items 1 and 3):
 * exchangerate.host (non-commercial, key-only) and open.er-api.com (link
 * condition, no redistribution) are gone; ECB reference rates via Frankfurter
 * only; KES is reported unavailable with the CBK explanation. Network mocked.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { NextRequest } from 'next/server';
import { fetchUsdRates, convertAmount, _resetFxCacheForTests, KES_UNAVAILABLE_MESSAGE, FRANKFURTER_LATEST_URL } from '@/lib/data-sources/fx';

// Shape of https://api.frankfurter.dev/v1/latest?base=USD (values illustrative, not real rates).
const ECB = { amount: 1, base: 'USD', date: '2026-11-27', rates: { EUR: 0.9, GBP: 0.8, ZAR: 18, JPY: 150 } };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { 'content-type': 'application/json' } });
const banned = /exchangerate\.host|open\.er-api\.com|exchangerate-api\.com/;

let spy: ReturnType<typeof vi.fn>;
beforeEach(() => {
  _resetFxCacheForTests();
  spy = vi.fn(async (u: string) => (String(u).startsWith(FRANKFURTER_LATEST_URL) ? json(ECB) : new Response('', { status: 599 })));
  vi.stubGlobal('fetch', spy);
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });
const urls = () => spy.mock.calls.map((c) => String(c[0]));

describe('lib/data-sources/fx', () => {
  it('reads ECB rates from Frankfurter only, adds USD: 1, caches for an hour', async () => {
    const r = await fetchUsdRates();
    expect(r?.rates).toMatchObject({ USD: 1, EUR: 0.9 });
    expect(r?.source).toMatch(/ECB/);
    await fetchUsdRates();
    expect(urls()).toEqual([`${FRANKFURTER_LATEST_URL}?base=USD`]);
  });
  it('cross rates through USD', async () => {
    const c = await convertAmount(100, 'EUR', 'GBP');
    expect(c.available).toBe(true);
    if (c.available) { expect(c.converted).toBeCloseTo(100 * 0.8 / 0.9, 3); expect(c.date).toBe('2026-11-27'); }
  });
  it('KES with the monthly service down → unavailable with the reason and the CBK link, never a number', async () => {
    for (const [f, t] of [['USD', 'KES'], ['KES', 'EUR']]) {
      const c = await convertAmount(1000, f, t);
      expect(c.available).toBe(false);
      expect(c.converted).toBeNull();
      if (!c.available) { expect(c.reason).toBe('provider-unreachable'); expect(c.message).toBe(KES_UNAVAILABLE_MESSAGE); }
    }
    expect(KES_UNAVAILABLE_MESSAGE).toMatch(/Central Bank of Kenya/);
    expect(KES_UNAVAILABLE_MESSAGE).toMatch(/https:\/\/www\.centralbank\.go\.ke\/rates\/forex-exchange-rates\//);
  });
  it('provider down → unavailable (provider-unreachable), no fallback host', async () => {
    spy.mockImplementation(async () => new Response('', { status: 503 }));
    const c = await convertAmount(10, 'USD', 'EUR');
    expect(c.available).toBe(false);
    if (!c.available) expect(c.reason).toBe('provider-unreachable');
    expect(urls().filter((u) => banned.test(u))).toEqual([]);
  });
});

describe('Building Suite /api/global/fx/rates and /api/finance/currency (wizard dispatcher)', () => {
  it('rates come from the ECB via Frankfurter with the credit; KES listed as unavailable', async () => {
    const { dispatch } = await import('@/lib/wizard-api/dispatcher');
    const res = await dispatch(new NextRequest('https://site.test/api/global/fx/rates'), ['fx', 'rates'], 'global');
    const j = await res.json();
    const body = j.data ?? j;
    expect(body.rates.EUR).toBe(0.9);
    expect(body.source).toMatch(/ECB/);
    expect(body.unavailable.KES).toBe(KES_UNAVAILABLE_MESSAGE);
    expect(body.dataSources.line).toBe('Data sources: Euro foreign exchange reference rates of the European Central Bank, via Frankfurter.');
    expect(urls().filter((u) => banned.test(u))).toEqual([]);
  });
  it('currency conversion: EUR works; KES gives the reason with converted: null', async () => {
    const { dispatch } = await import('@/lib/wizard-api/dispatcher');
    const conv = async (q: string) => { const r = await dispatch(new NextRequest(`https://site.test/api/finance/currency?${q}`), ['currency'], 'finance'); const j = await r.json(); return j.data ?? j; };
    const eur = await conv('amount=100&from=USD&to=EUR');
    expect(eur.converted).toBe(90);
    const kes = await conv('amount=100&from=USD&to=KES');
    expect(kes.converted).toBeNull();
    expect(kes.note).toBe(KES_UNAVAILABLE_MESSAGE);
  });
});

describe('Solar Genius convertCurrency (lib/solar-genius/server/financial.js)', () => {
  it('ECB via Frankfurter only; KES → available:false with the reason; outage → 503', async () => {
    const f = await import('@/lib/solar-genius/server/financial.js');
    const eur = await f.convertCurrency(100, 'USD', 'EUR');
    expect(eur.available).toBe(true);
    expect(eur.amount).toBeCloseTo(90, 6);
    expect(eur.provenance?.source).toMatch(/ECB/);
    const kes = await f.convertCurrency(100, 'USD', 'KES');
    expect(kes).toMatchObject({ available: false, amount: null, rate: null });
    expect(kes.message).toMatch(/Central Bank of Kenya/);
    spy.mockImplementation(async () => new Response('', { status: 502 }));
    f._resetFxCacheForTests();
    await expect(f.convertCurrency(100, 'USD', 'EUR')).rejects.toMatchObject({ statusCode: 503 });
    expect(urls().filter((u) => banned.test(u))).toEqual([]);
    expect(urls().every((u) => u.startsWith(FRANKFURTER_LATEST_URL) || u.startsWith('https://ec.europa.eu/budg/inforeuro/'))).toBe(true);
  });
});

describe('no FX provider with unmet licence terms is referenced by live code', () => {
  it.each([
    'lib/wizard-api/dispatcher.ts',
    'lib/solar-genius/server/financial.js',
    'public/eims-building-suite-v20261105.html',
    'public/eims-pro-console.html',
  ])('%s', (file) => {
    // Comments may explain the removal; code and page text may not use them.
    const code = readFileSync(file, 'utf8').split(/\r?\n/).filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
    expect(code).not.toMatch(banned);
  });
  it('Building Suite FX panel shows the KES reason and the credit line', () => {
    const html = readFileSync('public/eims-building-suite-v20261105.html', 'utf8');
    const fn = html.slice(html.indexOf('function proRender_FX'), html.indexOf('function proRender_PaletteAnchors'));
    expect(fn).toMatch(/main\.unavailable&&main\.unavailable\.KES/);
    expect(fn).toMatch(/main\.dataSources&&main\.dataSources\.line/);
    expect(fn).toMatch(/units of each currency per 1 USD/);
  });
});
