/**
 * /solar-design-studio engine (lib/solar/studioDesign.ts), 2026-12-06 audit C10, M9, M10.
 * Every expected value is worked by hand in the comments.
 */
import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { studioSunPosition, incidenceCos, jinkoModule, deyeInverter, stringWindow, autoStringPlan, studioStringCheck, spreadStrings, type StudioTemps } from '@/lib/solar/studioDesign';

const NAIROBI = { lat: -1.2921, lon: 36.8219 };
const T0: StudioTemps = { recordLowC: 0, maxAmbientC: 40, mounting: 'roof-gap' };
const JINKO = jinkoModule();
const DEYE = deyeInverter();

describe('M9: sun position at the local (EAT) clock time', () => {
  it('Nairobi, 21 March 2026, 12:00 EAT: altitude about 80°, not the old 53°', () => {
    // 12:00 EAT = 09:00 UTC. Equation of time on 21 Mar ≈ −7.4 min.
    // True solar time = 540 + 4 × 36.8219 − 7.4 = 540 + 147.29 − 7.4 = 679.9 min (11:19.9)
    // Hour angle = 679.9 / 4 − 180 = −10.03°; declination ≈ +0.3° (equinox 20 Mar 14:46 UTC).
    // cos Z = sin(−1.29°)·sin(0.3°) + cos(1.29°)·cos(0.3°)·cos(10.03°) = −0.00012 + 0.98447 = 0.98435
    // Z = 10.15° → altitude ≈ 79.85°. The sun is in the east (morning side): azimuth < 180°.
    const p = studioSunPosition(NAIROBI.lat, NAIROBI.lon, '2026-03-21', 12, 3);
    expect(p.valid).toBe(true);
    expect(p.altitude).toBeGreaterThan(79.3);
    expect(p.altitude).toBeLessThan(80.4);
    expect(p.azimuth).toBeLessThan(180);
    // The removed formula: solar noon = 12 − lon/15 = 9.545 h on the EAT clock, hour angle
    // 15 × (12 − 9.545) = 36.8°, cos Z ≈ cos(1.29°)·cos(36.8°) = 0.80 → altitude ≈ 53°. Not 53:
    expect(Math.abs(p.altitude - 53)).toBeGreaterThan(20);
  });
  it('solar noon in Nairobi is about 12:40 EAT; altitude there ≈ 90 − |φ − δ| = 90 − 1.6 = 88.4°', () => {
    // Solar noon (EAT) = 12:00 + (45 − 36.8219) × 4 min − EoT = 12:00 + 32.7 + 7.4 ≈ 12:40.
    const p = studioSunPosition(NAIROBI.lat, NAIROBI.lon, '2026-03-21', 12 + 40 / 60, 3);
    expect(p.altitude).toBeGreaterThan(87.5);
    expect(p.altitude).toBeLessThan(89.5);
  });
  it('night and bad input: altitude 0, no NaN', () => {
    expect(studioSunPosition(NAIROBI.lat, NAIROBI.lon, '2026-03-21', 23, 3).altitude).toBe(0);
    for (const bad of [studioSunPosition(NaN, 36, '2026-03-21', 12), studioSunPosition(-1, 36, 'not a date', 12), studioSunPosition(95, 36, '2026-03-21', 12), studioSunPosition(-1, 36, '2026-03-21', NaN)]) {
      expect(bad).toEqual({ altitude: 0, azimuth: 0, valid: false });
    }
  });
});

describe('incidence on the roof plane: cos θ = cos Z cos β + sin Z sin β cos(As − γ)', () => {
  it('hand values', () => {
    // Sun overhead (Z = 0): cos θ = cos β; β = 15° → 0.96593.
    expect(incidenceCos(90, 0, 15, 0)).toBeCloseTo(0.96593, 4);
    // Z = 60°, β = 30°, sun in the panel's direction: cos60·cos30 + sin60·sin30 = 0.43301 + 0.43301 = 0.86603 (= cos 30°).
    expect(incidenceCos(30, 0, 30, 0)).toBeCloseTo(0.86603, 4);
    // Same, sun behind (As − γ = 180°): 0.43301 − 0.43301 = 0.
    expect(incidenceCos(30, 180, 30, 0)).toBeCloseTo(0, 6);
    // Sun low behind a steep panel: negative → 0, never below.
    expect(incidenceCos(10, 180, 60, 0)).toBe(0);
    // Sun down → 0.
    expect(incidenceCos(0, 90, 15, 0)).toBe(0);
  });
});

describe('M10: the module and inverter are their own datasheet values', () => {
  it('Jinko JKM590N-72HL4-V record: 590 W, Voc 52.63, Isc 14.13, Vmp 43.71, Imp 13.50, β_Voc −0.25', () => {
    expect(JINKO).toMatchObject({ pmaxW: 590, vocV: 52.63, iscA: 14.13, vmpV: 43.71, impA: 13.5, betaVocPct: -0.25, maxSystemV: 1000, maxSeriesFuseA: 25, lengthMm: 2278, widthMm: 1134 });
    // β_Vmp not printed: γ_Pmax − α_Isc = −0.29 − 0.045 = −0.335 %/°C, labelled as derived.
    expect(JINKO.betaVmpPct).toBe(-0.335);
    expect(JINKO.notes.join(' ')).toMatch(/derived as γ_Pmax − α_Isc/);
    expect(JINKO.datasheet).toMatch(/jinkosolar\.com/);
  });
  it('Deye SUN-8K-SG01LP1-EU record: 500 V, MPPT 150–425 V, 2 MPPT, 22 A / 28 A', () => {
    expect(DEYE).toMatchObject({ acKw: 8, maxDcV: 500, mpptMinV: 150, mpptMaxV: 425, mpptCount: 2, maxInputA: 22, maxIscA: 28 });
  });
  it('the studio no longer has a generic 550 W data set or a "typical" MPPT window', () => {
    const src = fs.readFileSync(path.resolve('components/solar/SolarDesignStudioPro.tsx'), 'utf8');
    expect(src).not.toMatch(/panelWatts >= 400 \? 41\.5/);
    expect(src).not.toMatch(/\{ min: 125, max: 425, maxDc: 500 \}/);
    expect(src).not.toMatch(/0\.0027 \* 15/);
    expect(src).not.toMatch(/12 - lng \/ 15/);
    expect(src).toMatch(/autoStringPlan\(n, pvModule, dcInverter, temps\)/);
  });
});

describe('C10: string window and cold Voc at the record low', () => {
  it('Jinko 590 on Deye 8K at T_min 0 °C: at most 8 in series (the 10 °C rule allowed 9)', () => {
    // Voc,max per module = 52.63 × (1 + (−0.25/100) × (0 − 25)) = 52.63 × 1.0625 = 55.919 V.
    // Limit = min(500 inverter, 1000 module) = 500 V → floor(500 / 55.919) = floor(8.94) = 8.
    // 9 × 55.919 = 503.27 V > 500 V. At 10 °C: 52.63 × 1.0375 = 54.60 V → 9 × 54.60 = 491.4 V (passed before).
    const w = stringWindow(JINKO, DEYE, T0);
    expect(w.vocColdV).toBeCloseTo(55.92, 2);
    expect(w.maxByVoltage).toBe(8);
    // Cold Vmp = 43.71 × (1 + 0.00335 × 25) = 43.71 × 1.08375 = 47.371 V → floor(425 / 47.371) = 8.
    expect(w.vmpColdV).toBeCloseTo(47.37, 2);
    expect(w.maxByMppt).toBe(8);
    // Hot cell, roof with air gap (PVsyst U_c 20, α 0.9): η = 590 / (2.278 × 1.134 × 1000) = 0.22839;
    // T = 40 + 0.9 × 1000 × (1 − 0.22839) / 20 = 40 + 34.72 = 74.72 °C.
    // Vmp,hot = 43.71 × (1 − 0.00335 × 49.72) = 43.71 × 0.83343 = 36.43 V → ceil(150 / 36.43) = ceil(4.118) = 5.
    expect(w.tCellHotC).toBeCloseTo(74.72, 1);
    expect(w.vmpHotV).toBeCloseTo(36.43, 1);
    expect(w.minSeries).toBe(5);
    expect(w.maxSeries).toBe(8);
    // Strings per MPPT: floor(22 / 13.5) = 1; floor(28 / (1.25 × 14.13 = 17.66)) = 1 → 1.
    expect(w.maxStringsPerMppt).toBe(1);
    expect(w.valid).toBe(true);
  });
  it('the Design Check engine refuses 9 in series and passes 8', () => {
    const nine = studioStringCheck(JINKO, DEYE, 9, 1, T0);
    const cold = nine.checks.find((c) => c.id === 'cold-voc')!;
    // 9 × 55.919 = 503.27 V
    expect(cold.value).toBeCloseTo(503.27, 1);
    expect(cold.verdict).toBe('REFUSE');
    expect(studioStringCheck(JINKO, DEYE, 8, 2, T0).valid).toBe(true);
  });
  it('two strings on one MPPT are refused on current: 2 × 13.5 = 27 A > 22 A (+22.7 %)', () => {
    // spreadStrings(3, 2) = [2, 1]: MPPT 1 carries 2 strings.
    expect(spreadStrings(3, 2)).toEqual([2, 1]);
    expect(spreadStrings(1, 2)).toEqual([1]);
    const r = studioStringCheck(JINKO, DEYE, 6, 3, T0);
    expect(r.checks.find((c) => c.id === 'imp-mppt1')!.verdict).toBe('REFUSE');
    expect(r.checks.find((c) => c.id === 'isc-mppt1')!.value).toBeCloseTo(35.33, 2); // 2 × 14.13 × 1.25 = 35.325
  });
  it('Auto-Fill never returns a refused plan: 14 modules → 7 × 2; 20 modules → 8 × 2 (16 used)', () => {
    expect(autoStringPlan(14, JINKO, DEYE, T0)).toEqual({ series: 7, parallel: 2, used: 14 });
    // Max 2 strings (one per MPPT) of at most 8 → 16 of 20 modules.
    expect(autoStringPlan(20, JINKO, DEYE, T0)).toEqual({ series: 8, parallel: 2, used: 16 });
    // 4 modules: below the 5-module minimum → no plan (never a refused one).
    expect(autoStringPlan(4, JINKO, DEYE, T0)).toBeNull();
    for (const n of [5, 6, 9, 11, 13, 16, 17, 40]) {
      const p = autoStringPlan(n, JINKO, DEYE, T0)!;
      expect(studioStringCheck(JINKO, DEYE, p.series, p.parallel, T0).valid, `n=${n}`).toBe(true);
    }
  });
  it('a colder site shortens the string: T_min −10 °C → 52.63 × 1.0875 = 57.24 V → floor(500/57.24) = 8; −40 °C → 52.63 × 1.1625 = 61.18 → 8', () => {
    expect(stringWindow(JINKO, DEYE, { ...T0, recordLowC: -10 }).maxByVoltage).toBe(8);
    // 500 / 61.18 = 8.17 → 8
    expect(stringWindow(JINKO, DEYE, { ...T0, recordLowC: -40 }).maxByVoltage).toBe(8);
  });
  it('edge cases: zero, negative, NaN and mV/°C mix-ups are errors, never NaN results', () => {
    const bad = [
      stringWindow({ ...JINKO, vocV: 0 }, DEYE, T0),
      stringWindow({ ...JINKO, vocV: -52 }, DEYE, T0),
      stringWindow({ ...JINKO, betaVocPct: -131 }, DEYE, T0), // mV/°C typed as %/°C
      stringWindow({ ...JINKO, betaVocPct: 0.25 }, DEYE, T0), // wrong sign
      stringWindow(JINKO, { ...DEYE, maxDcV: NaN }, T0),
      stringWindow(JINKO, { ...DEYE, mpptMinV: 500 }, T0),
      stringWindow(JINKO, DEYE, { ...T0, recordLowC: NaN }),
      stringWindow(JINKO, DEYE, { ...T0, maxAmbientC: -5 }),
    ];
    for (const w of bad) { expect(w.valid).toBe(false); expect(w.errors.length).toBeGreaterThan(0); expect(w.lines).toEqual([]); }
    expect(autoStringPlan(0, JINKO, DEYE, T0)).toBeNull();
    expect(autoStringPlan(-3, JINKO, DEYE, T0)).toBeNull();
    expect(autoStringPlan(2.5, JINKO, DEYE, T0)).toBeNull();
    // Huge array: still only the strings the inverter can take.
    expect(autoStringPlan(100000, JINKO, DEYE, T0)).toEqual({ series: 8, parallel: 2, used: 16 });
  });
});
