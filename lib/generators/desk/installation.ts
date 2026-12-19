/**
 * Generator installation calculator (owner brief 2026-12-19: "the only thing a customer should fill is the distance
 * from the KPLC meter board"). Input: the set's kVA and one distance. Everything else is a stated design choice.
 * Hand-checked vectors: tests/regression/generators-sales-desk-2026-12-19.test.ts.
 *
 * Cable: armoured copper XLPE/SWA/PVC (BS 5467), current ratings and mV/A/m as printed on two cable makers' sheets
 * (BS 7671 Table 4E4A/4E4B values), read 2026-12-19.
 *  - Method D: one cable in a buried duct, 20 °C ground reference; corrected to 25 °C ground, 0.96
 *    = √((90 − 25)/(90 − 20)). Parallel buried cables touching: 0.75, 0.65, 0.60, 0.55, 0.50 for 2 to 6 (the buried
 *    grouping table already reviewed in lib/solar-genius/server/engineering-approval.js).
 *  - Method E: ladder in a covered trench or tray, corrected to 40 °C air, 0.91 (lib/solar/cableCorrections); single
 *    layer touching on ladder: 0.87, 0.82, 0.80, 0.80, 0.79, 0.79, 0.78, 0.78 for 2 to 9, no further reduction above 9
 *    (IEC 60364-5-52 grouping table, ladder row).
 * Coordination: Ib ≤ In ≤ Iz. Volt drop: at most 2.5 % from the set to the changeover, so the building's own circuits
 * keep the rest of their allowance.
 */
import { ambientFactorXlpeAir } from '@/lib/solar/cableCorrections';
import { canopyFor, controlVolts, fuelTable, RATED_PF } from './setData';

export interface CableRow { mm2: number; d: number; e: number; mv: number }
/** Four-core, three-phase balanced: amps buried in duct (D), on ladder (E), mV/A/m. */
export const SWA_4C: readonly CableRow[] = [
  { mm2: 2.5, d: 28, e: 33, mv: 16 }, { mm2: 4, d: 36, e: 44, mv: 10 }, { mm2: 6, d: 44, e: 56, mv: 6.8 },
  { mm2: 10, d: 58, e: 78, mv: 4 }, { mm2: 16, d: 75, e: 99, mv: 2.5 }, { mm2: 25, d: 96, e: 131, mv: 1.65 },
  { mm2: 35, d: 115, e: 162, mv: 1.15 }, { mm2: 50, d: 135, e: 197, mv: 0.87 }, { mm2: 70, d: 167, e: 251, mv: 0.6 },
  { mm2: 95, d: 197, e: 304, mv: 0.45 }, { mm2: 120, d: 223, e: 353, mv: 0.37 }, { mm2: 150, d: 251, e: 406, mv: 0.3 },
  { mm2: 185, d: 281, e: 463, mv: 0.26 }, { mm2: 240, d: 324, e: 546, mv: 0.21 }, { mm2: 300, d: 365, e: 628, mv: 0.185 },
];
/** Two-core, single-phase. */
export const SWA_2C: readonly CableRow[] = [
  { mm2: 2.5, d: 33, e: 39, mv: 19 }, { mm2: 4, d: 43, e: 52, mv: 12 }, { mm2: 6, d: 53, e: 66, mv: 7.9 },
  { mm2: 10, d: 71, e: 90, mv: 4.7 }, { mm2: 16, d: 91, e: 115, mv: 2.9 }, { mm2: 25, d: 116, e: 152, mv: 1.9 },
  { mm2: 35, d: 139, e: 188, mv: 1.35 }, { mm2: 50, d: 164, e: 228, mv: 1 }, { mm2: 70, d: 203, e: 291, mv: 0.69 },
  { mm2: 95, d: 239, e: 354, mv: 0.52 }, { mm2: 120, d: 271, e: 410, mv: 0.42 }, { mm2: 150, d: 306, e: 472, mv: 0.35 },
  { mm2: 185, d: 343, e: 539, mv: 0.29 }, { mm2: 240, d: 395, e: 636, mv: 0.24 }, { mm2: 300, d: 446, e: 732, mv: 0.21 },
];

export const BREAKERS: readonly number[] = [16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 320, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3200, 4000, 5000];
export const ATS_FRAMES: readonly number[] = [63, 100, 125, 160, 250, 400, 630, 800, 1000, 1250, 1600, 2000, 2500, 3200, 4000, 5000];
const STD_MM2 = [2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240, 300];

export const VD_LIMIT_PCT = 2.5;
export const GROUND_25C = 0.96;
export const AIR_C = 40;
/** Breakers up to this size are fed by cable in a buried duct; above it, on ladder in a covered trench. */
export const BURIED_MAX_A = 250;
export const MAX_PARALLEL = 16;
export const MAX_DISTANCE_M = 1000;
const GROUP_D = [1, 0.75, 0.65, 0.6, 0.55, 0.5];
const GROUP_E = [1, 0.87, 0.82, 0.8, 0.8, 0.79, 0.79, 0.78, 0.78];

/** Cable route: the customer's distance plus 10 % for bends and 3 m of tail at each end, whole metres. */
export function routeLength(distanceM: number): number {
  return Math.ceil(distanceM * 1.1 + 6 - 1e-9);
}

export interface PowerCable { runs: number; mm2: number; cores: 2 | 4; method: 'buried' | 'ladder'; capacityA: number; dropV: number; dropPct: number }

/** Fewest cables first, then the smallest size that carries the breaker and keeps the volt drop in the limit. */
export function chooseCable(ib: number, inA: number, lengthM: number, single = false): PowerCable | null {
  const table = single ? SWA_2C : SWA_4C;
  const volts = single ? 240 : 415;
  const method: PowerCable['method'] = inA <= BURIED_MAX_A ? 'buried' : 'ladder';
  const ca = method === 'buried' ? GROUND_25C : (ambientFactorXlpeAir(AIR_C) as number);
  const maxRuns = method === 'buried' ? GROUP_D.length : MAX_PARALLEL;
  for (let runs = 1; runs <= maxRuns; runs++) {
    const cg = method === 'buried' ? GROUP_D[runs - 1] : GROUP_E[Math.min(runs, GROUP_E.length) - 1];
    for (const r of table) {
      const capacityA = (method === 'buried' ? r.d : r.e) * ca * cg * runs;
      const dropV = (r.mv * ib * lengthM) / 1000 / runs;
      const dropPct = (dropV / volts) * 100;
      if (capacityA >= inA && dropPct <= VD_LIMIT_PCT) {
        return { runs, mm2: r.mm2, cores: single ? 2 : 4, method, capacityA, dropV, dropPct };
      }
    }
  }
  return null;
}

/** Protective earth per cable run (BS 7671 Table 54.7): S up to 16 mm², 16 up to 35 mm², then S/2. */
export function earthMm2(phaseMm2: number): number {
  const need = phaseMm2 <= 16 ? phaseMm2 : phaseMm2 <= 35 ? 16 : phaseMm2 / 2;
  return STD_MM2.find((s) => s >= need - 1e-9) as number;
}

/** Copper conductor resistance at 20 °C, Ω/km (IEC 60228), raised 20 % for a warm cable. */
const R20: ReadonlyArray<readonly [number, number]> = [[1.5, 12.1], [2.5, 7.41], [4, 4.61]];
export const CONTROL_LOOP_A = 0.2;
export const CONTROL_DROP = 0.1;
/** Smallest control core that keeps a 0.2 A relay loop within 10 % of the set's 12 or 24 V DC supply. */
export function controlCoreMm2(lengthM: number, vdc: number): number | null {
  const hit = R20.find(([, r]) => ((2 * lengthM * r * 1.2) / 1000) * CONTROL_LOOP_A <= vdc * CONTROL_DROP);
  return hit ? hit[0] : null;
}

export const CONTROL_CORES: ReadonlyArray<readonly [string, number]> = [
  ['Remote start, from the changeover panel', 2],
  ['Mains healthy / mains failed', 2],
  ['Generator on load', 2],
  ['Common alarm to the building', 2],
  ['Emergency stop button', 2],
  ['Spare', 2],
];

/** 240 V supply to the set for the battery charger and engine heater: assumed 3 kW up to 1,000 kVA, 6 kW above. */
export function auxiliarySupply(kva: number, lengthM: number): { kw: number; breakerA: number; mm2: number | null } {
  const kw = kva <= 1000 ? 3 : 6;
  const amps = (kw * 1000) / 240;
  const breakerA = BREAKERS.find((b) => b >= amps) as number;
  const row = SWA_2C.find((r) => r.d * GROUND_25C >= breakerA && (r.mv * amps * lengthM) / 1000 <= 240 * 0.03);
  return { kw, breakerA, mm2: row ? row.mm2 : null };
}

export const CONCRETE_KG_M3 = 2400;
export interface Plinth { lengthM: number; widthM: number; depthM: number; volumeM3: number; wetKg: number; concreteKg: number }
/**
 * Plinth: 300 mm wider than the set on every side; concrete at least as heavy as the set when full:
 * depth = wet weight ÷ (2,400 × length × width), rounded up to 50 mm, never under 150 mm.
 * Wet weight = dry weight + 5 % (oil and coolant, allowance) + a full base tank at 0.84 kg/L.
 */
export function plinthFor(kva: number): Plinth {
  const s = canopyFor(kva);
  const up = (v: number, step: number) => Math.ceil(v / step - 1e-9) * step;
  const lengthM = +up(s.l / 1000 + 0.6, 0.1).toFixed(1);
  const widthM = +up(s.w / 1000 + 0.6, 0.1).toFixed(1);
  const wetKg = Math.round(s.kg * 1.05 + s.tankL * 0.84);
  const depthM = +Math.max(0.15, up(wetKg / (CONCRETE_KG_M3 * lengthM * widthM), 0.05)).toFixed(2);
  const volumeM3 = +(lengthM * widthM * depthM).toFixed(2);
  return { lengthM, widthM, depthM, volumeM3, wetKg, concreteKg: Math.round(volumeM3 * CONCRETE_KG_M3) };
}

/** Shade: 1 m clear on both sides and the back, 1.5 m at the control panel end, 1.5 m above the set. */
export function shadeFor(kva: number): { lengthM: number; widthM: number; heightM: number } {
  const s = canopyFor(kva);
  const r = (v: number) => +(Math.ceil(v * 10 - 1e-9) / 10).toFixed(1);
  return { lengthM: r(s.l / 1000 + 2.5), widthM: r(s.w / 1000 + 2), heightM: r(s.h / 1000 + 1.5) };
}

export interface Installation {
  kva: number; kw: number; phase: 'single' | 'three'; volts: number; distanceM: number; routeM: number;
  ib: number; breakerA: number; poles: 2 | 4; atsA: number;
  cable: PowerCable | null; earth: { mm2: number; runs: number } | null;
  control: { cores: number; mm2: number | null; vdc: number };
  aux: ReturnType<typeof auxiliarySupply>;
  fuel: { full: number; threeQuarter: number; half: number; tankL: number; tankHours: number; reserve24L: number };
  plinth: Plinth; shade: ReturnType<typeof shadeFor>; set: ReturnType<typeof canopyFor>;
  notes: string[];
}

export function designInstallation(kva: number, distanceM: number): Installation | null {
  if (!(kva >= 10 && kva <= 3000) || !Number.isFinite(distanceM) || distanceM < 1 || distanceM > MAX_DISTANCE_M) return null;
  const single = kva <= 10;
  const volts = single ? 240 : 415;
  const ib = single ? (kva * 1000) / volts : (kva * 1000) / (Math.sqrt(3) * volts);
  const breakerA = BREAKERS.find((b) => b >= ib) as number;
  const atsA = ATS_FRAMES.find((b) => b >= breakerA) as number;
  const routeM = routeLength(distanceM);
  const cable = chooseCable(ib, breakerA, routeM, single);
  const vdc = controlVolts(kva);
  const [full, threeQuarter, half] = fuelTable(kva);
  const set = canopyFor(kva);
  const notes: string[] = [];
  if (!cable) notes.push(`At ${distanceM} m the voltage drop is too high even for parallel cables. Standing the set closer, or sending the power at high voltage through transformers, is the better design: ask our engineers.`);
  if (cable && breakerA >= 2500) notes.push('At this current, busbar trunking is often neater than many parallel cables. We price both.');
  if (cable && cable.runs > 1) notes.push('Parallel cables must be the same type, size and length, so each carries an equal share.');
  return {
    kva, kw: kva * RATED_PF, phase: single ? 'single' : 'three', volts, distanceM, routeM,
    ib, breakerA, poles: single ? 2 : 4, atsA, cable,
    earth: cable ? { mm2: earthMm2(cable.mm2), runs: cable.runs } : null,
    control: { cores: CONTROL_CORES.reduce((a, [, n]) => a + n, 0), mm2: controlCoreMm2(routeM, vdc), vdc },
    aux: auxiliarySupply(kva, routeM),
    fuel: { full, threeQuarter, half, tankL: set.tankL, tankHours: set.tankL / threeQuarter, reserve24L: Math.ceil((threeQuarter * 24) / 100) * 100 },
    plinth: plinthFor(kva), shade: shadeFor(kva), set, notes,
  };
}

export function cableText(c: PowerCable | null): string {
  if (!c) return 'Needs an engineer’s design at this distance';
  return `${c.runs > 1 ? `${c.runs} × ` : ''}${c.cores}-core ${c.mm2} mm² copper armoured`;
}
