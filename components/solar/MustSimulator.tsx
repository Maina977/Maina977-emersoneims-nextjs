'use client';

// MUST inverter simulator (2026-12-16). Two tools on one card:
//  1. Code lookup: pick the series and the code; the drawn LCD shows it (warning flashes, fault steady), the
//     block diagram lights the part of the system it points at, and the card gives meaning, causes, what to do
//     and how it clears.
//  2. "What will it show?": set battery voltage, load, PV string voltage, mains and temperature; the simulated
//     48 V PV1800 VHM shows the codes its manual's limits give (lib/solar/mustInverter.ts simulateVhm).
import { useMemo, useState } from 'react';
import {
  MUST_FAMILIES,
  MUST_CLEARS_LABEL,
  ZONE_LABEL,
  simulateVhm,
  type MustZone,
  type SimInput,
} from '@/lib/solar/mustInverter';

const ZONES: { z: MustZone; x: number; y: number; w: number; label: string }[] = [
  { z: 'pv', x: 10, y: 10, w: 120, label: 'Solar charger' },
  { z: 'acin', x: 10, y: 110, w: 120, label: 'Mains input' },
  { z: 'bus', x: 160, y: 60, w: 120, label: 'Power stage' },
  { z: 'battery', x: 160, y: 160, w: 120, label: 'Battery' },
  { z: 'output', x: 310, y: 60, w: 120, label: 'Output / load' },
  { z: 'cooling', x: 310, y: 160, w: 120, label: 'Fans / heat' },
];

function ZoneMap({ zone }: { zone: MustZone | null }) {
  return (
    <svg viewBox="0 0 440 210" className="w-full h-auto" aria-hidden="true">
      <path d="M130 30 H160 V80 M130 130 H160 V100 M280 80 H310 M220 100 V160" stroke="#64748b" strokeWidth="2" fill="none" />
      {ZONES.map((b) => {
        const on = zone === b.z || (zone === 'settings' && b.z === 'bus');
        return (
          <g key={b.z}>
            <rect x={b.x} y={b.y} width={b.w} height="40" rx="8" fill={on ? '#7f1d1d' : '#0f172a'} stroke={on ? '#f87171' : '#334155'} strokeWidth="2" className={on ? 'mss-blink' : undefined} />
            <text x={b.x + b.w / 2} y={b.y + 25} textAnchor="middle" fontSize="13" fill={on ? '#fecaca' : '#cbd5e1'}>{b.label}</text>
          </g>
        );
      })}
    </svg>
  );
}

function Lcd({ code, kind }: { code: string; kind: 'fault' | 'warning' | null }) {
  return (
    <svg viewBox="0 0 220 90" className="w-full max-w-[260px] h-auto" aria-hidden="true">
      <rect x="2" y="2" width="216" height="86" rx="10" fill="#0b2a1f" stroke="#10b981" strokeWidth="2" />
      <text x="70" y="64" textAnchor="middle" fontSize="48" fontFamily="ui-monospace, monospace" fill="#a7f3d0" className={kind === 'warning' ? 'mss-blink' : undefined}>{code || '--'}</text>
      <path d="M140 60 L156 32 L172 60 Z" fill="none" stroke={kind ? '#fbbf24' : '#1f6f55'} strokeWidth="3" className={kind === 'warning' ? 'mss-blink' : undefined} />
      <text x="156" y="56" textAnchor="middle" fontSize="16" fill={kind ? '#fbbf24' : '#1f6f55'}>!</text>
      {kind === 'fault' && <rect x="136" y="66" width="44" height="14" fill="#fbbf24" />}
      {kind === 'fault' && <text x="158" y="77" textAnchor="middle" fontSize="10" fill="#0b2a1f">ERROR</text>}
      <circle cx="196" cy="24" r="7" fill={kind === 'fault' ? '#ef4444' : kind === 'warning' ? '#ef4444' : '#3f1d1d'} className={kind === 'warning' ? 'mss-blink' : undefined} />
      <text x="196" y="46" textAnchor="middle" fontSize="9" fill="#cbd5e1">FAULT</text>
    </svg>
  );
}

const DEFAULT_SIM: SimInput = { battV: 51.0, loadPct: 40, pvVoc: 200, acV: 0, acHz: 50, tempC: 40, acRange: 'APL' };

function Slider({ label, unit, min, max, step, value, onChange }: { label: string; unit: string; min: number; max: number; step: number; value: number; onChange: (v: number) => void }) {
  const id = `mss-${label.replace(/\W+/g, '-').toLowerCase()}`;
  return (
    <div>
      <label htmlFor={id} className="flex justify-between text-sm text-white/75"><span>{label}</span><span className="font-mono text-amber-200">{value} {unit}</span></label>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)} className="w-full accent-emerald-400" />
    </div>
  );
}

export default function MustSimulator() {
  const [fam, setFam] = useState<'a' | 'b' | 'c'>('a');
  const family = MUST_FAMILIES.find((f) => f.id === fam)!;
  const [code, setCode] = useState('56');
  const entry = family.codes.find((c) => c.code === code) ?? family.codes[0];
  const [sim, setSim] = useState<SimInput>(DEFAULT_SIM);
  const res = useMemo(() => simulateVhm(sim), [sim]);
  const set = (k: keyof SimInput) => (v: number) => setSim((s) => ({ ...s, [k]: v }));
  const shown = res.codes.find((c) => +c < 60) ?? res.codes[0] ?? '';
  const shownKind = shown ? (+shown < 60 ? 'fault' : 'warning') : null;

  return (
    <div className="space-y-8" data-must-sim>
      <style>{`@keyframes mss-b{0%,49%{opacity:1}50%,100%{opacity:.2}}.mss-blink{animation:mss-b 1s steps(1) infinite}@media (prefers-reduced-motion: reduce){.mss-blink{animation:none}}`}</style>

      <section aria-labelledby="mss-look-h" className="rounded-2xl border border-emerald-500/25 bg-slate-950/70 p-5 md:p-6">
        <h3 id="mss-look-h" className="text-lg md:text-xl font-semibold text-emerald-300">1. Code lookup: what is my MUST telling me?</h3>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="space-y-3">
            <label className="block text-sm text-white/75" htmlFor="mss-fam">Series (read the model on the side label)</label>
            <select id="mss-fam" value={fam} onChange={(e) => { const f = e.target.value as 'a' | 'b' | 'c'; setFam(f); setCode(MUST_FAMILIES.find((x) => x.id === f)!.codes[0].code); }} className="w-full rounded-lg bg-slate-900 border border-white/15 p-2 text-white">
              {MUST_FAMILIES.map((f) => <option key={f.id} value={f.id}>{f.title}</option>)}
            </select>
            <label className="block text-sm text-white/75" htmlFor="mss-code">Code on the screen</label>
            <select id="mss-code" value={entry.code} onChange={(e) => setCode(e.target.value)} className="w-full rounded-lg bg-slate-900 border border-white/15 p-2 text-white">
              {family.codes.map((c) => <option key={c.code} value={c.code}>{c.code} · {c.kind === 'warning' ? 'warning' : 'fault'} · {c.name}</option>)}
            </select>
            <Lcd code={entry.code} kind={entry.kind} />
            <p className="text-xs text-white/50">{entry.kind === 'warning' ? 'Warning: the code and icon flash, the red FAULT light flashes, the inverter keeps running.' : 'Fault: the code shows with the ERROR mark, the red FAULT light is steady, the output stops.'}</p>
          </div>
          <div className="space-y-3" aria-live="polite">
            <ZoneMap zone={entry.zone} />
            <p className="text-sm text-white/60">Points at: <strong className="text-white/85">{ZONE_LABEL[entry.zone]}</strong></p>
            <p className="text-white/85 font-medium" data-must-result>{entry.code} — {entry.name}</p>
            <p className="text-sm text-white/75">{entry.meaning}</p>
            <div>
              <p className="text-xs uppercase tracking-wider text-white/50">Usual causes</p>
              <ul className="list-disc pl-5 text-sm text-white/75">{entry.causes.map((c) => <li key={c}>{c}</li>)}</ul>
            </div>
            <p className="text-sm text-white/80"><span className="text-xs uppercase tracking-wider text-white/50 block">What to do</span>{entry.action}</p>
            <p className="text-sm"><span className="inline-block rounded border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-amber-200 mr-2">{MUST_CLEARS_LABEL[entry.clears]}</span><span className="text-white/60">{entry.owner ? 'Owner can do this.' : 'Technician / workshop job.'}</span></p>
          </div>
        </div>
      </section>

      <section aria-labelledby="mss-sim-h" className="rounded-2xl border border-emerald-500/25 bg-slate-950/70 p-5 md:p-6">
        <h3 id="mss-sim-h" className="text-lg md:text-xl font-semibold text-emerald-300">2. Simulator: what will a 48 V PV1800 VHM show?</h3>
        <p className="mt-1 text-sm text-white/60">Move the sliders to see which code the manual&apos;s limits give. Set mains to 0 V for a power cut.</p>
        <div className="mt-4 grid gap-6 md:grid-cols-2">
          <div className="space-y-3">
            <Slider label="Battery voltage" unit="V" min={30} max={62} step={0.1} value={sim.battV} onChange={set('battV')} />
            <Slider label="Load" unit="% of rating" min={0} max={200} step={5} value={sim.loadPct} onChange={set('loadPct')} />
            <Slider label="PV string open-circuit voltage" unit="V" min={0} max={320} step={1} value={sim.pvVoc} onChange={set('pvVoc')} />
            <Slider label="Mains voltage" unit="V" min={0} max={300} step={1} value={sim.acV} onChange={set('acV')} />
            <Slider label="Mains frequency" unit="Hz" min={35} max={70} step={0.5} value={sim.acHz} onChange={set('acHz')} />
            <Slider label="Internal temperature" unit="°C" min={20} max={100} step={1} value={sim.tempC} onChange={set('tempC')} />
            <div className="flex gap-4 text-sm text-white/75" role="radiogroup" aria-label="Program 02 AC input range">
              {(['APL', 'UPS'] as const).map((r) => (
                <label key={r} className="flex items-center gap-2"><input type="radio" name="mss-range" checked={sim.acRange === r} onChange={() => setSim((s) => ({ ...s, acRange: r }))} /> Program 02 = {r}</label>
              ))}
            </div>
            <button type="button" onClick={() => setSim(DEFAULT_SIM)} className="rounded-lg border border-white/20 px-3 py-1 text-sm text-white/80 hover:bg-white/10">Reset</button>
          </div>
          <div className="space-y-3" aria-live="polite">
            <Lcd code={shown} kind={shownKind} />
            <p className="text-white/85" data-must-sim-state>
              {res.state === 'fault' ? 'Output OFF — fault' : res.state === 'line' ? 'Line mode: mains feeds the load (green LED steady)' : 'Battery mode: battery and sun feed the load (green LED flashing)'}
            </p>
            <p className="text-sm text-white/70">Codes: <span className="font-mono text-amber-200" data-must-sim-codes>{res.codes.length ? res.codes.join(', ') : 'none'}</span></p>
            <ul className="list-disc pl-5 text-sm text-white/70">{res.notes.map((n) => <li key={n}>{n}</li>)}</ul>
            <p className="text-xs text-white/45">Limits from the PV1800 2–5.5 kW VHM manual (48 V model, defaults). Other series differ: check the tables below.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
