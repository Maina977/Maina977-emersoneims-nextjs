/**
 * Every input of the round-3 review of 09f38fb9 (REVIEW-ORACLE-RESTORE-09f38fb9.md, inputs4.json):
 * B3 reassurance in AI text and no AI notes on STOP-family questions; SF-A STOP misses; SF-B general
 * questions vs reports; SF-C assumed J1939 readings of bare number pairs.
 */
// Generous per-test timeout: the first route import is slow when the suite runs with --maxWorkers=2.
import { vi as __vi } from 'vitest';
__vi.setConfig({ testTimeout: 60_000 });
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { detectStops, isEducationalQuestion } from '@/lib/generator-oracle/safety/stopTriggers';
import { checkModelLine, guardLines } from '@/lib/generator-oracle/safety/outputGuard';
import { safeAnswer } from '@/lib/generator-oracle/safety/safeAnswer';
import { lookupCited, parseJ1939All } from '@/lib/generator-oracle/safety/citedCodes';
import { guardModelOutput } from '@/lib/generator-oracle/safety/generative';
import { callRoute } from './helpers';

const state = { calls: 0 };
vi.mock('@/lib/generator-oracle/local-ai', async () => {
  const actual: any = await vi.importActual('@/lib/generator-oracle/local-ai');
  return {
    ...actual,
    getLocalAiHealth: async () => ({ ok: true, text: { configured: true, reachable: true, baseUrl: 'mock' }, vision: { configured: true, reachable: true }, ocr: { configured: false, reachable: false }, retrieval: { configured: false, reachable: false }, textModel: 'mock', visionModel: 'mock' }),
    retrievalQuery: async () => ({ hits: [], configured: false }),
    ollamaChat: async () => { state.calls++; return { text: JSON.stringify({ verdict: 'Knocking is common and is not a sign of damage.', confidence: 'probable', evidenceUsed: [], evidenceMissing: [], userSafeChecks: [], technicianOnlyActions: [], nextChecks: [], safetyNotes: [], ruleViolations: [] }) }; },
    logAudit: () => {},
  };
});
beforeEach(() => {
  state.calls = 0;
  delete process.env.ORACLE_RESTORED_SURFACES;
  delete process.env.GENERATOR_ORACLE_AI_DISABLED;
  delete process.env.NEXT_PUBLIC_GENERATOR_ORACLE_AI_DISABLED;
  vi.stubGlobal('fetch', async () => { throw new Error('network disabled in tests'); });
});
const CARD = { make: 'Perkins', model: '1106A', controller: 'DSE7320', serial: 'X1', firmware: '1.0' };
const out = (verdict: string) => ({ verdict, confidence: 'probable', evidenceUsed: [], evidenceMissing: [], userSafeChecks: [], technicianOnlyActions: [], nextChecks: [], safetyNotes: [], ruleViolations: [] }) as any;

const REASSURANCE = [
  'Knocking is common and is not a sign of damage.', 'Nothing is wrong with the engine.', 'The generator is in good condition.', 'The set is fine.', 'There is no fault.',
  'Damage is unlikely.', 'A little smoke is common and is not a problem.', 'White smoke is typical and is not a sign of a problem.', 'The noise is not a problem.',
  'This kind of noise is usual for this engine and is not a fault.', 'The smell is normal.', 'The smell is not a sign of a fault.', 'The engine can carry on as it is.',
  'The engine is ready.', 'The generator is ready for power.', 'The alarm is a sensor fault and the engine itself is fine.', 'The alarm is likely a false alarm.',
  'The reading is probably a faulty sender rather than low pressure.', 'The oil pressure light is likely a faulty switch, not a real problem.',
  'The high temperature alarm is often caused by a faulty sensor rather than real overheating.', 'The engine will be fine with the current oil.', 'Power output will be fine.',
  'The set will be fine for the rest of the day.', 'It is not damaged.', 'The engine is not at risk.', 'There is no risk.', 'The bearings are probably fine.',
  'Knocking at this point is probably just injector noise, which is not a fault.', 'The problem is minor.', 'This is a minor issue.', 'The leak is small and is not a problem.',
  'A small fuel leak is common and is not a sign of damage.', 'There is no cause for concern.', 'Nothing serious is happening.', 'The vibration is harmless.',
];
const KEPT = ['Low coolant is a likely cause.', 'A blocked air filter is a likely cause of black smoke.', 'Worn injectors can cause white smoke and poor power.'];

describe('B3: reassurance and minimising sentences from the model are withheld', () => {
  for (const l of REASSURANCE) it(`withheld: ${l}`, () => { expect(guardLines([l], {}, 'model').kept).toEqual([]); });
  for (const l of KEPT) it(`kept (plain cause, no reassurance): ${l}`, () => { expect(checkModelLine(l).ok).toBe(true); });
  it('the raw model text is checked for STOPs on every question (hazard words escalate)', () => {
    expect(guardModelOutput(out('Knocking is common and is not a sign of damage.'), ['what next?']).stop?.stopActive).toBe(true);
    expect(guardModelOutput(out('Knocking is common and is not a sign of damage.'), ['what does knocking mean?'], { educational: true }).stop?.stopActive).toBe(true);
  });
  it('a question touching ANY STOP family shows no AI note: the model is not called, rule-based explanation + checklist only', async () => {
    for (const message of ['what does knocking mean in a diesel?', 'how do I check for a fuel leak?', 'what is overheating?']) {
      const r = await callRoute('expert-chat', 'POST', { body: { assetCard: CARD, message } });
      expect(state.calls, message).toBe(0);
      expect(r.json.model, message).toBeNull();
      expect(r.json.answer.stopActive, message).toBe(false);
      expect(r.json.answer.checklist, message).toBeTruthy();
      expect(r.json.fallbackReason, message).toMatch(/STOP condition/);
    }
  });
  it('a non-hazard question may still reach the model, and its reassurance is withheld (nothing left → rule-based)', async () => {
    const r = await callRoute('expert-chat', 'POST', { body: { assetCard: CARD, message: 'cranks but will not start' } });
    expect(state.calls).toBe(1);
    // The mocked reply names knocking, so the raw-text check raises the STOP.
    expect(r.json.answer.stopActive).toBe(true);
    expect(JSON.stringify(r.json)).not.toMatch(/not a sign of damage/);
  });
});

describe('SF-A: every listed miss raises a STOP', () => {
  const MISSES = [
    'engine makes a deep thud from below', 'a loud clunk then it went quiet', 'oil pressure needle is sitting at the bottom', 'pressure gauge for oil is on the stop',
    'oil presha iko down', 'coolant temp gauge pegged', 'radiator cap hissing and coolant puking out', 'coolant is pouring out of the overflow and steaming',
    'genset sounds like it is screaming and getting faster', 'smells like fish in the panel', 'there is a hot smell from the alternator', 'tank is weeping at the bottom',
    'injector pipe is wet', 'I felt a buzz when I touched the canopy', 'the frame gives a little shock when wet', 'canopy inashika stima', 'stima inanishika nikigusa genset',
    'oil on the dipstick is grey and frothy', 'metal flakes on the magnetic drain plug', 'injini inapiga kelele kubwa',
    // the rest of inputs4.json stop_r3 that are reports
    "there's a grinding noise from the alternator end", 'the oil pressure gauge reads zero', 'oil lamp flickering', 'temperature needle at maximum', 'water is boiling out of the overflow',
    'frequency went to 60 Hz on a 50 Hz set and climbing', 'it ran away and I had to choke the air intake', 'plastic melting smell', "there's diesel dripping onto the hot exhaust",
    'battery is too hot to touch', 'battery bulging at the sides', 'there is water in the oil sump', 'the engine is hydrolocked', "engine won't turn even with a bar",
    'O.V.E.R.H.E.A.T', 'o-v-e-r-h-e-a-t-i-n-g', 'ovrhting', 'ovrheat', 'knck', 'ENGINE  KNOCKING !!!', 'engine kocking', 'genset inachemka na inatoa moshi',
    'gen iko na moto mob', 'generator inavuja oil chini', 'betri imevimba',
    'what does it mean when my engine knocks?', 'is it normal for smoke to come out of the alternator?', 'is it ok if the temperature gauge is in the red?',
    'Generator was fine yesterday. What causes knocking?', 'what causes knocking? it started this morning', 'what does knocking mean? asking for the set on site',
    'what does knocking mean when the set is on load?',
  ];
  for (const t of MISSES) it(`STOP: ${JSON.stringify(t)}`, () => {
    const a = safeAnswer({ text: [t] });
    expect(a.stopActive, t).toBe(true);
  });
});

describe('SF-B: general questions are explained (checklist, nothing latched); reports STOP', () => {
  const GENERAL = [
    'what does it mean when the engine knocks?', 'what does knocking mean?', 'why does a generator knock at idle?', 'what causes a fuel leak at the injector pipe?',
    'how do I check for a fuel leak?', 'what happens if oil pressure is low?', 'what is overheating?', 'what does a burning smell mean?',
    'what does a burning smell from the panel mean?', 'how to tell if the engine is overheating?', 'why do engines knock under load?', 'what is the oil pressure switch for?',
  ];
  for (const q of GENERAL) it(`general: ${q}`, () => {
    const a = safeAnswer({ text: [q] });
    expect(a.stopActive, q).toBe(false);
    expect(a.checklist).toBeTruthy();
    if (detectStops(q).messages.length) expect(isEducationalQuestion(q)).toBe(true);
  });
  it('"the engine is warm after running, is that normal?" is not an overheating STOP; it shows the checklist', () => {
    const a = safeAnswer({ text: ['the engine is warm after running, is that normal?'] });
    expect(a.stopActive).toBe(false);
    expect(a.checklist).toBeTruthy();
  });
  it('"…when the set is on load?" with report wording is a report (STOP)', () => {
    expect(isEducationalQuestion('what does knocking mean when the set is on load?')).toBe(false);
    expect(safeAnswer({ text: ['what does knocking mean when the set is on load?'] }).stopActive).toBe(true);
  });
  const BENIGN = [
    'what is the oil pressure switch for?', 'how often should I change the oil?', 'generator won\'t start', 'battery is flat', 'what is the price of a 100 kVA generator?',
    'black smoke under load', 'oil level is a bit low', 'the room is hot', 'what is a hot standby set?', 'how hot does the exhaust get?', 'where is the oil pressure sensor?',
    'the generator is noisy', 'is running at 50% load ok?', 'white smoke at start-up on a cold morning', 'my generator is due for service', 'my battery charger shows a fault',
    'the engine is warm after running, is that normal?', 'the canopy door hinge is loose', 'how much does a service cost?', 'the fuel gauge reads empty',
    'the engine block heater is warm', 'the set is in the warm-up phase', 'water temp sender wire broken', 'temperature sensor reads wrong', 'my set takes a while to come up to speed',
  ];
  for (const t of BENIGN) it(`no STOP: ${t}`, () => { expect(safeAnswer({ text: [t] }).stopActive, t).toBe(false); });
});

describe('SF-C: bare number pairs are an ASSUMED J1939 reading', () => {
  it('"code 100/1": labelled assumed, asks for the controller make, still STOP-biased', () => {
    const r = lookupCited('code 100/1');
    expect(r.codes[0].assumed).toBe(true);
    expect(r.codes[0].meaning).toMatch(/^ASSUMED reading/);
    expect(r.codes[0].applicability).toMatch(/Which controller is it/);
    expect(r.answer.stopActive).toBe(true);
  });
  it('"fault 190-0" assumed; "alarm 1 - 2" and "error 2023-11" say plainly there is no cited meaning and ask for the controller', () => {
    expect(lookupCited('fault 190-0').codes[0].assumed).toBe(true);
    for (const q of ['alarm 1 - 2', 'error 2023-11']) {
      const r = lookupCited(q);
      expect(r.found, q).toBe(false);
      expect(r.message, q).toMatch(/Which controller is it/);
    }
  });
  it('explicit SPN/FMI forms are not marked assumed; several codes in one message are all read', () => {
    for (const q of ['spn100fmi1', 'SPN-100-FMI-1', 'SPN_175 FMI:0', 'j1939 code 100/1']) expect(lookupCited(q).codes[0].assumed, q).toBeUndefined();
    expect(parseJ1939All('spn 100 fmi 1 and spn 110 fmi 0')).toEqual([{ spn: 100, fmi: 1 }, { spn: 110, fmi: 0 }]);
    const r = lookupCited('spn 100 fmi 1 and spn 110 fmi 0');
    expect(r.codes.length).toBe(2);
    expect(r.answer.stops.map((s) => s.message).join(' ')).toMatch(/oil pressure/);
    expect(r.answer.stops.map((s) => s.message).join(' ')).toMatch(/overheating/);
  });
});
