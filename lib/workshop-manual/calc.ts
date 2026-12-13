/**
 * Workshop Manual calculators (2026-12-13). Pure functions, hand-checked in
 * tests/regression/workshop-manual-calc-2026-12-13.test.ts.
 *
 * The technician enters what they measured and the limits from the machine's own manual; these
 * functions do the arithmetic and say pass or fail. Where a published standard sets the limit
 * (insulation, marine voltage drop, battery load test, CAN termination) the value comes from
 * ./standards. Nothing here invents a maker's wear limit.
 */
import { BATTERY_12V, CAN, COPPER, IR_MIN, IR_TEST_VOLTAGE, PI_IGNORE_ABOVE_MOHM, PI_MIN, RATIOMETRIC } from './standards';

const r3 = (x: number) => Math.round(x * 1000) / 1000;
const r2 = (x: number) => Math.round(x * 100) / 100;
const finite = (...xs: number[]) => xs.every((x) => Number.isFinite(x));

/* ---------- cylinder bore ---------- */

/** Bore readings in mm at three depths, each across the thrust axis (A, at right angles to the crank) and along the crank (B). */
export interface BoreReadings { top: [number, number]; mid: [number, number]; bottom: [number, number] }

export interface BoreResult {
  maxDia: number;
  /** Largest diameter minus the standard (new) bore diameter. */
  wear: number | null;
  /** Largest difference between depths in the same direction. */
  taper: number;
  /** Largest difference between the two directions at the same depth (out of round). */
  ovality: number;
  verdict: 'within limits' | 'over a limit' | 'enter the limits';
  over: string[];
}

export function boreCheck(b: BoreReadings, standardDia?: number, limits?: { wear?: number; taper?: number; ovality?: number }): BoreResult {
  const rows = [b.top, b.mid, b.bottom];
  const all = rows.flat();
  if (!finite(...all)) throw new Error('Enter all six bore readings');
  const maxDia = Math.max(...all);
  const colA = rows.map((r) => r[0]);
  const colB = rows.map((r) => r[1]);
  const taper = Math.max(Math.max(...colA) - Math.min(...colA), Math.max(...colB) - Math.min(...colB));
  const ovality = Math.max(...rows.map((r) => Math.abs(r[0] - r[1])));
  const wear = standardDia != null && Number.isFinite(standardDia) ? maxDia - standardDia : null;
  const over: string[] = [];
  if (limits?.wear != null && wear != null && wear > limits.wear) over.push('wear');
  if (limits?.taper != null && taper > limits.taper) over.push('taper');
  if (limits?.ovality != null && ovality > limits.ovality) over.push('out of round');
  const anyLimit = limits && (limits.wear != null || limits.taper != null || limits.ovality != null);
  return {
    maxDia: r3(maxDia), wear: wear == null ? null : r3(wear), taper: r3(taper), ovality: r3(ovality),
    verdict: !anyLimit ? 'enter the limits' : over.length ? 'over a limit' : 'within limits', over,
  };
}

/** Ring end gap grows by π × the increase in bore diameter (the ring's circumference follows the bore). */
export function ringGapAfterWear(gapAtStandardBore: number, boreIncrease: number): number {
  return r3(gapAtStandardBore + Math.PI * boreIncrease);
}

/* ---------- running clearances ---------- */

/** Clearance = bore (housing, bearing or liner) − shaft (journal or piston). */
export function clearance(boreDia: number, shaftDia: number, min?: number, max?: number) {
  if (!finite(boreDia, shaftDia)) throw new Error('Enter both diameters');
  const c = r3(boreDia - shaftDia);
  let verdict: 'within limits' | 'too tight' | 'too loose' | 'enter the limits' = 'enter the limits';
  if (min != null || max != null) verdict = min != null && c < min ? 'too tight' : max != null && c > max ? 'too loose' : 'within limits';
  return { clearance: c, verdict };
}

/** Journal out of round and taper from readings in mm: two directions at each end. */
export function journalCheck(endA: [number, number], endB: [number, number], minDia?: number) {
  if (!finite(...endA, ...endB)) throw new Error('Enter all four journal readings');
  const ovality = Math.max(Math.abs(endA[0] - endA[1]), Math.abs(endB[0] - endB[1]));
  const taper = Math.max(Math.abs(endA[0] - endB[0]), Math.abs(endA[1] - endB[1]));
  const smallest = Math.min(...endA, ...endB);
  return { ovality: r3(ovality), taper: r3(taper), smallest: r3(smallest), undersize: minDia != null ? smallest < minDia : null };
}

/* ---------- piston and liner heights ---------- */

/**
 * Piston protrusion (or recess) above the block deck, several readings per cylinder.
 * Head gaskets are often sold in grades by protrusion: give the grade table from the manual
 * as upper bounds and the function picks the grade for the HIGHEST piston, as the manuals require.
 */
export function pistonProtrusion(readingsByCyl: number[][], grades?: { upTo: number; grade: string }[]) {
  const perCyl = readingsByCyl.map((rs) => {
    if (!rs.length || !finite(...rs)) throw new Error('Enter at least one reading for every cylinder');
    return r3(rs.reduce((a, b) => a + b, 0) / rs.length);
  });
  const highest = Math.max(...perCyl);
  const sorted = grades ? [...grades].sort((a, b) => a.upTo - b.upTo) : [];
  const g = sorted.find((x) => highest <= x.upTo) ?? null;
  return { perCyl, highest: r3(highest), grade: g ? g.grade : null, outOfTable: !!grades && !g };
}

/** Wet or dry liner height above the deck: each liner's average, and the step between neighbours. */
export function linerProtrusion(readingsByCyl: number[][], limits?: { min?: number; max?: number; maxStepAdjacent?: number; maxSpreadOneLiner?: number }) {
  const per = readingsByCyl.map((rs) => {
    if (!rs.length || !finite(...rs)) throw new Error('Enter at least one reading for every liner');
    return { avg: r3(rs.reduce((a, b) => a + b, 0) / rs.length), spread: r3(Math.max(...rs) - Math.min(...rs)) };
  });
  const steps = per.slice(1).map((p, i) => r3(Math.abs(p.avg - per[i].avg)));
  const faults: string[] = [];
  per.forEach((p, i) => {
    if (limits?.min != null && p.avg < limits.min) faults.push(`liner ${i + 1} too low`);
    if (limits?.max != null && p.avg > limits.max) faults.push(`liner ${i + 1} too high`);
    if (limits?.maxSpreadOneLiner != null && p.spread > limits.maxSpreadOneLiner) faults.push(`liner ${i + 1} uneven around its flange`);
  });
  steps.forEach((s, i) => { if (limits?.maxStepAdjacent != null && s > limits.maxStepAdjacent) faults.push(`step between liners ${i + 1} and ${i + 2}`); });
  return { per, steps, faults };
}

/* ---------- gears, clutches and bearings ---------- */

/** Backlash read with the dial at radius rMeasured, converted to the pitch circle (radius rPitch). */
export function backlashAtPitch(reading: number, rMeasured: number, rPitch: number) {
  if (!finite(reading, rMeasured, rPitch) || rMeasured <= 0 || rPitch <= 0) throw new Error('Enter the reading and both radii');
  return r3(reading * (rPitch / rMeasured));
}

/** Pitch radius of a spur gear: module × teeth ÷ 2 (mm). */
export const pitchRadius = (moduleMm: number, teeth: number) => r3((moduleMm * teeth) / 2);

/**
 * Wet multi-plate clutch pack clearance (piston stroke). If out of range, the difference tells you
 * how much thicker or thinner the selective part (pressure plate, end plate or snap ring) must be.
 */
export function clutchPackClearance(measured: number, min: number, max: number) {
  if (!finite(measured, min, max) || min > max) throw new Error('Enter the measured clearance and the limits from the manual');
  const target = (min + max) / 2;
  if (measured < min) return { verdict: 'too tight' as const, change: r3(measured - target), advice: `Fit a selective part ${r3(target - measured)} mm thinner (or check for a wrong or extra plate).` };
  if (measured > max) return { verdict: 'too loose' as const, change: r3(measured - target), advice: `Fit a selective part ${r3(measured - target)} mm thicker, or renew worn friction discs if they are under their minimum thickness.` };
  return { verdict: 'within limits' as const, change: 0, advice: 'Clearance correct: air-check the piston before closing up.' };
}

/** Friction disc and steel plate wear: thickness under minimum, or plate out of flat. */
export function plateCheck(discs: number[], discMin: number, steelsFlatness?: number[], flatMax?: number) {
  const worn = discs.map((t, i) => ({ i: i + 1, t })).filter((d) => d.t < discMin).map((d) => d.i);
  const warped = steelsFlatness && flatMax != null ? steelsFlatness.map((f, i) => ({ i: i + 1, f })).filter((s) => s.f > flatMax).map((s) => s.i) : [];
  return { worn, warped, renewPack: worn.length > 0 || warped.length > 0 };
}

/* ---------- shaft alignment (marine couplings, pump drives) ---------- */

/** Angular misalignment from face-gap readings 180° apart, as mm per metre of shaft and mm across the face. */
export function couplingAngularity(gapTop: number, gapBottom: number, faceDiaMm: number) {
  if (!finite(gapTop, gapBottom, faceDiaMm) || faceDiaMm <= 0) throw new Error('Enter both gaps and the coupling face diameter');
  const diff = Math.abs(gapTop - gapBottom);
  return { gapDifference: r3(diff), mmPerMetre: r3((diff / faceDiaMm) * 1000), opensAt: gapTop > gapBottom ? 'top' : gapTop < gapBottom ? 'bottom' : 'even' };
}

/* ---------- electrical ---------- */

/** Copper resistance per metre at temperature t for cross-section a (mm²). */
export function copperOhmPerM(areaMm2: number, tempC = 20) {
  const { rho20, alpha } = COPPER.value;
  return (rho20 * (1 + alpha * (tempC - 20))) / areaMm2;
}

/**
 * Voltage drop for a DC circuit. lengthOneWayM is the distance from the source to the load;
 * the current flows out and back, so the conductor length is twice that.
 */
export function voltageDrop(lengthOneWayM: number, currentA: number, areaMm2: number, systemV: number, tempC = 20) {
  if (!finite(lengthOneWayM, currentA, areaMm2, systemV) || areaMm2 <= 0 || systemV <= 0) throw new Error('Enter length, current, cable size and system voltage');
  const drop = 2 * lengthOneWayM * currentA * copperOhmPerM(areaMm2, tempC);
  return { dropV: r3(drop), pct: r2((drop / systemV) * 100) };
}

/** Smallest copper area for a voltage drop limit in percent; the next standard size up is what you fit. */
export function minCableArea(lengthOneWayM: number, currentA: number, systemV: number, maxPct: number, tempC = 20) {
  const { rho20, alpha } = COPPER.value;
  const rho = rho20 * (1 + alpha * (tempC - 20));
  const area = (2 * lengthOneWayM * currentA * rho) / ((maxPct / 100) * systemV);
  const sizes = [0.5, 0.75, 1, 1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240];
  return { minArea: r3(area), fit: sizes.find((s) => s >= area) ?? null };
}

/** Insulation resistance corrected to 40 °C, assuming it halves for every 10 °C rise. */
export function irTo40C(readingMOhm: number, windingTempC: number) {
  const kt = Math.pow(0.5, (40 - windingTempC) / 10);
  return { kt: r3(kt), r40: r2(readingMOhm * kt) };
}

export type WindingKind = 'random-or-below-1kV' | 'form-wound-after-1970' | 'older-or-field';

export function insulationCheck(o: { r1: number; r10?: number; tempC: number; ratedV: number; kind: WindingKind; insulationClass: 'A' | 'B' | 'F' | 'H' }) {
  const { r40 } = irTo40C(o.r1, o.tempC);
  const min = o.kind === 'random-or-below-1kV' ? IR_MIN.value.randomWoundOrBelow1kV
    : o.kind === 'form-wound-after-1970' ? IR_MIN.value.formWoundAfter1970
    : o.ratedV / 1000 + 1;
  const pi = o.r10 != null && o.r1 > 0 ? r2(o.r10 / o.r1) : null;
  const piMin = PI_MIN.value[o.insulationClass];
  const piIgnored = r40 > PI_IGNORE_ABOVE_MOHM.value;
  const testV = IR_TEST_VOLTAGE.value.find((t) => o.ratedV <= t.upToV)!.testV;
  const irOk = r40 >= min;
  const piOk = pi == null || piIgnored ? null : pi >= piMin;
  return {
    testV, r40, min: r2(min), irOk, pi, piMin, piOk, piIgnored,
    verdict: !irOk ? 'Do not run or high-voltage test: dry the winding out and retest'
      : piOk === false ? 'Insulation resistance passes but the polarization index is low: winding is damp or dirty; clean, dry and retest'
      : 'Fit for operation on insulation resistance',
  };
}

/** Winding resistance balance between three phases, % of the average. */
export function phaseImbalance(a: number, b: number, c: number) {
  if (!finite(a, b, c) || a <= 0 || b <= 0 || c <= 0) throw new Error('Enter three phase resistances');
  const avg = (a + b + c) / 3;
  return r2(((Math.max(a, b, c) - Math.min(a, b, c)) / avg) * 100);
}

/** Expected output of a ratiometric 3-wire sensor at a given pressure, scaled to the measured supply. */
export function ratiometricExpected(pressure: number, rangeMin: number, rangeMax: number, supplyV = RATIOMETRIC.value.supplyV) {
  const { lowFrac, highFrac } = RATIOMETRIC.value;
  const f = (pressure - rangeMin) / (rangeMax - rangeMin);
  return r3(supplyV * (lowFrac + (highFrac - lowFrac) * f));
}

/** What a ratiometric signal voltage means. */
export function ratiometricRead(signalV: number, supplyV = RATIOMETRIC.value.supplyV) {
  const lo = supplyV * RATIOMETRIC.value.lowFrac;
  const hi = supplyV * RATIOMETRIC.value.highFrac;
  if (signalV < lo * 0.5) return 'Below the working band: signal shorted to ground, signal wire open (if the ECM pulls the input down), or the 5 V supply lost. Expect FMI 4.';
  if (signalV > hi + (supplyV - hi) * 0.5) return 'Above the working band: signal shorted to the 5 V supply or battery, or the sensor ground open. Expect FMI 3.';
  if (signalV < lo || signalV > hi) return 'At the edge of the working band: possible at zero or full-scale pressure; otherwise suspect a drifting sensor or a high-resistance joint. Compare with a master gauge.';
  return 'Inside the working band: wiring is likely sound; compare with a master gauge to judge the sensor.';
}

/** Frequency of a magnetic or Hall speed sensor reading a toothed wheel. */
export const pickupHz = (teeth: number, rpm: number) => r2((teeth * rpm) / 60);
/** Generator output frequency from poles and speed. */
export const generatorHz = (poles: number, rpm: number) => r2((poles * rpm) / 120);

/** CAN bus resistance (power off, measured across CAN_H and CAN_L). */
export function canResistance(ohms: number) {
  const { busOhm, terminatorOhm } = CAN.value;
  if (ohms < 5) return 'Near 0 Ω: CAN_H shorted to CAN_L. Unplug modules one at a time to find the short (often a crushed harness).';
  if (Math.abs(ohms - busOhm) <= 6) return `About ${busOhm} Ω: both ${terminatorOhm} Ω terminators present and the backbone is whole.`;
  if (Math.abs(ohms - terminatorOhm) <= 12) return `About ${terminatorOhm} Ω: only one terminator seen: one is missing, or the backbone is open between them.`;
  if (Math.abs(ohms - 40) <= 5) return 'About 40 Ω: three terminators: an extra resistor has been fitted (often in an added display or a test lead).';
  if (ohms > 1000) return 'Open: both terminators missing, or you are not on the backbone. Check the diagnostic connector pins and the backbone joints.';
  return 'Not a normal value: look for corrosion in connectors, a wrong terminator or a damaged backbone.';
}

/** 12 V battery: state of charge from rested open-circuit voltage. */
export function batteryOcv(v: number) {
  const t = BATTERY_12V.value.ocv;
  if (v >= t[0].v) return 'About fully charged (flooded battery, rested). Load test it.';
  if (v >= t[1].v) return 'About 75 % charged. Charge it fully before a load test.';
  if (v >= t[2].v) return 'About 50 % charged. Charge it, then retest; a battery left like this sulphates.';
  return 'Below 50 %: charge it fully; if it will not reach 12.6 V after charging and resting, renew it.';
}

/** Load test at half CCA for 15 s: minimum voltage at the battery temperature (interpolated). */
export function batteryLoadMinV(tempC: number) {
  const pts = [...BATTERY_12V.value.loadTest.minV].sort((a, b) => a.tempC - b.tempC);
  if (tempC >= pts[pts.length - 1].tempC) return pts[pts.length - 1].v;
  if (tempC <= pts[0].tempC) return pts[0].v;
  for (let i = 1; i < pts.length; i++) {
    if (tempC <= pts[i].tempC) {
      const a = pts[i - 1], b = pts[i];
      return r2(a.v + ((b.v - a.v) * (tempC - a.tempC)) / (b.tempC - a.tempC));
    }
  }
  return pts[pts.length - 1].v;
}

export function batteryLoadTest(cca: number, minVoltageSeen: number, tempC: number) {
  const load = Math.round(cca * BATTERY_12V.value.loadTest.fractionOfCCA);
  const min = batteryLoadMinV(tempC);
  return { loadA: load, seconds: BATTERY_12V.value.loadTest.seconds, minV: min, pass: minVoltageSeen >= min };
}

/* ---------- hydraulics (plain physics; engineer's review 2026-12-13) ----------
 * Units the workshop uses: bar, L/min, cc/rev (cm³/rev), mm, kN, kW, N·m.
 * 1 bar on 1 cm² = 10 N = 0.01 kN.  1 bar × 1 L/min = 1/600 kW.  Motor torque = Δp × V / 2π.
 */

const cm2 = (diaMm: number) => (Math.PI * (diaMm / 10) ** 2) / 4;

/** Cylinder areas (cm²) and forces (kN) at a pressure; push on the full bore, pull on the annulus. */
export function cylinderForces(boreMm: number, rodMm: number, pressureBar: number) {
  if (!finite(boreMm, rodMm, pressureBar) || boreMm <= 0 || rodMm < 0 || rodMm >= boreMm || pressureBar < 0) throw new Error('Enter bore, rod (smaller than the bore) and pressure');
  const a = cm2(boreMm); const ann = a - cm2(rodMm);
  const push = (pressureBar * a) / 100; const pull = (pressureBar * ann) / 100;
  return { boreAreaCm2: r3(a), annulusCm2: r3(ann), pushKn: r2(push), pullKn: r2(pull), pushT: r2(push / 9.80665), pullT: r2(pull / 9.80665), ratio: r3(a / ann) };
}

/** Cylinder speeds (m/s) and stroke times (s) for a flow; extend on the full bore, retract on the annulus. */
export function cylinderSpeed(boreMm: number, rodMm: number, flowLmin: number, strokeMm?: number) {
  if (!finite(boreMm, rodMm, flowLmin) || boreMm <= 0 || rodMm < 0 || rodMm >= boreMm || flowLmin <= 0) throw new Error('Enter bore, rod (smaller than the bore) and flow');
  const a = cm2(boreMm); const ann = a - cm2(rodMm);
  const ext = flowLmin / (6 * a); const ret = flowLmin / (6 * ann);
  const t = (v: number) => (strokeMm != null && Number.isFinite(strokeMm) && strokeMm > 0 ? r2(strokeMm / 1000 / v) : undefined);
  return { extendMs: r3(ext), retractMs: r3(ret), extendS: t(ext), retractS: t(ret) };
}

/** Pump: theoretical flow (L/min), volumetric efficiency from a measured flow, hydraulic power and shaft power. */
export function pumpCheck(ccRev: number, rpm: number, measuredLmin?: number, pressureBar?: number, overallEffPct?: number) {
  if (!finite(ccRev, rpm) || ccRev <= 0 || rpm <= 0) throw new Error('Enter the displacement and the shaft speed');
  const theo = (ccRev * rpm) / 1000;
  const q = measuredLmin != null && Number.isFinite(measuredLmin) ? measuredLmin : undefined;
  const volEffPct = q != null ? r2((q / theo) * 100) : undefined;
  const hydKw = pressureBar != null && Number.isFinite(pressureBar) ? r3((pressureBar * (q ?? theo)) / 600) : undefined;
  const shaftKw = hydKw != null && overallEffPct != null && Number.isFinite(overallEffPct) && overallEffPct > 0 ? r3(hydKw / (overallEffPct / 100)) : undefined;
  return { theoreticalLmin: r2(theo), volEffPct, hydKw, shaftKw };
}

/** Hydraulic motor: output torque (N·m) at a pressure drop and its speed (rpm) at a flow. */
export function motorCheck(ccRev: number, dpBar: number, flowLmin?: number, mechEffPct = 100, volEffPct = 100) {
  if (!finite(ccRev, dpBar, mechEffPct, volEffPct) || ccRev <= 0 || dpBar < 0 || mechEffPct <= 0 || volEffPct <= 0) throw new Error('Enter the displacement and the pressure drop');
  const torque = ((ccRev * dpBar) / (20 * Math.PI)) * (mechEffPct / 100);
  const rpm = flowLmin != null && Number.isFinite(flowLmin) ? r2(((flowLmin * 1000) / ccRev) * (volEffPct / 100)) : undefined;
  return { torqueNm: r2(torque), rpm, kw: rpm != null ? r3((torque * rpm * 2 * Math.PI) / 60000) : undefined };
}
