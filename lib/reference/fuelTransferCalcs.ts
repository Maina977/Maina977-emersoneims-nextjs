/**
 * Automatic diesel fuel transfer (reserve tank → generator base tank) calculations for the fuel transfer drawing
 * sheet on /solutions/diesel-automation (owner 2026-12-18: illustrate each function of the system, how it works and
 * how it is used). One source for every number the sheet prints; hand-checked in
 * tests/regression/fuel-transfer-sheet-2026-12-18.test.tsx.
 *
 * Fuel use comes from the same diesel-set fit the fuel-cost articles use (lib/blog/workedExamples.ts fuelLph):
 * L/h ≈ 0.273 × kW output + 0.033 × kW rated. Use the engine maker's fuel curve for a real project.
 */
import { fuelLph } from '@/lib/blog/workedExamples';
import { bundLitres } from '@/lib/reference/equipmentCalcs';

/** Diesel density used for the pump power estimate, kg/m³ (EN 590 diesel: 820–845 kg/m³ at 15 °C). */
export const DIESEL_DENSITY = 840;
export const G = 9.81;

/** The worked example of the sheet: a 1,250 kVA standby set with a 1,000 L base tank and a 10,000 L reserve tank. */
export const FT_EXAMPLE = {
  kVA: 1250, pf: 0.8, load: 1,
  baseTankL: 1000, reserveTankL: 10000,
  pumpLpm: 40,            // delivered flow per pump (duty or standby), L/min
  headM: 15,              // total head (static lift + pipe and fitting losses), m, to be confirmed on site
  pumpEff: 0.4,           // small self-priming transfer pump overall efficiency (assumed)
  pipeIdMm: 36.0,         // DN32 medium-series steel tube 42.4 × 3.2 mm → 36.0 mm bore
  kFactor: 100,           // flow meter pulses per litre (from the meter's calibration certificate; illustrative)
} as const;

/** Base tank setpoints, % of the base tank's usable capacity, and what the controls do there. */
export const BASE_SETPOINTS = [
  { pct: 90, action: 'HH: emergency transfer shutdown and overfill alarm (independent switch, hard-wired)' },
  { pct: 80, action: 'Normal pump stop and valve closure' },
  { pct: 35, action: 'Start automatic fuel transfer' },
  { pct: 20, action: 'Critical low-fuel alarm' },
] as const;
/** Reserve tank setpoints, % of the reserve tank's usable capacity. */
export const RESERVE_SETPOINTS = [
  { pct: 90, action: 'Maximum normal filling level (delivery stops here)' },
  { pct: 20, action: 'Order diesel: notify management' },
  { pct: 10, action: 'Transfer pumps disabled: dry-running protection' },
] as const;

export const litresAt = (tankL: number, pct: number): number => (tankL * pct) / 100;

/** Generator fuel use at a load fraction, L/h, from the site's diesel-set fit. */
export function genLph(kVA: number, pf: number, load: number): number {
  const kW = kVA * pf;
  return fuelLph(load * kW, kW);
}

/** Time to refill the base tank from startL to stopL while the set keeps running, minutes. null if the pump
 *  cannot keep ahead of the engine. */
export function refillMinutes(startL: number, stopL: number, pumpLpm: number, genLpm: number): number | null {
  const net = pumpLpm - genLpm;
  if (net <= 0) return null;
  return (stopL - startL) / net;
}

/** Hydraulic power ρ g Q H (W) and shaft power at the pump efficiency (W). */
export function pumpPowerW(lpm: number, headM: number, eff: number): { hydraulicW: number; shaftW: number } {
  const q = lpm / 60000; // m³/s
  const hydraulicW = DIESEL_DENSITY * G * q * headM;
  return { hydraulicW, shaftW: hydraulicW / eff };
}

/** Mean velocity in a round pipe, m/s. */
export function pipeVelocity(lpm: number, idMm: number): number {
  const q = lpm / 60000;
  const r = idMm / 2000;
  return q / (Math.PI * r * r);
}

/** Level in % from a 4–20 mA transmitter signal; null outside 3.6–21 mA, the usual failure-signal limits
 *  (broken wire, failed sensor): the PLC then treats the transmitter as failed and inhibits automatic transfer. */
export function pctFromMa(mA: number): number | null {
  if (!(mA >= 3.6 && mA <= 21)) return null;
  return Math.min(100, Math.max(0, ((mA - 4) / 16) * 100));
}
export const maFromPct = (pct: number): number => 4 + (16 * pct) / 100;

/** Litres measured by a pulse-output flow meter. */
export const litresFromPulses = (pulses: number, kFactor: number): number => pulses / kFactor;

/** Every figure of the worked example, in one place. */
export function fuelTransferExample(e = FT_EXAMPLE) {
  const lph = genLph(e.kVA, e.pf, e.load);
  const lpm = lph / 60;
  const startL = litresAt(e.baseTankL, 35), stopL = litresAt(e.baseTankL, 80);
  const hhL = litresAt(e.baseTankL, 90), critL = litresAt(e.baseTankL, 20);
  const reserveTopL = litresAt(e.reserveTankL, 90), reserveDryL = litresAt(e.reserveTankL, 10), reserveOrderL = litresAt(e.reserveTankL, 20);
  const batch = stopL - startL;
  const fill = refillMinutes(startL, stopL, e.pumpLpm, lpm) ?? Number.NaN;
  const power = pumpPowerW(e.pumpLpm, e.headM, e.pumpEff);
  const usableReserve = reserveTopL - reserveDryL;
  return {
    lph, lpm, startL, stopL, hhL, critL, batch, fill, power,
    netLpm: e.pumpLpm - lpm,
    pumpToGen: e.pumpLpm / lpm,
    velocity: pipeVelocity(e.pumpLpm, e.pipeIdMm),
    reserveTopL, reserveDryL, reserveOrderL, usableReserve,
    reserveHours: usableReserve / lph,
    baseHours: (stopL - critL) / lph,            // from the normal stop level to the critical alarm, no transfer
    batchesPerReserve: usableReserve / batch,
    bundL: bundLitres(e.reserveTankL),
    transferredL: e.pumpLpm * fill,          // what the flow meter records: the net gain plus what the engine burned meanwhile
    burnedDuringL: lpm * fill,
    pulses: e.pumpLpm * fill * e.kFactor,
  };
}
