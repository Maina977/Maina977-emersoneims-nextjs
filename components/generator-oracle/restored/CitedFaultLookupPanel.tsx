'use client';

/**
 * Fault Code Lookup, restored 2026-11-29 (review S2, S3, S8 Common Faults).
 * Only codes traceable to a cited source are given a meaning (lib/generator-oracle/safety/citedCodes.ts);
 * unknown codes are said plainly. The safety answer (STOP first) is rendered BEFORE the code's
 * meaning; no diagnostic step, reset procedure or figure from uncited data is shown.
 */
import { useState } from 'react';
import OracleSafetyWithdrawnNotice from '../OracleSafetyWithdrawnNotice';
import SafeAnswerView from './SafeAnswerView';
import { latchAnswer, oracleFetch, postOracle } from './oracleRequest';
import { useRestoredSurfaces } from './useRestoredSurfaces';
import type { CitedCode, LookupResult, SearchHit } from '@/lib/generator-oracle/safety/citedCodes';

export function CodeCard({ c }: { c: CitedCode }) {
  return (
    <div data-testid="cited-code" className="rounded-lg border border-slate-700 bg-slate-900/60 p-3 text-sm text-slate-200">
      <p className="font-semibold text-white">{c.code} — {c.title}</p>
      <p className="mt-1">{c.meaning}</p>
      <p className="mt-1 text-xs text-amber-200">{c.severityNote}</p>
      <p className="mt-1 text-xs text-slate-400">{c.applicability}</p>
      <div className="mt-2 text-[11px] text-slate-400">
        Sources (identification only; meaning in EmersonEIMS’s words):
        <ul className="list-disc pl-5">
          {c.sources.map((s) => (
            <li key={s.url + (s.page ?? '')}><a href={s.url} target="_blank" rel="noopener noreferrer nofollow" className="underline">{s.title}</a> — {s.publisher}{s.date ? `, ${s.date}` : ''}{s.page ? `, ${s.page}` : ''}{s.retrieved ? ` (retrieved ${s.retrieved})` : ''}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default function CitedFaultLookupPanel({ surface = 'fault-code-lookup' }: { surface?: string }) {
  const restored = useRestoredSurfaces();
  const [q, setQ] = useState('');
  const [shutdown, setShutdown] = useState(false);
  const [hits, setHits] = useState<SearchHit[] | null>(null);
  const [message, setMessage] = useState('');
  const [result, setResult] = useState<LookupResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [withdrawn, setWithdrawn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!restored || withdrawn) return <OracleSafetyWithdrawnNotice surface={surface} />;

  async function open(code: string) {
    setBusy(true); setError(null);
    try {
      const r = await postOracle<LookupResult & { ok: boolean }>('/api/generator-oracle/fault-code', { code, shutdown });
      if (r.withdrawn) { setWithdrawn(true); return; }
      if (!r.ok) { setError('The lookup failed. Try again.'); return; }
      latchAnswer(r.data.answer, 'Fault Code Lookup');
      setResult(r.data);
    } catch { setError('No connection to the server.'); } finally { setBusy(false); }
  }

  async function search() {
    if (!q.trim()) return;
    setBusy(true); setError(null); setResult(null);
    try {
      const r = await oracleFetch<{ results: SearchHit[]; message: string; total: number }>(`/api/generator-oracle/search?q=${encodeURIComponent(q.trim())}`);
      if (r.withdrawn) { setWithdrawn(true); return; }
      setHits(r.data.results ?? []); setMessage(r.data.message ?? '');
      if ((r.data.results ?? []).length === 1) await open(r.data.results[0].code);
      else if (!(r.data.results ?? []).length) await open(q.trim());
    } catch { setError('No connection to the server.'); } finally { setBusy(false); }
  }

  return (
    <div data-testid="cited-fault-lookup" className="space-y-3 rounded-xl border border-slate-700 bg-slate-900/60 p-4">
      <p className="text-xs text-slate-400">Look up a J1939 engine code (for example “SPN 100 FMI 1”) or a published controller alarm name. Only codes with a cited public source are given a meaning; anything else is said plainly.</p>
      <form onSubmit={(e) => { e.preventDefault(); void search(); }} className="flex flex-col gap-2 sm:flex-row">
        <input aria-label="Fault code or alarm" value={q} onChange={(e) => setQ(e.target.value)} maxLength={120} placeholder="SPN 100 FMI 1, OVERSPEED, oil pressure…" className="flex-1 rounded-lg bg-slate-800 px-3 py-2 text-white" />
        <button type="submit" disabled={busy || !q.trim()} className="rounded-lg bg-amber-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? 'Looking up…' : 'Look up'}</button>
      </form>
      <label className="flex items-center gap-2 text-xs text-slate-300">
        <input type="checkbox" checked={shutdown} onChange={(e) => setShutdown(e.target.checked)} /> The controller shows it as a shutdown / protective alarm
      </label>
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
      {hits && hits.length > 1 && !result && (
        <ul className="space-y-1 text-sm">
          {hits.map((h) => (
            <li key={h.code}><button type="button" onClick={() => void open(h.code)} className="text-left text-amber-300 underline">{h.code} — {h.title}</button></li>
          ))}
        </ul>
      )}
      {hits && !hits.length && message && !result && <p className="text-sm text-slate-200">{message}</p>}
      {result && (
        <div className="space-y-3">
          {/* Safety first: the guided engine's answer (STOP first) before the meaning. */}
          <SafeAnswerView answer={result.answer} />
          {result.codes.map((c) => <CodeCard key={c.code + c.title} c={c} />)}
          {!result.found && <p data-testid="unknown-code" className="text-sm text-slate-200">{result.message}</p>}
        </div>
      )}
    </div>
  );
}
