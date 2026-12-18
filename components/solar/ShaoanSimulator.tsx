'use client';

// SHAOAN solar pump inverter simulator (2026-12-18). Three tools:
//  1. Code lookup: pick the code; the drawn keypad display shows it, the system map lights the part it points at.
//  2. Erase a code: a working keypad. Fix the cause (or not), press STOP/RST or close DI3, watch what the display
//     does: back to stand-by, the code returns, or (alarms) the restart timer runs. Follows manual p7 and p36-41.
//  3. What will it show: array voltage and power, pump, well and tank; the display settles on the code the
//     manual's thresholds give (lib/solar/shaoanPumpInverter.ts simulate).
import { useEffect, useMemo, useState } from 'react';
import {
  SHAOAN_ALL,
  SHAOAN_CLEARS_LABEL,
  SHAOAN_ZONE_LABEL,
  SHAOAN_LIMITS,
  simulate,
  type ShaoanCode,
  type ShaoanZone,
  type SimIn,
} from '@/lib/solar/shaoanPumpInverter';

const CSS = `@keyframes ssm-b{0%,49%{opacity:1}50%,100%{opacity:.2}}.ssm-blink{animation:ssm-b 1s steps(1) infinite}@media (prefers-reduced-motion: reduce){.ssm-blink{animation:none}}`;

type Leds = { run?: boolean; dir?: boolean; local?: boolean; trip?: boolean; unit?: 'Hz' | 'A' | 'V' | null };

export function LedDisplay({ text, leds, blink = false }: { text: string; leds: Leds; blink?: boolean }) {
  const led = (on: boolean | undefined, x: number, label: string, color: string) => (
    <g>
      <circle cx={x} cy="18" r="6" fill={on ? color : '#1f2937'} stroke="#475569" />
      <text x={x} y="38" textAnchor="middle" fontSize="9" fill="#cbd5e1">{label}</text>
    </g>
  );
  return (
    <svg viewBox="0 0 260 120" className="w-full max-w-[300px] h-auto" aria-hidden="true">
      <rect x="2" y="2" width="256" height="116" rx="10" fill="#0b0f14" stroke="#64748b" strokeWidth="2" />
      {led(leds.run, 24, 'RUN', '#22c55e')}
      {led(leds.dir, 64, 'DIR', '#22c55e')}
      {led(leds.local, 104, 'LOCAL', '#22c55e')}
      {led(leds.trip, 144, 'TRIP', '#ef4444')}
      {led(leds.unit === 'Hz', 184, 'Hz', '#facc15')}
      {led(leds.unit === 'A', 214, 'A', '#facc15')}
      {led(leds.unit === 'V', 242, 'V', '#facc15')}
      <rect x="14" y="48" width="232" height="60" rx="4" fill="#1a0505" />
      <text x="130" y="94" textAnchor="middle" fontSize="42" fontFamily="ui-monospace, monospace" fill="#ff4d4d" letterSpacing="4" className={blink ? 'ssm-blink' : undefined} data-shaoan-display>{text}</text>
    </svg>
  );
}

const ZONES: { z: ShaoanZone; x: number; y: number; label: string }[] = [
  { z: 'pv', x: 10, y: 10, label: 'Solar array' },
  { z: 'acin', x: 10, y: 70, label: 'AC supply' },
  { z: 'bus', x: 160, y: 40, label: 'DC bus' },
  { z: 'igbt', x: 310, y: 10, label: 'IGBT bridge' },
  { z: 'cooling', x: 310, y: 70, label: 'Fan / heat' },
  { z: 'control', x: 160, y: 130, label: 'Control board' },
  { z: 'motor', x: 460, y: 40, label: 'Pump + cable' },
  { z: 'water', x: 460, y: 130, label: 'Well / tank' },
];

function ZoneMap({ zone }: { zone: ShaoanZone }) {
  return (
    <svg viewBox="0 0 590 180" className="w-full h-auto" aria-hidden="true">
      <path d="M130 30 H160 V60 M130 90 H160 V70 M280 60 H310 V30 M280 60 H310 V90 M430 30 H460 V60 M220 80 V130 M520 80 V130" stroke="#64748b" strokeWidth="2" fill="none" />
      {ZONES.map((b) => {
        const on = zone === b.z;
        return (
          <g key={b.z}>
            <rect x={b.x} y={b.y} width="120" height="40" rx="8" fill={on ? '#7f1d1d' : '#0f172a'} stroke={on ? '#f87171' : '#334155'} strokeWidth="2" className={on ? 'ssm-blink' : undefined} />
            <text x={b.x + 60} y={b.y + 25} textAnchor="middle" fontSize="13" fill={on ? '#fecaca' : '#cbd5e1'}>{b.label}</text>
          </g>
        );
      })}
    </svg>
  );
}

const KEYS = ['PRG', 'ENTER', '▲', '▼', '»', 'RUN', 'MF.K', 'STOP/RST'] as const;

type Phase = 'tripped' | 'standby' | 'running' | 'waiting' | 'locked';

function EraseSim() {
  const [code, setCode] = useState('Err14');
  const entry = SHAOAN_ALL.find((c) => c.code === code) as ShaoanCode;
  const [fixed, setFixed] = useState(false);
  const [phase, setPhase] = useState<Phase>('tripped');
  const [msg, setMsg] = useState('');
  const [left, setLeft] = useState(0);
  const [hz, setHz] = useState(0);

  useEffect(() => {
    const auto = entry.kind === 'alarm' && entry.clears === 'auto';
    setFixed(false); setPhase(entry.clears === 'dealer' ? 'locked' : auto ? 'waiting' : 'tripped'); setLeft(auto ? 6 : 0); setHz(0); setMsg('');
  }, [entry]);

  // alarm restart timer: 6 ticks shown for the 60 s default recovery time (10× speed)
  useEffect(() => {
    if (phase !== 'waiting' || entry.kind !== 'alarm' || entry.clears !== 'auto') return;
    if (left <= 0) {
      if (fixed) { setPhase('running'); setMsg('Recovery time over and the cause is gone: the inverter restarts by itself and MPPT takes over.'); }
      else { setLeft(6); setMsg(`Recovery time over, but the cause is still there: ${entry.code} comes back and the timer starts again.`); }
      return;
    }
    const t = setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, left, fixed, entry]);

  useEffect(() => {
    if (phase !== 'running') return;
    if (hz >= 50) return;
    const t = setTimeout(() => setHz((h) => Math.min(50, h + 5)), 250);
    return () => clearTimeout(t);
  }, [phase, hz]);

  const reset = (how: string) => {
    if (entry.clears === 'dealer') { setMsg(`${how}: nothing happens. ${entry.code} is a running-time lock; only the ${entry.code === 'Err.98' ? 'distributor' : 'manufacturer'} can unlock it.`); return; }
    if (entry.kind === 'alarm' && entry.clears === 'auto') { setMsg(`${entry.code} is an alarm, not a trip: it needs no reset. It restarts by itself after its recovery time once the cause is gone.`); return; }
    if (phase !== 'tripped') { setMsg(phase === 'running' ? 'Running: STOP/RST stops the pump.' : 'No fault to reset.'); if (phase === 'running') { setPhase('standby'); setHz(0); } return; }
    if (!fixed) { setMsg(`${how}: the display clears for a moment and ${entry.code} comes straight back. The cause is still there: a reset never repairs a fault.`); return; }
    setPhase('standby');
    setMsg(`${how}: ${entry.code} is erased, TRIP goes out and the inverter is on stand-by. Press RUN (keypad control) — or with P0-02 = 1 and DI1 closed it starts on its own.`);
  };

  const press = (k: (typeof KEYS)[number]) => {
    if (k === 'STOP/RST') return reset('STOP/RST pressed');
    if (k === 'RUN') {
      if (phase === 'standby') { setPhase('running'); setHz(0); setMsg('RUN: frequency ramps up to 50 Hz; watch that the output voltage is balanced and water flows.'); }
      else if (phase === 'tripped' || phase === 'locked') setMsg('RUN does nothing while tripped: erase the code first.');
      else setMsg('Already running or waiting to restart.');
      return;
    }
    if (k === '»') { setMsg('» steps the running screen through frequency, voltage, current, DC bus voltage, DC current and input power.'); return; }
    if (k === 'PRG') { setMsg('PRG opens the parameter menu (P0…PE groups, U0 monitor). The last three faults are kept in P9-14 to P9-44.'); return; }
    if (k === 'ENTER') { setMsg('ENTER goes one menu level down and saves a value.'); return; }
    if (k === 'MF.K') { setMsg('MF.K has no function until it is set in P7-01.'); return; }
    setMsg('▲ / ▼ change the parameter number or value in the menu.');
  };

  const display = phase === 'running' ? hz.toFixed(2) : phase === 'standby' ? '0.00' : entry.code;
  const leds: Leds = { run: phase === 'running', local: true, trip: phase === 'tripped' || phase === 'locked', unit: phase === 'running' || phase === 'standby' ? 'Hz' : null };
  const fixLabel = entry.clears === 'workshop' ? 'The workshop has replaced the part' : entry.code === 'Err26' || entry.code === 'Err29' ? 'The record has been cleared (PP-01 = 2)' : entry.clears === 'dealer' ? 'Unlocked by the distributor / maker' : 'I have fixed the cause';

  return (
    <section aria-labelledby="ssm-erase-h" className="rounded-2xl border border-amber-500/25 bg-slate-950/70 p-5 md:p-6" data-shaoan-erase>
      <h3 id="ssm-erase-h" className="text-lg md:text-xl font-semibold text-amber-300">2. Erase a code: practise on the keypad</h3>
      <p className="mt-1 text-sm text-white/60">Choose a code, decide whether the cause is fixed, then press the keys as you would on site.</p>
      <div className="mt-4 grid gap-6 md:grid-cols-2">
        <div className="space-y-3">
          <label className="block text-sm text-white/75" htmlFor="ssm-erase-code">Code on the display</label>
          <select id="ssm-erase-code" value={code} onChange={(e) => setCode(e.target.value)} className="w-full rounded-lg bg-slate-900 border border-white/15 p-2 text-white">
            {SHAOAN_ALL.map((c) => <option key={c.code} value={c.code}>{c.code} · {c.name}</option>)}
          </select>
          <LedDisplay text={display} leds={leds} blink={phase === 'waiting' && !fixed} />
          <div className="grid grid-cols-4 gap-2" role="group" aria-label="Keypad">
            {KEYS.map((k) => (
              <button key={k} type="button" onClick={() => press(k)} className={`rounded-lg border px-2 py-2 text-xs font-semibold ${k === 'STOP/RST' ? 'border-rose-400/60 bg-rose-500/15 text-rose-200' : k === 'RUN' ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-200' : 'border-white/20 bg-white/5 text-white/85'} hover:bg-white/10`} data-key={k}>{k}</button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => reset('DI3 closed to COM (remote reset, P4-02 = 9)')} className="rounded-lg border border-white/20 px-3 py-1 text-sm text-white/80 hover:bg-white/10">Close DI3 (remote reset)</button>
            <label className="flex items-center gap-2 text-sm text-white/80"><input type="checkbox" checked={fixed} onChange={(e) => setFixed(e.target.checked)} data-shaoan-fixed /> {fixLabel}</label>
          </div>
        </div>
        <div className="space-y-3" aria-live="polite">
          <p className="text-white/85 font-medium">{entry.code} — {entry.name}</p>
          <p className="text-sm"><span className="inline-block rounded border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-amber-200 mr-2">{SHAOAN_CLEARS_LABEL[entry.clears]}</span><span className="text-white/60">{entry.owner ? 'Owner or operator can do this.' : 'Technician / workshop job.'}</span></p>
          <p className="text-sm text-white/75"><span className="block text-xs uppercase tracking-wider text-white/50">How it clears</span>{entry.clearHow}</p>
          {entry.kind === 'alarm' && entry.clears === 'auto' && phase === 'waiting' && <p className="text-sm text-amber-200" data-shaoan-timer>Restart timer: {left * 10} s left (shown 10× faster)</p>}
          <p className="text-sm text-white/80 min-h-[3rem]" data-shaoan-msg>{msg || 'Press a key.'}</p>
          <p className="text-xs text-white/45">Manual p7: a tripped inverter stays in protection and will not run until it is reset by STOP/RESET or a terminal (DI3, P4-02 = 9). P9-09 sets automatic resets, P9-11 the interval.</p>
        </div>
      </div>
    </section>
  );
}

function Slider({ id, label, unit, min, max, step, value, onChange }: { id: string; label: string; unit: string; min: number; max: number; step: number; value: number; onChange: (v: number) => void }) {
  return (
    <div>
      <label htmlFor={id} className="flex justify-between text-sm text-white/75"><span>{label}</span><span className="font-mono text-amber-200">{value} {unit}</span></label>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)} className="w-full accent-amber-400" />
    </div>
  );
}

const DEFAULT_SIM: SimIn = { dcV: 540, solarKw: 6, pumpKw: 7.5, pumpA: 17, wellDry: false, tankFull: false, jammed: false, pe19: 10, pe22: 8, pe25: 19, cls: 't4' };

function ConditionsSim() {
  const [s, setS] = useState<SimIn>(DEFAULT_SIM);
  const r = useMemo(() => simulate(s), [s]);
  const set = (k: keyof SimIn) => (v: number) => setS((p) => ({ ...p, [k]: v }));
  const tog = (k: 'wellDry' | 'tankFull' | 'jammed') => setS((p) => ({ ...p, [k]: !p[k] }));
  const L = SHAOAN_LIMITS[s.cls];
  return (
    <section aria-labelledby="ssm-sim-h" className="rounded-2xl border border-amber-500/25 bg-slate-950/70 p-5 md:p-6" data-shaoan-sim>
      <h3 id="ssm-sim-h" className="text-lg md:text-xl font-semibold text-amber-300">3. What will it show? 7.5 kW, 380 V borehole pump</h3>
      <p className="mt-1 text-sm text-white/60">Move the sun and the water; the display settles on the code the manual&apos;s settings give.</p>
      <div className="mt-4 grid gap-6 md:grid-cols-2">
        <div className="space-y-3">
          <Slider id="ssm-dcv" label="Array voltage (DC bus)" unit="V" min={0} max={900} step={5} value={s.dcV} onChange={set('dcV')} />
          <Slider id="ssm-kw" label="Solar power available now" unit="kW" min={0} max={12} step={0.1} value={s.solarKw} onChange={set('solarKw')} />
          <Slider id="ssm-pe19" label="PE-19 low-speed stop" unit="Hz" min={0} max={40} step={1} value={s.pe19} onChange={set('pe19')} />
          <Slider id="ssm-pe22" label="PE-22 dry-run current (0 = off)" unit="A" min={0} max={17} step={0.5} value={s.pe22} onChange={set('pe22')} />
          <Slider id="ssm-pe25" label="PE-25 over-current (0 = off)" unit="A" min={0} max={30} step={0.5} value={s.pe25} onChange={set('pe25')} />
          <div className="flex flex-wrap gap-4 text-sm text-white/80">
            <label className="flex items-center gap-2"><input type="checkbox" checked={s.wellDry} onChange={() => tog('wellDry')} /> Well run dry</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={s.tankFull} onChange={() => tog('tankFull')} /> Tank full (float closed)</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={s.jammed} onChange={() => tog('jammed')} /> Sand / jammed pump</label>
          </div>
          <button type="button" onClick={() => setS(DEFAULT_SIM)} className="rounded-lg border border-white/20 px-3 py-1 text-sm text-white/80 hover:bg-white/10">Reset</button>
        </div>
        <div className="space-y-3" aria-live="polite">
          <LedDisplay text={r.code ?? r.hz.toFixed(2)} leds={{ run: !r.code, local: true, trip: !!r.code && r.code.startsWith('Err'), unit: r.code ? null : 'Hz' }} blink={!!r.code && r.code.startsWith('A.')} />
          <p className="text-white/85" data-shaoan-sim-state>{r.state}{r.code ? '' : ` — ${r.hz} Hz, about ${r.amps} A`}</p>
          <ul className="list-disc pl-5 text-sm text-white/70">{r.notes.map((n) => <li key={n}>{n}</li>)}</ul>
          <p className="text-xs text-white/45">Limits from the manual for the 380 V class: input {L.dcMin}–{L.dcMax} V DC, MPPT {L.mpptMin}–{L.mpptMax} V, sleep {L.sleep} V, wake {L.wake} V. Speed from the pump affinity law (power ∝ speed³); currents are illustrative ratios.</p>
        </div>
      </div>
    </section>
  );
}

export default function ShaoanSimulator() {
  const [code, setCode] = useState('A.LLd');
  const entry = SHAOAN_ALL.find((c) => c.code === code) as ShaoanCode;
  return (
    <div className="space-y-8" data-shaoan-simulator>
      <style>{CSS}</style>
      <section aria-labelledby="ssm-look-h" className="rounded-2xl border border-amber-500/25 bg-slate-950/70 p-5 md:p-6">
        <h3 id="ssm-look-h" className="text-lg md:text-xl font-semibold text-amber-300">1. Code lookup: what is my SHAOAN telling me?</h3>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="space-y-3">
            <label className="block text-sm text-white/75" htmlFor="ssm-code">Code on the display</label>
            <select id="ssm-code" value={code} onChange={(e) => setCode(e.target.value)} className="w-full rounded-lg bg-slate-900 border border-white/15 p-2 text-white">
              {SHAOAN_ALL.map((c) => <option key={c.code} value={c.code}>{c.code} · {c.kind} · {c.name}</option>)}
            </select>
            <LedDisplay text={entry.code} leds={{ local: true, trip: entry.kind === 'fault' }} blink={entry.kind === 'alarm'} />
            <p className="text-xs text-white/50">{entry.kind === 'alarm' ? 'Alarm (A.…): a pump protection. The inverter stops the pump and restarts it itself.' : 'Fault (Err…): the inverter trips, TRIP lights and it stays off until reset.'}</p>
          </div>
          <div className="space-y-3" aria-live="polite">
            <ZoneMap zone={entry.zone} />
            <p className="text-sm text-white/60">Points at: <strong className="text-white/85">{SHAOAN_ZONE_LABEL[entry.zone]}</strong></p>
            <p className="text-white/85 font-medium" data-shaoan-result>{entry.code} — {entry.name}</p>
            <div>
              <p className="text-xs uppercase tracking-wider text-white/50">Possible causes</p>
              <ul className="list-disc pl-5 text-sm text-white/75">{entry.causes.map((c) => <li key={c}>{c}</li>)}</ul>
            </div>
            <p className="text-sm text-white/80"><span className="text-xs uppercase tracking-wider text-white/50 block">What to do</span>{entry.action}</p>
            {entry.note && <p className="text-xs text-white/50">{entry.note}</p>}
          </div>
        </div>
      </section>
      <EraseSim />
      <ConditionsSim />
    </div>
  );
}
