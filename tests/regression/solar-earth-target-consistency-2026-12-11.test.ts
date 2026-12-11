/**
 * SolarGenius audit Minor (2026-12-06): earth-resistance targets disagreed (<10 Ω, <5 Ω, "5 Ω IEC 60364
 * compliant", ≤1 Ω, an unconfirmed KS clause). One sourced target now everywhere: ≤ 10 Ω
 * (BS EN 62305-3 cl. 5.4.1), plus the TT rule RA × IΔn ≤ 50 V (IEC 60364-4-41 411.5.3).
 * Hand check: 50 V / 0.030 A = 1,666.7 Ω → "≤1,667 Ω with a 30 mA RCD".
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(__dirname, '..', '..', 'components', 'solar-modules', 'crc');
const files = ['core/advanced/SmartHomeDesignEngine.ts', 'components/SmartHomeDesignUI.tsx', 'components/AdvancedFeaturesDashboard.tsx'];
const text = files.map((f) => readFileSync(join(root, f), 'utf8')).join('\n');

describe('SolarGenius earth-resistance targets agree', () => {
  it('has no 5 Ω / 1 Ω targets or the false IEC 60364 "5 Ω" claim', () => {
    expect(text).not.toMatch(/<\s*5\s*(Ω|ohms)|&lt; 5Ω|5Ω \(IEC 60364/);
    expect(text).not.toMatch(/≤1 Ω medical/);
    // KS 503-2:1990 is real (standards-citations-2026-11-27) but its clauses were not seen: never the source of a number.
    expect(text).not.toMatch(/\(Kenyan earthing code KS 503-2:1990, clause to be confirmed/);
    expect(text).toContain('the 10 Ω figure is not attributed to it');
  });
  it('states the sourced ≤ 10 Ω target and the TT rule', () => {
    expect(text).toMatch(/BS EN 62305-3 cl\. 5\.4\.1/);
    expect(text).toMatch(/RA × IΔn ≤ 50 V/);
    expect(Math.round(50 / 0.03)).toBe(1667);
    expect(text).toContain('≤1,667 Ω with a 30 mA RCD');
  });
  it('does not tell users to measure earth resistance with a plain clamp meter', () => {
    expect(text).not.toMatch(/Measure with clamp meter/);
  });
});
