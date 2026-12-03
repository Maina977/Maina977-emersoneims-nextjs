/**
 * Generator Oracle: deterministic STOP pre-check for free text (re-enable 2026-11-29).
 *
 * Every re-enabled surface that takes words (symptom text, a chat message, a
 * photo description, a fault meaning, or model output) runs this first. Each
 * match becomes an answer to the cross-family SAFETY SCREEN of the guided
 * engine (lib/generator-oracle/diagnostics/safetyScreen.ts), so the STOP that
 * is shown is the engine's own STOP wording, raised by the engine's own rule.
 *
 * Two conditions the safety screen does not ask about are added here because the
 * independent review of 2026-11-25 (ORACLE-SURFACES-REVIEW.md, S1) requires an
 * unconditional STOP for them when they are reported in words: low or lost oil
 * pressure, and overheating. Neither needs a number, so no threshold is used.
 * Published basis (one model only, cited for the wording, never applied to other
 * models as a figure): Perkins SEBU8325-01, PDF p. 22 — stop the engine if no oil
 * pressure is indicated or the maximum coolant temperature is exceeded
 * (data/generator-oracle/references/perkins-sebu8325-01.json, p1104d-no-oil-pressure-stop).
 *
 * Matching is deliberately conservative: negation is NOT interpreted ("no
 * knocking" still raises the knocking STOP). A false STOP costs a check with the
 * set stopped; a missed STOP can cost an engine or a person.
 */
import { SCREEN_PREFIX, SCREEN_RULES } from '@/lib/generator-oracle/diagnostics/safetyScreen';
import { evaluate } from '@/lib/generator-oracle/diagnostics/engine';
import type { Answers } from '@/lib/generator-oracle/diagnostics/types';

export interface TextTrigger {
  id: string;
  /** Safety-screen answer this trigger sets (question id without the prefix, and its value). */
  screen?: { q: string; value: string };
  /** For triggers that are not on the safety screen: the STOP message (EmersonEIMS wording). */
  message?: string;
  re: RegExp;
}

export const LOW_OIL_STOP = 'STOP: low or lost oil pressure is reported. Stop the engine and do not restart it until the cause has been found: running without oil pressure can ruin the bearings within minutes.';
export const OVERHEAT_STOP = 'STOP: the engine is reported as overheating. Stop the set and let it cool. Do not open the radiator or expansion-tank cap while it is hot, and do not restart until the cause has been found.';

const S = (q: string, value = 'yes') => ({ q, value });

/** Order = order of the safety screen; text-only STOPs last. */
export const TEXT_TRIGGERS: TextTrigger[] = [
  { id: 'alarm', screen: S('alarm', 'shutdown'), re: /\bshut\s?-?down\b|\bshut (itself )?down\b|\btripped\b|\btrips?\b(?! (to|the) (breaker )?(on|off))|protective alarm|\bprotection (has )?operated\b|\bE-?stop(ped)?\b(?! (is )?released)/i },
  { id: 'knock', screen: S('knock'), re: /\bknock\w*|\bbearing\w* (noise|knock\w*|rumbl\w*|fail\w*|damage\w*|worn)|\bbig[\s-]?end\b|\bmain bearing\w*|\bcon(necting)?[\s-]?rod\b|\bthrown a rod\b/i },
  { id: 'metal', screen: S('metal'), re: /\bmetal\w*\b[^.]{0,30}\b(oil|filter|sump|dipstick)\b|\b(oil|filter|sump|dipstick)\b[^.]{0,30}\bmetal\w*|\bglitter\w*|\bswarf\b|\b(brass|bronze|alumin\w*|steel) (flakes|particles|shavings)/i },
  { id: 'milkyOil', screen: S('milkyOil'), re: /\bmilky\b|mayonnaise|\b(coolant|water|antifreeze) in (the )?(engine )?oil\b|\boil\b[^.]{0,20}\bemulsi\w*/i },
  { id: 'coolantCylinders', screen: S('coolantCylinders'), re: /\b(coolant|water) in (the )?(cylinders?|combustion|chamber|bores?)\b|\bhydro(static|-|\s)?lock\w*|\bhydraulic(ally)? lock\w*|\bwhite smoke\b[^.]{0,60}\b(coolant|water)\b|\b(coolant|water)\b[^.]{0,60}\bwhite smoke\b|\bsweet\w*[^.]{0,20}\b(smell|exhaust)\b|\b(coolant|water) (loss|disappear\w*|going down)\b[^.]{0,40}\b(smoke|exhaust|steam)\b/i },
  { id: 'overspeed', screen: S('overspeed'), re: /\bover[\s-]?spe(e)?d\w*|\brun[\s-]?away\b|\bran away\b|\bover[\s-]?rev\w*|\bracing\b[^.]{0,20}\b(out of control|uncontrol\w*)|\bwill not stop\b|\bwon'?t stop\b|\bfails? to stop\b/i },
  { id: 'seized', screen: S('seized'), re: /\bseiz\w*|\b(won'?t|will not|cannot|can'?t) (turn|bar|rotate)\b[^.]{0,20}\b(hand|over|bar\w*)|\blocked up\b|\bengine (is )?locked\b/i },
  { id: 'battery', screen: S('battery'), re: /\bbatter(y|ies)\b[^.]{0,40}\b(hot|swollen|swell\w*|bulg\w*|gassing|gas\w*|boil\w*|spew\w*|smok\w*|hiss\w*|rotten[\s-]?egg)\b|\b(hot|swollen|bulging|gassing|boiling|smoking|hissing)\b[^.]{0,20}\bbatter(y|ies)\b|\brotten[\s-]?egg/i },
  { id: 'burning', screen: S('burning'), re: /\bburn\w* (smell|odou?r)|\bsmell\w*[^.]{0,15}\bburn\w*|\barc(ing|s|ed)?\b|\bflash\w*[^.]{0,20}\b(panel|terminal|breaker|cable)|\bsparks?\b|\bsparking\b|\bsmok\w*\b[^.]{0,40}\b(alternator|panel|wiring|wire|cable|breaker|avr|winding|terminal|controller|charger)s?\b|\b(alternator|panel|wiring|wire|cable|breaker|avr|winding|terminal|controller|charger)s?\b[^.]{0,40}\b(smok\w*|scorch\w*|melt\w*|charr\w*)|\bmelt(ed|ing)\b|\bscorch\w*|\bflames?\b|\bon fire\b|(?<!\b(won'?t|wont|not|no|doesn'?t|never|fails? to|mis|will not)\s)\bfire\b(?!\s+(pump|up|it up|alarm panel))/i },
  { id: 'fuelLeak', screen: S('fuelLeak'), re: /\b(fuel|diesel)\b[^.]{0,25}\b(leak\w*|spray\w*|drip\w*|spill\w*|weep\w*|pour\w*|wet)\b|\b(leak\w*|spray\w*|drip\w*|spill\w*)\b[^.]{0,25}\b(fuel|diesel)\b/i },
  { id: 'crankcase', screen: S('crankcase'), re: /\bcrankcase (pressure|explosion|over[\s-]?pressure)|\bbreather\b[^.]{0,20}\b(blow\w*|smok\w*|puff\w*|spit\w*)|\bblow[\s-]?by\b|\bdipstick\b[^.]{0,20}\b(blow\w*|pushed out|popp\w*)/i },
  { id: 'reversePower', screen: S('reversePower'), re: /\breverse[\s-]?power\b|\bmotoring\b/i },
  { id: 'earthFault', screen: S('earthFault'), re: /\bearth[\s-]?(fault|leakage)\b|\bground[\s-]?fault\b|\belectric(al)? shock\b|\bshock(ed)?\b[^.]{0,20}\b(frame|panel|canopy|set|me|him|her|someone)\b|\btingl\w*|\b(frame|chassis|canopy|enclosure)\b[^.]{0,15}\blive\b|\blive\b[^.]{0,10}\b(frame|chassis|canopy|enclosure)\b|\belectrocut\w*|\binsulation (fail\w*|fault|breakdown)/i },
  // Not on the safety screen: added so the words alone raise an unconditional STOP (review S1, S14, S15).
  { id: 'lowOilPressure', message: LOW_OIL_STOP, re: /\b(low|no|lost|losing|loss of|falling|dropp?ing|zero|poor)\s+(engine\s+)?oil[\s-]?pressure\b|\boil[\s-]?pressure\b[^.]{0,25}\b(low|drop\w*|fall\w*|zero|lost|los\w*|alarm|warning|shut\w*|trip\w*|light|lamp|fault|fail\w*)\b|\boil pressure switch\b/i },
  { id: 'overheating', message: OVERHEAT_STOP, re: /\bover[\s-]?heat\w*|\bover[\s-]?temp\w*|\b(high|rising|hot)\s+(engine\s+|coolant\s+|water\s+|jacket\s+water\s+)?(coolant|water|engine|jacket)?\s*temp\w*|\b(coolant|water|engine)\s+temp\w*\b[^.]{0,20}\b(high|rising|alarm|warning|shut\w*|trip\w*|hot|red)\b|\brunning hot\b|\b(radiator|coolant|engine)\b[^.]{0,20}\bboil\w*|\bboil\w* over\b|\bsteam\w*\b[^.]{0,30}\b(radiator|engine|coolant|header|expansion)\b/i },
];

export interface DetectedStops {
  /** Safety-screen answers set by the words ('screen.<id>' → value). */
  screen: Answers;
  /** STOP messages in screen order, then the text-only STOPs. Engine wording for screen STOPs. */
  messages: Array<{ id: string; message: string; screen: boolean }>;
}

/** The engine's STOP message for a safety-screen answer. */
function screenMessage(q: string, value: string): string | null {
  const a: Answers = { [`${SCREEN_PREFIX}${q}`]: value };
  const rule = SCREEN_RULES.find((r) => r.level === 'STOP' && evaluate(r.when, a) === true);
  return rule ? rule.message : null;
}

/** Deterministic STOP detection over one or more texts. */
export function detectStops(...texts: Array<string | null | undefined>): DetectedStops {
  const text = texts.filter((t): t is string => typeof t === 'string' && t.trim() !== '').join('\n').slice(0, 20_000);
  const screen: Answers = {};
  const messages: DetectedStops['messages'] = [];
  if (!text) return { screen, messages };
  for (const t of TEXT_TRIGGERS) {
    if (!t.re.test(text)) continue;
    if (t.screen) {
      const m = screenMessage(t.screen.q, t.screen.value);
      if (!m) continue;
      screen[`${SCREEN_PREFIX}${t.screen.q}`] = t.screen.value;
      if (!messages.some((x) => x.message === m)) messages.push({ id: t.id, message: m, screen: true });
    } else if (t.message && !messages.some((x) => x.message === t.message)) {
      messages.push({ id: t.id, message: t.message, screen: false });
    }
  }
  return { screen, messages };
}
