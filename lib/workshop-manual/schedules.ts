/**
 * Planned maintenance schedules by machine type (2026-12-14, owner gap list item 4).
 *
 * What each service level contains for each machine type. The HOURS of each level are the maker's
 * (operator's manual) and are entered by the technician: makers differ, and oil, fuel and dust in
 * Kenya can call for shorter intervals. No interval is invented here.
 */
import type { Family } from './types';

export type TierId = 'shift' | 'weekly' | 'first' | 'oil' | 'second' | 'major' | 'yearly';

export interface Tier { id: TierId; label: string; hoursBased: boolean; note: string }

export const TIERS: readonly Tier[] = [
  { id: 'shift', label: 'Every shift (before starting)', hoursBased: false, note: 'Walk-round and fluid checks by the operator.' },
  { id: 'weekly', label: 'Every week', hoursBased: false, note: 'Greasing and checks that need a little more time.' },
  { id: 'first', label: 'First service after running-in', hoursBased: true, note: 'Once, at the hours the maker gives for a new or rebuilt machine.' },
  { id: 'oil', label: 'Engine oil service', hoursBased: true, note: 'At the maker\'s oil change interval; shorten it for dust, poor fuel or long idling.' },
  { id: 'second', label: 'Second-level service', hoursBased: true, note: 'At the maker\'s interval (often every second oil service): filters and drive oils.' },
  { id: 'major', label: 'Major service', hoursBased: true, note: 'At the maker\'s interval: system oils, coolant, valve clearance and full inspection.' },
  { id: 'yearly', label: 'Yearly or before the season', hoursBased: false, note: 'Whatever the hours.' },
];

type Tasks = Partial<Record<TierId, string[]>>;

const ENGINE: Tasks = {
  shift: ['Engine oil level', 'Coolant level (cold) and radiator core clean', 'Fuel/water separator: drain water', 'Air filter restriction indicator', 'Belts, hoses and leaks: look underneath', 'Warning lamps and gauges after starting'],
  weekly: ['Battery terminals and electrolyte where serviceable', 'Radiator and cooler fins: blow out dust'],
  first: ['Engine oil and filter change', 'Check fan belt tension and hose clamps', 'Check fasteners as the maker lists'],
  oil: ['Engine oil and oil filter', 'Oil sample for analysis', 'Fuel pre-filter / water separator element (or at the second level, as the maker says)', 'Belt condition and tension', 'Air intake hoses and clamps'],
  second: ['Fuel filters', 'Crankcase breather', 'Air filter outer element (by indicator or at this level)'],
  major: ['Valve clearance check and adjustment', 'Coolant test (freeze and corrosion protection); change at the maker\'s interval', 'Thermostat and radiator cap test', 'Air filter inner element', 'Turbo play and boost hoses', 'Engine mounts'],
  yearly: ['Coolant condition test', 'Battery load test', 'Fire extinguisher and safety labels'],
};

const HYD: Tasks = {
  shift: ['Hydraulic oil level (equipment in the maker\'s check position)', 'Cylinders, hoses and fittings for leaks and rubbing'],
  oil: ['Hydraulic return filter by indicator; pilot filter', 'Hydraulic tank breather'],
  second: ['Hydraulic return and pilot filters (if not done)', 'Oil sample from the hydraulic tank'],
  major: ['Hydraulic oil change (or by oil analysis), suction strainer clean', 'Hydraulic test sheet: pressures, flows and cycle times'],
};

const CAB: Tasks = {
  shift: ['Seat belt, mirrors, lights, horn, alarms', 'Brakes and steering before moving'],
  weekly: ['Cab air filter: clean', 'Wipers and washer'],
  major: ['Cab fresh-air and recirculation filters: renew', 'Air conditioning: condenser clean, pressures check'],
};

const TRACKS: Tasks = {
  shift: ['Track sag and track bolts by eye; clear mud from the undercarriage'],
  weekly: ['Track tension: measure and adjust'],
  oil: ['Final drive oil level'],
  second: ['Undercarriage wear measurement sheet'],
  major: ['Final drive oil change'],
};

const WHEELS: Tasks = {
  shift: ['Tyres: pressure, cuts and wheel nuts'],
  oil: ['Axle and planetary hub oil levels', 'Transmission oil level'],
  second: ['Transmission oil filter'],
  major: ['Transmission, axle and hub oil change', 'Brake test and parking brake test'],
};

function merge(...parts: Tasks[]): Tasks {
  const out: Tasks = {};
  for (const p of parts) for (const [k, v] of Object.entries(p) as [TierId, string[]][]) out[k] = [...(out[k] ?? []), ...v];
  return out;
}

export interface Schedule { id: string; title: string; family: Family; tasks: Tasks }

export const SCHEDULES: readonly Schedule[] = [
  { id: 'excavator', title: 'Crawler excavator', family: 'plant', tasks: merge(ENGINE, HYD, TRACKS, CAB, {
    shift: ['Bucket teeth, pins and retainers'], weekly: ['Grease every pin as the lubrication chart shows (bucket pins daily in heavy work)', 'Swing bearing grease'],
    oil: ['Swing gearbox oil level'], major: ['Swing gearbox oil change', 'Slew ring clearance and bolt check', 'Swing ring gear grease bath: inspect and renew'] }) },
  { id: 'wheel-loader', title: 'Wheel loader', family: 'plant', tasks: merge(ENGINE, HYD, WHEELS, CAB, {
    weekly: ['Grease loader linkage, articulation and steering cylinder pins', 'Drive shaft universal joints'], major: ['Articulation pins: play check', 'Brake accumulator pre-charge'] }) },
  { id: 'backhoe-loader', title: 'Backhoe loader', family: 'plant', tasks: merge(ENGINE, HYD, WHEELS, CAB, {
    weekly: ['Grease backhoe, swing, stabiliser and loader pins'], major: ['Swing cylinders and king-post pins: play check'] }) },
  { id: 'dozer', title: 'Crawler dozer', family: 'plant', tasks: merge(ENGINE, HYD, TRACKS, CAB, {
    shift: ['Blade cutting edges and end bits', 'Belly guards: clear debris (fire risk)'], weekly: ['Grease blade and ripper pins'], oil: ['Transmission and steering clutch oil level'], major: ['Transmission and torque converter oil and filters'] }) },
  { id: 'grader', title: 'Motor grader', family: 'plant', tasks: merge(ENGINE, HYD, WHEELS, CAB, {
    weekly: ['Grease circle, drawbar, blade lift and front axle pins'], oil: ['Tandem drive oil level'], major: ['Tandem oil change', 'Circle drive gearbox oil', 'Circle wear strips'] }) },
  { id: 'skid-steer', title: 'Skid-steer loader', family: 'plant', tasks: merge(ENGINE, HYD, CAB, {
    shift: ['Tyres or tracks; wheel nuts', 'Seat bar and interlocks working'], weekly: ['Grease lift arm, cylinder and attachment pins'], oil: ['Chain case oil level'], major: ['Chain case oil change; drive chain tension'] }) },
  { id: 'roller', title: 'Vibratory roller (compactor)', family: 'plant', tasks: merge(ENGINE, HYD, CAB, {
    shift: ['Water spray system (asphalt rollers)', 'Scrapers'], weekly: ['Grease articulation and steering'], oil: ['Drum vibration bearing oil level', 'Drum drive gearbox oil level'], major: ['Drum vibration bearing oil change', 'Rubber drum mounts: cracks'] }) },
  { id: 'dump-truck', title: 'Tipper (dump) truck', family: 'plant', tasks: merge(ENGINE, WHEELS, CAB, {
    shift: ['Air brake tanks: drain water', 'Body-down and tipping controls'], weekly: ['Grease kingpins, spring shackles, prop shafts and body hinge', 'Air dryer function'], oil: ['Tipping hydraulic oil level'], major: ['Air dryer cartridge', 'Brake linings and drums or discs', 'Steering box and drag links'] }) },
  { id: 'forklift', title: 'Counterbalance forklift', family: 'plant', tasks: merge(ENGINE, HYD, CAB, {
    shift: ['Forks: cracks, heel wear and locking pins', 'Lift chains: tension and damage', 'LPG trucks: cylinder, hose and connector leaks'], weekly: ['Mast rollers and chain lubrication'], major: ['Lift chain elongation check', 'Fork heel thickness and straightness', 'Mast tilt and lift drift'] }) },
  { id: 'tractor', title: 'Farm tractor', family: 'plant', tasks: merge(ENGINE, WHEELS, {
    shift: ['Three-point linkage pins and PTO guard'], weekly: ['Grease front axle, steering and linkage'], oil: ['Transmission and hydraulic (common) oil level'], second: ['Hydraulic/transmission filter'], major: ['Clutch and brake adjustment', 'Front axle oil change'] }) },
  { id: 'combine', title: 'Combine harvester', family: 'plant', tasks: merge(ENGINE, HYD, CAB, {
    shift: ['Clean chaff from the engine, radiator screen and exhaust (fire risk)', 'Knife sections and guards', 'Belts and chains: tension'], weekly: ['Grease and oil every point on the lubrication chart', 'Sieves and concave clearance'], yearly: ['After the season: clean out, check every belt, chain, bearing and the elevator'] }) },
  { id: 'generator-set', title: 'Diesel generator set', family: 'generator', tasks: merge(ENGINE, {
    shift: ['Controller: no alarms; battery charger on', 'Fuel day tank level'], weekly: ['Run on load or test run as the site plan says', 'Battery voltage and charger output'], major: ['Alternator: insulation resistance test, terminal tightness, air paths clean', 'Breaker and protection test'], yearly: ['Load bank test where the set seldom runs on load', 'Automatic transfer switch test'] }) },
  { id: 'marine-inboard', title: 'Inboard marine diesel', family: 'marine', tasks: merge(ENGINE, {
    shift: ['Raw-water seacock open and strainer clean', 'Cooling water at the exhaust after starting', 'Bilge dry; shaft seal drip or dripless seal dry'], weekly: ['Gearbox oil level', 'Batteries and charging'], oil: ['Raw-water impeller inspect (renew at the maker\'s interval)', 'Gearbox oil (at the maker\'s interval)'], major: ['Heat exchanger and oil cooler: clean', 'Exhaust mixing elbow: inspect', 'Anodes: engine, shaft and saildrive', 'Engine to shaft alignment (afloat)'], yearly: ['Saildrive diaphragm seal and engine mounts: inspect', 'Haul-out: propeller, cutless bearing, hull fittings'] }) },
  { id: 'outboard', title: 'Outboard motor', family: 'marine', tasks: {
    shift: ['Fuel tank, line and primer bulb', 'Kill cord fitted', 'Tell-tale stream after starting', 'Fresh-water flush after salt water'],
    weekly: ['Propeller: damage and fishing line on the shaft', 'Anodes', 'Battery and connections'],
    first: ['Engine oil and filter (four-stroke)', 'Gear oil'],
    oil: ['Engine oil and filter (four-stroke)', 'Gear oil change and check for water', 'Spark plugs', 'Fuel filter', 'Grease: swivel bracket, tilt tube, propeller shaft splines', 'Water pump impeller (at the maker\'s interval or yearly in salt water)'],
    major: ['Timing belt (where fitted) and valve clearance', 'Thermostat', 'Power trim and tilt fluid', 'Steering system'],
    yearly: ['Water pump impeller', 'Anodes', 'Fuel system: water separator and lines'],
  } },
];

export function schedulesFor(family: Family): Schedule[] {
  return SCHEDULES.filter((s) => s.family === family);
}

/** Next service hours for a level with interval `every`, given the hour meter. Due now when exactly on it. */
export function nextDue(hours: number, every: number): { at: number; inHours: number } | null {
  if (!Number.isFinite(hours) || !Number.isFinite(every) || hours < 0 || every <= 0) return null;
  const at = Math.ceil(hours / every) * every || every;
  return { at, inHours: at - hours };
}
