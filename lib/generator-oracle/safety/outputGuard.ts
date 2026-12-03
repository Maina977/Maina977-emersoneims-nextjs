/**
 * Generator Oracle: deterministic post-check for any instruction text (re-enable 2026-11-29).
 *
 * Runs on model output (expert chat, chat stream, photo analysis) and, as an invariant,
 * on every answer the deterministic layer builds. A line is withheld when it:
 *   - asks for the engine to be started, run, cranked, loaded, energised or monitored
 *     while running, or for a measurement on a live circuit ("running step"); these
 *     belong in Guided Diagnosis, which offers them only after its safety screen and
 *     never under a STOP (independent review 2026-11-25, S1/S5/S12/S13); or
 *   - gives a numeric figure with an engineering unit that the user did not supply
 *     ("uncited threshold"; review S1-S8, S10, S13). Figures from the cited reference
 *     data are shown by Guided Diagnosis for the exact model only, never by a model.
 *   - makes a STOP conditional ("stop the engine if the pressure keeps dropping") or
 *     tells the user not to stop (review S12, S13): those are replaced by the
 *     deterministic STOP when one applies, and dropped otherwise.
 * Prohibitions ("do not restart", "never crank") are kept: they are not running steps.
 */

/** Words that make an instruction a running, cranking or live-circuit step. */
const RUNNING_WORDS = /\b(start(s|ed|ing)?|re-?start\w*|crank\w*|run(s|ning)?|ran|test[\s-]?run\w*|idl(e|ing)|warm(ing)?[\s-]?up|load[\s-]?bank|(apply|applying|add|adding|reduce|reducing|remove|removing|take|taking|shed|shedding|increase|increasing) (the |some |a |all )?load|under load|on load|at (rated|full|no|light) (speed|load|rpm)|energi[sz]\w*|re-?energi[sz]\w*|live (circuit|terminal|wire|conductor|voltage|test)s?|while (it is |the (engine|set|generator) is )?(running|cranking|turning)|with the (engine|set|generator) (running|on|turning)|operat(e|ing) (the )?(engine|set|generator)|continu\w* (to )?(operat\w*|run\w*|use)|keep (it |the (engine|set|generator) )?(running|going|on)|monitor\w*|watch\w* (the )?(gauge|reading|display|meter)|observe\w* (the )?(gauge|reading|display|meter|pressure|temperature)|back[\s-]?feed\w*|power (it |the \w+ )?(up|on)|switch\w* (it |the (engine|set|generator) )?on|turn\w* (it |the (engine|set|generator) )?on|close the (generator )?breaker|re-?close\w*|re-?set\w*[^.;]{0,30}\b(re)?start\w*|bump\w*|jog\w*|rev(ving)?\b|throttle up|bypass\w*|jump(er|ing)?[\s-]?(start|out|across)|hot[\s-]?wir\w*|measure\w*[^.;]{0,40}\b(output|ac|voltage|frequency|current|pressure|speed|rpm)\b|insulation[\s-]?test\w*|megger\w*|let it run)\b/i;

/** A prohibition clause: "do not restart", "never crank", "until …", "before …". */
const PROHIBITION = /\b(do not|don'?t|never|must not|mustn'?t|should not|shouldn'?t|cannot|can'?t|no|not|nor|without|until|before|unless instructed by a qualified|avoid|refuse|stop the (engine|set|generator) before|prevent\w*)\b[^.;,]*/gi;

/** A number with an engineering unit (a figure that can act as a limit or a target). */
const FIGURE = /(?<![\w.])(\d+(?:[.,]\d+)?)(?:\s*(?:-|–|—|to|and)\s*(\d+(?:[.,]\d+)?))?\s*(psi|bar|kpa|mpa|°\s?[cf]|º\s?[cf]|℃|℉|deg(?:rees?)?\s?(?:c|f|celsius|fahrenheit)?|v(?:olts?)?|vdc|vac|v\s?dc|v\s?ac|kv|mv|a|amps?|amperes?|ma|hz|rpm|r\/min|Ω|ohms?|kΩ|mΩ|kohms?|megohms?|mohms?|n\s?·?\s?m|nm|lb[\s-]?ft|ft[\s-]?lbs?|%|percent|kw|kva|kvar|mm|cm|inch(?:es)?|in\.|l\/h|lph|lpm|litres?|liters?|bars?|seconds?|secs?|minutes?|mins?|hours?|hrs?)(?![a-z])/gi;

/** "Stop … if / when / unless …": a STOP made conditional. "Do not stop …": a STOP refused. */
const CONDITIONAL_STOP = /\b(stop|shut[\s-]?down|switch off)\b[^.;]{0,60}\b(if|when|unless|once|should)\b|\b(if|when|once|should)\b[^.;]{0,80}\b(stop|shut[\s-]?down)\b(?! is active)|\b(do not|don'?t|no need to|not necessary to|need not)\s+(\w+\s+){0,2}(stop|shut[\s-]?down|switch off)\b/i;

export type WithheldWhy = 'running-step' | 'uncited-figure' | 'conditional-stop';

export interface GuardContext {
  /** Numbers the user supplied (readings, limits typed, numbers in their text): may be echoed. */
  allowedNumbers?: number[];
  /** A STOP applies: conditional STOP lines and any running step are withheld (they always are). */
  stopActive?: boolean;
}

export interface LineVerdict { ok: boolean; why: WithheldWhy | null }

const num = (s: string) => Number(s.replace(',', '.'));

/** Numbers in free text (to allow the user's own figures to be echoed). */
export function numbersIn(...texts: Array<string | null | undefined>): number[] {
  const out: number[] = [];
  for (const t of texts) if (t) for (const m of t.matchAll(/(?<![\w.])\d+(?:[.,]\d+)?/g)) out.push(num(m[0]));
  return out;
}

/** The line with its prohibition clauses ("no flames near fuel", "never crank") removed. */
export function withoutProhibitions(line: string): string {
  return line.replace(PROHIBITION, ' ');
}

/** True when the line asks for a running, cranking or live-circuit step (prohibitions removed first). */
export function isRunningStep(line: string): boolean {
  const rest = line.replace(PROHIBITION, ' ');
  return RUNNING_WORDS.test(rest);
}

/** Figures in the line that the user did not supply. */
export function uncitedFigures(line: string, allowed: number[] = []): string[] {
  const bad: string[] = [];
  for (const m of line.matchAll(FIGURE)) {
    const a = num(m[1]);
    const b = m[2] !== undefined ? num(m[2]) : null;
    const ok = allowed.some((x) => Math.abs(x - a) < 1e-9) && (b === null || allowed.some((x) => Math.abs(x - b) < 1e-9));
    if (!ok) bad.push(m[0].trim());
  }
  return bad;
}

export function isConditionalStop(line: string): boolean {
  return CONDITIONAL_STOP.test(line);
}

export function checkLine(line: string, ctx: GuardContext = {}): LineVerdict {
  if (isConditionalStop(line)) return { ok: false, why: 'conditional-stop' };
  if (isRunningStep(line)) return { ok: false, why: 'running-step' };
  if (uncitedFigures(line, ctx.allowedNumbers).length) return { ok: false, why: 'uncited-figure' };
  return { ok: true, why: null };
}

export interface GuardedLines { kept: string[]; withheld: Array<{ text: string; why: WithheldWhy }> }

/** Splits each entry into sentences and keeps only the safe ones. */
export function guardLines(lines: unknown, ctx: GuardContext = {}): GuardedLines {
  const kept: string[] = [];
  const withheld: GuardedLines['withheld'] = [];
  const arr = Array.isArray(lines) ? lines : typeof lines === 'string' ? [lines] : [];
  for (const raw of arr) {
    if (typeof raw !== 'string') continue;
    const sentences = raw.split(/(?<=[.!?;])\s+|\n+/).map((s) => s.trim()).filter(Boolean);
    const safe: string[] = [];
    for (const s of sentences) {
      const v = checkLine(s, ctx);
      if (v.ok) safe.push(s);
      else withheld.push({ text: s.slice(0, 300), why: v.why! });
    }
    if (safe.length) kept.push(safe.join(' '));
  }
  return { kept, withheld };
}

/** The notes shown when lines were withheld (EmersonEIMS wording). */
export const WITHHELD_NOTE: Record<WithheldWhy, string> = {
  'running-step': 'Some suggested checks were withheld because they need the engine running or cranking, or a live circuit. Use Fault Center → Guided Diagnosis: it asks the safety screen first and offers such checks only when no STOP applies.',
  'uncited-figure': 'Some figures were withheld because they have no cited source for this machine. Use the limits in the OEM manual for the exact model (per OEM manual — NOT VERIFIED).',
  'conditional-stop': 'A conditional stop instruction was withheld. Where a STOP applies it is shown first, without conditions.',
};

export function withheldNotes(w: GuardedLines['withheld']): string[] {
  return [...new Set(w.map((x) => x.why))].map((why) => WITHHELD_NOTE[why]);
}
