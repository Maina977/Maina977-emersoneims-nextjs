/**
 * /solar-genius-pro/design-studio and /solar-dashboard worked examples (2026-12-16 thin-page upgrade).
 * Values hand-checked: 49.5 x 1.054 = 52.173 V; 550 / 52.173 = 10.54; 7 x 52.173 = 365.2 V;
 * 41.5 x (1 - 0.0035 x 40) = 35.69 V x 7 = 249.8 V; 30 / (5 x 0.78) = 7.69 kWp; PR = (990 / 7.7) / 165 = 0.779.
 */
import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { designExample, stringVoltages, prExample, DesignStudioWorked, DashboardWorked } from '@/components/solar/SolarWorkedExamples';
import SolarGeniusContent from '@/components/solar/SolarGeniusContent';

describe('solar worked examples', () => {
  it('string design numbers', () => {
    const d = designExample();
    expect(d.kwp).toBeCloseTo(7.692, 3);
    expect(d.panels).toBe(14);
    expect(d.perModuleCold).toBeCloseTo(52.173, 3);
    expect(d.maxSeries).toBe(10);
    expect(stringVoltages(7).vocCold).toBeCloseTo(365.211, 3);
    expect(stringVoltages(7).vmpHot).toBeCloseTo(249.83, 2);
    // Same string as the fault-code page's worked example (10 modules, 521.7 V).
    expect(stringVoltages(10).vocCold).toBeCloseTo(521.73, 2);
    expect(stringVoltages(11).vocCold).toBeGreaterThan(550);
  });

  it('performance ratio numbers', () => {
    expect(prExample(165, 990, 7.7).PR).toBeCloseTo(0.7792, 4);
    expect(prExample(165, 880, 7.7).PR).toBeCloseTo(0.6926, 4);
  });

  it('render with a drawing in each page’s content', () => {
    const ds = renderToStaticMarkup(<DesignStudioWorked />);
    for (const t of ['7.69 kWp', '14 modules', 'at most 10', '365.2 V', '249.8 V', 'DC/AC ratio 1.28']) expect(ds).toContain(t);
    const db = renderToStaticMarkup(<DashboardWorked />);
    for (const t of ['128.6 kWh/kWp', '0.779', '0.693']) expect(db).toContain(t);
    for (const [v, id] of [['design-studio', 'design-worked-example'], ['solar-dashboard', 'dashboard-worked-example']] as const) {
      const h = renderToStaticMarkup(<SolarGeniusContent variant={v} />);
      expect(h).toContain(`id="${id}"`);
      expect((h.match(/role="img"/g) ?? []).length).toBe(1);
    }
  });
});
