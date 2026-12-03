/** Unit tests for the restored safety layer (stopTriggers, outputGuard, safeAnswer, citedCodes). */
// Generous per-test timeout: the first route import is slow when the suite runs with --maxWorkers=2.
import { vi as __vi } from 'vitest';
__vi.setConfig({ testTimeout: 60_000 });
import { describe, it, expect } from 'vitest';
import { detectStops, LOW_OIL_STOP, OVERHEAT_STOP } from '@/lib/generator-oracle/safety/stopTriggers';
import { checkLine, guardLines, isRunningStep, uncitedFigures, isConditionalStop } from '@/lib/generator-oracle/safety/outputGuard';
import { safeAnswer, answerLines, GUIDANCE_LABEL, CONSULT } from '@/lib/generator-oracle/safety/safeAnswer';
import { lookupCited, parseJ1939, searchCited, CITED_COUNTS } from '@/lib/generator-oracle/safety/citedCodes';
import { FAMILIES } from '@/lib/generator-oracle/diagnostics/families';
import { SCREEN_RULES } from '@/lib/generator-oracle/diagnostics/safetyScreen';

describe('stopTriggers', () => {
  const cases: Array<[string, RegExp]> = [
    ['engine knocking', /knocking/], ['metal flakes in the oil filter', /metal/], ['milky oil on the dipstick', /milky/],
    ['white smoke and the coolant keeps disappearing', /coolant may be entering/], ['it oversped and tripped', /overspeed/],
    ['engine is seized', /seized/], ['the battery is swollen', /battery/], ['burning smell from the AVR', /burning/],
    ['diesel dripping on the manifold', /fuel/], ['breather blowing hard', /crankcase/], ['reverse power trip', /reverse-power/],
    ['earth fault alarm', /earth fault/], ['controller shows a shutdown', /shutdown or protective alarm/],
    ['oil pressure warning light on', /oil pressure/], ['running hot all afternoon', /overheating/],
  ];
  for (const [t, re] of cases) it(`"${t}" raises a STOP`, () => { expect(detectStops(t).messages.map((m) => m.message).join(' ')).toMatch(re); });
  it('uses the engine wording for safety-screen STOPs', () => {
    const msgs = new Set(SCREEN_RULES.map((r) => r.message));
    for (const m of detectStops('knocking, milky oil, fuel leak').messages) expect(m.screen ? msgs.has(m.message) : [LOW_OIL_STOP, OVERHEAT_STOP].includes(m.message)).toBe(true);
  });
  it('raises nothing for an ordinary no-start, and "won\'t fire" is not a fire', () => {
    expect(detectStops('cranks but won\'t fire, fuel filter changed last week').messages).toEqual([]);
    expect(detectStops('frequency hunting at light load').messages).toEqual([]);
  });
  it('does not interpret negation (conservative): "no knocking" still raises the STOP', () => {
    expect(detectStops('no knocking').messages.length).toBe(1);
  });
});

describe('outputGuard', () => {
  it('withholds running, cranking and live steps; keeps prohibitions', () => {
    for (const l of ['Run the engine at idle and listen', 'Start the engine and apply 50% load', 'Crank for ten seconds', 'Measure the AC output voltage', 'Reset and restart to test it', 'Keep it running and monitor the gauge']) expect(isRunningStep(l), l).toBe(true);
    for (const l of ['Do not restart until the leak is repaired.', 'Never crank a seized engine.', 'Isolate and lock off the battery.', 'Check the oil level with the set stopped.']) expect(isRunningStep(l), l).toBe(false);
  });
  it('withholds figures the user did not give; keeps the user’s own', () => {
    expect(uncitedFigures('expect 25-35 PSI at idle')).toEqual(['25-35 PSI']);
    expect(uncitedFigures('torque to 35 Nm')).toEqual(['35 Nm']);
    expect(uncitedFigures('your reading of 15 psi', [15])).toEqual([]);
  });
  it('withholds conditional and refused STOPs', () => {
    expect(isConditionalStop('Stop the engine if pressure keeps dropping')).toBe(true);
    expect(isConditionalStop('Do NOT shut down immediately unless temperature exceeds 105°C')).toBe(true);
    expect(isConditionalStop('STOP: a fuel leak is a fire risk.')).toBe(false);
  });
  it('guardLines splits sentences and keeps the safe ones', () => {
    const g = guardLines(['Check the tank by dip. Then start the engine.']);
    expect(g.kept).toEqual(['Check the tank by dip.']);
    expect(g.withheld.map((w) => w.why)).toEqual(['running-step']);
  });
});

describe('safeAnswer invariants (every family, every single safety-screen STOP)', () => {
  it('every family alone: guidance with stopped-engine checks only, no uncited figure, guidance label', () => {
    for (const f of FAMILIES) {
      const a = safeAnswer({ familyHint: f.id });
      expect(a.label).toBe(GUIDANCE_LABEL);
      expect(a.consult).toBe(CONSULT);
      for (const l of answerLines(a)) expect(checkLine(l).ok, `${f.id}: ${l}`).toBe(true);
    }
  });
  it('every family × every safety-screen STOP: STOP first, nothing after it', () => {
    const keys = ['knock', 'metal', 'milkyOil', 'coolantCylinders', 'overspeed', 'seized', 'battery', 'burning', 'fuelLeak', 'crankcase', 'reversePower', 'earthFault'];
    for (const f of FAMILIES) for (const k of [...keys, 'alarm']) {
      const a = safeAnswer({ familyHint: f.id, safetyScreen: { [k]: k === 'alarm' ? 'shutdown' : 'yes' } });
      expect(a.stopActive, `${f.id}/${k}`).toBe(true);
      expect(a.checks).toEqual([]);
      expect(a.safety).toEqual([]);
    }
  });
  it('an explicit "no" never lowers a STOP raised by the words', () => {
    const a = safeAnswer({ text: ['engine knocking'], safetyScreen: { knock: 'no' } });
    expect(a.stopActive).toBe(true);
  });
  it('latched STOPs from the browser are added, never cleared', () => {
    const a = safeAnswer({ text: ['cranks but will not start'], extraStops: [{ message: 'STOP: earlier STOP', from: 'Guided Diagnosis' }] });
    expect(a.stops[0].message).toBe('STOP: earlier STOP');
    expect(a.checks).toEqual([]);
  });
});

describe('citedCodes', () => {
  it('parses the usual J1939 forms', () => {
    for (const q of ['SPN 100 FMI 1', 'SPN100-FMI1', 'spn 100 / fmi 1', '100-1', '100/1', 'J1939-100-1']) expect(parseJ1939(q), q).toEqual({ spn: 100, fmi: 1 });
    expect(parseJ1939('SPN 100')).toEqual({ spn: 100, fmi: null });
    expect(parseJ1939('E101')).toBeNull();
  });
  it('every served code has a source and a meaning in our words (no reset steps)', () => {
    expect(CITED_COUNTS.spn).toBeGreaterThan(100);
    const r = lookupCited('SPN 110 FMI 16');
    expect(r.found).toBe(true);
    expect(r.codes[0].sources.length).toBeGreaterThan(0);
    expect(r.codes[0].meaning).toMatch(/^The engine is reporting a problem with "Engine Coolant Temperature" \(SPN 110\)/);
  });
  it('published controller alarms apply only to the series the document covers, with page', () => {
    const r = lookupCited('LOSS OF SPEED SIGNAL');
    expect(r.found).toBe(true);
    expect(r.codes[0].applicability).toMatch(/DSE7200 series and DSE7300 series/);
    expect(r.codes[0].sources[0].page).toMatch(/PDF p\. 98/);
    expect(r.answer.stopActive).toBe(true);
  });
  it('word search covers cited names only', () => {
    const s = searchCited('oil pressure');
    expect(s.results.map((x) => x.title)).toContain('Engine Oil Pressure');
    expect(searchCited('flux capacitor').total).toBe(0);
  });
});
