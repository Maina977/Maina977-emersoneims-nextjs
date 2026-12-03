/**
 * Module (cell) temperature by mounting, 2026-11-29 (lib/solar/design/moduleTemperature.ts).
 *
 * Model: PVsyst constant thermal-loss model (Faiman 2008 form, U_v = 0):
 *   T_cell = T_amb + α·G·(1 − η) / U_c,  α = 0.9,  U_c = 29 / 20 / 15 W/m²K
 *   (open rack / roof with air gap / flush or insulated back; PVsyst 7 Help "Array Thermal
 *   losses"; 29 and 15 also in pvlib.temperature.pvsyst_cell's PVsyst parameters).
 *
 * Every expected value below was worked by hand from that formula (shown next to it). TEST
 * module and inverter values only, the same as the other solar regression tests; not products.
 */
import { describe, it, expect } from 'vitest';
import {
  cellTemperaturePvsyst, resolveThermal, moduleEfficiency, designTemperatures, dcCableAmbient, weatherTemperatureDefaults, thermalCellC,
  MOUNTING_INFO, ROOFTOP_ADDER_C, DEFAULT_MODULE_EFFICIENCY, MODULE_TEMPERATURE_BASIS, modelledFromSource,
} from '@/lib/solar/design/moduleTemperature';
import { validateStrings, cableTemperatureCheck, type Module, type Inverter, type CableRun } from '@/lib/solar/design/validate';
import { simulateProduction, PVWATTS_DEFAULT_LOSSES } from '@/lib/solar/design/production';
import { simulateHourly } from '@/lib/solar/design/hourly';
import { buildProposal, type ProposalInput } from '@/lib/solar/design/proposal';
import { applyWeatherTemperatureDefaults, temperatureModelled, buildHourlyInput, thermalFromForm, formToProposalInput, WORKED_EXAMPLE_FORM, WORKED_EXAMPLE_BOM, cablesFromForm } from '@/lib/solar/design/proposalForm';
import { checkProposalRequest } from '@/lib/solar/design/proposalRequest';
import { resolveConditions, AMBIENT_AIR_XLPE, AMBIENT_AIR_PVC, ambientFactorXlpeAir } from '@/lib/solar/cableCorrections';
import SolarCalculatorEngine, { PV_CABLE_AIR_ONLY_NOTE } from '@/components/solar-modules/crc/core/calculator/SolarCalculatorEngine';
import type { LibraryEntry } from '@/lib/solar/design/datasheet';
import type { HourlyResult } from '@/lib/solar/design/hourly';
import path from 'path';
import fs from 'fs';
import { createRequire } from 'module';

const MOD: Module = { model: 'TEST-module-550', pmaxW: 550, vocV: 49.5, iscA: 13.9, vmpV: 41.5, impA: 13.1, betaVocPct: -0.27, betaVmpPct: -0.35, alphaIscPct: 0.048, gammaPmaxPct: -0.35, noctC: 45, maxSystemV: 1500, maxSeriesFuseA: 25, datasheet: 'TEST module rev A' };
const INV: Inverter = { model: 'TEST-inverter', acKw: 15, maxDcV: 1000, mpptMinV: 200, mpptMaxV: 850, mpptCount: 2, maxInputA: 26, maxIscA: 40, generatorCompatibility: null, datasheet: 'TEST inverter rev B' };
const get = (r: { checks: Array<{ id: string }> }, id: string) => r.checks.find((c) => c.id === id) as ReturnType<typeof validateStrings>['checks'][number];

describe('cell temperature: hand-worked examples (η = 0.1 unless stated)', () => {
  // ΔT = 0.9 × 1000 × (1 − 0.1) / U_c = 810 / U_c
  it('open rack, 35 °C, 1000 W/m²: 35 + 810/29 = 62.931 °C', () => expect(cellTemperaturePvsyst(35, 1000, 29, 0.1)).toBeCloseTo(62.931, 3));
  it('roof with air gap, 35 °C, 1000 W/m²: 35 + 810/20 = 75.5 °C', () => expect(cellTemperaturePvsyst(35, 1000, 20, 0.1)).toBeCloseTo(75.5, 9));
  it('flush / insulated back, 35 °C, 1000 W/m²: 35 + 810/15 = 89.0 °C', () => expect(cellTemperaturePvsyst(35, 1000, 15, 0.1)).toBeCloseTo(89, 9));
  it('roof with air gap, 25 °C, 800 W/m²: 25 + 0.9 × 800 × 0.9 / 20 = 57.4 °C; power factor 1 − 0.0035 × 32.4 = 0.8866', () => {
    const t = cellTemperaturePvsyst(25, 800, 20, 0.1);
    expect(t).toBeCloseTo(57.4, 9);
    expect(1 + (-0.35 / 100) * (t - 25)).toBeCloseTo(0.8866, 9);
  });
  it('no sun: module = air temperature', () => expect(cellTemperaturePvsyst(-5, 0, 20, 0.1)).toBe(-5));
  it('the U_c values are PVsyst 29, 20, 15 W/m²K (29 and 15 also in pvlib); the basis cites the PVsyst help for them', () => {
    expect([MOUNTING_INFO['open-rack'].ucWm2K, MOUNTING_INFO['roof-gap'].ucWm2K, MOUNTING_INFO.flush.ucWm2K]).toEqual([29, 20, 15]);
    expect(MODULE_TEMPERATURE_BASIS).toMatch(/U_c values and α from the PVsyst 7 Help .*29 and 15 also in pvlib/);
  });
  it('η from the datasheet: 550 W ÷ (2.278 × 1.134 m² × 1000) = 0.21291; roof gap at 35 °C: 35 + 900 × 0.78709 / 20 = 70.419 °C', () => {
    const e = moduleEfficiency({ pmaxW: 550, lengthMm: 2278, widthMm: 1134 });
    expect(e.efficiency).toBeCloseTo(0.21291, 5);
    expect(cellTemperaturePvsyst(35, 1000, 20, e.efficiency)).toBeCloseTo(70.419, 3);
    expect(moduleEfficiency({ pmaxW: 550 }).efficiency).toBe(DEFAULT_MODULE_EFFICIENCY);
    expect(moduleEfficiency({ pmaxW: 550 }).source).toMatch(/not entered/);
  });
  it('N2: dimensions giving an implausible η (550 W on 2.278 × 0.5 m = 48.3 %) say so, and 0.1 is used', () => {
    const e = moduleEfficiency({ pmaxW: 550, lengthMm: 2278, widthMm: 500 });
    expect(e.efficiency).toBe(DEFAULT_MODULE_EFFICIENCY);
    expect(e.source).toMatch(/implausible η of 48\.3 %/);
    expect(e.source).not.toMatch(/not entered/);
  });
  it('mounting order: open rack < roof gap < flush at the same conditions', () => {
    const t = (u: number) => cellTemperaturePvsyst(30, 1000, u, 0.2);
    expect(t(29)).toBeLessThan(t(20));
    expect(t(20)).toBeLessThan(t(15));
  });
});

describe('mounting defaults (assumed and flagged)', () => {
  it('entered mounting is used and not flagged', () => {
    const t = resolveThermal({ mounting: 'flush' });
    expect(t).toMatchObject({ mounting: 'flush', mountingAssumed: false, ucWm2K: 15 });
  });
  it('blank + ground site = open rack, assumed; blank + roof or unknown = roof with air gap, assumed', () => {
    expect(resolveThermal({ siteMounting: 'ground' })).toMatchObject({ mounting: 'open-rack', mountingAssumed: true });
    expect(resolveThermal({ siteMounting: 'roof' })).toMatchObject({ mounting: 'roof-gap', mountingAssumed: true });
    expect(resolveThermal({})).toMatchObject({ mounting: 'roof-gap', mountingAssumed: true });
  });
});

describe('string voltages use the modelled module temperature', () => {
  const temps = { recordLowC: 10, maxAmbientC: 35 };
  it('hot Vmp, roof gap, 16 modules: 16 × 41.5 × (1 − 0.0035 × (75.5 − 25)) = 546.638 V', () => {
    const r = validateStrings(MOD, INV, { modulesPerString: 16, stringsPerMppt: [1, 1] }, { ...temps, mounting: 'roof-gap' });
    expect(get(r, 'hot-vmp').value).toBeCloseTo(546.64, 2);
    expect(get(r, 'module-temperature')).toMatchObject({ verdict: 'PASS', value: 75.5, unit: '°C' });
    expect(get(r, 'module-temperature').note).toMatch(/modelled/);
  });
  it('without a mounting the old NOCT model is kept (callers that predate the input): 568.13 V', () => {
    const r = validateStrings(MOD, INV, { modulesPerString: 16, stringsPerMppt: [1, 1] }, temps);
    expect(get(r, 'hot-vmp').value).toBeCloseTo(568.13, 1);
    expect(get(r, 'module-temperature')).toBeUndefined();
  });
  it('an assumed mounting makes the module-temperature check a WARN that says so', () => {
    const r = validateStrings(MOD, INV, { modulesPerString: 16, stringsPerMppt: [1, 1] }, { ...temps, thermal: resolveThermal({}) });
    expect(get(r, 'module-temperature').verdict).toBe('WARN');
    expect(get(r, 'module-temperature').note).toMatch(/not chosen/);
  });
  it('a bad mounting is refused input', () => {
    const r = validateStrings(MOD, INV, { modulesPerString: 16, stringsPerMppt: [1, 1] }, { ...temps, mounting: 'tracker' as never });
    expect(r.errors.join(' ')).toMatch(/Mounting must be/);
  });
});

describe('boundary: string over-voltage at the record low (cold)', () => {
  // Voc(−5 °C) = 49.5 × (1 + 0.0027 × 30) = 53.5095 V per module; limit min(1000, 1500) = 1000 V
  const t = { recordLowC: -5, maxAmbientC: 30, mounting: 'roof-gap' as const };
  it('19 modules: 19 × 53.5095 = 1016.68 V > 1000 V → REFUSE, with the over-voltage note', () => {
    const r = validateStrings(MOD, INV, { modulesPerString: 19, stringsPerMppt: [1] }, t);
    expect(get(r, 'cold-voc').value).toBeCloseTo(1016.68, 2);
    expect(get(r, 'cold-voc').verdict).toBe('REFUSE');
    expect(get(r, 'cold-voc').note).toMatch(/Over-voltage on a cold morning/);
    expect(r.valid).toBe(false);
  });
  it('18 modules: 18 × 53.5095 = 963.17 V ≤ 1000 V → PASS', () => {
    const r = validateStrings(MOD, INV, { modulesPerString: 18, stringsPerMppt: [1] }, t);
    expect(get(r, 'cold-voc').value).toBeCloseTo(963.17, 2);
    expect(get(r, 'cold-voc').verdict).toBe('PASS');
  });
  it('the cold check does not depend on the mounting (no sun at dawn)', () => {
    const a = validateStrings(MOD, INV, { modulesPerString: 18, stringsPerMppt: [1] }, { ...t, mounting: 'open-rack' });
    const b = validateStrings(MOD, INV, { modulesPerString: 18, stringsPerMppt: [1] }, { ...t, mounting: 'flush' });
    expect(get(a, 'cold-voc').value).toBe(get(b, 'cold-voc').value);
  });
  // Review of 1ff774d8, S1. 18 modules at a MODELLED record low of 0 °C: 49.5 × (1 + 0.0027 × 25) × 18 = 951.14 V;
  // limit 970 V (module max system voltage) → margin (970 − 951.14)/970 = 1.94 % < 3 % → WARN, not PASS.
  it('S1: cold Voc with a thin margin on a MODELLED record low is WARN, with a station-record recommendation', () => {
    const r = validateStrings({ ...MOD, maxSystemV: 970 }, INV, { modulesPerString: 18, stringsPerMppt: [1] }, { recordLowC: 0, maxAmbientC: 30, mounting: 'roof-gap', recordLowModelled: true });
    const c = get(r, 'cold-voc');
    expect(c.value).toBeCloseTo(951.14, 2);
    expect(c.marginPct).toBeCloseTo(1.94, 2);
    expect(c.verdict).toBe('WARN');
    expect(c.note).toMatch(/weather-year default, not a station record.*nearest weather station/);
    expect(r.valid).toBe(true); // a WARN does not refuse the design
  });
  it('S1: the same string with a station record low is PASS; a modelled low with a wide margin is PASS; over the limit stays REFUSE', () => {
    expect(get(validateStrings({ ...MOD, maxSystemV: 970 }, INV, { modulesPerString: 18, stringsPerMppt: [1] }, { recordLowC: 0, maxAmbientC: 30, mounting: 'roof-gap' }), 'cold-voc').verdict).toBe('PASS');
    // 16 modules: 845.46 V vs 970 V, margin 12.8 %
    expect(get(validateStrings({ ...MOD, maxSystemV: 970 }, INV, { modulesPerString: 16, stringsPerMppt: [1] }, { recordLowC: 0, maxAmbientC: 30, mounting: 'roof-gap', recordLowModelled: true }), 'cold-voc').verdict).toBe('PASS');
    expect(get(validateStrings(MOD, INV, { modulesPerString: 19, stringsPerMppt: [1] }, { recordLowC: -5, maxAmbientC: 30, mounting: 'roof-gap', recordLowModelled: true }), 'cold-voc').verdict).toBe('REFUSE');
  });
  it('module max system voltage below the inverter limit governs: 1000 V module, 1100 V inverter, 19 modules → REFUSE against 1000 V', () => {
    const r = validateStrings({ ...MOD, maxSystemV: 1000 }, { ...INV, maxDcV: 1100 }, { modulesPerString: 19, stringsPerMppt: [1] }, t);
    expect(get(r, 'cold-voc')).toMatchObject({ verdict: 'REFUSE', limit: 1000 });
    expect(get(r, 'cold-voc').note).toMatch(/module maximum system voltage/);
  });
});

describe('boundary: MPPT dropout at the record high (hot)', () => {
  // 6 modules, 35 °C, MPPT min 200 V:
  //   flush: T = 89 °C, 6 × 41.5 × (1 − 0.0035 × 64) = 6 × 32.204 = 193.224 V < 200 → REFUSE
  //   open rack: T = 62.931 °C, 6 × 41.5 × (1 − 0.0035 × 37.931) = 215.943 V → PASS
  const d = { modulesPerString: 6, stringsPerMppt: [1] };
  it('flush mounting: 193.22 V < 200 V → REFUSE with the dropout note', () => {
    const r = validateStrings(MOD, INV, d, { recordLowC: 10, maxAmbientC: 35, mounting: 'flush' });
    expect(get(r, 'hot-vmp').value).toBeCloseTo(193.22, 2);
    expect(get(r, 'hot-vmp').verdict).toBe('REFUSE');
    expect(get(r, 'hot-vmp').note).toMatch(/below the MPPT minimum/);
  });
  // Review of 1ff774d8, S1: 5 modules open rack at 35 °C: 5 × 41.5 × (1 − 0.0035 × 37.931) = 179.95 V; MPPT min 175 V → margin 2.83 % < 3 %.
  it('S1: hot Vmp with a thin margin on a MODELLED high is WARN; the same with a station record is PASS', () => {
    const d5 = { modulesPerString: 5, stringsPerMppt: [1] };
    const inv = { ...INV, mpptMinV: 175 };
    const m = validateStrings(MOD, inv, d5, { recordLowC: 10, maxAmbientC: 35, mounting: 'open-rack', maxAmbientModelled: true });
    expect(get(m, 'hot-vmp').value).toBeCloseTo(179.95, 2);
    expect(get(m, 'hot-vmp').marginPct).toBeCloseTo(2.83, 2);
    expect(get(m, 'hot-vmp').verdict).toBe('WARN');
    expect(get(m, 'hot-vmp').note).toMatch(/weather-year default, not a station record/);
    expect(get(validateStrings(MOD, inv, d5, { recordLowC: 10, maxAmbientC: 35, mounting: 'open-rack' }), 'hot-vmp').verdict).toBe('PASS');
  });
  it('the same string open-rack: 215.94 V ≥ 200 V → PASS (the mounting decides)', () => {
    const r = validateStrings(MOD, INV, d, { recordLowC: 10, maxAmbientC: 35, mounting: 'open-rack' });
    expect(get(r, 'hot-vmp').value).toBeCloseTo(215.94, 2);
    expect(get(r, 'hot-vmp').verdict).toBe('PASS');
  });
});

describe('energy: temperature derating follows the mounting', () => {
  const base = { site: { latDeg: -1.3, tiltDeg: 10, azimuthDeg: 0 }, ghiMonthly: Array(12).fill(5.5), ghiSource: 'test', ambientMonthlyC: Array(12).fill(25), ambientSource: 'test', inverter: { acKw: 20, nominalEfficiency: 0.96 }, losses: PVWATTS_DEFAULT_LOSSES, lossesSource: 'test' };
  const run = (mounting?: 'open-rack' | 'roof-gap' | 'flush') => simulateProduction({ ...base, array: { dcKw: 10, gammaPmaxPct: -0.35, noctC: 45, ...(mounting ? { thermal: resolveThermal({ mounting }) } : {}) } });
  it('hotter mounting, more temperature loss, less energy', () => {
    const o = run('open-rack'), g = run('roof-gap'), f = run('flush');
    expect(o.temperatureLossPct).toBeLessThan(g.temperatureLossPct);
    expect(g.temperatureLossPct).toBeLessThan(f.temperatureLossPct);
    expect(o.annualKwh).toBeGreaterThan(g.annualKwh);
    expect(g.annualKwh).toBeGreaterThan(f.annualKwh);
    expect(g.assumptions.join(' ')).toMatch(/Module temperature \(modelled/);
  });
  it('no thermal model: the NOCT result is unchanged (pvlib-benchmarked path)', () => {
    expect(run().assumptions.join(' ')).toMatch(/NOCT model/);
  });
  it('hourly: one hour at 800 W/m² POA-equivalent is derated by exactly the hand factor, and the result names its model', () => {
    const hours = 24 * 28;
    const ghi = Array.from({ length: hours }, (_, h) => (h % 24 >= 6 && h % 24 < 18 ? 600 : 0));
    const mk = (thermal?: ReturnType<typeof resolveThermal>) => simulateHourly({ site: { latDeg: 0, lonDeg: 37, tiltDeg: 0, azimuthDeg: 0 }, start: '2025-03-01T00:30:00.000Z', ghiWm2: ghi, tempC: Array(hours).fill(25), weatherSource: 'synthetic', array: { dcKw: 10, gammaPmaxPct: -0.35, noctC: 45, ...(thermal ? { thermal } : {}) }, inverter: { acKw: 20, nominalEfficiency: 0.96 }, losses: PVWATTS_DEFAULT_LOSSES, lossesSource: 'test' });
    const g = mk(resolveThermal({ mounting: 'roof-gap' })), f = mk(resolveThermal({ mounting: 'flush' }));
    expect(g.temperatureModel).toMatchObject({ mounting: 'roof-gap', ucWm2K: 20 });
    expect(f.annualKwh).toBeLessThan(g.annualKwh);
    expect(g.temperatureLossPct!).toBeGreaterThan(0);
    // Horizontal plane (tilt 0): POA = GHI = 600 W/m² every daylight hour; T = 25 + 0.9 × 600 × 0.9/20 = 49.3 °C;
    // DC factor 1 − 0.0035 × 24.3 = 0.91495, so the temperature loss is 8.505 % → 8.5 % (one decimal).
    expect(g.temperatureLossPct).toBeCloseTo(8.5, 1);
    expect(mk().temperatureModel).toBeUndefined();
  });
});

describe('DC cable ambient by route (hand-worked) and the cable temperature check', () => {
  const t = resolveThermal({ mounting: 'roof-gap' }); // η 0.1
  it('behind the modules: the module temperature 35 + 810/20 = 75.5 °C', () => expect(dcCableAmbient('in-array', 35, t).ambientC).toBe(75.5));
  it('on a sunlit roof: 35 + 33 = 68 °C (NEC 310.15(B)(2) adder)', () => { expect(ROOFTOP_ADDER_C).toBe(33); expect(dcCableAmbient('roof-surface', 35, t).ambientC).toBe(68); });
  it('clear of the roof: the site ambient 35 °C', () => expect(dcCableAmbient('clear-of-roof', 35, t).ambientC).toBe(35));
  const run = (o: Partial<CableRun>): CableRun => ({ name: 'PV1', kind: 'dc-pv', lengthM: 20, csaMm2: 6, designCurrentA: 17.4, systemV: 600, tabulatedAmpacityA: 46, ambientFactor: 0.94, groupingFactor: 1, maxDropPct: 1.5, ...o });
  const temps = { recordLowC: 10, maxAmbientC: 35 };
  it('XLPE on a sunlit roof: 68 °C → Ca 0.58 (next tabulated 70 °C); entered 0.94 (the 35 °C PVC value) → REFUSE', () => {
    const c = cableTemperatureCheck(run({ route: 'roof-surface', insulation: 'xlpe' }), temps, t)!;
    expect(c).toMatchObject({ verdict: 'REFUSE', value: 0.94, limit: 0.58 });
    expect(c.note).toMatch(/Re-rate the cable with Ca 0.58/);
  });
  it('the same run with Ca 0.58 entered → PASS', () => expect(cableTemperatureCheck(run({ route: 'roof-surface', insulation: 'xlpe', ambientFactor: 0.58 }), temps, t)!.verdict).toBe('PASS'));
  it('PVC behind the modules (75.5 °C) has no rating → REFUSE', () => expect(cableTemperatureCheck(run({ route: 'in-array', insulation: 'pvc' }), temps, t)!).toMatchObject({ verdict: 'REFUSE', value: 75.5, limit: 60 }));
  it('clear of the roof, PVC, 35 °C: Ca 0.94 → PASS', () => expect(cableTemperatureCheck(run({ route: 'clear-of-roof', insulation: 'pvc' }), temps, t)!).toMatchObject({ verdict: 'PASS', limit: 0.94 }));
  it('route not stated → WARN, not checked, listing the modelled ambient for each route', () => {
    const c = cableTemperatureCheck(run({}), temps, t)!;
    expect(c.verdict).toBe('WARN');
    expect(c.note).toMatch(/75.5 °C.*68 °C.*35 °C/);
  });
  it('S2: behind the modules at 34 °C, roof gap: 34 + 40.5 = 74.5 °C → XLPE 75 °C row 0.50; at 39 °C: 79.5 °C → 80 °C row 0.41 (no longer refused)', () => {
    expect(cableTemperatureCheck(run({ route: 'in-array', insulation: 'xlpe', ambientFactor: 0.5 }), { recordLowC: 10, maxAmbientC: 34 }, t)!).toMatchObject({ verdict: 'PASS', limit: 0.5 });
    expect(cableTemperatureCheck(run({ route: 'in-array', insulation: 'xlpe', ambientFactor: 0.41 }), { recordLowC: 10, maxAmbientC: 39 }, t)!).toMatchObject({ verdict: 'PASS', limit: 0.41 });
    // 41 °C: 81.5 °C, above the table's 80 °C → REFUSE with the 80 °C limit
    expect(cableTemperatureCheck(run({ route: 'in-array', insulation: 'xlpe', ambientFactor: 0.41 }), { recordLowC: 10, maxAmbientC: 41 }, t)!).toMatchObject({ verdict: 'REFUSE', value: 81.5, limit: 80 });
  });
  // Review of f204ded1, R3: a run explicitly of PV kind keeps the "route not stated" WARN.
  it('R3: dc-pv and dc-string runs with no route → WARN "Cable route not stated"; with a route but no insulation → WARN on the insulation', () => {
    for (const kind of ['dc-pv', 'dc-string'] as const) {
      const c = cableTemperatureCheck(run({ kind, route: undefined, insulation: undefined }), temps, t)!;
      expect(c.verdict, kind).toBe('WARN');
      expect(c.note, kind).toMatch(/^Cable route not stated/);
      const i = cableTemperatureCheck(run({ kind, route: 'roof-surface' }), temps, t)!;
      expect(i.verdict, kind).toBe('WARN');
      expect(i.note, kind).toMatch(/^Insulation \(pvc or xlpe\) not stated/);
    }
  });
  it('R3: the proposal form labels a blank kind as not stated (no cable-temperature check), not as dc-pv', () => {
    const page = fs.readFileSync(path.join(process.cwd(), 'components/solar-modules/crc/src/pages/ProposalPage.tsx'), 'utf8');
    expect(page).toContain("['', '— not stated (currents checked as dc-pv; no cable-temperature check: choose the kind)']");
    expect(page).not.toContain("'— dc-pv (all strings of an MPPT)'");
  });
  it('N3: a run with no kind, route or insulation (possibly a legacy AC run) gets no PV cable-temperature check; with a route it does', () => {
    expect(cableTemperatureCheck(run({ kind: undefined }), temps, t)).toBeNull();
    expect(cableTemperatureCheck(run({ kind: undefined, route: 'clear-of-roof', insulation: 'pvc' }), temps, t)!.verdict).toBe('PASS');
  });
  it('AC and battery cables get no PV cable temperature check', () => {
    expect(cableTemperatureCheck(run({ kind: 'ac' }), temps, t)).toBeNull();
    expect(cableTemperatureCheck(run({ kind: 'dc-battery' }), temps, t)).toBeNull();
  });
});

// Review of f204ded1, R1: the two legacy copies rounded to the nearest row and clamped at 75 °C.
describe('R1: every engineering-approval.js copy reads the next row at or above and refuses above the top row', () => {
  const copies = ['lib/solar-genius/server/engineering-approval.js', 'components/solar-modules/crc/server/engineering-approval.js', 'external/EMERSONEIMS-SolarGeniusPro/SolarGeniusPro/crc/server/engineering-approval.js'];
  for (const f of copies) {
    const lib = createRequire(import.meta.url)(path.join(process.cwd(), f)) as { cableAmpacityDerated: (p: Record<string, unknown>) => { correctionFactors: { ambientTemperature: number } } };
    const ca = (ambientC: number, insulationType: 'XLPE' | 'PVC') => lib.cableAmpacityDerated({ conductorMaterial: 'copper', csaMm2: 4, installationMethod: 'C', ambientC, groupedCircuits: 1, insulationType }).correctionFactors.ambientTemperature;
    it(`${f}: XLPE 78 °C → 80 °C row 0.41; 76 °C → 0.41; 75 °C → 0.50`, () => {
      expect(ca(78, 'XLPE')).toBe(0.41);
      expect(ca(76, 'XLPE')).toBe(0.41);
      expect(ca(75, 'XLPE')).toBe(0.5);
    });
    it(`${f}: XLPE 95 °C and PVC 61 °C are refused (above the top row)`, () => {
      expect(() => ca(95, 'XLPE')).toThrow(/above the XLPE .*table \(max 80 °C\)/);
      expect(() => ca(61, 'PVC')).toThrow(/above the PVC .*table \(max 60 °C\)/);
    });
    it(`${f}: 32 °C reads the 35 °C row (round up, not to the nearest 30 °C row)`, () => {
      expect(ca(32, 'PVC')).toBe(0.94);
      expect(ca(32, 'XLPE')).toBe(0.96);
    });
  }
});

describe('cable sizer XLPE factors are lib/solar-genius engineering-approval.js values', () => {
  const lib = createRequire(import.meta.url)(path.join(process.cwd(), 'lib/solar-genius/server/engineering-approval.js')) as { cableAmpacityDerated: (p: Record<string, unknown>) => { correctionFactors: { ambientTemperature: number } } };
  it('every XLPE ambient factor equals the lib function', () => {
    for (const k of Object.keys(AMBIENT_AIR_XLPE).map(Number)) {
      expect(lib.cableAmpacityDerated({ conductorMaterial: 'copper', csaMm2: 4, installationMethod: 'C', ambientC: k, groupedCircuits: 1, insulationType: 'XLPE' }).correctionFactors.ambientTemperature).toBe(AMBIENT_AIR_XLPE[k]);
    }
    expect(ambientFactorXlpeAir(76)).toBe(0.41);
    expect(ambientFactorXlpeAir(80)).toBe(0.41);
    expect(ambientFactorXlpeAir(81)).toBeUndefined();
  });
  // Review of 1ff774d8, S2: every Table B.52.14 factor follows √((θ_max − θ_a)/(θ_max − 30)), θ_max 70 °C PVC, 90 °C XLPE.
  it('S2: both columns, including XLPE 80 °C = √(10/60) = 0.41, equal the conductor-temperature relation', () => {
    for (const [k, v] of Object.entries(AMBIENT_AIR_XLPE)) expect(v, `XLPE ${k}`).toBe(Math.round(Math.sqrt((90 - Number(k)) / 60) * 100) / 100);
    for (const [k, v] of Object.entries(AMBIENT_AIR_PVC)) expect(v, `PVC ${k}`).toBe(Math.round(Math.sqrt((70 - Number(k)) / 40) * 100) / 100);
    expect(AMBIENT_AIR_XLPE[80]).toBe(0.41);
  });
  it('PV cable conditions: ground array, route not chosen = clear of roof: 30 °C → XLPE 1.00', () => {
    const c = resolveConditions({ ambientC: 30, pvCable: { siteMounting: 'ground' } });
    expect(c.pv).toMatchObject({ cableAmbientC: 30, route: 'clear-of-roof', routeAssumed: true });
    expect(c.ca).toBe(1);
  });
  it('PV cable behind the modules above 75 °C: no XLPE factor, the basis hands it to an electrician', () => {
    // 40 + 0.9 × 1000 × 0.9 / 20 = 80.5 °C > 75 °C
    const c = resolveConditions({ ambientC: 40, pvCable: { mounting: 'roof-gap', route: 'in-array' } });
    expect(c.pv!.cableAmbientC).toBe(80.5);
    expect(c.ca).toBeUndefined();
  });
  it('PV cable conditions: roof array, route not chosen = sunlit roof; 30 °C + 33 = 63 °C → XLPE 0.65 (65 °C row)', () => {
    const c = resolveConditions({ ambientC: 30, pvCable: { siteMounting: 'roof' } });
    expect(c.pv).toMatchObject({ cableAmbientC: 63, route: 'roof-surface', routeAssumed: true });
    expect(c.ca).toBe(0.65);
  });
  it('calculator PV string: route chosen → rated at the modelled temperature and says so; not chosen → air temperature with the note', () => {
    const e = new SolarCalculatorEngine();
    // 36 panels: 4 strings of 9, string Vmp 9 × 41.6 = 374.4 V, 25 m, In 25 A (string fuse), drop limit 1.5 %.
    const s = { panels: 36, panelWatt: 550, inverterKw: 10, batteryKwh: 10, systemType: 'hybrid' } as never;
    // Air 40 °C, PVC Ca 0.87: 4 mm² 36 × 0.87 = 31.3 A ≥ 25 A but drop 2 × 25 × 25 × 0.0225 / 4 = 7.03 V = 1.88 % > 1.5 %;
    // 6 mm² 46 × 0.87 = 40.0 A, drop 4.69 V = 1.25 % → 6 mm².
    const plain = e.generateWiringSpecs(s, { ambientC: 40 }).find((x) => /PV strings/.test(x.segment))!;
    expect(plain.sizingBasis).toContain(PV_CABLE_AIR_ONLY_NOTE);
    expect(plain.cableSize).toBe('6');
    e.pvCable = { mounting: 'roof-gap', route: 'roof-surface' };
    // Sunlit roof: 40 + 33 = 73 °C → XLPE row 75 °C, Ca 0.50: 6 mm² 46 × 0.50 = 23 A < 25 A; 10 mm² 63 × 0.50 = 31.5 A ≥ 25 A → 10 mm².
    const hot = e.generateWiringSpecs(s, { ambientC: 40 }).find((x) => /PV strings/.test(x.segment))!;
    expect(hot.sizingBasis).toMatch(/modelled cable ambient 40 \+ 33 = 73 °C/);
    expect(hot.sizingBasis).toMatch(/Ca 0\.50 \(Table B\.52\.14\)/);
    expect(hot.cableSize).toBe('10');
    // battery and AC cables are not affected by the PV cable route
    const batA = e.generateWiringSpecs(s, { ambientC: 40 }).find((x) => /Battery/.test(x.segment))!;
    expect(batA.sizingBasis).not.toMatch(/modelled cable ambient/);
  });
});

describe('weather-year defaults (labelled modelled)', () => {
  const w = { tempC: [12.4, 11.1, 18, 31.6, 29, 14], ghiWm2: [0, 0, 300, 900, 500, 0], source: 'NASA POWER hourly (test)' };
  it('record low = lowest hour 11.1 °C; high = hottest daylight hour 31.6 °C; source says modelled and not a station record', () => {
    const d = weatherTemperatureDefaults(w)!;
    expect(d).toMatchObject({ recordLowC: 11.1, maxAmbientC: 31.6 });
    expect(d.source).toMatch(/Modelled default.*not a station record/);
  });
  const wx = { status: 'OK' as const, start: '2025-01-01T00:30:00Z', hours: 6, ...w };
  it('fills only blank values; typed values are kept', () => {
    expect(applyWeatherTemperatureDefaults({}, wx).form).toMatchObject({ 't.recordLowC': '11.1', 't.maxAmbientC': '31.6' });
    const kept = applyWeatherTemperatureDefaults({ 't.recordLowC': '2', 't.source': 'Met station' }, wx);
    expect(kept.form['t.recordLowC']).toBe('2');
    expect(kept.filled).toEqual(['t.maxAmbientC', 't.source']);
  });
  // Review of 1ff774d8, B1: a filled value is ALWAYS named in the source, even under a typed source.
  it('B1: typed source + filled high: the designer\'s text is kept and the modelled value is named', () => {
    const kept = applyWeatherTemperatureDefaults({ 't.recordLowC': '2', 't.source': 'Met station' }, wx);
    expect(kept.form['t.source']).toMatch(/^Met station\. Modelled default from the weather year: high 31\.6 °C \(hottest daylight-hour air temperature\), NASA POWER hourly \(test\)\. .*not a station record/);
    expect(kept.form['t.source']).not.toMatch(/record low/);
  });
  it('B1: typed source "KMD Dagoretti station" + blank record low: the record low is named as modelled, not left under the station', () => {
    const r = applyWeatherTemperatureDefaults({ 't.maxAmbientC': '30', 't.source': 'KMD Dagoretti station' }, wx);
    expect(r.form['t.source']).toMatch(/^KMD Dagoretti station\. Modelled default from the weather year: record low 11\.1 °C/);
    expect(temperatureModelled(r.form, 't.recordLowC')).toBe(true);
    expect(temperatureModelled(r.form, 't.maxAmbientC')).toBe(false);
  });
  it('B1: blank source: our note alone; both values named', () => {
    const r = applyWeatherTemperatureDefaults({}, wx);
    expect(r.form['t.source']).toMatch(/^Modelled default from the weather year: record low 11\.1 °C .* and high 31\.6 °C .*replace them with the station record/);
  });
  it('B1: a second fetch replaces our old note (no duplicates) and still names a value filled earlier', () => {
    const first = applyWeatherTemperatureDefaults({ 't.source': 'Survey' }, wx).form;
    const again = applyWeatherTemperatureDefaults({ ...first, 't.maxAmbientC': '' }, wx).form;
    expect(again['t.source'].match(/Modelled default from the weather year/g)!.length).toBe(1);
    expect(again['t.source']).toMatch(/^Survey\. Modelled default .*record low 11\.1 °C .* and high 31\.6 °C/);
  });
  it('a value the designer retypes is no longer counted as modelled', () => {
    const r = applyWeatherTemperatureDefaults({}, wx).form;
    expect(temperatureModelled({ ...r, 't.recordLowC': '4' }, 't.recordLowC')).toBe(false);
  });
  it('the modelled flags reach the proposal input', () => {
    const f = { ...applyWeatherTemperatureDefaults({ ...WORKED_EXAMPLE_FORM, 't.recordLowC': '', 't.maxAmbientC': '', 't.source': '' }, wx).form };
    const prod = { annualKwh: 1, monthlyKwh: Array(12).fill(0), clippedKwh: 0, hours: 8760, hourlyAcKwh: [], specificYieldKwhPerKwp: 1, performanceRatio: 0.8, poaKwhM2: 1, assumptions: ['x'], engineVersion: 'x' } as HourlyResult;
    expect(formToProposalInput(f, WORKED_EXAMPLE_BOM, prod, null).input!.temps).toMatchObject({ recordLowC: 11.1, maxAmbientC: 31.6, recordLowModelled: true, maxAmbientModelled: true });
  });
  it('a hot daylight hour, not a hot night, sets the high', () => expect(weatherTemperatureDefaults({ tempC: [40, 20], ghiWm2: [0, 100], source: 'x' })!.maxAmbientC).toBe(20));
});

describe('proposal: one model for checks, energy, export', () => {
  const prov = { manufacturer: 'TEST', datasheetUrl: 'https://example.com/test.pdf', datasheetRevision: 'A', datasheetDate: '2026-01-01', enteredBy: 'test', enteredOn: '2026-11-20', verifiedBy: 'test-2', verifiedOn: '2026-11-20' };
  const entry = <T,>(data: T, kind: 'module' | 'inverter'): LibraryEntry<T> => ({ kind, id: `${kind}-test`, data, provenance: prov, status: 'verified', warnings: [] });
  const production = (pm?: HourlyResult['temperatureModel']) => ({ annualKwh: 20000, monthlyKwh: Array(12).fill(20000 / 12), clippedKwh: 50, hours: 8760, hourlyAcKwh: [], specificYieldKwhPerKwp: 1136, performanceRatio: 0.8, poaKwhM2: 1900, assumptions: ['Weather: test.'], engineVersion: 'solar-hourly test', ...(pm ? { temperatureModel: pm } : {}) }) as unknown as HourlyResult;
  const s = (value: number) => ({ value, source: 'test source' });
  const input = (o: Partial<ProposalInput> = {}): ProposalInput => ({
    reference: 'TEST-T', client: { name: 'Test', siteAddress: 'Test', lat: -1.29, lon: 36.82 }, module: entry(MOD, 'module'), inverter: entry(INV, 'inverter'),
    design: { modulesPerString: 16, stringsPerMppt: [1, 1] }, inverterCount: 1, temps: { recordLowC: 10, maxAmbientC: 35, source: 'test station', mounting: 'roof-gap' }, cables: [], production: production(),
    bom: [], finance: { tariffKesPerKwh: s(25), selfConsumedFraction: s(0.8), tariffEscalationPct: s(0), discountRatePct: s(10), degradationPctPerYear: s(0), omKesPerYear: s(20000), lifetimeYears: 20 }, ...o,
  });
  it('the proposal carries the modelled temperatures and the check uses them', () => {
    const p = buildProposal(input());
    expect(p.temperature).toMatchObject({ mounting: 'roof-gap', mountingAssumed: false, ucWm2K: 20, coldModuleC: 10, hotModuleC: 75.5 });
    expect(p.checks.find((c) => c.id === 'hot-vmp')!.value).toBeCloseTo(546.64, 2);
    expect(p.disclosures.join(' ')).toMatch(/Module temperatures are MODELLED, not measured/);
  });
  it('no mounting, roof site: roof gap assumed (WARN); ground site: open rack assumed', () => {
    const roof = buildProposal(input({ temps: { recordLowC: 10, maxAmbientC: 35, source: 't' } }));
    expect(roof.temperature).toMatchObject({ mounting: 'roof-gap', mountingAssumed: true });
    expect(roof.checks.find((c) => c.id === 'module-temperature')!.verdict).toBe('WARN');
    const ground = buildProposal(input({ temps: { recordLowC: 10, maxAmbientC: 35, source: 't' }, site: { mounting: 'ground', source: 'survey' } }));
    expect(ground.temperature.mounting).toBe('open-rack');
  });
  it('energy simulated for another mounting: named in the reasons (rerun)', () => {
    const t = resolveThermal({ mounting: 'open-rack' });
    const p = buildProposal(input({ production: production({ mounting: 'open-rack', mountingAssumed: false, ucWm2K: 29, efficiency: t.efficiency, text: 'x' }) }));
    expect(p.statusReasons.join(' ')).toMatch(/Energy was simulated for .*Open rack.* run the simulation again/);
    const same = buildProposal(input({ production: production({ mounting: 'roof-gap', mountingAssumed: false, ucWm2K: 20, efficiency: 0.1, text: 'x' }) }));
    expect(same.statusReasons.join(' ')).not.toMatch(/Energy was simulated for/);
  });
  it('a DC cable with a route gets its temperature check in the proposal', () => {
    const cable: CableRun = { name: 'PV-1', kind: 'dc-pv', from: 'Array', to: 'Inverter', method: 'C', conductor: 'copper', lengthM: 20, csaMm2: 6, designCurrentA: 17.4, systemV: 600, tabulatedAmpacityA: 46, ambientFactor: 0.94, groupingFactor: 1, maxDropPct: 1.5, route: 'roof-surface', insulation: 'xlpe' };
    const p = buildProposal(input({ cables: [cable] }));
    expect(p.checks.find((c) => c.id === 'cable-temperature-PV-1')).toMatchObject({ verdict: 'REFUSE', limit: 0.58 });
    expect(p.status).toBe('REFUSED');
  });
  // Review of f204ded1, R2: the engine reads the modelled note in the source itself; leaving the flag out does not clear it.
  it('R2: a source carrying the modelled note sets the flags server-side even when the client sends none (or false)', () => {
    const note = 'Station X. Modelled default from the weather year: record low 0 °C (lowest hourly air temperature) and high 35 °C (hottest daylight-hour air temperature), NASA POWER (test).';
    const p = buildProposal(input({ module: entry({ ...MOD, maxSystemV: 970 }, 'module'), design: { modulesPerString: 18, stringsPerMppt: [1] }, temps: { recordLowC: 0, maxAmbientC: 35, source: note, mounting: 'roof-gap', recordLowModelled: false } }));
    expect(p.temperature).toMatchObject({ recordLowModelled: true, maxAmbientModelled: true });
    // 951.14 V vs 970 V (1.94 %) on a modelled low → WARN, as with the client flag
    expect(p.checks.find((c) => c.id === 'cold-voc')!.verdict).toBe('WARN');
    expect(p.disclosures.join(' ')).toMatch(/record low \(0 °C\) and high \(35 °C\) are taken from one year of gridded weather data/);
  });
  it('R2: a value retyped after the note no longer matches it and is not flagged; no note, no flag', () => {
    const note = 'Modelled default from the weather year: record low 11.1 °C (lowest hourly air temperature), NASA POWER (test).';
    expect(modelledFromSource(note, 11.1, 30)).toEqual({ recordLowModelled: true, maxAmbientModelled: false });
    expect(modelledFromSource(note, 4, 30)).toEqual({ recordLowModelled: false, maxAmbientModelled: false });
    expect(modelledFromSource('KMD station record low 11.1 °C', 11.1, 30)).toEqual({ recordLowModelled: false, maxAmbientModelled: false });
    expect(modelledFromSource('Modelled default from the weather year: high -2.5 °C (x)', 0, -2.5)).toEqual({ recordLowModelled: false, maxAmbientModelled: true });
  });
  it('the API rejects a bad mounting and a client-sent thermal model', () => {
    const bad = checkProposalRequest({ input: { ...input(), temps: { recordLowC: 10, maxAmbientC: 35, source: 't', mounting: 'tracker' } }, format: 'json' });
    expect('error' in bad && bad.error).toMatch(/temps.mounting must be/);
    const sent = checkProposalRequest({ input: { ...input(), temps: { recordLowC: 10, maxAmbientC: 35, source: 't', thermal: resolveThermal({}) } }, format: 'json' });
    expect('error' in sent && sent.error).toMatch(/temps.thermal is computed by the engine/);
  });
  it('B1/S1: modelled site temperatures are marked in the proposal, a disclosure and the export rows; the API takes only booleans', async () => {
    const p = buildProposal(input({ temps: { recordLowC: 10, maxAmbientC: 35, source: 'Station X. Modelled default from the weather year: record low 10 °C', mounting: 'roof-gap', recordLowModelled: true } }));
    expect(p.temperature).toMatchObject({ recordLowModelled: true, maxAmbientModelled: false });
    expect(p.disclosures.join(' ')).toMatch(/record low \(10 °C\) is taken from one year of gridded weather data/);
    const { temperatureRows } = await import('@/lib/solar/design/proposalExport');
    expect(temperatureRows(p).find((r) => r[0] === 'Site record low (°C)')![1]).toBe('10 (modelled: weather-year default, not a station record)');
    const bad = checkProposalRequest({ input: { ...input(), temps: { recordLowC: 10, maxAmbientC: 35, source: 't', recordLowModelled: 'yes' } }, format: 'json' });
    expect('error' in bad && bad.error).toMatch(/temps.recordLowModelled must be true or false/);
  });
  it('Excel and PDF show the modelled temperatures', async () => {
    const { proposalToXlsx, proposalToPdf, temperatureRows } = await import('@/lib/solar/design/proposalExport');
    const ExcelJS = (await import('exceljs')).default;
    const p = buildProposal(input());
    const rows = temperatureRows(p);
    expect(rows.find((r) => /at the high/.test(r[0]))![1]).toBe('75.5');
    const wb = new ExcelJS.Workbook(); await wb.xlsx.load(await proposalToXlsx(p) as unknown as ArrayBuffer);
    const cells: string[] = [];
    wb.getWorksheet('Design checks')!.eachRow((r) => r.eachCell((c) => { cells.push(String(c.value)); }));
    expect(cells).toContain('Temperatures (modelled)');
    expect(cells.join(' ')).toMatch(/Roof-mounted on rails with an air gap/);
    const pdf = proposalToPdf(p);
    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const { pathToFileURL } = await import('node:url');
    pdfjs.GlobalWorkerOptions.workerSrc = pathToFileURL(path.resolve('node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs')).href;
    const doc = await pdfjs.getDocument({ data: pdf.slice() }).promise;
    let text = '';
    for (let n = 1; n <= doc.numPages; n++) text += (await (await doc.getPage(n)).getTextContent()).items.map((i) => ('str' in i ? i.str : '')).join(' ') + ' ';
    text = text.replace(/\s+/g, ' ');
    expect(text).toContain('Temperatures (modelled)');
    expect(text).toMatch(/Module temperature at the high, 1000 W\/m. \(.C, modelled\) 75\.5/);
  }, 30000);
});

describe('form: the same thermal model reaches the simulation and the proposal', () => {
  it('t.mounting reaches buildHourlyInput and formToProposalInput; blank is assumed from s.mounting', () => {
    const f = { ...WORKED_EXAMPLE_FORM, 't.mounting': 'flush' };
    expect(thermalFromForm(f)).toMatchObject({ mounting: 'flush', mountingAssumed: false });
    expect(thermalFromForm({ ...WORKED_EXAMPLE_FORM, 's.mounting': 'ground' })).toMatchObject({ mounting: 'open-rack', mountingAssumed: true });
    const w = { status: 'OK' as const, start: '2025-01-01T00:30:00Z', ghiWm2: Array(8760).fill(0).map((_, h) => (h % 24 >= 6 && h % 24 < 18 ? 500 : 0)), tempC: Array(8760).fill(22), hours: 8760, source: 'synthetic' };
    expect(buildHourlyInput(f, w).input!.array.thermal!.mounting).toBe('flush');
    const prod = { annualKwh: 1, monthlyKwh: Array(12).fill(0), clippedKwh: 0, hours: 8760, hourlyAcKwh: [], specificYieldKwhPerKwp: 1, performanceRatio: 0.8, poaKwhM2: 1, assumptions: ['x'], engineVersion: 'x' } as HourlyResult;
    expect(formToProposalInput(f, WORKED_EXAMPLE_BOM, prod, null).input!.temps.mounting).toBe('flush');
    expect(formToProposalInput({ ...f, 't.mounting': 'tracker' }, WORKED_EXAMPLE_BOM, prod, null).errors.join(' ')).toMatch(/Module mounting must be/);
  });
  it('cable route and insulation are read from the form and checked', () => {
    const errors: string[] = [];
    const runs = cablesFromForm({ 'k.name': 'PV', 'k.route': 'roof-surface', 'k.insulation': 'XLPE', 'k.lengthM': '1' }, errors);
    expect(runs[0]).toMatchObject({ route: 'roof-surface', insulation: 'xlpe' });
    const e2: string[] = [];
    cablesFromForm({ 'k.name': 'PV', 'k.route': 'attic' }, e2);
    expect(e2.join(' ')).toMatch(/route must be/);
  });
  it('thermalCellC is the model function with the resolved values', () => {
    const t = resolveThermal({ mounting: 'roof-gap' });
    expect(thermalCellC(t, 35, 1000)).toBe(designTemperatures({ recordLowC: 10, maxAmbientC: 35 }, t).hotModuleC);
  });
});
