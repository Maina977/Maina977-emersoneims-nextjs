'use client';

/**
 * Synchronising, shown moving (owner brief 2026-12-19): two sets, a synchroscope, both voltage waves, the breaker
 * closing and the load being shared; then a planner comparing one set, two in sync and N+1 at the customer's load.
 * The animation runs only while it is on screen, can be paused, and starts paused for reduced motion.
 */
import { useEffect, useId, useRef, useState } from 'react';
import { SYNC_CYCLE_S, SYNC_STAGES, syncOptions, syncState } from '@/lib/generators/desk/choices';
import { DESK_SIZES } from '@/lib/generators/desk/setData';

const wave = (x0: number, w: number, mid: number, amp: number, cycles: number, shiftDeg: number) => {
  const pts: string[] = [];
  for (let i = 0; i <= 80; i++) {
    const a = (i / 80) * cycles * 2 * Math.PI + (shiftDeg * Math.PI) / 180;
    pts.push(`${(x0 + (i / 80) * w).toFixed(1)},${(mid - amp * Math.sin(a)).toFixed(1)}`);
  }
  return `M${pts.join(' L')}`;
};

export function SyncAnimation() {
  const [t, setT] = useState(0);
  const [play, setPlay] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const visible = useRef(false);
  useEffect(() => {
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) setPlay(true);
    const io = new IntersectionObserver(([e]) => { visible.current = e.isIntersecting; }, { threshold: 0.2 });
    if (box.current) io.observe(box.current);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!play) return;
    const step = 0.06;
    const timer = setInterval(() => { if (visible.current && !document.hidden) setT((v) => (v + step) % SYNC_CYCLE_S); }, step * 1000);
    return () => clearInterval(timer);
  }, [play]);

  const s = syncState(t);
  const load1 = 100 - s.share2;
  const spin = (t * 140) % 360;
  const set = (x: number, n: 1 | 2, hz: number, volts: number, load: number, color: string, closed: boolean) => (
    <g>
      <rect x={x} y="34" width="180" height="92" rx="8" fill="#1e293b" stroke={color} strokeWidth="2.5" />
      <text x={x + 12} y="56" fill={color} fontSize="15" fontWeight="700">Generator {n}</text>
      <g transform={`rotate(${hz > 1 ? spin * (n === 2 ? hz / 50 : 1) : 0} ${x + 38} 92)`}>
        <circle cx={x + 38} cy="92" r="21" fill="#0b1220" stroke={color} strokeWidth="3" />
        {[0, 60, 120].map((a) => <line key={a} x1={x + 38} y1="73" x2={x + 38} y2="111" stroke={color} strokeWidth="3" transform={`rotate(${a} ${x + 38} 92)`} />)}
      </g>
      <text x={x + 168} y="82" fill="#f8fafc" fontSize="16" textAnchor="end" fontWeight="700">{Math.round(volts)} V</text>
      <text x={x + 168} y="102" fill="#f8fafc" fontSize="16" textAnchor="end" fontWeight="700">{hz.toFixed(1)} Hz</text>
      <text x={x + 168} y="119" fill="#94a3b8" fontSize="13" textAnchor="end">{Math.round(load)}% of the load</text>
      <line x1={x + 90} y1="126" x2={x + 90} y2="160" stroke={color} strokeWidth="5" />
      <g stroke={closed ? '#22c55e' : '#f87171'} strokeWidth="5">
        <line x1={x + 90} y1="160" x2={closed ? x + 90 : x + 112} y2={closed ? 192 : 166} />
        <circle cx={x + 90} cy="192" r="4" fill="currentColor" stroke={closed ? '#22c55e' : '#f87171'} />
      </g>
      <text x={x + 122} y="184" fill={closed ? '#86efac' : '#fca5a5'} fontSize="13" fontWeight="700">{closed ? 'CLOSED' : 'OPEN'}</text>
      <line x1={x + 90} y1="194" x2={x + 90} y2="222" stroke={closed ? color : '#475569'} strokeWidth="5" />
    </g>
  );
  return (
    <div ref={box} className="rounded-2xl border border-white/10 bg-[#0b1220] p-3 md:p-5">
      <p className="mb-2 text-xs text-white/60 sm:hidden">Swipe the drawing sideways to see all of it.</p>
      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Synchronising animation">
        <svg viewBox="0 0 900 400" className="h-auto w-full min-w-[620px]" role="img" aria-labelledby="sync-anim-t">
          <title id="sync-anim-t">{`Two generators being synchronised. ${SYNC_STAGES[s.stage][0]}: ${SYNC_STAGES[s.stage][1]}`}</title>
          {set(30, 1, 50, 415, load1, '#f59e0b', true)}
          {set(250, 2, s.hz, s.volts, s.share2, '#38bdf8', s.closed)}
          {/* busbar and load */}
          <rect x="30" y="222" width="400" height="10" rx="3" fill="#e879f9" />
          <text x="230" y="214" fill="#f0abfc" fontSize="13" textAnchor="middle">Common busbar, 415 V</text>
          <line x1="230" y1="232" x2="230" y2="266" stroke="#e879f9" strokeWidth="5" />
          <rect x="150" y="266" width="160" height="110" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
          <path d="M140 270 H320 V262 H140 Z" fill="#334155" />
          {[0, 1, 2, 3, 4, 5].map((k) => <rect key={k} x={168 + (k % 3) * 46} y={280 + Math.floor(k / 3) * 34} width="30" height="22" fill="#fde047" />)}
          <text x="230" y="366" fill="#e2e8f0" fontSize="13" textAnchor="middle">Your building stays on</text>
          {/* synchroscope */}
          <circle cx="560" cy="122" r="84" fill="#f8fafc" stroke="#64748b" strokeWidth="7" />
          <path d="M560 122 L545.4 49.4 A74 74 0 0 1 574.6 49.4 Z" fill="#86efac" />
          {Array.from({ length: 12 }, (_, k) => <line key={k} x1="560" y1="46" x2="560" y2="56" stroke="#334155" strokeWidth="3" transform={`rotate(${k * 30} 560 122)`} />)}
          <text x="560" y="84" fill="#166534" fontSize="13" textAnchor="middle" fontWeight="700">CLOSE</text>
          <text x="512" y="150" fill="#334155" fontSize="13" textAnchor="middle">SLOW</text>
          <text x="608" y="150" fill="#334155" fontSize="13" textAnchor="middle">FAST</text>
          <g transform={`rotate(${s.phaseDeg} 560 122)`} opacity={s.volts > 200 ? 1 : 0.25}><path d="M560 56 L567 130 L553 130 Z" fill="#dc2626" /></g>
          <circle cx="560" cy="122" r="8" fill="#0f172a" />
          <text x="560" y="228" fill="#e2e8f0" fontSize="14" textAnchor="middle">Synchroscope</text>
          {/* controller */}
          <rect x="676" y="38" width="196" height="168" rx="8" fill="#111827" stroke="#475569" strokeWidth="2" />
          <text x="774" y="60" fill="#e2e8f0" fontSize="14" textAnchor="middle" fontWeight="700">Sync controller</text>
          {([['Voltage match', Math.abs(s.volts - 415) < 15], ['Speed match', Math.abs(s.hz - 50) <= 0.15], ['Phase match', s.closed || (s.stage === 3 && s.phaseDeg > -10)], ['Breaker closed', s.closed], ['Load shared', s.share2 >= 49]] as [string, boolean][]).map(([k, ok], n) => (
            <g key={k}><circle cx="698" cy={84 + n * 26} r="8" fill={ok ? '#22c55e' : '#3f1d1d'} stroke={ok ? '#86efac' : '#7f1d1d'} strokeWidth="2" /><text x="716" y={89 + n * 26} fill={ok ? '#bbf7d0' : '#94a3b8'} fontSize="14">{k}</text></g>
          ))}
          {/* waves */}
          <rect x="462" y="242" width="410" height="140" rx="8" fill="#020617" stroke="#334155" />
          <line x1="472" y1="322" x2="862" y2="322" stroke="#334155" />
          <path d={wave(472, 390, 322, 46, 2.5, 0)} fill="none" stroke="#f59e0b" strokeWidth="4" />
          <path d={wave(472, 390, 322, (46 * s.volts) / 415, 2.5 * (s.closed || s.hz > 49.9 ? 1 : Math.max(0.2, s.hz / 50)), s.phaseDeg)} fill="none" stroke="#38bdf8" strokeWidth="3" strokeDasharray={s.closed ? '10 8' : undefined} />
          <text x="476" y="259" fill="#fbbf24" fontSize="13">Busbar</text><text x="530" y="259" fill="#7dd3fc" fontSize="13">Generator 2</text>
        </svg>
      </div>
      <p className="mt-3 min-h-[4.5rem] text-white/85 sm:min-h-[3rem]"><strong className="text-sky-300">{s.stage + 1}. {SYNC_STAGES[s.stage][0]}.</strong> {SYNC_STAGES[s.stage][1]}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" onClick={() => setPlay((v) => !v)} className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-bold text-black">{play ? 'Pause' : 'Play'}</button>
        {SYNC_STAGES.map(([name], i) => (
          <button key={name} type="button" aria-pressed={s.stage === i} onClick={() => { setPlay(false); setT([2, 7, 11, 17.2, 24][i]); }}
            className={`rounded-lg border px-3 py-2 text-sm ${s.stage === i ? 'border-sky-400 bg-sky-500/20 text-sky-200' : 'border-white/15 text-white/75 hover:border-sky-400'}`}>{i + 1}. {name}</button>
        ))}
      </div>
      <p className="mt-2 text-xs text-white/50">Slowed down for teaching. A real controller does this in seconds.</p>
    </div>
  );
}

const TOTALS = DESK_SIZES.filter((s) => s >= 60);
export function SyncPlanner() {
  const id = useId();
  const [total, setTotal] = useState(500);
  const [pct, setPct] = useState(30);
  const loadKw = (total * 0.8 * pct) / 100;
  const opts = syncOptions(total, loadKw);
  const best = Math.min(...opts.map((o) => o.lph));
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 md:p-7">
      <h4 className="text-xl font-bold text-white">One set, two sets, or two and a spare?</h4>
      <p className="mt-1 text-white/70">Set your total power, then slide the load from a quiet night to a busy day.</p>
      <div className="mt-4 grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor={`${id}-t`} className="mb-1 block text-sm text-white/80">Total power needed</label>
          <select id={`${id}-t`} value={total} onChange={(e) => setTotal(Number(e.target.value))} className="w-full rounded-lg border border-white/20 bg-black/60 px-3 py-2.5 text-white">
            {TOTALS.map((s) => <option key={s} value={s}>{s.toLocaleString('en-GB')} kVA</option>)}
          </select>
        </div>
        <div>
          <label htmlFor={`${id}-l`} className="mb-1 block text-sm text-white/80">Load now: {Math.round(loadKw).toLocaleString('en-GB')} kW ({pct}%)</label>
          <input id={`${id}-l`} type="range" min={10} max={100} step={5} value={pct} onChange={(e) => setPct(Number(e.target.value))} className="mt-2 w-full accent-amber-500" />
        </div>
      </div>
      <div className="mt-5 grid gap-4 md:grid-cols-3" aria-live="polite">
        {opts.map((o) => (
          <div key={o.key} className={`rounded-xl border p-4 ${o.lph === best ? 'border-emerald-400/60 bg-emerald-500/10' : 'border-white/10 bg-black/40'}`}>
            <p className="font-bold text-white">{o.name}</p>
            <p className="text-sm text-white/60">{o.sets} × {o.each.toLocaleString('en-GB')} kVA</p>
            <div className="mt-3 flex gap-1.5" aria-hidden="true">
              {Array.from({ length: o.sets }, (_, k) => <span key={k} className={`h-9 flex-1 rounded ${k < o.running ? 'bg-amber-500' : 'border border-dashed border-white/25'}`} />)}
            </div>
            <dl className="mt-3 space-y-1.5 text-sm">
              {([['Running now', `${o.running} of ${o.sets}, at ${Math.round(o.loadPct)}% load`], ['Fuel', `${o.lph.toFixed(1)} litres an hour`], ['If one set fails', o.loseOne]] as const).map(([k, v]) => <div key={k}><dt className="text-white/55">{k}</dt><dd className="font-semibold text-white">{v}</dd></div>)}
            </dl>
            {o.loadPct < 30 && <p className="mt-2 text-xs text-amber-200">Below 30% load a diesel engine soots up. This choice needs a bigger night load.</p>}
          </div>
        ))}
      </div>
      <p className="mt-4 text-xs text-white/55">The controller starts the next set before any running set passes 80% load. Fuel uses typical published figures; below half load it is estimated from them.</p>
    </div>
  );
}
