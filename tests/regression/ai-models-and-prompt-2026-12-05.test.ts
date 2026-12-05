/**
 * 2026-12-05 (after r5): retired AI models and the Oracle prompt/filter mismatch.
 *  - Gemini: gemini-2.0-flash was shut down on 2026-06-01, so photo analysis (Groq has no vision
 *    model) failed. Default is now gemini-3.6-flash, Google's listed replacement.
 *  - Groq: llama-3.1-8b-instant was shut down on 2026-08-16 (building floor-plan parser).
 *    Replacement openai/gpt-oss-20b.
 *  - Oracle expert chat: on production the model answered but every sentence failed the safety
 *    allow-list, because the prompt asked for checks/actions (instructions). Prompt rule 12 now asks
 *    for the explanatory sentences the allow-list shows. The allow-list itself is unchanged.
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { getGeminiEnv, DEFAULT_TEXT_MODEL, DEFAULT_VISION_MODEL } from '@/lib/generator-oracle/local-ai/geminiClient';
import { buildExpertChatPrompt } from '@/lib/generator-oracle/local-ai/prompts';
import { checkModelLine } from '@/lib/generator-oracle/safety/outputGuard';
import { guardModelOutput } from '@/lib/generator-oracle/safety/generative';

const read = (p: string) => readFileSync(path.join(process.cwd(), p), 'utf8');

afterEach(() => { vi.unstubAllEnvs(); });

describe('retired AI model ids are gone', () => {
  it('Gemini defaults to gemini-3.6-flash for text and photos', () => {
    vi.stubEnv('GEMINI_TEXT_MODEL', '');
    vi.stubEnv('GEMINI_VISION_MODEL', '');
    expect(DEFAULT_TEXT_MODEL).toBe('gemini-3.6-flash');
    expect(DEFAULT_VISION_MODEL).toBe('gemini-3.6-flash');
    const env = getGeminiEnv();
    expect(env.textModel).toBe('gemini-3.6-flash');
    expect(env.visionModel).toBe('gemini-3.6-flash');
    expect(env.maxOutputTokens).toBeGreaterThanOrEqual(8192);
  });

  it('no source file still names a shut-down model', () => {
    const files = [
      'lib/generator-oracle/local-ai/geminiClient.ts',
      'lib/building/building/floorPlanGenerator.ts',
      'components/generator-oracle/AIVisualDiagnostic.tsx',
    ];
    for (const f of files) {
      const src = read(f);
      expect(src, f).not.toMatch(/['"`]gemini-2\.0-flash/);
      expect(src, f).not.toMatch(/model:\s*['"`]llama-3\.1-8b-instant/);
    }
  });

  it('the floor-plan parser uses openai/gpt-oss-20b in JSON mode with room for reasoning', () => {
    const src = read('lib/building/building/floorPlanGenerator.ts');
    expect(src).toMatch(/model: 'openai\/gpt-oss-20b'/);
    expect(src).toMatch(/reasoning_effort: 'low'/);
    expect(src).toMatch(/response_format: \{ type: 'json_object' \}/);
    expect(src).toMatch(/max_tokens: 1500/);
  });
});

describe('Oracle expert-chat prompt matches the safety allow-list', () => {
  const card = { make: 'Perkins', model: '1104D', controller: 'DSE7320', serial: 'X1', firmware: '1.0' } as never;
  const { system } = buildExpertChatPrompt({ card, question: 'Why does it produce black smoke?', citations: [] });

  it('asks for explanations only and leaves the check buckets empty', () => {
    expect(system).toMatch(/12\. EXPLANATIONS ONLY/);
    expect(system).toMatch(/leave userSafeChecks and technicianOnlyActions as empty arrays/);
    expect(system).toMatch(/contain no digit and no number word/);
  });

  it('the prompt keeps every earlier hard rule (STOP first, no running steps, no figures)', () => {
    expect(system).toMatch(/SAFETY FIRST/);
    expect(system).toMatch(/NEVER suggest starting, running, cranking/);
    expect(system).toMatch(/NEVER give a numeric limit/);
    expect(system).toMatch(/NEVER make a stop conditional/);
  });

  it('every example sentence in the prompt passes the unchanged allow-list', () => {
    const examples = [...system.matchAll(/"([A-Z][^"]+\.)"/g)].map((m) => m[1]);
    expect(examples.length).toBeGreaterThanOrEqual(2);
    for (const s of examples) expect(checkModelLine(s, { userText: ['Why does it produce black smoke?'] }).ok, s).toBe(true);
  });

  it('a reply written to rule 12 is shown; the same content as instructions is withheld', () => {
    const user = ['Why does it produce black smoke?'];
    const explained = guardModelOutput({
      verdict: 'Black smoke can mean excess fuel.',
      confidence: 'generic', evidenceUsed: [], userSafeChecks: [], technicianOnlyActions: [],
      nextChecks: ['A dirty air filter can cause black smoke.', 'A faulty injector can cause black smoke.'],
      safetyNotes: [], evidenceMissing: [],
    } as never, user);
    expect(explained.result).not.toBeNull();
    expect(explained.result!.nextChecks.length).toBeGreaterThan(0);

    const instructed = guardModelOutput({
      verdict: 'Check the air filter and replace it if dirty.',
      confidence: 'generic', evidenceUsed: [], userSafeChecks: ['Inspect the injectors.'], technicianOnlyActions: ['Test the fuel pump at 200 bar.'],
      nextChecks: [], safetyNotes: [], evidenceMissing: [],
    } as never, user);
    expect(instructed.result).toBeNull();
  });
});
