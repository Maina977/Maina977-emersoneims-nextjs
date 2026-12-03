/**
 * Foreign-exchange rates from two licence-clean sources, no key, no payment:
 *
 * 1. Daily: ECB euro reference rates served by Frankfurter
 *    (api.frankfurter.dev; the provider Solar Genius already used). About 30
 *    currencies; KES is not one of them.
 * 2. Monthly, for every other currency including KES: the European
 *    Commission's InforEuro accounting rates
 *    (ec.europa.eu/budg/inforeuro/api/public/monthly-rates, ~150 currencies).
 *    Set by the Commission's Accounting Officer under Art. 19 of the Financial
 *    Regulation from the market rates of the second-to-last working day of the
 *    previous month. Licence: Commission legal notice
 *    (commission.europa.eu/legal-notice_en, read 3 Dec 2026): EU-owned content
 *    "is licensed under the Creative Commons Attribution 4.0 International
 *    (CC BY 4.0) licence ... reuse is allowed, provided appropriate credit is
 *    given and changes are indicated" (Commission Decision of 12 December 2011
 *    on the reuse of Commission documents). CC BY 4.0 allows commercial use.
 *    Credit: SOURCE_CREDITS.inforEuro; the change we make (USD cross rates) is
 *    stated in that credit.
 *
 * History (FREE-DATA-SOURCES-2026-11-29.md §6 items 1 and 3):
 * - exchangerate.host was dropped: free tier "Non-Commercial Use", key-only.
 * - open.er-api.com was dropped: requires a visible link, forbids redistribution.
 * Sources checked for a DAILY KES rate and not used (3 Dec 2026):
 * - Central Bank of Kenya: no public data feed (the page table is filled by an
 *   internal WordPress request; the downloadable historical CSV was last
 *   modified 4 Jan 2024); "© Central Bank of Kenya. All rights reserved."
 * - fawazahmed0 currency-api (CC0): its build script (currscript.js) takes its
 *   rates from upstream URLs kept in private CI secrets, one with an API key,
 *   so the provenance and the upstream terms cannot be checked.
 * - Banco Central do Brasil daily file: KES parities "são obtidas junto a
 *   agências de informação"; the ODbL dataset covers only the 10 PTAX currencies.
 * - Narodowy Bank Polski table B (weekly): "All rights reserved".
 * - Bank of Lithuania daily rates: no reuse terms found (site refuses automated reads).
 *
 * Failures return null; nothing is invented. KES is unavailable only when
 * neither source answers, and the message then says so.
 */

export const FRANKFURTER_LATEST_URL = 'https://api.frankfurter.dev/v1/latest';
export const INFOREURO_URL = 'https://ec.europa.eu/budg/inforeuro/api/public/monthly-rates';
export const ECB_FX_SOURCE = 'ECB euro foreign exchange reference rates via Frankfurter';
export const INFOREURO_SOURCE = 'European Commission InforEuro monthly accounting rates (© European Union, CC BY 4.0); USD cross rates computed by EmersonEIMS';
export const CBK_RATES_PAGE = 'https://www.centralbank.go.ke/rates/forex-exchange-rates/';

export const KES_UNAVAILABLE_MESSAGE =
  'Kenya shilling (KES) rates are unavailable right now: the European Commission InforEuro rate service did not answer. ' +
  `Try again later, or take the day's Central Bank of Kenya indicative rate from ${CBK_RATES_PAGE}.`;

/** Why a currency has no rate. */
export function unavailableMessage(code: string): string {
  if (code === 'KES') return KES_UNAVAILABLE_MESSAGE;
  return `${code} is not in the ECB daily reference rates or the European Commission monthly rates that this tool uses, so no rate is available for it here.`;
}

export interface UsdRates {
  base: 'USD';
  /** ECB reference date (rates are set once each working day, about 16:00 CET). */
  date: string;
  /** Units of each currency per 1 USD; includes USD: 1. */
  rates: Record<string, number>;
  source: string;
}

export interface MonthlyUsdRates {
  base: 'USD';
  /** Month the rates apply to, YYYY-MM. */
  month: string;
  /** Units of each currency per 1 USD (InforEuro EUR rates crossed through InforEuro's own EUR/USD). */
  rates: Record<string, number>;
  source: string;
}

const CACHE_MS = 60 * 60 * 1000;
let cache: { at: number; value: UsdRates } | null = null;
let monthlyCache: { at: number; value: MonthlyUsdRates } | null = null;
export function _resetFxCacheForTests() { cache = null; monthlyCache = null; }

/** Latest ECB reference rates against USD, or null when Frankfurter does not answer. */
export async function fetchUsdRates(fetchImpl: typeof fetch = fetch, now = Date.now()): Promise<UsdRates | null> {
  if (cache && now - cache.at < CACHE_MS) return cache.value;
  try {
    const r = await fetchImpl(`${FRANKFURTER_LATEST_URL}?base=USD`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
      next: { revalidate: 3600 },
    } as RequestInit);
    if (!r.ok) return null;
    const j = await r.json();
    const rates = j?.rates;
    if (!rates || typeof rates !== 'object' || typeof j?.date !== 'string') return null;
    const clean: Record<string, number> = { USD: 1 };
    for (const [k, v] of Object.entries(rates)) if (/^[A-Z]{3}$/.test(k) && typeof v === 'number' && Number.isFinite(v) && v > 0) clean[k] = v;
    if (Object.keys(clean).length < 2) return null;
    const value: UsdRates = { base: 'USD', date: j.date, rates: clean, source: ECB_FX_SOURCE };
    cache = { at: now, value };
    return value;
  } catch {
    return null;
  }
}

async function inforEuroMonth(year: number, month: number, fetchImpl: typeof fetch): Promise<Record<string, number> | null> {
  try {
    const r = await fetchImpl(`${INFOREURO_URL}?lang=EN&year=${year}&month=${month}`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
      next: { revalidate: 6 * 3600 },
    } as RequestInit);
    if (!r.ok) return null; // e.g. 500 "No rates published for period"
    const j = await r.json();
    if (!Array.isArray(j)) return null;
    const perEur: Record<string, number> = {};
    for (const row of j) {
      const code = row?.isoA3Code, v = row?.value;
      // One row per country: the euro and the dollar repeat; the first one wins.
      if (typeof code === 'string' && /^[A-Z]{3}$/.test(code) && typeof v === 'number' && Number.isFinite(v) && v > 0 && !(code in perEur)) perEur[code] = v;
    }
    return perEur.USD && Object.keys(perEur).length > 2 ? perEur : null;
  } catch {
    return null;
  }
}

/**
 * InforEuro monthly rates against USD for the current month (UTC), or the
 * previous month while the current one is not yet published. Null when the
 * service does not answer.
 */
export async function fetchMonthlyUsdRates(fetchImpl: typeof fetch = fetch, now = Date.now()): Promise<MonthlyUsdRates | null> {
  if (monthlyCache && now - monthlyCache.at < CACHE_MS * 6) return monthlyCache.value;
  const d = new Date(now);
  const tries: [number, number][] = [[d.getUTCFullYear(), d.getUTCMonth() + 1]];
  tries.push(tries[0][1] === 1 ? [tries[0][0] - 1, 12] : [tries[0][0], tries[0][1] - 1]);
  for (const [y, m] of tries) {
    const perEur = await inforEuroMonth(y, m, fetchImpl);
    if (!perEur) continue;
    const usdPerEur = perEur.USD;
    const rates: Record<string, number> = {};
    for (const [k, v] of Object.entries(perEur)) rates[k] = k === 'USD' ? 1 : +(v / usdPerEur).toPrecision(8);
    const value: MonthlyUsdRates = { base: 'USD', month: `${y}-${String(m).padStart(2, '0')}`, rates, source: INFOREURO_SOURCE };
    monthlyCache = { at: now, value };
    return value;
  }
  return null;
}

export type Conversion =
  | { available: true; amount: number; from: string; to: string; converted: number; rate: number; date: string; basis: 'daily' | 'monthly' | 'identity'; source: string }
  | { available: false; amount: number; from: string; to: string; converted: null; rate: null; reason: 'unsupported-currency' | 'provider-unreachable'; message: string };

/**
 * Converts via USD cross rates: ECB daily when both currencies are ECB
 * currencies, otherwise the InforEuro monthly rates (KES and ~120 others).
 */
export async function convertAmount(amount: number, from: string, to: string, fetchImpl: typeof fetch = fetch): Promise<Conversion> {
  const F = from.toUpperCase(), T = to.toUpperCase();
  if (F === T) return { available: true, amount, from: F, to: T, converted: amount, rate: 1, date: new Date().toISOString().slice(0, 10), basis: 'identity', source: 'identity' };
  const daily = await fetchUsdRates(fetchImpl);
  if (daily && daily.rates[F] !== undefined && daily.rates[T] !== undefined) {
    const rate = daily.rates[T] / daily.rates[F];
    return { available: true, amount, from: F, to: T, converted: +(amount * rate).toFixed(4), rate: +rate.toFixed(6), date: daily.date, basis: 'daily', source: daily.source };
  }
  const monthly = await fetchMonthlyUsdRates(fetchImpl);
  if (monthly && monthly.rates[F] !== undefined && monthly.rates[T] !== undefined) {
    const rate = monthly.rates[T] / monthly.rates[F];
    return { available: true, amount, from: F, to: T, converted: +(amount * rate).toFixed(4), rate: +rate.toFixed(6), date: monthly.month, basis: 'monthly', source: monthly.source };
  }
  if (!daily && !monthly) return { available: false, amount, from: F, to: T, converted: null, rate: null, reason: 'provider-unreachable', message: 'Exchange rates are unavailable right now (neither the ECB nor the European Commission rate service answered). Please try again later.' };
  if (!monthly) {
    // Daily answered but lacks one of the codes, and the monthly service is down.
    const msg = [F, T].includes('KES') ? KES_UNAVAILABLE_MESSAGE : `A rate for ${[F, T].find((c) => daily?.rates[c] === undefined)} needs the European Commission monthly rates, which did not answer. Please try again later.`;
    return { available: false, amount, from: F, to: T, converted: null, rate: null, reason: 'provider-unreachable', message: msg };
  }
  const missing = [F, T].find((c) => monthly.rates[c] === undefined) as string;
  return { available: false, amount, from: F, to: T, converted: null, rate: null, reason: 'unsupported-currency', message: unavailableMessage(missing) };
}
