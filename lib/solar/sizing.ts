/**
 * Solar Genius Pro — sizing core (2026-10-18 tool audit rewrite).
 *
 * Pure, dependency-free and unit-tested (tests/regression/solar-sizing.test.ts).
 * Replaces the old /api/solar/calculate maths, which:
 *   - returned yearly energy in Wh that the screen labelled MWh (1000x too high),
 *   - sized every battery for 1.5 days of the WHOLE load with no DoD/efficiency,
 *     so every payback came out near 14.8 years,
 *   - used one fixed tariff and a hard-coded sun-hours table while the page
 *     claimed "real-time NASA POWER and EPRA tariff".
 *
 * Every assumption is returned in `assumptions` and shown to the customer.
 * Hand-checked against the 2026-10-18 audit cases:
 *   Nairobi home 450 kWh/mo hybrid  -> ~3.9 kWp, ~8.8 kWh battery, ~KES 0.74M, ~6 yr
 *   Mombasa hotel 4,500 kWh/mo grid -> ~23.7 kWp on 20 kW, no battery, ~KES 2.1M, ~2.9 yr
 *   Machakos farm 600 kWh/mo off-grid -> ~6 kWp, ~23 kWh battery, ~KES 37k/mo diesel saved
 */

export type SystemType = 'grid-tied' | 'hybrid' | 'off-grid';
export type RoofType = 'pitched' | 'flat' | 'ground';

export interface SizingInput {
  /** True when the customer gave no tariff and a default is used. */
  tariffAssumed?: boolean;
  monthlyKwh: number;
  /** Yearly-average peak sun hours (kWh/m²/day). */
  pshAnnual: number;
  /** Lowest monthly-average sun hours; used to size off-grid arrays. Defaults to pshAnnual. */
  pshWorstMonth?: number;
  systemType: SystemType;
  roofType?: RoofType;
  /** KES per kWh actually paid (total bill ÷ kWh). */
  tariffKesPerKwh?: number;
  /** Grid-tied: share of consumption that happens while the sun is up (%). */
  daytimeUsePct?: number;
  /** Hybrid: share of daily consumption used after dark, to be stored (%). */
  nightUsePct?: number;
  /** Off-grid: days the battery must carry the load with no sun. */
  autonomyDays?: number;
  /** Largest simultaneous load incl. motor starting, kW. Estimated if absent. */
  peakLoadKw?: number;
  /** Off-grid: diesel price KES/litre for the generator being replaced. */
  dieselKesPerLitre?: number;
  /** Grid CO2 factor (kg/kWh) to use instead of the default margin factor 0.478 (e.g. 0.095 average intensity). */
  gridCo2KgPerKwh?: number;
  /** Battery usable depth of discharge, 0-1 (datasheet). Default BATTERY_DOD. */
  batteryDod?: number;
  /** Battery discharge × inverter efficiency, 0-1 (datasheets). Default DISCHARGE_PATH_EFFICIENCY. */
  dischargePathEfficiency?: number;
}

export interface SizingResult {
  systemType: SystemType;
  pvKwp: number;
  panels: number;
  panelWatt: number;
  inverterKw: number;
  inverterBasis: 'peak-load' | 'estimated-peak' | 'array';
  batteryKwh: number;
  batteryUsableKwh: number;
  annualEnergyKwh: number;
  energyUsedKwh: number;
  annualSavingKes: number;
  monthlySavingKes: number;
  savingBasis: 'grid-tariff' | 'diesel';
  dieselLitresAvoidedPerYear?: number;
  co2AvoidedKgPerYear?: number;
  cost: { lowKes: number; midKes: number; highKes: number };
  paybackYears: number | null;
  /** True when the saving cannot repay the system within the panels' 25-year life. */
  notWorthwhile?: boolean;
  assumptions: string[];
}

// Effective KES per kWh including levies and VAT (a bill divided by the kWh
// on it). One default for the calculator, ROI tool, studio and proposals.
export const DEFAULT_TARIFF_KES_PER_KWH = 25;
export const PANEL_WATT = 550;
export const PERFORMANCE_RATIO = 0.78; // wiring, inverter, temperature and soiling losses
export const BATTERY_DOD = 0.9; // LiFePO4 usable depth of discharge (default; the datasheet governs)
/** Round-trip efficiency (charge then discharge): used for energy shifted through the battery. */
export const BATTERY_EFFICIENCY = 0.95;
/**
 * Discharge-path efficiency (battery discharge × inverter) from stored DC
 * energy to the AC load: used to SIZE the battery. Default 0.90, stated with
 * every result; replace with the battery and inverter datasheet values.
 * (P0 audit 2026-11-13, R7: sizing divided by the 95% ROUND-TRIP figure and
 * left out the inverter, so batteries came out about 5% small, and neither
 * value could be entered.)
 */
export const DISCHARGE_PATH_EFFICIENCY = 0.9;

/**
 * Nominal battery capacity for a usable AC energy: nominal = usable / (DoD × η_discharge).
 * Directive benchmark: 20 kWh AC, 80% DoD, 90% → 27.78 kWh.
 */
export function nominalBatteryKwh(usableAcKwh: number, dod: number, dischargeEfficiency: number): number {
  if (!(usableAcKwh >= 0) || !(dod > 0 && dod <= 1) || !(dischargeEfficiency > 0 && dischargeEfficiency <= 1)) {
    throw new Error('Battery sizing needs usable energy ≥ 0, DoD in (0, 1] and discharge efficiency in (0, 1].');
  }
  return usableAcKwh / (dod * dischargeEfficiency);
}
export const DIESEL_L_PER_KWH = 0.35; // small genset at part load
export const DIESEL_CO2_KG_PER_L = 2.68;
/**
 * Kenya grid CO2 factors (review 2026-12-06; replaces an unsourced 0.213). One
 * policy for every solar tool. Two dated, cited figures, both overridable:
 *
 * 1. CO2 avoided by solar (margin method), the DEFAULT: 0.478 kg/kWh. IFI
 *    Harmonized Grid Emission Factor dataset v2.0 (Jul 2019), Kenya,
 *    intermittent renewables. Solar displaces the marginal generation on the
 *    grid, not the average mix (combined-margin approach of CDM TOOL07), so
 *    the margin figure is the one for "CO2 avoided". The Kenya CDM standardized
 *    baseline ASB0050-2020 (combined margin 0.4087 t/MWh for wind and solar)
 *    expired on 28 Dec 2023 and is not used.
 * 2. Average grid intensity: 0.095 kg/kWh (Ember via Our World in Data, 2025:
 *    95.44 g/kWh). For the footprint of electricity used, not for what solar avoids.
 */
export const GRID_CO2_MARGIN_KG_PER_KWH = 0.478;
export const GRID_CO2_MARGIN_SOURCE = 'IFI Harmonized Grid Emission Factor dataset v2.0 (Jul 2019), Kenya, intermittent renewables: 0.478 kg CO₂/kWh (https://unfccc.int/sites/default/files/resource/Harmonized_Grid_Emission_factor_data_set.pdf). Margin method: solar displaces marginal generation (CDM TOOL07). The Kenya CDM standardized baseline ASB0050-2020 (0.4087 t/MWh for wind and solar) expired on 28 Dec 2023.';
export const GRID_AVG_INTENSITY_KG_PER_KWH = 0.095;
export const GRID_AVG_INTENSITY_SOURCE = 'Ember via Our World in Data, carbon intensity of electricity, Kenya, 2025: 95.44 g CO₂/kWh (https://ourworldindata.org/grapher/carbon-intensity-electricity).';
/** The default "CO2 avoided by solar" factor (margin method). */
export const GRID_CO2_KG_PER_KWH = GRID_CO2_MARGIN_KG_PER_KWH;
export const GRID_CO2_NOTE = 'margin method, IFI harmonized dataset v2.0, Jul 2019; Kenya’s average grid intensity is 0.095 kg/kWh (Ember via OWID, 2025); you can enter either';
/** Diesel pump price (KES/L) when the client gives none: an assumption, shown with every
 *  result, and one value for every solar tool (2026-10-27 audit: 175, 195 and 210 were used).
 *  2026-12-06 truth audit: 175 had no source. Now the EPRA maximum pump price for diesel in
 *  Nairobi, 15 Nov to 14 Dec 2026, KES 227.76/L (market reference row A19), rounded to
 *  the shilling. EPRA revises it on the 14th of each month; clients should enter their own. */
export const DEFAULT_DIESEL_KES_PER_LITRE = 228;
/** LiFePO4 EQUIPMENT price per kWh (KES). Market reference row C4, typical
 *  (17,000 / 22,000 / 30,000 per kWh; market reference, owner-approved
 *  2026-11-29). Was 30,000 ("mid-2026 typical retail 25–32k", no source).
 *  One constant for every tool — the calculator said 48k and the quote checker 36k.
 *  2026-10-25 audit: it was described as "installed" while costKes added the
 *  12% installation factor on top, and the quote checker compared
 *  equipment-only battery lines with it. It is the equipment price; costKes
 *  adds installation once. */
export const BATTERY_KES_PER_KWH = 22_000;
/** Smallest practical string (see sizeSolar). */
export const MIN_PANELS = 4;
/** Grid-tied array-to-inverter ratio. */
export const GRID_DC_AC = 1.15;
const STANDARD_INVERTERS_KW = [1, 1.5, 2, 3, 3.6, 5, 6, 8, 10, 12, 15, 20, 25, 30, 36, 40, 50, 60, 80, 100, 120, 150, 200, 250, 300, 400, 500];

const round1 = (n: number) => Math.round(n * 10) / 10;
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const nextStandardInverter = (kw: number) => STANDARD_INVERTERS_KW.find((s) => s >= kw) ?? Math.ceil(kw / 50) * 50;

/** Typical Kenyan installed prices (KES), stated as a ±15% range; VAT basis per rate in VAT_NOTE below. Every solar tool uses this basis (2026-10-27 audit). */
/**
 * Tiered (marginal) rates: each band's rate applies only to the kW inside it,
 * so a bigger system never costs less (2026-10-27 audit: 10 kWp = KES 1.51M
 * but 11 kWp = KES 1.42M, because the whole system dropped to the lower rate).
 */
function tiered(kw: number, bands: [number, number][]): number {
  let cost = 0, from = 0;
  for (const [upTo, rate] of bands) {
    if (kw <= from) break;
    cost += (Math.min(kw, upTo) - from) * rate;
    from = upTo;
  }
  return cost;
}
// ONE price list for every solar tool (2026-10-30 audit: panels were priced at
// KES 7.5k, 11.8k, 12.5k, 14k and 15k in different tools). KES; VAT basis per
// rate in VAT_NOTE (market listing rows are not ex-VAT). Tiers are marginal: [up to kW, KES per kW].
/** Panel equipment alone, KES per watt (a 550 W panel ≈ KES 11,550). Market
 *  reference row C1, typical (17 / 21 / 30 per W). Was 21.5 (no source). */
export const PANEL_KES_PER_W = 21;
/** PV array installed on the roof: panels, mounting and DC cabling, per kWp. NO market source (mounting and labour not priced). */
export const PV_KES_PER_KWP_BANDS: [number, number][] = [[10, 70_000], [50, 60_000], [Infinity, 52_000]];
/** NO market source (grid-tie string inverters not priced in the reference). */
export const INVERTER_GRID_TIE_BANDS: [number, number][] = [[10, 20_000], [Infinity, 15_000]];
/** Hybrid inverters per kW. Up to 10 kW: market reference row C2 (5 kW unit
 *  65,000 / 114,000 / 125,000), typical 114,000 ÷ 5 kW = 22,800 per kW; was
 *  35,000 (no source). Above 10 kW: NO market source (28,000 unchanged). */
export const INVERTER_HYBRID_BANDS: [number, number][] = [[10, 22_800], [Infinity, 28_000]];
/** Off-grid-only inverters (no grid export) cost less than hybrids (about KES 15-20k/kW). */
export const INVERTER_OFF_GRID_BANDS: [number, number][] = [[10, 20_000], [Infinity, 15_000]];
/** Installation, AC cabling and protection, on top of the equipment. */
export const INSTALLATION_FACTOR = 1.12;
/**
 * PRICE POLICY (management decision 2026-11-13; owner decision 2026-11-29).
 * Customers see only prices backed by an identifiable source, a date, the
 * currency and the VAT status. Since 2026-11-29 the panel, battery and
 * hybrid-inverter (to 10 kW) rates above come from the Kenya market price
 * reference, Nov 2026 (data/pricing/market-reference-2026-11.json rows C1, C4,
 * C2; market reference, owner-approved 2026-11-29), and the grid-tied installed
 * rate per kWp from row C7. The installed-system estimate (costKes) still also
 * uses rates the reference could not price (PV mounting and DC cabling per kWp,
 * grid-tie and off-grid inverters, hybrid inverters above 10 kW, installation
 * factor), so `verified` stays false: no tool shows an installed total built on
 * those. What is sourced is shown per component by marketReferenceLines()
 * (lib/solar/marketLines.ts), with
 * the market label; the rest reads "Request a quotation".
 */
export const PRICE_BASIS: {
  verified: boolean; basis: string; source: string | null; verifiedOn: string | null; currency: 'KES'; vat: string;
  referencedRows: string[]; unsourced: string[];
} = {
  verified: false,
  // Must equal data/pricing/market-reference-2026-11.json (basis, accessDate); a test checks it.
  basis: 'market reference, owner-approved 2026-11-29',
  source: 'Kenya market price reference, Nov 2026 (EmersonEIMS-proposals/MARKET-PRICE-REFERENCE-2026-11-29.md; data/pricing/market-reference-2026-11.json rows C1, C2, C4, C7)',
  verifiedOn: '2026-11-29',
  currency: 'KES',
  vat: 'VAT not settled for solar equipment (Finance Act 2026 sources conflict): marketplace prices taken as VAT-inclusive unless the listing says ex VAT; VAT shown separately on the quotation',
  referencedRows: ['C1', 'C2', 'C4', 'C7'],
  unsourced: ['PV mounting and DC cabling per kWp (PV_KES_PER_KWP_BANDS)', 'grid-tie inverters (INVERTER_GRID_TIE_BANDS)', 'off-grid inverters (INVERTER_OFF_GRID_BANDS)', 'hybrid inverters above 10 kW', 'installation labour (INSTALLATION_FACTOR)'],
};

export function pricesVerified(): boolean {
  return PRICE_BASIS.verified && !!PRICE_BASIS.source && !!PRICE_BASIS.verifiedOn;
}
export const REQUEST_QUOTATION = 'Request a quotation';
export const REQUEST_QUOTATION_NOTE = 'We do not show an installed total yet: ask us for a quotation for your site. Components with a current Kenyan market price are shown separately as an indicative guide. To see payback now, enter a quoted cost and your own tariff; those are your assumptions.';
/** A customer-entered rate as a number, or null when blank or not positive. */
export function customerRate(v: unknown): number | null {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;
  return Number.isFinite(n) && n > 0 ? n : null;
}

/**
 * VAT basis of the solar rates (review S1, 2026-12-03), row by row:
 *  - panels (PANEL_KES_PER_W, C1) and batteries (BATTERY_KES_PER_KWH, C4):
 *    marketplace and retail listing prices, taken as VAT-inclusive where VAT
 *    applies; solar VAT under the Finance Act 2026 is unsettled. No VAT is
 *    ever added on top of them.
 *  - hybrid inverters to 10 kW (C2): the source states no VAT basis for the
 *    typical figure (one listing is ex VAT); no VAT is added on top either.
 *  - every other rate (PV mounting and cabling, grid-tie, off-grid and large
 *    hybrid inverters, installation): EmersonEIMS estimates before VAT.
 * Was: "every price in the solar tools is BEFORE VAT" (git show a079b614:lib/solar/sizing.ts).
 */
export const VAT_NOTE = 'VAT basis: panel and battery prices are Kenyan market listing prices (VAT-inclusive where VAT applies; solar VAT under the Finance Act 2026 is unsettled); the hybrid-inverter market figure states no VAT basis; other rates are our estimates before VAT. Your quotation shows VAT separately.';
/** Rates that come from market listings: VAT must never be added on top of them. */
export const MARKET_RATES_NO_VAT_ON_TOP = ['panels (C1)', 'batteries (C4)', 'hybrid inverters to 10 kW (C2)'] as const;
export function tieredKes(kw: number, bands: [number, number][]): number { return tiered(kw, bands); }
export function inverterBands(type: SystemType): [number, number][] {
  return type === 'grid-tied' ? INVERTER_GRID_TIE_BANDS : type === 'off-grid' ? INVERTER_OFF_GRID_BANDS : INVERTER_HYBRID_BANDS;
}
function costKes(pvKwp: number, inverterKw: number, batteryKwh: number, type: SystemType): number {
  const pv = tiered(pvKwp, PV_KES_PER_KWP_BANDS);
  const inv = tiered(inverterKw, inverterBands(type));
  const equipment = pv + inv + batteryKwh * BATTERY_KES_PER_KWH;
  return equipment * INSTALLATION_FACTOR;
}

/** Same price basis as sizeSolar, for tools that size the system themselves (e.g. the design studio). */
export function estimateInstalledCost(pvKwp: number, inverterKw: number, batteryKwh: number, type: SystemType) {
  const mid = costKes(pvKwp, inverterKw, batteryKwh, type);
  return {
    lowKes: Math.round((mid * 0.85) / 1000) * 1000,
    midKes: Math.round(mid / 1000) * 1000,
    highKes: Math.round((mid * 1.15) / 1000) * 1000,
  };
}

/**
 * Energy used on site and the bill saving for a given array, the ONE rule for
 * every tool (2026-10-30 audit: the design studio valued 90% of any array at
 * KES 25 whatever the consumption). Grid-tied: daytime use met at about 75%.
 * Hybrid: daytime use direct, the battery moves surplus to the evening up to
 * its usable capacity, at most 90% overall.
 */
export function gridSaving(o: {
  type: 'grid-tied' | 'hybrid'; annualEnergyKwh: number; annualConsumptionKwh: number;
  daytimeUsePct?: number; nightUsePct?: number; batteryKwh?: number; tariffKesPerKwh?: number;
}): { energyUsedKwh: number; annualSavingKes: number; dayShare: number } {
  const tariff = clamp(o.tariffKesPerKwh ?? DEFAULT_TARIFF_KES_PER_KWH, 1, 200);
  if (o.type === 'grid-tied') {
    const day = clamp(o.daytimeUsePct ?? 50, 0, 100) / 100;
    const used = Math.min(o.annualEnergyKwh, o.annualConsumptionKwh * day) * 0.75;
    return { energyUsedKwh: used, annualSavingKes: used * tariff, dayShare: day };
  }
  const night = clamp(o.nightUsePct ?? 50, 0, 100) / 100;
  const day = clamp(o.daytimeUsePct ?? (1 - night) * 100, 0, 100) / 100;
  const direct = Math.min(o.annualEnergyKwh, o.annualConsumptionKwh * day) * 0.75;
  const stored = Math.max(0, Math.min(
    (o.annualEnergyKwh - direct) * BATTERY_EFFICIENCY,
    o.annualConsumptionKwh - direct,
    (o.batteryKwh ?? 0) * BATTERY_DOD * 365,
  ));
  const used = Math.min(direct + stored, Math.min(o.annualEnergyKwh, o.annualConsumptionKwh) * 0.9);
  return { energyUsedKwh: used, annualSavingKes: used * tariff, dayShare: day };
}

export function sizeSolar(input: SizingInput): SizingResult {
  const monthlyKwh = Number(input.monthlyKwh);
  if (!Number.isFinite(monthlyKwh) || monthlyKwh <= 0) throw new Error('monthlyKwh must be a positive number');
  const psh = Number(input.pshAnnual);
  if (!Number.isFinite(psh) || psh <= 0 || psh > 9) throw new Error('pshAnnual must be between 0 and 9 kWh/m²/day');
  const pshWorst = input.pshWorstMonth && input.pshWorstMonth > 0 ? Math.min(input.pshWorstMonth, psh) : psh;

  const type = input.systemType;
  const roof = input.roofType ?? 'pitched';
  const roofFactor = roof === 'flat' ? 0.95 : roof === 'ground' ? 1.03 : 1.0;
  const tariff = clamp(input.tariffKesPerKwh ?? DEFAULT_TARIFF_KES_PER_KWH, 1, 200);
  const dailyKwh = monthlyKwh / 30;
  const annualConsumption = dailyKwh * 365;
  const assumptions: string[] = [];

  // ── Array ───────────────────────────────────────────────────────────────
  // Off-grid has no grid to fall back on, so it is sized on the cloudiest
  // month and carries the battery's losses on the share it stores.
  const sizingPsh = type === 'off-grid' ? pshWorst : psh;
  const lossFactor = type === 'off-grid' ? 0.9 : 1;
  // Grid-tied without a battery or net metering only saves what is used while
  // the sun is up, so it is sized on that share (2026-10-19 re-audit: sized on
  // 100%, ~60% of the output earned nothing and payback looked twice as long).
  const dayShare = clamp(input.daytimeUsePct ?? 50, 0, 100) / 100;
  const targetDailyKwh = type === 'grid-tied' ? dailyKwh * dayShare : dailyKwh;
  const rawKwp = targetDailyKwh / (sizingPsh * PERFORMANCE_RATIO * roofFactor * lossFactor);
  // 3% tolerance: 4.005 panels is four panels, not five. At least MIN_PANELS:
  // a string of 2-3 panels (~80-125 V) is below the MPPT start voltage of
  // most inverters sold in Kenya (2026-10-25 audit: 150 kWh/month got 2 panels).
  const neededPanels = Math.ceil((rawKwp * 1000) / PANEL_WATT - 0.03);
  const panels = Math.max(MIN_PANELS, neededPanels);
  // Two decimals: 4.95 kWp rounded to 5 added 1% of energy nobody installed.
  const pvKwp = Math.round((panels * PANEL_WATT) / 10) / 100;
  assumptions.push(`${PANEL_WATT} W panels; ${Math.round(PERFORMANCE_RATIO * 100)}% performance ratio (wiring, inverter, heat and dust losses).`);
  if (neededPanels < MIN_PANELS) assumptions.push(`Your use needs fewer than ${MIN_PANELS} panels, but ${MIN_PANELS} is the smallest string that reaches a typical inverter's MPPT voltage, so the array is rounded up.`);
  if (type === 'grid-tied') {
    assumptions.push(`Grid-tied array sized to cover the ${Math.round(dayShare * 100)}% of your use that happens in daylight; the grid supplies the rest.`);
    // 2026-10-30 audit: nothing told buyers this (anti-islanding, IEC 62116).
    assumptions.push('NO BACKUP: a grid-tied system without a battery switches off during KPLC power cuts (anti-islanding protection), even in full sun. Choose hybrid for backup.');
  }
  if (type === 'off-grid') assumptions.push(`Off-grid array sized on the cloudiest month (${pshWorst.toFixed(2)} sun-hours), not the yearly average.`);

  // ── Battery ─────────────────────────────────────────────────────────────
  let batteryUsableKwh = 0;
  if (type === 'hybrid') {
    const night = clamp(input.nightUsePct ?? 50, 0, 100) / 100;
    batteryUsableKwh = dailyKwh * night;
    assumptions.push(`Battery stores the ${Math.round(night * 100)}% of daily use that happens after dark.`);
  } else if (type === 'off-grid') {
    const days = clamp(input.autonomyDays ?? 1, 0.5, 5);
    batteryUsableKwh = dailyKwh * days;
    assumptions.push(`Battery carries the full load for ${days} day${days === 1 ? '' : 's'} without sun.`);
  }
  const dod = input.batteryDod ?? BATTERY_DOD;
  const etaDis = input.dischargePathEfficiency ?? DISCHARGE_PATH_EFFICIENCY;
  const batteryKwh = batteryUsableKwh > 0 ? round1(nominalBatteryKwh(batteryUsableKwh, dod, etaDis)) : 0;
  // 2026-10-30 audit: a hybrid with 0% night use was sized with no battery
  // but a hybrid inverter's price, without comment.
  if (type === 'hybrid' && batteryKwh === 0) assumptions.unshift('No use after dark was entered, so no battery is needed: a grid-tied system would cost less (but gives no backup during KPLC cuts).');
  if (batteryKwh > 0) assumptions.push(`LiFePO4 battery sized as usable AC energy ÷ (depth of discharge × discharge-path efficiency): ${Math.round(dod * 100)}% usable depth${input.batteryDod === undefined ? ' (assumed)' : ''}, ${Math.round(etaDis * 100)}% battery-to-load efficiency including the inverter${input.dischargePathEfficiency === undefined ? ' (assumed)' : ''}; use the battery and inverter datasheets. Battery price about KES ${BATTERY_KES_PER_KWH.toLocaleString('en-KE')} per kWh for the battery itself, plus installation.`);

  // ── Inverter ────────────────────────────────────────────────────────────
  let inverterKw: number;
  let inverterBasis: SizingResult['inverterBasis'];
  if (type === 'grid-tied') {
    // DC/AC about 1.1-1.2, the range the inverter-match tool calls a good
    // match (2026-10-25 audit: 0.95 x PV put 27.5 kWp on a 30 kW inverter).
    // The standard size nearest DC/AC 1.15 within 1.0-1.3 (2026-10-29 audit:
    // rounding up to the next size gave 18.2 kWp on 20 kW, DC/AC 0.91).
    const fits = STANDARD_INVERTERS_KW.filter((s) => pvKwp / s >= 1.0 && pvKwp / s <= 1.3);
    inverterKw = fits.length ? fits.reduce((a, s) => (Math.abs(pvKwp / s - GRID_DC_AC) < Math.abs(pvKwp / a - GRID_DC_AC) ? s : a)) : nextStandardInverter(pvKwp / GRID_DC_AC);
    inverterBasis = 'array';
    assumptions.push(`Grid-tied inverter sized for a DC/AC ratio of about ${GRID_DC_AC} (array ${pvKwp} kWp, inverter ${inverterKw} kW).`);
  } else {
    const avgLoadKw = dailyKwh / 24;
    // Without a stated peak: 4x the average load, and never under 2.4 kW, because
    // a kettle, iron or pump alone draws about 2 kW (2026-10-20 audit: a 450
    // kWh/month home got a 3 kW inverter; 2026-10-25: a 3 kW floor x 1.25 put
    // every small home on 5 kW).
    const peak = input.peakLoadKw && input.peakLoadKw > 0 ? input.peakLoadKw : Math.max(avgLoadKw * 4, 2.4);
    inverterBasis = input.peakLoadKw && input.peakLoadKw > 0 ? 'peak-load' : 'estimated-peak';
    inverterKw = nextStandardInverter(Math.max(peak * 1.25, pvKwp * 0.8));
    if (inverterBasis === 'estimated-peak') assumptions.push('Inverter sized on an estimated peak of 4x your average load (at least 2.4 kW). Enter your largest load (pumps, welders, AC) for a firmer figure.');
    if (pvKwp / inverterKw < 0.8) assumptions.push(`A battery inverter is sized for your largest load, not the array, so it is larger than the ${pvKwp} kWp array (DC/AC ${(pvKwp / inverterKw).toFixed(2)}). That is normal for a hybrid or off-grid system.`);
  }

  // A battery must be able to supply the inverter's load, and comes in modules
  // (re-audit 2026-10-31: 8.8 kWh behind a 30 kW load, 3.4C, with no warning).
  if (batteryKwh > 0) {
    const modules = Math.ceil(batteryKwh / 5.12);
    assumptions.push(`LiFePO4 batteries come in modules of about 5 kWh: ${batteryKwh} kWh means ${modules} x 5.12 kWh = ${(modules * 5.12).toFixed(1)} kWh in practice, so the cost rises a little.`);
    const peakForBattery = input.peakLoadKw && input.peakLoadKw > 0 ? input.peakLoadKw : 0;
    if (peakForBattery > batteryKwh) assumptions.unshift(`BATTERY TOO SMALL FOR THE LOAD: a ${peakForBattery} kW load draws more than ${batteryKwh} kWh of LiFePO4 can safely supply (about 1C at most). Add battery capacity or reduce the load on the battery.`);
  }

  // ── Energy and saving ───────────────────────────────────────────────────
  const annualEnergyKwh = Math.round(pvKwp * psh * 365 * PERFORMANCE_RATIO * roofFactor);
  let energyUsedKwh: number;
  let annualSavingKes: number;
  let dieselLitres: number | undefined;
  let co2: number | undefined;
  let savingBasis: SizingResult['savingBasis'] = 'grid-tariff';
  if (type === 'grid-tied') {
    // ~75% of daytime solar is used on site: load does not track the sun, and
    // weekends and cloudy mornings waste some (2026-10-20 audit: 90% gave
    // 2.4-year paybacks; Kenyan commercial projects typically see 3-5).
    const g = gridSaving({ type: 'grid-tied', annualEnergyKwh, annualConsumptionKwh: annualConsumption, daytimeUsePct: input.daytimeUsePct, tariffKesPerKwh: tariff });
    const day = g.dayShare;
    energyUsedKwh = g.energyUsedKwh;
    annualSavingKes = g.annualSavingKes;
    assumptions.push(`Without a battery you only save on power used while the sun is up: ${Math.round(day * 100)}% of your use. Surplus is not paid for (no net metering assumed), and about 75% of the daytime solar is assumed to be used.`);
  } else if (type === 'hybrid') {
    // Daytime use is met directly (~75%, as grid-tied); the battery moves the
    // surplus into the evening, but no more per day than its usable capacity;
    // overall at most 90%. The ROI tool's model (2026-10-29 audit: night share
    // 0%, 50% and 100% all gave the same saving, and a 0 kWh battery a
    // 3.3-year payback).
    const g = gridSaving({ type: 'hybrid', annualEnergyKwh, annualConsumptionKwh: annualConsumption, daytimeUsePct: input.daytimeUsePct, nightUsePct: input.nightUsePct, batteryKwh, tariffKesPerKwh: tariff });
    const day = g.dayShare;
    energyUsedKwh = g.energyUsedKwh;
    annualSavingKes = g.annualSavingKes;
    assumptions.push(`Daytime use (${Math.round(day * 100)}%) is met directly, about 75% of it; the battery covers evening use up to its usable capacity each day; at most 90% of the solar is used on site.`);
  } else {
    savingBasis = 'diesel';
    energyUsedKwh = Math.min(annualEnergyKwh, annualConsumption);
    const dieselPrice = clamp(input.dieselKesPerLitre ?? DEFAULT_DIESEL_KES_PER_LITRE, 50, 500);
    dieselLitres = Math.round(energyUsedKwh * DIESEL_L_PER_KWH);
    annualSavingKes = dieselLitres * dieselPrice;
    co2 = Math.round(dieselLitres * DIESEL_CO2_KG_PER_L);
    assumptions.push(`Saving compared with a diesel generator at ${DIESEL_L_PER_KWH} L/kWh and KES ${dieselPrice}/L; CO₂ at ${DIESEL_CO2_KG_PER_L} kg per litre burned.`);
  }
  if (type !== 'off-grid') {
    assumptions.push((input as any).tariffAssumed
      ? `Tariff assumed: KES ${tariff}/kWh${tariff === 18 ? ' (a commercial rate, for use above 15,000 kWh a month)' : ''}. Enter yours (your bill total divided by its kWh) for your own figures.`
      : `Your tariff: KES ${tariff}/kWh (your total bill divided by the kWh on it).`);
    const gridCo2 = typeof input.gridCo2KgPerKwh === 'number' && Number.isFinite(input.gridCo2KgPerKwh) && input.gridCo2KgPerKwh >= 0 && input.gridCo2KgPerKwh <= 1.5 ? input.gridCo2KgPerKwh : GRID_CO2_KG_PER_KWH;
    co2 = Math.round(energyUsedKwh * gridCo2);
    assumptions.push(gridCo2 === GRID_CO2_KG_PER_KWH
      ? `CO₂ avoided: the grid energy replaced × ${GRID_CO2_KG_PER_KWH} kg/kWh (margin method: ${GRID_CO2_MARGIN_SOURCE}) Kenya's average grid intensity is ${GRID_AVG_INTENSITY_KG_PER_KWH} kg/kWh (${GRID_AVG_INTENSITY_SOURCE}).`
      : `CO₂ avoided: the grid energy replaced × ${gridCo2} kg/kWh (the factor you entered).`);
  }

  // ── Cost and payback ────────────────────────────────────────────────────
  const mid = costKes(pvKwp, inverterKw, batteryKwh, type);
  const cost = { lowKes: Math.round((mid * 0.85) / 1000) * 1000, midKes: Math.round(mid / 1000) * 1000, highKes: Math.round((mid * 1.15) / 1000) * 1000 };
  const paybackYears = annualSavingKes > 0 ? round1(cost.midKes / annualSavingKes) : null;
  // 2026-10-30 audit: 10 kWh/month was sized with a 108-year payback, and a 0%
  // daytime share with no saving at all, without comment.
  const notWorthwhile = paybackYears === null || paybackYears > 25;
  if (notWorthwhile) assumptions.unshift(paybackYears === null
    ? 'NOT WORTHWHILE: with these inputs the system saves nothing (no use while the sun is up). Check the daytime share, or choose hybrid.'
    : `NOT WORTHWHILE: the saving would take ${paybackYears} years to repay the system, longer than the panels' 25-year life. For very small use a solar home kit is usually the better buy.`);
  if (annualSavingKes > 0) assumptions.push(`Payback range: ${round1(cost.lowKes / annualSavingKes)}-${round1(cost.highKes / annualSavingKes)} years across the price range, longer if less of the solar is used on site.`);
  assumptions.push(`Prices are typical Kenyan installed ranges, not a quotation. ${VAT_NOTE} A site survey fixes the real price.`);
  if (batteryKwh > 0) assumptions.push('LiFePO4 batteries usually need replacing after 10–12 years; that cost is not in the payback.');

  return {
    systemType: type,
    pvKwp,
    panels,
    panelWatt: PANEL_WATT,
    inverterKw,
    inverterBasis,
    batteryKwh,
    batteryUsableKwh: round1(batteryUsableKwh),
    annualEnergyKwh,
    energyUsedKwh: Math.round(energyUsedKwh),
    annualSavingKes: Math.round(annualSavingKes),
    monthlySavingKes: Math.round(annualSavingKes / 12),
    savingBasis,
    ...(dieselLitres !== undefined ? { dieselLitresAvoidedPerYear: dieselLitres } : {}),
    ...(co2 !== undefined ? { co2AvoidedKgPerYear: co2 } : {}),
    cost,
    paybackYears,
    ...(notWorthwhile ? { notWorthwhile: true } : {}),
    assumptions,
  };
}

/**
 * What a customer may see from a sizing result under the price policy
 * (PRICE_BASIS). Costs only when the price basis is verified; savings only
 * from the customer's own tariff (or diesel price, off-grid); payback only
 * when there is both a saving and a cost (verified, or the customer's quote).
 * Assumption lines that quote unsourced prices are removed.
 */
export interface PublicSizing extends Omit<SizingResult, 'cost' | 'paybackYears' | 'annualSavingKes' | 'monthlySavingKes'> {
  cost: SizingResult['cost'] | null;
  paybackYears: number | null;
  annualSavingKes: number | null;
  monthlySavingKes: number | null;
  pricing: { status: 'verified' | 'request-quotation'; message: string; currency: 'KES'; vat: string; source: string | null; verifiedOn: string | null; userProvided: string[] };
}
export function publicSizing(r: SizingResult, o: { tariffGiven: boolean; dieselPriceGiven?: boolean; customerCostKes?: number | null }): PublicSizing {
  const verified = pricesVerified();
  const savingKnown = r.savingBasis === 'diesel' ? !!o.dieselPriceGiven : o.tariffGiven;
  const annual = savingKnown ? r.annualSavingKes : null;
  const costBasis = o.customerCostKes ?? (verified ? r.cost.midKes : null);
  const payback = annual && annual > 0 && costBasis ? round1(costBasis / annual) : null;
  const userProvided = [
    ...(o.tariffGiven && r.savingBasis !== 'diesel' ? ['tariff'] : []),
    ...(o.dieselPriceGiven && r.savingBasis === 'diesel' ? ['diesel price'] : []),
    ...(o.customerCostKes ? ['installed cost'] : []),
  ];
  const assumptions = r.assumptions
    .filter((l) => !/^Prices are typical|^Payback range|^NOT WORTHWHILE: the saving would take/.test(l))
    .filter((l) => o.tariffGiven || !/^Tariff assumed/.test(l))
    .filter((l) => o.dieselPriceGiven || !/^Saving compared with a diesel generator/.test(l))
    .map((l) => l.replace(/ Battery price about KES [\d,]+ per kWh for the battery itself, plus installation\./, ''));
  if (!verified) assumptions.push(o.customerCostKes ? 'Installed cost: your figure (a user-provided assumption), not an EmersonEIMS price.' : `${REQUEST_QUOTATION}: ${REQUEST_QUOTATION_NOTE}`);
  if (!savingKnown) assumptions.push(r.savingBasis === 'diesel' ? 'Enter your diesel price to see the saving.' : 'Enter your tariff (your bill total divided by its kWh) to see the saving.');
  if (payback !== null && payback > 25) assumptions.unshift(`NOT WORTHWHILE: the saving would take ${payback} years to repay the cost, longer than the panels' 25-year life.`);
  return {
    ...r,
    cost: verified ? r.cost : null,
    annualSavingKes: annual,
    monthlySavingKes: annual === null ? null : Math.round(annual / 12),
    paybackYears: payback,
    notWorthwhile: r.annualSavingKes <= 0 || (payback !== null && payback > 25) ? true : undefined,
    assumptions,
    pricing: {
      status: verified ? 'verified' : 'request-quotation',
      message: verified ? `Prices from ${PRICE_BASIS.source}, verified ${PRICE_BASIS.verifiedOn}, KES ${PRICE_BASIS.vat}.` : REQUEST_QUOTATION_NOTE,
      currency: 'KES', vat: PRICE_BASIS.vat, source: PRICE_BASIS.source, verifiedOn: PRICE_BASIS.verifiedOn, userProvided,
    },
  };
}

/** Kenyan towns for the location picker (WGS84). */
export const KENYA_TOWNS: { key: string; name: string; lat: number; lon: number }[] = [
  { key: 'nairobi', name: 'Nairobi', lat: -1.286, lon: 36.817 },
  { key: 'mombasa', name: 'Mombasa', lat: -4.043, lon: 39.668 },
  { key: 'kisumu', name: 'Kisumu', lat: -0.092, lon: 34.768 },
  { key: 'nakuru', name: 'Nakuru', lat: -0.303, lon: 36.08 },
  { key: 'eldoret', name: 'Eldoret', lat: 0.514, lon: 35.27 },
  { key: 'thika', name: 'Thika', lat: -1.033, lon: 37.069 },
  { key: 'machakos', name: 'Machakos', lat: -1.517, lon: 37.263 },
  { key: 'nyeri', name: 'Nyeri', lat: -0.42, lon: 36.947 },
  { key: 'meru', name: 'Meru', lat: 0.047, lon: 37.649 },
  { key: 'embu', name: 'Embu', lat: -0.531, lon: 37.45 },
  { key: 'kitui', name: 'Kitui', lat: -1.367, lon: 38.011 },
  { key: 'naivasha', name: 'Naivasha', lat: -0.717, lon: 36.433 },
  { key: 'nanyuki', name: 'Nanyuki', lat: 0.017, lon: 37.073 },
  { key: 'kericho', name: 'Kericho', lat: -0.367, lon: 35.283 },
  { key: 'kakamega', name: 'Kakamega', lat: 0.283, lon: 34.752 },
  { key: 'narok', name: 'Narok', lat: -1.083, lon: 35.867 },
  { key: 'kajiado', name: 'Kajiado', lat: -1.852, lon: 36.776 },
  { key: 'malindi', name: 'Malindi', lat: -3.217, lon: 40.117 },
  { key: 'garissa', name: 'Garissa', lat: -0.453, lon: 39.646 },
  { key: 'lodwar', name: 'Lodwar', lat: 3.119, lon: 35.597 },
];
