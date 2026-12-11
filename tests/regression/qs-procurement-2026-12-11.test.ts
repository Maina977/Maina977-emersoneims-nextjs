/**
 * Building Suite Pro Stage 5: procurement and the trace chain. TEST values; hand-worked figures.
 */
import { describe, it, expect } from 'vitest';
import { createElement } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { buildBoq, type Adjustments } from '@/lib/qs/boq';
import { plan, snapshot, draftOrders, traceChain, procurementFromJson, procurementHasWork, orderCsv, emptyProcurement, emptyProcRow, type ProcurementDraft } from '@/lib/qs/procurement';
import { emptyForm, emptyBarRow, type RebarForm } from '@/lib/qs/tradeForms';
import type { ItemDraft } from '@/lib/qs/project';
import type { Measurement, Quantity } from '@/lib/qs/takeoff';
import ProcurementPanel from '@/components/qs/ProcurementPanel';

const rate = (value: number) => ({ value, currency: 'KES' as const, source: 'TEST', date: '2026-11-01', location: 'TEST', kind: 'rate-library' as const, tier: 'verified' as const });
const adj: Adjustments = { preliminaries: { kind: 'percent', pct: 0 }, contingencyPct: 0, overheadsProfitPct: 0, vat: { pct: 16, effectiveFrom: '2023-07-01' } };
const bill = (cementBags = 120, rev = 'A') => buildBoq([
  { code: 'C', section: 'S', trade: '', description: 'TEST cement', unit: 'No', links: [], scheduledQuantity: { value: cementBags, source: 'TEST' }, rate: rate(800) },
  { code: 'R', section: 'S', trade: '', description: 'TEST Y12 bar', unit: 'kg', links: [], scheduledQuantity: { value: 1234.5, source: 'TEST' }, rate: rate(150) },
], new Map(), adj, rev);

function draft(): ProcurementDraft {
  return {
    rows: [
      { ...emptyProcRow('C', 'TEST cement 42.5N'), allowancePct: '5', allowanceSource: 'TEST site practice note', packSize: '1', packLabel: '50 kg bag', stage: 'Walling', supplier: 'TEST X', leadDays: '7', requiredBy: '2027-01-20', pricePerPack: '800', priceSource: 'TEST quote 1', reorderAt: '15', used: '50' },
      { ...emptyProcRow('R', 'TEST Y12 bar 12 m'), packSize: '10.656', packLabel: '12 m Y12 bar', stage: 'Frame', supplier: 'TEST Y', requiredBy: '2027-02-05', pricePerPack: '1200', priceSource: 'TEST quote 2' },
    ],
    orders: [{ no: 'PO-1', supplier: 'TEST X', date: '2027-01-10', status: 'sent', lines: [{ itemCode: 'C', packs: '100', pricePerPack: '800' }] }],
    deliveries: [{ orderNo: 'PO-1', itemCode: 'C', date: '2027-01-15', packs: '60', note: 'TEST DN 1', storage: 'TEST store', pricePerPack: '' }],
    history: [],
  };
}

describe('procurement plan', () => {
  const p = plan(bill(), draft());
  it('cement: 120 × 1.05 = 126 bags, order by 2027-01-13, planned 100,800; rebar: ceil(1234.5 / 10.656) = 116 bars, planned 139,200', () => {
    expect(p.errors).toEqual([]);
    const [c, r] = p.rows;
    expect([c.required, c.packs, c.orderBy, c.plannedCost]).toEqual([126, 126, '2027-01-13', 100800]);
    expect([r.packs, r.procurementQty, r.plannedCost, r.allowanceNote]).toEqual([116, 1236.096, 139200, 'no allowance entered']);
  });
  it('ordered, received, stock, outstanding, reorder, consumption', () => {
    const c = p.rows[0];
    expect([c.ordered, c.received, c.stockOnSite, c.outstandingPacks, c.reorder]).toEqual([100, 60, 10, 26, true]);
    expect(c.consumptionVsDesignPct).toBe(-58.3);   // 50 / 120 − 1
    expect(p.warnings.join(' ')).toMatch(/C: stock on site 10 No is at or below the reorder level/);
  });
  it('budget: planned 240,000, committed 80,000, actual 48,000; cash flow by month', () => {
    expect(p.budget).toEqual({ planned: 240000, committed: 80000, actual: 48000, variance: -192000 });
    expect(p.cashflow).toEqual([{ month: '2027-01', planned: 100800, committed: 80000, actual: 48000 }, { month: '2027-02', planned: 139200, committed: 0, actual: 0 }]);
  });
  it('a revision that cuts cement to 80 bags shows 16 packs over-ordered against the snapshot', () => {
    const snap = snapshot(bill(), draft(), '2027-01-11');
    const after = plan(bill(80, 'B'), snap);
    expect(after.impactAgainst).toBe('A (2027-01-11)');
    expect(after.impact).toEqual([{ itemCode: 'C', from: 120, to: 80, packsNeeded: 84, packsOrdered: 100, action: 'over-ordered by 16 pack(s): reduce or cancel' }]);
  });
  it('drafts one order per supplier for the outstanding packs', () => {
    const next = draftOrders(p, draft(), '2027-01-12', 'PO-');
    expect(next.orders.slice(1).map((o) => [o.no, o.supplier, o.status, o.lines.map((l) => `${l.itemCode}:${l.packs}@${l.pricePerPack}`).join()])).toEqual([
      ['PO-2', 'TEST X', 'draft', 'C:26@800'], ['PO-3', 'TEST Y', 'draft', 'R:116@1200'],
    ]);
  });
  it('refuses deliveries against unknown orders and more used than received', () => {
    const d = draft(); d.deliveries.push({ ...d.deliveries[0], orderNo: 'PO-9' }); d.rows[0].used = '70';
    const errs = plan(bill(), d).errors.join(' | ');
    expect(errs).toMatch(/order PO-9 not found/);
    expect(errs).toMatch(/used \(70\) is more than received \(60\)/);
  });
  it('an allowance needs its source; a pack size is required', () => {
    const d = draft(); d.rows[0].allowanceSource = ''; d.rows[1].packSize = '';
    const errs = plan(bill(), d).errors.join(' | ');
    expect(errs).toMatch(/allowance source is required/);
    expect(errs).toMatch(/pack size \(in the bill unit\) is required/);
  });
  it('order CSV carries the draft notice and the total', () => {
    const csv = orderCsv(draft().orders[0], p.rows, 'DRAFT — TEST');
    expect(csv.split('\r\n')[0]).toBe('"DRAFT — TEST"');
    expect(csv).toContain('"Total","","","","","80000"');
  });
});

describe('trace chain', () => {
  it('material → element → sheet → measurement → formula → design → allowance → procurement', () => {
    const m: Measurement = { id: 'M1', kind: 'linear', sheetId: 'S1', label: 'TEST wall', points: [{ x: 0, y: 0 }, { x: 10, y: 0 }], metresPerUnit: 1, user: 'TEST', at: '2026-12-11T00:00:00Z', revision: 'A' };
    const q: Quantity = { id: 'M1', kind: 'linear', unit: 'm', gross: 10, deductions: 0, net: 10, holes: [] };
    const items = [{ code: 'C', section: 'S', description: 'TEST cement', measurementId: 'M1', factor: '12', rate: '', source: '', date: '', location: '', rateKind: '' }] as ItemDraft[];
    const p = plan(bill(), draft());
    const steps = traceChain(draft().rows[0], items, new Map([['M1', q]]), [m], new Map([['S1', 'A-101 Ground floor']]), bill(), p.rows[0]);
    expect(steps.map((s) => s.step)).toEqual(['Material', 'Element (bill item)', 'Drawing sheet(s)', 'Measurement(s)', 'Formula', 'Design quantity', 'Allowance', 'Procurement quantity']);
    const v = Object.fromEntries(steps.map((s) => [s.step, s.value]));
    expect(v['Drawing sheet(s)']).toBe('A-101 Ground floor');
    expect(v['Measurement(s)']).toContain('M1 TEST wall = 10 m');
    expect(v.Formula).toBe('measurement × factor 12');
    expect(v['Procurement quantity']).toBe('126 × 50 kg bag (1 No) = 126 No');
  });
  it('a trade item shows the engine formula and inputs', () => {
    const form: RebarForm = { ...(emptyForm('rebar') as RebarForm), code: 'R', description: 'TEST', bars: [{ ...emptyBarRow(), mark: '01', size: '12', shape: 'straight', a: { value: '6000', source: 'TEST S-1' }, members: { value: '1', source: 'TEST' }, perMember: { value: '10', source: 'TEST' } }] };
    const items = [{ code: 'R', section: 'S', description: 'TEST bar', measurementId: '', factor: '', rate: '', source: '', date: '', location: '', rateKind: '', trade: { name: 'Reinforcement', unit: 'kg', scheduled: { value: 53.27, source: 'TEST' }, lineCode: 'R.1', form } }] as ItemDraft[];
    const steps = traceChain(draft().rows[1], items, new Map(), [], new Map(), bill(), undefined);
    const v = Object.fromEntries(steps.map((s) => [s.step, s.value]));
    expect(v.Formula).toMatch(/BS 4449 nominal/);
    expect(v.Inputs).toMatch(/mark 01/);
  });
});

describe('saved procurement section', () => {
  it('round-trips exactly; refuses unknown statuses and extra fields', () => {
    const d = draft();
    expect(procurementFromJson(JSON.parse(JSON.stringify(d)))).toEqual(d);
    const bad = JSON.parse(JSON.stringify(d)); bad.orders[0].status = 'paid';
    expect(() => procurementFromJson(bad)).toThrow(/status is not an allowed value/);
    expect(() => procurementFromJson({ ...d, secret: '' })).toThrow(/fields this format does not have/);
    expect(procurementHasWork(emptyProcurement())).toBe(false);
  });
});

describe('Procurement panel', () => {
  it('adds a bill item, shows packs, budget and the trace', () => {
    let value: ProcurementDraft = emptyProcurement();
    const props = { boq: bill(), items: [] as ItemDraft[], quantities: new Map(), measurements: [], sheetLabels: new Map(), today: '2027-01-01' };
    const { rerender } = render(createElement(ProcurementPanel, { ...props, value, onChange: (d) => { value = d; } }));
    fireEvent.click(screen.getByRole('button', { name: /Procurement: list/ }));
    fireEvent.change(screen.getByLabelText('Add a bill item to the procurement list'), { target: { value: 'C' } });
    expect(value.rows.map((r) => r.itemCode)).toEqual(['C']);
    value = draft();
    rerender(createElement(ProcurementPanel, { ...props, value, onChange: (d) => { value = d; } }));
    expect(screen.getByTestId('proc-row-C').textContent).toContain('126 × 50 kg bag');
    expect(screen.getByTestId('proc-budget').textContent).toContain('240,000.00');
    fireEvent.click(screen.getAllByRole('button', { name: 'Trace' })[0]);
    expect(screen.getByLabelText('Trace chain for C').textContent).toMatch(/not found in the bill|Element/);
  });
});
