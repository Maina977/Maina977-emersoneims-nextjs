/**
 * Building Suite Pro Stage 3: element recognition (2026-12-11).
 *
 * Proposes building elements from what a sheet already holds: line work (vector
 * PDF, DXF, or lines traced on a scan by lib/qs/rasterLines), text (vector text or
 * OCR words), closed outlines, circles and named blocks. Every element is a
 * PROPOSAL with a status label ('clear match' / 'check' / 'unclear'), never a
 * percentage. The customer selects, corrects, excludes or confirms each one on the
 * drawing; only confirmed elements become measurements.
 *
 * Methods (all deterministic, no machine learning, nothing leaves the browser):
 * - Walls: two parallel lines whose spacing is a plausible wall thickness
 *   (default 75–450 mm) and that run alongside each other for at least 300 mm.
 *   Each line keeps only its nearest partners, so the gap between two walls is not
 *   taken for a wall. Collinear pieces of the same thickness are joined across gaps
 *   up to 3 m, and each gap wider than a joint is reported as an opening, so wall
 *   lengths are measured over openings (openings are deducted separately, the usual
 *   QS convention). At a free end the centreline stops with the faces; where the
 *   outer face runs on (a corner), the centreline is extended by up to half the
 *   thickness, so a closed rectangle gives the centreline girth: 2 × (L + W) with
 *   L and W the centreline dimensions.
 *   A thick filled band (a solid-filled wall on a scan) is taken as a wall directly.
 * - Door and window marks: text like D1, W2, DW3, FD1 (case-insensitive).
 * - Rooms: room names from a fixed word list; the smallest closed outline round
 *   the name gives the area. A printed area next to the name is compared.
 * - Columns: circles 150–900 mm across, and closed rectangles with sides 150–900 mm.
 * - Symbols: named DXF blocks (sockets, lights, doors…), counted by name.
 */
import type { Pt } from './takeoff';

export const RECOGNISE_VERSION = 'qs-recognise 1.0.0 (2026-12-11)';

export type RecognitionStatus = 'clear match' | 'check' | 'unclear';
export type ElementKind = 'wall' | 'opening' | 'room' | 'column' | 'mark' | 'symbol';
export type TextStatus = 'read clearly' | 'check' | 'unclear';

export interface RecogniseInput {
  /** All in sheet units. */
  segments: Array<{ a: Pt; b: Pt; layer?: string }>;
  texts: Array<{ at: Pt; text: string; status?: TextStatus }>;
  closed?: Array<{ pts: Pt[]; layer?: string }>;
  circles?: Array<{ c: Pt; r: number; layer?: string }>;
  inserts?: Array<{ name: string; at: Pt; layer?: string }>;
  /** Thick filled strokes from a scan: centreline and thickness in sheet units. */
  bands?: Array<{ a: Pt; b: Pt; thickness: number }>;
  /** True when the line work was traced from a scan: every wall is then "check", never "clear match"
   *  (on a real 1968 scan, the two stringers of entrance steps were otherwise proposed as a clear wall). */
  traced?: boolean;
  metresPerUnit: number;
}
export interface RecogniseOptions {
  minWallM: number; maxWallM: number; minRunM: number; maxOpeningM: number; angleTolDeg: number;
}
export const DEFAULT_OPTIONS: RecogniseOptions = { minWallM: 0.075, maxWallM: 0.45, minRunM: 0.3, maxOpeningM: 3.0, angleTolDeg: 1 };

export interface RecognisedElement {
  id: string;
  kind: ElementKind;
  label: string;
  status: RecognitionStatus;
  /** Why it has this status, in plain words. */
  reason: string;
  /** Wall centreline or opening span (sheet units). */
  line?: [Pt, Pt];
  /** Room outline or column outline (sheet units). */
  poly?: Pt[];
  /** Position of a mark, symbol, room name or circular column. */
  at?: Pt;
  thicknessM?: number;
  lengthM?: number;
  widthM?: number;
  areaM2?: number;
  printedAreaM2?: number;
  /** Door/window mark, room name or block name. */
  name?: string;
  /** For openings: the wall they are in. */
  wallId?: string;
}

export class RecogniseError extends Error {}

const r3 = (x: number) => Math.round(x * 1000) / 1000;
const r2 = (x: number) => Math.round(x * 100) / 100;

// ---------------------------------------------------------------- walls
interface Line { i: number; th: number; u: Pt; n: Pt; rho: number; t0: number; t1: number; len: number }
interface Piece { th: number; u: Pt; n: Pt; rho: number; s0: number; s1: number; faceMin: number; faceMax: number; T: number; skew: number; band?: boolean }

function toLine(i: number, a: Pt, b: Pt): Line {
  let th = Math.atan2(b.y - a.y, b.x - a.x);
  if (th < 0) th += Math.PI;
  if (th >= Math.PI - 1e-12) th -= Math.PI;
  const u = { x: Math.cos(th), y: Math.sin(th) }, n = { x: -u.y, y: u.x };
  const ta = u.x * a.x + u.y * a.y, tb = u.x * b.x + u.y * b.y;
  return { i, th, u, n, rho: (n.x * (a.x + b.x) + n.y * (a.y + b.y)) / 2, t0: Math.min(ta, tb), t1: Math.max(ta, tb), len: Math.hypot(b.x - a.x, b.y - a.y) };
}
const dot = (p: Pt, q: Pt) => p.x * q.x + p.y * q.y;

/** Pairs of parallel face lines → wall pieces (sheet units). */
function pairFaces(segs: Array<{ a: Pt; b: Pt }>, mpu: number, o: RecogniseOptions): { pieces: Piece[]; truncated: boolean } {
  const minT = o.minWallM / mpu, maxT = o.maxWallM / mpu, minRun = o.minRunM / mpu, tol = (o.angleTolDeg * Math.PI) / 180;
  let lines = segs.map((s, i) => toLine(i, s.a, s.b)).filter((l) => l.len >= minRun);
  const truncated = lines.length > 60_000;
  if (truncated) lines = lines.sort((p, q) => q.len - p.len).slice(0, 60_000);
  // Bucket by angle (wrapping 180° → 0°), compare each bucket with the next one.
  const nb = Math.max(1, Math.round(Math.PI / tol));
  const bucket = new Map<number, Line[]>();
  for (const l of lines) { const k = Math.round(l.th / tol) % nb; (bucket.get(k) ?? bucket.set(k, []).get(k)!).push(l); }
  const cand = new Map<string, { i: Line; j: Line; d: number; s0: number; s1: number; skew: number }>();
  const nearest = new Map<number, number>();
  for (const [k, own] of bucket) {
    const pool = [...own, ...(bucket.get((k + 1) % nb) ?? [])];
    const th = k * tol, nk = { x: -Math.sin(th), y: Math.cos(th) };
    const keyed = pool.map((l) => ({ l, r: nk.x * (l.u.x * (l.t0 + l.t1) / 2 + l.n.x * l.rho) + nk.y * (l.u.y * (l.t0 + l.t1) / 2 + l.n.y * l.rho) })).sort((p, q) => p.r - q.r);
    for (let a = 0; a < keyed.length; a++) {
      const A = keyed[a].l;
      for (let b = a + 1; b < keyed.length && keyed[b].r - keyed[a].r <= maxT * 1.5 + 1e-9; b++) {
        const B = keyed[b].l;
        if (A.i === B.i) continue;
        let dth = Math.abs(A.th - B.th); if (dth > Math.PI / 2) dth = Math.PI - dth;
        if (dth > tol) continue;
        // B in A's frame.
        const sa = segs[B.i].a, sb = segs[B.i].b;
        const ra = dot(A.n, sa), rb = dot(A.n, sb), ta = dot(A.u, sa), tb = dot(A.u, sb);
        const d = Math.abs((ra + rb) / 2 - A.rho);
        if (d < minT || d > maxT) continue;
        const s0 = Math.max(A.t0, Math.min(ta, tb)), s1 = Math.min(A.t1, Math.max(ta, tb));
        if (s1 - s0 < minRun) continue;
        const key = A.i < B.i ? `${A.i}|${B.i}` : `${B.i}|${A.i}`;
        if (!cand.has(key)) cand.set(key, { i: A, j: B, d, s0, s1, skew: dth });
        nearest.set(A.i, Math.min(nearest.get(A.i) ?? Infinity, d));
        nearest.set(B.i, Math.min(nearest.get(B.i) ?? Infinity, d));
      }
    }
  }
  const slack = 0.01 / mpu;
  const pieces: Piece[] = [];
  for (const { i, j, d, s0, s1, skew } of cand.values()) {
    if (d > nearest.get(i.i)! + slack || d > nearest.get(j.i)! + slack) continue; // not each other's nearest partner
    const sa = segs[j.i].a, sb = segs[j.i].b;
    const rj = (dot(i.n, sa) + dot(i.n, sb)) / 2, tj0 = Math.min(dot(i.u, sa), dot(i.u, sb)), tj1 = Math.max(dot(i.u, sa), dot(i.u, sb));
    pieces.push({ th: i.th, u: i.u, n: i.n, rho: (i.rho + rj) / 2, s0, s1, faceMin: Math.min(i.t0, tj0), faceMax: Math.max(i.t1, tj1), T: d, skew });
  }
  return { pieces, truncated };
}

function bandPieces(bands: NonNullable<RecogniseInput['bands']>, mpu: number, o: RecogniseOptions): Piece[] {
  const ok = bands.filter((b) => b.thickness * mpu >= o.minWallM && b.thickness * mpu <= o.maxWallM).map((b) => ({ b, l: toLine(0, b.a, b.b) }));
  // Inside the rectangle of another band that crosses this one (tolerance 1.5 units for pixel rounding)?
  const inOther = (self: number, p: Pt) => ok.find(({ b, l }, k) => {
    if (k === self) return false;
    let dth = Math.abs(l.th - ok[self].l.th); if (dth > Math.PI / 2) dth = Math.PI - dth;
    if (dth < Math.PI / 4) return false;
    const s = dot(l.u, p), r = dot(l.n, p);
    return s >= l.t0 - 1.5 && s <= l.t1 + 1.5 && Math.abs(r - l.rho) <= b.thickness / 2 + 1.5;
  });
  return ok.map(({ b, l }, k) => {
    // A traced band runs through the dark pixels of any band it meets, so its ends lie inside the crossing band.
    // - L corner (the crossing band also ends there): trim back by half its thickness, to the centreline, so a closed
    //   rectangle gives the centreline girth.
    // - T junction (the crossing band runs on): trim back by its full thickness, to its near face, which is how a
    //   joining wall is measured.
    const trim = (p: Pt) => {
      const c = inOther(k, p);
      if (!c) return 0;
      const s = dot(c.l.u, p), atEnd = s - c.l.t0 <= c.b.thickness + 1.5 || c.l.t1 - s <= c.b.thickness + 1.5;
      return atEnd ? c.b.thickness / 2 : c.b.thickness;
    };
    const s0 = l.t0 + trim({ x: l.u.x * l.t0 + l.n.x * l.rho, y: l.u.y * l.t0 + l.n.y * l.rho });
    const s1 = l.t1 - trim({ x: l.u.x * l.t1 + l.n.x * l.rho, y: l.u.y * l.t1 + l.n.y * l.rho });
    return { th: l.th, u: l.u, n: l.n, rho: l.rho, s0, s1, faceMin: s0, faceMax: s1, T: b.thickness, skew: 0, band: true };
  }).filter((p) => (p.s1 - p.s0) * mpu >= o.minRunM);
}

interface Wall { pieces: Piece[]; T: number; u: Pt; n: Pt; rho: number; s0: number; s1: number; ext0: number; ext1: number; gaps: Array<[number, number]>; skew: number; band: boolean }

function mergePieces(pieces: Piece[], mpu: number, o: RecogniseOptions): Wall[] {
  const tol = (o.angleTolDeg * Math.PI) / 180, maxGap = o.maxOpeningM / mpu;
  const parent = pieces.map((_, i) => i);
  const find = (x: number): number => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  for (let a = 0; a < pieces.length; a++) for (let b = a + 1; b < pieces.length; b++) {
    const P = pieces[a], Q = pieces[b];
    let dth = Math.abs(P.th - Q.th); if (dth > Math.PI / 2) dth = Math.PI - dth;
    if (dth > tol) continue;
    if (Math.abs(P.T - Q.T) * mpu > 0.01) continue;
    const mid = { x: Q.u.x * (Q.s0 + Q.s1) / 2 + Q.n.x * Q.rho, y: Q.u.y * (Q.s0 + Q.s1) / 2 + Q.n.y * Q.rho };
    if (Math.abs(dot(P.n, mid) - P.rho) > Math.max(0.02 / mpu, 0.1 * P.T)) continue;
    // Q's interval in P's frame.
    const q0 = dot(P.u, { x: Q.u.x * Q.s0 + Q.n.x * Q.rho, y: Q.u.y * Q.s0 + Q.n.y * Q.rho });
    const q1 = dot(P.u, { x: Q.u.x * Q.s1 + Q.n.x * Q.rho, y: Q.u.y * Q.s1 + Q.n.y * Q.rho });
    const lo = Math.min(q0, q1), hi = Math.max(q0, q1);
    const gap = Math.max(lo - P.s1, P.s0 - hi);
    if (gap > maxGap) continue;
    parent[find(a)] = find(b);
  }
  const groups = new Map<number, Piece[]>();
  pieces.forEach((p, i) => { const r = find(i); (groups.get(r) ?? groups.set(r, []).get(r)!).push(p); });
  const walls: Wall[] = [];
  for (const g of groups.values()) {
    const ref = g.reduce((m, p) => (p.s1 - p.s0 > m.s1 - m.s0 ? p : m));
    // Every piece in the reference frame.
    const iv = g.map((p) => {
      const at = (s: number) => dot(ref.u, { x: p.u.x * s + p.n.x * p.rho, y: p.u.y * s + p.n.y * p.rho });
      const a = at(p.s0), b = at(p.s1), fa = at(p.faceMin), fb = at(p.faceMax);
      return { lo: Math.min(a, b), hi: Math.max(a, b), flo: Math.min(fa, fb), fhi: Math.max(fa, fb), p };
    }).sort((x, y) => x.lo - y.lo);
    const T = g.reduce((s, p) => s + p.T * (p.s1 - p.s0), 0) / g.reduce((s, p) => s + (p.s1 - p.s0), 0);
    const joint = Math.max(T, 0.05 / mpu);
    const gaps: Array<[number, number]> = [];
    let end = iv[0].hi;
    for (const x of iv.slice(1)) { if (x.lo - end > joint) gaps.push([end, x.lo]); end = Math.max(end, x.hi); }
    const s0 = iv[0].lo, s1 = end;
    const first = iv[0], last = iv.reduce((m, x) => (x.hi > m.hi ? x : m));
    const half = T / 2;
    const ext0 = first.p.band ? 0 : Math.min(half, Math.max(0, s0 - first.flo));
    const ext1 = last.p.band ? 0 : Math.min(half, Math.max(0, last.fhi - s1));
    const rho = g.reduce((s, p) => s + (dot(ref.n, { x: p.u.x * (p.s0 + p.s1) / 2 + p.n.x * p.rho, y: p.u.y * (p.s0 + p.s1) / 2 + p.n.y * p.rho })) * (p.s1 - p.s0), 0) / g.reduce((s, p) => s + (p.s1 - p.s0), 0);
    walls.push({ pieces: g, T, u: ref.u, n: ref.n, rho, s0, s1, ext0, ext1, gaps, skew: Math.max(...g.map((p) => p.skew)), band: g.every((p) => p.band) });
  }
  return walls;
}

// ---------------------------------------------------------------- text
const MARK_RE = /^(D|W|DW|WD|FD|SD|GD|V|RS)[-\s]?(\d{1,3}[A-Z]?)$/i;
export function doorWindowMark(text: string): string | null {
  const m = MARK_RE.exec(text.trim());
  return m ? `${m[1].toUpperCase()}${m[2].toUpperCase()}` : null;
}
const ROOM_WORDS = ['MASTER BEDROOM', 'BEDROOM', 'BED', 'KITCHEN', 'LOUNGE', 'LIVING', 'SITTING', 'DINING', 'BATHROOM', 'BATH', 'WC', 'TOILET', 'SHOWER', 'ENSUITE', 'EN-SUITE', 'STORE', 'CORRIDOR', 'PASSAGE', 'LOBBY', 'FOYER', 'ENTRANCE', 'HALL', 'VERANDAH', 'VERANDA', 'PORCH', 'BALCONY', 'TERRACE', 'STUDY', 'OFFICE', 'LAUNDRY', 'GARAGE', 'PANTRY', 'DSQ', 'SERVANT', 'GUEST', 'FAMILY', 'MEETING', 'RECEPTION', 'CLASSROOM', 'WARD', 'SHOP', 'STAIRS', 'STAIRCASE'];
/** A room name if the text is one (or starts with one, as "BEDROOM 2"); null otherwise. */
export function roomName(text: string): string | null {
  const t = text.trim().toUpperCase().replace(/\s+/g, ' ');
  if (t.length > 30) return null;
  for (const w of ROOM_WORDS) if (t === w || t.startsWith(`${w} `) || t.startsWith(`${w}.`)) return t;
  return null;
}
const AREA_RE = /(\d{1,4}(?:[.,]\d{1,2})?)\s*(?:m2|m²|sq\.?\s?m|sqm)(?![A-Za-z0-9])/i;
export function printedArea(text: string): number | null {
  const m = AREA_RE.exec(text);
  return m ? Number(m[1].replace(',', '.')) : null;
}

export function polygonAreaUnits(p: Pt[]): number {
  let s = 0;
  for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a.x * b.y - b.x * a.y; }
  return Math.abs(s) / 2;
}
export function inside(p: Pt, poly: Pt[]): boolean {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) c = !c;
  }
  return c;
}
const fromText = (s?: TextStatus): RecognitionStatus => (s === 'unclear' ? 'unclear' : s === 'check' ? 'check' : 'clear match');

/** Proposes elements. Throws when the sheet has no calibration. */
export function recognise(input: RecogniseInput, opts: Partial<RecogniseOptions> = {}): { elements: RecognisedElement[]; notes: string[] } {
  const o = { ...DEFAULT_OPTIONS, ...opts };
  const mpu = input.metresPerUnit;
  if (!(mpu > 0) || !Number.isFinite(mpu)) throw new RecogniseError('Calibrate the sheet first: wall thicknesses and room areas need the scale');
  if (!(o.minWallM > 0 && o.maxWallM > o.minWallM && o.maxWallM <= 1.5)) throw new RecogniseError('The wall thickness range must run from above 0 up to 1.5 m');
  const notes: string[] = [];
  const out: RecognisedElement[] = [];
  const P = (u: Pt, n: Pt, s: number, r: number): Pt => ({ x: u.x * s + n.x * r, y: u.y * s + n.y * r });

  // Door/window marks first: an opening next to a mark is a clear match.
  const marks = input.texts.map((t) => ({ t, mark: doorWindowMark(t.text) })).filter((x) => x.mark);

  const { pieces, truncated } = pairFaces(input.segments, mpu, o);
  if (truncated) notes.push('The drawing has over 60 000 lines long enough to be walls: the longest 60 000 were searched.');
  const allPieces = [...pieces, ...bandPieces(input.bands ?? [], mpu, o)];
  if (allPieces.length > 8000) { notes.push(`${allPieces.length} wall pieces were found; only the first 8 000 were joined. Zoom the search to one sheet area or check the drawing layers.`); allPieces.length = 8000; }
  const walls = mergePieces(allPieces, mpu, o).sort((a, b) => (b.s1 - b.s0) - (a.s1 - a.s0));
  walls.forEach((w, k) => {
    const id = `W${k + 1}`;
    const a = P(w.u, w.n, w.s0 - w.ext0, w.rho), b = P(w.u, w.n, w.s1 + w.ext1, w.rho);
    const lengthM = r3((w.s1 + w.ext1 - (w.s0 - w.ext0)) * mpu), tM = r3(w.T * mpu);
    const reasons: string[] = [];
    if (lengthM < 1) reasons.push('shorter than 1 m');
    if (tM < 0.09 || tM > 0.3) reasons.push(`thickness ${Math.round(tM * 1000)} mm is outside the usual 90–300 mm`);
    if ((w.skew * 180) / Math.PI > 0.3) reasons.push('its two faces are not quite parallel');
    if (w.band) reasons.push('traced from a filled band on a scan');
    else if (input.traced) reasons.push('traced from a scan: check it is a wall and not, say, stair strings or a fitting');
    const status: RecognitionStatus = reasons.length ? 'check' : 'clear match';
    out.push({
      id, kind: 'wall', label: `Wall ${Math.round(tM * 1000)} mm`, status, line: [a, b], thicknessM: tM, lengthM,
      reason: reasons.length ? `Check: ${reasons.join('; ')}.` : 'Two parallel faces at a usual wall thickness.',
    });
    w.gaps.forEach(([g0, g1], gi) => {
      const ga = P(w.u, w.n, g0, w.rho), gb = P(w.u, w.n, g1, w.rho), mid = { x: (ga.x + gb.x) / 2, y: (ga.y + gb.y) / 2 };
      const widthM = r3((g1 - g0) * mpu);
      const near = marks.filter((m) => Math.hypot(m.t.at.x - mid.x, m.t.at.y - mid.y) * mpu <= Math.max(1.5, widthM)).sort((p, q) => Math.hypot(p.t.at.x - mid.x, p.t.at.y - mid.y) - Math.hypot(q.t.at.x - mid.x, q.t.at.y - mid.y))[0];
      out.push({
        id: `${id}-O${gi + 1}`, kind: 'opening', wallId: id, line: [ga, gb], widthM, name: near?.mark ?? undefined,
        label: near ? `Opening ${near.mark}, ${widthM.toFixed(2)} m` : `Opening ${widthM.toFixed(2)} m`,
        status: near ? 'clear match' : 'check',
        reason: near ? `A gap in wall ${id} with the mark ${near.mark} beside it.` : `A gap in wall ${id}: it may be a door, a window, or a junction with another wall.`,
      });
    });
  });

  // Marks (each one counted where it is printed).
  marks.forEach(({ t, mark }, k) => out.push({
    id: `M${k + 1}`, kind: 'mark', name: mark!, at: t.at, label: `Mark ${mark}`, status: fromText(t.status),
    reason: t.status && t.status !== 'read clearly' ? `The text "${t.text}" was read with status "${t.status}".` : `The text "${t.text}" on the sheet.`,
  }));

  // Rooms.
  const polys = (input.closed ?? []).map((c) => ({ pts: c.pts, areaM2: polygonAreaUnits(c.pts) * mpu * mpu })).filter((c) => c.areaM2 >= 1 && c.areaM2 <= 500);
  const areaTexts = input.texts.map((t) => ({ t, a: printedArea(t.text) })).filter((x) => x.a !== null);
  let rk = 0;
  for (const t of input.texts) {
    const name = roomName(t.text);
    if (!name) continue;
    const poly = polys.filter((c) => inside(t.at, c.pts)).sort((a, b) => a.areaM2 - b.areaM2)[0];
    const pa = areaTexts.filter((x) => Math.hypot(x.t.at.x - t.at.x, x.t.at.y - t.at.y) * mpu <= 2).sort((a, b) => Math.hypot(a.t.at.x - t.at.x, a.t.at.y - t.at.y) - Math.hypot(b.t.at.x - t.at.x, b.t.at.y - t.at.y))[0];
    const areaM2 = poly ? r2(poly.areaM2) : undefined;
    const reasons: string[] = [];
    if (!poly) reasons.push('no closed outline round the name, so the area is not measured');
    if (poly && pa && Math.abs(poly.areaM2 - pa.a!) / pa.a! > 0.02) reasons.push(`the outline gives ${r2(poly.areaM2)} m² but ${pa.a} m² is printed`);
    if (t.status && t.status !== 'read clearly') reasons.push(`the name was read with status "${t.status}"`);
    rk++;
    out.push({
      id: `R${rk}`, kind: 'room', name, at: t.at, poly: poly?.pts, areaM2, printedAreaM2: pa?.a ?? undefined,
      label: areaM2 !== undefined ? `${name}, ${areaM2.toFixed(2)} m²` : name,
      status: !poly || (t.status === 'unclear') ? (t.status === 'unclear' ? 'unclear' : 'check') : reasons.length ? 'check' : 'clear match',
      reason: reasons.length ? `Check: ${reasons.join('; ')}.` : pa ? 'Closed outline round the name; its area agrees with the printed area.' : 'Closed outline round the name.',
    });
  }

  // Columns.
  let ck = 0;
  for (const c of input.circles ?? []) {
    const dM = 2 * c.r * mpu;
    if (dM < 0.15 || dM > 0.9) continue;
    const onCol = /col/i.test(c.layer ?? '');
    ck++;
    out.push({ id: `C${ck}`, kind: 'column', at: c.c, poly: undefined, widthM: r3(dM), name: `Ø${Math.round(dM * 1000)}`, label: `Column Ø${Math.round(dM * 1000)} mm`, status: onCol ? 'clear match' : 'check', reason: onCol ? `A circle on layer ${c.layer}.` : 'A circle of column size: it may also be a manhole, a tree or a fitting.' });
  }
  for (const c of input.closed ?? []) {
    if (c.pts.length !== 4) continue;
    const e = c.pts.map((p, i) => { const q = c.pts[(i + 1) % 4]; return { x: q.x - p.x, y: q.y - p.y }; });
    const sides = e.map((v) => Math.hypot(v.x, v.y) * mpu);
    const square = e.every((v, i) => Math.abs(dot(v, e[(i + 1) % 4])) <= 0.02 * Math.hypot(v.x, v.y) * Math.hypot(e[(i + 1) % 4].x, e[(i + 1) % 4].y));
    if (!square || sides.some((s) => s < 0.15 || s > 0.9)) continue;
    const onCol = /col/i.test(c.layer ?? '');
    const at = { x: c.pts.reduce((s, p) => s + p.x, 0) / 4, y: c.pts.reduce((s, p) => s + p.y, 0) / 4 };
    const name = `${Math.round(Math.min(sides[0], sides[1]) * 1000)}×${Math.round(Math.max(sides[0], sides[1]) * 1000)}`;
    ck++;
    out.push({ id: `C${ck}`, kind: 'column', at, poly: c.pts, widthM: r3(Math.min(sides[0], sides[1])), name, label: `Column ${name} mm`, status: onCol ? 'clear match' : 'check', reason: onCol ? `A rectangle on layer ${c.layer}.` : 'A closed rectangle of column size: it may also be a pier, a duct or a fitting.' });
  }

  // Symbols (named blocks).
  (input.inserts ?? []).forEach((s, k) => out.push({ id: `S${k + 1}`, kind: 'symbol', name: s.name, at: s.at, label: `Symbol ${s.name}`, status: 'clear match', reason: `A block named "${s.name}" on layer ${s.layer ?? 'unknown'}: confirm what it stands for.` }));

  if (!input.segments.length && !(input.bands ?? []).length) notes.push('This sheet has no line work to search for walls. On a scan, the lines are traced from the image first.');
  return { elements: out, notes };
}

/** Counts by name (marks, symbols, columns) for the summary table. */
export function countByName(els: RecognisedElement[], kind: ElementKind): Array<{ name: string; count: number }> {
  const m = new Map<string, number>();
  for (const e of els) if (e.kind === kind && e.name) m.set(e.name, (m.get(e.name) ?? 0) + 1);
  return [...m].map(([name, count]) => ({ name, count })).sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));
}
