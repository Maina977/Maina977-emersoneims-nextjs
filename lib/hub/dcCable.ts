/**
 * Battery-to-inverter DC cable and protective device for the hub (audit 2026-12-06, C7).
 *
 * The Installation page printed "10 mm² battery cable" for a 5 kVA 48 V inverter (design current
 * about 116 A) and "25 mm²" for 3 × 8 kVA (about 555 A). Both would overheat. The size is now
 * calculated, not a fixed string:
 *
 *   1. Design current      I_B = P_inverter ÷ (V_battery × η_inverter)        (per inverter)
 *   2. Protective device   I_n = next standard rating ≥ 1.25 × I_B            (design assumption, below)
 *   3. Cable               smallest copper cable with Iz = Iz,tab × Ca × Cg ≥ I_n
 *                          and voltage drop 2·L·I_n·ρ ÷ (S·V) ≤ the limit
 *        Iz,tab: IEC 60364-5-52 method C (clipped direct), PVC, two loaded conductors, 1.5–240 mm²
 *               (AMPACITY_A below: the SolarGenius engine's table, copied unchanged; a test proves
 *               every row equals what its sizeConductor uses);
 *        Ca:    ambient, Table B.52.14, from lib/solar/cableCorrections;
 *        Cg:    grouping, Table B.52.17, for the number of cable pairs run together and how they run:
 *               "bunched" (the table's bunched / enclosed row, lib/solar/cableCorrections GROUPING_AIR)
 *               or "single layer on a wall, floor or unperforated tray" (WALL_SINGLE_LAYER below);
 *        ρ = 0.0225 Ω·mm²/m (copper at 70 °C).
 *   4. Above 240 mm² on one run the current is split over 2–4 equal parallel runs per inverter; every
 *      run is then one more grouped circuit.
 *
 * Review of the hub fix (2026-12-06): (1) grouping was ignored for several inverters: 3 × 8 kW at
 * 48 V showed 120 mm², but 3 pairs bunched (Cg 0.70) need 250 ÷ (0.87 × 0.70) = 410 A, so 240 mm²;
 * (2) the default voltage was nominal 48 V; it is now the low-voltage cut-off for the chosen
 * chemistry (assumptions, below); (3) the 1.25 margin is now labelled.
 *
 * The inverter's surge current is reported so the fuse or breaker can be chosen to ride through it;
 * the battery's prospective short-circuit current (from the battery data sheet) decides the device's
 * breaking capacity.
 */
import { BREAKERS_A } from '@/components/solar-modules/crc/core/calculator/SolarCalculatorEngine';
import { resolveConditions, GROUPING_AIR } from '@/lib/solar/cableCorrections';

/**
 * Protective-device margin: a DESIGN ASSUMPTION shown on screen. It follows the 125 % continuous-load
 * rule of the US National Electrical Code (210.20(A) for branch circuits, 215.3 for feeders: device
 * ≥ non-continuous load + 125 % of the continuous load). IEC 60364-4-43 itself only requires
 * I_B ≤ I_n ≤ I_z; the margin keeps a fuse or breaker running at full inverter output below its rating.
 */
export const DEVICE_MARGIN = 1.25;
/** Inverter efficiency used when none is entered: the repo's DISCHARGE_PATH_EFFICIENCY default (0.9), stated on screen. */
export const DEFAULT_INVERTER_EFFICIENCY = 0.9;
export const MAX_PARALLEL_RUNS = 4;
const RHO_70C = 0.0225;

/** Copper, PVC, two loaded conductors, IEC 60364-5-52 method C, A: SolarCalculatorEngine's AMPACITY_A, unchanged. */
export const AMPACITY_A: ReadonlyArray<readonly [number, number]> = [
  [1.5, 19.5], [2.5, 27], [4, 36], [6, 46], [10, 63], [16, 85], [25, 112], [35, 138],
  [50, 168], [70, 213], [95, 258], [120, 299], [150, 344], [185, 392], [240, 461],
];

/**
 * IEC 60364-5-52 Table B.52.17, row "single layer on a wall, floor or unperforated tray" (touching),
 * circuits 1–9; the table gives no further reduction above 9 circuits for this arrangement.
 * Checked against two reproductions (2026-12-06): a copy of the IEC table (1.00, 0.85, 0.79, 0.75,
 * 0.73, 0.72, 0.72, 0.71, 0.70) and the same column of the BS 7671 grouping table as printed in
 * The Electricians Guide (Whitfield), "clipped to a non-metallic surface, touching".
 */
export const WALL_SINGLE_LAYER: Record<number, number> = { 1: 1.0, 2: 0.85, 3: 0.79, 4: 0.75, 5: 0.73, 6: 0.72, 7: 0.72, 8: 0.71, 9: 0.7 };

export type CableArrangement = 'bunched' | 'wall';
export const ARRANGEMENT_LABEL: Record<CableArrangement, string> = {
  bunched: 'Bunched together (in trunking, conduit or a bundle)',
  wall: 'Single layer on a wall, floor or unperforated tray, touching',
};

/** Cg for `circuits` run together in `arrangement`, or undefined where the table gives none. */
export function groupingFactor(arrangement: CableArrangement, circuits: number): number | undefined {
  const n = Math.max(1, Math.ceil(circuits));
  if (arrangement === 'wall') return WALL_SINGLE_LAYER[Math.min(n, 9)];
  const keys = Object.keys(GROUPING_AIR).map(Number).sort((a, b) => a - b);
  const k = keys.find((t) => t >= n);
  return k === undefined ? undefined : GROUPING_AIR[k];
}

/**
 * Battery voltage at the inverter's low-voltage cut-off: ASSUMPTIONS, shown and editable. The
 * inverter's own cut-off setting replaces them.
 *  - lead-acid: 1.75 V per cell × 24 cells = 42 V (a common end-of-discharge voltage in lead-acid data sheets);
 *  - LiFePO₄:   2.75 V per cell × 16 cells = 44 V.
 */
export const CUTOFF_V: Record<'lfp' | 'lead-acid', { perCell: number; cells48: number; v48: number; text: string }> = {
  lfp: { perCell: 2.75, cells48: 16, v48: 44, text: 'LiFePO₄: 2.75 V per cell × 16 cells = 44 V (assumption; use your inverter’s low-voltage cut-off)' },
  'lead-acid': { perCell: 1.75, cells48: 24, v48: 42, text: 'Lead-acid: 1.75 V per cell × 24 cells = 42 V (assumption; use your inverter’s low-voltage cut-off)' },
};

export interface DcCableInput {
  /** Continuous AC output of ONE inverter, kW. */
  inverterKw: number;
  /** Battery voltage used for the current: low-voltage cut-off (preferred) or nominal, V. */
  batteryV: number;
  /** Inverter DC-to-AC efficiency, 0–1. */
  efficiency?: number;
  /** One-way cable length battery → inverter, m. */
  oneWayM: number;
  /** Voltage-drop limit, % of battery voltage. */
  maxDropPct: number;
  /** Inverter surge (peak) AC power for a few seconds, kW, from its data sheet. Optional. */
  surgeKw?: number;
  /** Number of identical inverters, each with its own battery cable pair. */
  inverters?: number;
  ambientC?: number;
  /** Cable pairs run together (grouped). Not entered: the number of inverters. Never fewer than that. */
  circuits?: number;
  /** How the grouped pairs run. Not entered: bunched (the lower factor). */
  arrangement?: CableArrangement;
}

export interface DcCableResult {
  ok: boolean;
  errors: string[];
  designA: number;
  totalDesignA: number;
  surgeA: number | null;
  deviceA: number | null;
  runs: number | null;
  mm2: number | null;
  izTabA: number | null;
  izA: number | null;
  ca: number | null;
  cg: number | null;
  /** Cable pairs grouped together in the chosen size (pairs run together × parallel runs). */
  groupedCircuits: number | null;
  arrangement: CableArrangement;
  dropPct: number | null;
  efficiency: number;
  method: string[];
}

export function sizeDcBatteryCable(i: DcCableInput): DcCableResult {
  const errors: string[] = [];
  const kw = Number(i.inverterKw);
  const v = Number(i.batteryV);
  const eta = i.efficiency === undefined || i.efficiency === null || !Number.isFinite(Number(i.efficiency)) ? DEFAULT_INVERTER_EFFICIENCY : Number(i.efficiency);
  const len = Number(i.oneWayM);
  const drop = Number(i.maxDropPct);
  const n = i.inverters === undefined ? 1 : Math.floor(Number(i.inverters));
  const arrangement: CableArrangement = i.arrangement === 'wall' ? 'wall' : 'bunched';
  if (!(kw > 0) || !Number.isFinite(kw)) errors.push('Enter the inverter’s continuous output in kW (more than 0).');
  if (!(v > 0) || !Number.isFinite(v)) errors.push('Enter the battery voltage in V (more than 0).');
  if (!(eta > 0 && eta <= 1)) errors.push('Inverter efficiency must be between 0 and 100 %.');
  if (!(len > 0) || !Number.isFinite(len)) errors.push('Enter the one-way cable length in m (more than 0).');
  if (!(drop > 0 && drop <= 10)) errors.push('Voltage-drop limit must be between 0 and 10 %.');
  if (!(n >= 1 && n <= 50)) errors.push('Number of inverters must be 1 to 50.');
  const enteredCircuits = i.circuits === undefined || i.circuits === null || !Number.isFinite(Number(i.circuits)) ? null : Math.floor(Number(i.circuits));
  if (enteredCircuits !== null && enteredCircuits < 1) errors.push('Cable pairs run together must be 1 or more.');
  const empty: DcCableResult = { ok: false, errors, designA: 0, totalDesignA: 0, surgeA: null, deviceA: null, runs: null, mm2: null, izTabA: null, izA: null, ca: null, cg: null, groupedCircuits: null, arrangement, dropPct: null, efficiency: eta, method: [] };
  if (errors.length) return empty;

  // Every inverter's pair is grouped with the others unless the user says fewer run together; never fewer than n.
  const pairsTogether = Math.max(n, enteredCircuits ?? n);
  const designA = (kw * 1000) / (v * eta);
  const surgeKw = Number(i.surgeKw);
  const surgeA = surgeKw > 0 && Number.isFinite(surgeKw) ? (surgeKw * 1000) / (v * eta) : null;
  const deviceA = BREAKERS_A.find((b) => b >= designA * DEVICE_MARGIN) ?? null;
  const method = [
    `I_B = ${kw} kW × 1000 ÷ (${v} V × ${eta}) = ${designA.toFixed(1)} A per inverter`,
    `Protective device ≥ ${DEVICE_MARGIN} × I_B = ${(designA * DEVICE_MARGIN).toFixed(1)} A (design margin, after the 125 % continuous-load rule of NEC 210.20(A) / 215.3)`,
  ];
  if (deviceA === null) {
    return { ...empty, ok: false, errors: [`${(designA * DEVICE_MARGIN).toFixed(0)} A is above the largest standard device in the table (${BREAKERS_A[BREAKERS_A.length - 1]} A): use a higher battery voltage or more inverters, and have an engineer design the DC system.`], designA, totalDesignA: designA * n, surgeA, method };
  }
  method.push(`Next standard rating: I_n = ${deviceA} A`);
  const cond = resolveConditions({ ambientC: i.ambientC });
  const ca = cond.ca;
  if (ca === undefined) {
    return { ...empty, ok: false, errors: ['PVC cable has no rating above 60 °C ambient. Have an engineer size this cable from the cable maker’s data.'], designA, totalDesignA: designA * n, surgeA, deviceA, method };
  }
  for (let runs = 1; runs <= MAX_PARALLEL_RUNS; runs++) {
    const grouped = pairsTogether * runs;
    const cg = groupingFactor(arrangement, grouped);
    if (cg === undefined) break;
    const perRun = deviceA / runs;
    for (const [mm2, amp] of AMPACITY_A) {
      const iz = amp * ca * cg;
      if (iz < perRun) continue;
      const dropPct = ((2 * len * perRun * RHO_70C) / mm2 / v) * 100;
      if (dropPct > drop) continue;
      method.push(
        `Grouping: ${grouped} cable pair${grouped > 1 ? 's' : ''} run together, ${ARRANGEMENT_LABEL[arrangement].toLowerCase()}: Cg ${cg.toFixed(2)} (IEC 60364-5-52 Table B.52.17)`,
        `Cable: ${runs > 1 ? `${runs} parallel runs per inverter, each carrying ${perRun.toFixed(1)} A, ` : ''}${mm2} mm² copper, Iz = ${amp} A (method C, PVC, 30 °C) × Ca ${ca.toFixed(2)} (${cond.ambientAssumed ? `assumed ${cond.ambientC} °C` : `${cond.ambientC} °C`}) × Cg ${cg.toFixed(2)} = ${iz.toFixed(1)} A ≥ ${perRun.toFixed(1)} A`,
        `Voltage drop = 2 × ${len} m × ${perRun.toFixed(1)} A × 0.0225 ÷ (${mm2} mm² × ${v} V) = ${(Math.round(dropPct * 100) / 100).toFixed(2)} % ≤ ${drop} %`,
      );
      return { ok: true, errors: [], designA, totalDesignA: designA * n, surgeA, deviceA, runs, mm2, izTabA: amp, izA: iz, ca, cg, groupedCircuits: grouped, arrangement, dropPct: Math.round(dropPct * 100) / 100, efficiency: eta, method };
    }
  }
  return { ...empty, ok: false, errors: [`No cable up to ${MAX_PARALLEL_RUNS} × 240 mm² per inverter meets both the rating and the ${drop} % drop over ${len} m with this grouping. Shorten the run, space the cables apart, raise the drop limit only if the inverter allows it, or have an engineer design the DC system.`], designA, totalDesignA: designA * n, surgeA, deviceA, method };
}
