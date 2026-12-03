/**
 * Generator Oracle: guarded generative answers (expert chat, chat stream, photo analysis), 2026-11-29.
 *
 * Order, always (review 2026-11-25, S12/S13 and section 5 step 5):
 *   1. Deterministic pre-check (safeAnswer): STOP words in the message or photo
 *      description, latched STOPs from the browser. A STOP → the STOP answer is
 *      returned and the model is NOT called.
 *   2. The model is used only when it is configured (the existing LOCAL_AI_BASE_URL /
 *      GROQ_API_KEY / GEMINI_API_KEY settings; nothing new), not disabled by the
 *      GENERATOR_ORACLE_AI_DISABLED flags, and an asset card is given. Otherwise,
 *      and on any model error or invalid output, the deterministic answer is
 *      returned (HTTP 200, source "rule-based"), never an error.
 *   3. Post-check (outputGuard): a STOP condition in the model's verdict or safety
 *      notes → the deterministic STOP answer replaces the model output. Every other
 *      line that is a running/cranking/live-circuit step, an uncited figure or a
 *      conditional stop is withheld, with a note saying why.
 */
import { isAIDisabledServer } from '@/lib/generator-oracle/aiFlags';
import {
  AssetCardSchema, DiagnosisOutputSchema, type AssetCard, type DiagnosisOutput,
  runAllPreflightRules, summarizeViolations, labelConfidence, hitsToCitations, retrievalQuery,
  ollamaChat, ollamaVision, buildExpertChatPrompt, buildVisualDiagnosisPrompt,
  sanitizeModelOutput, extractJsonObject, logAudit, getLocalAiHealth,
} from '@/lib/generator-oracle/local-ai';
import { safeAnswer, answerToText, type SafeAnswer, type SafeStop } from './safeAnswer';
import { detectStops } from './stopTriggers';
import { guardLines, isConditionalStop, numbersIn, withoutProhibitions, withheldNotes, type WithheldWhy } from './outputGuard';

export type GenerativeSurface = 'expert_chat' | 'visual_diagnose';

export interface GuardedModelResult {
  verdict: string;
  userSafeChecks: string[];
  technicianOnlyActions: string[];
  nextChecks: string[];
  safetyNotes: string[];
  evidenceMissing: string[];
  confidence: DiagnosisOutput['confidence'];
  /** Why lines were withheld. The withheld text itself is never sent to the user. */
  withheld: Array<{ why: WithheldWhy }>;
  notes: string[];
  textModel?: string;
}

export interface GenerativeAnswer {
  source: 'rule-based' | 'local-ai';
  /** Why the model was not used (when source is rule-based). */
  fallbackReason: string | null;
  /** The deterministic answer: STOP first; always present. */
  answer: SafeAnswer;
  /** Guarded model output, only when the model was used and no STOP applies. */
  model: GuardedModelResult | null;
  /** Plain text, STOP first. */
  text: string;
}

export interface GenerativeInput {
  surface: GenerativeSurface;
  /** The user's words (last message, photo description). */
  text: string[];
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
  assetCard?: unknown;
  /** Raw base64 image (no data: prefix) for photo analysis. */
  imageBase64?: string | null;
  faultCode?: string | null;
  extraStops?: SafeStop[];
}

const VERDICT_WITHHELD = 'The model’s summary was withheld by the safety check; see the checks and notes below.';

function rb(answer: SafeAnswer, reason: string): GenerativeAnswer {
  return { source: 'rule-based', fallbackReason: reason, answer, model: null, text: answerToText(answer) };
}

/** Guards one model output against the rules above. Exported for tests. */
export function guardModelOutput(out: DiagnosisOutput, userText: string[]): { stop: SafeAnswer | null; result: GuardedModelResult } {
  // A STOP the model itself recognised (verdict or safety notes) is raised deterministically.
  // Conditional or refused stops ("do not shut down unless …") are withheld below, not read as the model naming a STOP.
  const stated = [out.verdict, ...(out.safetyNotes ?? [])].flatMap((t) => String(t ?? '').split(/(?<=[.!?;])\s+/)).filter((t) => t && !isConditionalStop(t));
  // A precaution ("no flames near fuel") names a hazard, not an observed STOP condition: prohibitions are not read.
  const raised = detectStops(...stated.map(withoutProhibitions));
  const ctx = { allowedNumbers: numbersIn(...userText) };
  const g = (x: unknown) => guardLines(x, ctx);
  const verdict = g([out.verdict]);
  const parts = { u: g(out.userSafeChecks), t: g(out.technicianOnlyActions), n: g(out.nextChecks), s: g(out.safetyNotes), e: g(out.evidenceMissing) };
  const withheld = [...verdict.withheld, ...parts.u.withheld, ...parts.t.withheld, ...parts.n.withheld, ...parts.s.withheld, ...parts.e.withheld];
  const result: GuardedModelResult = {
    verdict: verdict.kept[0] ?? VERDICT_WITHHELD,
    userSafeChecks: parts.u.kept, technicianOnlyActions: parts.t.kept, nextChecks: parts.n.kept, safetyNotes: parts.s.kept, evidenceMissing: parts.e.kept,
    confidence: out.confidence, withheld: withheld.map((w) => ({ why: w.why })), notes: withheldNotes(withheld),
  };
  if (raised.messages.length) {
    const stop = safeAnswer({ text: [...userText, ...stated.map(withoutProhibitions)] });
    if (stop.stopActive) return { stop, result };
  }
  return { stop: null, result };
}

export async function generativeAnswer(input: GenerativeInput): Promise<GenerativeAnswer> {
  const text = input.text.filter((t) => typeof t === 'string' && t.trim()).map((t) => t.slice(0, 4000));
  const pre = safeAnswer({ text, extraStops: input.extraStops });
  if (pre.stopActive) {
    logAudit({ surface: input.surface, outcome: 'rule_block', assetCardPresent: !!input.assetCard, detail: 'deterministic STOP pre-check: model not called' });
    return rb(pre, 'A STOP applies, so the AI model was not used.');
  }
  if (isAIDisabledServer()) return rb(pre, 'The AI model is switched off on this deployment.');
  const card = AssetCardSchema.safeParse(input.assetCard);
  if (!card.success) return rb(pre, 'No complete asset card (make, model, controller, serial, firmware), so the AI model was not used.');
  const asset: AssetCard = card.data;
  const preflight = runAllPreflightRules({ card: asset, faultCode: input.faultCode ?? null, freeText: text.join('\n'), backupConfirmed: false });
  if (!preflight.ok) return rb(pre, `The request was refused by the rule engine: ${summarizeViolations(preflight.violations).join(' | ')}`);

  let health;
  try { health = await getLocalAiHealth(); } catch { return rb(pre, 'The AI service could not be reached.'); }
  if (!health.ok) return rb(pre, 'No AI model is configured or reachable on this deployment.');
  if (input.imageBase64 && !health.vision.reachable) return rb(pre, 'No AI vision model is reachable, so the photo was not analysed.');

  let modelText: string;
  try {
    const retrieval = await retrievalQuery({ text: [`${asset.make} ${asset.model} ${asset.controller}`, ...text].join('\n'), k: 5, filter: { controller: asset.controller, make: asset.make } }).catch(() => ({ hits: [], configured: false }));
    const citations = hitsToCitations(retrieval.hits);
    if (input.surface === 'visual_diagnose' && input.imageBase64) {
      const { system, user } = buildVisualDiagnosisPrompt({ card: asset, ocrText: '', citations, symptom: text.join('\n') || undefined });
      modelText = sanitizeModelOutput((await ollamaVision({ prompt: `${system}\n\n${user}`, imagesBase64: [input.imageBase64], format: 'json' })).text);
    } else {
      const { system, userMessages } = buildExpertChatPrompt({ card: asset, question: text.join('\n'), citations, history: (input.history ?? []).slice(-10).map((m) => ({ role: m.role, content: m.content.slice(0, 2000) })) });
      modelText = sanitizeModelOutput((await ollamaChat({ messages: [{ role: 'system', content: system }, ...userMessages], format: 'json' })).text);
    }
    const parsed = DiagnosisOutputSchema.safeParse(extractJsonObject(modelText));
    if (!parsed.success) return rb(pre, 'The AI model returned an answer in the wrong format, so it was not used.');
    const { stop, result } = guardModelOutput(parsed.data, text);
    if (stop) {
      logAudit({ surface: input.surface, outcome: 'rule_block', assetCardPresent: true, controller: asset.controller, make: asset.make, model: asset.model, detail: 'post-check: model output named a STOP condition' });
      return rb(stop, 'The AI answer described a STOP condition, so the STOP is shown and the AI steps are not.');
    }
    result.confidence = labelConfidence({ citations, ruleViolations: preflight.violations });
    result.textModel = health.textModel;
    logAudit({ surface: input.surface, outcome: 'ok', assetCardPresent: true, controller: asset.controller, make: asset.make, model: asset.model, detail: `guarded: ${result.withheld.length} line(s) withheld` });
    const lines = [answerToText(pre), '', 'AI notes (checked: running steps and uncited figures removed):', result.verdict, ...result.safetyNotes.map((s) => `- ${s}`), ...result.userSafeChecks.map((s) => `- ${s}`), ...result.technicianOnlyActions.map((s) => `- ${s}`), ...result.nextChecks.map((s) => `- ${s}`), ...result.notes];
    return { source: 'local-ai', fallbackReason: null, answer: pre, model: result, text: lines.join('\n') };
  } catch (e) {
    return rb(pre, `The AI model call failed (${e instanceof Error ? e.message.slice(0, 120) : 'unknown error'}), so the rule-based answer is shown.`);
  }
}
