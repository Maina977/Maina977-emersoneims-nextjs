'use client';

/**
 * Plant Oracle — interactive hydraulic simulator (2026-12-11).
 *
 * Enter pressure and flow (or pump data) and the cylinder size; the simulator computes force,
 * speed, cycle time, power, heat across the relief and rod-side intensification with the
 * formulas in lib/plant-oracle/hydraulics.ts, and animates the cylinder at the computed speeds.
 * Compare the theoretical cycle time with a stopwatch reading to see how much flow is lost.
 * Animation starts only on request, can be paused, and is replaced by a static view when the
 * visitor prefers reduced motion.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { simulate, cycleComparison, type HydInput } from '@/lib/plant-oracle/hydraulics';

const inp = 'rounded border border-slate-600 bg-slate-900 px-2 py-1 text-sm text-white w-full mt-1';
const btn = 'rounded border border-slate-500 px-3 py-1 text-sm hover:bg-white/10 disabled:opacity-40';
const n = (s: string) => (s.trim() === '' ? undefined : Number(s.replace(',', '.')));
const f = (x: number, d = 1) => x.toLocaleString('en', { minimumFractionDigits: d, maximumFractionDigits: d });

type Form = Record<'pressureBar' | 'flowLpm' | 'boreMm' | 'rodMm' | 'strokeMm' | 'pumpCc' | 'pumpRpm' | 'pumpEtaV' | 'pumpEtaT' | 'driftMmPerMin' | 'measuredExtendS', string>;
const START: Form = { pressureBar: '200', flowLpm: '100', boreMm: '100', rodMm: '70', strokeMm: '1000', pumpCc: '', pumpRpm: '', pumpEtaV: '', pumpEtaT: '', driftMmPerMin: '', measuredExtendS: '' };

const FIELDS: Array<{ k: keyof Form; label: string; unit: string; group: 'Circuit' | 'Cylinder' | 'Pump (optional)' | 'Measured (optional)' }> = [
  { k: 'pressureBar', label: 'Pressure (relief setting)', unit: 'bar', group: 'Circuit' },
  { k: 'flowLpm', label: 'Flow to the cylinder', unit: 'L/min', group: 'Circuit' },
  { k: 'boreMm', label: 'Bore', unit: 'mm', group: 'Cylinder' },
  { k: 'rodMm', label: 'Rod', unit: 'mm', group: 'Cylinder' },
  { k: 'strokeMm', label: 'Stroke', unit: 'mm', group: 'Cylinder' },
  { k: 'pumpCc', label: 'Pump displacement', unit: 'cm³/rev', group: 'Pump (optional)' },
  { k: 'pumpRpm', label: 'Pump speed', unit: 'rev/min', group: 'Pump (optional)' },
  { k: 'pumpEtaV', label: 'Volumetric efficiency', unit: '0–1', group: 'Pump (optional)' },
  { k: 'pumpEtaT', label: 'Overall efficiency', unit: '0–1', group: 'Pump (optional)' },
  { k: 'measuredExtendS', label: 'Stopwatch: full extend time', unit: 's', group: 'Measured (optional)' },
  { k: 'driftMmPerMin', label: 'Cylinder drift under load', unit: 'mm/min', group: 'Measured (optional)' },
];

export default function HydraulicSimulator() {
  const [form, setForm] = useState<Form>(START);
  const [playing, setPlaying] = useState(false);
  const [pos, setPos] = useState(0); // 0 = retracted, 1 = extended
  const [reduced, setReduced] = useState(false);
  const raf = useRef<number | null>(null);

  const input: HydInput = useMemo(() => ({
    pressureBar: n(form.pressureBar) as number, flowLpm: n(form.flowLpm), boreMm: n(form.boreMm) as number, rodMm: n(form.rodMm) as number,
    strokeMm: n(form.strokeMm) as number, pumpCc: n(form.pumpCc), pumpRpm: n(form.pumpRpm), pumpEtaV: n(form.pumpEtaV), pumpEtaT: n(form.pumpEtaT),
    driftMmPerMin: n(form.driftMmPerMin),
  }), [form]);
  const res = useMemo(() => simulate(input), [input]);
  const cmp = res.ok ? cycleComparison(res.extendTimeS, n(form.measuredExtendS) as number) : null;

  useEffect(() => {
    const m = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    setReduced(!!m?.matches);
  }, []);

  useEffect(() => {
    if (!playing || !res.ok || reduced) return;
    // Real speeds, but the on-screen cycle is kept between 1 s and 20 s per stroke so it stays watchable.
    const te = Math.min(20, Math.max(1, res.extendTimeS)), tr = Math.min(20, Math.max(1, res.retractTimeS));
    let last = performance.now(); let dir = 1; let p = pos;
    const step = (now: number) => {
      const dt = (now - last) / 1000; last = now;
      p += dir * dt / (dir > 0 ? te : tr);
      if (p >= 1) { p = 1; dir = -1; } else if (p <= 0) { p = 0; dir = 1; }
      setPos(p);
      raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => { if (raf.current) cancelAnimationFrame(raf.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- restart only when play state or the computed times change
  }, [playing, res.ok, res.extendTimeS, res.retractTimeS, reduced]);

  const groups = ['Circuit', 'Cylinder', 'Pump (optional)', 'Measured (optional)'] as const;
  const px = 64 + pos * 234; // piston face, inside the barrel 62..308

  return (
    <section aria-labelledby="sim-heading" className="rounded-xl border border-sky-400/30 bg-slate-900/60 p-4 md:p-6 text-slate-100">
      <h2 id="sim-heading" className="text-2xl font-bold">Hydraulic simulator</h2>
      <p className="mt-1 text-sm text-slate-300">Works out what a cylinder should do from the pressure, the flow and its size, so a measurement on the machine can be compared with theory. Formulas: force = pressure × area; speed = flow ÷ area; power = pressure × flow ÷ 600 (kW, bar, L/min).</p>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="space-y-3">
          {groups.map((g) => (
            <fieldset key={g} className="grid grid-cols-2 gap-2 md:grid-cols-3">
              <legend className="mb-1 text-sm font-semibold">{g}</legend>
              {FIELDS.filter((x) => x.group === g).map((x) => (
                <label key={x.k} className="text-xs">{x.label} ({x.unit})
                  <input inputMode="decimal" value={form[x.k]} onChange={(e) => setForm({ ...form, [x.k]: e.target.value })} className={inp} />
                </label>
              ))}
            </fieldset>
          ))}
          <p className="text-xs text-slate-400">If the pump displacement and speed are given, the flow is worked out from them (× volumetric efficiency) instead of the flow box.</p>
        </div>

        <div className="space-y-3">
          <figure className="rounded border border-slate-700 bg-slate-950 p-2">
            <svg viewBox="0 0 520 170" className="w-full" role="img" aria-labelledby="sim-t sim-d">
              <title id="sim-t">Double-acting cylinder</title>
              <desc id="sim-d">{res.ok ? `Cap end ${f(res.boreAreaCm2, 1)} cm², annulus ${f(res.annulusAreaCm2, 1)} cm². Extending pushes ${f(res.extendForceKN, 1)} kN at ${f(res.extendSpeedMs, 3)} m/s; retracting pulls ${f(res.retractForceKN, 1)} kN at ${f(res.retractSpeedMs, 3)} m/s.` : 'Enter valid values to see the cylinder.'}</desc>
              <rect x="60" y="50" width="250" height="70" fill="#0f172a" stroke="#94a3b8" strokeWidth="2" />
              <rect x="62" y="52" width={Math.max(0, px - 62)} height="66" fill="#1d4ed8" opacity="0.55" />
              <rect x={px + 10} y="52" width={Math.max(0, 298 - px)} height="66" fill="#0369a1" opacity="0.35" />
              <rect x={px} y="52" width="10" height="66" fill="#e2e8f0" />
              <rect x={px + 10} y="74" width="190" height="22" fill="#cbd5e1" />
              <rect x={px + 200} y="66" width="14" height="38" fill="#94a3b8" />
              <path d="M85 50 V25 H40" stroke="#f59e0b" strokeWidth="3" fill="none" /><text x="8" y="22" fontSize="11" fill="#fbbf24">A (cap)</text>
              <path d="M285 50 V25 H330" stroke="#38bdf8" strokeWidth="3" fill="none" /><text x="335" y="28" fontSize="11" fill="#7dd3fc">B (rod)</text>
              <text x="60" y="145" fontSize="11" fill="#cbd5e1">{res.ok ? `Extend ${f(res.extendForceKN, 1)} kN · ${f(res.extendTimeS, 1)} s` : ''}</text>
              <text x="290" y="145" fontSize="11" fill="#cbd5e1">{res.ok ? `Retract ${f(res.retractForceKN, 1)} kN · ${f(res.retractTimeS, 1)} s` : ''}</text>
              <text x="60" y="162" fontSize="10" fill="#94a3b8">{res.ok ? `Area ratio ${f(res.ratio, 2)} : 1` : ''}</text>
            </svg>
            <figcaption className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
              {reduced ? <span>Animation off (your device asks for reduced motion).</span> : (
                <button type="button" className={btn} disabled={!res.ok} onClick={() => setPlaying(!playing)} aria-pressed={playing}>{playing ? 'Pause' : 'Animate the cycle'}</button>
              )}
              <span>Strokes shorter than 1 s or longer than 20 s are shown at 1 s or 20 s; the numbers are the real ones.</span>
            </figcaption>
          </figure>

          {!res.ok && <p role="alert" className="rounded border border-red-500/60 bg-red-500/10 p-2 text-sm text-red-200">{res.error}</p>}
          {res.ok && (
            <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm" aria-live="polite">
              <dt className="text-slate-400">Flow used</dt><dd>{f(res.flowLpm, 1)} L/min ({res.flowSource === 'pump' ? 'from the pump data' : 'as entered'})</dd>
              <dt className="text-slate-400">Cap-end area / annulus</dt><dd>{f(res.boreAreaCm2, 2)} / {f(res.annulusAreaCm2, 2)} cm²</dd>
              <dt className="text-slate-400">Extend: force, speed</dt><dd>{f(res.extendForceKN, 1)} kN ({f(res.extendForceKN / 9.80665, 1)} t-force), {f(res.extendSpeedMs, 3)} m/s</dd>
              <dt className="text-slate-400">Retract: force, speed</dt><dd>{f(res.retractForceKN, 1)} kN, {f(res.retractSpeedMs, 3)} m/s</dd>
              <dt className="text-slate-400">Full stroke times</dt><dd>extend {f(res.extendTimeS, 2)} s, retract {f(res.retractTimeS, 2)} s</dd>
              <dt className="text-slate-400">Return flow when retracting</dt><dd>{f(res.retractReturnFlowLpm, 1)} L/min (the cap end empties {f(res.ratio, 2)}× faster than the pump fills the rod end: size return lines and filters for it)</dd>
              <dt className="text-slate-400">Regeneration extend</dt><dd>{f(res.regenForceKN, 1)} kN at {f(res.regenSpeedMs, 3)} m/s (rod area only)</dd>
              <dt className="text-slate-400">Hydraulic power</dt><dd>{f(res.hydraulicPowerKW, 1)} kW{res.inputPowerKW !== null ? `; pump input ${f(res.inputPowerKW, 1)} kW` : ''}</dd>
              <dt className="text-slate-400">Heat if the flow crosses the relief</dt><dd>{f(res.reliefHeatKW, 1)} kW, all turned into heat in the oil</dd>
              <dt className="text-slate-400">Rod-end pressure if its port is blocked</dt><dd className="text-amber-300">{f(res.intensifiedBar, 0)} bar ({f(res.ratio, 2)} × {f(input.pressureBar, 0)} bar): why a blocked rod-end line or a closed meter-out valve can burst a hose or seal</dd>
              {res.driftLeakMlMin !== null && <><dt className="text-slate-400">Leak implied by the drift</dt><dd>{f(res.driftLeakMlMin, 1)} mL/min across the piston seal or the valve spool (find which with the bypass test)</dd></>}
              {cmp && <><dt className="text-slate-400">Stopwatch against theory</dt><dd>{cmp.text}</dd></>}
            </dl>
          )}
        </div>
      </div>
      <p className="mt-4 text-xs text-slate-400">Theory ignores pipe and valve losses, oil compressibility and the time to start and stop, so a healthy machine is always a little slower than this. Use the machine&apos;s data sheet for the bore, rod, stroke and pump; use the service manual for the limits.</p>
    </section>
  );
}
