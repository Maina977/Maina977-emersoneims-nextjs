'use client';

/**
 * The smart reserve tank, shown working (owner brief 2026-12-19): reserve tank, duty and standby pumps, a flow meter
 * at each end, safety valve, base tank, PLC panel, siren and strobe. The visitor presses a situation and sees what
 * the PLC does. Set points match the diesel automation drawing on /solutions/diesel-automation.
 */
import { useState } from 'react';
import { TANK_CASES, type TankCase } from '@/lib/generators/desk/choices';

const CSS = `.st-flow{stroke-dasharray:12 10;animation:st-f .7s linear infinite}@keyframes st-f{to{stroke-dashoffset:-22}}.st-strobe{animation:st-s .7s steps(2,start) infinite}@keyframes st-s{to{opacity:.15}}.st-spin{animation:st-r 1s linear infinite;transform-box:fill-box;transform-origin:center}@keyframes st-r{to{transform:rotate(360deg)}}.st-lvl{transition:y .8s,height .8s}@media (prefers-reduced-motion:reduce){.st-flow,.st-strobe,.st-spin{animation:none}}`;

export default function SmartTank() {
  const [k, setK] = useState<TankCase>('refill');
  const s = TANK_CASES[k];
  const txt = (x: number, y: number, t: string, fill = '#e2e8f0', size = 14, anchor: 'start' | 'middle' | 'end' = 'middle', bold = false) => (
    <text x={x} y={y} fill={fill} fontSize={size} textAnchor={anchor} fontWeight={bold ? 700 : 400}>{t}</text>
  );
  const tank = (x: number, y: number, w: number, h: number, level: number, name: string) => {
    const lh = ((h - 8) * level) / 100;
    return (
      <g>
        <rect x={x} y={y} width={w} height={h} rx="8" fill="#0f172a" stroke="#94a3b8" strokeWidth="4" />
        <rect className="st-lvl" x={x + 4} y={y + h - 4 - lh} width={w - 8} height={lh} fill="#d97706" />
        {/* level probe */}
        <line x1={x + w - 24} y1={y - 12} x2={x + w - 24} y2={y + h - 12} stroke="#e2e8f0" strokeWidth="3" />
        <rect x={x + w - 34} y={y - 24} width="20" height="14" rx="2" fill="#22d3ee" />
        {txt(x + (w - 30) / 2, y + h / 2 - 4, name, '#fff', 15, 'middle', true)}
        {txt(x + (w - 30) / 2, y + h / 2 + 18, `${level}%`, '#fff', 18, 'middle', true)}
      </g>
    );
  };
  const pump = (y: number, st: 'on' | 'off' | 'fault', n: 1 | 2) => {
    const c = st === 'on' ? '#22c55e' : st === 'fault' ? '#ef4444' : '#64748b';
    return (
      <g>
        <path d={`M232 250 H262 V${y} H352 V250 H372`} fill="none" stroke="#475569" strokeWidth="8" strokeLinejoin="round" />
        {st === 'on' && <path className="st-flow" d={`M232 250 H262 V${y} H352 V250 H372`} fill="none" stroke="#fbbf24" strokeWidth="4" />}
        <circle cx="307" cy={y} r="22" fill="#0f172a" stroke={c} strokeWidth="5" />
        <g className={st === 'on' ? 'st-spin' : undefined}><path d={`M307 ${y - 13} L318 ${y + 8} L296 ${y + 8} Z`} fill={c} /></g>
        {txt(307, y + (n === 1 ? -30 : 40), `Pump ${n}, ${n === 1 ? 'duty' : 'standby'}`, '#cbd5e1', 13)}
      </g>
    );
  };
  const flowing = s.flowOut > 0;
  const meter = (x: number, v: number, n: number) => (
    <g>
      <circle cx={x} cy="250" r="24" fill="#f8fafc" stroke="#22d3ee" strokeWidth="4" />
      {txt(x, 250, String(v), '#0f172a', 16, 'middle', true)}{txt(x, 264, 'L/min', '#334155', 10)}
      {txt(x, 296, `Flow meter ${n}`, '#67e8f9', 13)}
    </g>
  );
  return (
    <div className="rounded-2xl border border-white/10 bg-[#0b1220] p-3 md:p-5">
      <style>{CSS}</style>
      <p className="mb-3 text-white/80">Press a situation and watch what the controller does.</p>
      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Situation">
        {(Object.keys(TANK_CASES) as TankCase[]).map((c) => (
          <button key={c} type="button" aria-pressed={k === c} onClick={() => setK(c)}
            className={`rounded-lg border px-3 py-2 text-sm font-semibold ${k === c ? 'border-amber-400 bg-amber-500 text-black' : 'border-white/20 text-white hover:border-amber-400'}`}>{TANK_CASES[c].name}</button>
        ))}
      </div>
      <p className="mb-2 text-xs text-white/60 sm:hidden">Swipe the drawing sideways to see all of it.</p>
      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Smart tank drawing">
        <svg viewBox="0 0 900 440" className="h-auto w-full min-w-[640px]" role="img" aria-labelledby="smart-tank-t">
          <title id="smart-tank-t">{`Smart reserve tank: ${s.name}. ${s.does.join(' ')}`}</title>
          {/* sensing wires to PLC */}
          <g fill="none" stroke="#22d3ee" strokeWidth="2" strokeDasharray="4 5">
            <path d="M198 152 V52 H360" /><path d="M396 226 V110" /><path d="M600 226 V136 H515 V110" /><path d="M854 183 H884 V97 H540" /><path d="M500 226 V110" />
          </g>
          {tank(22, 176, 210, 190, s.reserveLevel, 'Reserve tank')}
          {pump(206, s.pump1, 1)}
          {pump(300, s.pump2, 2)}
          <path d="M372 250 H690" stroke="#475569" strokeWidth="8" fill="none" />
          {flowing && <path className="st-flow" d={`M372 250 H${k === 'leak' ? 550 : 690}`} stroke="#fbbf24" strokeWidth="4" fill="none" />}
          {meter(396, s.flowOut, 1)}
          {/* valve */}
          <path d="M484 236 L516 264 V236 L484 264 Z" fill={s.valveOpen ? '#22c55e' : '#ef4444'} stroke="#e2e8f0" />
          <rect x="490" y="214" width="20" height="14" fill="#94a3b8" />
          {txt(492, 296, s.valveOpen ? 'Valve open' : 'Valve shut', s.valveOpen ? '#86efac' : '#fca5a5', 13)}
          {meter(600, s.flowIn, 2)}
          {k === 'leak' && <g><path d="M550 258 q-9 16 0 24 q9 -8 0 -24 M550 286 q-7 13 0 19 q7 -6 0 -19" fill="#fbbf24" /><rect x="520" y="318" width="62" height="14" rx="3" fill="#f59e0b" opacity="0.85" />{txt(551, 352, 'Leak', '#fca5a5', 14, 'middle', true)}</g>}
          {/* base tank and generator */}
          {tank(690, 200, 178, 110, s.baseLevel, 'Base tank')}
          <rect x="690" y="106" width="178" height="66" rx="6" fill="#b45309" stroke="#fbbf24" strokeWidth="2" />
          {txt(779, 136, 'Generator', '#fff', 15, 'middle', true)}{txt(779, 156, 'running', '#bbf7d0', 13)}
          <path d="M740 172 V200" stroke="#fbbf24" strokeWidth="5" />
          {/* PLC */}
          <rect x="360" y="14" width="180" height="96" rx="6" fill="#334155" stroke="#94a3b8" strokeWidth="2" />
          <rect x="370" y="36" width="160" height="32" rx="3" fill={s.alarm ? '#450a0a' : '#052e16'} />
          {txt(450, 30, 'PLC CONTROL PANEL', '#e2e8f0', 12, 'middle', true)}
          {txt(450, 57, s.message, s.alarm ? '#fca5a5' : '#86efac', 13, 'middle', true)}
          {[['Power', '#22c55e'], ['Transfer', s.pump1 === 'on' || s.pump2 === 'on' ? '#22c55e' : '#475569'], ['Alarm', s.alarm ? '#ef4444' : '#475569']].map(([n, c], i) => <g key={n}><circle cx={386 + i * 56} cy="82" r="6" fill={c} />{txt(386 + i * 56, 102, n, '#cbd5e1', 11)}</g>)}
          {/* siren and strobe */}
          <path d="M540 44 H590 M624 55 H650 V48 H664" stroke="#f87171" strokeWidth="3" fill="none" />
          <rect x="590" y="50" width="34" height="10" fill="#475569" />
          <path d="M594 50 V32 a13 13 0 0 1 26 0 V50 Z" className={s.alarm ? 'st-strobe' : undefined} fill={s.alarm ? '#ef4444' : '#7f1d1d'} />
          {s.alarm && <g className="st-strobe" stroke="#fca5a5" strokeWidth="4" strokeLinecap="round"><path d="M582 22 L572 14 M607 10 V0 M632 22 L642 14" /></g>}
          {txt(607, 78, 'Strobe', '#fca5a5', 13)}
          <path d="M664 42 h12 l18 -12 v36 l-18 -12 h-12 z" fill={s.alarm ? '#f59e0b' : '#57534e'} />
          {s.alarm && <path className="st-strobe" d="M702 36 q8 12 0 24 M712 30 q12 18 0 36" stroke="#fbbf24" strokeWidth="3" fill="none" />}
          {txt(682, 84, 'Siren', '#fcd34d', 13)}
          <rect x="22" y="392" width="214" height="30" rx="4" fill="#1e293b" stroke="#64748b" />
          <circle cx="40" cy="407" r="7" fill="#22d3ee" />{txt(54, 412, 'Leak sensor in the bund', '#cbd5e1', 13, 'start')}
        </svg>
      </div>
      <div className="mt-3 rounded-xl bg-black/40 p-4" aria-live="polite">
        <p className={`font-bold ${s.alarm ? 'text-red-300' : 'text-emerald-300'}`}>{s.name}{s.alarm ? ': siren and strobe on' : ': no alarm'}</p>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-white/80">{s.does.map((d) => <li key={d}>{d}</li>)}</ol>
      </div>
    </div>
  );
}
