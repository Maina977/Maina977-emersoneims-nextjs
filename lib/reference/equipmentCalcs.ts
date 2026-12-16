/**
 * Numbers behind the equipment drawing sheets (components/reference/*Sheet.tsx, owner 2026-12-16:
 * "the kind of illustrations that we want" - labelled equipment drawings with elevations, exploded views, formulas and
 * worked examples). Every figure printed on a sheet is computed here and hand-checked in
 * tests/regression/equipment-sheets-2026-12-16.test.tsx.
 */

export const SQRT3 = Math.sqrt(3);

/** Line current of a balanced three-phase load: I = P / (sqrt3 x V_LL x pf). P in W, V in V. */
export function threePhaseAmps(P_W: number, V_LL: number, pf = 1): number {
  return P_W / (SQRT3 * V_LL * pf);
}

/** Next standard rating at or above the value. */
export function nextRating(value: number, ratings: readonly number[]): number | undefined {
  return ratings.find((r) => r >= value);
}

/* ── PV string fuses (IEC 62548 / IEC 60364-7-712) ─────────────────────────────────────────────── */

/** Common gPV fuse ratings, A. */
export const GPV_FUSE_RATINGS_A = [10, 12, 15, 16, 20, 25, 30, 32, 40] as const;

/** String overcurrent protection is needed when the other strings can feed more reverse current into a faulted string
 *  than the module's maximum series fuse rating: (Ns - 1) x Isc_mod > I_mod_max_ocpr. */
export function stringFusesNeeded(strings: number, iscMod: number, maxSeriesFuse: number): boolean {
  return (strings - 1) * iscMod > maxSeriesFuse;
}

/** Fuse rating window: above 1.5 x Isc_mod, below 2.4 x Isc_mod, and not above the module's maximum series fuse. */
export function stringFuseWindow(iscMod: number, maxSeriesFuse: number) {
  const min = 1.5 * iscMod;
  const max = Math.min(2.4 * iscMod, maxSeriesFuse);
  const pick = GPV_FUSE_RATINGS_A.find((r) => r >= min && r <= max);
  return { min, max, pick };
}

/** Cold open-circuit voltage of a string: n x Voc_stc x (1 + beta x (Tmin - 25)), beta in /°C (negative). */
export function coldStringVoc(n: number, vocStc: number, betaPerC: number, tMinC: number): number {
  return n * vocStc * (1 + betaPerC * (tMinC - 25));
}

/* ── Changeover / ATS ──────────────────────────────────────────────────────────────────────────── */

/** Common ATS / changeover switch frame ratings, A. */
export const ATS_FRAMES_A = [63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3200] as const;

/** Full-load current of a generating set from its kVA rating: I = S / (sqrt3 x V). */
export function gensetAmps(kVA: number, V_LL = 400): number {
  return (kVA * 1000) / (SQRT3 * V_LL);
}

/* ── Battery bank ──────────────────────────────────────────────────────────────────────────────── */

/** Capacity needed: Ah = P x t / (V x eta x DoD). */
export function batteryBankAh(P_W: number, hours: number, V_dc: number, eta: number, dod: number): number {
  return (P_W * hours) / (V_dc * eta * dod);
}
/** Battery discharge current while the inverter supplies P: I = P / (V x eta). */
export function batteryDischargeAmps(P_W: number, V_dc: number, eta: number): number {
  return P_W / (V_dc * eta);
}
/** C-rate = current / capacity (per hour). */
export function cRate(I: number, Ah: number): number {
  return I / Ah;
}

/* ── Surge protection (IEC 60364-4-44 / 60364-5-534 / 61643-11) ─────────────────────────────────── */

/** Rated impulse withstand voltage of equipment in a 230/400 V installation, kV (IEC 60364-4-44 Table 443.2). */
export const IMPULSE_WITHSTAND_KV = { IV: 6, III: 4, II: 2.5, I: 1.5 } as const;

/** Voltage the protected equipment sees: SPD protection level plus the inductive drop on its connecting leads. */
export function effectiveUpKV(UpKV: number, leadMetres: number, kVPerMetre = 1): number {
  return UpKV + leadMetres * kVPerMetre;
}

/* ── Insulation coordination (IEC 60071-1, IEEE C62.22) ─────────────────────────────────────────── */

/** Standard insulation levels, IEC 60071-1 range I: highest voltage for equipment Um (kV rms), short-duration
 *  power-frequency withstand (kV rms) and lightning impulse withstand levels, list 1 / list 2 (kV peak). */
export const IEC60071_LEVELS = [
  { system: 11, um: 12, pfw: 28, liwl: [60, 75] },
  { system: 22, um: 24, pfw: 50, liwl: [95, 125] },
  { system: 33, um: 36, pfw: 70, liwl: [145, 170] },
] as const;

/** Standard lightning impulse 1.2/50 µs as a double exponential v(t) = k (e^-at - e^-bt), peak 1.0.
 *  a = 1/68.22 µs^-1, b = 1/0.405 µs^-1 (the usual fit). t in µs. */
export const IMPULSE_A = 1 / 68.22;
export const IMPULSE_B = 1 / 0.405;
const tPeak = Math.log(IMPULSE_B / IMPULSE_A) / (IMPULSE_B - IMPULSE_A);
const kNorm = 1 / (Math.exp(-IMPULSE_A * tPeak) - Math.exp(-IMPULSE_B * tPeak));
export function impulse(tUs: number): number {
  return tUs <= 0 ? 0 : kNorm * (Math.exp(-IMPULSE_A * tUs) - Math.exp(-IMPULSE_B * tUs));
}

/** Protective ratio of insulation over the arrester: BIL / protective level (IEEE C62.22 asks at least 1.20). */
export function protectiveRatio(bilKV: number, protectiveLevelKV: number): number {
  return bilKV / protectiveLevelKV;
}

/* ── Generator day tank ────────────────────────────────────────────────────────────────────────── */

/** Bund (spill containment) volume commonly required: 110 % of the tank. */
export function bundLitres(tankLitres: number): number {
  return 1.1 * tankLitres;
}
/** Common day-tank sizes, litres. */
export const DAY_TANK_SIZES_L = [200, 300, 500, 750, 1000, 1500, 2000, 3000] as const;

/* ── Generator canopy: noise and cooling air ───────────────────────────────────────────────────── */

/** Kenya noise limits, dB(A): First Schedule of the Environmental Management and Co-ordination (Noise and Excessive
 *  Vibration Pollution) (Control) Regulations, 2009 (L.N. 61). Day 6.01 a.m. - 8.00 p.m., night 8.01 p.m. - 6.00 a.m. */
export const KENYA_NOISE_LIMITS_DBA = [
  { zone: 'Silent zone (health, education, research)', day: 40, night: 35 },
  { zone: 'Places of worship', day: 40, night: 35 },
  { zone: 'Residential, indoor', day: 45, night: 35 },
  { zone: 'Residential, outdoor', day: 50, night: 35 },
  { zone: 'Mixed residential (some commercial and entertainment)', day: 55, night: 35 },
  { zone: 'Commercial', day: 60, night: 35 },
] as const;

/** Sound pressure level from a small source in free field: falls 20 log10(r2/r1) dB, about 6 dB per doubling. */
export function splAtDistance(L1: number, r1: number, r2: number): number {
  return L1 - 20 * Math.log10(r2 / r1);
}
/** Distance at which the level falls to the limit, same free-field rule. */
export function distanceForLimit(L1: number, r1: number, limit: number): number {
  return r1 * Math.pow(10, (L1 - limit) / 20);
}
/** Cooling air volume to carry away heat with a temperature rise dT: Q = P / (rho x cp x dT), m3/s for kW. */
export function coolingAirM3s(heatKW: number, dT: number, rho = 1.2, cp = 1.005): number {
  return heatKW / (rho * cp * dT);
}

/* ── Diesel engine: cylinder, lubrication, cooling and air ─────────────────────────────────────── */

/** Swept volume in litres: pi/4 x bore^2 x stroke x cylinders (bore and stroke in mm). */
export function displacementL(boreMm: number, strokeMm: number, cylinders: number): number {
  return (Math.PI / 4) * boreMm * boreMm * strokeMm * cylinders / 1e6;
}
/** Mean piston speed, m/s: 2 x stroke x rpm / 60. */
export function meanPistonSpeed(strokeMm: number, rpm: number): number {
  return (2 * strokeMm / 1000) * rpm / 60;
}
/** Compression ratio (swept + clearance) / clearance, one cylinder, same units. */
export function compressionRatio(sweptL: number, clearanceL: number): number {
  return (sweptL + clearanceL) / clearanceL;
}
/** Brake mean effective pressure of a four-stroke engine, bar: P(kW) x 1200 / (V(L) x rpm). */
export function bmepBar(kW: number, dispL: number, rpm: number): number {
  return kW * 1200 / (dispL * rpm);
}
/** Belt deflection at mid-span under the test force: 1/64 of the span (1/64 inch per inch of span). */
export function beltDeflectionMm(spanMm: number): number {
  return spanMm / 64;
}
/** Turbocharger compressor pressure ratio: (boost gauge + local atmosphere) / local atmosphere. */
export function pressureRatio(boostGaugeKPa: number, atmKPa: number): number {
  return (boostGaugeKPa + atmKPa) / atmKPa;
}
/** Boiling point of plain water at an absolute pressure (kPa), Antoine equation; two coefficient sets
 *  (1-100 degC and 99-374 degC), pressure in mmHg. */
export function waterBoilC(absKPa: number): number {
  const mmHg = absKPa * 760 / 101.325;
  const [A, B, C] = mmHg <= 760 ? [8.07131, 1730.63, 233.426] : [8.14019, 1810.94, 244.485];
  return B / (A - Math.log10(mmHg)) - C;
}
export const PSI_PER_BAR = 14.5038;
/** SAE J300 engine-oil viscosity grades. Winter (W) grades: maximum cranking viscosity (mPa.s) at a temperature,
 *  pumping limit 60,000 mPa.s at 5 degC lower. Hot grades: kinematic viscosity at 100 degC, mm2/s, min to under max. */
export const SAE_J300_WINTER = [
  { grade: '0W', cranking: 6200, crankC: -35, pumpC: -40 },
  { grade: '5W', cranking: 6600, crankC: -30, pumpC: -35 },
  { grade: '10W', cranking: 7000, crankC: -25, pumpC: -30 },
  { grade: '15W', cranking: 7000, crankC: -20, pumpC: -25 },
  { grade: '20W', cranking: 9500, crankC: -15, pumpC: -20 },
  { grade: '25W', cranking: 13000, crankC: -10, pumpC: -15 },
] as const;
export const SAE_J300_HOT = [
  { grade: '30', min: 9.3, max: 12.5 },
  { grade: '40', min: 12.5, max: 16.3 },
  { grade: '50', min: 16.3, max: 21.9 },
] as const;

/* ── Speed and voltage control ─────────────────────────────────────────────────────────────────── */

/** Synchronous frequency, Hz: poles x rpm / 120. */
export function syncFrequencyHz(poles: number, rpm: number): number {
  return poles * rpm / 120;
}
/** Magnetic pickup signal frequency, Hz: ring-gear teeth x rpm / 60. */
export function pickupHz(teeth: number, rpm: number): number {
  return teeth * rpm / 60;
}
/** Speed droop, %: (no-load rpm - full-load rpm) / full-load rpm x 100. */
export function droopPct(noLoadRpm: number, fullLoadRpm: number): number {
  return (noLoadRpm - fullLoadRpm) / fullLoadRpm * 100;
}

/** Battery bank from identical blocks: series blocks per string x parallel strings. */
export function bankOf(blockV: number, blockAh: number, series: number, parallel: number) {
  const v = blockV * series, ah = blockAh * parallel;
  return { v, ah, wh: v * ah, blocks: series * parallel };
}

/** Star-delta starting from nameplate full-load current and the locked-rotor ratio (DOL start = ratio x FLC).
 *  In star each winding sees V/sqrt3 and the line current and torque are one third of DOL; an overload relay in the
 *  winding (phase) circuit, as drawn on the sheet, is set to FLC/sqrt3. */
export function starDelta(flcA: number, lockedRatio: number, lineV: number) {
  const dol = flcA * lockedRatio;
  return { dol, star: dol / 3, windingV: lineV / Math.sqrt(3), olr: flcA / Math.sqrt(3), torqueShare: 1 / 3 };
}

/* ── Variable-frequency drives ─────────────────────────────────────────────────────────────────── */

/** Synchronous speed, rpm: 120 f / poles. */
export function syncRpm(fHz: number, poles: number): number {
  return 120 * fHz / poles;
}
/** Linear V/f: output voltage at f for a motor rated vRated at fRated (below base frequency). */
export function vfVolts(fHz: number, vRated = 400, fRated = 50): number {
  return vRated * fHz / fRated;
}
/** Analogue speed reference: 0-10 V maps to 0-fMax. */
export function aiToHz(volts: number, fMax = 50, vMax = 10): number {
  return fMax * volts / vMax;
}
/** Affinity laws for a fan or a pump with no static head: power goes with speed cubed. */
export function affinityPower(pRated: number, speedRatio: number): number {
  return pRated * speedRatio ** 3;
}

/* ── Distribution transformers ─────────────────────────────────────────────────────────────────── */

/** Line current of a three-phase winding: I = S / (sqrt3 x V). kVA and volts line-to-line. */
export function lineCurrentA(kVA: number, lineV: number): number {
  return (kVA * 1000) / (Math.sqrt(3) * lineV);
}
/** Turns ratio of a Dyn transformer: HV delta winding sees the line voltage, LV star winding sees V/sqrt3. */
export function dynTurnsRatio(hvLineV: number, lvLineV: number): number {
  return hvLineV / (lvLineV / Math.sqrt(3));
}
/** No-load LV voltage on an off-circuit HV tap: tap +x % adds HV turns, so the LV falls for the same supply. */
export function tapLvV(lvRatedV: number, supplyHvV: number, hvRatedV: number, tapPct: number): number {
  return lvRatedV * supplyHvV / (hvRatedV * (1 + tapPct / 100));
}
/** Three-phase fault current at the LV terminals from the transformer impedance alone (infinite source). */
export function lvFaultCurrentA(kVA: number, lvLineV: number, zPct: number): number {
  return lineCurrentA(kVA, lvLineV) / (zPct / 100);
}

/* ── Electrical basics ─────────────────────────────────────────────────────────────────────────── */

/** Three-phase real power in watts from line voltage, line current and power factor. */
export function threePhaseW(lineV: number, lineA: number, pf: number): number {
  return Math.sqrt(3) * lineV * lineA * pf;
}
/** Power triangle from real power and power factor: apparent and reactive power in the same unit prefix. */
export function powerTriangle(kW: number, pf: number) {
  const kVA = kW / pf;
  return { kVA, kVAr: Math.sqrt(kVA * kVA - kW * kW), angleDeg: (Math.acos(pf) * 180) / Math.PI };
}
