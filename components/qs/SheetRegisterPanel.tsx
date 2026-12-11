'use client';

/**
 * Sheet register (Building Suite Pro stage 2.3): one row per sheet, proposed from the words on the sheet
 * (lib/qs/sheetRegister), confirmed or corrected by the user. The "missing for a bill" list uses confirmed rows only.
 */
import type { RegisterEntry } from '@/lib/qs/project';
import { missingForBill, type Discipline, type SheetProposal, type SheetType } from '@/lib/qs/sheetRegister';

const DISCIPLINES: Discipline[] = ['Architectural', 'Structural', 'Civil', 'Mechanical', 'Electrical', 'Plumbing and drainage', 'Landscape', 'Survey'];
const TYPES: SheetType[] = ['Site plan', 'Floor plan', 'Foundation plan', 'Roof plan', 'Section', 'Elevation', 'Detail', 'Schedule', 'Reinforcement', 'Layout', 'Title / cover'];
const input = 'rounded border border-slate-600 bg-slate-900 px-1 py-0.5 text-xs';

/** A register row pre-filled from a proposal, not yet confirmed. */
export function entryFromProposal(sheetId: string, label: string, p: SheetProposal | null): RegisterEntry {
  return {
    sheetId, label,
    discipline: p?.discipline?.value ?? '', type: p?.type?.value ?? '', drawingNumber: p?.drawingNumber?.value ?? '',
    revisionOnSheet: p?.revision?.value ?? '', dateOnSheet: p?.date?.value ?? '', printedStatus: p?.status?.value ?? '',
    scale: p && p.scales.length === 1 ? p.scales[0] : null, confirmed: false,
  };
}

export default function SheetRegisterPanel({ entries, proposals, currentSheetId, onChange, onUseScale }: {
  entries: RegisterEntry[]; proposals: Record<string, SheetProposal>; currentSheetId: string | null;
  onChange: (e: RegisterEntry[]) => void; onUseScale: (n: number) => void;
}) {
  if (!entries.length) return null;
  const set = (i: number, patch: Partial<RegisterEntry>) => onChange(entries.map((e, k) => (k === i ? { ...e, ...patch, confirmed: patch.confirmed ?? false } : e)));
  const confirmed = entries.filter((e) => e.confirmed);
  const missing = missingForBill(confirmed.map((e) => ({ sheetId: e.sheetId, label: e.label, discipline: e.discipline as Discipline | '', type: e.type as SheetType | '', scale: e.scale })));
  const cur = entries.find((e) => e.sheetId === currentSheetId);
  const ev = (id: string, k: keyof SheetProposal) => { const v = proposals[id]?.[k]; return v && typeof v === 'object' && 'evidence' in v ? `read from: "${v.evidence}"` : undefined; };
  return (
    <div className="rounded border border-slate-700 p-3 space-y-2">
      <div className="text-sm font-semibold">Sheet register</div>
      <p className="text-xs text-slate-400">
        Proposed from the words on each sheet (hover a field to see what it was read from). Correct anything wrong, then tick Confirmed.
        The status column is what the sheet itself says; this tool does not issue or approve drawings.
      </p>
      <div className="max-h-72 overflow-auto">
        <table className="w-full text-xs">
          <thead><tr className="text-left text-slate-400"><th>Sheet</th><th>Discipline</th><th>Type</th><th>Drawing no.</th><th>Rev</th><th>Scale 1:</th><th>Printed status</th><th>Confirmed</th></tr></thead>
          <tbody>
            {entries.map((e, i) => (
              <tr key={e.sheetId} className={`border-t border-slate-800 ${e.sheetId === currentSheetId ? 'bg-slate-800/50' : ''}`}>
                <td className="max-w-[10rem] truncate" title={e.label}>{e.label}</td>
                <td><select aria-label={`Discipline of ${e.label}`} title={ev(e.sheetId, 'discipline')} value={e.discipline} onChange={(x) => set(i, { discipline: x.target.value })} className={input}><option value="">—</option>{DISCIPLINES.map((d) => <option key={d}>{d}</option>)}</select></td>
                <td><select aria-label={`Type of ${e.label}`} title={ev(e.sheetId, 'type')} value={e.type} onChange={(x) => set(i, { type: x.target.value })} className={input}><option value="">—</option>{TYPES.map((d) => <option key={d}>{d}</option>)}</select></td>
                <td><input aria-label={`Drawing number of ${e.label}`} title={ev(e.sheetId, 'drawingNumber')} value={e.drawingNumber} onChange={(x) => set(i, { drawingNumber: x.target.value.slice(0, 40) })} className={`${input} w-20`} /></td>
                <td><input aria-label={`Revision of ${e.label}`} title={ev(e.sheetId, 'revision')} value={e.revisionOnSheet} onChange={(x) => set(i, { revisionOnSheet: x.target.value.slice(0, 10) })} className={`${input} w-10`} /></td>
                <td><input aria-label={`Scale of ${e.label}`} value={e.scale ?? ''} onChange={(x) => { const n = Number(x.target.value); set(i, { scale: x.target.value === '' || !(n > 0) ? null : n }); }} className={`${input} w-14`} />
                  {(proposals[e.sheetId]?.scales.length ?? 0) > 1 && <span className="ml-1 text-amber-300" title="More than one scale is printed on this sheet">({proposals[e.sheetId].scales.map((n) => `1:${n}`).join(', ')})</span>}</td>
                <td className="text-slate-300">{e.printedStatus || '—'}</td>
                <td><input type="checkbox" aria-label={`Confirm ${e.label}`} checked={e.confirmed} onChange={(x) => set(i, { confirmed: x.target.checked })} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {cur?.scale && <button type="button" onClick={() => onUseScale(cur.scale!)} className="rounded border border-slate-600 px-2 py-0.5 text-xs">Use 1:{cur.scale} as this sheet&apos;s stated scale (cross-check only)</button>}
      {confirmed.length > 0 && missing.length > 0 && (
        <div className="text-xs text-amber-300">
          <div className="font-semibold">What the confirmed sheets lack for a bill</div>
          <ul className="list-disc pl-5">{missing.map((m) => <li key={m}>{m}</li>)}</ul>
        </div>
      )}
      {confirmed.length > 0 && !missing.length && <p className="text-xs text-emerald-300">The confirmed sheets cover the disciplines a building bill needs.</p>}
      {confirmed.length < entries.length && <p className="text-xs text-slate-400">{entries.length - confirmed.length} sheet(s) not confirmed yet.</p>}
    </div>
  );
}
