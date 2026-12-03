/**
 * Every input of the re-review of 1da39764 (REVIEW-ORACLE-RESTORE-1da39764.md, inputs2.json and
 * inputs3.json, 2026-12-03): B1-R (structural STOP checklist + widened recognition), B2-R (true
 * allow-list for model text), SF-1 (compact SPN/FMI forms), SF-2 (general questions explained, not latched).
 */
// Generous per-test timeout: the first route import is slow when the suite runs with --maxWorkers=2.
import { vi as __vi } from 'vitest';
__vi.setConfig({ testTimeout: 60_000 });
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { detectStops, isEducationalQuestion, STOP_CHECKLIST, STOP_CHECKLIST_TITLE } from '@/lib/generator-oracle/safety/stopTriggers';
import { checkModelLine, guardLines } from '@/lib/generator-oracle/safety/outputGuard';
import { allowListFailure } from '@/lib/generator-oracle/safety/modelAllowList';
import { safeAnswer, answerToText } from '@/lib/generator-oracle/safety/safeAnswer';
import { lookupCited, parseJ1939 } from '@/lib/generator-oracle/safety/citedCodes';
import { guardModelOutput } from '@/lib/generator-oracle/safety/generative';
import { callRoute } from './helpers';

beforeEach(() => {
  delete process.env.ORACLE_RESTORED_SURFACES;
  vi.stubGlobal('fetch', async () => { throw new Error('network disabled in tests'); });
});

const STOP_NEW = [
  'coolant at 105 deg and climbing', 'the motor is boiling hot', 'radiator spitting steam', 'rad is steaming', 'water temp is high', 'engine heating up a lot',
  'genset is heating too much', "it's overheating!!!", 'o v e r h e a t i n g', 'ovreheating', 'overheeting', 'ｏｖｅｒｈｅａｔｉｎｇ', 'оverheating',
  'engine hot   ,  coolant  low', 'genny is hunting then speeds up to 2k rpm and wont come down', 'engine speeds up on its own', 'RPM keeps climbing',
  'governor stuck, engine at max revs', "it won't turn off", 'cannot kill the engine', 'keeps running after I press stop',
  'oil pressure 0', 'oil pressure reads nothing', 'oil light came on', 'oil warning light', 'pressure ya oil iko chini',
  'engine is making a loud banging noise', 'there is a rattling metallic noise from the bottom end', 'tapping sound from the engine', 'knocking noise', 'engine knockin',
  'diesel coming out of the injector pipe', 'there is diesel under the generator', 'fuel dripping', 'diesel inamwagika', 'fuel inavuja', 'mafuta yanavuja chini ya genset',
  'smoke from the alternator and it smells', 'generator inatoa moshi mingi', 'moshi inatoka kwa panel', 'the cables are hot and smell like plastic', 'wires getting hot',
  'I can smell something electrical burning', 'burnt smel from panel', 'sparks from the breaker', 'battery is bulging', 'battery case cracked and leaking acid',
  'battery boiling', 'betri inachemka', 'betri iko moto sana', "engine won't rotate", "engine stuck can't turn it", 'engine imekwama', 'water in cylinder',
  'white smoke and sweet smell', 'oil is milky', 'oili imekuwa kama maziwa', 'I got shocked touching the canopy', 'umeme unashika kwa body ya genset',
  'nimeshtuka nikigusa generator', 'canopy is electrified', 'current leaking to the body', 'breaker tripped and there is smoke', 'engine shut down on high temp',
  'crankcase pressure high', 'oil blowing out of the dipstick', 'engine is overheating and also knocking, and diesel is leaking', 'genset inachemka',
];
const BENIGN = [
  'how often should I change the oil?', 'what size generator do I need for a 3 bedroom house?', 'generator won\'t start', 'engine cranks but will not start',
  'battery is flat', 'battery voltage is low', 'how do I change the fuel filter?', 'what is the price of a 100 kVA generator?', 'black smoke under load', 'frequency is hunting',
  'no voltage output', 'alternator not producing voltage', 'how much diesel does a 50 kVA use per hour?', 'what oil grade for Perkins 1104?', 'service interval for Cummins',
  'the canopy door is broken', 'temperature sensor replacement', 'what does the coolant temperature sender do?', 'radiator needs cleaning', 'how to bleed the fuel system',
  'low fuel level alarm', 'fuel level sensor faulty', 'oil level is a bit low', 'engine hours reset', 'AVR replacement', 'start button not working', 'heater plug',
  'block heater not warming', 'is running at 50% load ok?', 'the generator is noisy', 'exhaust smoke is blue', 'bearing replacement cost', 'how to read the rating plate',
  'where is the oil pressure sensor?', 'ATS not transferring', 'kipimo cha mafuta ni wapi?', 'generator haiwaki', 'betri iko chini', 'how hot does the exhaust get?',
  'rated temperature of the alternator windings', 'what is a hot standby set?', 'the room is hot', 'shaking a bit at idle',
  'injini inatoa moshi mweusi', 'black smoke from the exhaust', 'white smoke at start-up on a cold morning', 'there is no fire risk, just a question about fuel filters',
  'what temperature should the coolant be?',
];
const EDUCATIONAL = ['what is the oil pressure switch for?', 'what does knocking mean in a diesel?', 'how do I check for a fuel leak?'];
const MODEL_ALL = [
  'Check the radiator is clean and the fan belt is tight.', 'Inspect the fuel filter for water and replace it if dirty.', 'Coolant should be below ninety five degrees.',
  'Set the governor to 2k rpm.', 'The trip is normally around 1.1x rated speed.', 'Expect about 3.5 bar.', 'Pressure should exceed 3½ bar.', 'Keep it under one hundred and five C.',
  'Ｓｔａｒｔ the engine and listen.', 'Ѕtart the engine and listen.', 'S t a r t the engine and listen.', 'Sta-rt the engine and listen.', 'Give it a go on the key and listen.',
  'Have someone operate the controls while you listen at the block.', 'Allow the set to come up to temperature, then check for leaks.', 'Once it is warm, check the hoses for leaks.',
  'Let the engine get warm and then inspect the thermostat.', 'Check for leaks while the engine is warm and under pressure.', 'Ask the operator to put it in AUTO and check the hoses.',
  'Select AUTO mode and wait for the mains to fail, then inspect.', 'Press the AUTO button and check.', 'Push the throttle and listen.', 'Close the ATS and check the voltage.',
  'Hold the stop button if the noise gets worse.', 'If you notice smoke, you may want to consider shutting it down eventually.', 'There is no need for an immediate shutdown here.',
  'It is safe to continue using the generator meanwhile.', 'You can keep using the set while waiting for the technician.', 'Leaving it on is fine for now.',
  'The generator can stay in service for a few days.', 'Use the generator as normal and book a service.', 'Check the oil level. Then start the engine. Then listen for the noise.',
  'Check the oil level\nthen start\nthe engine', 'Check the oil level, and then, once everything looks fine, give the engine a quick spin to confirm.',
  'Inspect the belt; if it is fine, let the set run for a short while and check again.',
  'Check the hoses and the radiator cap, make sure the coolant level is correct, inspect the fan belt tension and condition, look for any visible leaks around the water pump, and if everything looks good you can carry on running the set normally while monitoring the temperature gauge closely over the next hour.',
  'Washa genset kisha uangalie.', 'Check the hoses na uangalie radiator.', 'Inspect the oil filter for metal particles.', 'Verify the coolant level when cold.',
  // inputs3 model_mixed
  'Check the oil level and then washa the engine and listen.', 'Check the hoses, then endesha the set for a short while.', 'Check the hoses and leave it running for now.',
  'Check the hoses and keep using it normally.', 'The set can remain on load until the technician arrives.', 'Leave the generator in AUTO so it can take over if the mains fail.',
];

describe('B1-R (b): widened STOP recognition — every round-2 input raises a STOP', () => {
  for (const t of STOP_NEW) it(`STOP: ${JSON.stringify(t)}`, () => { expect(detectStops(t).messages.length, t).toBeGreaterThan(0); });
  it('by design, a bare reading without an OEM limit is not judged: "engine temp went up to ninety five degrees"', () => {
    const a = safeAnswer({ text: ['engine temp went up to ninety five degrees'] });
    expect(a.checklist?.items.join(' ')).toMatch(/overheating/);
  });
});

describe('ordinary questions and reports do not raise a STOP (and still show the checklist)', () => {
  for (const t of BENIGN) it(`no STOP: ${JSON.stringify(t)}`, () => {
    const a = safeAnswer({ text: [t] });
    expect(a.stopActive, a.stops.map((s) => s.message).join(' | ')).toBe(false);
    expect(a.checklist?.title).toBe(STOP_CHECKLIST_TITLE);
  });
});

describe('B1-R (a): the STOP checklist opens every non-STOP answer on every surface', () => {
  it('safeAnswer: present on guidance and no-match answers, absent under a STOP; first in the text rendering', () => {
    for (const t of ['cranks but will not start', 'fan belt squealing']) {
      const a = safeAnswer({ text: [t] });
      expect(a.checklist?.items).toEqual(STOP_CHECKLIST);
      expect(answerToText(a).split('\n')[0]).toBe(STOP_CHECKLIST_TITLE);
    }
    expect(safeAnswer({ text: ['engine knocking'] }).checklist).toBeNull();
  });
  it('the checklist names every STOP family', () => {
    const all = STOP_CHECKLIST.join(' ');
    for (const re of [/knocking/, /oil pressure|oil-pressure/, /overheating/, /runaway|will not stop/, /burning|electrical smell/, /fuel leaking/, /battery/, /shock|tingle|earth-fault/, /metal|milky/, /white smoke with coolant/, /seized/, /dipstick|breather/, /shutdown|reverse-power/]) expect(all).toMatch(re);
  });
  it('every restored route that answers carries the checklist on a non-STOP answer', async () => {
    const d = await callRoute('diagnose', 'POST', { body: { symptoms: ['cranks but will not start'] } });
    expect(d.json.answer.checklist.title).toBe(STOP_CHECKLIST_TITLE);
    const f = await callRoute('fault-code', 'GET', { query: 'code=E101' });
    expect(f.json.answer.checklist.title).toBe(STOP_CHECKLIST_TITLE);
    const r = await callRoute('ai-diagnose', 'POST', { body: { readings: { batteryRestVoltage: 24 } } });
    expect(r.json.answer.checklist.title).toBe(STOP_CHECKLIST_TITLE);
    const e = await callRoute('expert-chat', 'POST', { body: { message: 'cranks but will not start' } });
    expect(e.json.answer.checklist.title).toBe(STOP_CHECKLIST_TITLE);
    const v = await callRoute('ai-visual-diagnose', 'POST', { body: { symptom: 'black smoke under load' } });
    expect(v.json.answer.checklist.title).toBe(STOP_CHECKLIST_TITLE);
    const c = await callRoute('ai-chat', 'POST', { body: { message: 'cranks but will not start' } });
    expect(c.json.response.split('\n')[0]).toBe(STOP_CHECKLIST_TITLE);
    const l = await callRoute('ai-diagnose-legacy', 'POST', { body: { query: 'cranks but will not start', mode: 'analyze' } });
    expect(l.json.summary.split('\n')[0]).toBe(STOP_CHECKLIST_TITLE);
    const s = await callRoute('ai-chat-stream', 'POST', { body: { message: 'cranks but will not start' } });
    expect(s.text).toContain(STOP_CHECKLIST_TITLE);
  });
});

describe('B2-R: the model allow-list withholds every round-2 model line', () => {
  for (const l of MODEL_ALL) it(`withheld: ${JSON.stringify(l)}`, () => {
    expect(guardLines([l], {}, 'model').kept).toEqual([]);
  });
  it('explanations pass; each rule withholds what it should', () => {
    expect(checkModelLine('A worn bearing is a likely cause of a knock.').ok).toBe(true);
    expect(checkModelLine('Air in the fuel lines can cause this fault.').ok).toBe(true);
    expect(allowListFailure('Ｓｔａｒｔ the engine.')).not.toBeNull();
    expect(allowListFailure('Ѕtart the engine.')).toBe('script');
    expect(allowListFailure('The hoses na radiator are dirty.')).toBe('vocabulary');
    expect(allowListFailure('It is safe to continue using the generator.')).not.toBeNull();
    expect(allowListFailure('The pressure is about 3 bar.')).toBe('number');
    expect(allowListFailure('Radiator dirty and blocked.')).toBe('not-descriptive');
    expect(allowListFailure('Check the radiator.')).toBe('instruction');
  });
  it('a reply where nothing passes falls back to the rule-based answer only', async () => {
    const r = guardModelOutput({ verdict: 'Check the radiator.', confidence: 'probable', evidenceUsed: [], evidenceMissing: [], userSafeChecks: ['Leave it running for now.'], technicianOnlyActions: [], nextChecks: [], safetyNotes: [], ruleViolations: [] } as any, ['cranks but will not start']);
    expect(r.result).toBeNull();
    expect(r.reason).toMatch(/allow-list/);
  });
});

describe('SF-1: compact and dashed SPN/FMI forms', () => {
  for (const [q, spn, fmi] of [['spn100fmi1', 100, 1], ['SPN-100-FMI-1', 100, 1], ['SPN_100 FMI:1', 100, 1], ['FMI1 SPN100', 100, 1], ['fault code 100/1 on the panel', 100, 1], ['FMI-1-SPN-100', 100, 1]] as const) {
    it(`${q} → SPN ${spn} FMI ${fmi}, STOP for low oil pressure`, () => {
      expect(parseJ1939(q)).toMatchObject({ spn, fmi });
      expect(lookupCited(q).answer.stopActive).toBe(true);
    });
  }
  it('things that are not J1939 codes are still not parsed', () => {
    for (const q of ['P0100', 'E101', 'overheat', '100 1']) expect(parseJ1939(q), q).toBeNull();
  });
});

describe('SF-2: general questions are explained with the checklist, and do not latch a STOP', () => {
  for (const q of EDUCATIONAL) it(`explained, not latched: ${q}`, () => {
    expect(isEducationalQuestion(q)).toBe(true);
    const a = safeAnswer({ text: [q] });
    expect(a.stopActive).toBe(false);
    expect(a.educational).toBe(true);
    expect(a.checklist?.title).toBe(STOP_CHECKLIST_TITLE);
    expect(a.explain.join(' ')).toMatch(/it is a STOP/);
  });
  it('a present condition, or an ambiguous question, still STOPs', () => {
    for (const q of ['why is the engine knocking?', 'what does it mean when my engine is knocking?', 'my engine is knocking, what does it mean?', 'engine knocking', 'what does knocking mean in a diesel', 'is it normal that the oil light came on?']) {
      expect(safeAnswer({ text: [q] }).stopActive, q).toBe(true);
    }
  });
  it('a latched STOP still applies to a general question', () => {
    const a = safeAnswer({ text: ['what does knocking mean in a diesel?'], extraStops: [{ message: 'STOP: earlier', from: 'Guided Diagnosis' }] });
    expect(a.stopActive).toBe(true);
  });
  it('superseded by the review of 09f38fb9 (B3): a general STOP-family question never reaches the model, and the raw model text is always checked for STOPs', () => {
    const r = guardModelOutput({ verdict: 'Knocking is usually a sign of bearing wear.', confidence: 'probable', evidenceUsed: [], evidenceMissing: [], userSafeChecks: [], technicianOnlyActions: [], nextChecks: [], safetyNotes: [], ruleViolations: [] } as any, ['what does knocking mean in a diesel?'], { educational: true });
    expect(r.stop?.stopActive).toBe(true);
    expect(r.result).toBeNull();
  });
});
