/**
 * Building Suite Pro: reinforcement schedule and mass (Stage 4, 2026-12-11).
 *
 * MASS. Nominal mass per metre = nominal cross-section × 7850 kg/m³, the
 * nominal density used by BS 4449 (0.00785 kg/mm² per metre run). It matches
 * the published table values (8 mm 0.395, 10 mm 0.617, 12 mm 0.888, 16 mm 1.579,
 * 20 mm 2.466, 25 mm 3.854, 32 mm 6.313 kg/m) to within 0.001 kg/m. The table
 * works from rounded areas: 16 mm is 1.5783 exact against 1.579 tabulated.
 * Site practice often uses d²/162.
 * That is the same thing rounded, about 0.12 % heavier. It is shown alongside
 * for checking, never used for the total.
 *
 * CUT LENGTH. Each length is the bar's developed centreline from the outside
 * dimensions the user enters: the straights plus the centreline arcs, with
 * scheduling radius r and bar size d. A 90° bend between outside dimensions A
 * and B therefore gives
 *   L = A + B − 2(r + d) + (π/2)(r + d/2)  ≈  A + B − 0.43r − 1.21d,
 * which is the published BS 8666 shape-12 expression A + B − 0.43R − 1.2d.
 * Other shape codes use rounded deductions: shape 11 uses −0.5r − d. A
 * fabricator's BS 8666:2020 schedule governs the cut list. The trace says so.
 *
 * BEND RADIUS. Default minimum: the EN 1992-1-1:2004 Table 8.1N mandrel diameter.
 * That is 4φ for φ ≤ 16 mm and 7φ for φ > 16 mm, so r = 2d or 3.5d. A larger
 * radius from the drawing may be entered. A smaller one is refused.
 *
 * Nothing is assumed. Every dimension and count carries its drawing source.
 */
import type { TradeLine } from './trades';
import { TradeError, ceilCount } from './trades';

export const REBAR_ENGINE_VERSION = 'qs-rebar 1.0.0 (2026-12-11)';

/** Preferred bar sizes, BS 4449 / EN 10080 (mm). */
export const BAR_SIZES = [6, 8, 10, 12, 16, 20, 25, 32, 40, 50] as const;
export type BarSize = typeof BAR_SIZES[number];

/** Steel nominal density used by BS 4449 (kg/m³). */
export const STEEL_DENSITY = 7850;

/** Nominal mass per metre (kg/m), unrounded: π d²/4 × 7850 × 1e-6. */
export const massPerMetre = (d: number) => (Math.PI * d * d / 4) * STEEL_DENSITY * 1e-6;
/** Site rule of thumb, for comparison only. */
export const massRuleOfThumb = (d: number) => d * d / 162;

/** EN 1992-1-1 Table 8.1N minimum mandrel diameter (mm) for bends, hooks and loops. */
export const minMandrel = (d: number) => (d <= 16 ? 4 : 7) * d;
export const minRadius = (d: number) => minMandrel(d) / 2;

export type BarShape = 'straight' | 'L' | 'U' | 'link';
export const SHAPE_LABELS: Record<BarShape, string> = {
  straight: 'Straight (A)',
  L: 'One 90° bend (A, B outside)',
  U: 'Two 90° bends (A, B, C outside)',
  link: 'Closed link, 135° hooks (A × B outside, hook tail C)',
};
/** Dimensions each shape needs, in order. */
export const SHAPE_DIMS: Record<BarShape, Array<'A' | 'B' | 'C'>> = { straight: ['A'], L: ['A', 'B'], U: ['A', 'B', 'C'], link: ['A', 'B', 'C'] };

export interface Dim { value: number; source: string }
export interface BarRow {
  mark: string; member: string;
  size: BarSize;
  shape: BarShape;
  /** Outside dimensions (mm); C for a link is the straight hook tail beyond the 135° bend. */
  A?: Dim; B?: Dim; C?: Dim;
  /** Number of members of this type, and bars of this mark in each. */
  members: Dim; perMember: Dim;
  /** Scheduling radius (mm). Omitted = EN 1992-1-1 minimum. */
  radius?: Dim;
}
export interface LapRule { stockM: Dim; lapDiameters: Dim }
export interface RebarInput { code: string; description: string; rows: BarRow[]; lap?: LapRule; wastagePct?: Dim }

export interface ScheduleRow {
  mark: string; member: string; size: BarSize; shape: BarShape;
  radiusMm: number; cutLengthMm: number; laps: number; lengthWithLapsMm: number;
  number: number; totalM: number; massKg: number; formula: string; inputs: string[];
  warnings: string[];
}
export interface RebarResult { schedule: ScheduleRow[]; lines: TradeLine[]; totalKg: number; version: string }

const DIM_MAX = 30000;
function dim(name: string, p: Dim | undefined, min: number, max: number, unit: string): number {
  if (!p || !Number.isFinite(p.value)) throw new TradeError(`${name} is required (${unit})`);
  if (!p.source?.trim()) throw new TradeError(`${name}: give its source (drawing, bar schedule or detail)`);
  if (!(p.value >= min && p.value <= max)) throw new TradeError(`${name} = ${p.value} ${unit} is outside ${min}–${max} ${unit}; check the drawing`);
  return p.value;
}
function count(name: string, p: Dim | undefined): number {
  const v = dim(name, p, 1, 100000, 'No');
  if (!Number.isInteger(v)) throw new TradeError(`${name} must be a whole number`);
  return v;
}
const r3 = (x: number) => Math.round(x * 1000) / 1000;
const r2 = (x: number) => Math.round(x * 100) / 100;

/**
 * Minimum straight tail beyond a link hook, EN 1992-1-1 Figure 8.5:
 * 135° hook 5φ but ≥ 50 mm; 90° bend 10φ but ≥ 70 mm.
 */
export const minLinkTail135 = (d: number) => Math.max(5 * d, 50);

/** Developed centreline length (mm) and its formula. */
export function cutLength(shape: BarShape, d: number, r: number, A: number, B = 0, C = 0): { L: number; formula: string } {
  const k = r + d;           // outside face to tangent point
  const arc90 = (Math.PI / 2) * (r + d / 2);
  switch (shape) {
    case 'straight': return { L: A, formula: 'L = A' };
    case 'L': return { L: A + B - 2 * k + arc90, formula: 'L = A + B − 2(r + d) + (π/2)(r + d/2)' };
    case 'U': return { L: A + B + C - 4 * k + 2 * arc90, formula: 'L = A + B + C − 4(r + d) + π(r + d/2)' };
    case 'link': return { L: 2 * (A + B) - 8 * k + 6 * arc90 + 2 * C, formula: 'L = 2(A + B) − 8(r + d) + 3π(r + d/2) + 2C   (three 90° corners + two 135° hooks)' };
  }
}

export function rebarSchedule(i: RebarInput): RebarResult {
  if (!i.code.trim()) throw new TradeError('Item code is required');
  if (!i.rows.length) throw new TradeError('Add at least one bar mark from the bar schedule or drawing');
  const marks = new Set<string>();
  let stock = 0, lapD = 0;
  if (i.lap) { stock = dim('Stock bar length', i.lap.stockM, 3, 18, 'm') * 1000; lapD = dim('Lap length', i.lap.lapDiameters, 10, 100, '× bar size'); }
  const waste = i.wastagePct ? dim('Wastage', i.wastagePct, 0, 15, '%') : 0;

  const schedule: ScheduleRow[] = i.rows.map((row, n) => {
    const tag = `Bar ${row.mark || n + 1}`;
    if (!row.mark.trim()) throw new TradeError(`Row ${n + 1}: give the bar mark`);
    if (marks.has(row.mark)) throw new TradeError(`Bar mark ${row.mark} appears twice`);
    marks.add(row.mark);
    if (!(BAR_SIZES as readonly number[]).includes(row.size)) throw new TradeError(`${tag}: choose a bar size`);
    if (!SHAPE_DIMS[row.shape]) throw new TradeError(`${tag}: choose a shape`);
    const d = row.size;
    const rMin = minRadius(d);
    const r = row.radius ? dim(`${tag} bend radius`, row.radius, 0, 2000, 'mm') : rMin;
    if (row.shape !== 'straight' && r < rMin) throw new TradeError(`${tag}: bend radius ${r} mm is below the EN 1992-1-1 minimum ${rMin} mm (mandrel ${minMandrel(d)} mm)`);
    const need = SHAPE_DIMS[row.shape];
    const v: Record<string, number> = {};
    const inputs: string[] = [];
    for (const key of need) {
      // A straight bar or bent leg must be longer than the bend zone; a link tail only has to be positive here.
      const min = row.shape === 'link' && key === 'C' ? 1 : row.shape === 'straight' ? 50 : r + d + 1;
      v[key] = dim(`${tag} dimension ${key}`, row[key], min, DIM_MAX, 'mm');
      inputs.push(`${key} ${v[key]} mm (${row[key]!.source})`);
    }
    const warnings: string[] = [];
    if (row.shape === 'link' && v.C < minLinkTail135(d)) warnings.push(`Hook tail ${v.C} mm is shorter than the EN 1992-1-1 Fig. 8.5 minimum for a 135° hook, ${minLinkTail135(d)} mm (5φ, at least 50 mm). Check the detail.`);
    const members = count(`${tag} number of members`, row.members);
    const per = count(`${tag} bars per member`, row.perMember);
    const { L, formula } = cutLength(row.shape, d, r, v.A, v.B, v.C);
    const cut = Math.round(L);
    let laps = 0;
    if (stock > 0 && cut > stock) {
      const lap = lapD * d;
      if (lap >= stock) throw new TradeError('Lap length is not shorter than the stock bar');
      laps = ceilCount((cut - stock) / (stock - lap));
    }
    const withLaps = cut + laps * lapD * d;
    const number = members * per;
    const totalM = withLaps * number / 1000;
    const massKg = totalM * massPerMetre(d) * (1 + waste / 100);
    inputs.push(`bar ${d} mm, r = ${r} mm${row.radius ? ` (${row.radius.source})` : ' (EN 1992-1-1 Table 8.1N minimum)'}`, `${members} members (${row.members.source}) × ${per} per member (${row.perMember.source})`);
    if (laps) inputs.push(`${laps} lap(s) of ${lapD}d = ${lapD * d} mm (stock ${stock / 1000} m, ${i.lap!.stockM.source}; lap ${i.lap!.lapDiameters.source})`);
    return { mark: row.mark, member: row.member, size: d, shape: row.shape, radiusMm: r, cutLengthMm: cut, laps, lengthWithLapsMm: withLaps, number, totalM: r3(totalM), massKg: r2(massKg), formula, inputs, warnings };
  });

  const bySize = new Map<number, ScheduleRow[]>();
  for (const s of schedule) bySize.set(s.size, [...(bySize.get(s.size) ?? []), s]);
  const lines: TradeLine[] = [...bySize.entries()].sort((a, b) => a[0] - b[0]).map(([d, rows], k) => {
    const m = rows.reduce((t, s) => t + s.lengthWithLapsMm * s.number, 0) / 1000;
    const kg = m * massPerMetre(d) * (1 + waste / 100);
    return {
      code: `${i.code}.${k + 1}`, trade: 'Reinforcement', unit: 'kg' as const, quantity: r2(kg),
      description: `${i.description || 'Bar reinforcement'}: ${d} mm high-yield bar${waste ? `, incl. ${waste} % wastage` : ''}`,
      formula: `Σ(cut length × number) × ${r3(massPerMetre(d))} kg/m (BS 4449 nominal; d²/162 = ${r3(massRuleOfThumb(d))})${waste ? ` × (1 + ${waste} %)` : ''}`,
      inputs: [
        ...rows.map((s) => `mark ${s.mark}${s.member ? ` (${s.member})` : ''}: ${s.number} × ${s.lengthWithLapsMm} mm = ${r3(s.lengthWithLapsMm * s.number / 1000)} m [${s.formula}; ${s.inputs.join('; ')}]`),
        ...rows.flatMap((s) => s.warnings.map((w) => `WARNING mark ${s.mark}: ${w}`)),
        ...(waste ? [`wastage ${waste} % (${i.wastagePct!.source})`] : []),
        'Cut lengths are developed centreline lengths; the fabricator’s BS 8666 bar schedule governs the cut list.',
      ],
    };
  });
  const totalKg = r2(lines.reduce((t, l) => t + l.quantity, 0));
  return { schedule, lines, totalKg, version: REBAR_ENGINE_VERSION };
}
