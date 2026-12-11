/**
 * DXF reader for the take-off workbench (Building Suite Pro directive v2, stage 2, 2026-12-11).
 *
 * Reads ASCII DXF (AutoCAD R12 to 2018 and the files exported by most CAD programs) in the browser: nothing is
 * uploaded. Returns line segments in DRAWING UNITS with their layer, the text on the drawing, the declared units
 * ($INSUNITS) and the extents. Curves (arcs, circles, bulges, ellipses, splines) are split into short chords and
 * counted, so the result says how much was approximated. Blocks (INSERT) are expanded with their scale, rotation and
 * position, up to a fixed nesting depth. Binary DXF is refused with a message; DWG is not read (see DWG_HELP).
 *
 * Nothing here guesses a scale: the declared units are offered to the user, who confirms them against a known
 * dimension before measuring.
 */
import type { Pt } from './takeoff';

export const DXF_READER_VERSION = 'qs-dxf 1.0.0 (2026-12-11)';

export interface DxfSegment { a: Pt; b: Pt; layer: string }
export interface DxfText { at: Pt; text: string; layer: string; height: number }
export interface DxfCircle { c: Pt; r: number; layer: string }
export interface DxfDrawing {
  segments: DxfSegment[];
  texts: DxfText[];
  /** Full circles (also present as chords in segments), kept for counting columns, piles and similar. */
  circles: DxfCircle[];
  /** Closed polylines (outlines of rooms, slabs, openings), as vertex lists in drawing units. */
  closed: Array<{ pts: Pt[]; layer: string }>;
  /** Every block insertion (named symbols: doors, sockets, lights, columns), at its insertion point in drawing units.
   *  Anonymous blocks (names starting "*", e.g. dimensions and hatches) are left out. Up to 20 000 are kept. */
  inserts: Array<{ name: string; at: Pt; layer: string }>;
  layers: string[];
  /** $INSUNITS code and its meaning; metresPerUnit null when the file declares no unit. */
  units: { code: number; name: string; metresPerUnit: number | null };
  extents: { min: Pt; max: Pt } | null;
  counts: Record<string, number>;
  curvesApproximated: number;
  truncated: boolean;
  warnings: string[];
}

export class DxfError extends Error {}

/** $INSUNITS codes (AutoCAD DXF reference, HEADER section). */
export const INSUNITS: Record<number, { name: string; m: number | null }> = {
  0: { name: 'unitless', m: null }, 1: { name: 'inches', m: 0.0254 }, 2: { name: 'feet', m: 0.3048 },
  3: { name: 'miles', m: 1609.344 }, 4: { name: 'millimetres', m: 0.001 }, 5: { name: 'centimetres', m: 0.01 },
  6: { name: 'metres', m: 1 }, 7: { name: 'kilometres', m: 1000 }, 8: { name: 'microinches', m: 0.0254e-6 },
  9: { name: 'mils', m: 0.0254e-3 }, 10: { name: 'yards', m: 0.9144 }, 14: { name: 'decimetres', m: 0.1 },
};

export const DWG_HELP =
  'DWG is a closed format and is not read here. Open the file in a free viewer that can save as DXF (for example Autodesk DWG TrueView: DWG Convert, choose a DXF format), or ask the architect for a DXF or a vector PDF export, then open that file.';

const MAX_SEGMENTS = 400_000;
const MAX_BLOCK_DEPTH = 8;
/** Chord count for a full circle; arcs use a proportional share (at least 2). */
const CIRCLE_CHORDS = 48;

type Pair = [number, string];

function pairs(text: string): Pair[] {
  const lines = text.split(/\r?\n/);
  const out: Pair[] = [];
  for (let i = 0; i + 1 < lines.length; i += 2) {
    const code = Number(lines[i].trim());
    if (!Number.isInteger(code)) throw new DxfError(`Line ${i + 1} should hold a group code but holds "${lines[i].trim().slice(0, 20)}": the file is not a valid ASCII DXF`);
    out.push([code, lines[i + 1].replace(/\s+$/, '')]);
  }
  return out;
}

interface Ent { type: string; g: Pair[] }
const num = (e: Ent, code: number, dflt = 0): number => { const p = e.g.find((q) => q[0] === code); const v = p ? Number(p[1]) : dflt; return Number.isFinite(v) ? v : dflt; };
const str = (e: Ent, code: number, dflt = ''): string => e.g.find((q) => q[0] === code)?.[1].trim() ?? dflt;
const all = (e: Ent, code: number): number[] => e.g.filter((q) => q[0] === code).map((q) => Number(q[1]));

/** Split a section's pairs into entities (each starts at a group-0 pair). */
function entities(ps: Pair[]): Ent[] {
  const out: Ent[] = [];
  let cur: Ent | null = null;
  for (const p of ps) {
    if (p[0] === 0) { cur = { type: p[1].trim().toUpperCase(), g: [] }; out.push(cur); } else if (cur) cur.g.push(p);
  }
  return out;
}

/** Affine transform: x' = a x + b y + e, y' = c x + d y + f. */
interface Tf { a: number; b: number; c: number; d: number; e: number; f: number; s: number }
const ID: Tf = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0, s: 1 };
const ap = (t: Tf, p: Pt): Pt => ({ x: t.a * p.x + t.b * p.y + t.e, y: t.c * p.x + t.d * p.y + t.f });
function compose(outer: Tf, inner: Tf): Tf {
  return {
    a: outer.a * inner.a + outer.b * inner.c, b: outer.a * inner.b + outer.b * inner.d,
    c: outer.c * inner.a + outer.d * inner.c, d: outer.c * inner.b + outer.d * inner.d,
    e: outer.a * inner.e + outer.b * inner.f + outer.e, f: outer.c * inner.e + outer.d * inner.f + outer.f,
    s: outer.s * inner.s,
  };
}

function arcPoints(c: Pt, r: number, a0deg: number, a1deg: number): Pt[] {
  let sweep = a1deg - a0deg;
  while (sweep <= 0) sweep += 360;
  const n = Math.max(2, Math.ceil((CIRCLE_CHORDS * sweep) / 360));
  const out: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = ((a0deg + (sweep * i) / n) * Math.PI) / 180;
    out.push({ x: c.x + r * Math.cos(t), y: c.y + r * Math.sin(t) });
  }
  return out;
}

/** Points along a polyline segment with bulge (tan of a quarter of the included angle; + is counter-clockwise). */
function bulgePoints(p: Pt, q: Pt, bulge: number): Pt[] {
  if (!bulge) return [q];
  const theta = 4 * Math.atan(bulge);
  const chord = Math.hypot(q.x - p.x, q.y - p.y);
  if (!(chord > 0)) return [q];
  const r = chord / (2 * Math.sin(Math.abs(theta) / 2));
  const mid = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
  const h = Math.sqrt(Math.max(0, r * r - (chord / 2) ** 2));
  // Centre lies to the left of p→q for a positive bulge with |theta| < π, to the right otherwise.
  const ux = (q.x - p.x) / chord, uy = (q.y - p.y) / chord;
  const sideSign = (bulge > 0 ? 1 : -1) * (Math.abs(theta) < Math.PI ? 1 : -1);
  const c = { x: mid.x - uy * h * sideSign, y: mid.y + ux * h * sideSign };
  const a0 = Math.atan2(p.y - c.y, p.x - c.x);
  const n = Math.max(2, Math.ceil((CIRCLE_CHORDS * Math.abs(theta)) / (2 * Math.PI)));
  const out: Pt[] = [];
  for (let i = 1; i <= n; i++) {
    const t = a0 + (theta * i) / n;
    out.push({ x: c.x + r * Math.cos(t), y: c.y + r * Math.sin(t) });
  }
  out[out.length - 1] = q;
  return out;
}

export function isBinaryDxf(bytes: Uint8Array): boolean {
  const sig = 'AutoCAD Binary DXF';
  for (let i = 0; i < sig.length; i++) if (bytes[i] !== sig.charCodeAt(i)) return false;
  return true;
}

export function isDwg(bytes: Uint8Array): boolean {
  // DWG files start with "AC10" followed by two digits (AC1015 = 2000, AC1032 = 2018).
  return bytes.length > 6 && bytes[0] === 0x41 && bytes[1] === 0x43 && bytes[2] === 0x31 && bytes[3] === 0x30;
}

/** Decode the bytes of a DXF file (UTF-8 for 2007 and later; Windows-1252 before), refusing binary DXF and DWG. */
export function decodeDxf(bytes: Uint8Array): string {
  if (isDwg(bytes)) throw new DxfError(DWG_HELP);
  if (isBinaryDxf(bytes)) throw new DxfError('This is a binary DXF. Save it again from the CAD program as an ASCII DXF, then open that file.');
  const utf8 = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  return utf8.includes('�') ? new TextDecoder('windows-1252').decode(bytes) : utf8;
}

/** Text control codes in DXF strings: %%c diameter, %%d degree, %%p plus-minus, MTEXT formatting. */
export function cleanDxfText(s: string): string {
  return s
    .replace(/%%[cC]/g, 'Ø').replace(/%%[dD]/g, '°').replace(/%%[pP]/g, '±').replace(/%%[uUoO]/g, '')
    .replace(/\\P/g, ' ').replace(/\\[A-Za-z][^;\\{}]*;/g, '').replace(/\\[LlOoKk]/g, '').replace(/[{}]/g, '')
    .replace(/\s+/g, ' ').trim();
}

export function parseDxf(text: string): DxfDrawing {
  const ps = pairs(text);
  // Sections.
  const sections = new Map<string, Pair[]>();
  for (let i = 0; i < ps.length; i++) {
    if (ps[i][0] === 0 && ps[i][1].trim() === 'SECTION' && ps[i + 1]?.[0] === 2) {
      const name = ps[i + 1][1].trim().toUpperCase();
      const body: Pair[] = [];
      let j = i + 2;
      for (; j < ps.length && !(ps[j][0] === 0 && ps[j][1].trim() === 'ENDSEC'); j++) body.push(ps[j]);
      sections.set(name, body);
      i = j;
    }
  }
  const ents = sections.get('ENTITIES');
  if (!ents) throw new DxfError('The file has no ENTITIES section: it is not a drawing DXF');

  // Header: units.
  let unitsCode = 0;
  const header = sections.get('HEADER') ?? [];
  for (let i = 0; i < header.length; i++) if (header[i][0] === 9 && header[i][1].trim() === '$INSUNITS') { unitsCode = Number(header[i + 1]?.[1]) || 0; break; }
  const u = INSUNITS[unitsCode] ?? { name: `code ${unitsCode}`, m: null };

  // Blocks.
  const blocks = new Map<string, { base: Pt; ents: Ent[] }>();
  const bl = entities(sections.get('BLOCKS') ?? []);
  for (let i = 0; i < bl.length; i++) {
    if (bl[i].type !== 'BLOCK') continue;
    const name = str(bl[i], 2);
    const base = { x: num(bl[i], 10), y: num(bl[i], 20) };
    const body: Ent[] = [];
    let j = i + 1;
    for (; j < bl.length && bl[j].type !== 'ENDBLK'; j++) body.push(bl[j]);
    blocks.set(name, { base, ents: body });
    i = j;
  }

  const out: DxfDrawing = {
    segments: [], texts: [], circles: [], closed: [], inserts: [], layers: [], units: { code: unitsCode, name: u.name, metresPerUnit: u.m },
    extents: null, counts: {}, curvesApproximated: 0, truncated: false, warnings: [],
  };
  const layers = new Set<string>();
  const skipped = new Set<string>();

  const push = (p: Pt, q: Pt, layer: string) => {
    if (out.segments.length >= MAX_SEGMENTS) { out.truncated = true; return; }
    if (p.x === q.x && p.y === q.y) return;
    out.segments.push({ a: p, b: q, layer });
  };
  const chain = (pts: Pt[], layer: string, t: Tf) => { for (let k = 1; k < pts.length; k++) push(ap(t, pts[k - 1]), ap(t, pts[k]), layer); };

  // Heights (Z) of the drawn geometry: the workbench measures in plan, so 3D geometry is reported (a real Leica DISTO
  // S910 survey export, 2026-12-11, had Z from −1.08 to +0.29 and its lines were far shorter in plan than in 3D).
  let zMin = Infinity, zMax = -Infinity;
  const Z_TYPES = new Set(['LINE', 'LWPOLYLINE', 'POLYLINE', 'VERTEX', 'ARC', 'CIRCLE', 'ELLIPSE', 'SPLINE', 'POINT', '3DFACE']);
  const walk = (list: Ent[], t: Tf, depth: number, parentLayer: string | null) => {
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      if (Z_TYPES.has(e.type)) for (const [c, v] of e.g) if (c === 30 || c === 31 || c === 38) { const z = Number(v); if (Number.isFinite(z)) { if (z < zMin) zMin = z; if (z > zMax) zMax = z; } }
      let layer = str(e, 8, '0');
      if (layer === '0' && parentLayer) layer = parentLayer; // entities on layer 0 inside a block take the insert's layer
      out.counts[e.type] = (out.counts[e.type] ?? 0) + 1;
      switch (e.type) {
        case 'LINE': layers.add(layer); push(ap(t, { x: num(e, 10), y: num(e, 20) }), ap(t, { x: num(e, 11), y: num(e, 21) }), layer); break;
        case 'LWPOLYLINE': {
          layers.add(layer);
          const xs: Pt[] = []; const bulges: number[] = [];
          for (const [c, v] of e.g) {
            if (c === 10) { xs.push({ x: Number(v), y: NaN }); bulges.push(0); }
            else if (c === 20 && xs.length) xs[xs.length - 1].y = Number(v);
            else if (c === 42 && bulges.length) bulges[bulges.length - 1] = Number(v);
          }
          const closed = (num(e, 70) & 1) === 1;
          const pts = lwPoints(xs, bulges, closed, () => out.curvesApproximated++);
          chain(pts, layer, t);
          if (closed && xs.length >= 3) out.closed.push({ pts: pts.slice(0, -1).map((p) => ap(t, p)), layer });
          break;
        }
        case 'POLYLINE': {
          layers.add(layer);
          const closed = (num(e, 70) & 1) === 1;
          const xs: Pt[] = []; const bulges: number[] = [];
          let j = i + 1;
          for (; j < list.length && list[j].type === 'VERTEX'; j++) { xs.push({ x: num(list[j], 10), y: num(list[j], 20) }); bulges.push(num(list[j], 42)); }
          if (list[j]?.type === 'SEQEND') j++;
          i = j - 1;
          const pts = lwPoints(xs, bulges, closed, () => out.curvesApproximated++);
          chain(pts, layer, t);
          if (closed && xs.length >= 3) out.closed.push({ pts: pts.slice(0, -1).map((p) => ap(t, p)), layer });
          break;
        }
        case 'CIRCLE': {
          layers.add(layer);
          const c = { x: num(e, 10), y: num(e, 20) }, r = num(e, 40);
          if (r > 0) { chain(arcPoints(c, r, 0, 360), layer, t); out.curvesApproximated++; out.circles.push({ c: ap(t, c), r: r * t.s, layer }); }
          break;
        }
        case 'ARC': {
          layers.add(layer);
          const c = { x: num(e, 10), y: num(e, 20) }, r = num(e, 40);
          if (r > 0) { chain(arcPoints(c, r, num(e, 50), num(e, 51)), layer, t); out.curvesApproximated++; }
          break;
        }
        case 'ELLIPSE': {
          layers.add(layer);
          const c = { x: num(e, 10), y: num(e, 20) }, mx = num(e, 11), my = num(e, 21), ratio = num(e, 40, 1);
          const t0 = num(e, 41, 0); let t1 = num(e, 42, 2 * Math.PI);
          if (t1 <= t0) t1 += 2 * Math.PI;
          const n = Math.max(4, Math.ceil((CIRCLE_CHORDS * (t1 - t0)) / (2 * Math.PI)));
          const pts: Pt[] = [];
          for (let k = 0; k <= n; k++) {
            const a = t0 + ((t1 - t0) * k) / n;
            pts.push({ x: c.x + mx * Math.cos(a) - my * ratio * Math.sin(a), y: c.y + my * Math.cos(a) + mx * ratio * Math.sin(a) });
          }
          chain(pts, layer, t); out.curvesApproximated++;
          break;
        }
        case 'SPLINE': {
          layers.add(layer);
          // Fit points when present (the curve passes through them), otherwise the control polygon.
          const fx = all(e, 11), fy = all(e, 21), cx = all(e, 10), cy = all(e, 20);
          const [X, Y] = fx.length >= 2 ? [fx, fy] : [cx, cy];
          const pts: Pt[] = X.map((x, k) => ({ x, y: Y[k] ?? 0 }));
          chain(pts, layer, t); out.curvesApproximated++;
          break;
        }
        case 'TEXT': case 'MTEXT': case 'ATTRIB': {
          layers.add(layer);
          let s = e.g.filter((q) => q[0] === 3).map((q) => q[1]).join('') + str(e, 1);
          s = cleanDxfText(s);
          if (s) out.texts.push({ at: ap(t, { x: num(e, 10), y: num(e, 20) }), text: s, layer, height: num(e, 40) * t.s });
          break;
        }
        case 'DIMENSION': {
          // Dimension geometry lives in an anonymous block (group 2); its text override is group 1, the measured value 42.
          layers.add(layer);
          const blk = blocks.get(str(e, 2));
          if (blk && depth < MAX_BLOCK_DEPTH) walk(blk.ents, t, depth + 1, layer);
          const measured = num(e, 42, NaN);
          const override = cleanDxfText(str(e, 1));
          const label = override && override !== '<>' ? override.replace('<>', Number.isFinite(measured) ? String(round(measured)) : '') : Number.isFinite(measured) ? String(round(measured)) : '';
          if (label) out.texts.push({ at: ap(t, { x: num(e, 11), y: num(e, 21) }), text: label, layer, height: 0 });
          break;
        }
        case 'INSERT': {
          const blk = blocks.get(str(e, 2));
          if (!blk) { skipped.add(`INSERT of missing block ${str(e, 2)}`); break; }
          if (depth >= MAX_BLOCK_DEPTH) { skipped.add('blocks nested deeper than 8 levels'); break; }
          const sx = num(e, 41, 1), sy = num(e, 42, 1), rot = (num(e, 50) * Math.PI) / 180;
          const cols = Math.max(1, num(e, 70, 1)), rows = Math.max(1, num(e, 71, 1)), dc = num(e, 44), dr = num(e, 45);
          for (let ci = 0; ci < cols; ci++) for (let ri = 0; ri < rows; ri++) {
            const cos = Math.cos(rot), sin = Math.sin(rot);
            const ox = num(e, 10) + ci * dc * cos - ri * dr * sin, oy = num(e, 20) + ci * dc * sin + ri * dr * cos;
            // Local: translate by −base, scale, rotate, translate to the insertion point.
            const local: Tf = { a: cos * sx, b: -sin * sy, c: sin * sx, d: cos * sy, e: 0, f: 0, s: Math.sqrt(Math.abs(sx * sy)) };
            local.e = ox - (local.a * blk.base.x + local.b * blk.base.y);
            local.f = oy - (local.c * blk.base.x + local.d * blk.base.y);
            const name = str(e, 2);
            if (!name.startsWith('*') && out.inserts.length < 20_000) out.inserts.push({ name, at: ap(t, { x: ox, y: oy }), layer });
            walk(blk.ents, compose(t, local), depth + 1, layer);
          }
          break;
        }
        case 'HATCH': case 'SOLID': case 'POINT': case 'VIEWPORT': case 'SEQEND': case 'VERTEX': case 'ATTDEF': case 'LEADER': case 'MLEADER': case 'IMAGE': case '3DFACE':
          break;
        default:
          skipped.add(e.type);
      }
    }
  };
  walk(entities(ents), ID, 0, null);

  out.layers = [...layers].sort();
  if (out.segments.length) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const s of out.segments) for (const p of [s.a, s.b]) { if (p.x < minX) minX = p.x; if (p.y < minY) minY = p.y; if (p.x > maxX) maxX = p.x; if (p.y > maxY) maxY = p.y; }
    out.extents = { min: { x: minX, y: minY }, max: { x: maxX, y: maxY } };
  }
  if (zMax - zMin > 1e-9) out.warnings.push(`This DXF holds 3D geometry: heights (Z) run from ${round(zMin)} to ${round(zMax)} drawing units. The workbench measures in plan (X and Y only), so sloping or vertical lines measure shorter here than they are. Export a flat plan view for take-off, or measure heights from sections.`);
  if (!u.m) out.warnings.push('The file does not declare its drawing units ($INSUNITS). Calibrate on two known dimensions before measuring.');
  if (out.truncated) out.warnings.push(`Only the first ${MAX_SEGMENTS.toLocaleString('en')} line segments were read; split the drawing or export fewer layers.`);
  if (skipped.size) out.warnings.push(`Not drawn: ${[...skipped].sort().join(', ')}.`);
  if (out.counts['3DSOLID'] || out.counts.REGION || out.counts.BODY) out.warnings.push('3D solids and regions are not read; use a 2D plan export.');
  if (!out.segments.length) out.warnings.push('No measurable line work was found in the model space.');
  return out;
}

function lwPoints(xs: Pt[], bulges: number[], closed: boolean, curve: () => void): Pt[] {
  if (!xs.length) return [];
  const pts: Pt[] = [xs[0]];
  const n = closed ? xs.length : xs.length - 1;
  for (let k = 0; k < n; k++) {
    const p = xs[k], q = xs[(k + 1) % xs.length];
    if (bulges[k]) curve();
    pts.push(...bulgePoints(p, q, bulges[k]));
  }
  return pts;
}

const round = (x: number) => Math.round(x * 1000) / 1000;

/** Shoelace area of a closed outline, in drawing units². */
export function polygonArea(pts: Pt[]): number {
  let s = 0;
  for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; s += p.x * q.y - q.x * p.y; }
  return Math.abs(s) / 2;
}
