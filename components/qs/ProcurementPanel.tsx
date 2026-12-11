'use client';

/**
 * Procurement panel (Stage 5, 2026-12-11). The engine is lib/qs/procurement.
 * It covers the procurement list from bill items, packs, stages, suppliers,
 * lead times, draft purchase orders, deliveries and storage, usage and stock,
 * reorder flags, budget, cash flow by month, revision impact against recorded
 * snapshots, and the trace chain for each row. Everything is a draft. Order
 * CSVs carry the DRAFT notice.
 */
import { useMemo, useState, type ReactNode } from 'react';
import type { Boq } from '@/lib/qs/boq';
import { DRAFT_NOTICE } from '@/lib/qs/boq';
import type { ItemDraft } from '@/lib/qs/project';
import type { Measurement, Quantity } from '@/lib/qs/takeoff';
import {
  plan, snapshot, draftOrders, traceChain, orderCsv, emptyProcRow, emptyOrderLine, emptyOrder, emptyDelivery, ORDER_STATUSES, PROCUREMENT_ENGINE_VERSION,
  type ProcurementDraft, type ProcRowDraft,
} from '@/lib/qs/procurement';

const input = 'rounded bg-slate-900 border border-slate-700 px-2 py-1 text-xs text-white min-w-0';
const kes = (n: number) => n.toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
function F({ label, value, onChange, w = 'w-24', placeholder }: { label: string; value: string; onChange: (v: string) => void; w?: string; placeholder?: string }) {
  return <label className="flex flex-col text-[11px]"><span className="text-slate-400">{label}</span><input aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={`${input} ${w}`} /></label>;
}
function Box({ title, children }: { title: string; children: ReactNode }) {
  return <div className="space-y-1 rounded border border-slate-800 p-2"><div className="text-xs font-semibold">{title}</div>{children}</div>;
}
function save(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a'); a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function ProcurementPanel({ boq, items, quantities, measurements, sheetLabels, value, onChange, today = new Date().toISOString().slice(0, 10) }: {
  boq: Boq | null; items: ItemDraft[]; quantities: Map<string, Quantity>; measurements: Measurement[]; sheetLabels: Map<string, string>;
  value: ProcurementDraft; onChange: (d: ProcurementDraft) => void; today?: string;
}) {
  const [open, setOpen] = useState(false);
  const [trace, setTrace] = useState<string | null>(null);
  const [prefix, setPrefix] = useState('PO-');
  const d = value;
  const p = useMemo(() => plan(boq, d), [boq, d]);
  const setRow = (i: number, r: ProcRowDraft) => onChange({ ...d, rows: d.rows.map((x, j) => (j === i ? r : x)) });
  const unlisted = (boq?.lines ?? []).filter((l) => !d.rows.some((r) => r.itemCode === l.code));

  return (
    <section className="rounded border border-slate-700 p-3 space-y-3" aria-label="Procurement">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="text-sm font-semibold">{open ? '▾' : '▸'} Procurement: list, orders, deliveries, stock, budget, cash flow</button>
      {open && (
        <div className="space-y-3 text-xs">
          <p className="text-[11px] text-amber-200">{DRAFT_NOTICE} Design quantities come live from the current bill. A drawing revision changes them here, and "Revision impact" compares them with your last recorded snapshot.</p>
          <div className="flex flex-wrap items-end gap-2">
            <label className="flex flex-col text-[11px]"><span className="text-slate-400">Add a bill item to the list</span>
              <select aria-label="Add a bill item to the procurement list" value="" onChange={(e) => { const l = boq?.lines.find((x) => x.code === e.target.value); if (l) onChange({ ...d, rows: [...d.rows, emptyProcRow(l.code, l.description)] }); }} className={input}>
                <option value="">{boq ? (unlisted.length ? 'choose…' : 'all bill items listed') : 'no bill yet'}</option>
                {unlisted.map((l) => <option key={l.code} value={l.code}>{l.code} {l.description} ({l.quantity} {l.unit})</option>)}
              </select></label>
            <button type="button" disabled={!boq || !d.rows.length} onClick={() => onChange(snapshot(boq!, d, today))} className="rounded bg-slate-700 px-2 py-1 disabled:opacity-40">Record snapshot (revision {boq?.revision ?? '–'})</button>
            <F label="Order number prefix" value={prefix} onChange={setPrefix} w="w-20" />
            <button type="button" onClick={() => onChange(draftOrders(p, d, today, prefix))} className="rounded bg-emerald-800 px-2 py-1 text-white">Draft orders for outstanding packs</button>
          </div>

          {d.rows.map((r, i) => {
            const pr = p.rows[i];
            return (
              <div key={i} className="space-y-1 rounded border border-slate-800 p-2" data-testid={`proc-row-${r.itemCode}`}>
                <div className="flex flex-wrap items-end gap-2">
                  <span className="font-semibold">{r.itemCode}</span>
                  <F label={`${r.itemCode} material`} value={r.material} onChange={(v) => setRow(i, { ...r, material: v })} w="w-44" />
                  <F label={`${r.itemCode} allowance %`} value={r.allowancePct} onChange={(v) => setRow(i, { ...r, allowancePct: v })} w="w-16" />
                  <F label={`${r.itemCode} allowance source`} value={r.allowanceSource} onChange={(v) => setRow(i, { ...r, allowanceSource: v })} w="w-36" />
                  <F label={`${r.itemCode} pack size (${pr?.unit || 'bill unit'})`} value={r.packSize} onChange={(v) => setRow(i, { ...r, packSize: v })} w="w-20" />
                  <F label={`${r.itemCode} pack`} value={r.packLabel} onChange={(v) => setRow(i, { ...r, packLabel: v })} w="w-28" placeholder="e.g. 50 kg bag" />
                  <F label={`${r.itemCode} stage`} value={r.stage} onChange={(v) => setRow(i, { ...r, stage: v })} w="w-28" placeholder="e.g. Foundations" />
                  <F label={`${r.itemCode} supplier`} value={r.supplier} onChange={(v) => setRow(i, { ...r, supplier: v })} w="w-32" />
                  <F label={`${r.itemCode} lead time (days)`} value={r.leadDays} onChange={(v) => setRow(i, { ...r, leadDays: v })} w="w-16" />
                  <F label={`${r.itemCode} required by`} value={r.requiredBy} onChange={(v) => setRow(i, { ...r, requiredBy: v })} placeholder="YYYY-MM-DD" />
                  <F label={`${r.itemCode} price per pack (KES)`} value={r.pricePerPack} onChange={(v) => setRow(i, { ...r, pricePerPack: v })} />
                  <F label={`${r.itemCode} price source`} value={r.priceSource} onChange={(v) => setRow(i, { ...r, priceSource: v })} w="w-36" />
                  <F label={`${r.itemCode} reorder level (${pr?.unit || 'unit'})`} value={r.reorderAt} onChange={(v) => setRow(i, { ...r, reorderAt: v })} w="w-16" />
                  <F label={`${r.itemCode} used to date (${pr?.unit || 'unit'})`} value={r.used} onChange={(v) => setRow(i, { ...r, used: v })} w="w-20" />
                  <button type="button" onClick={() => setTrace(trace === r.itemCode ? null : r.itemCode)} className="rounded bg-slate-700 px-2 py-0.5">{trace === r.itemCode ? 'Hide trace' : 'Trace'}</button>
                  <button type="button" aria-label={`remove ${r.itemCode} from the procurement list`} onClick={() => onChange({ ...d, rows: d.rows.filter((_, j) => j !== i) })} className="text-red-300">Remove</button>
                </div>
                {pr && pr.errors.length === 0 && (
                  <p className="text-[11px] text-slate-300">
                    Design {pr.design} {pr.unit} → required {pr.required} ({pr.allowanceNote}) → <strong>{pr.packs} × {pr.packLabel}</strong> = {pr.procurementQty} {pr.unit}
                    {pr.orderBy ? ` · order by ${pr.orderBy}` : ''}{pr.plannedCost !== null ? ` · planned KES ${kes(pr.plannedCost)}` : ''}
                    {` · ordered ${pr.ordered}, received ${pr.received} pack(s)`}{pr.stockOnSite !== null ? ` · stock ${pr.stockOnSite} ${pr.unit}` : ''}
                    {pr.consumptionVsDesignPct !== null ? ` · used ${pr.consumptionVsDesignPct >= 0 ? '+' : ''}${pr.consumptionVsDesignPct} % vs design` : ''}
                  </p>
                )}
                {pr?.errors.length ? <ul className="text-[11px] text-red-300">{pr.errors.map((e) => <li key={e}>{e}</li>)}</ul> : null}
                {trace === r.itemCode && (
                  <ol className="list-decimal pl-5 text-[11px] text-slate-300" aria-label={`Trace chain for ${r.itemCode}`}>
                    {traceChain(r, items, quantities, measurements, sheetLabels, boq, pr).map((s) => <li key={s.step}><span className="text-slate-400">{s.step}:</span> {s.value}</li>)}
                  </ol>
                )}
              </div>
            );
          })}

          <Box title="Purchase orders (draft)">
            <button type="button" onClick={() => onChange({ ...d, orders: [...d.orders, { ...emptyOrder(), lines: [emptyOrderLine()] }] })} className="rounded bg-slate-700 px-2 py-0.5">Add order</button>
            {d.orders.map((o, i) => {
              const setO = (n: typeof o) => onChange({ ...d, orders: d.orders.map((x, j) => (j === i ? n : x)) });
              return (
                <div key={i} className="space-y-1 border-t border-slate-800 pt-1">
                  <div className="flex flex-wrap items-end gap-2">
                    <F label={`Order ${i + 1} number`} value={o.no} onChange={(v) => setO({ ...o, no: v })} w="w-20" />
                    <F label={`Order ${i + 1} supplier`} value={o.supplier} onChange={(v) => setO({ ...o, supplier: v })} w="w-36" />
                    <F label={`Order ${i + 1} date`} value={o.date} onChange={(v) => setO({ ...o, date: v })} placeholder="YYYY-MM-DD" />
                    <label className="flex flex-col text-[11px]"><span className="text-slate-400">Order {i + 1} status</span>
                      <select aria-label={`Order ${i + 1} status`} value={o.status} onChange={(e) => setO({ ...o, status: e.target.value as typeof o.status })} className={input}><option value="">choose…</option>{ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}</select></label>
                    <button type="button" onClick={() => save(`order-${o.no || i + 1}.csv`, orderCsv(o, p.rows, DRAFT_NOTICE))} className="rounded bg-slate-700 px-2 py-0.5">CSV</button>
                    <button type="button" aria-label={`remove order ${i + 1}`} onClick={() => onChange({ ...d, orders: d.orders.filter((_, j) => j !== i) })} className="text-red-300">Remove</button>
                  </div>
                  {o.lines.map((l, k) => (
                    <div key={k} className="flex flex-wrap items-end gap-2 pl-4">
                      <F label={`Order ${i + 1} line ${k + 1} item`} value={l.itemCode} onChange={(v) => setO({ ...o, lines: o.lines.map((x, m) => (m === k ? { ...l, itemCode: v } : x)) })} w="w-16" />
                      <F label={`Order ${i + 1} line ${k + 1} packs`} value={l.packs} onChange={(v) => setO({ ...o, lines: o.lines.map((x, m) => (m === k ? { ...l, packs: v } : x)) })} w="w-16" />
                      <F label={`Order ${i + 1} line ${k + 1} price per pack`} value={l.pricePerPack} onChange={(v) => setO({ ...o, lines: o.lines.map((x, m) => (m === k ? { ...l, pricePerPack: v } : x)) })} />
                      <button type="button" aria-label={`remove order ${i + 1} line ${k + 1}`} onClick={() => setO({ ...o, lines: o.lines.filter((_, m) => m !== k) })} className="text-red-300">×</button>
                    </div>
                  ))}
                  <button type="button" onClick={() => setO({ ...o, lines: [...o.lines, emptyOrderLine()] })} className="ml-4 rounded bg-slate-800 px-2 py-0.5">Add line</button>
                </div>
              );
            })}
          </Box>

          <Box title="Deliveries and storage">
            <button type="button" onClick={() => onChange({ ...d, deliveries: [...d.deliveries, emptyDelivery()] })} className="rounded bg-slate-700 px-2 py-0.5">Add delivery</button>
            {d.deliveries.map((x, i) => {
              const setX = (n: typeof x) => onChange({ ...d, deliveries: d.deliveries.map((y, j) => (j === i ? n : y)) });
              return (
                <div key={i} className="flex flex-wrap items-end gap-2 border-t border-slate-800 pt-1">
                  <F label={`Delivery ${i + 1} order`} value={x.orderNo} onChange={(v) => setX({ ...x, orderNo: v })} w="w-20" />
                  <F label={`Delivery ${i + 1} item`} value={x.itemCode} onChange={(v) => setX({ ...x, itemCode: v })} w="w-16" />
                  <F label={`Delivery ${i + 1} date`} value={x.date} onChange={(v) => setX({ ...x, date: v })} placeholder="YYYY-MM-DD" />
                  <F label={`Delivery ${i + 1} packs`} value={x.packs} onChange={(v) => setX({ ...x, packs: v })} w="w-16" />
                  <F label={`Delivery ${i + 1} delivery note`} value={x.note} onChange={(v) => setX({ ...x, note: v })} w="w-28" />
                  <F label={`Delivery ${i + 1} storage`} value={x.storage} onChange={(v) => setX({ ...x, storage: v })} w="w-28" placeholder="e.g. store 1, covered" />
                  <F label={`Delivery ${i + 1} invoiced price per pack (optional)`} value={x.pricePerPack} onChange={(v) => setX({ ...x, pricePerPack: v })} />
                  <button type="button" aria-label={`remove delivery ${i + 1}`} onClick={() => onChange({ ...d, deliveries: d.deliveries.filter((_, j) => j !== i) })} className="text-red-300">Remove</button>
                </div>
              );
            })}
          </Box>

          {(p.errors.length > 0 || p.warnings.length > 0) && (
            <div>
              {p.errors.length > 0 && <ul className="text-[11px] text-red-300" role="alert">{p.errors.map((e) => <li key={e}>{e}</li>)}</ul>}
              {p.warnings.length > 0 && <ul className="text-[11px] text-amber-300">{p.warnings.map((w) => <li key={w}>{w}</li>)}</ul>}
            </div>
          )}

          <Box title="Budget">
            <p data-testid="proc-budget">Planned {p.budget.planned === null ? '— (a row has no price)' : `KES ${kes(p.budget.planned)}`} · committed (orders) KES {kes(p.budget.committed)} · actual (deliveries) KES {kes(p.budget.actual)}{p.budget.variance !== null ? ` · actual − planned KES ${kes(p.budget.variance)}` : ''}</p>
          </Box>
          <Box title="Cash flow by month">
            {p.cashflow.length === 0 ? <p className="text-slate-500">Enter required-by dates, orders or deliveries.</p> : (
              <table className="text-[11px]"><thead><tr className="text-left text-slate-400"><th className="pr-3">Month</th><th className="pr-3 text-right">Planned</th><th className="pr-3 text-right">Committed</th><th className="text-right">Actual</th></tr></thead>
                <tbody>{p.cashflow.map((c) => <tr key={c.month}><td className="pr-3">{c.month}</td><td className="pr-3 text-right">{kes(c.planned)}</td><td className="pr-3 text-right">{kes(c.committed)}</td><td className="text-right">{kes(c.actual)}</td></tr>)}</tbody></table>
            )}
          </Box>
          <Box title={`Revision impact${p.impactAgainst ? ` against snapshot ${p.impactAgainst}` : ''}`}>
            {p.impact === null ? <p className="text-slate-500">Record a snapshot first; later revisions are compared with it.</p> : p.impact.length === 0 ? <p>No change since the snapshot.</p> : (
              <ul data-testid="proc-impact">{p.impact.map((x) => <li key={x.itemCode}>{x.itemCode}: {x.from} → {x.to}; need {x.packsNeeded} pack(s), ordered {x.packsOrdered}: {x.action}</li>)}</ul>
            )}
            {d.history.length > 0 && <p className="text-[10px] text-slate-500">History: {d.history.map((h) => `${h.revision} (${h.date})`).join(' · ')}</p>}
          </Box>
          <p className="text-[10px] text-slate-500">{PROCUREMENT_ENGINE_VERSION}</p>
        </div>
      )}
    </section>
  );
}
