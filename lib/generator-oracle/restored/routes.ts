/**
 * Generator Oracle: the corrected implementations of the routes withdrawn on 2026-11-25
 * (re-enable 2026-11-29). Served only when ORACLE_RESTORED_SURFACES=on
 * (lib/generator-oracle/safety/withdrawal.ts); otherwise every route keeps answering 503.
 *
 * Every answer comes from the guided engine through safeAnswer / lookupCited /
 * generativeAnswer: STOP first, nothing after a STOP, no running/cranking/live-circuit
 * step, no figure without a cited source, unknown codes said plainly.
 *
 * Request bodies may carry `latchedStops`: STOP messages latched in this browser by
 * Guided Diagnosis or another Oracle screen. They only ever ADD a STOP here.
 */
import { safeAnswer, answerToText, type SafeStop, type ReadingValue, type LimitValue } from '@/lib/generator-oracle/safety/safeAnswer';
import { lookupCited, searchCited, J1939_SOURCES, CITED_COUNTS } from '@/lib/generator-oracle/safety/citedCodes';
import { generativeAnswer } from '@/lib/generator-oracle/safety/generative';
import { isAIDisabledServer } from '@/lib/generator-oracle/aiFlags';

type Handler = (req: Request) => Promise<Response>;
export type RouteImpl = Partial<Record<'GET' | 'POST', Handler>>;

const HEADERS = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: HEADERS });
const bad = (error: string, message: string, status = 400) => json({ ok: false, error, message }, status);
const s = (v: unknown, max = 500) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

async function body(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const text = await req.text();
    if (text.length > 12_000_000) return null;
    const b = JSON.parse(text || '{}');
    return b && typeof b === 'object' && !Array.isArray(b) ? (b as Record<string, unknown>) : null;
  } catch { return null; }
}

/** STOPs latched in the browser: strings or { message, from, label }. Never more than 30, each at most 600 characters. */
export function latchedFrom(v: unknown): SafeStop[] {
  if (!Array.isArray(v)) return [];
  const out: SafeStop[] = [];
  for (const x of v.slice(0, 30)) {
    if (typeof x === 'string' && x.trim()) out.push({ message: x.trim().slice(0, 600), from: 'Latched in this browser' });
    else if (x && typeof x === 'object' && typeof (x as SafeStop).message === 'string' && (x as SafeStop).message.trim()) {
      const y = x as SafeStop;
      out.push({ message: y.message.trim().slice(0, 600), from: s(y.from, 120) || 'Latched in this browser', ...(typeof y.label === 'string' && y.label ? { label: y.label.slice(0, 300) } : {}) });
    }
  }
  return out;
}

const truthy = (v: unknown) => v === true || v === 'true' || v === '1' || v === 'yes';

// ── /api/generator-oracle/diagnose ───────────────────────────────────────────
function diagnoseFrom(texts: string[], code: string, shutdown: boolean, latched: SafeStop[]) {
  const codeResult = code ? lookupCited(code, { shutdown, extraStops: latched }) : null;
  const codeStops = codeResult ? codeResult.answer.stops : [];
  const answer = safeAnswer({ text: texts, familyHint: codeResult?.codes[0]?.familyHint ?? null, extraStops: [...latched, ...codeStops], ...(shutdown ? { safetyScreen: { alarm: 'shutdown' } } : {}) });
  return json({ ok: true, source: 'rule-based', stopActive: answer.stopActive, answer, code: codeResult ? { found: codeResult.found, codes: codeResult.codes, message: codeResult.message } : null });
}
const diagnose: RouteImpl = {
  async POST(req) {
    const b = await body(req);
    if (!b) return bad('invalid_json', 'The request body must be a JSON object.');
    const symptoms = (typeof b.symptoms === 'string' ? [b.symptoms] : Array.isArray(b.symptoms) ? b.symptoms : []).map((x) => s(x, 300)).filter(Boolean).slice(0, 20);
    const alarm = s(b.alarmText);
    const code = s(b.faultCode ?? b.code, 64);
    if (!symptoms.length && !alarm && !code) return bad('missing_symptoms_alarm_text_or_code', 'Describe the symptoms, give the alarm text, or give the fault code.');
    return diagnoseFrom([...symptoms, alarm], code, truthy(b.shutdown), latchedFrom(b.latchedStops));
  },
  async GET(req) {
    const sp = new URL(req.url).searchParams;
    const q = s(sp.get('q'));
    const code = s(sp.get('code') ?? sp.get('faultCode'), 64);
    if (!q && !code) return bad('missing_q_or_code', 'Give ?q=<symptoms> or ?code=<fault code>.');
    return diagnoseFrom(q ? q.split(',').map((x) => x.trim()).filter(Boolean).slice(0, 20) : [], code, truthy(sp.get('shutdown')), []);
  },
};

// ── /api/generator-oracle/fault-code ─────────────────────────────────────────
const lookupResponse = (code: string, shutdown: boolean, latched: SafeStop[]) => {
  const r = lookupCited(code, { shutdown, extraStops: latched });
  return json({ ok: true, source: 'cited reference data', ...r, about: { counts: CITED_COUNTS, sources: J1939_SOURCES.map((x) => ({ title: x.title, publisher: x.publisher, url: x.url, date: x.documentDate })) } });
};
const faultCode: RouteImpl = {
  async GET(req) {
    const sp = new URL(req.url).searchParams;
    const code = s(sp.get('code'), 120);
    if (!code) return bad('missing_code', 'Give ?code=<fault code or alarm text>.');
    return lookupResponse(code, truthy(sp.get('shutdown')), []);
  },
  async POST(req) {
    const b = await body(req);
    if (!b) return bad('invalid_json', 'The request body must be a JSON object.');
    const code = s(b.code ?? b.faultCode, 120);
    if (!code) return bad('missing_code', 'Give the fault code or alarm text.');
    return lookupResponse(code, truthy(b.shutdown), latchedFrom(b.latchedStops));
  },
};

// ── /api/generator-oracle/search ─────────────────────────────────────────────
const searchRes = (q: string, n: number) => json({ ok: true, source: 'cited reference data', ...searchCited(q, n) });
const clampN = (v: unknown) => { const n = Number(v); return Number.isFinite(n) ? Math.max(1, Math.min(50, Math.floor(n))) : 20; };
const search: RouteImpl = {
  async GET(req) { const sp = new URL(req.url).searchParams; return searchRes(s(sp.get('q'), 120), clampN(sp.get('pageSize'))); },
  async POST(req) { const b = await body(req); if (!b) return bad('invalid_json', 'The request body must be a JSON object.'); return searchRes(s(b.query ?? b.q, 120), clampN(b.pageSize)); },
};

// ── /api/generator-oracle/ai-diagnose (readings) ─────────────────────────────
const aiDiagnose: RouteImpl = {
  async POST(req) {
    const b = await body(req);
    if (!b) return bad('invalid_json', 'The request body must be a JSON object.');
    const readings = b.readings && typeof b.readings === 'object' && !Array.isArray(b.readings) ? (b.readings as Record<string, ReadingValue>) : null;
    if (!readings || !Object.keys(readings).length) return bad('missing_readings', 'Give at least one reading.');
    const limits = b.limits && typeof b.limits === 'object' && !Array.isArray(b.limits) ? (b.limits as Record<string, LimitValue>) : {};
    const screen = b.safetyScreen && typeof b.safetyScreen === 'object' && !Array.isArray(b.safetyScreen) ? (b.safetyScreen as Record<string, string>) : {};
    const answer = safeAnswer({ readings, limits, safetyScreen: screen, text: [s(b.notes, 2000)], extraStops: latchedFrom(b.latchedStops) });
    return json({ ok: true, source: 'rule-based', stopActive: answer.stopActive, answer });
  },
  async GET() {
    return json({ ok: true, service: 'Generator Oracle readings check (guided engine)', source: 'rule-based', aiUsed: false, note: 'Readings are compared only with the OEM limits you enter, with their classification and source. Nothing is judged against built-in figures.' });
  },
};

// ── /api/generator-oracle/expert-chat ────────────────────────────────────────
const expertChat: RouteImpl = {
  async POST(req) {
    const b = await body(req);
    if (!b) return bad('invalid_json', 'The request body must be a JSON object.');
    const msgs = (Array.isArray(b.messages) ? b.messages : []).filter((m): m is { role: 'user' | 'assistant'; content: string } => !!m && typeof (m as { content?: unknown }).content === 'string' && ['user', 'assistant'].includes((m as { role?: string }).role ?? '')).slice(-20);
    const last = [...msgs].reverse().find((m) => m.role === 'user');
    const message = last?.content ?? s(b.message, 4000);
    if (!message.trim()) return bad('missing_message', 'Send the question as messages[] (role "user") or message.');
    const history = msgs.slice(0, msgs.lastIndexOf(last!)).map((m) => ({ role: m.role, content: m.content }));
    const g = await generativeAnswer({ surface: 'expert_chat', text: [message.slice(0, 4000)], history, assetCard: b.assetCard, faultCode: s(b.faultCode, 64) || null, extraStops: latchedFrom(b.latchedStops) });
    return json({ ok: true, ...g, stopActive: g.answer.stopActive });
  },
  async GET() {
    return json({ ok: true, service: 'Generator Oracle expert chat (guarded)', aiDisabledByFlag: isAIDisabledServer(), fallback: 'rule-based guided engine' });
  },
};

// ── /api/generator-oracle/ai-visual-diagnose ─────────────────────────────────
const MAX_IMAGE = 10_000_000;
const visual: RouteImpl = {
  async POST(req) {
    const b = await body(req);
    if (!b) return bad('invalid_json', 'The request body must be a JSON object (photos larger than about 7 MB are refused).');
    const raw = typeof b.image === 'string' ? b.image : Array.isArray(b.images) && typeof b.images[0] === 'string' ? (b.images[0] as string) : '';
    if (raw.length > MAX_IMAGE) return bad('image_too_large', 'The photo is too large; send one under about 7 MB.', 413);
    const image = raw ? raw.replace(/^data:image\/[\w+.-]+;base64,/, '') : null;
    const description = s(b.symptom ?? b.description, 4000);
    if (!image && !description) return bad('missing_photo_or_description', 'Send a photo, a description of what you see, or both.');
    const g = await generativeAnswer({ surface: 'visual_diagnose', text: [description], assetCard: b.assetCard, imageBase64: image, extraStops: latchedFrom(b.latchedStops) });
    const photoNote = image && g.source === 'rule-based' ? 'The photo itself was not analysed: the answer is from the description and the safety checks only.' : null;
    return json({ ok: true, ...g, stopActive: g.answer.stopActive, photoAnalysed: !!image && g.source === 'local-ai', ...(photoNote ? { photoNote } : {}) });
  },
  async GET() {
    return json({ ok: true, service: 'Generator Oracle photo check (guarded)', aiDisabledByFlag: isAIDisabledServer(), fallback: 'rule-based guided engine from the description' });
  },
};

// ── /api/ai/chat and /api/ai/chat/stream ─────────────────────────────────────
function chatAnswer(message: string, latched: SafeStop[]) {
  const code = lookupCited(message, { extraStops: latched });
  const words = safeAnswer({ text: [message], familyHint: code.codes[0]?.familyHint ?? null, extraStops: [...latched, ...code.answer.stops] });
  const codeLike = /\b(spn|fmi|pid|sid|mid)\b/i.test(message) || (message.trim().length <= 40 && /\b[a-z]{0,5}[-\s]?\d{2,6}\b/i.test(message));
  const head = code.found ? code.codes.map((c) => `${c.code}: ${c.title}. ${c.meaning}`).join('\n') : codeLike ? code.message : '';
  // The code's meaning is identification, not a step, so it is given after the STOP too.
  const text = [answerToText(words), ...(head ? ['', code.found ? `What the code means: ${head}` : head] : [])].join('\n');
  return { text, words, code };
}
const chat: RouteImpl = {
  async POST(req) {
    const b = await body(req);
    if (!b) return json({ error: 'Request body must be JSON' }, 400);
    const message = typeof b.message === 'string' ? b.message : '';
    if (!message.trim()) return json({ error: 'Missing or invalid message' }, 400);
    if (message.length > 500) return json({ error: 'Message too long (500 characters at most)' }, 400);
    const { text, words, code } = chatAnswer(message, latchedFrom(b.latchedStops));
    return json({ response: text, stopActive: words.stopActive, answer: words, found: code.found, codes: code.codes, source: 'Generator Oracle guided engine and cited reference data (rule-based)' });
  },
};
const chatStream: RouteImpl = {
  async POST(req) {
    const b = await body(req);
    if (!b) return json({ error: 'Request body must be JSON' }, 400);
    const message = typeof b.message === 'string' ? b.message : '';
    if (!message.trim()) return json({ error: 'Missing or invalid message' }, 400);
    if (message.length > 2000) return json({ error: 'Message too long (2000 characters at most)' }, 400);
    // The whole answer is built and checked first; only the checked text is streamed (STOP first).
    const g = await generativeAnswer({ surface: 'expert_chat', text: [message], assetCard: b.assetCard, extraStops: latchedFrom(b.latchedStops) });
    const enc = new TextEncoder();
    const chunks = g.text.split(/(?<=\n)/);
    const stream = new ReadableStream({
      start(c) {
        c.enqueue(enc.encode(`data: ${JSON.stringify({ meta: { source: g.source, stopActive: g.answer.stopActive } })}\n\n`));
        for (const ch of chunks) c.enqueue(enc.encode(`data: ${JSON.stringify({ content: ch })}\n\n`));
        c.enqueue(enc.encode('data: [DONE]\n\n'));
        c.close();
      },
    });
    return new Response(stream, { headers: { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-store', connection: 'keep-alive' } });
  },
};

// ── /api/ai/diagnose (legacy path: lookup | search | analyze) ────────────────
type Mode = 'lookup' | 'search' | 'analyze';
function aiRun(query: string, mode: Mode) {
  if (mode === 'search') { const r = searchCited(query, 20); return { found: r.total > 0, results: r.results, summary: r.message || `${r.total} cited entr${r.total === 1 ? 'y' : 'ies'} match "${query}".` }; }
  if (mode === 'lookup') { const r = lookupCited(query); return { found: r.found, results: r.codes, safety: r.answer.stops.map((x) => x.message), stopActive: r.answer.stopActive, answer: r.answer, summary: r.found ? r.codes.map((c) => `${c.title}. ${c.meaning}`).join(' ') : r.message }; }
  const a = safeAnswer({ text: [query] });
  return { found: a.kind !== 'none', results: [], safety: a.stops.map((x) => x.message), stopActive: a.stopActive, answer: a, summary: answerToText(a) };
}
const aiDiagnoseLegacy: RouteImpl = {
  async POST(req) {
    const b = await body(req);
    if (!b) return json({ error: 'Request body must be a JSON object' }, 400);
    const query = typeof b.query === 'string' ? b.query.trim() : '';
    const mode = (b.mode ?? 'analyze') as Mode;
    if (!query || query.length > 300) return json({ error: 'Missing or invalid query' }, 400);
    if (!['lookup', 'search', 'analyze'].includes(mode)) return json({ error: 'mode must be lookup, search or analyze' }, 400);
    return json({ success: true, mode, query, source: 'Generator Oracle guided engine and cited reference data (rule-based)', ...aiRun(query, mode) });
  },
  async GET(req) {
    const p = new URL(req.url).searchParams;
    const code = p.get('code'), search = p.get('search'), query = p.get('query');
    if ([code, search, query].some((v) => v != null && v.length > 300)) return json({ error: 'Query too long (300 characters at most)' }, 400);
    if (code) return json({ success: true, mode: 'lookup', query: code, ...aiRun(code, 'lookup') });
    if (search) return json({ success: true, mode: 'search', query: search, ...aiRun(search, 'search') });
    if (query) return json({ success: true, mode: 'analyze', query, ...aiRun(query, 'analyze') });
    return json({ success: false, error: 'Missing required parameter: code, search or query' }, 400);
  },
};

export const RESTORED_ROUTES = {
  diagnose, 'fault-code': faultCode, search, 'ai-diagnose': aiDiagnose, 'expert-chat': expertChat,
  'ai-visual-diagnose': visual, 'ai-chat': chat, 'ai-chat-stream': chatStream, 'ai-diagnose-legacy': aiDiagnoseLegacy,
} as const;
export type RestoredRouteName = keyof typeof RESTORED_ROUTES;
