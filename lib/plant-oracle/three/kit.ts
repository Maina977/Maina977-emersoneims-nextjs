/**
 * Small helpers for writing Plant Oracle 3D models as data. Pure functions returning shapes.
 */
import type { Shape, V3, Axis, Part, SystemId, Anim } from './types';

export const COL = {
  body: '#f59e0b', // machine paint
  bodyDark: '#b45309',
  steel: '#94a3b8',
  darkSteel: '#475569',
  black: '#1f2937',
  tyre: '#111827',
  rim: '#9ca3af',
  glass: '#7dd3fc',
  red: '#ef4444',
  copper: '#b87333',
  green: '#16a34a',
  blue: '#2563eb',
  yellow: '#facc15',
  white: '#e5e7eb',
} as const;

/** Tyre and rim, axle along ax (default z: a machine facing +x). */
export function wheel(p: V3, r: number, w: number, ax: Axis = 'z'): Shape[] {
  return [
    { k: 'cyl', rad: r, h: w, p, ax, c: COL.tyre, seg: 32 },
    { k: 'cyl', rad: r * 0.6, h: w * 1.04, p, ax, c: COL.rim, seg: 24 },
    { k: 'cyl', rad: r * 0.18, h: w * 1.1, p, ax, c: COL.darkSteel, seg: 16 },
  ];
}

/** Hydraulic cylinder: barrel from a towards b, rod for the rest. Returns [barrel part shapes, rod shapes]. */
export function hydCylinder(a: V3, b: V3, rad: number, barrelShare = 0.6): { barrel: Shape[]; rod: Shape[] } {
  const m: V3 = [a[0] + (b[0] - a[0]) * barrelShare, a[1] + (b[1] - a[1]) * barrelShare, a[2] + (b[2] - a[2]) * barrelShare];
  return {
    barrel: [{ k: 'rod', a, b: m, rad, c: COL.darkSteel }],
    rod: [{ k: 'rod', a: m, b, rad: rad * 0.45, c: '#e5e7eb' }],
  };
}

export const part = (id: string, name: string, sys: SystemId, does: string, shapes: Shape[], anim?: Anim, c?: string): Part =>
  ({ id, name, sys, does, shapes, ...(anim ? { anim } : {}), ...(c ? { c } : {}) });

/** Unit vector from a to b. */
export function dirOf(a: V3, b: V3): V3 {
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l = Math.hypot(d[0], d[1], d[2]) || 1;
  return [d[0] / l, d[1] / l, d[2] / l];
}

/** Mirror a point across the machine centreline (z → -z). */
export const mz = (p: V3): V3 => [p[0], p[1], -p[2]];

/** Attach a part to a parent part so it follows the parent's animation. */
export const on = (parent: string, p: Part): Part => ({ ...p, parent });
