/**
 * Ask the Oracle (2026-12-13, owner directive): one box where a technician types anything about a
 * machine (a fault code, a symptom, a plate or model, a part, a repair or overhaul job) and is taken
 * straight to the right procedure, 3D drawing, common problem, code result or capacity data.
 *
 * Pure functions, no network: the component adds the fault-code API and the capacity table. It
 * answers only from our checked library and says so; it never makes up a meaning or a part number.
 */
import { ALL_PROCEDURES, AREA_LABEL, type Family } from '@/lib/workshop-manual';
import { COMMON_PROBLEMS } from '@/lib/plant-oracle/commonProblems';
import { parseSpnFmi } from '@/lib/plant-oracle/engineSearch';

export type Intent = 'fault-code' | 'part-number' | 'machine' | 'repair' | 'question';

export interface Classified {
  spnFmi: { spn: number; fmi: number } | null;
  /** A code-shaped token: P0217, E-101, 3-digit alarm numbers when the text says code/fault/alarm. */
  code: string | null;
  wantsPart: boolean;
  intents: Intent[];
  words: string[];
}

const STOP = new Set(('the a an and or of to in on at for with from by is are was be it its my our this that these those how what why when where which who do does did i we you me can cant cannot will wont not no yes has have had get got need want please help machine engine problem issue there their then than so if but about into out up down off over under again just very too also any some more most much many one two all each per after before while still keeps keep').split(' '));

export function words(q: string): string[] {
  return q.toLowerCase().replace(/[^a-z0-9\s/-]/g, ' ').split(/\s+/).filter((w) => w.length >= 3 && !STOP.has(w));
}

export function classify(q: string): Classified {
  const text = q.trim();
  const lower = text.toLowerCase();
  const spnFmi = parseSpnFmi(text) ?? (() => {
    const m = lower.match(/spn\s*[:#]?\s*(\d{1,7})\D{1,12}fmi\s*[:#]?\s*(\d{1,2})/);
    return m ? { spn: Number(m[1]), fmi: Number(m[2]) } : null;
  })();
  const pcode = text.match(/\b([PBCU][0-9A-F]{4})\b/i);
  const tagged = lower.match(/\b(?:code|fault|alarm|error|dtc)\s*(?:no\.?|number|#|:)?\s*([a-z]{0,3}-?\d{2,6}(?:-\d{1,3})?)\b/);
  const code = spnFmi ? null : pcode ? pcode[1].toUpperCase() : tagged ? tagged[1].toUpperCase() : null;
  const wantsPart = /\bpart\s*(?:no|number|#|num)|\bp\/n\b|\bparts?\b|\bspares?\b|\bfilter\s*(?:no|number)|\breplacement\b/.test(lower);
  const intents: Intent[] = [];
  if (spnFmi || code) intents.push('fault-code');
  if (wantsPart) intents.push('part-number');
  if (/\b(plate|serial|pin|model|capacity|capacities|litres|liters|how much oil|quantity)\b/.test(lower) || /\b[a-z]{1,4}-?\d{2,4}[a-z0-9-]*\b/i.test(text)) intents.push('machine');
  if (/\b(overhaul|rebuild|repair|replace|fit|assemble|assembly|strip|install|adjust|set|test|measure|torque|clearance|reseal|align)\w*/.test(lower)) intents.push('repair');
  if (!intents.length) intents.push('question');
  return { spnFmi, code, wantsPart, intents, words: words(text) };
}

/** Extra words that point at a 3D model. */
const MODEL_HINTS: Record<string, string[]> = {
  'diesel-engine': ['engine', 'piston', 'crank', 'crankshaft', 'cylinder', 'head', 'valve', 'bearing', 'liner', 'ring', 'rings', 'overhaul', 'smoke', 'knock', 'compression', 'injector', 'camshaft', 'timing'],
  alternator: ['alternator', 'avr', 'exciter', 'diode', 'diodes', 'winding', 'windings', 'insulation', 'megger', 'voltage', 'excitation', 'rotor', 'stator', 'generator'],
  'clutch-pack': ['clutch', 'pack', 'friction', 'plates', 'slipping', 'slip', 'powershift', 'gearbox'],
  'sys-powertrain': ['transmission', 'converter', 'differential', 'diff', 'axle', 'final', 'drive', 'hub', 'planetary', 'brakes', 'crown', 'pinion'],
  'sys-cooling': ['cooling', 'coolant', 'overheat', 'overheating', 'radiator', 'thermostat', 'water', 'pump', 'fan', 'temperature'],
  'sys-fuel': ['fuel', 'injector', 'injectors', 'rail', 'filter', 'bleed', 'airlock', 'lift'],
  'sys-air': ['turbo', 'boost', 'intake', 'exhaust', 'air', 'smoke'],
  'sys-electrical': ['electrical', 'wiring', 'wire', 'harness', 'sensor', 'sensors', 'can', 'battery', 'starter', 'crank', 'charging', 'fuse', 'relay', 'schematic'],
  'sys-hydraulic': ['hydraulic', 'hydraulics', 'pump', 'cylinder', 'valve', 'relief', 'drift', 'slow', 'boom'],
  'sys-lubrication': ['oil', 'pressure', 'lubrication', 'sump'],
  'marine-diesel': ['boat', 'inboard', 'impeller', 'seacock', 'elbow', 'shaft', 'alignment', 'heat', 'exchanger'],
  outboard: ['outboard', 'lower', 'unit', 'gearcase', 'propeller', 'prop', 'telltale', 'tell-tale'],
  'boat-electrical': ['boat', 'shore', 'inverter', 'battery', 'bank', 'solar'],
};

/** Machine and boat types: a question naming one goes straight to that machine's 3D drawing. */
const MACHINE_HINTS: Record<string, { label: string; words: string[] }> = {
  forklift: { label: 'Forklift (diesel / LPG)', words: ['forklift', 'forklifts', 'fork', 'mast'] },
  'forklift-electric': { label: 'Electric forklift', words: ['electric forklift', 'reach truck', 'traction battery'] },
  tractor: { label: 'Farm tractor', words: ['tractor', 'tractors', 'pto', 'three-point', 'linkage'] },
  'combine-harvester': { label: 'Combine harvester', words: ['combine', 'harvester', 'threshing', 'concave', 'sieve', 'sieves', 'walker', 'walkers', 'rotor', 'grain loss', 'cracked grain', 'feeder'] },
  excavator: { label: 'Excavator', words: ['excavator', 'excavators', 'digger', 'swing', 'track', 'tracks', 'boom', 'bucket'] },
  'wheel-loader': { label: 'Wheel loader', words: ['wheel loader', 'loader', 'shovel'] },
  'backhoe-loader': { label: 'Backhoe loader', words: ['backhoe', 'jcb', 'stabiliser', 'stabilizer'] },
  dozer: { label: 'Bulldozer', words: ['dozer', 'bulldozer', 'blade', 'ripper'] },
  grader: { label: 'Motor grader', words: ['grader', 'moldboard', 'mouldboard'] },
  roller: { label: 'Road roller', words: ['roller', 'compactor', 'vibratory'] },
  'skid-steer': { label: 'Skid steer loader', words: ['skid steer', 'skid-steer', 'bobcat'] },
  telehandler: { label: 'Telehandler', words: ['telehandler', 'telescopic handler'] },
  'dump-truck': { label: 'Dump truck', words: ['dump truck', 'tipper', 'hauler', 'articulated'] },
  crane: { label: 'Mobile crane', words: ['crane', 'jib', 'outrigger', 'hoist', 'winch'] },
  compressor: { label: 'Portable air compressor', words: ['compressor', 'air end', 'airend'] },
  'drill-rig': { label: 'Drill rig', words: ['drill rig', 'drilling rig', 'borehole rig', 'rotary head'] },
  'sailing-yacht': { label: 'Sailing yacht', words: ['sailing yacht', 'sailboat', 'yacht', 'keel', 'rigging'] },
  catamaran: { label: 'Catamaran', words: ['catamaran', 'catamarans'] },
  'sport-fisher': { label: 'Sport-fishing boat', words: ['sport fisher', 'sportfisher', 'fishing boat', 'game fishing'] },
  'centre-console': { label: 'Centre-console boat', words: ['centre console', 'center console', 'rib'] },
  'motor-yacht': { label: 'Motor yacht', words: ['motor yacht', 'cruiser', 'flybridge'] },
  dhow: { label: 'Dhow', words: ['dhow', 'jahazi', 'mashua'] },
  saildrive: { label: 'Saildrive', words: ['saildrive', 'sail drive', 'diaphragm'] },
  'marine-generator': { label: 'Marine generator', words: ['marine generator', 'boat generator', 'genset on board'] },
  'bilge-seacocks': { label: 'Bilge and seacocks', words: ['bilge', 'seacock', 'seacocks', 'through-hull', 'float switch'] },
};

export interface Hit { kind: 'procedure' | 'problem' | 'model'; id: string; title: string; detail: string; href: string; score: number }

function score(ws: string[], title: string, body: string): number {
  const t = title.toLowerCase();
  const b = body.toLowerCase();
  let s = 0;
  for (const w of ws) {
    const stem = w.length > 5 ? w.slice(0, w.length - 2) : w;
    if (t.includes(stem)) s += 3;
    else if (b.includes(stem)) s += 1;
  }
  return s;
}

/**
 * Rank the library for a question. `models` = 3D model ids on this page; `here` says which
 * sections exist on this page (otherwise links go to the Plant Oracle page).
 */
export function rank(q: string, family: Family, models: readonly string[], here: { problems: boolean }): Hit[] {
  const ws = words(q);
  if (!ws.length) return [];
  const hits: Hit[] = [];
  for (const p of ALL_PROCEDURES) {
    if (!p.families.includes(family)) continue;
    const s = score(ws, p.title + ' ' + p.when.join(' '), JSON.stringify(p.stages) + ' ' + p.tools.join(' ') + ' ' + p.mistakes.join(' '));
    if (s > 0) hits.push({ kind: 'procedure', id: p.id, title: p.title, detail: `${AREA_LABEL[p.area]} · ${p.when.slice(0, 2).join(' · ')}`, href: `#wm-${p.id}`, score: s + 1 });
  }
  if (family === 'plant' || family === 'generator') {
    for (const pr of COMMON_PROBLEMS) {
      // Generator page: only problems that apply to every diesel engine (not excavator or loader faults).
      if (family === 'generator' && !/\b(engines?|diesel|common-rail|turbocharged|electronically|all machines)\b/i.test(pr.machines)) continue;
      const s = score(ws, pr.q, pr.why + ' ' + pr.steps.join(' ') + ' ' + pr.machines);
      if (s > 0) hits.push({ kind: 'problem', id: pr.id, title: pr.q, detail: `${pr.area} · ${pr.machines}`, href: here.problems ? `#problem-${pr.id}` : `/plant-equipment-oracle#problem-${pr.id}`, score: s });
    }
  }
  for (const [id, hint] of Object.entries(MODEL_HINTS)) {
    if (!models.includes(id)) continue;
    const s = ws.filter((w) => hint.includes(w)).length;
    if (s > 0) hits.push({ kind: 'model', id, title: `3D drawing: ${id.replace(/^sys-/, '').replace(/-/g, ' ')}`, detail: 'Turn it, take it apart step by step, click any part', href: `#view-${id}`, score: s * 1.5 });
  }
  const lower = ' ' + q.toLowerCase().replace(/[^a-z0-9\s-]/g, ' ').replace(/\s+/g, ' ') + ' ';
  for (const [id, m] of Object.entries(MACHINE_HINTS)) {
    if (!models.includes(id)) continue;
    const n = m.words.filter((w) => lower.includes(` ${w} `) || lower.includes(` ${w}s `)).length;
    if (n > 0) hits.push({ kind: 'model', id, title: `3D drawing: ${m.label}`, detail: 'The machine itself: turn it, take it apart, click any part for its name and job', href: `#view-${id}`, score: 10 + n });
  }
  // Up to 6 written answers plus the 2 best 3D drawings, so a drawing is never crowded out by text.
  hits.sort((a, b) => b.score - a.score);
  const text = hits.filter((h) => h.kind !== 'model').slice(0, 6);
  const model = hits.filter((h) => h.kind === 'model').slice(0, 2);
  return [...text, ...model];
}

/** Make and model in free text, matched against the capacity table's makes. */
export function findMakeModel(q: string, makes: readonly string[]): { make: string | null; model: string | null } {
  const lower = q.toLowerCase();
  const make = [...makes].sort((a, b) => b.length - a.length).find((m) => new RegExp(`\\b${m.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(lower)) ?? null;
  const tok = q.match(/\b([A-Z]{0,5}-?\d{2,4}[A-Z0-9-]*)\b/i);
  return { make, model: tok ? tok[1].toUpperCase() : null };
}
