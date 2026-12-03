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
    // independent review of 66758c2c, B1
    'oil getting into the coolant', 'oil leaking into the coolant', 'oil got into the radiator', 'oil inside the radiator',
    'oil is in my coolant', 'oil mixing with coolant', 'oil on top of the coolant', 'oily film on coolant', 'greasy coolant',
    'coolant looks like chocolate', 'black stuff in radiator', 'radiator water is brown and sludgy', 'oil in the overflow bottle',
    'oil in the water', 'radiator ina oil', 'rejeta ina oil', 'oil ndani ya radiator', 'oil imeingia kwa radiator',
  ]) {
    it(t, () => expect(ids(t)).toContain('oilInCoolant'));
  }

  it('leaves unrelated text alone', () => {
    for (const t of ['change the oil and the coolant filter', 'oil level is fine', 'coolant level low', 'knocking, milky oil, fuel leak', 'the radiator has oil cooler fins', 'check oil and coolant levels', 'drain the water separator, no oil in the water separator',
      // re-review of a172a6ca (S): routine service text
      'change oil, add water in the radiator', 'put oil into the engine, then water into the radiator', 'top up the oil in the reservoir',
      'oil cooler in the radiator', 'diesel in the water tank', 'diesel mixed with water', 'grease in the water pump bearing']) {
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
