/**
 * SolarGenius Pro fixes from the 2026-12-06 tool audit (C11, C12, C13, M13-M16
 * and minor items). Expected values are worked by hand in the comments.
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'module';
import { monthlyPshFromDaily, monthlyKwh, MIN_DAYS } from '@/lib/solar/nasaMonthly';
import { projectReducer, newProject, stageComplete, stageSequence, SAFETY_ITEMS, PERMIT_ITEMS, HANDOVER_ITEMS, type ProjectData } from '@/components/solar-modules/crc/components/decision/ProjectStateAI';

const require = createRequire(import.meta.url);
const extras = require('../../lib/solar-genius/server/engineering-extras.js');
const pro = require('../../lib/solar-genius/server/engineering-pro.js');
const sustain = require('../../lib/solar-genius/server/sustainability.js');
const { sourcedBoq } = require('../../lib/solar-genius/server/sourced-boq.js');
const { dispatch } = require('../../lib/solar-genius/dispatch.js');
const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8');

describe('C11 sourced BOQ', () => {
  it('5 kW + 10 kWh: C1, C2, C4 ranges by hand', () => {
    const b = sourcedBoq({ systemKw: 5, batteryKwh: 10 });
    // panels ceil(5000/550) = 10 → 5,500 W; DC 5.5 kW → inverter 5 kW (5.5/5 = 1.10, nearest 1.15 within 1.0-1.3)
    expect(b.summary).toMatchObject({ panelCount: 10, dcKw: 5.5, inverterKw: 5, inverterType: 'hybrid' });
    const [p, inv, bat] = b.lineItems;
    expect([p.lowKes, p.typicalKes, p.highKes]).toEqual([93500, 115500, 165000]); // 5500 × 17/21/30
    expect([inv.lowKes, inv.typicalKes, inv.highKes]).toEqual([65000, 114000, 125000]); // C2 × 5/5
    expect([bat.lowKes, bat.typicalKes, bat.highKes]).toEqual([170000, 220000, 300000]); // 10 × 17k/22k/30k
    expect(b.equipmentSubtotal).toMatchObject({ lowKes: 328500, typicalKes: 449500, highKes: 590000 });
    expect(b.installedPrice).toBe('Request a quotation');
    for (const l of b.lineItems) expect(l.sources.length).toBeGreaterThan(0);
  });
  it('8 kW hybrid inverter is C2 pro rata: 8/5 × (65k, 114k, 125k) = 104k, 182.4k, 200k', () => {
    const b = sourcedBoq({ systemKw: 9, batteryKwh: 5, inverterKw: 8 });
    const inv = b.lineItems.find((l: any) => l.refId === 'C2');
    expect([inv.lowKes, inv.typicalKes, inv.highKes]).toEqual([104000, 182400, 200000]);
    expect(inv.item).toMatch(/pro rata/);
  });
  it('3 kW hybrid uses C3 (typical only) so the low/high subtotal columns are blank', () => {
    const b = sourcedBoq({ systemKw: 3.3, batteryKwh: 5, inverterKw: 3 });
    expect(b.lineItems.find((l: any) => l.refId === 'C3').typicalKes).toBe(75000);
    expect(b.equipmentSubtotal.lowKes).toBeNull();
    expect(b.equipmentSubtotal.highKes).toBeNull();
    expect(b.equipmentSubtotal.typicalKes).toBe(6 * 550 * 21 + 75000 + 5 * 22000); // 69,300 + 75,000 + 110,000
  });
  it('grid-tie, >10 kW hybrid and off-class modules are not priced', () => {
    expect(sourcedBoq({ systemKw: 5 }).notPriced[0].item).toMatch(/^Grid-tie inverter/);
    expect(sourcedBoq({ systemKw: 20, batteryKwh: 20 }).notPriced[0].item).toMatch(/^Hybrid inverter above 10 kW/);
    const b = sourcedBoq({ systemKw: 5, panelWattage: 450, batteryKwh: 5 });
    expect(b.lineItems.some((l: any) => l.refId === 'C1')).toBe(false);
    expect(b.notPriced[0].item).toMatch(/550-620 W modules only/);
  });
  it('bad input throws; the API answers 400', async () => {
    expect(() => sourcedBoq({ systemKw: 0 })).toThrow();
    expect(() => sourcedBoq({ systemKw: -5 })).toThrow();
    expect(() => sourcedBoq({ systemKw: 'abc' })).toThrow();
    expect(() => sourcedBoq({ systemKw: 5, batteryKwh: -1 })).toThrow();
    expect(() => sourcedBoq({ systemKw: 5, inverterKw: 0 })).toThrow();
    const r = await dispatch('eng', ['priced-boq'], 'POST', { systemKw: -1 }, {});
    expect(r.status).toBe(400);
  });
  it('the unsourced rates, margin and VAT build are gone from the engines and the hints', () => {
    const e = read('lib/solar-genius/server/engineering-extras.js');
    expect(e).not.toMatch(/mountingKesPerKw = 9000/);
    expect(e).not.toMatch(/annualHours \* 1500/);
    const p = read('lib/solar-genius/server/engineering-pro.js');
    expect(p).not.toMatch(/mountingPerKw: 70/);
    const ui = read('components/solar-modules/crc/components/AdvancedFeaturesDashboard.tsx');
    expect(ui).not.toMatch(/16 % VAT/);
    expect(ui).not.toMatch(/Sales margin/);
  });
  it('O&M: hours only, labour cost by quotation', () => {
    const o = extras.oAndMSchedule({ systemKw: 5 });
    expect(o.estAnnualLabourCostKes).toBeNull();
    expect(o.labourCost).toMatch(/Request a quotation/);
    expect(o.annualLabourHours).toBeGreaterThan(0);
  });
  it('GA optimiser API is withdrawn (410)', async () => {
    const r = await dispatch('engelite', ['ga-optimiser'], 'POST', {}, {});
    expect(r.status).toBe(410);
  });
});

describe('M16 3-phase imbalance (NEMA MG 1 definition)', () => {
  it('10, 6, 4 kW → avg 6.667, max deviation 3.333 → 50.0 %', () => {
    const r = extras.threePhaseImbalance({ loadL1Kw: 10, loadL2Kw: 6, loadL3Kw: 4 });
    expect(r.loadUnbalancePct).toBeCloseTo(50, 2);
    expect(r.heaviestPhase).toBe('L1');
    expect(JSON.stringify(r)).not.toMatch(/EPRA approval at risk/);
  });
  it('old runner defaults 8,6,10 with 3 kW PV each → net 5,3,7, avg 5, dev 2 → 40 %', () => {
    const r = extras.threePhaseImbalance({ loadL1Kw: 8, loadL2Kw: 6, loadL3Kw: 10, pvL1Kw: 3, pvL2Kw: 3, pvL3Kw: 3 });
    expect(r.loadUnbalancePct).toBeCloseTo(40, 6);
    expect(r.heaviestPhase).toBe('L3');
  });
  it('balanced → 0 %; exporting phase → not defined; negatives rejected', () => {
    expect(extras.threePhaseImbalance({ loadL1Kw: 5, loadL2Kw: 5, loadL3Kw: 5 }).loadUnbalancePct).toBe(0);
    const ex = extras.threePhaseImbalance({ loadL1Kw: 2, loadL2Kw: 5, loadL3Kw: 5, pvL1Kw: 4 });
    expect(ex.loadUnbalancePct).toBeNull();
    expect(ex.verdict).toMatch(/Not defined/);
    expect(() => extras.threePhaseImbalance({ loadL1Kw: -1, loadL2Kw: 5, loadL3Kw: 5 })).toThrow();
    expect(() => extras.threePhaseImbalance({ loadL1Kw: 'x', loadL2Kw: 5, loadL3Kw: 5 })).toThrow();
  });
});

describe('M16 EV charging with performance ratio', () => {
  // Review 2026-12-06: the default vehicle is now an EPA (at-the-wall) row; these PR checks use an
  // entered battery-side 0.180 kWh/km so the arithmetic is unchanged.
  it('0.180 kWh/km (battery) × 50 km: 9.0 kWh ÷ 0.9 = 10 kWh; × 0.7 ÷ (5.82 × 0.78) = 7 ÷ 4.5396 = 1.542 kWp', () => {
    const r = sustain.evCharging({ efficiencyKwhPerKm: 0.18 });
    expect(r.dailyKwhAtPlug).toBe(10);
    expect(r.additionalSolarKwpRecommended).toBeCloseTo(1.54, 2);
  });
  it('at 4.5 PSH: 7 ÷ (4.5 × 0.78 = 3.51) = 1.994 kWp (old 1.556 was 22 % short)', () => {
    const r = sustain.evCharging({ efficiencyKwhPerKm: 0.18, peakSunHours: 4.5 });
    expect(r.additionalSolarKwpRecommended).toBeCloseTo(1.99, 2);
    expect(1 - 7 / 4.5 / (7 / 3.51)).toBeCloseTo(0.22, 2);
  });
  it('bad input returns an error, not NaN', () => {
    expect(sustain.evCharging({ kmPerDay: -5 }).error).toBeTruthy();
    expect(sustain.evCharging({ peakSunHours: 0 }).error).toBeTruthy();
    expect(sustain.evCharging({ solarOnlyShare: 1.5 }).error).toBeTruthy();
    expect(sustain.evCharging({ vehicleType: 'bakkie_ev' }).error).toBeTruthy();
  });
  it('runner vehicle options all exist in the engine table', () => {
    const ui = read('components/solar-modules/crc/components/AdvancedFeaturesDashboard.tsx');
    const block = ui.slice(ui.indexOf('const EvChargingRunner'), ui.indexOf('const DieselVsSolarRunner'));
    const opts = [...block.matchAll(/option value="([a-z0-9_]+)"/g)].map((m) => m[1]);
    expect(opts.length).toBe(8);
    for (const o of opts) expect(sustain.EV_EFFICIENCY_KWH_PER_KM.vehicles[o].kwhPerKm).toBeGreaterThan(0);
  });
});

describe('C13 diesel vs solar: user figures only', () => {
  it('no inputs → INPUTS REQUIRED, no numbers', () => {
    const r = sustain.dieselVsSolar({});
    expect(r.status).toBe('INPUTS REQUIRED');
    expect(r.missing.length).toBe(4);
    expect(r.paybackYearsSimple).toBeUndefined();
  });
  it('hand vector: 20,000 kWh, 60 %, 0.30 L/kWh, KES 227.76/L (EPRA A19), KES 1 M, 15 y, 10 %', () => {
    const r = sustain.dieselVsSolar({ annualKwh: 20000, solarSharePct: 60, dieselLitresPerKwh: 0.3, pvCapexKes: 1e6 });
    expect(r.displacedKwhPerYear).toBe(12000); // 20,000 × 0.6
    expect(r.litresSavedPerYear).toBe(3600); // 12,000 × 0.30
    expect(r.fuelSavedKesPerYear).toBeCloseTo(819936, 2); // 3,600 × 227.76
    expect(r.paybackYearsSimple).toBeCloseTo(1.22, 2); // 1,000,000 ÷ 819,936 = 1.2196
    // annuity factor (1 − 1.1^−15)/0.1 = 7.6060795; 819,936 × 7.6060795 − 1,000,000 = 5,236,498
    expect(r.npvOfSolarKes).toBeCloseTo(5236498, -1);
    // 3,600 L × 2.6765 kg/L = 9,635 kg
    expect(r.co2AvoidedTonnesPerYear).toBeCloseTo(9.64, 2);
    expect(r.provenance.dieselPrice).toMatch(/EPRA/);
    expect(r.provenance.dieselCO2Factor).toMatch(/IPCC 2006/);
  });
  it('service and running costs; saving ≤ 0 → no payback', () => {
    const r = sustain.dieselVsSolar({ annualKwh: 10000, solarSharePct: 50, dieselLitresPerKwh: 0.3, pvCapexKes: 500000, dieselKesPerLitre: 200, dieselServiceKesPerYear: 40000, pvOpexKesPerYear: 10000 });
    // 5,000 kWh → 1,500 L × 200 = 300,000; service 40,000 × 0.5 = 20,000; − 10,000 → 310,000
    expect(r.annualSavingKes).toBe(310000);
    const z = sustain.dieselVsSolar({ annualKwh: 100, solarSharePct: 10, dieselLitresPerKwh: 0.3, pvCapexKes: 500000, dieselKesPerLitre: 200, pvOpexKesPerYear: 1000 });
    expect(z.paybackYearsSimple).toBeNull(); // 3 L × 200 = 600 − 1,000 < 0
  });
  it('share over 100, zero or negative inputs are refused', () => {
    expect(sustain.dieselVsSolar({ annualKwh: 1000, solarSharePct: 120, dieselLitresPerKwh: 0.3, pvCapexKes: 1 }).status).toBe('INPUTS REQUIRED');
    expect(sustain.dieselVsSolar({ annualKwh: -1000, solarSharePct: 50, dieselLitresPerKwh: 0.3, pvCapexKes: 1 }).status).toBe('INPUTS REQUIRED');
  });
  it('no prefilled sample figures in Pro Tools or the Advanced Suite', () => {
    expect(read('components/solar-modules/crc/src/pages/ProToolsPage.tsx')).not.toMatch(/annualKwh: 50000, pvCapexKes: 4500000/);
    expect(read('components/solar-modules/crc/components/AdvancedFeaturesDashboard.tsx')).not.toMatch(/annualProduction \|\| 50000/);
    expect(read('lib/solar-genius/server/sustainability.js')).not.toMatch(/pvCapexKes = 4500000/);
  });
});

describe('M13 NASA monthly sun-hours', () => {
  it('averages valid days per month and drops fill values', () => {
    const daily: Record<string, number> = {};
    for (let m = 1; m <= 12; m++) for (let d = 1; d <= 20; d++) daily[`2026${String(m).padStart(2, '0')}${String(d).padStart(2, '0')}`] = m === 1 ? (d % 2 ? 6 : 6.4) : 5;
    daily['20260121'] = -999;
    const p = monthlyPshFromDaily(daily);
    expect(p[0]).toBeCloseTo(6.2, 9); // 10 × 6 + 10 × 6.4 = 124 ÷ 20
    expect(p[5]).toBe(5);
    // 1 kW × 6.2 × 31 × 0.78 = 149.916 kWh in January
    expect(monthlyKwh(1, p, 0.78)[0]).toBeCloseTo(149.916, 6);
  });
  it('a month with too few days is null, not a stand-in', () => {
    const daily: Record<string, number> = {};
    for (let d = 1; d < MIN_DAYS; d++) daily[`202602${String(d).padStart(2, '0')}`] = 5;
    expect(monthlyPshFromDaily(daily)[1]).toBeNull();
    expect(monthlyPshFromDaily(null).every((x) => x === null)).toBe(true);
    expect(monthlyKwh(0, [5], 0.78)[0]).toBeNull();
  });
  it('the label is no longer unconditional', () => {
    expect(read('components/solar-modules/crc/src/pages/AnalyticsPage.tsx')).not.toMatch(/: 'Real NASA POWER seasonal data'/);
  });
});

describe('M16 wizard can be finished', () => {
  const run = (p: ProjectData, ...acts: any[]) => acts.reduce((s, a) => projectReducer(s, a), p);
  const tickAll = (list: string, items: { key: string }[]) => items.map((i) => ({ type: 'tick', payload: { list, key: i.key, value: true } }));
  it('all eight steps complete and the project is marked complete', () => {
    let p = newProject('t');
    p = run(p, { type: 'update_data', payload: { address: 'Plot 1, Nairobi', systemSize: 5 } }, { type: 'advance' });
    p = run(p, { type: 'update_data', payload: { roofPitch: 10, roofAzimuth: 0 } }, { type: 'advance' });
    p = run(p, { type: 'update_data', payload: { panelModel: 'JKM590N-72HL4-V', panelWatts: 590, panelCount: 9 } }, { type: 'advance' });
    p = run(p, { type: 'update_data', payload: { inverterModel: 'SUN-8K-SG01LP1-EU', inverterSize: 8 } }, { type: 'advance' });
    p = run(p, { type: 'update_data', payload: { noBattery: true } }, { type: 'advance' });
    p = run(p, ...tickAll('safetyChecklist', SAFETY_ITEMS), { type: 'advance' });
    p = run(p, ...tickAll('permitChecklist', PERMIT_ITEMS), { type: 'advance' });
    expect(p.stage).toBe('handover');
    p = run(p, { type: 'complete' });
    expect(p.status).toBe('in_progress'); // handover not ticked yet
    p = run(p, ...tickAll('handoverChecklist', HANDOVER_ITEMS), { type: 'complete' });
    expect(p.status).toBe('completed');
    expect(stageSequence.every((s) => stageComplete(p, s))).toBe(true);
  });
  it('invalid inputs block advancing', () => {
    const p = run(newProject('t'), { type: 'update_data', payload: { address: 'x', systemSize: -3 } }, { type: 'advance' });
    expect(p.stage).toBe('site_survey');
    const q = { ...newProject('t'), stage: 'panel_selection' as const, panelModel: 'm', panelWatts: 550, panelCount: 2.5 };
    expect(stageComplete(q)).toBe(false);
    const r = { ...newProject('t'), stage: 'roof_analysis' as const, roofPitch: 95, roofAzimuth: 0 };
    expect(stageComplete(r)).toBe(false);
  });
  it('no invented durations or brand options', () => {
    const src = read('components/solar-modules/crc/components/decision/ProjectStateAI.tsx');
    expect(src).not.toMatch(/duration: '/);
    expect(src).not.toMatch(/JA Solar 550W|Longi 450W|Trina 520W/);
    expect(src).not.toMatch(/Typical range: 15-35/);
  });
});

describe('C12 / M16 withdrawals and minor items', () => {
  it('Global 3D Map, Voice Commands and Quote Parser routes load the withdrawal page; menu entries removed', () => {
    const routes = read('components/solar-modules/crc/src/routes.ts');
    for (const p of ['/global-3d', '/voice', '/quote-parser']) expect(routes).toMatch(new RegExp(`'${p}': shared\\(\\(\\) => import\\('./pages/WithdrawnToolPage'\\)\\)`));
    const app = read('components/solar-modules/crc/src/App.tsx');
    expect(app).not.toMatch(/label: 'Voice Commands'/);
    expect(app).not.toMatch(/label: 'Global 3D Map'/);
    expect(read('components/solar-modules/crc/components/AdvancedFeaturesDashboard.tsx')).not.toMatch(/id: 'global-3d'/);
  });
  it('Viewer3D no longer links to the 404 /calculator', () => {
    expect(read('components/solar-modules/crc/src/pages/Viewer3DPage.tsx')).not.toMatch(/: '\/calculator'\)/);
  });
  it('Settings shows only controls that do something', () => {
    const s = read('components/solar-modules/crc/src/pages/SettingsPage.tsx');
    for (const dead of ['updateSettings({currency', 'updateSettings({units', 'updateSettings({language', 'updateSettings({theme', 'apiEndpoint', 'Show in-app notifications']) expect(s).not.toContain(dead);
  });
  it('KPLC tariff and Kenya grid factor carry their checked status', () => {
    const fin = require('../../lib/solar-genius/server/financial.js');
    const bill = fin.kplcMonthlyBill(200, 'DC2');
    // Review 2026-12-06: 2023 Schedule of Tariffs + EPRA 20 Nov 2026 pass-throughs; Ember/OWID average.
    expect(bill.source).toMatch(/Gazette Notice 3899 of 2023/);
    expect(bill.totalLabel).toBe('indicative; check your latest KPLC bill');
    expect(sustain.carbonFootprint({ annualKwh: 1000 }).factorNote).toMatch(/Ember/);
  });
  it('Repair: every guided fix opens with the isolate-first step; weekly roof cleaning is gone', () => {
    const src = read('components/solar-modules/crc/src/pages/RepairMaintenancePage.tsx');
    expect(src).toMatch(/const withSafety = \(sol: string\[\]\) => \[ISOLATE_FIRST, \.\.\.sol\]/);
    expect(src).toMatch(/const steps = withSafety\(f\.solution!\)/);
    expect(src).not.toMatch(/frequency: 'weekly'/);
  });
  it('Fault codes: Deye F48 / F56 meanings from the Deye manual; other brands unverified', () => {
    for (const f of ['lib/solar-genius/data/fault-codes.json', 'components/solar-modules/crc/data/fault-codes.json']) {
      const j = JSON.parse(read(f));
      const deye = (c: string) => j.faults.find((x: any) => x.brand === 'Deye' && x.code === c);
      expect(deye('F48').title).toBe('AC lower frequency');
      expect(deye('F56').title).toBe('DC busbar voltage is too low');
      expect(j.faults.filter((x: any) => x.brand === 'Deye').every((x: any) => x.verified === true && /Chart 7-1/.test(x.source))).toBe(true);
      expect(j.faults.filter((x: any) => x.brand !== 'Deye').every((x: any) => x.verified === false)).toBe(true);
      expect(new Set(j.faults.map((x: any) => `${x.brand}:${x.code}`)).size).toBe(j.faults.length);
    }
  });
  it('appliance loads cannot go negative', () => {
    expect(read('components/solar-modules/crc/components/calculator/AdvancedSolarCalculator.tsx')).toMatch(/Number\.isFinite\(n\) && n > 0/);
  });
});
