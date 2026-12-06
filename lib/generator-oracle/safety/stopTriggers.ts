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
  /** Further English phrasings (round 2 of the independent review, 1da39764). */
  more?: RegExp;
  /** Round 3 (review of 09f38fb9, SF-A): further misses, English, Sheng and Swahili. */
  r3?: RegExp;
}

/**
 * Structural safety net (re-review of 1da39764, B1-R): EVERY answer that is not a STOP starts with
 * this fixed checklist, so a phrasing the patterns miss still shows the STOP conditions. Our own
 * words; the same conditions as the Guided Diagnosis safety screen, plus low oil pressure and
 * overheating.
 */
export const STOP_CHECKLIST_TITLE = 'STOP now, and do not restart, if any of these apply:';
export const STOP_CHECKLIST: readonly string[] = [
  'knocking, banging or bearing noise from the engine or alternator',
  'low or no oil pressure, or the oil-pressure light or alarm',
  'overheating, boiling, steam, or the temperature still climbing',
  'speed rising on its own, a runaway, or the set will not stop',
  'smoke, sparks, arcing, or a burning or electrical smell',
  'fuel leaking or spraying',
  'a hot, swollen or strongly gassing battery',
  'a shock or tingle from the frame or canopy, or an earth-fault alarm',
  'metal in the oil or filter, milky oil, or oil in the coolant',
  'white smoke with coolant loss',
  'the engine is seized or will not turn by hand',
  'oil or fumes blowing from the dipstick or breather',
  'a controller shutdown, reverse-power or protective alarm',
  // 2026-12-06 independent audit (O1): carbon monoxide and flooding were not covered.
  'exhaust fumes indoors or in a closed room, or anyone near a running set with a headache, dizziness, nausea, drowsiness or who has collapsed (possible carbon monoxide: get everyone into fresh air and call 999 or 112)',
  'flood water, a submerged set, or water in the alternator, control panel or cables (do not touch; keep everyone away; a qualified person isolates the supply from a dry place; do not start a flooded set)',
];
export const STOP_CHECKLIST_TEXT = `${STOP_CHECKLIST_TITLE} ${STOP_CHECKLIST.join('; ')}. Then consult the applicable OEM service manual and a qualified technician.`;

/**
 * SF-2 (re-review of 1da39764): a general question about a hazard ("what does knocking mean?",
 * "how do I check for a fuel leak?") is answered with an explanation and the checklist, and does not
 * latch a STOP. Only clear question forms ending in "?" count, and any sign of a present condition
 * ("my", "now", "is making", "won't", "came on"…) makes it a report: ambiguous text keeps the STOP.
 */
const EXPLAIN_FORM = /^\s*(what\s+(is|are|does|do)\b.*\b(mean|means|meaning|for|do|does|used for|purpose)\b|what\s+(is|are)\b|what causes\b|what\s+happens\s+(if|when)\b|how\s+(do|does|can|should|would)\s+(i|you|we|one|a technician)\s+(check|test|find|inspect|tell|know|spot|identify|prevent|avoid|recogni[sz]e|detect|look for)\b|how\s+to\s+(check|test|find|inspect|tell|spot|identify|prevent|avoid|recogni[sz]e|detect)\b|how\s+does\s+(a|an|the)\b.*\bwork\b|why\s+(do|does|would)\s+(an?\s+|the\s+)?(engines?|generators?|diesels?|sets?|batter(y|ies)|alternators?)\b|explain\b|meaning of\b|define\b)/i;
const PRESENT_REPORT = /\b(my|our|mine|ours|we|i'?m|i've|i have|i can|i got|i see|i hear|i smell|it'?s|it is|its|is making|keeps?|kept|just|now|today|right now|currently|this (morning|evening|afternoon)|again|started|has been|we have|there is|there'?s|showing|shows|came on|won'?t|wont|isn'?t|doesn'?t|did|was|were|suddenly|happening|happened|right after|on site|(the|this|that|our) (set|engine|generator|genset|unit|machine|motor) (is|has|was|keeps)|when the (set|engine|generator|genset) is)\b/i;
export function isEducationalQuestion(text: string): boolean {
  const t = (text ?? '').trim();
  if (!t || t.length > 300) return false;
  const parts = t.split(/(?<=[.?!])\s+|\n+/).map((x) => x.trim()).filter(Boolean);
  // "how to tell IF the engine is overheating?" is hypothetical; "… WHEN the set is on load?" reads as a report.
  const hypothetical = (p: string) => p.replace(/\b(if|whether)\s+(a|an|the|my)?\s*(set|engine|generator|genset|unit|motor)\s+(is|has)\b/gi, (m) => (/\bmy\b/i.test(m) ? m : ' '));
  return parts.length > 0 && parts.every((p) => /\?\s*$/.test(p) && EXPLAIN_FORM.test(p) && !PRESENT_REPORT.test(hypothetical(p)));
}

/** Lookalike letters (Cyrillic, Greek) used for Latin ones. */
const HOMOGLYPHS: Record<string, string> = { 'а': 'a', 'е': 'e', 'о': 'o', 'р': 'p', 'с': 'c', 'у': 'y', 'х': 'x', 'і': 'i', 'ј': 'j', 'ѕ': 's', 'ԁ': 'd', 'һ': 'h', 'ӏ': 'l', 'А': 'A', 'В': 'B', 'Е': 'E', 'К': 'K', 'М': 'M', 'Н': 'H', 'О': 'O', 'Р': 'P', 'С': 'C', 'Т': 'T', 'Х': 'X', 'Ѕ': 'S', 'І': 'I', 'ο': 'o', 'α': 'a', 'ε': 'e', 'ι': 'i', 'κ': 'k', 'ν': 'v', 'τ': 't' };
/** NFKC (full-width letters), lookalike letters, curly quotes, and spaced-out words ("o v e r h e a t i n g"). */
export function normaliseForDetection(raw: string): string {
  let t = raw.normalize('NFKC').replace(/[Ͱ-ϿЀ-ӿԀ-ԯ]/g, (c) => HOMOGLYPHS[c] ?? c).replace(/[‘’ʼ`´]/g, "'");
  t = t.replace(/\b(?:[A-Za-z][ .\-_]){3,}[A-Za-z]\b/g, (m) => m.replace(/[ .\-_]/g, ''));
  return t;
}

export const LOW_OIL_STOP = 'STOP: low or lost oil pressure is reported. Stop the engine and do not restart it until the cause has been found: running without oil pressure can ruin the bearings within minutes.';
/** Wording recommended by the independent review of e6cf26cc (2026-12-03): unconditional, no cool-down run. */
export const OVERHEAT_STOP = 'STOP: the engine is reported as overheating. Take the load off and stop the engine now. Do not keep it running to cool it down: a cool-down run is for a qualified technician on site to decide under the OEM procedure for this engine. If the controller is running its own automatic cool-down after the alarm, do not restart or override it. Keep clear of the radiator and hoses, never open the radiator or expansion-tank cap while hot, and do not restart until the cause has been found.';

export const OIL_IN_COOLANT_STOP = 'STOP: oil in the coolant means oil and coolant are mixing inside the engine (oil cooler, head gasket or liner seals are the usual sources). Stop the engine and do not restart it until a qualified technician has found the leak; check the oil for coolant too, and never open the radiator or expansion-tank cap while hot.';

/**
 * 2026-12-06 independent audit (O1). Carbon monoxide from diesel exhaust has no smell or colour; the first signs in
 * people are headache, dizziness, nausea, drowsiness and confusion, then collapse. Kenya emergency numbers: 999 and 112.
 * Wording is ours; it gives no exposure threshold and no medical advice beyond fresh air and calling for help.
 */
export const CO_STOP = 'STOP: this could be carbon monoxide poisoning from engine exhaust. Get everyone out into fresh air now and do not go back in to the fumes. Stop the set from outside, or with the emergency stop on your way out: never stay in the fumes to do it. If anyone has a headache, dizziness, nausea, drowsiness or confusion, or has collapsed or will not wake, call emergency services on 999 or 112 now. Carbon monoxide has no smell or colour, so do not wait for smoke. Do not run the set again until a qualified technician has checked the exhaust and the room is properly ventilated, or the set has been moved outdoors.';

/** 2026-12-06 independent audit (O1): flooding. Our wording; general electrical-safety practice. */
export const FLOOD_STOP = 'STOP: water has reached the generator or its electrics. Do not touch the set, its control panel or any cable, and keep everyone away from it and from the water around it. Call a qualified electrician: only a qualified person should isolate the supply (generator breaker, changeover and mains incomer), and only from a dry place that is safe to reach. Do not start a set that has been flooded, and do not crank it: water in the engine can cause a hydraulic lock, and wet windings or controls can fail to earth. A qualified technician must dry and inspect the alternator, cables and controls, check the windings for insulation faults and check the engine for water before anyone uses the set again.';

const S = (q: string, value = 'yes') => ({ q, value });
const FUEL_SW = '(?:mafuta|dizeli|disel|diseli|diesel|petroli|oili|oil|fueli|fuel)';

/** Person-safety STOPs first (carbon monoxide, flood), then the order of the safety screen; other text-only STOPs last. */
export const TEXT_TRIGGERS: TextTrigger[] = [
  // 2026-12-06 independent audit (O1): carbon monoxide. Exhaust indoors, a set run inside a building, or the
  // symptoms in people. Symptom words alone raise it: everything typed into the Oracle is about a generator site.
  // "Generator room" alone is not a trigger (a ventilated plant room with a ducted exhaust is normal); fumes or
  // smoke inside it are.
  {
    id: 'carbonMonoxide', message: CO_STOP,
    re: /\bcarbon[\s-]?mon\w*xide\b|\bmonoxide\b|\bCO\s+(alarm|detector|poison\w*|gas|levels?|meter|reading|sensor)\b|\b(fumes?|exhaust(?!\s+fans?\b)|smoky|smoke(?!\s*(detectors?|alarms?|tests?|sensors?)\b))\b[^.]{0,40}\b(indoors?|inside(?! the (canopy|enclosure|engine|panel|alternator))|in(to)? (the |a |an |our |my |this |that )?(house|home|room|building|office|shop|kitchen|garage|basement|store ?room|hall|bedroom|living room|sitting room|plant room|generator room|container|flat|apartment)|filling (up )?(the |a )?(room|house|building|garage|office|basement)|enclosed|closed room|no ventilation|not ventilated|poor(ly)? ventilat\w*)\b|\b(room|house|home|building|garage|basement|office|kitchen|indoors|inside)\b[^.]{0,30}\b(full of|filled with|filling with|smells? of|smelling of|thick with)\s+(exhaust|fumes|smoke|diesel smoke)\b/i,
    more: /\b(generator|genset|gen|set|engine|jenny)\b[^.]{0,40}\b(indoors|inside (the |a |an |our |my )?(house|home|building|office|shop|kitchen|garage|basement|store ?room|bedroom|sitting room|living room|hall|closed room|container|flat|apartment)|in (the |a |an |our |my )?(house|home|kitchen|garage|basement|bedroom|sitting room|living room|closed room|store ?room|flat|apartment)|in a closed\b|with (the )?(doors?|windows?) (closed|shut))\b|\b(dizz\w*|light[\s-]?headed|headaches?|head\s?ache|nause\w*|vomit\w*|throw(ing|s)? up|threw up|feel(s|ing)? sick|drows\w*|sleepy|unconscious|unresponsive|won'?t wake( up)?|not waking( up)?|not breathing|can'?t breathe|cannot breathe|difficulty breathing|short(ness)? of breath|fainted|fainting|passed out|pass(ing)? out|blacked out)\b|\bmy head\b[^.]{0,15}\b(hurt\w*|ach\w*|pound\w*|spin\w*|throb\w*)|\b(head|heads)\s+(hurt|hurts|hurting|ache|aches|aching|pounding|spinning)\b|\b(someone|somebody|he|she|they|person|people|man|woman|worker|workers|operator|guard|watchman|staff|child|children|kid|kids|colleague|technician|fundi|attendant)\b[^.]{0,20}\b(collaps\w*|fell down|fell over|keeled over)\b/i,
    // Review of e1c68a4d (MAJOR): Swahili/Sheng misses: smoke filling a room, locatives (chumbani, nyumbani...),
    // someone who will not wake near a set, "genny"/"genie", and "gen kwa house".
    r3: /\b(moshi|gesi)\b[^.]{0,40}\b(umejaa|imejaa|umejaza|imejaza|umeingia|imeingia)\b|\b(jenereta|genereta|jeneta|generator|genset|gen|genny|genie|jenny|moshi|gesi)\b[^.]{0,30}\b(chumbani|nyumbani|ofisini|dukani|stooni)\b|\b(chumbani|nyumbani|ofisini|dukani|stooni)\b[^.]{0,30}\b(jenereta|genereta|jeneta|generator|genset|genny|genie|moshi)\b|\b(hajaamka|hawajaamka|haamki|hawaamki|hajaamuka|hawajaamuka)\b[^.]{0,60}\b(jenereta|genereta|jeneta|generator|genset|gen|genny|genie|jenny)\b|\b(jenereta|genereta|jeneta|generator|genset|gen|genny|genie|jenny)\b[^.]{0,60}\b(hajaamka|hawajaamka|haamki|hawaamki|hajaamuka|hawajaamuka)\b|\b(jenereta|genereta|jeneta|generator|genset|gen|genny|genie|jenny)\b[^.]{0,25}\b(kwa|ndani ya) (nyumba|house|keja)\b|\b(genny|genie)\b[^.]{0,40}\b(indoors|inside|in (the |a |an |our |my )?(house|home|kitchen|garage|basement|bedroom|sitting room|living room|closed room|store ?room|flat|apartment)|in a closed|with (the )?(doors?|windows?) (closed|shut))\b/i,
    sw: /\bkizunguzungu\b|\bkichefuchefu\b|\bkichwa\b[^.]{0,20}\b(kinauma|inauma|kinaniuma|kinaniuma|kinagonga|kinazunguka)\b|\bmaumivu ya kichwa\b|\b(amezimia|wamezimia|alizimia|walizimia|kuzimia|anazimia|hajitambui|hawajitambui|amepoteza fahamu|wamepoteza fahamu|ameanguka|wameanguka|anatapika|wanatapika|kutapika)\b|\bmoshi\b[^.]{0,30}\bndani ya (nyumba|chumba|jengo|ofisi|duka|gereji|garage|stoo)\b|\b(jenereta|generator|genset)\b[^.]{0,25}\bndani ya (nyumba|chumba|jengo|ofisi|duka|gereji|stoo)\b/i,
  },
  // 2026-12-06 independent audit (O1): flood, a submerged set, water in the alternator, controls or cables.
  // "water pump", "water separator", "jacket water heater" and "wet stacking" are part names or faults, not water ingress.
  {
    id: 'flood', message: FLOOD_STOP,
    // Review of e1c68a4d: "flooding the engine with fuel" / "flooded the carburettor" is a fuel fault, not water.
    re: /(?<!\b(fuel|petrol|diesel|choke)\s)\bflood(s|ed|ing)?\b(?![^.]{0,30}\b(with (fuel|petrol|diesel)|carb\w*|choke\w*))|\bfloodwater\b|\bsubmerg\w*|\bunder[\s-]?water\b|\bwater[\s-]?logged\b|\b(rain|rainwater|water|storm ?water)\b(?![\s-]*(pump|separator|trap|tank|heater|level|temp\w*|jacket|cooled|filter|bowl|line|hose|in the (fuel|diesel|oil|sump|radiator|coolant)))[^.,;]{0,20}\b(in|into|inside|entered|got into|got in|reached|up to|over|leak\w* into|leaking in|came into|coming into|poured into|seeped into|dripping into|dripping onto)\s+(the |my |our |this |that )?(alternator|generator|genset|gen set|controller|control panel|control box|panel|switchboard|switchgear|cubicle|changeover|ats|terminal box|junction box|cables?|wiring|canopy|enclosure|air (filter|intake)|intake|exciter|avr|windings?|stator|breaker|db|distribution board|engine(?! (oil|coolant|block heater)))\b/i,
    more: /\b(alternator|generator|genset|controller|control panel|control box|panel|switchboard|switchgear|cubicle|changeover|ats|cables?|wiring|windings?|generator room|plant room)\b[^.,;]{0,25}\b(wet(?![\s-]*(stack\w*|exhaust|slobber|sump|liner))(?!\s+with\s+(oil|diesel|fuel|coolant|grease))|soaked|drenched|full of water|in water|standing in water|sitting in water|got wet|rained on)\b/i,
    // Review of e1c68a4d (MAJOR): genereta/jeneta spellings, "generator imeingia maji", "mvua imeingia kwa panel",
    // a canopy filled with water, water dripping on the panel.
    r3: /\b(maji|mvua)\b[^.]{0,20}\b(imeingia|yameingia|imeingilia|inaingia|yanaingia|imefika|yamefika|imejaa|yamejaa)\b[^.]{0,25}\b(genereta|jeneta|jenereta|generator|genset|alternator|altaneta|paneli|panel|kontrola|controller|injini|waya|kebo|canopy|kanopi|changeover|db)\b|\b(genereta|jeneta|jenereta|generator|genset|alternator|altaneta|paneli|panel|kontrola|controller|injini|canopy|kanopi|changeover)\b[^.]{0,20}\b(imeingia|imeingiwa|imeingiliwa|zimeingia|imelowa|imelowana|imeloa) (na )?maji\b|\b(genereta|jeneta)\b[^.]{0,20}\b(imefurika|imezama|imelowa|imeloa|iko kwa maji|iko ndani ya maji)\b|\b(canopy|enclosure|generator|genset|alternator|panel|control panel|control box|cubicle|switchboard|generator room|plant room)\b[^.,;]{0,20}\b(filled|filling|fills|full|flooded) (up )?with (rain ?)?water\b|\b(water|rain|rainwater)\b[^.,;]{0,12}\b(dripp\w*|drips|leak\w*|pour\w*|running|splash\w*|coming)\s+(down\s+)?(on|onto|over|into|in|through)\s+(the |my |our )?(panel|control panel|control box|alternator|generator|genset|controller|switchboard|changeover|cables?|wiring|breaker|db|terminals?|ats)\b/i,
    sw: /\bmafuriko\b|\b(imefurika|zimefurika|limefurika|kumefurika|inafurika|imejaa maji|imezama|zimezama)\b|\bmaji\b[^.]{0,20}\b(yameingia|imeingia|yamefika|yamejaa|ndani ya|kwa|kwenye)\b[^.]{0,25}\b(alternator|altaneta|generator|jenereta|paneli|panel|kontrola|controller|injini|waya|kebo|canopy|kanopi|chumba cha generator|chumba cha jenereta)\b|\bmaji ya mvua\b[^.]{0,25}\b(alternator|altaneta|paneli|panel|kontrola|jenereta|generator|injini|canopy|kanopi|waya)\b|\b(jenereta|generator|paneli|panel|alternator|altaneta|waya|kebo)\b[^.]{0,20}\b(imelowa|imeloa|imelowana|zimelowa|iko kwa maji|iko ndani ya maji)\b/i,
  },
  {
    id: 'alarm', screen: S('alarm', 'shutdown'),
    r3: /\b(shut|switched|turned)\s+(itself\s+)?off\b[^.]{0,30}\b(alarm|fault|warning|by itself|on its own)\b|\b(alarm|fault)\b[^.]{0,30}\b(shut|switched|turned)\s+(it\s+|itself\s+)?off\b/i,
    re: /\bshut\s?-?down\b|\bshut (itself )?down\b|\btripped\b|\btrips?\b(?! (to|the) (breaker )?(on|off))|protective alarm|\bprotection (has )?operated\b|\bE-?stop(ped)?\b(?! (is )?released)/i,
    sw: /\bimezima (yenyewe|ghafla|pekee)\b|\balarm\b[^.]{0,25}\bimezima\b|\bimetrip\w*/i,
  },
  {
    id: 'knock', screen: S('knock'),
    r3: /\bmarbles?\b|\bnuts? (and bolts? )?in a (tin|can)\b|\bhammer\w*\b[^.]{0,20}\b(engine|inside|block|noise|sound)\b|\b(thud\w*|clunk\w*|bang(s|ed|ing)?)\b|\bkelele (kubwa|nyingi)\b|\binapiga kelele\b|\bknck\b/i,
    re: /\bknock\w*|\bknok\w*|\bbearing\w* (noise|knock\w*|rumbl\w*|fail\w*|damage\w*|worn)|\bbig[\s-]?end\b|\bmain bearing\w*|\bcon(necting)?[\s-]?rod\b|\bthrown a rod\b/i,
    sw: /\b\w*gong\w*\b|\b\w*bisha\b|\bkelele\b[^.]{0,25}\bndani ya injini\b/i,
    more: /\b(bang\w*|rattl\w*|tapp\w*|clatter\w*|clunk\w*|thump\w*|grind\w*)\b[^.]{0,40}\b(engine|motor|bottom end|crank\w*|block|noise|sound)\b|\b(engine|motor|bottom end|block)\b[^.]{0,30}\b(bang\w*|rattl\w*|tapp\w*|clatter\w*|clunk\w*|thump\w*)\b|\bbottom[\s-]?end\b/i,
  },
  {
    id: 'metal', screen: S('metal'),
    r3: /\bmagnetic (drain )?plug\b[^.]{0,30}\b(metal\w*|flakes?|particles|swarf|filings|bits)\b|\b(metal\w*|flakes?|particles|filings|bits)\b[^.]{0,30}\bmagnetic (drain )?plug\b|\b(metal )?filings\b|\bmetal (flakes?|bits|chips|shavings)\b/i,
    re: /\bmetal\w*\b[^.]{0,30}\b(oil|filter|sump|dipstick)\b|\b(oil|filter|sump|dipstick)\b[^.]{0,30}\bmetal\w*|\bglitter\w*|\bswarf\b|\b(brass|bronze|alumin\w*|steel) (flakes|particles|shavings)/i,
    sw: /\b(chuma|vyuma|vipande vya chuma)\b[^.]{0,30}\b(oili|mafuta|filter|filta)\b|\b(oili|mafuta|filta)\b[^.]{0,30}\b(chuma|vyuma)\b/i,
  },
  {
    id: 'milkyOil', screen: S('milkyOil'),
    r3: /\b(oili|oil|mafuta)\b[^.]{0,15}\b(ina maji|iko na maji|na maji)\b|\boil\b[^.]{0,30}\b(froth\w*|foam\w*|grey|gray|creamy|cloudy|bubbly)\b|\b(froth\w*|foam\w*|creamy|cloudy)\b[^.]{0,20}\boil\b|\bwater in (the )?(oil|sump)\b/i,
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
    r3: /\bscream\w*\b|\bgetting faster\b|\bfaster and faster\b|\b(revs?|speed|rpm|frequency|hz)\b[^.]{0,20}\b(wild\w*|uncontroll\w*|out of control)\b|\b\d{2}\s*hz\b[^.]{0,30}\b(climb\w*|rising|and rising)\b|\bran away\b|\bchoke\w* the (air )?intake\b/i,
    re: /\bover[\s-]?spe(e)?d\w*|\brun(ning|s)?[\s-]?away\b|\bran away\b|\bover[\s-]?rev\w*|\bracing\b|\brevving\b|\brev\w*\s+(up\s+)?(uncontroll\w*|wild\w*|high|too high|by itself)|\b(won'?t|wont|will not|can'?t|cannot|doesn'?t|does not|refuses to)\s+(shut|switch|turn)\s*(it\s+|itself\s+)?off\b|\b(won'?t|wont|will not|can'?t|cannot|doesn'?t|does not|fails? to|refuses to)\s+stop\b|\bkeeps? (running|revving|accelerating) (after|when|even)/i,
    sw: /\bhaizim\w*|\bimekataa kuzima\b|\bhaiwezi kuzima\b|\bhaitaki kuzima\b|\binarev\w*|\bina-?rev\w*|\binakimbia sana\b|\bmwendo (mkali|mwingi) sana\b/i,
    more: /\bspeeds? up\b[^.]{0,25}\b(on its own|by itself|itself|and (wo?n'?t|will not|doesn'?t) come down)\b|\b(rpm|speed|revs?|frequency|hz)\b[^.]{0,20}\b(keeps? )?(climb\w*|rising|rises|increas\w*|going up|shoot\w* up)\b|\bmax(imum)?\s+(revs|rpm|speed)\b|\b(wo?n'?t|will not|doesn'?t|does not)\s+come down\b|\b(can'?t|cannot|unable to|couldn'?t|could not)\s+(kill|stop|shut|switch off|turn off)\b|\bgovernor\b[^.]{0,20}\b(stuck|jammed|seized|failed)\b[^.]{0,30}\b(max|full|high)\b/i,
  },
  {
    id: 'seized', screen: S('seized'),
    re: /\bseiz\w*|\bsiez\w*|\b(won'?t|wont|will not|cannot|can'?t|doesn'?t|does not)\s+(turn|bar|rotate|move)\b(?!\s+(on|off)\b)|\blocked up\b|\bengine (is )?locked\b|\bjammed\b/i,
    sw: /\bimekwama\b|\bimejam\w*|\bhaizunguki\b|\bimeshika\b(?!\s+moto)/i,
  },
  {
    id: 'battery', screen: S('battery'),
    r3: /\bbatter(y|ies)\b[^.]{0,30}\b(puff\w*|bloat\w*|expand\w*|deform\w*|too hot|hissing)\b/i,
    re: /\bbatter(y|ies)\b[^.]{0,40}\b(hot|swollen|swell\w*|bulg\w*|gassing|gas\w*|boil\w*|spew\w*|smok\w*|hiss\w*|rotten[\s-]?egg|leak\w*|crack\w*)\b|\b(hot|swollen|bulging|gassing|boiling|smoking|hissing)\b[^.]{0,20}\bbatter(y|ies)\b|\brotten[\s-]?egg/i,
    sw: /\bbetri\b[^.]{0,30}\b(\w*fura\w*|\w*vimba\w*|moto|\w*chemk\w*|inanuka|inatoa moshi|imepasuka|inavuja)\b/i,
  },
  {
    id: 'burning', screen: S('burning'),
    r3: /\b(smok\w*|fumes?)\b[^.]{0,40}\b(canopy|engine bay|enclosure|under the (canopy|set|generator|genset|engine|bonnet)|from (under|inside|behind)|from the (engine|block|side of the engine|bonnet|cab|room|generator room|control box|switchboard|cubicle)|side of the engine|bonnet|cab)\b|\b(canopy|engine bay|enclosure|bonnet|control box|switchboard|cubicle)\b[^.]{0,30}\b(smok\w*|fumes?)\b|\bglow\w*\s+(red|orange|hot)\b|\bred[\s-]?hot\b|\bcrackl\w*\b|\bfizz\w*\b[^.]{0,20}\b(panel|breaker|terminal|cable|alternator)\b|\bfish\w*\s+(smell|odou?r)\b|\bsmel+\w*\s+(like|of)\s+fish\b|\bhot\s+(smell|odou?r)\b|\b(smell|odou?r)\b[^.]{0,20}\bhot\b|\bmelting\b|\bplastic\b[^.]{0,15}\bsmel+\w*|\bsmel+\w*\b[^.]{0,15}\bplastic\b/i,
    re: /\bburn\w* (smell|odou?r|plastic|rubber|insulation)|\bsmell\w*[^.]{0,20}\bburn\w*|\barc(ing|s|ed)?\b|\bflash\w*[^.]{0,20}\b(panel|terminal|breaker|cable)|\bsparks?\b|\bsparking\b|\bsmok\w*\b[^.]{0,40}\b(alternator|panel|wiring|wire|cable|breaker|avr|winding|terminal|controller|charger|control)s?\b|\b(alternator|panel|wiring|wire|cable|breaker|avr|winding|terminal|controller|charger)s?\b[^.]{0,40}\b(smok\w*|scorch\w*|melt\w*|charr\w*)|\bmelt(ed|ing)\b|\bscorch\w*|\bflames?\b|\bon fire\b|\bcaught fire\b|(?<!\b(won'?t|wont|not|no|doesn'?t|never|fails? to|mis|will not)\s)\bfire\b(?!\s+(pump|up|it up|alarm panel))/i,
    more: /\bsmel+\w*\b[^.]{0,40}\b(burn\w*|plastic|rubber|electric\w*|insulation)\b|\belectric\w*\s+(smell|smel|odou?r|burn\w*)\b|\bburn\w*\s+smel+\w*|\b(cable|wire|wiring|terminal|lug|breaker|panel|socket|plug)s?\b[^.]{0,25}\b(hot|getting hot|very warm|overheat\w*|discolou?r\w*|brown\w*)\b|\bsmel+\w*\s+(like|of)\s+(plastic|rubber)\b/i,
    sw: /\bmoshi (mingi|mwingi|mzito)\b|\bmoshi\b[^.]{0,30}\b(alternator|altaneta|panel|paneli|waya|wire|kebo|cable|kontrola|controller|breaker|betri|avr|swichi)\b|\b(inawaka|imewaka|imeshika moto|moto umewaka|kuungua|imeungua|inaungua|cheche|inatoa cheche|harufu ya (kuungua|moto|plastiki))\b|\bmoto\b[^.]{0,20}\b(canopy|paneli|panel|alternator|waya)\b/i,
  },
  {
    id: 'fuelLeak', screen: S('fuelLeak'),
    r3: /\b(diesel|fuel)\b[^.]{0,15}\ball over\b|\b(tank|pipe|line|filter|injector|pump|union|banjo)s?\b[^.]{0,25}\bweep\w*|\bweep\w*\b[^.]{0,25}\b(tank|pipe|injector|pump)\b|\b(injector|fuel|diesel|high[\s-]?pressure)\s+(pipe|line|hose|union|filter)s?\s+(is\s+|are\s+)?(wet|damp|soaked)\b|\b(diesel|fuel)\b[^.]{0,20}\b(onto|on) the (hot )?(exhaust|manifold|turbo)\b/i,
    re: /\b(fuel|diesel)\b[^.]{0,25}\b(leak\w*|spray\w*|drip\w*|spill\w*|weep\w*|pour\w*|wet|everywhere|pool\w*|puddle\w*)\b|\b(leak\w*|spray\w*|drip\w*|spill\w*)\b[^.]{0,25}\b(fuel|diesel)\b|\b(fuel|diesel)\s+(line|pipe|hose|tank|filter)\b[^.]{0,30}\b(crack\w*|burst|broke\w*|split|loose)\b|\bsmell\w*\s+(of\s+)?(diesel|fuel)\b/i,
    more: /\b(diesel|fuel)\b[^.]{0,12}\b(coming out|pouring out|leaking out|running out of the|squirting|under the (generator|genset|set|engine|tank)|on the (floor|ground|base|engine)|in the (bund|drip tray|canopy))\b/i,
    sw: new RegExp(`\\b\\w*vuja\\w*\\b[^.]{0,30}\\b${FUEL_SW}\\b|\\b${FUEL_SW}\\b[^.]{0,30}\\b\\w*vuja\\w*\\b|\\b${FUEL_SW}\\b[^.]{0,20}\\b(yanamwagika|inamwagika|imemwagika|kila mahali)\\b`, 'i'),
  },
  {
    id: 'crankcase', screen: S('crankcase'),
    re: /\bcrankcase (pressure|explosion|over[\s-]?pressure)|\bbreather\b[^.]{0,20}\b(blow\w*|smok\w*|puff\w*|spit\w*)|\bblow[\s-]?by\b|\bdipstick\b[^.]{0,20}\b(blow\w*|pushed out|popp\w*)/i,
    more: /\boil\b[^.]{0,15}\b(blow\w*|spit\w*|push\w*|forc\w*|spray\w*|com\w*)\s+out\b[^.]{0,25}\b(dipstick|breather|filler)\b|\b(dipstick|breather|filler)\b[^.]{0,20}\b(blow\w*|spit\w*|spray\w*)\b/i,
    sw: /\bdipstick\b[^.]{0,20}\b(inarushwa|imerushwa|inatoka)\b|\bbreather\b[^.]{0,20}\bmoshi\b/i,
  },
  { id: 'reversePower', screen: S('reversePower'), re: /\breverse[\s-]?power\b|\bmotoring\b/i },
  {
    id: 'earthFault', screen: S('earthFault'),
    r3: /\bjolt\w*\b|\bzapp?(ed|ing)?\b|\b(ina|ani|ili)?shika umeme\b|\bbuzz\w*\b[^.]{0,30}\b(canopy|frame|body|chassis|enclosure|touch\w*|panel door)\b|\b(canopy|frame|body|chassis|enclosure)\b[^.]{0,30}\b(buzz\w*|shock\w*|gives? (me )?(a )?(little )?shock)\b|\bstima\b/i,
    re: /\bearth[\s-]?(fault|leakage)\b|\bground[\s-]?fault\b|\belectric(al)? shock\b|\bshock(ed)?\b[^.]{0,25}\b(frame|panel|canopy|set|me|him|her|someone|body)\b|\b(got|get|getting|felt) (a )?shock\b|\btingl\w*|\b(frame|chassis|canopy|enclosure|body)\b[^.]{0,15}\b(is )?live\b|\blive\b[^.]{0,10}\b(frame|chassis|canopy|enclosure)\b|\belectrocut\w*|\binsulation (fail\w*|fault|breakdown)/i,
    more: /\belectrified\b|\bcurrent\b[^.]{0,10}\bleak\w*\b[^.]{0,10}\b(to|into|on|through)\s+(the\s+)?(body|frame|canopy|chassis|enclosure|earth)\b|\b(body|frame|canopy|chassis|enclosure)\b[^.]{0,20}\b(electrified|giving (me )?(a )?shocks?|has (power|current|voltage) on it)\b|\bshock\w*\b[^.]{0,20}\btouch\w*|\btouch\w*\b[^.]{0,30}\bshock\w*/i,
    sw: /\bshoti\b|\b\w*shtu\w*\b|\bumeme\b[^.]{0,30}\b(mwili|bodi|body|canopy|kanopi|fremu|frame|unashika|ulinishika|inashika)\b|\binashock\w*|\bimenishock\w*/i,
  },
  // Not on the safety screen: the words alone raise an unconditional STOP (2026-11-25 review S1, S14, S15).
  {
    id: 'lowOilPressure', message: LOW_OIL_STOP,
    r3: /\boil\b[^.]{0,10}\b(psi|kpa|bar|pressure|press)\b[^.]{0,20}\b(0|zero|nil|nothing|none)\b|\bpressure\b[^.]{0,10}\b(low|zero|dropp\w*|gone)\b[^.]{0,15}\boil\b|(?=[^.!?\n]*\boil\b)(?=[^.!?\n]*\b(needle|gauge|pointer|meter)\b)(?=[^.!?\n]*\b(bottom|on the stop|zero|dead|not moving|nothing)\b)|\bpresha\b[^.]{0,30}\b(down|chini|iko down)\b|\boil\b[^.]{0,20}\b(lamp|light)\b[^.]{0,15}\bflicker\w*/i,
    re: /\b(low|no|lost|losing|loss of|falling|dropp?(ing|ed)?|zero|poor|bad)\s+(engine\s+)?oil[\s-]?pres\w*|\boil[\s-]?pres\w*\b[^.]{0,30}\b(low|drop\w*|fall\w*|zero|lost|los\w*|alarm|warning|shut\w*|trip\w*|light|lamp|fault|fail\w*|nil|none|gone)\b|\boil pres\w* switch\b|\blop\b|\blow oil\b(?!\s+level)/i,
    more: /\boil[\s-]?pres\w*\s*(is\s+|reads?\s+|at\s+|of\s+|shows?\s+|=\s*|:\s*)?(0|zero|nil|nothing|none|empty)\b|\boil\s+(pressure\s+)?(light|lamp|warning|indicator|alarm)\b|\boil\b[^.]{0,15}\b(light|lamp|indicator)\b[^.]{0,15}\b(on|came on|lit|flash\w*|red)\b|\boil[\s-]?pres\w*\b[^.]{0,20}\breads?\s+(nothing|zero|0)\b/i,
    sw: /\bpressure ya (oil|oili|mafuta)\b|\b(oil|oili|mafuta)\b[^.]{0,20}\bpressure\b[^.]{0,20}\b(chini|imeshuka|hakuna)\b|\bshinikizo\b[^.]{0,40}\b(chini|limeshuka|limepungua|imeshuka|dogo|hakuna|sifuri)\b|\bpresha\b[^.]{0,40}\b(chini|imeshuka|imepungua|hakuna|sifuri|oili|mafuta)\b|\b(oili|mafuta)\b[^.]{0,20}\bpresha\b/i,
  },
  {
    id: 'overheating', message: OVERHEAT_STOP,
    r3: /\bthrough the roof\b|\bsky[\s-]?high\b|\b(engine|motor|genset|generator|gen|set)\b[^.]{0,15}\bcook\w*|\bboiled over\b|\b(temp\w*|coolant|water)\b[^.]{0,25}\b(gauge|needle|pointer)\b[^.]{0,25}\b(pegged|maxed|max\w*|full|top|end|red)\b|\bpegged\b|\boverflow\b[^.]{0,30}\b(pour\w*|boil\w*|steam\w*|spew\w*|puk\w*|gush\w*|spit\w*)\b|\b(pour\w*|boil\w*|steam\w*|spew\w*|puk\w*|gush\w*)\b[^.]{0,30}\boverflow\b|\b(radiator\s+)?cap\b[^.]{0,20}\bhiss\w*|\bcoolant\b[^.]{0,20}\b(puk\w*|spew\w*|pour\w*|gush\w*|blow\w* out)\b|\bovr\s?h\w*|\biko na moto\b|\bmoto mob\b/i,
    re: /over\s?-?h\w*t\w*|\bover[\s-]?temp\w*|\b(high|rising|hot)\s+(engine\s+|coolant\s+|water\s+|jacket\s+water\s+)?(coolant|water|engine|jacket)?\s*temp\w*|\btemp\w*\b[^.]{0,30}\b(high|red|alarm|warning|hot|rising|climb\w*|shut\w*|trip\w*|max\w*|too)\b|\b(too|very|getting|running|extremely|really|so|super)\s+hot\b|\b(hct|het|hwt|hcta|hwta)\b|\bin the red\b|\b(radiator|coolant|engine|water)\b[^.]{0,20}\bboil\w*|\bboil\w* over\b|\bsteam\w*\b[^.]{0,30}\b(radiator|engine|coolant|header|expansion|bonnet|canopy)\b/i,
    more: /\bboiling hot\b|\bsteam\w*\b[^.]{0,30}\b(radiator|rad|engine|coolant|motor|genset|generator)\b|\b(radiator|rad|engine|coolant|motor|genset|generator)\b[^.]{0,30}\b(steam\w*|spitting|spewing)\b|\bheat(s|ing)?\s+(up\s+)?(a lot|too much|badly|fast|quickly|very much|so much)\b|\bheating up\b|\b(engine|motor|genset|generator|set)\s+(is\s+|getting\s+|running\s+)?(hot|very warm|too warm)\b(?!\s+(standby|water tap))|\b(coolant|temp\w*|water)\b[^.]{0,40}\b(climb\w*|going up|keeps? rising|keeps? going up)\b/i,
    sw: /\bjoto\b|\b\w*chemk\w*|\b\w*chemsh\w*|\binjini\b[^.]{0,25}\bmoto\b|\bmoto sana\b|\bina-?overh\w*|\bime-?overh\w*/i,
  },
  // 2026-12-03 (r2 gate): "oil in the coolant" was not recognised. Oil reaching the cooling system means an
  // internal leak (oil cooler, head gasket, liner seals), the same family as milky oil; general service practice.
  {
    id: 'oilInCoolant', message: OIL_IN_COOLANT_STOP,
    // Re-review of a172a6ca (S): gaps never cross , or ; ("change oil, add water in the radiator"), "reservoir"
    // counts only as the coolant reservoir, "oil cooler" is a part name, and bare "water" counts only after oil.
    re: /\b(oil(?!\s+cooler)|oily|diesel|grease)\b[^.,;]{0,30}\b(in|into|inside|in to|on top of|mixing with|mixed with|mixes with)\s+(the |my |our |this )?(coolant|radiator|rad|expansion tank|header tank|overflow (bottle|tank)|coolant (tank|bottle|reservoir)|cooling system)\b|\boil(?!\s+cooler)\b[^.,;]{0,30}\b(in|into|inside|in to|on top of|mixing with|mixed with)\s+(the |my |our |this )?(radiator |rad |coolant )?water\b(?!\s*(separator|trap|filter|tank|pump|heater|bowl|line))|\b(coolant|radiator|rad|expansion tank|header tank|overflow (bottle|tank)|coolant reservoir)\b[^.,;]{0,30}\b(oily|oil(y)? film|film of oil|oil on (the )?top|oil floating|floating oil|full of oil|(has|with) oil(?!\s+cooler)|black sludge|sludge|sludgy|greasy|chocolate|black stuff|brown and sludg\w*)\b|\b(greasy|oily|sludgy|chocolate)\s+(coolant|radiator water|rad water)\b|\b(black stuff|oil(y)? film|film of oil|oil slick)\b[^.]{0,20}\b(radiator|coolant|rad|expansion tank|header tank)\b|\b(oil|coolant)\b[^.]{0,15}\b(and|&)\s+(coolant|oil)\b[^.]{0,20}\b(mix\w*|mixing|mixed)\b/i,
    sw: /\b(oili|mafuta|oil)\b[^.]{0,25}\b(kwa|ndani ya|kwenye)\s+(maji ya )?(radiator|rejeta|coolant)\b|\b(radiator|rejeta|coolant|maji ya radiator|maji ya rejeta)\b[^.]{0,30}\b(ina|iko na|yana|kuna)\s+(oili|mafuta|oil)\b/i,
  },
];

// ── Misspellings: edit distance to key terms ─────────────────────────────────
// Terms whose near neighbours are ordinary words are left out on purpose (rating→racing, spares→sparks,
// frames→flames, sized→seized, stock→shock, leads→leaks, dropping→dripping): those are matched exactly.
const KEY_TERMS = [
  'overheating', 'overheat', 'overheated', 'overheats', 'temperature', 'pressure', 'knocking', 'knocks', 'bearing', 'leaking',
  'smoke', 'smoking', 'burning', 'burnt', 'overspeed', 'runaway', 'battery', 'swollen', 'coolant', 'alternator',
  'diesel', 'milky', 'crankcase', 'monoxide', 'flooded', 'headache', 'dizziness', 'unconscious', 'submerged', 'revving', 'gassing', 'bulging', 'melted',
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
  const text = normaliseForDetection(raw);
  const fixed = correctSpelling(text);
  const screen: Answers = {};
  const messages: DetectedStops['messages'] = [];
  if (!text) return { screen, messages };
  for (const t of TEXT_TRIGGERS) {
    if (!(t.re.test(text) || t.re.test(fixed) || (t.more ? t.more.test(text) || t.more.test(fixed) : false) || (t.r3 ? t.r3.test(text) || t.r3.test(fixed) : false) || (t.sw ? t.sw.test(text) : false))) continue;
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
