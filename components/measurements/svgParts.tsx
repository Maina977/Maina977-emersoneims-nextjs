import type { ReactNode } from 'react';

/**
 * Drawing primitives for the measurement illustrations. Server components,
 * inline SVG, no JavaScript. Same palette as components/repair-centre.
 *
 * Every <text> here gets exactly one string child, built with a template
 * literal where it interpolates, so server and client markup always match.
 */

export const C = {
  bg: '#0f172a',
  panel: '#1e293b',
  edge: '#1e3a5f',
  line: '#334155',
  cyan: '#22d3ee',
  sky: '#38bdf8',
  text: '#e2e8f0',
  muted: '#94a3b8',
  red: '#ef4444',
  black: '#a3a3a3',
  green: '#34d399',
  amber: '#fbbf24',
  copper: '#d97706',
  hot: '#f97316',
};

const FONT = 'ui-sans-serif, system-ui, sans-serif';

export function T({
  x,
  y,
  s,
  size = 12,
  fill = C.text,
  anchor = 'start',
  weight,
  mono,
}: {
  x: number;
  y: number;
  s: string;
  size?: number;
  fill?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  mono?: boolean;
}) {
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={fill}
      textAnchor={anchor}
      fontWeight={weight}
      fontFamily={mono ? 'ui-monospace, SFMono-Regular, monospace' : FONT}
    >
      {`${s}`}
    </text>
  );
}

/** Straight arrow with a drawn head (no <marker>, so no duplicate ids on a page). */
export function Arrow({ x1, y1, x2, y2, color = C.cyan, w = 2 }: { x1: number; y1: number; x2: number; y2: number; color?: string; w?: number }) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const h = 8;
  const p1 = `${x2},${y2}`;
  const p2 = `${x2 - h * Math.cos(a - 0.4)},${y2 - h * Math.sin(a - 0.4)}`;
  const p3 = `${x2 - h * Math.cos(a + 0.4)},${y2 - h * Math.sin(a + 0.4)}`;
  return (
    <g>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={w} />
      <polygon points={`${p1} ${p2} ${p3}`} fill={color} />
    </g>
  );
}

export function Lead({ d, color }: { d: string; color: 'red' | 'black' | string }) {
  const c = color === 'red' ? C.red : color === 'black' ? C.black : color;
  return <path d={d} stroke={c} strokeWidth={3} fill="none" strokeLinecap="round" />;
}

/** Probe tip: a short insulated body with a finger guard, ending at (x, y). */
export function Probe({ x, y, color, angle = -90 }: { x: number; y: number; color: 'red' | 'black'; angle?: number }) {
  const c = color === 'red' ? C.red : C.black;
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle + 90})`}>
      <line x1={0} y1={0} x2={0} y2={-6} stroke={C.text} strokeWidth={2} />
      <rect x={-3} y={-30} width={6} height={24} rx={2} fill={c} />
      <rect x={-6} y={-12} width={12} height={3} rx={1} fill={c} />
    </g>
  );
}

export function Terminal({ x, y, label, r = 9, fill = C.copper }: { x: number; y: number; label: string; r?: number; fill?: string }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={fill} stroke={C.text} strokeWidth={1} />
      <T x={x} y={y + r + 14} s={label} anchor="middle" size={12} weight={700} />
    </g>
  );
}

export function Box({ x, y, w, h, label, stroke = C.edge, fill = C.panel, size = 12 }: { x: number; y: number; w: number; h: number; label?: string; stroke?: string; fill?: string; size?: number }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={8} fill={fill} stroke={stroke} strokeWidth={1.5} />
      {label ? <T x={x + w / 2} y={y + 18} s={label} anchor="middle" size={size} fill={C.muted} /> : null}
    </g>
  );
}

export interface MeterProps {
  x: number;
  y: number;
  w?: number;
  h?: number;
  display: string;
  dial: string[];
  selected: number;
  jacks: { label: string; lead?: 'red' | 'black' }[];
  caption?: string;
  button?: string;
}

/** A handheld meter: display, rotary dial with labelled positions, jacks along the bottom. */
export function Meter({ x, y, w = 150, h = 230, display, dial, selected, jacks, caption, button }: MeterProps) {
  const cx = x + w / 2;
  const cy = y + 120;
  const R = 30;
  const n = dial.length;
  const start = -150;
  const span = 120;
  const ang = (i: number) => ((start + (n === 1 ? 0 : (span * i) / (n - 1))) * Math.PI) / 180;
  const sel = ang(selected);
  const jy = y + h - 26;
  const jx = (i: number) => x + ((i + 1) * w) / (jacks.length + 1);
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={14} fill="#111827" stroke={C.amber} strokeWidth={2} />
      <rect x={x + 14} y={y + 14} width={w - 28} height={44} rx={4} fill="#0b2530" stroke={C.edge} />
      <T x={x + w - 22} y={y + 45} s={display} anchor="end" size={20} fill={C.cyan} mono weight={700} />
      {button ? (
        <g>
          <rect x={x + 14} y={y + 64} width={50} height={16} rx={4} fill={C.panel} stroke={C.cyan} />
          <T x={x + 39} y={y + 76} s={button} anchor="middle" size={10} fill={C.cyan} weight={700} />
        </g>
      ) : null}
      <circle cx={cx} cy={cy} r={R} fill={C.panel} stroke={C.line} strokeWidth={2} />
      <line x1={cx} y1={cy} x2={cx + (R - 6) * Math.cos(sel)} y2={cy + (R - 6) * Math.sin(sel)} stroke={C.amber} strokeWidth={4} strokeLinecap="round" />
      {dial.map((d, i) => {
        const a = ang(i);
        const tx = cx + (R + 16) * Math.cos(a);
        const ty = cy + (R + 16) * Math.sin(a) + 4;
        return <T key={d} x={tx} y={ty} s={d} anchor="middle" size={10} fill={i === selected ? C.amber : C.muted} weight={i === selected ? 700 : 400} />;
      })}
      {jacks.map((j, i) => (
        <g key={j.label}>
          <circle cx={jx(i)} cy={jy} r={7} fill="#000" stroke={j.lead === 'red' ? C.red : j.lead === 'black' ? C.black : C.line} strokeWidth={2} />
          <T x={jx(i)} y={jy + 20} s={j.label} anchor="middle" size={9} fill={C.muted} />
        </g>
      ))}
      {caption ? <T x={cx} y={y - 8} s={caption} anchor="middle" size={11} fill={C.muted} /> : null}
    </g>
  );
}

/** x position of jack i on a Meter, for drawing leads out of it. */
export function jackX(x: number, w: number, count: number, i: number) {
  return x + ((i + 1) * w) / (count + 1);
}

export function Tick({ x, y, ok }: { x: number; y: number; ok: boolean }) {
  return ok ? (
    <path d={`M${x - 8} ${y} l6 6 l12 -12`} stroke={C.green} strokeWidth={3} fill="none" />
  ) : (
    <g stroke={C.red} strokeWidth={3}>
      <line x1={x - 7} y1={y - 7} x2={x + 7} y2={y + 7} />
      <line x1={x + 7} y1={y - 7} x2={x - 7} y2={y + 7} />
    </g>
  );
}

export function Fig({ id, title, description, w, h, children }: { id: string; title: string; description: string; w: number; h: number; children: ReactNode }) {
  return (
    <figure className="rounded-xl border border-slate-700 bg-slate-900/40 p-3">
      <svg viewBox={`0 0 ${w} ${h}`} width="100%" style={{ maxWidth: '100%', height: 'auto' }} role="img" aria-labelledby={`${id}-t ${id}-d`}>
        <title id={`${id}-t`}>{`${title}`}</title>
        <desc id={`${id}-d`}>{`${description}`}</desc>
        <rect x={0} y={0} width={w} height={h} rx={10} fill={C.bg} />
        {children}
      </svg>
      <figcaption className="mt-2 text-sm text-slate-300">{`${title}`}</figcaption>
    </figure>
  );
}
