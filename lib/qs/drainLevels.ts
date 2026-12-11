/**
 * Building Suite Pro: manholes and pipe falls from levels (Stage 8 follow-up, 2026-12-11).
 *
 * From the drainage drawing's cover and invert levels:
 *   manhole depth   = cover level − invert level (m)
 *   pipe fall       = upstream invert − downstream invert (m); gradient "1 in X" with X = run length ÷ fall
 *   average invert depth of a run = (depth at the upstream manhole + depth at the downstream manhole) ÷ 2,
 *     the basis for the drain trench depth band (bedding below the invert is added by the QS from the bedding detail).
 * The run length is a linear take-off measurement, so every metre is traceable. One invert per manhole: the
 * outgoing invert, as drainage schedules give it; where a pipe enters higher (a backdrop), enter the
 * receiving invert on the run itself (inletInvert).
 *
 * No minimum gradient is assumed. If the designer's or the regulation's minimum is entered (with its source),
 * runs flatter than it are flagged in their description; nothing is refused for being flat except a run that
 * does not fall at all, which cannot drain.
 *
 * Hand check: MH1 cover 100.000, invert 98.800 → 1.200 m deep; MH2 cover 99.800, invert 98.500 → 1.300 m;
 * 24 m run MH1→MH2 falls 0.300 m = 1 in 80; average invert depth (1.200 + 1.300) ÷ 2 = 1.250 m.
 */
import type { Quantity } from './takeoff';
import { TradeError, type Param, type TradeLine } from './trades';

export const DRAIN_LEVELS_VERSION = 'qs-drain-levels 1.0.0 (2026-12-11)';

export interface ManholeLevels { mark: string; coverLevel: Param; invertLevel: Param }
export interface DrainRun { from: string; to: string; length: Quantity | undefined; diameterMm: Param; /** Invert where the run enters the downstream manhole, if higher than its outgoing invert (backdrop). */ inletInvert?: Param }
export interface DrainLevelsInput { code: string; description: string; manholes: ManholeLevels[]; runs: DrainRun[]; /** Minimum gradient as "1 in X" (X), with its source; optional. */ minOneIn?: Param }

const r3 = (x: number) => Math.round(x * 1000) / 1000;
const f3 = (x: number) => r3(x).toFixed(3);
function lv(name: string, p: Param | undefined): number {
  if (!p || !Number.isFinite(p.value)) throw new TradeError(`${name} is required (m)`);
  if (!p.source?.trim()) throw new TradeError(`${name}: give its source (drawing number or level survey)`);
  if (!(p.value >= -500 && p.value <= 9000)) throw new TradeError(`${name} = ${p.value} m is outside −500 to 9000 m; check the drawing`);
  return p.value;
}

export interface DrainRunResult { from: string; to: string; lengthM: number; fallM: number; oneIn: number; averageInvertDepthM: number; flatterThanMinimum: boolean }

export function drainLevels(i: DrainLevelsInput): { lines: TradeLine[]; runs: DrainRunResult[] } {
  if (!i.description.trim()) throw new TradeError('Description is required');
  if (!i.manholes.length) throw new TradeError('Add at least one manhole');
  const mh = new Map<string, { cl: number; il: number; depth: number; src: string }>();
  const lines: TradeLine[] = [];
  let k = 1;
  for (const m of i.manholes) {
    const mark = m.mark.trim();
    if (!mark) throw new TradeError('Every manhole needs its mark (e.g. MH1)');
    if (mh.has(mark)) throw new TradeError(`Manhole ${mark} is entered twice`);
    const cl = lv(`${mark} cover level`, m.coverLevel), il = lv(`${mark} invert level`, m.invertLevel);
    const depth = cl - il;
    if (!(depth > 0)) throw new TradeError(`${mark}: the invert (${il}) must be below the cover (${cl})`);
    if (depth > 10) throw new TradeError(`${mark}: ${f3(depth)} m deep is beyond 10 m; check the levels`);
    const src = `cover ${cl} m (${m.coverLevel.source.trim()}), invert ${il} m (${m.invertLevel.source.trim()})`;
    mh.set(mark, { cl, il, depth, src });
    lines.push({ code: `${i.code}.${k++}`, trade: 'Drainage', unit: 'No', quantity: 1, description: `${i.description}: manhole ${mark}, ${f3(depth)} m deep cover to invert`, formula: 'cover level − invert level', inputs: [src, `[${DRAIN_LEVELS_VERSION}]`] });
  }
  let minX: number | undefined;
  if (i.minOneIn && (Number.isFinite(i.minOneIn.value) || i.minOneIn.source.trim())) {
    if (!Number.isFinite(i.minOneIn.value) || !(i.minOneIn.value >= 1 && i.minOneIn.value <= 1000)) throw new TradeError('Minimum gradient: enter X of "1 in X" (1–1000)');
    if (!i.minOneIn.source.trim()) throw new TradeError('Minimum gradient: give its source (the drainage design or the regulation)');
    minX = i.minOneIn.value;
  }
  const runs: DrainRunResult[] = [];
  const seen = new Set<string>();
  i.runs.forEach((run, n) => {
    const name = `Run ${n + 1}`;
    const a = mh.get(run.from.trim()), b = mh.get(run.to.trim());
    if (!a || !b) throw new TradeError(`${name}: both ends must be manholes entered above (${run.from || '?'} → ${run.to || '?'})`);
    if (run.from.trim() === run.to.trim()) throw new TradeError(`${name}: a run must join two different manholes`);
    const key = `${run.from.trim()}→${run.to.trim()}`;
    if (seen.has(key)) throw new TradeError(`${name}: ${key} is entered twice (double counting)`);
    seen.add(key);
    const q = run.length;
    if (!q) throw new TradeError(`${name} (${key}): a linear take-off measurement of the run is required`);
    if (q.kind !== 'linear') throw new TradeError(`${name} (${key}): expected a linear measurement, got ${q.kind} (${q.id})`);
    if (!(q.net > 0)) throw new TradeError(`${name}: measurement ${q.id} is zero`);
    const d = run.diameterMm;
    if (!d || !Number.isFinite(d.value) || !(d.value >= 50 && d.value <= 3000)) throw new TradeError(`${name} (${key}): pipe diameter in mm is required (50–3000)`);
    if (!d.source?.trim()) throw new TradeError(`${name} (${key}): give the diameter's source`);
    const downIl = run.inletInvert && Number.isFinite(run.inletInvert.value) ? lv(`${name} inlet invert at ${run.to.trim()}`, run.inletInvert) : b.il;
    if (downIl < b.il - 1e-9) throw new TradeError(`${name}: the inlet invert at ${run.to.trim()} (${downIl}) is below that manhole's outgoing invert (${b.il})`);
    const fall = a.il - downIl;
    if (!(fall > 1e-9)) throw new TradeError(`${name} (${key}): the run does not fall (upstream invert ${a.il}, downstream ${downIl}); it cannot drain`);
    const L = q.net, oneIn = L / fall;
    const depthDown = b.cl - downIl;
    const avg = (a.depth + depthDown) / 2;
    const flat = minX !== undefined && oneIn > minX + 1e-9;
    runs.push({ from: run.from.trim(), to: run.to.trim(), lengthM: r3(L), fallM: r3(fall), oneIn: Math.round(oneIn * 10) / 10, averageInvertDepthM: r3(avg), flatterThanMinimum: flat });
    lines.push({
      code: `${i.code}.${k++}`, trade: 'Drainage', unit: 'm', quantity: r3(L),
      description: `${i.description}: ${d.value} mm pipe ${key}, fall ${f3(fall)} m = 1 in ${Math.round(oneIn)}, average invert depth ${f3(avg)} m${flat ? ` — FLATTER THAN THE 1 in ${minX} MINIMUM (${i.minOneIn!.source.trim()}): check with the designer` : ''}${downIl > b.il + 1e-9 ? ` (enters ${run.to.trim()} at ${downIl} m: backdrop ${f3(downIl - b.il)} m)` : ''}`,
      formula: 'measured run length; gradient = length ÷ (upstream invert − downstream invert); average invert depth = mean of the two cover-to-invert depths',
      inputs: [`length ${r3(L)} m (take-off ${q.id})`, `diameter ${d.value} mm (${d.source.trim()})`, `${run.from.trim()}: ${a.src}`, `${run.to.trim()}: ${b.src}${downIl !== b.il ? `; inlet invert ${downIl} m (${run.inletInvert!.source.trim()})` : ''}`],
    });
  });
  return { lines, runs };
}
