'use client';

/**
 * Planned maintenance schedule by machine type (2026-12-14). The task lists are server-rendered;
 * the technician enters the hour meter and the maker's interval for each hours-based level and the
 * sheet shows when each level is next due. Intervals are never assumed. Logic: lib/workshop-manual/schedules.ts.
 */
import { useState } from 'react';
import type { Family } from '@/lib/workshop-manual/types';
import { TIERS, schedulesFor, nextDue, type TierId } from '@/lib/workshop-manual/schedules';
import { printPart } from './printPart';

const inp = 'w-28 rounded border border-white/15 bg-slate-900 px-2 py-1 text-sm text-white print:border-black print:bg-white print:text-black';

export default function ServiceSchedule({ family }: { family: Family }) {
  const list = schedulesFor(family);
  const [id, setId] = useState(list[0]?.id ?? '');
  const [hours, setHours] = useState('');
  const [every, setEvery] = useState<Partial<Record<TierId, string>>>({});
  const s = list.find((x) => x.id === id) ?? list[0];
  if (!s) return null;
  const h = Number(hours);
  return (
    <div className="rounded-lg border border-white/10 bg-black/20 p-4" data-service-schedule={s.id}>
      <div className="flex flex-wrap items-end gap-3 mb-4 print:hidden">
        <label className="text-sm text-gray-300">Machine type
          <select className="ml-2 rounded border border-white/15 bg-slate-900 px-2 py-1 text-white" value={s.id} onChange={(e) => { setId(e.target.value); setEvery({}); }} aria-label="Machine type for the service schedule">
            {list.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}
          </select>
        </label>
        <label className="text-sm text-gray-300">Hour meter now
          <input className={`ml-2 ${inp}`} inputMode="decimal" value={hours} onChange={(e) => setHours(e.target.value)} aria-label="Hour meter now" />
        </label>
        <button type="button" className="rounded border border-amber-400/60 px-3 py-1 text-sm text-amber-300 hover:bg-amber-400/10" onClick={(e) => printPart(e.currentTarget.closest('[data-service-schedule]') as HTMLElement)}>Print schedule</button>
      </div>
      <h4 className="font-semibold text-white mb-2">{s.title}: service levels and tasks</h4>
      <div className="space-y-3">
        {TIERS.filter((t) => s.tasks[t.id]?.length).map((t) => {
          const due = t.hoursBased && hours !== '' && every[t.id] ? nextDue(h, Number(every[t.id])) : null;
          return (
            <div key={t.id} className="rounded border border-white/10 p-3" data-tier={t.id}>
              <div className="flex flex-wrap items-center gap-3">
                <p className="font-semibold text-amber-200">{t.label}</p>
                {t.hoursBased && (
                  <label className="text-xs text-gray-400 print:hidden">Maker&apos;s interval, hours
                    <input className={`ml-2 ${inp}`} inputMode="decimal" value={every[t.id] ?? ''} onChange={(e) => setEvery({ ...every, [t.id]: e.target.value })} aria-label={`Maker's interval in hours: ${t.label}`} />
                  </label>
                )}
                {due && <span className="text-sm text-white" data-due={t.id}>{t.id === 'first' ? `Due at ${due.at} h` : `Next due at ${due.at} h (${due.inHours === 0 ? 'due now' : `in ${due.inHours} h`})`}</span>}
              </div>
              <p className="text-xs text-gray-500 mb-1">{t.note}</p>
              <ul className="list-disc pl-5 text-sm text-gray-300 space-y-0.5">{s.tasks[t.id]!.map((x) => <li key={x}>{x}</li>)}</ul>
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-xs text-gray-500">Each level includes the tasks of the levels below it. The hours for each level come from the machine&apos;s operator&apos;s manual; shorten them for dusty sites, poor fuel or long idling.</p>
    </div>
  );
}
