'use client';

/**
 * Property planner (2026-12-05): property measurements → scaled plan of an electric fence with
 * zones, supports, signs, energiser, earth field, gates and suggested CCTV positions, plus a bill
 * of quantities without prices. Maths in lib/security/planner.ts (tested), which uses the tested
 * fenceMaterials / cctvStorage from lib/security/calculators.ts. No data leaves the browser.
 */
import { useId, useMemo, useState, type ReactNode } from 'react';
import { TYPICAL_BITRATE_MBPS, type FenceType } from '@/lib/security/calculators';
import {
  MAX_IRREGULAR_SIDES, materialsText, planProperty,
  type Codec, type PlannerResult, type PropertyShape, type Pt,
} from '@/lib/security/planner';

const fmt = (n: number, d = 0) => n.toLocaleString('en-KE', { maximumFractionDigits: d, minimumFractionDigits: d });
const card = 'rounded-2xl border border-cyan-500/20 bg-slate-950 p-4 sm:p-5';
const inp = 'mt-1 w-full min-w-0 rounded-md bg-black/60 border border-slate-600 px-2 py-1.5 text-white font-mono focus:border-cyan-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/50';
const ZONE_COLOURS = ['#fbbf24', '#f59e0b', '#fde68a', '#d97706', '#fcd34d', '#b45309'];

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

function Sel<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: Array<[T, string]> }) {
  const id = useId();
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="block text-sm text-slate-300">{label}</label>
      <select id={id} className={inp} value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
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

// ─── Plan drawing ────────────────────────────────────────────────────────────────────────────

function wedgePath(c: Pt, aimDeg: number, fovDeg: number, r: number): string {
  const a0 = ((aimDeg - fovDeg / 2) * Math.PI) / 180, a1 = ((aimDeg + fovDeg / 2) * Math.PI) / 180;
  const p0 = { x: c.x + r * Math.cos(a0), y: c.y + r * Math.sin(a0) };
  const p1 = { x: c.x + r * Math.cos(a1), y: c.y + r * Math.sin(a1) };
  return `M${c.x} ${c.y}L${p0.x} ${p0.y}A${r} ${r} 0 0 1 ${p1.x} ${p1.y}Z`;
}

const MAX_DRAWN_SUPPORTS = 2000;

function PlanSvg({ r }: { r: PlannerResult }) {
  const titleId = useId();
  if (r.vertices.length < 3) {
    return <p className="p-6 text-center text-sm text-slate-400">Enter the property measurements to see the plan.</p>;
  }
  const xs = r.vertices.map((v) => v.x), ys = r.vertices.map((v) => v.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const size = Math.max(maxX - minX, maxY - minY, 1);
  const pad = size * 0.14;
  const fs = size * 0.032;
  const dot = size * 0.0055;
  const cx = xs.reduce((a, b) => a + b, 0) / xs.length, cy = ys.reduce((a, b) => a + b, 0) / ys.length;
  const vb = `${minX - pad} ${minY - pad} ${maxX - minX + 2 * pad} ${maxY - minY + 2 * pad + fs * 1.6}`;
  const outline = r.vertices.map((v) => `${v.x},${v.y}`).join(' ');
  const supports = r.supports.slice(0, MAX_DRAWN_SUPPORTS);
  return (
    <svg viewBox={vb} width="100%" role="img" aria-labelledby={titleId} className="block h-auto w-full" preserveAspectRatio="xMidYMid meet">
      <title id={titleId}>{`Plan: perimeter ${fmt(r.perimeterM, 1)} m, ${r.gates.length} gate(s), ${r.zoneLengthsM.length} zone(s), ${r.cameras.length} camera(s)${r.toScale ? '' : ' (schematic, not to scale)'}`}</title>
      <rect x={minX - pad} y={minY - pad} width={maxX - minX + 2 * pad} height={maxY - minY + 2 * pad + fs * 1.6} fill="#020617" />
      <polygon points={outline} fill="#0f172a" stroke="#334155" strokeWidth={1} vectorEffect="non-scaling-stroke" />
      {/* camera views under everything else */}
      {r.cameras.map((c, i) => (
        <path key={`w${i}`} d={wedgePath(c, c.aimDeg, c.fovDeg, Math.max(c.rangeM, size * 0.08))} fill="#22d3ee" fillOpacity={0.12} stroke="#22d3ee" strokeOpacity={0.35} strokeWidth={0.75} vectorEffect="non-scaling-stroke" />
      ))}
      {/* fence by zone */}
      {r.zoneRuns.map((z, i) => (
        <polyline key={`z${i}`} points={z.points.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke={ZONE_COLOURS[z.zone % ZONE_COLOURS.length]} strokeWidth={3} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      ))}
      {/* gates: dashed under-gate HT cable */}
      {r.gates.map((g, i) => (
        <g key={`g${i}`}>
          <line x1={g.a.x} y1={g.a.y} x2={g.b.x} y2={g.b.y} stroke="#fbbf24" strokeWidth={1.25} strokeDasharray="4 3" vectorEffect="non-scaling-stroke" />
          <text x={g.centre.x} y={g.centre.y} dy={g.centre.y >= cy ? fs * 1.3 : -fs * 0.5} fontSize={fs * 0.85} fill="#fde68a" textAnchor="middle">{g.main ? 'Main gate' : 'Gate'}</text>
        </g>
      ))}
      {supports.map((p, i) => <circle key={`s${i}`} cx={p.x} cy={p.y} r={dot} fill="#e2e8f0" />)}
      {r.strainPosts.map((p, i) => <rect key={`st${i}`} x={p.x - dot * 1.8} y={p.y - dot * 1.8} width={dot * 3.6} height={dot * 3.6} fill="#f59e0b" stroke="#020617" strokeWidth={0.5} vectorEffect="non-scaling-stroke" />)}
      {r.signs.map((p, i) => <polygon key={`sg${i}`} points={`${p.x},${p.y - dot * 2.6} ${p.x + dot * 2.2},${p.y + dot * 1.4} ${p.x - dot * 2.2},${p.y + dot * 1.4}`} fill="#facc15" stroke="#020617" strokeWidth={0.5} vectorEffect="non-scaling-stroke" />)}
      {r.zoneSplits.map((p, i) => <circle key={`zs${i}`} cx={p.x} cy={p.y} r={dot * 2.6} fill="none" stroke="#f87171" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />)}
      {/* energiser, earth field, recorder */}
      {r.energiser ? (
        <g>
          <rect x={r.energiser.x - dot * 4} y={r.energiser.y - dot * 3} width={dot * 8} height={dot * 6} rx={dot} fill="#78350f" stroke="#fbbf24" strokeWidth={1} vectorEffect="non-scaling-stroke" />
          <path d={`M${r.energiser.x + dot * 0.6} ${r.energiser.y - dot * 2.4}L${r.energiser.x - dot * 1.2} ${r.energiser.y + dot * 0.3}H${r.energiser.x + dot * 0.3}L${r.energiser.x - dot * 0.6} ${r.energiser.y + dot * 2.4}L${r.energiser.x + dot * 1.4} ${r.energiser.y - dot * 0.4}H${r.energiser.x}Z`} fill="#fde047" />
        </g>
      ) : null}
      {r.earthSpikes.map((p, i) => (
        <g key={`e${i}`} stroke="#34d399" strokeWidth={1.25} vectorEffect="non-scaling-stroke">
          <line x1={p.x} y1={p.y - dot * 2} x2={p.x} y2={p.y + dot * 0.5} vectorEffect="non-scaling-stroke" />
          <line x1={p.x - dot * 1.6} y1={p.y + dot * 0.5} x2={p.x + dot * 1.6} y2={p.y + dot * 0.5} vectorEffect="non-scaling-stroke" />
          <line x1={p.x - dot} y1={p.y + dot * 1.3} x2={p.x + dot} y2={p.y + dot * 1.3} vectorEffect="non-scaling-stroke" />
        </g>
      ))}
      {r.recorder ? <rect x={r.recorder.x - dot * 3.5} y={r.recorder.y - dot * 2.5} width={dot * 7} height={dot * 5} rx={dot * 0.8} fill="#083344" stroke="#22d3ee" strokeWidth={1} vectorEffect="non-scaling-stroke" /> : null}
      {r.cameras.map((c, i) => (
        <g key={`c${i}`} transform={`translate(${c.x} ${c.y}) rotate(${c.aimDeg})`}>
          <rect x={-dot * 2.2} y={-dot * 1.4} width={dot * 3.6} height={dot * 2.8} rx={dot * 0.5} fill="#22d3ee" />
          <polygon points={`${dot * 1.4},${-dot * 0.9} ${dot * 2.8},${-dot * 1.6} ${dot * 2.8},${dot * 1.6} ${dot * 1.4},${dot * 0.9}`} fill="#67e8f9" />
        </g>
      ))}
      {/* dimension labels */}
      {r.sides.map((s) => {
        const mx = (s.from.x + s.to.x) / 2, my = (s.from.y + s.to.y) / 2;
        const dx = s.to.x - s.from.x, dy = s.to.y - s.from.y, l = Math.hypot(dx, dy) || 1;
        let nx = -dy / l, ny = dx / l;
        if (nx * (mx - cx) + ny * (my - cy) < 0) { nx = -nx; ny = -ny; }
        const off = fs * 1.7;
        return (
          <text key={`d${s.index}`} x={mx + nx * off} y={my + ny * off} dy={fs * 0.35} fontSize={fs} fill="#a5f3fc" textAnchor="middle" fontFamily="ui-monospace, monospace">
            {`${fmt(s.lengthM, s.lengthM < 100 ? 1 : 0)} m`}
          </text>
        );
      })}
      <text x={minX - pad + fs * 0.5} y={maxY + pad + fs * 1.1} fontSize={fs * 0.8} fill="#94a3b8">
        {r.toScale ? 'Plan to scale (no north). Indicative positions; confirmed by a site survey.' : 'Schematic, not to scale. Indicative positions; confirmed by a site survey.'}
      </text>
    </svg>
  );
}

function Legend({ zones, cctv }: { zones: number; cctv: boolean }) {
  const item = (sw: ReactNode, label: string) => (
    <li className="flex items-center gap-2"><svg viewBox="0 0 20 12" width="20" height="12" aria-hidden="true">{sw}</svg><span>{label}</span></li>
  );
  return (
    <ul className="mt-3 grid grid-cols-1 gap-x-4 gap-y-1 text-xs text-slate-300 sm:grid-cols-2">
      {Array.from({ length: Math.min(zones, 6) }, (_, z) => item(<line x1="1" y1="6" x2="19" y2="6" stroke={ZONE_COLOURS[z]} strokeWidth="3" />, `Live fence, zone ${z + 1}`))}
      {item(<line x1="1" y1="6" x2="19" y2="6" stroke="#fbbf24" strokeWidth="1.5" strokeDasharray="3 2" />, 'Gate opening with under-gate HT cable')}
      {item(<rect x="6" y="2" width="8" height="8" fill="#f59e0b" />, 'Strain / corner post')}
      {item(<circle cx="10" cy="6" r="2.5" fill="#e2e8f0" />, 'Intermediate support')}
      {item(<polygon points="10,1 15,11 5,11" fill="#facc15" />, 'Warning sign')}
      {zones > 1 ? item(<circle cx="10" cy="6" r="4" fill="none" stroke="#f87171" strokeWidth="1.5" />, 'Zone split point') : null}
      {item(<rect x="4" y="2" width="12" height="8" rx="1.5" fill="#78350f" stroke="#fbbf24" />, 'Energiser')}
      {item(<g stroke="#34d399" strokeWidth="1.5"><line x1="10" y1="1" x2="10" y2="7" /><line x1="5" y1="7" x2="15" y2="7" /><line x1="7" y1="10" x2="13" y2="10" /></g>, 'Earth spikes (earth field)')}
      {cctv ? item(<g><path d="M2 6L18 1V11Z" fill="#22d3ee" fillOpacity="0.25" /><rect x="1" y="4" width="6" height="4" fill="#22d3ee" /></g>, 'Camera and view (illustrative)') : null}
      {cctv ? item(<rect x="4" y="2" width="12" height="8" rx="1.5" fill="#083344" stroke="#22d3ee" />, 'Recorder (control point)') : null}
    </ul>
  );
}

// ─── Main component ──────────────────────────────────────────────────────────────────────────

type ShapeKind = PropertyShape['kind'];

export default function PropertyPlanner() {
  const [kind, setKind] = useState<ShapeKind>('rectangle');
  const [length, setLength] = useState(40);
  const [width, setWidth] = useState(30);
  const [cutL, setCutL] = useState(15);
  const [cutW, setCutW] = useState(10);
  const [sides, setSides] = useState<number[]>([30, 25, 40, 20, 35]);
  const [gates, setGates] = useState(1);
  const [gateWidth, setGateWidth] = useState(4);
  const [mainSide, setMainSide] = useState(2);
  const [fenceType, setFenceType] = useState<FenceType>('wall-top');
  const [strands, setStrands] = useState(6);
  const [zones, setZones] = useState(2);
  const [cctvOn, setCctvOn] = useState(true);
  const [resolution, setResolution] = useState<string>('4MP');
  const [codec, setCodec] = useState<Codec>('h265');
  const [days, setDays] = useState(30);
  const [copyMsg, setCopyMsg] = useState('');
  const [fallbackText, setFallbackText] = useState<string | null>(null);
  const cctvId = useId();

  const r = useMemo(() => {
    const shape: PropertyShape = kind === 'rectangle'
      ? { kind, lengthM: length, widthM: width }
      : kind === 'l-shape'
        ? { kind, lengthM: length, widthM: width, cutLengthM: cutL, cutWidthM: cutW }
        : { kind, sidesM: sides };
    return planProperty({
      shape, gates, gateWidthM: gateWidth, mainGateSide: mainSide, fenceType, strands, zones,
      includeCctv: cctvOn, resolution, codec, retentionDays: days,
    });
  }, [kind, length, width, cutL, cutW, sides, gates, gateWidth, mainSide, fenceType, strands, zones, cctvOn, resolution, codec, days]);

  const sideOptions: Array<[string, string]> = r.sides.map((s) => [String(s.index), `${s.label} (${fmt(s.lengthM, 1)} m)`]);
  const mainSideValue = String(Math.min(mainSide, Math.max(0, r.sides.length - 1)));

  const changeKind = (k: ShapeKind) => {
    setKind(k);
    setMainSide(k === 'rectangle' ? 2 : k === 'l-shape' ? 4 : 0);
  };

  const copy = async () => {
    const text = materialsText(r);
    setFallbackText(null);
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        setCopyMsg('Materials list copied.');
        return;
      }
      throw new Error('no clipboard');
    } catch {
      setFallbackText(text);
      setCopyMsg('Copying is not available here; select the text below and copy it.');
    }
  };

  return (
    <div data-testid="property-planner" className="text-slate-100">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        {/* Inputs */}
        <form className={`${card} grid min-w-0 gap-3`} onSubmit={(e) => e.preventDefault()} aria-label="Property measurements">
          <fieldset className="min-w-0">
            <legend className="mb-2 text-sm font-semibold text-cyan-300">Property shape</legend>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Property shape">
              {([['rectangle', 'Rectangle'], ['l-shape', 'L-shape'], ['irregular', 'Irregular']] as Array<[ShapeKind, string]>).map(([k, l]) => (
                <label key={k} className={`cursor-pointer rounded-full border px-3 py-1 text-sm focus-within:ring-2 focus-within:ring-cyan-400/60 ${kind === k ? 'border-cyan-400 bg-cyan-400/10 text-cyan-200' : 'border-slate-600 text-slate-300'}`}>
                  <input type="radio" name="pp-shape" value={k} checked={kind === k} onChange={() => changeKind(k)} className="sr-only" />{l}
                </label>
              ))}
            </div>
          </fieldset>
          {kind !== 'irregular' ? (
            <div className="grid grid-cols-2 gap-3">
              <Num label={kind === 'l-shape' ? 'Overall length (m)' : 'Length (m)'} value={length} onChange={setLength} max={5000} step={0.5} />
              <Num label={kind === 'l-shape' ? 'Overall width (m)' : 'Width (m)'} value={width} onChange={setWidth} max={5000} step={0.5} />
              {kind === 'l-shape' ? <>
                <Num label="Cut-out length (m)" value={cutL} onChange={setCutL} max={5000} step={0.5} />
                <Num label="Cut-out width (m)" value={cutW} onChange={setCutW} max={5000} step={0.5} />
              </> : null}
            </div>
          ) : (
            <fieldset className="min-w-0">
              <legend className="text-sm text-slate-300">Side lengths in order round the boundary (m)</legend>
              <div className="mt-1 grid grid-cols-2 gap-2">
                {sides.map((s, i) => (
                  <Num key={i} label={`Side ${i + 1}`} value={s} max={5000} step={0.5} onChange={(n) => setSides((prev) => prev.map((p, j) => (j === i ? n : p)))} />
                ))}
              </div>
              <div className="mt-2 flex gap-2">
                <button type="button" className="rounded-md border border-cyan-500/40 px-3 py-1 text-sm text-cyan-200 disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400" disabled={sides.length >= MAX_IRREGULAR_SIDES} onClick={() => setSides((p) => [...p, 20])}>Add side</button>
                <button type="button" className="rounded-md border border-slate-600 px-3 py-1 text-sm text-slate-300 disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400" disabled={sides.length <= 3} onClick={() => setSides((p) => p.slice(0, -1))}>Remove last side</button>
              </div>
              <p className="mt-1 text-xs text-slate-400">Drawn as a schematic, not to scale; up to {MAX_IRREGULAR_SIDES} sides.</p>
            </fieldset>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Num label="Number of gates" value={gates} onChange={(n) => setGates(Math.round(n))} max={20} />
            <Num label="Gate width each (m)" value={gateWidth} onChange={setGateWidth} max={50} step={0.5} />
          </div>
          {sideOptions.length ? <Sel label="Main gate is on" value={mainSideValue} onChange={(v) => setMainSide(Number(v))} options={sideOptions} /> : null}
          <Sel<FenceType> label="Fence type" value={fenceType} onChange={setFenceType} options={[['wall-top', 'Wall-top (on an existing wall)'], ['free-standing', 'Free-standing (own posts)']]} />
          <div className="grid grid-cols-2 gap-3">
            <Num label="Strands" value={strands} onChange={(n) => setStrands(Math.max(1, Math.round(n)))} min={1} max={40} />
            <Num label="Alarm zones" value={zones} onChange={(n) => setZones(Math.max(1, Math.round(n)))} min={1} max={32} />
          </div>
          <div className="flex items-center gap-2 pt-1">
            <input id={cctvId} type="checkbox" checked={cctvOn} onChange={(e) => setCctvOn(e.target.checked)} className="h-4 w-4 accent-cyan-400" />
            <label htmlFor={cctvId} className="text-sm text-slate-200">Include CCTV</label>
          </div>
          {cctvOn ? (
            <div className="grid grid-cols-2 gap-3">
              <Sel label="Camera resolution" value={resolution} onChange={setResolution} options={Object.entries(TYPICAL_BITRATE_MBPS).map(([k, v]) => [k, v.label])} />
              <Sel<Codec> label="Compression" value={codec} onChange={setCodec} options={[['h265', 'H.265'], ['h264', 'H.264']]} />
              <Num label="Days of footage kept" value={days} onChange={setDays} max={365} />
            </div>
          ) : null}
        </form>

        {/* Plan */}
        <div className={`${card} min-w-0`}>
          <h3 className="mb-2 text-sm font-semibold text-cyan-300">Site plan</h3>
          <div className="overflow-hidden rounded-xl border border-slate-800"><PlanSvg r={r} /></div>
          <Legend zones={r.zoneLengthsM.length || 1} cctv={cctvOn} />
          {r.warnings.length ? (
            <ul className="mt-3 space-y-1 rounded-lg border border-red-500/40 bg-red-500/10 p-2 text-xs text-red-200" role="status">
              {r.warnings.map((w) => <li key={w}>{w}</li>)}
            </ul>
          ) : null}
          <dl className="mt-3 text-sm">
            <Out label="Perimeter" value={`${fmt(r.perimeterM, 1)} m`} strong />
            <Out label="Area" value={r.areaM2 != null ? `${fmt(r.areaM2, 0)} m²` : 'Not calculated (schematic)'} />
            <Out label="Corners" value={fmt(r.corners)} />
            <Out label="Gate openings" value={`${fmt(r.gates.length)} (${fmt(r.totalGateWidthM, 1)} m)`} />
            <Out label="Electrified length" value={`${fmt(r.electrifiedM, 1)} m`} strong />
            {r.zoneLengthsM.length > 1 ? <Out label="Each zone" value={`${fmt(r.zoneLengthsM[0], 1)} m`} /> : null}
            {r.cctv ? <Out label="Suggested cameras" value={fmt(r.cctv.cameras)} /> : null}
          </dl>
        </div>
      </div>

      {/* Materials */}
      <div className={`${card} mt-5`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-cyan-300">Estimated materials (no prices)</h3>
          <button type="button" onClick={copy} className="rounded-lg border border-cyan-400/60 bg-cyan-400/10 px-3 py-1.5 text-sm text-cyan-100 hover:bg-cyan-400/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400">Copy materials list</button>
        </div>
        <p className="mt-1 text-xs text-slate-400" aria-live="polite">{copyMsg}</p>
        {fallbackText ? (
          <label className="mt-2 block text-xs text-slate-300">Materials list
            <textarea readOnly value={fallbackText} rows={8} className={`${inp} text-xs`} onFocus={(e) => e.currentTarget.select()} />
          </label>
        ) : null}
        <div className="mt-3 grid gap-5 md:grid-cols-2">
          {(['Electric fence', 'CCTV'] as const).map((sec) => {
            const items = r.bom.filter((b) => b.section === sec);
            if (!items.length) return null;
            return (
              <div key={sec} className="min-w-0">
                <h4 className={`mb-1 text-xs font-semibold uppercase tracking-wide ${sec === 'CCTV' ? 'text-cyan-300' : 'text-amber-300'}`}>{sec}</h4>
                <table className="w-full table-fixed text-sm">
                  <thead className="sr-only"><tr><th scope="col">Item</th><th scope="col">Quantity</th></tr></thead>
                  <tbody>
                    {items.map((b) => (
                      <tr key={b.item} className="border-b border-slate-800 align-top">
                        <td className="py-1.5 pr-2 text-slate-300 break-words">{b.item}{b.note ? <span className="block text-xs text-slate-500">{b.note}</span> : null}</td>
                        <td className="w-28 py-1.5 text-right font-mono text-white">{fmt(b.qty)} {b.unit}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          })}
        </div>
        {r.cctv ? (
          <p className="mt-3 text-xs text-slate-400">
            Storage: <span className="font-mono text-cyan-300">{fmt(r.cctv.storage.withAllowanceTB, 2)} TB</span> with spare capacity
            ({fmt(r.cctv.storage.dailyGB, 1)} GB a day). Remote viewing of all cameras at full quality needs about {fmt(r.cctv.storage.remoteViewAllMbps, 1)} Mbps upload.
          </p>
        ) : null}
        <h4 className="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-400">Assumptions</h4>
        <ul className="mt-1 list-disc space-y-1 pl-5 text-xs text-slate-300">
          {r.assumptions.map((a) => <li key={a}>{a}</li>)}
        </ul>
        <p className="mt-3 text-sm text-slate-300">
          Estimates for planning and quotation requests only, not an installation design. Every quantity and position is confirmed by a site survey.
        </p>
      </div>
    </div>
  );
}
