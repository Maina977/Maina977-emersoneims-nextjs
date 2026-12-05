/**
 * Property planner for electric fencing and CCTV (2026-12-05).
 *
 * From the property measurements it works out the perimeter, area, corners and electrified
 * length, lays out (for the drawing) strain posts, intermediate supports, warning signs, the
 * energiser, earth field, zone split points and suggested camera positions, and builds a bill of
 * quantities WITHOUT prices. Quantities come from the tested maths in ./calculators
 * (fenceMaterials, cctvStorage); nothing is duplicated here.
 *
 * Estimates for planning and quotation requests only; every design is confirmed on a site survey.
 * Pure functions, no I/O.
 */
import {
  DEFAULT_SPACING_M,
  DEFAULT_STRAIN_SPACING_M,
  TYPICAL_BITRATE_MBPS,
  WARNING_SIGN_INTERVAL_M,
  cctvStorage,
  fenceMaterials,
  type CctvStorageResult,
  type FenceResult,
  type FenceType,
} from './calculators';

export type PropertyShape =
  | { kind: 'rectangle'; lengthM: number; widthM: number }
  | { kind: 'l-shape'; lengthM: number; widthM: number; cutLengthM: number; cutWidthM: number }
  | { kind: 'irregular'; sidesM: number[] };

export type Codec = 'h265' | 'h264';

export interface PlannerInput {
  shape: PropertyShape;
  gates: number;
  /** Width of each gate opening, metres. */
  gateWidthM: number;
  /** Index of the side (as listed in result.sides) that holds the main gate. */
  mainGateSide: number;
  fenceType: FenceType;
  strands: number;
  zones: number;
  includeCctv: boolean;
  resolution: keyof typeof TYPICAL_BITRATE_MBPS | string;
  codec: Codec;
  retentionDays: number;
}

export interface Pt { x: number; y: number }
export interface PerimeterPt extends Pt { s: number }

export interface Side { index: number; label: string; lengthM: number; from: Pt; to: Pt; start: number }

export interface Gate { s0: number; s1: number; side: number; centre: Pt; a: Pt; b: Pt; widthM: number; main: boolean }

export interface CameraSpot extends Pt {
  kind: 'corner' | 'gate';
  /** Aim direction on the plan, degrees: 0 = towards +x (right), increasing clockwise (SVG y is down). */
  aimDeg: number;
  /** Field of view drawn on the plan (illustrative), degrees. */
  fovDeg: number;
  /** Length of the drawn view wedge, metres. */
  rangeM: number;
  /** Cat6 run to the recorder: straight distance × 1.2 + 5 m. */
  cableM: number;
  label: string;
}

export interface BomLine { section: 'Electric fence' | 'CCTV'; item: string; qty: number; unit: string; note?: string }

export interface CctvPlan {
  cameras: number;
  bitrateMbps: number;
  storage: CctvStorageResult;
  recorderChannels: number;
  poePorts: number;
  switchPorts: number;
  cat6M: number;
}

export interface PlannerResult {
  perimeterM: number;
  areaM2: number | null;
  corners: number;
  convexCorners: number;
  totalGateWidthM: number;
  electrifiedM: number;
  toScale: boolean;
  vertices: Pt[];
  sides: Side[];
  gates: Gate[];
  /** Fence line split per zone, as polylines on the plan. */
  zoneRuns: Array<{ zone: number; points: Pt[] }>;
  zoneLengthsM: number[];
  zoneSplits: PerimeterPt[];
  strainPosts: PerimeterPt[];
  supports: PerimeterPt[];
  signs: PerimeterPt[];
  energiser: Pt | null;
  earthSpikes: Pt[];
  recorder: Pt | null;
  cameras: CameraSpot[];
  fence: FenceResult;
  cctv: CctvPlan | null;
  bom: BomLine[];
  assumptions: string[];
  warnings: string[];
}

export const MAX_IRREGULAR_SIDES = 10;
export const CABLE_SLACK_FACTOR = 1.2;
export const CABLE_TERMINATION_M = 5;
export const RECORDER_CHANNELS = [4, 8, 16, 32];
export const POE_SWITCH_SIZES = [4, 8, 16, 24, 48];
export const STORAGE_ALLOWANCE_PCT = 20;
/** Illustrative view wedge on the plan; the real field of view depends on the lens. */
export const PLAN_FOV_DEG = 60;

const clampN = (n: number, lo: number, hi: number) => (Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo);
const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
const lerp = (a: Pt, b: Pt, t: number): Pt => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const r2 = (n: number) => Math.round(n * 100) / 100;

/** Smallest standard size ≥ n; beyond the largest, whole multiples of the largest. */
export function roundUpTo(sizes: number[], n: number): number {
  if (n <= 0) return 0;
  const s = sizes.find((x) => x >= n);
  const big = sizes[sizes.length - 1];
  return s ?? Math.ceil(n / big) * big;
}

function polygonArea(v: Pt[]): number {
  let a = 0;
  for (let i = 0; i < v.length; i++) {
    const p = v[i], q = v[(i + 1) % v.length];
    a += p.x * q.y - q.x * p.y;
  }
  return a / 2;
}

function pointInPolygon(p: Pt, v: Pt[]): boolean {
  let inside = false;
  for (let i = 0, j = v.length - 1; i < v.length; j = i++) {
    const a = v[i], b = v[j];
    if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

interface Geometry { vertices: Pt[]; lengths: number[]; labels: string[]; area: number | null; toScale: boolean; warnings: string[] }

function geometry(shape: PropertyShape): Geometry {
  const warnings: string[] = [];
  if (shape.kind === 'rectangle') {
    const L = clampN(shape.lengthM, 0, 5000), W = clampN(shape.widthM, 0, 5000);
    if (L <= 0 || W <= 0) return { vertices: [], lengths: [], labels: [], area: null, toScale: true, warnings: ['Enter a length and a width greater than 0.'] };
    return {
      vertices: [{ x: 0, y: 0 }, { x: L, y: 0 }, { x: L, y: W }, { x: 0, y: W }],
      lengths: [L, W, L, W],
      labels: ['Top', 'Right', 'Bottom', 'Left'],
      area: L * W,
      toScale: true,
      warnings,
    };
  }
  if (shape.kind === 'l-shape') {
    const L = clampN(shape.lengthM, 0, 5000), W = clampN(shape.widthM, 0, 5000);
    if (L <= 0 || W <= 0) return { vertices: [], lengths: [], labels: [], area: null, toScale: true, warnings: ['Enter an overall length and width greater than 0.'] };
    let cl = clampN(shape.cutLengthM, 0, L), cw = clampN(shape.cutWidthM, 0, W);
    if (cl <= 0 || cw <= 0 || cl >= L || cw >= W) {
      warnings.push('The cut-out must be smaller than the overall length and width; it was adjusted to fit.');
      cl = cl <= 0 || cl >= L ? L / 3 : cl;
      cw = cw <= 0 || cw >= W ? W / 3 : cw;
    }
    const v: Pt[] = [
      { x: 0, y: 0 }, { x: L - cl, y: 0 }, { x: L - cl, y: cw }, { x: L, y: cw }, { x: L, y: W }, { x: 0, y: W },
    ];
    const lengths = v.map((p, i) => dist(p, v[(i + 1) % v.length]));
    return { vertices: v, lengths, labels: ['Top', 'Cut-out side', 'Cut-out top', 'Right', 'Bottom', 'Left'], area: L * W - cl * cw, toScale: true, warnings };
  }
  // Irregular: a schematic polygon with equal turning angles and the entered side lengths,
  // closed by spreading the closing error in proportion to distance (Bowditch adjustment).
  const raw = (shape.sidesM ?? []).slice(0, MAX_IRREGULAR_SIDES).map((s) => clampN(s, 0, 5000));
  if ((shape.sidesM ?? []).length > MAX_IRREGULAR_SIDES) warnings.push(`Only the first ${MAX_IRREGULAR_SIDES} sides are used.`);
  const sides = raw.filter((s) => s > 0);
  if (sides.length < 3) return { vertices: [], lengths: [], labels: [], area: null, toScale: false, warnings: [...warnings, 'Enter at least 3 side lengths greater than 0.'] };
  const total = sides.reduce((a, b) => a + b, 0);
  if (Math.max(...sides) >= total - Math.max(...sides)) warnings.push('The longest side is as long as all the others together, so these lengths cannot close a boundary; please check them.');
  const n = sides.length;
  const pts: Pt[] = [{ x: 0, y: 0 }];
  const cum: number[] = [0];
  for (let i = 0; i < n; i++) {
    const th = (i * 2 * Math.PI) / n;
    const p = pts[i];
    pts.push({ x: p.x + sides[i] * Math.cos(th), y: p.y + sides[i] * Math.sin(th) });
    cum.push(cum[i] + sides[i]);
  }
  const err = pts[n];
  const v = pts.slice(0, n).map((p, i) => ({ x: p.x - (err.x * cum[i]) / total, y: p.y - (err.y * cum[i]) / total }));
  return { vertices: v, lengths: sides, labels: sides.map((_, i) => `Side ${i + 1}`), area: null, toScale: false, warnings };
}

function emptyResult(fence: FenceResult, warnings: string[]): PlannerResult {
  return {
    perimeterM: 0, areaM2: null, corners: 0, convexCorners: 0, totalGateWidthM: 0, electrifiedM: 0, toScale: true,
    vertices: [], sides: [], gates: [], zoneRuns: [], zoneLengthsM: [], zoneSplits: [], strainPosts: [], supports: [], signs: [],
    energiser: null, earthSpikes: [], recorder: null, cameras: [], fence, cctv: null, bom: [], assumptions: [...fence.assumptions], warnings,
  };
}

export function planProperty(input: PlannerInput): PlannerResult {
  const g = geometry(input.shape);
  const fenceType: FenceType = input.fenceType === 'free-standing' ? 'free-standing' : 'wall-top';
  const strands = Math.round(clampN(input.strands, 1, 40));
  const zones = Math.round(clampN(input.zones, 1, 32));
  const warnings = [...g.warnings];
  const n = g.vertices.length;
  if (n < 3) {
    return emptyResult(fenceMaterials({ perimeterM: 0, strands, type: fenceType, corners: 0, gates: 0, zones }), warnings);
  }

  // ── Sides and perimeter parametrisation (s = real metres along the boundary from vertex 0) ──
  const sides: Side[] = [];
  let acc = 0;
  for (let i = 0; i < n; i++) {
    sides.push({ index: i, label: g.labels[i], lengthM: g.lengths[i], from: g.vertices[i], to: g.vertices[(i + 1) % n], start: acc });
    acc += g.lengths[i];
  }
  const P = acc;
  const wrap = (s: number) => ((s % P) + P) % P;
  const sideAt = (s: number) => {
    const w = wrap(s);
    for (let i = n - 1; i >= 0; i--) if (w >= sides[i].start) return sides[i];
    return sides[0];
  };
  const pointAt = (s: number): PerimeterPt => {
    const w = wrap(s);
    const sd = sideAt(w);
    const p = lerp(sd.from, sd.to, sd.lengthM > 0 ? (w - sd.start) / sd.lengthM : 0);
    return { x: p.x, y: p.y, s: w };
  };
  const path = (s0: number, s1: number): Pt[] => {
    const pts: Pt[] = [pointAt(s0)];
    for (let k = 0; k < 2 * n; k++) {
      const c = sides[k % n].start + Math.floor(k / n) * P;
      if (c > s0 + 1e-9 && c < s1 - 1e-9) pts.push(sides[k % n].from);
    }
    pts.push(pointAt(s1));
    return pts.map((p) => ({ x: p.x, y: p.y }));
  };

  const signedArea = polygonArea(g.vertices);
  const bbox = g.vertices.reduce((b, p) => ({ minX: Math.min(b.minX, p.x), maxX: Math.max(b.maxX, p.x), minY: Math.min(b.minY, p.y), maxY: Math.max(b.maxY, p.y) }), { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity });
  const size = Math.max(bbox.maxX - bbox.minX, bbox.maxY - bbox.minY, 1);
  const inwardNormal = (sd: Side): Pt => {
    const dx = sd.to.x - sd.from.x, dy = sd.to.y - sd.from.y;
    const len = Math.hypot(dx, dy) || 1;
    let nx = -dy / len, ny = dx / len;
    const mid = lerp(sd.from, sd.to, 0.5);
    if (!pointInPolygon({ x: mid.x + nx * size * 0.01, y: mid.y + ny * size * 0.01 }, g.vertices)) { nx = -nx; ny = -ny; }
    return { x: nx, y: ny };
  };

  // ── Gates: main gate centred on the chosen side, others round the following sides ──
  const gateCount = Math.round(clampN(input.gates, 0, 20));
  const gateWidth = clampN(input.gateWidthM, 0, 50);
  const mainSide = Math.round(clampN(input.mainGateSide, 0, n - 1));
  const perSide = new Map<number, number>();
  for (let k = 0; k < gateCount; k++) perSide.set((mainSide + k) % n, (perSide.get((mainSide + k) % n) ?? 0) + 1);
  const gates: Gate[] = [];
  let clamped = false;
  const seen = new Map<number, number>();
  for (let k = 0; k < gateCount && gateWidth > 0; k++) {
    const si = (mainSide + k) % n;
    const sd = sides[si];
    const cnt = perSide.get(si) ?? 1;
    const j = seen.get(si) ?? 0;
    seen.set(si, j + 1);
    const maxW = (0.8 * sd.lengthM * (cnt === 1 ? 2 : 1)) / (cnt + 1);
    const w = Math.min(gateWidth, maxW);
    if (w < gateWidth - 1e-9) clamped = true;
    const c = sd.start + (sd.lengthM * (j + 1)) / (cnt + 1);
    const s0 = c - w / 2, s1 = c + w / 2;
    gates.push({ s0, s1, side: si, centre: pointAt(c), a: pointAt(s0), b: pointAt(s1), widthM: w, main: k === 0 });
  }
  if (gateCount > 0 && gateWidth <= 0) warnings.push('Gate width is 0, so the gates are not drawn or deducted.');
  if (clamped) warnings.push('A gate was wider than its side allows and was narrowed on the plan; check the gate widths.');
  gates.sort((a, b) => a.s0 - b.s0);
  const totalGateWidthM = gates.reduce((a, gt) => a + gt.widthM, 0);
  const electrifiedM = Math.max(0, P - totalGateWidthM);
  const inGate = (s: number) => { const w = wrap(s); return gates.some((gt) => w > gt.s0 + 1e-9 && w < gt.s1 - 1e-9); };

  // Fence runs between gates (end may exceed P when wrapping past vertex 0).
  const runs: Array<{ s0: number; s1: number }> = [];
  if (gates.length === 0) runs.push({ s0: 0, s1: P });
  else {
    for (let k = 0; k < gates.length; k++) {
      const a = gates[k].s1;
      const b = k + 1 < gates.length ? gates[k + 1].s0 : gates[0].s0 + P;
      if (b - a > 1e-9) runs.push({ s0: a, s1: b });
    }
  }
  const eToS = (e: number): number => {
    let rem = e;
    for (const r of runs) {
      const len = r.s1 - r.s0;
      if (rem <= len + 1e-9) return r.s0 + Math.min(rem, len);
      rem -= len;
    }
    const last = runs[runs.length - 1];
    return last ? last.s1 : 0;
  };

  // ── Zones: equal lengths of electrified fence ──
  const zoneLen = electrifiedM / zones;
  const zoneRuns: Array<{ zone: number; points: Pt[] }> = [];
  for (let z = 0; z < zones && electrifiedM > 0; z++) {
    const e0 = z * zoneLen, e1 = (z + 1) * zoneLen;
    let eAcc = 0;
    for (const r of runs) {
      const len = r.s1 - r.s0;
      const a = Math.max(e0, eAcc), b = Math.min(e1, eAcc + len);
      if (b - a > 1e-9) zoneRuns.push({ zone: z, points: path(r.s0 + (a - eAcc), r.s0 + (b - eAcc)) });
      eAcc += len;
    }
  }
  const zoneSplits = electrifiedM > 0 ? Array.from({ length: zones - 1 }, (_, k) => pointAt(eToS((k + 1) * zoneLen))) : [];

  // ── Strain posts: corners, both sides of each gate, and at most every DEFAULT_STRAIN_SPACING_M ──
  const anchors = Array.from(new Set([...sides.map((s) => s.start), ...gates.flatMap((gt) => [wrap(gt.s0), wrap(gt.s1)])].map((s) => r2(s) % r2(P)))).sort((a, b) => a - b);
  const strainS: number[] = [];
  for (let k = 0; k < anchors.length; k++) {
    const a = anchors[k];
    const b = k + 1 < anchors.length ? anchors[k + 1] : anchors[0] + P;
    strainS.push(a);
    const len = b - a;
    if (len <= 0 || inGate((a + b) / 2)) continue;
    const extra = Math.ceil(len / DEFAULT_STRAIN_SPACING_M - 1e-9) - 1;
    for (let j = 1; j <= extra; j++) strainS.push(wrap(a + (len * j) / (extra + 1)));
  }
  strainS.sort((a, b) => a - b);
  const strainPosts = strainS.map(pointAt);

  // ── Intermediate supports between strain posts at the default spacing ──
  const spacing = DEFAULT_SPACING_M[fenceType];
  const supports: PerimeterPt[] = [];
  for (let k = 0; k < strainS.length; k++) {
    const a = strainS[k];
    const b = k + 1 < strainS.length ? strainS[k + 1] : strainS[0] + P;
    const len = b - a;
    if (len <= 0 || inGate((a + b) / 2)) continue;
    const cnt = Math.ceil(len / spacing - 1e-9) - 1;
    for (let j = 1; j <= cnt; j++) supports.push(pointAt(a + (len * j) / (cnt + 1)));
  }

  // ── Warning signs: equally spaced along the electrified fence, never more than the interval apart ──
  const signCount = electrifiedM > 0 ? Math.max(1, Math.ceil(electrifiedM / WARNING_SIGN_INTERVAL_M)) : 0;
  const signs = Array.from({ length: signCount }, (_, k) => pointAt(eToS(((k + 0.5) * electrifiedM) / signCount)));

  // ── Energiser, earth field and recorder near the main gate, inside the property ──
  const mainGate = gates.find((gt) => gt.main);
  const ctrlSide = sides[mainGate ? mainGate.side : mainSide];
  const nIn = inwardNormal(ctrlSide);
  const off = clampN(size * 0.06, 1.5, 6);
  const ctrlS = mainGate ? mainGate.s0 - Math.min(off, (mainGate.s0 - ctrlSide.start) * 0.5) : ctrlSide.start + ctrlSide.lengthM / 2;
  const ctrlFence = pointAt(ctrlS);
  const energiser: Pt = { x: ctrlFence.x + nIn.x * off, y: ctrlFence.y + nIn.y * off };
  const fence = fenceMaterials({ perimeterM: electrifiedM, strands, type: fenceType, corners: n, gates: gates.length, zones });
  const dir = (() => { const dx = ctrlSide.to.x - ctrlSide.from.x, dy = ctrlSide.to.y - ctrlSide.from.y, l = Math.hypot(dx, dy) || 1; return { x: dx / l, y: dy / l }; })();
  const spikesShown = Math.min(fence.earthSpikes, 12);
  const spikeGap = off * 0.6;
  // Rows of up to 6 spikes, set back from the energiser and running away from the gate.
  const earthSpikes: Pt[] = Array.from({ length: spikesShown }, (_, k) => {
    const along = spikeGap * (k % 6);
    const inward = off * 0.9 + spikeGap * 0.6 * Math.floor(k / 6);
    return { x: energiser.x - dir.x * along + nIn.x * inward, y: energiser.y - dir.y * along + nIn.y * inward };
  });
  const recorder: Pt = { x: energiser.x + dir.x * off * 1.2, y: energiser.y + dir.y * off * 1.2 };

  // ── Cameras: one per outside corner aimed along the fence, one per gate aimed out through it ──
  const cameras: CameraSpot[] = [];
  let convexCorners = 0;
  for (let i = 0; i < n; i++) {
    const prev = g.vertices[(i - 1 + n) % n], cur = g.vertices[i], nxt = g.vertices[(i + 1) % n];
    const cross = (cur.x - prev.x) * (nxt.y - cur.y) - (cur.y - prev.y) * (nxt.x - cur.x);
    if (Math.sign(cross) !== Math.sign(signedArea) || cross === 0) continue;
    convexCorners++;
    if (!input.includeCctv) continue;
    const sd = sides[i];
    const aim = (Math.atan2(sd.to.y - sd.from.y, sd.to.x - sd.from.x) * 180) / Math.PI;
    const inA = inwardNormal(sides[(i - 1 + n) % n]), inB = inwardNormal(sd);
    const inset = size * 0.012;
    const pos = { x: cur.x + (inA.x + inB.x) * inset, y: cur.y + (inA.y + inB.y) * inset };
    cameras.push({ ...pos, kind: 'corner', aimDeg: aim, fovDeg: PLAN_FOV_DEG, rangeM: Math.min(sd.lengthM * 0.9, 40), cableM: 0, label: `Corner camera ${cameras.length + 1}, looking along ${sd.label.toLowerCase()}` });
  }
  if (input.includeCctv) {
    for (const gt of gates) {
      const nG = inwardNormal(sides[gt.side]);
      const back = clampN(size * 0.05, 2, 5);
      const pos = { x: gt.centre.x + nG.x * back, y: gt.centre.y + nG.y * back };
      cameras.push({ ...pos, kind: 'gate', aimDeg: (Math.atan2(-nG.y, -nG.x) * 180) / Math.PI, fovDeg: PLAN_FOV_DEG, rangeM: Math.min(12, size * 0.4 + back), cableM: 0, label: `${gt.main ? 'Main gate' : 'Gate'} camera, looking out through the gate` });
    }
    for (const c of cameras) c.cableM = dist(c, recorder) * CABLE_SLACK_FACTOR + CABLE_TERMINATION_M;
  }

  // ── CCTV quantities via cctvStorage ──
  let cctv: CctvPlan | null = null;
  if (input.includeCctv) {
    const rates = TYPICAL_BITRATE_MBPS[input.resolution] ?? TYPICAL_BITRATE_MBPS['4MP'];
    const bitrateMbps = input.codec === 'h264' ? rates.h264 : rates.h265;
    const count = cameras.length;
    const storage = cctvStorage({ cameras: count, bitrateMbps, hoursPerDay: 24, retentionDays: clampN(input.retentionDays, 0, 365), allowancePct: STORAGE_ALLOWANCE_PCT });
    cctv = {
      cameras: count,
      bitrateMbps,
      storage,
      recorderChannels: roundUpTo(RECORDER_CHANNELS, count),
      poePorts: count,
      switchPorts: roundUpTo(POE_SWITCH_SIZES, count),
      cat6M: Math.ceil(cameras.reduce((a, c) => a + c.cableM, 0)),
    };
  }

  // ── Bill of quantities (no prices) ──
  const bom: BomLine[] = [
    { section: 'Electric fence', item: 'Fence wire', qty: fence.wireM, unit: 'm', note: `${strands} strands` },
    { section: 'Electric fence', item: fenceType === 'wall-top' ? 'Intermediate wall-top brackets' : 'Intermediate posts', qty: fence.intermediateSupports, unit: 'pcs' },
    { section: 'Electric fence', item: 'Strain / corner supports', qty: fence.strainSupports, unit: 'pcs' },
    { section: 'Electric fence', item: 'Insulators', qty: fence.insulators, unit: 'pcs' },
    { section: 'Electric fence', item: 'Tensioners', qty: fence.tensioners, unit: 'pcs' },
    { section: 'Electric fence', item: 'Warning signs', qty: fence.warningSigns, unit: 'pcs' },
    { section: 'Electric fence', item: 'Energiser', qty: 1, unit: 'unit', note: `${zones} zone${zones > 1 ? 's' : ''}; rating chosen from the manufacturer’s data` },
    { section: 'Electric fence', item: 'Earth spikes', qty: fence.earthSpikes, unit: 'pcs' },
    { section: 'Electric fence', item: 'HT cable (under-gate runs and leads)', qty: fence.htCableM, unit: 'm' },
    { section: 'Electric fence', item: 'Gate contacts', qty: fence.gateContacts, unit: 'pcs' },
  ];
  if (cctv) {
    bom.push(
      { section: 'CCTV', item: 'Cameras', qty: cctv.cameras, unit: 'pcs', note: `${convexCorners} corner + ${gates.length} gate` },
      { section: 'CCTV', item: 'Network video recorder', qty: cctv.recorderChannels > 0 ? 1 : 0, unit: 'unit', note: `${cctv.recorderChannels} channels` },
      { section: 'CCTV', item: 'Surveillance hard drives', qty: cctv.storage.suggestedDrives.count, unit: 'pcs', note: cctv.storage.suggestedDrives.count ? `${cctv.storage.suggestedDrives.sizeTB} TB each` : undefined },
      { section: 'CCTV', item: 'PoE switch ports', qty: cctv.poePorts, unit: 'ports', note: cctv.switchPorts ? `${cctv.switchPorts}-port PoE switch, or a recorder with built-in PoE` : undefined },
      { section: 'CCTV', item: 'Cat6 outdoor cable', qty: cctv.cat6M, unit: 'm' },
      { section: 'CCTV', item: 'RJ45 connectors', qty: cctv.cameras * 2, unit: 'pcs', note: 'two per camera run' },
    );
  }

  const assumptions = [
    ...fence.assumptions,
    `Electrified length = perimeter − gate openings (${r2(P)} m − ${r2(totalGateWidthM)} m).`,
    `Zones are split into equal lengths of about ${r2(zoneLen)} m.`,
    'Positions on the plan are indicative. The quantity list uses the estimate formula, which counts section ends, corners and gate sides separately, so counts can differ slightly from the marks on the plan.',
    'Energiser, earth field and recorder are placed inside the property beside the main gate; the survey picks the actual spot (power, shelter, earth conditions).',
    ...(g.toScale ? [] : ['Irregular plot: the plan is schematic, not to scale, because side lengths alone do not fix the shape; area is not calculated and cable lengths are approximate.']),
    ...(cctv ? [
      `One camera per outside corner looking along the fence, and one per gate. Field-of-view wedges on the plan are illustrative (${PLAN_FOV_DEG}°).`,
      `Storage: ${cctv.cameras} cameras × ${cctv.bitrateMbps} Mbps typical bitrate, 24 h a day, ${clampN(input.retentionDays, 0, 365)} days, plus ${STORAGE_ALLOWANCE_PCT} % spare (decimal TB).`,
      `Cat6 per camera = straight-line distance to the recorder × ${CABLE_SLACK_FACTOR} (routing) + ${CABLE_TERMINATION_M} m (drops and terminations).`,
      'Recorder channels rounded up to 4, 8, 16 or 32; PoE ports one per camera.',
    ] : []),
  ];

  return {
    perimeterM: P,
    areaM2: g.area,
    corners: n,
    convexCorners,
    totalGateWidthM,
    electrifiedM,
    toScale: g.toScale,
    vertices: g.vertices,
    sides,
    gates,
    zoneRuns,
    zoneLengthsM: electrifiedM > 0 ? Array.from({ length: zones }, () => zoneLen) : [],
    zoneSplits,
    strainPosts,
    supports,
    signs,
    energiser,
    earthSpikes,
    recorder: input.includeCctv ? recorder : null,
    cameras,
    fence,
    cctv,
    bom,
    assumptions,
    warnings,
  };
}

/** Plain-text materials list for copying. */
export function materialsText(r: PlannerResult): string {
  const lines: string[] = [
    'EmersonEIMS property plan: estimated materials (no prices; confirmed by a site survey)',
    `Perimeter ${r2(r.perimeterM)} m; electrified ${r2(r.electrifiedM)} m; ${r.corners} corners; ${r.gates.length} gate${r.gates.length === 1 ? '' : 's'}${r.areaM2 != null ? `; area ${r2(r.areaM2)} m²` : ''}`,
  ];
  for (const section of ['Electric fence', 'CCTV'] as const) {
    const items = r.bom.filter((b) => b.section === section);
    if (!items.length) continue;
    lines.push('', section.toUpperCase());
    for (const b of items) lines.push(`- ${b.item}: ${b.qty} ${b.unit}${b.note ? ` (${b.note})` : ''}`);
  }
  lines.push('', 'Assumptions');
  for (const a of r.assumptions) lines.push(`- ${a}`);
  return lines.join('\n');
}
