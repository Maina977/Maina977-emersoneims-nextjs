'use client';

/**
 * Plant & Equipment Oracle: diagnostic console (2026-12-11).
 *
 * Front end of the diagnostic machine. The engine (lib/plant-oracle/diagnostics.ts)
 * runs on the server through /api/plant-oracle/diagnose when "Run diagnosis" is
 * pressed; if the backend cannot be reached, the same engine runs in this browser
 * and the console says so. Each test shows its working principle and procedure.
 * The session is kept in this browser only.
 */
import { useEffect, useMemo, useState } from 'react';
import {
  TESTS, TREES, SOURCES, MACHINE_TYPES, diagnose, evaluate, reportText,
  type Diagnosis, type Finding, type SessionInput, type Status, type TreeNode, type Conclusion,
} from '@/lib/plant-oracle/diagnostics';

const STATUS_STYLE: Record<Status, string> = {
  fault: 'border-red-500/60 bg-red-500/10 text-red-200',
  watch: 'border-amber-500/60 bg-amber-500/10 text-amber-200',
  check: 'border-sky-500/60 bg-sky-500/10 text-sky-200',
  normal: 'border-emerald-500/60 bg-emerald-500/10 text-emerald-200',
  invalid: 'border-slate-500/60 bg-slate-500/10 text-slate-200',
};
const STATUS_WORD: Record<Status, string> = { fault: 'FAULT', watch: 'WATCH', check: 'NEEDS MANUAL VALUE', normal: 'NORMAL', invalid: 'UNUSABLE READING' };
const KEY = 'eims.plant-oracle.session.v1';
const input = 'rounded border border-slate-600 bg-slate-900 px-2 py-1 text-sm text-white';
const btn = 'rounded border border-slate-500 px-3 py-1 text-sm hover:bg-white/10 disabled:opacity-40';

type Health = { status: 'checking' | 'connected' | 'offline'; engine?: string; totals?: Record<string, number> };
type Results = Record<string, Record<string, string>>;

/** Hydraulic circuit schematic with the test points; clicking a point opens its test. */
function CircuitDiagram({ onPick, active }: { onPick: (id: string) => void; active: string }) {
  const pts: Array<{ id: string; x: number; y: number; n: string }> = [
    { id: 'oil-temp', x: 70, y: 150, n: '1' }, { id: 'pump-ve', x: 205, y: 70, n: '2' }, { id: 'relief', x: 300, y: 130, n: '3' },
    { id: 'case-drain', x: 165, y: 150, n: '4' }, { id: 'cycle', x: 520, y: 60, n: '5' },
  ];
  return (
    <figure className="rounded border border-slate-700 bg-slate-950 p-2">
      <svg viewBox="0 0 600 200" className="w-full" role="img" aria-labelledby="circ-t circ-d">
        <title id="circ-t">Open-centre hydraulic circuit with the test points</title>
        <desc id="circ-d">Tank, engine-driven pump, main relief valve, control valve, cylinder, return through cooler and filter to tank. Numbered points mark where each test is taken.</desc>
        <g stroke="#94a3b8" strokeWidth="2" fill="none">
          <rect x="30" y="130" width="80" height="50" /><text x="45" y="195" fill="#cbd5e1" stroke="none" fontSize="11">Tank</text>
          <circle cx="170" cy="100" r="22" /><text x="150" y="140" fill="#cbd5e1" stroke="none" fontSize="11">Pump</text>
          <rect x="95" y="85" width="40" height="30" /><text x="96" y="80" fill="#cbd5e1" stroke="none" fontSize="10">Engine</text>
          <path d="M70 130 V100 H148" /><path d="M192 100 H380" />
          <path d="M300 100 V150 H330" /><rect x="285" y="150" width="30" height="20" /><text x="275" y="185" fill="#cbd5e1" stroke="none" fontSize="10">Relief</text>
          <rect x="380" y="80" width="70" height="40" /><text x="383" y="135" fill="#cbd5e1" stroke="none" fontSize="10">Control valve</text>
          <path d="M450 90 H480 V50 H500" /><rect x="500" y="35" width="80" height="30" /><path d="M540 50 H600" /><text x="505" y="80" fill="#cbd5e1" stroke="none" fontSize="10">Cylinder</text>
          <path d="M450 110 H470 V170 H110" strokeDasharray="5 4" /><text x="330" y="166" fill="#cbd5e1" stroke="none" fontSize="10">Return: cooler → filter → tank</text>
          <path d="M170 122 V150 H110" strokeDasharray="2 3" /><text x="120" y="160" fill="#cbd5e1" stroke="none" fontSize="9">case drain</text>
        </g>
        {pts.map((p) => (
          <g key={p.id} role="button" tabIndex={0} aria-label={`Test point ${p.n}: ${TESTS.find((t) => t.id === p.id)!.title}`} onClick={() => onPick(p.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(p.id); } }} className="cursor-pointer">
            <circle cx={p.x} cy={p.y} r="11" fill={active === p.id ? '#f59e0b' : '#0f172a'} stroke="#f59e0b" strokeWidth="2" />
            <text x={p.x} y={p.y + 4} textAnchor="middle" fontSize="12" fill={active === p.id ? '#0f172a' : '#fbbf24'}>{p.n}</text>
          </g>
        ))}
      </svg>
      <figcaption className="mt-1 text-xs text-slate-400">Test points: 1 oil temperature · 2 pump flow · 3 relief pressure · 4 case drain · 5 cycle time. Engine and electrical tests are in the list.</figcaption>
    </figure>
  );
}

function FindingCard({ f }: { f: Finding }) {
  return (
    <li className={`rounded border p-3 ${STATUS_STYLE[f.status]}`}>
      <div className="font-semibold">{STATUS_WORD[f.status]}: {f.title}</div>
      <p className="mt-1 text-sm">{f.result}</p>
      {f.basis && <p className="mt-1 text-xs opacity-90">Basis: {f.basis}</p>}
      {f.causes.length > 0 && <div className="mt-1 text-xs">Likely causes, most likely first: <ol className="ml-5 list-decimal">{f.causes.map((c) => <li key={c}>{c}</li>)}</ol></div>}
      {f.next && <p className="mt-1 text-xs">Next: {f.next}</p>}
      {f.sources.length > 0 && <p className="mt-1 text-[11px] opacity-80">Source: {f.sources.map((id) => { const s = SOURCES.find((x) => x.id === id); return s?.url ? <a key={id} href={s.url} target="_blank" rel="noopener noreferrer" className="underline mr-2">{s.title}</a> : <span key={id} className="mr-2">{s?.title ?? id}</span>; })}</p>}
    </li>
  );
}

export default function PlantDiagnosticMachine() {
  const [health, setHealth] = useState<Health>({ status: 'checking' });
  const [machine, setMachine] = useState({ type: 'Excavator', make: '', model: '', serial: '', hours: '' });
  const [results, setResults] = useState<Results>({});
  const [testId, setTestId] = useState(TESTS[0].id);
  const [tab, setTab] = useState<'measure' | 'guided' | 'report'>('measure');
  const [diag, setDiag] = useState<Diagnosis | null>(null);
  const [ranOn, setRanOn] = useState<'server' | 'browser' | ''>('');
  const [busy, setBusy] = useState(false);
  const [treeId, setTreeId] = useState('');
  const [steps, setSteps] = useState<Array<{ nodeId: string; answer: string }>>([]);
  const [nodeId, setNodeId] = useState('');
  const [conclusion, setConclusion] = useState<Conclusion | null>(null);
  const [canShare, setCanShare] = useState(false);
  useEffect(() => { setCanShare(typeof navigator !== 'undefined' && typeof navigator.share === 'function'); }, []);

  useEffect(() => {
    try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null'); if (s && typeof s === 'object') { if (s.machine) setMachine(s.machine); if (s.results) setResults(s.results); } } catch { /* storage blocked or damaged: start empty */ }
    let live = true;
    fetch('/api/plant-oracle/health').then((r) => r.json()).then((j) => { if (live) setHealth(j?.ok ? { status: 'connected', engine: j.engine, totals: j.totals } : { status: 'offline' }); }).catch(() => { if (live) setHealth({ status: 'offline' }); });
    return () => { live = false; };
  }, []);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify({ machine, results })); } catch { /* storage full or blocked */ } }, [machine, results]);

  const test = TESTS.find((t) => t.id === testId)!;
  const current = results[testId] ?? {};
  const preview = useMemo(() => (Object.keys(current).length ? evaluate(testId, current) : null), [testId, current]);
  const session = (): SessionInput => ({ machine, results: Object.entries(results).map(([id, input]) => ({ testId: id, input })), ...(treeId ? { path: { treeId, steps } } : {}) });

  const run = async () => {
    setBusy(true);
    const s = session();
    try {
      const res = await fetch('/api/plant-oracle/diagnose', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ machine: s.machine, results: s.results }) });
      const j = await res.json();
      if (!j?.ok) throw new Error(j?.message ?? 'backend refused');
      setDiag(j.diagnosis); setRanOn('server');
    } catch { setDiag(diagnose(s)); setRanOn('browser'); }
    setBusy(false);
  };
  const tree = TREES.find((t) => t.id === treeId);
  const node: TreeNode | undefined = tree?.nodes.find((n) => n.id === nodeId);
  const startTree = (id: string) => { setTreeId(id); setSteps([]); setConclusion(null); setNodeId(TREES.find((t) => t.id === id)?.nodes[0].id ?? ''); };
  const answer = (label: string, next?: string, c?: Conclusion) => { setSteps([...steps, { nodeId, answer: label }]); if (c) { setConclusion(c); setNodeId(''); } else if (next) setNodeId(next); };
  const report = diag ? reportText(session(), diag, new Date().toISOString().slice(0, 16).replace('T', ' ')) : '';
  useEffect(() => {
    const TYPE: Record<string, string> = { excavator: 'Excavator', 'wheel-loader': 'Wheel loader', 'backhoe-loader': 'Backhoe loader', dozer: 'Dozer', grader: 'Grader', compactor: 'Roller', 'skid-steer': 'Other', 'dump-truck': 'Other' };
    const onTree = (e: Event) => { const id = (e as CustomEvent<string>).detail; if (TREES.some((t) => t.id === id)) { setTab('guided'); setTreeId(id); setSteps([]); setConclusion(null); setNodeId(TREES.find((t) => t.id === id)?.nodes[0].id ?? ''); } };
    const onMachine = (e: Event) => {
      const d = (e as CustomEvent<{ make?: string; model?: string; serial?: string; hours?: string; type?: string }>).detail ?? {};
      setMachine((m) => ({ ...m, make: d.make || m.make, model: d.model || m.model, serial: d.serial || m.serial, hours: d.hours || m.hours, type: (d.type && TYPE[d.type]) || m.type }));
    };
    window.addEventListener('plant-oracle:tree', onTree);
    window.addEventListener('plant-oracle:machine', onMachine);
    return () => { window.removeEventListener('plant-oracle:tree', onTree); window.removeEventListener('plant-oracle:machine', onMachine); };
  }, []);
  const download = () => { const url = URL.createObjectURL(new Blob([report], { type: 'text/plain' })); const a = document.createElement('a'); a.href = url; a.download = `plant-diagnosis-${(machine.model || machine.type).replace(/[^A-Za-z0-9-]+/g, '-')}.txt`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); };

  return (
    <section aria-labelledby="console-heading" className="rounded-xl border border-amber-400/30 bg-slate-900/60 p-4 md:p-6 text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="console-heading" className="text-2xl font-bold">Diagnostic console</h2>
        <p role="status" className="text-xs">
          <span className={`mr-1 inline-block h-2 w-2 rounded-full ${health.status === 'connected' ? 'bg-emerald-400' : health.status === 'offline' ? 'bg-red-400' : 'bg-amber-400'}`} aria-hidden="true" />
          {health.status === 'connected' ? `Diagnostic backend connected · ${health.engine} · ${health.totals?.measurementTests} tests, ${health.totals?.guidedTests} guided procedures, ${health.totals?.faultCodes?.toLocaleString('en')} fault codes, ${health.totals?.j1939Spns} J1939 SPNs`
            : health.status === 'offline' ? 'Backend unreachable: diagnosis runs in this browser with the same engine' : 'Connecting to the diagnostic backend…'}
        </p>
      </div>

      <fieldset className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-5">
        <legend className="mb-1 text-sm font-semibold">Machine</legend>
        <label className="text-xs">Type<select value={machine.type} onChange={(e) => setMachine({ ...machine, type: e.target.value })} className={`${input} mt-1 block w-full`}>{MACHINE_TYPES.map((t) => <option key={t}>{t}</option>)}</select></label>
        {(['make', 'model', 'serial', 'hours'] as const).map((k) => <label key={k} className="text-xs capitalize">{k === 'hours' ? 'Hour meter' : k}<input value={machine[k]} maxLength={k === 'hours' ? 12 : 80} onChange={(e) => setMachine({ ...machine, [k]: e.target.value })} className={`${input} mt-1 block w-full`} /></label>)}
      </fieldset>

      <div role="tablist" aria-label="Console sections" className="mt-5 flex flex-wrap gap-2">
        {([['measure', 'Measurements'], ['guided', 'Guided troubleshooting'], ['report', 'Diagnosis and report']] as const).map(([k, l]) => (
          <button key={k} role="tab" type="button" aria-selected={tab === k} onClick={() => setTab(k)} className={`${btn} ${tab === k ? 'bg-amber-400 text-slate-900 border-amber-400' : ''}`}>{l}</button>
        ))}
      </div>

      {tab === 'measure' && (
        <div role="tabpanel" aria-label="Measurements" className="mt-4 grid gap-4 lg:grid-cols-2">
          <div className="space-y-3">
            <CircuitDiagram active={testId} onPick={setTestId} />
            <label className="block text-sm">Test
              <select value={testId} onChange={(e) => setTestId(e.target.value)} className={`${input} mt-1 block w-full`}>
                {(['Hydraulic', 'Engine', 'Electrical'] as const).map((sys) => <optgroup key={sys} label={sys}>{TESTS.filter((t) => t.system === sys).map((t) => <option key={t.id} value={t.id}>{t.title}{results[t.id] ? ' ✓' : ''}</option>)}</optgroup>)}
              </select>
            </label>
          </div>
          <div className="space-y-3">
            <div className="rounded border border-slate-700 p-3 text-sm">
              <h3 className="font-semibold">{test.title}</h3>
              <p className="mt-1 text-slate-300"><strong>Working principle.</strong> {test.principle}</p>
              <p className="mt-1 text-slate-300"><strong>How to measure.</strong> {test.how}</p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {test.fields.map((fd) => (
                <label key={fd.key} className="text-xs">{fd.label}{fd.unit ? ` (${fd.unit})` : ''}{fd.required ? '' : ' (optional)'}
                  {fd.choices ? (
                    <select value={current[fd.key] ?? ''} onChange={(e) => setResults({ ...results, [testId]: { ...current, [fd.key]: e.target.value } })} className={`${input} mt-1 block w-full`}><option value="">choose…</option>{fd.choices.map((c) => <option key={c}>{c}</option>)}</select>
                  ) : (
                    <input inputMode={fd.unit ? 'decimal' : 'text'} placeholder={fd.hint ?? ''} value={current[fd.key] ?? ''} onChange={(e) => setResults({ ...results, [testId]: { ...current, [fd.key]: e.target.value } })} className={`${input} mt-1 block w-full`} />
                  )}
                </label>
              ))}
            </div>
            {preview && <ul aria-live="polite"><FindingCard f={preview} /></ul>}
            <div className="flex flex-wrap gap-2">
              {results[testId] && <button type="button" className={btn} onClick={() => { const { [testId]: _drop, ...rest } = results; void _drop; setResults(rest); }}>Clear this test</button>}
              <button type="button" className={`${btn} bg-amber-400 text-slate-900 border-amber-400`} disabled={busy || !Object.keys(results).length} onClick={() => { void run(); setTab('report'); }}>Run diagnosis ({Object.keys(results).length} test{Object.keys(results).length === 1 ? '' : 's'})</button>
            </div>
          </div>
        </div>
      )}

      {tab === 'guided' && (
        <div role="tabpanel" aria-label="Guided troubleshooting" className="mt-4 space-y-3">
          <label className="block text-sm">Symptom
            <select value={treeId} onChange={(e) => startTree(e.target.value)} className={`${input} mt-1 block w-full md:w-2/3`}>
              <option value="">choose the symptom…</option>{TREES.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
            </select>
          </label>
          {tree && <p className="text-sm text-slate-300">{tree.symptom}</p>}
          {tree && <p role="note" className="rounded border border-red-500/50 bg-red-500/10 p-2 text-xs text-red-100"><strong>Safety.</strong> {tree.safety}</p>}
          {steps.length > 0 && <ol className="ml-5 list-decimal text-xs text-slate-400">{steps.map((s, i) => <li key={i}>{tree?.nodes.find((n) => n.id === s.nodeId)?.ask} → {s.answer}</li>)}</ol>}
          {node && (
            <div className="rounded border border-slate-700 p-3">
              <h3 className="font-semibold">{node.ask}</h3>
              <p className="mt-1 text-sm text-slate-300">{node.how}</p>
              {node.testId && <button type="button" className={`${btn} mt-2`} onClick={() => { setTestId(node.testId!); setTab('measure'); }}>Open the test: {TESTS.find((t) => t.id === node.testId)?.title}</button>}
              {node.testId && results[node.testId] && (() => { const f = evaluate(node.testId!, results[node.testId!]); return <p className="mt-2 text-xs">Your recorded result: <strong>{STATUS_WORD[f.status]}</strong>, {f.result}</p>; })()}
              <div className="mt-3 flex flex-wrap gap-2">{node.options.map((o) => <button key={o.label} type="button" className={btn} onClick={() => answer(o.label, o.next, o.conclusion)}>{o.label}</button>)}</div>
            </div>
          )}
          {conclusion && (
            <div role="status" className="rounded border border-amber-400/60 bg-amber-400/10 p-3">
              <h3 className="font-semibold">{conclusion.finding}</h3>
              <ol className="ml-5 mt-1 list-decimal text-sm">{conclusion.causes.map((c) => <li key={c}>{c}</li>)}</ol>
              <p className="mt-1 text-sm">Action: {conclusion.action}</p>
              <button type="button" className={`${btn} mt-2`} onClick={() => startTree(treeId)}>Start this procedure again</button>
            </div>
          )}
        </div>
      )}

      {tab === 'report' && (
        <div role="tabpanel" aria-label="Diagnosis and report" className="mt-4 space-y-3">
          {busy && <p role="status" className="text-sm text-amber-300">Running the diagnosis…</p>}
          {!diag && !busy && <p className="text-sm text-slate-300">Record at least one test, then press Run diagnosis.</p>}
          {diag && (
            <>
              <p className="text-sm">Diagnosis {ranOn === 'server' ? 'by the diagnostic backend' : 'in this browser (backend unreachable; same engine)'} · {diag.engine}: <strong>{diag.summary.fault} fault</strong>, {diag.summary.watch} watch, {diag.summary.check} need a manual value, {diag.summary.normal} normal.</p>
              <ul className="space-y-2">{diag.findings.map((f) => <FindingCard key={f.testId} f={f} />)}</ul>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={btn} onClick={download}>Download report (.txt)</button>
                <a className={btn} href={`https://wa.me/?text=${encodeURIComponent(report.length > 3500 ? `${report.slice(0, 3500)}\n…(download the full report)` : report)}`} target="_blank" rel="noopener">Share on WhatsApp</a>
                {canShare && <button type="button" className={btn} onClick={() => { void navigator.share({ title: 'Plant diagnosis', text: report }).catch(() => undefined); }}>Share…</button>}
                <button type="button" className={btn} onClick={() => { void run(); }}>Run again</button>
              </div>
              <details><summary className="cursor-pointer text-sm">Report text</summary><pre className="mt-2 whitespace-pre-wrap break-words text-xs text-slate-300">{report}</pre></details>
            </>
          )}
        </div>
      )}
      <p className="mt-5 text-xs text-slate-400">Guidance for trained technicians, not a certificate of inspection. Limits marked “manual” are the values you enter from the machine&apos;s service manual; fixed limits are cited on each result. Readings stay in this browser and are sent only to this site&apos;s diagnostic backend when you run a diagnosis; nothing is stored there.</p>
    </section>
  );
}
