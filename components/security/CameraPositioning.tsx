'use client';

/**
 * Camera positioning (2026-12-05): field of view, pixel density and DORI ranges (IEC 62676-4),
 * tilt and blind zone, with a top view and a side view drawn live. Maths in
 * lib/security/cameraOptics.ts (tested). No data leaves the browser.
 */
import { useId, useMemo, useState } from 'react';
import {
  PERSON_HEIGHT_M, RESOLUTIONS, SENSORS, analyseCamera, type OpticsResult,
} from '@/lib/security/cameraOptics';

const fmt = (n: number, d = 1) => (Number.isFinite(n) ? n.toLocaleString('en-KE', { maximumFractionDigits: d, minimumFractionDigits: d }) : '—');
const card = 'rounded-2xl border border-cyan-500/20 bg-slate-950 p-4 sm:p-5';
const inp = 'mt-1 w-full min-w-0 rounded-md bg-black/60 border border-slate-600 px-2 py-1.5 text-white font-mono focus:border-cyan-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/50';
const BAND_COLOURS: Record<string, string> = { identify: '#22d3ee', recognise: '#34d399', observe: '#fbbf24', detect: '#f87171' };

function Num({ label, value, onChange, min = 0, max, step = 1, hint }: { label: string; value: number; onChange: (n: number) => void; min?: number; max?: number; step?: number; hint?: string }) {
  const id = useId();
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="block text-sm text-slate-300">{label}</label>
      <input id={id} type="number" inputMode="decimal" className={inp} value={Number.isFinite(value) ? value : ''} min={min} max={max} step={step}
        onChange={(e) => { const n = Number(e.target.value); onChange(Number.isFinite(n) && n >= min ? (max != null ? Math.min(max, n) : n) : min); }} />
      {hint ? <p className="mt-1 text-xs text-slate-400">{hint}</p> : null}
    </div>
  );
}

function Out({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex justify-between gap-4 border-b border-slate-800 py-1.5">
      <dt className="text-slate-300">{label}</dt>
      <dd className={`font-mono text-right ${strong ? 'font-bold text-cyan-300' : 'text-white'}`}>{value}</dd>
    </div>
  );
}

const DEG = Math.PI / 180;

function sector(r0: number, r1: number, half: number): string {
  const p = (r: number, a: number) => `${r * Math.cos(a)} ${r * Math.sin(a)}`;
  if (r0 <= 0) return `M0 0L${p(r1, -half)}A${r1} ${r1} 0 0 1 ${p(r1, half)}Z`;
  return `M${p(r1, -half)}A${r1} ${r1} 0 0 1 ${p(r1, half)}L${p(r0, half)}A${r0} ${r0} 0 0 0 ${p(r0, -half)}Z`;
}

function TopView({ r, d }: { r: OpticsResult; d: number }) {
  const titleId = useId();
  const detect = r.dori[3].maxDistanceM;
  const R = Math.max(d * 1.25, Math.min(detect * 1.05, Math.max(d * 3, 25)));
  const half = (r.hfovDeg / 2) * DEG;
  const yExt = R * Math.sin(Math.min(half, Math.PI / 2));
  const xMin = half > Math.PI / 2 ? R * Math.cos(half) : 0;
  const pad = R * 0.06;
  const fs = R * 0.045;
  const bands = [...r.dori].reverse(); // detect (outer) first, identify last on top
  return (
    <svg viewBox={`${xMin - pad} ${-yExt - pad} ${R - xMin + 2 * pad} ${2 * yExt + 2 * pad + fs * 1.4}`} width="100%" className="block h-auto w-full" role="img" aria-labelledby={titleId}>
      <title id={titleId}>{`Top view: ${fmt(r.hfovDeg)}° field of view; identify to ${fmt(r.dori[0].maxDistanceM)} m, recognise to ${fmt(r.dori[1].maxDistanceM)} m, observe to ${fmt(r.dori[2].maxDistanceM)} m, detect to ${fmt(r.dori[3].maxDistanceM)} m; target at ${fmt(d)} m`}</title>
      <rect x={xMin - pad} y={-yExt - pad} width={R - xMin + 2 * pad} height={2 * yExt + 2 * pad + fs * 1.4} fill="#020617" />
      {bands.map((b, i) => {
        const outer = Math.min(b.maxDistanceM, R);
        const inner = i + 1 < bands.length ? Math.min(bands[i + 1].maxDistanceM, R) : 0;
        if (outer <= inner) return null;
        return <path key={b.level} d={sector(inner, outer, half)} fill={BAND_COLOURS[b.level]} fillOpacity={0.28} stroke={BAND_COLOURS[b.level]} strokeOpacity={0.6} strokeWidth={0.75} vectorEffect="non-scaling-stroke" />;
      })}
      <path d={sector(0, R, half)} fill="none" stroke="#22d3ee" strokeOpacity={0.5} strokeDasharray="4 3" strokeWidth={1} vectorEffect="non-scaling-stroke" />
      {/* target */}
      <line x1={d} y1={-yExt * 0.9} x2={d} y2={yExt * 0.9} stroke="#e2e8f0" strokeOpacity={0.35} strokeDasharray="2 3" strokeWidth={1} vectorEffect="non-scaling-stroke" />
      <circle cx={d} cy={0} r={fs * 0.45} fill="#ef4444" stroke="#fff" strokeWidth={1} vectorEffect="non-scaling-stroke" />
      <text x={d} y={-fs * 0.8} fontSize={fs} fill="#fecaca" textAnchor="middle" fontFamily="ui-monospace, monospace">{`target ${fmt(d)} m`}</text>
      {/* camera */}
      <rect x={-fs * 0.9} y={-fs * 0.45} width={fs * 1.1} height={fs * 0.9} rx={fs * 0.15} fill="#22d3ee" />
      <text x={xMin - pad + fs * 0.4} y={yExt + pad + fs * 0.9} fontSize={fs * 0.8} fill="#94a3b8">{`Top view to scale, drawn to ${fmt(R, 0)} m`}</text>
    </svg>
  );
}

function SideView({ r, h, d }: { r: OpticsResult; h: number; d: number }) {
  const blind = Number.isFinite(r.blindZoneM) ? r.blindZoneM : 0;
  const W = Math.max(d * 1.3, Math.min(blind, 200) * 1.15, 6);
  const top = Math.max(h * 1.5, PERSON_HEIGHT_M * 1.6, W * 0.32);
  const fs = W * 0.035;
  const upper = (r.tiltDeg - r.vfovDeg / 2) * DEG; // below horizontal
  const lower = (r.tiltDeg + r.vfovDeg / 2) * DEG;
  const centre = r.tiltDeg * DEG;
  const far = W * 4;
  const ray = (a: number) => ({ x: far * Math.cos(a), y: -h + far * Math.sin(a) });
  const u = ray(upper), l = ray(lower), c = ray(centre);
  const clipId = useId().replace(/:/g, '');
  const titleId = useId();
  const pw = PERSON_HEIGHT_M;
  return (
    <svg viewBox={`${-W * 0.06} ${-top} ${W * 1.1} ${top + fs * 2.6}`} width="100%" className="block h-auto w-full" role="img" aria-labelledby={titleId}>
      <title id={titleId}>{`Side view: camera at ${fmt(h)} m tilted ${fmt(r.tiltDeg)}° down, vertical field of view ${fmt(r.vfovDeg)}°, blind zone ${Number.isFinite(r.blindZoneM) ? `${fmt(r.blindZoneM)} m` : 'beyond the drawing'}, person ${pw} m tall at ${fmt(d)} m`}</title>
      <defs>
        <clipPath id={clipId}><rect x={0} y={-top} width={W} height={top} /></clipPath>
      </defs>
      <rect x={-W * 0.06} y={-top} width={W * 1.1} height={top + fs * 2.6} fill="#020617" />
      <g clipPath={`url(#${clipId})`}>
        <polygon points={`0,${-h} ${u.x},${u.y} ${l.x},${l.y}`} fill="#22d3ee" fillOpacity={0.16} stroke="#22d3ee" strokeOpacity={0.6} strokeWidth={1} vectorEffect="non-scaling-stroke" />
        <line x1={0} y1={-h} x2={c.x} y2={c.y} stroke="#22d3ee" strokeDasharray="5 4" strokeWidth={1} vectorEffect="non-scaling-stroke" />
      </g>
      {/* ground */}
      <line x1={-W * 0.06} y1={0} x2={W * 1.04} y2={0} stroke="#64748b" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
      {blind > 0 ? (
        <g>
          <line x1={0} y1={0} x2={Math.min(blind, W)} y2={0} stroke="#ef4444" strokeWidth={4} vectorEffect="non-scaling-stroke" />
          <text x={Math.min(blind, W) / 2} y={fs * 1.3} fontSize={fs} fill="#fca5a5" textAnchor="middle" fontFamily="ui-monospace, monospace">{`blind ${fmt(blind)} m`}</text>
        </g>
      ) : null}
      {/* mast and camera */}
      <line x1={0} y1={0} x2={0} y2={-h} stroke="#cbd5e1" strokeWidth={2} vectorEffect="non-scaling-stroke" />
      <g transform={`translate(0 ${-h}) rotate(${r.tiltDeg})`}>
        <rect x={-fs * 0.2} y={-fs * 0.3} width={fs * 1.2} height={fs * 0.6} rx={fs * 0.1} fill="#22d3ee" />
      </g>
      <text x={fs * 0.4} y={-h - fs * 0.7} fontSize={fs} fill="#a5f3fc" fontFamily="ui-monospace, monospace">{`${fmt(h)} m, ${fmt(r.tiltDeg)}° ${r.tiltDeg >= 0 ? 'down' : 'up'}`}</text>
      {/* person at d */}
      <g stroke="#fbbf24" strokeWidth={2} vectorEffect="non-scaling-stroke" fill="none">
        <circle cx={d} cy={-pw + pw * 0.08} r={pw * 0.08} vectorEffect="non-scaling-stroke" />
        <line x1={d} y1={-pw + pw * 0.16} x2={d} y2={-pw * 0.45} vectorEffect="non-scaling-stroke" />
        <line x1={d} y1={-pw * 0.45} x2={d - pw * 0.12} y2={0} vectorEffect="non-scaling-stroke" />
        <line x1={d} y1={-pw * 0.45} x2={d + pw * 0.12} y2={0} vectorEffect="non-scaling-stroke" />
        <line x1={d - pw * 0.15} y1={-pw * 0.7} x2={d + pw * 0.15} y2={-pw * 0.7} vectorEffect="non-scaling-stroke" />
      </g>
      <text x={d} y={fs * 2.4} fontSize={fs} fill="#fde68a" textAnchor="middle" fontFamily="ui-monospace, monospace">{`${pw} m person at ${fmt(d)} m`}</text>
    </svg>
  );
}

export default function CameraPositioning() {
  const [resolution, setResolution] = useState('4MP');
  const [sensor, setSensor] = useState('1/2.8');
  const [fovMode, setFovMode] = useState<'lens' | 'hfov'>('lens');
  const [focal, setFocal] = useState(2.8);
  const [hfov, setHfov] = useState(90);
  const [height, setHeight] = useState(3);
  const [distance, setDistance] = useState(12);
  const resId = useId(); const senId = useId();

  const r = useMemo(() => {
    try {
      return analyseCamera({ resolution, sensor, fovMode, focalMm: focal, hfovDeg: hfov, mountHeightM: height, targetDistanceM: distance });
    } catch {
      return analyseCamera({ resolution, sensor, fovMode: 'lens', focalMm: 2.8, mountHeightM: 3, targetDistanceM: 12 });
    }
  }, [resolution, sensor, fovMode, focal, hfov, height, distance]);
  const d = Math.max(0.1, distance);
  const levelLabel = r.level ? r.dori.find((x) => x.level === r.level)!.label : 'Below detect';

  return (
    <div data-testid="camera-positioning" className="grid gap-5 text-slate-100 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
      <div className="grid min-w-0 content-start gap-5">
        <form className={`${card} grid gap-3`} onSubmit={(e) => e.preventDefault()} aria-label="Camera settings">
          <div className="min-w-0">
            <label htmlFor={resId} className="block text-sm text-slate-300">Resolution</label>
            <select id={resId} className={inp} value={resolution} onChange={(e) => setResolution(e.target.value)}>
              {Object.entries(RESOLUTIONS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </div>
          <div className="min-w-0">
            <label htmlFor={senId} className="block text-sm text-slate-300">Sensor size</label>
            <select id={senId} className={inp} value={sensor} onChange={(e) => setSensor(e.target.value)}>
              {Object.entries(SENSORS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </div>
          <fieldset className="min-w-0">
            <legend className="text-sm text-slate-300">Field of view from</legend>
            <div className="mt-1 flex flex-wrap gap-2">
              {([['lens', 'Lens focal length'], ['hfov', 'Horizontal angle']] as Array<['lens' | 'hfov', string]>).map(([k, l]) => (
                <label key={k} className={`cursor-pointer rounded-full border px-3 py-1 text-sm focus-within:ring-2 focus-within:ring-cyan-400/60 ${fovMode === k ? 'border-cyan-400 bg-cyan-400/10 text-cyan-200' : 'border-slate-600 text-slate-300'}`}>
                  <input type="radio" name="cp-fov" value={k} checked={fovMode === k} onChange={() => setFovMode(k)} className="sr-only" />{l}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="grid grid-cols-2 gap-3">
            {fovMode === 'lens'
              ? <Num label="Lens (mm)" value={focal} onChange={setFocal} min={0.5} max={200} step={0.1} />
              : <Num label="Horizontal FOV (°)" value={hfov} onChange={setHfov} min={1} max={170} step={1} />}
            <Num label="Mount height (m)" value={height} onChange={setHeight} max={30} step={0.1} />
            <Num label="Target distance (m)" value={distance} onChange={setDistance} min={0.1} max={500} step={0.5} hint="E.g. camera to the gate." />
          </div>
        </form>

        <div className={card}>
          <dl className="text-sm">
            <Out label="Horizontal field of view" value={`${fmt(r.hfovDeg)}°`} />
            <Out label="Vertical field of view (16:9)" value={`${fmt(r.vfovDeg)}°`} />
            {fovMode === 'hfov' ? <Out label="Equivalent lens" value={`${fmt(r.focalMm)} mm`} /> : null}
            <Out label={`Scene width at ${fmt(d)} m`} value={`${fmt(r.sceneWidthM)} m`} />
            <Out label={`Pixel density at ${fmt(d)} m`} value={`${fmt(r.ppm, 0)} px/m`} strong />
            <Out label="Level at the target" value={levelLabel} strong />
            <Out label="Tilt to centre 1.6 m" value={`${fmt(Math.abs(r.tiltDeg))}° ${r.tiltDeg >= 0 ? 'down' : 'up'}`} />
            <Out label="Blind zone at the mast" value={Number.isFinite(r.blindZoneM) ? `${fmt(r.blindZoneM)} m` : 'Ground not seen'} />
            <Out label={`Lens to identify at ${fmt(d)} m`} value={`${fmt(r.focalForIdentifyMm)} mm`} />
          </dl>
        </div>
      </div>

      <div className="grid min-w-0 content-start gap-5">
        <div className={card}>
          <h3 className="mb-2 text-sm font-semibold text-cyan-300">Top view: DORI ranges</h3>
          <div className="overflow-hidden rounded-xl border border-slate-800"><TopView r={r} d={d} /></div>
          <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-xs sm:grid-cols-4">
            {r.dori.map((b) => (
              <li key={b.level} className="flex items-center gap-2">
                <span aria-hidden="true" className="inline-block h-3 w-3 shrink-0 rounded-sm" style={{ background: BAND_COLOURS[b.level] }} />
                <span className="text-slate-300">{b.label} <span className="font-mono text-white">{fmt(b.maxDistanceM)} m</span></span>
              </li>
            ))}
          </ul>
        </div>
        <div className={card}>
          <h3 className="mb-2 text-sm font-semibold text-cyan-300">Side view: height, tilt and blind zone</h3>
          <div className="overflow-hidden rounded-xl border border-slate-800"><SideView r={r} h={height} d={d} /></div>
        </div>
        <div className={card}>
          <h3 className="text-sm font-semibold text-cyan-300">Guidance</h3>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-200" aria-live="polite">
            {r.guidance.map((g) => <li key={g}>{g}</li>)}
          </ul>
          <h4 className="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-400">Assumptions</h4>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-xs text-slate-300">
            {r.assumptions.map((a) => <li key={a}>{a}</li>)}
          </ul>
          <p className="mt-3 text-sm text-slate-300">Estimates for planning only; every camera position is confirmed by a site survey.</p>
        </div>
      </div>
    </div>
  );
}
