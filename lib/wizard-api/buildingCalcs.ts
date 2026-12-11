/**
 * Building Suite calculators (2026-10-19 tool audit).
 *
 * The previous handlers in dispatcher.ts read keys the Building Suite screens
 * never send (V_ms vs the form's V_mph, A_ha vs area_ha, D_m vs Df_m, fub/As
 * vs designation/grade …) and filled every gap with num(x, default). Whatever
 * the user typed, the answer came from the defaults. These versions read the
 * keys the screens send, compute what the cited clause computes, and refuse
 * (HTTP 400, naming the field) when an input is missing — never a silent
 * default. Each result states its method and its assumptions.
 *
 * Every function returns either a result object or a CalcError.
 */

export type Body = Record<string, unknown>;
export interface CalcError { error: string; missing?: string[] }
export const isCalcError = (v: unknown): v is CalcError =>
  !!v && typeof v === 'object' && typeof (v as CalcError).error === 'string';

/** Finite number from a number or numeric string, else undefined. */
function n(v: unknown): number | undefined {
  if (v === null || v === undefined || v === '') return undefined;
  // Whole numeric strings only: parseFloat accepted "300abc" as 300 (2026-10-25 audit).
  if (typeof v === 'string' && !/^\s*[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?\s*$/.test(v)) return undefined;
  const x = typeof v === 'string' ? Number(v) : (v as number);
  return typeof x === 'number' && Number.isFinite(x) ? x : undefined;
}

/** First key present (aliases), as a number. */
function pick(b: Body, ...keys: string[]): number | undefined {
  for (const k of keys) {
    const v = n(b[k]);
    if (v !== undefined) return v;
  }
  return undefined;
}

function missing(fields: Record<string, number | undefined>): CalcError | null {
  const m = Object.entries(fields).filter(([, v]) => v === undefined).map(([k]) => k);
  return m.length ? { error: `Missing or invalid input: ${m.join(', ')}`, missing: m } : null;
}

function bad(message: string): CalcError {
  const fields = Array.from(new Set((message.match(/\b[A-Za-z][A-Za-z0-9]*_[A-Za-z0-9_]+\b/g) || [])));
  return { error: message, ...(fields.length ? { missing: fields } : {}) } as CalcError;
}

/** Thrown when an optional input is supplied but invalid; runCalc() turns it into a CalcError. */
export class BadInput extends Error {
  constructor(public field: string, message: string) { super(message); }
}

/** Optional number: the default only when the key is absent. Present but
 *  blank or non-numeric is an error — never a silent default. */
function opt(b: Body, key: string, def: number, check?: (x: number) => boolean, rule = 'a valid number'): number {
  // Absent = default. Present but blank/null = an error, not a silent default:
  // the suite's forms send every field, so a cleared box arrives as null (2026-10-20).
  if (!(key in b) || b[key] === undefined) return def;
  if (b[key] === null || b[key] === '') throw new BadInput(key, `Invalid input: ${key} was left blank`);
  const v = n(b[key]);
  if (v === undefined || (check && !check(v))) throw new BadInput(key, `Invalid input: ${key} must be ${rule}`);
  return v;
}

/** Optional number with no default: undefined when absent or left blank, an
 *  error when something was typed that is not a number. With pick() a typo
 *  ("5O", "abc") made the check that used it vanish while the result still
 *  said success (2026-10-27 audit). Aliases: the first key present wins. */
function optN(b: Body, ...keys: string[]): number | undefined {
  for (const k of keys) {
    const raw = b[k];
    if (raw === undefined || raw === null || raw === '') continue;
    const v = n(raw);
    if (v === undefined) throw new BadInput(k, `Invalid input: ${k} must be a number (got "${String(raw).slice(0, 20)}")`);
    return v;
  }
  return undefined;
}

/** Shown with every result: a desk check, not a signed design (2026-10-25 audit:
 *  no calculator result said so; only the host page did, below the frame). */
export const CALC_DISCLAIMER = 'Desk check to the cited code clause only. Not a design: a registered engineer must check loads, detailing and the full set of code requirements before anything is built.';

/** Run a calculator, converting BadInput into a CalcError naming the field.
 *  Results with checks also carry one overall verdict, so a failed check is
 *  not left as a small row (2026-10-27 audit). */
export function runCalc(fn: (b: Body) => unknown, b: Body): unknown {
  try {
    const out = fn(b);
    if (out && typeof out === 'object' && !Array.isArray(out) && !('error' in (out as Record<string, unknown>))) {
      const o = out as Record<string, unknown>;
      const checks = Array.isArray(o.checks) ? (o.checks as Array<{ check?: string; pass?: unknown }>).filter((c) => typeof c?.pass === 'boolean') : [];
      const failed = checks.filter((c) => c.pass === false).map((c) => String(c.check));
      // A blank demand (M_Ed, Fv,Ed ...) leaves its check out: say so beside the
      // verdict (2026-10-29 audit: a blank M_Ed showed a bare "PASS").
      const notChecked = Array.isArray(o.not_checked) && o.not_checked.length ? ` — not checked: ${(o.not_checked as string[]).join('; ')}` : '';
      // Items outside a check's scope (e.g. column bars and links, sway, fire cover) are named beside the
      // verdict too, so a PASS never reads as a complete design check (independent review 2026-12-06).
      const outside = Array.isArray(o.scope_excludes) && o.scope_excludes.length ? ` — outside this check: ${(o.scope_excludes as string[]).join('; ')}` : '';
      const overall = checks.length
        ? { overall: (failed.length ? `FAIL: ${failed.length} of ${checks.length} ${checks.length === 1 ? 'check fails' : failed.length === 1 ? 'checks fails' : 'checks fail'} (${failed.join('; ')})` : notChecked ? `PARTIAL: ${checks.length === 1 ? 'the 1 check made passes' : `the ${checks.length} checks made all pass`}, but this is not a full check` : `PASS: all ${checks.length} checks pass`) + notChecked + outside, all_checks_pass: !failed.length && !notChecked }
        : {};
      return { ...overall, ...o, disclaimer: CALC_DISCLAIMER };
    }
    return out;
  } catch (e) {
    if (e instanceof BadInput) return { error: e.message, missing: [e.field] } as CalcError;
    throw e;
  }
}

function parseArray(v: unknown): Body[] | undefined {
  if (Array.isArray(v)) return v as Body[];
  if (typeof v === 'string') {
    try {
      const p = JSON.parse(v);
      return Array.isArray(p) ? (p as Body[]) : undefined;
    } catch {
      return undefined;
    }
  }
  return undefined;
}

const r = (x: number, dp = 2) => +x.toFixed(dp);
const DEG = Math.PI / 180;

// ───────────────────────────── Architecture ─────────────────────────────

/** Average daylight factor, BRE 310 / BS 8206-2 (Littlefair):
 *  ADF % = T · Aw · θ · M / (A · (1 − R²)), Aw = window area × frame factor.
 *  Not a BS EN 17037 criterion: EN 17037 uses a target daylight factor over 50 % / 95 % of the area
 *  (2026-12-06 audit F7). */
/**
 * Means of egress, IBC 2021 Chapter 10 (2026-11-05: was "not available").
 * Occupant load from Table 1004.5 (area per occupant), number of exits from
 * Table 1006.3.3, required egress width from §1005.3.1 (stairs) and §1005.3.2
 * (other components), with the reduced factors allowed in buildings fully
 * sprinklered to NFPA 13/13R AND fitted with an emergency voice/alarm system
 * (§1005.3.1 Exc. 2, §1005.3.2 Exc. 2). Minimum clear door 813 mm (32 in,
 * §1010.1.1); minimum corridor 1118 mm (44 in, Table 1020.3). Kenyan
 * approval follows the Building Code 2024 and county fire officer; IBC is the
 * stated reference basis here.
 */
const IBC_LOAD_FT2: Record<string, { ft2: number; basis: 'gross' | 'net'; label: string }> = {
  business: { ft2: 150, basis: 'gross', label: 'Business areas' },
  assembly: { ft2: 15, basis: 'net', label: 'Assembly, unconcentrated (tables and chairs)' },
  assembly_concentrated: { ft2: 7, basis: 'net', label: 'Assembly, concentrated (chairs only)' },
  classroom: { ft2: 20, basis: 'net', label: 'Educational, classroom area' },
  mercantile: { ft2: 60, basis: 'gross', label: 'Mercantile' },
  industrial: { ft2: 100, basis: 'gross', label: 'Industrial areas' },
  storage: { ft2: 300, basis: 'gross', label: 'Warehouses / storage' },
  residential: { ft2: 200, basis: 'gross', label: 'Residential' },
};
export function egress(b: Body) {
  const type = String(b.occupancy_type ?? 'business');
  const f = IBC_LOAD_FT2[type];
  if (!f) return bad(`occupancy_type must be one of: ${Object.keys(IBC_LOAD_FT2).join(', ')}`);
  const A0 = optN(b, 'floor_area_m2');
  if (A0 === undefined) return missing({ floor_area_m2: A0 })!;
  if (!(A0 > 0 && A0 <= 1_000_000)) return bad('floor_area_m2 must be between 0 and 1,000,000 m²');
  const A = A0;
  const yes = (v: unknown) => v === true || v === 'true';
  const sprinklered = yes(b.sprinklered), voice = yes(b.voice_notification);
  const m2PerOcc = f.ft2 * 0.09290304;
  const occupants = Math.ceil(A / m2PerOcc);
  const exitsRequired = occupants > 1000 ? 4 : occupants > 500 ? 3 : 2;
  const reduced = sprinklered && voice;
  const stairIn = reduced ? 0.2 : 0.3, otherIn = reduced ? 0.15 : 0.2;
  const stairMm = Math.max(1118, Math.ceil(occupants * stairIn * 25.4));
  const otherMm = Math.max(813, Math.ceil(occupants * otherIn * 25.4));
  const checks: { check: string; value: string; pass: boolean }[] = [];
  const notChecked: string[] = [];
  const exits = optN(b, 'exits_provided');
  const doorW = optN(b, 'total_exit_door_width_mm');
  const stairW = optN(b, 'total_stair_width_mm');
  if (exits !== undefined && !(Number.isInteger(exits) && exits >= 1 && exits <= 100)) return bad('exits_provided must be a whole number from 1 to 100');
  if (doorW !== undefined && !(doorW > 0 && doorW <= 100000)) return bad('total_exit_door_width_mm must be a positive width in mm');
  if (stairW !== undefined && !(stairW > 0 && stairW <= 100000)) return bad('total_stair_width_mm must be a positive width in mm');
  if (exits !== undefined) checks.push({ check: 'Number of exits ≥ Table 1006.3.3', value: `${exits} ≥ ${exitsRequired}`, pass: exits >= exitsRequired });
  else notChecked.push('exits_provided not given, so the number of exits was not checked');
  if (doorW !== undefined) {
    // Each exit door is at least 813 mm clear (§1010.1.1), so the total must
    // also cover 813 mm per exit (audit 2026-11-05: 900 mm for 2 exits passed).
    const need = Math.max(otherMm, 813 * (exits ?? exitsRequired));
    checks.push({ check: `Total exit door width ≥ §1005.3.2 and 813 mm per door (§1010.1.1)`, value: `${doorW} ≥ ${need} mm`, pass: doorW >= need });
  } else notChecked.push('total_exit_door_width_mm not given, so door width was not checked');
  if (stairW !== undefined) checks.push({ check: 'Total stair width ≥ §1005.3.1', value: `${stairW} ≥ ${stairMm} mm`, pass: stairW >= stairMm });
  else notChecked.push(`total_stair_width_mm not given, so stair width was not checked (required ${stairMm} mm where exits use stairs)`);
  return {
    occupant_load: occupants,
    area_per_occupant_m2: r(m2PerOcc, 2),
    exits_required: exitsRequired,
    required_stair_width_mm: stairMm,
    required_other_egress_width_mm: otherMm,
    width_factor_stairs_in_per_occupant: stairIn,
    width_factor_other_in_per_occupant: otherIn,
    checks,
    ...(notChecked.length ? { not_checked: notChecked } : {}),
    assumptions: [
      `${f.label}: ${f.ft2} ft² (${r(m2PerOcc, 2)} m²) ${f.basis} per occupant, IBC 2021 Table 1004.5${f.basis === 'net' ? ' — enter the NET floor area (excluding walls, corridors, toilets)' : ''}`,
      reduced ? 'Reduced width factors used: fully sprinklered (NFPA 13/13R) with an emergency voice/alarm system' : 'Standard width factors: reductions need BOTH a full sprinkler system and an emergency voice/alarm system',
      'Exits must be separated by at least one-half (one-third if sprinklered) of the overall diagonal (§1007.1.1); exits are not checked for travel distance here',
      'One exit can be enough for small spaces (Table 1006.2.1); this tool applies the general story rule',
      'Kenya: confirm with the Building Code 2024 and the county fire officer before submission',
    ],
    method: 'IBC 2021 §1004.5, §1005.3, §1006.3.3',
  };
}

/**
 * Outdoor air for one zone, ASHRAE 62.1 Ventilation Rate Procedure
 * (2026-11-05: ventilation was not available). Breathing-zone outdoor air
 * Vbz = Rp·Pz + Ra·Az, zone outdoor air Voz = Vbz / Ez. Rp, Ra and
 * default occupant densities from ASHRAE 62.1-2022 Table 6-1 (SI); Ez from the
 * zone air distribution effectiveness table. Single zone only: a multi-zone
 * system also needs the system ventilation efficiency.
 *
 * Edition (standards-access report, 2026-11-27): ASHRAE 62.1-2022, Table 6-1.
 * All nine Rp / Ra pairs and the default densities below equal the 2022 Table 6-1
 * rows as reprinted in the free official Addendum w to 62.1-2022 (2025-09-30).
 * "Table 6.2.2.1" (used here before) is the 2016-and-earlier numbering. The 2022
 * equation numbers and the Ez table number were not seen, so none is cited.
 * Addendum w lowers the restaurant and health-club densities (70 / 40 here), and the
 * reprint does not show which value is struck through: those two defaults are
 * labelled "not verified" in the output (review 328c44aa, M1). Numbers unchanged.
 */
const ASHRAE_621_SI: Record<string, { label: string; Rp: number; Ra: number; density: number }> = {
  office: { label: 'Office space', Rp: 2.5, Ra: 0.3, density: 5 },
  conference: { label: 'Conference / meeting', Rp: 2.5, Ra: 0.3, density: 50 },
  reception: { label: 'Reception area', Rp: 2.5, Ra: 0.3, density: 30 },
  classroom: { label: 'Classroom (age 9 plus)', Rp: 5, Ra: 0.6, density: 35 },
  lecture: { label: 'Lecture classroom', Rp: 3.8, Ra: 0.3, density: 65 },
  retail: { label: 'Retail sales', Rp: 3.8, Ra: 0.6, density: 15 },
  restaurant: { label: 'Restaurant dining room (default 70 per 100 m²: ASHRAE 62.1-2022 default density, before Addendum w (2025); not verified, so enter the design occupancy)', Rp: 3.8, Ra: 0.9, density: 70 },
  hotel_bedroom: { label: 'Hotel bedroom / living room', Rp: 2.5, Ra: 0.3, density: 10 },
  gym: { label: 'Health club / aerobics room (default 40 per 100 m²: ASHRAE 62.1-2022 default density, before Addendum w (2025); not verified, so enter the design occupancy)', Rp: 10, Ra: 0.3, density: 40 },
};
const EZ: Record<string, { Ez: number; label: string }> = {
  ceiling_supply_cool: { Ez: 1.0, label: 'Ceiling supply of cool air' },
  ceiling_supply_warm_ceiling_return: { Ez: 0.8, label: 'Ceiling supply of warm air, ceiling return' },
  floor_supply_cool_ceiling_return: { Ez: 1.0, label: 'Floor supply of cool air, ceiling return' },
  displacement: { Ez: 1.2, label: 'Low-velocity displacement ventilation' },
};
export function ventilation(b: Body) {
  const type = String(b.space_type ?? 'office');
  const t = ASHRAE_621_SI[type];
  if (!t) return bad(`space_type must be one of: ${Object.keys(ASHRAE_621_SI).join(', ')}`);
  const A = optN(b, 'floor_area_m2');
  if (A === undefined) return missing({ floor_area_m2: A })!;
  if (!(A > 0 && A <= 100_000)) return bad('floor_area_m2 must be between 0 and 100,000 m²');
  const dist = String(b.air_distribution ?? 'ceiling_supply_cool');
  const e = EZ[dist];
  if (!e) return bad(`air_distribution must be one of: ${Object.keys(EZ).join(', ')}`);
  const pGiven = optN(b, 'occupants');
  if (pGiven !== undefined && !(pGiven >= 0 && pGiven <= 100_000 && Number.isInteger(pGiven))) return bad('occupants must be a whole number, 0 or more');
  const P = pGiven ?? Math.ceil((t.density * A) / 100);
  const Vbz = t.Rp * P + t.Ra * A;
  const Voz = Vbz / e.Ez;
  const checks: { check: string; value: string; pass: boolean }[] = [];
  const supplied = optN(b, 'outdoor_air_supplied_L_s');
  if (supplied !== undefined && !(supplied >= 0 && supplied <= 1_000_000)) return bad('outdoor_air_supplied_L_s must be 0 or more');
  const notChecked: string[] = [];
  if (supplied !== undefined) checks.push({ check: 'Outdoor air supplied ≥ Voz', value: `${supplied} ≥ ${r(Voz, 1)} L/s`, pass: supplied >= Voz });
  else notChecked.push('outdoor_air_supplied_L_s not given, so the design airflow was not checked');
  return {
    occupants_used: P,
    Rp_L_s_per_person: t.Rp,
    Ra_L_s_per_m2: t.Ra,
    Vbz_L_s: r(Vbz, 1),
    Ez: e.Ez,
    Voz_L_s: r(Voz, 1),
    Voz_m3_h: r(Voz * 3.6, 0),
    outdoor_air_per_person_L_s: P > 0 ? r(Voz / P, 1) : null,
    checks,
    ...(notChecked.length ? { not_checked: notChecked } : {}),
    assumptions: [
      `${t.label}: Rp ${t.Rp} L/s per person, Ra ${t.Ra} L/s per m² (ASHRAE 62.1-2022, Table 6-1, SI; the Rp and Ra values were checked against the free Addendum w reprint)`,
      pGiven === undefined ? `Occupants from the table's default density, ${t.density} per 100 m²: enter the design occupancy if known` : 'Occupants as entered',
      `${e.label}: Ez = ${e.Ez} (ASHRAE 62.1-2022 zone air distribution effectiveness; table number to be confirmed against the purchased standard)`,
      'One zone only. A system serving several zones also needs the system ventilation efficiency (ASHRAE 62.1 multiple-zone procedure; section number to be confirmed). Exhaust (toilets, kitchens) is separate (ASHRAE 62.1 minimum exhaust rates; table number to be confirmed).',
      'Kenya: confirm against the Building Code 2024 and the project mechanical engineer before submission',
    ],
    method: 'ASHRAE 62.1-2022 Ventilation Rate Procedure: Vbz = Rp·Pz + Ra·Az, Voz = Vbz / Ez; Rp and Ra from Table 6-1 (checked against the free Addendum w reprint); default densities from Table 6-1, the restaurant and health-club defaults not verified (Addendum w (2025) lowers them); equation numbers to be confirmed against the purchased standard',
  };
}

/**
 * Accessibility dimension checks (2026-11-05: was "not available").
 * Figures read from the documents themselves on 2026-11-05:
 *  - 2010 ADA Standards (access-board.gov/ada): door clear width 815 mm
 *    (§404.2.3), accessible route 915 mm (§403.5.1), ramp running slope 1:12
 *    max (§405.2), rise per run 760 mm max (§405.6), landing 1525 mm (§405.7.3),
 *    forward reach 380-1220 mm (§308.2.1).
 *  - UK Approved Document M Vol. 2, 2024 edition: door Table 2 (new 800/800/
 *    825/1000 mm, existing 750/750/775/775 mm), corridors 1200 mm (§3.14b),
 *    ramp Table 1 (10 m going 1:20 / 500 mm rise; 5 m 1:15 / 333 mm; 2 m 1:12
 *    / 166 mm; interpolate between), flight going 10 m and rise 500 mm max,
 *    ramp surface width 1.5 m (§1.26).
 * ISO 21542 and the Kenya Building Code figures could not be confirmed, so
 * they are not offered. "strictest" applies the tighter of ADA and AD M.
 */
const ADM_DOOR: Record<string, { label: string; neu: number; old: number }> = {
  straight_on: { label: 'Straight-on approach', neu: 800, old: 750 },
  right_angle_from_1500: { label: 'At right angles from a route at least 1500 mm wide', neu: 800, old: 750 },
  right_angle_from_1200: { label: 'At right angles from a route at least 1200 mm wide', neu: 825, old: 775 },
  external_public: { label: 'External door used by the general public', neu: 1000, old: 775 },
};
/** AD M Table 1: maximum gradient (as 1:n) for a flight's going, interpolated. */
function admMaxGradientN(goingM: number): number {
  if (goingM <= 2) return 12;
  if (goingM <= 5) return 12 + ((goingM - 2) / 3) * 3;   // 1:12 at 2 m to 1:15 at 5 m
  return 15 + ((Math.min(goingM, 10) - 5) / 5) * 5;       // 1:15 at 5 m to 1:20 at 10 m
}
export function accessibility(b: Body) {
  let m: Record<string, unknown> = {};
  if (typeof b.measurements === 'string' && b.measurements.trim()) { try { m = JSON.parse(b.measurements); } catch { return bad('measurements must be valid JSON'); } }
  else if (b.measurements && typeof b.measurements === 'object') m = b.measurements as Record<string, unknown>;
  const all: Body = { ...b, ...m } as Body;
  const jur = String(all.jurisdiction ?? 'strictest');
  if (!['strictest', 'ada', 'ad-m'].includes(jur)) return bad('jurisdiction must be strictest, ada or ad-m (ISO 21542 figures could not be confirmed, so it is not offered)');
  const useAda = jur !== 'ad-m', useAdm = jur !== 'ada';
  const existing = String(all.building ?? 'new') === 'existing';
  const approach = String(all.door_approach ?? 'straight_on');
  const da = ADM_DOOR[approach];
  if (!da) return bad(`door_approach must be one of: ${Object.keys(ADM_DOOR).join(', ')}`);
  const door = optN(all, 'door_clear_width_mm');
  const corridor = optN(all, 'corridor_min_width_mm');
  const slopePct = optN(all, 'ramp_slope_pct');
  const going = optN(all, 'ramp_going_m');
  const rise = optN(all, 'ramp_rise_mm');
  const rampW = optN(all, 'ramp_width_mm');
  const landing = optN(all, 'ramp_landing_length_mm');
  const reach = optN(all, 'reach_height_mm');
  for (const [k, v] of [['door_clear_width_mm', door], ['corridor_min_width_mm', corridor], ['ramp_going_m', going], ['ramp_rise_mm', rise], ['ramp_width_mm', rampW], ['ramp_landing_length_mm', landing], ['reach_height_mm', reach], ['ramp_slope_pct', slopePct]] as [string, number | undefined][]) {
    if (v !== undefined && !(v >= 0 && v <= 100000)) return bad(`${k} must be 0 or more`);
  }
  const checks: { check: string; value: string; pass: boolean }[] = [];
  const notChecked: string[] = [];
  if (door !== undefined) {
    if (useAda) checks.push({ check: 'Door clear width ≥ 815 mm (ADA §404.2.3)', value: `${door} mm`, pass: door >= 815 });
    if (useAdm) { const need = existing ? da.old : da.neu; checks.push({ check: `Door effective clear width ≥ ${need} mm (AD M Table 2, ${da.label.toLowerCase()}, ${existing ? 'existing' : 'new'} building)`, value: `${door} mm`, pass: door >= need }); }
  } else notChecked.push('door_clear_width_mm');
  if (corridor !== undefined) {
    if (useAda) checks.push({ check: 'Accessible route width ≥ 915 mm (ADA §403.5.1)', value: `${corridor} mm`, pass: corridor >= 915 });
    if (useAdm) checks.push({ check: 'Corridor unobstructed width ≥ 1200 mm (AD M §3.14b)', value: `${corridor} mm`, pass: corridor >= 1200 });
  } else notChecked.push('corridor_min_width_mm');
  const slope = slopePct ?? (going && rise ? (rise / 1000 / going) * 100 : undefined);
  if (slope !== undefined) {
    // A route at 1:20 (5%) or flatter is not a ramp under either document.
    if (slope > 5) {
      if (useAda) checks.push({ check: 'Ramp running slope ≤ 1:12 = 8.33% (ADA §405.2)', value: `${r(slope, 2)}%`, pass: slope <= 100 / 12 + 1e-9 });
      if (useAdm) {
        if (going !== undefined) { const nMax = admMaxGradientN(going); checks.push({ check: `Ramp gradient ≤ 1:${r(nMax, 1)} for a ${going} m going (AD M Table 1)`, value: `${r(slope, 2)}% (1:${r(100 / slope, 1)})`, pass: slope <= 100 / nMax + 1e-9 }); checks.push({ check: 'Flight going ≤ 10 m (AD M §1.26c)', value: `${going} m`, pass: going <= 10 }); }
        else notChecked.push('ramp_going_m (AD M limits the gradient by the length of the flight)');
      }
    }
    // 1:20 or flatter is not a ramp: no ramp limits apply (audit 2026-11-05).
    if (slope > 5) {
      if (rise !== undefined) {
        if (useAda) checks.push({ check: 'Rise per ramp run ≤ 760 mm (ADA §405.6)', value: `${rise} mm`, pass: rise <= 760 });
        if (useAdm) checks.push({ check: 'Rise per flight ≤ 500 mm (AD M §1.26c)', value: `${rise} mm`, pass: rise <= 500 });
      }
      if (rampW !== undefined) {
        if (useAda) checks.push({ check: 'Ramp clear width ≥ 915 mm (ADA §405.5)', value: `${rampW} mm`, pass: rampW >= 915 });
        if (useAdm) checks.push({ check: 'Ramp surface width ≥ 1500 mm (AD M §1.26e)', value: `${rampW} mm`, pass: rampW >= 1500 });
      } else notChecked.push('ramp_width_mm');
      if (landing !== undefined && useAda) checks.push({ check: 'Ramp landing clear length ≥ 1525 mm (ADA §405.7.3)', value: `${landing} mm`, pass: landing >= 1525 });
    } else checks.push({ check: 'Slope 1:20 (5%) or flatter: a sloped walkway, not a ramp; no ramp limits apply', value: `${r(slope, 2)}%`, pass: true });
  } else notChecked.push('ramp (give ramp_slope_pct, or ramp_going_m and ramp_rise_mm)');
  if (reach !== undefined) {
    if (useAda) checks.push({ check: 'Control height within forward reach 380-1220 mm (ADA §308.2.1)', value: `${reach} mm`, pass: reach >= 380 && reach <= 1220 });
  } else notChecked.push('reach_height_mm');
  if (!checks.length) return bad('Give at least one measurement: door_clear_width_mm, corridor_min_width_mm, ramp_slope_pct (or ramp_going_m and ramp_rise_mm), reach_height_mm');
  return {
    jurisdiction: jur,
    checks,
    ...(notChecked.length ? { not_checked: notChecked.map((x) => `${x} not given`) } : {}),
    assumptions: [
      'Dimensions only: this does not check toilets, lifts, signage, tactile paving or fire evacuation of disabled people',
      'Kenya: the Persons with Disabilities Act and the Building Code 2024 apply; confirm with the county building officer',
    ],
    method: '2010 ADA Standards §§308, 403, 404, 405; UK Approved Document M Vol. 2 (2024) §1.26, §3.14, Tables 1 and 2',
  };
}

export function daylightAdf(b: Body) {
  const T = pick(b, 'T_glass', 'glassT');
  const W = pick(b, 'window_area_m2', 'glazingArea_m2');
  const theta = pick(b, 'sky_angle_deg', 'skyAngle_deg');
  const A = pick(b, 'total_internal_surface_m2', 'totalSurface_m2');
  const R = pick(b, 'avg_reflectance', 'avgReflectance');
  const M = pick(b, 'maintenance_factor', 'maintenance');
  const err = missing({ T_glass: T, window_area_m2: W, sky_angle_deg: theta, total_internal_surface_m2: A, avg_reflectance: R, maintenance_factor: M });
  if (err) return err;
  const ff = opt(b, 'frame_factor', 1, (x) => x > 0 && x <= 1, 'between 0 and 1');
  if (!(A! > 0) || !(R! >= 0 && R! < 1)) return bad('total_internal_surface_m2 must be > 0 and avg_reflectance between 0 and 1');
  // 2026-10-29 audit: R = 0.99 gave ADF 82%. White-painted rooms average about 0.6-0.7.
  if (R! > 0.85) return bad('avg_reflectance above 0.85 is not a real room (all-white rooms average about 0.6-0.7)');
  if (!(T! > 0 && T! <= 1)) return bad('T_glass is a light transmittance: between 0 and 1 (clear glazing about 0.7–0.8)');
  if (!(theta! > 0 && theta! <= 90)) return bad('sky_angle_deg is the visible sky angle: between 0 and 90 degrees');
  if (!(M! > 0 && M! <= 1)) return bad('maintenance_factor must be between 0 and 1');
  if (!(W! > 0) || W! >= A!) return bad('window_area_m2 must be > 0 and smaller than total_internal_surface_m2');
  // A real room has at least the window wall, its opposite wall, floor and
  // ceiling, so its total internal surface is several times the window
  // (2026-10-29 audit: 5 m² of surface around a 4 m² window gave ADF 43.7%).
  if (A! < 3 * W!) return bad('total_internal_surface_m2 (all walls, floor and ceiling, including windows) must be at least 3 × window_area_m2: check the room surface area');
  const Aw = W! * ff;
  const ADF = (T! * Aw * theta! * M!) / (A! * (1 - R! * R!));
  // Real rooms stay far below this; 40 m² of window in 120 m² of surface with
  // T = 1, R = 0.85 gave "108%, well daylit" (audit 2026-10-31).
  if (ADF > 30) return bad(`These inputs give an average daylight factor of ${r(ADF, 0)}%, which no real room reaches: check the transmittance, reflectance and areas`);
  return {
    ADF_pct: r(ADF),
    glazed_area_m2: r(Aw),
    assessment: ADF >= 5 ? 'Well daylit (≥ 5%)' : ADF >= 2 ? 'Adequately daylit (2–5%)' : 'Under-lit (< 2%) — supplementary electric lighting needed',
    assumptions: !('frame_factor' in b) ? ['No frame factor given: whole window area treated as glass'] : [],
    method: 'Average daylight factor, BRE Digest 310 (1986) / BS 8206-2:2008 (superseded 2022-01-31) formula',
  };
}

/**
 * Airborne sound insulation of a single homogeneous wall or floor
 * (register R-39, 2026-11-27): the empirical mass law of EN 12354-1:2000
 * Annex B, Rw = 37.5·lg(m′/m′0) − 42 dB, m′0 = 1 kg/m², valid for
 * m′ ≥ 150 kg/m² (heavier, monolithic constructions). m′ = Σ thickness ×
 * density of the layers (plaster included). A laboratory-type single-leaf
 * estimate: in-situ R′w is lower by flanking transmission, which is not
 * computed, nor are cavity, lightweight or multi-leaf constructions.
 */
export function soundInsulation(b: Body) {
  const layers = parseArray(b.layers);
  if (!layers || !layers.length) return bad('layers must be a list of {description, thickness_m, density_kg_m3}');
  let m = 0;
  const rows: Array<{ description: string; thickness_m: number; density_kg_m3: number; mass_kg_m2: number }> = [];
  for (const [i, l] of layers.entries()) {
    const t = n(l.thickness_m), rho = n(l.density_kg_m3);
    if (t === undefined || rho === undefined) return bad(`layers[${i}] needs thickness_m and density_kg_m3`);
    if (!(t > 0 && t <= 1)) return bad(`layers[${i}] thickness_m must be between 0 and 1 m`);
    if (!(rho >= 100 && rho <= 3000)) return bad(`layers[${i}] density_kg_m3 must be between 100 and 3,000 kg/m³ (homogeneous building materials)`);
    m += t * rho;
    rows.push({ description: String(l.description ?? `Layer ${i + 1}`), thickness_m: t, density_kg_m3: rho, mass_kg_m2: r(t * rho, 1) });
  }
  if (m < 150) return bad(`The mass per unit area is ${r(m, 1)} kg/m²: the EN 12354-1 Annex B mass law used here is valid from 150 kg/m². Lighter, cavity or multi-leaf constructions need tested values or a specialist.`);
  if (m > 1500) return bad(`The mass per unit area is ${r(m, 1)} kg/m², above this tool's own upper limit of 1,500 kg/m² (not a limit of EN 12354-1 Annex B): check the layers.`);
  const Rw = 37.5 * Math.log10(m) - 42;
  const target = optN(b, 'target_Rw_dB');
  return {
    basis: 'Estimate: EN 12354-1 Annex B empirical mass law, not a tested or in-situ value',
    mass_kg_m2: r(m, 1), Rw_dB: r(Rw, 1), layers: rows,
    ...(target !== undefined ? { checks: [{ check: 'Rw ≥ target Rw (laboratory-type estimate)', value: `${r(Rw, 1)} ≥ ${target} dB`, pass: Rw >= target }] } : {}),
    not_checked: ['flanking transmission: the in-situ R′w (and DnT,w) is lower and needs EN 12354-1 with the junctions, or a site test', 'impact sound of floors'],
    assumptions: ['Single homogeneous leaf (layers bonded, no cavity)', 'Mass law of EN 12354-1:2000 Annex B, valid for m′ ≥ 150 kg/m²'],
    method: 'EN 12354-1:2000 Annex B: Rw = 37.5·lg(m′) − 42 dB (EN 12354-1:2000 is superseded by EN ISO 12354-1:2017, whose Annex B (informative) is "Sound reduction index" (annex title from the official contents list; annex text not reviewed); the single-leaf mass-law estimate used here is kept as stated, its constants and the 150 kg/m² limit to be confirmed against the purchased standard)',
  };
}

/** Reverberation time: Sabine T = 0.161 V / ΣSα; Eyring T = 0.161 V / (−S·ln(1 − ᾱ)). */
export function reverberation(b: Body) {
  const V = pick(b, 'volume_m3');
  const method = String(b.method ?? 'sabine').toLowerCase();
  if (method !== 'sabine' && method !== 'eyring') return { error: 'Invalid input: method must be sabine or eyring', missing: ['method'] };
  const surfaces = parseArray(b.surfaces);
  const legacyA = pick(b, 'absorption_m2_sabin');
  if (V === undefined) return missing({ volume_m3: V })!;
  if (!(V > 0)) return bad('volume_m3 must be > 0');
  if (V < 1) return bad('volume_m3 below 1 m³ is not a room; check the units');
  // 2026-10-27 audit: 1e9 m³ returned T60 = 1.6e8 s with only a warning.
  if (V > 1e6) return bad('volume_m3 above 1,000,000 m³ is not a room (the largest concert halls and arenas are about 100,000-600,000 m³); check the units');
  let S = 0, A = 0;
  if (surfaces && surfaces.length) {
    for (const [i, s] of surfaces.entries()) {
      const area = n(s.area_m2), alpha = n(s.alpha);
      if (area === undefined || alpha === undefined) return bad(`surfaces[${i}] needs area_m2 and alpha`);
      if (!(area > 0)) return bad(`surfaces[${i}].area_m2 must be greater than 0`);
      if (!(alpha >= 0 && alpha <= 1)) return bad(`surfaces[${i}].alpha must be between 0 and 1`);
      if (area > 1e5) return bad(`surfaces[${i}].area_m2 above 100,000 m² is not a room surface; check the units`);
      S += area; A += area * alpha;
    }
  } else if (legacyA !== undefined) {
    if (legacyA > 1e5) return bad('absorption_m2_sabin above 100,000 m² Sabine is not a room; check the units');
    A = legacyA;
  } else {
    return { error: 'Missing or invalid input: surfaces (array of {area_m2, alpha})', missing: ['surfaces'] };
  }
  if (!(A > 0)) return bad('Total absorption must be > 0');
  // Geometry check (2026-10-29 audit: V 0.001 m³ with S 90,000 m² gave T60 = 0).
  // No room has less surface than a sphere of its volume; long, thin spaces
  // stay well under 60·V^(2/3).
  if (S > 0) {
    const sMin = Math.cbrt(36 * Math.PI * V * V);
    if (S < sMin * 0.99) return bad(`Total surface ${r(S, 1)} m² is less than any room of ${V} m³ can have (a sphere has ${r(sMin, 1)} m²); check the areas`);
    if (S > 60 * Math.pow(V, 2 / 3)) return bad(`Total surface ${r(S, 0)} m² is far too large for a ${V} m³ room; check the areas and the volume`);
  }
  let T: number;
  let used = 'Sabine';
  if (method === 'eyring' && S > 0) {
    const abar = A / S;
    if (abar >= 1) return bad('Mean absorption coefficient must be below 1 for Eyring');
    T = (0.161 * V) / (-S * Math.log(1 - abar));
    used = 'Eyring';
  } else {
    T = (0.161 * V) / A;
  }
  // 2026-10-29 audit: 0.5 m² Sabine in 200 m³ returned 64 s as a result.
  // No real room reverberates for more than about 15 s: refuse rather than warn.
  if (T > 15) return bad(`T60 = ${r(T, 1)} s is longer than any real room (cathedrals reach about 8-10 s): the absorption is far too low for this volume; check the areas, coefficients and volume`);
  const notes: string[] = [];
  if (method === 'eyring' && used !== 'Eyring') notes.push('Eyring needs the surfaces (area and alpha of each); with a total absorption only, Sabine was used.');
  const warning = T > 10 ? `T60 = ${r(T, 1)} s is longer than any furnished room (cathedrals reach about 8-10 s): check the absorption and volume.` : undefined;
  return {
    T60_s: r(T),
    total_absorption_m2_sabin: r(A),
    ...(notes.length ? { note: notes.join(' ') } : {}),
    ...(warning ? { warning } : {}),
    ...(S > 0 ? { total_surface_m2: r(S), mean_alpha: r(A / S, 3) } : {}),
    method: `${used} reverberation time`,
  };
}

/** U-value, BS EN ISO 6946: U = 1 / (Rsi + Σ d/λ + Rse); surface resistances from Table 7. */
export function uValue(b: Body) {
  const layers = parseArray(b.layers);
  if (!layers || !layers.length) return { error: 'Missing or invalid input: layers (array of {thickness_m, lambda_W_mK})', missing: ['layers'] };
  const flow = String(b.heat_flow ?? 'horizontal').toLowerCase();
  const RSI: Record<string, number> = { horizontal: 0.13, upward: 0.1, downward: 0.17 };
  const rsi = 'rsi' in b ? opt(b, 'rsi', 0, (x) => x >= 0, 'zero or more') : RSI[flow];
  if (rsi === undefined) return bad('heat_flow must be horizontal, upward or downward');
  const rse = opt(b, 'rse', 0.04, (x) => x >= 0, 'zero or more');
  let R = rsi + rse;
  const rows = [];
  for (const [i, l] of layers.entries()) {
    const d = n(l.thickness_m ?? l.thickness);
    const k = n(l.lambda_W_mK ?? l.lambda ?? l.k);
    if (d === undefined || k === undefined) return bad(`layers[${i}] needs thickness_m and lambda_W_mK`);
    if (!(d > 0 && k > 0)) return bad(`layers[${i}] thickness and conductivity must be > 0`);
    if (d > 2) return bad(`layers[${i}] is ${d} m thick: thickness_m is in metres (0.1 = 100 mm), and building layers are under 2 m`);
    if (k > 500) return bad(`layers[${i}] lambda_W_mK = ${k} is above any building material (copper is about 380)`);
    if (k < 0.005) return bad(`layers[${i}] lambda_W_mK = ${k} is below any building material (vacuum panels are about 0.007)`);
    R += d / k;
    rows.push({ layer: String(l.description ?? `Layer ${i + 1}`), R_m2K_W: r(d / k, 3) });
  }
  return {
    U_W_m2K: 1 / R >= 0.001 ? r(1 / R, 3) : Number((1 / R).toPrecision(2)),
    R_total_m2K_W: r(R, 3),
    surface_resistances: { Rsi: rsi, Rse: rse, heat_flow: flow },
    layers: rows,
    method: 'BS EN ISO 6946:2017 (no correction for air gaps, fixings or thermal bridges)',
  };
}

/** NOAA general solar position (fractional-year series), from latitude,
 *  longitude and a UTC instant. Accuracy ≈ ±0.5°, adequate for shading. */
export function sunPositionAt(lat: number, lon: number, when: Date) {
  const s = sunRaw(lat, lon, when);
  return {
    altitude_deg: r(s.altitude),
    azimuth_deg: r(s.azimuth),
    declination_deg: r(s.decl / DEG),
    equation_of_time_min: r(s.eqtime),
    method: 'NOAA general solar position equations (±0.5°), azimuth clockwise from north',
  };
}

/** Unrounded NOAA position: altitude and azimuth (degrees), declination (rad), equation of time (min). */
function sunRaw(lat: number, lon: number, when: Date) {
  const start = Date.UTC(when.getUTCFullYear(), 0, 1);
  const doy = Math.floor((when.getTime() - start) / 86_400_000) + 1;
  const hr = when.getUTCHours() + when.getUTCMinutes() / 60 + when.getUTCSeconds() / 3600;
  const g = ((2 * Math.PI) / 365) * (doy - 1 + (hr - 12) / 24);
  const eqtime = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const tst = hr * 60 + eqtime + 4 * lon; // true solar time, minutes
  const ha = (tst / 4 - 180) * DEG;
  const phi = lat * DEG;
  const cosZ = Math.sin(phi) * Math.sin(decl) + Math.cos(phi) * Math.cos(decl) * Math.cos(ha);
  const zenith = Math.acos(Math.max(-1, Math.min(1, cosZ)));
  const az = (Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(phi) - Math.tan(decl) * Math.cos(phi)) / DEG + 180 + 360) % 360;
  return { altitude: 90 - zenith / DEG, azimuth: az, decl, eqtime };
}

/** Strict calendar date YYYY-MM-DD, or null. */
function parseYmd(raw: unknown): { Y: number; M: number; D: number } | null {
  if (typeof raw !== 'string') return null;
  const m = raw.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const Y = +m[1], M = +m[2], D = +m[3];
  if (M < 1 || M > 12 || D < 1 || D > new Date(Date.UTC(Y, M, 0)).getUTCDate()) return null;
  return { Y, M, D };
}

/** Latitude/longitude from the usual keys, with range checks. */
function latLon(b: Body): { lat: number; lon: number } | CalcError {
  const lat = optN(b, 'lat', 'latitude');
  const lon = optN(b, 'lng', 'lon', 'longitude');
  const err = missing({ lat, lng: lon });
  if (err) return err;
  if (Math.abs(lat!) > 90 || Math.abs(lon!) > 180) return bad('lat must be within ±90 and lng within ±180 (decimal degrees)');
  return { lat: lat!, lon: lon! };
}

/** Shadow of a vertical pole of height H on level ground: length H / tan(altitude),
 *  pointing away from the sun (sun azimuth + 180°). Null when the sun is down. */
function poleShadow(H: number, alt: number, az: number) {
  if (!(alt > 0)) return { shadow_length_m: null, shadow_azimuth_deg: null };
  const sa = r((az + 180) % 360, 1);
  return { shadow_length_m: r(H / Math.tan(alt * DEG), 3), shadow_azimuth_deg: sa >= 360 ? 0 : sa };
}

/** Solar noon (UTC instant) for a site on a UTC calendar day, refined once for the equation of time. */
function solarNoonUtc(lat: number, lon: number, Y: number, M: number, D: number): Date {
  let t = Date.UTC(Y, M - 1, D) + (720 - 4 * lon) * 60_000;
  for (let k = 0; k < 2; k++) t = Date.UTC(Y, M - 1, D) + (720 - 4 * lon - sunRaw(lat, lon, new Date(t)).eqtime) * 60_000;
  return new Date(t);
}

/** Day length (h) with the NOAA sunrise/sunset zenith of 90.833° (refraction and the solar disc). */
function dayLengthH(lat: number, decl: number): { hours: number | null; note?: string } {
  const phi = lat * DEG;
  const x = Math.cos(90.833 * DEG) / (Math.cos(phi) * Math.cos(decl)) - Math.tan(phi) * Math.tan(decl);
  if (x <= -1) return { hours: 24, note: 'the sun does not set (polar day)' };
  if (x >= 1) return { hours: 0, note: 'the sun does not rise (polar night)' };
  return { hours: r((2 * Math.acos(x)) / DEG / 15, 2) };
}

const SHADOW_SCOPE = 'Vertical pole on level, unobstructed ground; NOAA general solar position equations (about ±0.5°) without atmospheric refraction, so shadow lengths with the sun below about 5° are indicative only.';

/** Hourly shadow of a vertical pole through one local day (2026-12-06: was a 501). */
export function shadowHourly(b: Body) {
  const ll = latLon(b);
  if (isCalcError(ll)) return ll;
  const d = parseYmd(b.date);
  if (!d) return { error: 'Missing or invalid input: date (YYYY-MM-DD, a real calendar date)', missing: ['date'] };
  if (d.Y < 1901 || d.Y > 2099) return bad('date must be in the years 1901-2099 (the range of the NOAA approximation used)');
  const off = optN(b, 'utc_offset_hours');
  if (off === undefined) return missing({ utc_offset_hours: off })!;
  if (!(off >= -12 && off <= 14) || Math.round(off * 4) !== off * 4) return bad('utc_offset_hours must be between -12 and +14 in steps of 0.25 h (Kenya is +3)');
  const H = optN(b, 'pole_height_m');
  if (H === undefined) return missing({ pole_height_m: H })!;
  if (!(H > 0 && H <= 1000)) return bad('pole_height_m must be greater than 0 and at most 1,000 m (in metres)');
  const { lat, lon } = ll;
  const hours = [];
  for (let hLocal = 0; hLocal < 24; hLocal++) {
    const when = new Date(Date.UTC(d.Y, d.M - 1, d.D, hLocal) - off * 3_600_000);
    const s = sunRaw(lat, lon, when);
    hours.push({ local_time: `${String(hLocal).padStart(2, '0')}:00`, altitude_deg: r(s.altitude), azimuth_deg: r(s.azimuth, 1), ...poleShadow(H, s.altitude, s.azimuth) });
  }
  // Solar noon on the local date: search the UTC day that contains local noon.
  const localNoonUtc = new Date(Date.UTC(d.Y, d.M - 1, d.D, 12) - off * 3_600_000);
  const noon = solarNoonUtc(lat, lon, localNoonUtc.getUTCFullYear(), localNoonUtc.getUTCMonth() + 1, localNoonUtc.getUTCDate());
  const sn = sunRaw(lat, lon, noon);
  const localNoon = new Date(noon.getTime() + off * 3_600_000);
  const dl = dayLengthH(lat, sn.decl);
  return {
    solar_noon: {
      local_time: `${String(localNoon.getUTCHours()).padStart(2, '0')}:${String(localNoon.getUTCMinutes()).padStart(2, '0')}`,
      altitude_deg: r(sn.altitude), azimuth_deg: r(sn.azimuth, 1), ...poleShadow(H, sn.altitude, sn.azimuth),
    },
    day_length_h: dl.hours,
    ...(dl.note ? { note: dl.note } : {}),
    declination_deg: r(sn.decl / DEG),
    hours,
    inputs: { lat, lng: lon, date: b.date, utc_offset_hours: off, pole_height_m: H },
    assumptions: [SHADOW_SCOPE, 'Shadow azimuth is the direction the shadow points, clockwise from north (sun azimuth + 180°); hours with the sun below the horizon have no shadow.'],
    method: 'Shadow length = H / tan(solar altitude); sun position by the NOAA general solar position equations',
  };
}

/** Noon shadow and day length at the solstices and equinoxes of a year (2026-12-06: was a 501). */
export function shadowSolstice(b: Body) {
  const ll = latLon(b);
  if (isCalcError(ll)) return ll;
  const Y = optN(b, 'year');
  if (Y === undefined) return missing({ year: Y })!;
  if (!(Number.isInteger(Y) && Y >= 1901 && Y <= 2099)) return { error: 'Invalid input: year must be a whole year from 1901 to 2099 (the range of the NOAA approximation used)', missing: ['year'] };
  const H = optN(b, 'pole_height_m');
  if (H === undefined) return missing({ pole_height_m: H })!;
  if (!(H > 0 && H <= 1000)) return bad('pole_height_m must be greater than 0 and at most 1,000 m (in metres)');
  const { lat, lon } = ll;
  // Declination at 12:00 UTC on every day of the year (NOAA series).
  const days: Array<{ M: number; D: number; decl: number }> = [];
  for (let t = Date.UTC(Y, 0, 1); new Date(t).getUTCFullYear() === Y; t += 86_400_000) {
    const dt = new Date(t + 12 * 3_600_000);
    days.push({ M: dt.getUTCMonth() + 1, D: dt.getUTCDate(), decl: sunRaw(0, 0, dt).decl });
  }
  const maxDay = days.reduce((a, x) => (x.decl > a.decl ? x : a));
  const minDay = days.reduce((a, x) => (x.decl < a.decl ? x : a));
  const nearZero = (fromM: number, toM: number) => days.filter((x) => x.M >= fromM && x.M <= toM).reduce((a, x) => (Math.abs(x.decl) < Math.abs(a.decl) ? x : a));
  const events = [
    { event: 'March equinox', ...nearZero(2, 4) },
    { event: 'June solstice', ...maxDay },
    { event: 'September equinox', ...nearZero(8, 10) },
    { event: 'December solstice', ...minDay },
  ];
  const rows = events.map((e) => {
    const noon = solarNoonUtc(lat, lon, Y, e.M, e.D);
    const s = sunRaw(lat, lon, noon);
    const dl = dayLengthH(lat, s.decl);
    return {
      event: e.event,
      date: `${Y}-${String(e.M).padStart(2, '0')}-${String(e.D).padStart(2, '0')}`,
      solar_noon_utc: noon.toISOString().slice(11, 16),
      noon_altitude_deg: r(s.altitude),
      ...(() => { const sh = poleShadow(H, s.altitude, s.azimuth); return { noon_shadow_length_m: sh.shadow_length_m, noon_shadow_azimuth_deg: sh.shadow_azimuth_deg }; })(),
      day_length_h: dl.hours,
      declination_deg: r(s.decl / DEG),
    };
  });
  return {
    events: rows,
    inputs: { lat, lng: lon, year: Y, pole_height_m: H },
    assumptions: [
      SHADOW_SCOPE,
      'Event dates are the days of greatest, least and nearest-zero declination in the NOAA series at 12:00 UTC: within about two days of the astronomical event, not its instant.',
      'Day length uses the sunrise/sunset zenith of 90.833° (refraction and the solar disc), as NOAA does.',
    ],
    method: 'Noon shadow = H / tan(noon altitude); sun position by the NOAA general solar position equations',
  };
}

export function sunPosition(b: Body) {
  const lat = pick(b, 'lat', 'latitude');
  const lon = pick(b, 'lng', 'lon', 'longitude');
  const err = missing({ lat, lng: lon });
  if (err) return err;
  if (Math.abs(lat!) > 90 || Math.abs(lon!) > 180) return bad('lat must be within ±90 and lng within ±180');
  const raw = b.datetime_utc ?? b.time;
  // Strict ISO 8601 (2026-10-29 audit: "2026-02-31" became 3 March and the
  // number 12 became the year 2001).
  const m = typeof raw === 'string' ? raw.trim().match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?)?(Z|[+-]\d{2}:?\d{2})?$/) : null;
  const when = m ? new Date(String(raw)) : null;
  const bad8601 = { error: 'Missing or invalid input: datetime_utc (ISO 8601, e.g. 2026-06-21T12:00:00Z)', missing: ['datetime_utc'] };
  if (!m || !when || Number.isNaN(when.getTime())) return bad8601;
  const [Y, Mo, D, h = '0', mi = '0', s = '0'] = m.slice(1, 7);
  const dim = new Date(Date.UTC(+Y, +Mo, 0)).getUTCDate();
  if (+Mo < 1 || +Mo > 12 || +D < 1 || +D > dim || +h > 23 || +mi > 59 || +s > 59) return bad8601;
  return { ...sunPositionAt(lat!, lon!, when), datetime_utc: when.toISOString() };
}

// ───────────────────────────── Structures ───────────────────────────────

/** ASCE 7-22 velocity pressure qz = 0.00256·Kz·Kzt·Ke·V² (psf, V mph), Eq. 26.10-1.
 *  Kz from Table 26.10-1 (α, zg per exposure); Kzt = 1 (flat site), Ke = 1 (sea level). */
const EXPOSURE: Record<string, { alpha: number; zg_ft: number }> = {
  B: { alpha: 7.5, zg_ft: 3280 },
  C: { alpha: 9.8, zg_ft: 2460 },
  D: { alpha: 11.5, zg_ft: 1935 },
};
export function windAsce7(b: Body) {
  let V = pick(b, 'V_mph');
  const Vms = pick(b, 'V_ms', 'V');
  if (V === undefined && Vms !== undefined) V = Vms / 0.44704;
  let z = pick(b, 'height_ft');
  const zm = pick(b, 'height_m');
  if (z === undefined && zm !== undefined) z = zm / 0.3048;
  if (V === undefined || z === undefined) {
    const m: string[] = [];
    if (V === undefined) m.push(Vms === undefined && b.V_mph === undefined ? 'V_ms (or V_mph)' : 'V_ms');
    if (z === undefined) m.push(zm === undefined && b.height_ft === undefined ? 'height_m (or height_ft)' : 'height_m');
    return { error: `Missing or invalid input: ${m.join(', ')}`, missing: m };
  }
  const exp = String(b.exposure ?? '').toUpperCase();
  const e = EXPOSURE[exp];
  if (!e) return { error: 'Missing or invalid input: exposure (B, C or D)', missing: ['exposure'] };
  const metric = Vms !== undefined || zm !== undefined;
  if (!(V! > 0 && z! > 0)) return bad(metric ? 'Wind speed (V_ms) and height (height_m) must be > 0' : 'V_mph and height_ft must be > 0');
  if (V! > 300) return bad(metric ? 'A basic wind speed above 134 m/s is outside ASCE 7' : 'V_mph above 300 is outside ASCE 7 basic wind speeds');
  // 2026-10-27 audit: 1e7 ft was accepted (Kz capped). Same limit as the seismic check.
  if (z! > 1000) return bad(metric ? 'height_m above about 300 m (1,000 ft) is outside this velocity-pressure check: tall buildings need a wind-tunnel or dynamic study' : 'height_ft above 1,000 ft is outside this velocity-pressure check: tall buildings need a wind-tunnel or dynamic study');
  // Table 26.10-1: z is taken between 15 ft and the gradient height zg (Kz ≤ 2.41).
  const zEff = Math.min(Math.max(z!, 15), e.zg_ft);
  const Kz = 2.41 * Math.pow(zEff / e.zg_ft, 2 / e.alpha);
  const Kzt = opt(b, 'Kzt', 1, (x) => x >= 1, '1 or more');
  const Ke = opt(b, 'Ke', 1, (x) => x > 0 && x <= 1.1, 'between 0 and 1.1');
  const qz_psf = 0.00256 * Kz * Kzt * Ke * V! * V!;
  const GCPI: Record<string, number> = { enclosed: 0.18, partially_enclosed: 0.55, partially_open: 0.18, open: 0 };
  const enclosure = String(b.enclosure ?? 'enclosed');
  if (!(enclosure in GCPI)) return { error: 'Invalid input: enclosure must be enclosed, partially_enclosed, partially_open or open', missing: ['enclosure'] };
  return {
    qz_psf: r(qz_psf),
    qz_Pa: r(qz_psf * 47.880259, 0),
    Kz: r(Kz, 3),
    Kzt, Ke,
    Kd_for_pressure_equations: 0.85,
    GCpi: GCPI[enclosure] ?? null,
    assumptions: [
      'Kzt = 1 (no hill or escarpment speed-up) and Ke = 1 (sea level) unless given',
      z! < 15 ? 'Height below 15 ft: Kz taken at 15 ft (Table 26.10-1 note)' : null,
      z! > e.zg_ft ? `Height above the gradient height zg = ${e.zg_ft} ft: Kz capped at 2.41` : null,
      'Velocity pressure only: design pressures need GCp for each surface (Ch. 27/28/30)',
    ].filter(Boolean),
    method: 'ASCE 7-22 Eq. 26.10-1 with Kz from Table 26.10-1',
  };
}

/** EN 1991-1-4 peak velocity pressure qp(z) = [1 + 7·Iv(z)]·½·ρ·vm(z)², §4.3–4.5. */
const TERRAIN: Record<string, { z0: number; zmin: number }> = {
  '0': { z0: 0.003, zmin: 1 }, I: { z0: 0.01, zmin: 1 }, II: { z0: 0.05, zmin: 2 }, III: { z0: 0.3, zmin: 5 }, IV: { z0: 1.0, zmin: 10 },
};
export function windEurocode(b: Body) {
  const vb0 = pick(b, 'vb_ms', 'vb0_ms');
  const z = pick(b, 'height_m');
  const err = missing({ vb_ms: vb0, height_m: z });
  if (err) return err;
  const tc = String(b.terrain_category ?? '').toUpperCase();
  const t = TERRAIN[tc];
  if (!t) return { error: 'Missing or invalid input: terrain_category (0, I, II, III or IV)', missing: ['terrain_category'] };
  const pos = (x: number) => x > 0;
  const upTo = (hi: number) => (x: number) => x > 0 && x <= hi;
  const cdir = opt(b, 'cdir', 1, upTo(1), 'greater than 0 and at most 1'), cseason = opt(b, 'cseason', 1, upTo(1), 'greater than 0 and at most 1'), cprob = opt(b, 'cprob', 1, upTo(1.2), 'greater than 0 and at most 1.2');
  const co = opt(b, 'co', 1, upTo(1.5), 'greater than 0 and at most 1.5 (orography factor)');
  const rho = opt(b, 'rho_kg_m3', 1.25, (x) => x >= 0.9 && x <= 1.4, 'between 0.9 and 1.4 kg/m³ (air density; about 1.0 at Nairobi altitude)');
  void pos;
  if (!(vb0! > 0)) return bad('vb_ms must be > 0');
  if (vb0! > 70) return bad('vb_ms above 70 m/s is not a basic wind speed (check the units: vb,0 is the 10-minute mean wind velocity at 10 m in open terrain, in m/s, from the National Annex wind map for the site)');
  if (!(z! > 0 && z! <= 200)) return bad('height_m must be between 0 and 200 m: the EN 1991-1-4 profile (§4.3.2) applies up to 200 m');
  const vb = cdir * cseason * cprob * vb0!;
  const zEff = Math.max(z!, t.zmin);
  const kr = 0.19 * Math.pow(t.z0 / 0.05, 0.07);
  const cr = kr * Math.log(zEff / t.z0);
  const vm = cr * co * vb;
  const Iv = 1 / (co * Math.log(zEff / t.z0));
  const qp = (1 + 7 * Iv) * 0.5 * rho * vm * vm;
  // State every value used (2026-10-27 audit: ρ = 1.25 and z raised to zmin
  // were applied without a word; ρ is about 1.0 at Nairobi's altitude, so
  // the default overstates qp there by about 25%).
  const given = (k: string) => k in b && b[k] !== undefined && b[k] !== null && b[k] !== '';
  const assumptions = [
    rho < 1.2
      ? `Air density ρ = ${rho} kg/m³ (given, for a site at altitude)`
      : `Air density ρ = ${rho} kg/m³${given('rho_kg_m3') ? '' : ' (EN 1991-1-4 recommended)'}, the sea-level value. At Nairobi (about 1,700 m) ρ is about 1.0 kg/m³, which gives a qp about 20% lower: enter the site's value.`,
    z! < t.zmin ? `Height ${z} m is below zmin = ${t.zmin} m for terrain category ${tc}: z = zmin used (§4.3.2)` : null,
    `cdir = ${cdir}, cseason = ${cseason}, cprob = ${cprob}${given('cdir') || given('cseason') || given('cprob') ? '' : ' (recommended values)'}`,
    `Orography factor co = ${co}${given('co') ? '' : ' (flat terrain; hills and escarpments need §4.3.3 / Annex A)'}`,
    'Turbulence factor kI = 1; recommended values throughout: the Kenyan or project National Annex may differ',
    'Peak velocity pressure only: pressures on surfaces need cpe/cpi (Section 7)',
  ].filter(Boolean);
  return {
    qp_Pa: r(qp, 0),
    qp_kPa: r(qp / 1000, 3),
    vb_ms: r(vb), vm_ms: r(vm), Iv: r(Iv, 3), cr: r(cr, 3), kr: r(kr, 3),
    rho_kg_m3: rho, co, z_used_m: zEff,
    assumptions,
    method: 'EN 1991-1-4:2005 §4.2–4.5 (recommended values; check the National Annex)',
  };
}

/** ASCE 7-22 §12.8 ELF. Period Ta = Ct·hn^x (Table 12.8-2), then
 *  Cs = SDS/(R/Ie) ≤ SD1/(Ta·R/Ie), ≥ max(0.044·SDS·Ie, 0.01); V = Cs·W. */
const PERIOD: Record<string, { Ct: number; x: number }> = {
  steel_moment_frame: { Ct: 0.028, x: 0.8 },
  concrete_moment_frame: { Ct: 0.016, x: 0.9 },
  eccentric_braced: { Ct: 0.03, x: 0.75 },
  other: { Ct: 0.02, x: 0.75 },
};
export function seismicElf(b: Body) {
  const SDS = pick(b, 'SDS'), SD1 = pick(b, 'SD1'), R = pick(b, 'R'), Ie = pick(b, 'Ie'), W = pick(b, 'W_kN');
  const err = missing({ SDS, SD1, R, Ie, W_kN: W });
  if (err) return err;
  if (!(R! > 0 && Ie! > 0 && W! > 0)) return bad('R, Ie and W_kN must be > 0');
  // ASCE 7-22 Table 12.2-1 tops out at R = 8; Ie is 1.0, 1.25 or 1.5 (Table 1.5-2).
  if (R! > 8) return bad('R above 8 is outside ASCE 7-22 Table 12.2-1 (the largest response modification coefficient is 8)');
  // 2026-10-27 audit: R = 0.001 gave Cs = 1000 and V = 1000·W.
  if (R! < 1) return bad('R below 1 is outside ASCE 7-22 (Tables 12.2-1 and 15.4-2 start at R = 1 to 1.25)');
  if (W! > 1e7) return bad('W_kN above 10,000,000 kN is not a building seismic weight; check the units (kN)');
  if (![1, 1.25, 1.5].includes(Ie!)) return bad('Ie must be 1.0, 1.25 or 1.5 (ASCE 7-22 Table 1.5-2, risk categories I/II, III, IV)');
  if (!(SDS! > 0 && SDS! <= 3) || !(SD1! > 0 && SD1! <= 3)) return bad('SDS and SD1 are spectral accelerations in g: greater than 0 and at most 3');
  const st = String(b.structure_type ?? 'other');
  if (!(st in PERIOD)) return { error: 'Invalid input: structure_type must be steel_moment_frame, concrete_moment_frame, eccentric_braced or other', missing: ['structure_type'] };
  const p = PERIOD[st];
  // Height in feet (ASCE) or metres (2026-10-20: the suite now offers metres).
  // A mistyped height is an error, not "no height given" (2026-10-27 audit).
  const hnM = optN(b, 'height_m');
  const hn = optN(b, 'height_ft') ?? (hnM !== undefined ? hnM / 0.3048 : undefined);
  if (hn !== undefined && !(hn > 0)) return bad('height_m / height_ft must be greater than 0');
  if (hn !== undefined && hn > 1000) return bad('Height above 1,000 ft (about 300 m) is outside an equivalent-lateral-force check: use a dynamic analysis');
  const Ta = hn !== undefined && hn > 0 ? p.Ct * Math.pow(hn, p.x) : undefined;
  let T = pick(b, 'T', 'T_s');
  const tGiven = ('T' in b && b.T !== '' && b.T != null) || ('T_s' in b && b.T_s !== '' && b.T_s != null);
  if (tGiven && (T === undefined || !(T > 0))) return { error: 'Invalid input: T must be a positive period in seconds', missing: ['T'] };
  let periodNote: string;
  if (T === undefined) {
    if (Ta === undefined) return { error: 'Missing or invalid input: height_m or height_ft (or a period T in seconds)', missing: ['height_ft'] };
    T = Ta;
    periodNote = `Approximate period Ta = ${p.Ct}·hn^${p.x} (Table 12.8-2)`;
  } else if (Ta !== undefined) {
    // §12.8.2: T from analysis may not exceed Cu·Ta (Table 12.8-1).
    // Table 12.8-1, linear interpolation between tabulated SD1 values.
    const CU: [number, number][] = [[0.1, 1.7], [0.15, 1.6], [0.2, 1.5], [0.3, 1.4], [0.4, 1.4]];
    const s = SD1!;
    let Cu = s <= 0.1 ? 1.7 : s >= 0.4 ? 1.4 : 1.4;
    for (let i = 0; i < CU.length - 1; i++) {
      const [x0, y0] = CU[i], [x1, y1] = CU[i + 1];
      if (s >= x0 && s <= x1) { Cu = y0 + ((s - x0) / (x1 - x0)) * (y1 - y0); break; }
    }
    if (T > Cu * Ta) { periodNote = `Period given (${T} s) capped at Cu·Ta = ${r(Cu * Ta, 3)} s (§12.8.2)`; T = Cu * Ta; }
    else periodNote = `Period given by the user (within Cu·Ta = ${r(Cu * Ta, 3)} s)`;
  } else {
    periodNote = 'Period given by the user; not checked against Cu·Ta (no height given)';
  }
  // ELF is not permitted for every structure: Table 12.6-1 limits it (e.g. T
  // >= 3.5·Ts in higher seismic design categories). Say so rather than refuse.
  const Ts = SD1! / SDS!;
  const spectrumNote = SD1! > SDS! ? `SD1 (${SD1}) is larger than SDS (${SDS}); in ASCE 7 maps SD1 is normally below SDS. Check the values were not swapped.` : undefined;
  const elfWarning = T > 3.5 * Ts ? `T = ${r(T, 2)} s is at least 3.5·Ts (${r(3.5 * Ts, 2)} s): ASCE 7-22 Table 12.6-1 does not permit ELF for many systems in seismic design categories D-F. Check the permitted procedure; a modal response spectrum analysis may be required.` : undefined;
  const Cs0 = SDS! / (R! / Ie!);
  const CsMax = SD1! / (T * (R! / Ie!));
  const CsMin = Math.max(0.044 * SDS! * Ie!, 0.01);
  const Cs = Math.max(Math.min(Cs0, CsMax), CsMin);
  return {
    T_s: r(T, 3),
    Cs: r(Cs, 4),
    V_kN: r(Cs * W!, 1),
    governing: Cs === CsMin ? 'minimum (Eq. 12.8-5)' : Cs === CsMax ? 'period limit (Eq. 12.8-3)' : 'Eq. 12.8-2',
    ...(elfWarning || spectrumNote ? { warning: [elfWarning, spectrumNote].filter(Boolean).join(' ') } : {}),
    assumptions: [periodNote, 'T ≤ TL assumed (Eq. 12.8-4 not checked)', 'S1 ≥ 0.6g minimum (Eq. 12.8-6) not checked'],
    method: 'ASCE 7-22 §12.8 equivalent lateral force',
  };
}

/** EN 1992-1-1 singly reinforced rectangular section, rectangular stress
 *  block (λ = 0.8, η = 1, fck ≤ 50 MPa), αcc = 0.85, γc = 1.5, γs = 1.15. */
export function rcBeam(b: Body) {
  // Legacy form: simply supported span under UDL.
  const w = pick(b, 'w_kN_m'), L = pick(b, 'L_m');
  if (w !== undefined && L !== undefined && b.b_mm === undefined) {
    if (!(L > 0 && L <= 50)) return bad('L_m must be between 0 and 50 m for a beam span');
    if (w > 10000) return bad('w_kN_m above 10,000 kN/m is not a beam load; check the units (kN per metre)');
    if (!(w >= 0)) return bad('w_kN_m must be 0 or more (a downward uniform load)');
    return { M_kNm: r((w * L * L) / 8), V_kN: r((w * L) / 2), method: 'Simply supported beam, uniform load: M = wL²/8, V = wL/2' };
  }
  const bw = pick(b, 'b_mm'), d = pick(b, 'd_mm'), As = pick(b, 'As_mm2'), fck = pick(b, 'fck_MPa'), fyk = pick(b, 'fyk_MPa');
  const err = missing({ b_mm: bw, d_mm: d, As_mm2: As, fck_MPa: fck, fyk_MPa: fyk });
  if (err) return err;
  if (!(bw! > 0 && d! > 0 && As! > 0 && fck! > 0 && fyk! > 0)) return bad('Section dimensions, steel area and strengths must be > 0');
  if (fck! < 12 || fck! > 50) return bad('fck_MPa must be between 12 and 50 MPa (EN 1992-1-1 Table 3.1 classes this check covers)');
  if (fyk! < 400 || fyk! > 600) return bad('fyk_MPa must be between 400 and 600 MPa (EN 1992-1-1 Annex C reinforcement)');
  if (bw! > 5000 || d! > 5000) return bad('b_mm and d_mm above 5,000 mm are not a beam section');
  if (bw! < 50 || d! < 50) return bad('b_mm and d_mm below 50 mm are not a reinforced concrete section');
  const h = optN(b, 'h_mm');
  if (h !== undefined && !(d! < h)) return bad('d_mm (effective depth) must be smaller than h_mm (overall depth)');
  const fcd = (0.85 * fck!) / 1.5;
  const fyd = fyk! / 1.15;
  const x = (As! * fyd) / (0.8 * bw! * fcd);
  // A compression zone deeper than the steel means the section cannot develop
  // that steel: no meaningful M_Rd (it went negative before 2026-10-20).
  // Steel must yield at failure: x/d ≤ εcu/(εcu + fyd/Es). Above that the
  // fyd-based M_Rd is unsafe (2026-10-20: As = 3000 gave 420 kNm against ~394
  // by strain compatibility).
  const xLim = 0.0035 / (0.0035 + fyd / 200000);
  if (x < d! && x / d! > xLim) return bad(`Over-reinforced: x/d = ${r(x / d!, 3)} exceeds ${r(xLim, 3)}, so the steel would not yield and this check does not apply. Reduce As, deepen the section, or add compression steel.`);
  if (x >= d!) return bad(`As_mm2 = ${As} is too much steel for this section: the compression zone (x = ${r(x, 0)} mm) would reach below the steel (d = ${d} mm). Reduce As or enlarge the section.`);
  const z = d! - 0.4 * x;
  const MRd = (As! * fyd * z) / 1e6;
  const fctm = 0.3 * Math.pow(fck!, 2 / 3);
  const AsMin = Math.max((0.26 * fctm / fyk!) * bw! * d!, 0.0013 * bw! * d!);
  const AsMax = h !== undefined ? 0.04 * bw! * h : undefined;
  const Med = optN(b, 'Med_kNm');
  if (Med !== undefined && Med < 0) return bad('Med_kNm must be 0 or more (sagging moment). Design a hogging section with its top steel as a separate check.');
  // Steel needed for M_Ed (UK-NA form with αcc = 0.85): K = M/(b·d²·fck),
  // z = d·[0.5 + √(0.25 − K/1.134)] ≤ 0.95d, As,req = M/(fyd·z). K > K' = 0.167
  // means compression steel is needed — not covered here.
  let AsReq: number | null = null;
  let K: number | undefined;
  if (Med !== undefined) {
    K = (Med * 1e6) / (bw! * d! * d! * fck!);
    if (K <= 0.167) {
      const zr = Math.min(d! * (0.5 + Math.sqrt(0.25 - K / 1.134)), 0.95 * d!);
      AsReq = Math.max((Med * 1e6) / (fyd * zr), AsMin);
    }
  }
  const checks = [
    { check: 'Neutral axis x/d ≤ 0.45 (ductility)', value: r(x / d!, 3), pass: x / d! <= 0.45 },
    { check: 'As ≥ As,min (§9.2.1.1)', value: `${As} ≥ ${Math.ceil(AsMin)} mm²`, pass: As! >= AsMin },
    ...(AsMax !== undefined ? [{ check: 'As ≤ 0.04·Ac', value: `${As} ≤ ${Math.floor(AsMax)} mm²`, pass: As! <= AsMax }] : []),
    ...(Med !== undefined ? [{ check: 'M_Ed ≤ M_Rd', value: `${Med} ≤ ${r(MRd, 1)} kNm`, pass: Med <= MRd }] : []),
  ];
  return {
    M_Rd_kNm: r(MRd, 1),
    ...(Med !== undefined ? { utilisation: r(Med / MRd, 3), K: r(K!, 4), As_required_mm2: AsReq === null ? null : Math.ceil(AsReq) } : {}),
    ...(K !== undefined && K > 0.167 ? { warning: "K > K' = 0.167: compression reinforcement required (not designed here)" } : {}),
    x_mm: r(x, 1), z_mm: r(z, 1), fcd_MPa: r(fcd), fyd_MPa: r(fyd, 1),
    As_min_mm2: Math.ceil(AsMin),
    checks,
    ...(Med === undefined ? { not_checked: ['M_Ed not given, so the moment demand was not checked'] } : {}),
    assumptions: ['Singly reinforced; compression steel ignored', 'αcc = 0.85 (UK National Annex value; the EN recommended value is 1.0); check the Kenya National Annex', 'Shear and deflection are separate checks (EC2 shear, span/depth); crack width not checked'],
    method: 'EN 1992-1-1:2004 §3.1.7 rectangular stress block, §6.1',
  };
}

/** EN 1993-1-8 Table 3.4: bolt shear, bearing, tension and combined. γM2 = 1.25. */
const BOLT_AS: Record<string, number> = { M12: 84.3, M16: 157, M20: 245, M24: 353, M27: 459, M30: 561 };
const BOLT_FUB: Record<string, number> = { '4.6': 400, '4.8': 400, '5.6': 500, '5.8': 500, '6.8': 600, '8.8': 800, '10.9': 1000 };
export function steelBolt(b: Body) {
  const gM2 = 1.25;
  // Legacy form: explicit fub and As.
  if (b.designation === undefined && (b.fub_MPa !== undefined || b.As_mm2 !== undefined)) {
    const fub = pick(b, 'fub_MPa'), As = pick(b, 'As_mm2');
    const err = missing({ fub_MPa: fub, As_mm2: As });
    if (err) return err;
    if (!(fub! > 0 && As! > 0)) return bad('fub_MPa and As_mm2 must be > 0');
    // 2026-10-27 audit: fub 99999 and As 1e9 gave Fv,Rd = 4.8e10 kN; alpha_v 0.55 was accepted.
    if (fub! < 300 || fub! > 1200) return bad('fub_MPa must be between 300 and 1200 MPa (bolt grades 4.6 to 12.9: 400 to 1200)');
    if (As! < 50 || As! > 1200) return bad('As_mm2 (tensile stress area) must be between 50 and 1200 mm² (M10 to M42)');
    // Table 3.4 with threads in the shear plane: αv = 0.6 only for 4.6, 5.6 and
    // 8.8. From fub alone, 400 and 500 could be either, so the lower value is
    // used; 10.9 at 0.6 read 20% high (audit 2026-10-31).
    const grade = b.grade == null || b.grade === '' ? null : String(b.grade).trim();
    if (grade !== null && !['4.6', '4.8', '5.6', '5.8', '6.8', '8.8', '10.9'].includes(grade)) return bad('grade must be one of 4.6, 4.8, 5.6, 5.8, 6.8, 8.8, 10.9');
    // fub is the first number x 100 (4.6 -> 400 MPa, 10.9 -> 1000 MPa).
    if (grade !== null && Math.round(Number(grade.split('.')[0]) * 100) !== Math.round(fub!)) return bad(`grade ${grade} has fub = ${Number(grade.split('.')[0]) * 100} MPa, not ${fub} MPa`);
    const av = optN(b, 'alpha_v') ?? (grade ? (['4.6', '5.6', '8.8'].includes(grade) ? 0.6 : 0.5) : fub === 800 ? 0.6 : 0.5);
    if (av !== 0.5 && av !== 0.6) return bad('alpha_v must be 0.5 or 0.6 (EN 1993-1-8 Table 3.4)');
    return { Fv_Rd_kN: r((av * fub! * As!) / gM2 / 1000), alpha_v: av, method: 'EN 1993-1-8:2005 Table 3.4, one shear plane' };
  }
  const desig = String(b.designation ?? '').toUpperCase();
  const grade = String(b.grade ?? '');
  const As = BOLT_AS[desig], fub = BOLT_FUB[grade];
  if (!As || !fub) return { error: 'Missing or invalid input: designation (M12–M30) and grade (4.6, 4.8, 5.6, 5.8, 6.8, 8.8, 10.9)', missing: [!As ? 'designation' : '', !fub ? 'grade' : ''].filter(Boolean) };
  const dNom = parseInt(desig.slice(1), 10);
  const planes = opt(b, 'shear_planes', 1, (x) => Number.isInteger(x) && x >= 1 && x <= 4, 'a whole number from 1 to 4');
  const tis = b.threads_in_shear;
  if (tis !== undefined && !['true', 'false'].includes(String(tis))) return { error: 'Invalid input: threads_in_shear must be true or false', missing: ['threads_in_shear'] };
  const threads = tis === undefined ? true : String(tis) === 'true';
  const A = threads ? As : (Math.PI * dNom * dNom) / 4;
  const av = threads && ['4.8', '5.8', '6.8', '10.9'].includes(grade) ? 0.5 : 0.6;
  const FvRd = (planes * av * fub * A) / gM2 / 1000;
  const FtRd = (0.9 * fub * As) / gM2 / 1000;
  const out: Record<string, unknown> = {
    Fv_Rd_kN: r(FvRd), Ft_Rd_kN: r(FtRd),
    alpha_v: av, shear_area_mm2: r(A, 1), shear_planes: planes,
  };
  const checks: Array<{ check: string; value: string; pass: boolean }> = [];
  // Optional inputs: absent or blank = not checked; anything else typed must be
  // a number (2026-10-27 audit: "abc" silently skipped the bearing check).
  const t = optN(b, 't_ply_mm'), fu = optN(b, 'fu_ply_MPa'), e1 = optN(b, 'e1_mm'), p1 = optN(b, 'p1_mm');
  const e2 = optN(b, 'e2_mm'), p2 = optN(b, 'p2_mm');
  const exposedRaw = b.exposed_to_weather;
  if (exposedRaw !== undefined && exposedRaw !== null && exposedRaw !== '' && !['true', 'false'].includes(String(exposedRaw))) return { error: 'Invalid input: exposed_to_weather must be true or false', missing: ['exposed_to_weather'] };
  const exposed = String(exposedRaw) === 'true';
  // Hole: as given, else the EN 1090-2 normal clearance hole for the bolt (2026-10-20:
  // changing to M24 errored because the form kept a 22 mm hole).
  const d0Given = optN(b, 'd_hole_mm');
  const d0 = d0Given ?? (dNom <= 14 ? dNom + 1 : dNom <= 24 ? dNom + 2 : dNom + 3);
  const assumptions: string[] = [];
  if (d0Given === undefined) assumptions.push(`Hole diameter taken as ${d0} mm (EN 1090-2 normal clearance for ${desig})`);
  if ([t, fu, e1, d0, p1, e2, p2].some((v) => v !== undefined && !(v > 0))) return bad('t_ply_mm, fu_ply_MPa, e1_mm, p1_mm, e2_mm, p2_mm and d_hole_mm must be > 0');
  if (t !== undefined && t > 100) return bad('t_ply_mm above 100 mm is outside bolted-plate practice');
  if (fu !== undefined && (fu < 300 || fu > 1000)) return bad('fu_ply_MPa must be between 300 and 1000 MPa (structural steel ultimate strength, e.g. 430 for S275, 510 for S355)');
  if ([e1, p1, e2, p2].some((v) => v !== undefined && v > 1000)) return bad('e1_mm, p1_mm, e2_mm and p2_mm above 1,000 mm are not bolt spacings');
  if (d0 < dNom) return bad(`d_hole_mm must be at least the bolt diameter (${dNom} mm)`);
  // EN 1993-1-8 Table 3.3 minimum end/edge distances and spacings.
  if (e1 !== undefined && e1 < 1.2 * d0) return bad(`e1_mm = ${e1} is below the EN 1993-1-8 Table 3.3 minimum end distance 1.2·d0 = ${r(1.2 * d0, 1)} mm`);
  if (p1 !== undefined && p1 < 2.2 * d0) return bad(`p1_mm = ${p1} is below the EN 1993-1-8 Table 3.3 minimum spacing 2.2·d0 = ${r(2.2 * d0, 1)} mm`);
  if (e2 !== undefined && e2 < 1.2 * d0) return bad(`e2_mm = ${e2} is below the EN 1993-1-8 Table 3.3 minimum edge distance 1.2·d0 = ${r(1.2 * d0, 1)} mm`);
  if (p2 !== undefined && p2 < 2.4 * d0) return bad(`p2_mm = ${p2} is below the EN 1993-1-8 Table 3.3 minimum spacing 2.4·d0 = ${r(2.4 * d0, 1)} mm`);
  if (t !== undefined && fu !== undefined && e1 !== undefined) {
    // Table 3.4 bearing, end bolts and inner bolts separately (2026-10-27
    // audit: one value with k1 = 2.5 assumed, unconservative by up to 34% when
    // e2 is small). k1 perpendicular to the load from e2 and p2:
    //   edge bolts  k1 = min(2.8·e2/d0 − 1.7, 1.4·p2/d0 − 1.7, 2.5)
    //   inner bolts k1 = min(1.4·p2/d0 − 1.7, 2.5)
    const k1Edge = Math.min(e2 !== undefined ? 2.8 * e2 / d0 - 1.7 : 2.5, p2 !== undefined ? 1.4 * p2 / d0 - 1.7 : 2.5, 2.5);
    const k1Inner = Math.min(p2 !== undefined ? 1.4 * p2 / d0 - 1.7 : 2.5, 2.5);
    if (e2 === undefined) assumptions.push('e2 not given: k1 = 2.5 assumed, valid only when e2 ≥ 1.5·d0 (' + r(1.5 * d0, 1) + ' mm). Enter e2_mm to check it.');
    const fb = (k1: number, ad: number) => (k1 * Math.min(ad, fub / fu, 1) * fu * dNom * t) / gM2 / 1000;
    const adEnd = e1 / (3 * d0);
    const FbEnd = fb(k1Edge, adEnd);
    out.Fb_Rd_end_bolt_kN = r(FbEnd);
    out.alpha_b_end = r(Math.min(adEnd, fub / fu, 1), 3);
    out.k1 = r(k1Edge, 3);
    let FbGov = FbEnd;
    if (p1 !== undefined) {
      const adInner = p1 / (3 * d0) - 0.25;
      const FbInner = fb(k1Inner, adInner);
      out.Fb_Rd_inner_bolt_kN = r(FbInner);
      out.alpha_b_inner = r(Math.min(adInner, fub / fu, 1), 3);
      FbGov = Math.min(FbEnd, FbInner);
      assumptions.push('Bearing governs at the weaker of the end and inner bolts (both shown)');
    }
    // §3.6.1(10): a single-lap joint with one row of bolts is limited to
    // 1.5·fu·d·t/γM2 (audit 2026-10-31: M24 10.9 in 10 mm read 196.8 kN against
    // 118.1). One shear plane with no pitch given is taken as that joint.
    const lapRaw = b.single_lap_one_row;
    if (lapRaw !== undefined && lapRaw !== null && lapRaw !== '' && !['true', 'false'].includes(String(lapRaw))) return { error: 'Invalid input: single_lap_one_row must be true or false', missing: ['single_lap_one_row'] };
    const singleLap = planes === 1 && (lapRaw === undefined || lapRaw === null || lapRaw === '' ? p1 === undefined : String(lapRaw) === 'true');
    if (planes > 1 && String(lapRaw) === 'true') assumptions.push('Two or more shear planes: not a single-lap joint, so the §3.6.1(10) limit does not apply');
    if (singleLap) {
      const lapLimit = (1.5 * fu * dNom * t) / gM2 / 1000;
      if (lapLimit < FbGov) FbGov = lapLimit;
      out.Fb_Rd_single_lap_limit_kN = r(lapLimit);
      assumptions.push(`Single-lap joint with one bolt row: Fb,Rd limited to 1.5·fu·d·t/γM2 = ${r(lapLimit)} kN (§3.6.1(10)). Set single_lap_one_row = false if this is not one.`);
    }
    out.Fb_Rd_kN = r(FbGov);
  } else {
    assumptions.push('Bearing not checked: give t_ply_mm, fu_ply_MPa and e1_mm (and e2_mm, p1_mm, p2_mm where they apply)');
  }
  const FvEd = optN(b, 'Fv_Ed_kN'), FtEd = optN(b, 'Ft_Ed_kN');
  if ((FvEd !== undefined && FvEd < 0) || (FtEd !== undefined && FtEd < 0)) return bad('Fv_Ed_kN and Ft_Ed_kN are load magnitudes and must be 0 or more');
  if (FvEd !== undefined) {
    const gov = out.Fb_Rd_kN !== undefined ? Math.min(FvRd, out.Fb_Rd_kN as number) : FvRd;
    checks.push({ check: 'Fv,Ed ≤ min(Fv,Rd, Fb,Rd)', value: `${FvEd} ≤ ${r(gov)} kN`, pass: FvEd <= gov });
  }
  if (FtEd !== undefined) checks.push({ check: 'Ft,Ed ≤ Ft,Rd', value: `${FtEd} ≤ ${r(FtRd)} kN`, pass: FtEd <= FtRd });
  // Punching shear of the plate under the head/nut, Table 3.4: Bp,Rd =
  // 0.6·π·dm·tp·fu/γM2, dm ≈ 1.6·d (mean of across-flats and across-corners).
  if (t !== undefined && fu !== undefined) {
    const dm = 1.6 * dNom;
    const BpRd = (0.6 * Math.PI * dm * t * fu) / gM2 / 1000;
    out.Bp_Rd_kN = r(BpRd);
    assumptions.push(`Punching shear with dm ≈ 1.6·d = ${r(dm, 1)} mm (use the nut's real dimensions if they differ)`);
    if (FtEd !== undefined) checks.push({ check: 'Ft,Ed ≤ Bp,Rd (punching shear)', value: `${FtEd} ≤ ${r(BpRd)} kN`, pass: FtEd <= BpRd });
  }
  // Table 3.3 maxima. e1, e2 ≤ 4t + 40 mm applies to steel EXPOSED to the
  // weather; indoor steel has no maximum end or edge distance (2026-10-27
  // audit: it was applied to every case, a false failure). p1, p2 ≤ min(14t,
  // 200 mm) applies to both.
  if (exposed && t !== undefined && e1 !== undefined) checks.push({ check: 'e1 ≤ 4t + 40 mm (Table 3.3, exposed steel)', value: `${e1} ≤ ${4 * t + 40} mm`, pass: e1 <= 4 * t + 40 });
  if (exposed && t !== undefined && e2 !== undefined) checks.push({ check: 'e2 ≤ 4t + 40 mm (Table 3.3, exposed steel)', value: `${e2} ≤ ${4 * t + 40} mm`, pass: e2 <= 4 * t + 40 });
  if (!exposed && t !== undefined && (e1 !== undefined || e2 !== undefined)) assumptions.push('Steel not exposed to the weather: no maximum end or edge distance (Table 3.3). Set exposed_to_weather = true for outdoor steel.');
  if (t !== undefined && p1 !== undefined) checks.push({ check: 'p1 ≤ min(14t, 200 mm) (Table 3.3 maximum)', value: `${p1} ≤ ${Math.min(14 * t, 200)} mm`, pass: p1 <= Math.min(14 * t, 200) });
  if (t !== undefined && p2 !== undefined) checks.push({ check: 'p2 ≤ min(14t, 200 mm) (Table 3.3 maximum)', value: `${p2} ≤ ${Math.min(14 * t, 200)} mm`, pass: p2 <= Math.min(14 * t, 200) });
  if (FvEd !== undefined && FtEd !== undefined) {
    const inter = FvEd / FvRd + FtEd / (1.4 * FtRd);
    checks.push({ check: 'Combined Fv,Ed/Fv,Rd + Ft,Ed/(1.4·Ft,Rd) ≤ 1', value: r(inter, 3).toString(), pass: inter <= 1 });
  }
  const notChecked = [
    FvEd === undefined ? 'Fv,Ed not given, so shear/bearing demand was not checked' : null,
    FvEd !== undefined && out.Fb_Rd_kN === undefined ? 'plate bearing (give t_ply_mm, fu_ply_MPa and e1_mm)' : null,
    FtEd === undefined ? 'Ft,Ed not given, so tension demand was not checked' : null,
  ].filter(Boolean);
  return { ...out, checks, ...(notChecked.length ? { not_checked: notChecked } : {}), assumptions, method: 'EN 1993-1-8:2005 Table 3.4 (γM2 = 1.25)' };
}

// ───────────────────────────── Geotechnics ──────────────────────────────

/** Ultimate bearing capacity, classical equation: Terzaghi's form and shape
 *  factors with Nc and Nq from Prandtl–Reissner and Nγ from Vesić. It is
 *  neither Terzaghi's own factors nor EC7 (2026-10-27 audit); the EC7 Annex D
 *  check is bearingEc7 below. qa = qu / FS. */
export function bearingCapacity(b: Body) {
  const c = pick(b, 'c_kPa'), phiDeg = pick(b, 'phi_deg'), gamma = pick(b, 'gamma_kN_m3'), B = pick(b, 'B_m'), Df = pick(b, 'Df_m', 'D_m');
  const err = missing({ c_kPa: c, phi_deg: phiDeg, gamma_kN_m3: gamma, B_m: B, Df_m: Df });
  if (err) return err;
  if (!(phiDeg! >= 0 && phiDeg! < 50) || !(B! > 0) || Df! < 0 || c! < 0) return bad('Need 0 ≤ φ < 50°, B > 0, Df ≥ 0 and c ≥ 0');
  if (!(gamma! > 0 && gamma! <= 30)) return bad('gamma_kN_m3 (soil unit weight) must be between 0 and 30 kN/m³');
  if (c! > 1000) return bad('c_kPa above 1,000 kPa is rock, not a soil cohesion this method applies to');
  if (B! > 50 || Df! > 50) return bad('B_m and Df_m above 50 m are outside shallow-foundation practice');
  const shape = String(b.shape ?? 'strip');
  const SHAPE: Record<string, { sc: number; sg: number }> = { strip: { sc: 1, sg: 0.5 }, square: { sc: 1.3, sg: 0.4 }, circular: { sc: 1.3, sg: 0.3 } };
  const s = SHAPE[shape];
  if (!s) return bad('shape must be strip, square or circular (rectangular needs the footing length; not supported here)');
  const phi = phiDeg! * DEG;
  const Nq = Math.exp(Math.PI * Math.tan(phi)) * Math.pow(Math.tan(Math.PI / 4 + phi / 2), 2);
  const Nc = phi === 0 ? 5.14 : (Nq - 1) / Math.tan(phi);
  const Ng = 2 * (Nq + 1) * Math.tan(phi);
  const q = gamma! * Df!;
  const qu = s.sc * c! * Nc + q * Nq + s.sg * gamma! * B! * Ng;
  // FS = 1 made the "allowable" pressure the ultimate (audit 2026-10-31).
  const FS = opt(b, 'FS', 3, (x) => x >= 1.5 && x <= 10, 'between 1.5 and 10');
  return {
    qu_kPa: r(qu, 1),
    qa_kPa: r(qu / FS, 1),
    factor_of_safety: FS,
    Nc: r(Nc), Nq: r(Nq), Ngamma: r(Ng),
    ...(phiDeg === 0 && shape !== 'strip' ? { warning: 'Undrained square or circular footing: this classical shape factor (1.3) gives about 8% more than EC7 Annex D (1.2). Use the EC7 bearing check for design.' } : {}),
    assumptions: ['Vertical, central load on level ground', 'Water table below the zone of influence', 'Settlement not checked', 'Classical equation (Terzaghi form; Prandtl–Reissner Nc, Nq; Vesić Nγ); for a Eurocode design use the EC7 Annex D check'],
    method: "Classical bearing equation: Terzaghi's form and shape factors; Nc, Nq (Prandtl–Reissner), Nγ (Vesić)",
  };
}

/**
 * EN 1997-1 Annex D bearing resistance, drained (c′, φ′) or undrained (cu),
 * rectangular B × L, central vertical load with an optional horizontal load
 * along B, groundwater, and Design Approach 1 (combinations 1 and 2, the UK
 * and Kenyan practice). Annex D has no depth factors: the embedment enters
 * only as the overburden q.
 */
export function bearingEc7(b: Body) {
  const cond = String(b.condition ?? '').toLowerCase();
  if (cond !== 'drained' && cond !== 'undrained') return { error: 'Missing or invalid input: condition (drained or undrained)', missing: ['condition'] };
  const B = pick(b, 'B_m'), Df = pick(b, 'Df_m'), gamma = pick(b, 'gamma_kN_m3');
  const err = missing({ B_m: B, Df_m: Df, gamma_kN_m3: gamma });
  if (err) return err;
  // shape "strip" wins over any L_m the form also sent (strip = per metre run).
  const shapeIn = b.shape == null || b.shape === '' ? 'rectangular' : String(b.shape);
  if (!['rectangular', 'square', 'strip'].includes(shapeIn)) return { error: 'Invalid input: shape must be rectangular or strip', missing: ['shape'] };
  const isStrip = shapeIn === 'strip';
  const Lgiven = isStrip ? undefined : optN(b, 'L_m');
  const L = Lgiven ?? (isStrip ? Infinity : B!);
  if (!(B! > 0 && B! <= 50) || !(L >= B!) || !(Df! >= 0 && Df! <= 20)) return bad('Need 0 < B_m ≤ 50, L_m ≥ B_m (B is the shorter side) and 0 ≤ Df_m ≤ 20');
  // Upper bounds (2026-10-29 audit: L_m 1e9 and Gk 1e12 were accepted).
  if (Lgiven !== undefined && Lgiven > 200) return bad('L_m must be at most 200 m (for a long footing use shape: "strip")');
  if (shapeIn === 'square' && Lgiven !== undefined && Lgiven !== B) return bad('shape "square" needs L_m equal to B_m: use shape "rectangular" for a different length');
  if (!(gamma! >= 10 && gamma! <= 25)) return bad('gamma_kN_m3 (bulk unit weight) must be between 10 and 25 kN/m³');
  const dw = optN(b, 'water_depth_m');
  if (dw !== undefined && dw < 0) return bad('water_depth_m (depth of the water table below ground) must be 0 or more');
  const Gk = optN(b, 'Gk_kN'), Qk = optN(b, 'Qk_kN') ?? 0, Hk = optN(b, 'H_kN') ?? 0;
  if ((Gk !== undefined && Gk < 0) || Qk < 0 || Hk < 0) return bad('Gk_kN, Qk_kN and H_kN are load magnitudes: 0 or more');
  if ((Gk ?? 0) > 1e6 || Qk > 1e6 || Hk > 1e6) return bad('Gk_kN, Qk_kN and H_kN must each be at most 1,000,000 kN');
  if (Hk > 0 && Gk === undefined) return bad('A horizontal load H_kN needs the vertical loads Gk_kN (and Qk_kN) for the inclination factors');
  // A variable load with no permanent load was ignored: Qk 50,000 kN gave no
  // check at all (audit 2026-10-31).
  if (Qk > 0 && Gk === undefined) return bad('Enter the permanent load Gk_kN as well as Qk_kN (0 if there is none; include the footing and backfill)');
  const hType = String(b.H_type ?? 'variable');
  if (hType !== 'variable' && hType !== 'permanent') return { error: 'Invalid input: H_type must be variable or permanent', missing: ['H_type'] };
  const strip = !Number.isFinite(L);
  const A = strip ? B! : B! * L;        // per metre run for a strip
  const BL = strip ? 0 : B! / L;
  const gw = 9.81;
  // Effective stresses (§2.4.6.1, Annex D): overburden q′ and γ′ below the base.
  const qTotal = gamma! * Df!; // undrained (Annex D.3) uses the total overburden
  let q = qTotal, gEff = gamma!;
  if (dw !== undefined) {
    if (dw <= Df!) { q = gamma! * dw + (gamma! - gw) * (Df! - dw); gEff = gamma! - gw; }
    else if (dw < Df! + B!) gEff = (gamma! - gw) + ((dw - Df!) / B!) * gw;
  }
  const assumptions: string[] = [
    'Central load, level ground, horizontal base (eccentric loads: use B′ = B − 2e)',
    dw === undefined ? 'Water table assumed deeper than Df + B (give water_depth_m if not)' : `Water table ${dw} m below ground: effective stresses used`,
    'No depth factors (EN 1997-1 Annex D has none); settlement is a separate check',
    'Design Approach 1 (UK National Annex choice; check the Kenya National Annex): C1 = A1+M1+R1, C2 = A2+M2+R1; γR,v = 1.0',
    ...(Lgiven === undefined && Number.isFinite(L) ? ['L_m not given: a square footing (L = B) was assumed'] : []),
  ];
  const combos = [
    { name: 'DA1-C1', gG: 1.35, gQ: 1.5, gPhi: 1.0, gC: 1.0, gCu: 1.0 },
    { name: 'DA1-C2', gG: 1.0, gQ: 1.3, gPhi: 1.25, gC: 1.25, gCu: 1.4 },
  ];
  const results: Array<Record<string, any>> = [];
  let cKc = 0, phiK = 0, cuK = 0, phiCvK = 0, kDelta = 1;
  if (cond === 'drained') {
    const c = pick(b, 'c_kPa'), phi = pick(b, 'phi_deg');
    const e2 = missing({ c_kPa: c, phi_deg: phi });
    if (e2) return e2;
    if (!(c! >= 0 && c! <= 200) || !(phi! > 0 && phi! <= 45)) return bad("Drained: need 0 ≤ c′ (c_kPa) ≤ 200 kPa and 0 < φ′ (phi_deg) ≤ 45°");
    cKc = c!; phiK = phi!;
    // Sliding (2026-12-06 audit F8): EN 1997-1 §6.5.3(10) takes the interface
    // friction δd from the critical-state angle φ′cv,d (k = 1 for a cast-in-place
    // base, 2/3 for a smooth precast one), not from the peak φ′, and drops c′.
    if (Hk > 0) {
      const phiCv = optN(b, 'phi_cv_deg');
      if (phiCv === undefined) return { error: "Missing input: phi_cv_deg — drained sliding (EN 1997-1 §6.5.3(10)) uses the critical-state angle φ′cv of the soil at the base, not the peak φ′. Enter φ′cv (from tests or a sourced value for the soil).", missing: ['phi_cv_deg'] };
      if (!(phiCv > 0 && phiCv <= phi!)) return bad(`phi_cv_deg (critical-state φ′cv) must be greater than 0 and not more than the peak φ′ (${phi}°)`);
      phiCvK = phiCv;
      const bt = b.base_type == null || b.base_type === '' ? 'cast_in_place' : String(b.base_type);
      if (bt !== 'cast_in_place' && bt !== 'precast_smooth') return { error: 'Invalid input: base_type must be cast_in_place or precast_smooth', missing: ['base_type'] };
      kDelta = bt === 'precast_smooth' ? 2 / 3 : 1;
    }
  } else {
    const cu = pick(b, 'cu_kPa');
    if (cu === undefined) return missing({ cu_kPa: cu })!;
    if (!(cu > 0 && cu <= 500)) return bad('Undrained: cu_kPa must be between 0 and 500 kPa');
    cuK = cu;
  }
  for (const k of combos) {
    const Vd = Gk !== undefined ? k.gG * Gk + k.gQ * Qk : undefined;
    // Wind and other variable horizontal loads take γQ. Treated as permanent
    // without saying so, a wind case read PASS at 0.99 against 1.12 by hand
    // (audit 2026-10-31).
    const Hd = Hk ? (hType === 'permanent' ? k.gG : k.gQ) * Hk : 0;
    // Inclination factors with the MINIMUM vertical load (G only, γ = 1.0):
    // the full factored V made them favourable (2026-10-29 audit).
    const Vmin = Gk !== undefined ? Gk : undefined;
    let qult: number;
    let incFail = false;
    const f: Record<string, number> = {};
    if (cond === 'drained') {
      const phi = Math.atan(Math.tan(phiK * DEG) / k.gPhi);
      const c = cKc / k.gC;
      const Nq = Math.exp(Math.PI * Math.tan(phi)) * Math.pow(Math.tan(Math.PI / 4 + phi / 2), 2);
      const Nc = (Nq - 1) / Math.tan(phi);
      const Ng = 2 * (Nq - 1) * Math.tan(phi);
      const sq = 1 + BL * Math.sin(phi), sg = 1 - 0.3 * BL, sc = (sq * Nq - 1) / (Nq - 1);
      let iq = 1, ig = 1, ic = 1;
      if (Hd > 0 && Vmin !== undefined) {
        const m = strip ? 2 : (2 + BL) / (1 + BL);
        const base = 1 - Hd / (Vmin! + A * c / Math.tan(phi));
        // H beyond the inclined-load limit is a FAIL, not an input error
        // (2026-10-30 re-audit): no bearing resistance at that inclination.
        if (!(base > 0)) { incFail = true; iq = 0; ig = 0; ic = 0; }
        else { iq = Math.pow(base, m); ig = Math.pow(base, m + 1); ic = Math.max(0, iq - (1 - iq) / (Nc * Math.tan(phi))); }
      }
      qult = incFail ? 0 : c * Nc * sc * ic + q * Nq * sq * iq + 0.5 * gEff * B! * Ng * sg * ig;
      Object.assign(f, { phi_d_deg: r(phi / DEG, 2), c_d_kPa: r(c, 1), Nc: r(Nc), Nq: r(Nq), Ngamma: r(Ng), sc: r(sc, 3), sq: r(sq, 3), sgamma: r(sg, 3), ic: r(ic, 3), iq: r(iq, 3), igamma: r(ig, 3) });
    } else {
      const cu = cuK / k.gCu;
      const sc = 1 + 0.2 * BL;
      let ic = 1;
      if (Hd > 0) {
        if (Hd >= A * cu) { incFail = true; ic = 0; }
        else ic = 0.5 * (1 + Math.sqrt(1 - Hd / (A * cu)));
      }
      qult = incFail ? 0 : (Math.PI + 2) * cu * sc * ic + qTotal;
      Object.assign(f, { cu_d_kPa: r(cu, 1), sc: r(sc, 3), ic: r(ic, 3) });
    }
    const Rd = qult * A; // γR,v = 1.0
    // Sliding, EN 1997-1 §6.5.3 (γR,h = 1.0 in DA1): drained R = V′·tan δd,
    // δd = k·φ′cv,d with k = 1 cast in place, 2/3 smooth precast (§6.5.3(10));
    // undrained R = A·cu,d.
    // The vertical load is favourable here, so G only with γ = 1.0.
    let sliding: Record<string, unknown> = {};
    if (Hd > 0 && Vmin !== undefined) {
      // Drained: effective vertical load, less water uplift on the base when
      // the water table is above it. Undrained: A·cu,d, but at most 0.4·V
      // (EN 1997-1 §6.5.3(12), where water or air can reach the interface).
      const uplift = dw !== undefined && dw < Df! ? gw * (Df! - dw) * A : 0;
      const RhD = cond === 'drained'
        ? Math.max(0, Vmin - uplift) * Math.tan(kDelta * Math.atan(Math.tan(phiCvK * DEG) / k.gPhi))
        : Math.min(A * (cuK / k.gCu), 0.4 * Vmin);
      sliding = { H_Ed_kN: r(Hd, 1), sliding_R_d_kN: r(RhD, 1), ...(cond === 'drained' ? { delta_d_deg: r(kDelta * Math.atan(Math.tan(phiCvK * DEG) / k.gPhi) / DEG, 2) } : {}), sliding_utilisation: RhD > 0 ? r(Hd / RhD, 3) : 'no sliding resistance' };
    }
    results.push({
      combination: k.name,
      q_Rd_kPa: r(qult, 1),
      R_Rd_kN: r(Rd, 1),
      ...(incFail ? { bearing_not_possible: true } : {}),
      ...(Vd !== undefined ? (incFail ? { V_Ed_kN: r(Vd, 1) } : { V_Ed_kN: r(Vd, 1), utilisation: r(Vd / Rd, 3) }) : {}),
      ...sliding,
      ...f,
    });
  }
  // With loads, the governing combination is the one with the highest
  // utilisation (2026-10-29 audit: the lowest resistance was named governing
  // while the other combination was more highly utilised); without loads,
  // the lowest design resistance.
  const util = (x: Record<string, any>) => (x.bearing_not_possible ? Infinity : (x.utilisation as number));
  const gov = Gk !== undefined
    ? results.reduce((a, x) => (util(x) > util(a) ? x : a))
    : results.reduce((a, x) => (x.q_Rd_kPa < a.q_Rd_kPa ? x : a));
  const checks = Gk !== undefined ? results.map((x) => x.bearing_not_possible
    ? { check: `Bearing (${x.combination})`, value: 'the horizontal load is beyond the limit for an inclined load: no bearing resistance', pass: false }
    : { check: `V_Ed ≤ R_d (${x.combination})`, value: `${x.V_Ed_kN} ≤ ${x.R_Rd_kN} kN${strip ? '/m' : ''}`, pass: (x.V_Ed_kN as number) <= x.R_Rd_kN }) : [];
  for (const x of results) {
    if (x.sliding_R_d_kN !== undefined) checks.push({ check: `Sliding H_Ed ≤ R_h,d (${x.combination}, §6.5.3)`, value: `${x.H_Ed_kN} ≤ ${x.sliding_R_d_kN} kN${strip ? '/m' : ''}`, pass: (x.H_Ed_kN as number) <= (x.sliding_R_d_kN as number) });
  }
  if (Hk > 0) assumptions.push(`Horizontal load treated as ${hType} (γ = ${hType === 'permanent' ? '1.35 / 1.0' : '1.5 / 1.3'} in C1 / C2), acting together with Qk with no ψ reduction`);
  if (Hk > 0) assumptions.push(cond === 'drained'
    ? `Sliding: R_h,d = (G_k − water uplift)·tan δd, δd = ${kDelta === 1 ? 'φ′cv,d (cast-in-place base)' : '(2/3)·φ′cv,d (smooth precast base)'} with φ′cv,k = ${phiCvK}° (EN 1997-1 §6.5.3(10), a "may" provision: the National Annex may differ); c′ neglected; passive resistance ignored`
    : 'Sliding: R_h,d = A·cu,d, at most 0.4·G_k (§6.5.3(12): water or air may reach the interface); passive resistance ignored');
  if (Gk === undefined) assumptions.push('No loads given: design resistances only. Give Gk_kN and Qk_kN (characteristic, including the footing and backfill) to check the footing.');
  return {
    q_Rd_kPa: gov.q_Rd_kPa,
    governing_combination: gov.combination,
    ...(gov.utilisation !== undefined ? { utilisation: gov.utilisation } : {}),
    footing: strip ? `Strip, B = ${B} m (per metre run)` : `${B} × ${L} m`,
    q_overburden_kPa: r(q, 1),
    combinations: results,
    checks,
    assumptions,
    method: 'EN 1997-1:2004 Annex D bearing resistance, Design Approach 1',
  };
}

// ───────────────────────────── Hydrology ────────────────────────────────

/** Rational method Q = C·i·A / 360 (Q m³/s, i mm/h, A ha). */
export function rationalRunoff(b: Body) {
  const C = pick(b, 'runoff_c', 'C'), i = pick(b, 'rainfall_intensity_mm_hr', 'i_mm_h'), A = pick(b, 'area_ha', 'A_ha');
  const err = missing({ runoff_c: C, rainfall_intensity_mm_hr: i, area_ha: A });
  if (err) return err;
  if (!(C! > 0 && C! <= 1)) return bad('runoff_c must be between 0 and 1');
  if (!(i! > 0 && A! > 0)) return bad('rainfall_intensity_mm_hr and area_ha must be > 0');
  if (i! > 500) return bad('rainfall_intensity_mm_hr above 500 mm/h is beyond any recorded design storm; check the units (mm per hour)');
  // 2026-10-27 audit: 1e300 ha returned 6.9e298 m³/s and 1e308 a null, both as success.
  if (A! > 1000) return bad('area_ha above 1,000 ha (10 km²) is far beyond the rational method (about 80 ha): use a unit-hydrograph or routing method');
  return {
    Q_m3_s: r((C! * i! * A!) / 360, 3),
    Q_L_s: r((C! * i! * A!) / 0.36, 0),
    ...(A! > 80 ? { warning: `${A} ha is above the rational method's usual limit of about 80 ha; use a unit-hydrograph or routing method for a catchment this size.` } : {}),
    assumptions: ['Intensity for a storm lasting the time of concentration', 'Best for catchments under about 80 ha'],
    method: 'Rational method Q = C·i·A/360',
  };
}

/** Kirpich (1940) time of concentration: Tc (min) = 0.0195·L^0.77·S^-0.385 (L m, S m/m). */
export function kirpich(b: Body) {
  const L = pick(b, 'length_m', 'L_m'), S = pick(b, 'slope_m_per_m', 'slope');
  const err = missing({ length_m: L, slope_m_per_m: S });
  if (err) return err;
  if (!(L! > 0 && S! > 0)) return bad('length_m and slope_m_per_m must be > 0');
  if (S! >= 1) return bad('slope_m_per_m is a gradient (rise ÷ run): 0.05 means 5%. Values of 1 or more are not catchment slopes.');
  if (L! > 100000) return bad('length_m above 100 km is not a small catchment; Kirpich applies to small rural catchments');
  if (L! < 10) return bad('length_m below 10 m is not a catchment flow path (Kirpich uses the longest flow path in metres)');
  const outside = S! < 0.03 || S! > 0.1;
  const long = L! > 10000;
  const warn = [outside ? `Kirpich was fitted to slopes of 3–10%; ${r(S! * 100, 1)}% is outside that range.` : '', long ? `A ${r(L! / 1000, 1)} km flow path is longer than the small catchments Kirpich was fitted to.` : ''].filter(Boolean).join(' ');
  return {
    Tc_min: r(0.0195 * Math.pow(L!, 0.77) * Math.pow(S!, -0.385)),
    ...(warn ? { warning: `${warn} Treat the time as indicative.` } : {}),
    method: 'Kirpich (1940), small rural catchments',
  };
}

/**
 * Detention storage by the modified rational method (2026-12-06: was a 501).
 * Inflow: the trapezoidal hydrograph of a storm of duration Td on a catchment
 * with time of concentration Tc ≤ Td: rises over Tc to the rational peak Qi,
 * holds to Td, recedes over Tc, so its volume is Qi·Td. Outflow: rises linearly
 * to the allowed release Qo at Td and falls to zero at Td + Tc, volume
 * Qo·(Td + Tc)/2. Storage = inflow volume − outflow volume:
 *   V = 60·[Qi·Td − Qo·(Td + Tc)/2]   (m³; Q in m³/s, T in minutes).
 * The critical storm is the one giving the largest V, so several durations
 * (each with its own rational peak) can be given.
 */
export function detentionPond(b: Body) {
  const Qo = optN(b, 'allowed_outflow_m3_s');
  const Tc = optN(b, 'tc_min');
  const err = missing({ allowed_outflow_m3_s: Qo, tc_min: Tc });
  if (err) return err;
  if (!(Qo! >= 0 && Qo! <= 200)) return bad('allowed_outflow_m3_s must be between 0 and 200 m³/s (in m³ per second: 1 m³/s = 1,000 L/s)');
  if (!(Tc! >= 1 && Tc! <= 1440)) return bad('tc_min (time of concentration) must be between 1 and 1,440 minutes');
  const list = b.storms === undefined || b.storms === null || b.storms === '' ? undefined : parseArray(b.storms);
  if (b.storms !== undefined && b.storms !== null && b.storms !== '' && !list) return bad('storms must be a list of {duration_min, peak_inflow_m3_s}');
  const raw: Body[] = list && list.length ? list : [{ duration_min: b.duration_min, peak_inflow_m3_s: b.peak_inflow_m3_s }];
  if (raw.length > 50) return bad('storms: at most 50 storm durations');
  const rows: Array<{ duration_min: number; peak_inflow_m3_s: number; inflow_volume_m3: number; outflow_volume_m3: number; storage_m3: number }> = [];
  for (const [i, s] of raw.entries()) {
    const where = list && list.length ? `storms[${i}].` : '';
    const Td = n(s.duration_min), Qi = n(s.peak_inflow_m3_s);
    if (Td === undefined || Qi === undefined) return { error: `Missing or invalid input: ${where}${Td === undefined ? 'duration_min' : 'peak_inflow_m3_s'}`, missing: [Td === undefined ? 'duration_min' : 'peak_inflow_m3_s'] };
    if (!(Qi > 0 && Qi <= 200)) return bad(`${where}peak_inflow_m3_s must be greater than 0 and at most 200 m³/s, far above any catchment the modified rational method suits (in m³ per second: 1 m³/s = 1,000 L/s)`);
    if (!(Td >= Tc! && Td <= 1440)) return bad(`${where}duration_min must be at least tc_min (${Tc} min; the modified rational method needs Td ≥ Tc) and at most 1,440 minutes`);
    const vin = 60 * Qi * Td, vout = 60 * Qo! * (Td + Tc!) / 2;
    rows.push({ duration_min: Td, peak_inflow_m3_s: Qi, inflow_volume_m3: r(vin, 1), outflow_volume_m3: r(vout, 1), storage_m3: r(Math.max(0, vin - vout), 1) });
  }
  const crit = rows.reduce((a, x) => (x.storage_m3 > a.storage_m3 ? x : a));
  const depth = optN(b, 'depth_m');
  if (depth !== undefined && !(depth > 0 && depth <= 10)) return bad('depth_m (usable storage depth) must be greater than 0 and at most 10 m');
  return {
    storage_m3: crit.storage_m3,
    critical_duration_min: crit.duration_min,
    ...(depth !== undefined ? { plan_area_m2_at_depth: r(crit.storage_m3 / depth, 1), depth_m: depth } : {}),
    storms: rows,
    ...(Qo! >= Math.max(...rows.map((x) => x.peak_inflow_m3_s)) ? { note: 'The allowed outflow is not less than the peak inflow: no storage is needed for these storms.' } : {}),
    ...(rows.length === 1 ? { warning: 'One storm duration only: the critical storm is the duration that gives the largest storage. Enter several durations (each with its rational peak from the local IDF curve) in storms.' } : {}),
    assumptions: [
      'Peak inflows from the rational method: Qi = C·i·A/360 with i for each storm duration',
      'Inflow hydrograph trapezoidal (rise and recession over Tc); outflow rising linearly to the allowed release Qo',
      'Applicability limits for this method vary by manual: Iowa SUDAS limits it to sites of 5 acres (about 2 ha) or less; route larger catchments with a hydrograph method',
      'Preliminary sizing only: the outlet and pond must be checked by routing (stage-storage-discharge) before construction, and freeboard and the spillway are separate',
    ],
    method: 'Modified rational method: V = 60·[Qi·Td − Qo·(Td + Tc)/2] (Iowa SUDAS Design Manual §2G-1, Eq. 2G-1.02; times in minutes)',
  };
}

/** Typical runoff coefficients (ASCE Manual 77 / WEF MOP FD-20 ranges). */
export function runoffCoefficients() {
  return {
    items: [
      { surface: 'Asphalt/concrete', C_min: 0.7, C_max: 0.95 },
      { surface: 'Roof', C_min: 0.75, C_max: 0.95 },
      { surface: 'Gravel/macadam', C_min: 0.4, C_max: 0.6 },
      { surface: 'Lawn (sandy, flat)', C_min: 0.05, C_max: 0.1 },
      { surface: 'Lawn (clay, steep)', C_min: 0.25, C_max: 0.35 },
      { surface: 'Forest', C_min: 0.05, C_max: 0.25 },
      { surface: 'Bare soil', C_min: 0.2, C_max: 0.6 },
    ],
    source: 'ASCE Manual 77, Urban Stormwater Management',
  };
}

// ───────────── Added 2026-10-27 (audit: no shear, deflection, footing or EN 1998) ─────────────

/** EN 1992-1-1 §6.2 shear: VRd,c (§6.2.2) and, with links, VRd,s and VRd,max
 *  by the variable strut inclination method (§6.2.3), 1 ≤ cot θ ≤ 2.5. */
export function ec2Shear(b: Body) {
  const bw = pick(b, 'bw_mm', 'b_mm'), d = pick(b, 'd_mm'), fck = pick(b, 'fck_MPa'), Asl = pick(b, 'Asl_mm2', 'As_mm2');
  const err = missing({ bw_mm: bw, d_mm: d, fck_MPa: fck, Asl_mm2: Asl });
  if (err) return err;
  if (!(bw! >= 50 && bw! <= 5000) || !(d! >= 50 && d! <= 5000)) return bad('bw_mm and d_mm must be between 50 and 5,000 mm');
  if (!(fck! >= 12 && fck! <= 50)) return bad('fck_MPa must be between 12 and 50 MPa');
  if (!(Asl! > 0 && Asl! <= 0.08 * bw! * d!)) return bad('Asl_mm2 (anchored tension steel) must be greater than 0 and a realistic area for the section');
  const VEd = optN(b, 'VEd_kN');
  if (VEd !== undefined && !(VEd >= 0 && VEd <= 1e5)) return bad('VEd_kN must be between 0 and 100,000 kN');
  const Asw = optN(b, 'Asw_mm2'), s = optN(b, 's_mm');
  const fywk = opt(b, 'fywk_MPa', 500, (x) => x >= 250 && x <= 600, 'between 250 and 600 MPa');
  // The form keeps its spacing when "blank = no links" is used, so a spacing
  // alone means no links (audit 2026-10-31). Links without a spacing cannot be checked.
  if (Asw !== undefined && s === undefined) return bad('Give s_mm (link spacing) with Asw_mm2 (area of all link legs)');
  if (Asw !== undefined && !(Asw > 0 && s! > 0 && s! <= 1000)) return bad('Asw_mm2 must be > 0 and s_mm between 0 and 1,000 mm');
  const k = Math.min(1 + Math.sqrt(200 / d!), 2);
  const rhoL = Math.min(Asl! / (bw! * d!), 0.02);
  const vRdc = Math.max(0.12 * k * Math.cbrt(100 * rhoL * fck!), 0.035 * Math.pow(k, 1.5) * Math.sqrt(fck!));
  const VRdc = vRdc * bw! * d! / 1000;
  const z = 0.9 * d!;
  const nu1 = 0.6 * (1 - fck! / 250);
  const fcd = fck! / 1.5; // αcc = 1.0 for shear (UK NA)
  const fywd = fywk / 1.15;
  const VRdmax = (cot: number) => (bw! * z * nu1 * fcd) / (cot + 1 / cot) / 1000;
  let cot = 2.5;
  const checks: Array<{ check: string; value: string; pass: boolean }> = [];
  const out: Record<string, unknown> = { V_Rd_c_kN: r(VRdc, 1), size_factor_k: r(k, 3), rho_l: r(rhoL, 4) };
  if (VEd !== undefined) {
    const X = (bw! * z * nu1 * fcd) / (VEd * 1000);
    if (X < 2) {
      checks.push({ check: 'V_Ed ≤ V_Rd,max at θ = 45° (strut crushing)', value: `${VEd} ≤ ${r(VRdmax(1), 1)} kN`, pass: false });
      return { ...out, V_Rd_max_kN: r(VRdmax(1), 1), checks, warning: 'The concrete struts crush even at θ = 45°: enlarge the section or raise fck.', method: 'EN 1992-1-1:2004 §6.2.2 and §6.2.3' };
    }
    cot = Math.min(2.5, (X + Math.sqrt(X * X - 4)) / 2);
    out.cot_theta = r(cot, 3);
    out.V_Rd_max_kN = r(VRdmax(cot), 1);
    out.Asw_over_s_required_mm2_per_mm = VEd > VRdc ? r((VEd * 1000) / (z * fywd * cot), 3) : 0;
    // Without links V_Rd,c is the check; with links it is information only and
    // the verdict is V_Rd,s (2026-10-29 audit: adequate links showed FAIL).
    if (Asw === undefined) checks.push({ check: 'V_Ed ≤ V_Rd,c (no design links)', value: `${VEd} ≤ ${r(VRdc, 1)} kN`, pass: VEd <= VRdc });
    else out.V_Ed_over_V_Rd_c = VEd <= VRdc ? 'V_Ed ≤ V_Rd,c: minimum links suffice' : 'V_Ed > V_Rd,c: design links required (checked below)';
    checks.push({ check: 'V_Ed ≤ V_Rd,max (strut crushing)', value: `${VEd} ≤ ${r(VRdmax(cot), 1)} kN`, pass: VEd <= VRdmax(cot) });
  } else {
    out.V_Rd_max_kN = r(VRdmax(cot), 1);
  }
  const rhoWmin = (0.08 * Math.sqrt(fck!)) / fywk;
  out.Asw_over_s_min_mm2_per_mm = r(rhoWmin * bw!, 3);
  if (Asw !== undefined) {
    // Eq. 6.12: links beyond Asw,max·fywd/(bw·s) = ½ν1·fcd add nothing (the
    // struts govern); Asw 1e9 mm² gave V_Rd,s = 4.9e9 kN (2026-10-29 audit).
    const AswMax = (0.5 * nu1 * fcd * bw! * s!) / fywd;
    if (Asw > 20 * AswMax) return bad(`Asw_mm2 is not a realistic link area for this section (Eq. 6.12 maximum effective area ${Math.round(AswMax)} mm² at s = ${s} mm)`);
    const AswEff = Math.min(Asw, AswMax);
    if (Asw > AswMax) out.warning = `Asw exceeds the Eq. 6.12 maximum effective area (${Math.round(AswMax)} mm²): only that area is counted.`;
    const VRds = (AswEff / s!) * z * fywd * cot / 1000;
    out.V_Rd_s_kN = r(VRds, 1);
    out.V_Rd_kN = r(Math.min(VRds, VRdmax(cot)), 1);
    checks.push({ check: 'Links ≥ minimum ρw,min = 0.08√fck/fyk (§9.2.2)', value: `${r(Asw / s!, 3)} ≥ ${r(rhoWmin * bw!, 3)} mm²/mm`, pass: Asw / s! >= rhoWmin * bw! });
    checks.push({ check: 'Link spacing s ≤ 0.75·d (§9.2.2)', value: `${s} ≤ ${r(0.75 * d!, 0)} mm`, pass: s! <= 0.75 * d! });
    if (VEd !== undefined) checks.push({ check: 'V_Ed ≤ V_Rd,s (links)', value: `${VEd} ≤ ${r(VRds, 1)} kN`, pass: VEd <= VRds });
  }
  return {
    ...out,
    checks,
    // Only the link detailing is checked without a demand (audit 2026-10-31: a
    // blank V_Ed showed a bare PASS).
    ...(VEd === undefined ? { not_checked: ['V_Ed not given, so the shear demand was not checked'] } : {}),
    assumptions: [
      'No axial force (σcp = 0); vertical links; z = 0.9d',
      'CRd,c = 0.18/γc, vmin = 0.035·k^1.5·√fck, αcc = 1.0 for shear, γs = 1.15 (recommended / UK NA)',
      VEd !== undefined ? `cot θ = ${r(cot, 3)}: the flattest strut (≤ 2.5) for which V_Rd,max ≥ V_Ed` : 'No V_Ed given: cot θ = 2.5',
      'Beams need at least the minimum links even where V_Ed ≤ V_Rd,c (§6.2.1(4), §9.2.2)',
    ],
    method: 'EN 1992-1-1:2004 §6.2.2 (members without shear reinforcement) and §6.2.3 (variable strut inclination)',
  };
}

/*
 * RC column section analysis (2026-12-06 audit F3). Rectangular section, steel
 * in two faces (As/2 at d2 from each face in the plane of bending), strain
 * compatibility to EN 1992-1-1:2004 §6.1:
 *  - concrete: parabola-rectangle §3.1.7(1), Eq. 3.17/3.18, n = 2, εc2 = 0.002,
 *    εcu2 = 0.0035 (Table 3.1, fck ≤ 50 MPa); fcd = αcc·fck/γc;
 *  - steel: bilinear with a horizontal top branch §3.2.7(2)b, Es = 200 GPa;
 *  - strain limits §6.1(6), Fig. 6.1: εcu2 at the compression face while the
 *    neutral axis is within the section (pivot B); with the whole section in
 *    compression the strain diagram turns about εc2 at (1 − εc2/εcu2)·h = 3h/7
 *    from the more compressed face (pivot C), which gives εc2 under pure
 *    compression (§6.1(5)).
 * Concrete displaced by bars in compression is deducted. Integrals are exact
 * (closed form), not strip sums.
 */
const COL_EC2 = 0.002, COL_ECU2 = 0.0035, COL_ES = 200000;

/** ∫0^ε σc dε / fcd and ∫0^ε σc·ε dε / fcd for the parabola-rectangle law. */
function colPR(e: number): [number, number] {
  if (!(e > 0)) return [0, 0];
  const ep = Math.min(e, COL_EC2), u = ep / COL_EC2;
  // σc/fcd = 1 − (1 − u)² = 2u − u², with u = ε/εc2.
  let f0 = COL_EC2 * (u * u - (u * u * u) / 3);
  let f1 = COL_EC2 * COL_EC2 * ((2 * u * u * u) / 3 - (u * u * u * u) / 4);
  if (e > COL_EC2) { f0 += e - COL_EC2; f1 += (e * e - COL_EC2 * COL_EC2) / 2; }
  return [f0, f1];
}
function colSigmaC(e: number, fcd: number) {
  if (!(e > 0)) return 0;
  if (e >= COL_EC2) return fcd;
  const u = e / COL_EC2;
  return fcd * (2 * u - u * u);
}
interface ColSection { D: number; W: number; As: number; d2: number; fcd: number; fyd: number }
/** Axial force N (N, compression +) and moment M about mid-depth (N·mm) for a
 *  neutral-axis depth x (mm) measured from the more compressed face. */
function colNM(s: ColSection, x: number): { N: number; M: number } {
  const { D, W, As, d2, fcd, fyd } = s;
  const yC = (1 - COL_EC2 / COL_ECU2) * D;
  const k = x <= D ? COL_ECU2 / x : COL_EC2 / (x - yC); // curvature, strain per mm
  const eps = (y: number) => k * (x - y);
  const yMax = Math.min(x, D);
  const [a0, a1] = colPR(eps(0));
  const [b0, b1] = colPR(eps(yMax));
  const I0 = a0 - b0, I1 = a1 - b1;
  const Fc = (W * fcd * I0) / k;
  const MtopC = ((W * fcd) / k) * (x * I0 - I1 / k); // moment of Fc about the compressed face
  let N = Fc, M = Fc * (D / 2) - MtopC;
  for (const y of [d2, D - d2]) {
    const es = eps(y);
    const ss = Math.max(-fyd, Math.min(fyd, COL_ES * es)) - colSigmaC(es, fcd);
    const F = (As / 2) * ss;
    N += F; M += F * (D / 2 - y);
  }
  return { N, M };
}
/** Pure compression: uniform εc2 (§6.1(5)). */
function colNmax(s: ColSection) {
  return s.fcd * (s.D * s.W - s.As) + Math.min(s.fyd, COL_ES * COL_EC2) * s.As;
}
/** Neutral-axis depth for an axial force (bisection in log x; N rises with x). */
function colXforN(s: ColSection, Nt: number): number {
  let lo = 1e-4 * s.D, hi = 1e7 * s.D;
  for (let it = 0; it < 200; it++) {
    const mid = Math.sqrt(lo * hi);
    if (colNM(s, mid).N < Nt) lo = mid; else hi = mid;
  }
  return Math.sqrt(lo * hi);
}
/** M_Rd (N·mm) at the axial force Nt (N), or 0 when Nt exceeds the pure compression resistance. */
function colMRd(s: ColSection, Nt: number): number {
  if (Nt >= colNmax(s)) return 0;
  return Math.max(0, colNM(s, colXforN(s, Nt)).M);
}
/** N_Rd (N) at a fixed eccentricity e (mm) about mid-depth. */
function colNRdAtE(s: ColSection, e: number): number {
  if (!(e > 0)) return colNmax(s);
  let lo = colXforN(s, 0), hi = 1e7 * s.D; // M − e·N > 0 at lo (N = 0), < 0 at hi
  for (let it = 0; it < 200; it++) {
    const mid = Math.sqrt(lo * hi);
    const { N, M } = colNM(s, mid);
    if (M - e * N > 0) lo = mid; else hi = mid;
  }
  return colNM(s, Math.sqrt(lo * hi)).N;
}

/**
 * RC column, axial force with uniaxial bending, braced (register R-31, then
 * 2026-12-06 audit F3: the concentric N_Rd ignored the minimum eccentricity and
 * overstated a 400 × 400 column by about 13%). EN 1992-1-1:2004:
 *  - imperfection ei = l0/400 for isolated columns in braced systems (§5.2(9));
 *  - minimum eccentricity e0 = max(h/30, 20 mm) (§6.1(4));
 *  - slenderness λ = l0/i, λlim = 20·A·B·C/√n (§5.8.3.1(1)) with B = √(1 + 2ω)
 *    and C = 1.7 − rm from the inputs, A = 1/(1 + 0.2·φef) or 0.7 when φef is not
 *    given (the Note's expressions; the National Annex may set other values);
 *  - slender columns: nominal curvature method §5.8.8 (Eq. 5.31-5.37), c = 10
 *    (8 for a constant first-order moment, §5.8.8.2(4)), M0e by Eq. 5.32;
 *  - design moment max{M02, M0e + M2, M01 + 0.5·M2, e0·N_Ed} (§5.8.8.2, §6.1(4));
 *  - resistance M_Rd at N_Ed by strain compatibility (above);
 *  - each principal plane is checked separately (§5.8.9(2)); where Eq. 5.38a/b
 *    are not met, the biaxial criterion Eq. 5.39 is applied;
 *  - steel limits §9.5.2(2), (3).
 */
export function rcColumn(b: Body) {
  const bw = pick(b, 'b_mm'), h = pick(b, 'h_mm'), As = pick(b, 'As_mm2'), d2 = pick(b, 'd2_mm'), fck = pick(b, 'fck_MPa'), fyk = pick(b, 'fyk_MPa'), N = pick(b, 'NEd_kN'), l0 = pick(b, 'l0_m');
  const M01in = pick(b, 'M01_kNm'), M02in = pick(b, 'M02_kNm');
  const err = missing({ b_mm: bw, h_mm: h, As_mm2: As, d2_mm: d2, fck_MPa: fck, fyk_MPa: fyk, NEd_kN: N, l0_m: l0, M01_kNm: M01in, M02_kNm: M02in });
  if (err) return err;
  if (!(bw! >= 150 && bw! <= 3000 && h! >= 150 && h! <= 3000)) return bad('b_mm and h_mm must be between 150 and 3,000 mm (this tool\'s range for a column section, not an EN 1992-1-1 clause)');
  if (!(fck! >= 12 && fck! <= 50)) return bad('fck_MPa must be between 12 and 50 MPa (the parabola-rectangle constants used are those of Table 3.1 for fck ≤ 50 MPa)');
  if (!(fyk! >= 400 && fyk! <= 600)) return bad('fyk_MPa must be between 400 and 600 MPa');
  if (!(N! > 0 && N! <= 1e5)) return bad('NEd_kN must be a compressive design load greater than 0 and at most 100,000 kN');
  if (!(l0! > 0 && l0! <= 50)) return bad('l0_m (effective length, in metres) must be greater than 0 and at most 50 m');
  if (!(d2! >= 20 && d2! < Math.min(bw!, h!) / 2)) return bad('d2_mm (face of column to the centre of the corner bars) must be at least 20 mm and less than half the smaller side');
  if (!(Math.abs(M01in!) <= 1e5 && Math.abs(M02in!) <= 1e5)) return bad('M01_kNm and M02_kNm must be within ±100,000 kNm');
  if (Math.abs(M01in!) > Math.abs(M02in!)) return bad('M02_kNm must be the end moment of larger magnitude (|M02| ≥ |M01|): swap M01_kNm and M02_kNm');
  const Ac = bw! * h!;
  if (!(As! > 0 && As! < 0.08 * Ac)) return bad('As_mm2 must be greater than 0 and less than 8% of the section (b × h) — check the units (mm²)');
  const l0b = optN(b, 'l0_b_m');
  if (l0b !== undefined && !(l0b > 0 && l0b <= 50)) return bad('l0_b_m (effective length for bending in the b plane, metres) must be greater than 0 and at most 50 m');
  const phiEf = optN(b, 'phi_ef');
  if (phiEf !== undefined && !(phiEf >= 0 && phiEf <= 5)) return bad('phi_ef (effective creep ratio φef, §5.8.4) must be between 0 and 5');

  const fcd = (0.85 * fck!) / 1.5, fyd = fyk! / 1.15;
  const NEd = N! * 1000; // N
  const omega = (As! * fyd) / (Ac * fcd);
  const n = NEd / (Ac * fcd);
  const A = phiEf !== undefined ? 1 / (1 + 0.2 * phiEf) : 0.7;
  const B = Math.sqrt(1 + 2 * omega);

  type Plane = {
    plane: string; depth_mm: number; l0_m: number; i_mm: number; lambda: number; lambda_lim: number; slender: boolean;
    rm: number; ei_mm: number; e0_mm: number; M01_kNm: number; M02_kNm: number; M0e_kNm?: number; e2_mm?: number; M2_kNm?: number; c?: number; Kr?: number; Kphi?: number;
    M_Ed_kNm: number; M_Ed_without_e0_kNm: number; M_Rd_kNm: number; N_Rd_at_design_e_kN: number; governed_by: string;
  };
  // One principal plane: depth D in the plane of bending, applied end moments m1, m2 (kNm, signed).
  const plane = (label: string, D: number, Wd: number, l0m: number, m1: number, m2: number, withImperfection: boolean): Plane | CalcError => {
    const sec: ColSection = { D, W: Wd, As: As!, d2: d2!, fcd, fyd };
    const i = D / Math.sqrt(12);
    const lambda = (l0m * 1000) / i;
    if (lambda > 140) return bad(`The slenderness in the ${label} is λ = ${r(lambda, 1)}: this tool stops at λ = 140 (its own limit, not an EN 1992-1-1 clause). Such a column needs a full second-order analysis (§5.8.6)`);
    const rm = m2 === 0 ? 1 : m1 / m2; // §5.8.3.1(1): rm = 1.0 when moments come only from imperfections
    const C = 1.7 - rm;
    const lambdaLim = (20 * A * B * C) / Math.sqrt(n);
    const slender = lambda > lambdaLim;
    const ei = withImperfection ? (l0m * 1000) / 400 : 0; // mm, §5.2(9)
    const e0 = Math.max(D / 30, 20); // mm, §6.1(4)
    const sgn = m2 < 0 ? -1 : 1;
    const M02 = Math.abs(m2) + (N! * ei) / 1000; // kNm, imperfection added to the larger end moment
    const M01 = m1 * sgn + (N! * ei) / 1000; // negative for double curvature
    const Me0 = (N! * e0) / 1000;
    let MnoE0 = M02, gov = 'M02 (first order with imperfection)';
    const extra: Partial<Plane> = {};
    if (slender) {
      if (phiEf === undefined) return bad(`The column is slender in the ${label} (λ = ${r(lambda, 1)} > λlim = ${r(lambdaLim, 1)}): give phi_ef, the effective creep ratio φef (§5.8.4; it may be 0 only where §5.8.4(4) allows), for the nominal curvature method`);
      const d = D - d2!;
      const r0inv = fyd / COL_ES / (0.45 * d); // 1/r0 = εyd/(0.45·d), Eq. 5.34
      const nu = 1 + omega;
      const Kr = Math.max(0, Math.min(1, (nu - n) / (nu - 0.4))); // Eq. 5.36, nbal = 0.4
      const beta = 0.35 + fck! / 200 - lambda / 150;
      const Kphi = Math.max(1, 1 + beta * phiEf); // Eq. 5.37
      const c = m1 === m2 && m2 !== 0 ? 8 : 10; // §5.8.8.2(4)
      const e2 = (Kr * Kphi * r0inv * (l0m * 1000) ** 2) / c; // mm, Eq. 5.33
      const M2 = (N! * e2) / 1000;
      const M0e = Math.max(0.6 * M02 + 0.4 * M01, 0.4 * M02); // Eq. 5.32
      const cands: Array<[number, string]> = [[M02, 'M02 (end moment)'], [M0e + M2, 'M0e + M2 (mid-height)'], [M01 + 0.5 * M2, 'M01 + M2/2']];
      [MnoE0, gov] = cands.reduce((a, x) => (x[0] > a[0] ? x : a));
      Object.assign(extra, { M0e_kNm: r(M0e, 1), e2_mm: r(e2, 1), M2_kNm: r(M2, 1), c, Kr: r(Kr, 3), Kphi: r(Kphi, 3) });
    }
    const MEd = Math.max(MnoE0, Me0);
    if (Me0 > MnoE0) gov = 'e0·N_Ed (minimum eccentricity, §6.1(4))';
    const MRd = colMRd(sec, NEd) / 1e6;
    const NRdE = colNRdAtE(sec, (MEd * 1e6) / NEd) / 1000;
    return {
      plane: label, depth_mm: D, l0_m: l0m, i_mm: r(i, 1), lambda: r(lambda, 1), lambda_lim: r(lambdaLim, 1), slender, rm: r(rm, 3),
      ei_mm: r(ei, 2), e0_mm: r(e0, 2), M01_kNm: r(M01, 1), M02_kNm: r(M02, 1), ...extra,
      M_Ed_kNm: r(MEd, 1), M_Ed_without_e0_kNm: r(MnoE0, 1), M_Rd_kNm: r(MRd, 1), N_Rd_at_design_e_kN: r(NRdE, 1), governed_by: gov,
    };
  };

  const l0bm = l0b ?? l0!;
  // Imperfections act in one direction at a time (§5.8.9(2)); each uniaxial
  // check takes them in its own plane, which covers both placements.
  const pH = plane('h plane (applied moments)', h!, bw!, l0!, M01in!, M02in!, true);
  if (isCalcError(pH)) return pH;
  const pB = plane('b plane (no applied moment)', bw!, h!, l0bm, 0, 0, true);
  if (isCalcError(pB)) return pB;

  const secH: ColSection = { D: h!, W: bw!, As: As!, d2: d2!, fcd, fyd };
  const NRdMax = colNmax(secH) / 1000;

  // Biaxial (§5.8.9). Eccentricities without the minimum e0, which is checked
  // about each axis separately; imperfection in the more unfavourable plane.
  const pHnoImp = plane('h plane', h!, bw!, l0!, M01in!, M02in!, false);
  const pBnoImp = plane('b plane', bw!, h!, l0bm, 0, 0, false);
  if (isCalcError(pHnoImp)) return pHnoImp;
  if (isCalcError(pBnoImp)) return pBnoImp;
  const NRdAxial = (Ac * fcd + As! * fyd) / 1000; // §5.8.9(4)
  const ratio = N! / NRdAxial;
  const aExp = ratio <= 0.1 ? 1 : ratio <= 0.7 ? 1 + ((ratio - 0.1) / 0.6) * 0.5 : ratio <= 1 ? 1.5 + ((ratio - 0.7) / 0.3) * 0.5 : 2;
  const placements = [
    { imperfection: 'h plane', MH: pH.M_Ed_without_e0_kNm, MB: pBnoImp.M_Ed_without_e0_kNm },
    { imperfection: 'b plane', MH: pHnoImp.M_Ed_without_e0_kNm, MB: pB.M_Ed_without_e0_kNm },
  ].map((p) => {
    const eH = p.MH / N! / h!, eB = p.MB / N! / bw!; // relative eccentricities (m/mm, ratio only)
    const lamOk = pH.lambda / pB.lambda <= 2 && pB.lambda / pH.lambda <= 2; // Eq. 5.38a
    const eccOk = eH <= 0.2 * eB || eB <= 0.2 * eH; // Eq. 5.38b
    const separateOk = lamOk && eccOk;
    const util = pH.M_Rd_kNm > 0 && pB.M_Rd_kNm > 0 ? (p.MH / pH.M_Rd_kNm) ** aExp + (p.MB / pB.M_Rd_kNm) ** aExp : Infinity;
    return { ...p, separateOk, util };
  });
  const needBiaxial = placements.some((p) => !p.separateOk);
  const worst = placements.reduce((a, p) => (p.util > a.util ? p : a));

  const AsMin = Math.max((0.1 * NEd) / fyd, 0.002 * Ac), AsMax = 0.04 * Ac;
  const capOK = N! < NRdMax;
  const checks = [
    { check: 'Bending in the h plane: M_Ed ≤ M_Rd at N_Ed (§6.1, §5.8)', value: capOK ? `${pH.M_Ed_kNm} ≤ ${pH.M_Rd_kNm} kNm` : `N_Ed ${N} kN ≥ N_Rd,max ${r(NRdMax, 1)} kN`, pass: capOK && pH.M_Ed_kNm <= pH.M_Rd_kNm },
    { check: 'Bending in the b plane: M_Ed ≤ M_Rd at N_Ed (§6.1, §5.8)', value: capOK ? `${pB.M_Ed_kNm} ≤ ${pB.M_Rd_kNm} kNm` : `N_Ed ${N} kN ≥ N_Rd,max ${r(NRdMax, 1)} kN`, pass: capOK && pB.M_Ed_kNm <= pB.M_Rd_kNm },
    ...(needBiaxial ? [{ check: `Biaxial bending, §5.8.9(4) Eq. 5.39 (a = ${r(aExp, 3)}; imperfection in the ${worst.imperfection})`, value: Number.isFinite(worst.util) ? `${r(worst.util, 3)} ≤ 1.0` : 'no bending resistance at N_Ed', pass: Number.isFinite(worst.util) && worst.util <= 1 }] : []),
    { check: 'As ≥ As,min (§9.5.2(2))', value: `${As} ≥ ${Math.ceil(AsMin)} mm²`, pass: As! >= AsMin },
    { check: 'As ≤ As,max = 0.04·Ac (§9.5.2(3), outside laps)', value: `${As} ≤ ${Math.floor(AsMax)} mm²`, pass: As! <= AsMax },
  ];
  const governing = pH.M_Rd_kNm > 0 && pB.M_Rd_kNm > 0 && pB.M_Ed_kNm / pB.M_Rd_kNm > pH.M_Ed_kNm / pH.M_Rd_kNm ? pB : pH;
  return {
    N_Rd_at_design_e_kN: governing.N_Rd_at_design_e_kN,
    M_Ed_kNm: governing.M_Ed_kNm,
    M_Rd_kNm: governing.M_Rd_kNm,
    // Near pure compression the interaction curve is flat, so M_Ed/M_Rd alone
    // understates how close N_Ed is to failure: report the larger ratio.
    utilisation: governing.M_Rd_kNm > 0 && capOK ? r(Math.max(governing.M_Ed_kNm / governing.M_Rd_kNm, N! / governing.N_Rd_at_design_e_kN), 3) : 'no bending resistance at N_Ed',
    utilisation_basis: 'the larger of M_Ed/M_Rd at N_Ed and N_Ed/N_Rd at the design eccentricity M_Ed/N_Ed',
    N_Rd_max_kN: r(NRdMax, 1),
    fcd_MPa: r(fcd), fyd_MPa: r(fyd, 1), n: r(n, 3), omega: r(omega, 3),
    As_min_mm2: Math.ceil(AsMin), As_max_mm2: Math.floor(AsMax),
    governing_plane: governing.plane,
    planes: [pH, pB],
    biaxial: needBiaxial
      ? { required: true, exponent_a: r(aExp, 3), N_Rd_axial_kN: r(NRdAxial, 1), criterion: Number.isFinite(worst.util) ? r(worst.util, 3) : null, imperfection_in: worst.imperfection }
      : { required: false, reason: 'Eq. 5.38a and 5.38b are met: separate checks in each plane suffice (§5.8.9(3))' },
    checks,
    scope_excludes: ['bar diameter, spacing and links (§9.5.2, §9.5.3)', 'unbraced (sway) columns and frames needing a global second-order analysis', 'cover for durability and fire'],
    assumptions: [
      'Braced, isolated column of rectangular section; As split equally between the two faces in each plane (4 corner bars or bars along two faces). Bars spread along all four sides give a somewhat different resistance: use a full section analysis for those.',
      `fcd = αcc·fck/γc with αcc = 0.85 (UK National Annex value; the EN recommended value is 1.0; check the Kenya National Annex), γc = 1.5, γs = 1.15`,
      `Imperfection ei = l0/400 (§5.2(9)); minimum eccentricity e0 = max(h/30, 20 mm) applied about each axis separately, not in the biaxial check`,
      `λlim: A = ${phiEf !== undefined ? `1/(1 + 0.2·${phiEf}) = ${r(A, 3)}` : '0.7 (φef not given)'}, B = √(1 + 2ω) = ${r(B, 3)}, C = 1.7 − rm`,
      l0b === undefined ? `Effective length for bending in the b plane taken equal to l0 = ${l0} m (give l0_b_m if it differs)` : `Effective length in the b plane l0_b = ${l0b} m`,
      'End moments M01, M02 are first-order design moments in the h plane, with signs: same sign = single curvature, opposite signs = double curvature. No applied moment in the b plane.',
    ],
    method: 'EN 1992-1-1:2004 §3.1.7, §5.2(9), §5.8.3.1, §5.8.8 (nominal curvature), §5.8.9, §6.1 (strain compatibility), §9.5.2',
  };
}

/** EN 1992-1-1 §7.4.2 span/effective-depth check, Eq. 7.16 with the
 *  §7.4.2(2) modifications (steel stress, long spans, flanged sections). */
const DEFL_K: Record<string, number> = { simply_supported: 1.0, end_span: 1.3, interior_span: 1.5, flat_slab: 1.2, cantilever: 0.4 };
export function ec2Deflection(b: Body) {
  const span = pick(b, 'span_m'), d = pick(b, 'd_mm'), bw = pick(b, 'b_mm'), AsReq = pick(b, 'As_req_mm2'), fck = pick(b, 'fck_MPa');
  const err = missing({ span_m: span, d_mm: d, b_mm: bw, As_req_mm2: AsReq, fck_MPa: fck });
  if (err) return err;
  const system = String(b.system ?? '');
  const K = DEFL_K[system];
  if (K === undefined) return { error: `Missing or invalid input: system (${Object.keys(DEFL_K).join(', ')})`, missing: ['system'] };
  if (!(span! > 0 && span! <= 30)) return bad('span_m must be between 0 and 30 m');
  if (!(d! >= 50 && d! <= 3000) || !(bw! >= 50 && bw! <= 10000)) return bad('d_mm must be between 50 and 3,000 mm and b_mm between 50 and 10,000 mm (1,000 for a slab per metre)');
  if (!(fck! >= 12 && fck! <= 50)) return bad('fck_MPa must be between 12 and 50 MPa');
  if (!(AsReq! > 0)) return bad('As_req_mm2 (tension steel required at mid-span) must be > 0');
  const AsProv = optN(b, 'As_prov_mm2') ?? AsReq!;
  const Asc = optN(b, 'Asc_mm2') ?? 0;
  const fyk = opt(b, 'fyk_MPa', 500, (x) => x >= 400 && x <= 600, 'between 400 and 600 MPa');
  const flange = optN(b, 'beff_over_bw') ?? 1;
  if (AsProv < AsReq!) return bad('As_prov_mm2 must be at least As_req_mm2');
  if (Asc < 0 || flange < 1) return bad('Asc_mm2 must be 0 or more and beff_over_bw at least 1');
  // §9.2.1.1(3): steel outside laps is at most 4% of the section (2026-10-29
  // audit: As,req 1e9 mm² gave ρ = 740,741%).
  if (AsProv / (bw! * d!) > 0.04 || Asc / (bw! * d!) > 0.04) return bad('As_req_mm2, As_prov_mm2 and Asc_mm2 must each be at most 4% of b·d (EN 1992-1-1 §9.2.1.1(3))');
  // Eq. 7.16b divides by (ρ − ρ′): with compression steel at or above the
  // tension steel the limit is undefined (it read "13.3 ≤ Infinity", PASS).
  if (Asc >= AsReq!) return bad('Asc_mm2 (compression steel) must be less than As_req_mm2: Eq. 7.16b is not defined when ρ′ ≥ ρ. Check this member by a calculated deflection (§7.4.3).');
  const rho0 = Math.sqrt(fck!) / 1000;
  // ρ is at least the §9.2.1.1 minimum (2026-10-29 audit: As,req 50 mm² gave
  // an allowed l/d of 1867).
  const rhoMin = Math.max(0.26 * (0.3 * Math.pow(fck!, 2 / 3)) / fyk, 0.0013);
  const rhoRaw = AsReq! / (bw! * d!);
  const rho = Math.max(rhoRaw, rhoMin);
  const rhoC = Asc / (bw! * d!);
  const sf = Math.sqrt(fck!);
  // Eq. 7.16b divides by (ρ − ρ′): as ρ′ approaches ρ the limit grows without
  // bound (2026-10-30 re-audit: Asc 1199 on As,req 1200 gave l/d 7471, PASS).
  // Below ρ − ρ′ = ρ0 the equation is outside its range.
  if (rho > rho0 && rho - rhoC < rho0) return bad(`Compression steel too close to the tension steel for Eq. 7.16b (ρ − ρ′ = ${r((rho - rhoC) * 100, 3)}% is below ρ0 = ${r(rho0 * 100, 3)}%): check this member by a calculated deflection (§7.4.3)`);
  const basic = rho <= rho0
    ? K * (11 + 1.5 * sf * rho0 / rho + 3.2 * sf * Math.pow(rho0 / rho - 1, 1.5))
    : K * (11 + 1.5 * sf * rho0 / (rho - rhoC) + (sf / 12) * Math.sqrt(rhoC / rho0));
  const steel = Math.min(500 / (fyk * AsReq! / AsProv), 1.5);
  const longSpan = system === 'flat_slab' ? (span! > 8.5 ? 8.5 / span! : 1) : system !== 'cantilever' && span! > 7 ? 7 / span! : 1;
  const flanged = flange > 3 ? 0.8 : 1;
  const allowed = basic * steel * longSpan * flanged;
  const actual = (span! * 1000) / d!;
  if (!Number.isFinite(allowed) || allowed <= 0) return bad('The span/depth limit could not be evaluated for these inputs; check this member by a calculated deflection (§7.4.3).');
  return {
    l_over_d_allowed: r(allowed, 1),
    l_over_d_actual: r(actual, 1),
    basic_l_over_d: r(basic, 1),
    factors: { structural_system_K: K, steel_stress: r(steel, 3), long_span: r(longSpan, 3), flanged },
    ...(rhoRaw < rhoMin || rho < 0.003 ? { warning: [
      rhoRaw < rhoMin ? `As,req is below As,min (${Math.ceil(rhoMin * bw! * d!)} mm²): the minimum steel ratio was used.` : '',
      rho < 0.003 ? 'At steel ratios below 0.3% Eq. 7.16 gives very large span/depth limits: for a lightly reinforced member check a calculated deflection (§7.4.3).' : '',
    ].filter(Boolean).join(' ') } : {}),
    rho_pct: r(rho * 100, 3), rho0_pct: r(rho0 * 100, 3),
    // Eq. 7.16a grows without bound at low ρ: a 6.5 m slab with d = 90 passed at
    // l/d 72 (audit 2026-10-31). Common UK practice caps the limit at 40·K.
    checks: [
      { check: 'Span/d ≤ allowed (§7.4.2)', value: `${r(actual, 1)} ≤ ${r(allowed, 1)}`, pass: actual <= allowed },
      { check: 'Span/d ≤ 40·K (practical cap for lightly reinforced members)', value: `${r(actual, 1)} ≤ ${r(40 * K, 1)}`, pass: actual <= 40 * K },
    ],
    assumptions: [
      'Eq. 7.16 with σs from Eq. 7.17 (310/σs = 500/(fyk·As,req/As,prov)), capped at 1.5 (UK NA)',
      'Span over 7 m (8.5 m for flat slabs) × 7/leff; flanged with beff/bw > 3 × 0.8',
      'A span/depth check, not a calculated deflection: brittle finishes or long-term creep may need §7.4.3',
    ],
    method: 'EN 1992-1-1:2004 §7.4.2 limiting span/depth ratio',
  };
}

/** Square pad footing under a square column: plan size from the allowable
 *  bearing pressure (serviceability loads), then EN 1992-1-1 bending at the
 *  column face, one-way shear at d and punching at 2d (§6.4) under ULS. */
export function padFooting(b: Body) {
  const Ns = pick(b, 'N_sls_kN'), q = pick(b, 'q_allow_kPa'), c = pick(b, 'column_mm'), h = pick(b, 'h_mm'), fck = pick(b, 'fck_MPa');
  const err = missing({ N_sls_kN: Ns, q_allow_kPa: q, column_mm: c, h_mm: h, fck_MPa: fck });
  if (err) return err;
  if (!(Ns! > 0 && Ns! <= 50000)) return bad('N_sls_kN must be between 0 and 50,000 kN');
  if (!(q! >= 50 && q! <= 1000)) return bad('q_allow_kPa must be between 50 and 1,000 kPa (allowable gross bearing pressure from the site investigation)');
  if (!(c! >= 150 && c! <= 2000) || !(h! >= 200 && h! <= 3000)) return bad('column_mm must be between 150 and 2,000 mm and h_mm between 200 and 3,000 mm');
  if (!(fck! >= 20 && fck! <= 50)) return bad('fck_MPa must be between 20 and 50 MPa (C20/25 is the usual minimum for foundations)');
  const Nu = optN(b, 'N_uls_kN');
  if (Nu !== undefined && !(Nu >= Ns! && Nu <= 2 * Ns!)) return bad('N_uls_kN is the factored load: between N_sls_kN and 2 × N_sls_kN');
  const cover = opt(b, 'cover_mm', 50, (x) => x >= 40 && x <= 100, 'between 40 and 100 mm');
  const bar = opt(b, 'bar_mm', 16, (x) => [10, 12, 16, 20, 25, 32].includes(x), '10, 12, 16, 20, 25 or 32');
  const fyk = opt(b, 'fyk_MPa', 500, (x) => x >= 400 && x <= 600, 'between 400 and 600 MPa');
  const backfill = opt(b, 'backfill_kPa', 0, (x) => x >= 0 && x <= 200, 'between 0 and 200 kPa');
  const d = h! - cover - bar; // mean of the two layers
  const selfW = 24 * (h! / 1000);
  const net = q! - selfW - backfill;
  if (!(net > 0)) return bad('The footing and backfill weight use all of q_allow_kPa: check the inputs');
  const B = Math.max(Math.ceil(Math.sqrt(Ns! / net) / 0.05) * 0.05, (c! / 1000) + 0.3);
  if (h! / 1000 > B) return bad(`h_mm = ${h} is deeper than the ${r(B, 2)} m footing is wide: check h_mm and the loads`);
  const pSls = Ns! / (B * B) + selfW + backfill;
  // B is sized FROM the bearing pressure, so that comparison cannot fail and is
  // reported as the sizing basis, not as a check (2026-10-29 audit: "PASS: all
  // 1 checks pass" with nothing structural checked).
  const out: Record<string, unknown> = { B_m: r(B, 2), plan_area_m2: r(B * B, 2), bearing_pressure_sls_kPa: r(pSls, 1), sizing_basis: `B chosen so the SLS bearing pressure ${r(pSls, 1)} kPa ≤ q_allow ${q} kPa`, d_mm: d };
  const checks: Array<{ check: string; value: string; pass: boolean }> = [];
  const assumptions = [
    'Square footing, central axial load, no moment; q_allow is the gross allowable pressure from the site investigation',
    `Footing self-weight 24 kN/m³ × h${backfill ? ` and backfill ${backfill} kPa` : ''} included in the SLS bearing check`,
    `d = h − cover − one bar diameter = ${d} mm (mean of the two layers)`,
  ];
  if (Nu !== undefined) {
    const cM = c! / 1000, dM = d / 1000;
    const pu = Nu / (B * B); // net upward pressure (self-weight causes no bending)
    const l = (B - cM) / 2;
    const m = pu * l * l / 2; // kNm per metre width
    const fctm = 0.3 * Math.pow(fck!, 2 / 3);
    const AsMin = Math.max((0.26 * fctm / fyk) * 1000 * d, 0.0013 * 1000 * d);
    const Kf = (m * 1e6) / (1000 * d * d * fck!);
    let AsReq: number | null = null;
    if (Kf <= 0.167) {
      const zz = Math.min(d * (0.5 + Math.sqrt(0.25 - Kf / 1.134)), 0.95 * d);
      AsReq = Math.max((m * 1e6) / ((fyk / 1.15) * zz), AsMin);
    }
    const AsGiven = optN(b, 'As_prov_mm2_per_m');
    // 2026-10-29 audit: −5 mm²/m was accepted and fed ρl into the shear check.
    if (AsGiven !== undefined && !(AsGiven > 0 && AsGiven <= 0.04 * 1000 * d)) return bad(`As_prov_mm2_per_m must be greater than 0 and at most 4% of the section (${Math.round(0.04 * 1000 * d)} mm²/m)`);
    const AsProv = AsGiven ?? AsReq ?? AsMin;
    const rho = Math.min(AsProv / (1000 * d), 0.02);
    const k = Math.min(1 + Math.sqrt(200 / d), 2);
    const vRdc = Math.max(0.12 * k * Math.cbrt(100 * rho * fck!), 0.035 * Math.pow(k, 1.5) * Math.sqrt(fck!));
    // One-way shear at d from the column face, per metre width.
    const vOne = l > dM ? (pu * (l - dM) * 1000) / (1000 * d) : 0; // MPa
    // Punching, EN 1992-1-1 §6.4.4(2) for footings: every perimeter a from the
    // column face out to 2d, with vRd = vRd,c·2d/a and the soil pressure inside
    // the perimeter deducted; perimeters beyond the footing edge are skipped
    // (2026-10-29 audit: only 2d was checked, up to 6% unconservative).
    let worst = { ratio: 0, a: 2 * d, vEd: 0, vRd: vRdc };
    for (let i = 1; i <= 40; i++) {
      const a = (2 * d * i) / 40; // mm
      if (c! + 2 * a > B * 1000) break;
      const aM = a / 1000;
      const u = 4 * c! + 2 * Math.PI * a;
      const area = cM * cM + 4 * cM * aM + Math.PI * aM * aM;
      const vEdA = (Math.max(0, Nu - pu * area) * 1000) / (u * d);
      const vRdA = vRdc * (2 * d) / a;
      if (vEdA / vRdA > worst.ratio) worst = { ratio: vEdA / vRdA, a, vEd: vEdA, vRd: vRdA };
    }
    const punchingChecked = worst.ratio > 0;
    const vPunch = worst.vEd;
    const u0 = 4 * c!;
    const vFace = (Nu * 1000) / (u0 * d);
    // EN 1992-1-1 §6.4.5(3) recommended 0.4·ν·fcd (the UK NA allows 0.5): the
    // conservative recommended value is used.
    const vRdMax = 0.4 * 0.6 * (1 - fck! / 250) * (fck! / 1.5);
    Object.assign(out, {
      M_Ed_kNm_per_m: r(m, 1),
      As_required_mm2_per_m: AsReq === null ? null : Math.ceil(AsReq),
      As_min_mm2_per_m: Math.ceil(AsMin),
      v_Rd_c_MPa: r(vRdc, 3),
      v_Ed_one_way_MPa: r(vOne, 3),
      ...(punchingChecked ? { v_Ed_punching_MPa: r(vPunch, 3), v_Rd_punching_MPa: r(worst.vRd, 3), punching_perimeter_a_mm: Math.round(worst.a) } : {}),
      v_Ed_column_face_MPa: r(vFace, 3),
      v_Rd_max_MPa: r(vRdMax, 3),
    });
    if (Kf > 0.167) checks.push({ check: "K ≤ K' = 0.167 (no compression steel): deepen the footing", value: r(Kf, 3).toString(), pass: false });
    checks.push({ check: 'One-way shear at d: v_Ed ≤ v_Rd,c', value: `${r(vOne, 3)} ≤ ${r(vRdc, 3)} MPa`, pass: vOne <= vRdc });
    if (punchingChecked) checks.push({ check: `Punching, worst perimeter a = ${Math.round(worst.a)} mm: v_Ed ≤ v_Rd,c·2d/a (§6.4.4(2))`, value: `${r(vPunch, 3)} ≤ ${r(worst.vRd, 3)} MPa`, pass: vPunch <= worst.vRd });
    checks.push({ check: 'Column face: v_Ed ≤ v_Rd,max = 0.4·ν·fcd (§6.4.5, recommended value)', value: `${r(vFace, 3)} ≤ ${r(vRdMax, 3)} MPa`, pass: vFace <= vRdMax });
    if (AsGiven !== undefined && AsReq !== null) checks.push({ check: 'As,prov ≥ As,req (bending at the column face)', value: `${AsGiven} ≥ ${Math.ceil(AsReq)} mm²/m`, pass: AsGiven >= AsReq });
    assumptions.push(punchingChecked ? 'ULS: net upward pressure N_uls/B²; punching scanned over perimeters 0 < a ≤ 2d inside the footing (β = 1, central load)' : 'ULS: net upward pressure N_uls/B²; every punching perimeter lies outside this footing, so punching does not govern (column-face check below)');
    assumptions.push(AsGiven === undefined ? 'ρl for shear taken from the required steel (give As_prov_mm2_per_m for the bars you will use)' : 'ρl for shear from the steel provided');
  } else {
    assumptions.push('Give N_uls_kN (factored load) for the bending, shear and punching checks');
    return {
      ...out, checks, assumptions,
      overall: 'SIZED ONLY: plan size from the allowable bearing pressure; bending, shear and punching NOT checked (give N_uls_kN)',
      all_checks_pass: false,
      not_checked: ['bending at the column face', 'one-way shear', 'punching', 'column-face crushing'],
      method: 'Plan size from allowable bearing',
    };
  }
  return { ...out, checks, assumptions, method: 'Plan size from allowable bearing; EN 1992-1-1:2004 §6.1, §6.2.2 and §6.4 (punching)' };
}

/** EN 1998-1 §4.3.3.2 lateral force method with the §3.2.2.5 design spectrum
 *  (recommended Type 1 / Type 2 values). Fb = Sd(T1)·m·λ. */
const EC8_GROUND: Record<string, Record<string, [number, number, number, number]>> = {
  // [S, TB, TC, TD]
  '1': { A: [1.0, 0.15, 0.4, 2.0], B: [1.2, 0.15, 0.5, 2.0], C: [1.15, 0.2, 0.6, 2.0], D: [1.35, 0.2, 0.8, 2.0], E: [1.4, 0.15, 0.5, 2.0] },
  '2': { A: [1.0, 0.05, 0.25, 1.2], B: [1.35, 0.05, 0.25, 1.2], C: [1.5, 0.1, 0.25, 1.2], D: [1.8, 0.1, 0.3, 1.2], E: [1.6, 0.05, 0.25, 1.2] },
};
const EC8_GAMMA_I: Record<string, number> = { I: 0.8, II: 1.0, III: 1.2, IV: 1.4 };
const EC8_CT: Record<string, number> = { steel_moment_frame: 0.085, concrete_moment_frame: 0.075, eccentric_braced_steel: 0.075, other: 0.05 };
export function seismicEc8(b: Body) {
  const agR = pick(b, 'agR_g'), qf = pick(b, 'q'), W = pick(b, 'W_kN');
  const err = missing({ agR_g: agR, q: qf, W_kN: W });
  if (err) return err;
  if (!(agR! > 0 && agR! <= 0.6)) return bad('agR_g (reference peak ground acceleration on rock, in g) must be between 0 and 0.6');
  if (!(qf! >= 1 && qf! <= 8)) return bad('q (behaviour factor) must be between 1 and 8 (1.5 for low-dissipative DCL structures)');
  if (!(W! > 0 && W! <= 1e7)) return bad('W_kN (seismic weight, G + ψE·Q) must be between 0 and 10,000,000 kN');
  const gt = String(b.ground_type ?? '').toUpperCase();
  const st = String(b.spectrum_type ?? '1');
  if (!EC8_GROUND[st]) return { error: 'Invalid input: spectrum_type must be 1 or 2', missing: ['spectrum_type'] };
  const g = EC8_GROUND[st][gt];
  if (!g) return { error: 'Missing or invalid input: ground_type (A, B, C, D or E)', missing: ['ground_type'] };
  const ic = String(b.importance_class ?? 'II').toUpperCase();
  const gI = EC8_GAMMA_I[ic];
  if (gI === undefined) return { error: 'Invalid input: importance_class must be I, II, III or IV', missing: ['importance_class'] };
  const struct = String(b.structure_type ?? 'other');
  const Ct = EC8_CT[struct];
  if (Ct === undefined) return { error: `Invalid input: structure_type (${Object.keys(EC8_CT).join(', ')})`, missing: ['structure_type'] };
  const storeysGiven = optN(b, 'storeys');
  if (storeysGiven !== undefined && !(Number.isInteger(storeysGiven) && storeysGiven >= 1 && storeysGiven <= 100)) return bad('storeys must be a whole number from 1 to 100');
  const H = optN(b, 'height_m');
  const Tgiven = optN(b, 'T1_s');
  if (H !== undefined && !(H > 0 && H <= 300)) return bad('height_m must be between 0 and 300 m');
  if (Tgiven !== undefined && !(Tgiven > 0 && Tgiven <= 10)) return bad('T1_s must be between 0 and 10 s');
  const [S, TB, TC, TD] = g;
  const ag = gI * agR!;
  // Defaults are stated, never silent (2026-10-29 audit).
  const assumptions: string[] = [
    ...(b.spectrum_type == null ? ['spectrum_type not given: Type 1 used (recommended where the surface-wave magnitude Ms > 5.5)'] : []),
    ...(b.importance_class == null ? ['importance_class not given: class II (ordinary buildings) used'] : []),
    ...(b.structure_type == null ? [`structure_type not given: "other" used (Ct = ${Ct})`] : []),
  ];
  let T: number;
  if (Tgiven !== undefined) { T = Tgiven; assumptions.push('T1 given by the user'); }
  else {
    if (H === undefined) return { error: 'Missing or invalid input: height_m (or T1_s)', missing: ['height_m'] };
    if (H > 40) return bad('T1 = Ct·H^0.75 (Eq. 4.6) applies to buildings up to 40 m: give T1_s from an analysis');
    T = Ct * Math.pow(H, 0.75);
    assumptions.push(`T1 = Ct·H^0.75 = ${Ct}·${H}^0.75 (Eq. 4.6)`);
  }
  const beta = 0.2;
  const Sd = T <= TB ? ag * S * (2 / 3 + (T / TB) * (2.5 / qf! - 2 / 3))
    : T <= TC ? ag * S * 2.5 / qf!
    : T <= TD ? Math.max(ag * S * 2.5 / qf! * (TC / T), beta * ag)
    : Math.max(ag * S * 2.5 / qf! * (TC * TD) / (T * T), beta * ag);
  // λ = 0.85 only when T1 ≤ 2·TC and there are more than two storeys; without
  // a storey count the safe value 1.0 is used (2026-10-29 audit).
  const lambda = storeysGiven !== undefined && T <= 2 * TC && storeysGiven > 2 ? 0.85 : 1.0;
  assumptions.push(storeysGiven === undefined
    ? 'λ = 1.0: storeys not given (λ = 0.85 applies only to buildings of more than two storeys with T1 ≤ 2·TC)'
    : `λ = ${lambda} (${storeysGiven} storeys, T1 ${T <= 2 * TC ? '≤' : '>'} 2·TC = ${r(2 * TC, 2)} s; §4.3.3.2.2)`);
  const Fb = Sd * W! * lambda;
  const limit = Math.min(4 * TC, 2.0);
  // §4.3.3.2.1(2): the method applies only with T1 ≤ min(4·TC, 2 s). Beyond
  // that no base shear is given (2026-10-29 audit: F_b was returned with only
  // a warning).
  const permitted = T <= limit;
  return {
    T1_s: r(T, 3),
    Sd_g: r(Sd, 4),
    lambda,
    method_permitted: permitted,
    // A base shear is a design load, not a pass of the building (2026-10-30
    // re-audit: a green "PASS" banner on a load result could be misread).
    ...(permitted ? { F_b_kN: r(Fb, 1), overall: `LOAD RESULT: base shear F_b = ${r(Fb, 1)} kN for design. The lateral force method applies (T1 ≤ ${r(limit, 2)} s); this is not a check that the building passes.`, all_checks_pass: true } : {
      overall: `NOT PERMITTED: T1 = ${r(T, 2)} s exceeds min(4·TC, 2 s) = ${r(limit, 2)} s; the lateral force method does not apply (§4.3.3.2.1). Use modal response spectrum analysis.`,
      all_checks_pass: false,
    }),
    ag_g: r(ag, 3),
    spectrum: { type: Number(st), ground_type: gt, S, TB_s: TB, TC_s: TC, TD_s: TD },
    checks: [{ check: 'Lateral force method applicable: T1 ≤ min(4·TC, 2 s) (§4.3.3.2.1)', value: `${r(T, 3)} ≤ ${r(limit, 2)} s`, pass: permitted }],
    assumptions: [
      ...assumptions,
      `γI = ${gI} (importance class ${ic}); ag = γI·agR = ${r(ag, 3)} g`,
      'Recommended spectrum values (EN 1998-1 Tables 3.2/3.3) and β = 0.2: a National Annex may differ. agR comes from the national seismic hazard map',
      'Regular in elevation assumed; force distribution over the height (§4.3.3.2.3) and torsion (§4.3.3.2.4) not computed',
    ],
    method: 'EN 1998-1:2004 §4.3.3.2 lateral force method, §3.2.2.5 design spectrum',
  };
}

/**
 * Earned value indicators (2026-12-06: /api/qs/evm was a 501). The standard
 * definitions (PMI, Practice Standard for Earned Value Management):
 *   CV = EV − AC, SV = EV − PV, CPI = EV/AC, SPI = EV/PV,
 *   EAC = BAC/CPI (the current cost performance continues), ETC = EAC − AC,
 *   VAC = BAC − EAC, TCPI = (BAC − EV)/(BAC − AC) (to finish on BAC).
 */
export function earnedValue(b: Body) {
  const BAC = optN(b, 'BAC'), PV = optN(b, 'PV'), EV = optN(b, 'EV'), AC = optN(b, 'AC');
  const err = missing({ BAC, PV, EV, AC });
  if (err) return err;
  const lim = 1e13;
  if (!(BAC! > 0 && BAC! <= lim)) return { error: 'Invalid input: BAC (budget at completion) must be greater than 0', missing: ['BAC'] };
  if (!(PV! >= 0 && PV! <= BAC!)) return { error: 'Invalid input: PV (planned value to date) must be between 0 and BAC', missing: ['PV'] };
  if (!(EV! >= 0 && EV! <= BAC!)) return { error: 'Invalid input: EV (earned value to date) must be between 0 and BAC', missing: ['EV'] };
  if (!(AC! >= 0 && AC! <= lim)) return { error: 'Invalid input: AC (actual cost to date) must be 0 or more', missing: ['AC'] };
  const notes: string[] = [];
  const CPI = AC! > 0 ? EV! / AC! : null;
  const SPI = PV! > 0 ? EV! / PV! : null;
  if (CPI === null) notes.push('AC is 0: CPI, EAC, ETC and VAC are not defined yet.');
  if (SPI === null) notes.push('PV is 0: SPI is not defined yet.');
  if (CPI === 0) notes.push('EV is 0: CPI is 0, so EAC = BAC/CPI is not defined.');
  const EAC = CPI ? BAC! / CPI : null;
  const TCPI = BAC! - AC! > 0 ? (BAC! - EV!) / (BAC! - AC!) : null;
  if (TCPI === null) notes.push('AC has reached BAC: the budget cannot be met (TCPI not defined).');
  return {
    CV: r(EV! - AC!), SV: r(EV! - PV!),
    CPI: CPI === null ? null : r(CPI, 3), SPI: SPI === null ? null : r(SPI, 3),
    EAC: EAC === null ? null : r(EAC), ETC: EAC === null ? null : r(EAC - AC!), VAC: EAC === null ? null : r(BAC! - EAC),
    TCPI: TCPI === null ? null : r(TCPI, 3),
    percent_complete: r((EV! / BAC!) * 100, 1),
    ...(notes.length ? { note: notes.join(' ') } : {}),
    assumptions: ['EAC = BAC/CPI assumes the cost performance to date continues; other EAC forecasts exist', 'All amounts in the same currency'],
    method: 'Earned value: CV = EV − AC, SV = EV − PV, CPI = EV/AC, SPI = EV/PV, EAC = BAC/CPI, ETC = EAC − AC, VAC = BAC − EAC, TCPI = (BAC − EV)/(BAC − AC)',
  };
}

/**
 * Interim valuation arithmetic (2026-12-06: /api/qs/valuation/interim was a
 * 501). Amount due = gross valuation − retention − previously certified, plus
 * VAT at the rate the user enters. The contract decides what is valued,
 * the retention percentage, its limit and its release: none are assumed.
 */
export function interimValuation(b: Body) {
  const G = optN(b, 'gross_value_to_date'), P = optN(b, 'previously_certified'), rp = optN(b, 'retention_pct'), vp = optN(b, 'vat_pct');
  const err = missing({ gross_value_to_date: G, previously_certified: P, retention_pct: rp, vat_pct: vp });
  if (err) return err;
  if (!(G! >= 0 && G! <= 1e13)) return bad('gross_value_to_date must be 0 or more');
  if (!(P! >= 0 && P! <= 1e13)) return bad('previously_certified must be 0 or more');
  if (!(rp! >= 0 && rp! <= 0.2)) return bad('retention_pct is a decimal fraction between 0 and 0.2 (0.05 = 5%)');
  if (!(vp! >= 0 && vp! <= 0.5)) return bad('vat_pct is a decimal fraction between 0 and 0.5 (0.16 = 16%): enter the VAT rate in force for the contract');
  const cap = optN(b, 'retention_limit');
  if (cap !== undefined && !(cap >= 0 && cap <= 1e13)) return bad('retention_limit (the contract limit on total retention, an amount) must be 0 or more');
  let retention = G! * rp!;
  const capped = cap !== undefined && retention > cap;
  if (capped) retention = cap!;
  const net = G! - retention - P!;
  const vat = net * vp!;
  return {
    amount_due_excl_vat: r(net), vat: r(vat), amount_due_incl_vat: r(net + vat),
    retention_held: r(retention),
    ...(net < 0 ? { warning: 'The amount due is negative: more has been certified than is now valued. Check the valuation and the previous certificates.' } : {}),
    assumptions: [`Retention ${r(rp! * 100, 2)}% of the gross valuation${capped ? `, limited to ${cap}` : ''}`, `VAT ${r(vp! * 100, 2)}% as entered`, 'Advance payments, materials on site rules, fluctuations, liquidated damages and contra charges are not included: apply the contract'],
    method: 'Amount due = gross valuation − retention − previously certified; VAT on the amount due',
  };
}

/**
 * Slab concrete take-off (QS, Engineering Apps directive §6): net in-situ
 * concrete volume of a rectangular slab with rectangular openings, from the
 * dimensions the user measured. Geometric net volume: every opening is
 * deducted. No wastage, reinforcement or formwork is added: those need the
 * structural design and the contract's measurement rules, and are not invented
 * here. Directive benchmark: 12 m x 8 m x 0.15 m = 14.40 m3.
 */
export function slabConcrete(b: Body) {
  const L = pick(b, 'length_m'), W = pick(b, 'width_m'), t = pick(b, 'thickness_m');
  const err = missing({ length_m: L, width_m: W, thickness_m: t });
  if (err) return err;
  if (!(L! > 0 && W! > 0 && t! > 0)) return bad('length_m, width_m and thickness_m must be greater than 0');
  if (L! > 200 || W! > 200) return bad('length_m and width_m above 200 m are not one slab pour; check the units (metres)');
  if (t! < 0.05 || t! > 1.5) return bad('thickness_m must be between 0.05 and 1.5 m (in metres: 0.15 = 150 mm)');
  const raw = b.openings === undefined ? [] : parseArray(b.openings);
  if (raw === undefined) return bad('openings must be a list of {length_m, width_m} (and optional count)');
  const gross = L! * W! * t!;
  const rows: Array<{ opening: string; length_m: number; width_m: number; count: number; area_m2: number; volume_m3: number }> = [];
  let openArea = 0;
  for (const [i, o] of raw.entries()) {
    const ol = n(o.length_m), ow = n(o.width_m), c = o.count === undefined ? 1 : n(o.count);
    if (ol === undefined || ow === undefined) return bad(`openings[${i}] needs length_m and width_m`);
    if (!(ol > 0 && ow > 0)) return bad(`openings[${i}] length_m and width_m must be greater than 0`);
    if (c === undefined || !(c >= 1) || !Number.isInteger(c)) return bad(`openings[${i}] count must be a whole number of 1 or more`);
    const fits = (ol <= L! && ow <= W!) || (ol <= W! && ow <= L!);
    if (!fits) return bad(`openings[${i}] (${ol} x ${ow} m) is larger than the slab (${L} x ${W} m)`);
    const area = ol * ow * c;
    openArea += area;
    rows.push({ opening: String(o.description ?? `Opening ${i + 1}`), length_m: ol, width_m: ow, count: c, area_m2: r(area, 3), volume_m3: r(area * t!, 3) });
  }
  if (!(openArea < L! * W!)) return bad(`The openings (${r(openArea, 2)} m2) leave no slab (${r(L! * W!, 2)} m2)`);
  const deductions = openArea * t!;
  return {
    gross_volume_m3: r(gross, 3),
    deductions_m3: r(deductions, 3),
    net_volume_m3: r(gross - deductions, 3),
    gross_area_m2: r(L! * W!, 3),
    net_area_m2: r(L! * W! - openArea, 3),
    openings: rows,
    inputs: { length_m: L, width_m: W, thickness_m: t },
    not_included: ['Wastage allowance', 'Reinforcement (needs the structural design)', 'Formwork (needs the formwork scheme and the measurement rules)', 'Edge thickenings, downstand beams and drops'],
    assumptions: [
      'Rectangular slab of uniform thickness, as entered.',
      'Geometric net volume: every opening is deducted. Some measurement rules (NRM2, SMM7, CESMM4) do not deduct small voids: apply the rule in your contract.',
    ],
    method: 'Volume = L x W x t - sum(opening area x t)',
  };
}
