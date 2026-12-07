/**
 * Live-reading analysis (Generator Oracle Phase B, 2026-12-08). Pure functions, no I/O.
 *
 * Only measured facts and standard definitions are computed here; no pass/fail limit is invented:
 *  - Speed / frequency band: (highest - lowest) / rated x 100 over the samples (the steady-state band as
 *    ISO 8528-5 defines it; the band a set must hold depends on its performance class, entered by the user).
 *  - Governor error: actual speed - governor desired speed (J1939 SPN 190 vs SPN 515).
 *  - Voltage unbalance: largest deviation from the average / average x 100 (NEMA MG 1 definition).
 *  - Cylinder tests: each reading against the maker's limits the user enters, plus the spread
 *    (highest - lowest) / highest x 100.
 */

export interface Band { samples: number; mean: number; min: number; max: number; bandPct: number | null }

/** Steady-state band of a series against a rated value. Needs at least 5 samples. */
export function steadyBand(values: number[], rated: number): Band | null {
  const v = values.filter((x) => Number.isFinite(x));
  if (v.length < 5) return null;
  const min = Math.min(...v), max = Math.max(...v);
  const mean = v.reduce((a, b) => a + b, 0) / v.length;
  return { samples: v.length, mean: r2(mean), min: r2(min), max: r2(max), bandPct: rated > 0 ? r2(((max - min) / rated) * 100) : null };
}

/** NEMA MG 1 voltage unbalance, %, from three phase voltages. */
export function voltageUnbalancePct(v: number[]): number | null {
  const x = v.filter((n) => Number.isFinite(n) && n > 0);
  if (x.length !== 3) return null;
  const avg = (x[0] + x[1] + x[2]) / 3;
  return r2((Math.max(...x.map((n) => Math.abs(n - avg))) / avg) * 100);
}

export function governorError(actualRpm: number | null, desiredRpm: number | null): number | null {
  if (actualRpm == null || desiredRpm == null) return null;
  return r2(actualRpm - desiredRpm);
}

/** Findings for the speed sensor (MPU) from controller alarms, J1939 codes and the speed reading itself. */
export function mpuFindings(o: { activeAlarmNames: string[]; dtcSpns: number[]; speedStatus?: 'error' | 'not available' | 'sentinel' | null }): string[] {
  const f: string[] = [];
  for (const n of o.activeAlarmNames) if (/magnetic pick ?up|loss of speed sensing|loss of ac speed/i.test(n)) f.push(`Controller alarm: ${n}.`);
  if (o.dtcSpns.includes(190)) f.push('The engine ECU reports a fault code on engine speed (SPN 190).');
  if (o.speedStatus === 'error' || o.speedStatus === 'sentinel') f.push('The engine-speed reading itself is flagged as an error or a sensor fault.');
  return f;
}

/** Sensor / sender faults: controller alarms naming a sender, sensor or open circuit, plus J1939 values flagged as errors. */
export function sensorFindings(o: { activeAlarmNames: string[]; erroredParams: string[] }): string[] {
  const f = o.activeAlarmNames.filter((n) => /sender|sensor|open circuit|transducer/i.test(n)).map((n) => `Controller alarm: ${n}.`);
  for (const p of o.erroredParams) f.push(`The ECU flags "${p}" as an error (sensor or circuit fault).`);
  return f;
}

export type TestKind = 'compression' | 'injector-opening' | 'pump-delivery';
export interface CylinderResult { cylinder: number; value: number; verdict: 'pass' | 'fail' | 'no limit'; note: string }
export interface CylinderReport { results: CylinderResult[]; spreadPct: number | null; spreadVerdict: 'pass' | 'fail' | 'no limit'; lowest: number | null; highest: number | null }

/**
 * Compares per-cylinder readings with the maker's limits (entered by the user, from the manual).
 * min / max: absolute limits (either may be absent); maxSpreadPct: the maker's allowed spread, if it gives one.
 */
export function cylinderReport(values: (number | null)[], lim: { min?: number | null; max?: number | null; maxSpreadPct?: number | null }): CylinderReport {
  const results: CylinderResult[] = [];
  const got: number[] = [];
  values.forEach((v, i) => {
    if (v == null || !Number.isFinite(v)) return;
    got.push(v);
    const hasLimit = lim.min != null || lim.max != null;
    const low = lim.min != null && v < lim.min, high = lim.max != null && v > lim.max;
    results.push({
      cylinder: i + 1, value: v,
      verdict: !hasLimit ? 'no limit' : low || high ? 'fail' : 'pass',
      note: low ? `below the maker's minimum ${lim.min}` : high ? `above the maker's maximum ${lim.max}` : '',
    });
  });
  if (!got.length) return { results, spreadPct: null, spreadVerdict: 'no limit', lowest: null, highest: null };
  const lo = Math.min(...got), hi = Math.max(...got);
  const spreadPct = got.length > 1 && hi > 0 ? r2(((hi - lo) / hi) * 100) : null;
  const spreadVerdict = spreadPct == null || lim.maxSpreadPct == null ? 'no limit' : spreadPct > lim.maxSpreadPct ? 'fail' : 'pass';
  return { results, spreadPct, spreadVerdict, lowest: lo, highest: hi };
}

const r2 = (x: number) => Math.round(x * 100) / 100;
