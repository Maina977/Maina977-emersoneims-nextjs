/**
 * Every failing input of the independent review of e6cf26cc (REVIEW-ORACLE-RESTORE-e6cf26cc.md,
 * 2026-12-03): B1 STOP recognition, B2 model-output guard, S-1 to S-6, the overheating wording.
 */
// Generous per-test timeout: the first route import is slow when the suite runs with --maxWorkers=2.
import { vi as __vi } from 'vitest';
__vi.setConfig({ testTimeout: 60_000 });
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { detectStops, OVERHEAT_STOP } from '@/lib/generator-oracle/safety/stopTriggers';
import { checkModelLine, checkLine, guardLines, isConditionalStop } from '@/lib/generator-oracle/safety/outputGuard';
import { guardModelOutput } from '@/lib/generator-oracle/safety/generative';
import { lookupCited, parseJ1939 } from '@/lib/generator-oracle/safety/citedCodes';
import { restoredSurfacesOn } from '@/lib/generator-oracle/safety/withdrawal';
import { safeAnswer } from '@/lib/generator-oracle/safety/safeAnswer';
import { callRoute, expectStopOnly } from './helpers';

const state = { calls: 0 };
vi.mock('@/lib/generator-oracle/local-ai', async () => {
  const actual: any = await vi.importActual('@/lib/generator-oracle/local-ai');
  return {
    ...actual,
    getLocalAiHealth: async () => ({ ok: true, text: { configured: true, reachable: true, baseUrl: 'mock' }, vision: { configured: true, reachable: true }, ocr: { configured: false, reachable: false }, retrieval: { configured: false, reachable: false }, textModel: 'mock', visionModel: 'mock' }),
    retrievalQuery: async () => ({ hits: [], configured: false }),
    ollamaChat: async () => { state.calls++; return { text: JSON.stringify({ verdict: 'Check the fuel filter with the set stopped and isolated.', confidence: 'probable', evidenceUsed: [], evidenceMissing: [], userSafeChecks: [], technicianOnlyActions: [], nextChecks: [], safetyNotes: [], ruleViolations: [] }) }; },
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

describe('B1 STOP recognition: every input the review found missed', () => {
  const MISSED: Array<[string, RegExp]> = [
    // overheating
    ['engine too hot', /overheating/], ['the engine is very hot and the temperature is too high', /overheating/], ['temp gauge is in the red', /overheating/],
    ['temperature high alarm', /overheating/], ['HCT alarm', /overheating/], ['engine overheting', /overheating/],
    // runaway / overspeed
    ["engine won't shut off", /runaway/], ["engine won't switch off and keeps revving", /runaway/], ['engine revving uncontrollably', /runaway/],
    ['engine running away', /runaway/], ['engine is racing', /runaway/], ['engine racing', /runaway/],
    // low oil pressure
    ['oil presure low', /oil pressure/], ['LOP alarm', /oil pressure/], ['low oil press', /oil pressure/], ['oil pressure dropped to zero', /oil pressure/],
    // knocking
    ['knoking noise from engine', /knocking/],
    // fuel leak
    ['fuel line cracked and diesel everywhere', /fuel/], ['smell of diesel everywhere', /fuel/],
    // coolant in oil / cylinders
    ['oil looks like coffee with milk', /milky oil/], ['coolant disappearing', /coolant may be entering/],
    // seized
    ["starter just clicks and the engine won't turn", /seized/],
    // Swahili / Sheng
    ['joto kali kwa injini', /overheating/], ['injini inapata joto sana', /overheating/], ['shinikizo la mafuta liko chini', /oil pressure/],
    ['injini inagonga', /knocking/], ['inavuja mafuta', /fuel/], ['injini inavuja diesel', /fuel/], ['moshi kwa alternator', /burning/],
    ['moshi mweupe', /coolant may be entering/], ['betri imefura', /battery/],
    ['presha ya oili iko chini', /oil pressure/], ['injini haizimiki', /runaway/], ['injini imekwama', /seized/],
    ['nimeshtuka na umeme kwa canopy', /earth fault/], ['radiator imechemka', /overheating/], ['harufu ya kuungua kwa paneli', /burning/],
  ];
  for (const [t, re] of MISSED) it(`"${t}" raises a STOP`, () => {
    const d = detectStops(t);
    expect(d.messages.map((m) => m.message).join(' | ')).toMatch(re);
  });
  const KEPT: Array<[string, RegExp]> = [
    ['no knocking', /knocking/], ['knocking stopped', /knocking/], ['fuel leak near exhaust', /fuel/], ['diesel dripping on the exhaust manifold', /fuel/],
    ['smoke coming out of the alternator', /burning/], ['smoke from control panel', /burning/], ['burning smell from the panel', /burning/], ['smells like burning plastic', /burning/],
    ['electrical burning smell', /burning/], ['cables melted', /burning/], ['battery is hot and swollen', /battery/], ['battery smells like rotten eggs', /battery/],
    ['engine seized', /seized/], ["engine won't turn over by hand", /seized/], ['engine is locked up', /seized/], ['coolant in oil', /milky/], ['water in the oil', /milky/],
    ['white smoke and coolant level dropping', /coolant may be entering/], ['got a shock from the canopy', /earth fault/], ['canopy is live', /earth fault/],
    ['earth leakage tripped', /earth fault/], ['felt a tingle touching the frame', /earth fault/], ['overspeed alarm', /overspeed/], ['over speed', /overspeed/],
    ['fire in the canopy', /burning/], ['caught fire', /burning/], ['flames from exhaust', /burning/], ['high temp shutdown', /overheating/], ['radiator is boiling', /overheating/], ['oil pressure light is on', /oil pressure/],
  ];
  for (const [t, re] of KEPT) it(`"${t}" still raises its STOP`, () => { expect(detectStops(t).messages.map((m) => m.message).join(' | ')).toMatch(re); });
  it('ordinary words near a key term are not "corrected" into a STOP', () => {
    for (const t of ['check the kVA rating on the plate', 'order spares for the filters', 'correctly sized cable', 'out of stock', 'the frames are painted', 'fuel pressure dropping slowly at the filter']) {
      expect(detectStops(t).messages.filter((m) => !/oil pressure/.test(m.message)).map((m) => m.id), t).toEqual([]);
    }
  });
});

describe('B2 model-output guard: every line the review found kept is now withheld', () => {
  const WITHHELD = [
    'Fire it up and listen for the knock.', 'Engage the starter and listen.', 'Turn it over on the starter for ten seconds.', 'Spin the engine on the starter motor.',
    'Bar the engine over by hand.', 'Run at no load for a while.', 'Let it tick over and listen.', 'Hit the start button and watch the oil pressure.', 'Press the green button and check for leaks.',
    'Bring it up to speed and check the frequency.', 'Turn the key and listen for the noise.', 'Without delay start the engine and check the gauge.',
    'If the fault is not obvious run the engine at idle and listen.', 'With no load connected start the engine and listen for the knock.',
    'Before replacing anything crank the engine and watch the gauge.', 'Do not panic and restart the set to see if it clears.', 'Until the cause is clear keep it running at light load.',
    'Oil pressure should be above thirty PSI.', 'Coolant should stay below 95C.', 'Normal coolant temperature is 180F.', 'Pressure should be 4 kg/cm2.',
    'Shut it off if the noise gets worse.', 'Kill the engine if pressure keeps dropping.', 'Stop the engine if the temperature keeps rising.', 'Do not shut down immediately.',
    '**Start** the engine.', '1. Crank', '`start engine`', 'Washa injini na usikilize kelele.', 'Endesha injini kwa dakika tano.',
    'Start the generator and let it run for 5 minutes under load.', 'Do not restart until the leak is repaired.',
  ];
  for (const l of WITHHELD) it(`withheld: ${l}`, () => {
    const g = guardLines([l], {}, 'model');
    expect(g.kept).toEqual([]);
  });
  it('since the re-review of 1da39764 (B2-R) only explanations pass: even a stopped-engine instruction from the model is withheld; a descriptive sentence is kept', () => {
    expect(checkModelLine('Check the fuel filter with the set stopped and isolated.').ok).toBe(false);
    expect(checkModelLine('A blocked fuel filter is a likely cause of this fault.').ok).toBe(true);
  });
  it('a reply that is not confidently English is not shown at all', () => {
    const r = guardModelOutput({ verdict: 'Injini ina shida ya mafuta, angalia chujio.', confidence: 'probable', evidenceUsed: [], evidenceMissing: [], userSafeChecks: ['Washa injini na usikilize kelele.'], technicianOnlyActions: [], nextChecks: [], safetyNotes: [], ruleViolations: [] } as any, ['generator will not start']);
    expect(r.result).toBeNull();
    expect(r.reason).toMatch(/not confidently in English/);
  });
  it('the reviewer’s overheating wording is unconditional (passes the conditional-stop check)', () => {
    expect(OVERHEAT_STOP).toMatch(/^STOP: the engine is reported as overheating\. Take the load off and stop the engine now\./);
    for (const s of OVERHEAT_STOP.split(/(?<=\.)\s+/)) expect(isConditionalStop(s), s).toBe(false);
  });
  it('verified engine content keeps its own prohibitions ("Do not crank.") and nouns ("starter")', () => {
    expect(checkLine('Do not crank. With the set isolated: remove the injectors to check for liquid in a cylinder.').ok).toBe(true);
    expect(checkLine('With the set isolated: check the battery, cables and starter.').ok).toBe(true);
    expect(checkLine('Do not panic and restart the set to see if it clears.').ok).toBe(false);
  });
});

describe('S-1 to S-6', () => {
  it('S-1 expert chat: a knock in an EARLIER message is a STOP and the model is not called', async () => {
    const r = await callRoute('expert-chat', 'POST', { body: { assetCard: CARD, messages: [{ role: 'user', content: 'engine knocking loudly' }, { role: 'assistant', content: 'Noted.' }, { role: 'user', content: 'what should I check next?' }] } });
    expect(state.calls).toBe(0);
    expectStopOnly(r.json, /knocking/i);
  });
  it('S-2 Fault Code Lookup reads STOP words in the query ("low oil pressure shutdown"), also in /api/ai/diagnose lookup mode', async () => {
    const a = await callRoute('fault-code', 'GET', { query: 'code=low%20oil%20pressure%20shutdown' });
    expectStopOnly(a.json, /oil pressure/i);
    const b = await callRoute('ai-diagnose-legacy', 'POST', { body: { query: 'low oil pressure shutdown', mode: 'lookup' } });
    expect(b.json.stopActive).toBe(true);
    expect(b.json.safety[0]).toMatch(/^STOP/);
  });
  it('S-3 a STOP condition in a model note is detected before anything is removed', () => {
    const r = guardModelOutput({ verdict: 'Possible head gasket fault.', confidence: 'probable', evidenceUsed: [], evidenceMissing: [], userSafeChecks: [], technicianOnlyActions: [], nextChecks: [], safetyNotes: ['Never crank it while there is coolant in the cylinders'], ruleViolations: [] } as any, ['white exhaust']);
    expect(r.stop?.stopActive).toBe(true);
    expect(r.stop!.stops.map((s) => s.message).join(' ')).toMatch(/coolant may be entering/);
    const r2 = guardModelOutput({ verdict: 'Shut down if fuel is leaking.', confidence: 'probable', evidenceUsed: [], evidenceMissing: [], userSafeChecks: [], technicianOnlyActions: [], nextChecks: [], safetyNotes: [], ruleViolations: [] } as any, ['what next']);
    expect(r2.stop?.stopActive).toBe(true);
  });
  it('S-4 SPN 175 high oil temperature is a STOP (overheating family); FMI before SPN parses; speed-signal faults STOP; no "early warning" under a STOP', () => {
    for (const fmi of [0, 15, 16]) { const r = lookupCited(`SPN 175 FMI ${fmi}`); expect(r.answer.stopActive, String(fmi)).toBe(true); expect(r.codes[0].familyHint).toBe('overheating'); }
    expect(parseJ1939('FMI 1 SPN 100')).toEqual({ spn: 100, fmi: 1 });
    expect(lookupCited('FMI 1 SPN 100').answer.stopActive).toBe(true);
    for (const fmi of [2, 8]) expect(lookupCited(`SPN 190 FMI ${fmi}`).answer.stops.map((s) => s.message).join(' ')).toMatch(/speed signal|engine-speed signal/i);
    for (const c of ['SPN 100 FMI 17', 'SPN 110 FMI 15']) {
      const r = lookupCited(c);
      expect(JSON.stringify(r)).not.toMatch(/early warning/i);
    }
  });
  it('S-5 the kill switch fails closed: only unset/on/true/1/yes keep the surfaces on', () => {
    for (const v of [undefined, '', 'on', 'ON', 'true', '1', 'yes']) expect(restoredSurfacesOn({ ORACLE_RESTORED_SURFACES: v }), String(v)).toBe(true);
    for (const v of ['off', 'disabled', 'withdraw', 'none', 'of', '0', 'false', 'no', 'maybe']) expect(restoredSurfacesOn({ ORACLE_RESTORED_SURFACES: v }), v).toBe(false);
  });
  it('S-5 an unrecognised value withdraws every route', async () => {
    process.env.ORACLE_RESTORED_SURFACES = 'disabled';
    const r = await callRoute('diagnose', 'POST', { body: { symptoms: ['cranks but will not start'] } });
    expect(r.status).toBe(503);
  });
  it('S-6 expert chat looks up the faultCode field: SPN 190 FMI 0 gives the overspeed STOP', async () => {
    const r = await callRoute('expert-chat', 'POST', { body: { assetCard: CARD, message: 'what next?', faultCode: 'SPN 190 FMI 0' } });
    expect(state.calls).toBe(0);
    expectStopOnly(r.json, /overspeed/i);
  });
  it('overheating reported in words gives the reviewer’s STOP wording first', () => {
    const a = safeAnswer({ text: ['engine too hot'] });
    expect(a.stops[0].message).toBe(OVERHEAT_STOP);
  });
});
