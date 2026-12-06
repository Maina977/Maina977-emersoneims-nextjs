/**
 * Research 2026-12-06 (owner: "research wider"):
 * - "KEBS KS 1347" is the Kenya Standard for metric steel tape measures (winding type), per the
 *   Standards Order (Legal Notice 111 of 2014, schedule), not anything on generators.
 * - IEEE Std 446-1995 was withdrawn on 25 March 2021.
 * - "Install breakers rated at 125% of generator capacity" is wrong: a breaker above the alternator's
 *   rating does not protect it from overload. NEC 445.13(A) sets the conductors on the line side of the
 *   generator's protective device at not less than 115% of nameplate current.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const src = readFileSync('components/calculators/AdvancedGeneratorCalculator.tsx', 'utf8');
const visible = src.replace(/\{\/\*[\s\S]*?\*\/\}/g, '');

describe('generator calculator safety & compliance references', () => {
  it('no false or withdrawn references, no oversized-breaker advice', () => {
    expect(visible).not.toMatch(/KS 1347/);
    expect(visible).not.toMatch(/IEEE Std 446|IEEE 446/);
    expect(visible).not.toMatch(/125% of generator capacity/);
  });
  it('states the real rules with their clauses', () => {
    expect(visible).toMatch(/at least 115% of the nameplate current \(NEC 445\.13\(A\)\)/);
    expect(visible).toMatch(/Never fit a larger breaker/);
    expect(visible).toMatch(/30 mA or less on socket-outlet circuits up to 32 A \(IEC 60364-4-41, 411\.3\.3\)/);
    expect(visible).toMatch(/IEC 60364-5-55 clause 551/);
  });
});
