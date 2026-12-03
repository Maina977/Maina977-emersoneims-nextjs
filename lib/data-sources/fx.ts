/**
 * Foreign-exchange rates: ECB euro reference rates served by Frankfurter
 * (api.frankfurter.dev, no key, free; the same provider Solar Genius already
 * uses in lib/solar-genius/server/financial.js).
 *
 * 2026-11-29 (FREE-DATA-SOURCES-2026-11-29.md §6 items 1 and 3):
 * - exchangerate.host was dropped: its free tier is "Non-Commercial Use" and
 *   needs an access key, so the keyless call failed ("FX provider
 *   unreachable") and a free key would have breached its terms.
 * - open.er-api.com was dropped: it requires a visible "Rates By Exchange Rate
 *   API" link wherever its rates appear and forbids redistribution.
 *
 * Kenya shilling: KES is not an ECB reference currency, so Frankfurter has no
 * KES rate. The Central Bank of Kenya publishes daily indicative rates on its
 * website (centralbank.go.ke/rates/forex-exchange-rates/), but (checked
 * 29 Nov 2026) it offers no documented public data feed: the page's table is
 * filled by an internal WordPress request, its downloadable
 * uploads/fx_rates/historical_data.csv was last modified 4 Jan 2024, and the
 * site states "© Central Bank of Kenya. All rights reserved" with no reuse
 * licence. The tool therefore reports KES as unavailable with the reason and
 * a link to the CBK page, never a stale or guessed rate.
 *
 * Failures return null; nothing is invented.
 */

export const FRANKFURTER_LATEST_URL = 'https://api.frankfurter.dev/v1/latest';
export const ECB_FX_SOURCE = 'ECB euro foreign exchange reference rates via Frankfurter';
export const CBK_RATES_PAGE = 'https://www.centralbank.go.ke/rates/forex-exchange-rates/';

export const KES_UNAVAILABLE_MESSAGE =
  'Kenya shilling (KES) rates are not available here. KES is not one of the European Central Bank reference currencies that this tool uses, ' +
  'and the Central Bank of Kenya publishes its daily indicative rates only on its website, with no public data feed or reuse licence, so the tool does not copy them. ' +
  `Take the day's CBK indicative rate from ${CBK_RATES_PAGE} and convert the amount with it.`;

/** Why a currency has no rate. KES gets the CBK explanation. */
export function unavailableMessage(code: string): string {
  if (code === 'KES') return KES_UNAVAILABLE_MESSAGE;
  return `${code} is not one of the European Central Bank reference currencies, so no rate is available for it here.`;
}

export interface UsdRates {
  base: 'USD';
  /** ECB reference date (rates are set once each working day, about 16:00 CET). */
  date: string;
  /** Units of each currency per 1 USD; includes USD: 1. */
  rates: Record<string, number>;
  source: string;
}

const CACHE_MS = 60 * 60 * 1000;
let cache: { at: number; value: UsdRates } | null = null;
export function _resetFxCacheForTests() { cache = null; }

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

export type Conversion =
  | { available: true; amount: number; from: string; to: string; converted: number; rate: number; date: string; source: string }
  | { available: false; amount: number; from: string; to: string; converted: null; rate: null; reason: 'unsupported-currency' | 'provider-unreachable'; message: string };

/** Converts via USD cross rates. KES and other non-ECB codes come back unavailable with the reason. */
export async function convertAmount(amount: number, from: string, to: string, fetchImpl: typeof fetch = fetch): Promise<Conversion> {
  const F = from.toUpperCase(), T = to.toUpperCase();
  if (F === T) return { available: true, amount, from: F, to: T, converted: amount, rate: 1, date: new Date().toISOString().slice(0, 10), source: 'identity' };
  const fx = await fetchUsdRates(fetchImpl);
  if (!fx) return { available: false, amount, from: F, to: T, converted: null, rate: null, reason: 'provider-unreachable', message: 'Exchange rates are unavailable right now (the ECB reference-rate service did not answer). Please try again later.' };
  const missing = [F, T].find((c) => fx.rates[c] === undefined);
  if (missing) return { available: false, amount, from: F, to: T, converted: null, rate: null, reason: 'unsupported-currency', message: unavailableMessage(missing) };
  const rate = fx.rates[T] / fx.rates[F];
  return { available: true, amount, from: F, to: T, converted: +(amount * rate).toFixed(4), rate: +rate.toFixed(6), date: fx.date, source: fx.source };
}
