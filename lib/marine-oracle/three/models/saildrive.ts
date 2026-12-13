/**
 * Saildrive leg, cutaway. Our own simplified layout. Bow is +x.
 */
import type { Model3D } from '@/lib/plant-oracle/three/types';
import { part } from '@/lib/plant-oracle/three/kit';
import { MC, prop } from '../kit';

const RPM = 5;

export const saildrive: Model3D = {
  id: 'saildrive',
  title: 'Saildrive leg (cutaway)',
  kind: 'system',
  intro:
    'A saildrive is a leg that passes down through the hull bottom, like the lower half of an outboard bolted under the engine. The engine drives an upper gear set, a vertical shaft runs down the leg, and a lower bevel gear set turns the propeller. A large rubber diaphragm seals the hole in the hull around the leg; it is the one part that keeps the sea out. Cooling water is drawn in through holes in the leg. The animation shows the shafts, gears and folding propeller turning, with the cooling water flow.',
  cam: [1.9, 0.7, 2.2],
  parts: [
    part('engine', 'Engine (outline)', 'engine', 'Small marine diesel bolted directly to the saildrive. Its flywheel drives the input shaft through a damper plate.',
      [{ k: 'box', s: [0.6, 0.4, 0.4], p: [0.45, 0.55, 0], c: MC.engine, o: 0.15 }]),
    part('upper', 'Upper gearbox and clutch (see-through)', 'drivetrain', 'Input bevel gears and the clutch (often a cone clutch) for ahead, neutral and astern, in oil. Check the oil on the dipstick before each trip; milky oil means water is getting in past a seal.',
      [{ k: 'box', s: [0.22, 0.24, 0.24], p: [0.04, 0.48, 0], c: '#9ca3af', o: 0.3 }, { k: 'cyl', rad: 0.04, h: 0.03, p: [0.08, 0.48, 0], ax: 'x', c: '#cbd5e1' }],
      { k: 'spin', at: [0.08, 0.48, 0], ax: 'x', speed: RPM }),
    part('vshaft', 'Vertical driveshaft', 'drivetrain', 'Carries power down the leg to the lower gears.',
      [{ k: 'rod', a: [0, -0.5, 0], b: [0, 0.45, 0], rad: 0.014, c: '#e5e7eb' }], { k: 'spin', at: [0, 0, 0], ax: 'y', speed: RPM }),
    part('hullseat', 'Hull bottom (section)', 'structure', 'The leg passes through a moulded opening; the engine and leg sit on flexible mounts so the leg can move a little.',
      [{ k: 'box', s: [1.0, 0.04, 0.6], p: [0, 0.18, 0], c: MC.hull, o: 0.4 }]),
    part('diaphragm', 'Rubber diaphragm seal', 'water', 'Seals between the leg and the hull. Most makers want it replaced at a fixed age (commonly five to seven years) even if it looks good, and when the engine is removed. Many have a water sensor between two layers that sounds an alarm.',
      [{ k: 'tor', R: 0.12, rad: 0.025, p: [0, 0.18, 0], ax: 'y', c: MC.black }]),
    part('leg', 'Leg housing (see-through)', 'structure', 'Aluminium casting, painted. Bare aluminium below the waterline corrodes fast: repair chips and never use copper-based antifouling on it.',
      [{ k: 'box', s: [0.18, 0.62, 0.08], p: [0, -0.15, 0], c: '#64748b', o: 0.2 }, { k: 'cyl', rad: 0.06, h: 0.32, p: [-0.03, -0.52, 0], ax: 'x', c: '#64748b', o: 0.25 }]),
    part('intake', 'Cooling water intake holes', 'cooling', 'Sea water for the engine enters through slots in the leading edge of the leg. Barnacles and weed in these slots are a common cause of overheating.',
      [{ k: 'box', s: [0.02, 0.12, 0.05], p: [0.09, -0.25, 0], c: MC.water }]),
    part('lower', 'Lower gears', 'drivetrain', 'Bevel gears that turn the drive through 90 degrees to the propeller shaft.',
      [{ k: 'cyl', rad: 0.035, h: 0.02, p: [0, -0.48, 0], c: '#cbd5e1' }, { k: 'cyl', rad: 0.04, h: 0.02, p: [0.03, -0.52, 0], ax: 'x', c: '#cbd5e1' }],
      { k: 'spin', at: [0, -0.52, 0], ax: 'x', speed: RPM }),
    part('anode', 'Leg anode', 'structure', 'Ring or block of zinc, aluminium or magnesium (matched to the water: magnesium in fresh water only). Renew before half is gone; check it every lift-out.',
      [{ k: 'tor', R: 0.06, rad: 0.015, p: [-0.16, -0.52, 0], ax: 'x', c: '#a3a3a3' }]),
    part('prop', 'Folding propeller', 'drivetrain', 'Blades fold shut when sailing to cut drag and open by centrifugal force under power. Grease the hinge pins and check for wear.',
      prop([-0.25, -0.52, 0], 0.18), { k: 'spin', at: [-0.25, -0.52, 0], ax: 'x', speed: RPM }),
  ],
  flows: [
    { id: 'raw', sys: 'cooling', label: 'Sea water in through the leg, up to the engine pump', pts: [[0.12, -0.25, 0], [0.06, -0.1, 0.02], [0.06, 0.3, 0.03], [0.3, 0.45, 0.15]], speed: 0.6 },
  ],
};
