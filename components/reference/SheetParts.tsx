/**
 * Building blocks for the equipment drawing sheets (owner 2026-12-16: labelled equipment drawings with elevations,
 * exploded views, component details, formulas, worked examples and key points). Original drawings, light "drawing
 * sheet" style. Server components: inline SVG with <title> and written captions; text cards are plain HTML so every
 * formula and number reads without images.
 */
import type { ReactNode } from 'react';

export const INK = '#1e293b', LBL = '#1d4ed8', PAPER = '#ffffff', MUTED = '#64748b';
export const STEEL = '#e2e8f0', STEEL2 = '#cbd5e1', STEEL3 = '#94a3b8', COPPER = '#c2410c', SPDRED = '#dc2626';
/** IEC 60445 conductor colours. */
export const L1 = '#92400e', L2 = '#111827', L3 = '#6b7280', NEU = '#2563eb', PEG = '#16a34a', PEY = '#facc15';
export const FONT = 'ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif';

export function Sheet({ id, title, sub, children }: { id: string; title: string; sub: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="my-8 overflow-hidden rounded-2xl border border-slate-300 bg-white text-slate-800 shadow-lg scroll-mt-24">
      <div className="bg-gradient-to-r from-blue-900 via-blue-800 to-blue-900 px-5 py-4">
        <h3 id={`${id}-h`} className="text-xl md:text-2xl font-extrabold text-white">{title}</h3>
        <p className="mt-2 inline-block rounded-md bg-yellow-300 px-3 py-1 text-sm font-bold text-blue-950">{sub}</p>
      </div>
      <div className="space-y-5 p-4 md:p-6">{children}</div>
    </section>
  );
}

/** CSS for animated drawings: current flow along a path (class eqa-flow, eqa-flow-r reversed), blinking lamps
 *  (eqa-blink) and timed on/off phases of a 10 s cycle (eqa-p1 on 0-5 s, eqa-p2 on 5-10 s). Motion stops for
 *  visitors who ask the system for reduced motion. */
const ANIM_CSS = `.eqa-flow{stroke-dasharray:10 8;animation:eqa-f 1.1s linear infinite}.eqa-flow-r{stroke-dasharray:10 8;animation:eqa-f 1.1s linear infinite reverse}@keyframes eqa-f{to{stroke-dashoffset:-18}}.eqa-blink{animation:eqa-b 1.2s steps(2,start) infinite}@keyframes eqa-b{to{opacity:.25}}.eqa-p1{animation:eqa-1 10s steps(1,end) infinite}.eqa-p2{animation:eqa-2 10s steps(1,end) infinite}@keyframes eqa-1{0%{opacity:1}50%{opacity:.12}}@keyframes eqa-2{0%{opacity:.12}50%{opacity:1}}.eqa-q1,.eqa-q2,.eqa-q3,.eqa-q4{animation:8s steps(1,end) infinite}.eqa-q1{animation-name:eqa-q1}.eqa-q2{animation-name:eqa-q2}.eqa-q3{animation-name:eqa-q3}.eqa-q4{animation-name:eqa-q4}@keyframes eqa-q1{0%{opacity:1}25%{opacity:0}}@keyframes eqa-q2{0%{opacity:0}25%{opacity:1}50%{opacity:0}}@keyframes eqa-q3{0%{opacity:0}50%{opacity:1}75%{opacity:0}}@keyframes eqa-q4{0%{opacity:0}75%{opacity:1}}@media (prefers-reduced-motion:reduce){.eqa-flow,.eqa-flow-r,.eqa-blink,.eqa-p1,.eqa-p2,.eqa-q1,.eqa-q2,.eqa-q3,.eqa-q4{animation:none}}`;

export function Drawing({ id, title, caption, w, h, children, anim = false }: { id: string; title: string; caption: ReactNode; w: number; h: number; children: ReactNode; anim?: boolean }) {
  return (
    <figure className="rounded-xl border border-slate-200 bg-white p-2" id={id}>
      <svg viewBox={`0 0 ${w} ${h}`} className="h-auto w-full" role="img" aria-labelledby={`${id}-t`} fontFamily={FONT}>
        <title id={`${id}-t`}>{title}</title>
        <defs>
          <marker id={`${id}-ar`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" fill={INK} />
          </marker>
          <marker id={`${id}-lb`} viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6">
            <circle cx="5" cy="5" r="4" fill={LBL} />
          </marker>
        </defs>
        {anim && <style>{ANIM_CSS}</style>}
        <rect x={0} y={0} width={w} height={h} fill={PAPER} />
        {children}
      </svg>
      <figcaption className="mt-2 px-1 text-sm leading-relaxed text-slate-600"><strong className="text-slate-900">{title}.</strong> {caption}</figcaption>
    </figure>
  );
}

/** Label with a leader line ending in a dot on the part. Lines of text split on "\n". */
export function Callout({ id, x, y, tx, ty, t, a = 'start' }: { id: string; x: number; y: number; tx: number; ty: number; t: string; a?: 'start' | 'end' | 'middle' }) {
  const lines = t.split('\n');
  const lx = a === 'start' ? tx - 4 : a === 'end' ? tx + 4 : tx;
  const ly = a === 'middle' ? (ty < y ? ty + 6 + (lines.length - 1) * 17 : ty - 18) : ty - 5 + ((lines.length - 1) * 17) / 2;
  return (
    <g>
      <polyline points={`${lx},${ly} ${x},${y}`} fill="none" stroke={LBL} strokeWidth={1.4} markerEnd={`url(#${id}-lb)`} />
      {lines.map((l, i) => (
        <text key={i} x={tx} y={ty + i * 17} fill={LBL} fontSize={15} fontStyle="italic" fontWeight={600} textAnchor={a}>{l}</text>
      ))}
    </g>
  );
}

export function Tx({ x, y, t, fs = 13, c = INK, a = 'middle', b = false, i = false }: { x: number; y: number; t: string; fs?: number; c?: string; a?: 'start' | 'middle' | 'end'; b?: boolean; i?: boolean }) {
  return <text x={x} y={y} fill={c} fontSize={fs} textAnchor={a} fontWeight={b ? 700 : 400} fontStyle={i ? 'italic' : undefined}>{t}</text>;
}

/** Dimension line with arrows both ends and a label at the middle. */
export function Dim({ id, x1, y1, x2, y2, t }: { id: string; x1: number; y1: number; x2: number; y2: number; t: string }) {
  const vertical = x1 === x2;
  return (
    <g>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={MUTED} strokeWidth={1.2} markerStart={`url(#${id}-ar)`} markerEnd={`url(#${id}-ar)`} />
      <text x={vertical ? x1 - 8 : (x1 + x2) / 2} y={vertical ? (y1 + y2) / 2 + 5 : y1 - 6} fill={MUTED} fontSize={14} fontStyle="italic" fontWeight={700} textAnchor={vertical ? 'end' : 'middle'}>{t}</text>
    </g>
  );
}

/** Panel frame with a title tab, as on a drawing sheet. */
export function Panel({ x, y, w, h, t }: { x: number; y: number; w: number; h: number; t: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={10} fill="none" stroke={STEEL3} strokeWidth={1.4} />
      <rect x={x + 14} y={y - 12} width={t.length * 8.2 + 20} height={24} rx={6} fill="#eff6ff" stroke={STEEL3} />
      <text x={x + 24} y={y + 5} fill="#1e3a8a" fontSize={14} fontWeight={700} fontStyle="italic">{t}</text>
    </g>
  );
}

/** Green/yellow protective-earth conductor along a path. */
export function PeWire({ d, w = 5 }: { d: string; w?: number }) {
  return (
    <g fill="none" strokeLinecap="round">
      <path d={d} stroke={PEG} strokeWidth={w} />
      <path d={d} stroke={PEY} strokeWidth={w} strokeDasharray="7 7" />
    </g>
  );
}

/* ── HTML cards ────────────────────────────────────────────────────────────────────────────────── */

const TONES = {
  blue: 'bg-blue-700', green: 'bg-emerald-700', amber: 'bg-amber-600', red: 'bg-red-700', slate: 'bg-slate-700',
} as const;

export function Card({ title, tone = 'blue', children }: { title: string; tone?: keyof typeof TONES; children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
      <h4 className={`${TONES[tone]} px-4 py-2 text-base font-bold text-white`}>{title}</h4>
      <div className="space-y-2 p-4 text-[15px] leading-relaxed text-slate-800">{children}</div>
    </div>
  );
}

export function Formula({ children }: { children: ReactNode }) {
  return <div className="rounded-lg border-2 border-yellow-400 bg-yellow-50 px-4 py-3 font-mono text-[15px] font-semibold text-slate-900">{children}</div>;
}

export function Rows({ head, rows }: { head?: string[]; rows: (string | number)[][] }) {
  return (
    <table className="w-full border-collapse text-sm">
      {head && <thead><tr>{head.map((h) => <th key={h} className="border border-slate-300 bg-blue-100 px-2 py-1 text-left font-bold text-blue-950">{h}</th>)}</tr></thead>}
      <tbody>{rows.map((r, i) => <tr key={i} className={i % 2 ? 'bg-white' : 'bg-slate-50'}>{r.map((c, j) => <td key={j} className="border border-slate-300 px-2 py-1">{c}</td>)}</tr>)}</tbody>
    </table>
  );
}

export function Ticks({ items }: { items: ReactNode[] }) {
  return (
    <ul className="space-y-1.5">
      {items.map((t, i) => (
        <li key={i} className="flex gap-2"><span aria-hidden className="mt-0.5 inline-flex h-5 w-5 flex-none items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">✓</span><span>{t}</span></li>
      ))}
    </ul>
  );
}

export function Grid({ children }: { children: ReactNode }) {
  return <div className="grid gap-4 md:grid-cols-2">{children}</div>;
}

/** Format to fixed decimals with thousands separators. */
export function f(n: number, d = 1): string {
  return n.toLocaleString('en-GB', { minimumFractionDigits: d, maximumFractionDigits: d });
}

/** Moving dashes drawn over a pipe or wire to show what flows and which way (needs Drawing anim). */
export function Flow({ d, c = '#fde047', w = 1.8, reverse = false }: { d: string; c?: string; w?: number; reverse?: boolean }) {
  return <path d={d} fill="none" stroke={c} strokeWidth={w} strokeLinejoin="round" className={reverse ? 'eqa-flow-r' : 'eqa-flow'} />;
}
