/**
 * Measurement reference arithmetic, hand-checked. Every expected value below
 * was worked by hand (shown in the comment) before the test was written.
 */
import { describe, it, expect } from 'vitest';
import {
  synchronousFrequencyHz, synchronousSpeedRpm, specHalfWidth, standardUncertainty, expandedUncertainty,
  uncertaintyFor, threePhaseCurrentA, vocAtTemp, iscAt, irCorrectedTo40C, polarisationIndex,
  sgCorrectedTrojan, fToC, potentialProbeDistance, maxTTElectrodeOhm, band,
  irThermosetKt, irCorrectedTo40CThermoset,
} from '@/lib/measurements/calc';
import { INSTRUMENTS } from '@/lib/measurements';

describe('f = p·n/120', () => {
  it('4-pole at 1 500 rpm is 50 Hz (4 × 1500 = 6000; 6000 / 120 = 50)', () => expect(synchronousFrequencyHz(4, 1500)).toBe(50));
  it('2-pole at 3 000 rpm and 6-pole at 1 000 rpm are 50 Hz', () => {
    expect(synchronousFrequencyHz(2, 3000)).toBe(50);
    expect(synchronousFrequencyHz(6, 1000)).toBe(50);
  });
  it('4-pole at 1 530 rpm is 51 Hz (6120 / 120)', () => expect(synchronousFrequencyHz(4, 1530)).toBe(51));
  it('inverse: n = 120 f / p (6000 / 4 = 1500)', () => {
    expect(synchronousSpeedRpm(4, 50)).toBe(1500);
    expect(synchronousSpeedRpm(2, 50)).toBe(3000);
    expect(synchronousSpeedRpm(6, 50)).toBe(1000);
  });
});

describe('accuracy specification to uncertainty (GUM 4.3.7, 6.3.3)', () => {
  it('DMM 230.0 V, ±(1.0 % + 3 d), 0.1 V: a = 2.30 + 0.30 = 2.60; u = 2.60/1.7321 = 1.5011; U = 3.0022', () => {
    const spec = { form: 'pct+digits' as const, pctOfReading: 1, digits: 3, resolution: 0.1 };
    expect(specHalfWidth(230, spec)).toBeCloseTo(2.6, 10);
    expect(standardUncertainty(2.6)).toBeCloseTo(1.50111, 5);
    expect(expandedUncertainty(standardUncertainty(2.6))).toBeCloseTo(3.00222, 5);
    const r = uncertaintyFor(230, spec);
    expect(r.low.toFixed(1)).toBe('227.0');
    expect(r.high.toFixed(1)).toBe('233.0');
  });
  it('clamp 40.0 A, ±(2 % + 5 d): a = 0.80 + 0.50 = 1.30; U = 1.5011', () => {
    const r = uncertaintyFor(40, { form: 'pct+digits', pctOfReading: 2, digits: 5, resolution: 0.1 });
    expect(r.a).toBeCloseTo(1.3, 10);
    expect(r.U).toBeCloseTo(1.50111, 5);
  });
  it('insulation 1.10 MΩ, ±(3 % + 3 d), 0.01: a = 0.033 + 0.030 = 0.063; U = 0.07275; low 1.027', () => {
    const r = uncertaintyFor(1.1, { form: 'pct+digits', pctOfReading: 3, digits: 3, resolution: 0.01 });
    expect(r.a).toBeCloseTo(0.063, 10);
    expect(r.U).toBeCloseTo(0.0727461, 6);
    expect(r.low).toBeGreaterThan(1.0);
  });
  it('earth 25.0 Ω, ±(2 % + 3 d): a = 0.5 + 0.3 = 0.8; U = 0.92376', () => {
    expect(uncertaintyFor(25, { form: 'pct+digits', pctOfReading: 2, digits: 3, resolution: 0.1 }).U).toBeCloseTo(0.92376, 5);
  });
  it('PV 454.9 V, ±(0.5 % + 2 d): a = 2.2745 + 0.2 = 2.4745; U = 2.85731', () => {
    const r = uncertaintyFor(454.9, { form: 'pct+digits', pctOfReading: 0.5, digits: 2, resolution: 0.1 });
    expect(r.a).toBeCloseTo(2.4745, 10);
    expect(r.U).toBeCloseTo(2.85731, 4);
  });
  it('battery 4.00 mΩ, ±(1 % + 5 d), 0.01: a = 0.04 + 0.05 = 0.09; U = 0.10392', () => {
    expect(uncertaintyFor(4, { form: 'pct+digits', pctOfReading: 1, digits: 5, resolution: 0.01 }).U).toBeCloseTo(0.103923, 5);
  });
  it('frequency 50.00 Hz, ±(0.1 % + 2 d), 0.01: a = 0.05 + 0.02 = 0.07; U = 0.08083', () => {
    expect(uncertaintyFor(50, { form: 'pct+digits', pctOfReading: 0.1, digits: 2, resolution: 0.01 }).U).toBeCloseTo(0.080829, 5);
  });
  it('IR thermometer 65.0 °C, ±(1 % or 1 °C, greater): 0.65 < 1.0 so a = 1.0; U = 1.1547', () => {
    const r = uncertaintyFor(65, { form: 'pct-or-abs', pctOfReading: 1, absolute: 1 });
    expect(r.a).toBe(1);
    expect(r.U).toBeCloseTo(1.154701, 5);
    expect(specHalfWidth(200, { form: 'pct-or-abs', pctOfReading: 1, absolute: 1 })).toBe(2);
  });
  it('each page conclusion quotes the computed 95 % interval', () => {
    for (const g of INSTRUMENTS) {
      const ex = g.meter.uncertainty;
      if (!ex) {
        expect(g.meter.noUncertaintyReason, g.slug).toBeTruthy();
        continue;
      }
      const r = uncertaintyFor(ex.reading, ex.spec);
      expect(ex.conclusion, g.slug).toContain(r.low.toFixed(ex.decimals));
      expect(ex.conclusion, g.slug).toContain(r.high.toFixed(ex.decimals));
    }
  });
  it('DMM conclusion bands: 230 V ±5 % = 218.5 to 241.5; ±1 % = 227.7 to 232.3', () => {
    expect(band(230, 5).map((v) => v.toFixed(1))).toEqual(['218.5', '241.5']);
    expect(band(230, 1).map((v) => v.toFixed(1))).toEqual(['227.7', '232.3']);
    const c = INSTRUMENTS.find((g) => g.slug === 'digital-multimeter')!.meter.uncertainty!.conclusion;
    expect(c).toContain('218.5 to 241.5');
    expect(c).toContain('227.7 to 232.3');
  });
});

describe('other worked numbers', () => {
  it('Kenyan bands: 230 ±6 % = 216.2 to 243.8; ±10 % = 207 to 253; 400 ±6 % = 376 to 424; 400 ±2.5 % = 390 to 410', () => {
    expect(band(230, 6).map((v) => v.toFixed(1))).toEqual(['216.2', '243.8']);
    expect(band(230, 10).map((v) => v.toFixed(0))).toEqual(['207', '253']);
    expect(band(400, 6).map((v) => v.toFixed(0))).toEqual(['376', '424']);
    expect(band(400, 2.5).map((v) => v.toFixed(0))).toEqual(['390', '410']);
  });
  it('100 kVA at 400 V: 100000 / (1.73205 × 400) = 144.34 A', () => expect(threePhaseCurrentA(100, 400)).toBeCloseTo(144.3376, 3));
  it('PV Voc: 49.5 × (1 − 0.0027 × 30) = 49.5 × 0.919 = 45.4905 V; at 15 °C 49.5 × 1.027 = 50.8365 V', () => {
    expect(vocAtTemp(49.5, -0.27, 55)).toBeCloseTo(45.4905, 6);
    expect(vocAtTemp(49.5, -0.27, 15)).toBeCloseTo(50.8365, 6);
  });
  it('PV Isc: 13.9 × 0.82 × 1.015 = 11.398 × 1.015 = 11.56897 A', () => expect(iscAt(13.9, 820, 0.05, 55)).toBeCloseTo(11.56897, 5));
  it('IR to 40 °C: 50 MΩ at 30 °C → 25 MΩ; at 20 °C → 12.5 MΩ', () => {
    expect(irCorrectedTo40C(50, 30)).toBeCloseTo(25, 10);
    expect(irCorrectedTo40C(50, 20)).toBeCloseTo(12.5, 10);
    expect(irCorrectedTo40C(50, 40)).toBe(50);
  });
  it('PI = 300 / 120 = 2.5', () => expect(polarisationIndex(300, 120)).toBe(2.5));
  it('Trojan SG: 1.250 at 100 °F → +2 × 0.004 = 1.258; at 60 °F → 1.242', () => {
    expect(sgCorrectedTrojan(1.25, 100)).toBeCloseTo(1.258, 10);
    expect(sgCorrectedTrojan(1.25, 60)).toBeCloseTo(1.242, 10);
    expect(fToC(100)).toBeCloseTo(37.78, 2);
    expect(fToC(80)).toBeCloseTo(26.67, 2);
  });
  it('62 % rule: 0.618 × 30 = 18.54 m; 0.618 × 50 = 30.9 m', () => {
    expect(potentialProbeDistance(30)).toBeCloseTo(18.54, 10);
    expect(potentialProbeDistance(50)).toBeCloseTo(30.9, 10);
  });
  it('IEEE 43-2013 Table 2 thermosetting K_T (as reported by the clause guide), to one decimal', () => {
    // Hand check at 20 °C: 1/313 − 1/293 = −2.1808e-4; × 1245 = −0.2715; e^−0.2715 = 0.762.
    const table: [number, number][] = [[10, 0.7], [20, 0.8], [30, 0.9], [40, 1.0], [50, 1.5], [60, 2.3], [70, 3.3], [80, 4.6]];
    for (const [t, k] of table) expect(Math.round(irThermosetKt(t) * 10) / 10).toBeCloseTo(k, 10);
    expect(irCorrectedTo40CThermoset(50, 20)).toBeCloseTo(38.12, 1);
  });

  it('the insulation page no longer applies the halving rule to modern windings', () => {
    const ir = INSTRUMENTS.find((i) => i.slug === 'insulation-resistance-tester')!;
    const text = JSON.stringify(ir);
    expect(text).toMatch(/thermosetting/);
    expect(text).toMatch(/38\.1 MΩ/);
    expect(text).not.toMatch(/Its approximation is that resistance halves/);
    // Grundfos MS manual 98599768: 0.5 MΩ is the pull-out limit, never "good condition".
    expect(text).not.toMatch(/In good condition: 0\.5 MΩ/);
    expect(text).toMatch(/With drop cable: new ≥ 4 MΩ, used ≥ 2 MΩ/);
  });

  it('TT: 50 V / 0.030 A = 1666.7 Ω; 50 / 0.1 = 500 Ω', () => {
    expect(maxTTElectrodeOhm(30)).toBeCloseTo(1666.667, 2);
    expect(maxTTElectrodeOhm(100)).toBeCloseTo(500, 10);
  });
});
