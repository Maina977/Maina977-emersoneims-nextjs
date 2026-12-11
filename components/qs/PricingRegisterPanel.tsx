'use client';

/**
 * Pricing register panel (Stage 4, 2026-12-11): view, add to and export the
 * rates file used for build-ups. Records are checked by the same parser as an
 * imported file. Ages are shown from each record's price date. "Older than" is
 * a threshold the user enters; there is no built-in shelf life.
 */
import { useState } from 'react';
import { RatesFileError, type RatesFile } from '@/lib/qs/rateBuildUp';
import type { ItemDraft } from '@/lib/qs/project';
import { newRegister, upsertRecord, removeRecord, registerRows, exportRegister, PRICING_REGISTER_VERSION } from '@/lib/qs/pricingRegister';

const input = 'rounded bg-slate-900 border border-slate-700 px-2 py-1 text-xs text-white min-w-0';
type Draft = Record<'code' | 'kind' | 'description' | 'specification' | 'unit' | 'value' | 'status' | 'title' | 'url' | 'publicationDate' | 'retrievalDate' | 'geography' | 'vat' | 'delivery' | 'basis' | 'confidence' | 'note', string>;
const EMPTY: Draft = { code: '', kind: '', description: '', specification: '', unit: '', value: '', status: '', title: '', url: '', publicationDate: '', retrievalDate: '', geography: '', vat: '', delivery: '', basis: '', confidence: '', note: '' };
const CHOICES: Partial<Record<keyof Draft, string[]>> = {
  kind: ['material', 'labour', 'plant', 'transport'], status: ['verified', 'indicative', 'unverified'], vat: ['inclusive', 'exclusive', 'not stated'],
  basis: ['materials-only', 'installed', 'labour', 'plant', 'transport'], confidence: ['high', 'medium', 'low'],
};
const LABELS: Record<keyof Draft, string> = {
  code: 'Code', kind: 'Kind', description: 'Description', specification: 'Specification', unit: 'Unit', value: 'Price (KES; blank if unverified)', status: 'Status',
  title: 'Source title', url: 'Source URL (https)', publicationDate: 'Publication date (YYYY-MM-DD or "not stated")', retrievalDate: 'Retrieval date (YYYY-MM-DD)',
  geography: 'Geography', vat: 'VAT', delivery: 'Delivery assumption', basis: 'Basis', confidence: 'Confidence', note: 'Note (optional)',
};
/** Form → record object for the parser (the parser does the checking). */
export function recordFromDraft(d: Draft): unknown {
  return {
    code: d.code.trim(), kind: d.kind, description: d.description, specification: d.specification, unit: d.unit, currency: 'KES',
    value: d.value.trim() === '' ? null : Number(d.value), source: { title: d.title, url: d.url.trim() },
    publicationDate: d.publicationDate.trim(), retrievalDate: d.retrievalDate.trim(), geography: d.geography, vat: d.vat, delivery: d.delivery,
    basis: d.basis, confidence: d.confidence, status: d.status, ...(d.note.trim() ? { note: d.note } : {}),
  };
}

export default function PricingRegisterPanel({ rates, items, onChange, today = new Date().toISOString().slice(0, 10) }: {
  rates: RatesFile | null; items: ItemDraft[]; onChange: (r: RatesFile | null) => void; today?: string;
}) {
  const [open, setOpen] = useState(false);
  const [d, setD] = useState<Draft>(EMPTY);
  const [replace, setReplace] = useState(false);
  const [meta, setMeta] = useState({ dataset: '', licence: '' });
  const [stale, setStale] = useState('');
  const [msg, setMsg] = useState('');
  const staleDays = stale.trim() === '' || !(Number(stale) >= 0) ? null : Number(stale);
  const rows = rates ? registerRows(rates, items, today, staleDays) : [];

  const save = () => {
    try {
      const next = rates ? upsertRecord(rates, recordFromDraft(d), replace) : newRegister(meta.dataset, meta.licence, recordFromDraft(d));
      onChange(next); setMsg(`Record ${d.code.trim()} saved: ${next.records.length} record(s) in the register.`); setD(EMPTY); setReplace(false);
    } catch (e) { setMsg(e instanceof RatesFileError ? `Not saved: ${e.message}` : `Not saved: ${(e as Error).message}`); }
  };
  const download = () => {
    if (!rates) return;
    const url = URL.createObjectURL(new Blob([exportRegister(rates)], { type: 'application/json' }));
    const a = document.createElement('a'); a.href = url; a.download = `${rates.dataset.replace(/[^\w.-]+/g, '-').slice(0, 60) || 'rates'}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <section className="rounded border border-slate-700 p-2 space-y-2" aria-label="Pricing register">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="text-xs font-semibold">{open ? '▾' : '▸'} Pricing register {rates ? `(${rates.records.length} records: ${rates.dataset})` : '(none loaded)'}</button>
      {open && (
        <div className="space-y-2 text-xs">
          {!rates && (
            <div className="flex flex-wrap gap-2">
              <label className="flex flex-col"><span className="text-slate-400">New register name</span><input aria-label="New register name" value={meta.dataset} onChange={(e) => setMeta({ ...meta, dataset: e.target.value })} className={`${input} w-56`} /></label>
              <label className="flex flex-col"><span className="text-slate-400">Permitted use / licence</span><input aria-label="Permitted use / licence" value={meta.licence} onChange={(e) => setMeta({ ...meta, licence: e.target.value })} className={`${input} w-72`} placeholder="e.g. own supplier quotations, internal use" /></label>
            </div>
          )}
          {rates && (
            <>
              <div className="flex flex-wrap items-end gap-3">
                <label className="flex flex-col"><span className="text-slate-400">Flag prices older than (days, optional)</span><input aria-label="Flag prices older than (days)" value={stale} onChange={(e) => setStale(e.target.value)} className={`${input} w-20`} inputMode="numeric" /></label>
                <button type="button" onClick={download} className="rounded bg-slate-700 px-2 py-1">Download register (.json)</button>
                <span className="text-slate-400">Licence: {rates.licence}</span>
              </div>
              <div className="relative overflow-x-auto" role="region" aria-label="Pricing register table, scrolls sideways" tabIndex={0}><table className="w-full min-w-[56rem] text-[11px]">
                <thead><tr className="text-left text-slate-400">{['Code', 'Description', 'Unit', 'KES', 'Status', 'Price date', 'Age (days)', 'Used by', 'Source', ''].map((h, i) => <th key={i} scope="col">{h || <span className="sr-only">Remove</span>}</th>)}</tr></thead>
                <tbody>{rows.map((r) => (
                  <tr key={r.record.code} className={`border-t border-slate-800 ${r.stale ? 'text-amber-300' : ''}`}>
                    <td>{r.record.code}</td><td>{r.record.description} ({r.record.specification})</td><td>{r.record.unit}</td>
                    <td className="text-right tabular-nums">{r.record.value === null ? 'quotation required' : r.record.value.toLocaleString('en-KE')}</td>
                    <td>{r.record.status}</td><td>{r.date}</td><td className="text-right">{r.ageDays}{r.stale ? ' (older than threshold)' : ''}</td>
                    <td>{r.usedBy.join(', ') || '—'}</td><td><a href={r.record.source.url} target="_blank" rel="noopener noreferrer" className="underline">{r.record.source.title}</a></td>
                    <td><button type="button" aria-label={`remove record ${r.record.code}`} disabled={r.usedBy.length > 0} title={r.usedBy.length ? 'Used by bill items: change those first' : ''} onClick={() => onChange(removeRecord(rates, r.record.code))} className="px-1 text-red-300 disabled:opacity-30">×</button></td>
                  </tr>
                ))}</tbody>
              </table></div>
            </>
          )}
          <fieldset className="rounded border border-slate-800 p-2"><legend className="px-1 text-slate-300">{rates ? 'Add or replace a record' : 'First record'}</legend>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(EMPTY) as Array<keyof Draft>).map((k) => (
                <label key={k} className="flex flex-col"><span className="text-slate-400">{LABELS[k]}</span>
                  {CHOICES[k] ? (
                    <select aria-label={`Record ${LABELS[k]}`} value={d[k]} onChange={(e) => setD({ ...d, [k]: e.target.value })} className={input}><option value="">choose…</option>{CHOICES[k]!.map((c) => <option key={c} value={c}>{c}</option>)}</select>
                  ) : (
                    <input aria-label={`Record ${LABELS[k]}`} value={d[k]} onChange={(e) => setD({ ...d, [k]: e.target.value })} className={`${input} ${['description', 'specification', 'title', 'url', 'note'].includes(k) ? 'w-56' : 'w-28'}`} />
                  )}
                </label>
              ))}
            </div>
            <div className="mt-2 flex items-center gap-3">
              {rates && <label><input type="checkbox" checked={replace} onChange={(e) => setReplace(e.target.checked)} /> Replace a record with the same code</label>}
              <button type="button" onClick={save} className="rounded bg-emerald-700 px-3 py-1 text-white">Save record</button>
            </div>
          </fieldset>
          <p role="status" className="text-slate-300">{msg}</p>
          <p className="text-[10px] text-slate-500">{PRICING_REGISTER_VERSION}. Every record needs its source, dates, geography, VAT treatment and delivery assumption. A record with no defensible price is saved as unverified, and any line using it stays "quotation required".</p>
        </div>
      )}
    </section>
  );
}
