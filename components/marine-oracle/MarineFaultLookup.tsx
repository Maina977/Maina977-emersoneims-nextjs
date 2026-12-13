'use client';

/**
 * Marine fault codes and alarms (2026-12-14). Three parts:
 * 1. Alarm and warning search, local: Volvo Penta display messages and the outboard warning systems.
 * 2. Marine diesel ECU codes: the same verified engine-code set as the Plant Oracle, through its API,
 *    limited to the engine makes also used as marine diesels.
 * 3. SPN/FMI decoder through the same API.
 * Plus, per make, how the codes are read, including the plain fact that numbered outboard lists are
 * kept in the makers' dealer documents.
 */
import { useState } from 'react';
import {
  VP_ALARMS, VP_PREFIX_NOTE, OUTBOARD_WARNINGS, MAKE_READING, MARINE_DIESEL_MAKES, searchMarineAlarms,
  type VpAlarm, type OutboardWarning,
} from '@/lib/marine-oracle/faultCodes';

interface Hit { code: string; brand: string; model: string; description: string; causes: string[]; remedies: string[]; spn?: number; fmi?: number; blink?: string; checkTitle?: string; checks?: string[] }
interface EngineRow { m: string; f: string; c: string; b: string; p: string; x: string }
interface Decoded { ok: boolean; reading?: string; note?: string; fmi?: { plain?: string } }
interface DecodeExtra { makerNames: { make: string; name: string }[]; proprietary: boolean; engineMatches: EngineRow[]; checks: { title: string; steps: string[] } | null }

const INPUT = 'w-full rounded-lg bg-black/30 border border-white/15 px-4 py-3 text-white placeholder:text-gray-500 focus:border-sky-400 focus:outline-none';
const BTN = 'rounded-lg border border-sky-400/60 px-6 py-3 font-bold text-sky-300 hover:bg-sky-400/10 disabled:opacity-60';
const LEVEL: Record<VpAlarm['level'], string> = { shutdown: 'Engine stops', warning: 'Warning', fault: 'System fault' };

function AlarmCard({ a }: { a: VpAlarm }) {
  return (
    <li className="rounded-lg border border-white/10 bg-black/20 p-4" data-alarm={a.msg}>
      <p className="font-semibold text-white"><span className="font-mono text-sky-200">{a.msg}</span> <span className="text-xs text-gray-400">({LEVEL[a.level]})</span></p>
      <p className="text-sm text-gray-300 mt-1">{a.meaning}</p>
      <ol className="list-decimal pl-5 mt-2 text-sm text-gray-300 space-y-0.5">{a.checks.map((c) => <li key={c}>{c}</li>)}</ol>
    </li>
  );
}

function WarningCard({ w }: { w: OutboardWarning }) {
  return (
    <li className="rounded-lg border border-white/10 bg-black/20 p-4" data-warning={w.id}>
      <p className="font-semibold text-white">{w.name}</p>
      <p className="text-sm text-gray-300 mt-1"><span className="text-gray-400">How it shows:</span> {w.shows} <span className="text-gray-400">Engine:</span> {w.engine}</p>
      <ol className="list-decimal pl-5 mt-2 text-sm text-gray-300 space-y-0.5">{w.checks.map((c) => <li key={c}>{c}</li>)}</ol>
    </li>
  );
}

export default function MarineFaultLookup() {
  const [q, setQ] = useState('');
  const [local, setLocal] = useState<{ alarms: VpAlarm[]; warnings: OutboardWarning[] } | null>(null);
  const [make, setMake] = useState<string>('');
  const [hits, setHits] = useState<Hit[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [spn, setSpn] = useState('');
  const [fmi, setFmi] = useState('');
  const [decoded, setDecoded] = useState<Decoded | null>(null);
  const [extra, setExtra] = useState<DecodeExtra | null>(null);
  const [decoding, setDecoding] = useState(false);

  const search = async () => {
    const t = q.trim();
    if (!t) return;
    setLocal(searchMarineAlarms(t));
    setErr(null);
    setBusy(true);
    try {
      const p = new URLSearchParams({ q: t, limit: '30' });
      if (make) p.set('brand', make);
      const r = await fetch(`/api/plant-oracle/search?${p.toString()}`);
      const j = await r.json();
      if (!j.ok) throw new Error('search failed');
      const all = (j.results as Hit[]) ?? [];
      // Only the engine makes that are also used as marine diesels.
      setHits(all.filter((h) => (MARINE_DIESEL_MAKES as readonly string[]).includes(h.brand)));
    } catch {
      setHits(null);
      setErr('The engine code search could not run just now (no signal?). The alarm and warning results above work without signal.');
    } finally {
      setBusy(false);
    }
  };

  const decode = async () => {
    if (!spn.trim() || !fmi.trim()) return;
    setDecoding(true);
    setDecoded(null);
    setExtra(null);
    try {
      const r = await fetch(`/api/plant-oracle/search?spn=${encodeURIComponent(spn.trim())}&fmi=${encodeURIComponent(fmi.trim())}`);
      const j = await r.json();
      setDecoded(j.decoded ?? null);
      setExtra({ makerNames: j.makerNames ?? [], proprietary: !!j.proprietary, engineMatches: j.engineMatches ?? [], checks: j.checks ?? null });
    } catch {
      setDecoded({ ok: false, note: 'The decoder could not run just now (no signal?). Try again when you have signal.' });
    } finally {
      setDecoding(false);
    }
  };

  return (
    <div className="space-y-8" data-marine-fault-lookup>
      {/* 1. search */}
      <div className="rounded-2xl border border-sky-400/20 bg-white/5 p-5 md:p-6">
        <h3 className="text-lg font-semibold text-white mb-2">Search an alarm, warning or code</h3>
        <p className="text-sm text-gray-400 mb-3">Type the message on the display (for example <span className="font-mono">Sd Oil Pressure</span>), a symptom (overheat, water in fuel) or an engine code. Choose the engine make to narrow engine codes.</p>
        <form onSubmit={(e) => { e.preventDefault(); void search(); }} className="grid gap-3 sm:grid-cols-[1fr_auto_auto]">
          <label className="sr-only" htmlFor="mf-q">Alarm, warning or code</label>
          <input id="mf-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. SeaWater Press Wrn, overheat, 100-1" className={INPUT} />
          <label className="sr-only" htmlFor="mf-make">Engine make</label>
          <select id="mf-make" value={make} onChange={(e) => setMake(e.target.value)} className={INPUT}>
            <option value="">All diesel makes</option>
            {MARINE_DIESEL_MAKES.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
          <button type="submit" disabled={busy} className={BTN}>{busy ? 'Searching…' : 'Search'}</button>
        </form>

        {local && (
          <div className="mt-5 space-y-4" data-local-results>
            {local.alarms.length > 0 && (
              <div>
                <p className="text-sm text-gray-400 mb-2">Volvo Penta display alarms:</p>
                <ul className="grid gap-3 md:grid-cols-2">{local.alarms.map((a) => <AlarmCard key={a.msg} a={a} />)}</ul>
              </div>
            )}
            {local.warnings.length > 0 && (
              <div>
                <p className="text-sm text-gray-400 mb-2">Outboard warning systems:</p>
                <ul className="grid gap-3 md:grid-cols-2">{local.warnings.map((w) => <WarningCard key={w.id} w={w} />)}</ul>
              </div>
            )}
          </div>
        )}
        {hits && (
          <div className="mt-5" data-engine-results>
            <p className="text-sm text-gray-400 mb-2">Marine diesel engine codes{make ? ` (${make})` : ''}: {hits.length === 0 ? 'none matched.' : `${hits.length} found.`}</p>
            {hits.length > 0 && (
              <ul className="space-y-3">
                {hits.map((h, k) => (
                  <li key={`${h.brand}-${h.code}-${k}`} className="rounded-lg border border-white/10 bg-black/20 p-4">
                    <p className="text-white font-semibold"><span className="text-sky-200">{h.brand}</span> {h.model ? `(${h.model})` : ''} code <span className="font-mono">{h.code}</span>{h.spn !== undefined ? `, SPN ${h.spn}` : ''}{h.fmi !== undefined ? ` FMI ${h.fmi}` : ''}{h.blink ? `, blink ${h.blink}` : ''}</p>
                    <p className="text-sm text-gray-300 mt-1">{h.description}</p>
                    {h.causes.length > 0 && <p className="text-sm text-gray-400 mt-1">Causes: {h.causes.join('; ')}</p>}
                    {h.remedies.length > 0 && <p className="text-sm text-gray-400 mt-1">Remedy: {h.remedies.join('; ')}</p>}
                    {h.checks && (
                      <details className="mt-2 text-sm text-gray-300">
                        <summary className="cursor-pointer text-sky-200">What to check: {h.checkTitle}</summary>
                        <ol className="list-decimal pl-5 mt-1 space-y-0.5">{h.checks.map((c) => <li key={c}>{c}</li>)}</ol>
                      </details>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        {err && <p className="mt-4 text-sm text-amber-300" role="alert">{err}</p>}
      </div>

      {/* 2. SPN / FMI */}
      <div className="rounded-2xl border border-sky-400/20 bg-white/5 p-5 md:p-6" data-spn-fmi>
        <h3 className="text-lg font-semibold text-white mb-2">Decode an SPN and FMI pair</h3>
        <p className="text-sm text-gray-400 mb-3">Electronic marine diesels show a fault as two numbers: SPN (what part) and FMI (what kind of fault). Enter both.</p>
        <form onSubmit={(e) => { e.preventDefault(); void decode(); }} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <label className="sr-only" htmlFor="mf-spn">SPN</label>
          <input id="mf-spn" inputMode="numeric" value={spn} onChange={(e) => setSpn(e.target.value)} placeholder="SPN, e.g. 110" className={INPUT} />
          <label className="sr-only" htmlFor="mf-fmi">FMI</label>
          <input id="mf-fmi" inputMode="numeric" value={fmi} onChange={(e) => setFmi(e.target.value)} placeholder="FMI, e.g. 0" className={INPUT} />
          <button type="submit" disabled={decoding} className={BTN}>{decoding ? 'Decoding…' : 'Decode'}</button>
        </form>
        {decoded && (
          <div className="mt-4 rounded-lg border border-white/10 bg-black/20 p-5">
            {decoded.ok ? (
              <>
                <p className="text-white font-semibold mb-2">{decoded.reading}</p>
                {decoded.fmi?.plain && <p className="text-sm text-gray-400">{decoded.fmi.plain}</p>}
              </>
            ) : <p className="text-gray-300">{decoded.note}</p>}
            {extra && extra.engineMatches.length > 0 && (
              <ul className="mt-3 text-sm text-gray-200 space-y-1">
                {extra.engineMatches.map((r, k) => <li key={k}><span className="text-sky-200">{r.m}</span> ({r.f}){r.c ? `, code ${r.c}` : ''}{r.b ? `, blink ${r.b}` : ''}: {r.p}{r.x ? `: ${r.x}` : ''}</li>)}
              </ul>
            )}
            {extra && extra.engineMatches.length === 0 && extra.makerNames.length > 0 && (
              <ul className="mt-3 text-sm text-gray-200 space-y-1">
                {extra.makerNames.map((n) => <li key={n.make}><span className="text-sky-200">{n.make}</span>: {n.name}</li>)}
              </ul>
            )}
            {extra?.proprietary && <p className="mt-3 text-xs text-gray-500">SPN {spn.trim()} is in the maker-assigned range: it means only what that engine maker defines, so read it with the maker&apos;s diagnostic tool.</p>}
            {extra?.checks && (
              <details className="mt-3 text-sm text-gray-300" open>
                <summary className="cursor-pointer text-sky-200">What to check: {extra.checks.title}</summary>
                <ol className="list-decimal pl-5 mt-2 space-y-1">{extra.checks.steps.map((c) => <li key={c}>{c}</li>)}</ol>
              </details>
            )}
          </div>
        )}
      </div>

      {/* 3. reference lists, always visible */}
      <details className="rounded-2xl border border-white/10 bg-slate-900/40 p-5" data-vp-alarms>
        <summary className="cursor-pointer font-semibold text-white">Volvo Penta display alarms: all {VP_ALARMS.length}</summary>
        <p className="text-sm text-gray-400 mt-3">{VP_PREFIX_NOTE}</p>
        <ul className="mt-3 grid gap-3 md:grid-cols-2">{VP_ALARMS.map((a) => <AlarmCard key={a.msg} a={a} />)}</ul>
      </details>
      <details className="rounded-2xl border border-white/10 bg-slate-900/40 p-5" data-outboard-warnings>
        <summary className="cursor-pointer font-semibold text-white">Outboard warning systems: all {OUTBOARD_WARNINGS.length}</summary>
        <ul className="mt-3 grid gap-3 md:grid-cols-2">{OUTBOARD_WARNINGS.map((w) => <WarningCard key={w.id} w={w} />)}</ul>
      </details>
      <details className="rounded-2xl border border-white/10 bg-slate-900/40 p-5" data-make-reading open>
        <summary className="cursor-pointer font-semibold text-white">How each make&apos;s codes are read</summary>
        <ul className="mt-3 space-y-2 text-sm text-gray-300">
          {MAKE_READING.map((m) => <li key={m.make} data-make={m.make}><span className="font-semibold text-sky-200">{m.make}</span> <span className="text-xs text-gray-500">({m.kind === 'outboard' ? 'outboard' : 'marine diesel'})</span>: {m.how}</li>)}
        </ul>
        <p className="mt-3 text-sm text-gray-400">We do not reproduce or guess numbered outboard codes that the makers keep in their service documents. Bring the engine to us, or read the code with the maker&apos;s tool and work through the warning checks above.</p>
      </details>
    </div>
  );
}
