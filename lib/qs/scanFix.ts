/**
 * Building Suite Pro: scan correction for scanned or photographed drawings (Stage 2, 2026-12-11).
 *
 * Pure functions on RGBA pixel arrays, so they are the same in the browser
 * and in tests:
 * - estimateSkew: the angle that makes the dark pixels' row profile sharpest.
 *   Drawing lines and text run horizontally. Searched over ±10°, coarse then fine.
 * - rotate: bilinear, on an expanded canvas with a white fill (nothing cut off).
 * - autoCropBox / crop: trims the white border around the drawing.
 * - perspective: maps four picked corners of the sheet to a rectangle
 *   (planar homography, bilinear sampling).
 *
 * A correction changes pixel coordinates, so it is applied BEFORE calibration.
 * The workbench refuses to correct a sheet that already has references or
 * measurements. The operations are recorded in the sheet id
 * ("…~fix:r=-2.5;c=10,10,900,600"), so a saved project re-creates exactly the
 * same image on open.
 */
export const SCAN_FIX_VERSION = 'qs-scan-fix 1.0.0 (2026-12-11)';

export interface Raster { width: number; height: number; data: Uint8ClampedArray }
export type Pt = { x: number; y: number };
export type FixOp = { op: 'rotate'; deg: number } | { op: 'crop'; x: number; y: number; w: number; h: number } | { op: 'perspective'; corners: [Pt, Pt, Pt, Pt] };

const luma = (d: Uint8ClampedArray, i: number) => 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];

/** Skew angle in degrees (positive = content rotated counter-clockwise); 0 when there is too little ink to tell. */
export function estimateSkew(img: Raster, maxDeg = 10): number {
  // Dark pixels, sampled so large scans stay fast.
  const step = Math.max(1, Math.round(Math.max(img.width, img.height) / 1200));
  const xs: number[] = [], ys: number[] = [];
  for (let y = 0; y < img.height; y += step) for (let x = 0; x < img.width; x += step) {
    if (luma(img.data, (y * img.width + x) * 4) < 128) { xs.push(x); ys.push(y); }
  }
  if (xs.length < 50) return 0;
  const score = (deg: number) => {
    const t = (deg * Math.PI) / 180, s = Math.sin(t), c = Math.cos(t);
    const bins = new Map<number, number>();
    // Rotating the points by +deg undoes a counter-clockwise skew of deg; in image coordinates (y down)
    // a CCW rotation of content maps a horizontal line to y' = y0 − x·tan(deg), so y + x·tan undoes it.
    for (let i = 0; i < xs.length; i++) { const b = Math.round((ys[i] * c + xs[i] * s) / step); bins.set(b, (bins.get(b) ?? 0) + 1); }
    let sum = 0; for (const v of bins.values()) sum += v * v;
    return sum;
  };
  let best = 0, bestS = -1;
  for (let d = -maxDeg; d <= maxDeg + 1e-9; d += 0.5) { const sc = score(d); if (sc > bestS) { bestS = sc; best = d; } }
  const c0 = best;
  for (let d = c0 - 0.5; d <= c0 + 0.5 + 1e-9; d += 0.05) { const sc = score(d); if (sc > bestS) { bestS = sc; best = d; } }
  return Math.round(best * 100) / 100;
}

function sample(img: Raster, x: number, y: number, out: Uint8ClampedArray, o: number) {
  if (x < 0 || y < 0 || x > img.width - 1 || y > img.height - 1) { out[o] = out[o + 1] = out[o + 2] = out[o + 3] = 255; return; }
  const x0 = Math.floor(x), y0 = Math.floor(y), x1 = Math.min(x0 + 1, img.width - 1), y1 = Math.min(y0 + 1, img.height - 1);
  const fx = x - x0, fy = y - y0, d = img.data, w = img.width;
  for (let k = 0; k < 4; k++) {
    const a = d[(y0 * w + x0) * 4 + k], b = d[(y0 * w + x1) * 4 + k], c = d[(y1 * w + x0) * 4 + k], e = d[(y1 * w + x1) * 4 + k];
    out[o + k] = (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + e * fx) * fy;
  }
}

/** Rotates content by `deg` (positive = counter-clockwise, as PIL and estimateSkew), expanding the canvas. */
export function rotate(img: Raster, deg: number): Raster {
  if (deg === 0) return { width: img.width, height: img.height, data: new Uint8ClampedArray(img.data) };
  const t = (deg * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t);
  // Trim float noise (cos 90° ≈ 6e-17) before ceil, so a quarter turn does not gain a pixel.
  const up = (v: number) => Math.ceil(Math.round(v * 1e6) / 1e6);
  const W = up(Math.abs(img.width * c) + Math.abs(img.height * s)), H = up(Math.abs(img.width * s) + Math.abs(img.height * c));
  const out = new Uint8ClampedArray(W * H * 4);
  const cx = img.width / 2, cy = img.height / 2, CX = W / 2, CY = H / 2;
  for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
    // Inverse map (image y points down): source = R(+deg) applied to the destination offset.
    const dx = X + 0.5 - CX, dy = Y + 0.5 - CY;
    const sx = c * dx - s * dy + cx - 0.5, sy = s * dx + c * dy + cy - 0.5;
    sample(img, sx, sy, out, (Y * W + X) * 4);
  }
  return { width: W, height: H, data: out };
}

/** Bounding box of the content (pixels darker than `threshold`), with a margin; null for a blank image. */
export function autoCropBox(img: Raster, threshold = 200, margin = 8): { x: number; y: number; w: number; h: number } | null {
  let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
  for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) {
    if (luma(img.data, (y * img.width + x) * 4) < threshold) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  if (x1 < 0) return null;
  const x = Math.max(0, x0 - margin), y = Math.max(0, y0 - margin);
  return { x, y, w: Math.min(img.width, x1 + margin + 1) - x, h: Math.min(img.height, y1 + margin + 1) - y };
}

export function crop(img: Raster, b: { x: number; y: number; w: number; h: number }): Raster {
  const x = Math.round(b.x), y = Math.round(b.y), w = Math.round(b.w), h = Math.round(b.h);
  if (!(x >= 0 && y >= 0 && w >= 1 && h >= 1 && x + w <= img.width && y + h <= img.height)) throw new Error('The crop box is outside the image');
  const out = new Uint8ClampedArray(w * h * 4);
  for (let r = 0; r < h; r++) out.set(img.data.subarray(((y + r) * img.width + x) * 4, ((y + r) * img.width + x + w) * 4), r * w * 4);
  return { width: w, height: h, data: out };
}

/** Solves the homography H (3×3, h33 = 1) with H·src_i ∝ dst_i for four point pairs. */
export function homography(src: Pt[], dst: Pt[]): number[] {
  const A: number[][] = [], b: number[] = [];
  for (let i = 0; i < 4; i++) {
    const { x, y } = src[i], { x: u, y: v } = dst[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
  }
  // Gaussian elimination with partial pivoting.
  for (let c = 0; c < 8; c++) {
    let p = c; for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    if (Math.abs(A[p][c]) < 1e-12) throw new Error('The four corners are degenerate (three in a line, or repeated)');
    [A[c], A[p]] = [A[p], A[c]]; [b[c], b[p]] = [b[p], b[c]];
    for (let r = 0; r < 8; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let k = c; k < 8; k++) A[r][k] -= f * A[c][k]; b[r] -= f * b[c]; }
  }
  return [...b.map((v, i) => v / A[i][i]), 1];
}
export const applyH = (H: number[], p: Pt): Pt => { const w = H[6] * p.x + H[7] * p.y + H[8]; return { x: (H[0] * p.x + H[1] * p.y + H[2]) / w, y: (H[3] * p.x + H[4] * p.y + H[5]) / w }; };

/** Corners in order top-left, top-right, bottom-right, bottom-left → a rectangle sized by the mean edge lengths. */
export function perspective(img: Raster, corners: [Pt, Pt, Pt, Pt]): Raster {
  const [tl, tr, br, bl] = corners;
  const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
  const W = Math.round((dist(tl, tr) + dist(bl, br)) / 2), H = Math.round((dist(tl, bl) + dist(tr, br)) / 2);
  if (W < 10 || H < 10) throw new Error('The corners are too close together');
  // Map destination rectangle → source quad (inverse mapping).
  const Hm = homography([{ x: 0, y: 0 }, { x: W, y: 0 }, { x: W, y: H }, { x: 0, y: H }], [tl, tr, br, bl]);
  const out = new Uint8ClampedArray(W * H * 4);
  for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) { const s = applyH(Hm, { x: X + 0.5, y: Y + 0.5 }); sample(img, s.x - 0.5, s.y - 0.5, out, (Y * W + X) * 4); }
  return { width: W, height: H, data: out };
}

export function applyOps(img: Raster, ops: FixOp[]): Raster {
  return ops.reduce((r, o) => (o.op === 'rotate' ? rotate(r, o.deg) : o.op === 'crop' ? crop(r, o) : perspective(r, o.corners)), img);
}

// ---------------------------------------------------------------- ops ↔ sheet id suffix
const N = '-?\\d{1,6}(?:\\.\\d{1,3})?';
const OP_RE = new RegExp(`^(?:r=${N}|c=${N},${N},${N},${N}|p=${N}(?:,${N}){7})$`);
const r3 = (x: number) => Math.round(x * 1000) / 1000;
export function encodeOps(ops: FixOp[]): string {
  return ops.map((o) => (o.op === 'rotate' ? `r=${r3(o.deg)}` : o.op === 'crop' ? `c=${[o.x, o.y, o.w, o.h].map(r3).join(',')}` : `p=${o.corners.flatMap((p) => [r3(p.x), r3(p.y)]).join(',')}`)).join(';');
}
/** Parses "r=…;c=…;p=…" strictly; throws on anything else. At most 8 operations. */
export function decodeOps(s: string): FixOp[] {
  const parts = s.split(';');
  if (!s || parts.length > 8 || !parts.every((p) => OP_RE.test(p))) throw new Error('Not a scan-correction record');
  return parts.map((p) => {
    const v = p.slice(2).split(',').map(Number);
    if (p[0] === 'r') { if (Math.abs(v[0]) > 45) throw new Error('Rotation above 45°'); return { op: 'rotate', deg: v[0] }; }
    if (p[0] === 'c') return { op: 'crop', x: v[0], y: v[1], w: v[2], h: v[3] };
    return { op: 'perspective', corners: [{ x: v[0], y: v[1] }, { x: v[2], y: v[3] }, { x: v[4], y: v[5] }, { x: v[6], y: v[7] }] };
  });
}
export const FIX_MARK = '~fix:';
/** Splits "base~fix:ops" into the base sheet id and its operations (none when unmarked). Throws on a bad record. */
export function splitSheetId(id: string): { base: string; ops: FixOp[] } {
  // The record has no "~", so the last mark is the real one even if a file name contains the mark.
  const i = id.lastIndexOf(FIX_MARK);
  return i < 0 ? { base: id, ops: [] } : { base: id.slice(0, i), ops: decodeOps(id.slice(i + FIX_MARK.length)) };
}
/** Like splitSheetId, but an id whose suffix is not a valid record is treated as a plain base id. */
export function sheetBase(id: string): { base: string; ops: FixOp[] } {
  try { return splitSheetId(id); } catch { return { base: id, ops: [] }; }
}
