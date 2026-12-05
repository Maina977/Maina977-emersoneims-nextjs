import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

/*
 * 2026-12-05: production's Oracle expert chat answered "Groq responded 404 — the model
 * `llama-3.3-70b-versatile` does not exist", so every chat fell back to the rule engine.
 * Groq retired that model on 2026-08-16 (replacement: openai/gpt-oss-120b), and retired
 * its only vision model, meta-llama/llama-4-scout-17b-16e-instruct, on 2026-07-17.
 */
describe('Groq client uses current model ids', () => {
  const saved = { ...process.env };
  beforeEach(() => {
    vi.resetModules();
    process.env.GROQ_API_KEY = 'test-key';
    delete process.env.GROQ_TEXT_MODEL;
    delete process.env.GROQ_VISION_MODEL;
    delete process.env.LOCAL_AI_BASE_URL;
  });
  afterEach(() => {
    process.env = { ...saved };
    vi.unstubAllGlobals();
  });

  it('defaults to openai/gpt-oss-120b with low reasoning effort, never a retired id', async () => {
    const calls: any[] = [];
    vi.stubGlobal('fetch', vi.fn(async (_url: string, init: any) => {
      calls.push(JSON.parse(init.body));
      return new Response(JSON.stringify({ choices: [{ message: { content: 'ok' } }] }), { status: 200 });
    }));
    const { groqChat, DEFAULT_TEXT_MODEL } = await import('@/lib/generator-oracle/local-ai/groqClient');
    expect(DEFAULT_TEXT_MODEL).toBe('openai/gpt-oss-120b');
    const r = await groqChat({ messages: [{ role: 'user', content: 'Generator will not start' }] });
    expect(r.text).toBe('ok');
    expect(calls[0].model).toBe('openai/gpt-oss-120b');
    expect(calls[0].reasoning_effort).toBe('low');
    expect(JSON.stringify(calls)).not.toMatch(/llama-3\.3-70b-versatile|llama-4-scout/);
  });

  it('has no default vision model, and image calls fail as unavailable instead of hitting a dead id', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    const { groqVision, groqChat, GroqUnavailableError, DEFAULT_VISION_MODEL } = await import('@/lib/generator-oracle/local-ai/groqClient');
    expect(DEFAULT_VISION_MODEL).toBe('');
    await expect(groqVision({ prompt: 'x', imagesBase64: ['aGk='] })).rejects.toBeInstanceOf(GroqUnavailableError);
    await expect(groqChat({ messages: [{ role: 'user', content: 'x', images: ['aGk='] }] })).rejects.toBeInstanceOf(GroqUnavailableError);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('an explicit GROQ_VISION_MODEL is still honoured', async () => {
    process.env.GROQ_VISION_MODEL = 'some/vision-model';
    const calls: any[] = [];
    vi.stubGlobal('fetch', vi.fn(async (_u: string, init: any) => {
      calls.push(JSON.parse(init.body));
      return new Response(JSON.stringify({ choices: [{ message: { content: 'seen' } }] }), { status: 200 });
    }));
    const { groqVision } = await import('@/lib/generator-oracle/local-ai/groqClient');
    await groqVision({ prompt: 'x', imagesBase64: ['aGk='] });
    expect(calls[0].model).toBe('some/vision-model');
  });
});
