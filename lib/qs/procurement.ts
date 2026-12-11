/**
 * Building Suite Pro: procurement (Stage 5, 2026-12-11).
 *
 * The procurement list is built from bill items. The design quantity is always
 * the CURRENT bill quantity for the item, so a drawing revision flows through.
 * Each row adds an optional allowance (a value with its source, or none),
 * rounds up to whole packs, and has a stage, supplier, lead time, required-by
 * date and a price per pack with its source.
 *
 *   required = design × (1 + allowance %)
 *   packs    = ceil(required ÷ pack size)
 *   procurement quantity = packs × pack size
 *
 * Orders, deliveries and usage give: ordered, received, stock on site
 * (received − used), outstanding packs, reorder flags (stock at or below the
 * reorder level while more is still needed), and budget (planned / committed /
 * actual). Cash flow by month uses required-by, order and delivery dates.
 * Consumption against design is reported once usage is entered.
 *
 * Revision impact: the current design quantities are compared with the latest
 * snapshot the user recorded. It flags packs over-ordered, or still to order.
 *
 * Trace chain, per row:
 *   material → bill item (element) → drawing sheet(s) → measurement(s)
 *   → formula and inputs (trade engine) → design quantity → allowance
 *   → procurement quantity.
 */
import type { Boq, BoqLine } from './boq';
import type { ItemDraft } from './project';
import type { Measurement, Quantity } from './takeoff';
import { calculateTrade } from './tradeForms';
import { ceilCount } from './trades';
import { roundMoney } from './rateBuildUp';
import { checkShape } from './shapeCheck';

export const PROCUREMENT_ENGINE_VERSION = 'qs-procurement 1.0.0 (2026-12-11)';
const money = roundMoney;
const r3 = (x: number) => Math.round(x * 1000) / 1000;

export type OrderStatus = 'draft' | 'sent' | 'part-delivered' | 'delivered' | 'cancelled';
export const ORDER_STATUSES: OrderStatus[] = ['draft', 'sent', 'part-delivered', 'delivered', 'cancelled'];

export interface ProcRowDraft {
  itemCode: string; material: string;
  allowancePct: string; allowanceSource: string;
  packSize: string; packLabel: string;
  stage: string; supplier: string; leadDays: string; requiredBy: string;
  pricePerPack: string; priceSource: string;
  reorderAt: string; used: string;
}
export interface OrderLineDraft { itemCode: string; packs: string; pricePerPack: string }
export interface OrderDraft { no: string; supplier: string; date: string; status: OrderStatus | ''; lines: OrderLineDraft[] }
export interface DeliveryDraft { orderNo: string; itemCode: string; date: string; packs: string; note: string; storage: string; pricePerPack: string }
export interface SnapshotDraft { revision: string; date: string; rows: Array<{ itemCode: string; designQty: string }> }
export interface ProcurementDraft { rows: ProcRowDraft[]; orders: OrderDraft[]; deliveries: DeliveryDraft[]; history: SnapshotDraft[] }

export const emptyProcRow = (itemCode = '', material = ''): ProcRowDraft => ({ itemCode, material, allowancePct: '', allowanceSource: '', packSize: '', packLabel: '', stage: '', supplier: '', leadDays: '', requiredBy: '', pricePerPack: '', priceSource: '', reorderAt: '', used: '' });
export const emptyOrderLine = (): OrderLineDraft => ({ itemCode: '', packs: '', pricePerPack: '' });
export const emptyOrder = (): OrderDraft => ({ no: '', supplier: '', date: '', status: '', lines: [] });
export const emptyDelivery = (): DeliveryDraft => ({ orderNo: '', itemCode: '', date: '', packs: '', note: '', storage: '', pricePerPack: '' });
export const emptyProcurement = (): ProcurementDraft => ({ rows: [], orders: [], deliveries: [], history: [] });

// ---------------------------------------------------------------- parsing (collect errors; never default)
class Errs {
  list: string[] = [];
  num(label: string, s: string, min: number, max: number): number {
    const t = s.trim();
    if (t === '') { this.list.push(`${label} is required`); return NaN; }
    const n = Number(t);
    if (!Number.isFinite(n) || !(n >= min && n <= max)) { this.list.push(`${label}: "${s}" must be a number from ${min} to ${max}`); return NaN; }
    return n;
  }
  opt(label: string, s: string, min: number, max: number): number | null { return s.trim() === '' ? null : this.num(label, s, min, max); }
  date(label: string, s: string): string { const t = s.trim(); if (!/^\d{4}-\d{2}-\d{2}$/.test(t) || Number.isNaN(Date.parse(t))) this.list.push(`${label}: give the date as YYYY-MM-DD`); return t; }
  text(label: string, s: string): string { const t = s.trim(); if (!t) this.list.push(`${label} is required`); return t; }
}
const BIG = 1e12;

export interface PlanRow {
  itemCode: string; material: string; unit: string; stage: string; supplier: string;
  design: number; allowancePct: number; allowanceNote: string; required: number;
  packSize: number; packLabel: string; packs: number; procurementQty: number;
  requiredBy: string; orderBy: string | null; pricePerPack: number | null; plannedCost: number | null;
  ordered: number; received: number; used: number | null; stockOnSite: number | null; outstandingPacks: number;
  reorder: boolean; consumptionVsDesignPct: number | null;
  errors: string[];
}
export interface ProcurementPlan {
  rows: PlanRow[]; errors: string[]; warnings: string[];
  budget: { planned: number | null; committed: number; actual: number; variance: number | null };
  cashflow: Array<{ month: string; planned: number; committed: number; actual: number }>;
  impact: Array<{ itemCode: string; from: number; to: number; packsNeeded: number; packsOrdered: number; action: string }> | null;
  impactAgainst: string | null;
}

/** The date `days` before `iso` (order-by = required-by − lead time). */
function daysBefore(iso: string, days: number): string { const t = new Date(Date.parse(iso) - days * 86400000); return t.toISOString().slice(0, 10); }

export function plan(boq: Boq | null, d: ProcurementDraft): ProcurementPlan {
  const lines = new Map((boq?.lines ?? []).map((l) => [l.code, l]));
  const errors: string[] = [], warnings: string[] = [];
  const seen = new Set<string>();
  const orderLines = d.orders.filter((o) => o.status !== 'cancelled').flatMap((o) => o.lines.map((l) => ({ o, l })));
  // Only deliveries against a live order that carries the item count as received (an error is reported for the rest).
  const validDeliveries = d.deliveries.filter((x) => orderLines.some(({ o, l }) => o.no === x.orderNo && l.itemCode === x.itemCode));
  const rows: PlanRow[] = d.rows.map((r, i) => {
    const e = new Errs();
    const tag = `Row ${i + 1} (${r.itemCode || 'no item'})`;
    const line: BoqLine | undefined = lines.get(r.itemCode.trim());
    if (!line) e.list.push(`${tag}: choose a bill item`);
    if (seen.has(r.itemCode)) e.list.push(`${tag}: this bill item is listed twice`);
    seen.add(r.itemCode);
    const material = e.text(`${tag}: material`, r.material);
    let allowance = 0, allowanceNote = 'no allowance entered';
    if (r.allowancePct.trim() || r.allowanceSource.trim()) {
      allowance = e.num(`${tag}: allowance %`, r.allowancePct, 0, 50);
      allowanceNote = `${allowance} % (${e.text(`${tag}: allowance source`, r.allowanceSource)})`;
    }
    const packSize = e.num(`${tag}: pack size (in the bill unit)`, r.packSize, 1e-6, BIG);
    const packLabel = e.text(`${tag}: pack description`, r.packLabel);
    const requiredBy = r.requiredBy.trim() ? e.date(`${tag}: required by`, r.requiredBy) : '';
    const lead = e.opt(`${tag}: lead time (days)`, r.leadDays, 0, 3650);
    const price = e.opt(`${tag}: price per pack (KES)`, r.pricePerPack, 0, BIG);
    if (price !== null) e.text(`${tag}: price source`, r.priceSource);
    const reorderAt = e.opt(`${tag}: reorder level`, r.reorderAt, 0, BIG);
    const used = e.opt(`${tag}: used to date`, r.used, 0, BIG);
    const design = line?.quantity ?? 0;
    const required = design * (1 + (Number.isFinite(allowance) ? allowance : 0) / 100);
    const packs = Number.isFinite(packSize) && packSize > 0 ? ceilCount(required / packSize) : 0;
    const ordered = orderLines.filter((x) => x.l.itemCode === r.itemCode).reduce((a, x) => a + (Number(x.l.packs) || 0), 0);
    const received = validDeliveries.filter((x) => x.itemCode === r.itemCode).reduce((a, x) => a + (Number(x.packs) || 0), 0);
    const receivedQty = received * (packSize || 0);
    const stock = used === null ? null : r3(receivedQty - used);
    if (stock !== null && stock < 0) e.list.push(`${tag}: used (${used}) is more than received (${r3(receivedQty)})`);
    return {
      itemCode: r.itemCode, material, unit: line?.unit ?? '', stage: r.stage.trim(), supplier: r.supplier.trim(),
      design, allowancePct: allowance, allowanceNote, required: r3(required), packSize, packLabel, packs, procurementQty: r3(packs * packSize),
      requiredBy, orderBy: requiredBy && lead !== null ? daysBefore(requiredBy, lead) : null,
      pricePerPack: price, plannedCost: price === null ? null : money(packs * price),
      ordered, received, used, stockOnSite: stock, outstandingPacks: Math.max(0, packs - ordered),
      reorder: reorderAt !== null && stock !== null && stock <= reorderAt && receivedQty < required,
      consumptionVsDesignPct: used !== null && design > 0 ? Math.round((used / design - 1) * 1000) / 10 : null,
      errors: e.list,
    };
  });
  for (const r of rows) errors.push(...r.errors);
  // Orders and deliveries must refer to known rows and orders.
  const codes = new Set(d.rows.map((r) => r.itemCode));
  const orderNos = new Set<string>();
  for (const [i, o] of d.orders.entries()) {
    const e = new Errs();
    const no = e.text(`Order ${i + 1}: number`, o.no);
    if (orderNos.has(no)) e.list.push(`Order ${no}: number repeated`);
    orderNos.add(no);
    e.text(`Order ${no || i + 1}: supplier`, o.supplier); e.date(`Order ${no || i + 1}: date`, o.date);
    if (!ORDER_STATUSES.includes(o.status as OrderStatus)) e.list.push(`Order ${no || i + 1}: choose a status`);
    for (const [k, l] of o.lines.entries()) {
      if (!codes.has(l.itemCode)) e.list.push(`Order ${no} line ${k + 1}: ${l.itemCode || 'no item'} is not on the procurement list`);
      e.num(`Order ${no} line ${k + 1}: packs`, l.packs, 1, BIG); e.num(`Order ${no} line ${k + 1}: price per pack`, l.pricePerPack, 0, BIG);
      if (l.packs.trim() && !Number.isInteger(Number(l.packs))) e.list.push(`Order ${no} line ${k + 1}: packs must be whole`);
    }
    errors.push(...e.list);
  }
  for (const [i, x] of d.deliveries.entries()) {
    const e = new Errs();
    const o = d.orders.find((y) => y.no === x.orderNo);
    if (!o) e.list.push(`Delivery ${i + 1}: order ${x.orderNo || '(none)'} not found`);
    else if (!o.lines.some((l) => l.itemCode === x.itemCode)) e.list.push(`Delivery ${i + 1}: ${x.itemCode || 'no item'} is not on order ${o.no}`);
    else if (o.status === 'cancelled') e.list.push(`Delivery ${i + 1}: order ${o.no} is cancelled`);
    e.date(`Delivery ${i + 1}: date`, x.date); e.num(`Delivery ${i + 1}: packs`, x.packs, 1, BIG);
    e.text(`Delivery ${i + 1}: delivery note`, x.note);
    if (x.pricePerPack.trim()) e.num(`Delivery ${i + 1}: invoiced price per pack`, x.pricePerPack, 0, BIG);
    errors.push(...e.list);
  }
  for (const r of rows) {
    if (r.received > r.ordered) warnings.push(`${r.itemCode}: ${r.received} packs received but ${r.ordered} ordered.`);
    if (r.ordered > r.packs) warnings.push(`${r.itemCode}: ${r.ordered} packs ordered, ${r.packs} needed (over-ordered by ${r.ordered - r.packs}).`);
    if (r.reorder) warnings.push(`${r.itemCode}: stock on site ${r.stockOnSite} ${r.unit} is at or below the reorder level; ${r.outstandingPacks} pack(s) not yet ordered.`);
  }

  // Budget and cash flow.
  const planned = rows.every((r) => r.plannedCost !== null) ? money(rows.reduce((a, r) => a + (r.plannedCost ?? 0), 0)) : null;
  const committed = money(orderLines.reduce((a, x) => a + (Number(x.l.packs) || 0) * (Number(x.l.pricePerPack) || 0), 0));
  const deliveryPrice = (x: DeliveryDraft) => {
    if (x.pricePerPack.trim()) return Number(x.pricePerPack) || 0;
    const l = d.orders.find((o) => o.no === x.orderNo)?.lines.find((y) => y.itemCode === x.itemCode);
    return Number(l?.pricePerPack) || 0;
  };
  const actual = money(validDeliveries.reduce((a, x) => a + (Number(x.packs) || 0) * deliveryPrice(x), 0));
  const months = new Map<string, { planned: number; committed: number; actual: number }>();
  const add = (date: string, k: 'planned' | 'committed' | 'actual', v: number) => {
    if (!/^\d{4}-\d{2}/.test(date)) return;
    const m = date.slice(0, 7); const cur = months.get(m) ?? { planned: 0, committed: 0, actual: 0 };
    cur[k] = money(cur[k] + v); months.set(m, cur);
  };
  for (const r of rows) if (r.plannedCost !== null && r.requiredBy) add(r.requiredBy, 'planned', r.plannedCost);
  for (const { o, l } of orderLines) add(o.date, 'committed', (Number(l.packs) || 0) * (Number(l.pricePerPack) || 0));
  for (const x of validDeliveries) add(x.date, 'actual', (Number(x.packs) || 0) * deliveryPrice(x));
  const cashflow = [...months.entries()].sort().map(([month, v]) => ({ month, ...v }));

  // Revision impact against the latest snapshot.
  const last = d.history[d.history.length - 1];
  const impact = last ? rows.map((r) => {
    const prev = Number(last.rows.find((x) => x.itemCode === r.itemCode)?.designQty ?? NaN);
    const from = Number.isFinite(prev) ? prev : 0;
    const action = r.ordered > r.packs ? `over-ordered by ${r.ordered - r.packs} pack(s): reduce or cancel` : r.design !== from && r.outstandingPacks > 0 && r.ordered > 0 ? `order ${r.outstandingPacks} more pack(s)` : r.design !== from ? 'changed; nothing ordered yet' : 'no change';
    return { itemCode: r.itemCode, from, to: r.design, packsNeeded: r.packs, packsOrdered: r.ordered, action };
  }).filter((x) => x.from !== x.to || x.action.startsWith('over')) : null;

  return { rows, errors, warnings, budget: { planned, committed, actual, variance: planned === null ? null : money(actual - planned) }, cashflow, impact, impactAgainst: last ? `${last.revision} (${last.date})` : null };
}

/** Records the current design quantities as a snapshot (history), for the next revision comparison. */
export function snapshot(boq: Boq, d: ProcurementDraft, date: string): ProcurementDraft {
  const lines = new Map(boq.lines.map((l) => [l.code, l]));
  return { ...d, history: [...d.history, { revision: boq.revision, date, rows: d.rows.map((r) => ({ itemCode: r.itemCode, designQty: String(lines.get(r.itemCode)?.quantity ?? '') })) }] };
}

/** Draft orders for each supplier's outstanding packs (rows with a supplier and a price). */
export function draftOrders(p: ProcurementPlan, d: ProcurementDraft, date: string, prefix: string): ProcurementDraft {
  const bySupplier = new Map<string, PlanRow[]>();
  for (const r of p.rows) if (r.outstandingPacks > 0 && r.supplier && r.pricePerPack !== null) bySupplier.set(r.supplier, [...(bySupplier.get(r.supplier) ?? []), r]);
  let n = d.orders.length;
  const orders = [...bySupplier.entries()].map(([supplier, rs]) => ({ no: `${prefix}${++n}`, supplier, date, status: 'draft' as const, lines: rs.map((r) => ({ itemCode: r.itemCode, packs: String(r.outstandingPacks), pricePerPack: String(r.pricePerPack) })) }));
  return { ...d, orders: [...d.orders, ...orders] };
}

// ---------------------------------------------------------------- trace chain
export interface TraceStep { step: string; value: string }
export function traceChain(row: ProcRowDraft, items: ItemDraft[], quantities: Map<string, Quantity>, measurements: Measurement[], sheetLabels: Map<string, string>, boq: Boq | null, p: PlanRow | undefined): TraceStep[] {
  const item = items.find((x) => x.code === row.itemCode);
  const steps: TraceStep[] = [{ step: 'Material', value: row.material || '(not named)' }];
  if (!item) return [...steps, { step: 'Bill item', value: 'not found in the bill' }];
  steps.push({ step: 'Element (bill item)', value: `${item.code} ${item.description}${item.section ? ` [${item.section}]` : ''}${item.trade ? ` (${item.trade.name})` : ''}` });
  let ids: string[] = [];
  let formula = '', inputs: string[] = [];
  if (item.trade) {
    const blob = JSON.stringify(item.trade.form);
    ids = [...quantities.keys()].filter((id) => blob.includes(`"${id}"`));
    try {
      const l = calculateTrade(item.trade.form, quantities).find((x) => x.code === item.trade!.lineCode);
      if (l) { formula = l.formula; inputs = l.inputs; }
    } catch (e) { formula = `cannot be recomputed: ${(e as Error).message}`; }
  } else if (item.measurementId) {
    ids = [item.measurementId];
    formula = `measurement × factor ${item.factor || '1'}`;
  } else if (item.imported) formula = `imported quantity: ${item.imported.source}`;
  const ms = ids.map((id) => measurements.find((m) => m.id === id)).filter((m): m is Measurement => !!m);
  steps.push({ step: 'Drawing sheet(s)', value: [...new Set(ms.map((m) => sheetLabels.get(m.sheetId) ?? m.sheetId))].join('; ') || (item.imported ? 'model or schedule file (see the imported source)' : 'none') });
  steps.push({ step: 'Measurement(s)', value: ms.map((m) => { const q = quantities.get(m.id); return `${m.id} ${m.label}${q ? ` = ${q.net} ${q.unit}` : ''} (rev ${m.revision})`; }).join('; ') || 'none' });
  steps.push({ step: 'Formula', value: formula || 'none' });
  if (inputs.length) steps.push({ step: 'Inputs', value: inputs.join('; ') });
  const line = boq?.lines.find((l) => l.code === item.code);
  steps.push({ step: 'Design quantity', value: line ? `${line.quantity} ${line.unit} (bill revision ${boq!.revision})` : 'bill not available' });
  if (p) {
    steps.push({ step: 'Allowance', value: p.allowanceNote });
    steps.push({ step: 'Procurement quantity', value: `${p.packs} × ${p.packLabel} (${p.packSize} ${p.unit}) = ${p.procurementQty} ${p.unit}` });
  }
  return steps;
}

// ---------------------------------------------------------------- saved file (strict)
const TEMPLATE = {
  rows: [emptyProcRow()],
  orders: [{ ...emptyOrder(), lines: [emptyOrderLine()] }],
  deliveries: [emptyDelivery()],
  history: [{ revision: '', date: '', rows: [{ itemCode: '', designQty: '' }] }],
};
export function procurementFromJson(v: unknown): ProcurementDraft { return checkShape(v, TEMPLATE, 'procurement', { status: ['', ...ORDER_STATUSES] }, 5000) as ProcurementDraft; }
export const procurementHasWork = (d: ProcurementDraft) => JSON.stringify(d) !== JSON.stringify(emptyProcurement());

/** One order as CSV (draft). */
export function orderCsv(o: OrderDraft, rows: PlanRow[], notice: string): string {
  const cell = (x: string | number) => { const t = typeof x === 'number' ? String(x) : /^[=+\-@\t\r]/.test(x) ? `'${x}` : x; return `"${t.replace(/"/g, '""')}"`; };
  const out: Array<Array<string | number>> = [[notice], [`Purchase order ${o.no} (draft)`], ['Supplier', o.supplier], ['Date', o.date], ['Status', o.status], [], ['Item', 'Material', 'Pack', 'Packs', 'Price per pack (KES)', 'Amount (KES)']];
  let total = 0;
  for (const l of o.lines) {
    const r = rows.find((x) => x.itemCode === l.itemCode);
    const amt = money((Number(l.packs) || 0) * (Number(l.pricePerPack) || 0)); total += amt;
    out.push([l.itemCode, r?.material ?? '', r?.packLabel ?? '', Number(l.packs) || 0, Number(l.pricePerPack) || 0, amt]);
  }
  out.push(['Total', '', '', '', '', money(total)]);
  return out.map((r) => r.map(cell).join(',')).join('\r\n');
}
