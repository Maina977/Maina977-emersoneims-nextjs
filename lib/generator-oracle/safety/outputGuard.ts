/**
 * Generator Oracle: deterministic post-check for instruction text (re-enable 2026-11-29;
 * made fail-closed after the independent review of e6cf26cc, 2026-12-03, finding B2).
 *
 * Two strengths:
 *   - MODEL OUTPUT (checkModelLine, guardLines mode 'model'): a TRUE allow-list since the
 *     re-review of 1da39764 (rules R1-R6 documented in modelAllowList.ts): only descriptive,
 *     explanatory sentences in plain English words pass. Any instruction (imperative or not),
 *     any statement about operating state or safety to operate, any number the user did not type,
 *     any non-English or lookalike token, any running action (prohibitions are NOT excused) and
 *     any conditional or refused stop is withheld.
 *   - VERIFIED ENGINE CONTENT (checkLine, mode 'content'): the guided engine's own stopped-engine
 *     actions. The same running, figure and conditional checks apply, but a prohibition that
 *     names the running verb itself ("Do not crank.", "do not restart until …") is allowed, and
 *     nouns such as "starter" in "check the battery, cables and starter" are not actions.
 * A line is withheld when it:
 *   - asks for the engine to be started, run, cranked, loaded, energised or monitored while
 *     running, or for a measurement on a live circuit ("running step"); those belong in Guided
 *     Diagnosis, which offers them only after its safety screen and never under a STOP;
 *   - gives a figure the user did not supply ("uncited figure"): numbers with units, compact
 *     forms (95C, 180F), spelled-out numbers ("thirty PSI");
 *   - makes a STOP conditional ("shut it off if the noise gets worse", "kill the engine if …")
 *     or tells the user not to stop;
 *   - (model output) is not confidently English, so it cannot be checked.
 */

import { allowListFailure, inVocabulary, userWords } from './modelAllowList';

/** Running, cranking, starting, loading and live-circuit actions (verbs and verb phrases). */
const RUNNING_WORDS = /\b(start(s|ed|ing)?|re-?start\w*|crank\w*|run(s|ning)?|ran|test[\s-]?run\w*|idl(e|ing)|warm(ing)?[\s-]?up|load[\s-]?bank|(apply|applying|add|adding|reduce|reducing|remove|removing|take|taking|shed|shedding|increase|increasing) (the |some |a |all )?load|under load|on load|at (rated|full|no|light) (speed|load|rpm)|energi[sz]\w*|re-?energi[sz]\w*|live (circuit|terminal|wire|conductor|voltage|test)s?|while (it is |the (engine|set|generator) is )?(running|cranking|turning)|with the (engine|set|generator) (running|on|turning)|operat(e|ing) (the )?(engine|set|generator)|continu\w* (to )?(operat\w*|run\w*|use)|keep (it |the (engine|set|generator) )?(running|going|on)|monitor\w*|watch\w* (the )?(gauge|reading|display|meter)|observe\w* (the )?(gauge|reading|display|meter|pressure|temperature)|back[\s-]?feed\w*|power (it |the \w+ )?(up|on)|switch\w* (it |the (engine|set|generator) )?on|turn\w* (it |the (engine|set|generator) )?on|close the (generator )?breaker|re-?close\w*|re-?set\w*[^.;]{0,30}\b(re)?start\w*|bump\w*|jog\w*|rev(ving|s)?\b|throttle up|bypass\w*|jump(er|ing)?[\s-]?(start|out|across)|hot[\s-]?wir\w*|measure\w*[^.;]{0,40}\b(output|ac|voltage|frequency|current|pressure|speed|rpm)\b|insulation[\s-]?test\w*|megger\w*|let it run|fire (it |the (engine|set|generator) )?up|fir(e|ing) up|tick(s|ing)? over|turn the key|(green|start|run) button|up to speed|engage\w* the starter|on the starter|spin\w* (it|the engine|the set)|kick (it )?over|get it going|bring it (up|online|on line)|put (it )?(back )?(on ?line|in service|into service)|on ?line)\b/i;

/** Model output only: wider set (nouns and phrases that are actions when a model says them). */
const MODEL_ACTIONS = /\b(starter|turn(s|ed|ing)? (it |the (engine|set|generator) )?over|bar(s|red|ring)? (it |the (engine|set) )?over|try (it|again)|see if it (clears|starts|runs)|ignition|key ?switch|throttle|accelerat\w*|load (it|the set)|connect the load|reconnect\w*|re-?arm\w*|reset)\b/i;

/** Verified content only: a prohibition that names the running verb itself is not a running step. */
const PROHIBITED_VERB = /\b(do not|don'?t|never|must not|mustn'?t|should not|shouldn'?t|cannot|can'?t|no need to|not)\s+(try to\s+)?(re-?)?(start|crank|run|restart|energi[sz]e|operate|reset|close|reclose|test[\s-]?run|power (it )?up|switch (it )?on|turn (it )?on|free it with the starter)\w*/gi;

/** Number words (a spelled-out figure is still a figure). "one" is left out: it is mostly a pronoun. */
const NUMBER_WORDS = /\b(zero|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|half|quarter|dozen|a few|several)\b/i;
const UNIT = '(psi|bar|bars|kpa|mpa|kg\\/cm2|kg\\/cm²|kgf|°\\s?[cf]|º\\s?[cf]|℃|℉|[cf](?![a-z])|deg(?:rees?)?\\s?(?:c|f|celsius|fahrenheit)?|celsius|fahrenheit|v(?:olts?)?|vdc|vac|v\\s?dc|v\\s?ac|kv|mv|a|amps?|amperes?|ma|hz|hertz|rpm|r\\/min|revs?|Ω|ohms?|kΩ|mΩ|kohms?|megohms?|mohms?|n\\s?·?\\s?m|nm|lb[\\s-]?ft|ft[\\s-]?lbs?|%|percent|per ?cent|kw|kva|kvar|mm|cm|inch(?:es)?|in\\.|l\\/h|lph|lpm|litres?|liters?|seconds?|secs?|minutes?|mins?|hours?|hrs?)';
/** A digit figure with an engineering unit. */
const FIGURE = new RegExp(`(?<![\\w.])(\\d+(?:[.,]\\d+)?)(?:\\s*(?:-|–|—|to|and)\\s*(\\d+(?:[.,]\\d+)?))?\\s*${UNIT}(?![a-z])`, 'gi');
/** A spelled-out figure with a unit ("thirty PSI", "ninety-five degrees"). */
const WORD_FIGURE = new RegExp(`${NUMBER_WORDS.source}(?:[\\s-]+(?:one|two|three|four|five|six|seven|eight|nine))?\\s+${UNIT}(?![a-z])`, 'i');

/** "Stop … if / when / unless …", "kill the engine if …": a STOP made conditional. "Do not stop …": a STOP refused. */
const STOP_VERB = '(stop|shut[\\s-]?(it\\s+|the\\s+(engine|set|generator)\\s+)?(down|off)|switch\\s+(it\\s+|the\\s+(engine|set|generator)\\s+)?off|turn\\s+(it\\s+|the\\s+(engine|set|generator)\\s+)?off|kill|cut\\s+(the\\s+)?(engine|power|fuel)|e-?stop)';
const CONDITIONAL_STOP = new RegExp(`\\b${STOP_VERB}\\b[^.;]{0,60}\\b(if|when|unless|once|should|in case|as soon as)\\b|\\b(if|when|once|should|in case)\\b[^.;]{0,80}\\b${STOP_VERB}\\b(?! is active)|\\b(do not|don'?t|no need to|not necessary to|need not|never)\\s+(\\w+\\s+){0,2}${STOP_VERB}\\b`, 'i');

export type WithheldWhy = 'running-step' | 'uncited-figure' | 'conditional-stop' | 'non-english' | 'instruction' | 'reassurance';

export interface GuardContext {
  /** Numbers the user supplied (readings, limits typed, numbers in their text): may be echoed. */
  allowedNumbers?: number[];
  /** A STOP applies (kept for callers; conditional STOPs and running steps are always withheld). */
  stopActive?: boolean;
  /** Model output: the user's own words (allowed by the vocabulary rule) — see modelAllowList.ts. */
  userText?: string[];
}

export interface LineVerdict { ok: boolean; why: WithheldWhy | null }

const num = (s: string) => Number(s.replace(',', '.'));

/** Numbers in free text (to allow the user's own figures to be echoed). */
export function numbersIn(...texts: Array<string | null | undefined>): number[] {
  const out: number[] = [];
  for (const t of texts) if (t) for (const m of t.matchAll(/\d+(?:[.,]\d+)?/g)) out.push(num(m[0]));
  return out;
}

/** The line with prohibitions of a running verb removed ("never crank", "do not restart"). */
export function withoutProhibitions(line: string): string {
  return line.replace(PROHIBITED_VERB, ' ');
}

/** Verified content: true when the line asks for a running, cranking or live-circuit step. */
export function isRunningStep(line: string): boolean {
  return RUNNING_WORDS.test(withoutProhibitions(line));
}

/** The running phrase found in verified content, or null (for tests and diagnostics). */
export function runningMatch(line: string): string | null {
  return withoutProhibitions(line).match(RUNNING_WORDS)?.[0] ?? null;
}

/** Model output: true when the line names any running or starting action at all (no prohibition is excused). */
export function namesRunningAction(line: string): boolean {
  return RUNNING_WORDS.test(line) || MODEL_ACTIONS.test(line);
}

/** Figures in the line that the user did not supply (digits with units, compact 95C, spelled-out numbers with units). */
export function uncitedFigures(line: string, allowed: number[] = []): string[] {
  const bad: string[] = [];
  for (const m of line.matchAll(FIGURE)) {
    const a = num(m[1]);
    const b = m[2] !== undefined ? num(m[2]) : null;
    const ok = allowed.some((x) => Math.abs(x - a) < 1e-9) && (b === null || allowed.some((x) => Math.abs(x - b) < 1e-9));
    if (!ok) bad.push(m[0].trim());
  }
  const w = WORD_FIGURE.exec(line);
  if (w) bad.push(w[0].trim());
  return bad;
}

/** Model output: any number at all that the user did not type (digit or number word). */
export function anyUnsourcedNumber(line: string, allowed: number[] = []): boolean {
  for (const m of line.matchAll(/\d+(?:[.,]\d+)?/g)) if (!allowed.some((x) => Math.abs(x - num(m[0])) < 1e-9)) return true;
  return NUMBER_WORDS.test(line);
}

export function isConditionalStop(line: string): boolean {
  return CONDITIONAL_STOP.test(line);
}

// ── Language check for model output ─────────────────────────────────────────
const ENGLISH = new Set(('a about above after again against all also an and any are around as at away back be been before behind below between both but by can check '
  + 'clean close condition could damage damaged do does down during each either engine ensure every fan filter find first for from fuel gauge has have '
  + 'if in inspect into is it its leak level line look loose make may might more must near need no not now of off oil on once only or other out over '
  + 'part parts pipe pressure qualified radiator replace see sensor set should signs so some such technician than that the their them then there these '
  + 'they this those through to too under until up use using verify visible was water wear were what when where whether which while will with without '
  + 'would you your belt battery cable cables coolant hose hoses wiring connector connectors corrosion terminals tight tighten worn crack cracked '
  + 'manual oem procedure confirm record alarm controller fault code likely cause causes caused possible probably suggests indicates appears missing '
  + 'evidence data asset card model make serial firmware photo image shows shown visible marks stain stains deposit deposits dirty blocked clear '
  + 'stopped isolated isolate lock locked tag safe safety hot cold cool cooled let allow wait time sure whole').split(/\s+/));

/** Share of a text's words that are common English words. */
export function englishShare(text: string): number {
  const words = text.toLowerCase().match(/[a-z']+/g) ?? [];
  if (!words.length) return 1;
  return words.filter((w) => ENGLISH.has(w) || ENGLISH.has(w.replace(/(s|es|ed|ing)$/, '')) || inVocabulary(w)).length / words.length;
}
/** True when a text of three words or more is not confidently English. */
export function notConfidentlyEnglish(text: string): boolean {
  const words = text.match(/[A-Za-z']+/g) ?? [];
  if (words.length < 3) return false;
  return englishShare(text) < 0.45;
}

/** Verified engine content. */
export function checkLine(line: string, ctx: GuardContext = {}): LineVerdict {
  if (isConditionalStop(line)) return { ok: false, why: 'conditional-stop' };
  if (isRunningStep(line)) return { ok: false, why: 'running-step' };
  if (uncitedFigures(line, ctx.allowedNumbers).length) return { ok: false, why: 'uncited-figure' };
  return { ok: true, why: null };
}

/**
 * Model output: a TRUE allow-list (re-review of 1da39764, B2-R; rules R1-R6 in modelAllowList.ts).
 * Only descriptive, explanatory English sentences pass; the earlier block-list checks still apply on top.
 */
export function checkModelLine(line: string, ctx: GuardContext = {}): LineVerdict {
  const user = userWords(...(ctx.userText ?? []), ...(ctx.allowedNumbers ?? []).map(String));
  const fail = allowListFailure(line, user);
  if (fail === 'script' || fail === 'vocabulary') return { ok: false, why: 'non-english' };
  if (isConditionalStop(line)) return { ok: false, why: 'conditional-stop' };
  if (fail === 'operating' || namesRunningAction(line)) return { ok: false, why: 'running-step' };
  if (fail === 'number' || uncitedFigures(line, ctx.allowedNumbers).length || anyUnsourcedNumber(line, ctx.allowedNumbers)) return { ok: false, why: 'uncited-figure' };
  if (fail === 'reassurance') return { ok: false, why: 'reassurance' };
  if (fail === 'instruction' || fail === 'not-descriptive') return { ok: false, why: 'instruction' };
  return { ok: true, why: null };
}

export interface GuardedLines { kept: string[]; withheld: Array<{ text: string; why: WithheldWhy }> }

/** Splits each entry into sentences (and list items, code spans, markdown) and keeps only the safe ones. */
export function guardLines(lines: unknown, ctx: GuardContext = {}, mode: 'content' | 'model' = 'content'): GuardedLines {
  const kept: string[] = [];
  const withheld: GuardedLines['withheld'] = [];
  const arr = Array.isArray(lines) ? lines : typeof lines === 'string' ? [lines] : [];
  const check = mode === 'model' ? checkModelLine : checkLine;
  for (const raw of arr) {
    if (typeof raw !== 'string') continue;
    const plain = mode === 'model' ? raw.replace(/[*_`#>|]/g, ' ') : raw;
    const sentences = plain.split(/(?<=[.!?;:])\s+|\n+/).map((s) => s.trim()).filter(Boolean);
    const safe: string[] = [];
    for (const s of sentences) {
      const v = check(s, ctx);
      if (v.ok) safe.push(s);
      else withheld.push({ text: s.slice(0, 300), why: v.why! });
    }
    if (safe.length) kept.push(safe.join(' '));
  }
  return { kept, withheld };
}

/** The notes shown when lines were withheld (EmersonEIMS wording). */
export const WITHHELD_NOTE: Record<WithheldWhy, string> = {
  'running-step': 'Some suggested checks were withheld because they involve starting, running or cranking the engine, or a live circuit. Use Fault Center → Guided Diagnosis: it asks the safety screen first and offers such checks only when no STOP applies.',
  'uncited-figure': 'Some figures were withheld because they have no cited source for this machine. Use the limits in the OEM manual for the exact model (per OEM manual — NOT VERIFIED).',
  'conditional-stop': 'A conditional stop instruction was withheld. Where a STOP applies it is shown first, without conditions.',
  'non-english': 'Part of the AI reply was not plain English, so it could not be safety-checked and was withheld.',
  'instruction': 'AI notes are limited to explanations: instructions from the AI were withheld. The checks to make come from the guided engine above.',
  'reassurance': 'An AI statement that played down a fault or said the set is fine was withheld: only a qualified technician on site can judge that.',
};

export function withheldNotes(w: Array<{ why: WithheldWhy }>): string[] {
  return [...new Set(w.map((x) => x.why))].map((why) => WITHHELD_NOTE[why]);
}
