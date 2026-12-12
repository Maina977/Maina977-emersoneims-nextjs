/**
 * Machine recognition, step 2: from a make and model to the maker's published
 * refill capacities and the service filters a machine of that type carries.
 *
 * Capacities come only from the maker's own product pages (data/machine-specs.json,
 * each row with its URL and retrieval date). A model that is not in that list
 * gets no numbers: the page says so and offers the parts desk. Filters are named
 * by type and position, never by part number: the number depends on the serial
 * number and is read from the filter fitted, the machine's parts book or our
 * parts desk. No dealer or supplier is named (owner, 2026-12-12).
 */
import { modelKey } from './machineId';

export interface Capacity { item: string; litres: number }
export interface MachineSpec { make: string; model: string; title: string; type: string; engine: string | null; capacities: Capacity[]; url: string; note?: string }
export interface SpecTable { source: { note: string; retrieved: string }; rows: MachineSpec[] }

export type FluidKind = 'engine-oil' | 'coolant' | 'hydraulic-tank' | 'hydraulic-system' | 'fuel' | 'def' | 'swing-drive' | 'final-drive' | 'transmission' | 'axle' | 'other';

/** Which fluid a published capacity line refers to, from its wording. */
export function fluidKind(item: string): FluidKind {
  const s = item.toLowerCase();
  if (/exhaust fluid|\bdef\b/.test(s)) return 'def';
  if (/fuel/.test(s)) return 'fuel';
  if (/capacitor|motor.generator/.test(s)) return 'other';
  if (/cool|radiator/.test(s)) return 'coolant';
  if (/engine oil|crankcase|^engine$/.test(s)) return 'engine-oil';
  if (/hydraulic (system|.*including)/.test(s)) return 'hydraulic-system';
  if (/hydraulic tank/.test(s)) return /transmission/.test(s) ? 'transmission' : 'hydraulic-tank';
  if (/swing/.test(s)) return 'swing-drive';
  if (/final drive|planetar/.test(s) && !/differential|axle/.test(s)) return 'final-drive';
  if (/transmission|torque converter|gear box|power train|damper|transfer case/.test(s)) return 'transmission';
  if (/axle|differential/.test(s)) return 'axle';
  return 'other';
}

export const FLUID_LABEL: Readonly<Record<FluidKind, string>> = {
  'engine-oil': 'Engine oil', coolant: 'Coolant', 'hydraulic-tank': 'Hydraulic oil (tank)', 'hydraulic-system': 'Hydraulic oil (whole system)',
  fuel: 'Fuel tank', def: 'Diesel exhaust fluid (DEF)', 'swing-drive': 'Swing drive oil', 'final-drive': 'Final drive oil',
  transmission: 'Transmission / power train oil', axle: 'Axle and differential oil', other: 'Other',
};

/** Order the card shows fluids in: the service fluids first. */
export const FLUID_ORDER: readonly FluidKind[] = ['engine-oil', 'coolant', 'hydraulic-tank', 'hydraulic-system', 'swing-drive', 'final-drive', 'transmission', 'axle', 'fuel', 'def', 'other'];

export function sortedCapacities(caps: readonly Capacity[]): (Capacity & { kind: FluidKind })[] {
  return caps.map((c) => ({ ...c, kind: fluidKind(c.item) })).sort((a, b) => FLUID_ORDER.indexOf(a.kind) - FLUID_ORDER.indexOf(b.kind));
}

const MAKE_ALIASES: Readonly<Record<string, string>> = { CAT: 'Caterpillar', CATERPILLAR: 'Caterpillar', KOMATSU: 'Komatsu' };

function sameMake(a: string, b: string): boolean {
  const n = (x: string) => MAKE_ALIASES[x.toUpperCase().trim()] ?? x.trim();
  return n(a).toLowerCase() === n(b).toLowerCase();
}

/** Leading letters and number of a model, e.g. "PC200LC-8M0" -> "PC200", "320 GC" -> "320". */
/**
 * Matching key: modelKey with the letters a plate photo most often confuses
 * with digits folded together (O and 0, I and 1). Both sides are folded the
 * same way, so "PC200LC-8MO" read from a photo matches PC200LC-8M0.
 */
export function matchKey(model: string): string {
  return modelKey(model).replace(/O/g, '0').replace(/I/g, '1');
}

/** Wider fold for checking one reading against one known value: G/6, O/0, I/1, S/5, B/8, Z/2. */
function looseKey(s: string): string {
  return modelKey(s).replace(/G/g, '6').replace(/O/g, '0').replace(/I/g, '1').replace(/S/g, '5').replace(/B/g, '8').replace(/Z/g, '2');
}

/**
 * When the machine is recognised, an engine model read from a photo is checked
 * against the engine the maker publishes for it. If they are the same apart from
 * look-alike characters (SAAGD107E-1 read for SAA6D107E-1), the published
 * spelling is returned; otherwise the reading stands for the user to check.
 */
export function reconcileEngine(read: string | null, published: string | null): string | null {
  if (!read || !published) return read;
  const want = looseKey(read);
  const hit = published.split(/\s+/).find((tok) => tok.length >= 4 && looseKey(tok) === want);
  return hit ?? read;
}

export function modelFamily(model: string): string {
  // Read the family before removing punctuation: "PC200-8" is family PC200, not PC2008.
  const m = model.toUpperCase().trim().match(/^[A-Z]*[\s-]?\d+/);
  return m ? modelKey(m[0]) : modelKey(model);
}

/**
 * Exact: the same make and the same model once spaces and dashes are removed.
 * Similar: the same make and model family; shown only as "check which one", never as this machine's numbers.
 */
export function findMachine(make: string | null, model: string | null, rows: readonly MachineSpec[]): { exact: MachineSpec[]; similar: MachineSpec[] } {
  if (!model) return { exact: [], similar: [] };
  const key = matchKey(model);
  const pool = make ? rows.filter((r) => sameMake(r.make, make)) : rows;
  const exact = pool.filter((r) => matchKey(r.model) === key);
  const fam = modelFamily(model);
  const similar = exact.length ? [] : pool.filter((r) => matchKey(modelFamily(r.model)) === matchKey(fam) && fam.length >= 2);
  return { exact, similar };
}

/* ---------- service filters by machine type ---------- */

export interface FilterItem { name: string; where: string; when: string }

const ENGINE_FILTERS: FilterItem[] = [
  { name: 'Engine oil filter', where: 'On the engine block, spin-on canister or cartridge in a housing', when: 'At every engine oil change' },
  { name: 'Fuel pre-filter / water separator', where: 'Between the tank and the transfer pump, with a clear bowl and drain', when: 'Drain water daily; element at the fuel filter interval' },
  { name: 'Main (secondary) fuel filter', where: 'On the engine, after the transfer pump, before the high-pressure pump', when: 'Usually every 500 h, or as the manual sets' },
  { name: 'Air filter, outer (primary) element', where: 'Air cleaner housing', when: 'When the restriction indicator shows red, or as the manual sets' },
  { name: 'Air filter, inner (safety) element', where: 'Inside the outer element', when: 'Every third outer change or as the manual sets; never cleaned' },
  { name: 'Coolant filter (where fitted)', where: 'On the engine or in the coolant line', when: 'At the interval the manual sets' },
  { name: 'DEF filter (Tier 4 and Stage V engines)', where: 'In the DEF pump module', when: 'Usually every 3,000 to 4,500 h; see the manual' },
  { name: 'Crankcase breather filter (where fitted)', where: 'On the engine, closed crankcase ventilation', when: 'At the interval the manual sets' },
];

const HYD_FILTERS: FilterItem[] = [
  { name: 'Hydraulic return filter', where: 'In or on the hydraulic tank', when: 'First change early on a new machine, then usually every 500 to 1,000 h' },
  { name: 'Pilot (control) line filter', where: 'In the pilot pump line', when: 'As the manual sets, often with the return filter' },
  { name: 'Hydraulic tank suction strainer', where: 'Inside the tank at the pump suction', when: 'Cleaned at every hydraulic oil change' },
  { name: 'Hydraulic tank breather element', where: 'On top of the hydraulic tank', when: 'Usually every 500 to 1,000 h' },
];

const CAB_FILTERS: FilterItem[] = [
  { name: 'Cab fresh-air and recirculation filters', where: 'Behind the cab side panel or under the seat', when: 'Cleaned weekly in dust, changed at the interval the manual sets' },
];

const TYPE_FILTERS: Readonly<Record<string, FilterItem[]>> = {
  excavator: [...ENGINE_FILTERS, ...HYD_FILTERS, { name: 'Drain (case drain) filter (where fitted)', where: 'In the pump and travel-motor drain line', when: 'As the manual sets' }, ...CAB_FILTERS],
  'wheel-loader': [...ENGINE_FILTERS, ...HYD_FILTERS, { name: 'Transmission oil filter', where: 'On the transmission or frame', when: 'At every transmission oil change' }, ...CAB_FILTERS],
  'backhoe-loader': [...ENGINE_FILTERS, ...HYD_FILTERS, { name: 'Transmission oil filter and strainer', where: 'On the transmission', when: 'At every transmission oil change' }, ...CAB_FILTERS],
  dozer: [...ENGINE_FILTERS, ...HYD_FILTERS, { name: 'Power train (transmission) filter', where: 'On the power train case or frame', when: 'At every power train oil change' }, ...CAB_FILTERS],
  grader: [...ENGINE_FILTERS, ...HYD_FILTERS, { name: 'Transmission oil filter', where: 'On the transmission', when: 'At every transmission oil change' }, ...CAB_FILTERS],
  'skid-steer': [...ENGINE_FILTERS, { name: 'Hydraulic / hydrostatic charge filter', where: 'Near the hydraulic tank or the drive pumps', when: 'As the manual sets' }, { name: 'Hydraulic tank breather element', where: 'On top of the hydraulic tank', when: 'As the manual sets' }, ...CAB_FILTERS],
  compactor: [...ENGINE_FILTERS, { name: 'Hydraulic / hydrostatic filter', where: 'Near the hydraulic tank or the drive pumps', when: 'As the manual sets' }, { name: 'Hydraulic tank breather element', where: 'On top of the hydraulic tank', when: 'As the manual sets' }, ...CAB_FILTERS],
  'dump-truck': [...ENGINE_FILTERS, ...HYD_FILTERS.slice(0, 1), { name: 'Transmission oil filter', where: 'On the transmission', when: 'At every transmission oil change' }, ...CAB_FILTERS],
  forklift: [...ENGINE_FILTERS.filter((f) => !/^DEF/.test(f.name)), { name: 'Hydraulic return or suction filter', where: 'In or on the hydraulic tank', when: 'At the interval the manual sets, and at every hydraulic oil change' }, { name: 'Transmission oil filter (powershift trucks)', where: 'On the transmission', when: 'At every transmission oil change' }, { name: 'LPG filter (LPG trucks)', where: 'In the gas line before the vaporiser', when: 'At the interval the manual sets' }],
  tractor: [...ENGINE_FILTERS, { name: 'Transmission and hydraulic oil filter', where: 'On the gearbox or rear axle housing', when: 'At every transmission oil change' }, { name: 'Hydraulic suction strainer', where: 'Inside the gearbox or lift sump', when: 'Cleaned at every transmission oil change' }, ...CAB_FILTERS],
  combine: [...ENGINE_FILTERS, ...HYD_FILTERS.slice(0, 1), { name: 'Hydrostatic drive charge filter', where: 'Near the hydrostatic pump', when: 'At the interval the manual sets' }, { name: 'Rotary engine-air screen', where: 'Over the radiator intake', when: 'Kept clean daily: it stops chaff blocking the radiator' }, ...CAB_FILTERS],
};

export function serviceFilters(type: string): FilterItem[] {
  return TYPE_FILTERS[type] ?? [...ENGINE_FILTERS, ...HYD_FILTERS, ...CAB_FILTERS];
}

export const MACHINE_TYPES: readonly { id: string; label: string }[] = [
  { id: 'excavator', label: 'Excavator' }, { id: 'wheel-loader', label: 'Wheel loader' }, { id: 'backhoe-loader', label: 'Backhoe loader' },
  { id: 'dozer', label: 'Dozer' }, { id: 'grader', label: 'Motor grader' }, { id: 'skid-steer', label: 'Skid steer / compact track loader' },
  { id: 'compactor', label: 'Roller / compactor' }, { id: 'dump-truck', label: 'Dump truck' },
  { id: 'forklift', label: 'Forklift (diesel or LPG)' }, { id: 'tractor', label: 'Farm tractor' }, { id: 'combine', label: 'Combine harvester' },
];

/** The plain-text summary the parts-desk WhatsApp message carries. */
export function partsRequestText(p: { make?: string | null; model?: string | null; pin?: string | null; serial?: string | null; engineMake?: string | null; engineModel?: string | null; engineSerial?: string | null; hours?: string | null; need?: string | null }): string {
  const line = (k: string, v?: string | null) => (v && v.trim() ? `${k}: ${v.trim()}\n` : '');
  return `Parts request (Plant Oracle)\n${line('Make', p.make)}${line('Model', p.model)}${line('PIN', p.pin)}${line('Serial number', p.serial)}${line('Engine make', p.engineMake)}${line('Engine model', p.engineModel)}${line('Engine number', p.engineSerial)}${line('Hour meter', p.hours)}${line('Parts needed', p.need || 'Service kit: all filters, and the oils for the next service')}`;
}

export const PARTS_DESK_WHATSAPP = '254768860665';
