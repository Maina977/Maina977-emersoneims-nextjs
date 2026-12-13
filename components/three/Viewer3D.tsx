'use client';

/**
 * 3D drawings viewer (Plant Oracle 2026-12-13, shared with the Marine Oracle): pick a model, turn it
 * through 360 degrees, explode it, filter it by system, watch it work, and click any part (in the
 * drawing or the list) to see what it is and what it does. three.js and each model load only when
 * needed. Each tool passes its own model list through a small client wrapper (Machine3D, Marine3D),
 * because the loader functions cannot cross from a server page.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ModelEntry } from '@/lib/plant-oracle/three/loaders';
import type { Model3D, SystemId } from '@/lib/plant-oracle/three/types';
import { SYSTEM_LABEL, SYSTEM_COLOUR } from '@/lib/plant-oracle/three/types';
import type { ViewerApi } from '@/lib/plant-oracle/three/viewer';

const btn = 'rounded border border-white/15 px-3 py-1.5 text-sm text-gray-200 hover:border-amber-400 disabled:opacity-40';

function webglAvailable(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch { return false; }
}

export interface Viewer3DProps {
  entries: readonly ModelEntry[];
  initial: string;
  /** Labels for the two groups in the model menu and for the menu itself. */
  groups?: { machine: string; system: string; menu: string };
}

export default function Viewer3D({ entries, initial, groups = { machine: 'Machines', system: 'Systems', menu: 'Machine or system' } }: Viewer3DProps) {
  const MODEL_ENTRIES = entries;
  const [modelId, setModelId] = useState(initial);
  const [model, setModel] = useState<Model3D | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'no-webgl' | 'error'>('idle');
  const [selected, setSelected] = useState<string | null>(null);
  const [system, setSystem] = useState<SystemId | 'all'>('all');
  const [explode, setExplode] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [rotating, setRotating] = useState(true);
  const [labels, setLabels] = useState(true);
  const [visible, setVisible] = useState(false);
  /** Strip-down step: 0 = assembled; k = the k-th step's parts are being lifted out. */
  const [stripStep, setStripStep] = useState(0);
  const wrap = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const api = useRef<ViewerApi | null>(null);

  // Follow #model links from the page and the parts lists.
  useEffect(() => {
    const fromHash = () => {
      const h = decodeURIComponent(window.location.hash.slice(1)).replace(/^view-/, '');
      if (MODEL_ENTRIES.some((m) => m.id === h)) {
        setModelId(h);
        if (window.location.hash.startsWith('#view-')) wrap.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    };
    fromHash();
    window.addEventListener('hashchange', fromHash);
    return () => window.removeEventListener('hashchange', fromHash);
  }, [MODEL_ENTRIES]);

  // Load three.js only once the viewer is on screen.
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') { setVisible(true); return; }
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setVisible(true); io.disconnect(); } }, { rootMargin: '200px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!visible || !stage.current) return;
    if (!webglAvailable()) { setStatus('no-webgl'); return; }
    let cancelled = false;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    setStatus('loading');
    setSelected(null); setSystem('all'); setExplode(0); setStripStep(0);
    setPlaying(!reduced); setRotating(!reduced);
    const entry = MODEL_ENTRIES.find((m) => m.id === modelId) ?? MODEL_ENTRIES[0];
    Promise.all([import('@/lib/plant-oracle/three/viewer'), entry.load()])
      .then(([{ createViewer }, m]) => {
        if (cancelled || !stage.current) return;
        api.current?.dispose();
        api.current = createViewer(stage.current, m, { reducedMotion: reduced, onSelect: (id) => setSelected(id) });
        setModel(m);
        setStatus('ready');
      })
      .catch(() => { if (!cancelled) setStatus('error'); });
    return () => { cancelled = true; };
  }, [modelId, visible, MODEL_ENTRIES]);

  useEffect(() => () => { api.current?.dispose(); api.current = null; }, []);

  const systems = useMemo(() => (model ? [...new Set(model.parts.map((p) => p.sys))] : []), [model]);
  const pick = useCallback((id: string | null) => { setSelected(id); api.current?.select(id); }, []);
  const sel = model?.parts.find((p) => p.id === selected);
  const strip = model?.strip ?? [];
  const goStrip = useCallback((k: number) => {
    const n = model?.strip?.length ?? 0;
    const step = Math.max(0, Math.min(n, k));
    setStripStep(step);
    if (step > 0) { setExplode(0); api.current?.setExplode(0); }
    if (!model?.strip || step === 0) { api.current?.setStrip(null); return; }
    const removed = model.strip.slice(0, step - 1).flatMap((s) => s.parts);
    api.current?.setStrip(removed, model.strip[step - 1].parts);
  }, [model]);
  const partName = (id: string) => model?.parts.find((p) => p.id === id)?.name ?? id;
  const selN = model && sel ? model.parts.indexOf(sel) + 1 : 0;

  return (
    <div ref={wrap} className="rounded-lg border border-white/10 bg-black/20 p-4">
      <div className="flex flex-wrap items-end gap-3 mb-3">
        <label className="text-sm text-gray-300">
          <span className="block mb-1">{groups.menu}</span>
          <select value={modelId} onChange={(e) => setModelId(e.target.value)} className="rounded border border-white/15 bg-slate-900 px-2 py-1.5 text-white">
            <optgroup label={groups.machine}>
              {MODEL_ENTRIES.filter((m) => m.kind === 'machine').map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
            </optgroup>
            <optgroup label={groups.system}>
              {MODEL_ENTRIES.filter((m) => m.kind === 'system').map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
            </optgroup>
          </select>
        </label>
        <label className="text-sm text-gray-300">
          <span className="block mb-1">Show</span>
          <select value={system} disabled={status !== 'ready'} onChange={(e) => { const s = e.target.value as SystemId | 'all'; setSystem(s); api.current?.setSystem(s); if (sel && s !== 'all' && sel.sys !== s) setSelected(null); }} className="rounded border border-white/15 bg-slate-900 px-2 py-1.5 text-white">
            <option value="all">All systems</option>
            {systems.map((s) => <option key={s} value={s}>{SYSTEM_LABEL[s]}</option>)}
          </select>
        </label>
        <label className="text-sm text-gray-300">
          <span className="block mb-1">Explode: {Math.round(explode * 100)} %</span>
          <input type="range" min={0} max={1} step={0.05} value={explode} disabled={status !== 'ready'} onChange={(e) => { const f = Number(e.target.value); setExplode(f); api.current?.setExplode(f); if (stripStep) { setStripStep(0); api.current?.setStrip(null); } }} className="w-40 accent-amber-400" />
        </label>
        <button type="button" className={btn} disabled={status !== 'ready'} onClick={() => { setPlaying(!playing); api.current?.setPlaying(!playing); }}>{playing ? 'Pause animation' : 'Play animation'}</button>
        <button type="button" className={btn} disabled={status !== 'ready'} onClick={() => { setRotating(!rotating); api.current?.setAutoRotate(!rotating); }}>{rotating ? 'Stop turning' : 'Turn 360°'}</button>
        <button type="button" className={btn} disabled={status !== 'ready'} onClick={() => { setLabels(!labels); api.current?.setLabels(!labels); }}>{labels ? 'Hide numbers' : 'Show numbers'}</button>
        <button type="button" className={btn} disabled={status !== 'ready'} onClick={() => api.current?.resetView()}>Reset view</button>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div>
          <div className="relative h-[360px] md:h-[520px] w-full overflow-hidden rounded bg-[#0b1220]">
            {/* The viewer owns this element's children; React renders nothing inside it. */}
            <div ref={stage} className="absolute inset-0" />
            {status !== 'ready' && (
              <p className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-gray-400">
                {status === 'no-webgl' ? 'This browser cannot show 3D drawings (WebGL is off or not supported). The parts list below still names every part.'
                  : status === 'error' ? 'The 3D drawing did not load. Check the connection and choose the drawing again.'
                    : 'Loading the 3D drawing…'}
              </p>
            )}
          </div>
          <p className="mt-2 text-xs text-gray-500">Drag to turn, scroll or pinch to zoom, click a part to name it. Numbers in the drawing match the list. Our own simplified drawing, not to scale: the maker&apos;s manual shows the exact arrangement.</p>
          {model && <p className="mt-3 text-sm text-gray-300 max-w-3xl">{model.intro}</p>}
          {strip.length > 0 && (
            <div className="mt-4 rounded border border-amber-400/30 bg-amber-400/5 p-3" data-strip-panel>
              <p className="text-sm font-semibold text-amber-300">Strip-down and assembly, step by step</p>
              <p className="mt-1 text-xs text-gray-400">Next lifts out the next parts in workshop order; Back puts them back, which is the assembly order.</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <button type="button" className={btn} disabled={status !== 'ready' || stripStep === 0} onClick={() => goStrip(stripStep - 1)}>Back (assemble)</button>
                <button type="button" className={btn} disabled={status !== 'ready' || stripStep === strip.length} onClick={() => goStrip(stripStep + 1)}>Next (strip)</button>
                <button type="button" className={btn} disabled={status !== 'ready' || stripStep === 0} onClick={() => goStrip(0)}>Assembled</button>
                <span className="text-xs text-gray-400" aria-live="polite">{stripStep === 0 ? `Assembled. ${strip.length} steps.` : `Step ${stripStep} of ${strip.length}`}</span>
              </div>
              {stripStep > 0 && (
                <div className="mt-2 text-sm text-gray-200">
                  <p className="font-medium text-white">Off: {strip[stripStep - 1].parts.map(partName).join(', ')}</p>
                  <p className="mt-1">{strip[stripStep - 1].text}</p>
                </div>
              )}
              <details className="mt-2 text-sm text-gray-300">
                <summary className="cursor-pointer text-amber-300">All steps</summary>
                <ol className="mt-2 list-decimal pl-5 space-y-1">
                  {strip.map((s, i) => <li key={i}><button type="button" className="text-left hover:text-white" onClick={() => goStrip(i + 1)}><span className="font-medium">{s.parts.map(partName).join(', ')}:</span> {s.text}</button></li>)}
                </ol>
              </details>
            </div>
          )}
        </div>

        <div>
          {sel ? (
            <div className="mb-3 rounded border border-amber-400/40 bg-amber-400/5 p-3">
              <p className="text-xs uppercase tracking-wider" style={{ color: SYSTEM_COLOUR[sel.sys] }}>{SYSTEM_LABEL[sel.sys]}</p>
              <p className="font-semibold text-white">{selN}. {sel.name}</p>
              <p className="mt-1 text-sm text-gray-300">{sel.does}</p>
              <button type="button" className="mt-2 text-xs text-amber-300 underline" onClick={() => pick(null)}>Clear</button>
            </div>
          ) : (
            <p className="mb-3 text-sm text-gray-400">Click a part in the drawing or in the list.</p>
          )}
          {model && (
            <ol className="max-h-[420px] overflow-y-auto pr-1 text-sm space-y-0.5">
              {model.parts.map((p, i) => {
                const dim = system !== 'all' && p.sys !== system;
                return (
                  <li key={p.id}>
                    <button type="button" disabled={dim} onClick={() => pick(selected === p.id ? null : p.id)}
                      className={`flex w-full items-start gap-2 rounded px-2 py-1 text-left ${selected === p.id ? 'bg-amber-400/15 text-white' : 'text-gray-300 hover:bg-white/5'} ${dim ? 'opacity-30' : ''}`}>
                      <span className="mt-0.5 inline-block min-w-[1.6rem] rounded-full px-1 text-center text-[11px] font-semibold text-slate-950" style={{ background: SYSTEM_COLOUR[p.sys] }}>{i + 1}</span>
                      <span>{p.name}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </div>
    </div>
  );
}
