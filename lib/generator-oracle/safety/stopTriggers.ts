/**
 * Generator Oracle: deterministic STOP pre-check for free text (re-enable 2026-11-29; widened
 * after the independent review of e6cf26cc, 2026-12-03, finding B1).
 *
 * Every re-enabled surface that takes words (symptom text, chat messages, a photo description,
 * a fault-code query, or model output) runs this first. Each match becomes an answer to the
 * cross-family SAFETY SCREEN of the guided engine (lib/generator-oracle/diagnostics/safetyScreen.ts),
 * so the STOP shown is the engine's own STOP wording, raised by the engine's own rule.
 *
 * Two conditions the safety screen does not ask about are added because the 2026-11-25 review
 * (S1) requires an unconditional STOP when they are reported in words: low or lost oil pressure,
 * and overheating. Neither needs a number, so no threshold is used. Published basis for the
 * wording (one engine family only; never applied as a figure): Perkins SEBU8325-01, PDF p. 22,
 * stop the engine if no oil pressure is indicated or the maximum coolant temperature is exceeded
 * (data/generator-oracle/references/perkins-sebu8325-01.json, p1104d-no-oil-pressure-stop).
 *
 * Recognition, all deliberately biased toward STOP (a false STOP costs a check with the set
 * stopped; a missed STOP can cost an engine or a person):
 *   1. English phrasing and common paraphrases ("engine too hot", "temp gauge in the red",
 *      "HCT alarm", "won't shut off", "running away", "LOP alarm"...).
 *   2. Misspellings: every word is also compared with a list of key terms by edit distance
 *      (1 for words of 5-7 letters, 2 for 8 or more, same first letter), and the corrected
 *      text is checked too ("overheting", "presure", "knoking").
 *   3. Swahili and Sheng phrasing used on Kenyan sites (moshi, joto, chemka, vuja, gonga,
 *      shinikizo / presha, shoti / umeme, betri imefura, haizimiki, imekwama...). Vocabulary
 *      from standard Swahili usage (e.g. D.V. Perrott, Concise Swahili and English Dictionary)
 *      and common English loans in Sheng (presha, oili, shoti, ku-overheat, ku-rev).
 * Negation is NOT interpreted: "no knocking" still raises the knocking STOP.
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
  /** English (checked on the text as typed and on the spelling-corrected text). */
  re: RegExp;
  /** Swahili / Sheng. */
  sw?: RegExp;
}

export const LOW_OIL_STOP = 'STOP: low or lost oil pressure is reported. Stop the engine and do not restart it until the cause has been found: running without oil pressure can ruin the bearings within minutes.';
/** Wording recommended by the independent review of e6cf26cc (2026-12-03): unconditional, no cool-down run. */
export const OVERHEAT_STOP = 'STOP: the engine is reported as overheating. Take the load off and stop the engine now. Do not keep it running to cool it down: a cool-down run is for a qualified technician on site to decide under the OEM procedure for this engine. If the controller is running its own automatic cool-down after the alarm, do not restart or override it. Keep clear of the radiator and hoses, never open the radiator or expansion-tank cap while hot, and do not restart until the cause has been found.';

const S = (q: string, value = 'yes') => ({ q, value });
const FUEL_SW = '(?:mafuta|dizeli|disel|diseli|diesel|petroli|oili|fueli|fuel)';

/** Order = order of the safety screen; text-only STOPs last. */
export const TEXT_TRIGGERS: TextTrigger[] = [
  {
    id: 'alarm', screen: S('alarm', 'shutdown'),
    re: /\bshut\s?-?down\b|\bshut (itself )?down\b|\btripped\b|\btrips?\b(?! (to|the) (breaker )?(on|off))|protective alarm|\bprotection (has )?operated\b|\bE-?stop(ped)?\b(?! (is )?released)/i,
    sw: /\bimezima (yenyewe|ghafla|pekee)\b|\balarm\b[^.]{0,25}\bimezima\b|\bimetrip\w*/i,
  },
  {
    id: 'knock', screen: S('knock'),
    re: /\bknock\w*|\bknok\w*|\bbearing\w* (noise|knock\w*|rumbl\w*|fail\w*|damage\w*|worn)|\bbig[\s-]?end\b|\bmain bearing\w*|\bcon(necting)?[\s-]?rod\b|\bthrown a rod\b/i,
    sw: /\b\w*gong\w*\b|\b\w*bisha\b|\bkelele\b[^.]{0,25}\bndani ya injini\b/i,
  },
  {
    id: 'metal', screen: S('metal'),
    re: /\bmetal\w*\b[^.]{0,30}\b(oil|filter|sump|dipstick)\b|\b(oil|filter|sump|dipstick)\b[^.]{0,30}\bmetal\w*|\bglitter\w*|\bswarf\b|\b(brass|bronze|alumin\w*|steel) (flakes|particles|shavings)/i,
    sw: /\b(chuma|vyuma|vipande vya chuma)\b[^.]{0,30}\b(oili|mafuta|filter|filta)\b|\b(oili|mafuta|filta)\b[^.]{0,30}\b(chuma|vyuma)\b/i,
  },
  {
    id: 'milkyOil', screen: S('milkyOil'),
    re: /\bmilky\b|\bmilk\w*\b[^.]{0,25}\boil\b|\boil\b[^.]{0,40}\bmilk\w*|mayonnaise|\bcoffee with milk\b|\b(coolant|water|antifreeze) in (the )?(engine )?oil\b|\boil\b[^.]{0,20}\bemulsi\w*/i,
    sw: /\b(oili|mafuta)\b[^.]{0,30}\b(maziwa|meupe|nyeupe|kama chai)\b|\bmaji\b[^.]{0,15}\b(kwa|ndani ya|kwenye)\s+(oili|mafuta)\b/i,
  },
  {
    id: 'coolantCylinders', screen: S('coolantCylinders'),
    re: /\b(coolant|water) in (the )?(cylinders?|combustion|chamber|bores?)\b|\bhydro(static|-|\s)?lock\w*|\bhydraulic(ally)? lock\w*|\bwhite smoke\b[^.]{0,60}\b(coolant|water)\b|\b(coolant|water)\b[^.]{0,60}\bwhite smoke\b|\bsweet\w*[^.]{0,20}\b(smell|exhaust)\b|\b(coolant|water)\b[^.]{0,25}\b(loss|losing|lost|disappear\w*|vanish\w*|keeps? (going down|dropping)|dropping|going down)\b/i,
    sw: /\bmoshi mweupe\b|\bmaji ya (radiator|rejeta)\b[^.]{0,25}\b(yanapotea|yanaisha|yamepotea|yameisha|yanapungua)\b/i,
  },
  {
    id: 'overspeed', screen: S('overspeed'),
    re: /\bover[\s-]?spe(e)?d\w*|\brun(ning|s)?[\s-]?away\b|\bran away\b|\bover[\s-]?rev\w*|\bracing\b|\brevving\b|\brev\w*\s+(up\s+)?(uncontroll\w*|wild\w*|high|too high|by itself)|\b(won'?t|wont|will not|can'?t|cannot|doesn'?t|does not|refuses to)\s+(shut|switch|turn)\s*(it\s+|itself\s+)?off\b|\b(won'?t|wont|will not|can'?t|cannot|doesn'?t|does not|fails? to|refuses to)\s+stop\b|\bkeeps? (running|revving|accelerating) (after|when|even)/i,
    sw: /\bhaizim\w*|\bimekataa kuzima\b|\bhaiwezi kuzima\b|\bhaitaki kuzima\b|\binarev\w*|\bina-?rev\w*|\binakimbia sana\b|\bmwendo (mkali|mwingi) sana\b/i,
  },
  {
    id: 'seized', screen: S('seized'),
    re: /\bseiz\w*|\bsiez\w*|\b(won'?t|wont|will not|cannot|can'?t|doesn'?t|does not)\s+(turn|bar|rotate|move)\b(?!\s+(on|off)\b)|\blocked up\b|\bengine (is )?locked\b|\bjammed\b/i,
    sw: /\bimekwama\b|\bimejam\w*|\bhaizunguki\b|\bimeshika\b(?!\s+moto)/i,
  },
  {
    id: 'battery', screen: S('battery'),
    re: /\bbatter(y|ies)\b[^.]{0,40}\b(hot|swollen|swell\w*|bulg\w*|gassing|gas\w*|boil\w*|spew\w*|smok\w*|hiss\w*|rotten[\s-]?egg|leak\w*|crack\w*)\b|\b(hot|swollen|bulging|gassing|boiling|smoking|hissing)\b[^.]{0,20}\bbatter(y|ies)\b|\brotten[\s-]?egg/i,
    sw: /\bbetri\b[^.]{0,30}\b(\w*fura\w*|\w*vimba\w*|moto|\w*chemk\w*|inanuka|inatoa moshi|imepasuka|inavuja)\b/i,
  },
  {
    id: 'burning', screen: S('burning'),
    re: /\bburn\w* (smell|odou?r|plastic|rubber|insulation)|\bsmell\w*[^.]{0,20}\bburn\w*|\barc(ing|s|ed)?\b|\bflash\w*[^.]{0,20}\b(panel|terminal|breaker|cable)|\bsparks?\b|\bsparking\b|\bsmok\w*\b[^.]{0,40}\b(alternator|panel|wiring|wire|cable|breaker|avr|winding|terminal|controller|charger|control)s?\b|\b(alternator|panel|wiring|wire|cable|breaker|avr|winding|terminal|controller|charger)s?\b[^.]{0,40}\b(smok\w*|scorch\w*|melt\w*|charr\w*)|\bmelt(ed|ing)\b|\bscorch\w*|\bflames?\b|\bon fire\b|\bcaught fire\b|(?<!\b(won'?t|wont|not|no|doesn'?t|never|fails? to|mis|will not)\s)\bfire\b(?!\s+(pump|up|it up|alarm panel))/i,
    sw: /\bmoshi\b[^.]{0,30}\b(alternator|altaneta|panel|paneli|waya|wire|kebo|cable|kontrola|controller|breaker|betri|avr|swichi)\b|\b(inawaka|imewaka|imeshika moto|moto umewaka|kuungua|imeungua|inaungua|cheche|inatoa cheche|harufu ya (kuungua|moto|plastiki))\b|\bmoto\b[^.]{0,20}\b(canopy|paneli|panel|alternator|waya)\b/i,
  },
  {
    id: 'fuelLeak', screen: S('fuelLeak'),
    re: /\b(fuel|diesel)\b[^.]{0,25}\b(leak\w*|spray\w*|drip\w*|spill\w*|weep\w*|pour\w*|wet|everywhere|pool\w*|puddle\w*)\b|\b(leak\w*|spray\w*|drip\w*|spill\w*)\b[^.]{0,25}\b(fuel|diesel)\b|\b(fuel|diesel)\s+(line|pipe|hose|tank|filter)\b[^.]{0,30}\b(crack\w*|burst|broke\w*|split|loose)\b|\bsmell\w*\s+(of\s+)?(diesel|fuel)\b/i,
    sw: new RegExp(`\\b\\w*vuja\\w*\\b[^.]{0,30}\\b${FUEL_SW}\\b|\\b${FUEL_SW}\\b[^.]{0,30}\\b\\w*vuja\\w*\\b|\\b${FUEL_SW}\\b[^.]{0,20}\\b(yanamwagika|inamwagika|imemwagika|kila mahali)\\b`, 'i'),
  },
  {
    id: 'crankcase', screen: S('crankcase'),
    re: /\bcrankcase (pressure|explosion|over[\s-]?pressure)|\bbreather\b[^.]{0,20}\b(blow\w*|smok\w*|puff\w*|spit\w*)|\bblow[\s-]?by\b|\bdipstick\b[^.]{0,20}\b(blow\w*|pushed out|popp\w*)/i,
    sw: /\bdipstick\b[^.]{0,20}\b(inarushwa|imerushwa|inatoka)\b|\bbreather\b[^.]{0,20}\bmoshi\b/i,
  },
  { id: 'reversePower', screen: S('reversePower'), re: /\breverse[\s-]?power\b|\bmotoring\b/i },
  {
    id: 'earthFault', screen: S('earthFault'),
    re: /\bearth[\s-]?(fault|leakage)\b|\bground[\s-]?fault\b|\belectric(al)? shock\b|\bshock(ed)?\b[^.]{0,25}\b(frame|panel|canopy|set|me|him|her|someone|body)\b|\b(got|get|getting|felt) (a )?shock\b|\btingl\w*|\b(frame|chassis|canopy|enclosure|body)\b[^.]{0,15}\b(is )?live\b|\blive\b[^.]{0,10}\b(frame|chassis|canopy|enclosure)\b|\belectrocut\w*|\binsulation (fail\w*|fault|breakdown)/i,
    sw: /\bshoti\b|\b\w*shtu\w*\b|\bumeme\b[^.]{0,30}\b(mwili|bodi|body|canopy|kanopi|fremu|frame|unashika|ulinishika|inashika)\b|\binashock\w*|\bimenishock\w*/i,
  },
  // Not on the safety screen: the words alone raise an unconditional STOP (2026-11-25 review S1, S14, S15).
  {
    id: 'lowOilPressure', message: LOW_OIL_STOP,
    re: /\b(low|no|lost|losing|loss of|falling|dropp?(ing|ed)?|zero|poor|bad)\s+(engine\s+)?oil[\s-]?pres\w*|\boil[\s-]?pres\w*\b[^.]{0,30}\b(low|drop\w*|fall\w*|zero|lost|los\w*|alarm|warning|shut\w*|trip\w*|light|lamp|fault|fail\w*|nil|none|gone)\b|\boil pres\w* switch\b|\blop\b|\blow oil\b(?!\s+level)/i,
    sw: /\bshinikizo\b[^.]{0,40}\b(chini|limeshuka|limepungua|imeshuka|dogo|hakuna|sifuri)\b|\bpresha\b[^.]{0,40}\b(chini|imeshuka|imepungua|hakuna|sifuri|oili|mafuta)\b|\b(oili|mafuta)\b[^.]{0,20}\bpresha\b/i,
  },
  {
    id: 'overheating', message: OVERHEAT_STOP,
    re: /over\s?-?h\w*t\w*|\bover[\s-]?temp\w*|\b(high|rising|hot)\s+(engine\s+|coolant\s+|water\s+|jacket\s+water\s+)?(coolant|water|engine|jacket)?\s*temp\w*|\btemp\w*\b[^.]{0,30}\b(high|red|alarm|warning|hot|rising|climb\w*|shut\w*|trip\w*|max\w*|too)\b|\b(too|very|getting|running|extremely|really|so|super)\s+hot\b|\b(hct|het|hwt|hcta|hwta)\b|\bin the red\b|\b(radiator|coolant|engine|water)\b[^.]{0,20}\bboil\w*|\bboil\w* over\b|\bsteam\w*\b[^.]{0,30}\b(radiator|engine|coolant|header|expansion|bonnet|canopy)\b/i,
    sw: /\bjoto\b|\b\w*chemk\w*|\b\w*chemsh\w*|\binjini\b[^.]{0,25}\bmoto\b|\bmoto sana\b|\bina-?overh\w*|\bime-?overh\w*/i,
  },
];

// ── Misspellings: edit distance to key terms ─────────────────────────────────
// Terms whose near neighbours are ordinary words are left out on purpose (rating→racing, spares→sparks,
// frames→flames, sized→seized, stock→shock, leads→leaks, dropping→dripping): those are matched exactly.
const KEY_TERMS = [
  'overheating', 'overheat', 'overheated', 'overheats', 'temperature', 'pressure', 'knocking', 'knocks', 'bearing', 'leaking',
  'smoke', 'smoking', 'burning', 'burnt', 'overspeed', 'runaway', 'battery', 'swollen', 'coolant', 'alternator',
  'diesel', 'milky', 'crankcase', 'revving', 'gassing', 'bulging', 'melted',
  'radiator', 'boiling', 'electrocuted', 'tingling', 'hydraulic', 'mayonnaise', 'scorched', 'shutdown',
];
const TERM_SET = new Set(KEY_TERMS);

/** Damerau-Levenshtein distance (optimal string alignment), stopping early above `max`. */
export function editDistance(a: string, b: string, max = 2): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    let rowMin = Infinity;
    for (let j = 1; j <= b.length; j++) {
      const c = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      rowMin = Math.min(rowMin, d[i][j]);
    }
    if (rowMin > max) return max + 1;
  }
  return d[a.length][b.length];
}

/** The text with each misspelt key term replaced by the term ("overheting" → "overheating"). */
export function correctSpelling(text: string): string {
  return text.replace(/[A-Za-z]+/g, (w) => {
    const lw = w.toLowerCase();
    if (lw.length < 5 || TERM_SET.has(lw)) return w;
    const max = lw.length >= 8 ? 2 : 1;
    let best: string | null = null;
    let bestD = max + 1;
    for (const t of KEY_TERMS) {
      if (t[0] !== lw[0]) continue;
      const dd = editDistance(lw, t, max);
      if (dd < bestD) { bestD = dd; best = t; }
    }
    return best && bestD <= max ? best : w;
  });
}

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
  const raw = texts.filter((t): t is string => typeof t === 'string' && t.trim() !== '').join('\n').slice(0, 20_000);
  const text = raw.replace(/[‘’ʼ`´]/g, "'");
  const fixed = correctSpelling(text);
  const screen: Answers = {};
  const messages: DetectedStops['messages'] = [];
  if (!text) return { screen, messages };
  for (const t of TEXT_TRIGGERS) {
    if (!(t.re.test(text) || t.re.test(fixed) || (t.sw ? t.sw.test(text) : false))) continue;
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
