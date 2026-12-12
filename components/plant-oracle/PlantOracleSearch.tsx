'use client';

import { useState, useCallback, useEffect } from 'react';
import { loadSavedPack, downloadPack, offlineSearch, offlineDecode, type OfflinePack } from '@/lib/plant-oracle/offline';
import { CHECKS, type CheckKind } from '@/lib/plant-oracle/engineSearch';
import { CHECK_TITLES_SW } from '@/lib/plant-oracle/workshop';

/** Kiswahili title for a check, shown above the English one when the page language is Kiswahili. */
function swTitle(title: string): string | null {
  const kind = (Object.keys(CHECKS) as CheckKind[]).find((k) => CHECKS[k].title === title);
  return kind ? CHECK_TITLES_SW[kind] ?? null : null;
}

/**
 * Client search island for the Plant & Equipment Oracle.
 *
 * Kept deliberately small: the page around it is server-rendered so crawlers
 * and a technician on a bad connection both get the coverage table, the engine
 * plate guidance and the brand list without waiting for JavaScript. This
 * component only adds the interactive lookup on top.
 *
 * An empty result is an honest answer here, not a failure state — it means we
 * hold no verified record for that code, and it says exactly that rather than
 * offering the nearest thing it can find.
 */

interface Hit {
  code: string;
  brand: string;
  model: string;
  description: string;
  causes: string[];
  remedies: string[];
  spn?: number;
  fmi?: number;
  blink?: string;
  checkTitle?: string;
  checks?: string[];
}

export default function PlantOracleSearch({
  brands,
  totalCodes,
  totalBrands,
}: {
  brands: string[];
  /** Passed from the server page, counted from the data. Never a literal. */
  totalCodes: number;
  totalBrands: number;
}) {
  const [spn, setSpn] = useState('');
  const [fmi, setFmi] = useState('');
  const [decoded, setDecoded] = useState<{ ok: boolean; reading?: string; note?: string; spn?: { name: string }; fmi?: { plain: string } } | null>(null);
  const [decoding, setDecoding] = useState(false);
  const [decodeExtra, setDecodeExtra] = useState<{ makerNames: { make: string; name: string }[]; proprietary: boolean; engineMatches: { m: string; f: string; c: string; b: string; p: string; x: string }[]; checks: { title: string; steps: string[] } | null } | null>(null);
  const [lang, setLang] = useState<'en' | 'sw'>('en');
  useEffect(() => {
    try { if (localStorage.getItem('eims-plant-oracle-lang') === 'sw') setLang('sw'); } catch { /* storage blocked */ }
    const on = (e: Event) => setLang((e as CustomEvent<string>).detail === 'sw' ? 'sw' : 'en');
    window.addEventListener('plant-oracle:lang', on);
    return () => window.removeEventListener('plant-oracle:lang', on);
  }, []);
  const checkTitle = (t: string) => (lang === 'sw' && swTitle(t) ? `${swTitle(t)} (${t})` : t);
  const [q, setQ] = useState('');
  const [brand, setBrand] = useState('');
  const [hits, setHits] = useState<Hit[] | null>(null);
  const [classification, setClassification] = useState<
    { label: string; brands: string[]; meaning: string; detail?: string } | null
  >(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  // Offline pack: every code, saved on this phone for use with no signal.
  const [pack, setPack] = useState<OfflinePack | null>(null);
  const [packState, setPackState] = useState<'unknown' | 'none' | 'saving' | 'saved' | 'failed'>('unknown');
  const [offlineNote, setOfflineNote] = useState('');

  useEffect(() => {
    let live = true;
    loadSavedPack().then((p) => { if (!live) return; setPack(p); setPackState(p ? 'saved' : 'none'); });
    return () => { live = false; };
  }, []);

  const savePack = useCallback(async () => {
    setPackState('saving');
    const p = await downloadPack();
    if (p) { setPack(p); setPackState('saved'); } else setPackState(pack ? 'saved' : 'failed');
  }, [pack]);

  const run = useCallback(async () => {
    if (!q.trim() && !brand) return;
    setLoading(true);
    setErr('');
    setOfflineNote('');
    const searchSaved = () => {
      if (!pack) return false;
      setHits(offlineSearch(pack, q.trim(), brand || undefined) as Hit[]);
      setClassification(null);
      setOfflineNote('No signal: these results come from the codes saved on this phone.');
      return true;
    };
    if (typeof navigator !== 'undefined' && navigator.onLine === false && searchSaved()) { setLoading(false); return; }
    try {
      const p = new URLSearchParams();
      if (q.trim()) p.set('q', q.trim());
      if (brand) p.set('brand', brand);
      const r = await fetch(`/api/plant-oracle/search?${p.toString()}`);
      const j = await r.json();
      if (!j.ok) throw new Error(j.error || 'search failed');
      setHits(j.results as Hit[]);
      setClassification(j.classification ?? null);
      // First successful search on a phone without the pack: save it quietly for next time there is no signal.
      if (!pack && packState === 'none') void savePack();
    } catch {
      if (!searchSaved()) {
        setErr('Search could not run just now (no signal?). Save the codes to this phone when you next have signal, or call +254 768 860 665 and describe the fault.');
        setHits(null);
        setClassification(null);
      }
    } finally {
      setLoading(false);
    }
  }, [q, brand, pack, packState, savePack]);

  const decode = useCallback(async () => {
    if (!spn.trim() || !fmi.trim()) return;
    setDecoding(true);
    setDecoded(null);
    setDecodeExtra(null);
    // The J1939 tables are built into the page, so decoding never needs the network.
    const local = () => {
      const j = offlineDecode(pack, Number(spn.trim()), Number(fmi.trim()));
      setDecoded(j.decoded);
      setDecodeExtra({ makerNames: j.makerNames, proprietary: j.proprietary, engineMatches: j.engineMatches, checks: j.checks });
    };
    try {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) { local(); return; }
      const r = await fetch(`/api/plant-oracle/search?spn=${encodeURIComponent(spn.trim())}&fmi=${encodeURIComponent(fmi.trim())}`);
      const j = await r.json();
      setDecoded(j.decoded ?? null);
      setDecodeExtra({ makerNames: j.makerNames ?? [], proprietary: !!j.proprietary, engineMatches: j.engineMatches ?? [], checks: j.checks ?? null });
    } catch {
      local();
    } finally {
      setDecoding(false);
    }
  }, [spn, fmi, pack]);

  return (
    <div className="rounded-2xl border border-amber-500/20 bg-white/5 p-6 md:p-8">
      <form
        onSubmit={(e) => { e.preventDefault(); run(); }}
        className="grid gap-3 sm:grid-cols-[1fr_auto_auto]"
      >
        <label className="sr-only" htmlFor="plant-q">Fault code or symptom</label>
        <input
          id="plant-q"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Fault code from the display, e.g. 1011 — or a symptom"
          className="w-full rounded-lg bg-black/30 border border-white/15 px-4 py-3 text-white placeholder:text-gray-500 focus:border-amber-400 focus:outline-none"
        />
        <label className="sr-only" htmlFor="plant-brand">Engine brand</label>
        <select
          id="plant-brand"
          value={brand}
          onChange={(e) => setBrand(e.target.value)}
          className="rounded-lg bg-black/30 border border-white/15 px-4 py-3 text-white focus:border-amber-400 focus:outline-none"
        >
          <option value="">Any engine brand</option>
          {brands.map((b) => <option key={b} value={b}>{b}</option>)}
        </select>
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-amber-500 px-6 py-3 font-bold text-black hover:bg-amber-400 disabled:opacity-60"
        >
          {loading ? 'Searching…' : 'Look up'}
        </button>
      </form>

      <div className="mt-3 flex flex-wrap items-center gap-3 text-sm" aria-live="polite">
        {packState === 'saved' && pack && (
          <span className="text-emerald-300">Saved on this phone: {(pack.engine.length + pack.oem.length).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')} codes. Search and decode work with no signal.</span>
        )}
        {(packState === 'none' || packState === 'failed') && (
          <>
            <button type="button" onClick={savePack} className="rounded-md border border-amber-400/40 px-3 py-1.5 text-amber-200 hover:bg-amber-400/10">
              Save all codes to this phone for use with no signal (about 110 KB)
            </button>
            {packState === 'failed' && <span className="text-red-300">Could not save just now: try again when you have signal.</span>}
          </>
        )}
        {packState === 'saving' && <span className="text-gray-400">Saving the codes to this phone…</span>}
      </div>

      {offlineNote && <p className="mt-3 text-amber-200">{offlineNote}</p>}
      {err && <p className="mt-4 text-red-300">{err}</p>}

      {hits !== null && !err && (
        <div className="mt-6">
          {/*
            Shown above ANY result set that lacks an exact match, not only when
            there are none. A near-miss result is more misleading than an empty
            one: it looks like an answer.
          */}
          {classification && hits.length > 0 && (
            <div className="mb-4 rounded-md border border-amber-400/30 bg-amber-400/5 p-4">
              <p className="text-xs uppercase tracking-wider text-amber-300/80 mb-1">
                No exact match — closest results below
              </p>
              <p className="text-white font-semibold mb-1">{classification.label}</p>
              <p className="text-sm text-gray-300 mb-2">{classification.meaning}</p>
              {classification.detail && (
                <p className="text-sm text-amber-200/90">{classification.detail}</p>
              )}
            </div>
          )}
          {hits.length === 0 ? (
            <div className="rounded-lg border border-white/10 bg-black/20 p-5">
              {/*
                A structural classification is shown ABOVE the "we don't hold
                it" message and visually separated, because it is a different
                kind of statement: what the code's shape proves, not what our
                table says. It must never read as a verified answer.
              */}
              {classification && (
                <div className="mb-4 rounded-md border border-amber-400/30 bg-amber-400/5 p-4">
                  <p className="text-xs uppercase tracking-wider text-amber-300/80 mb-1">
                    Recognised format — not a verified entry
                  </p>
                  <p className="text-white font-semibold mb-1">{classification.label}</p>
                  <p className="text-sm text-gray-300 mb-2">{classification.meaning}</p>
                  {classification.detail && (
                    <p className="text-sm text-amber-200/90">{classification.detail}</p>
                  )}
                  <p className="text-xs text-gray-500 mt-2">
                    Used by {classification.brands.join(', ')}.
                  </p>
                </div>
              )}
              <p className="text-white font-semibold mb-2">No verified record for that.</p>
              <p className="text-gray-400">
                {/*
                  These figures are PASSED IN, counted from the data. They were
                  hardcoded as "2,155 across 11 engine brands" and went stale the
                  moment the database grew to 3,923 across 19 — shown to a
                  customer at the exact moment they had searched and found
                  nothing, which is the worst possible time to be wrong.
                */}
                We hold {totalCodes.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')}{' '}
                checked fault codes across {totalBrands} brands, and this is not
                one of them — so rather than show you the closest guess, we are
                telling you we do not have it. Read the engine data plate and
                try the brand and code together, or call{' '}
                <a href="tel:+254768860665" className="text-amber-300">+254&nbsp;768&nbsp;860&nbsp;665</a>{' '}
                and describe what the machine is doing.
              </p>
            </div>
          ) : (
            <>
              <p className="text-sm text-gray-400 mb-3">
                {hits.length} verified {hits.length === 1 ? 'record' : 'records'}
              </p>
              <ul className="grid gap-3">
                {hits.map((h, i) => (
                  <li key={`${h.brand}-${h.model}-${h.code}-${i}`} className="rounded-lg border border-white/10 bg-black/20 p-5">
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 mb-2">
                      <span className="font-mono text-lg font-bold text-amber-300">{h.code}</span>
                      <span className="text-sm text-gray-400">{h.brand} {h.model}</span>
                      {h.spn !== undefined && h.fmi !== undefined && !h.code.startsWith('SPN') && (
                        <span className="font-mono text-xs text-gray-400">SPN {h.spn} / FMI {h.fmi}</span>
                      )}
                      {h.blink && <span className="font-mono text-xs text-gray-400">Blink code {h.blink}</span>}
                    </div>
                    <p className="text-white font-semibold mb-2">{h.description}</p>
                    {h.causes.length > 0 && (
                      <p className="text-sm text-gray-400 mb-2">
                        <span className="text-gray-500">Likely cause: </span>
                        {h.causes.join('; ')}
                      </p>
                    )}
                    {h.checks && h.checks.length > 0 ? (
                      <details className="text-sm text-gray-300" open={i === 0}>
                        <summary className="cursor-pointer text-amber-200">{lang === 'sw' ? 'Cha kukagua' : 'What to check'}: {h.checkTitle ? checkTitle(h.checkTitle) : ''}</summary>
                        <ol className="list-decimal pl-5 mt-2 space-y-1">{h.checks.map((c) => <li key={c}>{c}</li>)}</ol>
                        <p className="text-xs text-gray-500 mt-2">Our own step-by-step method for this failure type. Values for your engine are in its manual.</p>
                      </details>
                    ) : h.remedies.length > 0 ? (
                      <p className="text-sm text-gray-300">
                        <span className="text-gray-500">Check: </span>
                        {h.remedies.join('; ')}
                      </p>
                    ) : (
                      <p className="text-sm text-gray-500 italic">
                        No remedy recorded for this code — the code, brand and
                        description are verified, the fix is not. We will not
                        invent one.
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}

      {/* ---- J1939 decoder: how John Deere, JCB, Komatsu and Doosan are served ---- */}
      <div className="mt-8 pt-8 border-t border-white/10">
        <h3 className="text-lg font-semibold text-white mb-1">
          Machine showing an SPN and FMI instead?
        </h3>
        <p className="text-sm text-gray-400 mb-4">
          J1939 is an industry standard, so an SPN/FMI pair means the same thing on a
          John Deere, JCB, Komatsu, Doosan or Volvo as on any other engine — even
          though we hold no manufacturer table for those makes.
        </p>
        <form
          onSubmit={(e) => { e.preventDefault(); decode(); }}
          className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]"
        >
          <label className="sr-only" htmlFor="j-spn">SPN</label>
          <input
            id="j-spn" inputMode="numeric" value={spn}
            onChange={(e) => setSpn(e.target.value)}
            placeholder="SPN, e.g. 100"
            className="w-full rounded-lg bg-black/30 border border-white/15 px-4 py-3 text-white placeholder:text-gray-500 focus:border-amber-400 focus:outline-none"
          />
          <label className="sr-only" htmlFor="j-fmi">FMI</label>
          <input
            id="j-fmi" inputMode="numeric" value={fmi}
            onChange={(e) => setFmi(e.target.value)}
            placeholder="FMI, e.g. 3"
            className="w-full rounded-lg bg-black/30 border border-white/15 px-4 py-3 text-white placeholder:text-gray-500 focus:border-amber-400 focus:outline-none"
          />
          <button
            type="submit" disabled={decoding}
            className="rounded-lg border border-amber-400/60 px-6 py-3 font-bold text-amber-300 hover:bg-amber-400/10 disabled:opacity-60"
          >
            {decoding ? 'Decoding…' : 'Decode'}
          </button>
        </form>

        {decoded && (
          <div className="mt-4 rounded-lg border border-white/10 bg-black/20 p-5">
            {decoded.ok ? (
              <>
                <p className="text-white font-semibold mb-2">{decoded.reading}</p>
                {decoded.fmi?.plain && <p className="text-sm text-gray-400">{decoded.fmi.plain}</p>}
              </>
            ) : (
              <p className="text-gray-300">{decoded.note}</p>
            )}
            {decodeExtra && decodeExtra.engineMatches.length > 0 && (
              <div className="mt-4">
                <p className="text-sm text-gray-400 mb-1">This exact pair in the engine makers&apos; own lists:</p>
                <ul className="text-sm text-gray-200 space-y-1">
                  {decodeExtra.engineMatches.map((r, k) => (
                    <li key={k}><span className="text-amber-200">{r.m}</span> ({r.f}){r.c ? `, code ${r.c}` : ''}{r.b ? `, blink ${r.b}` : ''}: {r.p}{r.x ? `: ${r.x}` : ''}</li>
                  ))}
                </ul>
              </div>
            )}
            {decodeExtra && decodeExtra.engineMatches.length === 0 && decodeExtra.makerNames.length > 0 && (
              <div className="mt-4">
                <p className="text-sm text-gray-400 mb-1">What engine makers call SPN {spn.trim()}:</p>
                <ul className="text-sm text-gray-200 space-y-1">
                  {decodeExtra.makerNames.map((n) => <li key={n.make}><span className="text-amber-200">{n.make}</span>: {n.name}</li>)}
                </ul>
              </div>
            )}
            {decodeExtra?.proprietary && (
              <p className="mt-3 text-xs text-gray-500">SPN {spn.trim()} is in the manufacturer-assigned range: it means only what that maker defines, so check the make shown above or the engine&apos;s manual.</p>
            )}
            {decodeExtra?.checks && (
              <details className="mt-4 text-sm text-gray-300" open>
                <summary className="cursor-pointer text-amber-200">{lang === 'sw' ? 'Cha kukagua' : 'What to check'}: {checkTitle(decodeExtra.checks.title)}</summary>
                <ol className="list-decimal pl-5 mt-2 space-y-1">{decodeExtra.checks.steps.map((c) => <li key={c}>{c}</li>)}</ol>
              </details>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
