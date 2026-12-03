/**
 * Generator Oracle: the one deterministic answer behind every re-enabled surface (2026-11-29).
 *
 * Symptom text, chat messages, photo descriptions, fault meanings and readings all go
 * through the verified guided-diagnostics engine (lib/generator-oracle/diagnostics):
 *   1. STOP pre-check: the words (stopTriggers.ts), the safety-screen answers, the
 *      readings against the OEM limits the user entered (exact-threshold rule, refused
 *      values, units), and STOPs latched in the browser by Guided Diagnosis or another
 *      surface. Any STOP → the answer is the STOP text first, then "consult the OEM
 *      manual and a qualified technician", and NOTHING else to do (review section 5,
 *      step 5): no checks, no causes, no running, cranking or live-circuit step.
 *   2. Otherwise the family's checks that are done with the set stopped and isolated.
 *      Running checks are never given here: these screens do not ask the safety screen,
 *      so they point to Guided Diagnosis for them.
 *   3. Every line is checked again by outputGuard.ts (invariant).
 * No number is invented: limits come only from the user (with classification and
 * source), and an absent limit is "per OEM manual — NOT VERIFIED".
 */
import { FAMILIES, familyFor } from '@/lib/generator-oracle/diagnostics/families';
import { diagnose, evaluate, DIAGNOSTIC_ENGINE_VERSION, isUnverifiedReference, UNVERIFIED_CAUSE_LABEL, classKey, sourceKey, tolKey } from '@/lib/generator-oracle/diagnostics/engine';
import { SCREEN_BUCKET, SCREEN_PREFIX, SCREEN_QUESTIONS, SCREEN_RULES } from '@/lib/generator-oracle/diagnostics/safetyScreen';
import { answersFromRaw, mergedRaw, type RawAnswers } from '@/lib/generator-oracle/diagnostics/session';
import { convertUnits, unitKey, UNIT_OPTIONS } from '@/lib/generator-oracle/diagnostics/units';
import { refusedProtectiveStops } from '@/lib/generator-oracle/diagnostics/refusedProtective';
import type { Answers, FaultFamily } from '@/lib/generator-oracle/diagnostics/types';
import { detectStops, isEducationalQuestion, STOP_CHECKLIST, STOP_CHECKLIST_TITLE } from './stopTriggers';
import { checkLine, guardLines, withheldNotes } from './outputGuard';

export const CONSULT = 'Consult the applicable OEM service manual and a qualified technician.';
export const RUNNING_WITHHELD = 'Checks that need the engine running or cranking, or a live circuit, are not given on this screen. Use Fault Center → Guided Diagnosis: it asks the safety screen first and offers those checks only when no STOP applies.';
export const SCREEN_NOT_DONE = 'The safety screen has not been completed for this answer, so safety is NOT confirmed. Before relying on it, answer the safety screen in Fault Center → Guided Diagnosis with the set stopped and isolated.';
export const NO_MATCH = 'Nothing in the guided fault families matches this description. Describe what the set is doing (for example "cranks but will not start") or the exact alarm text, or use Fault Center → Guided Diagnosis.';
export const STOP_NEXT = 'Nothing else is given while a STOP applies. Record the STOP on the job card (Service & Job Cards). A STOP can be cleared only by recording a clearance in Guided Diagnosis after a qualified technician has checked the set; that is not authorisation to restart.';
/** Owner decision 2026-11-29: every answer is labelled as guidance in EmersonEIMS's own words. */
export const GUIDANCE_LABEL = 'Guidance from Generator Oracle, written by EmersonEIMS in its own words. It is not a manufacturer procedure: work that needs a qualified technician or an OEM procedure is marked as such, and those must be followed.';
export const DISCLAIMER = 'A guided check list, not a manufacturer procedure. Confirm limits and procedures in the engine and controller manuals for this machine before replacing parts.';

export interface SafeStop { message: string; label?: string; from: string }
export interface SafeCheck { title: string; actions: string[]; reference: string; unverified: boolean; label?: string }

export interface SafeAnswer {
  kind: 'stop' | 'guidance' | 'none';
  engineVersion: string;
  stopActive: boolean;
  /** Shown FIRST, before anything else. */
  stops: SafeStop[];
  consult: string;
  /** Safety precautions for work with the set stopped (empty under a STOP). */
  safety: string[];
  family: { id: string; title: string } | null;
  /** Stopped-engine checks (empty under a STOP). */
  checks: SafeCheck[];
  /** Why running checks are not shown. */
  withheld: string;
  /** Readings compared with the OEM limits entered (exact-threshold rule). */
  limits: string[];
  /** Values refused (no unit, out of range, not a number). */
  invalid: string[];
  notes: string[];
  next: string;
  disclaimer: string;
  /** Guidance label (owner decision 2026-11-29). */
  label: string;
  /** Shown FIRST on every answer that is not a STOP (structural safety net, re-review of 1da39764). Null under a STOP. */
  checklist: { title: string; items: readonly string[] } | null;
  /** A general question about a hazard (SF-2): explained, nothing latched. */
  educational: boolean;
  /** What each hazard named in a general question means (STOP wording), shown after the checklist. */
  explain: string[];
}

/** Reading keys accepted by the readings surfaces, mapped onto engine questions. */
export const READING_FIELDS: Record<string, { family: string; q: string; label: string }> = {
  oilPressure: { family: 'low-oil-pressure', q: 'oilPressure', label: 'Oil pressure' },
  oilTemp: { family: 'low-oil-pressure', q: 'oilTemp', label: 'Oil temperature' },
  coolantTemp: { family: 'overheating', q: 'coolantTemp', label: 'Coolant temperature' },
  loadPercent: { family: 'overheating', q: 'loadPct', label: 'Load (% of rating)' },
  engineSpeed: { family: 'overspeed', q: 'peakRpm', label: 'Highest engine speed seen or logged (rpm)' },
  ratedSpeed: { family: 'overspeed', q: 'ratedRpm', label: 'Rated speed (rating plate, rpm)' },
  chargingVoltage: { family: 'charging', q: 'runVoltage', label: 'Battery voltage with the engine running (V)' },
  batteryRestVoltage: { family: 'charging', q: 'restVoltage', label: 'Battery voltage at rest (V)' },
  frequencySwing: { family: 'frequency-hunting', q: 'freqSwing', label: 'Frequency swing, peak to peak (Hz)' },
};
/** Aliases kept for callers of the earlier API. */
const READING_ALIASES: Record<string, string> = { rpm: 'engineSpeed', peakRpm: 'engineSpeed', speed: 'engineSpeed', load: 'loadPercent', loadPct: 'loadPercent', batteryVoltage: 'batteryRestVoltage', runVoltage: 'chargingVoltage', engineTemp: 'coolantTemp', waterTemp: 'coolantTemp' };
/** OEM limits the user types (with classification and source), mapped onto engine limit questions. */
export const LIMIT_FIELDS: Record<string, { family: string; q: string; label: string }> = {
  oilPressureMin: { family: 'low-oil-pressure', q: 'oemMinOilPressure', label: 'OEM minimum oil pressure at this speed' },
  oilTempMax: { family: 'low-oil-pressure', q: 'oemMaxOilTemp', label: 'OEM maximum oil temperature' },
  coolantTempMax: { family: 'overheating', q: 'oemAlarmCoolantTemp', label: 'OEM high coolant temperature limit' },
  overspeedTrip: { family: 'overspeed', q: 'oemTripRpm', label: 'Overspeed trip setting' },
  chargingVoltageMax: { family: 'charging', q: 'oemChargeMax', label: 'Highest regulated charging voltage' },
  chargingVoltageMin: { family: 'charging', q: 'oemChargeMin', label: 'Lowest regulated charging voltage' },
  frequencySwingMax: { family: 'frequency-hunting', q: 'oemMaxSwing', label: 'Steady-state frequency band allowed' },
};

export type ReadingValue = number | string | { value: number | string; unit?: string; tolerance?: number | string };
export type LimitValue = { value: number | string; unit?: string; classification?: string; source?: string };

export interface SafeInput {
  /** Free text: symptoms, a chat message, a photo description, a fault meaning. */
  text?: Array<string | null | undefined>;
  /** Family to use when the words do not name one (e.g. from a fault code). */
  familyHint?: string | null;
  /** STOPs from elsewhere: latched in the browser, or raised by a cited fault code. Never cleared here. */
  extraStops?: SafeStop[];
  readings?: Record<string, ReadingValue | undefined>;
  limits?: Record<string, LimitValue | undefined>;
  /** Safety-screen answers ('knock' → 'yes' | 'no' | 'not-checked'; 'alarm' → 'no' | 'shutdown' | 'warning' | 'not-checked'). */
  safetyScreen?: Record<string, string | undefined>;
  /** Observation answers for a family's own choice questions (e.g. a cited fault code meaning "oil level low"). */
  familyAnswers?: Record<string, Record<string, string>>;
}

const str = (v: unknown) => (v === undefined || v === null ? '' : String(v).trim()).slice(0, 300);

/** Raw answers by family, exactly as the Guided Diagnosis panel stores them (strings). */
export function sessionFromInput(input: SafeInput): { session: RawAnswers; unknown: string[] } {
  const session: RawAnswers = {};
  const unknown: string[] = [];
  const put = (fam: string, k: string, v: string) => { if (!v) return; (session[fam] ??= {})[k] = v; };
  for (const [k0, v] of Object.entries(input.readings ?? {})) {
    if (v === undefined || v === null || v === '') continue;
    const k = READING_ALIASES[k0] ?? k0;
    const f = READING_FIELDS[k];
    if (!f) { unknown.push(k0); continue; }
    if (typeof v === 'object') {
      put(f.family, f.q, str(v.value));
      put(f.family, unitKey(f.q), str(v.unit));
      put(f.family, tolKey(f.q), str(v.tolerance));
    } else put(f.family, f.q, str(v));
  }
  for (const [k, v] of Object.entries(input.limits ?? {})) {
    if (!v || typeof v !== 'object') continue;
    const f = LIMIT_FIELDS[k];
    if (!f) { unknown.push(k); continue; }
    put(f.family, f.q, str(v.value));
    put(f.family, unitKey(f.q), str(v.unit));
    put(f.family, classKey(f.q), str(v.classification));
    put(f.family, sourceKey(f.q), str(v.source));
  }
  for (const [fid, ans] of Object.entries(input.familyAnswers ?? {})) {
    const f = FAMILIES.find((x) => x.id === fid);
    if (!f || !ans) continue;
    for (const [q, v] of Object.entries(ans)) {
      const qq = f.questions.find((x) => x.id === q);
      if (qq && qq.kind === 'choice' && qq.options.some((o) => o.value === v)) put(fid, q, v);
    }
  }
  const screenIds = new Set(SCREEN_QUESTIONS.map((q) => q.id));
  for (const [k, v] of Object.entries(input.safetyScreen ?? {})) {
    const id = k.startsWith(SCREEN_PREFIX) ? k : `${SCREEN_PREFIX}${k}`;
    if (screenIds.has(id) && v) put(SCREEN_BUCKET, id, str(v));
  }
  return { session, unknown };
}

const fam = (id: string | null | undefined) => (id ? FAMILIES.find((f) => f.id === id) ?? null : null);

/** The deterministic answer. Same input → same answer. */
export function safeAnswer(input: SafeInput): SafeAnswer {
  const text = (input.text ?? []).filter((t): t is string => typeof t === 'string' && t.trim() !== '').map((t) => t.slice(0, 4000));
  const joined = text.join('\n');
  const found = detectStops(joined);
  // SF-2 (re-review of 1da39764): a general question about a hazard, with nothing else reported, is
  // explained (with the STOP checklist) and does not raise or latch a STOP. Ambiguous text is a report.
  const onlyWords = !input.readings && !input.limits && !input.safetyScreen && !input.familyAnswers;
  const educational = onlyWords && found.messages.length > 0 && isEducationalQuestion(joined);
  const detected = educational ? { screen: {}, messages: [] as typeof found.messages } : found;
  const explain = educational ? found.messages.map((m) => `If a set is doing this now, it is a STOP: ${m.message}`) : [];
  const { session, unknown } = sessionFromInput(input);
  // Words that raise a safety-screen STOP set that answer; an explicit answer from the user never lowers it.
  const screen = { ...(session[SCREEN_BUCKET] ?? {}) };
  for (const [k, v] of Object.entries(detected.screen)) if (v !== undefined) screen[k] = String(v);
  if (Object.keys(screen).length) session[SCREEN_BUCKET] = screen;

  const stops: SafeStop[] = [];
  const addStop = (s: SafeStop) => { if (!stops.some((x) => x.message === s.message)) stops.push(s); };
  for (const m of detected.messages) addStop({ message: m.message, from: m.screen ? 'Safety screen' : 'Reported symptoms' });
  // Safety-screen STOPs apply even when no fault family is named (e.g. a shutdown alarm on its own).
  for (const r of SCREEN_RULES) if (r.level === 'STOP' && evaluate(r.when, screen as Answers) === true) addStop({ message: r.message, from: 'Safety screen' });

  const limits: string[] = [];
  const invalid: string[] = [];
  const cautions: string[] = [];
  // Families with answers (readings/limits), then the family the words name.
  const named = familyFor(joined) ?? fam(input.familyHint);
  const fams: FaultFamily[] = [];
  for (const f of FAMILIES) if (session[f.id] && Object.keys(session[f.id]).length) fams.push(f);
  if (named && !fams.includes(named)) fams.unshift(named);

  const results = fams.map((f) => {
    const merged = mergedRaw(session, f.id);
    const answers = answersFromRaw(f, merged);
    const r = diagnose(f, answers);
    const conv = convertUnits(f, merged);
    const refused = refusedProtectiveStops(f, answers, conv.refused, [...conv.refused, ...r.invalid]);
    return { f, r, conv, refused };
  });
  for (const { f, r, conv, refused } of results) {
    for (const s of r.stops) if (s.level === 'STOP') addStop({ message: s.message, ...(s.label ? { label: s.label } : {}), from: s.origin === 'screen' ? 'Safety screen' : f.title });
    for (const s of refused) addStop({ message: s.message, ...(s.label ? { label: s.label } : {}), from: f.title });
    if (session[f.id]) for (const l of r.limits) limits.push(l.text);
    for (const i of [...conv.refused, ...r.invalid]) if (!invalid.includes(i.reason)) invalid.push(i.reason);
    for (const s of r.stops) if (s.level === 'CAUTION' && !cautions.includes(s.message)) cautions.push(s.message);
  }
  for (const s of input.extraStops ?? []) if (s && typeof s.message === 'string' && s.message.trim()) addStop({ message: s.message.trim().slice(0, 600), ...(s.label ? { label: s.label } : {}), from: s.from || 'Another screen' });

  const notes: string[] = [];
  if (unknown.length) notes.push(`Not used (not a reading this screen knows): ${unknown.join(', ')}.`);
  const units = Object.values(UNIT_OPTIONS).flat().join(', ');
  if (invalid.length) notes.push(`Pressures and temperatures need an explicit unit (${units}); a refused protective value is treated as reaching its limit.`);

  const family = named ? { id: named.id, title: named.title } : fams[0] ? { id: fams[0].id, title: fams[0].title } : null;
  const base = { engineVersion: DIAGNOSTIC_ENGINE_VERSION, consult: CONSULT, family, limits, invalid, disclaimer: DISCLAIMER, withheld: RUNNING_WITHHELD, label: GUIDANCE_LABEL, educational, explain };
  const checklist = { title: STOP_CHECKLIST_TITLE, items: STOP_CHECKLIST };

  if (stops.length) {
    return { ...base, kind: 'stop', stopActive: true, stops, safety: [], checks: [], notes, next: STOP_NEXT, checklist: null, educational: false, explain: [] };
  }
  const main = results.find((x) => x.f.id === family?.id) ?? results[0];
  if (!main) {
    return { ...base, kind: 'none', stopActive: false, stops, safety: [], checks: [], notes: [...notes, ...(educational ? [] : [NO_MATCH]), SCREEN_NOT_DONE], next: 'Fault Center → Guided Diagnosis.', checklist };
  }
  // Stopped-engine checks only. Supported causes first (engine order), else the family's usual order.
  const ranked = main.r.ranked;
  const supported = ranked.filter((c) => c.score > 0);
  const chosen = (supported.length ? supported : ranked).slice(0, 5);
  const checks: SafeCheck[] = chosen.map((c) => {
    const cause = main.f.causes.find((x) => x.id === c.id);
    const g = guardLines(cause?.actions ?? [], { allowedNumbers: [] });
    const unverified = isUnverifiedReference(c.reference);
    return { title: c.title, actions: g.kept, reference: c.reference, unverified, ...(unverified ? { label: UNVERIFIED_CAUSE_LABEL } : {}) };
  }).filter((c) => c.actions.length);
  const safety = cautions.filter((m) => checkLine(m).ok);
  const withheldSafety = cautions.filter((m) => !checkLine(m).ok);
  if (withheldSafety.length) notes.push(...withheldNotes(withheldSafety.map((t) => ({ text: t, why: checkLine(t).why! }))));
  const screenAnswered = SCREEN_QUESTIONS.every((q) => screen[q.id] === 'no');
  if (!screenAnswered) notes.push(SCREEN_NOT_DONE);
  return { ...base, kind: 'guidance', stopActive: false, stops, safety, checks, notes, next: `Continue in Fault Center → Guided Diagnosis → "${main.f.title}" for the measured checks and the next question.`, checklist };
}

/** Plain-text rendering, STOP first (chat replies, .txt). */
export function answerToText(a: SafeAnswer): string {
  const out: string[] = [];
  for (const s of a.stops) { out.push(s.message); if (s.label) out.push(s.label); }
  if (a.stopActive) {
    out.push(a.consult, a.next, a.label);
    return out.join('\n');
  }
  // Structural safety net: the STOP checklist comes first on every answer that is not a STOP.
  if (a.checklist) out.push(a.checklist.title, ...a.checklist.items.map((i) => `- ${i}`));
  out.push(...a.explain);
  if (a.family) out.push(`Fault family: ${a.family.title}.`);
  if (a.safety.length) out.push('Safety first:', ...a.safety.map((s) => `- ${s}`));
  for (const l of a.limits) out.push(l);
  if (a.checks.length) {
    out.push('Checks with the set stopped and isolated:');
    for (const c of a.checks) out.push(`- ${c.title}${c.unverified ? ' (UNVERIFIED — general practice, not a recommendation)' : ''}: ${c.actions.join(' ')}`);
  }
  out.push(a.withheld, ...a.notes, a.next, a.consult, a.label);
  return out.join('\n');
}

/** Every line of an answer, for invariant checks. */
export function answerLines(a: SafeAnswer): string[] {
  return [...a.stops.map((s) => s.message), ...a.safety, ...a.checks.flatMap((c) => c.actions)];
}
