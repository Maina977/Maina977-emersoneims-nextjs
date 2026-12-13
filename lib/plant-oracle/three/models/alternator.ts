/**
 * Brushless generator alternator (2026-12-13, Workshop Manual): the synchronous alternator on a
 * diesel generator set, with its exciter, rotating rectifier and AVR. Cut-away with a strip-down
 * sequence. Our own simplified layout, not one maker's design.
 */
import type { Model3D, Shape, V3 } from '../types';
import { COL, part } from '../kit';

const SPIN = { k: 'spin' as const, at: [0, 0.6, 0] as V3, ax: 'x' as const, speed: 3 };
const POLES: Shape[] = [0, 1, 2, 3].map((i) => {
  const a = (i / 4) * Math.PI * 2;
  return { k: 'box', s: [0.6, 0.12, 0.16], p: [0, 0.6 + 0.2 * Math.cos(a), 0.2 * Math.sin(a)] as V3, r: [a, 0, 0] as V3, c: COL.copper } as Shape;
});

export const alternator: Model3D = {
  id: 'alternator',
  title: 'Generator alternator: brushless, with exciter, rotating diodes and AVR',
  kind: 'system',
  intro:
    'The engine turns the main rotor. The AVR feeds a small DC current to the exciter stator; the exciter rotor (on the same shaft) generates AC, which the rotating diodes turn into DC for the main rotor field. The spinning main rotor field induces the output voltage in the main stator windings. The AVR senses the output voltage and adjusts the exciter current to hold it steady. With no brushes, faults are found by testing: residual voltage, separate excitation, winding resistances, diodes and insulation. Use Next to strip it in workshop order.',
  cam: [1.9, 1.4, 2.0],
  parts: [
    part('frame', 'Stator frame (see-through)', 'structure', 'Holds the main stator core and carries the feet and the end brackets.',
      [{ k: 'cyl', rad: 0.48, h: 1.0, p: [0, 0.6, 0], ax: 'x', c: '#475569', o: 0.15, seg: 40 },
        { k: 'box', s: [0.9, 0.06, 0.9], p: [0, 0.09, 0], c: COL.darkSteel }]),
    part('main-stator', 'Main stator windings (output)', 'electrical', 'Three-phase output windings. Tested for insulation resistance and polarization index, and for equal resistance between phases.',
      [{ k: 'cyl', rad: 0.42, h: 0.8, p: [0, 0.6, 0], ax: 'x', c: '#b45309', o: 0.35, seg: 40 },
        { k: 'tor', R: 0.36, rad: 0.04, p: [-0.42, 0.6, 0], ax: 'x', c: COL.copper }, { k: 'tor', R: 0.36, rad: 0.04, p: [0.42, 0.6, 0], ax: 'x', c: COL.copper }]),
    part('main-rotor', 'Main rotor (field poles)', 'electrical', 'Salient poles carrying the DC field winding. Test its resistance and insulation with the rotating diodes disconnected.',
      [{ k: 'cyl', rad: 0.13, h: 0.7, p: [0, 0.6, 0], ax: 'x', c: COL.darkSteel }, ...POLES], SPIN),
    part('shaft', 'Shaft', 'drivetrain', 'Carries the main rotor, exciter rotor, rectifier and fan. Single-bearing alternators are carried at the drive end by the engine flywheel through the coupling discs.',
      [{ k: 'rod', a: [-0.75, 0.6, 0], b: [0.95, 0.6, 0], rad: 0.045, c: COL.steel }], SPIN),
    part('fan', 'Cooling fan', 'cooling', 'Draws air through the alternator. Blocked screens or a damaged fan overheat the windings.',
      [{ k: 'cyl', rad: 0.36, h: 0.05, p: [-0.58, 0.6, 0], ax: 'x', c: '#94a3b8', seg: 12 }], SPIN),
    part('coupling', 'Drive-end adaptor and coupling discs', 'drivetrain', 'Bolts the alternator to the engine flywheel housing; the flexible steel discs bolt to the flywheel and carry the rotor on single-bearing machines.',
      [{ k: 'cyl', rad: 0.5, h: 0.08, p: [-0.68, 0.6, 0], ax: 'x', c: COL.darkSteel, o: 0.6, seg: 40 }, { k: 'cyl', rad: 0.42, h: 0.02, p: [-0.76, 0.6, 0], ax: 'x', c: '#e5e7eb', seg: 40 }]),
    part('exciter-stator', 'Exciter stator and non-drive-end bracket', 'electrical', 'Fed with DC by the AVR (terminals often marked F+ and F−, or X and XX). Comes off with the end bracket.',
      [{ k: 'cyl', rad: 0.3, h: 0.1, p: [0.66, 0.6, 0], ax: 'x', c: '#b45309', o: 0.55, seg: 32 }, { k: 'cyl', rad: 0.46, h: 0.04, p: [0.76, 0.6, 0], ax: 'x', c: '#475569', o: 0.5, seg: 40 }]),
    part('exciter-rotor', 'Exciter rotor', 'electrical', 'Three-phase winding on the shaft; its AC output goes to the rotating diodes.',
      [{ k: 'cyl', rad: 0.22, h: 0.09, p: [0.66, 0.6, 0], ax: 'x', c: COL.copper, seg: 24 }], SPIN),
    part('rectifier', 'Rotating rectifier: diodes and surge suppressor', 'electrical', 'Six diodes turn the exciter AC into DC for the main rotor; the varistor protects them. Test each diode one way only; renew as a set. A shorted varistor kills the excitation.',
      [{ k: 'cyl', rad: 0.17, h: 0.04, p: [0.53, 0.6, 0], ax: 'x', c: '#1f2937', seg: 6 },
        ...[0, 1, 2, 3, 4, 5].map((i) => ({ k: 'cyl', rad: 0.018, h: 0.05, p: [0.53, 0.6 + 0.13 * Math.cos((i / 6) * Math.PI * 2), 0.13 * Math.sin((i / 6) * Math.PI * 2)] as V3, ax: 'x', c: '#e5e7eb' } as Shape))],
      SPIN),
    part('bearing', 'Non-drive-end bearing', 'lubrication', 'Grease or sealed ball bearing. Renew with a bearing heater; never hammer on the outer race.',
      [{ k: 'tor', R: 0.07, rad: 0.022, p: [0.84, 0.6, 0], ax: 'x', c: '#d1d5db' }]),
    part('pmg', 'Permanent-magnet pilot exciter (PMG, fitted on some alternators)', 'electrical', 'Gives the AVR its own power supply, independent of the output voltage, so the alternator holds voltage on heavy motor starts.',
      [{ k: 'cyl', rad: 0.16, h: 0.08, p: [0.92, 0.6, 0], ax: 'x', c: '#0ea5e9', seg: 24 }], SPIN),
    part('terminal-box', 'Terminal box (main output, neutral and earth)', 'electrical', 'Output leads U, V, W and N; the neutral-earth link. Label every lead before disconnecting.',
      [{ k: 'box', s: [0.36, 0.22, 0.34], p: [0.1, 1.18, 0], c: COL.body, o: 0.6 }]),
    part('avr', 'AVR (automatic voltage regulator)', 'electrical', 'Senses the output voltage and controls the exciter current. Settings: volts, stability, under-frequency roll-off. Disconnect it before any insulation test.',
      [{ k: 'box', s: [0.18, 0.05, 0.2], p: [0.1, 1.31, 0], c: COL.green }]),
  ],
  flows: [
    { id: 'excitation', sys: 'electrical', label: 'Excitation: AVR to exciter stator', pts: [[0.1, 1.31, 0], [0.5, 1.2, 0.1], [0.66, 0.9, 0.1]], c: '#a3e635', speed: 1 },
    { id: 'output', sys: 'electrical', label: 'Output: main stator to terminal box', pts: [[0.3, 0.9, 0.3], [0.2, 1.05, 0.2], [0.1, 1.12, 0]], c: '#facc15', speed: 1 },
  ],
  strip: [
    { parts: ['terminal-box', 'avr'], text: 'Isolate and lock off. Test insulation and winding resistances first (AVR disconnected). Record the AVR settings, label and disconnect the output leads, AVR sensing and excitation leads.' },
    { parts: ['coupling'], text: 'Support the rotor. Remove the coupling disc bolts at the flywheel and the adaptor bolts; draw the alternator straight back from the engine on a level surface.' },
    { parts: ['pmg'], text: 'Non-drive-end cover off. Remove the PMG rotor and stator (if fitted); keep the magnet rotor away from steel filings.' },
    { parts: ['exciter-stator', 'bearing'], text: 'Remove the non-drive-end bracket with the exciter stator; pull the bearing. Check the bearing housing bore for wear.' },
    { parts: ['rectifier'], text: 'Test each diode (one way only) and the surge suppressor before removing anything. Renew diodes as a full set.' },
    { parts: ['exciter-rotor'], text: 'Exciter rotor: resistance and insulation test; renew if damaged.' },
    { parts: ['main-rotor', 'shaft', 'fan'], text: 'Slide the rotor out of the drive end with a sling and a support tube, never letting it rest on the stator windings. Assembly is the reverse; then IR test, run and load bank test.' },
  ],
};
