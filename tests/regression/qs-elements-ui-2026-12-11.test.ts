/**
 * Stage 3 element recognition in the take-off workbench (2026-12-11).
 * A hand-built DXF in millimetres: a 4000 × 3000 mm room inside 200 mm walls (centreline sides 4.2 m and 3.2 m),
 * the name BEDROOM 1 inside the closed inner outline (12.00 m²), and two sockets as named blocks.
 * jsdom has no 2D canvas, so a no-op context is stubbed for the DXF preview image.
 */
import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import { createElement } from 'react';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import axe from 'axe-core';
import TakeoffWorkbench from '@/components/qs/TakeoffWorkbench';

type Pair = [number, string | number];
const line = (x0: number, y0: number, x1: number, y1: number): Pair[] => [[0, 'LINE'], [8, 'A-WALL'], [10, x0], [20, y0], [11, x1], [21, y1]];
const rect = (x0: number, y0: number, x1: number, y1: number) => [...line(x0, y0, x1, y0), ...line(x1, y0, x1, y1), ...line(x1, y1, x0, y1), ...line(x0, y1, x0, y0)];
function dxfText(): string {
  const blocks: Pair[] = [[0, 'BLOCK'], [8, '0'], [2, 'SOCKET'], [10, 0], [20, 0], [0, 'LINE'], [8, '0'], [10, 0], [20, 0], [11, 50], [21, 0], [0, 'ENDBLK']];
  const ents: Pair[] = [
    ...rect(0, 0, 4000, 3000), ...rect(-200, -200, 4200, 3200),
    [0, 'LWPOLYLINE'], [8, 'A-AREA'], [90, 4], [70, 1], [10, 0], [20, 0], [10, 4000], [20, 0], [10, 4000], [20, 3000], [10, 0], [20, 3000],
    [0, 'TEXT'], [8, 'A-ANNO'], [10, 2000], [20, 1500], [40, 200], [1, 'BEDROOM 1'],
    [0, 'INSERT'], [8, 'E-POWR'], [2, 'SOCKET'], [10, 500], [20, 100],
    [0, 'INSERT'], [8, 'E-POWR'], [2, 'SOCKET'], [10, 3500], [20, 100],
  ];
  const out: Pair[] = [[0, 'SECTION'], [2, 'HEADER'], [9, '$INSUNITS'], [70, 4], [0, 'ENDSEC'], [0, 'SECTION'], [2, 'BLOCKS'], ...blocks, [0, 'ENDSEC'], [0, 'SECTION'], [2, 'ENTITIES'], ...ents, [0, 'ENDSEC'], [0, 'EOF']];
  return out.map(([c, v]) => `${String(c).padStart(3)}\r\n${v}`).join('\r\n') + '\r\n';
}

const origGet = HTMLCanvasElement.prototype.getContext, origUrl = HTMLCanvasElement.prototype.toDataURL;
beforeAll(() => {
  const ctx = new Proxy({}, { get: () => () => undefined, set: () => true });
  HTMLCanvasElement.prototype.getContext = (() => ctx) as unknown as typeof origGet;
  HTMLCanvasElement.prototype.toDataURL = () => 'data:image/png;base64,';
});
afterAll(() => { HTMLCanvasElement.prototype.getContext = origGet; HTMLCanvasElement.prototype.toDataURL = origUrl; });
beforeEach(() => { try { localStorage.clear(); } catch { /* storage blocked */ } });

async function openRoom() {
  const view = render(createElement(TakeoffWorkbench));
  fireEvent.change(screen.getByLabelText(/^Drawing \(PDF/), { target: { files: [new File([dxfText()], 'TEST-room.dxf', { type: '' })] } });
  await waitFor(() => expect(screen.getByRole('button', { name: /Use the file.s units/ })).toBeInTheDocument(), { timeout: 10_000 });
  expect(screen.getByRole('button', { name: 'Find elements' })).toBeDisabled(); // not calibrated yet
  fireEvent.click(screen.getByRole('button', { name: /Use the file.s units/ }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Find elements' })).toBeEnabled());
  fireEvent.click(screen.getByRole('button', { name: 'Find elements' }));
  await waitFor(() => expect(screen.getByText(/^Walls \(4\)/)).toBeInTheDocument(), { timeout: 10_000 });
  return view;
}

describe('recognised elements in the workbench', { timeout: 30_000 }, () => {
  it('proposes 4 walls, the room with its area and the two sockets, and draws them on the sheet', async () => {
    const { container } = await openRoom();
    expect(screen.getAllByText('4.20 m, 200 mm')).toHaveLength(2);
    expect(screen.getAllByText('3.20 m, 200 mm')).toHaveLength(2);
    expect(screen.getByText('12.00 m²')).toBeInTheDocument();
    expect(screen.getByText('SOCKET: 2')).toBeInTheDocument();
    expect(container.querySelectorAll('svg [data-el]').length).toBe(4 + 1 + 2);
    // Status labels, never percentages.
    expect(container.textContent).not.toMatch(/\d\s?%\s*(confiden|match)/i);
  });
  it('confirming a wall, the room and the socket group adds measurements with the recognised quantities', async () => {
    await openRoom();
    const walls = screen.getByRole('region', { name: 'Walls list' });
    const firstConfirm = within(walls).getAllByRole('button', { name: 'Confirm' })[0];
    fireEvent.click(firstConfirm);
    await waitFor(() => expect(screen.getByText('4.200 m')).toBeInTheDocument()); // the longest wall first: 4.2 m
    fireEvent.click(within(screen.getByRole('region', { name: 'Rooms list' })).getByRole('button', { name: 'Confirm' }));
    await waitFor(() => expect(screen.getByText('12.000 m²')).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: 'Confirm as one count' }));
    await waitFor(() => expect(screen.getByText('Symbol SOCKET × 2 (recognised)')).toBeInTheDocument());
    expect(screen.getByText('Wall 200 mm (recognised)')).toBeInTheDocument();
    expect(screen.getByText('BEDROOM 1, 12.00 m² (recognised)')).toBeInTheDocument();
  });
  it('a corrected label is used, and an excluded element is not drawn and cannot be confirmed', async () => {
    const { container } = await openRoom();
    const walls = screen.getByRole('region', { name: 'Walls list' });
    fireEvent.change(within(walls).getByLabelText('Label of W1'), { target: { value: 'External wall W1' } });
    fireEvent.click(within(walls).getAllByRole('button', { name: 'Exclude' })[1]);
    await waitFor(() => expect(container.querySelectorAll('svg [data-el]').length).toBe(6));
    expect(within(walls).getAllByRole('button', { name: 'Confirm' })).toHaveLength(3);
    fireEvent.click(within(walls).getAllByRole('button', { name: 'Confirm' })[0]);
    await waitFor(() => expect(screen.getByText('External wall W1 (recognised)')).toBeInTheDocument());
  });
  it('O: opening a drawing, finding and confirming elements makes no network request', async () => {
    const f = vi.fn(), x = vi.spyOn(XMLHttpRequest.prototype, 'open'), b = vi.fn();
    vi.stubGlobal('fetch', f);
    Object.defineProperty(navigator, 'sendBeacon', { value: b, configurable: true });
    try {
      await openRoom();
      fireEvent.click(within(screen.getByRole('region', { name: 'Walls list' })).getAllByRole('button', { name: 'Confirm' })[0]);
      await waitFor(() => expect(screen.getByText('4.200 m')).toBeInTheDocument());
      expect(f).not.toHaveBeenCalled(); expect(x).not.toHaveBeenCalled(); expect(b).not.toHaveBeenCalled();
    } finally { vi.unstubAllGlobals(); x.mockRestore(); }
  });
  it('M: full customer journey: drawing → elements → bill with VAT → export → save → reopen gives the same total', async () => {
    const blobs: Blob[] = [];
    const origCreate = URL.createObjectURL, origRevoke = URL.revokeObjectURL;
    URL.createObjectURL = ((b: Blob) => { blobs.push(b); return `blob:TEST-${blobs.length}`; }) as typeof URL.createObjectURL;
    URL.revokeObjectURL = () => undefined;
    try {
      const view = await openRoom();
      fireEvent.click(within(screen.getByRole('region', { name: 'Walls list' })).getAllByRole('button', { name: 'Confirm' })[0]);
      await waitFor(() => expect(screen.getByText('4.200 m')).toBeInTheDocument());
      fireEvent.click(within(screen.getByRole('region', { name: 'Rooms list' })).getByRole('button', { name: 'Confirm' }));
      await waitFor(() => expect(screen.getByText('12.000 m²')).toBeInTheDocument());
      // Two bill items: the wall (4.2 m × KES 1,500) and the room floor (12 m² × KES 2,000), each with a dated, sourced rate.
      fireEvent.click(screen.getByRole('button', { name: 'Add item' }));
      fireEvent.click(screen.getByRole('button', { name: 'Add item' }));
      const room = [...(screen.getByLabelText('Item 2 measurement') as HTMLSelectElement).options].find((o) => /BEDROOM 1/.test(o.text))!;
      fireEvent.change(screen.getByLabelText('Item 2 measurement'), { target: { value: room.value } });
      for (const [i, rate] of [[1, '1500'], [2, '2000']] as const) {
        fireEvent.change(screen.getByLabelText(`Item ${i} description`), { target: { value: i === 1 ? 'TEST walling' : 'TEST floor finish' } });
        fireEvent.change(screen.getByLabelText(`Item ${i} rate (KES)`), { target: { value: rate } });
        fireEvent.change(screen.getByLabelText(`Item ${i} rate from`), { target: { value: 'rate-library' } });
        fireEvent.change(screen.getByLabelText(`Item ${i} rate source`), { target: { value: 'TEST rate library' } });
        fireEvent.change(screen.getByLabelText(`Item ${i} rate date`), { target: { value: '2026-11-01' } });
        fireEvent.change(screen.getByLabelText(`Item ${i} rate location`), { target: { value: 'TEST town' } });
      }
      for (const [l, v] of [['Preliminaries %', '0'], ['Contingency %', '0'], ['Bill-level overheads & profit %', '0'], ['VAT %', '16'], ['VAT rate effective from', '2026-01-01']]) fireEvent.change(screen.getByLabelText(l), { target: { value: v } });
      // Hand check: 4.2 × 1,500 = 6,300; 12 × 2,000 = 24,000; measured works 30,300; VAT 16 % = 4,848; total 35,148.
      const totals = () => screen.getByText('TOTAL').closest('table')!.textContent!.replace(/\s+/g, ' ');
      await waitFor(() => expect(totals()).toMatch(/Measured works ?KES 30,300\.00/));
      expect(totals()).toMatch(/VAT ?KES 4,848\.00/);
      expect(totals()).toMatch(/TOTAL ?KES 35,148\.00/);
      // Export Excel (a file is produced in the browser).
      const before = blobs.length;
      fireEvent.click(screen.getByRole('button', { name: 'Export Excel (with formulas)' }));
      await waitFor(() => expect(blobs.length).toBe(before + 1), { timeout: 10_000 });
      expect(blobs[blobs.length - 1].size).toBeGreaterThan(1000);
      // Save the project, then reopen it in a fresh workbench.
      fireEvent.click(screen.getByRole('button', { name: 'Save project (.json)' }));
      await waitFor(() => expect(screen.getByText(/Project saved, with the drawing inside the file\./)).toBeInTheDocument());
      const saved = blobs[blobs.length - 1];
      const text = await new Promise<string>((res) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.readAsText(saved); });
      expect(JSON.parse(text).format).toBe('building-suite-pro/qs-takeoff-project');
      view.unmount(); localStorage.clear();
      render(createElement(TakeoffWorkbench));
      fireEvent.change(screen.getByLabelText('Open project (.json)'), { target: { files: [new File([text], 'TEST-room-rev-A-takeoff-project.json', { type: 'application/json' })] } });
      await waitFor(() => expect(screen.getByText(/Every quantity was recomputed/)).toBeInTheDocument(), { timeout: 10_000 });
      await waitFor(() => expect(totals()).toMatch(/TOTAL ?KES 35,148\.00/));
      expect(screen.getByText('Wall 200 mm (recognised)')).toBeInTheDocument();
    } finally { URL.createObjectURL = origCreate; URL.revokeObjectURL = origRevoke; }
  });
  it('the elements panel passes the workbench accessibility rules (axe)', async () => {
    await openRoom();
    const panel = screen.getByText('Elements on this sheet').parentElement!;
    panel.querySelectorAll('details').forEach((d) => { d.open = true; });
    const r = await axe.run(panel, { runOnly: { type: 'rule', values: ['label', 'button-name', 'select-name', 'empty-table-header', 'th-has-data-cells', 'aria-allowed-role', 'aria-valid-attr-value'] } });
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' | ')}`)).toEqual([]);
  });
});
