'use client';

/**
 * Contract administration panel (Stage 4, 2026-12-11).
 *
 * Covers provisional and prime cost sums, the contract sum, the variation
 * register, interim valuations and the closing statement (draft final
 * account). The engine is lib/qs/contract, pure and unit-tested. Every value
 * is typed with its source, and nothing is defaulted. Each statement is a
 * DRAFT for a quantity surveyor and can be downloaded as CSV.
 */
import { useMemo, useState, type ReactNode } from 'react';
import type { Boq, Adjustments } from '@/lib/qs/boq';
import { DRAFT_NOTICE } from '@/lib/qs/boq';
import {
  contractSum, valueVariations, valuation, closingStatement, RATE_BASES, CONTRACT_ENGINE_VERSION,
  emptySum, emptyVariation, emptyVarItem, emptyValuation, emptyWorkDone, emptyVarDone, emptySumSpent, emptyMaterial, emptyRemeasure, emptySumActual,
  type ContractDraft, type Statement,
} from '@/lib/qs/contract';

const input = 'rounded bg-slate-900 border border-slate-700 px-2 py-1 text-xs text-white min-w-0';
const kes = (n: number) => n.toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function F({ label, value, onChange, placeholder, w = 'w-28' }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; w?: string }) {
  return <label className="flex flex-col text-[11px]"><span className="text-slate-400">{label}</span><input aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={`${input} ${w}`} /></label>;
}
function Choice({ label, value, options, onChange }: { label: string; value: string; options: Record<string, string>; onChange: (v: string) => void }) {
  return (
    <label className="flex flex-col text-[11px]"><span className="text-slate-400">{label}</span>
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className={input}>
        <option value="">choose…</option>{Object.entries(options).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </select></label>
  );
}
function Rows<T>({ title, rows, add, onChange, row }: { title: string; rows: T[]; add: () => T; onChange: (r: T[]) => void; row: (r: T, i: number, up: (r: T) => void) => ReactNode }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs"><span className="font-semibold">{title}</span>
        <button type="button" onClick={() => onChange([...rows, add()])} className="rounded bg-slate-700 px-2 py-0.5">Add</button></div>
      {rows.length === 0 ? <p className="text-[11px] text-slate-500">None.</p> : rows.map((r, i) => (
        <div key={i} className="flex flex-wrap items-end gap-2 rounded border border-slate-800 p-2">
          {row(r, i, (n) => onChange(rows.map((x, j) => (j === i ? n : x))))}
          <button type="button" aria-label={`remove ${title.toLowerCase()} ${i + 1}`} onClick={() => onChange(rows.filter((_, j) => j !== i))} className="text-xs text-red-300">Remove</button>
        </div>
      ))}
    </div>
  );
}

/** CSV with a DRAFT header; cells are quoted, and formula-leading characters are neutralised. */
export function statementCsv(title: string, s: Statement): string {
  // Amounts are numbers (a minus sign is a value); text that starts like a formula gets a leading apostrophe.
  const cell = (x: string | number) => { const t = typeof x === 'number' ? x.toFixed(2) : /^[=+\-@\t\r]/.test(x) ? `'${x}` : x; return `"${t.replace(/"/g, '""')}"`; };
  const rows: Array<Array<string | number>> = [[DRAFT_NOTICE], [title], ['Item', 'Amount (KES)', 'Basis'], ...s.lines.map((l) => [l.label, l.amount, l.basis])];
  if (s.total !== null) rows.push(['TOTAL', s.total, '']);
  rows.push([], ['Basis'], ...s.basis.map((b) => [b]), ...s.warnings.map((w) => [`Warning: ${w}`]));
  return rows.map((r) => r.map(cell).join(',')).join('\r\n');
}
function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a'); a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function StatementView({ title, s, file }: { title: string; s: Statement; file: string }) {
  return (
    <div className="space-y-1 rounded border border-slate-700 p-2" data-testid={`statement-${file}`}>
      <div className="flex items-center justify-between text-xs"><span className="font-semibold">{title}</span>
        {s.total !== null && <button type="button" onClick={() => download(`${file}.csv`, statementCsv(title, s))} className="rounded bg-slate-700 px-2 py-0.5">Download CSV</button>}</div>
      {s.errors.length > 0 && <ul className="text-[11px] text-red-300" role="alert">{s.errors.map((e) => <li key={e}>{e}</li>)}</ul>}
      {s.warnings.length > 0 && <ul className="text-[11px] text-amber-300">{s.warnings.map((w) => <li key={w}>{w}</li>)}</ul>}
      {s.lines.length > 0 && (
        <div className="overflow-x-auto" role="region" aria-label={`${title} table, scrolls sideways`} tabIndex={0}><table className="w-full min-w-[32rem] text-[11px]">
          <tbody>{s.lines.map((l, i) => <tr key={i} className="border-t border-slate-800"><td className="pr-2">{l.label}</td><td className="pr-2 text-right tabular-nums">{kes(l.amount)}</td><td className="text-slate-400">{l.basis}</td></tr>)}</tbody>
          {s.total !== null && <tfoot><tr className="border-t border-slate-600 font-semibold"><td>Total</td><td className="pr-2 text-right tabular-nums">{kes(s.total)}</td><td /></tr></tfoot>}
        </table></div>
      )}
      <p className="text-[10px] text-slate-500">{s.basis.join(' · ')}</p>
    </div>
  );
}

export default function ContractPanel({ boq, adj, value, onChange }: { boq: Boq | null; adj: Adjustments | null; value: ContractDraft; onChange: (d: ContractDraft) => void }) {
  const [open, setOpen] = useState(false);
  const d = value;
  const set = (p: Partial<ContractDraft>) => onChange({ ...d, ...p });
  const cs = useMemo(() => contractSum(boq, adj, d), [boq, adj, d]);
  const vs = useMemo(() => valueVariations(boq, adj, d), [boq, adj, d]);
  const closing = useMemo(() => closingStatement(boq, adj, d), [boq, adj, d]);
  const varStatement: Statement = { lines: vs.variations.map((v) => ({ label: `${v.ref} ${v.date}: ${v.description}`, amount: v.total, basis: `net ${kes(v.net)} + O&P ${kes(v.ohp)}` })), total: vs.total, errors: vs.errors, warnings: vs.warnings, basis: ['Bill and pro-rata rates carry the bill O&P %; star rates and dayworks as agreed'] };
  return (
    <section className="rounded border border-slate-700 p-3 space-y-3" aria-label="Contract administration">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="text-sm font-semibold">{open ? '▾' : '▸'} Contract: sums, variations, valuations, closing statement</button>
      {open && (
        <div className="space-y-4">
          <p className="text-[11px] text-amber-200">{DRAFT_NOTICE} The statements below need a complete bill, with every item priced and every adjustment entered. Retention and its limit come from your contract conditions: give the clause.</p>
          <div className="flex flex-wrap gap-2">
            <F label="Retention %" value={d.terms.retentionPct} onChange={(v) => set({ terms: { ...d.terms, retentionPct: v } })} w="w-20" />
            <F label="Retention limit (% of contract sum)" value={d.terms.retentionLimitPct} onChange={(v) => set({ terms: { ...d.terms, retentionLimitPct: v } })} w="w-20" />
            <F label="Retention terms source" value={d.terms.source} onChange={(v) => set({ terms: { ...d.terms, source: v } })} placeholder="e.g. Conditions cl. 34.2" w="w-56" />
          </div>
          <Rows title="Provisional and prime cost sums" rows={d.sums} add={emptySum} onChange={(sums) => set({ sums })} row={(r, i, up) => (
            <>
              <F label={`Sum ${i + 1} code`} value={r.code} onChange={(v) => up({ ...r, code: v })} w="w-16" />
              <Choice label={`Sum ${i + 1} kind`} value={r.kind} options={{ provisional: 'Provisional sum', 'prime-cost': 'Prime cost sum' }} onChange={(v) => up({ ...r, kind: v as typeof r.kind })} />
              <F label={`Sum ${i + 1} description`} value={r.description} onChange={(v) => up({ ...r, description: v })} w="w-48" />
              <F label={`Sum ${i + 1} amount (KES)`} value={r.amount} onChange={(v) => up({ ...r, amount: v })} />
              <F label={`Sum ${i + 1} source`} value={r.source} onChange={(v) => up({ ...r, source: v })} w="w-40" />
              {r.kind === 'prime-cost' && <F label={`Sum ${i + 1} profit %`} value={r.profitPct} onChange={(v) => up({ ...r, profitPct: v })} w="w-16" />}
              {r.kind === 'prime-cost' && <F label={`Sum ${i + 1} attendance (KES)`} value={r.attendance} onChange={(v) => up({ ...r, attendance: v })} />}
            </>
          )} />
          <StatementView title="Contract sum" s={cs} file="contract-sum" />

          <Rows title="Variations" rows={d.variations} add={emptyVariation} onChange={(variations) => set({ variations })} row={(v, i, up) => (
            <div className="w-full space-y-2">
              <div className="flex flex-wrap gap-2">
                <F label={`Variation ${i + 1} reference`} value={v.ref} onChange={(x) => up({ ...v, ref: x })} w="w-20" placeholder="e.g. AI-04" />
                <F label={`Variation ${i + 1} date`} value={v.date} onChange={(x) => up({ ...v, date: x })} placeholder="YYYY-MM-DD" />
                <F label={`Variation ${i + 1} instructed by`} value={v.instructedBy} onChange={(x) => up({ ...v, instructedBy: x })} w="w-40" />
                <F label={`Variation ${i + 1} description`} value={v.description} onChange={(x) => up({ ...v, description: x })} w="w-64" />
              </div>
              <Rows title={`Variation ${i + 1} items`} rows={v.items} add={emptyVarItem} onChange={(items) => up({ ...v, items })} row={(it, k, upi) => (
                <>
                  <F label={`V${i + 1} item ${k + 1} bill code`} value={it.code} onChange={(x) => upi({ ...it, code: x })} w="w-16" />
                  <F label={`V${i + 1} item ${k + 1} description`} value={it.description} onChange={(x) => upi({ ...it, description: x })} w="w-40" />
                  <F label={`V${i + 1} item ${k + 1} unit`} value={it.unit} onChange={(x) => upi({ ...it, unit: x })} w="w-14" />
                  <F label={`V${i + 1} item ${k + 1} qty + / −`} value={it.qtyChange} onChange={(x) => upi({ ...it, qtyChange: x })} w="w-20" />
                  <F label={`V${i + 1} item ${k + 1} rate (KES)`} value={it.rate} onChange={(x) => upi({ ...it, rate: x })} w="w-24" />
                  <Choice label={`V${i + 1} item ${k + 1} rate basis`} value={it.basis} options={Object.fromEntries(RATE_BASES.map((b) => [b, b]))} onChange={(x) => upi({ ...it, basis: x as typeof it.basis })} />
                  <F label={`V${i + 1} item ${k + 1} rate source`} value={it.rateSource} onChange={(x) => upi({ ...it, rateSource: x })} w="w-40" />
                </>
              )} />
            </div>
          )} />
          <StatementView title="Variation register" s={varStatement} file="variations" />

          <Rows title="Interim valuations" rows={d.valuations} add={emptyValuation} onChange={(valuations) => set({ valuations })} row={(v, i, up) => (
            <div className="w-full space-y-2">
              <div className="flex flex-wrap gap-2">
                <F label={`Valuation ${i + 1} number`} value={v.no} onChange={(x) => up({ ...v, no: x })} w="w-16" />
                <F label={`Valuation ${i + 1} date`} value={v.date} onChange={(x) => up({ ...v, date: x })} placeholder="YYYY-MM-DD" />
                <F label={`Valuation ${i + 1} preliminaries to date (KES)`} value={v.prelimsToDate} onChange={(x) => up({ ...v, prelimsToDate: x })} />
                <F label={`Valuation ${i + 1} preliminaries source`} value={v.prelimsSource} onChange={(x) => up({ ...v, prelimsSource: x })} w="w-40" />
                <F label={`Valuation ${i + 1} previously paid (KES)`} value={v.previousPaid} onChange={(x) => up({ ...v, previousPaid: x })} />
              </div>
              <Rows title={`Valuation ${i + 1} work to date`} rows={v.work} add={emptyWorkDone} onChange={(work) => up({ ...v, work })} row={(w, k, upw) => (
                <><F label={`Val ${i + 1} work ${k + 1} bill code`} value={w.code} onChange={(x) => upw({ ...w, code: x })} w="w-16" /><F label={`Val ${i + 1} work ${k + 1} quantity to date`} value={w.qtyToDate} onChange={(x) => upw({ ...w, qtyToDate: x })} /></>
              )} />
              <Rows title={`Valuation ${i + 1} variations`} rows={v.variations} add={emptyVarDone} onChange={(variations) => up({ ...v, variations })} row={(w, k, upw) => (
                <><F label={`Val ${i + 1} variation ${k + 1} reference`} value={w.ref} onChange={(x) => upw({ ...w, ref: x })} w="w-20" /><F label={`Val ${i + 1} variation ${k + 1} % complete`} value={w.pctDone} onChange={(x) => upw({ ...w, pctDone: x })} w="w-16" /></>
              )} />
              <Rows title={`Valuation ${i + 1} PS/PC spend`} rows={v.sums} add={emptySumSpent} onChange={(sums) => up({ ...v, sums })} row={(w, k, upw) => (
                <><F label={`Val ${i + 1} sum ${k + 1} code`} value={w.code} onChange={(x) => upw({ ...w, code: x })} w="w-16" /><F label={`Val ${i + 1} sum ${k + 1} spend to date (KES)`} value={w.spentToDate} onChange={(x) => upw({ ...w, spentToDate: x })} /><F label={`Val ${i + 1} sum ${k + 1} source`} value={w.source} onChange={(x) => upw({ ...w, source: x })} w="w-40" /></>
              )} />
              <Rows title={`Valuation ${i + 1} materials on site`} rows={v.materials} add={emptyMaterial} onChange={(materials) => up({ ...v, materials })} row={(w, k, upw) => (
                <><F label={`Val ${i + 1} material ${k + 1} description`} value={w.description} onChange={(x) => upw({ ...w, description: x })} w="w-40" /><F label={`Val ${i + 1} material ${k + 1} value (KES)`} value={w.value} onChange={(x) => upw({ ...w, value: x })} /><F label={`Val ${i + 1} material ${k + 1} source`} value={w.source} onChange={(x) => upw({ ...w, source: x })} w="w-40" /></>
              )} />
              <StatementView title={`Valuation ${v.no || i + 1} (draft)`} s={valuation(boq, adj, d, i)} file={`valuation-${v.no || i + 1}`} />
            </div>
          )} />

          <div className="space-y-2">
            <Rows title="Closing: actual PS/PC expenditure" rows={d.closing.sumsActual} add={emptySumActual} onChange={(sumsActual) => set({ closing: { ...d.closing, sumsActual } })} row={(w, k, upw) => (
              <><F label={`Actual ${k + 1} sum code`} value={w.code} onChange={(x) => upw({ ...w, code: x })} w="w-16" /><F label={`Actual ${k + 1} amount (KES)`} value={w.actual} onChange={(x) => upw({ ...w, actual: x })} /><F label={`Actual ${k + 1} source`} value={w.source} onChange={(x) => upw({ ...w, source: x })} w="w-40" /></>
            )} />
            <Rows title="Closing: remeasured items" rows={d.closing.remeasure} add={emptyRemeasure} onChange={(remeasure) => set({ closing: { ...d.closing, remeasure } })} row={(w, k, upw) => (
              <><F label={`Remeasure ${k + 1} bill code`} value={w.code} onChange={(x) => upw({ ...w, code: x })} w="w-16" /><F label={`Remeasure ${k + 1} final quantity`} value={w.finalQty} onChange={(x) => upw({ ...w, finalQty: x })} /><F label={`Remeasure ${k + 1} source`} value={w.source} onChange={(x) => upw({ ...w, source: x })} w="w-40" /></>
            )} />
            <StatementView title="Closing statement (draft final account)" s={closing} file="closing-statement" />
          </div>
          <p className="text-[10px] text-slate-500">{CONTRACT_ENGINE_VERSION}</p>
        </div>
      )}
    </section>
  );
}
