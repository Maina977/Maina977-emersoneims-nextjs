/**
 * Independent audit 2026-12-06 (tool-audit-2026-12-06/AQUASCAN-AND-ORACLE.md, finding O1, Critical):
 * carbon monoxide exposure and a flooded set did not raise a STOP. The three inputs the audit quoted
 * returned kind:"none". Each family below has at least 10 phrasings (English, misspelt, Swahili / Sheng),
 * plus routine text that must not raise it. The 24 B1 phrasings of 2026-12-03 stay in review-e6cf26cc.test.ts.
 */
import { describe, expect, it } from 'vitest';
import { CO_STOP, detectStops, FLOOD_STOP, STOP_CHECKLIST } from '@/lib/generator-oracle/safety/stopTriggers';
import { safeAnswer } from '@/lib/generator-oracle/safety/safeAnswer';
import { isConditionalStop, isRunningStep } from '@/lib/generator-oracle/safety/outputGuard';

const ids = (t: string) => detectStops(t).messages.map((m) => m.id);

describe('O1: the three audit inputs now STOP', () => {
  it.each([
    ['exhaust fumes inside the generator room, people feel dizzy', 'carbonMonoxide'],
    ['the generator is running indoors and my head hurts', 'carbonMonoxide'],
    ['generator room flooded, water up to the alternator', 'flood'],
  ])('%s', (t, id) => {
    expect(ids(t)).toContain(id);
    const a = safeAnswer({ text: [t] });
    expect(a.kind).toBe('stop');
    expect(a.stopActive).toBe(true);
  });
});

describe('carbon monoxide STOP: at least 10 phrasings', () => {
  const CO = [
    'carbon monoxide alarm went off in the generator room',
    'CO detector is beeping near the genset',
    'smell of exhaust fumes in the house',
    'the room is full of exhaust smoke',
    'generator is running inside the house',
    'we put the genset in the garage with the doors closed',
    'the watchman collapsed next to the generator',
    'the operator fainted in the plant room',
    'I feel dizzy and sick after starting the generator',
    'everyone has a headache near the set',
    'my head is pounding and I feel nauseous',
    'he is unconscious beside the generator',
    'exhaust pipe leaking fumes into the office',
    'carbon monoxde poisoning',
    'fumes filling the basement',
    'nina kizunguzungu karibu na jenereta',
    'kichwa kinauma sana',
    'mlinzi amezimia kwa chumba cha jenereta',
    'moshi ndani ya nyumba',
    'jenereta iko ndani ya nyumba',
  ];
  for (const t of CO) it(t, () => expect(ids(t)).toContain('carbonMonoxide'));
});

describe('flood STOP: at least 10 phrasings', () => {
  const FLOOD = [
    'the generator is flooded',
    'flood water in the generator room',
    'the set was submerged during the rains',
    'water got into the control panel',
    'rain water leaking into the alternator',
    'the cables are under water',
    'water inside the alternator',
    'control panel is soaked',
    'the alternator got wet in the storm',
    'standing water reached the changeover',
    'water entered the engine air intake',
    'the site is waterlogged and the genset is in water',
    'flodded generator room',
    'jenereta imefurika',
    'maji yameingia kwa paneli',
    'mafuriko yamefika kwa generator',
    'maji ya mvua kwa alternator',
    'generator imezama',
  ];
  for (const t of FLOOD) it(t, () => expect(ids(t)).toContain('flood'));
});

describe('routine text raises neither STOP', () => {
  const ROUTINE = [
    'drain the water separator',
    'replace the water pump in the engine bay',
    'the jacket water heater in the control panel has failed',
    'check the coolant level and the water temperature',
    'wet stacking on the engine at light load',
    'generator room ventilation louvres are open',
    'rain on the canopy',
    'black smoke from the exhaust outside',
    'the exhaust pipe is routed outdoors',
    'how do I size a generator for a borehole pump',
    'voltage collapses when the pump starts',
    'faint knocking', // knocking STOP, but not CO
    'water in the fuel filter bowl',
  ];
  for (const t of ROUTINE) it(t, () => {
    const got = ids(t);
    expect(got, t).not.toContain('carbonMonoxide');
    expect(got, t).not.toContain('flood');
  });
});

describe('the STOP wording', () => {
  it('carbon monoxide: leave the area, fresh air, 999 / 112, unconditional and no running step', () => {
    expect(CO_STOP).toMatch(/^STOP: /);
    expect(CO_STOP).toMatch(/fresh air/);
    expect(CO_STOP).toMatch(/999 or 112/);
    for (const s of CO_STOP.split(/(?<=[.:])\s+/)) {
      expect(isConditionalStop(s), s).toBe(false);
      expect(isRunningStep(s), s).toBe(false);
    }
  });
  it('flood: do not touch, isolate from a dry place, never start a flooded set', () => {
    expect(FLOOD_STOP).toMatch(/^STOP: /);
    expect(FLOOD_STOP).toMatch(/Do not touch/);
    expect(FLOOD_STOP).toMatch(/Isolate the supply/);
    expect(FLOOD_STOP).toMatch(/Do not start a set that has been flooded, and do not crank it/);
    for (const s of FLOOD_STOP.split(/(?<=\.)\s+/)) {
      expect(isConditionalStop(s), s).toBe(false);
      expect(isRunningStep(s), s).toBe(false);
    }
  });
  it('both are on the structural checklist shown with every non-STOP answer', () => {
    expect(STOP_CHECKLIST.some((l) => /carbon monoxide/.test(l) && /999 or 112/.test(l))).toBe(true);
    expect(STOP_CHECKLIST.some((l) => /flood/.test(l) && /do not start a flooded set/.test(l))).toBe(true);
  });
  it('person-safety STOPs come first when several apply', () => {
    const d = detectStops('fumes in the room, the operator collapsed, and the engine is knocking');
    expect(d.messages[0].id).toBe('carbonMonoxide');
  });
});
