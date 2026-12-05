/**
 * Shared primitives for the security (electric fence + CCTV) illustration library.
 * Server-safe: no hooks, no 'use client'. Every illustration renders one <svg> with
 * role="img", a <title> and a <desc>, and ids derived from a per-component prefix
 * (override with the `idPrefix` prop when the same illustration appears twice on a page).
 */
import type { ReactNode } from 'react';

export const C = {
  cyan: '#22d3ee',
  cyanDeep: '#0e7490',
  amber: '#f59e0b',
  yellow: '#facc15',
  red: '#ef4444',
  slate: '#94a3b8',
  slateLight: '#cbd5e1',
  slateMid: '#64748b',
  slateDark: '#334155',
  emerald: '#34d399',
  panel: '#0b1220',
  panel2: '#111827',
  ink: '#05080d',
  black: '#0a0a0a',
} as const;

export interface IllustrationProps {
  className?: string;
  /** Prefix for internal ids (title/desc/gradients). Pass a unique value if rendered twice. */
  idPrefix?: string;
}

/** Round to one decimal so generated coordinates stay tidy. */
export const r1 = (n: number): number => Math.round(n * 10) / 10;

/** url(#prefix-name) reference to a shared <defs> entry. */
export const ref = (id: string, name: string): string => `url(#${id}-${name})`;

const FONT = "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif";
export const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

interface FrameProps {
  id: string;
  width: number;
  height: number;
  title: string;
  desc: string;
  className?: string;
  /** Draw a faint blueprint grid behind the drawing (diagrams). */
  grid?: boolean;
  extraDefs?: ReactNode;
  children: ReactNode;
}

export function Frame({ id, width, height, title, desc, className, grid, extraDefs, children }: FrameProps) {
  const arrow = (name: string, color: string) => (
    <marker
      id={`${id}-${name}`}
      viewBox="0 0 10 10"
      refX="9"
      refY="5"
      markerWidth="7"
      markerHeight="7"
      orient="auto-start-reverse"
    >
      <path d="M0 0 L10 5 L0 10 z" fill={color} />
    </marker>
  );
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${width} ${height}`}
      width="100%"
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-labelledby={`${id}-title ${id}-desc`}
      className={className}
      style={{ display: 'block', width: '100%', height: 'auto' }}
      fontFamily={FONT}
    >
      <title id={`${id}-title`}>{title}</title>
      <desc id={`${id}-desc`}>{desc}</desc>
      <defs>
        <linearGradient id={`${id}-metal`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e2e8f0" />
          <stop offset="0.45" stopColor="#94a3b8" />
          <stop offset="1" stopColor="#334155" />
        </linearGradient>
        <linearGradient id={`${id}-metalH`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#475569" />
          <stop offset="0.4" stopColor="#e2e8f0" />
          <stop offset="1" stopColor="#475569" />
        </linearGradient>
        <linearGradient id={`${id}-panel`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1e293b" />
          <stop offset="1" stopColor="#0b1220" />
        </linearGradient>
        <linearGradient id={`${id}-dark`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#334155" />
          <stop offset="1" stopColor="#0f172a" />
        </linearGradient>
        <radialGradient id={`${id}-glass`} cx="0.35" cy="0.35" r="0.75">
          <stop offset="0" stopColor="#a5f3fc" />
          <stop offset="0.35" stopColor="#22d3ee" />
          <stop offset="1" stopColor="#083344" />
        </radialGradient>
        <radialGradient id={`${id}-redglow`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fecaca" />
          <stop offset="0.4" stopColor="#ef4444" />
          <stop offset="1" stopColor="#ef4444" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-soil`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1c1917" />
          <stop offset="1" stopColor="#0c0a09" stopOpacity="0.4" />
        </linearGradient>
        <filter id={`${id}-glow`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <pattern id={`${id}-grid`} width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M20 0 L0 0 0 20" fill="none" stroke="#22d3ee" strokeOpacity="0.07" strokeWidth="1" />
        </pattern>
        <pattern id={`${id}-hatch`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="6" stroke="#64748b" strokeOpacity="0.5" strokeWidth="1.5" />
        </pattern>
        {arrow('a-cyan', C.cyan)}
        {arrow('a-amber', C.amber)}
        {arrow('a-emerald', C.emerald)}
        {arrow('a-slate', C.slateLight)}
        {arrow('a-red', C.red)}
        {arrow('a-yellow', C.yellow)}
        {extraDefs}
      </defs>
      {grid ? <rect x="0" y="0" width={width} height={height} fill={ref(id, 'grid')} /> : null}
      {children}
    </svg>
  );
}

const ARROW_FOR: Record<string, string> = {
  [C.cyan]: 'a-cyan',
  [C.amber]: 'a-amber',
  [C.emerald]: 'a-emerald',
  [C.slateLight]: 'a-slate',
  [C.slate]: 'a-slate',
  [C.red]: 'a-red',
  [C.yellow]: 'a-yellow',
};

interface TProps {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  fill?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  mono?: boolean;
  transform?: string;
  spacing?: number;
}

/** Text label. Default 12 viewBox units, never below 11. */
export function T({ x, y, children, size = 12, fill = C.slateLight, anchor = 'start', weight = 500, mono, transform, spacing }: TProps) {
  return (
    <text
      x={x}
      y={y}
      fontSize={Math.max(11, size)}
      fill={fill}
      textAnchor={anchor}
      fontWeight={weight}
      fontFamily={mono ? MONO : undefined}
      transform={transform}
      letterSpacing={spacing}
    >
      {children}
    </text>
  );
}

/** Multi-line label: each string on its own line (line height 13–15). */
export function Lines({ x, y, lines, size = 12, fill = C.slateLight, anchor = 'start', weight = 500 }: {
  x: number;
  y: number;
  lines: string[];
  size?: number;
  fill?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
}) {
  const s = Math.max(11, size);
  return (
    <text x={x} y={y} fontSize={s} fill={fill} textAnchor={anchor} fontWeight={weight}>
      {lines.map((l, i) => (
        <tspan key={l + i} x={x} dy={i === 0 ? 0 : s + 2}>
          {l}
        </tspan>
      ))}
    </text>
  );
}

/** Dimension line with arrowheads at both ends and an optional label. */
export function Dim({ id, x1, y1, x2, y2, label, lx, ly, anchor = 'middle', color = C.slateLight, rotate }: {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  label?: string;
  lx?: number;
  ly?: number;
  anchor?: 'start' | 'middle' | 'end';
  color?: string;
  /** Rotate the label (degrees) about its anchor point, e.g. -90 for vertical dimensions. */
  rotate?: number;
}) {
  const tx = lx ?? (x1 + x2) / 2;
  const ty = ly ?? (y1 + y2) / 2 - 5;
  return (
    <g>
      <line
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke={color}
        strokeWidth={1}
        markerStart={ref(id, 'a-slate')}
        markerEnd={ref(id, 'a-slate')}
      />
      {label ? (
        <T x={tx} y={ty} size={11} fill={color} anchor={anchor} transform={rotate ? `rotate(${rotate} ${tx} ${ty})` : undefined}>
          {label}
        </T>
      ) : null}
    </g>
  );
}

/** Leader line from a point on the drawing to a text label. */
export function Callout({ x, y, tx, ty, text, color = C.slateLight, anchor = 'start', size = 12 }: {
  x: number;
  y: number;
  tx: number;
  ty: number;
  text: string | string[];
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  size?: number;
}) {
  const lines = Array.isArray(text) ? text : [text];
  const off = anchor === 'start' ? 3 : anchor === 'end' ? -3 : 0;
  const textY = anchor === 'middle' ? ty - 4 : ty + 4;
  return (
    <g>
      <circle cx={x} cy={y} r={2.2} fill={color} />
      <line x1={x} y1={y} x2={tx} y2={ty} stroke={color} strokeWidth={0.9} strokeOpacity={0.8} />
      <Lines x={tx + off} y={textY} lines={lines} size={size} fill={color} anchor={anchor} />
    </g>
  );
}

/** Rounded node box for block diagrams. */
export function Node({ id, x, y, w, h, label, sub, color = C.cyan, size = 12 }: {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  label: string | string[];
  sub?: string;
  color?: string;
  size?: number;
}) {
  const lines = Array.isArray(label) ? label : [label];
  const lh = size + 2;
  const block = lines.length * lh + (sub ? 13 : 0);
  const startY = y + h / 2 - block / 2 + size - 1;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={7} fill={ref(id, 'panel')} stroke={color} strokeWidth={1.4} />
      <rect x={x + 1} y={y + 1} width={w - 2} height={3} rx={1.5} fill={color} opacity={0.5} />
      <Lines x={x + w / 2} y={startY} lines={lines} size={size} fill="#e2e8f0" anchor="middle" weight={600} />
      {sub ? (
        <T x={x + w / 2} y={startY + lines.length * lh - 1} size={11} fill={C.slate} anchor="middle">
          {sub}
        </T>
      ) : null}
    </g>
  );
}

/** Wire / signal path with optional arrowhead. */
export function Wire({ id, d, color = C.cyan, arrow = true, dashed, width = 2, glow }: {
  id: string;
  d: string;
  color?: string;
  arrow?: boolean;
  dashed?: boolean;
  width?: number;
  glow?: boolean;
}) {
  const marker = arrow && ARROW_FOR[color] ? ref(id, ARROW_FOR[color]) : undefined;
  return (
    <path
      d={d}
      fill="none"
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={dashed ? '6 4' : undefined}
      markerEnd={marker}
      filter={glow ? ref(id, 'glow') : undefined}
    />
  );
}

/** IEC-style earth symbol whose top sits at (x, y). */
export function EarthSymbol({ x, y, color = C.emerald }: { x: number; y: number; color?: string }) {
  return (
    <g stroke={color} strokeWidth={1.8} strokeLinecap="round">
      <line x1={x} y1={y} x2={x} y2={y + 8} />
      <line x1={x - 9} y1={y + 8} x2={x + 9} y2={y + 8} />
      <line x1={x - 6} y1={y + 12} x2={x + 6} y2={y + 12} />
      <line x1={x - 3} y1={y + 16} x2={x + 3} y2={y + 16} />
    </g>
  );
}

/** Small bullet-camera glyph pointing right, lens at (x, y). */
export function MiniCam({ x, y, scale = 1, color = C.cyan, rotate = 0 }: {
  x: number;
  y: number;
  scale?: number;
  color?: string;
  rotate?: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`}>
      <rect x={-26} y={-7} width={24} height={14} rx={3} fill="#1e293b" stroke={C.slateLight} strokeWidth={1.2} />
      <rect x={-28} y={-10} width={28} height={4} rx={2} fill={C.slate} />
      <circle cx={-2} cy={0} r={4.5} fill="#020617" stroke={color} strokeWidth={1.5} />
      <circle cx={-2} cy={0} r={1.6} fill={color} />
    </g>
  );
}

/** Small lightning-bolt glyph (filled) centred near (x, y). */
export function Bolt({ x, y, s = 1, fill = C.yellow }: { x: number; y: number; s?: number; fill?: string }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${s})`}
      d="M2 -10 L-6 2 L-1 2 L-3 10 L6 -3 L1 -3 L3 -10 Z"
      fill={fill}
    />
  );
}
