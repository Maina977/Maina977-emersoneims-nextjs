import type { InstrumentGuide } from '../types';
import { threePhaseCurrentA, maxTTElectrodeOhm } from '../calc';
import { fx } from '../format';

const i100kva = threePhaseCurrentA(100, 400);
const leak30 = 0.3 * 30;

export const CLAMP_METER: InstrumentGuide = {
  slug: 'clamp-meter',
  name: 'Clamp meter (AC, DC and leakage)',
  short: 'Clamp meter',
  metaTitle: 'Clamp Meter: AC, DC and Leakage Current Method',
  metaDescription:
    'Measuring current with a clamp meter on generators, PV strings, battery banks, UPS and motors: one conductor in the jaw, DC zeroing, jaw position, inrush and earth leakage.',
  summary:
    'A clamp measures current without breaking the circuit, by sensing the magnetic field around the conductor. It reads correctly only when one conductor (or a deliberate set of conductors) is in the jaw, the jaw is closed and clean, and, for DC, the meter has been zeroed.',
  measures: ['AC current (current-transformer jaw)', 'DC and AC current (Hall-effect jaw)', 'Inrush or starting current (on clamps that capture it)', 'Residual and protective-conductor leakage current (leakage clamp)'],
  systems: ['generator', 'solar-pv', 'batteries', 'ups-inverter', 'motors-pumps', 'earthing'],
  instrumentStandard: [
    'IEC 61010-2-032 covers hand-held current sensors, including clamp meters; the clamp’s category and voltage rating apply to the bare conductor it is clamped around.',
    'For DC (PV strings, battery cables, DC bus) the clamp must be a Hall-effect AC/DC type. A plain current-transformer clamp does not respond to DC at all.',
    'For leakage measurements, a clamp with milliamp resolution and a specified low-current accuracy. An ordinary load clamp cannot resolve a few milliamps.',
  ],
  illustrations: [
    {
      key: 'clamp-face-dc-zero',
      title: 'Zeroing a Hall-effect clamp before a DC measurement',
      description:
        'A clamp meter set to DC amps with the jaw closed and empty and the ZERO button pressed. The display returns from a small offset to 0.0 A. The note says to zero in the same orientation the measurement will be made.',
    },
    {
      key: 'clamp-one-conductor',
      title: 'One conductor in the jaw, centred on the alignment marks',
      description:
        'Two panels. Left, correct: a single phase conductor centred between the jaw alignment marks. Right, wrong: a whole cable with phase and neutral inside the jaw, where the opposing currents cancel and the reading is near zero.',
    },
    {
      key: 'clamp-leakage',
      title: 'Leakage measurement: all live conductors together, or the protective conductor alone',
      description:
        'A circuit with L1, L2, L3 and N passing together through a leakage clamp, which reads the residual current that is leaving by other paths. A second clamp position on the protective earth conductor alone reads the current flowing in the intended earth path.',
    },
    {
      key: 'clamp-pv-string',
      title: 'DC clamp on a PV string conductor at the combiner',
      description:
        'A combiner box with three string positive conductors. The DC clamp is around one string positive conductor only, reading the string current while the system operates.',
    },
  ],
  principles: [
    {
      heading: 'Current-transformer and Hall-effect jaws',
      body: [
        'An AC-only clamp is a current transformer: the conductor is the primary and the jaw winding the secondary. It responds only to changing current.',
        'An AC/DC clamp uses Hall-effect sensors in the jaw gap. It responds to steady fields too, including the earth’s magnetic field and nearby equipment, so it shows a small offset with nothing in the jaw. Fluke documents that the DC zero function removes this offset; press it with the jaw closed and empty, in the DC setting, in the position the measurement will be made.',
      ],
    },
    {
      heading: 'One conductor, centred, jaw closed',
      body: [
        'The clamp reads the net current through the jaw. Phase and neutral of the same circuit carry equal and opposite currents, so clamping the whole cable reads near zero. Separate the cores at a terminal and clamp one.',
        'Accuracy is specified for a conductor in the optimum position. Fluke states, for example, that the 393 FC uncertainty assumes a centralised conductor, and other models add a stated position error. Read your clamp’s specification and keep the conductor between the alignment marks.',
        'Dirt or corrosion on the jaw faces, or a jaw that does not close fully, reduces the reading.',
      ],
    },
    {
      heading: 'Inrush',
      body: [
        'Motor and transformer starting current lasts a short time, too short for a normal display to show. Clamps with an inrush function capture it over a fixed window stated in the manual. Use that function to compare starting current with the motor and starter data, not the running display.',
      ],
    },
    {
      heading: 'Leakage clamp',
      body: [
        'Clamp all live conductors of a circuit together: L and N for single phase, L1, L2, L3 and N for three phase. The load currents cancel and what remains is the residual current: any current leaving by another path, to earth or elsewhere. Fluke and Hioki describe the same method.',
        'Clamp the protective conductor alone to read the current flowing in the intended earth path.',
        'Clamp the whole supply to a board, ahead of the RCD, to see the standing leakage the RCD sees.',
      ],
    },
  ],
  procedures: [
    {
      system: 'generator',
      title: 'Generator phase currents and balance',
      setup: 'AC clamp (true-RMS) on the current range above the expected value. Access to the output cables behind fixed covers only.',
      steps: [
        'Calculate rated current from the nameplate: I = S / (√3 × V). For example, 100 kVA at 400 V gives about ' + fx(i100kva, 1) + ' A per phase.',
        'Clamp each phase output conductor in turn, centred in the jaw. Clamp the neutral too.',
        'Compare phase currents with each other and with rated current. Unbalanced load raises neutral current and alternator heating; the permitted unbalance is in the alternator maker’s data.',
        'Neutral current larger than any phase current on a site with many electronic loads points to triplen harmonics. Confirm with a power quality analyser.',
      ],
      record: 'Three phase currents, neutral current, kW from the controller, time.',
    },
    {
      system: 'solar-pv',
      title: 'PV string operating current',
      setup: 'AC/DC Hall-effect clamp on DC A, zeroed with the jaw closed and empty.',
      steps: [
        'Zero the clamp in the box, in the orientation you will measure in.',
        'Clamp one string positive conductor. Note the irradiance at the same moment (irradiance meter in the plane of the array).',
        'Clamp each string in turn within a short time, so irradiance changes little between them.',
        'Compare strings with each other and with the expected current corrected to the measured irradiance. IEC 62446-1 (as amended) expects measured string current within 10 % of the expected value, and identical strings typically within ±10 % of their average.',
      ],
    },
    {
      system: 'batteries',
      title: 'Battery charge and discharge current',
      setup: 'AC/DC clamp on DC A, zeroed. Clamp around one battery cable only.',
      steps: [
        'Clamp the main positive (or negative) battery cable. Arrow on the jaw in the direction of conventional current gives the sign.',
        'On charge, compare with the charger’s setting and the battery maker’s recommended charge current. On discharge, compare with the load.',
        'In a parallel bank, clamp each string. Strings that share current unequally have unequal resistance: a loose or corroded connection, or an ageing string.',
      ],
    },
    {
      system: 'ups-inverter',
      title: 'UPS input current and neutral current',
      setup: 'True-RMS AC clamp. A UPS rectifier input draws a distorted current, which is exactly where an average-responding clamp reads low.',
      steps: [
        'Clamp each input phase and the input neutral.',
        'Compare with the UPS maker’s input current rating at the present load.',
        'Clamp the output conductors and compare with the UPS display. A large disagreement points to the display, the clamp or a measurement error; check the clamp on a known load before deciding which.',
      ],
    },
    {
      system: 'motors-pumps',
      title: 'Motor running and starting current',
      setup: 'True-RMS AC clamp; inrush function for starting current. Read FLC from the motor nameplate.',
      steps: [
        'Clamp each phase at the starter output with the motor at normal load. Compare with nameplate full-load current.',
        'Unequal phase currents with equal phase voltages point to the motor; unequal voltages explain unequal currents.',
        'For a borehole pump, compare running current with the pump and motor curves at the measured head and flow. Low current with low flow points to the hydraulic end; high current to the motor or a seized pump.',
        'Use the inrush function on start. A long or very high starting current points to low voltage at the motor or a mechanical drag.',
      ],
    },
    {
      system: 'earthing',
      title: 'Standing leakage and earth conductor current',
      setup: 'Leakage clamp with milliamp resolution, zeroed where the model allows.',
      steps: [
        'Clamp L and N (or all phases and N) of the circuit together. The reading is the residual current.',
        'Compare with the RCD rating. BS 7671 531.3.2 (UK, IEC 60364-based) limits the accumulated protective conductor current downstream of an RCD to 30 % of its rated residual current.',
        'Clamp the main earthing conductor alone. Current on it with all circuits healthy is current returning by the earth path. Find out why before working on it: disconnecting a conductor that carries current can leave a dangerous voltage across the gap.',
      ],
    },
  ],
  readings: [
    {
      system: 'generator',
      quantity: 'Rated phase current, three-phase set',
      expected: `I = S / (√3 × V). Example: 100 kVA, 400 V gives ${fx(i100kva, 1)} A`,
      tolerance: 'Load current must not exceed rated current; permitted unbalance is in the alternator data',
      source: 'Arithmetic from the nameplate rating. Ratings are expressed at 0.8 power factor lagging unless otherwise stated (ISO 8528-1:2005, 13.2).',
      sourceIds: ['iso8528-1'],
      basis: 'physics',
    },
    {
      system: 'solar-pv',
      quantity: 'PV string current against expected value',
      expected: 'Isc or operating current from the datasheet, normalised to the measured irradiance and temperature',
      tolerance: 'Within 10 % of the expected value; identical strings typically within ±10 % of their average',
      source: 'IEC 62446-1:2016+AMD1:2018, 6.5.2.1.',
      sourceIds: ['iec62446-1'],
      basis: 'standard',
    },
    {
      system: 'earthing',
      quantity: 'Standing leakage downstream of a 30 mA RCD',
      expected: 'As low as the connected equipment allows',
      tolerance: `Not more than 30 % of IΔn: ${fx(leak30, 0)} mA for a 30 mA RCD. An RCD may trip at any residual current above 50 % of IΔn.`,
      source: 'BS 7671 regulation 531.3.2 and its Note 2, as explained by the IET (Wiring Matters). UK standard based on IEC 60364; cited for practice.',
      sourceIds: ['iet-531'],
      basis: 'standard',
    },
    {
      system: 'earthing',
      quantity: 'Earth electrode check for a TT installation (for comparison with the clamp’s earth-loop reading)',
      expected: 'RA × IΔn ≤ 50 V',
      tolerance: `For a 30 mA RCD, RA ≤ ${fx(maxTTElectrodeOhm(30), 0)} Ω; above 200 Ω may not be stable`,
      source: 'BS 7671 / IEC 60364-4-41 411.5.3 and BS 7671 Table 41.5 note, as explained by the IET. See the earth tester page.',
      sourceIds: ['iet-tt'],
      basis: 'standard',
    },
    {
      system: 'motors-pumps',
      quantity: 'Motor running current',
      expected: 'At or below nameplate full-load current at rated load',
      tolerance: 'From the motor nameplate and the pump curve. No universal figure.',
      source: 'Motor nameplate; pump maker’s curve.',
      sourceIds: [],
      basis: 'nameplate',
    },
  ],
  meter: {
    checks: [
      'Clamp a conductor whose current you know: a resistive heater on a stable supply, measured at the same time with a multimeter in series, or a calibrator current loop.',
      'Pass the conductor through the jaw several times (N turns) to multiply a small known current: the clamp reads N × I. Useful for checking low ranges.',
      'Close the jaw on nothing: an AC clamp should read zero; a DC clamp should read zero after the ZERO button.',
      'Inspect the jaw faces: clean, closing fully, no cracks.',
      'Calibration traceable to national standards through an ISO/IEC 17025 accredited laboratory (KENAS-accredited in Kenya); interval set by the user (ILAC-G24).',
    ],
    errors: [
      { cause: 'Phase and neutral in the jaw together', effect: 'Reads near zero', control: 'Separate the cores and clamp one' },
      { cause: 'Conductor off-centre or near the jaw tip', effect: 'Adds the position error stated in the clamp’s specification', control: 'Centre on the alignment marks' },
      { cause: 'DC clamp not zeroed, or zeroed in another orientation', effect: 'A fixed offset on every DC reading', control: 'Zero in place, jaw closed and empty' },
      { cause: 'Average-responding clamp on rectifier or VFD current', effect: 'Reads low by up to about 40 % on single-phase rectifier current (Fluke)', control: 'True-RMS clamp' },
      { cause: 'Strong external field (busbars, transformers) near the jaw', effect: 'Reads current that is not in the conductor', control: 'Move away from other conductors; check with the jaw empty in place' },
      { cause: 'Load clamp used for leakage', effect: 'Resolution too coarse to see milliamps', control: 'Use a leakage clamp' },
    ],
    uncertainty: {
      quantity: 'Motor phase current',
      unit: 'A',
      reading: 40.0,
      decimals: 1,
      spec: { form: 'pct+digits', pctOfReading: 2.0, digits: 5, resolution: 0.1 },
      conclusion:
        'The true current lies between about 38.5 and 41.5 A at 95 % confidence, before adding any position error. A difference of 1 A between two phases measured with this clamp is not evidence of imbalance on its own; measure all three with the same clamp, in the same position, so the systematic part is common to all three.',
    },
  },
  mistakes: [
    'Clamping a whole flexible cable and reporting zero current.',
    'Using an AC-only clamp on a PV string or battery cable: it reads zero whatever the current.',
    'Forgetting to zero a DC clamp, or zeroing it on the bench and measuring in the panel.',
    'Reading starting current off the normal display instead of the inrush function.',
    'Measuring leakage with a load clamp.',
  ],
  safety: [
    'The clamp’s category and voltage rating must cover the bare conductor voltage, even though the jaw does not touch copper.',
    'Do not clamp uninsulated busbars or conductors unless the clamp is rated for it and you are authorised for live work.',
    'Keep hands behind the tactile barrier on the clamp body.',
    'Current on an earth conductor is a warning. Do not disconnect a conductor that is carrying current.',
  ],
  related: [
    { href: '/repair-centre/motors/motor-overload-tripping', label: 'Motor overload tripping' },
    { href: '/repair-centre/solar/solar-string-fault-diagnosis', label: 'Solar string fault diagnosis' },
    { href: '/repair-centre/industrial-electronics/drive-motor-cable-screening-earth-leakage', label: 'Drive motor cable screening and earth leakage' },
    { href: '/repair-centre/ups/ups-not-charging-batteries', label: 'UPS not charging batteries' },
    { href: '/repair-centre/testing-tools', label: 'Testing tools hub' },
  ],
  citedIn: ['iec61010-2-032', 'fluke-hall', 'fluke-393-spec', 'fluke-leakage', 'hioki-leakage', 'fluke-trms', 'iec62446-1', 'iet-531', 'ilac-g24', 'kenas'],
};
