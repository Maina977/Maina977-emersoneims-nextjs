/**
 * Marine Oracle 3D helpers (2026-12-13). Same data shape and viewer as the Plant Oracle drawings.
 * Units are metres, y is up, the bow faces +x, the waterline is y = 0.
 * Our own simplified shapes: a V-bottomed hull, not any builder's lines.
 */
import type { Shape, V3 } from '@/lib/plant-oracle/three/types';

export const MC = {
  hull: '#e5e7eb', hullDark: '#94a3b8', bottom: '#1e3a8a', deck: '#d6c7a1', teak: '#a16207',
  sail: '#f8fafc', mast: '#cbd5e1', steel: '#94a3b8', black: '#1f2937', engine: '#dc2626',
  bronze: '#b45309', water: '#38bdf8', glass: '#7dd3fc', solar: '#1e40af', wood: '#92400e',
} as const;

/**
 * V-bottomed hull: body and bow are four-sided cones (a diamond section, so the bottom is a V),
 * with topsides to the deck. o sets opacity so the machinery inside shows through.
 */
export function hull(o: { len: number; halfBeam: number; bow: number; freeboard: number; x?: number; z?: number; c?: string; o?: number }): Shape[] {
  const x = o.x ?? 0, z = o.z ?? 0, R = o.halfBeam, body = o.len - o.bow;
  const cx = x - o.bow / 2;
  const op = o.o ?? 0.45;
  return [
    { k: 'cyl', rad: R, h: body, p: [cx, 0, z], ax: 'x', seg: 4, c: MC.bottom, o: op },
    { k: 'cyl', rad: R, rad2: 0.02, h: o.bow, p: [x + body / 2, 0, z], ax: 'x', seg: 4, c: MC.bottom, o: op },
    { k: 'box', s: [body, o.freeboard, R * 2 * 0.98], p: [cx, o.freeboard / 2, z], c: o.c ?? MC.hull, o: op },
    // Bow topsides: two side panels from the body's front corners to the stem.
    ...[1, -1].map((side): Shape => {
      const a: V3 = [x + (body - o.bow) / 2, o.freeboard / 2, z + side * R];
      const t: V3 = [x + o.len / 2, o.freeboard / 2, z];
      return { k: 'box', s: [Math.hypot(o.bow, R), o.freeboard, 0.05], p: [(a[0] + t[0]) / 2, o.freeboard / 2, (a[2] + t[2]) / 2], r: [0, side * Math.atan2(R, o.bow), 0], c: o.c ?? MC.hull, o: op };
    }),
  ];
}

/** Propeller: hub and blades as a disc, turning about x at p. */
export function prop(p: V3, r: number): Shape[] {
  return [
    { k: 'cyl', rad: r * 0.25, h: r * 0.5, p, ax: 'x', c: MC.bronze },
    { k: 'box', s: [r * 0.15, r * 2, r * 0.5], p, c: MC.bronze },
    { k: 'box', s: [r * 0.15, r * 0.5, r * 2], p, c: MC.bronze },
  ];
}

/**
 * Triangular sail: edges as thin tubes, and the cloth as horizontal strips that taper from the
 * foot to the head, so it reads as a triangle from any angle. foot = tack (front lower corner),
 * head = top corner, clew = back lower corner.
 */
export function sail(foot: V3, head: V3, clew: V3, c: string = MC.sail): Shape[] {
  const n = 10;
  const lerp = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const strips: Shape[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const luff = lerp(foot, head, t), leech = lerp(clew, head, t);
    const w = Math.abs(leech[0] - luff[0]);
    const y0 = lerp(foot, head, i / n)[1], y1 = lerp(foot, head, (i + 1) / n)[1];
    if (w < 0.01) continue;
    strips.push({ k: 'box', s: [w, Math.abs(y1 - y0) * 1.02, 0.02], p: [(luff[0] + leech[0]) / 2, (luff[1] + leech[1]) / 2, (luff[2] + leech[2]) / 2], c, o: 0.6 });
  }
  return [{ k: 'tube', pts: [foot, head, clew, foot], rad: 0.03, c }, ...strips];
}
