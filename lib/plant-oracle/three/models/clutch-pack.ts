/**
 * Wet multi-plate clutch pack (2026-12-13, Workshop Manual): the unit inside powershift
 * transmissions, tractor powershuttles, forklift transmissions and marine gearboxes. Section-style
 * drawing with a strip-down sequence. Our own simplified layout, not one maker's design.
 */
import type { Model3D, Shape, V3 } from '../types';
import { COL, part } from '../kit';

const disc = (x: number, rad: number, h: number, c: string): Shape => ({ k: 'cyl', rad, h, p: [x, 0, 0] as V3, ax: 'x', c, seg: 40 });
const STEEL_X = [-0.08, 0.0, 0.08, 0.16];
const FRICTION_X = [-0.04, 0.04, 0.12, 0.2];
const SPRINGS: Shape[] = Array.from({ length: 8 }, (_, i) => {
  const a = (i / 8) * Math.PI * 2;
  return { k: 'cyl', rad: 0.022, h: 0.09, p: [-0.2, 0.3 * Math.cos(a), 0.3 * Math.sin(a)] as V3, ax: 'x', c: '#e5e7eb' } as Shape;
});

export const clutchPack: Model3D = {
  id: 'clutch-pack',
  title: 'Wet multi-plate clutch pack (powershift, tractor, forklift and marine gearboxes)',
  kind: 'system',
  intro:
    'Oil under pressure enters through the shaft, past the rotating sealing rings, and pushes the piston. The piston squeezes the stack of steel plates (splined to the drum) and friction discs (splined to the hub) against the pressure plate and snap ring, so the drum and hub turn together. When the pressure is released, the return springs push the piston back and the pack runs free. The gap between the pressure plate and the snap ring is the pack clearance: too small and the clutch drags and burns, too large and it engages late and slips. Use Next to strip it in workshop order and Back to assemble it.',
  cam: [1.3, 0.8, 1.4],
  parts: [
    part('drum', 'Clutch drum (see-through)', 'drivetrain', 'Holds the piston and the steel plates on its internal splines. Check the splines for steps worn by the plate teeth: they make the plates hang up.',
      [{ k: 'cyl', rad: 0.53, h: 0.72, p: [0, 0, 0], ax: 'x', c: '#7c3aed', o: 0.16, seg: 48 }]),
    part('shaft', 'Shaft, oil feed and rotating sealing rings', 'hydraulic', 'Clutch oil comes along a drilling in the shaft. The sealing rings seal the feed where the shaft turns in its housing: worn rings or grooves give low pressure on this clutch only.',
      [{ k: 'rod', a: [-0.85, 0, 0], b: [0.8, 0, 0], rad: 0.07, c: COL.steel },
        { k: 'tor', R: 0.075, rad: 0.01, p: [-0.62, 0, 0], ax: 'x', c: '#f59e0b' }, { k: 'tor', R: 0.075, rad: 0.01, p: [-0.55, 0, 0], ax: 'x', c: '#f59e0b' }]),
    part('hub', 'Hub (friction disc carrier)', 'drivetrain', 'Carries the friction discs on its outer splines and drives the output gear.',
      [{ k: 'cyl', rad: 0.24, h: 0.42, p: [0.1, 0, 0], ax: 'x', c: COL.darkSteel }]),
    part('piston', 'Piston', 'hydraulic', 'Pushed by clutch oil pressure to clamp the plates. Its check ball (if fitted) lets oil out when the clutch is released so the piston returns fully.',
      [{ k: 'cyl', rad: 0.48, h: 0.06, p: [-0.27, 0, 0], ax: 'x', c: '#cbd5e1', seg: 40 }],
      { k: 'slide', dir: [1, 0, 0], amp: 0.008, speed: 2 }),
    part('seals', 'Piston seals (outer and inner)', 'hydraulic', 'Lip or square-section seals. A cut or hardened seal leaks pressure away: the clutch slips in every gear that uses it. Fit with installation sleeves.',
      [{ k: 'tor', R: 0.48, rad: 0.013, p: [-0.27, 0, 0], ax: 'x', c: '#111827' }, { k: 'tor', R: 0.2, rad: 0.013, p: [-0.27, 0, 0], ax: 'x', c: '#111827' }]),
    part('springs', 'Return springs', 'drivetrain', 'Push the piston back when the pressure is released. Weak springs make the clutch drag.',
      SPRINGS),
    part('retainer', 'Spring retainer and snap ring', 'drivetrain', 'Hold the return springs. Remove only with the springs compressed in the tool.',
      [{ k: 'cyl', rad: 0.34, h: 0.016, p: [-0.145, 0, 0], ax: 'x', c: COL.steel }, { k: 'tor', R: 0.2, rad: 0.01, p: [-0.13, 0, 0], ax: 'x', c: '#fbbf24' }]),
    part('steels', 'Steel separator plates', 'drivetrain', 'Splined to the drum. Check flatness on a surface plate and look for heat blueing. Keep coned plates facing the same way.',
      STEEL_X.map((x) => disc(x, 0.47, 0.018, '#9ca3af'))),
    part('frictions', 'Friction discs', 'drivetrain', 'Splined to the hub, faced with friction material. Measure thickness against the minimum; soak new discs in the specified oil before fitting.',
      FRICTION_X.map((x) => disc(x, 0.44, 0.026, '#92400e'))),
    part('pressure-plate', 'Pressure (end) plate', 'drivetrain', 'The thick plate the pack is clamped against. On many packs it is the selective part: a thicker or thinner one sets the clearance.',
      [disc(0.255, 0.47, 0.045, '#d1d5db')]),
    part('snap-ring', 'Snap ring', 'drivetrain', 'Holds the pack in the drum. The pack clearance is measured between this ring and the pressure plate.',
      [{ k: 'tor', R: 0.49, rad: 0.013, p: [0.3, 0, 0], ax: 'x', c: '#fbbf24' }]),
  ],
  flows: [
    { id: 'apply-oil', sys: 'hydraulic', label: 'Clutch apply oil: shaft drilling to the piston', pts: [[-0.85, 0, 0], [-0.4, 0, 0], [-0.33, 0.15, 0], [-0.32, 0.4, 0]], c: '#f97316', speed: 1 },
  ],
  strip: [
    { parts: ['snap-ring'], text: 'Measure the pack clearance first (feeler between the pressure plate and the snap ring, or dial with air applied) and write it down. Then remove the snap ring.' },
    { parts: ['pressure-plate'], text: 'Lift out the pressure plate. Check its face for heat marks and note its thickness (it may be the selective part).' },
    { parts: ['frictions'], text: 'Lift out the friction discs and steel plates together, in order. Lay them out as they came out. Measure each friction disc against the minimum thickness.' },
    { parts: ['steels'], text: 'Steel plates: flatness on a surface plate, heat blueing, tooth wear. Note any coned or wave plate and which way it faced.' },
    { parts: ['retainer'], text: 'Compress the return springs with the tool, remove the snap ring and the retainer, release the tool slowly.' },
    { parts: ['springs'], text: 'Remove the springs; check their free length against the limit.' },
    { parts: ['piston', 'seals'], text: 'Blow the piston out with low-pressure air at the feed hole, a cloth over it. Renew both seals; check the check ball moves freely.' },
    { parts: ['hub'], text: 'Hub out: inspect its splines and the drum splines for steps. Assembly is the reverse: soaked discs, plates in order, then measure the clearance and air-check the piston.' },
  ],
};
