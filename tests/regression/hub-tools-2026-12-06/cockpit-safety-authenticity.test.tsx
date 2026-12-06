/**
 * 2026-12-06 hub audit (SOLARGENIUS-AND-HUB.md): M7 UPS Lab, M8 Simulator, M11 Safety & Learn,
 * M12 Authenticity, DocPack minors. Expected values are worked by hand in the comments.
 */
import * as React from 'react';
import fs from 'fs';
import path from 'path';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import SimulatorClient, {
  DEFAULTS, sizeGenerator, startCaseKva, equipmentAlarms, verdictLabel, GEN_MOTOR_START_FACTOR, type EquipmentCheckInput,
} from '@/components/hub/SimulatorClient';
import { compute as upsCompute, UPS_MODELS, CUSTOM_UPS_ID } from '@/components/hub/UpsLabClient';
import { evaluate as safetyEvaluate } from '@/components/hub/SafetyClient';
import AuthenticityClient, { checklistVerdict, CHECKLISTS } from '@/components/hub/AuthenticityClient';

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8');
/** Source with block and line comments removed, so the audit notes that quote the old text don't match. */
const code = (p: string) => read(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

describe('M8 Simulator: motor start adds the running base load', () => {
  it('start-case kVA = base kW ÷ PF + motor starting kVA', () => {
    // 80 kW ÷ 0.85 = 94.118 kVA; + 90 kVA = 184.118 kVA
    expect(startCaseKva(80, 0.85, 90)).toBeCloseTo(184.118, 3);
    // edge cases: negative / NaN clamp to 0; PF below 0.6 is floored at 0.6
    expect(startCaseKva(-5, 0.85, 90)).toBe(90);
    expect(startCaseKva(NaN, NaN, NaN)).toBe(0);
    expect(startCaseKva(60, 0.3, 0)).toBeCloseTo(100, 6); // 60 ÷ 0.6
    expect(Number.isFinite(startCaseKva(1e12, 1, 1e12))).toBe(true);
  });
  it('defaults still give 400 kVA (hand check)', () => {
    // derate = (1700−1000)/300×3 + (28−25)/5×2 = 7 + 1.2 = 8.2 %.
    // charge draw = 20 kWh × 0.2 C = 4 kW; running peak = (160 + 4) × 1.15 = 188.6 kW;
    //   kVA = 188.6 / 0.85 = 221.88; kW limit 188.6 / 0.8 = 235.75 → × 1.25 = 294.69 kVA.
    // start case = 184.118 × 1.6 = 294.59 kVA (just below).
    // required 294.69 / (1 − 0.082) = 321.0 → next standard size 400 kVA.
    const g = sizeGenerator({ ...DEFAULTS, batteryBankKwh: 20 });
    expect(GEN_MOTOR_START_FACTOR).toBe(1.6);
    expect(g.startCaseKva).toBeCloseTo(184.118, 3);
    expect(g.requiredKva).toBeCloseTo(294.69, 2);
    expect(g.ratedKva).toBe(400);
  });
  it('a large motor start now governs, including the base load', () => {
    // base 80 kW / 0.85 = 94.12 + motor 200 kVA = 294.12 × 1.6 = 470.6 kVA > running 294.69
    // 470.6 / 0.918 = 512.6 → 625 kVA. (Motor alone, the old rule: 200 × 1.6 = 320 → 400 kVA, too small.)
    const g = sizeGenerator({ ...DEFAULTS, batteryBankKwh: 20, startingKva: 200 });
    expect(g.requiredKva).toBeCloseTo(470.59, 1);
    expect(g.ratedKva).toBe(625);
  });
});

const baseCheck: EquipmentCheckInput = {
  solarKw: 12 * 0.55, controllerRatingA: 80, controllerKind: 'MPPT', peakLoadKw: 160, inverters: 1, inverterUnitKw: 8,
  batteries: 4, batteryChemistry: 'LFP', chargeCRate: 0.2, solarPanels: 12,
  hasDcBreaker: true, hasAcBreaker: true, hasIsolator: true, hasCombiner: true,
};

describe('M8 Simulator: undersized controller / inverter reach the alarms and the verdict', () => {
  it('defaults (12 × 550 W, 80 A controller, one 8 kW inverter, 160 kW peak) raise two faults', () => {
    // controller: 6.6 kW ÷ 48 V = 137.5 A needed; 80 A < 0.9 × 137.5 → fault
    // inverter: 160 kW > 1 × 8 kW → fault
    const a = equipmentAlarms(baseCheck);
    expect(a.map((x) => x.id).sort()).toEqual(['ctrl-undersized', 'inv-undersized']);
    expect(a.every((x) => x.severity === 'fault')).toBe(true);
    expect(a.find((x) => x.id === 'ctrl-undersized')!.detail).toMatch(/137\.5/);
  });
  it('adequate equipment: no alarms, and the verdict is never "Adequate"', () => {
    const a = equipmentAlarms({ ...baseCheck, controllerRatingA: 150, inverterUnitKw: 40, inverters: 4 });
    // 4 × 40 = 160 kW = peak (not above) → pass; 150 A ≥ 0.9 × 137.5
    expect(a).toEqual([]);
    expect(verdictLabel('info')).toBe('Within the checked limits');
    expect(verdictLabel('fault')).toBe('Not adequate');
  });
  it('lead-acid charge rate, missing protections; NaN inputs give no NaN text', () => {
    const a = equipmentAlarms({ ...baseCheck, controllerRatingA: 200, inverterUnitKw: 200, batteryChemistry: 'AGM', chargeCRate: 0.3, hasDcBreaker: false, hasCombiner: false });
    expect(a.map((x) => x.id).sort()).toEqual(['batt-charge', 'protection']);
    expect(a.find((x) => x.id === 'protection')!.detail).toBe('DC breaker, combiner');
    const n = equipmentAlarms({ ...baseCheck, solarKw: NaN, controllerRatingA: NaN, peakLoadKw: NaN, inverterUnitKw: NaN, chargeCRate: NaN });
    for (const x of n) expect(x.detail ?? '').not.toMatch(/NaN|Infinity/);
  });
  it('default screen: "Not adequate" with both faults; no fake power quality, no forecast chart, no "Live"', () => {
    render(<SimulatorClient />);
    expect(screen.getAllByText('Not adequate').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Charge controller undersized').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Inverter undersized').length).toBeGreaterThan(0);
    const src = code('components/hub/SimulatorClient.tsx');
    expect(src).not.toMatch(/<HarmonicsPanel/);
    expect(src).not.toMatch(/Synthetic load profile|Predicted load/);
    expect(src).not.toMatch(/Live cockpit|Live one-line|'Adequate'|No fault conditions/);
    expect(src).not.toMatch(/comp\.inverters \* 8/);
    expect(src).toContain('label="Largest motor starting kVA"');
  });
});

describe('M7 UPS Lab: no shimmer, no brands, data-sheet W rating', () => {
  it('a 1,550 VA / 1,100 W unit with a 1,260 W load is a 115 % overload fault', () => {
    // 2 × 600 W server + 60 W switch = 1,260 W; 1,260 / 1,100 = 114.5 % > 100 % → fault.
    // VA: 1,200/0.95 + 60/0.95 = 1,326.3 VA < 1,550 VA (VA alone would pass — the W limit catches it).
    const r = upsCompute({
      ups: [{ modelId: CUSTOM_UPS_ID, qty: 1 }],
      loads: [{ kind: 'server', qty: 2 }, { kind: 'switch', qty: 1 }],
      mainsPresent: true,
      custom: { ratingVa: 1550, ratingW: 1100, efficiency: 0.95, batteryWh: 0, topology: 'Line-interactive' },
    });
    expect(r.upsCapacityW).toBeCloseTo(1100, 6);
    expect(r.upsCapacityVa).toBeCloseTo(1550, 6);
    expect(r.loadContinuousW).toBe(1260);
    expect((r.loadContinuousW / r.upsCapacityW) * 100).toBeCloseTo(114.5, 1);
    expect(r.isOverloaded).toBe(true);
    expect(r.overloadReasons.some((x) => /continuous/.test(x))).toBe(true);
    expect(r.loadVa).toBeLessThan(r.upsCapacityVa);
  });
  it('custom entry edge cases: zero / NaN ratings → no UPS; W above VA is capped at VA', () => {
    const bad = upsCompute({ ups: [{ modelId: CUSTOM_UPS_ID, qty: 1 }], loads: [{ kind: 'server', qty: 1 }], mainsPresent: true, custom: { ratingVa: 0, ratingW: NaN, efficiency: NaN, batteryWh: -5, topology: 'Line-interactive' } });
    expect(bad.hasNoUps).toBe(true);
    expect(Number.isFinite(bad.headroomPct)).toBe(true);
    const capped = upsCompute({ ups: [{ modelId: CUSTOM_UPS_ID, qty: 1 }], loads: [{ kind: 'server', qty: 1 }], mainsPresent: true, custom: { ratingVa: 1000, ratingW: 5000, efficiency: 0.9, batteryWh: 500, topology: 'Line-interactive' } });
    expect(capped.upsCapacityW).toBeCloseTo(1000, 6);
    // runtime 500 Wh × 0.9 DoD × 0.9 eff ÷ 600 W × 60 = 40.5 min
    expect(capped.runtimeMin).toBeCloseTo(40.5, 6);
  });
  it('example classes carry no brand names or grades; the readouts are not jittered', () => {
    const names = UPS_MODELS.map((m) => m.name).join(' ');
    expect(names).not.toMatch(/Eaton|APC|Vertiv|Riello|CyberPower|Generic OEM|Liebert|Smart-UPS/);
    expect(UPS_MODELS.every((m) => /^Example /.test(m.name))).toBe(true);
    const src = code('components/hub/UpsLabClient.tsx');
    expect(src).not.toMatch(/useShimmer|Math\.sin|GradeChip|grade:/);
    expect(src).not.toMatch(/UPS Live Cockpit|'Live · drawing/);
  });
});

describe('M11 Safety & Learn', () => {
  it('no "Compliant" from a screening score; one fire-class system; Li-ion is not class D; no brand agents', () => {
    const src = code('components/hub/SafetyClient.tsx');
    expect(src).not.toMatch(/'Compliant\./);
    expect(src).toMatch(/Fire-safety screening score/);
    expect(src).not.toMatch(/Class D \/ Li-ion|Metal \/ Li-ion|F500|HRC 2|thermalRunawayC/);
    expect(src).not.toMatch(/Live electrical \(≤ 1 kV\)/); // the US "class C = electrical" mix
    const learn = code('components/hub/LearnClient.tsx');
    expect(learn).not.toMatch(/LFP ≠ flammable|F500|still Class D|4× starting|55 %|≤ 2 Ω|60-min separation/);
  });
  it('evaluate() screens ventilation with the EN 50272-2 / IEC 62485-2 formula (18 m³ AGM, 10 kWh)', () => {
    // boost Igas 8 entered: Q = 0.05 × (10,000 ÷ 2) × 8 × 10⁻³ = 2 m³/h; room 18 × 4 = 72 m³/h → info, not danger.
    const r = safetyEvaluate({ chemistry: 'agm', bankKwh: 10, roomVolumeM3: 18, ambientC: 30, hasBms: true, hasSmokeAlarm: true, clearanceMm: 300, hasFireSeparation: true, igasMaPerAh: 8 });
    const vent = r.risks.find((x) => /hydrogen/i.test(x.title))!;
    expect(vent.severity).toBe('info');
    expect(vent.detail).toMatch(/2\.00 m³\/h/);
    expect(vent.detail).toMatch(/your entry/);
    expect(r.chem.fireClass).not.toMatch(/Class C$/);
  });
});

describe('M12 Authenticity: no scores, no brands, no "Reject" on an empty list', () => {
  it('verdict follows what was recorded', () => {
    const none = checklistVerdict(['unknown', 'unknown', 'unknown']);
    expect(none.key).toBe('info');
    expect(none.text).toMatch(/Nothing checked yet/);
    expect(none.text).not.toMatch(/Reject/);
    expect(checklistVerdict([]).text).toMatch(/Nothing checked yet/);
    const oneFail = checklistVerdict(['pass', 'fail', 'unknown']);
    expect(oneFail.key).toBe('danger');
    expect(oneFail.text).toMatch(/Do not accept/);
    expect(checklistVerdict(['pass', 'unknown']).key).toBe('warning');
    const all = checklistVerdict(['pass', 'pass']);
    expect(all.key).toBe('success');
    expect(all.text).toMatch(/not a guarantee/);
  });
  it('the rendered page with nothing ticked says "Nothing checked yet"', () => {
    render(<AuthenticityClient />);
    expect(screen.getByTestId('authenticity-verdict').textContent).toMatch(/Nothing checked yet/);
  });
  it('no brand names or risk percentages in the checklists', () => {
    const txt = JSON.stringify(CHECKLISTS);
    expect(txt).not.toMatch(/Pylontech|Victron|Jinko|Eaton|%/);
    expect(read('components/hub/AuthenticityClient.tsx')).not.toMatch(/verificationRiskPct|weight:/);
  });
});

describe('DocPack minors', () => {
  it('no fixed earth-resistance targets, Type 1 SPD stated as a minimum Iimp, no unsourced acceptance numbers', () => {
    const src = code('components/hub/DocPackClient.tsx');
    expect(src).not.toMatch(/≤ 25 kA|≤ 1 Ω|≤ 10 Ω|Ik > 6 kA|≥ 90 % nameplate|≥ 3 m clearance/);
    expect(src).toMatch(/impulse current Iimp \(10\/350 µs\) is at least the value the lightning-protection risk assessment requires/);
    expect(src).toMatch(/against the designer’s target value/);
  });
});
