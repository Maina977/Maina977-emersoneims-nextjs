/**
 * Plant Oracle 1.1: hydraulic simulator, engine tests (boost, fuel supply, blow-by, compression),
 * smoke and low-power procedures, illustrations. Every expected number is hand-worked in SI units
 * in the comment beside it.
 */
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import {
  simulate, areaCm2, forceKN, speedMs, pumpFlowLpm, hydPowerKW, motorTorqueNm, motorRpm, driftLeakMlMin, cycleComparison,
} from '@/lib/plant-oracle/hydraulics';
import { evaluate, TESTS, TREES, treeProblems, PLANT_DIAG_VERSION, parseSession, diagnose } from '@/lib/plant-oracle/diagnostics';
import HydraulicSimulator from '@/components/plant-oracle/HydraulicSimulator';
import HydraulicIllustrations from '@/components/plant-oracle/HydraulicIllustrations';

describe('hydraulic formulas (hand-checked in SI)', () => {
  it('area, force and speed', () => {
    // π × (0.1 m)² / 4 = 7.854e-3 m² = 78.54 cm²
    expect(areaCm2(100)).toBeCloseTo(78.54, 2);
    // 200 bar = 2e7 Pa; 2e7 × 7.854e-3 = 157 080 N
    expect(forceKN(200, areaCm2(100))).toBeCloseTo(157.08, 2);
    // 100 L/min = 1.6667e-3 m³/s; ÷ 7.854e-3 m² = 0.2122 m/s
    expect(speedMs(100, areaCm2(100))).toBeCloseTo(0.2122, 4);
  });
  it('pump, power, motor, drift', () => {
    expect(pumpFlowLpm(100, 2000, 0.95)).toBeCloseTo(190, 6); // 100 cm³ × 2000 /min × 0.95 = 190 000 cm³/min
    expect(hydPowerKW(300, 100)).toBeCloseTo(50, 9); // 3e7 Pa × 1.6667e-3 m³/s = 50 000 W
    expect(motorTorqueNm(100, 200)).toBeCloseTo(318.31, 2); // 2e7 × 1e-4 / 2π
    expect(motorRpm(100, 100)).toBeCloseTo(1000, 9);
    expect(driftLeakMlMin(1, areaCm2(100))).toBeCloseTo(7.854, 3); // 0.1 cm/min × 78.54 cm²
  });
  it('simulate(): 200 bar, 100 L/min, 100/70 mm, 1 m stroke', () => {
    const r = simulate({ pressureBar: 200, flowLpm: 100, boreMm: 100, rodMm: 70, strokeMm: 1000 });
    expect(r.ok).toBe(true);
    // annulus = π/4 (0.1² − 0.07²) = 4.006e-3 m² = 40.06 cm²
    expect(r.annulusAreaCm2).toBeCloseTo(40.06, 2);
    expect(r.ratio).toBeCloseTo(10000 / 5100, 6); // 1.9608
    expect(r.retractForceKN).toBeCloseTo(80.11, 2); // 2e7 × 4.006e-3
    expect(r.extendTimeS).toBeCloseTo(4.712, 3); // 1 m ÷ 0.2122 m/s
    expect(r.retractTimeS).toBeCloseTo(2.403, 3); // 1 m ÷ (1.6667e-3 / 4.006e-3)
    expect(r.intensifiedBar).toBeCloseTo(392.16, 2); // 200 × 1.9608
    expect(r.retractReturnFlowLpm).toBeCloseTo(196.08, 2);
    expect(r.regenForceKN).toBeCloseTo(76.97, 2); // 2e7 × π/4 × 0.07² = 76 969 N
    expect(r.reliefHeatKW).toBeCloseTo(33.33, 2); // 200 × 100 / 600
    expect(r.inputPowerKW).toBeNull();
  });
  it('pump data override the entered flow; efficiencies validated', () => {
    const r = simulate({ pressureBar: 250, flowLpm: 1, boreMm: 120, rodMm: 80, strokeMm: 800, pumpCc: 50, pumpRpm: 2000, pumpEtaV: 0.9, pumpEtaT: 0.85 });
    expect(r.flowSource).toBe('pump');
    expect(r.flowLpm).toBeCloseTo(90, 9);
    expect(r.inputPowerKW).toBeCloseTo((250 * 90) / 600 / 0.85, 9); // 37.5 kW ÷ 0.85 = 44.12 kW
    expect(simulate({ pressureBar: 250, flowLpm: 50, boreMm: 120, rodMm: 80, strokeMm: 800, pumpEtaV: 92 }).ok).toBe(false);
  });
  it('rejects impossible geometry and missing flow', () => {
    expect(simulate({ pressureBar: 200, flowLpm: 100, boreMm: 70, rodMm: 70, strokeMm: 500 }).error).toMatch(/rod must be smaller/);
    expect(simulate({ pressureBar: 200, boreMm: 100, rodMm: 50, strokeMm: 500 }).error).toMatch(/flow/);
    expect(simulate({ pressureBar: 0, flowLpm: 100, boreMm: 100, rodMm: 50, strokeMm: 500 }).ok).toBe(false);
  });
  it('stopwatch against theory', () => {
    // theory 4.71 s, measured 6.0 s: lost = 1 − 4.712/6 = 21 %
    expect(cycleComparison(4.712, 6)!.lostPct).toBeCloseTo(21.47, 2);
    expect(cycleComparison(4.712, 4)!.text).toMatch(/faster than theory/);
    expect(cycleComparison(0, 4)).toBeNull();
  });
});

describe('engine tests (manual-relative limits)', () => {
  it('version and counts', () => {
    expect(PLANT_DIAG_VERSION).toMatch(/^plant-diag 1\.1\.0/);
    expect(TESTS.map((t) => t.id)).toEqual(expect.arrayContaining(['boost', 'fuel-supply', 'blow-by', 'compression']));
    expect(TESTS.length).toBe(12);
    expect(TREES.length).toBe(8);
    expect(treeProblems()).toEqual([]);
  });
  it('boost: low, normal, overboost, bad max', () => {
    expect(evaluate('boost', { measuredBar: 1.2, minBar: 1.6 }).status).toBe('fault');
    expect(evaluate('boost', { measuredBar: 1.6, minBar: 1.6 }).status).toBe('normal');
    const over = evaluate('boost', { measuredBar: 2.6, minBar: 1.6, maxBar: 2.2 });
    expect(over.status).toBe('fault');
    expect(over.basis).toMatch(/overboost/);
    expect(evaluate('boost', { measuredBar: 1.8, minBar: 1.6, maxBar: 1.5 }).status).toBe('invalid');
  });
  it('fuel supply', () => {
    expect(evaluate('fuel-supply', { measuredBar: 2.0, minBar: 3.5 }).status).toBe('fault');
    expect(evaluate('fuel-supply', { measuredBar: 4.0, minBar: 3.5 }).status).toBe('normal');
  });
  it('blow-by: percentage of the limit is reported', () => {
    const n = evaluate('blow-by', { measured: 60, maxAllowed: 80 });
    expect(n.status).toBe('normal');
    expect(n.result).toContain('75 %'); // 60 / 80
    expect(evaluate('blow-by', { measured: 90, maxAllowed: 80 }).status).toBe('fault');
  });
  it('compression: one low cylinder, all low, spread, no spread', () => {
    const one = evaluate('compression', { readings: '28, 29, 21, 28', minBar: 24, maxSpreadBar: 3 });
    expect(one.status).toBe('fault');
    expect(one.basis).toMatch(/Cylinder 3 below/);
    const all = evaluate('compression', { readings: '20,21,20,19', minBar: 24 });
    expect(all.basis).toMatch(/Every cylinder is below/);
    expect(all.causes[0]).toMatch(/Cranking speed/);
    const spread = evaluate('compression', { readings: '30 26 29 30', minBar: 24, maxSpreadBar: 3 });
    expect(spread.status).toBe('fault'); // 30 − 26 = 4 > 3
    expect(spread.result).toContain('difference 4.0 bar');
    expect(evaluate('compression', { readings: '30, 29, 30', minBar: 24 }).status).toBe('check');
    expect(evaluate('compression', { readings: '30, 29, 30', minBar: 24, maxSpreadBar: 3 }).status).toBe('normal');
    expect(evaluate('compression', { readings: '30, abc', minBar: 24 }).status).toBe('invalid');
    expect(evaluate('compression', { readings: '', minBar: 24 }).status).toBe('invalid');
  });
  it('a 6-cylinder reading string survives the backend parser', () => {
    const s = parseSession({ machine: { type: 'Excavator' }, results: [{ testId: 'compression', input: { readings: '28.5, 29.0, 27.5, 28.0, 29.5, 28.5', minBar: '24', maxSpreadBar: '3' } }] });
    expect(diagnose(s).findings[0].status).toBe('normal');
  });
  it('smoke and low-power procedures reach conclusions and link real tests', () => {
    const smoke = TREES.find((t) => t.id === 'smoke')!;
    expect(smoke.nodes.find((n) => n.id === 'black')!.testId).toBe('boost');
    const lp = TREES.find((t) => t.id === 'low-power')!;
    expect(lp.nodes.map((n) => n.testId).filter(Boolean)).toEqual(['boost', 'fuel-supply', 'blow-by']);
  });
});

describe('simulator and illustrations UI', () => {
  it('shows the worked default case and reacts to input', () => {
    render(<HydraulicSimulator />);
    expect(screen.getByText(/157\.1 kN \(16\.0 t-force\), 0\.212 m\/s/)).toBeTruthy();
    expect(screen.getByText(/392 bar/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/^Rod \(mm\)/), { target: { value: '120' } });
    expect(screen.getByRole('alert').textContent).toMatch(/rod must be smaller/);
  });
  it('stopwatch comparison appears when a time is entered', () => {
    render(<HydraulicSimulator />);
    fireEvent.change(screen.getByLabelText(/Stopwatch/), { target: { value: '6' } });
    expect(screen.getByText(/About 21 % of the flow/)).toBeTruthy();
  });
  it('animation is opt-in with a pause control', () => {
    render(<HydraulicSimulator />);
    const b = screen.getByRole('button', { name: /Animate the cycle/ });
    fireEvent.click(b);
    expect(screen.getByRole('button', { name: /Pause/ }).getAttribute('aria-pressed')).toBe('true');
  });
  it('five labelled illustrations, the bypass drawing warns to cap the hose not the port', () => {
    const { container } = render(<HydraulicIllustrations />);
    expect(container.querySelectorAll('figure svg[role="img"]').length).toBe(5);
    expect(container.textContent).toMatch(/cap the hose, never the cylinder port/);
    expect(container.textContent).toMatch(/1\.96/);
  });
});
