'use client';

/**
 * Rebuild planner (2026-12-13): strip-down sheet with tag numbers, condition and measurements for
 * each major assembly, plus a torque log. Kept in this browser only (localStorage); printable.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { printPart } from './printPart';
import { REBUILD_PLANS } from '@/lib/workshop-manual/rebuild';
import type { Family } from '@/lib/workshop-manual/types';

type Cond = '' | 'reuse' | 'recondition' | 'renew';
interface Row { cond: Cond; meas: string; done: boolean }
interface Torque { item: string; size: string; torque: string; by: string }
interface Sheet { job: Record<string, string>; rows: Row[]; torque: Torque[] }

const inp = 'rounded border border-white/15 bg-slate-900 px-2 py-1 text-sm text-white print:border-black print:bg-white print:text-black';
const JOB_FIELDS = ['Customer', 'Machine and model', 'Serial number', 'Hours', 'Date in', 'Technician'];

function blank(len: number): Sheet {
  return { job: {}, rows: Array.from({ length: len }, () => ({ cond: '' as Cond, meas: '', done: false })), torque: [{ item: '', size: '', torque: '', by: '' }] };
}

export default function RebuildPlanner({ family }: { family: Family }) {
  const plans = useMemo(() => {
    const own = REBUILD_PLANS.filter((p) => p.family === family);
    return own.length ? [...own, ...REBUILD_PLANS.filter((p) => p.family !== family)] : REBUILD_PLANS;
  }, [family]);
  const [planId, setPlanId] = useState(plans[0].id);
  const plan = plans.find((p) => p.id === planId) ?? plans[0];
  const key = `wm-rebuild-${plan.id}`;
  const [sheet, setSheet] = useState<Sheet>(() => blank(plan.steps.length));

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(key);
      const s = raw ? (JSON.parse(raw) as Sheet) : null;
      setSheet(s && s.rows?.length === plan.steps.length ? s : blank(plan.steps.length));
    } catch { setSheet(blank(plan.steps.length)); }
  }, [key, plan.steps.length]);

  const save = (s: Sheet) => { setSheet(s); try { window.localStorage.setItem(key, JSON.stringify(s)); } catch { /* storage full or blocked: keep in memory */ } };
  const setRow = (i: number, r: Partial<Row>) => save({ ...sheet, rows: sheet.rows.map((x, j) => (j === i ? { ...x, ...r } : x)) });
  const setT = (i: number, r: Partial<Torque>) => save({ ...sheet, torque: sheet.torque.map((x, j) => (j === i ? { ...x, ...r } : x)) });
  const done = sheet.rows.filter((r) => r.done).length;
  const box = useRef<HTMLDivElement>(null);

  return (
    <div ref={box} className="wm-planner rounded-lg border border-white/10 bg-black/20 p-4">
      <div className="flex flex-wrap items-end gap-3 mb-3 print:hidden">
        <label className="text-sm text-gray-300"><span className="block mb-1">Machine</span>
          <select className={inp} value={planId} onChange={(e) => setPlanId(e.target.value)}>{plans.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</select></label>
        <button type="button" className="rounded border border-white/15 px-3 py-1.5 text-sm text-gray-200 hover:border-amber-400" onClick={() => printPart(box.current)}>Print the sheets</button>
        <button type="button" className="rounded border border-white/15 px-3 py-1.5 text-sm text-gray-200 hover:border-red-400" onClick={() => { if (window.confirm('Clear this rebuild sheet?')) save(blank(plan.steps.length)); }}>Clear</button>
        <span className="text-xs text-gray-400">{done} of {plan.steps.length} stages done. Saved in this browser only.</span>
      </div>
      <h4 className="font-semibold text-white">Job card: {plan.label}</h4>
      <div className="mt-2 grid gap-2 sm:grid-cols-3">
        {JOB_FIELDS.map((f) => (
          <label key={f} className="text-xs text-gray-300">{f}<input className={inp + ' block w-full'} value={sheet.job[f] ?? ''} onChange={(e) => save({ ...sheet, job: { ...sheet.job, [f]: e.target.value } })} /></label>
        ))}
      </div>
      <h4 className="mt-4 font-semibold text-white">Strip-down sheet (assembly is the reverse order)</h4>
      <div className="overflow-x-auto">
        <table className="mt-2 w-full text-sm text-gray-200">
          <thead><tr className="text-left text-xs text-gray-400"><th className="p-1">Tag</th><th className="p-1">Group</th><th className="p-1">Assembly</th><th className="p-1">Record</th><th className="p-1">Condition</th><th className="p-1">Measurements / notes</th><th className="p-1">Done</th></tr></thead>
          <tbody>
            {plan.steps.map((s, i) => (
              <tr key={i} className="border-t border-white/10 align-top">
                <td className="p-1 font-mono">{String(i + 1).padStart(2, '0')}</td>
                <td className="p-1">{s.group}</td>
                <td className="p-1">{s.item}</td>
                <td className="p-1 text-xs text-gray-400">{s.record}</td>
                <td className="p-1"><select className={inp} value={sheet.rows[i]?.cond ?? ''} onChange={(e) => setRow(i, { cond: e.target.value as Cond })}><option value="">-</option><option value="reuse">Reuse</option><option value="recondition">Recondition</option><option value="renew">Renew</option></select></td>
                <td className="p-1"><input className={inp + ' w-full min-w-[10rem]'} value={sheet.rows[i]?.meas ?? ''} onChange={(e) => setRow(i, { meas: e.target.value })} /></td>
                <td className="p-1"><input type="checkbox" checked={!!sheet.rows[i]?.done} onChange={(e) => setRow(i, { done: e.target.checked })} aria-label={`Stage ${i + 1} done`} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h4 className="mt-4 font-semibold text-white">Torque log</h4>
      <div className="overflow-x-auto">
        <table className="mt-2 w-full text-sm text-gray-200">
          <thead><tr className="text-left text-xs text-gray-400"><th className="p-1">Fastener</th><th className="p-1">Size and grade</th><th className="p-1">Torque / angle</th><th className="p-1">Tightened by</th></tr></thead>
          <tbody>
            {sheet.torque.map((t, i) => (
              <tr key={i} className="border-t border-white/10">
                {(['item', 'size', 'torque', 'by'] as const).map((k) => <td key={k} className="p-1"><input className={inp + ' w-full'} value={t[k]} onChange={(e) => setT(i, { [k]: e.target.value })} /></td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button type="button" className="mt-2 rounded border border-white/15 px-3 py-1 text-xs text-gray-200 hover:border-amber-400 print:hidden" onClick={() => save({ ...sheet, torque: [...sheet.torque, { item: '', size: '', torque: '', by: '' }] })}>Add a torque line</button>
    </div>
  );
}
