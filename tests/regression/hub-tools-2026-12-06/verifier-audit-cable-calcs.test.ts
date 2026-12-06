/**
 * Audit 2026-12-06 (SOLARGENIUS-AND-HUB.md) C1–C5, C7 and the new hub calculators.
 * Every expected value is worked by hand in the comment beside it.
 */
import { describe, it, expect } from 'vitest';
import { verify, continuousW, replacementCount, batteryVoltageCheck, type QuoteLine, type Appliance, type Settings } from '@/lib/hub/verifier';
import { priceCheck } from '@/lib/hub/marketCheck';
import { sizeDcBatteryCable, groupingFactor, AMPACITY_A, CUTOFF_V } from '@/lib/hub/dcCable';
import { sizeConductor } from '@/components/solar-modules/crc/core/calculator/SolarCalculatorEngine';
import { cableRating } from '@/lib/hub/quoteAudit';
import { batteryBank, inverterSizing, batteryRuntime, hybridFuelSaving } from '@/lib/hub/calculators';
import { auditQuote, parseQuoteText, generatorCurrentA, EXAMPLE_QUOTE_TEXT, type AuditProject } from '@/lib/hub/quoteAudit';

const S: Settings = { pf: 0.8, psh: 5, nightShare: 0.5, analysisYears: 10, tariffKesPerKwh: null, budgetKes: null };
const line = (o: Partial<QuoteLine>): QuoteLine => ({ id: Math.random().toString(36), category: 'other', description: '', qty: 1, unitPriceKes: null, ...o });
const app = (o: Partial<Appliance>): Appliance => ({ id: Math.random().toString(36), label: 'x', watts: 100, hoursPerDay: 1, qty: 1, critical: false, startMult: 1, ...o });

describe('C1: kW and kVA are never added', () => {
  it('5 kW + 5 kVA at pf 0.8 = 5,000 + 4,000 = 9,000 W; a 5 kW unit alone is 5,000 W (was 3,680)', () => {
    const lines = [line({ category: 'inverter', rating: 5, ratingUnit: 'kW' }), line({ category: 'inverter', rating: 5, ratingUnit: 'kVA' })];
    expect(continuousW(lines, 'inverter', 0.8)).toBe(9000);
    expect(continuousW([lines[0]], 'inverter', 0.8)).toBe(5000);
    // pf 1 → 10,000 W; quantity counts: 2 × 5 kW = 10,000 W
    expect(continuousW(lines, 'inverter', 1)).toBe(10000);
    expect(continuousW([line({ category: 'inverter', rating: 5, ratingUnit: 'kW', qty: 2 })], 'inverter', 0.8)).toBe(10000);
  });
  it('flags an inverter smaller than the running load', () => {
    // 3 kVA × 0.8 = 2,400 W < 1,200 + 1,500 = 2,700 W
    const r = verify([app({ watts: 1200 }), app({ watts: 1500 })], [line({ category: 'inverter', rating: 3, ratingUnit: 'kVA' })], S);
    expect(r.inverterContW).toBe(2400);
    expect(r.findings.some((f) => f.severity === 'danger' && /Inverter too small/.test(f.title))).toBe(true);
    expect(r.verdict).toBe('will-not-work');
  });
});

describe('C2: battery replacements', () => {
  it('count = ceil(years / life) − 1 when life < years', () => {
    expect(replacementCount(10, 3)).toBe(3);   // years 3, 6, 9
    expect(replacementCount(10, 8)).toBe(1);   // year 8 (old code gave 0)
    expect(replacementCount(10, 5)).toBe(1);   // year 5 (year 10 is the end of the period)
    expect(replacementCount(10, 2.5)).toBe(3); // 2.5, 5, 7.5
    expect(replacementCount(10, 10)).toBe(0);
    expect(replacementCount(10, 12)).toBe(0);
    expect(replacementCount(10, 0)).toBe(0);
    expect(replacementCount(10, NaN)).toBe(0);
    expect(replacementCount(10, -3)).toBe(0);
  });
  it('the old default (KES 84,000 AGM bank, 3-year life) costs 3 × 84,000 = 252,000, not 8.1 M', () => {
    const r = verify([], [line({ category: 'battery', chemistry: 'agm', bms: 'none', unitV: 12, unitAh: 200, qty: 1, unitPriceKes: 84000 })], S);
    expect(r.lifecycle.batteryReplacements).toBe(3);
    expect(r.lifecycle.batteryReplacementKes).toBe(252000);
    expect(r.lifecycle.batteryLifeAssumed).toBe(true);
  });
  it('the user’s life overrides the assumption; no price → no cost shown', () => {
    const r = verify([], [line({ category: 'battery', chemistry: 'lfp', bms: 'integrated', unitV: 51.2, unitAh: 100, qty: 2, unitPriceKes: null, lifeYears: 4 })], S);
    expect(r.lifecycle.batteryReplacements).toBe(2); // ceil(2.5) − 1
    expect(r.lifecycle.batteryReplacementKes).toBeNull();
    expect(r.lifecycle.totalKes).toBeNull();
  });
  it('10-year total = capex + replacements + grid × years when everything is given', () => {
    // 1 kW for 10 h = 10 kWh/day → 3,650 kWh/yr; no PV; tariff 25 → 91,250/yr → 912,500 over 10 y
    // LFP 2 × 51.2 V 100 Ah at 100,000 each, life 8 → 1 replacement = 200,000; capex 200,000 → total 1,312,500
    const r = verify([app({ watts: 1000, hoursPerDay: 10 })], [line({ category: 'battery', chemistry: 'lfp', bms: 'integrated', unitV: 51.2, unitAh: 100, qty: 2, unitPriceKes: 100000 })], { ...S, tariffKesPerKwh: 25 });
    expect(r.lifecycle.gridKesPerYear).toBeCloseTo(91250, 6);
    expect(r.lifecycle.totalKes).toBeCloseTo(1312500, 6);
  });
});

describe('C3: BMS from chemistry and the user’s answer, not a product id', () => {
  it('AGM with no BMS is not a lithium-without-BMS danger; LFP with none is', () => {
    const agm = verify([], [line({ category: 'battery', chemistry: 'agm', bms: 'none', unitV: 12, unitAh: 200 })], S);
    expect(agm.findings.some((f) => /without a BMS/.test(f.title))).toBe(false);
    const lfp = verify([], [line({ category: 'battery', chemistry: 'lfp', bms: 'none', unitV: 12.8, unitAh: 100 })], S);
    expect(lfp.findings.some((f) => f.severity === 'danger' && /without a BMS/.test(f.title))).toBe(true);
    const unk = verify([], [line({ category: 'battery', chemistry: 'nmc', bms: 'unknown', unitV: 48, unitAh: 100 })], S);
    expect(unk.findings.some((f) => f.severity === 'warning' && /BMS not stated/.test(f.title))).toBe(true);
  });
  it('usable energy uses the chemistry’s depth: 4 × 12 V 200 Ah AGM = 9.6 kWh × 0.5 = 4.8 kWh', () => {
    const r = verify([], [line({ category: 'battery', chemistry: 'agm', bms: 'none', unitV: 12, unitAh: 200, qty: 4 })], S);
    expect(r.batteryKwh).toBeCloseTo(9.6, 9);
    expect(r.usableBatteryKwh).toBeCloseTo(4.8, 9);
  });
});

describe('Battery voltage against the inverter DC voltage', () => {
  it.each([
    [48, 12, 4, true], [48, 12, 8, true], [48, 12, 3, false], [48, 12, 6, false],
    [48, 51.2, 1, true], [48, 25.6, 2, true], [48, 12.8, 4, true], [24, 12, 2, true], [48, 24, 3, false], [48, 13, 4, false],
  ])('%s V bus, %s V × %s units → ok %s', (dcV, unitV, qty, ok) => {
    expect(batteryVoltageCheck(dcV, unitV, qty).ok).toBe(ok);
  });
  it('a mismatch is a danger finding in the verifier', () => {
    const r = verify([], [line({ category: 'inverter', rating: 5, ratingUnit: 'kW', dcV: 48 }), line({ category: 'battery', chemistry: 'agm', bms: 'none', unitV: 12, unitAh: 200, qty: 3 })], S);
    expect(r.findings.some((f) => f.severity === 'danger' && /voltage does not match/.test(f.title))).toBe(true);
  });
});

describe('C4: prices only against sourced, dated market rows', () => {
  it('LFP 51.2 V 100 Ah = 5.12 kWh × KES 17,000–30,000 = 87,040–153,600; 200,000 is "above" (info, not danger)', () => {
    const pc = priceCheck({ category: 'battery', unitPriceKes: 200000, chemistry: 'lfp', unitV: 51.2, unitAh: 100 })!;
    expect(pc.refId).toBe('C4');
    expect(pc.lowKes).toBe(87040);
    expect(pc.highKes).toBe(153600);
    expect(pc.position).toBe('above');
    expect(pc.text).toMatch(/Indicative/);
    const r = verify([], [line({ category: 'battery', chemistry: 'lfp', bms: 'integrated', unitV: 51.2, unitAh: 100, unitPriceKes: 200000 })], S);
    const f = r.findings.find((x) => /indicative market range/.test(x.title))!;
    expect(f.severity).toBe('info');
  });
  it('no row → no comparison (AGM, 400 W panel, 8 kW inverter)', () => {
    expect(priceCheck({ category: 'battery', unitPriceKes: 1, chemistry: 'agm', unitV: 12, unitAh: 200 })).toBeNull();
    expect(priceCheck({ category: 'panel', unitPriceKes: 1, panelW: 400 })).toBeNull();
    expect(priceCheck({ category: 'inverter', unitPriceKes: 1, inverterKw: 8, inverterType: 'hybrid', dcV: 48 })).toBeNull();
  });
  it('a 550 W panel: 550 × 17–30 = 9,350–16,500 per panel', () => {
    const pc = priceCheck({ category: 'panel', unitPriceKes: 12000, panelW: 550 })!;
    expect([pc.lowKes, pc.highKes, pc.position]).toEqual([9350, 16500, 'within']);
  });
});

describe('Verifier edge cases: nothing non-finite', () => {
  it('empty input', () => {
    const r = verify([], [], S);
    expect(r.verdict).toBe('no-problems-found');
    expect(Number.isFinite(r.inverterContW) && Number.isFinite(r.required.pvKwp)).toBe(true);
  });
  it('NaN / negative / huge values do not produce NaN', () => {
    const r = verify([app({ watts: NaN }), app({ watts: -500 }), app({ watts: 1e9, hoursPerDay: 99 })], [line({ category: 'inverter', rating: NaN, ratingUnit: 'kW', qty: -1 }), line({ category: 'panel', panelW: 1e6, qty: 3 })], { ...S, pf: NaN, psh: -1, nightShare: 7 });
    const nums = [r.inverterContW, r.batteryKwh, r.pvKwp, r.pvDailyKwh, r.nightKwh, r.required.inverterKw, r.required.batteryNominalKwh, r.required.pvKwp, r.apps.dailyKwh];
    expect(nums.every(Number.isFinite)).toBe(true);
    // hours clamp to 24: 1e9 W × 24 h = 2.4e7 kWh
    expect(r.apps.dailyKwh).toBeCloseTo(2.4e7, 0);
  });
  it('no battery and no UPS with critical loads: a warning about backup, never a "0 ms" danger', () => {
    const r = verify([app({ critical: true })], [line({ category: 'inverter', rating: 5, ratingUnit: 'kW' })], S);
    const f = r.findings.find((x) => /No backup/.test(x.title))!;
    expect(f.severity).toBe('warning');
    expect(JSON.stringify(r.findings)).not.toMatch(/0 ms/);
  });
});

describe('C7: battery DC cable from the engine, not a fixed string', () => {
  it('5 kW at 48 V: I_B = 5,000 ÷ (48 × 0.9) = 115.7 A → 1.25 × = 144.7 → 160 A → 70 mm² (50 mm²: 168 × 0.87 = 146 < 160; 70: 213 × 0.87 = 185.3)', () => {
    const r = sizeDcBatteryCable({ inverterKw: 5, batteryV: 48, oneWayM: 3, maxDropPct: 1 });
    expect(r.ok).toBe(true);
    expect(r.designA).toBeCloseTo(115.74, 2);
    expect(r.deviceA).toBe(160);
    expect(r.mm2).toBe(70);
    expect(r.runs).toBe(1);
    // drop = 2 × 3 × 160 × 0.0225 ÷ (70 × 48) × 100 = 0.64 %
    expect(r.dropPct).toBeCloseTo(0.64, 2);
  });
  it('3 × 8 kW at 48 V, 3 pairs bunched: 185.2 A each → 250 A → Cg 0.70 → 240 mm² (review 2026-12-06: was 120 mm², grouping ignored)', () => {
    // I_B = 8,000 ÷ (48 × 0.9) = 185.19 A; 1.25 × = 231.5 → 250 A.
    // Need Iz,tab ≥ 250 ÷ (0.87 × 0.70) = 410.5 A: 185 mm² 392 < 410.5; 240 mm² 461 → Iz 461 × 0.609 = 280.7 A.
    const r = sizeDcBatteryCable({ inverterKw: 8, batteryV: 48, oneWayM: 3, maxDropPct: 1, inverters: 3 });
    expect(r.designA).toBeCloseTo(185.19, 2);
    expect(r.totalDesignA).toBeCloseTo(555.56, 2);
    expect(r.deviceA).toBe(250);
    expect(r.groupedCircuits).toBe(3);
    expect(r.cg).toBe(0.7);
    expect(r.mm2).toBe(240);
    expect(r.runs).toBe(1);
    // drop = 2 × 3 × 250 × 0.0225 ÷ (240 × 48) × 100 = 0.293 %
    expect(r.dropPct).toBeCloseTo(0.29, 2);
    expect(r.method.join(' ')).toMatch(/Cg 0\.70 \(IEC 60364-5-52 Table B\.52\.17\)/);
  });
  it('the same 3 pairs in a single layer on a wall: Cg 0.79 → 185 mm²', () => {
    // 250 ÷ (0.87 × 0.79) = 363.7 A: 150 mm² 344 < 363.7; 185 mm² 392 → Iz 392 × 0.6873 = 269.4 A.
    const r = sizeDcBatteryCable({ inverterKw: 8, batteryV: 48, oneWayM: 3, maxDropPct: 1, inverters: 3, arrangement: 'wall' });
    expect(r.cg).toBe(0.79);
    expect(r.mm2).toBe(185);
    // drop = 2 × 3 × 250 × 0.0225 ÷ (185 × 48) × 100 = 0.380 %
    expect(r.dropPct).toBeCloseTo(0.38, 2);
  });
  it('pairs run together is never fewer than the inverters; more pairs → parallel runs', () => {
    // 2 entered for 3 inverters: 3 used → 240 mm² as above.
    expect(sizeDcBatteryCable({ inverterKw: 8, batteryV: 48, oneWayM: 3, maxDropPct: 1, inverters: 3, circuits: 2 }).mm2).toBe(240);
    // 6 pairs bunched: Cg 0.57 → 250 ÷ (0.87 × 0.57) = 504.1 A > 461 (240 mm²), so 2 runs per inverter:
    // 12 grouped, Cg 0.45, 125 A per run → 125 ÷ (0.87 × 0.45) = 319.3 A → 150 mm² (344).
    const r = sizeDcBatteryCable({ inverterKw: 8, batteryV: 48, oneWayM: 3, maxDropPct: 1, inverters: 3, circuits: 6 });
    expect(r.runs).toBe(2);
    expect(r.groupedCircuits).toBe(12);
    expect(r.cg).toBe(0.45);
    expect(r.mm2).toBe(150);
    // drop = 2 × 3 × 125 × 0.0225 ÷ (150 × 48) × 100 = 0.234 %
    expect(r.dropPct).toBeCloseTo(0.23, 2);
  });
  it('3 × 8 kW at the LiFePO₄ cut-off 44 V (the SME preset): 202.0 A → 315 A → 2 × 150 mm² per inverter', () => {
    // I_B = 8,000 ÷ (44 × 0.9) = 202.02 A; 1.25 × = 252.5 → 315 A.
    // One run: 315 ÷ (0.87 × 0.70) = 517.2 A > 461 → 2 runs: 6 grouped, Cg 0.57, 157.5 A per run:
    // 157.5 ÷ (0.87 × 0.57) = 317.6 A → 150 mm² (344). Drop 2 × 3 × 157.5 × 0.0225 ÷ (150 × 44) = 0.322 %.
    const r = sizeDcBatteryCable({ inverterKw: 8, batteryV: 44, oneWayM: 3, maxDropPct: 1, inverters: 3 });
    expect(r.designA).toBeCloseTo(202.02, 2);
    expect(r.deviceA).toBe(315);
    expect(r.runs).toBe(2);
    expect(r.cg).toBe(0.57);
    expect(r.mm2).toBe(150);
    expect(r.dropPct).toBeCloseTo(0.32, 2);
  });
  it('lead-acid cut-off 42 V (1.75 V × 24): 5 kW → 132.3 A → 200 A → 95 mm²', () => {
    // I_B = 5,000 ÷ (42 × 0.9) = 132.28 A; 1.25 × = 165.3 → 200 A; 70 mm²: 213 × 0.87 = 185.3 < 200; 95: 258 × 0.87 = 224.5.
    // Drop = 2 × 3 × 200 × 0.0225 ÷ (95 × 42) × 100 = 0.677 %.
    const r = sizeDcBatteryCable({ inverterKw: 5, batteryV: CUTOFF_V['lead-acid'].v48, oneWayM: 3, maxDropPct: 1 });
    expect(CUTOFF_V['lead-acid'].v48).toBe(1.75 * 24);
    expect(CUTOFF_V.lfp.v48).toBe(2.75 * 16);
    expect(r.designA).toBeCloseTo(132.28, 2);
    expect(r.deviceA).toBe(200);
    expect(r.mm2).toBe(95);
    expect(r.dropPct).toBeCloseTo(0.68, 2);
  });
  it('Table B.52.17 rows: wall 0.85 / 0.79 / 0.70 (9 and above); bunched 0.80 / 0.70; none above 20 bunched', () => {
    expect(groupingFactor('wall', 2)).toBe(0.85);
    expect(groupingFactor('wall', 3)).toBe(0.79);
    expect(groupingFactor('wall', 12)).toBe(0.7);
    expect(groupingFactor('bunched', 2)).toBe(0.8);
    expect(groupingFactor('bunched', 3)).toBe(0.7);
    expect(groupingFactor('bunched', 21)).toBeUndefined();
  });
  it('the copied method-C table is the one the SolarGenius engine uses, row for row', () => {
    // At 30 °C (Ca 1) and one circuit (Cg 1), sizing exactly a row's current must pick that row.
    for (const [mm2, amp] of AMPACITY_A) {
      const c = sizeConductor(amp, 0.001, 1000, 10, { ambientC: 30 });
      expect(c?.mm2).toBe(mm2);
      expect(c?.izTabA).toBe(amp);
    }
  });
  it('15 kW at 48 V: 347.2 A → 434 → 500 A; one 240 mm² gives 401 A, so 2 runs × 250 A with Cg 0.80: 185 mm² (392 × 0.87 × 0.8 = 272.8)', () => {
    const r = sizeDcBatteryCable({ inverterKw: 15, batteryV: 48, oneWayM: 3, maxDropPct: 1 });
    expect(r.deviceA).toBe(500);
    expect(r.runs).toBe(2);
    expect(r.mm2).toBe(185);
  });
  it('lower battery voltage (LVD) gives more current: 5 kW at 44 V = 126.3 A', () => {
    expect(sizeDcBatteryCable({ inverterKw: 5, batteryV: 44, oneWayM: 3, maxDropPct: 1 }).designA).toBeCloseTo(126.26, 2);
  });
  it('rejects 0, negative, NaN and out-of-table inputs without NaN', () => {
    for (const bad of [{ inverterKw: 0 }, { inverterKw: -5 }, { batteryV: NaN }, { oneWayM: 0 }, { maxDropPct: 50 }, { efficiency: 1.5 }]) {
      const r = sizeDcBatteryCable({ inverterKw: 5, batteryV: 48, oneWayM: 3, maxDropPct: 1, ...bad });
      expect(r.ok).toBe(false);
      expect(r.errors.length).toBeGreaterThan(0);
    }
    // 500 kW at 48 V = 11,574 A: above the largest device
    const huge = sizeDcBatteryCable({ inverterKw: 500, batteryV: 48, oneWayM: 3, maxDropPct: 1 });
    expect(huge.ok).toBe(false);
    expect(huge.deviceA).toBeNull();
    expect(Number.isFinite(huge.designA)).toBe(true);
  });
});

describe('Battery bank calculator', () => {
  it('10 kWh, 1 day, DoD 0.8, η 0.9 → 13.89 kWh; 289.4 Ah at 48 V; 12 V 200 Ah → 4 series × 2 strings = 8 units, 19.2 kWh', () => {
    const r = batteryBank({ dailyKwh: 10, autonomyDays: 1, dod: 0.8, dischargeEff: 0.9, tempFactor: 1, agingFactor: 1, systemV: 48, unitV: 12, unitAh: 200 });
    expect(r.nominalKwh).toBeCloseTo(13.889, 3);
    expect(r.requiredAh).toBeCloseTo(289.35, 2);
    expect([r.series, r.parallel, r.units]).toEqual([4, 2, 8]);
    expect(r.installedKwh).toBeCloseTo(19.2, 9);
    // usable AC = 19.2 × 0.8 × 0.9 = 13.82 kWh ≥ 10
    expect(r.usableAcKwh).toBeCloseTo(13.824, 3);
  });
  it('audit C8 case: 784 Ah at 48 V with 12 V 200 Ah units is 4 × 4 = 16 units, not 4', () => {
    // 37.632 kWh nominal ÷ 48 V = 784 Ah → ceil(3.92) = 4 strings × 4 series
    const r = batteryBank({ dailyKwh: 37.632, autonomyDays: 1, dod: 1, dischargeEff: 1, tempFactor: 1, agingFactor: 1, systemV: 48, unitV: 12, unitAh: 200 });
    expect(r.requiredAh).toBeCloseTo(784, 6);
    expect(r.units).toBe(16);
  });
  it('ageing 1.25 and cold 0.8: 13.889 × 1.25 ÷ 0.8 = 21.70 kWh', () => {
    const r = batteryBank({ dailyKwh: 10, autonomyDays: 1, dod: 0.8, dischargeEff: 0.9, tempFactor: 0.8, agingFactor: 1.25, systemV: 48, unitV: 12, unitAh: 200 });
    expect(r.nominalKwh).toBeCloseTo(21.701, 3);
  });
  it('rejects a voltage that is not whole units and bad inputs', () => {
    expect(batteryBank({ dailyKwh: 10, autonomyDays: 1, dod: 0.8, dischargeEff: 0.9, tempFactor: 1, agingFactor: 1, systemV: 48, unitV: 13, unitAh: 200 }).errors[0]).toMatch(/whole number/);
    expect(batteryBank({ dailyKwh: -1, autonomyDays: 0, dod: 2, dischargeEff: 0, tempFactor: 0, agingFactor: 0.5, systemV: NaN, unitV: 0, unitAh: 0 }).errors.length).toBe(9);
  });
});

describe('Inverter sizing calculator', () => {
  it('fridge 150 W ×4 start, lights 200 W, pump 750 W ×4 start: running 1,100 W; surge 1,100 + 750 × 3 = 3,350 W', () => {
    const r = inverterSizing({ loads: [{ label: 'fridge', watts: 150, qty: 1, startMult: 4 }, { label: 'lights', watts: 200, qty: 1, startMult: 1 }, { label: 'pump', watts: 750, qty: 1, startMult: 4 }], loadPf: 0.8, marginPct: 25, surgeRatio: 2 });
    expect(r.runningW).toBe(1100);
    expect(r.surgeW).toBe(3350);
    expect(r.requiredKw).toBeCloseTo(1.375, 9);   // 1.1 × 1.25
    expect(r.requiredKva).toBeCloseTo(1.71875, 9); // ÷ 0.8
    expect(r.surgeLimitedKw).toBeCloseTo(1.675, 9); // 3.35 ÷ 2
    expect(r.recommendedKw).toBeCloseTo(1.675, 9);
    expect(r.governedBy).toBe('surge');
  });
  it('no loads / bad settings give errors, not NaN', () => {
    expect(inverterSizing({ loads: [], loadPf: 0.8, marginPct: 25, surgeRatio: 2 }).errors[0]).toMatch(/Add at least one load/);
    expect(inverterSizing({ loads: [{ label: 'x', watts: 100, qty: 1, startMult: 1 }], loadPf: 2, marginPct: -1, surgeRatio: 0 }).errors.length).toBe(3);
  });
});

describe('UPS / battery runtime with Peukert', () => {
  const base = { loadW: 1000, batteryV: 48, ah: 100, ratedHours: 20, dod: 0.8, efficiency: 0.9 };
  it('k = 1: 48 × 100 × 0.8 × 0.9 ÷ 1,000 × 60 = 207.36 min (same as the UPS Lab rule)', () => {
    const r = batteryRuntime({ ...base, peukert: 1 });
    expect(r.batteryCurrentA).toBeCloseTo(23.148, 3); // 1,000 ÷ (0.9 × 48)
    expect(r.simpleMin).toBeCloseTo(207.36, 6);
    expect(r.peukertMin).toBeCloseTo(207.36, 6);
  });
  it('k = 1.2: 20 × (100 ÷ (23.148 × 20))^1.2 = 3.180 h × 0.8 = 152.6 min', () => {
    expect(batteryRuntime({ ...base, peukert: 1.2 }).peukertMin).toBeCloseTo(152.6, 0);
  });
  it('below the rated current Peukert gives no gain (capped at the first-order figure)', () => {
    const r = batteryRuntime({ ...base, loadW: 10, peukert: 1.3 });
    expect(r.peukertMin).toBeCloseTo(r.simpleMin, 6);
  });
  it('invalid inputs', () => {
    expect(batteryRuntime({ ...base, loadW: 0, peukert: 1.2 }).errors.length).toBe(1);
    expect(batteryRuntime({ ...base, peukert: 3 }).errors.length).toBe(1);
  });
});

describe('Generator + solar fuel saving', () => {
  it('6 h/day at 20 kW, 6 L/h; 10 kWp × 5.5 × 0.78 = 42.9 kWh of 120 → 35.75 % → 2.145 h/day → 4,697.6 L/yr', () => {
    const r = hybridFuelSaving({ genHoursPerDay: 6, avgLoadKw: 20, fuelLph: 6, pvKwp: 10, psh: 5.5, dieselKesPerL: 180 });
    expect(r.solarKwhPerDay).toBeCloseTo(42.9, 9);
    expect(r.displacedFraction).toBeCloseTo(0.3575, 9);
    expect(r.litresPerYear).toBeCloseTo(4697.55, 2);
    expect(r.kesPerYear).toBeCloseTo(845559, 0);
    expect(r.co2KgPerYear).toBeCloseTo(4697.55 * 2.68, 2);
  });
  it('solar above the generator energy saves at most every generator hour; no price → no KES', () => {
    const r = hybridFuelSaving({ genHoursPerDay: 2, avgLoadKw: 5, fuelLph: 2, pvKwp: 50, psh: 5, dieselKesPerL: null });
    expect(r.displacedFraction).toBe(1);
    expect(r.litresPerYear).toBe(2 * 2 * 365);
    expect(r.kesPerYear).toBeNull();
  });
  it('bad input → errors', () => {
    expect(hybridFuelSaving({ genHoursPerDay: 30, avgLoadKw: 0, fuelLph: -1, pvKwp: -1, psh: 0 }).errors.length).toBe(5);
  });
});

describe('C5: Quotation Audit takes the user’s lines', () => {
  const P: AuditProject = { systemV: 400, designLoadKw: null, loadPf: 0.8, ambientC: null };
  it('250 kVA at 400 V three-phase: 250,000 ÷ (√3 × 400) = 360.8 A', () => {
    expect(generatorCurrentA(250, 400)).toBeCloseTo(360.84, 2);
    expect(generatorCurrentA(10, 230)).toBeCloseTo(43.48, 2);
  });
  it('the example quote parses into 8 lines with ratings read from the text, and names no brand', () => {
    const lines = parseQuoteText(EXAMPLE_QUOTE_TEXT);
    expect(lines).toHaveLength(8);
    expect(lines[0]).toMatchObject({ scope: 'generator', kva: 250, unitPriceKes: 5400000 });
    expect(lines[2]).toMatchObject({ scope: 'cable', csaMm2: 95, insulation: 'XLPE', circuit: '3ph', qty: 40, unit: 'm' });
    expect(lines[1]).toMatchObject({ scope: 'ats', ratedA: 400 });
    expect(lines[5]).toMatchObject({ scope: 'breaker', ratedA: 400, qty: 2 });
    expect(EXAMPLE_QUOTE_TEXT).not.toMatch(/Cummins|Caterpillar|Perkins|CAT\b/i);
  });
  it('flags the 95 mm² cable on 361 A (the old tool missed it); a maker rating of 298 A makes it a fail', () => {
    const lines = parseQuoteText(EXAMPLE_QUOTE_TEXT);
    const r = auditQuote(lines, P);
    // PVC B1 three-loaded 95 mm² = 207 A × 0.87 (assumed 40 °C) = 180 A < 361 A; XLPE → confirm (warning)
    const c = r.findings.find((f) => f.ref === 'L3')!;
    expect(c.severity).toBe('warning');
    expect(c.detail).toMatch(/361 A/);
    const withMaker = auditQuote(lines.map((l) => (l.ref === 'L3' ? { ...l, cableRatedA: 298 } : l)), P);
    expect(withMaker.findings.find((f) => f.ref === 'L3')!.severity).toBe('danger');
    const pvc = auditQuote(lines.map((l) => (l.ref === 'L3' ? { ...l, insulation: 'PVC' as const } : l)), P);
    expect(pvc.findings.find((f) => f.ref === 'L3')!.severity).toBe('danger');
  });
  it('ATS 400 A covers 361 A; labour share uses quantity × price: 1,250,000 ÷ 8,412,000 = 14.86 %', () => {
    const r = auditQuote(parseQuoteText(EXAMPLE_QUOTE_TEXT), P);
    expect(r.findings.some((f) => f.ref === 'L2' && f.severity === 'success')).toBe(true);
    // 5,400,000 + 480,000 + 40 × 18,500 + 285,000 + 1,250,000 + 2 × 96,000 + 0 + 65,000 = 8,412,000
    expect(r.totalKes).toBe(8412000);
    expect(r.labourSharePct).toBeCloseTo(14.86, 2);
    expect(r.findings.some((f) => f.severity === 'danger' && /Missing: Earthing/.test(f.rule))).toBe(true);
    expect(r.findings.some((f) => /Vague line/.test(f.rule))).toBe(true);
    expect(JSON.stringify(r)).not.toMatch(/Premium|Budget|Cummins|Caterpillar|12-month|6-month/);
  });
  it('generator against the design load: 250 kVA × 0.8 = 200 kW < 210 kW fails; 180 kW at pf 0.8 needs 225 kVA, passes', () => {
    const lines = parseQuoteText(EXAMPLE_QUOTE_TEXT);
    expect(auditQuote(lines, { ...P, designLoadKw: 210 }).findings.some((f) => f.severity === 'danger' && /kW below/.test(f.rule))).toBe(true);
    expect(auditQuote(lines, { ...P, designLoadKw: 180 }).findings.some((f) => f.severity === 'success' && /covers the design load/.test(f.rule))).toBe(true);
  });
  it('breaker larger than the cable it protects; breaker below the design current', () => {
    const lines = parseQuoteText('Cable 16 mm² PVC single-phase | 20 | m | 500\nMCB 100 A | 1 | ea | 3000\nEarthing | 1 | lot | 1\nInstallation | 1 | lot | 1\nWarranty 2 years | 1 | ea | 0');
    lines[0].designA = 60; lines[0].circuit = '1ph';
    lines[1].protectsRef = 'L1'; lines[1].designA = 60;
    const r = auditQuote(lines, P);
    // 16 mm² B1 two loaded = 76 A × 0.87 = 66.1 A ≥ 60 A ✓; 100 A > 66.1 A → danger
    expect(r.findings.find((f) => f.ref === 'L1')!.severity).toBe('success');
    expect(r.findings.some((f) => f.ref === 'L2' && f.severity === 'danger' && /larger than the cable/.test(f.rule))).toBe(true);
    lines[1].ratedA = 50;
    expect(auditQuote(lines, P).findings.some((f) => f.ref === 'L2' && /below the design current/.test(f.rule))).toBe(true);
  });
  it('battery voltage vs inverter, lithium BMS, conditional scope (no generator demanded for solar-only)', () => {
    const lines = parseQuoteText('Hybrid inverter 5 kW | 1 | ea | 114000\nLiFePO4 battery 51.2 V 100 Ah | 3 | ea | 120000\nPanel 550 W | 10 | ea | 12000');
    lines[0].dcV = 24;
    const r = auditQuote(lines, P);
    expect(r.findings.some((f) => f.severity === 'danger' && /voltage does not match/.test(f.rule))).toBe(true);
    expect(r.scope.some((s) => s.scope === 'ats')).toBe(false);
    expect(r.scope.find((s) => s.scope === 'mounting')!.present).toBe(false);
    expect(r.findings.some((f) => /BMS not shown/.test(f.rule))).toBe(true);
  });
  it('empty, junk and NaN input', () => {
    expect(parseQuoteText('')).toEqual([]);
    expect(parseQuoteText('Description | Qty | Unit | Price')).toEqual([]);
    const j = parseQuoteText('thing | abc | | xyz');
    expect(j[0]).toMatchObject({ qty: 1, unitPriceKes: null });
    const r = auditQuote([], P);
    expect(r.totalKes).toBe(0);
    expect(r.labourSharePct).toBeNull();
  });
});

describe('Review 2026-12-06: quote cable default and verifier settings notes', () => {
  it('a cable with no circuit given is rated as three-phase, matching its design current', () => {
    // 95 mm², method B1 PVC, three loaded: 207 A × Ca 0.87 (40 °C assumed) = 180.1 A.
    const r = cableRating({ id: 'c', ref: 'L1', description: '95 mm2 cable', scope: 'cable', qty: 1, unit: 'm', unitPriceKes: null, csaMm2: 95 }, null);
    expect(r?.izA).toBeCloseTo(180.09, 2);
    expect(r?.text).toMatch(/three loaded conductors/);
  });
  it('out-of-range settings are named, with the value used', () => {
    const r = verify([], [], { pf: 1.5, psh: 12, nightShare: 2, analysisYears: 0, tariffKesPerKwh: null, budgetKes: null });
    const t = r.findings.map((f) => f.detail).join(' ');
    expect(t).toMatch(/1\.5 was entered, so 0\.8 is used/);
    expect(t).toMatch(/12 was entered, so 5 is used/);
    expect(t).toMatch(/200 % was entered, so 50 % is used/);
    expect(t).toMatch(/0 was entered, so 10 years is used/);
    expect(r.lifecycle.years).toBe(10);
    expect(r.findings.every((f) => f.severity === 'info')).toBe(true);
    // In-range settings: no note.
    expect(verify([], [], { pf: 0.8, psh: 5, nightShare: 0.5, analysisYears: 10, tariffKesPerKwh: null, budgetKes: null }).findings).toHaveLength(0);
  });
});
