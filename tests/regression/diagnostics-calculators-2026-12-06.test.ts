/**
 * Independent audit 2026-12-06 (tool-audit-2026-12-06/AQUASCAN-AND-ORACLE.md), /diagnostics calculators:
 * O5 generator sizer, O6 pump hours, O7 unsourced prices, O9 derating/fuel/efficiency gauge, O10 Hazen-Williams.
 * Every expected value below is worked by hand in the comment next to it (not copied from the code's output).
 */
import { describe, expect, it } from 'vitest';
import {
  sizeGenerator, interpolate, nextGensetSize, ALTITUDE_DERATING, DIESEL_L_PER_KWH, DIESEL_PRICE_SOURCE, type SizingResult,
} from '@/lib/calculators/generatorSizing';
import { sizeBoreholePump, hazenWilliams_m, type PumpDemand, type PumpBorehole, type PumpConfig, type PumpResult } from '@/lib/calculators/boreholePump';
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
    // load = 2.0 / 10 = 20 % (< 30 % → wet-stacking warning); peak start = 5.75 / 10 = 57.5 %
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
    expect(r.startPct).toBeCloseTo(57.5, 10);
    expect(r.lightLoad).toBe(true);
    expect(r.warnings.join(' ')).toMatch(/wet stacking/);
    // Fuel at the ACTUAL load (20 % → below the 25 % row → 0.30 L/kWh, flagged as an underestimate):
    // 1.6 kW × 0.30 = 0.48 L/h; × 8 h = 3.84 L/day; × 30 = 115.2 L/month; × KES 227.76 = KES 26,237.952
    expect(r.fuelLPerKWh).toBeCloseTo(0.30, 10);
    expect(r.fuelLPerHour).toBeCloseTo(0.48, 10);
    expect(r.fuelLPerDay).toBeCloseTo(3.84, 10);
    expect(r.fuelLPerMonth).toBeCloseTo(115.2, 10);
    expect(r.costKesPerMonth).toBeCloseTo(26237.952, 6);
    expect(r.notes.join(' ')).toMatch(/Below 25% load/);
    allFinite(r);
  });

  it('a well-loaded set: 10 × 1.5 kW heaters → 24 kVA minimum, 25 kVA, 75 % load, no warning, 0.24 L/kWh', () => {
    // running 15 kW, no motor so peak 15 kW; sea level, 25 °C → derating 1.0
    // minimum = ceil(15 × 1.25 / 0.8) = ceil(23.4375) = 24 → ladder 25 kVA; load = (15 / 0.8) / 25 = 18.75 / 25 = 75 %
    // fuel at 75 % = 0.24 L/kWh → 15 × 0.24 = 3.6 L/h
    const r = sizeGenerator([{ watts: 1500, quantity: 10, startingMultiplier: 1 }], { ...SET, altitude_m: 0, ambientTemp_C: 25 }) as SizingResult;
    expect(r.minimumKVA).toBe(24);
    expect(r.recommendedKVA).toBe(25);
    expect(r.loadPct).toBeCloseTo(75, 10);
    expect(r.lightLoad).toBe(false);
    expect(r.warnings).toEqual([]);
    expect(r.fuelLPerHour).toBeCloseTo(3.6, 10);
  });

  it('derating is interpolated, not jumped to the next row (Nairobi ~1,661 m)', () => {
    // between 1,500 m (0.91) and 2,000 m (0.88): 0.91 − 0.03 × 161/500 = 0.91 − 0.00966 = 0.90034 (the old code gave 0.88)
    expect(interpolate(ALTITUDE_DERATING, 1661)).toBeCloseTo(0.90034, 10);
    expect(interpolate(ALTITUDE_DERATING, -50)).toBe(1.0);
    expect(interpolate(ALTITUDE_DERATING, 9000)).toBe(0.82);
    // fuel at 62.5 %: 0.26 − 0.02 × 12.5/25 = 0.25
    expect(interpolate(DIESEL_L_PER_KWH, 62.5)).toBeCloseTo(0.25, 10);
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

  it('the diesel price is the market-reference row A19, verbatim', () => {
    const row = marketRow('A19');
    expect(DIESEL_PRICE_SOURCE.kesPerL).toBe(row.typicalKes);
    expect(DIESEL_PRICE_SOURCE.label).toBe(row.label);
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
