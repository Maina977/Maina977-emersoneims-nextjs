/**
 * Independent review of fix/solargenius-2026-12-06: the eight findings.
 * Every expected value is worked by hand in the comment beside it.
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  GRID_CO2_KG_PER_KWH, GRID_CO2_MARGIN_KG_PER_KWH, GRID_AVG_INTENSITY_KG_PER_KWH,
  GRID_CO2_MARGIN_SOURCE, GRID_AVG_INTENSITY_SOURCE, sizeSolar,
} from '@/lib/solar/sizing';
import { GUIDE_EXAMPLES, EXAMPLE_BASIS_NOTE, EXAMPLE_SYSTEM_TYPE } from '@/lib/solar/sizingGuide';
import { jinkoModule, deyeInverter, studioStringCheck } from '@/lib/solar/studioDesign';

/* eslint-disable @typescript-eslint/no-require-imports */
const fin = require('../../lib/solar-genius/server/financial.js');
const sustain = require('../../lib/solar-genius/server/sustainability.js');
const { sourcedBoq } = require('../../lib/solar-genius/server/sourced-boq.js');
const { dispatch } = require('../../lib/solar-genius/dispatch.js');

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8');

describe('1. KPLC tariff: 2023 schedule + EPRA 20 Nov 2026 pass-throughs, all editable', () => {
  it('domestic 200 kWh → DC3, total KES 6,137.46 (VAT on energy, fuel and forex only)', () => {
    const b = fin.kplcMonthlyBill(200, 'domestic');
    expect(b.band).toBe('DC3');
    // energy 200 × 20.97 = 4,194.00
    expect(b.energyCharge).toBe(4194);
    // fuel 200 × 3.54 = 708.00; forex 200 × 1.0031 = 200.62; inflation 0 → 908.62
    expect(b.fuelForexInflationCharges).toBe(908.62);
    // VAT base 4,194 + 908.62 = 5,102.62; VAT 16 % × 5,102.62 = 816.4192 → 816.42
    expect(b.vatBase).toBe(5102.62);
    expect(b.vat).toBe(816.42);
    // no VAT on levies: REP 5 % × 4,194 = 209.70; WRA 200 × 0.013606 = 2.7212 → 2.72; EPRA 200 × 0.03 = 6.00
    expect(b.leviesBreakdown).toEqual({ rep: 209.7, wra: 2.72, epra: 6, vatApplies: false });
    // levies 209.70 + 2.7212 + 6.00 = 218.4212 → 218.42
    expect(b.levies).toBe(218.42);
    // total 5,102.62 + 816.4192 + 218.4212 = 6,137.4604 → 6,137.46; ÷ 200 = 30.687 → 30.69
    expect(b.total).toBe(6137.46);
    expect(b.effectiveKESperKWh).toBe(30.69);
    expect(b.vatBasis).toContain('https://kplc.co.ke/knowyourbill');
    expect(b.ratesUsed.inflationAdjustment.basis).toMatch(/Treated like the forex adjustment.*Check your bill/);
    expect(b.totalLabel).toBe('indicative; check your latest KPLC bill');
    expect(b.sourceCheckedOn).toBe('2026-12-06');
    expect(b.schedule).toMatch(/Gazette Notice 3899 of 2023/);
    expect(b.bandRule).toMatch(/3-month moving average/);
    expect(read('lib/solar-genius/server/financial.js')).toContain('https://kplc.co.ke/knowyourbill');
  });
  it('bands follow consumption: 30 → DC1, 31 → DC2, 100 → DC2, 101 → DC3', () => {
    expect(fin.kplcMonthlyBill(30, 'domestic').band).toBe('DC1');
    expect(fin.kplcMonthlyBill(31, 'domestic').band).toBe('DC2');
    expect(fin.kplcMonthlyBill(100, 'domestic').band).toBe('DC2');
    expect(fin.kplcMonthlyBill(101, 'domestic').band).toBe('DC3');
    // A DC-band name is a category, not a chosen band: 200 kWh as 'DC2' still bills DC3.
    expect(fin.kplcMonthlyBill(200, 'DC2').band).toBe('DC3');
  });
  it('small commercial 50 kWh → SC2 at 16.40 (as reported): total 1,257.88', () => {
    const b = fin.kplcMonthlyBill(50, 'smallCommercial');
    expect(b.band).toBe('SC2');
    // energy 16.40 × 50 = 820.00
    expect(b.energyCharge).toBe(820);
    // fuel + forex 50 × (3.54 + 1.0031 = 4.5431) = 227.155; VAT base 1,047.155; VAT 16 % = 167.5448 → 167.54
    expect(b.vat).toBe(167.54);
    // levies REP 5 % × 820 = 41.00 + WRA 50 × 0.013606 = 0.6803 + EPRA 50 × 0.03 = 1.50 → 43.1803 → 43.18
    expect(b.levies).toBe(43.18);
    // total 1,047.155 + 167.5448 + 43.1803 = 1,257.8801 → 1,257.88
    expect(b.total).toBe(1257.88);
    expect(b.ratesUsed.energyKES.basis).toContain('As reported (The Star, 25 Mar 2023');
  });
  it('every rate can be overridden: fuel 4.00 → total 6,244.18', () => {
    const b = fin.kplcMonthlyBill(200, 'domestic', { fuelEnergyCharge: 4 });
    // fuel 200 × 4 = 800 + forex 200.62 → VAT base 4,194 + 1,000.62 = 5,194.62; VAT 831.1392
    // total 5,194.62 + 831.1392 + 218.4212 = 6,244.1804 → 6,244.18
    expect(b.total).toBe(6244.18);
    expect(b.ratesUsed.fuelEnergyCharge).toEqual({ value: 4, basis: 'entered by you' });
  });
  it('energy rate and VAT overrides: 100 kWh at KES 20, VAT 0 → 2,000 + 454.31 (fuel + forex) + 104.3606 (REP 100 + WRA 1.3606 + EPRA 3) = 2,558.67', () => {
    const b = fin.kplcMonthlyBill(100, 'domestic', { energyKES: 20, vatPct: 0 });
    expect(b.total).toBe(2558.67);
  });
  it('bad category, kWh or override → 400', async () => {
    expect(() => fin.kplcMonthlyBill(200, 'CI1')).toThrow(/Unknown tariff category/);
    expect(() => fin.kplcMonthlyBill(-5, 'domestic')).toThrow();
    expect(() => fin.kplcMonthlyBill(200, 'domestic', { fuelEnergyCharge: -1 })).toThrow();
    const r = await dispatch('finance', ['tariff', 'CI1'], 'GET', {}, { kWh: '200' });
    expect(r.status).toBe(400);
    const ok = await dispatch('finance', ['tariff', 'domestic'], 'GET', {}, { kWh: '200', fuelEnergyCharge: '4' });
    expect(ok.status).toBe(200);
    expect(ok.body.data.total).toBe(6244.18);
  });
});

describe('2. Kenya grid factors: margin 0.478 (default for solar) and average 0.095, both cited and editable', () => {
  it('constants and sources', () => {
    expect(GRID_CO2_MARGIN_KG_PER_KWH).toBe(0.478);
    expect(GRID_AVG_INTENSITY_KG_PER_KWH).toBe(0.095);
    expect(GRID_CO2_KG_PER_KWH).toBe(0.478);
    expect(GRID_CO2_MARGIN_SOURCE).toMatch(/IFI/);
    expect(GRID_AVG_INTENSITY_SOURCE).toMatch(/Ember/);
    const sus = read('lib/solar-genius/server/sustainability.js');
    expect(sus).toMatch(/ASB0050-2020/);
    expect(sus).toMatch(/28 Dec 2023/);
    expect(sus).toMatch(/TOOL07/);
    expect(sus).not.toMatch(/KE: 0\.213/);
  });
  it('carbon footprint (average): 1,000 kWh × 0.095 = 95 kg; solar offset (margin): 1,000 kWh × 0.478 × 1 yr = 478 kg', () => {
    expect(sustain.carbonFootprint({ annualKwh: 1000 }).annualKgCO2e).toBe(95);
    const o = sustain.solarOffset({ annualPvKwh: 1000, projectYears: 1, panelDegradationPct: 0 });
    expect(o.grossOffsetKg).toBe(478);
  });
  it('override 0.2: 1,000 kWh × 0.2 = 200 kg; out of range → error', () => {
    expect(sustain.carbonFootprint({ annualKwh: 1000, gridFactorKgPerKwh: 0.2 }).annualKgCO2e).toBe(200);
    expect(() => sustain.carbonFootprint({ annualKwh: 1000, gridFactorKgPerKwh: 2 })).toThrow();
  });
  it('sizing core: grid-tied CO₂ uses 0.478 unless the user enters a factor', () => {
    const base = { monthlyKwh: 600, systemType: 'grid-tied' as const, pshAnnual: 5.82, daytimeUsePct: 60, tariffKesPerKwh: 25 };
    const a = sizeSolar(base);
    const b = sizeSolar({ ...base, gridCo2KgPerKwh: 0.095 });
    // same kWh used on site, so the ratio is 0.478 / 0.095 = 5.03 (each rounded to whole kg)
    expect(a.co2AvoidedKgPerYear! / b.co2AvoidedKgPerYear!).toBeCloseTo(0.478 / 0.095, 1);
  });
  it('ROI calculator uses the shared constant; guide text no longer calls the margin factor "low"', () => {
    expect(read('components/solar/SolarROICalculator.tsx')).toMatch(/gridKgCo2PerKwh: GRID_CO2_KG_PER_KWH/);
    const g = read('components/tools/guides/SolarGeniusGuide.tsx');
    expect(g).not.toMatch(/which is low because/);
    expect(g).toMatch(/displaces the generation at the margin/);
  });
});

describe('3. EV table: one source per row, EPA wall figures not divided by 0.9 again', () => {
  const V = sustain.EV_EFFICIENCY_KWH_PER_KM.vehicles;
  it('EPA 2024 rows (kWh/100 mi ÷ 160.934): 25 → 0.155, 28 → 0.174, 30 → 0.186, 48 → 0.298 ≈ 0.30', () => {
    expect(V.tesla_model3_lr_rwd.kwhPerKm).toBe(0.155);
    expect(V.tesla_modely_lr_rwd.kwhPerKm).toBe(0.174);
    expect(V.ioniq5_lr_rwd.kwhPerKm).toBe(0.186);
    expect(V.f150_lightning_4wd.kwhPerKm).toBe(0.30);
    expect(25 / 160.934).toBeCloseTo(0.155, 3);
    expect(28 / 160.934).toBeCloseTo(0.174, 3);
    expect(30 / 160.934).toBeCloseTo(0.186, 3);
    for (const k of ['tesla_model3_lr_rwd', 'tesla_modely_lr_rwd', 'ioniq5_lr_rwd', 'f150_lightning_4wd']) {
      expect(V[k].measuredAt).toBe('wall');
      expect(V[k].source).toMatch(/fueleconomy\.gov\/feg\/byfuel\/EV2024\.shtml/);
    }
  });
  it('Roam Air motorcycle: 6.48 kWh ÷ 180 km = 0.036 kWh/km (into the battery)', () => {
    expect(6.48 / 180).toBeCloseTo(0.036, 6);
    expect(V.roam_air_motorcycle).toMatchObject({ kwhPerKm: 0.036, measuredAt: 'battery' });
    expect(V.roam_air_motorcycle.source).toMatch(/Electrek/);
  });
  it('tuk-tuk, matatu and bus are labelled assumptions; no Roam/BasiGo labels on them', () => {
    for (const k of ['tuktuk_ev', 'matatu_ev', 'bus_ev']) {
      expect(V[k].label).toMatch(/assumption/);
      expect(V[k].source).toMatch(/Assumption, no published source/);
      expect(V[k].label + V[k].source).not.toMatch(/Roam|BasiGo/);
    }
    const src = read('lib/solar-genius/server/sustainability.js');
    expect(src).not.toMatch(/BasiGo \/ Roam class/);
    expect(src).not.toMatch(/Roam Air \/ BYD/);
  });
  it('Model 3, 50 km: 0.155 × 50 = 7.75 kWh at the plug (no ÷ 0.9); × 0.7 ÷ (5.82 × 0.78 = 4.5396) = 1.195 kWp', () => {
    const r = sustain.evCharging({});
    expect(r.vehicleType).toBe('tesla_model3_lr_rwd');
    expect(r.dailyKwhAtPlug).toBe(7.75);
    expect(r.chargingEfficiencyApplied).toBe(false);
    expect(r.additionalSolarKwpRecommended).toBe(1.2); // 5.425 ÷ 4.5396 = 1.19504 → 1.20
  });
  it('Roam Air, 100 km: 0.036 × 100 = 3.6 kWh into the battery ÷ 0.90 = 4.0 kWh at the plug', () => {
    const r = sustain.evCharging({ vehicleType: 'roam_air_motorcycle', kmPerDay: 100 });
    expect(r.dailyKwhAtBattery).toBe(3.6);
    expect(r.dailyKwhAtPlug).toBe(4);
  });
  it('own figure: 0.2 × 50 = 10 ÷ 0.9 = 11.11 kWh (battery); at the wall = 10 kWh', () => {
    expect(sustain.evCharging({ efficiencyKwhPerKm: 0.2 }).dailyKwhAtPlug).toBe(11.11);
    expect(sustain.evCharging({ efficiencyKwhPerKm: 0.2, efficiencyAtWall: true }).dailyKwhAtPlug).toBe(10);
    expect(sustain.evCharging({ efficiencyKwhPerKm: 0 }).error).toBeTruthy();
  });
  it('old keys still work (sedan_ev → Model 3) and both UIs list only table rows', () => {
    expect(sustain.evCharging({ vehicleType: 'sedan_ev' }).vehicleType).toBe('tesla_model3_lr_rwd');
    const pro = read('components/solar-modules/crc/src/pages/ProToolsPage.tsx');
    const block = pro.slice(pro.indexOf('const EvTool'), pro.indexOf('const MicrogridTool'));
    const keys = [...block.matchAll(/\['([a-z0-9_]+)', '/g)].map((m) => m[1]);
    expect(keys.length).toBe(8);
    for (const k of keys) expect(V[k]).toBeTruthy();
  });
});

describe('4. Studio guide: Nairobi solar noon range', () => {
  it('12:00 + (45 − 36.82) × 4 min = 12:32.7 mean; minus EoT (+16.4 min early Nov … −14.2 min mid Feb) → about 12:16 to 12:47', () => {
    const mean = (45 - 36.82) * 4; // 32.72 min after 12:00
    expect(Math.round(mean - 16.4)).toBe(16); // 12:16
    expect(Math.round(mean + 14.2)).toBe(47); // 12:47
    const g = read('components/tools/guides/SolarDesignStudioGuide.tsx');
    expect(g).toMatch(/between about 12:16 and 12:47 EAT depending on the date \(about 12:40 on 21 March\)/);
    expect(g).not.toMatch(/It then draws the single-line diagram\. It then draws/);
  });
});

describe('5. Studio DC isolator sized from the cold string Voc', () => {
  it('Jinko 52.63 V, β −0.25 %/°C, 8 in series, record low 5 °C: 52.63 × 1.05 × 8 = 442.09 V → at least 443 V', () => {
    const c = studioStringCheck(jinkoModule(), deyeInverter(), 8, 1, { recordLowC: 5, maxAmbientC: 32, mounting: 'roof-gap' });
    const cold = c.checks.find((x) => x.id === 'cold-voc')!;
    expect(cold.value).toBeCloseTo(442.09, 2);
    expect(Math.ceil(cold.value as number)).toBe(443);
    const src = read('components/solar/SolarDesignStudioPro.tsx');
    expect(src).not.toMatch(/stringVoc \* 1\.15/);
    expect(src).toMatch(/Math\.ceil\(stringVocCold\)/);
    expect((src.match(/\$\{isolatorVoltsLabel\}/g) || []).length).toBe(2);
  });
});

describe('6. Sizing-guide examples: hybrids on the yearly average, off-grid array on June', () => {
  it('labelled as grid- or generator-backed hybrids', () => {
    expect(EXAMPLE_SYSTEM_TYPE).toMatch(/backed by the grid or a generator/);
    expect(EXAMPLE_BASIS_NOTE).toMatch(/5\.82/);
    expect(EXAMPLE_BASIS_NOTE).toMatch(/4\.74/);
    const page = read('app/solutions/solar-sizing/page.tsx');
    expect(page).toMatch(/\{EXAMPLE_BASIS_NOTE\}/);
    expect(page).toMatch(/\{EXAMPLE_SYSTEM_TYPE\}/);
    expect(page).toMatch(/example\.offGridPvKwp/);
  });
  it('off-grid arrays on 4.74 × 0.78 = 3.6972', () => {
    const by = Object.fromEntries(GUIDE_EXAMPLES.map((e) => [e.name, e]));
    // 3 ÷ 3.6972 = 0.8114 kWp → 811.4 ÷ 450 = 1.80 → 2 × 450 W = 0.90 kWp
    expect(by['Basic Home System'].offGridPvKwp).toBeCloseTo(0.8114, 4);
    expect(by['Basic Home System'].offGridModules).toBe(2);
    // 8 ÷ 3.6972 = 2.1638 → 2163.8 ÷ 450 = 4.81 → 5 × 450 W = 2.25 kWp
    expect(by['Standard Home System'].offGridPvKwp).toBeCloseTo(2.1638, 4);
    expect(by['Standard Home System'].offGridArrayKwp).toBeCloseTo(2.25, 6);
    // 20 ÷ 3.6972 = 5.4095 → 5409.5 ÷ 550 = 9.84 → 10 × 550 W = 5.50 kWp
    expect(by['Premium Home + AC'].offGridModules).toBe(10);
    // 15 ÷ 3.6972 = 4.0571 → 4057.1 ÷ 550 = 7.38 → 8 × 550 W = 4.40 kWp
    expect(by['Small Office'].offGridModules).toBe(8);
    // 100 ÷ 3.6972 = 27.047 → 27047 ÷ 550 = 49.18 → 50 × 550 W = 27.5 kWp
    expect(by['Commercial (Warehouse)'].offGridModules).toBe(50);
    // hybrid arrays unchanged: 8 ÷ (5.82 × 0.78 = 4.5396) = 1.7623 kWp
    expect(by['Standard Home System'].pvKwp).toBeCloseTo(1.7623, 4);
  });
});

describe('7. Test-file names in comments point at real files', () => {
  it('nasaMonthly.ts and sustainability.js name existing test files', () => {
    for (const f of ['lib/solar/nasaMonthly.ts', 'lib/solar-genius/server/sustainability.js']) {
      const names = [...read(f).matchAll(/tests\/regression\/[a-z0-9-]+\.test\.tsx?/g)].map((m) => m[0]);
      expect(names.length).toBeGreaterThan(0);
      for (const n of names) expect(fs.existsSync(path.join(process.cwd(), n))).toBe(true);
    }
  });
});

describe('1b. Maintenance hub tariff table uses the same dated, sourced figures', () => {
  it('reads lib/solar-genius/kplc-tariff-2023.json; the unsourced 2024 rows are gone', () => {
    const page = read('app/maintenance-hub/electrical/page.tsx');
    expect(page).toContain("from '@/lib/solar-genius/kplc-tariff-2023.json'");
    for (const old of ['KES 15.80/kWh', 'KES 14.50/kWh', 'KES 12.20/kWh', 'KES 15,000/month', 'KPLC Tariff Categories (2024)']) expect(page).not.toContain(old);
    expect(page).toContain('{KPLC_TARIFF_2023.vatBasis}');
    // the engine reads the same file: DC3 20.97, SC2 16.40
    const data = JSON.parse(read('lib/solar-genius/kplc-tariff-2023.json'));
    expect(fin.KPLC_TARIFFS_2026.domestic.DC3.energyKES).toBe(data.domestic.DC3.energyKES);
    expect(fin.KPLC_TARIFFS_2026.domestic.DC3.upTo).toBe(Infinity);
    expect(data.smallCommercial.SC2.energyKES).toBe(16.4);
  });
});

describe('8. Sourced BOQ subtotal note', () => {
  it('says the lines have different VAT bases', () => {
    expect(sourcedBoq({ systemKw: 5, batteryKwh: 10 }).equipmentSubtotal.note).toMatch(/lines have different VAT bases \(see each source\)/);
  });
});
