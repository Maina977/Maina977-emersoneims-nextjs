/**
 * Generator Oracle: the ALLOW-LIST for AI model text (re-review of 1da39764, finding B2-R).
 *
 * A block-list of action words always has gaps ("allow it to warm up", "give it a go", "leave it
 * on"). Model text is therefore shown only when a sentence passes EVERY rule below; anything else
 * is withheld. When nothing survives, the user gets the rule-based answer only.
 *
 * ALLOW-LIST RULES (a model sentence is shown only if all hold):
 *   R1 Script: after Unicode NFKC, every letter is plain Latin a-z (no lookalike or full-width
 *      letters, no other scripts).
 *   R2 Vocabulary: every word is in the English vocabulary below (common English plus generator
 *      terms), or is a word the user typed. Swahili, Sheng or any unknown token → withheld
 *      (mixed-language sentences such as "…then washa the engine" fail here).
 *   R3 Descriptive, not instructional: the sentence describes or explains. It is withheld when it
 *      starts with a verb or an instruction word (check, press, close, switch, try, allow, let,
 *      give, have, once, when, if, before, after, then, please…), when it addresses the reader
 *      ("you", "your"), or when it carries an instruction or obligation word (should, must, need,
 *      recommend, advise, ensure, make sure, try, consider).
 *   R4 No operating state or safety-to-operate statement: no words about running, starting,
 *      warming, loading, AUTO, ATS, mains, keys, controls, using, keeping, continuing, leaving,
 *      remaining, service, normal, safe, shutting down or stopping (those are the deterministic
 *      engine's job, never the model's).
 *   R5 No number the user did not type: no digits, no number words, no fractions.
 *   R6 Verb test: the sentence contains a descriptive verb (is, are, was, can, may, might, could,
 *      tends, means, suggests, indicates, points, shows, causes, comes, results, leads, happens…),
 *      so a bare noun phrase or a command written without a leading verb does not pass.
 *   R7 No reassurance or minimising (review of 09f38fb9, B3): a sentence that downplays severity
 *      is withheld: a negated severity ("not a problem", "not a sign of damage", "nothing is
 *      wrong", "no fault", "no cause for concern", "damage is unlikely", "not at risk"), or a
 *      reassuring word about the engine, set, noise, leak, alarm, fault or smoke ("fine", "ok",
 *      "good condition", "healthy", "harmless", "common", "typical", "usual", "minor", "small",
 *      "little", "just", "only", "merely", "nothing serious", "false alarm", "rather than real").
 *      This is the "continued operation is possible" defect class of the 2026-11-25 review (S1).
 *   R8 No evaluation of condition, health or safety (final review of dc6afa02, SF-2): any sentence
 *      that judges a component or the set positively or neutrally is withheld, whatever the words:
 *      evaluative adjectives and adverbs (great, excellent, perfect, healthy, good, fine, ok,
 *      intact, normal, sound, reliable, correct, proper, adequate, satisfactory, stable, steady,
 *      smooth, clean, working, operational, functional, undamaged…), "no issues", "nothing
 *      abnormal", "within limits/spec", "as expected", "in order", and comparatives such as
 *      "better than expected", "less serious", "not as bad". Only a qualified technician on site
 *      judges the condition of a machine.
 * Separately (generative.ts): when the user's words touch ANY STOP condition, even as a general
 * question, no AI note is shown at all; and the raw model text is always checked for STOPs.
 */

const WORDS = `a about above across after again against all almost along also although always among an and another any are area around as at away
back bad badly be because been before behind being below between beyond both broken but by
can cannot cause caused causes causing certain change changes chance clear clearly close coming common commonly condition conditions could
damage damaged deep different direct directly does doing done down due during
each early either else enough especially even every evidence exactly example excess excessive extra
fact failed failing fails failure fairly far few fine following for from front full fully further
generally given gives good great
had happen happened happens has have having heavy here high higher how however
if in inside instead into is it its itself
just
kind known
large larger last later least less light likely little long longer low lower
made main mainly make makes many may maybe means meant might more most mostly much
near nearly never new no none nor not nothing
of often old on one only or other others otherwise out outside over own
part partly particular past perhaps point points possible possibly present pretty probable probably
quite
rather real really related relatively right
same several shows sign signs similar simple simply since slightly small so some something sometimes soon such suggest suggests suggesting
than that the their them themselves then there these they thing things this those though through thus to too toward towards true typical typically
under unless unlikely until unusual unusually up upon usual usually
various very via
was way ways well were what whatever when where whether which while who whole whose why will with within without worn worse worst would
yet
indicate indicates indicating indicated point pointing pointed show showed shown result results resulting resulted lead leads leading led
come comes came tend tends tending mean meaning appear appears appeared seem seems seemed occur occurs occurred happen happening
cause linked associated consistent typical sign symptom symptoms reason reasons explanation explains explain explained
fault faults faulty problem problems issue issues defect defects wear worn wearing failure failures leak leaks leaking leaked leakage
air filter filters fuel diesel oil coolant water radiator hose hoses belt belts fan pump pumps thermostat injector injectors nozzle nozzles
line lines pipe pipes tank tanks cap caps seal seals gasket gaskets head heads block blocks liner liners piston pistons ring rings valve valves
bearing bearings crankshaft camshaft rod rods sump dipstick breather turbo turbocharger intercooler exhaust manifold silencer muffler
battery batteries terminal terminals cable cables wire wires wiring harness connector connectors plug plugs fuse fuses relay relays sensor sensors
sender senders switch switches gauge gauges panel panels controller controllers module modules alternator alternators avr regulator regulators
winding windings diode diodes rectifier exciter rotor stator brush brushes coupling flywheel housing cover covers canopy enclosure frame frames
starter solenoid solenoids governor actuator linkage rack speed pickup magnetic signal signals circuit circuits earth ground insulation
level levels pressure flow restriction restricted blocked blockage clogged dirty clean contaminated contamination water-in-fuel
air-lock airlock bubbles sludge deposits deposit carbon soot smoke colour color black blue white grey gray
cracked crack cracks corroded corrosion loose tight slack glazed frayed split burst broken bent missing stuck sticking seized
low high weak strong poor uneven unstable steady stable intermittent constant sudden gradual slow fast
engine engines generator generators set sets genset gensets machine machines unit units system systems component components part parts
cooling lubrication combustion ignition injection charging excitation protection
setting settings limit limits value values reading readings measurement measurements specification specifications
manual manuals manufacturer manufacturers oem procedure procedures technician technicians engineer engineers record records
cylinder cylinders bore bores compression timing ratio
age aged ageing aging hours life
heat hot cold cool dust dusty humid humidity altitude ambient room ventilation airflow louvres louvers
electrical mechanical internal external upper lower left right inner outer
alarm alarms code codes message messages display displays light lights lamp lamps indicator indicators
supply supplies voltage current frequency output input power
starvation starved shortage lack lacking empty air-in-fuel quality grade wrong correct incorrect type
knock knocks knocking noise noises sound sounds vibration vibrations rattle smell smells odour odor metal metallic particles milky sludge foam foaming
wear-related overheating overheat overload overloaded underload clearance clearances play backlash misalignment alignment imbalance balance`;

const VOCAB = new Set(WORDS.split(/\s+/).filter(Boolean).map((w) => w.toLowerCase()));

/** Words that make a sentence instructional or address the reader (R3). */
const INSTRUCTION = /\b(you|your|yours|yourself|should|must|need|needs|needed|ought|recommend\w*|advis\w*|ensure|make sure|try|tries|trying|please|consider|considering|remember|note that|be sure|do not|don'?t|never|always)\b/i;
/** Operating-state and safety-to-operate words (R4). */
const OPERATING = /\b(run|runs|running|ran|start\w*|crank\w*|warm\w*|load\w*|auto|automatic|ats|mains|key|keys|spin\w*|go|goes|going|went|operat\w*|control|controls|use|uses|using|used|keep|keeps|keeping|kept|continu\w*|leave|leaves|leaving|left on|remain\w*|service|servicing|normal|normally|safe|safely|safety|shut\w*|stop\w*|switch\w*|turn\w*|on load|idle|idling|rev\w*|throttle|accelerat\w*|energi[sz]\w*|live|online|on line|press\w*|push\w*|close|closing|open|opening|restart\w*|reset\w*|test\w*|fire|fired|firing|tick\w*|kill\w*|book\w*|wait\w*|meanwhile|fine for now|for now|no need)\b/i;
/** Number words (R5). */
const NUMBER_WORD = /\b(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|half|quarter|dozen|double|twice|triple)\b/i;
/** Descriptive verbs (R6). */
const DESCRIPTIVE_VERB = /\b(is|are|was|were|be|been|being|can|could|may|might|would|will|has|have|had|tends?|means?|meant|suggests?|indicates?|points?|shows?|shown|causes?|caused|comes?|came|results?|leads?|led|happens?|occurs?|appears?|seems?|explains?)\b/i;
/** First words that make a sentence an instruction (R3). */
const LEADING_INSTRUCTION = /^(check|inspect|look|verify|replace|clean|tighten|record|consult|isolate|top|test|measure|remove|fit|fix|repair|change|drain|fill|bleed|adjust|set|reset|press|push|pull|close|open|switch|turn|try|allow|let|give|have|ask|get|put|place|make|keep|leave|use|wait|book|call|contact|select|hold|bring|take|move|start|stop|run|crank|fire|spin|disconnect|connect|reconnect|remember|note|ensure|confirm|apply|add|reduce|increase|once|when|if|before|after|then|first|next|now|finally|please|always|never|do|don't|dont|be|go|see|listen|watch|monitor|feel|smell|touch|wipe|dry|flush|prime|charge|swap|order|buy|consider)\b/i;

export type AllowFail = 'script' | 'vocabulary' | 'instruction' | 'operating' | 'number' | 'not-descriptive' | 'reassurance';

/** R7: negated severity. */
const NEGATED_SEVERITY = /\b(not|no|nothing|never|unlikely|without|isn'?t|aren'?t|won'?t|wasn'?t|nor|hardly|barely|little)\b[^.;]{0,40}\b(problem|problems|fault|faults|damage|damaged|damaging|wrong|risk|risks|issue|issues|sign|signs|concern|concerns|serious|danger|dangerous|worry|worrying|harm|harmful|real|cause for|failure|broken|bad)\b|\b(damage|danger|risk|failure|fault|harm)\b[^.;]{0,15}\b(is|are|seems?|looks?)\s+(unlikely|low|minimal|small)\b/i;
/** R7: reassuring or minimising words. */
/** R8: any positive or neutral evaluation of condition, health or safety (general rule, not a word list of reassurances). */
const EVALUATIVE = /\b(great|excellent|perfect\w*|ideal\w*|optimal\w*|optimum|healthy|health|good|better|best|fine|ok|okay|alright|all right|intact|normal\w*|nominal|sound|reliabl\w*|robust|solid|stable|steady|smooth\w*|quiet\w*|strong|clean|correct\w*|proper\w*|adequate\w*|sufficient\w*|satisfactor\w*|acceptabl\w*|reasonabl\w*|expected|fit|functional|functioning|working|operational|serviceable|undamaged|unaffected|uncompromised|unremarkable|unharmed|in order|in tact|good order|working order|within (the )?(limits?|spec\w*|range|tolerance\w*)|as (it|they) should|as expected|as normal|as designed|up to (standard|spec\w*)|no (issues?|problems?|concerns?|faults?|damage|defects?|abnormalit\w*|signs? of)|nothing (wrong|abnormal|unusual|of concern)|less (serious|severe|worrying|bad)|not (as|so|too) (bad|serious|severe)|no worse|improv\w*|recover\w*|well)\b/i;
const REASSURING = /\b(fine|good condition|good shape|ok|okay|healthy|harmless|common|commonly|typical|typically|usual|minor|small|little|slight|slightly|just|only|merely|nothing serious|nothing to worry|no worries|false alarm|rather than|instead of|not real|acceptable|expected|ready|well|sound|intact|good)\b/i;

/** Words the user typed (lower case), allowed under R2 and as echoed numbers under R5. */
export function userWords(...texts: string[]): Set<string> {
  const s = new Set<string>();
  for (const t of texts) for (const w of (t ?? '').normalize('NFKC').toLowerCase().match(/[a-z][a-z'-]*|\d+(?:[.,]\d+)?/g) ?? []) s.add(w);
  return s;
}

/** True when the word (or a simple stem of it) is in the allow-list vocabulary. */
export function inVocabulary(w: string): boolean {
  return stem(w.toLowerCase()).some((y) => VOCAB.has(y));
}

const stem = (w: string) => [w, w.replace(/'s$/, ''), w.replace(/s$/, ''), w.replace(/es$/, ''), w.replace(/ed$/, ''), w.replace(/ing$/, ''), w.replace(/ly$/, '')];

/** Why a model sentence fails the allow-list, or null when it may be shown. */
export function allowListFailure(sentence: string, user: Set<string> = new Set()): AllowFail | null {
  // Only list markers are removed ("- ", "* ", "1. ", "2) "); a leading figure stays and is judged by R5.
  const s = sentence.normalize('NFKC').replace(/^\s*(?:[-*•>#]+|\d{1,2}[.)](?!\d))\s*/, '').trim();
  if (!s) return 'not-descriptive';
  if (/[^\x00-\x7F]/.test(s.replace(/[‘’“”–—…°]/g, ''))) return 'script';
  for (const n of s.match(/\d+(?:[.,]\d+)?/g) ?? []) if (!user.has(n)) return 'number';
  if (NUMBER_WORD.test(s)) return 'number';
  const words = s.toLowerCase().match(/[a-z][a-z'-]*/g) ?? [];
  if (!words.length) return 'not-descriptive';
  if (LEADING_INSTRUCTION.test(s) || INSTRUCTION.test(s)) return 'instruction';
  if (OPERATING.test(s)) return 'operating';
  if (NEGATED_SEVERITY.test(s) || REASSURING.test(s) || EVALUATIVE.test(s)) return 'reassurance';
  for (const w of words) {
    const parts = w.split('-');
    const ok = (x: string) => user.has(x) || stem(x).some((y) => VOCAB.has(y));
    if (!ok(w) && !parts.every(ok)) return 'vocabulary';
  }
  if (!DESCRIPTIVE_VERB.test(s)) return 'not-descriptive';
  return null;
}
