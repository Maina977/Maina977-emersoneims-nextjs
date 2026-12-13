/**
 * Marine Oracle calculators (2026-12-13). Pure functions; every formula has a
 * hand-worked example beside it, and the tests check those examples.
 */

/** Resistivity of copper at 20 °C, ohm·mm²/m. */
export const RHO_CU = 0.0172;

/** Standard metric cable sizes, mm². */
export const CABLE_SIZES = [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120] as const;

export interface Load { name: string; watts: number; hoursPerDay: number; ac?: boolean }

/**
 * Daily amp-hours drawn from the battery bank.
 * DC loads: W x h / V. AC loads run through the inverter, so divide by its efficiency.
 * Example: 12 V bank, fridge 45 W x 24 h DC = 1,080 Wh; laptop 60 W x 3 h AC at 90 % = 200 Wh.
 * Total 1,280 Wh / 12 V = 106.7 Ah a day.
 */
export function dailyAh(loads: readonly Load[], bankVolts: number, inverterEff = 0.9): number {
  const wh = loads.reduce((s, l) => s + (l.watts * l.hoursPerDay) / (l.ac ? inverterEff : 1), 0);
  return wh / bankVolts;
}

/**
 * Battery bank needed: daily Ah x days between charges / usable depth of discharge.
 * Example: 106.7 Ah a day, 2 days, lead-acid at 50 % usable: 106.7 x 2 / 0.5 = 426.7 Ah.
 * The same with lithium iron phosphate at 80 %: 266.7 Ah.
 */
export function bankAh(dailyAhNeed: number, days: number, usableFraction: number): number {
  return (dailyAhNeed * days) / usableFraction;
}

/**
 * Cable cross-section for a DC run so the voltage drop stays within the limit.
 * A = 2 x L x I x rho / (V x drop). L is the one-way length: the current goes out and back.
 * Example: 20 A, 5 m one way, 12 V, 3 %: 2 x 5 x 20 x 0.0172 / (12 x 0.03) = 3.44 / 0.36 = 9.56 mm2, so 10 mm2.
 */
export function cableMm2(amps: number, oneWayM: number, volts: number, dropFraction: number): { exact: number; size: number | null; dropV: number } {
  const exact = (2 * oneWayM * amps * RHO_CU) / (volts * dropFraction);
  const size = CABLE_SIZES.find((s) => s >= exact) ?? null;
  const dropV = size ? (2 * oneWayM * amps * RHO_CU) / size : NaN;
  return { exact, size, dropV };
}

/**
 * Solar array to replace the daily use.
 * Wp = daily Wh / (peak sun hours x planning factor). The factor allows for heat, flat
 * mounting, shading from the rig and controller losses (our planning figure: 0.75).
 * Example: 1,280 Wh a day, 5 sun hours, 0.75: 1,280 / 3.75 = 341 Wp.
 */
export function solarWp(dailyWh: number, sunHours = 5, factor = 0.75): number {
  return dailyWh / (sunHours * factor);
}

/**
 * Inverter: continuous rating with 25 % headroom, and the battery current at full output.
 * Example: 1,500 W of loads on 12 V at 90 %: rating 1,875 W; DC current 1,500 / (12 x 0.9) = 138.9 A.
 */
export function inverterSize(continuousW: number, bankVolts: number, eff = 0.9): { ratingW: number; dcAmps: number } {
  return { ratingW: continuousW * 1.25, dcAmps: continuousW / (bankVolts * eff) };
}

/** Inches in a nautical mile divided by 60 (min/h): 6,076.12 ft x 12 / 60 = 1,215.2. */
export const IN_PER_NM_PER_MIN = 1215.2;

/**
 * Propeller theoretical speed and slip.
 * Theoretical knots = pitch (in) x engine rpm / gear ratio / 1,215.2.
 * Example: 21 in pitch, 5,000 rpm, 2.0:1: 21 x 5,000 / 2 / 1,215.2 = 43.2 kn. At 35 kn measured,
 * slip = 1 - 35 / 43.2 = 19 %.
 */
export function propSlip(pitchIn: number, rpm: number, gearRatio: number, measuredKn: number): { theoreticalKn: number; slip: number } {
  const theoreticalKn = (pitchIn * rpm) / gearRatio / IN_PER_NM_PER_MIN;
  return { theoreticalKn, slip: 1 - measuredKn / theoreticalKn };
}

/**
 * Displacement hull speed: 1.34 x square root of waterline length in feet.
 * Example: 10 m waterline = 32.81 ft; sqrt = 5.728; x 1.34 = 7.68 kn.
 */
export function hullSpeedKn(waterlineM: number): number {
  return 1.34 * Math.sqrt(waterlineM * 3.28084);
}

/**
 * Fuel burn rough guide at a given output. Diesel about 210 g/kWh / 840 g/L = 0.25 L/kWh;
 * petrol about 304 g/kWh / 740 g/L = 0.41 L/kWh. Real burn depends on hull, load and propeller.
 * Example: diesel producing 100 kW: 25 L/h.
 */
export function fuelLph(kWOutput: number, fuel: 'diesel' | 'petrol'): number {
  return kWOutput * (fuel === 'diesel' ? 0.25 : 0.41);
}

/**
 * Range by the rule of thirds: a third out, a third back, a third in reserve.
 * Example: 400 L tank, 25 L/h at 8 kn: usable for the trip 400 x 2/3 = 266.7 L, 10.7 h, 85.3 nm
 * of running (so about 42 nm out and back).
 */
export function rangeNm(tankL: number, lph: number, knots: number): { hours: number; nm: number; radiusNm: number } {
  const hours = (tankL * (2 / 3)) / lph;
  const nm = hours * knots;
  return { hours, nm, radiusNm: nm / 2 };
}

/**
 * Batteries in series and parallel. n in each series string, s strings in parallel.
 * Example: four 6 V 225 Ah batteries as two strings of two: 12 V, 450 Ah, 5,400 Wh.
 */
export function bankArrangement(cellVolts: number, cellAh: number, inSeries: number, strings: number): { volts: number; ah: number; wh: number; count: number } {
  const volts = cellVolts * inSeries;
  const ah = cellAh * strings;
  return { volts, ah, wh: volts * ah, count: inSeries * strings };
}

/**
 * Hours to recharge a lead-acid bank: Ah to put back x 1.2 (charging losses) / charger amps,
 * plus a slow absorption stage at the end. Example: 200 Ah used, 40 A charger: 200 x 1.2 / 40 = 6 h.
 */
export function rechargeHours(ahUsed: number, chargerA: number, chemistry: 'lead' | 'lithium'): number {
  return (ahUsed * (chemistry === 'lead' ? 1.2 : 1.05)) / chargerA;
}

/** Rested 12 V lead-acid voltage to state of charge (multiply by 2 for 24 V). */
export const LEAD_SOC_12V: readonly { volts: number; soc: number }[] = [
  { volts: 12.7, soc: 100 }, { volts: 12.4, soc: 75 }, { volts: 12.2, soc: 50 }, { volts: 12.0, soc: 25 }, { volts: 11.9, soc: 0 },
];

export function leadSoc(restedVolts: number, bankVolts: 12 | 24): number {
  const v = bankVolts === 24 ? restedVolts / 2 : restedVolts;
  const t = LEAD_SOC_12V;
  if (v >= t[0].volts) return 100;
  if (v <= t[t.length - 1].volts) return 0;
  for (let i = 0; i < t.length - 1; i++) {
    const a = t[i], b = t[i + 1];
    if (v <= a.volts && v >= b.volts) return b.soc + ((v - b.volts) / (a.volts - b.volts)) * (a.soc - b.soc);
  }
  return 0;
}

export interface HinReading { valid: boolean; maker: string; serial: string; month: string | null; yearBuilt: number | null; modelYear: number | null; country: string | null; notes: string[] }

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/**
 * Hull identification number, current format: 3-letter maker code, 5-character serial,
 * month letter (A = January ... L = December), last digit of the year built, 2-digit model year.
 * European boats put a 2-letter country code (and often a dash) in front: 14 characters.
 * The year digit is resolved against the model year (built in the model year or the year before).
 * Example: ABC45678C424 = maker ABC, serial 45678, built March 2024, model year 2024.
 */
export function readHin(raw: string): HinReading {
  const s = raw.toUpperCase().replace(/[\s-]/g, '');
  const notes: string[] = [];
  let country: string | null = null;
  let body = s;
  if (s.length === 14 && /^[A-Z]{2}/.test(s)) { country = s.slice(0, 2); body = s.slice(2); }
  const bad: HinReading = { valid: false, maker: '', serial: '', month: null, yearBuilt: null, modelYear: null, country, notes };
  if (body.length !== 12) { notes.push(`A hull number has 12 characters (14 with a country code); this one has ${s.length}.`); return bad; }
  const m = /^([A-Z]{3})([A-Z0-9]{5})([A-L])(\d)(\d{2})$/.exec(body);
  if (!m) { notes.push('The characters are not in the usual order: 3 letters, 5 letters or digits, a month letter A to L, then 3 digits. Older boats (built before about 1985) used other layouts.'); return bad; }
  const [, maker, serial, mon, yd, my] = m;
  const myNum = Number(my);
  const modelYear = myNum >= 70 ? 1900 + myNum : 2000 + myNum;
  let yearBuilt = modelYear - (modelYear % 10) + Number(yd);
  if (yearBuilt > modelYear) yearBuilt -= 10;
  if (modelYear - yearBuilt > 1) notes.push('The year built is more than a year before the model year: check the number on the transom.');
  if (/[IOQ]/.test(serial)) notes.push('The serial contains I, O or Q, which are not normally used: check for a misread 1 or 0.');
  return { valid: true, maker, serial, month: MONTHS[mon.charCodeAt(0) - 65], yearBuilt, modelYear, country, notes };
}
