'use client';

/**
 * Simulator question box (19 Dec 2026). Owner decision: answers come from our own search over the held data,
 * never from an AI. Accepts fault codes (SPN/FMI in any common layout, John Deere 000110.03, maker codes,
 * P-codes, blink codes) through /api/plant-oracle/search, and plain questions through the simulator's faults,
 * the most-asked machine problems and the clearing and meter guides. Every answer carries drawings. If nothing
 * held matches, it says so.
 */
import { useState } from 'react';
import { parseSpnFmi, parseDeereCode } from '@/lib/plant-oracle/engineSearch';
import { FMI_TABLE } from '@/lib/plant-oracle/j1939';
import { COMMON_PROBLEMS } from '@/lib/plant-oracle/commonProblems';
import { DRAWINGS, drawingSrc } from '@/lib/plant-oracle/drawings';
import { DIAG_SOFTWARE, DIAG_SOFTWARE_NOTE } from '@/lib/plant-oracle/machineFamilies';
import { matchFaults, intentOf, tokens, CLEAR_RULES, CLEAR_METHODS, SENSOR_BY_ID, FAULT_BY_ID, type MachineType } from '@/lib/plant-oracle/ecmSim';
import { CodeExplainer, type MakerRow } from './CodeExplainer';
import { CircuitDrawing, ClearFlowDrawing } from './SimDrawings';

type Answer =
  | { kind: 'pair'; spn: number; fmi: number; rows: MakerRow[]; offline?: boolean }
  | { kind: 'codes'; q: string; hits: { code: string; brand: string; model?: string; description: string; spn?: number; fmi?: number }[]; classification?: { label?: string; meaning?: string } | null; offline?: boolean }
  | { kind: 'clear' } | { kind: 'meter' }
  | { kind: 'text'; faults: string[]; problems: string[] }
  | { kind: 'none'; q: string };

const EXAMPLES = ['110-3', 'SPN 100 FMI 1', '000097.16', 'P0217', 'engine overheating', 'throttle stuck at idle', 'how do I clear fault codes', 'how to test a sensor with a multimeter'];

/** Plain question → the most-asked problems that share its words. */
export function matchProblems(q: string, limit = 3): string[] {
  const t = tokens(q);
  if (!t.length) return [];
  return COMMON_PROBLEMS.map((p) => ({ id: p.id, n: t.filter((w) => (p.q + ' ' + p.why).toLowerCase().includes(w)).length }))
    .filter((x) => x.n >= Math.min(2, t.length)).sort((a, b) => b.n - a.n).slice(0, limit).map((x) => x.id);
}

function looksLikeCode(q: string): boolean {
  const s = q.trim();
  if (parseSpnFmi(s) || parseDeereCode(s)) return true;
  return /\d/.test(s) && s.split(/\s+/).length <= 2 && s.length <= 16;
}

export default function AskSimulator({ machine, onLoad }: { machine: MachineType; onLoad: (faultId: string) => void }) {
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [ans, setAns] = useState<Answer | null>(null);

  async function ask(text: string) {
    const s = text.trim();
    if (!s) return;
    setQ(s); setBusy(true);
    try {
      const intent = intentOf(s);
      const pair = parseSpnFmi(s) ?? parseDeereCode(s);
      if (pair) {
        try {
          const j = await (await fetch(`/api/plant-oracle/search?spn=${pair.spn}&fmi=${pair.fmi}`)).json();
          const rows: MakerRow[] = (j.engineMatches ?? []).map((r: { m: string; f: string; c: string; p: string; x: string }) => ({ make: r.m, set: r.f, code: r.c, text: [r.p, r.x].filter(Boolean).join(': ') }));
          setAns({ kind: 'pair', spn: pair.spn, fmi: pair.fmi, rows });
        } catch { setAns({ kind: 'pair', spn: pair.spn, fmi: pair.fmi, rows: [], offline: true }); }
        return;
      }
      if (intent === 'clear') { setAns({ kind: 'clear' }); return; }
      if (intent === 'meter') { setAns({ kind: 'meter' }); return; }
      if (looksLikeCode(s)) {
        try {
          const j = await (await fetch(`/api/plant-oracle/search?q=${encodeURIComponent(s)}&limit=8`)).json();
          setAns({ kind: 'codes', q: s, hits: j.results ?? [], classification: j.classification ?? null });
        } catch { setAns({ kind: 'codes', q: s, hits: [], offline: true }); }
        return;
      }
      const faults = matchFaults(s).map((f) => f.id);
      const problems = matchProblems(s);
      setAns(faults.length || problems.length ? { kind: 'text', faults, problems } : { kind: 'none', q: s });
    } finally { setBusy(false); }
  }

  return (
    <section className="rounded-lg border border-white/10 bg-slate-900/40 p-4 md:p-6" id="ask-simulator" aria-labelledby="ask-sim-h">
      <h2 id="ask-sim-h" className="text-2xl font-bold mb-2">Ask the simulator</h2>
      <p className="text-sm text-slate-400 mb-3">Type a fault code (SPN and FMI, a maker&apos;s code, a P-code or a blink code) or a question. Answers come only from our checked library: if we do not hold it, it says so.</p>
      <form onSubmit={(e) => { e.preventDefault(); void ask(q); }} className="flex flex-wrap gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Fault code or question" placeholder="e.g. 110-3, P0217, engine overheating, how do I clear codes" className="flex-1 min-w-[240px] rounded border border-slate-600 bg-slate-950 px-3 py-2 text-white" maxLength={120} />
        <button type="submit" disabled={busy} className="rounded bg-amber-500 px-4 py-2 font-semibold text-slate-900 hover:bg-amber-400 disabled:opacity-50">{busy ? 'Searching…' : 'Answer'}</button>
      </form>
      <div className="mt-2 flex flex-wrap gap-2 text-xs">{EXAMPLES.map((e) => <button key={e} type="button" onClick={() => void ask(e)} className="rounded border border-slate-600 px-2 py-1 text-slate-300 hover:bg-white/10">{e}</button>)}</div>

      <div className="mt-4 space-y-4" aria-live="polite">
        {ans?.kind === 'pair' && <>
          {ans.offline && <p className="text-xs text-amber-300">Offline: decoded from the tables in this page; the makers&apos; rows need a connection.</p>}
          <CodeExplainer spn={ans.spn} fmi={ans.fmi} machine={machine} makerRows={ans.rows} onLoad={onLoad} />
          {!FMI_TABLE.some((f) => f.fmi === ans.fmi) && <p className="text-sm text-red-300">FMI {ans.fmi} has no defined meaning (22 to 30 are reserved; above 31 does not exist). Re-read the code from the display.</p>}
        </>}
        {ans?.kind === 'codes' && <>
          {ans.offline && <p className="text-sm text-amber-300">The code search needs a connection. SPN and FMI pairs still decode offline.</p>}
          {ans.hits.length === 0 && !ans.offline && <div className="rounded border border-slate-700 p-3 text-sm text-slate-300">
            <p><strong>Not held:</strong> no code &quot;{ans.q}&quot; in the lists we hold.{ans.classification?.label ? ` Its layout says: ${ans.classification.label}${ans.classification.meaning ? `: ${ans.classification.meaning}` : ''}.` : ''} Send us the machine make, model and the code as shown and we will look it up.</p>
            <div className="mt-3"><ClearFlowDrawing /></div>
          </div>}
          {ans.hits.slice(0, 4).map((h, i) => (
            <CodeExplainer key={i} spn={h.spn} fmi={h.fmi} machine={machine} title={`${h.brand}${h.model ? ` ${h.model}` : ''}: ${h.code}`} words={h.description} makerRows={[{ make: h.brand, set: h.model, code: h.code, text: h.description }]} onLoad={onLoad} />
          ))}
        </>}
        {ans?.kind === 'clear' && <ClearGuide />}
        {ans?.kind === 'meter' && <MeterGuide />}
        {ans?.kind === 'text' && <>
          {ans.faults.map((id) => { const f = FAULT_BY_ID[id]; if (!f) return null; const e = f.expect[0]; return <CodeExplainer key={id} spn={e.spn} fmi={e.fmi} machine={machine} title={`${f.title} (${f.expect.map((c) => `SPN ${c.spn} FMI ${c.fmi}`).join(', ')})`} words={SENSOR_BY_ID[f.sensor].name} onLoad={onLoad} />; })}
          {ans.problems.map((id) => { const p = COMMON_PROBLEMS.find((x) => x.id === id)!; return (
            <article key={id} className="rounded-lg border border-white/10 bg-slate-900/60 p-4 space-y-2" data-problem-answer>
              <h4 className="text-lg font-bold text-amber-200">{p.q}</h4>
              <p className="text-sm text-slate-300">{p.why}</p>
              <ol className="list-decimal ml-5 text-sm text-slate-300 space-y-1">{p.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
              <div className="grid gap-3 md:grid-cols-2">
                {p.drawings.map((d) => { const dr = DRAWINGS.find((x) => x.file === d); return dr ? <figure key={d}><img src={drawingSrc(dr)} alt={dr.alt} width={dr.width} height={dr.height} loading="lazy" className="w-full h-auto rounded bg-white" /><figcaption className="text-xs text-slate-400">{dr.title}</figcaption></figure> : null; })}
                {p.drawings.length === 0 && <ClearFlowDrawing />}
              </div>
            </article>
          ); })}
        </>}
        {ans?.kind === 'none' && <div className="rounded border border-slate-700 p-3 text-sm text-slate-300 space-y-2">
          <p><strong>Not held:</strong> nothing in our checked library matches &quot;{ans.q}&quot;. Try the fault code as the display shows it, or describe the symptom in a few words (for example &quot;overheating&quot;, &quot;no throttle&quot;, &quot;water in fuel&quot;).</p>
          <ClearFlowDrawing />
        </div>}
      </div>
    </section>
  );
}

export function ClearGuide() {
  return (
    <article className="rounded-lg border border-amber-400/30 bg-slate-900/60 p-4 space-y-3" data-clear-guide>
      <h4 className="text-lg font-bold text-amber-200">How to clear (erase) fault codes on the machine</h4>
      <ol className="list-decimal ml-5 text-sm text-slate-300 space-y-1">{CLEAR_RULES.map((s, i) => <li key={i}>{s}</li>)}</ol>
      <div className="grid gap-3 md:grid-cols-3">
        {CLEAR_METHODS.map((m) => <div key={m.method} className="rounded border border-slate-700 p-3"><p className="font-semibold text-slate-200 text-sm mb-1">{m.method}</p><ol className="list-decimal ml-5 text-xs text-slate-300 space-y-1">{m.steps.map((s, i) => <li key={i}>{s}</li>)}</ol></div>)}
      </div>
      <ClearFlowDrawing />
      <details className="text-sm"><summary className="cursor-pointer text-amber-300">Service software by maker</summary>
        <table className="mt-2 w-full text-xs"><thead><tr className="text-left text-slate-400"><th className="pr-2">Maker</th><th className="pr-2">Software</th><th>Use</th></tr></thead>
          <tbody>{DIAG_SOFTWARE.map((d, i) => <tr key={i} className="border-t border-slate-800"><td className="pr-2 py-1">{d.maker}</td><td className="pr-2">{d.software}</td><td>{d.use}</td></tr>)}</tbody></table>
        <p className="text-xs text-slate-500 mt-1">{DIAG_SOFTWARE_NOTE}</p>
      </details>
    </article>
  );
}

export function MeterGuide() {
  return (
    <article className="rounded-lg border border-amber-400/30 bg-slate-900/60 p-4 space-y-3" data-meter-guide>
      <h4 className="text-lg font-bold text-amber-200">Testing a sensor circuit with a multimeter</h4>
      <ol className="list-decimal ml-5 text-sm text-slate-300 space-y-1">
        <li>Volts: key ON, connector plugged in, back-probe the pins. Black probe on chassis or the sensor return.</li>
        <li>Supply pin should show the 5 V reference; the signal should sit inside 0.5 to 4.5 V and follow the reading.</li>
        <li>Near 0 V on the signal: short to ground, lost supply or a broken wire. At or near 5 V: open return or a short to the supply.</li>
        <li>Ohms: key OFF and connector UNPLUGGED. Wire end to end (sensor plug to ECM pin) close to 0 Ω; each wire to chassis very high (OL).</li>
        <li>Speed pick-ups: coil ohms key off; AC volts or Hz with the engine cranking or running.</li>
        <li>CAN: key off, CAN-High to CAN-Low at the diagnostic connector about 60 Ω.</li>
      </ol>
      <CircuitDrawing kind="ratiometric" red="sig" black="chassis" caption="Red probe on the signal pin, black on chassis: the most common first measurement. Original EmersonEIMS drawing." />
      <p className="text-sm text-slate-400">Practise every one of these on the simulator&apos;s multimeter below: it reads what the circuit would read with the fault you choose.</p>
    </article>
  );
}
