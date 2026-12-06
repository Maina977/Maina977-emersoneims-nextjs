/**
 * Independent audit 2026-12-06 (tool-audit-2026-12-06/AQUASCAN-AND-ORACLE.md), AquaScan well design:
 * A1 motor rating, A2 pump that cannot reach the head, A3 well-loss constant, A4 unsourced USD prices,
 * A8 drill bit rounding. Expected values are worked by hand in the comments.
 */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import {
  computeWellDesign, sizePumpMotor, selectPump, selectDrillBit, waltonClass, MIN2_TO_DAY2, WALTON_DEVELOPED_C_DAY2,
  WALTON_SEVERE_C_DAY2, NO_CATALOGUE_PUMP, IEC_MOTOR_RATINGS_KW,
} from '@/external/borehole-ai-engine/src/wellDesignEngine';

describe('A1: shaft power → IEC motor size with a margin → electrical input', () => {
  it('the audit case: Q 3 m³/h, TDH 44.1 m, η 55 % → shaft 0.655 kW, motor 0.75 kW, input 0.819 kW', () => {
    // shaft = 1000 × 9.81 × (3/3600) × 44.1 / 0.55 = 9.81 × 0.833333 × 44.1 / 0.55 = 360.5175 / 0.55 = 655.486 W
    // motor: 1.1 × 0.655486 = 0.72103 → next IEC 60072-1 size = 0.75 kW
    // input = 0.655486 / 0.8 = 0.819357 kW
    const m = sizePumpMotor(3, 44.1, 55)!;
    expect(m.shaft_kW).toBeCloseTo(0.655486, 5);
    expect(m.motorRating_kW).toBe(0.75);
    expect(m.input_kW).toBeCloseTo(0.819357, 5);
    expect(m.basis).toMatch(/IEC 60072-1/);
  });
  it('a shaft power exactly on a size boundary still gets the margin: 1.0 kW shaft → 1.1 × 1.0 = 1.1 → 1.1 kW', () => {
    // H for 1.0 kW at Q 3.6 m³/h (0.001 m³/s), η 50 %: H = 1000 × 0.5 / (9810 × 0.001) = 50.9684 m
    const m = sizePumpMotor(3.6, 1000 * 0.5 / 9.81, 50)!;
    expect(m.shaft_kW).toBeCloseTo(1.0, 10);
    expect(m.motorRating_kW).toBe(1.1);
  });
  it('invalid or huge input: null, never NaN or Infinity', () => {
    expect(sizePumpMotor(0, 40, 50)).toBeNull();
    expect(sizePumpMotor(-1, 40, 50)).toBeNull();
    expect(sizePumpMotor(3, NaN, 50)).toBeNull();
    expect(sizePumpMotor(3, 40, 0)).toBeNull();
    expect(sizePumpMotor(3, 40, 120)).toBeNull();
    expect(sizePumpMotor(3, Infinity, 50)).toBeNull();
    // 1000 m³/h at 300 m, η 70 %: shaft = 9810 × 0.277778 × 300 / 0.7 / 1000 = 1167.86 kW → above the 200 kW table
    const big = sizePumpMotor(1000, 300, 70)!;
    expect(big.shaft_kW).toBeCloseTo(1167.86, 1);
    expect(big.motorRating_kW).toBeNull();
    expect(Number.isFinite(big.input_kW)).toBe(true);
  });
  it('the IEC table is ascending', () => {
    for (let i = 1; i < IEC_MOTOR_RATINGS_KW.length; i++) expect(IEC_MOTOR_RATINGS_KW[i]).toBeGreaterThan(IEC_MOTOR_RATINGS_KW[i - 1]);
  });
});

describe('A2: a pump whose curve cannot reach the head is never suggested', () => {
  it('the audit case: Q 2 m³/h at TDH 228 m → no catalogue pump (SP 2A tops out at 120 m)', () => {
    // highest head any curve gives at 2 m³/h: SP 5A 160 m; SP 2A 78 m; SQFlex 90 m; Lorentz 40 m → none reaches 228 m
    expect(selectPump(2, 228).fits).toBe(false);
  });
  it('a reachable duty fits and the operating head is at least the TDH', () => {
    const s = selectPump(3, 44.1);
    expect(s.fits).toBe(true);
    expect(s.operatingPoint.H_m).toBeGreaterThanOrEqual(44.1);
  });
  it('in the full design: no model, no efficiency, no motor, and a note', () => {
    // static level 200 m → TDH ≥ 200 m at about 2 m³/h; no curve reaches it (above)
    const wd: any = computeWellDesign({
      recommendedDepth_m: 260, estimatedYield_m3hr: 2, staticWaterLevel_m: 200, aquiferType: 'basement', primaryRockType: 'granite', soilType: 'clay',
      transmissivity_m2day: 20, storativity: 0.001, hasPumpTestData: true, isFieldValidated: true, measuredTestedRate_m3hr: 2, measuredTestDuration_h: 72, measuredPumpingWellDrawdown_m: 10,
    } as any);
    expect(wd.pump.totalDynamicHead_m).toBeGreaterThan(160);
    expect(wd.pump.dutyMet).toBe(false);
    expect(wd.pump.make_model_suggestion).toBe(NO_CATALOGUE_PUMP);
    expect(wd.pump.motorRating_kW).toBe(0);
    expect(wd.pump.pumpEfficiency_pct).toBe(0);
    expect(wd.pump.solarPanels_kW).toBeUndefined();
    expect(wd.designNotes.join(' ')).toMatch(/NO PUMP IN THE AQUASCAN CATALOGUE MEETS THIS DUTY/);
  });
});

describe('A3: well-loss constant from Walton (1962), not an unverifiable table', () => {
  it('unit conversion: 1 min²/m⁵ = 1/1440² day²/m⁵ = 4.8225e-7; 0.5 → 2.4113e-7; 4 → 1.9290e-6', () => {
    expect(MIN2_TO_DAY2).toBeCloseTo(4.8225e-7, 11);
    expect(WALTON_DEVELOPED_C_DAY2).toBeCloseTo(2.4113e-7, 11);
    expect(WALTON_SEVERE_C_DAY2).toBeCloseTo(1.9290e-6, 10);
  });
  it('classes', () => {
    expect(waltonClass(0.4 * MIN2_TO_DAY2)).toBe('properly designed and developed');
    expect(waltonClass(0.8 * MIN2_TO_DAY2)).toBe('mild deterioration or clogging');
    expect(waltonClass(2 * MIN2_TO_DAY2)).toBe('severe deterioration or clogging');
    expect(waltonClass(8e-5)).toBe('difficult to restore to original capacity'); // the old mid value, ≈ 166 min²/m⁵
    expect(waltonClass(NaN)).toBe('not classified');
  });
  it('the audit case: at 25 m³/h (600 m³/day) the assumed well loss is 0.087 m, not 28.8 m', () => {
    // C·Q² = 2.4113e-7 × 600² = 2.4113e-7 × 360,000 = 0.0868 m (the old 8e-5 gave 8e-5 × 360,000 = 28.8 m)
    // a deteriorated well (4 min²/m⁵): 1.9290e-6 × 360,000 = 0.694 m, stated as the uncertainty
    expect(WALTON_DEVELOPED_C_DAY2 * 600 * 600).toBeCloseTo(0.0868, 3);
    expect(WALTON_SEVERE_C_DAY2 * 600 * 600).toBeCloseTo(0.694, 3);
  });
  it('without a step test the design carries the assumed C and says the well loss is not measured', () => {
    const wd: any = computeWellDesign({
      recommendedDepth_m: 80, estimatedYield_m3hr: 3, staticWaterLevel_m: 20, aquiferType: 'weathered basement', primaryRockType: 'granite', soilType: 'clay',
      transmissivity_m2day: 20, storativity: 0.001, hasPumpTestData: false, isFieldValidated: false,
    } as any);
    expect(wd.drawdown.wellLossCoefficient_C).toBeCloseTo(WALTON_DEVELOPED_C_DAY2, 12);
    expect(wd.drawdown.wellLossSource).toMatch(/Not measured: assumed C = 0\.5 min²\/m⁵.*Walton 1962/);
    expect(JSON.stringify(wd)).not.toMatch(/Table 13\.1/);
  });
});

describe('A8: the drill bit is rounded UP to keep at least 50 mm of gravel pack', () => {
  // Independent review 2026-12-06: the 9⅞" (251 mm) and 10⅝" (270 mm) tricone sizes were missing, so a 6"
  // casing jumped to a 12¼" bit. With them: the smallest standard bit that still leaves 50 mm.
  it('165 mm casing: needs 165 + 2 × 50 = 265 mm → 270 mm (10⅝") bit, annulus floor((270 − 165)/2) = 52 mm (was 311 mm, 73 mm)', () => {
    const b = selectDrillBit(165);
    expect(b.required_mm).toBe(265);
    expect(b.bit_mm).toBe(270);
    expect(b.label).toBe('10⅝"(270mm)');
    expect(b.annulus_mm).toBe(52);
    expect(b.ok).toBe(true);
  });
  it('140 mm casing: 240 mm needed → 251 mm (9⅞") bit, annulus floor(111/2) = 55 mm', () => {
    expect(selectDrillBit(140)).toMatchObject({ bit_mm: 251, annulus_mm: 55, ok: true });
  });
  it('219 mm casing: 319 mm needed → 375 mm bit, annulus 78 mm; 400 mm casing: no bit large enough (flagged)', () => {
    expect(selectDrillBit(219)).toMatchObject({ bit_mm: 375, annulus_mm: 78, ok: true });
    expect(selectDrillBit(400)).toMatchObject({ bit_mm: 445, ok: false });
    expect(selectDrillBit(NaN).bit_mm).toBe(270); // invalid → 165 mm default casing
  });
  it('in the full design the pack thickness shown is the true annulus', () => {
    const wd: any = computeWellDesign({
      recommendedDepth_m: 80, estimatedYield_m3hr: 3, staticWaterLevel_m: 20, aquiferType: 'alluvial', primaryRockType: 'sandstone', soilType: 'sand',
      transmissivity_m2day: 50, storativity: 0.01, hasPumpTestData: false, isFieldValidated: false,
    } as any);
    expect(wd.boreholeSpecifications.drillingDiameter_mm).toBe(270);
    expect(wd.gravelPack.thickness_mm).toBe(52);
  });
});

describe('A4/A6/A7: no unsourced USD in the well-design and drill-spec displays; marketing matches the tool', () => {
  const noComments = (t: string) => t.replace(/\{\/\*[\s\S]*?\*\/\}|\/\*[\s\S]*?\*\//g, '');
  const ui = noComments(fs.readFileSync('external/borehole-ai-engine/src/index.tsx', 'utf8'));
  const pdf = fs.readFileSync('external/borehole-ai-engine/src/reportGenerator.ts', 'utf8');
  it('the gated tabs show "Request a quotation" instead of USD figures', () => {
    expect(ui).not.toMatch(/\$\{integrated\.drillSpec\.estimatedCost_usd/);
    expect(ui).not.toMatch(/\$\{integrated\.totalCost_usd/);
    expect(ui).not.toMatch(/drillingCostPerMeter_usd\[0\]\}/);
    expect(ui).not.toMatch(/\$\{pm\.estimatedCost_usd/);
    expect(ui).not.toMatch(/\$\{cs\.estimatedCost_usd/);
    expect(pdf).not.toMatch(/\$\$\{pm\.estimatedCost_usd/);
    expect(pdf).not.toMatch(/\$\$\{cs\.estimatedCost_usd/);
    expect(pdf).not.toMatch(/\$\$\{ab\.estimatedCost_usd/);
    expect(pdf).not.toMatch(/\$\$\{\(integrated\.drillSpec\.estimatedCost_usd/);
    expect(pdf).toMatch(/lifecycleCostSectionShown\(\) && wd\.lifecycleCost/);
  });
  it('the landing list no longer advertises hidden features (A6)', () => {
    expect(ui).not.toMatch(/23 Analysis Features/);
    expect(ui).not.toMatch(/'Site Comparison'/);
    expect(ui).not.toMatch(/'Video Analysis'/);
    expect(ui).not.toMatch(/Panel, battery, inverter, structure sizing/);
  });
  it('methodology no longer calls the score a success probability (A7)', () => {
    const m = noComments(fs.readFileSync('app/aquascan-pro-v3/methodology/page.tsx', 'utf8'));
    expect(m).not.toMatch(/64% success probability/);
  });
  it('marketing copy promises no cost range, likelihood of success or "any site" coverage (A5)', () => {
    const copy = [
      fs.readFileSync('components/seo/ToolSeoContent.tsx', 'utf8').split("'generator-oracle'")[0],
      fs.readFileSync('app/aquascan-pro-v3/layout.tsx', 'utf8'),
      fs.readFileSync('components/borehole/AquaScanPreScreenCard.tsx', 'utf8'),
      fs.readFileSync('app/solutions/borehole-pumps/page.tsx', 'utf8'),
    ].join('\n').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    expect(copy).not.toMatch(/drilling[- ]cost range|Likelihood of success|Works for any site in Kenya|likely depth, yield and (drilling[- ])?cost/i);
  });
});
