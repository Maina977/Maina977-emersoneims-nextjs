import type { AccuracySpec } from './types';

/**
 * Arithmetic shown on the measurement pages. Every function here is
 * hand-checked in tests/measurements/calc.test.ts.
 */

/** Synchronous frequency: f = p·n/120, p = number of poles, n = speed in rpm. */
export function synchronousFrequencyHz(poles: number, rpm: number): number {
  return (poles * rpm) / 120;
}

/** Synchronous speed for a given frequency: n = 120·f/p. */
export function synchronousSpeedRpm(poles: number, hz: number): number {
  return (120 * hz) / poles;
}

/**
 * Half-width `a` of the accuracy limits for one reading.
 * - '±(% of reading + digits)': a = reading × % / 100 + digits × resolution
 * - '±(% of reading or absolute, whichever is greater)'
 */
export function specHalfWidth(reading: number, spec: AccuracySpec): number {
  if (spec.form === 'pct+digits') {
    return (Math.abs(reading) * spec.pctOfReading) / 100 + spec.digits * spec.resolution;
  }
  return Math.max((Math.abs(reading) * spec.pctOfReading) / 100, spec.absolute);
}

/** GUM 4.3.7: limits ±a with a rectangular distribution give u = a/√3. */
export function standardUncertainty(a: number): number {
  return a / Math.sqrt(3);
}

/** GUM 6.3.3: expanded uncertainty U = k·u, k = 2 for about 95 %. */
export function expandedUncertainty(u: number, k = 2): number {
  return k * u;
}

export interface UncertaintyResult {
  a: number;
  u: number;
  U: number;
  low: number;
  high: number;
}

export function uncertaintyFor(reading: number, spec: AccuracySpec): UncertaintyResult {
  const a = specHalfWidth(reading, spec);
  const u = standardUncertainty(a);
  const U = expandedUncertainty(u);
  return { a, u, U, low: reading - U, high: reading + U };
}

/** Round to n significant figures, for displaying uncertainties. */
export function sig(x: number, n = 2): number {
  if (x === 0) return 0;
  const p = Math.ceil(Math.log10(Math.abs(x)));
  const f = 10 ** (n - p);
  return Math.round(x * f) / f;
}

/** Three-phase current from apparent power: I = S / (√3 · V_LL). */
export function threePhaseCurrentA(kva: number, lineVolts: number): number {
  return (kva * 1000) / (Math.sqrt(3) * lineVolts);
}

/** Simple PV temperature correction: Voc(T) = Voc,STC × (1 + β·(T − 25)), β in %/°C. */
export function vocAtTemp(vocStc: number, betaPctPerC: number, cellTempC: number): number {
  return vocStc * (1 + (betaPctPerC / 100) * (cellTempC - 25));
}

/** Simple PV irradiance and temperature correction: Isc = Isc,STC × G/1000 × (1 + α·(T − 25)), α in %/°C. */
export function iscAt(iscStc: number, irradianceWm2: number, alphaPctPerC: number, cellTempC: number): number {
  return iscStc * (irradianceWm2 / 1000) * (1 + (alphaPctPerC / 100) * (cellTempC - 25));
}

/**
 * IEEE 43-2013 correction to 40 °C for THERMOPLASTIC insulation (asphaltic,
 * mostly pre-1960s): K_T = 0.5^((40 − T)/10), i.e. IR halves for every 10 °C rise.
 * R40 = K_T × R_T. Review 2026-12-06: the standard does not apply this to modern
 * thermosetting windings; see irCorrectedTo40CThermoset.
 */
export function irCorrectedTo40C(measuredMohm: number, windingTempC: number): number {
  return measuredMohm * 0.5 ** ((40 - windingTempC) / 10);
}

/**
 * IEEE 43-2013 correction to 40 °C for THERMOSETTING insulation (epoxy and
 * polyester, 1960s onward), as reported from the standard's Table 2 by the
 * insulationtesting.com clause guide: K_T = exp[B·(1/313 − 1/(T + 273))],
 * B = 1245 for 10–40 °C and 4230 for 40–85 °C. Reproduces Table 2:
 * 10 °C 0.7, 20 °C 0.8, 30 °C 0.9, 50 °C 1.5, 60 °C 2.3, 70 °C 3.3, 80 °C 4.6.
 * (The guide prints the bracket with the opposite sign; only this sign
 * reproduces its own table.)
 */
export function irThermosetKt(windingTempC: number): number {
  const b = windingTempC <= 40 ? 1245 : 4230;
  return Math.exp(b * (1 / 313 - 1 / (windingTempC + 273)));
}

export function irCorrectedTo40CThermoset(measuredMohm: number, windingTempC: number): number {
  return measuredMohm * irThermosetKt(windingTempC);
}

/** Polarisation index PI = IR(10 min) / IR(1 min). */
export function polarisationIndex(ir10: number, ir1: number): number {
  return ir10 / ir1;
}

/**
 * Trojan Battery User's Guide: add 0.004 to the hydrometer reading for every
 * 10 °F above 80 °F, subtract 0.004 for every 10 °F below.
 */
export function sgCorrectedTrojan(readingSg: number, electrolyteTempF: number): number {
  return readingSg + 0.004 * ((electrolyteTempF - 80) / 10);
}

export function fToC(f: number): number {
  return ((f - 32) * 5) / 9;
}

/** Fall-of-potential: potential probe at 61.8 % of the distance to the current probe. */
export function potentialProbeDistance(currentProbeDistanceM: number): number {
  return 0.618 * currentProbeDistanceM;
}

/** TT system: maximum electrode resistance RA = 50 V / IΔn. */
export function maxTTElectrodeOhm(residualMilliamps: number, touchVolts = 50): number {
  return touchVolts / (residualMilliamps / 1000);
}

/** Percentage band around a nominal value. */
export function band(nominal: number, pct: number): [number, number] {
  return [nominal * (1 - pct / 100), nominal * (1 + pct / 100)];
}
