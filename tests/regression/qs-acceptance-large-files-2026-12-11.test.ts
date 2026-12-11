/**
 * Stage 8 acceptance N (2026-12-11): large files are refused or cut down with a message, never crash the tab,
 * and leave the user's work in place. Each limit is exercised at its boundary.
 */
import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import { createElement } from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import TakeoffWorkbench from '@/components/qs/TakeoffWorkbench';
import { parseProject, ProjectError, MAX_PROJECT_CHARS, MAX_DRAWING_BYTES, drawingTooLarge } from '@/lib/qs/project';
import { parseDxf } from '@/lib/qs/dxf';
import { decodeTiff } from '@/lib/qs/tiff';
import { urlToRaster, MAX_FIX_PIXELS } from '@/components/qs/ScanTools';

const origGet = HTMLCanvasElement.prototype.getContext, origUrl = HTMLCanvasElement.prototype.toDataURL;
beforeAll(() => {
  const ctx = new Proxy({}, { get: () => () => undefined, set: () => true });
  HTMLCanvasElement.prototype.getContext = (() => ctx) as unknown as typeof origGet;
  HTMLCanvasElement.prototype.toDataURL = () => 'data:image/png;base64,';
});
afterAll(() => { HTMLCanvasElement.prototype.getContext = origGet; HTMLCanvasElement.prototype.toDataURL = origUrl; });
beforeEach(() => { try { localStorage.clear(); } catch { /* storage blocked */ } });

/** A File that reports `size` bytes without allocating them. */
function bigFile(name: string, size: number, type = '') {
  const f = new File(['TEST'], name, { type });
  Object.defineProperty(f, 'size', { value: size });
  return f;
}

describe('N: limits, each at its boundary', { timeout: 60_000 }, () => {
  it('drawing size: 200 MB opens, one byte more is refused with a message', () => {
    expect(MAX_DRAWING_BYTES).toBe(200 * 1048576);
    expect(drawingTooLarge(MAX_DRAWING_BYTES)).toBeNull();
    expect(drawingTooLarge(MAX_DRAWING_BYTES + 1)).toMatch(/over the 200 MB a browser tab can safely open\. Nothing was opened and your work is unchanged/);
  });

  it('project file: text over 24 MB is refused before it is parsed', () => {
    const e = (() => { try { parseProject(' '.repeat(MAX_PROJECT_CHARS + 1)); } catch (x) { return x; } })();
    expect(e).toBeInstanceOf(ProjectError);
    expect((e as ProjectError).kind).toBe('too-large');
  });

  it('DXF: 400,001 lines are cut at 400,000 with a warning, not a crash', () => {
    const one = '  0\nLINE\n  8\n0\n 10\n0\n 20\n0\n 11\n1\n 21\n0\n';
    const text = `  0\nSECTION\n  2\nENTITIES\n${one.repeat(400_001)}  0\nENDSEC\n  0\nEOF\n`;
    const d = parseDxf(text);
    expect(d.segments.length).toBe(400_000);
    expect(d.truncated).toBe(true);
    expect(d.warnings.join(' ')).toMatch(/Only the first 400,000 line segments were read/);
  });

  it('TIFF: a 20,000 × 7,000 pixel scan (140 million) is refused before any pixel is decoded', async () => {
    const b = new Uint8Array(8 + 2 + 2 * 12 + 4), v = new DataView(b.buffer);
    b.set([0x49, 0x49, 42, 0]); v.setUint32(4, 8, true); v.setUint16(8, 2, true);
    const entry = (i: number, tag: number, val: number) => { const o = 10 + i * 12; v.setUint16(o, tag, true); v.setUint16(o + 2, 4, true); v.setUint32(o + 4, 1, true); v.setUint32(o + 8, val, true); };
    entry(0, 256, 20_000); entry(1, 257, 7_000);
    await expect(decodeTiff(b)).rejects.toThrow(/20000 × 7000 pixels, too large to open in a browser/);
  });

  it('scan correction: a sheet over 50 megapixels is refused before a canvas is made', async () => {
    class BigImage { naturalWidth = 10_000; naturalHeight = 5_001; onload: (() => void) | null = null; onerror: (() => void) | null = null; set src(_u: string) { setTimeout(() => this.onload?.(), 0); } }
    vi.stubGlobal('Image', BigImage);
    const mk = vi.spyOn(document, 'createElement');
    try {
      await expect(urlToRaster('blob:TEST')).rejects.toThrow(`larger than ${MAX_FIX_PIXELS / 1e6} megapixels`);
      expect(mk).not.toHaveBeenCalledWith('canvas');
    } finally { vi.unstubAllGlobals(); mk.mockRestore(); }
  });
});

describe('N: recovery in the workbench', { timeout: 30_000 }, () => {
  it('a 201 MB drawing is refused with an announced message and the page stays usable', async () => {
    render(createElement(TakeoffWorkbench));
    fireEvent.change(screen.getByLabelText(/^Drawing \(PDF/), { target: { files: [bigFile('TEST-huge.pdf', 201 * 1048576, 'application/pdf')] } });
    await waitFor(() => expect(screen.getAllByRole('alert').some((a) => /201 MB, over the 200 MB/.test(a.textContent ?? ''))).toBe(true));
    // Still usable: a normal drawing opens afterwards.
    const dxf = '  0\nSECTION\n  2\nENTITIES\n  0\nLINE\n  8\n0\n 10\n0\n 20\n0\n 11\n1000\n 21\n0\n  0\nENDSEC\n  0\nEOF\n';
    fireEvent.change(screen.getByLabelText(/^Drawing \(PDF/), { target: { files: [new File([dxf], 'TEST-small.dxf')] } });
    await waitFor(() => expect(screen.queryAllByRole('alert').some((a) => /over the 200 MB/.test(a.textContent ?? ''))).toBe(false));
    await waitFor(() => expect(screen.getAllByText(/TEST-small\.dxf/).length).toBeGreaterThan(0));
  });

  it('a first upload that cannot be opened (DWG) shows its message even before any sheet exists', async () => {
    render(createElement(TakeoffWorkbench));
    fireEvent.change(screen.getByLabelText(/^Drawing \(PDF/), { target: { files: [new File(['TEST'], 'TEST-plan.dwg')] } });
    await waitFor(() => expect(screen.getAllByRole('alert').some((a) => /DWG is a closed format/.test(a.textContent ?? ''))).toBe(true));
  });

  it('a project file over 24 MB is refused without being read', async () => {
    render(createElement(TakeoffWorkbench));
    fireEvent.change(screen.getByLabelText('Open project (.json)'), { target: { files: [bigFile('TEST-huge.json', MAX_PROJECT_CHARS + 1, 'application/json')] } });
    await waitFor(() => expect(screen.getAllByRole('alert').some((a) => /larger than a project file can be \(24 MB\); nothing was opened/.test(a.textContent ?? ''))).toBe(true));
  });
});
