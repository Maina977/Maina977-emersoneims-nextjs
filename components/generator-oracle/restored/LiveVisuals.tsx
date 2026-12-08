'use client';

/**
 * On-screen visuals for the live readers and the simulator (Generator Oracle, 2026-12-08): engine-and-alternator
 * system diagram with each part's reading (parts named by a fault code or alarm turn red), a trend line and a
 * cylinder bar chart. Every visual also has a text equivalent for screen readers.
 */
import { SCENARIOS, type Scenario } from '@/lib/generator-oracle/live/simulator';
import { PART_NAMES, type PartId } from '@/lib/generator-oracle/live/parts';

export function SimBanner({ scenario }: { scenario: Scenario }) {
  return (
    <p role="status" className="rounded-lg border-2 border-fuchsia-400 bg-fuchsia-950/60 p-3 text-center font-bold tracking-wide text-fuchsia-100" data-testid="sim-banner">
      SIMULATED: training data, not a real generator. Scenario: {SCENARIOS[scenario]}
    </p>
  );
}

export function SimControls({ running, disabled, scenario, setScenario, onStart, onStop }: {
  running: boolean; disabled?: boolean; scenario: Scenario; setScenario: (s: Scenario) => void; onStart: () => void; onStop: () => void;
}) {
  return (
    <div className="flex flex-wrap items-end gap-3 rounded-lg border border-fuchsia-500/50 bg-slate-900/60 p-3 text-sm">
      <label>Simulator scenario
        <select value={scenario} onChange={(e) => setScenario(e.target.value as Scenario)} className="block mt-1 rounded-lg bg-slate-900 border border-slate-600 px-3 py-2">
          {(Object.keys(SCENARIOS) as Scenario[]).map((s) => <option key={s} value={s}>{SCENARIOS[s]}</option>)}
        </select>
      </label>
      {!running
        ? <button type="button" disabled={disabled} onClick={onStart} className="rounded-lg bg-fuchsia-500 px-5 py-2 font-semibold text-slate-950 hover:bg-fuchsia-400 disabled:opacity-50">Run simulator</button>
        : <button type="button" onClick={onStop} className="rounded-lg bg-slate-700 px-5 py-2 font-semibold hover:bg-slate-600">Stop simulator</button>}
      <span className="text-xs text-slate-400">No cable needed. Simulated data goes through the same decoding and diagnosis as a real connection. Changing the scenario restarts it.</span>
    </div>
  );
}

/* Diagram layout (viewBox 760 x 330). Lines show the flow between parts. */
const BOX: Record<PartId, [number, number, number, number]> = {
  fuel: [10, 20, 150, 58], injection: [190, 20, 170, 58], governor: [390, 20, 150, 58],
  air: [10, 120, 150, 58], turbo: [190, 120, 170, 58], exhaust: [10, 220, 150, 58],
  cooling: [390, 120, 150, 58], lube: [390, 220, 150, 58], mpu: [190, 220, 170, 58],
  battery: [580, 20, 170, 58], alternator: [580, 120, 170, 58], avr: [580, 220, 170, 58],
};
const LINKS: [PartId, PartId][] = [
  ['fuel', 'injection'], ['governor', 'injection'], ['air', 'turbo'], ['turbo', 'exhaust'], ['mpu', 'governor'],
  ['cooling', 'alternator'], ['avr', 'alternator'], ['injection', 'turbo'], ['lube', 'mpu'],
];
/** Box titles short enough to fit their box; the full names are in PART_NAMES (list and screen-reader text). */
const SHORT: Record<PartId, string> = {
  fuel: 'Fuel supply', injection: 'Injection / rail', governor: 'Governor', air: 'Air filter / intake', turbo: 'Turbocharger',
  exhaust: 'Exhaust', cooling: 'Cooling', lube: 'Lubrication', mpu: 'Speed sensor (MPU)', battery: 'Battery / charging',
  alternator: 'Alternator', avr: 'AVR / excitation',
};
const centre = (p: PartId) => { const [x, y, w, h] = BOX[p]; return [x + w / 2, y + h / 2]; };

export function SystemDiagram({ readings, faulted, title }: { readings: Partial<Record<PartId, string>>; faulted: Partial<Record<PartId, string[]>>; title: string }) {
  const parts = Object.keys(BOX) as PartId[];
  const bad = parts.filter((p) => faulted[p]?.length);
  return (
    <figure className="rounded-lg bg-slate-900/60 p-3" data-testid="system-diagram">
      <figcaption className="text-sm font-semibold text-sky-200 mb-2">{title}</figcaption>
      <svg viewBox="0 0 760 290" className="w-full h-auto" role="img" aria-label={`System diagram. ${bad.length ? `Parts flagged: ${bad.map((p) => PART_NAMES[p]).join(', ')}.` : 'No part flagged.'}`}>
        {LINKS.map(([a, b]) => { const [x1, y1] = centre(a), [x2, y2] = centre(b); return <line key={`${a}-${b}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#475569" strokeWidth={2} />; })}
        {parts.map((p) => {
          const [x, y, w, h] = BOX[p], f = !!faulted[p]?.length;
          return (
            <g key={p} data-part={p} data-faulted={f ? 'yes' : 'no'}>
              <rect x={x} y={y} width={w} height={h} rx={8} fill={f ? '#7f1d1d' : '#0f172a'} stroke={f ? '#f87171' : '#64748b'} strokeWidth={f ? 3 : 1.5} />
              <text x={x + 8} y={y + 20} fill="#cbd5e1" fontSize={12} fontWeight={600}>{SHORT[p]}</text>
              <text x={x + 8} y={y + 42} fill={f ? '#fecaca' : '#f8fafc'} fontSize={13}>{readings[p] ?? 'no reading'}</text>
            </g>
          );
        })}
      </svg>
      {bad.length > 0
        ? <ul className="mt-2 list-disc pl-6 text-sm text-red-200">{bad.map((p) => <li key={p}><strong>{PART_NAMES[p]}:</strong> {faulted[p]!.join('; ')}</li>)}</ul>
        : <p className="mt-2 text-xs text-slate-400">No fault code or alarm points to a part.</p>}
    </figure>
  );
}

export function Trend({ values, label, unit, rated }: { values: number[]; label: string; unit: string; rated?: number }) {
  const W = 360, H = 90;
  if (values.length < 2) return <p className="text-xs text-slate-400">{label}: trend appears after a few readings.</p>;
  const all = rated != null ? [...values, rated] : values;
  let lo = Math.min(...all), hi = Math.max(...all);
  if (hi - lo < 1e-9) { lo -= 1; hi += 1; }
  const pad = (hi - lo) * 0.1; lo -= pad; hi += pad;
  const y = (v: number) => H - ((v - lo) / (hi - lo)) * H;
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * W},${y(v).toFixed(1)}`).join(' ');
  const last = values[values.length - 1];
  return (
    <figure className="rounded-lg bg-slate-900/60 p-2" data-testid="trend">
      <figcaption className="text-xs text-slate-300">{label}: now {last} {unit}, range {Math.min(...values)} to {Math.max(...values)} {unit} over the last {values.length} readings</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-24" role="img" aria-label={`${label} trend, ${values.length} readings, ${Math.min(...values)} to ${Math.max(...values)} ${unit}`}>
        {rated != null && <line x1={0} x2={W} y1={y(rated)} y2={y(rated)} stroke="#64748b" strokeDasharray="4 4" />}
        <polyline points={pts} fill="none" stroke="#38bdf8" strokeWidth={2} />
      </svg>
    </figure>
  );
}

export function CylinderBars({ values: raw, unit, min, max, label }: { values: (number | null)[]; unit: string; min?: number | null; max?: number | null; label: string }) {
  const values = raw.map((v) => (v != null && Number.isFinite(v) ? v : null));
  const nums = values.filter((v): v is number => v != null);
  if (!nums.length) return null;
  const top = Math.max(...nums, max ?? 0, min ?? 0) * 1.1, W = 40 * values.length + 20, H = 140;
  const y = (v: number) => H - 20 - (v / top) * (H - 30);
  return (
    <figure className="rounded-lg bg-slate-900/60 p-2" data-testid="cylinder-bars">
      <figcaption className="text-xs text-slate-300">{label} ({unit}){min != null ? `; dashed line = your minimum ${min}` : ''}{max != null ? `; dotted line = your maximum ${max}` : ''}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-xl h-40" role="img" aria-label={`${label}: ${values.map((v, i) => `${i + 1}: ${v ?? 'not entered'}`).join(', ')} ${unit}`}>
        {values.map((v, i) => {
          if (v == null) return <text key={i} x={14 + i * 40} y={H - 4} fontSize={11} fill="#64748b">{i + 1}</text>;
          const out = (min != null && v < min) || (max != null && v > max);
          return (
            <g key={i}>
              <rect x={12 + i * 40} y={y(v)} width={28} height={H - 20 - y(v)} fill={out ? '#ef4444' : '#22c55e'} rx={3} />
              <text x={14 + i * 40} y={y(v) - 3} fontSize={10} fill="#e2e8f0">{v}</text>
              <text x={20 + i * 40} y={H - 4} fontSize={11} fill="#94a3b8">{i + 1}</text>
            </g>
          );
        })}
        {min != null && <line x1={0} x2={W} y1={y(min)} y2={y(min)} stroke="#fbbf24" strokeDasharray="5 4" />}
        {max != null && <line x1={0} x2={W} y1={y(max)} y2={y(max)} stroke="#fbbf24" strokeDasharray="2 3" />}
      </svg>
    </figure>
  );
}
