/**
 * Power-quality spot check for /hub/power-quality (audit 2026-12-06, M5).
 *
 * The page drew a 24-hour "Measured" voltage curve from one typed reading plus a sine wiggle,
 * never evaluated flicker, and said "IEEE 519: V-THD ≤ 5 % for < 1 kV" (IEEE 519 gives 8 % for
 * total voltage distortion at ≤ 1 kV; 5 % is the limit for an INDIVIDUAL harmonic). This module
 * compares only the values the user enters with published limits:
 *
 *  - EN 50160 (public low-voltage supply): supply voltage within ±10 % of nominal for 95 % of the
 *    10-minute means over a week; frequency 50 Hz ±1 % for 99.5 % of a year and −6 % / +4 %
 *    at all times (interconnected systems); voltage THD ≤ 8 %; long-term flicker Plt ≤ 1 for
 *    95 % of the week. EN 50160 sets no limit on the number of sags or swells.
 *  - IEEE 519-2022 voltage distortion at the point of common coupling, by bus voltage:
 *    ≤ 1 kV: individual harmonic 5 %, THD 8 %; 1–69 kV: 3 %, 5 %; 69–161 kV: 1.5 %, 2.5 %;
 *    above 161 kV: 1 %, 1.5 %.
 *  - IEEE 519-2022 current distortion (120 V to 69 kV): total demand distortion (TDD) limit by
 *    Isc/IL: < 20: 5 %; 20 to < 50: 8 %; 50 to < 100: 12 %; 100 to < 1000: 15 %; ≥ 1000: 20 %.
 *    TDD is the harmonic current as a share of the MAXIMUM DEMAND current IL, so a current THD
 *    measured at a light load is converted: TDD = THD-I × I(measured) ÷ IL. It is evaluated only
 *    when the user gives Isc, IL and the current at which THD-I was read.
 *  - Flicker severity Pst and Plt come from a flickermeter (IEC 61000-4-15); this tool does not
 *    compute them. Pst = 1 is, by the flickermeter's definition, the threshold of irritability.
 *
 * One reading is a spot check: EN 50160 conformity needs a week of recording with a class-A
 * analyser. Every result says so.
 */
import { finite } from './num';

export type PqVerdict = 'within' | 'outside' | 'not-evaluated';
export type BusClass = 'lv' | 'mv' | 'hv' | 'ehv';

export const BUS_CLASS_LABEL: Record<BusClass, string> = {
  lv: '1 kV or less (e.g. 230/400 V)',
  mv: 'above 1 kV up to 69 kV',
  hv: 'above 69 kV up to 161 kV',
  ehv: 'above 161 kV',
};

/** IEEE 519-2022 voltage distortion limits, % of fundamental. */
export const IEEE519_VOLTAGE: Record<BusClass, { individualPct: number; thdPct: number }> = {
  lv: { individualPct: 5, thdPct: 8 },
  mv: { individualPct: 3, thdPct: 5 },
  hv: { individualPct: 1.5, thdPct: 2.5 },
  ehv: { individualPct: 1, thdPct: 1.5 },
};

/** IEEE 519-2022 TDD limit (%) for 120 V – 69 kV, by Isc/IL. */
export function ieee519TddLimitPct(iscOverIl: number): number | null {
  if (!(iscOverIl > 0) || !Number.isFinite(iscOverIl)) return null;
  if (iscOverIl < 20) return 5;
  if (iscOverIl < 50) return 8;
  if (iscOverIl < 100) return 12;
  if (iscOverIl < 1000) return 15;
  return 20;
}

export const EN50160_VOLTAGE_BAND = 0.1;
export const EN50160_THD_V_PCT = 8;
export const EN50160_PLT = 1;
export const PST_IRRITABILITY = 1;

export interface PqInput {
  nominalV?: number | null;
  measuredV?: number | null;
  busClass?: BusClass;
  thdVPct?: number | null;
  /** Largest single voltage harmonic, % of fundamental. */
  maxIndividualVPct?: number | null;
  thdIPct?: number | null;
  /** Current at which THD-I was read, A. */
  measuredCurrentA?: number | null;
  /** Maximum demand load current IL, A. */
  maxDemandCurrentA?: number | null;
  /** Short-circuit current at the point of common coupling, A. */
  iscA?: number | null;
  freqHz?: number | null;
  pst?: number | null;
  plt?: number | null;
  sagsCount?: number | null;
  swellsCount?: number | null;
}

export interface PqCheck {
  id: string;
  label: string;
  value: string;
  limit: string;
  verdict: PqVerdict;
  note: string;
}

const num = (x: unknown): number | null => {
  if (x == null) return null;
  const v = finite(x, NaN);
  return Number.isFinite(v) ? v : null;
};
const r = (x: number, dp = 2) => String(Math.round(x * 10 ** dp) / 10 ** dp);

export const SPOT_CHECK_NOTE = 'A spot check of the values you entered, not EN 50160 conformity: that needs a week of recording with a class-A analyser.';

export function evaluatePq(i: PqInput): PqCheck[] {
  const out: PqCheck[] = [];
  const bus: BusClass = i.busClass ?? 'lv';

  // Supply voltage, EN 50160 ±10 %.
  const vn = num(i.nominalV), vm = num(i.measuredV);
  if (vn !== null && vn > 0 && vm !== null && vm >= 0) {
    const devPct = ((vm - vn) / vn) * 100;
    out.push({ id: 'voltage', label: 'Supply voltage', value: `${r(vm, 1)} V (${devPct >= 0 ? '+' : ''}${r(devPct, 1)} % of ${r(vn, 0)} V)`, limit: `${r(vn * 0.9, 0)}–${r(vn * 1.1, 0)} V (EN 50160, ±10 %)`, verdict: Math.abs(devPct) <= EN50160_VOLTAGE_BAND * 100 + 1e-9 ? 'within' : 'outside', note: 'EN 50160 applies the band to 95 % of 10-minute means over a week.' });
  } else {
    out.push({ id: 'voltage', label: 'Supply voltage', value: '—', limit: '±10 % of nominal (EN 50160)', verdict: 'not-evaluated', note: 'Enter the nominal and the measured voltage (both above 0).' });
  }

  // Frequency, EN 50160 interconnected system.
  const f = num(i.freqHz);
  if (f !== null && f > 0) {
    const inNormal = f >= 49.5 - 1e-9 && f <= 50.5 + 1e-9;
    const inAlways = f >= 47 - 1e-9 && f <= 52 + 1e-9;
    out.push({ id: 'frequency', label: 'Frequency', value: `${r(f, 2)} Hz`, limit: '49.5–50.5 Hz for 99.5 % of a year; 47–52 Hz always (EN 50160)', verdict: inNormal ? 'within' : 'outside', note: inNormal ? 'Within the normal band.' : inAlways ? 'Outside the 99.5 % band but inside the 47–52 Hz band. A brief excursion is allowed for 0.5 % of a year; a sustained one points to a weak supply or a generator governor problem.' : 'Outside 47–52 Hz, which EN 50160 says should never happen on the public supply: check the source (generator governor, inverter settings) at once.' });
  } else {
    out.push({ id: 'frequency', label: 'Frequency', value: '—', limit: '50 Hz ±1 % (EN 50160)', verdict: 'not-evaluated', note: 'Enter the measured frequency.' });
  }

  // Voltage THD: EN 50160 and IEEE 519.
  const thdV = num(i.thdVPct);
  const lim = IEEE519_VOLTAGE[bus];
  if (thdV !== null && thdV >= 0) {
    out.push({ id: 'thd-v', label: 'Voltage THD', value: `${r(thdV, 1)} %`, limit: `≤ ${lim.thdPct} % (IEEE 519-2022, bus ${BUS_CLASS_LABEL[bus]})${bus === 'lv' ? `; ≤ ${EN50160_THD_V_PCT} % (EN 50160)` : ''}`, verdict: thdV <= lim.thdPct + 1e-9 ? 'within' : 'outside', note: 'IEEE 519 applies its limits to percentile values recorded over a week at the point of common coupling, not to one reading.' });
  } else {
    out.push({ id: 'thd-v', label: 'Voltage THD', value: '—', limit: `≤ ${lim.thdPct} % (IEEE 519-2022)`, verdict: 'not-evaluated', note: 'Enter the voltage THD from the analyser.' });
  }
  const indV = num(i.maxIndividualVPct);
  if (indV !== null && indV >= 0) {
    out.push({ id: 'ind-v', label: 'Largest single voltage harmonic', value: `${r(indV, 1)} %`, limit: `≤ ${lim.individualPct} % (IEEE 519-2022)`, verdict: indV <= lim.individualPct + 1e-9 ? 'within' : 'outside', note: 'Read the largest individual harmonic from the analyser’s spectrum.' });
  }

  // Current distortion: TDD only with Isc, IL and the current at which THD-I was read.
  const thdI = num(i.thdIPct), iMeas = num(i.measuredCurrentA), il = num(i.maxDemandCurrentA), isc = num(i.iscA);
  if (thdI !== null && thdI >= 0) {
    if (bus === 'hv' || bus === 'ehv') {
      out.push({ id: 'tdd', label: 'Current distortion', value: `THD-I ${r(thdI, 1)} %`, limit: 'IEEE 519 has separate tables above 69 kV', verdict: 'not-evaluated', note: 'Not evaluated here above 69 kV.' });
    } else if (iMeas !== null && iMeas > 0 && il !== null && il > 0 && isc !== null && isc > 0) {
      const ratio = isc / il;
      const tdd = (thdI * iMeas) / il;
      const limit = ieee519TddLimitPct(ratio)!;
      out.push({ id: 'tdd', label: 'Current distortion (TDD)', value: `${r(tdd, 2)} % (THD-I ${r(thdI, 1)} % × ${r(iMeas, 1)} A ÷ IL ${r(il, 1)} A)`, limit: `≤ ${limit} % for Isc/IL = ${r(ratio, 1)} (IEEE 519-2022)`, verdict: tdd <= limit + 1e-9 ? 'within' : 'outside', note: 'Individual harmonic current limits are lower than the TDD limit; check the spectrum if TDD is close to the limit.' });
    } else {
      out.push({ id: 'tdd', label: 'Current distortion', value: `THD-I ${r(thdI, 1)} %`, limit: 'IEEE 519 limits TDD, by Isc/IL', verdict: 'not-evaluated', note: 'Enter the short-circuit current Isc, the maximum demand current IL and the current at which THD-I was read; THD-I on its own cannot be compared with IEEE 519.' });
    }
  }

  // Flicker from the user's flickermeter.
  const pst = num(i.pst);
  if (pst !== null && pst >= 0) {
    out.push({ id: 'pst', label: 'Short-term flicker Pst', value: r(pst, 2), limit: `Pst = ${PST_IRRITABILITY} is the irritability threshold (IEC 61000-4-15 flickermeter)`, verdict: pst <= PST_IRRITABILITY + 1e-9 ? 'within' : 'outside', note: 'EN 50160 sets its limit on Plt; a Pst above 1 means most people notice and are irritated by the lamp flicker.' });
  }
  const plt = num(i.plt);
  if (plt !== null && plt >= 0) {
    out.push({ id: 'plt', label: 'Long-term flicker Plt', value: r(plt, 2), limit: `≤ ${EN50160_PLT} for 95 % of the week (EN 50160)`, verdict: plt <= EN50160_PLT + 1e-9 ? 'within' : 'outside', note: 'Plt is the 2-hour combination of twelve Pst values.' });
  }

  // Sags and swells: counted, no limit.
  const sags = num(i.sagsCount), swells = num(i.swellsCount);
  if ((sags !== null && sags >= 0) || (swells !== null && swells >= 0)) {
    out.push({ id: 'events', label: 'Sags and swells', value: `${sags !== null && sags >= 0 ? Math.round(sags) : '—'} sags · ${swells !== null && swells >= 0 ? Math.round(swells) : '—'} swells`, limit: 'EN 50160 gives no limit on the number of events', verdict: 'not-evaluated', note: 'Compare the depth and duration of each event with the equipment’s ride-through curve; servers and controls that drop out need a UPS.' });
  }
  return out;
}

/** Parse pasted readings, one per line (commas or spaces also separate). Bad lines are counted, not guessed. */
export function parseReadings(text: string, maxCount = 2000): { values: number[]; rejected: number } {
  const values: number[] = [];
  let rejected = 0;
  for (const tok of String(text ?? '').split(/[\n\r,;\t ]+/)) {
    if (tok.trim() === '') continue;
    const n = Number(tok);
    if (Number.isFinite(n) && values.length < maxCount) values.push(n);
    else rejected++;
  }
  return { values, rejected };
}

/** Share of readings within ±band of nominal (the EN 50160 voltage test applied to the user's own series). */
export function shareWithinBand(values: number[], nominal: number, band = EN50160_VOLTAGE_BAND): number | null {
  if (!(nominal > 0) || values.length === 0) return null;
  const ok = values.filter((v) => Math.abs(v - nominal) <= nominal * band + 1e-9).length;
  return ok / values.length;
}
