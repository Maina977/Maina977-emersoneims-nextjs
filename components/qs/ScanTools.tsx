'use client';

/**
 * Building Suite Pro Stage 2: tools for scanned or photographed sheets (2026-12-11).
 * - Read text (OCR): tesseract.js in the browser with the self-hosted English model.
 *   The words fill the sheet register's proposals; each word shows a status label.
 * - Straighten (deskew), Trim margins (auto-crop), Fix perspective (four corners),
 *   Improve contrast (lighting-corrected black and white).
 * Corrections change pixel positions, so they are offered only before the sheet has
 * references or measurements. They are recorded with the sheet and re-applied on open.
 */
import { useState } from 'react';
import { applyOps, autoCropBox, estimateSkew, enhance, type FixOp, type Pt, type Raster } from '@/lib/qs/scanFix';
import type { OcrResult } from '@/lib/qs/ocr';

/** Pixel limit for in-browser correction (about a 600 dpi A1 scan is 140 MP; this keeps memory near 200 MB). */
export const MAX_FIX_PIXELS = 50_000_000;

export function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const im = new Image();
    im.onload = () => resolve(im);
    im.onerror = () => reject(new Error('The sheet image could not be read'));
    im.src = url;
  });
}
export async function urlToRaster(url: string): Promise<Raster> {
  const im = await loadImage(url);
  if (im.naturalWidth * im.naturalHeight > MAX_FIX_PIXELS) throw new Error(`The sheet is larger than ${MAX_FIX_PIXELS / 1e6} megapixels: to correct it here, scan it again at a lower resolution`);
  const c = document.createElement('canvas');
  c.width = im.naturalWidth; c.height = im.naturalHeight;
  const g = c.getContext('2d', { willReadFrequently: true });
  if (!g) throw new Error('This browser cannot read the sheet pixels');
  g.drawImage(im, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height);
  return { width: d.width, height: d.height, data: d.data };
}
export async function rasterToUrl(r: Raster): Promise<string> {
  const c = document.createElement('canvas');
  c.width = r.width; c.height = r.height;
  const g = c.getContext('2d');
  if (!g) throw new Error('This browser cannot draw the corrected sheet');
  g.putImageData(new ImageData(new Uint8ClampedArray(r.data), r.width, r.height), 0, 0);
  const blob = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/png'));
  if (!blob) throw new Error('The corrected sheet could not be encoded');
  return URL.createObjectURL(blob);
}
async function urlToPng(url: string): Promise<Uint8Array> {
  const im = await loadImage(url);
  const c = document.createElement('canvas');
  c.width = im.naturalWidth; c.height = im.naturalHeight;
  c.getContext('2d')?.drawImage(im, 0, 0);
  const blob = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/png'));
  if (!blob) throw new Error('The sheet could not be prepared for reading');
  return new Uint8Array(await blob.arrayBuffer());
}

const btn = 'rounded border border-slate-600 px-2 py-1 text-xs disabled:opacity-40';
const STATUS_CLASS = { 'read clearly': 'text-emerald-300', check: 'text-amber-300', unclear: 'text-red-300' } as const;

export function describeOps(ops: FixOp[]): string {
  return ops.map((o) => (o.op === 'rotate' ? `straightened ${o.deg > 0 ? '−' : '+'}${Math.abs(o.deg)}°` : o.op === 'crop' ? 'margins trimmed' : o.op === 'enhance' ? 'contrast improved' : 'perspective corrected')).join(', ');
}

export default function ScanTools({ url, baseUrl, ops, locked, corners, onPickCorners, onApply, onUndo, onRead }: {
  /** The sheet as shown now (corrected, if it is). */
  url: string;
  /** The sheet as opened, before any correction. */
  baseUrl: string;
  ops: FixOp[];
  /** True when the sheet has references or measurements: corrections would move them. */
  locked: boolean;
  /** Corners picked so far for the perspective fix, or null when not picking. */
  corners: Pt[] | null;
  onPickCorners: (on: boolean) => void;
  /** All operations, from the sheet as opened. */
  onApply: (ops: FixOp[]) => Promise<void>;
  onUndo: () => void;
  onRead: (r: OcrResult) => void;
}) {
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [ocr, setOcr] = useState<OcrResult | null>(null);

  const run = async (label: string, f: () => Promise<string>) => {
    setBusy(label); setErr(''); setMsg('');
    try { setMsg(await f()); } catch (e) { setErr((e as Error).message); }
    setBusy('');
  };
  const straighten = () => run('Measuring the skew…', async () => {
    const r = applyOps(await urlToRaster(baseUrl), ops);
    const deg = estimateSkew(r);
    if (Math.abs(deg) < 0.05) return 'The sheet is already straight (skew under 0.05°).';
    await onApply([...ops, { op: 'rotate', deg: -deg }]);
    return `Straightened: the sheet was turned ${Math.abs(deg)}° ${deg > 0 ? 'anticlockwise' : 'clockwise'}. Check the lines look square before calibrating.`;
  });
  const trim = () => run('Finding the drawing edges…', async () => {
    const r = applyOps(await urlToRaster(baseUrl), ops);
    const b = autoCropBox(r);
    if (!b) return 'The sheet looks blank: nothing to trim.';
    if (b.w === r.width && b.h === r.height) return 'There is no white margin to trim.';
    await onApply([...ops, { op: 'crop', ...b }]);
    return `Margins trimmed to ${b.w} × ${b.h} pixels.`;
  });
  const clean = () => run('Improving the contrast…', async () => {
    if (ops.some((o) => o.op === 'enhance')) return 'The contrast is already improved.';
    const r = enhance(applyOps(await urlToRaster(baseUrl), ops));
    let ink = 0; for (let i = 0; i < r.data.length; i += 4) if (r.data[i] === 0) ink++;
    await onApply([...ops, { op: 'enhance' }]);
    return `Contrast improved: shadows evened out and the sheet turned to black and white (${((100 * ink) / (r.width * r.height)).toFixed(1)} % ink). If fine lines have broken up, use Undo corrections.`;
  });
  const read = () => run('Reading the text…', async () => {
    const { ocrImage } = await import('@/lib/qs/ocr');
    const r = await ocrImage(await urlToPng(url), { onProgress: (f, stage) => setBusy(`Reading the text: ${stage} ${Math.round(f * 100)} %`) });
    setOcr(r); onRead(r);
    return r.words.length ? `${r.words.length} words read. The register below was filled from them: check each field, then confirm.` : 'No text was found on this sheet.';
  });

  return (
    <div className="rounded border border-slate-700 p-3 space-y-2 text-xs">
      <div className="text-sm font-semibold">Scanned sheet</div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={btn} disabled={!!busy} onClick={read}>Read text (OCR)</button>
        <button type="button" className={btn} disabled={!!busy || locked} onClick={straighten}>Straighten</button>
        <button type="button" className={btn} disabled={!!busy || locked} onClick={trim}>Trim margins</button>
        <button type="button" className={btn} disabled={!!busy || locked} onClick={clean}>Improve contrast</button>
        <button type="button" className={btn} disabled={!!busy || locked} onClick={() => onPickCorners(corners === null)}>{corners === null ? 'Fix perspective' : 'Cancel corners'}</button>
        {ops.length > 0 && <button type="button" className={btn} disabled={!!busy || locked} onClick={() => { onUndo(); setMsg('Back to the sheet as opened.'); }}>Undo corrections</button>}
      </div>
      {corners !== null && <p className="text-sky-300" role="status">Click the sheet&apos;s corners in order: top-left, top-right, bottom-right, bottom-left ({corners.length} of 4).</p>}
      {ops.length > 0 && <p className="text-slate-300">This sheet is {describeOps(ops)}. Measurements are taken on the corrected sheet.</p>}
      {locked && <p className="text-slate-400">Corrections are off because this sheet already has references or measurements: they would move. Delete them first to correct the sheet.</p>}
      <p className="text-slate-400">Everything runs in this browser: the sheet is not uploaded. Read text proposes the title block fields; it is never used as a measurement. Calibrate on two written dimensions after any correction.</p>
      {busy && <p className="text-amber-300" role="status">{busy}</p>}
      <p className="text-emerald-300" role="status">{msg}</p>
      <p className="text-red-300" role="alert">{err}</p>
      {ocr && ocr.lines.length > 0 && (
        <details>
          <summary className="cursor-pointer">Text read from the sheet ({ocr.lines.length} lines)</summary>
          <p className="mt-1 text-slate-400">Each word is labelled <span className={STATUS_CLASS['read clearly']}>read clearly</span>, <span className={STATUS_CLASS.check}>check</span> or <span className={STATUS_CLASS.unclear}>unclear</span>.</p>
          <p className="mt-1 break-words leading-relaxed">
            {ocr.words.map((w, i) => <span key={i} className={`${STATUS_CLASS[w.status]} mr-1`} title={w.status}>{w.text}</span>)}
          </p>
        </details>
      )}
    </div>
  );
}
