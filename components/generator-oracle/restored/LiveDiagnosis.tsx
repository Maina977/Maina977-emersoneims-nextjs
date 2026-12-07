'use client';

/**
 * Diagnosis for live fault codes (Generator Oracle Phase B, 2026-12-08).
 * The active J1939 codes read from the engine (EngineEcuPanel) or through a DSE controller (LiveControllerPanel)
 * go to the same reviewed route as the Fault Centre (/api/generator-oracle/fault-code → lookupCited +
 * safeAnswer): cited meaning per code, STOP first when one applies, then stopped-engine checks. A red stop
 * lamp or a controller shutdown flag is passed as a shutdown. STOPs are latched like every Oracle answer.
 */
import { useState } from 'react';
import SafeAnswerView from './SafeAnswerView';
import { latchAnswer, postOracle } from './oracleRequest';
import type { LookupResult } from '@/lib/generator-oracle/safety/citedCodes';

export interface LiveCode { spn: number; fmi: number }

/** The fault-code route reads up to 6 SPN/FMI pairs (parseJ1939All) in 120 characters: compact form "SPN110FMI0;SPN100FMI1". */
export const LIVE_DIAGNOSE_MAX = 6;
export const liveQuery = (codes: LiveCode[]) => codes.slice(0, LIVE_DIAGNOSE_MAX).map((c) => `SPN${c.spn}FMI${c.fmi}`).join(';');

export default function LiveDiagnosis({ codes, shutdown, source }: { codes: LiveCode[]; shutdown: boolean; source: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<LookupResult | null>(null);
  const [asked, setAsked] = useState('');

  if (!codes.length) return null;
  const q = liveQuery(codes);

  async function diagnose() {
    setBusy(true); setError(''); setResult(null);
    try {
      const r = await postOracle<LookupResult & { ok: boolean }>('/api/generator-oracle/fault-code', { code: q, shutdown });
      if (r.withdrawn) { setError('Diagnosis is switched off on this site at the moment. Use the engine maker\'s manual.'); return; }
      if (!r.ok) { setError('The diagnosis did not answer. Try again.'); return; }
      latchAnswer(r.data.answer, source);
      setResult(r.data); setAsked(q);
    } catch { setError('No connection to the server: the readings stay on screen, diagnosis needs the internet.'); } finally { setBusy(false); }
  }

  return (
    <div className="mt-3 space-y-3" data-testid="live-diagnosis">
      <button type="button" onClick={diagnose} disabled={busy} className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-60">
        {busy ? 'Diagnosing…' : `Diagnose ${codes.length > LIVE_DIAGNOSE_MAX ? `the first ${LIVE_DIAGNOSE_MAX} ` : ''}active fault code${codes.length === 1 ? '' : 's'}`}
      </button>
      {shutdown && <p className="text-xs text-red-200">The red stop lamp or a shutdown alarm is on: the diagnosis treats this as a shutdown.</p>}
      {error && <p role="alert" className="text-sm text-red-200">{error}</p>}
      {result && asked === q && (
        <div className="space-y-3">
          <SafeAnswerView answer={result.answer} />
          {result.codes.map((c) => (
            <div key={c.code + c.title} className="rounded-lg border border-slate-700 p-3 text-sm">
              <p className="font-semibold text-white">{c.code}: {c.title}</p>
              <p className="mt-1">{c.meaning}</p>
              <p className="mt-1 text-xs text-slate-400">{c.applicability} {c.severityNote}</p>
              <p className="mt-1 text-xs text-slate-400">Sources: {c.sources.map((s, i) => <a key={i} href={s.url} target="_blank" rel="noopener noreferrer" className="underline mr-2">{s.publisher}, {s.title}</a>)}</p>
            </div>
          ))}
          {result.message && <p className="text-sm text-slate-300">{result.message}</p>}
        </div>
      )}
    </div>
  );
}
