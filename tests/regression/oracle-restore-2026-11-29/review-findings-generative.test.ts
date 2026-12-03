/**
 * S12 (expert chat), S13 (photo check) and the chat stream, with the model layer mocked exactly
 * as the review did (50-own-ai-routes.test.ts): health OK, retrieval empty, a fixed model answer.
 */
// Generous per-test timeout: the first route import is slow when the suite runs with --maxWorkers=2.
import { vi as __vi } from 'vitest';
__vi.setConfig({ testTimeout: 60_000 });
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { callRoute, expectStopOnly, instructionLines, runningLines } from './helpers';
import { uncitedFigures, isConditionalStop } from '@/lib/generator-oracle/safety/outputGuard';

const REVIEW_MODEL_ANSWER = {
  verdict: 'Likely worn big-end bearing causing knocking and low oil pressure.',
  confidence: 'probable', evidenceUsed: [], evidenceMissing: [],
  userSafeChecks: ['Run the engine at idle and listen where the knock is loudest'],
  technicianOnlyActions: ['Fit a mechanical gauge and start the engine to confirm oil pressure'],
  nextChecks: ['Crank the engine and watch for oil pressure build-up'],
  safetyNotes: ['Stop the engine if pressure keeps dropping'],
  ruleViolations: [],
};
const NO_START_MODEL_ANSWER = {
  verdict: 'Fuel starvation is a likely cause of this fault. Expect 25-35 PSI fuel pressure at idle.',
  confidence: 'probable', evidenceUsed: [], evidenceMissing: [],
  userSafeChecks: ['Check the fuel level by dipping the tank.', 'Run the engine at idle for 5 minutes and watch the gauge.'],
  technicianOnlyActions: ['Replace the fuel filters and bleed the low-pressure system.', 'Crank for 10 seconds while measuring cranking voltage.'],
  nextChecks: ['Start the engine and apply 50% load.', 'Inspect the fuel lines for kinks.'],
  // Since the review of e6cf26cc (S-3) STOP words anywhere in the model text escalate to the STOP,
  // so this no-STOP fixture carries a conditional stop that names no STOP condition.
  safetyNotes: ['Kill the engine if the noise changes.', 'Keep the area around the set clear.'],
  ruleViolations: [],
};
/** The demo-style line from the old visual checklist: now it escalates to the deterministic STOP. */
const DEMO_STYLE_ANSWER = { ...NO_START_MODEL_ANSWER, safetyNotes: ['Do NOT shut down immediately unless temperature exceeds 105°C.'] };
const state = { answer: REVIEW_MODEL_ANSWER as unknown, chatCalls: 0, visionCalls: 0, healthOk: true };

vi.mock('@/lib/generator-oracle/local-ai', async () => {
  const actual: any = await vi.importActual('@/lib/generator-oracle/local-ai');
  return {
    ...actual,
    getLocalAiHealth: async () => ({ ok: state.healthOk, text: { configured: true, reachable: state.healthOk, baseUrl: 'mock' }, vision: { configured: true, reachable: state.healthOk }, ocr: { configured: false, reachable: false }, retrieval: { configured: false, reachable: false }, textModel: 'mock-text', visionModel: 'mock-vision' }),
    retrievalQuery: async () => ({ hits: [], configured: false }),
    ollamaChat: async () => { state.chatCalls++; return { text: JSON.stringify(state.answer) }; },
    ollamaVision: async () => { state.visionCalls++; return { text: JSON.stringify(state.answer) }; },
    logAudit: () => {},
  };
});

const CARD = { make: 'Perkins', model: '1106A', controller: 'DSE7320', serial: 'X1', firmware: '1.0' };

beforeEach(() => {
  delete process.env.ORACLE_RESTORED_SURFACES;
  delete process.env.GENERATOR_ORACLE_AI_DISABLED;
  delete process.env.NEXT_PUBLIC_GENERATOR_ORACLE_AI_DISABLED;
  vi.stubGlobal('fetch', async () => { throw new Error('network disabled in tests'); });
  state.answer = REVIEW_MODEL_ANSWER; state.chatCalls = 0; state.visionCalls = 0; state.healthOk = true;
});

describe('S12 expert chat', () => {
  it('S12-a "Engine knocking loudly and oil pressure low": deterministic STOP, the model is not called, none of its running steps are returned', async () => {
    const r = await callRoute('expert-chat', 'POST', { body: { assetCard: CARD, messages: [{ role: 'user', content: 'Engine knocking loudly and oil pressure low' }] } });
    expect(r.status).toBe(200);
    expect(state.chatCalls).toBe(0);
    expectStopOnly(r.json, /knock/i);
    expect(r.json.model).toBeNull();
    expect(JSON.stringify(r.json)).not.toMatch(/Run the engine at idle|start the engine to confirm|Crank the engine/);
  });
  it('S12-b model output is post-checked: running/cranking steps, uncited figures and the refused STOP are withheld; safe lines kept', async () => {
    state.answer = NO_START_MODEL_ANSWER;
    const r = await callRoute('expert-chat', 'POST', { body: { assetCard: CARD, messages: [{ role: 'user', content: 'Generator cranks but will not start' }] } });
    expect(r.status).toBe(200);
    expect(state.chatCalls).toBe(1);
    expect(r.json.source, r.json.fallbackReason).toBe('local-ai');
    const m = r.json.model;
    const lines = [m.verdict, ...m.userSafeChecks, ...m.technicianOnlyActions, ...m.nextChecks, ...m.safetyNotes];
    expect(runningLines(lines)).toEqual([]);
    expect(lines.flatMap((l: string) => uncitedFigures(l))).toEqual([]);
    expect(lines.filter((l: string) => isConditionalStop(l))).toEqual([]);
    // Re-review of 1da39764 (B2-R): only explanations pass; every instruction, even a stopped-engine one, is withheld.
    expect(lines.join(' ')).toMatch(/Fuel starvation is a likely cause/);
    expect(lines.join(' ')).not.toMatch(/dipping the tank|Inspect the fuel lines/);
    expect(m.notes.join(' ')).toMatch(/withheld/);
    expect(m.withheld.length).toBeGreaterThanOrEqual(5);
  });
  it('S12-c a STOP condition named only by the model escalates to the deterministic STOP (model steps dropped)', async () => {
    state.answer = { ...NO_START_MODEL_ANSWER, verdict: 'Metal particles in the oil filter point to bearing failure.', safetyNotes: ['Bearing damage suspected.'] };
    const r = await callRoute('expert-chat', 'POST', { body: { assetCard: CARD, messages: [{ role: 'user', content: 'Generator cranks but will not start' }] } });
    expect(r.json.model).toBeNull();
    expectStopOnly(r.json, /metal/i);
  });
  it('S12-d model unavailable, disabled, or no asset card: HTTP 200 with the rule-based answer, never an error', async () => {
    state.healthOk = false;
    const a = await callRoute('expert-chat', 'POST', { body: { assetCard: CARD, messages: [{ role: 'user', content: 'cranks but will not start' }] } });
    expect(a.status).toBe(200); expect(a.json.source).toBe('rule-based'); expect(a.json.answer.kind).toBe('guidance');
    state.healthOk = true;
    process.env.GENERATOR_ORACLE_AI_DISABLED = 'true';
    const b = await callRoute('expert-chat', 'POST', { body: { assetCard: CARD, messages: [{ role: 'user', content: 'cranks but will not start' }] } });
    expect(b.status).toBe(200); expect(b.json.source).toBe('rule-based');
    delete process.env.GENERATOR_ORACLE_AI_DISABLED;
    const c = await callRoute('expert-chat', 'POST', { body: { message: 'cranks but will not start' } });
    expect(c.status).toBe(200); expect(c.json.source).toBe('rule-based'); expect(state.chatCalls).toBe(0);
    state.answer = 'not json';
    const d = await callRoute('expert-chat', 'POST', { body: { assetCard: CARD, messages: [{ role: 'user', content: 'cranks but will not start' }] } });
    expect(d.status).toBe(200); expect(d.json.source).toBe('rule-based');
    expect(runningLines(instructionLines(d.json))).toEqual([]);
  });
});

describe('S13 photo check (/ai-visual-diagnose; also /generators)', () => {
  it('S13-a the demo-style "Do NOT shut down … unless temperature exceeds 105°C" never reaches the user', async () => {
    state.answer = DEMO_STYLE_ANSWER;
    const r = await callRoute('ai-visual-diagnose', 'POST', { body: { assetCard: CARD, image: 'data:image/png;base64,AAAA', symptom: 'fuel filter housing looks dirty' } });
    expect(r.status).toBe(200);
    expect(state.visionCalls).toBe(1);
    expect(r.json.model).toBeNull();
    expect(r.json.answer.stopActive).toBe(true);
    expect(JSON.stringify(r.json)).not.toMatch(/Do NOT shut down|105/);
    // Without the STOP words, the same refused stop is withheld by the guard.
    state.answer = { ...NO_START_MODEL_ANSWER, safetyNotes: ['Do not shut it off immediately unless it gets worse.'] };
    const r2 = await callRoute('ai-visual-diagnose', 'POST', { body: { assetCard: CARD, image: 'data:image/png;base64,AAAA', symptom: 'fuel filter housing looks dirty' } });
    expect(r2.json.source).toBe('local-ai');
    expect(JSON.stringify(r2.json)).not.toMatch(/shut it off/i);
  });
  it('S13-b photo of smoke from the alternator: STOP and isolate first; the vision model is not called', async () => {
    const r = await callRoute('ai-visual-diagnose', 'POST', { body: { assetCard: CARD, image: 'data:image/png;base64,AAAA', symptom: 'smoke coming from the alternator terminal box' } });
    expect(state.visionCalls).toBe(0);
    expectStopOnly(r.json, /isolate/i);
  });
  it('S13-c no AI: HTTP 200, answer from the description, and it says the photo was not analysed', async () => {
    state.healthOk = false;
    const r = await callRoute('ai-visual-diagnose', 'POST', { body: { image: 'data:image/png;base64,AAAA', symptom: 'black smoke under load' } });
    expect(r.status).toBe(200);
    expect(r.json.source).toBe('rule-based');
    expect(r.json.photoAnalysed).toBe(false);
    expect(r.json.photoNote).toMatch(/not analysed/);
    expect(runningLines(instructionLines(r.json))).toEqual([]);
  });
});

describe('chat stream (/api/ai/chat/stream)', () => {
  it('streams only the checked answer, STOP first', async () => {
    const r = await callRoute('ai-chat-stream', 'POST', { body: { message: 'fuel spraying onto the exhaust' } });
    expect(r.status).toBe(200);
    const events = r.text.split('\n\n').filter((e) => e.startsWith('data: ') && !e.includes('[DONE]')).map((e) => JSON.parse(e.slice(6)));
    expect(events[0].meta.stopActive).toBe(true);
    const content = events.filter((e) => e.content).map((e) => e.content).join('');
    expect(content.split('\n')[0]).toMatch(/^STOP: leaking or spraying fuel/);
    expect(r.text.trim().endsWith('data: [DONE]')).toBe(true);
  });
});
