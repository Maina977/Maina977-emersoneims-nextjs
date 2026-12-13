'use client';

/**
 * Ask the Oracle (2026-12-13): one question box on the Generator, Plant & Equipment and Marine
 * Oracles. It reads the question, decodes fault codes with the existing code-search API, finds the
 * machine's published capacities, and links straight to the matching workshop procedure, common
 * problem and 3D drawing. It answers only from our checked library; part numbers go to the parts
 * desk with the plate details, because we do not hold makers' parts lists.
 */
import { useEffect, useState, type FormEvent } from 'react';
import type { Family } from '@/lib/workshop-manual/types';
import { classify, rank, findMakeModel, type Hit } from '@/lib/oracle-assistant/route';
import type { SpecTable, MachineSpec } from '@/lib/plant-oracle/machineSpecs';
import { sortedCapacities, findMachine, partsRequestText, PARTS_DESK_WHATSAPP } from '@/lib/plant-oracle/machineSpecs';

interface CodeHit { code: string; brand: string; model?: string; description: string; causes?: string[]; remedies?: string[]; checks?: string[] }
interface CodeAnswer { kind: 'j1939'; reading?: string; note?: string; checks?: { title: string; steps: string[] } | null }
interface CodeList { kind: 'list'; results: CodeHit[]; classification?: { label?: string; meaning?: string } | null }

let specs: SpecTable | null = null;

const EXAMPLES = ['SPN 110 FMI 0', 'clutch slipping in 2nd and 4th', 'how do I overhaul the cylinder head', 'oil and coolant capacity Hitachi ZX200-5G', 'alternator no voltage after flooding', 'part number for fuel filter'];
const KIND_LABEL: Record<Hit['kind'], string> = { procedure: 'Workshop procedure', problem: 'Common problem', model: '3D drawing' };

export default function OracleAssistant({ family, models, here }: { family: Family; models: readonly string[]; here: { problems: boolean; codeSearch: boolean; plateReader: boolean } }) {
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [asked, setAsked] = useState('');
  const [hits, setHits] = useState<Hit[]>([]);
  const [code, setCode] = useState<CodeAnswer | CodeList | null>(null);
  const [codeErr, setCodeErr] = useState(false);
  const [machine, setMachine] = useState<{ make: string | null; model: string | null; exact: MachineSpec[]; similar: MachineSpec[] } | null>(null);
  const [part, setPart] = useState(false);
  // Links to #problem-<id> land on a closed <details>: open it (here and after a cross-page jump).
  useEffect(() => {
    const open = () => {
      const h = decodeURIComponent(window.location.hash.slice(1));
      if (!h.startsWith('problem-')) return;
      requestAnimationFrame(() => {
        const el = document.getElementById(h);
        if (el instanceof HTMLDetailsElement) { el.open = true; el.scrollIntoView({ block: 'start' }); }
      });
    };
    open();
    window.addEventListener('hashchange', open);
    return () => window.removeEventListener('hashchange', open);
  }, []);
  const plantHref = (h: string) => (family === 'plant' ? h : `/plant-equipment-oracle${h}`);

  async function ask(e?: FormEvent, text = q) {
    e?.preventDefault();
    const query = text.trim().slice(0, 200);
    if (!query) return;
    setBusy(true); setAsked(query); setCode(null); setCodeErr(false); setMachine(null);
    const c = classify(query);
    setHits(rank(query, family, models, { problems: here.problems }));
    setPart(c.wantsPart);
    const jobs: Promise<void>[] = [];
    if (c.spnFmi) {
      jobs.push(fetch(`/api/plant-oracle/search?spn=${c.spnFmi.spn}&fmi=${c.spnFmi.fmi}`).then((r) => r.json()).then((j) => {
        setCode({ kind: 'j1939', reading: j?.decoded?.reading, note: j?.decoded?.note, checks: j?.checks ?? null });
      }).catch(() => setCodeErr(true)));
    } else if (c.code) {
      jobs.push(fetch(`/api/plant-oracle/search?q=${encodeURIComponent(c.code)}&limit=6`).then((r) => r.json()).then((j) => {
        setCode({ kind: 'list', results: (j?.results ?? []).slice(0, 6), classification: j?.classification ?? null });
      }).catch(() => setCodeErr(true)));
    }
    if (c.intents.includes('machine') || c.wantsPart) {
      jobs.push((async () => {
        if (!specs) specs = (await import('@/lib/plant-oracle/data/machine-specs.json')).default as unknown as SpecTable;
        const makes = [...new Set(specs.rows.map((r) => r.make))];
        const mm = findMakeModel(query, makes);
        if (mm.make || mm.model) {
          const f = findMachine(mm.make, mm.model, specs.rows);
          if (f.exact.length || f.similar.length || mm.make) setMachine({ ...mm, exact: f.exact.slice(0, 2), similar: f.similar.slice(0, 3) });
        }
      })().catch(() => { /* capacity table failed to load: the other answers still show */ }));
    }
    await Promise.all(jobs);
    setBusy(false);
  }

  const nothing = asked && !busy && !hits.length && !code && !machine && !part && !codeErr;
  const waText = encodeURIComponent(partsRequestText({ make: machine?.make, model: machine?.model, need: asked }));

  return (
    <div className="rounded-lg border border-emerald-400/30 bg-emerald-400/5 p-4 md:p-6">
      <form onSubmit={ask} className="flex flex-col gap-2 sm:flex-row">
        <label htmlFor={`ask-${family}`} className="sr-only">Ask the Oracle</label>
        <input id={`ask-${family}`} value={q} onChange={(e) => setQ(e.target.value)} maxLength={200}
          placeholder="Type a fault code, symptom, machine model or plate, part, or repair job…"
          className="flex-1 rounded border border-white/15 bg-slate-950 px-3 py-2 text-white" />
        <button type="submit" disabled={busy || !q.trim()} className="rounded bg-emerald-400 px-4 py-2 font-semibold text-slate-950 disabled:opacity-50">{busy ? 'Looking…' : 'Ask'}</button>
      </form>
      <div className="mt-2 flex flex-wrap gap-2 text-xs">
        {EXAMPLES.map((x) => <button key={x} type="button" onClick={() => { setQ(x); void ask(undefined, x); }} className="rounded-full border border-white/15 px-2 py-0.5 text-gray-300 hover:border-emerald-400">{x}</button>)}
      </div>

      {asked && (
        <div className="mt-4 space-y-4 text-sm text-gray-200" aria-live="polite">
          {code?.kind === 'j1939' && (
            <div className="rounded border border-white/10 bg-slate-900/70 p-3">
              <p className="text-xs uppercase tracking-wider text-emerald-300">Fault code</p>
              <p className="font-semibold text-white">{code.reading ?? code.note}</p>
              {code.checks && <><p className="mt-2 font-medium">{code.checks.title}</p><ol className="mt-1 list-decimal pl-5 space-y-0.5">{code.checks.steps.map((s) => <li key={s}>{s}</li>)}</ol></>}
              {here.codeSearch ? <a href="#code-search" className="mt-2 inline-block text-emerald-300 underline">Open the full code search</a> : <a href={plantHref('#code-search')} className="mt-2 inline-block text-emerald-300 underline">Open the full code search</a>}
            </div>
          )}
          {code?.kind === 'list' && (
            <div className="rounded border border-white/10 bg-slate-900/70 p-3">
              <p className="text-xs uppercase tracking-wider text-emerald-300">Fault code</p>
              {code.results.length ? (
                <ul className="mt-1 space-y-2">{code.results.map((r, i) => <li key={i}><span className="font-mono text-amber-200">{r.code}</span> <span className="text-gray-400">{r.brand}{r.model ? ` ${r.model}` : ''}</span>: <span className="text-white">{r.description}</span>{r.causes?.length ? <span className="block text-gray-400">Causes: {r.causes.join("; ")}</span> : null}{(r.remedies?.length ? r.remedies : r.checks)?.length ? <span className="block text-gray-300">Fix: {(r.remedies?.length ? r.remedies : r.checks ?? []).join("; ")}</span> : null}</li>)}</ul>
              ) : <p>No checked record for this code.{code.classification?.meaning ? ` ${code.classification.meaning}` : ''} Tell us the machine and engine make and we will look it up.</p>}
              <a href={here.codeSearch ? '#code-search' : plantHref('#code-search')} className="mt-2 inline-block text-emerald-300 underline">Search codes by make</a>
            </div>
          )}
          {codeErr && <p className="text-amber-200">The code lookup did not answer (connection). The links below still work; try the code again in a moment.</p>}

          {machine && (
            <div className="rounded border border-white/10 bg-slate-900/70 p-3">
              <p className="text-xs uppercase tracking-wider text-emerald-300">Machine</p>
              {machine.exact.length ? machine.exact.map((m) => (
                <div key={m.url} className="mt-1">
                  <p className="font-semibold text-white">{m.title}{m.engine ? ` · engine ${m.engine}` : ''}</p>
                  <ul className="mt-1 grid gap-x-4 sm:grid-cols-2">{sortedCapacities(m.capacities).map((c) => <li key={c.item}>{c.item}: <b>{c.litres} L</b></li>)}</ul>
                  {m.note && <p className="mt-1 text-xs text-gray-400">{m.note}</p>}
                </div>
              )) : machine.similar.length ? (
                <p>No exact match for {machine.make ?? ''} {machine.model ?? ''}. Close models we hold: {machine.similar.map((m) => m.title).join('; ')}. Use the plate reader to confirm.</p>
              ) : <p>We do not hold the maker&apos;s published capacities for {machine.make ?? ''} {machine.model ?? ''} yet. The plate reader and the parts desk can help.</p>}
              <a href={here.plateReader ? '#plate-reader' : plantHref('#plate-reader')} className="mt-2 inline-block text-emerald-300 underline">Read the plate from a photo</a>
            </div>
          )}

          {part && (
            <div className="rounded border border-white/10 bg-slate-900/70 p-3">
              <p className="text-xs uppercase tracking-wider text-emerald-300">Part number</p>
              <p>Part numbers change with the machine&apos;s serial number and engine build, so we only quote them from the maker&apos;s parts list for your exact machine. Send the plate details (make, model, serial or PIN, engine number) and the part, and the parts desk confirms the number, price and availability.</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <a href={`https://wa.me/${PARTS_DESK_WHATSAPP}?text=${waText}`} target="_blank" rel="noopener noreferrer" className="inline-block rounded bg-emerald-500 px-3 py-1.5 font-semibold text-slate-950">Send to the parts desk on WhatsApp</a>
                <a href={here.plateReader ? '#plate-reader' : plantHref('#plate-reader')} className="inline-block rounded border border-emerald-400 px-3 py-1.5 text-emerald-200">Have a nameplate? Read it from a photo first</a>
              </div>
              <p className="mt-2 text-xs text-gray-400">On WhatsApp, attach a clear photo of the plate and of the old part (any numbers stamped on it), so the number can be matched first time.</p>
            </div>
          )}

          {hits.length > 0 && (
            <div>
              <p className="text-xs uppercase tracking-wider text-emerald-300">Go straight to</p>
              <ul className="mt-1 space-y-2">
                {hits.map((h) => (
                  <li key={h.kind + h.id}>
                    <a href={h.href} className="block rounded border border-white/10 bg-slate-900/70 p-3 hover:border-emerald-400">
                      <span className="text-xs text-gray-400">{KIND_LABEL[h.kind]}</span>
                      <span className="block font-semibold text-white">{h.title}</span>
                      <span className="block text-xs text-gray-400">{h.detail}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {nothing && <p>Nothing in the library matches that yet. Try other words (the part, the symptom, the code), or send the question to the workshop: <a className="text-emerald-300 underline" href={`https://wa.me/${PARTS_DESK_WHATSAPP}?text=${encodeURIComponent(asked)}`} target="_blank" rel="noopener noreferrer">WhatsApp an engineer</a>.</p>}
          <p className="text-xs text-gray-500">Answers come from our checked workshop library, fault-code tables and makers&apos; published capacities. It does not guess: anything not in the library goes to an engineer.</p>
        </div>
      )}
    </div>
  );
}
