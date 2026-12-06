/**
 * Battery-to-inverter DC cable and protective device for the hub (audit 2026-12-06, C7).
 *
 * The Installation page printed "10 mm² battery cable" for a 5 kVA 48 V inverter (design current
 * about 116 A) and "25 mm²" for 3 × 8 kVA (about 555 A). Both would overheat. The size now comes
 * from the same engine the SolarGenius appliance calculator uses for its battery cable
 * (components/solar-modules/crc/core/calculator/SolarCalculatorEngine sizeConductor, audited exact),
 * not from a fixed string:
 *
 *   1. Design current      I_B = P_inverter ÷ (V_battery × η_inverter)        (per inverter)
 *   2. Protective device   I_n = next standard rating ≥ 1.25 × I_B            (continuous-load margin, as the engine)
 *   3. Cable               smallest copper cable with Iz = Iz,tab × Ca × Cg ≥ I_n
 *                          and voltage drop 2·L·I_n·ρ ÷ (S·V) ≤ the limit
 *        Iz,tab: IEC 60364-5-52 method C (clipped direct), PVC, two loaded conductors, 1.5–240 mm²;
 *        Ca (ambient, Table B.52.14) and Cg (grouping, Table B.52.17) from lib/solar/cableCorrections;
 *        ρ = 0.0225 Ω·mm²/m (copper at 70 °C).
 *   4. Above 240 mm² on one run the current is split over 2–4 equal parallel runs, each run then
 *      counted as a grouped circuit.
 *
 * Use the LOWEST battery voltage the inverter runs at (its low-voltage cut-off) for the worst-case
 * current; the nominal voltage gives a smaller, less safe answer. The inverter's surge current is
 * reported so the fuse or breaker can be chosen to ride through it; the battery's prospective
 * short-circuit current (from the battery data sheet) decides the device's breaking capacity.
 */
import { sizeConductor, BREAKERS_A } from '@/components/solar-modules/crc/core/calculator/SolarCalculatorEngine';
import { resolveConditions } from '@/lib/solar/cableCorrections';

/** Continuous-load margin on the design current before choosing the protective device (as the engine). */
export const DEVICE_MARGIN = 1.25;
/** Inverter efficiency used when none is entered: the repo's DISCHARGE_PATH_EFFICIENCY default (0.9), stated on screen. */
export const DEFAULT_INVERTER_EFFICIENCY = 0.9;
export const MAX_PARALLEL_RUNS = 4;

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
  /** Number of identical inverters, each with its own battery cable. */
  inverters?: number;
  ambientC?: number;
  circuits?: number;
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
  if (!(kw > 0) || !Number.isFinite(kw)) errors.push('Enter the inverter’s continuous output in kW (more than 0).');
  if (!(v > 0) || !Number.isFinite(v)) errors.push('Enter the battery voltage in V (more than 0).');
  if (!(eta > 0 && eta <= 1)) errors.push('Inverter efficiency must be between 0 and 100 %.');
  if (!(len > 0) || !Number.isFinite(len)) errors.push('Enter the one-way cable length in m (more than 0).');
  if (!(drop > 0 && drop <= 10)) errors.push('Voltage-drop limit must be between 0 and 10 %.');
  if (!(n >= 1 && n <= 50)) errors.push('Number of inverters must be 1 to 50.');
  const empty: DcCableResult = { ok: false, errors, designA: 0, totalDesignA: 0, surgeA: null, deviceA: null, runs: null, mm2: null, izTabA: null, izA: null, ca: null, cg: null, dropPct: null, efficiency: eta, method: [] };
  if (errors.length) return empty;

  const designA = (kw * 1000) / (v * eta);
  const surgeKw = Number(i.surgeKw);
  const surgeA = surgeKw > 0 && Number.isFinite(surgeKw) ? (surgeKw * 1000) / (v * eta) : null;
  const deviceA = BREAKERS_A.find((b) => b >= designA * DEVICE_MARGIN) ?? null;
  const method = [
    `I_B = ${kw} kW × 1000 ÷ (${v} V × ${eta}) = ${designA.toFixed(1)} A per inverter`,
    `Protective device ≥ ${DEVICE_MARGIN} × I_B = ${(designA * DEVICE_MARGIN).toFixed(1)} A`,
  ];
  if (deviceA === null) {
    return { ...empty, ok: false, errors: [`${(designA * DEVICE_MARGIN).toFixed(0)} A is above the largest standard device in the table (${BREAKERS_A[BREAKERS_A.length - 1]} A): use a higher battery voltage or more inverters, and have an engineer design the DC system.`], designA, totalDesignA: designA * n, surgeA, method };
  }
  method.push(`Next standard rating: I_n = ${deviceA} A`);
  const userCircuits = i.circuits !== undefined && Number.isInteger(Number(i.circuits)) && Number(i.circuits) >= 1 ? Number(i.circuits) : 1;
  for (let runs = 1; runs <= MAX_PARALLEL_RUNS; runs++) {
    const conditions = { ambientC: i.ambientC, circuits: Math.max(userCircuits, runs) };
    const perRun = deviceA / runs;
    const c = sizeConductor(perRun, len, v, drop, conditions);
    if (c) {
      const cond = resolveConditions(conditions);
      method.push(
        `Cable: ${runs > 1 ? `${runs} parallel runs, each carrying ${perRun.toFixed(1)} A, ` : ''}${c.mm2} mm² copper, Iz = ${c.izTabA} A (method C, PVC, 30 °C) × Ca ${c.ca.toFixed(2)} (${cond.ambientAssumed ? `assumed ${cond.ambientC} °C` : `${cond.ambientC} °C`}) × Cg ${c.cg.toFixed(2)} = ${c.izA.toFixed(1)} A ≥ ${perRun.toFixed(1)} A`,
        `Voltage drop = 2 × ${len} m × ${perRun.toFixed(1)} A × 0.0225 ÷ (${c.mm2} mm² × ${v} V) = ${c.dropPct} % ≤ ${drop} %`,
      );
      return { ok: true, errors: [], designA, totalDesignA: designA * n, surgeA, deviceA, runs, mm2: c.mm2, izTabA: c.izTabA, izA: c.izA, ca: c.ca, cg: c.cg, dropPct: c.dropPct, efficiency: eta, method };
    }
  }
  const cond = resolveConditions({ ambientC: i.ambientC, circuits: userCircuits });
  const why = cond.ca === undefined ? 'PVC cable has no rating above 60 °C ambient' : `no cable up to ${MAX_PARALLEL_RUNS} × 240 mm² meets both the rating and the ${drop} % drop over ${len} m`;
  return { ...empty, ok: false, errors: [`${why}. Shorten the run, raise the drop limit only if the inverter allows it, or have an engineer design the DC system.`], designA, totalDesignA: designA * n, surgeA, deviceA, method };
}
