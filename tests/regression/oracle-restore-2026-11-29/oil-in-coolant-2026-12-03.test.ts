/**
 * r2 gate, 2026-12-03: "oil in coolant" was not recognised by the STOP pre-check (the answer said that
 * nothing matched). Oil reaching the cooling system is an internal leak and must raise an unconditional STOP.
 */
import { describe, expect, it } from 'vitest';
import { detectStops, OIL_IN_COOLANT_STOP, STOP_CHECKLIST } from '@/lib/generator-oracle/safety/stopTriggers';
import { isConditionalStop, isRunningStep } from '@/lib/generator-oracle/safety/outputGuard';

const ids = (t: string) => detectStops(t).messages.map((m) => m.id);

describe('oil in the coolant raises a STOP', () => {
  for (const t of [
    'oil in coolant',
    'There is oil in the radiator',
    'oil in the expansion tank',
    'diesel in the coolant',
    'the coolant is oily',
    'radiator has oil floating on top',
    'header tank full of oil',
    'oil and coolant are mixing',
    'coolant and oil mixed',
    'oil in the coolent',
    'kuna oili kwa radiator',
    'maji ya rejeta ina mafuta',
  ]) {
    it(t, () => expect(ids(t)).toContain('oilInCoolant'));
  }

  it('leaves unrelated text alone', () => {
    for (const t of ['change the oil and the coolant filter', 'oil level is fine', 'coolant level low', 'knocking, milky oil, fuel leak']) {
      expect(ids(t), t).not.toContain('oilInCoolant');
    }
  });

  it('the STOP is unconditional, gives no running step, and is on the checklist', () => {
    expect(OIL_IN_COOLANT_STOP).toMatch(/^STOP: /);
    for (const s of OIL_IN_COOLANT_STOP.split(/(?<=\.)\s+/)) {
      expect(isConditionalStop(s), s).toBe(false);
      expect(isRunningStep(s), s).toBe(false);
    }
    expect(STOP_CHECKLIST.some((l) => /oil in the coolant/.test(l))).toBe(true);
  });
});
