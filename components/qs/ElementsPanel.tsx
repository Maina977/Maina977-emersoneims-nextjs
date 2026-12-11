'use client';

/**
 * Building Suite Pro Stage 3: recognised elements on the current sheet (2026-12-11).
 * The list and the drawing share one selection. Each element can be corrected (its
 * label), excluded, or confirmed; only confirmed elements become measurements, which
 * then flow into trades and the bill like any other measurement. Status labels only,
 * never percentages.
 */
import { useState } from 'react';
import { countByName, DEFAULT_OPTIONS, recognise, RecogniseError, type ElementKind, type RecogniseInput, type RecognisedElement, type RecognitionStatus } from '@/lib/qs/recognise';
import type { Pt } from '@/lib/qs/takeoff';

export type Decision = 'proposed' | 'confirmed' | 'excluded';
export interface ElementRow extends RecognisedElement { decision: Decision; edited: string }

export const STATUS_COLOUR: Record<RecognitionStatus, string> = { 'clear match': '#16a34a', check: '#d97706', unclear: '#dc2626' };
const STATUS_CLASS: Record<RecognitionStatus, string> = { 'clear match': 'text-emerald-300', check: 'text-amber-300', unclear: 'text-red-300' };
const KIND_LABEL: Record<ElementKind, string> = { wall: 'Walls', opening: 'Openings in walls', room: 'Rooms', column: 'Columns', mark: 'Door and window marks', symbol: 'Symbols (named blocks)' };
const GROUP_LABEL: Partial<Record<ElementKind, string>> = { column: 'Column', mark: 'Mark', symbol: 'Symbol' };
const ORDER: ElementKind[] = ['wall', 'opening', 'room', 'column', 'mark', 'symbol'];
const input = 'rounded border border-slate-600 bg-slate-900 px-1 py-0.5 text-xs';
const btn = 'rounded border border-slate-600 px-2 py-0.5 text-xs disabled:opacity-40';

export default function ElementsPanel({ rows, onRows, selected, onSelect, canFind, gather, onMeasure }: {
  rows: ElementRow[];
  onRows: (r: ElementRow[]) => void;
  selected: string | null;
  onSelect: (id: string | null) => void;
  /** False until the sheet is calibrated. */
  canFind: boolean;
  /** Collects the sheet's lines, text, outlines and blocks in sheet units. */
  gather: (o: { minWallM: number; maxWallM: number }) => Promise<RecogniseInput>;
  /** Adds a measurement; returns an error message, or null when added. */
  onMeasure: (kind: 'linear' | 'area' | 'count', label: string, points: Pt[]) => string | null;
}) {
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const [notes, setNotes] = useState<string[]>([]);
  const [range, setRange] = useState({ min: String(DEFAULT_OPTIONS.minWallM * 1000), max: String(DEFAULT_OPTIONS.maxWallM * 1000) });

  const find = async () => {
    setErr(''); setBusy('Looking for elements…'); setNotes([]);
    try {
      const min = Number(range.min) / 1000, max = Number(range.max) / 1000;
      if (!(min > 0 && max > min && max <= 1.5)) throw new RecogniseError('Enter a wall thickness range in mm, from above 0 up to 1500');
      const r = recognise(await gather({ minWallM: min, maxWallM: max }), { minWallM: min, maxWallM: max });
      onRows(r.elements.map((e) => ({ ...e, decision: 'proposed', edited: e.label })));
      setNotes(r.notes);
      onSelect(null);
    } catch (e) { setErr(e instanceof RecogniseError ? e.message : `Could not search the sheet: ${(e as Error).message}`); }
    setBusy('');
  };
  const set = (id: string, patch: Partial<ElementRow>) => onRows(rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const confirm = (r: ElementRow) => {
    const label = `${r.edited.trim() || r.label} (recognised)`;
    const e = r.kind === 'wall' || r.kind === 'opening' ? onMeasure('linear', label, r.line!)
      : r.kind === 'room' && r.poly ? onMeasure('area', label, r.poly)
        : r.at ? onMeasure('count', label, [r.at]) : 'Nothing to measure on this element';
    if (e) setErr(e); else { setErr(''); set(r.id, { decision: 'confirmed' }); }
  };
  /** One count measurement for every proposed element of a name (marks, symbols, columns). */
  const confirmGroup = (kind: ElementKind, name: string) => {
    const g = rows.filter((r) => r.kind === kind && r.name === name && r.decision === 'proposed' && r.at);
    if (!g.length) return;
    const e = onMeasure('count', `${GROUP_LABEL[kind]} ${name} × ${g.length} (recognised)`, g.map((r) => r.at!));
    if (e) { setErr(e); return; }
    const ids = new Set(g.map((r) => r.id));
    onRows(rows.map((r) => (ids.has(r.id) ? { ...r, decision: 'confirmed' } : r)));
  };

  const live = rows.filter((r) => r.decision !== 'excluded');
  return (
    <div className="rounded border border-slate-700 p-3 space-y-2 text-xs">
      <div className="text-sm font-semibold">Elements on this sheet</div>
      <p className="text-slate-400">
        Finds walls (two parallel faces, or a filled band on a scan), openings, rooms, columns, door and window marks and named
        symbols. Each is a proposal: check it on the drawing, correct its label, exclude it, or confirm it. Only confirmed
        elements become measurements. Wall lengths are measured over openings; deduct the openings in the walling trade.
      </p>
      <div className="flex flex-wrap items-end gap-2">
        <label>Wall thickness from <input value={range.min} onChange={(e) => setRange({ ...range, min: e.target.value })} className={`${input} w-14`} aria-label="Minimum wall thickness in mm" /></label>
        <label>to <input value={range.max} onChange={(e) => setRange({ ...range, max: e.target.value })} className={`${input} w-14`} aria-label="Maximum wall thickness in mm" /> mm</label>
        <button type="button" onClick={find} disabled={!canFind || !!busy} className="rounded bg-sky-700 px-2 py-1 text-white disabled:opacity-40">Find elements</button>
        {rows.length > 0 && <button type="button" onClick={() => { onRows([]); onSelect(null); }} className={btn}>Clear</button>}
      </div>
      {!canFind && <p className="text-slate-400">Calibrate this sheet first: thicknesses and areas need the scale.</p>}
      {busy && <p className="text-amber-300" role="status">{busy}</p>}
      <p className="text-red-300" role="alert">{err}</p>
      {notes.map((n) => <p key={n} className="text-amber-300">{n}</p>)}
      {rows.length > 0 && (
        <p className="text-slate-300" role="status">
          {live.length} proposed or confirmed ({rows.filter((r) => r.decision === 'confirmed').length} confirmed, {rows.length - live.length} excluded).
          Colours on the drawing: <span style={{ color: STATUS_COLOUR['clear match'] }}>clear match</span>, <span style={{ color: STATUS_COLOUR.check }}>check</span>, <span style={{ color: STATUS_COLOUR.unclear }}>unclear</span>, <span className="text-sky-300">confirmed</span>.
        </p>
      )}
      {ORDER.map((kind) => {
        const list = rows.filter((r) => r.kind === kind);
        if (!list.length) return null;
        const grouped = kind === 'mark' || kind === 'symbol' || kind === 'column';
        return (
          <details key={kind} open={kind === 'wall' || kind === 'room'}>
            <summary className="cursor-pointer font-semibold">{KIND_LABEL[kind]} ({list.length})</summary>
            {grouped && (
              <ul className="my-1 space-y-1">
                {countByName(list.filter((r) => r.decision !== 'excluded'), kind).map(({ name, count }) => (
                  <li key={name} className="flex flex-wrap items-center gap-2">
                    <span>{name}: {count}</span>
                    <button type="button" className={btn} disabled={!list.some((r) => r.name === name && r.decision === 'proposed')} onClick={() => confirmGroup(kind, name)}>Confirm as one count</button>
                  </li>
                ))}
              </ul>
            )}
            <div className="relative max-h-72 overflow-auto" role="region" aria-label={`${KIND_LABEL[kind]} list`} tabIndex={0}>
              <table className="w-full">
                <thead><tr className="text-left text-slate-400"><th scope="col">Id</th><th scope="col">Label (edit to correct)</th><th scope="col">Status</th><th scope="col">Size</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
                <tbody>
                  {list.map((r) => (
                    <tr key={r.id} className={`border-t border-slate-800 ${selected === r.id ? 'bg-slate-800/70' : ''} ${r.decision === 'excluded' ? 'opacity-50' : ''}`}>
                      <td className="py-1"><button type="button" className="underline" onClick={() => onSelect(r.id)} aria-label={`Show ${r.id} on the drawing`}>{r.id}</button></td>
                      <td><input value={r.edited} disabled={r.decision !== 'proposed'} onChange={(e) => set(r.id, { edited: e.target.value })} className={`${input} w-full min-w-[8rem]`} aria-label={`Label of ${r.id}`} /></td>
                      <td className={STATUS_CLASS[r.status]} title={r.reason}>{r.decision === 'confirmed' ? <span className="text-sky-300">confirmed</span> : r.decision === 'excluded' ? 'excluded' : r.status}<div className="text-slate-500">{r.reason}</div></td>
                      <td className="whitespace-nowrap">{r.lengthM !== undefined ? `${r.lengthM.toFixed(2)} m` : r.widthM !== undefined ? `${r.widthM.toFixed(2)} m` : r.areaM2 !== undefined ? `${r.areaM2.toFixed(2)} m²` : ''}{r.thicknessM !== undefined ? `, ${Math.round(r.thicknessM * 1000)} mm` : ''}</td>
                      <td className="whitespace-nowrap">
                        {r.decision === 'proposed' && !grouped && <button type="button" className={btn} onClick={() => confirm(r)} disabled={r.kind === 'room' && !r.poly} title={r.kind === 'room' && !r.poly ? 'No outline: measure this room by hand' : ''}>Confirm</button>}
                        {r.decision === 'proposed' && grouped && <button type="button" className={btn} onClick={() => confirm(r)}>Confirm one</button>}
                        {r.decision !== 'confirmed' && <button type="button" className={`${btn} ml-1`} onClick={() => set(r.id, { decision: r.decision === 'excluded' ? 'proposed' : 'excluded' })}>{r.decision === 'excluded' ? 'Include' : 'Exclude'}</button>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        );
      })}
    </div>
  );
}
