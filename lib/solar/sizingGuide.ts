/**
 * Worked examples for /solutions/solar-sizing (2026-12-06 audit C8, C9).
 *
 * The page states three formulas; every number in its examples is now computed
 * here with exactly those formulas, so text and arithmetic cannot drift apart:
 *
 *   PV (kWp)        = daily load (kWh) ÷ (peak sun hours × performance ratio)
 *   Battery (Ah)    = daily load (kWh) × autonomy (days) × 1000 ÷ (DoD × system V × efficiency)
 *   Inverter (kVA) ≥ peak load (kW) × 1.25
 *
 * The 1.25 inverter margin and the PR are this page's stated design margins,
 * not clauses of a standard. Peak sun hours: NASA POWER climatology for
 * Nairobi (ALLSKY_SFC_SW_DWN, long-term average 5.82 kWh/m²/day; cloudiest
 * month June 4.74), the table the page already shows. PR 0.78:
 * lib/solar/sizing.ts PERFORMANCE_RATIO.
 *
 * Before: "784 Ah at 48 V → 4 × 200 Ah batteries" (9.6 kWh against 37.6 kWh
 * needed), example arrays 2–2.5 × this formula, "1 day" banks that held about
 * 0.8 day, and installed prices with no source. No price is computed here.
 */

export const NAIROBI_PSH = 5.82;
export const NAIROBI_PSH_CLOUDIEST = 4.74;
export const GUIDE_PR = 0.78;
export const INVERTER_MARGIN = 1.25;

const ok = (...xs: number[]) => xs.every((x) => Number.isFinite(x) && x > 0);

/** kWp = kWh/day ÷ (PSH × PR). Non-positive or non-finite input → NaN (shown as "—"). */
export function pvKwp(dailyKwh: number, psh: number, pr = GUIDE_PR): number {
  return ok(dailyKwh, psh, pr) && pr <= 1 ? dailyKwh / (psh * pr) : NaN;
}

/** Whole modules to reach at least kWp: ceil(kWp × 1000 ÷ module W). */
export function moduleCount(kwp: number, moduleW: number): number {
  return ok(kwp, moduleW) ? Math.ceil((kwp * 1000) / moduleW - 1e-9) : NaN;
}

/** Ah at the system voltage = kWh × days × 1000 ÷ (DoD × V × η). DoD and η as fractions (0–1]. */
export function batteryAh(dailyKwh: number, autonomyDays: number, dod: number, systemV: number, efficiency: number): number {
  return ok(dailyKwh, autonomyDays, dod, systemV, efficiency) && dod <= 1 && efficiency <= 1 ? (dailyKwh * autonomyDays * 1000) / (dod * systemV * efficiency) : NaN;
}

/**
 * A bank of identical units: units in series = systemV ÷ unitV (must divide
 * exactly), parallel strings = ceil(required Ah ÷ unit Ah).
 */
export function batteryBank(requiredAh: number, unitAh: number, unitV: number, systemV: number): { series: number; parallel: number; units: number; bankAh: number; bankKwh: number } | null {
  if (!ok(requiredAh, unitAh, unitV, systemV)) return null;
  const series = systemV / unitV;
  if (!Number.isInteger(series)) return null;
  const parallel = Math.ceil(requiredAh / unitAh - 1e-9);
  return { series, parallel, units: series * parallel, bankAh: parallel * unitAh, bankKwh: (parallel * unitAh * systemV) / 1000 };
}

/** Autonomy the bank really gives: bank kWh × DoD × η ÷ daily kWh. */
export function autonomyDays(bankKwh: number, dailyKwh: number, dod: number, efficiency: number): number {
  return ok(bankKwh, dailyKwh, dod, efficiency) ? (bankKwh * dod * efficiency) / dailyKwh : NaN;
}

/** Inverter kVA ≥ peak kW × 1.25 (the page's design margin). */
export function inverterKva(peakKw: number): number {
  return ok(peakKw) ? peakKw * INVERTER_MARGIN : NaN;
}

export interface GuideExample {
  name: string; description: string; dailyKwh: number; peakKw: number;
  moduleW: number; autonomy: number;
  pvKwp: number; modules: number; arrayKwp: number;
  /** Review 2026-12-06: the same load off-grid, sized on the cloudiest month (June 4.74). */
  offGridPvKwp: number; offGridModules: number; offGridArrayKwp: number;
  batteryAh: number; batteryKwh: number;
  /** 48 V bank of 51.2 V-class 100 Ah LiFePO4 modules is NOT assumed: the bank is stated in Ah and kWh at 48 V. */
  bank100Ah: { parallel: number; bankKwh: number } | null;
  deliveredDays: number;
  inverterMinKva: number;
  notes: string;
}

/** LiFePO4 assumptions for the examples: DoD 0.8 and η 0.95, the lower DoD and the efficiency the page's own battery table states. */
export const EXAMPLE_DOD = 0.8;
export const EXAMPLE_EFF = 0.95;
export const EXAMPLE_V = 48;

/**
 * Review 2026-12-06: the examples are sized on the yearly average sun (5.82), so
 * they are hybrids with the grid or a generator behind them: in cloudy months the
 * grid or generator makes up the shortfall and the battery covers outages. An
 * off-grid system with no backup is sized on the cloudiest month (June 4.74);
 * each example also gives that array.
 */
export const EXAMPLE_SYSTEM_TYPE = 'Hybrid: solar and battery, backed by the grid or a generator';
export const EXAMPLE_BASIS_NOTE = `Sized on Nairobi's yearly average sun (${NAIROBI_PSH} kWh/m²/day), so each design is a hybrid backed by the grid or a generator, which makes up the shortfall in cloudy months; the battery covers outages. Off-grid with no backup, size the array on the cloudiest month (June, ${NAIROBI_PSH_CLOUDIEST}): that figure is given for each example.`;

export function guideExample(name: string, description: string, dailyKwh: number, peakKw: number, moduleW: number, autonomy: number, notes: string): GuideExample {
  const kwp = pvKwp(dailyKwh, NAIROBI_PSH);
  const modules = moduleCount(kwp, moduleW);
  const offKwp = pvKwp(dailyKwh, NAIROBI_PSH_CLOUDIEST);
  const offModules = moduleCount(offKwp, moduleW);
  const ah = batteryAh(dailyKwh, autonomy, EXAMPLE_DOD, EXAMPLE_V, EXAMPLE_EFF);
  const bank = batteryBank(ah, 100, 48, 48);
  return {
    name, description, dailyKwh, peakKw, moduleW, autonomy,
    pvKwp: kwp, modules, arrayKwp: (modules * moduleW) / 1000,
    offGridPvKwp: offKwp, offGridModules: offModules, offGridArrayKwp: (offModules * moduleW) / 1000,
    batteryAh: ah, batteryKwh: (ah * EXAMPLE_V) / 1000,
    bank100Ah: bank ? { parallel: bank.parallel, bankKwh: bank.bankKwh } : null,
    deliveredDays: bank ? autonomyDays(bank.bankKwh, dailyKwh, EXAMPLE_DOD, EXAMPLE_EFF) : NaN,
    inverterMinKva: inverterKva(peakKw),
    notes,
  };
}

/** The five examples (same loads as before; designs now follow the page's formulas). */
export const GUIDE_EXAMPLES: GuideExample[] = [
  guideExample('Basic Home System', 'Lights, TV, phone charging, basic appliances', 3, 1.5, 450, 1.5, 'Small family, no air conditioning or heavy loads.'),
  guideExample('Standard Home System', 'Full home power including fridge, washing machine', 8, 4, 450, 1, 'Covers most home needs except air conditioning.'),
  guideExample('Premium Home + AC', 'Full home with air conditioning, all appliances', 20, 8, 550, 1, 'Can run AC units; check each compressor\'s starting current against the inverter surge rating.'),
  guideExample('Small Office', 'Computers, lighting, small server, printer', 15, 5, 550, 1, 'For a 5–10 person office.'),
  guideExample('Commercial (Warehouse)', 'Lighting, cold storage, machinery', 100, 50, 550, 1, 'A 48 V bank is impractical at this size: a high-voltage commercial battery is configured by an engineer. Three-phase inverter.'),
];
