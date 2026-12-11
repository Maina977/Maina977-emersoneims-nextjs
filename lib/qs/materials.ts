/**
 * Building Suite Pro: material quantities for mortar, screed, tiling and lintels (Stage 4, 2026-12-11).
 *
 * The geometry is exact. Material yields come from parameters the user
 * enters, each with its source: mix proportions, the dry-volume factor, cement
 * bulk density, bag mass and wastage. Nothing is defaulted. Published
 * dry-volume factors vary by text (1.25–1.57), and cement bulk density
 * varies with packing. Hiding either would put an unstated assumption into
 * every bag count.
 *
 * Mix materials from a wet (placed) volume V, with proportions
 * 1 : s (: a) by volume and a dry-volume factor f:
 *   dry volume D = V × f
 *   cement  = D × 1/(1+s+a) m³ × bulk density (kg/m³) → bags (rounded up)
 *   sand    = D × s/(1+s+a) m³
 *   coarse aggregate = D × a/(1+s+a) m³
 * Wastage, if entered, multiplies the materials and is shown on each line.
 *
 * Mortar in walling, per m² of wall face, from block length l, height h,
 * joint j and wall thickness T:
 *   mortar = T × (1 − l·h / ((l + j)(h + j)))  m³/m²
 * This assumes full bed and perpend joints through the whole thickness: solid
 * blocks or dressed stone. Hollow or shell-bedded blocks use less, and the
 * line says so.
 *
 * Tiling, per m²: tiles = 1/((l + j)(w + j)). Grout fills the joint to the
 * tile thickness t: grout = t × (1 − l·w/((l + j)(w + j))) m³/m².
 */
import type { Quantity } from './takeoff';
import { TradeError, ceilCount, type Param, type TradeLine } from './trades';

export const MATERIALS_ENGINE_VERSION = 'qs-materials 1.0.0 (2026-12-11)';

const r3 = (x: number) => Math.round(x * 1000) / 1000;
const r4 = (x: number) => Math.round(x * 10000) / 10000;
function need(name: string, p: Param | undefined, min: number, max: number, unit: string): number {
  if (!p || !Number.isFinite(p.value)) throw new TradeError(`${name} is required (${unit})`);
  if (!p.source?.trim()) throw new TradeError(`${name}: give its source (drawing, specification, datasheet or reference)`);
  if (!(p.value >= min && p.value <= max)) throw new TradeError(`${name} = ${p.value} ${unit} is outside ${min}–${max} ${unit}; check it`);
  return p.value;
}
function measured(name: string, q: Quantity | undefined, kind: Quantity['kind']): number {
  if (!q) throw new TradeError(`${name}: a ${kind} measurement from the take-off is required`);
  if (q.kind !== kind) throw new TradeError(`${name}: expected a ${kind} measurement, got ${q.kind} (${q.id})`);
  if (!(q.net > 0)) throw new TradeError(`${name}: measurement ${q.id} is zero`);
  return q.net;
}
const src = (label: string, p: Param, unit: string) => `${label} ${p.value} ${unit} (${p.source})`;

// ---------------------------------------------------------------- mix materials
export interface MixInput {
  /** Parts of sand per part of cement (1 : s). */
  sandParts: Param;
  /** Parts of coarse aggregate per part of cement (concrete only). */
  aggregateParts?: Param;
  dryFactor: Param;
  cementDensity: Param;
  bagKg: Param;
  wastagePct?: Param;
}
/** Cement (bags), sand (m³) and aggregate (m³) lines for a wet volume. */
export function mixMaterials(code: string, trade: string, what: string, wetM3: number, m: MixInput, baseInputs: string[]): TradeLine[] {
  const s = need('Sand parts', m.sandParts, 0.5, 12, 'parts');
  const a = m.aggregateParts ? need('Aggregate parts', m.aggregateParts, 0.5, 12, 'parts') : 0;
  const f = need('Dry-volume factor', m.dryFactor, 1, 1.8, '×');
  const rho = need('Cement bulk density', m.cementDensity, 1000, 1600, 'kg/m³');
  const bag = need('Cement bag mass', m.bagKg, 10, 100, 'kg');
  const w = m.wastagePct ? need('Materials wastage', m.wastagePct, 0, 25, '%') : 0;
  const parts = 1 + s + a;
  const dry = wetM3 * f * (1 + w / 100);
  const mixText = a ? `1 : ${s} : ${a}` : `1 : ${s}`;
  const inputs = [...baseInputs, `mix ${mixText} by volume (${m.sandParts.source}${m.aggregateParts ? `; ${m.aggregateParts.source}` : ''})`, src('dry-volume factor', m.dryFactor, '×'), src('cement bulk density', m.cementDensity, 'kg/m³'), src('bag', m.bagKg, 'kg'), w ? src('wastage', m.wastagePct!, '%') : 'wastage 0 % (none entered)'];
  const cementKg = dry / parts * rho;
  const lines: TradeLine[] = [
    { code: `${code}.c`, trade, unit: 'No', quantity: ceilCount(cementKg / bag), description: `${what}: cement, ${bag} kg bags`, formula: `wet ${r4(wetM3)} m³ × ${f}${w ? ` × (1 + ${w} %)` : ''} ÷ ${parts} × ${rho} kg/m³ = ${r3(cementKg)} kg ÷ ${bag} kg, rounded up`, inputs },
    { code: `${code}.s`, trade, unit: 'm³', quantity: r3(dry * s / parts), description: `${what}: sand`, formula: `dry ${r4(dry)} m³ × ${s}/${parts}`, inputs },
  ];
  if (a) lines.push({ code: `${code}.a`, trade, unit: 'm³', quantity: r3(dry * a / parts), description: `${what}: coarse aggregate`, formula: `dry ${r4(dry)} m³ × ${a}/${parts}`, inputs });
  return lines;
}

// ---------------------------------------------------------------- mortar
export interface MortarInput { code: string; description: string; netWallM2: number; wallSource: string; thicknessM: Param; block: { lengthM: Param; heightM: Param; jointM: Param }; mix: MixInput }
export function mortarPerM2(T: number, l: number, h: number, j: number): number { return T * (1 - (l * h) / ((l + j) * (h + j))); }
export function mortar(i: MortarInput): TradeLine[] {
  if (!(i.netWallM2 > 0)) throw new TradeError('Mortar: the wall area is zero');
  const T = need('Wall thickness', i.thicknessM, 0.05, 0.6, 'm');
  const l = need('Block length', i.block.lengthM, 0.1, 1, 'm'), h = need('Block height', i.block.heightM, 0.05, 0.5, 'm');
  const j = need('Joint', i.block.jointM, 0.003, 0.03, 'm');
  const per = mortarPerM2(T, l, h, j);
  const wet = i.netWallM2 * per;
  const base = [`net wall ${r3(i.netWallM2)} m² (${i.wallSource})`, src('thickness', i.thicknessM, 'm'), src('block length', i.block.lengthM, 'm'), src('block height', i.block.heightM, 'm'), src('joint', i.block.jointM, 'm')];
  return [
    { code: `${i.code}.m`, trade: 'Masonry', unit: 'm³', quantity: r3(wet), description: `${i.description}: mortar (full bed and perpends; less for hollow or shell-bedded blocks)`, formula: `net area × T × (1 − l·h/((l+j)(h+j))) = ${r3(i.netWallM2)} × ${r4(per)} m³/m²`, inputs: base },
    ...mixMaterials(`${i.code}.m`, 'Masonry', `${i.description}: mortar`, wet, i.mix, base),
  ];
}

// ---------------------------------------------------------------- screed
export interface ScreedInput { code: string; description: string; area: Quantity; thicknessM: Param; mix?: MixInput }
export function screed(i: ScreedInput): TradeLine[] {
  const A = measured('Screed area', i.area, 'area');
  const t = need('Screed thickness', i.thicknessM, 0.01, 0.15, 'm');
  const base = [`area ${r3(A)} m² (take-off ${i.area.id})`, src('thickness', i.thicknessM, 'm')];
  return [
    { code: `${i.code}.1`, trade: 'Floor screed', unit: 'm²', quantity: r3(A), description: `${i.description}: screed ${Math.round(t * 1000)} mm thick`, formula: 'measured area', inputs: base },
    { code: `${i.code}.2`, trade: 'Floor screed', unit: 'm³', quantity: r3(A * t), description: `${i.description}: screed volume`, formula: 'area × thickness', inputs: base },
    ...(i.mix ? mixMaterials(`${i.code}`, 'Floor screed', `${i.description}: screed`, A * t, i.mix, base) : []),
  ];
}

// ---------------------------------------------------------------- tiling
export interface TilingInput {
  code: string; description: string; area: Quantity;
  tile: { lengthM: Param; widthM: Param; jointM: Param; thicknessM: Param; wastagePct?: Param };
  /** Adhesive coverage from the manufacturer's datasheet (kg/m²) and bag mass. */
  adhesive?: { kgPerM2: Param; bagKg: Param };
  /** Grout dry density from the datasheet (kg/m³ of filled joint). */
  grout?: { kgPerM3: Param };
}
export function tilesPerM2(l: number, w: number, j: number) { return 1 / ((l + j) * (w + j)); }
export function groutM3PerM2(l: number, w: number, j: number, t: number) { return t * (1 - (l * w) / ((l + j) * (w + j))); }
export function tiling(i: TilingInput): TradeLine[] {
  const A = measured('Tiled area', i.area, 'area');
  const l = need('Tile length', i.tile.lengthM, 0.05, 3, 'm'), w = need('Tile width', i.tile.widthM, 0.05, 3, 'm');
  const j = need('Joint width', i.tile.jointM, 0, 0.02, 'm'), t = need('Tile thickness', i.tile.thicknessM, 0.003, 0.04, 'm');
  const waste = i.tile.wastagePct ? need('Tile wastage', i.tile.wastagePct, 0, 25, '%') : 0;
  const per = tilesPerM2(l, w, j);
  const base = [`area ${r3(A)} m² (take-off ${i.area.id})`, src('tile length', i.tile.lengthM, 'm'), src('tile width', i.tile.widthM, 'm'), src('joint', i.tile.jointM, 'm'), src('tile thickness', i.tile.thicknessM, 'm'), waste ? src('wastage', i.tile.wastagePct!, '%') : 'tile wastage 0 % (none entered)'];
  const lines: TradeLine[] = [
    { code: `${i.code}.1`, trade: 'Tiling', unit: 'm²', quantity: r3(A), description: `${i.description}: tiling ${Math.round(l * 1000)} × ${Math.round(w * 1000)} mm`, formula: 'measured area', inputs: base },
    { code: `${i.code}.2`, trade: 'Tiling', unit: 'No', quantity: ceilCount(A * per * (1 + waste / 100)), description: `${i.description}: tiles${waste ? ` incl. ${waste} % wastage` : ''}`, formula: `area × 1/((l+j)(w+j)) = ${r3(per)} /m²${waste ? ' × (1 + wastage)' : ''}, rounded up`, inputs: base },
  ];
  if (i.adhesive) {
    const cov = need('Adhesive coverage', i.adhesive.kgPerM2, 1, 15, 'kg/m²'), bag = need('Adhesive bag mass', i.adhesive.bagKg, 5, 50, 'kg');
    lines.push({ code: `${i.code}.3`, trade: 'Tiling', unit: 'No', quantity: ceilCount(A * cov / bag), description: `${i.description}: tile adhesive, ${bag} kg bags`, formula: `area × ${cov} kg/m² ÷ ${bag} kg, rounded up`, inputs: [...base, src('coverage', i.adhesive.kgPerM2, 'kg/m²'), src('bag', i.adhesive.bagKg, 'kg')] });
  }
  if (i.grout) {
    const rho = need('Grout density', i.grout.kgPerM3, 800, 2500, 'kg/m³');
    const g = groutM3PerM2(l, w, j, t);
    lines.push({ code: `${i.code}.4`, trade: 'Tiling', unit: 'kg', quantity: Math.round(A * g * rho * 10) / 10, description: `${i.description}: grout`, formula: `area × t × (1 − l·w/((l+j)(w+j))) = ${r3(A)} × ${r4(g * 1000)} l/m² × ${rho} kg/m³`, inputs: [...base, src('grout density', i.grout.kgPerM3, 'kg/m³')] });
  }
  return lines;
}

// ---------------------------------------------------------------- lintels
export interface LintelRow { mark: string; clearSpanM: Param; count: number }
export interface LintelInput { code: string; description: string; rows: LintelRow[]; bearingM: Param; widthM: Param; depthM: Param; mix?: MixInput }
export function lintels(i: LintelInput): TradeLine[] {
  if (!i.rows.length) throw new TradeError('Lintels: add the openings they span');
  const bearing = need('Bearing each end', i.bearingM, 0.1, 0.6, 'm');
  const b = need('Lintel width', i.widthM, 0.075, 0.6, 'm'), d = need('Lintel depth', i.depthM, 0.075, 1.2, 'm');
  let length = 0, soffit = 0, number = 0;
  const rows = i.rows.map((r) => {
    const span = need(`Lintel ${r.mark} clear span`, r.clearSpanM, 0.3, 8, 'm');
    if (!(Number.isInteger(r.count) && r.count >= 1)) throw new TradeError(`Lintel ${r.mark}: count must be a whole number ≥ 1`);
    length += (span + 2 * bearing) * r.count; soffit += span * b * r.count; number += r.count;
    return `${r.mark}: ${r.count} × (${span} + 2 × ${bearing}) m (${r.clearSpanM.source})`;
  });
  const base = [...rows, src('bearing', i.bearingM, 'm'), src('width', i.widthM, 'm'), src('depth', i.depthM, 'm')];
  const vol = length * b * d;
  const out: TradeLine[] = [
    { code: `${i.code}.1`, trade: 'Lintels', unit: 'No', quantity: number, description: `${i.description}: lintels ${Math.round(b * 1000)} × ${Math.round(d * 1000)} mm`, formula: 'count from openings', inputs: base },
    { code: `${i.code}.2`, trade: 'Lintels', unit: 'm', quantity: r3(length), description: `${i.description}: lintel length incl. bearings`, formula: 'Σ count × (clear span + 2 × bearing)', inputs: base },
    { code: `${i.code}.3`, trade: 'Lintels', unit: 'm³', quantity: r3(vol), description: `${i.description}: concrete in lintels`, formula: 'length × width × depth', inputs: base },
    { code: `${i.code}.4`, trade: 'Lintels', unit: 'm²', quantity: r3(length * 2 * d + soffit), description: `${i.description}: formwork (two sides full length, soffit over the clear span)`, formula: 'length × 2 × depth + Σ clear span × width', inputs: base },
  ];
  if (i.mix) out.push(...mixMaterials(`${i.code}.5`, 'Lintels', `${i.description}: lintel concrete`, vol, i.mix, base));
  return out;
}
