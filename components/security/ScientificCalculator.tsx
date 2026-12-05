'use client';

/**
 * Scientific calculator with material-estimate formulas (2026-12-05). Expressions are parsed and
 * evaluated by lib/security/expr.ts (tested, no eval). No data leaves the browser.
 */
import { useId, useRef, useState } from 'react';
import { evaluate, formatNumber, type AngleMode } from '@/lib/security/expr';

const card = 'rounded-2xl border border-cyan-500/20 bg-slate-950 p-4 sm:p-5';
const inp = 'mt-1 w-full min-w-0 rounded-md bg-black/60 border border-slate-600 px-2 py-1.5 text-white font-mono focus:border-cyan-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/50';
const keyBase = 'min-h-[2.5rem] rounded-lg border text-sm font-mono focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 active:scale-[0.97] transition-transform';

interface HistoryItem { expr: string; result: string; ok: boolean }

interface PresetVar { name: string; label: string; value: number; step?: number }
interface Preset { id: string; title: string; expr: string; unit: string; vars: PresetVar[]; note?: string; mode?: AngleMode }

/** Formulas for material estimates. Variable names are substituted with the entered numbers. */
export const PRESETS: Preset[] = [
  { id: 'perimeter', title: 'Rectangle perimeter', expr: '2*(L+W)', unit: 'm', vars: [{ name: 'L', label: 'Length L (m)', value: 40 }, { name: 'W', label: 'Width W (m)', value: 30 }] },
  { id: 'wire', title: 'Fence wire', expr: 'P*strands*1.1', unit: 'm', note: '10 % allowance for ties, joins and tensioning.', vars: [{ name: 'P', label: 'Perimeter P (m)', value: 140 }, { name: 'strands', label: 'Strands', value: 6 }] },
  { id: 'supports', title: 'Supports (brackets / posts)', expr: 'ceil(P/spacing)+1', unit: 'pcs', vars: [{ name: 'P', label: 'Length P (m)', value: 140 }, { name: 'spacing', label: 'Spacing (m)', value: 3, step: 0.5 }] },
  { id: 'signs', title: 'Warning signs', expr: 'ceil(P/10)', unit: 'pcs', note: 'At least one sign every 10 m.', vars: [{ name: 'P', label: 'Fence length P (m)', value: 140 }] },
  { id: 'diagonal', title: 'Diagonal of a rectangle', expr: 'sqrt(L^2+W^2)', unit: 'm', vars: [{ name: 'L', label: 'Length L (m)', value: 40 }, { name: 'W', label: 'Width W (m)', value: 30 }] },
  { id: 'circle', title: 'Circular plot perimeter', expr: '2*pi*r', unit: 'm', vars: [{ name: 'r', label: 'Radius r (m)', value: 20 }] },
  { id: 'cosine', title: 'Triangle side (cosine rule)', expr: 'sqrt(a^2+b^2-2*a*b*cos(C))', unit: 'm', mode: 'deg', note: 'Angle C in degrees, between sides a and b.', vars: [{ name: 'a', label: 'Side a (m)', value: 30 }, { name: 'b', label: 'Side b (m)', value: 40 }, { name: 'C', label: 'Angle C (°)', value: 90 }] },
  { id: 'storage', title: 'CCTV storage', expr: 'cams*Mbps/8*3600*hours*days/1e6', unit: 'TB', note: 'Decimal TB, before spare capacity.', vars: [{ name: 'cams', label: 'Cameras', value: 8 }, { name: 'Mbps', label: 'Bitrate per camera (Mbps)', value: 4, step: 0.5 }, { name: 'hours', label: 'Hours per day', value: 24 }, { name: 'days', label: 'Days kept', value: 30 }] },
  { id: 'battery', title: 'Battery capacity', expr: 'W*h/(V*DoD*0.85)', unit: 'Ah', note: 'DoD about 0.8 for lithium, 0.5 for lead-acid; 85 % conversion efficiency.', vars: [{ name: 'W', label: 'Load W (watts)', value: 120 }, { name: 'h', label: 'Hours h', value: 8 }, { name: 'V', label: 'Battery voltage V', value: 24 }, { name: 'DoD', label: 'Usable depth of discharge', value: 0.8, step: 0.05 }] },
  { id: 'solar', title: 'Solar array size', expr: 'Wh/(psh*0.75)', unit: 'W', note: '75 % derating for heat, dust and wiring; peak sun hours from the site survey.', vars: [{ name: 'Wh', label: 'Daily energy (Wh)', value: 2880 }, { name: 'psh', label: 'Peak sun hours', value: 5, step: 0.1 }] },
  { id: 'vdrop', title: 'Cable voltage drop (copper)', expr: '2*L*I*0.0172/A', unit: 'V', note: 'ρ = 0.0172 Ω·mm²/m for copper; L is the one-way length.', vars: [{ name: 'L', label: 'One-way length L (m)', value: 30 }, { name: 'I', label: 'Current I (A)', value: 10, step: 0.5 }, { name: 'A', label: 'Conductor size A (mm²)', value: 2.5, step: 0.5 }] },
];

/** Replace preset variable names with their numbers, e.g. 2*(L+W) → 2*(40+30). */
export function fillPreset(expr: string, values: Record<string, number>): string {
  return expr.replace(/[A-Za-z_][A-Za-z0-9_]*/g, (name) => {
    if (!(name in values)) return name;
    const v = values[name];
    const s = formatNumber(Number.isFinite(v) ? v : 0);
    return v < 0 || s.includes('e') ? `(${s})` : s;
  });
}

const KEYS: Array<{ label: string; insert?: string; action?: string; aria?: string; kind?: 'fn' | 'op' | 'num' | 'ctl' }> = [
  { label: 'sin', insert: 'sin(', kind: 'fn' }, { label: 'cos', insert: 'cos(', kind: 'fn' }, { label: 'tan', insert: 'tan(', kind: 'fn' }, { label: '√', insert: 'sqrt(', aria: 'square root', kind: 'fn' }, { label: '∛', insert: 'cbrt(', aria: 'cube root', kind: 'fn' },
  { label: 'asin', insert: 'asin(', kind: 'fn' }, { label: 'acos', insert: 'acos(', kind: 'fn' }, { label: 'atan', insert: 'atan(', kind: 'fn' }, { label: 'log', insert: 'log(', kind: 'fn' }, { label: 'ln', insert: 'ln(', kind: 'fn' },
  { label: 'xʸ', insert: '^', aria: 'power', kind: 'op' }, { label: 'x²', insert: '^2', aria: 'squared', kind: 'op' }, { label: 'n!', insert: '!', aria: 'factorial', kind: 'op' }, { label: '%', insert: '%', aria: 'percent', kind: 'op' }, { label: 'exp', insert: 'exp(', kind: 'fn' },
  { label: 'π', insert: 'π', aria: 'pi', kind: 'fn' }, { label: 'e', insert: 'e', aria: 'e constant', kind: 'fn' }, { label: '(', insert: '(', kind: 'op' }, { label: ')', insert: ')', kind: 'op' }, { label: ',', insert: ',', aria: 'comma', kind: 'op' },
  { label: 'abs', insert: 'abs(', kind: 'fn' }, { label: 'round', insert: 'round(', kind: 'fn' }, { label: 'min', insert: 'min(', kind: 'fn' }, { label: 'max', insert: 'max(', kind: 'fn' }, { label: 'ans', insert: 'ans', aria: 'previous answer', kind: 'fn' },
  { label: '7', insert: '7', kind: 'num' }, { label: '8', insert: '8', kind: 'num' }, { label: '9', insert: '9', kind: 'num' }, { label: '÷', insert: '÷', aria: 'divide', kind: 'op' }, { label: '⌫', action: 'back', aria: 'delete last character', kind: 'ctl' },
  { label: '4', insert: '4', kind: 'num' }, { label: '5', insert: '5', kind: 'num' }, { label: '6', insert: '6', kind: 'num' }, { label: '×', insert: '×', aria: 'multiply', kind: 'op' }, { label: 'AC', action: 'clear', aria: 'all clear', kind: 'ctl' },
  { label: '1', insert: '1', kind: 'num' }, { label: '2', insert: '2', kind: 'num' }, { label: '3', insert: '3', kind: 'num' }, { label: '−', insert: '-', aria: 'minus', kind: 'op' }, { label: 'floor', insert: 'floor(', kind: 'fn' },
  { label: '0', insert: '0', kind: 'num' }, { label: '.', insert: '.', aria: 'decimal point', kind: 'num' }, { label: 'ceil', insert: 'ceil(', kind: 'fn' }, { label: '+', insert: '+', aria: 'plus', kind: 'op' }, { label: '=', action: 'eval', aria: 'equals', kind: 'ctl' },
];

function keyClass(kind?: string, label?: string) {
  if (label === '=') return `${keyBase} border-cyan-400 bg-cyan-400 text-slate-950 font-bold`;
  if (label === 'AC') return `${keyBase} border-red-500/60 bg-red-500/15 text-red-200`;
  if (kind === 'num') return `${keyBase} border-slate-700 bg-slate-800 text-white`;
  if (kind === 'op') return `${keyBase} border-cyan-500/30 bg-slate-900 text-cyan-200`;
  if (kind === 'ctl') return `${keyBase} border-slate-600 bg-slate-900 text-slate-200`;
  return `${keyBase} border-slate-700 bg-black/50 text-slate-300`;
}

function PresetPanel({ onRun }: { onRun: (expr: string, mode?: AngleMode) => { ok: boolean; text: string } }) {
  const [id, setId] = useState(PRESETS[0].id);
  const [values, setValues] = useState<Record<string, Record<string, number>>>(() => Object.fromEntries(PRESETS.map((p) => [p.id, Object.fromEntries(p.vars.map((v) => [v.name, v.value]))])));
  const [last, setLast] = useState<{ expr: string; text: string; ok: boolean; unit: string } | null>(null);
  const selId = useId();
  const baseId = useId();
  const p = PRESETS.find((x) => x.id === id) ?? PRESETS[0];
  const vals = values[p.id];
  const run = () => {
    const expr = fillPreset(p.expr, vals);
    const r = onRun(expr, p.mode);
    setLast({ expr, text: r.text, ok: r.ok, unit: p.unit });
  };
  return (
    <div className={`${card} min-w-0`}>
      <h3 className="text-sm font-semibold text-cyan-300">Material-estimate formulas</h3>
      <label htmlFor={selId} className="mt-3 block text-sm text-slate-300">Formula</label>
      <select id={selId} className={inp} value={id} onChange={(e) => { setId(e.target.value); setLast(null); }}>
        {PRESETS.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}
      </select>
      <p className="mt-2 break-words font-mono text-sm text-amber-200">{p.expr}</p>
      <form className="mt-2 grid grid-cols-2 gap-3" onSubmit={(e) => { e.preventDefault(); run(); }}>
        {p.vars.map((v) => {
          const fid = `${baseId}-${p.id}-${v.name}`;
          return (
            <div key={v.name} className="min-w-0">
              <label htmlFor={fid} className="block text-xs text-slate-300">{v.label}</label>
              <input id={fid} type="number" inputMode="decimal" step={v.step ?? 1} className={inp} value={Number.isFinite(vals[v.name]) ? vals[v.name] : ''}
                onChange={(e) => { const n = Number(e.target.value); setValues((prev) => ({ ...prev, [p.id]: { ...prev[p.id], [v.name]: Number.isFinite(n) ? n : 0 } })); }} />
            </div>
          );
        })}
        <button type="submit" className="col-span-2 rounded-lg border border-cyan-400/60 bg-cyan-400/10 px-3 py-2 text-sm text-cyan-100 hover:bg-cyan-400/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400">Calculate</button>
      </form>
      {p.note ? <p className="mt-2 text-xs text-slate-400">{p.note}</p> : null}
      {last ? (
        <div className="mt-3 rounded-lg border border-slate-800 bg-black/40 p-3" aria-live="polite">
          <p className="text-xs text-slate-400">Expression evaluated</p>
          <p className="break-all font-mono text-sm text-slate-200">{last.expr}</p>
          <p className={`mt-1 font-mono text-lg ${last.ok ? 'text-cyan-300' : 'text-red-300'}`}>{last.ok ? `= ${last.text} ${last.unit}` : last.text}</p>
        </div>
      ) : null}
      <p className="mt-3 text-xs text-slate-400">Estimates for planning; quantities are confirmed by a site survey.</p>
    </div>
  );
}

export default function ScientificCalculator() {
  const [expr, setExpr] = useState('');
  const [display, setDisplay] = useState('0');
  const [error, setError] = useState('');
  const [mode, setMode] = useState<AngleMode>('deg');
  const [ans, setAns] = useState<number | undefined>(undefined);
  const [memory, setMemory] = useState(0);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const vars = useRef(new Map<string, number>());
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();

  const run = (src: string, m: AngleMode = mode): { ok: boolean; text: string; value?: number } => {
    const r = evaluate(src, { mode: m, ans, vars: vars.current });
    if (r.ok) {
      setAns(r.value);
      setDisplay(r.display);
      setError('');
      setHistory((h) => [{ expr: src.trim(), result: r.assigned ? `${r.assigned} = ${r.display}` : r.display, ok: true }, ...h].slice(0, 30));
      return { ok: true, text: r.display, value: r.value };
    }
    setError(r.error);
    setHistory((h) => [{ expr: src.trim(), result: r.error, ok: false }, ...h].slice(0, 30));
    return { ok: false, text: r.error };
  };

  const insert = (text: string) => {
    const el = inputRef.current;
    const start = el?.selectionStart ?? expr.length;
    const end = el?.selectionEnd ?? expr.length;
    const next = expr.slice(0, start) + text + expr.slice(end);
    setExpr(next);
    requestAnimationFrame(() => { if (el) { el.focus(); el.setSelectionRange(start + text.length, start + text.length); } });
  };

  const currentValue = (): number | null => {
    if (!expr.trim()) return ans ?? null;
    const r = evaluate(expr, { mode, ans, vars: new Map(vars.current) });
    return r.ok ? r.value : null;
  };

  const press = (k: (typeof KEYS)[number]) => {
    if (k.insert) return insert(k.insert);
    if (k.action === 'clear') { setExpr(''); setDisplay('0'); setError(''); return; }
    if (k.action === 'back') { setExpr((s) => s.slice(0, -1)); return; }
    if (k.action === 'eval' && expr.trim()) { run(expr); }
  };

  const memKeys: Array<{ label: string; aria: string; act: () => void }> = [
    { label: 'MC', aria: 'memory clear', act: () => setMemory(0) },
    { label: 'MR', aria: 'memory recall', act: () => insert(memory < 0 ? `(${formatNumber(memory)})` : formatNumber(memory)) },
    { label: 'M+', aria: 'add to memory', act: () => { const v = currentValue(); if (v != null) setMemory((m) => Number((m + v).toPrecision(12))); } },
    { label: 'M−', aria: 'subtract from memory', act: () => { const v = currentValue(); if (v != null) setMemory((m) => Number((m - v).toPrecision(12))); } },
  ];

  return (
    <div data-testid="scientific-calculator" className="grid gap-5 text-slate-100 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
      <div className={`${card} min-w-0`}>
        <div className="rounded-xl border border-cyan-500/20 bg-black p-3">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>{mode === 'deg' ? 'DEG' : 'RAD'}{memory !== 0 ? ' · M' : ''}</span>
            <span>{ans != null ? `ans = ${formatNumber(ans)}` : ''}</span>
          </div>
          <label htmlFor={inputId} className="sr-only">Expression</label>
          <input
            id={inputId}
            ref={inputRef}
            value={expr}
            onChange={(e) => setExpr(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') { e.preventDefault(); if (expr.trim()) run(expr); }
              else if (e.key === 'Escape') { e.preventDefault(); setExpr(''); setError(''); }
            }}
            placeholder="e.g. 2*(40+30) or L = 40"
            autoComplete="off"
            spellCheck={false}
            className="mt-1 w-full min-w-0 bg-transparent font-mono text-lg text-white placeholder:text-slate-600 focus:outline-none"
          />
          <output htmlFor={inputId} aria-live="polite" className={`block break-all text-right font-mono text-2xl ${error ? 'text-red-300 text-base' : 'text-cyan-300'}`}>
            {error || display}
          </output>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" aria-pressed={mode === 'rad'} onClick={() => setMode((m) => (m === 'deg' ? 'rad' : 'deg'))}
            className={`${keyBase} px-3 border-amber-500/50 bg-amber-500/10 text-amber-200`}>
            {mode === 'deg' ? 'DEG → RAD' : 'RAD → DEG'}
          </button>
          {memKeys.map((m) => (
            <button key={m.label} type="button" aria-label={m.aria} onClick={m.act} className={`${keyBase} px-3 border-slate-700 bg-slate-900 text-slate-200`}>{m.label}</button>
          ))}
        </div>

        <div className="mt-3 grid grid-cols-5 gap-1.5 sm:gap-2" role="group" aria-label="Calculator keypad">
          {KEYS.map((k, i) => (
            <button key={`${k.label}-${i}`} type="button" aria-label={k.aria ?? k.label} onClick={() => press(k)} className={keyClass(k.kind, k.label)}>{k.label}</button>
          ))}
        </div>

        <p className="mt-3 text-xs text-slate-400">
          Type with the keyboard: Enter to calculate, Esc to clear. Functions: sin cos tan asin acos atan sqrt cbrt log ln exp abs round floor ceil min max;
          constants pi, e; <span className="font-mono">ans</span>; store values with <span className="font-mono">name = value</span>. Results to 10 significant figures.
        </p>

        <h3 className="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-400">History</h3>
        {history.length ? (
          <ol className="mt-1 max-h-56 space-y-1 overflow-y-auto text-sm">
            {history.map((h, i) => (
              <li key={i} className="flex flex-wrap justify-between gap-x-3 border-b border-slate-800 py-1">
                <button type="button" className="min-w-0 break-all text-left font-mono text-slate-300 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400" onClick={() => setExpr(h.expr)} aria-label={`Reuse ${h.expr}`}>{h.expr}</button>
                <span className={`font-mono ${h.ok ? 'text-cyan-300' : 'text-red-300'}`}>{h.ok ? `= ${h.result}` : h.result}</span>
              </li>
            ))}
          </ol>
        ) : <p className="mt-1 text-xs text-slate-500">No calculations yet.</p>}
      </div>

      <PresetPanel onRun={(e, m) => { setExpr(e); return run(e, m ?? mode); }} />
    </div>
  );
}
