/**
 * Sterndrive (inboard-outboard), cutaway (r39, 2026-12-14). Our own simplified layout of the type,
 * matching workshop drawing MAR-05. Bow is +x; the transom is at x = 0.
 */
import type { Model3D } from '@/lib/plant-oracle/three/types';
import { part } from '@/lib/plant-oracle/three/kit';
import { MC, prop } from '../kit';

const RPM = 5;

export const sterndrive: Model3D = {
  id: 'sterndrive',
  title: 'Sterndrive (inboard-outboard) on the transom (cutaway)',
  kind: 'system',
  intro:
    'A sterndrive puts the engine inside the boat and hangs the drive leg outside on the transom. The flywheel coupler drives a shaft through the gimbal bearing in the transom assembly; universal joints let the drive steer and trim while it turns. In the upper gear housing a clutch selects forward or reverse, a vertical shaft runs down the leg, and the lower gearcase turns the propeller. Three rubber bellows (U-joint, exhaust and shift cable) keep the sea out. The animation shows the shafts, gears and propeller turning, with sea water drawn up through the leg and exhaust leaving through the propeller hub.',
  cam: [-1.6, 0.6, 2.2],
  parts: [
    part('engine', 'Engine (outline)', 'engine', 'Marine petrol or diesel engine on flexible mounts inside the boat. Its height and position on the mounts set the alignment with the gimbal bearing.',
      [{ k: 'box', s: [0.55, 0.34, 0.4], p: [0.48, 0.46, 0], c: MC.engine, o: 0.15 }]),
    part('hull', 'Hull bottom and transom (section)', 'structure', 'The transom carries the whole drive. The transom assembly is bedded in sealant and bolted through; water in the transom core rots it.',
      [{ k: 'box', s: [0.04, 0.62, 0.8], p: [0, 0.3, 0], c: MC.hull, o: 0.35 }, { k: 'box', s: [0.9, 0.04, 0.8], p: [0.45, 0.02, 0], c: MC.hull, o: 0.35 }]),
    part('coupler', 'Flywheel coupler', 'drivetrain', 'Splined rubber damper on the flywheel that takes the drive shaft. Dry splines wear and the drive starts to clunk: grease them every time the drive comes off.',
      [{ k: 'cyl', rad: 0.06, h: 0.04, p: [0.18, 0.42, 0], ax: 'x', c: MC.black }], { k: 'spin', at: [0.18, 0.42, 0], ax: 'x', speed: RPM }),
    part('input', 'Input shaft and U-joints', 'drivetrain', 'Runs from the coupler through the gimbal bearing to the drive, with universal joints so the drive can steer and tilt while it turns. Check for play and notchy joints.',
      [{ k: 'rod', a: [0.16, 0.42, 0], b: [-0.22, 0.42, 0], rad: 0.014, c: '#e5e7eb' }, { k: 'sph', rad: 0.025, p: [-0.12, 0.42, 0], c: '#cbd5e1' }],
      { k: 'spin', at: [0, 0.42, 0], ax: 'x', speed: RPM }),
    part('gimbal-bearing', 'Gimbal bearing', 'drivetrain', 'Sealed bearing in the transom assembly that supports the input shaft. A rumble that changes with engine speed, felt with the drive in neutral, points here.',
      [{ k: 'tor', R: 0.04, rad: 0.014, p: [0.03, 0.42, 0], ax: 'x', c: MC.bronze }]),
    part('gimbal', 'Gimbal housing and ring', 'steering', 'Outside the transom. The ring pivots on vertical pins for steering, and the drive pivots on the ring for trim and tilt. Grease the pivots at the service.',
      [{ k: 'box', s: [0.08, 0.3, 0.24], p: [-0.06, 0.38, 0], c: '#64748b', o: 0.35 }, { k: 'tor', R: 0.14, rad: 0.012, p: [-0.07, 0.38, 0], ax: 'x', c: '#94a3b8' }]),
    part('bellows-uj', 'U-joint bellows', 'water', 'Rubber boot over the U-joints between the transom assembly and the drive. A split one lets the sea straight into the boat: check it at every lift-out.',
      [{ k: 'cyl', rad: 0.065, h: 0.1, p: [-0.15, 0.42, 0], ax: 'x', c: MC.black, o: 0.6 }]),
    part('bellows-exh', 'Exhaust bellows', 'air', 'Carries the exhaust and cooling water from the transom assembly into the drive. A torn one lets exhaust water into the bilge and fumes into the engine space.',
      [{ k: 'cyl', rad: 0.04, h: 0.1, p: [-0.15, 0.27, 0], ax: 'x', c: MC.black }]),
    part('upper', 'Upper gear housing and shift clutch (see-through)', 'drivetrain', 'Bevel gears turn the drive down the leg; the clutch here selects forward, neutral or reverse. Check the drive oil: milky oil means water is getting past a seal.',
      [{ k: 'box', s: [0.16, 0.22, 0.16], p: [-0.3, 0.4, 0], c: '#9ca3af', o: 0.3 }, { k: 'cyl', rad: 0.04, h: 0.03, p: [-0.27, 0.42, 0], ax: 'x', c: '#cbd5e1' }],
      { k: 'spin', at: [-0.27, 0.42, 0], ax: 'x', speed: RPM }),
    part('vshaft', 'Vertical driveshaft', 'drivetrain', 'Carries power down the leg from the upper gears to the lower gearcase.',
      [{ k: 'rod', a: [-0.32, 0.38, 0], b: [-0.32, -0.42, 0], rad: 0.013, c: '#e5e7eb' }], { k: 'spin', at: [-0.32, 0, 0], ax: 'y', speed: RPM }),
    part('leg', 'Drive leg and lower gearcase (see-through)', 'structure', 'Aluminium castings, painted. Repair paint chips quickly and never use copper-based antifouling on them.',
      [{ k: 'box', s: [0.12, 0.6, 0.08], p: [-0.33, 0.0, 0], c: '#64748b', o: 0.2 }, { k: 'cyl', rad: 0.06, h: 0.32, p: [-0.36, -0.44, 0], ax: 'x', c: '#64748b', o: 0.25 }, { k: 'box', s: [0.1, 0.12, 0.02], p: [-0.35, -0.56, 0], c: '#64748b', o: 0.3 }]),
    part('lower', 'Lower gears: pinion and propeller-shaft gear', 'drivetrain', 'Turn the drive through 90 degrees to the propeller shaft, in oil. Fishing line wound behind the propeller cuts the propeller-shaft seal and lets water in.',
      [{ k: 'cyl', rad: 0.03, h: 0.02, p: [-0.32, -0.42, 0], c: '#cbd5e1' }, { k: 'cyl', rad: 0.04, h: 0.02, p: [-0.35, -0.45, 0], ax: 'x', c: '#cbd5e1' }],
      { k: 'spin', at: [-0.35, -0.45, 0], ax: 'x', speed: RPM }),
    part('plate', 'Anti-ventilation plate and trim-tab anode', 'structure', 'The plate stops surface air being drawn into the propeller. The trim tab under it is often also an anode: renew it before half is gone.',
      [{ k: 'box', s: [0.3, 0.015, 0.22], p: [-0.37, -0.2, 0], c: '#94a3b8' }, { k: 'box', s: [0.08, 0.03, 0.05], p: [-0.45, -0.23, 0], c: '#a3a3a3' }]),
    part('trim', 'Trim and tilt cylinders', 'hydraulic', 'Hydraulic rams each side, from the gimbal ring to the drive, to trim the drive under way and tilt it up for shallow water or the trailer. Look for leaks and pitted rods.',
      [{ k: 'rod', a: [-0.08, 0.24, 0.12], b: [-0.3, 0.06, 0.08], rad: 0.018, c: '#cbd5e1' }, { k: 'rod', a: [-0.08, 0.24, -0.12], b: [-0.3, 0.06, -0.08], rad: 0.018, c: '#cbd5e1' }]),
    part('intake', 'Water pick-up slots', 'cooling', 'Sea water for the engine enters through slots in the leg. Weed and barnacles here are a common cause of overheating.',
      [{ k: 'box', s: [0.02, 0.08, 0.06], p: [-0.39, -0.3, 0], c: MC.water }]),
    part('prop', 'Propeller (through-hub exhaust)', 'drivetrain', 'Most sterndrive propellers let the exhaust out through the hub. Check the blades and the rubber or splined hub for slip, and look behind it for fishing line.',
      prop([-0.58, -0.45, 0], 0.17), { k: 'spin', at: [-0.58, -0.45, 0], ax: 'x', speed: RPM }),
  ],
  flows: [
    { id: 'raw', sys: 'cooling', label: 'Sea water in through the leg, up to the engine', pts: [[-0.4, -0.3, 0.02], [-0.33, 0.1, 0.03], [-0.2, 0.3, 0.04], [0.05, 0.36, 0.05], [0.3, 0.4, 0.15]], speed: 0.6 },
    { id: 'exh', sys: 'air', label: 'Exhaust and cooling water out through the propeller hub', pts: [[0.25, 0.62, 0.1], [0.02, 0.5, 0.05], [-0.15, 0.27, 0], [-0.34, -0.1, -0.03], [-0.36, -0.45, 0], [-0.7, -0.45, 0]], speed: 0.6 },
  ],
};
