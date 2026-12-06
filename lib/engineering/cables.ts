/**
 * CABLE SIZING REFERENCE (2026-12-06)
 *
 * Owner: "mention all the cable sizes, recommended type etc. in all related jobs:
 * UPS, generators, solar, inverters, motors". Aim: a reference students and
 * engineers can cite, so every number here is sourced and the arithmetic is
 * hand-checked in tests/engineering/cables.test.ts.
 *
 * Sources and how they were checked (2026-12-06):
 * - Current-carrying capacities: IEC 60364-5-52:2009 Annex B. The standard's own
 *   tables could not be read (paid; the free samples stop at the contents).
 *   Only values that agree in at least two independent copies are published:
 *   (1) BS 7671 Tables 4D1A/4D2A (the UK implementation, same values for these
 *   columns), (2) ECalPro's reproduction of Table B.52.2, and (3) the repo's
 *   already-reviewed tables (lib/hub/dcCable AMPACITY_A, components/solar/
 *   acCableSizing). XLPE columns were NOT published: the copies disagree
 *   (e.g. method C 4 mm²: 42 A vs 45 A).
 * - Correction factors: Table B.52.14 (ambient) and B.52.17 (grouping), reused
 *   from lib/solar/cableCorrections and lib/hub/dcCable (reviewed 2026-11-29).
 * - Voltage drop: IEC 60364-5-52 Annex G: u = b·(ρ1·L/S·cosφ + λ·L·sinφ)·Ib,
 *   ρ1 = 0.0225 Ω·mm²/m (copper, 1.25 × ρ20), λ = 0.08 mΩ/m; limits Table G.52.1.
 * - Coordination: IEC 60364-4-43 433.1: Ib ≤ In ≤ Iz and I2 ≤ 1.45·Iz.
 * - Short circuit: IEC 60364-4-43 434.5.2: S ≥ √(I²t)/k; k from Table 43A.
 */

export type Method = 'A1' | 'A2' | 'B1' | 'B2' | 'C' | 'E';

export const METHOD_LABEL: Record<Method, string> = {
  A1: 'A1: insulated single-core conductors in conduit in a thermally insulated wall',
  A2: 'A2: multicore cable in conduit in a thermally insulated wall',
  B1: 'B1: insulated single-core conductors in conduit or trunking on a wall',
  B2: 'B2: multicore cable in conduit or trunking on a wall',
  C: 'C: cable clipped direct to a wall (single or multicore)',
  E: 'E: multicore cable in free air or on perforated tray',
};

export const SIZES_MM2 = [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240] as const;

/**
 * Copper, PVC (70 °C), TWO loaded conductors (single phase or DC), 30 °C air,
 * amperes, IEC 60364-5-52 Table B.52.2 (methods A1–C) and Table B.52.10 (E),
 * = BS 7671 Table 4D1A cols 2, 4, 6 / 4D2A cols 3, 4, 6, 8. Index matches SIZES_MM2.
 */
export const PVC_CU_TWO_LOADED: Record<Method, readonly number[]> = {
  A1: [14.5, 19.5, 26, 34, 46, 61, 80, 99, 119, 151, 182, 210, 240, 273, 320],
  A2: [14, 18.5, 25, 32, 43, 57, 75, 92, 110, 139, 167, 192, 219, 248, 291],
  B1: [17.5, 24, 32, 41, 57, 76, 101, 125, 151, 192, 232, 269, 300, 341, 400],
  B2: [16.5, 23, 30, 38, 52, 69, 90, 111, 133, 168, 201, 232, 258, 294, 344],
  C: [19.5, 27, 36, 46, 63, 85, 112, 138, 168, 213, 258, 299, 344, 392, 461],
  E: [22, 30, 40, 51, 70, 94, 119, 148, 180, 232, 282, 328, 379, 434, 514],
};

/**
 * Copper, PVC, THREE loaded conductors (three phase), method B1, amperes,
 * IEC 60364-5-52 Table B.52.4 = BS 7671 4D1A col 5; components/solar/acCableSizing.
 * Published 4–95 mm² only: the sizes where two copies were compared.
 */
export const PVC_CU_THREE_LOADED_B1: readonly (readonly [number, number])[] = [
  [4, 28], [6, 36], [10, 50], [16, 68], [25, 89], [35, 110], [50, 134], [70, 171], [95, 207],
];

/** IEC 60364-5-52 Table G.52.1, maximum voltage drop from the origin of the installation. */
export const VOLTAGE_DROP_LIMITS = [
  { supply: 'Low-voltage installation supplied directly from a public LV network (most Kenya Power customers)', lightingPct: 3, otherPct: 5 },
  { supply: 'Installation supplied from a private LV supply (own transformer or generator)', lightingPct: 6, otherPct: 8 },
] as const;

/** IEC 60364-5-52 Annex G constants. */
export const RHO1_CU = 0.0225; // Ω·mm²/m, copper in normal service (1.25 × ρ20)
export const LAMBDA_OHM_PER_M = 0.08e-3; // 0.08 mΩ/m

/** IEC 60364-4-43 Table 43A, k for copper conductors (initial → final temperature). */
export const K_COPPER = [
  { insulation: 'PVC (70 °C), up to 300 mm²', k: 115 },
  { insulation: 'XLPE or EPR (90 °C)', k: 143 },
] as const;

export function iz(tabulated: number, ca: number, cg: number): number {
  return tabulated * ca * cg;
}

/**
 * Smallest tabulated size whose Iz (after Ca and Cg) is at least `inA`.
 * Returns undefined above the table (then: parallel cables or the maker's data).
 */
export function smallestSizeTwoLoaded(method: Method, inA: number, ca = 1, cg = 1): { mm2: number; izTab: number; iz: number } | undefined {
  const col = PVC_CU_TWO_LOADED[method];
  for (let i = 0; i < SIZES_MM2.length; i++) {
    const z = iz(col[i], ca, cg);
    if (z >= inA) return { mm2: SIZES_MM2[i], izTab: col[i], iz: z };
  }
  return undefined;
}

export function smallestSizeThreeLoadedB1(inA: number, ca = 1, cg = 1): { mm2: number; izTab: number; iz: number } | undefined {
  for (const [mm2, t] of PVC_CU_THREE_LOADED_B1) {
    const z = iz(t, ca, cg);
    if (z >= inA) return { mm2, izTab: t, iz: z };
  }
  return undefined;
}

/**
 * Voltage drop by IEC 60364-5-52 Annex G. b = 2 for single phase or DC (go and
 * return), b = 1 for three phase (drop per phase to neutral). Returns volts and
 * the percentage of U0 (phase-to-neutral voltage; for DC, the system voltage).
 */
export function voltageDrop(o: { b: 1 | 2; lengthM: number; mm2: number; ibA: number; cosPhi: number; u0: number }): { volts: number; pct: number } {
  const sinPhi = Math.sqrt(Math.max(0, 1 - o.cosPhi * o.cosPhi));
  const volts = o.b * ((RHO1_CU * o.lengthM) / o.mm2 * o.cosPhi + LAMBDA_OHM_PER_M * o.lengthM * sinPhi) * o.ibA;
  return { volts, pct: (100 * volts) / o.u0 };
}

/** IEC 60364-4-43 434.5.2: minimum conductor area for a fault, S = √(I²t)/k. */
export function adiabaticMinMm2(faultA: number, tripSeconds: number, k: number): number {
  return Math.sqrt(faultA * faultA * tripSeconds) / k;
}

/** IEC 60364-4-43 433.1: Ib ≤ In ≤ Iz and I2 ≤ 1.45·Iz. I2 = 1.45·In for IEC 60898 MCBs and IEC 60947-2 MCCBs. */
export function coordinationOk(ibA: number, inA: number, izA: number, i2A = 1.45 * inA): boolean {
  return ibA <= inA && inA <= izA && i2A <= 1.45 * izA;
}

export function threePhaseCurrent(kva: number, lineV = 400): number {
  return (kva * 1000) / (Math.sqrt(3) * lineV);
}

/** Recommended cable TYPES by job. Each names the product standard the cable is made to. */
export interface CableTypeRow {
  job: string;
  run: string;
  type: string;
  standard: string;
  notes: string;
}

export const CABLE_TYPES: CableTypeRow[] = [
  {
    job: 'Generator',
    run: 'Alternator terminals to the changeover switch or main board (fixed run)',
    type: 'Multicore copper, XLPE or PVC insulated, steel-wire armoured (SWA), 0.6/1 kV; or single-core 0.6/1 kV in trunking',
    standard: 'IEC 60502-1 (power cables 1 kV)',
    notes: 'Sized to the generator output breaker. Where there is no overcurrent device at the generator terminals, size for at least 115 % of the nameplate current (US NEC 445.13(A), used here as good practice). A short flexible section at the set absorbs vibration.',
  },
  {
    job: 'Generator',
    run: 'Flexible tail from a mobile or vibrating set',
    type: 'Rubber-insulated flexible copper cable, class 5 conductor',
    standard: 'EN 50525-2-21 (H07RN-F); conductor class IEC 60228',
    notes: 'Heavy-duty rubber sheath for outdoor use, oil and abrasion. Not for permanent burial.',
  },
  {
    job: 'Solar PV',
    run: 'Module strings to the combiner or inverter (DC)',
    type: 'Single-core PV cable, tinned copper, double insulated, 1.5 kV DC',
    standard: 'EN 50618 (H1Z2Z2-K) or IEC 62930',
    notes: 'UV and ozone resistant, 90 °C (120 °C short term). Use the connector maker’s matching connectors only; never mix brands. The minimum current rating comes from IEC 62548-1 and depends on whether strings are fused and how many run in parallel; the module Isc and the fuse rating set it.',
  },
  {
    job: 'Solar PV and inverters',
    run: 'Inverter AC output to the board',
    type: 'Copper, PVC or XLPE, multicore or single-core in conduit, 0.6/1 kV or 450/750 V',
    standard: 'IEC 60502-1; IEC 60227 (450/750 V single-core)',
    notes: 'Sized for the inverter maximum continuous output current and its recommended breaker; voltage drop counted from the inverter, because the inverter trips on high grid voltage.',
  },
  {
    job: 'Batteries, inverters and UPS',
    run: 'Battery bank to inverter or UPS (DC)',
    type: 'Flexible single-core copper, class 5 or 6 conductor, rated for the DC voltage',
    standard: 'IEC 60228 class 5/6 conductor; insulation to IEC 60245 or the maker’s DC rating',
    notes: 'Sized for the inverter’s maximum DC input current at the battery low-voltage cut-off, with a fuse or DC breaker at the battery. Keep positive and negative runs equal length and short. Crimp lugs with the lug maker’s die.',
  },
  {
    job: 'UPS',
    run: 'Mains input and output to critical loads',
    type: 'Copper, PVC or XLPE, multicore or single-core in conduit',
    standard: 'IEC 60502-1; IEC 60227',
    notes: 'Input sized for the UPS maximum input current (recharge plus full load); output for the rated output current. The UPS manual states both and the breakers.',
  },
  {
    job: 'Motors and drives',
    run: 'Starter or drive to motor (variable-speed drive)',
    type: 'Symmetrical screened three-core cable with concentric or symmetrical protective conductors',
    standard: 'The drive maker’s installation manual (EMC and bearing-current requirements)',
    notes: 'Screen bonded 360° at both ends. Direct-on-line motors may use ordinary armoured cable sized for the full-load current; the starting current is short and is handled by the protective device curve.',
  },
  {
    job: 'Borehole pumps',
    run: 'Drop cable from the panel to the submersible motor',
    type: 'Flat or round cable approved by its maker for permanent immersion and drinking water',
    standard: 'The pump maker’s cable table (for example Franklin AIM and Grundfos MS cable selection tables) and the cable maker’s water approval',
    notes: 'Submersible motors are sized on voltage drop over long runs: use the pump maker’s maximum length table for the motor rating and voltage. Joints with the maker’s splice kit only.',
  },
  {
    job: 'Underground runs',
    run: 'Buried supply between buildings or to a pump house',
    type: 'Steel-wire armoured copper 0.6/1 kV, or cable in a duct',
    standard: 'IEC 60502-1; method D1/D2 ratings in IEC 60364-5-52',
    notes: 'Buried ratings depend on soil thermal resistivity and depth; take them from the cable maker or the standard’s method D columns, not from the air tables above.',
  },
];
