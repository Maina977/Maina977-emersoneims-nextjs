/**
 * Building Suite Pro Stage 3: traces the straight horizontal and vertical strokes of a
 * scanned plan (2026-12-11), for lib/qs/recognise.
 *
 * Dark pixels (luma below 128) are scanned row by row for horizontal runs, and
 * column by column for vertical runs, at least `minRunPx` long. Runs on
 * consecutive rows that overlap by at least half are one stroke. A stroke thinner
 * than `minBandPx` is a drawn line (returned as a segment along its middle); a
 * stroke from `minBandPx` to `maxBandPx` thick is a filled band (a solid wall);
 * thicker strokes are filled areas and are skipped.
 *
 * Only horizontal and vertical strokes are found, so straighten a scan first.
 * Sloping walls are not traced: measure those by hand.
 */
import type { Raster } from './scanFix';
import type { Pt } from './takeoff';

export const RASTER_LINES_VERSION = 'qs-raster-lines 1.0.0 (2026-12-11)';

export interface TraceResult { segments: Array<{ a: Pt; b: Pt }>; bands: Array<{ a: Pt; b: Pt; thickness: number }> }

interface Stroke { lo: number; hi: number; first: number; last: number; open: boolean }

/** One direction: rows of `n` runs along the length `len`. `dark(i, k)` is pixel k of row i. */
function strokes(rows: number, len: number, dark: (i: number, k: number) => boolean, minRun: number): Stroke[] {
  const done: Stroke[] = [];
  let active: Stroke[] = [];
  for (let i = 0; i < rows; i++) {
    const runs: Array<[number, number]> = [];
    let k = 0;
    while (k < len) {
      if (!dark(i, k)) { k++; continue; }
      const s = k;
      while (k < len && dark(i, k)) k++;
      if (k - s >= minRun) runs.push([s, k]);
    }
    const next: Stroke[] = [];
    const used = new Set<Stroke>();
    for (const [s, e] of runs) {
      let best: Stroke | null = null, bestOv = 0;
      for (const st of active) {
        if (used.has(st)) continue;
        const ov = Math.min(e, st.hi) - Math.max(s, st.lo);
        if (ov >= 0.5 * Math.min(e - s, st.hi - st.lo) && ov > bestOv) { best = st; bestOv = ov; }
      }
      if (best) { used.add(best); best.lo = Math.min(best.lo, s); best.hi = Math.max(best.hi, e); best.last = i; next.push(best); }
      else next.push({ lo: s, hi: e, first: i, last: i, open: true });
    }
    for (const st of active) if (!used.has(st)) done.push(st);
    active = next;
  }
  return [...done, ...active];
}

export function traceLines(img: Raster, opts: { minRunPx: number; minBandPx: number; maxBandPx: number }): TraceResult {
  const { width: W, height: H, data } = img;
  const minRun = Math.max(5, Math.round(opts.minRunPx));
  const dk = new Uint8Array(W * H);
  for (let p = 0, q = 0; p < W * H; p++, q += 4) dk[p] = 0.299 * data[q] + 0.587 * data[q + 1] + 0.114 * data[q + 2] < 128 ? 1 : 0;
  const out: TraceResult = { segments: [], bands: [] };
  const take = (st: Stroke, horizontal: boolean) => {
    const th = st.last - st.first + 1;
    if (th > opts.maxBandPx) return;
    const mid = (st.first + st.last + 1) / 2;
    const a = horizontal ? { x: st.lo, y: mid } : { x: mid, y: st.lo };
    const b = horizontal ? { x: st.hi, y: mid } : { x: mid, y: st.hi };
    if (th < opts.minBandPx) out.segments.push({ a, b }); else out.bands.push({ a, b, thickness: th });
  };
  for (const st of strokes(H, W, (y, x) => dk[y * W + x] === 1, minRun)) take(st, true);
  for (const st of strokes(W, H, (x, y) => dk[y * W + x] === 1, minRun)) take(st, false);
  return out;
}
