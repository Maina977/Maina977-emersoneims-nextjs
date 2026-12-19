/**
 * Independent audit 2026-12-06 (tool-audit-2026-12-06/AQUASCAN-AND-ORACLE.md), /diagnostics calculators:
 * O5 generator sizer, O6 pump hours, O7 unsourced prices, O9 derating/fuel/efficiency gauge, O10 Hazen-Williams.
 * Every expected value below is worked by hand in the comment next to it (not copied from the code's output).
 */
import { describe, expect, it } from 'vitest';
import {
  sizeGenerator, interpolate, nextGensetSize, ALTITUDE_DERATING, DIESEL_L_PER_KWH, DIESEL_PRICE_SOURCE, type SizingResult,
  FUEL_ASSUMPTION_LABEL, dieselPriceExpired, dieselPriceBasis,
} from '@/lib/calculators/generatorSizing';
import {
  sizeBoreholePump, hazenWilliams_m, atmosphericHead_m, surfaceSuctionLimit_m,
  type PumpDemand, type PumpBorehole, type PumpConfig,
} from '@/lib/calculators/boreholePump';
import { costLineText, marketLine } from '@/external/borehole-ai-engine/src/costSources';
import { PRICE_STATE } from '@/external/borehole-ai-engine/src/projectPricing';
import { marketRow } from '@/lib/pricing/marketReference';

/** Every number in the result is finite (no NaN / Infinity can reach the UI); null is allowed. */
function allFinite(o: unknown, path = 'r'): void {
  if (o == null || typeof o === 'string' || typeof o === 'boolean') return;
  if (typeof o === 'number') { expect(Number.isFinite(o), path).toBe(true); return; }
  if (Array.isArray(o)) { o.forEach((v, i) => allFinite(v, `${path}[${i}]`)); return; }
  for (const [k, v] of Object.entries(o as Record<string, unknown>)) allFinite(v, `${path}.${k}`);
}

const SET = { powerFactor: 0.8, safetyMargin: 25, altitude_m: 1500, ambientTemp_C: 30, runHoursPerDay: 8 };

describe('O5/O9 generator sizing (lib/calculators/generatorSizing.ts)', () => {
  it('the audit case: two 1 HP pumps and 100 W of lights → 9 kVA minimum, 10 kVA recommended (not 20), light-load warning', () => {
    // running = 750 + 750 + 100 = 1,600 W = 1.6 kW; running kVA = 1.6 / 0.8 = 2.0
    // largest starting step = 750 × (5 − 1) = 3,000 W → peak = 1.6 + 3.0 = 4.6 kW
    // derating: 1,500 m → 0.91 (table row), 30 °C → 0.98; 0.91 × 0.98 = 0.8918
    // minimum = ceil(4.6 × 1.25 / (0.8 × 0.8918)) = ceil(5.75 / 0.71344) = ceil(8.0596) = 9 kVA
    // recommended = next ladder size ≥ 9 = 10 kVA (the old code: ceil(9 × 1.2 / 10) × 10 = 20 kVA)
    // (review of e1c68a4d: the divisor is min(PF, 0.8) × derating; PF 0.8 here, so unchanged: 8.06 → 9 → 10 kVA)
    // engine load = 1.6 kW / (0.8 × 10 = 8 kW) = 20 % (< 30 % → wet-stacking warning); alternator 2.0 / 10 = 20 %
    // peak start = 5.75 / 10 = 57.5 %
    const r = sizeGenerator([
      { watts: 750, quantity: 1, startingMultiplier: 5 }, { watts: 750, quantity: 1, startingMultiplier: 5 }, { watts: 100, quantity: 1, startingMultiplier: 1 },
    ], SET) as SizingResult;
    expect(r.runningKW).toBeCloseTo(1.6, 10);
    expect(r.runningKVA).toBeCloseTo(2.0, 10);
    expect(r.peakStartKW).toBeCloseTo(4.6, 10);
    expect(r.derating).toBeCloseTo(0.8918, 10);
    expect(r.minimumKVA).toBe(9);
    expect(r.recommendedKVA).toBe(10);
    expect(r.loadPct).toBeCloseTo(20, 10);
    expect(r.alternatorPct).toBeCloseTo(20, 10);
    expect(r.startPct).toBeCloseTo(57.5, 10);
    expect(r.lightLoad).toBe(true);
    expect(r.warnings.join(' ')).toMatch(/wet stacking/);
    expect(r.warnings.join(' ')).toMatch(/set by motor starting/); // a motor step exists (3,000 W)
    // Fuel at the ACTUAL load: 20 % is below the 25 % data-sheet point → 2.5 L/h / 4 kW = 0.625 L/kWh (flagged as low):
    // 1.6 kW × 0.625 = 1.0 L/h; × 8 h = 8 L/day; × 30 = 240 L/month; × KES 224.76 = KES 53,942.40
    expect(r.fuelLPerKWh).toBeCloseTo(0.625, 10);
    expect(r.fuelLPerHour).toBeCloseTo(1.0, 10);
    expect(r.fuelLPerDay).toBeCloseTo(8, 10);
    expect(r.fuelLPerMonth).toBeCloseTo(240, 10);
    expect(r.costKesPerMonth).toBeCloseTo(53942.4, 6);
    expect(r.notes.join(' ')).toMatch(/Below 25% load/);
    allFinite(r);
  });

  it('a well-loaded set: 10 × 1.5 kW heaters → 24 kVA minimum, 25 kVA, 75 % load, no warning, data-sheet fuel', () => {
    // running 15 kW, no motor so peak 15 kW; sea level, 25 °C → derating 1.0
    // minimum = ceil(15 × 1.25 / 0.8) = ceil(23.4375) = 24 → ladder 25 kVA; engine load = 15 / (0.8 × 25 = 20 kW) = 75 %
    // fuel at 75 % = 4.1 L/h / 12 kW = 0.341667 L/kWh → 15 × 0.341667 = 5.125 L/h
    const r = sizeGenerator([{ watts: 1500, quantity: 10, startingMultiplier: 1 }], { ...SET, altitude_m: 0, ambientTemp_C: 25 }) as SizingResult;
    expect(r.minimumKVA).toBe(24);
    expect(r.recommendedKVA).toBe(25);
    expect(r.loadPct).toBeCloseTo(75, 10);
    expect(r.lightLoad).toBe(false);
    expect(r.warnings).toEqual([]);
    expect(r.fuelLPerHour).toBeCloseTo(5.125, 10);
  });

  it('review of e1c68a4d: 8 kW of heaters at PF 1.0 → 15 kVA (the kW limit is 0.8 × kVA), not 10', () => {
    // sizing PF = min(1.0, 0.8) = 0.8; sea level, 25 °C → derating 1.0
    // minimum = ceil(8 × 1.25 / (0.8 × 1.0)) = ceil(12.5) = 13 → ladder (…10, 15…) = 15 kVA
    // (old: 8 × 1.25 / 1.0 = 10 → 10 kVA = an 8 kW engine at 100 % before any margin)
    // engine load = 8 / (0.8 × 15 = 12 kW) = 66.667 %; alternator = (8 / 1.0) / 15 = 53.333 %
    const r = sizeGenerator([{ watts: 2000, quantity: 4, startingMultiplier: 1 }], { ...SET, powerFactor: 1.0, altitude_m: 0, ambientTemp_C: 25 }) as SizingResult;
    expect(r.powerFactorUsed).toBe(1.0);
    expect(r.minimumKVA).toBe(13);
    expect(r.recommendedKVA).toBe(15);
    expect(r.loadPct).toBeCloseTo(66.6667, 3);
    expect(r.alternatorPct).toBeCloseTo(53.3333, 3);
    // fuel: between 50 % (0.4) and 75 % (0.341667): 0.4 − 0.058333 × 16.6667/25 = 0.4 − 0.038889 = 0.361111 L/kWh; × 8 = 2.888889 L/h
    expect(r.fuelLPerKWh).toBeCloseTo(0.361111, 5);
    expect(r.fuelLPerHour).toBeCloseTo(2.888889, 5);
    // a PF below 0.8 is alternator-bound: 8 kW at PF 0.7 → ceil(8 × 1.25 / 0.7) = ceil(14.2857) = 15 → 15 kVA
    const lag = sizeGenerator([{ watts: 2000, quantity: 4, startingMultiplier: 1 }], { ...SET, powerFactor: 0.7, altitude_m: 0, ambientTemp_C: 25 }) as SizingResult;
    expect(lag.minimumKVA).toBe(15);
  });

  it('light-load wording: "set by motor starting" only when there is a motor step', () => {
    // 1 kW resistive, PF 0.8, sea level: minimum = ceil(1 × 1.25 / 0.8) = ceil(1.5625) = 2 → smallest ladder size 5 kVA
    // engine load = 1 / (0.8 × 5 = 4 kW) = 25 % < 30 % → light load
    const small = sizeGenerator([{ watts: 1000, quantity: 1, startingMultiplier: 1 }], { ...SET, altitude_m: 0, ambientTemp_C: 25 }) as SizingResult;
    expect(small.recommendedKVA).toBe(5);
    expect(small.loadPct).toBeCloseTo(25, 10);
    const w = small.warnings.join(' ');
    expect(w).toMatch(/5 kVA is the smallest size on the ratings ladder/);
    expect(w).not.toMatch(/motor starting/);
    // 3 kW resistive, margin 100 %, 3,000 m (0.82) and 50 °C (0.88): derating = 0.7216
    // minimum = ceil(3 × 2 / (0.8 × 0.7216)) = ceil(6 / 0.57728) = ceil(10.3936) = 11 → 15 kVA; load = 3 / 12 = 25 %
    const margin = sizeGenerator([{ watts: 3000, quantity: 1, startingMultiplier: 1 }], { ...SET, safetyMargin: 100, altitude_m: 3000, ambientTemp_C: 50 }) as SizingResult;
    expect(margin.minimumKVA).toBe(11);
    expect(margin.recommendedKVA).toBe(15);
    expect(margin.warnings.join(' ')).toMatch(/includes the safety margin and the derating/);
    expect(margin.warnings.join(' ')).not.toMatch(/motor starting/);
  });

  it('the fuel table is the Cummins C22 D5 data sheet (DS340-CPGK 8/18, prime 16 kW: 2.5/3.2/4.1/5.2 L/h), and a set figure overrides it', () => {
    // 2.5/4 = 0.625; 3.2/8 = 0.4; 4.1/12 = 0.341667; 5.2/16 = 0.325
    expect(DIESEL_L_PER_KWH.map((p) => p.x)).toEqual([25, 50, 75, 100]);
    expect(DIESEL_L_PER_KWH[0].f).toBeCloseTo(0.625, 10);
    expect(DIESEL_L_PER_KWH[1].f).toBeCloseTo(0.4, 10);
    expect(DIESEL_L_PER_KWH[2].f).toBeCloseTo(0.341667, 5);
    expect(DIESEL_L_PER_KWH[3].f).toBeCloseTo(0.325, 10);
    expect(FUEL_ASSUMPTION_LABEL).toMatch(/Cummins C22 D5 .*DS340-CPGK \(8\/18\)/);
    expect(FUEL_ASSUMPTION_LABEL).toMatch(/small sets burn more per kWh at part load/);
    // 15 kW heaters with the set's own 0.27 L/kWh: 15 × 0.27 = 4.05 L/h
    const own = sizeGenerator([{ watts: 1500, quantity: 10, startingMultiplier: 1 }], { ...SET, altitude_m: 0, ambientTemp_C: 25, fuelLPerKWh: 0.27 }) as SizingResult;
    expect(own.fuelLPerHour).toBeCloseTo(4.05, 10);
    expect(own.notes.join(' ')).toMatch(/0\.27 L\/kWh from your figure/);
  });

  it('the diesel price shows its validity, and after 14 Jan 2027 is labelled the last published price', () => {
    // valid to the end of 14 Jan 2027 in Nairobi (UTC+3) = 14 Jan 21:00 UTC
    expect(dieselPriceExpired(new Date('2027-01-14T20:59:59Z'))).toBe(false);
    expect(dieselPriceExpired(new Date('2027-01-14T21:00:00Z'))).toBe(true);
    expect(dieselPriceBasis(new Date('2026-12-20T12:00:00Z'))).toMatch(/^Valid 15 Dec 2026 to 14 Jan 2027\./);
    expect(dieselPriceBasis(new Date('2027-01-20T12:00:00Z'))).toMatch(/^Last published EPRA price we hold .*check the current EPRA price/);
    const load = [{ watts: 1500, quantity: 10, startingMultiplier: 1 }];
    const later = sizeGenerator(load, { ...SET, now: new Date('2027-01-20T12:00:00Z') }) as SizingResult;
    expect(later.notes.join(' ')).toMatch(/last published EPRA price we hold/);
    const now = sizeGenerator(load, { ...SET, now: new Date('2026-12-20T12:00:00Z') }) as SizingResult;
    expect(now.notes.join(' ')).not.toMatch(/last published/);
    const own = sizeGenerator(load, { ...SET, dieselPriceKesPerL: 240, now: new Date('2027-01-20T12:00:00Z') }) as SizingResult;
    expect(own.notes.join(' ')).not.toMatch(/last published/); // the user's own price is not flagged
  });

  it('derating is interpolated, not jumped to the next row (Nairobi ~1,661 m)', () => {
    // between 1,500 m (0.91) and 2,000 m (0.88): 0.91 − 0.03 × 161/500 = 0.91 − 0.00966 = 0.90034 (the old code gave 0.88)
    expect(interpolate(ALTITUDE_DERATING, 1661)).toBeCloseTo(0.90034, 10);
    expect(interpolate(ALTITUDE_DERATING, -50)).toBe(1.0);
    expect(interpolate(ALTITUDE_DERATING, 9000)).toBe(0.82);
    // fuel at 62.5 %: 0.4 + (0.341667 − 0.4) × 12.5/25 = 0.4 − 0.029167 = 0.370833
    expect(interpolate(DIESEL_L_PER_KWH, 62.5)).toBeCloseTo(0.370833, 5);
  });

  it('ladder: next size up; above 3,000 kVA none', () => {
    expect(nextGensetSize(9)).toBe(10);
    expect(nextGensetSize(10)).toBe(10);
    expect(nextGensetSize(301)).toBe(312);
    expect(nextGensetSize(3001)).toBeNull();
  });

  it('edge cases: no load, zero/negative/NaN watts, PF 0, a 5 MW load: null or finite, never NaN', () => {
    expect(sizeGenerator([], SET)).toBeNull();
    expect(sizeGenerator([{ watts: 0, quantity: 3, startingMultiplier: 3 }, { watts: -500, quantity: 1, startingMultiplier: 1 }, { watts: NaN, quantity: 1, startingMultiplier: 1 }], SET)).toBeNull();
    const pf0 = sizeGenerator([{ watts: 1000, quantity: 1, startingMultiplier: 1 }], { ...SET, powerFactor: 0 }) as SizingResult;
    expect(pf0.notes.join(' ')).toMatch(/0\.8 used/);
    allFinite(pf0);
    const blank = sizeGenerator([{ watts: 1000, quantity: 1, startingMultiplier: NaN }], { powerFactor: NaN, safetyMargin: NaN, altitude_m: NaN, ambientTemp_C: NaN, runHoursPerDay: NaN, dieselPriceKesPerL: NaN }) as SizingResult;
    allFinite(blank);
    // 5,000,000 W resistive: minimum = ceil(5,000 × 1.25 / (0.8 × 0.8918)) = ceil(8760.4) = 8,761 kVA → above the ladder
    const huge = sizeGenerator([{ watts: 5_000_000, quantity: 1, startingMultiplier: 1 }], SET) as SizingResult;
    expect(huge.minimumKVA).toBe(8761);
    expect(huge.recommendedKVA).toBeNull();
    expect(huge.loadPct).toBeNull();
    expect(huge.warnings.join(' ')).toMatch(/Above 3,000 kVA/);
    allFinite(huge);
    // a price of 0 gives no cost rather than KES 0
    const free = sizeGenerator([{ watts: 1000, quantity: 1, startingMultiplier: 1 }], { ...SET, dieselPriceKesPerL: 0 }) as SizingResult;
    expect(free.costKesPerMonth).toBeNull();
  });

  it('the diesel price is the EPRA Nairobi maximum for 15 Dec 2026 to 14 Jan 2027; row A19 keeps the dated November one', () => {
    expect(DIESEL_PRICE_SOURCE.kesPerL).toBe(224.76);
    expect(DIESEL_PRICE_SOURCE.label).toBe('Diesel, EPRA maximum pump price, Nairobi, 15 Dec 2026 to 14 Jan 2027');
    expect(marketRow('A19').typicalKes).toBe(227.76);
  });
});

const DEMAND: PumpDemand = { people: 10, cattle: 0, goats: 0, poultry: 0, irrigationHectares: 0, irrigationType: 'Drip', gardenArea: 50, otherDaily: 0, peakFactor: 1.5, storageDays: 2 };
const BH: PumpBorehole = { staticLevel: 30, dynamicLevel: 50, yield: 3, pipeLength: 100, pipeSize: '2"', tankElevation: 10 };
const CFG: PumpConfig = { pumpType: 'Submersible (AC)', operatingHours: 8 };

describe('O10 Hazen-Williams (SI form)', () => {
  it('Q 0.01 m³/s, D 0.1 m, L 100 m, C 150 → 1.459 m', () => {
    // hf = 10.67 · L · Q^1.852 / (C^1.852 · D^4.87)
    // Q^1.852 = 10^(−2 × 1.852) = 10^−3.704 = 1.97697e-4; D^4.87 = 10^−4.87 = 1.34896e-5
    // C^1.852 = 10^(1.852 × log10 150 = 1.852 × 2.176091 = 4.030121) = 10,718.2
    // hf = 1,067 × 1.97697e-4 / (10,718.2 × 1.34896e-5) = 0.210943 / 0.144584 = 1.4590 m
    expect(hazenWilliams_m(0.01, 0.1, 100)).toBeCloseTo(1.459, 2);
    expect(hazenWilliams_m(0, 0.1, 100)).toBe(0);
    expect(hazenWilliams_m(NaN, 0.1, 100)).toBe(0);
    expect(hazenWilliams_m(0.01, -1, 100)).toBe(0);
  });
});

describe('O6/O7/O10 borehole pump (lib/calculators/boreholePump.ts)', () => {
  it('defaults: 10 people + 50 m² garden; riser counted; motor and energy from shaft power', () => {
    // base = 10 × 150 + 50 × 5 = 1,750 L; peak = × 1.5 = 2,625 L = 2.625 m³; Q = 2.625 / 8 h = 0.328125 m³/h (< yield 3)
    // riser = pumping level 50 + 5 = 55 m; pipe = 55 + 100 = 155 m; D = 0.050 m; Q = 9.11458e-5 m³/s
    // Q^1.852 = 10^(1.852 × −4.040266) = 10^−7.482573 = 3.2918e-8; D^4.87 = 10^(4.87 × −1.30103) = 4.6131e-7
    // hf = 10.67 × 155 × 3.2918e-8 / (10,718.2 × 4.6131e-7) = 5.4441e-5 / 4.9444e-3 = 0.011011 m; +10 % fittings = 0.012112
    // TDH = 50 + 10 + 0.012112 = 60.0121 m
    // hydraulic = 1000 × 9.81 × 9.11458e-5 × 60.0121 = 53.659 W; shaft = / 0.65 = 0.082553 kW
    // motor: 1.1 × 0.082553 = 0.0908 → smallest 4-inch size 0.37 kW; input = 0.082553 / 0.8 = 0.103191 kW
    // energy = 0.103191 × 8 h = 0.82553 kWh/day
    const r = sizeBoreholePump(DEMAND, BH, CFG);
    expect(r.baseDailyL).toBe(1750);
    expect(r.peakDailyL).toBe(2625);
    expect(r.requiredFlow_m3h).toBeCloseTo(0.328125, 10);
    expect(r.pumpingHours).toBe(8);
    expect(r.riserLength_m).toBe(55);
    expect(r.pipeTotal_m).toBe(155);
    expect(r.frictionLoss_m).toBeCloseTo(0.011011, 4);
    expect(r.totalDynamicHead_m).toBeCloseTo(60.0121, 3);
    expect(r.shaft_kW).toBeCloseTo(0.082553, 5);
    expect(r.motor_kW).toBe(0.37);
    expect(r.input_kW).toBeCloseTo(0.103191, 5);
    expect(r.dailyEnergy_kWh).toBeCloseTo(0.82553, 4);
    // no tariff entered → no running cost (the old KES 25/kWh default had no source)
    expect(r.monthlyRunningCostKes).toBeNull();
    // O7: only the market-reference row B14 (installation labour, KES 20,000–60,000) is priced; the pump (0.37 kW, no row) is a quotation
    expect(r.prices.find((p) => /^Pump \(/.test(p.item))?.text).toBe('Request a quotation');
    expect(r.pricedLowKes).toBe(20000);
    expect(r.pricedHighKes).toBe(60000);
    expect(r.quotationItems.join(' ')).toMatch(/Storage tank/);
    allFinite(r);
  });

  it('with a tariff: running cost = energy × 30 × tariff', () => {
    // 0.82553 kWh/day × 30 × KES 30 = KES 742.98
    const r = sizeBoreholePump(DEMAND, BH, { ...CFG, electricityRate: 30 });
    expect(r.monthlyRunningCostKes).toBeCloseTo(742.98, 0);
  });

  it('the audit case: 100 people at 0.5 m³/h → capped at 24 h, "demand cannot be met" (it showed 45 h/day)', () => {
    // peak = 100 × 150 × 1.5 = 22,500 L = 22.5 m³; 22.5 / 0.5 = 45 h > 24 → 24 h, 0.5 × 24 = 12 m³/day, short by 10.5
    const r = sizeBoreholePump({ ...DEMAND, people: 100, gardenArea: 0 }, { ...BH, yield: 0.5 }, CFG);
    expect(r.demandMet).toBe(false);
    expect(r.pumpingHours).toBe(24);
    expect(r.maxDaily_m3).toBe(12);
    expect(r.shortfall_m3).toBeCloseTo(10.5, 10);
    expect(r.designFlow_m3h).toBe(0.5);
    expect(r.messages.join(' ')).toMatch(/Demand cannot be met from this borehole/);
    allFinite(r);
  });

  it('yield above the need in the operating hours but below the flow: longer pumping, under 24 h', () => {
    // peak 2.625 m³ at yield 0.2 m³/h → 13.125 h → shown 13.1 h
    const r = sizeBoreholePump(DEMAND, { ...BH, yield: 0.2 }, CFG);
    expect(r.demandMet).toBe(true);
    expect(r.pumpingHours).toBe(13.1);
  });

  it('yield 0, blank peak factor, negative inputs: no Infinity, no NaN', () => {
    const r0 = sizeBoreholePump(DEMAND, { ...BH, yield: 0 }, CFG);
    expect(r0.yieldValid).toBe(false);
    expect(r0.pumpingHours).toBeNull();
    expect(r0.shaft_kW).toBeNull();
    expect(r0.monthlyRunningCostKes).toBeNull();
    expect(r0.messages.join(' ')).toMatch(/tested yield/);
    allFinite(r0);
    const rNaN = sizeBoreholePump({ ...DEMAND, peakFactor: NaN, people: -5 }, { ...BH, yield: NaN, dynamicLevel: NaN, pipeLength: -10 }, { ...CFG, operatingHours: NaN, electricityRate: NaN });
    expect(rNaN.peakFactorUsed).toBe(1.5);
    expect(rNaN.baseDailyL).toBe(250); // people −5 → 0; garden 50 × 5 = 250 L
    allFinite(rNaN);
    // pumping level above static: static used
    const inv = sizeBoreholePump(DEMAND, { ...BH, staticLevel: 40, dynamicLevel: 20 }, CFG);
    expect(inv.notes.join(' ')).toMatch(/static level is used/);
  });

  it('a 1.1 kW duty prices the pump from market row B13; huge duties need a specialist', () => {
    // 30,000 L/day, peak factor 1 → 30 m³ / 8 h = 3.75 m³/h (yield 5); Q = 1.04167e-3 m³/s; pipe 155 m of 2"
    // Q^1.852 = e^(1.852 × ln 1.04167e-3 = 1.852 × −6.866933 = −12.71756) = 2.99807e-6
    // hf = 10.67 × 155 × 2.99807e-6 / 4.9444e-3 = 4.95836e-3 / 4.9444e-3 = 1.0028 m; + 10 % = 1.1031 → TDH = 61.1031 m
    // hydraulic = 9,810 × 1.04167e-3 × 61.1031 = 624.40 W; shaft = / 0.65 = 0.96061 kW; × 1.1 = 1.0567 → 1.1 kW
    const r = sizeBoreholePump({ ...DEMAND, people: 0, gardenArea: 0, otherDaily: 30000, peakFactor: 1 }, { ...BH, yield: 5 }, CFG);
    expect(r.totalDynamicHead_m).toBeCloseTo(61.103, 2);
    expect(r.shaft_kW).toBeCloseTo(0.9606, 3);
    expect(r.motor_kW).toBe(1.1);
    // B13 KES 14,000–45,000 + B14 KES 20,000–60,000 = 34,000–105,000
    expect(r.pricedLowKes).toBe(34000);
    expect(r.pricedHighKes).toBe(105000);
    const big = sizeBoreholePump({ ...DEMAND, people: 0, gardenArea: 0, otherDaily: 2_000_000, peakFactor: 1 }, { ...BH, yield: 500, dynamicLevel: 200, pipeSize: '4"' }, CFG);
    expect(big.motor_kW).toBeNull();
    expect(big.messages.join(' ')).toMatch(/specialist/);
    allFinite(big);
  });

  it('solar is sized on daily energy as well as on motor input power', () => {
    // solar DC η 0.75: shaft = 0.053659 / 0.75 = 0.071546 kW; input = / 0.8 = 0.089432 kW; energy = × 8 = 0.71546 kWh
    // energy basis: 0.71546 / (5 × 0.75) = 0.19079 kWp; power basis: 0.089432 / 0.75 = 0.11924 kWp → 0.19079
    // modules: ceil(190.79 / 550) = 1 → 0.55 kWp; C1 KES 17–30 per W × 550 W = KES 9,350–16,500
    const r = sizeBoreholePump(DEMAND, BH, { ...CFG, pumpType: 'Submersible (Solar DC)' });
    expect(r.solar?.panels).toBe(1);
    expect(r.solar?.kWp).toBeCloseTo(0.55, 10);
    const mod = r.prices.find((p) => /Solar modules/.test(p.item));
    expect(mod?.lowKes).toBe(9350);
    expect(mod?.highKes).toBe(16500);
    // a bigger daily energy needs more modules: 30 m³ at 3.75 m³/h, solar η 0.75 → shaft 0.8325 kW, input 1.0407 kW,
    // energy 8.3254 kWh → 8.3254 / 3.75 = 2.2201 kWp → ceil(2220.1 / 550) = 5 modules
    const r2 = sizeBoreholePump({ ...DEMAND, people: 0, gardenArea: 0, otherDaily: 30000, peakFactor: 1 }, { ...BH, yield: 5 }, { ...CFG, pumpType: 'Submersible (Solar DC)' });
    expect(r2.solar?.panels).toBe(5);
  });
});

describe('the components use the tested modules (no inline arithmetic left live)', () => {
  it('pump and generator calculators import the modules and no longer price per kW or per litre of tank', async () => {
    const fs = await import('node:fs');
    const pump = fs.readFileSync('components/calculators/AdvancedBoreholePumpCalculator.tsx', 'utf8');
    const gen = fs.readFileSync('components/calculators/AdvancedGeneratorCalculator.tsx', 'utf8');
    expect(pump).toMatch(/sizeBoreholePump\(demand, borehole, config\)/);
    expect(gen).toMatch(/sizeGenerator\(appliances,/);
    expect(gen).not.toMatch(/label="Efficiency"/);
    expect(gen).not.toMatch(/Optimal Size \(kVA\)/);
  });
});

describe('review of e1c68a4d: a surface pump is never sized for a lift it cannot make', () => {
  it('atmospheric head and the suction limit (ISA atmosphere; KSB approx. 8 m less a 1 m margin = 7 m at sea level)', () => {
    // sea level: 101,325 / (1,000 × 9.80665) = 10.33225 m
    expect(atmosphericHead_m(0)).toBeCloseTo(10.33225, 4);
    // 1,700 m: (1 − 2.25577e-5 × 1,700 = 0.961652)^5.25588 = e^(5.25588 × −0.0391044 = −0.205528) = 0.814201
    //          → 101,325 × 0.814201 = 82,498.9 Pa → / 9,806.65 = 8.41254 m
    expect(atmosphericHead_m(1700)).toBeCloseTo(8.41254, 3);
    // limit = 7 − (10.33225 − 8.41254 = 1.91971) = 5.0803 m
    expect(surfaceSuctionLimit_m(0)).toBeCloseTo(7, 10);
    expect(surfaceSuctionLimit_m(1700)).toBeCloseTo(5.0803, 3);
    expect(Number.isFinite(surfaceSuctionLimit_m(NaN))).toBe(true);
  });
  it('pumping level 50 m with a surface jet pump → "use a submersible", no size, no price', () => {
    const r = sizeBoreholePump(DEMAND, BH, { ...CFG, pumpType: 'Surface Jet Pump' });
    expect(r.surfacePumpTooDeep).toBe(true);
    expect(r.messages.join(' ')).toMatch(/A surface pump cannot lift from this depth: use a submersible pump/);
    expect(r.motor_kW).toBeNull();
    expect(r.shaft_kW).toBeNull();
    expect(r.input_kW).toBeNull();
    expect(r.prices).toEqual([]);
    expect(r.pricedLowKes).toBe(0);
    allFinite(r);
  });
  it('a 6 m pumping level: sized at sea level (limit 7 m), refused at 1,700 m (limit 5.08 m)', () => {
    const shallow: PumpBorehole = { ...BH, staticLevel: 3, dynamicLevel: 6 };
    const sea = sizeBoreholePump(DEMAND, { ...shallow, altitude_m: 0 }, { ...CFG, pumpType: 'Surface Jet Pump' });
    expect(sea.surfacePumpTooDeep).toBe(false);
    expect(sea.motor_kW).toBe(0.37);
    const high = sizeBoreholePump(DEMAND, { ...shallow, altitude_m: 1700 }, { ...CFG, pumpType: 'Surface Jet Pump' });
    expect(high.surfacePumpTooDeep).toBe(true);
    expect(high.messages.join(' ')).toMatch(/about 5\.1 m at this altitude/);
    // a submersible at the same 50 m is still sized (the limit applies to surface pumps only)
    expect(sizeBoreholePump(DEMAND, BH, CFG).surfacePumpTooDeep).toBe(false);
  });
});

describe('review of e1c68a4d: the AquaScan USD pump formula (reportShared.ts) never reaches a screen or PDF', () => {
  it('the pump line is priced only from market row B13 (≤ 1.1 kW) or a quotation; otherwise it reads Request a quotation', () => {
    // B13 covers a 1.5 HP (1.1 kW) 4-inch submersible only
    expect(marketLine('pump', { pumpKW: 2.2 } as never)).toBeNull();
    expect(marketLine('pump', { pumpKW: 1.1 } as never)?.refs).toEqual(['B13']);
    // an unpriced line carries the formula's USD internally, but the text shown is the request wording, never "$"
    const t = costLineText({ key: 'pump', item: 'Pump', usd: 2200, kes: null, state: 'request', priceText: PRICE_STATE.REQUEST, source: null } as never);
    expect(t.usd).toBe(PRICE_STATE.REQUEST);
    expect(JSON.stringify(t)).not.toMatch(/\$|2,?200/);
  });
});
