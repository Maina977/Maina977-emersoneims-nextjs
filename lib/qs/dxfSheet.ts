/**
 * Turns a parsed DXF into a workbench sheet (stage 2, 2026-12-11): the view transform between display pixels and
 * drawing units, a canvas rendering of the line work and text, and the calibration from the file's declared units.
 * Sheet units are DRAWING UNITS, so snapped points are exact to the CAD geometry.
 */
import type { Pt, Calibration } from './takeoff';
import { calibrate } from './takeoff';
import type { DxfDrawing } from './dxf';

export interface DxfView { w: number; h: number; pxPerUnit: number; toSheet: (x: number, y: number) => Pt; toDisplay: (p: Pt) => Pt }

/** Fit the drawing extents into a canvas `maxW` wide (and at most `maxH` tall), with a 2 % margin; y is flipped (CAD y up, screen y down). */
export function dxfView(d: DxfDrawing, maxW = 2400, maxH = 4000): DxfView {
  const ext = d.extents ?? { min: { x: 0, y: 0 }, max: { x: 1, y: 1 } };
  const spanX = Math.max(ext.max.x - ext.min.x, 1e-9), spanY = Math.max(ext.max.y - ext.min.y, 1e-9);
  const m = 0.02 * Math.max(spanX, spanY);
  const minX = ext.min.x - m, maxY = ext.max.y + m;
  const pxPerUnit = Math.min(maxW / (spanX + 2 * m), maxH / (spanY + 2 * m));
  const w = Math.max(1, Math.round((spanX + 2 * m) * pxPerUnit)), h = Math.max(1, Math.round((spanY + 2 * m) * pxPerUnit));
  return {
    w, h, pxPerUnit,
    toSheet: (x, y) => ({ x: minX + x / pxPerUnit, y: maxY - y / pxPerUnit }),
    toDisplay: (p) => ({ x: (p.x - minX) * pxPerUnit, y: (maxY - p.y) * pxPerUnit }),
  };
}

/** Calibration from the declared units: two orthogonal unit references, so it uses the same checked path as a manual one. */
export function unitsCalibration(sheetId: string, d: DxfDrawing): Calibration | null {
  const m = d.units.metresPerUnit;
  if (!m) return null;
  return calibrate(sheetId, [{ a: { x: 0, y: 0 }, b: { x: 1, y: 0 }, knownM: m }, { a: { x: 0, y: 0 }, b: { x: 0, y: 1 }, knownM: m }]);
}

/** Browser only: draw the line work and text on a white canvas; returns a PNG data URL. */
export function renderDxf(d: DxfDrawing, v: DxfView): string {
  const c = document.createElement('canvas');
  c.width = v.w; c.height = v.h;
  const g = c.getContext('2d');
  if (!g) throw new Error('canvas is not available in this browser');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, v.w, v.h);
  g.strokeStyle = '#111827'; g.lineWidth = 1; g.beginPath();
  for (const s of d.segments) { const a = v.toDisplay(s.a), b = v.toDisplay(s.b); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); }
  g.stroke();
  g.fillStyle = '#1d4ed8';
  for (const t of d.texts) {
    const px = Math.max(8, Math.min(48, (t.height || 0) * v.pxPerUnit || 10));
    g.font = `${px}px sans-serif`;
    const p = v.toDisplay(t.at);
    g.fillText(t.text.slice(0, 120), p.x, p.y);
  }
  return c.toDataURL('image/png');
}
