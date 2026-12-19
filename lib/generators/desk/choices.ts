/** Choices around the set: guided sizing, synchronising options, generator against solar, and the smart tank logic. */
import { DIESEL_PRICE_SOURCE, nextGensetSize, sizeGenerator, type LoadItem, type SizingResult } from '@/lib/calculators/generatorSizing';
import { confirmedPriceFor } from '@/lib/pricing/voltkaConfirmedPrices';
import { fuelAtLoad, RATED_PF } from './setData';

/* ── Sizing ─────────────────────────────────────────────────────────────────────────────────── */

export interface DeskLoad { id: string; group: string; name: string; watts: number; start: number }
/** Running watts and starting multiple: planning values; the nameplate governs. Motors use 3, as the other sizing tools do. */
export const DESK_LOADS: readonly DeskLoad[] = [
  { id: 'led', group: 'Home and office', name: 'LED light', watts: 15, start: 1 },
  { id: 'socket', group: 'Home and office', name: 'TV, router and phone charging', watts: 200, start: 1 },
  { id: 'computer', group: 'Home and office', name: 'Desktop computer', watts: 200, start: 1 },
  { id: 'printer', group: 'Home and office', name: 'Office printer or copier', watts: 1000, start: 1 },
  { id: 'fridge', group: 'Home and office', name: 'Fridge', watts: 200, start: 3 },
  { id: 'freezer', group: 'Home and office', name: 'Deep freezer', watts: 300, start: 3 },
  { id: 'kettle', group: 'Home and office', name: 'Kettle or iron', watts: 2000, start: 1 },
  { id: 'shower', group: 'Home and office', name: 'Instant shower', watts: 5000, start: 1 },
  { id: 'cooker', group: 'Home and office', name: 'Electric cooker', watts: 6000, start: 1 },
  { id: 'ac1', group: 'Cooling and water', name: 'Air conditioner, 12,000 BTU', watts: 1200, start: 3 },
  { id: 'ac2', group: 'Cooling and water', name: 'Air conditioner, 24,000 BTU', watts: 2400, start: 3 },
  { id: 'cold', group: 'Cooling and water', name: 'Cold room', watts: 5000, start: 3 },
  { id: 'pump1', group: 'Cooling and water', name: 'Booster pump, 1 HP', watts: 1000, start: 3 },
  { id: 'pump5', group: 'Cooling and water', name: 'Borehole pump, 5.5 HP', watts: 4700, start: 3 },
  { id: 'pump20', group: 'Cooling and water', name: 'Borehole pump, 20 HP', watts: 16500, start: 3 },
  { id: 'welder', group: 'Workshop and industry', name: 'Welding machine', watts: 5000, start: 2 },
  { id: 'compressor', group: 'Workshop and industry', name: 'Air compressor, 10 HP', watts: 8500, start: 3 },
  { id: 'posho', group: 'Workshop and industry', name: 'Posho mill, 20 HP', watts: 16500, start: 3 },
  { id: 'lift', group: 'Workshop and industry', name: 'Passenger lift', watts: 11000, start: 2 },
  { id: 'motor50', group: 'Workshop and industry', name: 'Motor, 50 HP', watts: 40000, start: 3 },
  { id: 'steriliser', group: 'Workshop and industry', name: 'Steriliser or autoclave', watts: 6000, start: 1 },
  { id: 'server', group: 'Workshop and industry', name: 'Server rack', watts: 4000, start: 1 },
];

/** Starting points only: the customer changes every quantity. */
export const PREMISES: ReadonlyArray<{ id: string; name: string; loads: Record<string, number> }> = [
  { id: 'home', name: 'Home', loads: { led: 20, socket: 2, fridge: 1, freezer: 1, kettle: 1, pump1: 1 } },
  { id: 'apartment', name: 'Apartments', loads: { led: 80, socket: 12, fridge: 12, pump1: 2, lift: 1 } },
  { id: 'office', name: 'Office', loads: { led: 60, computer: 20, printer: 1, fridge: 1, ac1: 4 } },
  { id: 'shop', name: 'Shop or supermarket', loads: { led: 60, computer: 4, freezer: 8, cold: 1, ac2: 2 } },
  { id: 'school', name: 'School', loads: { led: 150, computer: 30, printer: 2, freezer: 2, pump5: 1 } },
  { id: 'clinic', name: 'Clinic or hospital', loads: { led: 100, computer: 12, fridge: 6, steriliser: 2, ac1: 4, pump5: 1 } },
  { id: 'hotel', name: 'Hotel', loads: { led: 200, socket: 30, freezer: 6, cold: 1, cooker: 2, lift: 1, pump5: 1 } },
  { id: 'farm', name: 'Farm or borehole', loads: { led: 20, cold: 1, pump20: 1 } },
  { id: 'workshop', name: 'Workshop or factory', loads: { led: 60, computer: 4, welder: 2, compressor: 1, motor50: 1 } },
];

/** Approximate height above sea level and a warm-day air temperature, for derating. */
export const PLACES: ReadonlyArray<{ id: string; name: string; alt: number; temp: number }> = [
  { id: 'nairobi', name: 'Nairobi and Central', alt: 1700, temp: 30 },
  { id: 'coast', name: 'Mombasa and the Coast', alt: 50, temp: 35 },
  { id: 'lake', name: 'Kisumu and the lake region', alt: 1150, temp: 35 },
  { id: 'rift', name: 'Nakuru, Naivasha, Kericho', alt: 1900, temp: 30 },
  { id: 'high', name: 'Eldoret, Nyahururu, highlands', alt: 2200, temp: 30 },
  { id: 'north', name: 'Garissa, Lodwar, northern Kenya', alt: 500, temp: 40 },
];

export const SIZING_MARGIN_PCT = 20;
export function adviseSize(counts: Record<string, number>, extraKw: number, placeId: string, hours = 4): SizingResult | null {
  const place = PLACES.find((p) => p.id === placeId) ?? PLACES[0];
  // Machines of one type start one after the other: the start surge of one unit is added, not all of them at once.
  const items: LoadItem[] = [];
  for (const l of DESK_LOADS) {
    const n = Math.min(5000, Math.max(0, Math.floor(Number(counts[l.id]) || 0)));
    if (!n) continue;
    if (l.start > 1) items.push({ watts: l.watts, quantity: 1, startingMultiplier: l.start });
    const rest = l.start > 1 ? n - 1 : n;
    if (rest > 0) items.push({ watts: l.watts, quantity: rest, startingMultiplier: 1 });
  }
  if (Number.isFinite(extraKw) && extraKw > 0) items.push({ watts: Math.min(extraKw, 20000) * 1000, quantity: 1, startingMultiplier: 1 });
  return sizeGenerator(items, { powerFactor: 0.8, safetyMargin: SIZING_MARGIN_PCT, altitude_m: place.alt, ambientTemp_C: place.temp, runHoursPerDay: hours });
}

/** Desk sizes start at 10 kVA and end at 3,000 kVA. */
export function deskSize(r: SizingResult | null): number | null {
  if (!r || r.recommendedKVA == null) return null;
  return Math.max(10, r.recommendedKVA);
}

export const kes = (n: number): string => `KES ${Math.round(n).toLocaleString('en-KE')}`;
export function priceLine(kva: number): string {
  const p = confirmedPriceFor(kva);
  if (!p) return 'Request current price';
  return [p.openKes ? `${kes(p.openKes)} open` : '', p.silentKes ? `${kes(p.silentKes)} silent` : ''].filter(Boolean).join(' · ');
}

/* ── Synchronising ──────────────────────────────────────────────────────────────────────────── */

/** The controller starts the next set before a running one passes this share of its rating. */
export const START_NEXT_AT = 0.8;
export interface SyncOption { key: 'one' | 'two' | 'n1'; name: string; sets: number; each: number; running: number; loadPct: number; lph: number; loseOne: string }

/** Three ways to build the same capacity, and how each one runs at a given load. */
export function syncOptions(totalKva: number, loadKw: number): SyncOption[] {
  const half = Math.max(10, nextGensetSize(totalKva / 2) as number);
  const build = (key: SyncOption['key'], name: string, sets: number, each: number): SyncOption => {
    const kw = each * RATED_PF;
    const running = Math.min(sets, Math.max(1, Math.ceil(loadKw / (kw * START_NEXT_AT) - 1e-9)));
    const share = Math.min(loadKw / running, kw);
    const left = (sets - 1) * kw;
    return {
      key, name, sets, each, running, loadPct: (share / kw) * 100, lph: fuelAtLoad(each, share) * running,
      loseOne: sets === 1 ? 'No generator supply until it is repaired' : left >= loadKw ? 'The building keeps its whole load' : `The other set carries ${Math.floor((left / loadKw) * 100)}% of the load`,
    };
  };
  return [build('one', 'One set', 1, totalKva), build('two', 'Two sets in sync', 2, half), build('n1', 'Two sets plus a spare (N+1)', 3, half)];
}

export interface SyncState { stage: 0 | 1 | 2 | 3 | 4; hz: number; volts: number; phaseDeg: number; closed: boolean; share2: number }
export const SYNC_CYCLE_S = 26;
export const SYNC_CLOSE_S = 18;
/** Second of the cycle at which each stage begins. */
export const SYNC_STAGE_AT = [0, 4, 8, 13, 19] as const;
export const SYNC_STAGES: ReadonlyArray<readonly [string, string]> = [
  ['Start', 'Generator 1 is carrying the building. Generator 2 starts and runs up to speed with its breaker open.'],
  ['Match the voltage', 'The voltage regulator brings generator 2 up to 415 V, the same as the live busbar.'],
  ['Match the speed', 'The governor trims generator 2 to a whisker above 50 Hz, so it will pick up load gently instead of being dragged.'],
  ['Match the phase, then close', 'The needle turns slowly clockwise to 12 o’clock. When the two waves lie on top of each other, the controller closes the breaker.'],
  ['Share the load', 'The two sets now work as one power station. The controllers move load across until each carries half.'],
];
/** Teaching animation, slowed down: what generator 2 is doing at second t of the cycle. */
export function syncState(t: number): SyncState {
  const s = ((t % SYNC_CYCLE_S) + SYNC_CYCLE_S) % SYNC_CYCLE_S;
  const ramp = (a: number, b: number, from: number, to: number) => from + (to - from) * Math.min(1, Math.max(0, (s - a) / (b - a)));
  const closed = s >= SYNC_CLOSE_S;
  let stage = 0;
  SYNC_STAGE_AT.forEach((at, i) => { if (s >= at) stage = i; });
  return {
    stage: stage as SyncState['stage'],
    hz: closed ? 50 : s < 8 ? ramp(0, 4, 0, 48) : ramp(8, 12, 48, 50.1),
    volts: ramp(4, 7.5, 0, 415),
    phaseDeg: closed ? 0 : -(((SYNC_CLOSE_S - s) ** 2 * 5) % 360),
    closed,
    share2: ramp(19, 23, 0, 50),
  };
}

/* ── Generator against solar ────────────────────────────────────────────────────────────────── */

/** Market reference rows C7, C4 and C2 (data/pricing/market-reference-2026-11.json), typical values, indicative. */
export const SOLAR_PV_KES_PER_KWP = 80_000;
export const SOLAR_BATTERY_KES_PER_KWH = 22_000;
export const SOLAR_INVERTER_KES_PER_KW = 22_800; // KES 114,000 for a 5 kW hybrid inverter
export const SUN_HOURS = 5;
export const PV_PERFORMANCE = 0.75;
export const BATTERY_USABLE = 0.85;

export interface PowerCompare {
  kva: number; generatorKes: number | null; fuelLPerYear: number; fuelKesPerYear: number;
  batteryKwh: number; pvKwp: number; solarKes: number; yearsToRepay: number; pick: 'generator' | 'solar' | 'both'; why: string;
}
/** The same job both ways: carry `loadKw` through `hours` of outage every day. */
export function comparePower(loadKw: number, hours: number, dieselKes: number = DIESEL_PRICE_SOURCE.kesPerL): PowerCompare | null {
  if (!(loadKw > 0 && loadKw <= 2000) || !(hours > 0 && hours <= 24)) return null;
  const kva = Math.max(10, nextGensetSize((loadKw * 1.2) / RATED_PF) ?? 3000);
  const price = confirmedPriceFor(kva);
  const fuelLPerYear = fuelAtLoad(kva, loadKw) * hours * 365;
  const kwh = loadKw * hours;
  const batteryKwh = kwh / BATTERY_USABLE;
  const pvKwp = kwh / (SUN_HOURS * PV_PERFORMANCE);
  const solarKes = batteryKwh * SOLAR_BATTERY_KES_PER_KWH + pvKwp * SOLAR_PV_KES_PER_KWP + loadKw * 1.2 * SOLAR_INVERTER_KES_PER_KW;
  const fuelKesPerYear = fuelLPerYear * dieselKes;
  const pick: PowerCompare['pick'] = loadKw <= 10 && hours <= 6 ? 'solar' : hours <= 2 ? 'generator' : 'both';
  const why = pick === 'solar'
    ? 'The load is small. Solar with a battery carries it silently and burns no fuel. Add a generator if you run heavy motors or cannot risk several cloudy days.'
    : pick === 'generator'
      ? 'The outages are short. A generator gives you full power straight away and burns little fuel in a year.'
      : 'Use both. Solar takes the daytime energy and cuts the fuel bill. The generator covers the night, the cloudy week and the big motors.';
  return { kva, generatorKes: price?.silentKes ?? price?.openKes ?? null, fuelLPerYear, fuelKesPerYear, batteryKwh, pvKwp, solarKes, yearsToRepay: solarKes / fuelKesPerYear, pick, why };
}

/* ── Smart reserve tank ─────────────────────────────────────────────────────────────────────── */

export type TankCase = 'normal' | 'refill' | 'pump' | 'leak' | 'overfill' | 'empty' | 'theft';
export interface TankState {
  name: string; baseLevel: number; reserveLevel: number; pump1: 'on' | 'off' | 'fault'; pump2: 'on' | 'off';
  valveOpen: boolean; flowOut: number; flowIn: number; alarm: boolean; message: string; does: string[];
}
/** Flow in litres per minute; levels in % of each tank. Start, stop and high set points as on the diesel automation drawing. */
export const TANK_CASES: Record<TankCase, TankState> = {
  normal: {
    name: 'Normal running', baseLevel: 62, reserveLevel: 78, pump1: 'off', pump2: 'off', valveOpen: false, flowOut: 0, flowIn: 0, alarm: false,
    message: 'BASE 62%   READY',
    does: ['The generator draws from its base tank.', 'Level sensors report both tanks to the PLC all the time.', 'The pumps are off and the safety valve is shut, so fuel cannot siphon across.'],
  },
  refill: {
    name: 'Automatic refill', baseLevel: 35, reserveLevel: 74, pump1: 'on', pump2: 'off', valveOpen: true, flowOut: 40, flowIn: 40, alarm: false,
    message: 'REFILL  40 / 40 L/min',
    does: ['The base tank has dropped to 35%, so the PLC opens the valve and starts the duty pump.', 'Meter 1 (leaving the reserve) and meter 2 (entering the base tank) agree, so the pipe is sound.', 'At 80% the PLC stops the pump and shuts the valve.'],
  },
  pump: {
    name: 'Duty pump fails', baseLevel: 33, reserveLevel: 74, pump1: 'fault', pump2: 'on', valveOpen: true, flowOut: 40, flowIn: 40, alarm: true,
    message: 'P1 NO FLOW   P2 ON',
    does: ['Pump 1 was told to run but the meter saw no flow.', 'The PLC stops it and starts the standby pump. The generator never notices.', 'The siren and strobe call someone to repair pump 1.'],
  },
  leak: {
    name: 'Pipe leak', baseLevel: 48, reserveLevel: 66, pump1: 'off', pump2: 'off', valveOpen: false, flowOut: 40, flowIn: 24, alarm: true,
    message: 'LEAK  OUT 40  IN 24',
    does: ['40 litres a minute left the reserve but only 24 arrived. The other 16 went somewhere else.', 'The PLC stops the pumps and shuts the valve.', 'The siren and strobe run until the fault is reset. The generator keeps running on its base tank.'],
  },
  overfill: {
    name: 'Overfill', baseLevel: 92, reserveLevel: 70, pump1: 'off', pump2: 'off', valveOpen: false, flowOut: 0, flowIn: 0, alarm: true,
    message: 'HIGH-HIGH   LOCKED',
    does: ['The fuel has passed the normal 80% stop.', 'A separate high-high float switch, wired directly and not through the PLC, cuts the pumps and the valve.', 'The siren and strobe run, and transfer stays locked until the level sensor is checked.'],
  },
  empty: {
    name: 'Reserve running out', baseLevel: 55, reserveLevel: 9, pump1: 'off', pump2: 'off', valveOpen: false, flowOut: 0, flowIn: 0, alarm: true,
    message: 'RESERVE 9%  STOP',
    does: ['At 20% the PLC already sent the message to order diesel.', 'At 10% it blocks the pumps, before they run dry and draw in air or sludge.', 'The siren and strobe run while the base tank still holds fuel, so there is time for a delivery.'],
  },
  theft: {
    name: 'Fuel theft', baseLevel: 60, reserveLevel: 58, pump1: 'off', pump2: 'off', valveOpen: false, flowOut: 0, flowIn: 0, alarm: true,
    message: 'LEVEL FALL  NO FLOW',
    does: ['The reserve level is falling while the pumps are off and both meters read zero.', 'Fuel is leaving another way: a hose, a drain valve or a tank leak.', 'The PLC sounds the siren and strobe and records the time and the litres lost.'],
  },
};
