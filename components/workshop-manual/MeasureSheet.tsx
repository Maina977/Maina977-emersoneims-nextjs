'use client';

/**
 * Live measurement sheet for one procedure (2026-12-13, engineer's review): the technician enters
 * the machine, the maker's figure (once per make and model, then remembered in the spec book) and
 * the reading; each line says PASS or FAIL. The sheet can be saved as a job record, sent to the
 * workshop on WhatsApp, or printed. Kept on this device only. Logic: lib/workshop-manual/specbook.ts.
 */
import { useEffect, useState } from 'react';
import type { Measure } from '@/lib/workshop-manual/types';
import { PARTS_DESK_WHATSAPP } from '@/lib/plant-oracle/machineSpecs';
import {
  JOBS_KEY, MACHINE_KEY, MAX_JOBS, SPECBOOK_KEY, judge, jobText, measureKey, modelKey, num, remember,
  cleanBook, cleanJobs, type JobRecord, type MachineId, type SpecBook, type Verdict,
} from '@/lib/workshop-manual/specbook';

const inp = 'rounded border border-white/15 bg-slate-900 px-2 py-1 text-sm text-white print:border-black print:bg-white print:text-black';
export const WM_STORE_EVENT = 'wm-store-change';

function load<T>(key: string, fallback: T, clean?: (x: unknown) => T): T {
  try { const raw = window.localStorage.getItem(key); if (!raw) return fallback; const v = JSON.parse(raw); return clean ? clean(v) : (v as T); } catch { return fallback; }
}
export function store(key: string, v: unknown) {
  try { window.localStorage.setItem(key, JSON.stringify(v)); } catch { /* storage full or blocked: keep in memory */ }
  window.dispatchEvent(new CustomEvent(WM_STORE_EVENT, { detail: key }));
}
export function readBook(): SpecBook { return load<SpecBook>(SPECBOOK_KEY, {}, cleanBook); }
export function readJobs(): JobRecord[] { return load<JobRecord[]>(JOBS_KEY, [], cleanJobs); }
const BLANK: MachineId = { make: '', model: '', serial: '', hours: '' };
function readMachine(): MachineId {
  const m = load<Partial<MachineId>>(MACHINE_KEY, {});
  const s = (x: unknown) => (typeof x === 'string' ? x.slice(0, 60) : '');
  return { make: s(m.make), model: s(m.model), serial: s(m.serial), hours: s(m.hours) };
}

/** Re-read shared storage when another sheet on the page (or another tab) changes it. */
function useStore<T>(read: () => T, init: T, keys: string[]): [T, (v: T) => void] {
  const [v, setV] = useState<T>(init);
  useEffect(() => {
    setV(read());
    const on = (e: Event) => {
      const k = e instanceof StorageEvent ? e.key : (e as CustomEvent<string>).detail;
      if (k == null || keys.includes(k)) setV(read());
    };
    window.addEventListener(WM_STORE_EVENT, on); window.addEventListener('storage', on);
    return () => { window.removeEventListener(WM_STORE_EVENT, on); window.removeEventListener('storage', on); };
  }, []);
  return [v, setV];
}

const BADGE: Record<Verdict, string> = {
  pass: 'bg-emerald-500/20 text-emerald-200', fail: 'bg-red-500/25 text-red-200', 'no limit': 'text-gray-400', 'no reading': 'text-gray-500',
};
const LABEL: Record<Verdict, string> = { pass: 'PASS', fail: 'FAIL', 'no limit': 'enter the limit', 'no reading': '-' };

export default function MeasureSheet({ procedureId, procedureTitle, measures }: { procedureId: string; procedureTitle: string; measures: Measure[] }) {
  const [machine, setMachine] = useStore<MachineId>(readMachine, BLANK, [MACHINE_KEY]);
  const [book, setBook] = useStore<SpecBook>(readBook, {}, [SPECBOOK_KEY]);
  const [readings, setReadings] = useState<string[]>(() => measures.map(() => ''));
  const [draft, setDraft] = useState<Record<number, { min: string; max: string; unit: string }>>({});
  const [notes, setNotes] = useState('');
  const [saved, setSaved] = useState('');

  const mk = modelKey(machine.make, machine.model);
  const lim = (i: number) => {
    const d = draft[i];
    if (d) return { min: num(d.min), max: num(d.max), unit: d.unit.trim() || undefined };
    const b = mk ? book[mk]?.[measureKey(procedureId, measures[i].what)] : undefined;
    return { min: b?.min, max: b?.max, unit: b?.unit };
  };
  const shown = (i: number, f: 'min' | 'max' | 'unit') => {
    const d = draft[i]; if (d) return d[f];
    const l = lim(i); const v = l[f]; return v == null ? '' : String(v);
  };
  const setLim = (i: number, f: 'min' | 'max' | 'unit', v: string) => {
    const cur = { min: shown(i, 'min'), max: shown(i, 'max'), unit: shown(i, 'unit'), [f]: v };
    setDraft((d) => ({ ...d, [i]: cur }));
    if (mk) {
      const next = remember(readBook(), mk, measureKey(procedureId, measures[i].what), { min: num(cur.min), max: num(cur.max), unit: cur.unit.trim() || undefined });
      setBook(next); store(SPECBOOK_KEY, next);
    }
  };
  // A different machine brings its own remembered figures.
  useEffect(() => { setDraft({}); }, [mk]);

  const setM = (k: keyof MachineId, v: string) => { const next = { ...machine, [k]: v.slice(0, 60) }; setMachine(next); store(MACHINE_KEY, next); };

  const lines = measures.map((m, i) => {
    const l = lim(i); const reading = num(readings[i]);
    return { what: m.what, min: l.min, max: l.max, unit: l.unit, reading, verdict: judge(reading, l.min, l.max).verdict };
  });
  const record = (): JobRecord => ({
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    savedAt: new Date().toISOString(), machine, procedureId, procedureTitle, lines, notes: notes.slice(0, 2000),
  });
  const anyReading = lines.some((l) => l.reading != null);
  const fails = lines.filter((l) => l.verdict === 'fail').length;

  return (
    <div className="overflow-x-auto" data-measure-sheet={procedureId}>
      <p className="font-semibold text-white">Measurement sheet: spec check and job record</p>
      <p className="text-xs text-gray-400">Enter the maker&apos;s figure from this machine&apos;s own manual once; it is remembered for that make and model on this device, and every reading is judged PASS or FAIL against it.</p>
      <div className="mt-2 flex flex-wrap gap-2 print:hidden">
        {(['make', 'model', 'serial', 'hours'] as const).map((k) => (
          <label key={k} className="text-xs text-gray-300 capitalize">{k === 'hours' ? 'Hours' : k}
            <input className={inp + ' block w-32'} value={machine[k]} onChange={(e) => setM(k, e.target.value)} aria-label={`Machine ${k}`} />
          </label>
        ))}
      </div>
      {!mk && <p className="mt-1 text-xs text-amber-300 print:hidden">Type the make and model to remember the maker&apos;s figures for this machine.</p>}
      <table className="mt-2 w-full text-left text-sm">
        <thead><tr className="text-xs text-gray-400"><th className="p-1">Measure</th><th className="p-1">How</th><th className="p-1">Pass / fail figure</th><th className="p-1">Min</th><th className="p-1">Max</th><th className="p-1">Unit</th><th className="p-1">Reading</th><th className="p-1">Result</th></tr></thead>
        <tbody>{measures.map((m, i) => {
          const j = judge(lines[i].reading, lines[i].min, lines[i].max);
          return (
            <tr key={m.what} className="border-t border-white/10 align-top">
              <td className="p-1">{m.what}</td><td className="p-1">{m.how}</td><td className="p-1">{m.limit}</td>
              <td className="p-1"><input inputMode="decimal" className={inp + ' w-20'} value={shown(i, 'min')} onChange={(e) => setLim(i, 'min', e.target.value)} aria-label={`${m.what}: maker's minimum`} /></td>
              <td className="p-1"><input inputMode="decimal" className={inp + ' w-20'} value={shown(i, 'max')} onChange={(e) => setLim(i, 'max', e.target.value)} aria-label={`${m.what}: maker's maximum`} /></td>
              <td className="p-1"><input className={inp + ' w-16'} value={shown(i, 'unit')} onChange={(e) => setLim(i, 'unit', e.target.value.slice(0, 12))} aria-label={`${m.what}: unit`} /></td>
              <td className="p-1"><input inputMode="decimal" className={inp + ' w-20'} value={readings[i]} onChange={(e) => setReadings((r) => r.map((x, k) => (k === i ? e.target.value : x)))} aria-label={`${m.what}: reading`} /></td>
              <td className="p-1"><span className={`rounded px-1.5 py-0.5 text-xs font-semibold ${BADGE[j.verdict]}`} data-verdict={j.verdict}>{LABEL[j.verdict]}</span>{j.margin != null && <span className="ml-1 text-xs text-gray-400">{j.margin >= 0 ? `${j.margin} inside` : `${-j.margin} outside`}</span>}</td>
            </tr>
          );
        })}</tbody>
      </table>
      <label className="mt-2 block text-xs text-gray-300 print:hidden">Findings, parts renewed, torques used
        <textarea className={inp + ' block w-full'} rows={2} value={notes} maxLength={2000} onChange={(e) => setNotes(e.target.value)} />
      </label>
      <div className="mt-2 flex flex-wrap items-center gap-2 print:hidden">
        <button type="button" disabled={!anyReading} className="rounded bg-amber-400 px-3 py-1.5 text-sm font-semibold text-slate-950 disabled:opacity-40"
          onClick={() => { const jobs = [record(), ...readJobs()].slice(0, MAX_JOBS); store(JOBS_KEY, jobs); setSaved('Saved to the job records below.'); }}>Save job record</button>
        <a className={`rounded border border-emerald-400 px-3 py-1.5 text-sm text-emerald-200 ${anyReading ? '' : 'pointer-events-none opacity-40'}`} target="_blank" rel="noopener noreferrer" aria-disabled={!anyReading}
          href={anyReading ? `https://wa.me/${PARTS_DESK_WHATSAPP}?text=${encodeURIComponent(jobText(record()).slice(0, 1800))}` : '#'}>Send to the workshop on WhatsApp</a>
        {anyReading && <span className={`text-xs ${fails ? 'text-red-300' : 'text-emerald-300'}`}>{fails ? `${fails} reading${fails > 1 ? 's' : ''} outside the maker's figure` : 'All judged readings within the maker\'s figure'}</span>}
        {saved && <span className="text-xs text-gray-400" aria-live="polite">{saved}</span>}
      </div>
    </div>
  );
}
