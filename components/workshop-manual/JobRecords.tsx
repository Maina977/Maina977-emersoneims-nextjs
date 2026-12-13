'use client';

/**
 * Job records and spec book (2026-12-13, engineer's review). Lists the measurement sheets saved on
 * this device and the maker's figures remembered per make and model; download as CSV for the job
 * file, back up or move everything to another phone or the workshop PC as one JSON file.
 * Nothing leaves the device unless the technician downloads or sends it.
 */
import { useEffect, useState } from 'react';
import { JOBS_KEY, SPECBOOK_KEY, cleanBook, cleanJobs, jobsCsv, mergeBooks, MAX_JOBS, type JobRecord, type SpecBook } from '@/lib/workshop-manual/specbook';
import { WM_STORE_EVENT, readBook, readJobs, store } from './MeasureSheet';

function download(name: string, type: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const btn = 'rounded border border-white/15 px-3 py-1.5 text-sm text-gray-200 hover:border-amber-400 disabled:opacity-40';

export default function JobRecords() {
  const [jobs, setJobs] = useState<JobRecord[]>([]);
  const [book, setBook] = useState<SpecBook>({});
  const [msg, setMsg] = useState('');
  useEffect(() => {
    const refresh = () => { setJobs(readJobs()); setBook(readBook()); };
    refresh();
    window.addEventListener(WM_STORE_EVENT, refresh); window.addEventListener('storage', refresh);
    return () => { window.removeEventListener(WM_STORE_EVENT, refresh); window.removeEventListener('storage', refresh); };
  }, []);
  const models = Object.entries(book).sort(([a], [b]) => a.localeCompare(b));
  const day = new Date().toISOString().slice(0, 10);

  async function importFile(f: File | undefined) {
    if (!f) return;
    if (f.size > 2_000_000) { setMsg('That file is too large to be a backup from this page.'); return; }
    try {
      const j = JSON.parse(await f.text());
      const b = cleanBook(j?.specBook); const js = cleanJobs(j?.jobs);
      const merged = mergeBooks(readBook(), b);
      const ids = new Set(readJobs().map((x) => x.id));
      const allJobs = [...readJobs(), ...js.filter((x) => !ids.has(x.id))].sort((x, y) => y.savedAt.localeCompare(x.savedAt)).slice(0, MAX_JOBS);
      store(SPECBOOK_KEY, merged); store(JOBS_KEY, allJobs);
      setMsg(`Imported ${Object.values(b).reduce((s, m) => s + Object.keys(m).length, 0)} figures and ${js.length} job records.`);
    } catch { setMsg('That file could not be read as a backup from this page.'); }
  }

  return (
    <div className="space-y-4 rounded-lg border border-white/10 bg-black/20 p-4" data-job-records>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={btn} disabled={!jobs.length} onClick={() => download(`job-records-${day}.csv`, 'text/csv;charset=utf-8', '﻿' + jobsCsv(jobs))}>Download job records (CSV)</button>
        <button type="button" className={btn} disabled={!jobs.length && !models.length} onClick={() => download(`workshop-backup-${day}.json`, 'application/json', JSON.stringify({ kind: 'workshop-backup', version: 1, savedAt: new Date().toISOString(), specBook: book, jobs }, null, 1))}>Back up / move to another device (JSON)</button>
        <label className={btn + ' cursor-pointer'}>Import a backup<input type="file" accept="application/json,.json" className="sr-only" onChange={(e) => { void importFile(e.target.files?.[0]); e.target.value = ''; }} /></label>
        {msg && <span className="text-xs text-gray-300" aria-live="polite">{msg}</span>}
      </div>
      <div>
        <p className="font-semibold text-white">Job records on this device ({jobs.length})</p>
        {jobs.length === 0 ? <p className="text-sm text-gray-400">None yet. Fill a measurement sheet in any procedure above and press &quot;Save job record&quot;.</p> : (
          <div className="overflow-x-auto"><table className="mt-1 w-full text-left text-sm text-gray-200">
            <thead><tr className="text-xs text-gray-400"><th className="p-1">Date</th><th className="p-1">Machine</th><th className="p-1">Procedure</th><th className="p-1">Result</th><th className="p-1" /></tr></thead>
            <tbody>{jobs.slice(0, 50).map((j) => {
              const f = j.lines.filter((l) => l.verdict === 'fail').length; const p = j.lines.filter((l) => l.verdict === 'pass').length;
              return (
                <tr key={j.id} className="border-t border-white/10 align-top">
                  <td className="p-1 whitespace-nowrap">{j.savedAt.slice(0, 10)}</td>
                  <td className="p-1">{[j.machine.make, j.machine.model].filter(Boolean).join(' ') || '-'}{j.machine.serial && <span className="text-gray-400"> · {j.machine.serial}</span>}</td>
                  <td className="p-1">{j.procedureTitle}</td>
                  <td className="p-1"><span className={f ? 'text-red-300' : 'text-emerald-300'}>{p} pass, {f} fail</span></td>
                  <td className="p-1"><button type="button" className="text-xs text-gray-400 hover:text-red-300" onClick={() => { if (window.confirm('Delete this job record?')) store(JOBS_KEY, readJobs().filter((x) => x.id !== j.id)); }}>Delete</button></td>
                </tr>
              );
            })}</tbody>
          </table></div>
        )}
      </div>
      <div>
        <p className="font-semibold text-white">Spec book: maker&apos;s figures remembered on this device ({models.length} model{models.length === 1 ? '' : 's'})</p>
        {models.length === 0 ? <p className="text-sm text-gray-400">Empty. Type the machine make and model in a measurement sheet and enter the maker&apos;s minimum or maximum.</p> : (
          <div className="space-y-2">{models.map(([mk, ms]) => (
            <details key={mk} className="rounded border border-white/10 p-2">
              <summary className="cursor-pointer text-sm text-amber-200">{mk.replace('|', ' ').toUpperCase()} · {Object.keys(ms).length} figures</summary>
              <ul className="mt-1 space-y-0.5 text-xs text-gray-300">{Object.entries(ms).map(([k, l]) => (
                <li key={k}>{k.split('::')[1]} ({k.split('::')[0].replace(/-/g, ' ')}): {l.min != null && l.max != null ? `${l.min} to ${l.max}` : l.min != null ? `min ${l.min}` : `max ${l.max}`}{l.unit ? ` ${l.unit}` : ''}</li>
              ))}</ul>
            </details>
          ))}</div>
        )}
      </div>
      <p className="text-xs text-gray-500">Stored in this browser only; clearing the browser data removes it, so back it up. Nothing is uploaded unless you download or send it.</p>
    </div>
  );
}
