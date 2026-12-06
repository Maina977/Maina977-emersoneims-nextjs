// Financial engineering module — real algorithms, no mocks.
// All formulas: standard corporate finance + Kenya-specific tariff data.
// Sources cited inline with each function for the data-provenance policy.

// ---------------------------------------------------------------------------
// 1. NPV — Net Present Value
//    NPV = Σ (CFt / (1+r)^t)  for t=0..N
//    Source: Brealey/Myers "Principles of Corporate Finance", Ch 5
// ---------------------------------------------------------------------------
function npv(discountRate, cashFlows) {
  if (!Array.isArray(cashFlows) || cashFlows.length === 0) {
    throw new Error('cashFlows must be a non-empty array (year 0 = -investment)');
  }
  let total = 0;
  for (let t = 0; t < cashFlows.length; t++) {
    total += cashFlows[t] / Math.pow(1 + discountRate, t);
  }
  return total;
}

// ---------------------------------------------------------------------------
// 2. IRR — Internal Rate of Return (Newton–Raphson, then bisection fallback)
//    Solves: NPV(r) = 0
// ---------------------------------------------------------------------------
function irr(cashFlows, guess = 0.1) {
  const MAX_ITER = 100;
  const TOL = 1e-7;
  // Newton–Raphson
  let r = guess;
  for (let i = 0; i < MAX_ITER; i++) {
    let f = 0, fPrime = 0;
    for (let t = 0; t < cashFlows.length; t++) {
      const denom = Math.pow(1 + r, t);
      f += cashFlows[t] / denom;
      if (t > 0) fPrime -= (t * cashFlows[t]) / Math.pow(1 + r, t + 1);
    }
    if (Math.abs(f) < TOL) return r;
    if (fPrime === 0) break;
    const next = r - f / fPrime;
    if (Math.abs(next - r) < TOL) return next;
    r = next;
    if (r <= -0.999) r = -0.999; // keep in domain
  }
  // Bisection fallback in [-0.99, 10]
  let lo = -0.99, hi = 10;
  const fAt = (x) => cashFlows.reduce((s, c, t) => s + c / Math.pow(1 + x, t), 0);
  let fLo = fAt(lo), fHi = fAt(hi);
  if (fLo * fHi > 0) return null; // no sign change → no real IRR in range
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    const fMid = fAt(mid);
    if (Math.abs(fMid) < TOL) return mid;
    if (fMid * fLo < 0) { hi = mid; fHi = fMid; } else { lo = mid; fLo = fMid; }
  }
  return (lo + hi) / 2;
}

// ---------------------------------------------------------------------------
// 3. Loan amortization — flat-rate annuity (PMT formula)
//    PMT = P * r(1+r)^n / ((1+r)^n - 1)
// ---------------------------------------------------------------------------
function amortize(principal, annualRate, years, paymentsPerYear = 12) {
  const n = years * paymentsPerYear;
  const r = annualRate / paymentsPerYear;
  const pmt = r === 0 ? principal / n
                      : principal * (r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  const schedule = [];
  let balance = principal;
  let totalInterest = 0;
  for (let i = 1; i <= n; i++) {
    const interest = balance * r;
    const principalPaid = pmt - interest;
    balance -= principalPaid;
    totalInterest += interest;
    schedule.push({
      period: i,
      payment: round2(pmt),
      interest: round2(interest),
      principal: round2(principalPaid),
      balance: round2(Math.max(0, balance))
    });
  }
  return {
    payment: round2(pmt),
    totalPaid: round2(pmt * n),
    totalInterest: round2(totalInterest),
    schedule
  };
}

// ---------------------------------------------------------------------------
// 4. Inflation-adjusted projection
//    Real = Nominal / (1+inflation)^t
// ---------------------------------------------------------------------------
function inflateSeries(baseAmount, inflationRate, years) {
  const out = [];
  for (let t = 0; t < years; t++) {
    out.push({
      year: t + 1,
      nominal: round2(baseAmount * Math.pow(1 + inflationRate, t)),
      real: round2(baseAmount) // base year purchasing power
    });
  }
  return out;
}

// ---------------------------------------------------------------------------
// 5. KPLC tariff schedule — Kenya electricity rates (KES/kWh)
//    Review 2026-12-06: the 2023 Schedule of Tariffs (in force 1 Apr 2023,
//    Gazette Notice 3899 of 2023) still applies: KPLC's 2026-29 application
//    was withdrawn on 3 Jun 2026 and EPRA's notice of 20 Nov 2026 still uses
//    the 2023 schedule. Every figure below is dated and every one can be
//    overridden by the caller (the user's own bill governs).
// ---------------------------------------------------------------------------
// The figures live in lib/solar-genius/kplc-tariff-2023.json so the
// maintenance hub's tariff table shows the same dated, sourced values.
// Energy charges: as reported by The Star (25 Mar 2023), not verified against
// the gazette text. Pass-throughs: EPRA notice of 20 Nov 2026 (as reported,
// https://www.kenyans.co.ke/news/129599), no inflation adjustment in it.
// VAT base: Kenya Power's bill guide, https://kplc.co.ke/knowyourbill.
// The sizing calculator, ROI tool and proposals default to KES 25/kWh
// (lib/solar/sizing.ts DEFAULT_TARIFF_KES_PER_KWH), below this estimate on
// purpose, so savings are not overstated when the client gives no bill.
const KPLC_TARIFF_DATA = require('../kplc-tariff-2023.json');
const withOpenTop = (bands) => Object.fromEntries(Object.entries(bands).map(([k, b]) => [k, { ...b, upTo: b.upTo == null ? Infinity : b.upTo }]));
const KPLC_TARIFFS_2026 = {
  ...KPLC_TARIFF_DATA,
  domestic: withOpenTop(KPLC_TARIFF_DATA.domestic),
  smallCommercial: withOpenTop(KPLC_TARIFF_DATA.smallCommercial),
};

/**
 * Indicative monthly bill.
 * @param kWh       3-month moving average consumption, kWh/month (sets the band) and the units billed
 * @param category  'domestic' | 'smallCommercial' (DC1/DC2/DC3 and SC/SC1-3 accepted)
 * @param overrides any of: energyKES (for the band), fuelEnergyCharge, foreignExchange, wraLevy,
 *                  inflationAdjustment, epraLevy, repLevyPct, vatPct (all from the user's own bill)
 * VAT base (Kenya Power bill guide, https://kplc.co.ke/knowyourbill): 16 % on the energy charge,
 * the fuel cost charge and the forex adjustment; the inflation adjustment, when there is one, is
 * treated like the forex adjustment (check your bill). No VAT on the REP, EPRA or WRA levies.
 * Hand check (tests/regression/solar-genius-review-fixes-2026-12-06.test.ts): domestic 200 kWh → DC3:
 *   energy 200 × 20.97 = 4,194.00; fuel 200 × 3.54 = 708.00; forex 200 × 1.0031 = 200.62;
 *   VAT 16 % × 5,102.62 = 816.42; REP 5 % × 4,194 = 209.70; WRA 200 × 0.013606 = 2.72;
 *   EPRA 200 × 0.03 = 6.00; total 5,102.62 + 816.42 + 209.70 + 2.72 + 6.00 = 6,137.46 (30.69/kWh).
 */
function kplcMonthlyBill(kWh, category = 'domestic', overrides = {}) {
  // 2026-10-25 audit: kWh -50 and "abc" returned bills; "Domestic lifeline"
  // billed 250 kWh at the lifeline rate; an unknown category became DC2.
  const bad = (msg) => Object.assign(new Error(msg), { statusCode: 400 });
  if (!(typeof kWh === 'number' && Number.isFinite(kWh) && kWh > 0 && kWh <= 1_000_000)) throw bad('kWh must be a positive number of units per month');
  const c = String(category || 'domestic');
  const group = /^(domestic|DC\d?)$/i.test(c) ? 'domestic' : /^(smallCommercial|SC\d?)$/i.test(c) ? 'smallCommercial' : null;
  if (!group) throw bad(`Unknown tariff category "${category}". Use domestic (DC1-DC3) or smallCommercial (SC1-SC3)`);
  const bands = KPLC_TARIFFS_2026[group];
  // The band follows consumption: the customer does not choose it.
  const bandKey = Object.keys(bands).find((k) => kWh <= bands[k].upTo);
  const band = bands[bandKey];
  const o = overrides || {};
  const pick = (k, dflt, max) => {
    if (o[k] == null || o[k] === '') return { v: dflt, entered: false };
    const v = Number(o[k]);
    if (!(Number.isFinite(v) && v >= 0 && v <= max)) throw bad(`${k} must be a number from 0 to ${max}`);
    return { v, entered: true };
  };
  const L = KPLC_TARIFFS_2026.levies;
  const f = {
    energyKES: pick('energyKES', band.energyKES, 200),
    fuelEnergyCharge: pick('fuelEnergyCharge', L.fuelEnergyCharge, 100),
    foreignExchange: pick('foreignExchange', L.foreignExchange, 100),
    wraLevy: pick('wraLevy', L.wraLevy, 10),
    inflationAdjustment: pick('inflationAdjustment', L.inflationAdjustment, 100),
    epraLevy: pick('epraLevy', L.epraLevy, 10),
    repLevyPct: pick('repLevyPct', L.repLevyPct, 100),
    vatPct: pick('vatPct', L.vat * 100, 100),
  };
  const energy = kWh * f.energyKES.v;
  // Charges that carry VAT: energy, fuel cost, forex, inflation adjustment.
  const passThroughs = kWh * (f.fuelEnergyCharge.v + f.foreignExchange.v + f.inflationAdjustment.v);
  const vatBase = energy + band.fixedKES + passThroughs;
  const vat = vatBase * f.vatPct.v / 100;
  // Levies with no VAT: REP (% of energy), WRA and EPRA (per kWh).
  const repLevy = energy * f.repLevyPct.v / 100;
  const wraLevy = kWh * f.wraLevy.v;
  const epraLevy = kWh * f.epraLevy.v;
  const levies = repLevy + wraLevy + epraLevy;
  const total = vatBase + vat + levies;
  const basisOf = (k) => (k === 'energyKES' ? KPLC_TARIFFS_2026.energyRatesBasis : k === 'vatPct' ? KPLC_TARIFFS_2026.vatBasis : k === 'inflationAdjustment' ? 'Treated like the forex adjustment (VAT applies); none in EPRA\'s 20 Nov 2026 notice. Check your bill.' : KPLC_TARIFFS_2026.leviesBasis);
  const ratesUsed = Object.fromEntries(Object.entries(f).map(([k, x]) => [k, { value: x.v, basis: x.entered ? 'entered by you' : basisOf(k) }]));
  return {
    category: group,
    band: bandKey,
    bandName: band.name,
    bandRule: KPLC_TARIFFS_2026.bandRule,
    kWh,
    energyCharge: round2(energy),
    fixedCharge: band.fixedKES,
    fuelForexInflationCharges: round2(passThroughs),
    vatBase: round2(vatBase),
    vat: round2(vat),
    vatBasis: KPLC_TARIFFS_2026.vatBasis,
    levies: round2(levies),
    leviesBreakdown: { rep: round2(repLevy), wra: round2(wraLevy), epra: round2(epraLevy), vatApplies: false },
    total: round2(total),
    totalLabel: 'indicative; check your latest KPLC bill',
    effectiveKESperKWh: round2(total / kWh),
    ratesUsed,
    schedule: KPLC_TARIFFS_2026.schedule,
    note: KPLC_TARIFFS_2026.calculatorDefaultNote,
    source: KPLC_TARIFFS_2026.source,
    sourceCheckedOn: KPLC_TARIFFS_2026.sourceCheckedOn,
  };
}

// ---------------------------------------------------------------------------
// 6. Multi-currency conversion (same sources as lib/data-sources/fx.ts)
//    Daily: ECB euro reference rates via Frankfurter (https://frankfurter.dev),
//    free, no key.
//    Monthly, for currencies the ECB does not quote (KES and ~120 others): the
//    European Commission InforEuro accounting rates, © European Union,
//    CC BY 4.0 (commission.europa.eu/legal-notice_en: "reuse is allowed,
//    provided appropriate credit is given and changes are indicated"); we
//    state the credit and that USD cross rates are computed by EmersonEIMS.
//    2026-11-29: the open.er-api.com fallback was removed (visible-link
//    condition, no redistribution; FREE-DATA-SOURCES-2026-11-29.md §6 item 3).
//    Why InforEuro and not a daily KES feed: see lib/data-sources/fx.ts.
// ---------------------------------------------------------------------------
const FRANKFURTER_LATEST_URL = 'https://api.frankfurter.dev/v1/latest';
const INFOREURO_URL = 'https://ec.europa.eu/budg/inforeuro/api/public/monthly-rates';
const CBK_RATES_PAGE = 'https://www.centralbank.go.ke/rates/forex-exchange-rates/';
const ECB_PROVENANCE = { source: 'ECB euro foreign exchange reference rates via Frankfurter', url: 'https://frankfurter.dev', license: 'ECB reference rates, free reuse; no key' };
const INFOREURO_PROVENANCE = { source: 'European Commission InforEuro monthly accounting rates (© European Union, CC BY 4.0); USD cross rates computed by EmersonEIMS', url: 'https://commission.europa.eu/funding-tenders/procedures-guidelines-tenders/information-contractors-and-beneficiaries/exchange-rate-inforeuro_en', license: 'CC BY 4.0' };
const KES_UNAVAILABLE_MESSAGE =
  'Kenya shilling (KES) rates are unavailable right now: the European Commission InforEuro rate service did not answer. ' +
  `Try again later, or take the day's Central Bank of Kenya indicative rate from ${CBK_RATES_PAGE}.`;
function unavailableMessage(code) {
  if (code === 'KES') return KES_UNAVAILABLE_MESSAGE;
  return `${code} is not in the ECB daily reference rates or the European Commission monthly rates that this tool uses, so no rate is available for it here.`;
}
async function fetchWithTimeout(url, opts = {}, timeoutMs = 6000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try { return await fetch(url, { ...opts, signal: ctrl.signal }); }
  finally { clearTimeout(t); }
}

const FX_CACHE_MS = 60 * 60 * 1000;
let dailyCache = null;   // { at, date, rates }
let monthlyCache = null; // { at, month, rates }
function _resetFxCacheForTests() { dailyCache = null; monthlyCache = null; }

async function ecbDailyUsd() {
  if (dailyCache && Date.now() - dailyCache.at < FX_CACHE_MS) return dailyCache;
  try {
    const r = await fetchWithTimeout(`${FRANKFURTER_LATEST_URL}?base=USD`, { headers: { Accept: 'application/json' } }, 6000);
    if (!r.ok) return null;
    const j = await r.json();
    if (!j || !j.rates || typeof j.rates !== 'object' || typeof j.date !== 'string') return null;
    dailyCache = { at: Date.now(), date: j.date, rates: { ...j.rates, USD: 1 } };
    return dailyCache;
  } catch (_) { return null; }
}

async function inforEuroMonthlyUsd() {
  if (monthlyCache && Date.now() - monthlyCache.at < FX_CACHE_MS * 6) return monthlyCache;
  const d = new Date();
  const y = d.getUTCFullYear(), m = d.getUTCMonth() + 1;
  for (const [yy, mm] of [[y, m], m === 1 ? [y - 1, 12] : [y, m - 1]]) {
    try {
      const r = await fetchWithTimeout(`${INFOREURO_URL}?lang=EN&year=${yy}&month=${mm}`, { headers: { Accept: 'application/json' } }, 6000);
      if (!r.ok) continue; // not yet published for this month
      const j = await r.json();
      if (!Array.isArray(j)) continue;
      const perEur = {};
      for (const row of j) {
        const c = row && row.isoA3Code, v = row && row.value;
        if (typeof c === 'string' && /^[A-Z]{3}$/.test(c) && typeof v === 'number' && Number.isFinite(v) && v > 0 && !(c in perEur)) perEur[c] = v;
      }
      if (!perEur.USD) continue;
      const rates = {};
      for (const [c, v] of Object.entries(perEur)) rates[c] = c === 'USD' ? 1 : v / perEur.USD;
      monthlyCache = { at: Date.now(), month: `${yy}-${String(mm).padStart(2, '0')}`, rates };
      return monthlyCache;
    } catch (_) { /* try the previous month */ }
  }
  return null;
}

async function convertCurrency(amount, from, to) {
  if (from === to) return { available: true, amount, from, to, rate: 1, source: 'identity' };
  const retrieved_at = new Date().toISOString();
  const daily = await ecbDailyUsd();
  if (daily && typeof daily.rates[from] === 'number' && typeof daily.rates[to] === 'number') {
    const rate = daily.rates[to] / daily.rates[from];
    return { available: true, amount: amount * rate, rate, from, to, date: daily.date, basis: 'daily', provenance: { ...ECB_PROVENANCE, retrieved_at } };
  }
  const monthly = await inforEuroMonthlyUsd();
  if (monthly && typeof monthly.rates[from] === 'number' && typeof monthly.rates[to] === 'number') {
    const rate = monthly.rates[to] / monthly.rates[from];
    return { available: true, amount: amount * rate, rate, from, to, date: monthly.month, basis: 'monthly', provenance: { ...INFOREURO_PROVENANCE, retrieved_at } };
  }
  if (!daily && !monthly) {
    const err = new Error('Exchange rates are unavailable right now (neither the ECB nor the European Commission rate service answered). Please try again later.');
    err.statusCode = 503;
    throw err;
  }
  // One source answered without the code, or the monthly one is down: say so, never a guessed rate.
  const message = !monthly
    ? ([from, to].includes('KES') ? KES_UNAVAILABLE_MESSAGE : 'The European Commission monthly rates, needed for this currency, did not answer. Please try again later.')
    : unavailableMessage([from, to].find((c) => typeof monthly.rates[c] !== 'number'));
  return { available: false, amount: null, rate: null, from, to, date: null, message, provenance: { ...(monthly ? INFOREURO_PROVENANCE : ECB_PROVENANCE), retrieved_at } };
}

// ---------------------------------------------------------------------------
// 7. Profit margin / quote pricing
// ---------------------------------------------------------------------------
function profitMargin({ cost, sellingPrice }) {
  if (!cost || !sellingPrice) throw new Error('cost and sellingPrice are required');
  const profit = sellingPrice - cost;
  const marginPct = (profit / sellingPrice) * 100;
  const markupPct = (profit / cost) * 100;
  return {
    cost: round2(cost),
    sellingPrice: round2(sellingPrice),
    profit: round2(profit),
    marginPct: round2(marginPct),     // profit / sellingPrice
    markupPct: round2(markupPct),     // profit / cost
    breakEvenSellingPrice: round2(cost)
  };
}

// ---------------------------------------------------------------------------
// 8. Loan vs cash comparison
// ---------------------------------------------------------------------------
function loanVsCash({ systemCost, annualSavings, years, loanRate, downPaymentPct = 0.2, discountRate = 0.10 }) {
  // Cash scenario: pay everything upfront
  const cashFlowsCash = [-systemCost, ...Array(years).fill(annualSavings)];
  const cashNPV = npv(discountRate, cashFlowsCash);
  const cashIRR = irr(cashFlowsCash);

  // Loan scenario: down-payment now, monthly payments
  const downPayment = systemCost * downPaymentPct;
  const principal = systemCost - downPayment;
  const loan = amortize(principal, loanRate, years, 12);
  const annualLoanCost = loan.payment * 12;
  const cashFlowsLoan = [-downPayment];
  for (let y = 1; y <= years; y++) {
    cashFlowsLoan.push(annualSavings - annualLoanCost);
  }
  const loanNPV = npv(discountRate, cashFlowsLoan);
  const loanIRR = irr(cashFlowsLoan);

  return {
    cash: {
      upfront: round2(systemCost),
      annualNet: round2(annualSavings),
      totalSavings: round2(annualSavings * years - systemCost),
      npv: round2(cashNPV),
      irr: cashIRR != null ? round4(cashIRR) : null
    },
    loan: {
      downPayment: round2(downPayment),
      monthlyPayment: round2(loan.payment),
      totalLoanPaid: round2(loan.totalPaid),
      totalInterest: round2(loan.totalInterest),
      annualNet: round2(annualSavings - annualLoanCost),
      totalSavings: round2((annualSavings - annualLoanCost) * years - downPayment),
      npv: round2(loanNPV),
      irr: loanIRR != null ? round4(loanIRR) : null
    },
    recommendation: cashNPV >= loanNPV ? 'cash' : 'loan',
    delta: round2(cashNPV - loanNPV)
  };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function round2(x) { return Math.round(x * 100) / 100; }
function round4(x) { return Math.round(x * 10000) / 10000; }

module.exports = {
  npv, irr, amortize, inflateSeries,
  kplcMonthlyBill, KPLC_TARIFFS_2026,
  convertCurrency, profitMargin, loanVsCash, KES_UNAVAILABLE_MESSAGE, _resetFxCacheForTests
};
