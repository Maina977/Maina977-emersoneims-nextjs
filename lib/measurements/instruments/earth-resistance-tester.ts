import type { InstrumentGuide } from '../types';
import { maxTTElectrodeOhm, potentialProbeDistance } from '../calc';
import { fx } from '../format';

const p30 = potentialProbeDistance(30);
const p50 = potentialProbeDistance(50);
const ra30 = maxTTElectrodeOhm(30);
const ra100 = maxTTElectrodeOhm(100);

export const EARTH_RESISTANCE_TESTER: InstrumentGuide = {
  slug: 'earth-resistance-tester',
  name: 'Earth (ground) resistance tester',
  short: 'Earth tester',
  metaTitle: 'Earth Resistance Testing: Fall-of-Potential Method',
  metaDescription:
    'Measuring earth electrode resistance by fall-of-potential (the 62 % rule) and the clamp-on method, the limits of each, and who sets the target value for generators, solar and buildings.',
  summary:
    'An earth tester passes a known current through the electrode under test and a remote current spike, and measures the voltage between the electrode and a potential spike. The result depends on where the spikes are placed, so the method matters as much as the instrument. There is no single universal target value; the design of the installation sets it.',
  measures: ['Earth electrode resistance (3-pole fall-of-potential)', 'Earth loop resistance on multi-earthed systems (clamp-on, stakeless)', 'Soil resistivity (4-pole, on testers that support it)'],
  systems: ['earthing', 'generator', 'solar-pv', 'ups-inverter'],
  instrumentStandard: [
    'A dedicated earth tester injects its own test current through a remote spike and measures with a separate potential circuit, and indicates when stray earth currents or high spike resistance spoil the result. A multimeter cannot measure electrode resistance.',
    'Category and voltage rating suitable for the electrode terminal, which can rise in voltage during a fault elsewhere.',
  ],
  illustrations: [
    {
      key: 'earth-fop-layout',
      title: 'Fall-of-potential layout: electrode, potential spike at 62 %, current spike',
      description:
        'Plan view of a building with its earth electrode E, disconnected from the main earthing terminal at the test link. Leads run in a straight line to the potential spike P at 62 % of the distance and the current spike C at the full distance D. The earth tester sits at the electrode with terminals E, P and C.',
    },
    {
      key: 'earth-fop-curve',
      title: 'Resistance against potential spike position',
      description:
        'A graph of measured resistance against the potential spike position as a percentage of the current spike distance. The curve rises near the electrode, flattens into a plateau around 62 %, and rises again near the current spike. A second curve with spikes too close has no plateau.',
    },
    {
      key: 'earth-clamp-limits',
      title: 'Clamp-on method: works with parallel earths, fails on a single electrode',
      description:
        'Two panels. Left: a clamp-on earth tester around one electrode lead on a system with several electrodes in parallel, giving a closed loop through the other earths. Right: a single electrode with no other earth path, where there is no loop and the method cannot give a valid reading.',
    },
  ],
  principles: [
    {
      heading: 'Why 62 %',
      body: [
        'Each electrode is surrounded by a zone of soil that carries most of its resistance. The potential spike must sit outside both the electrode’s zone and the current spike’s zone. With uniform soil and hemispherical electrodes, the true resistance is read with the potential spike at 61.8 % of the distance from the electrode to the current spike (IEEE 81-2012 Annex C, as set out by Metrel).',
        'The rule assumes uniform soil and enough separation. Metrel gives the current spike at least five times the size of the earthing system away; Megger warns that a single 62 % reading in non-uniform soil can be wrong.',
        `Example: current spike at 30 m, potential spike at ${fx(p30, 1)} m. Current spike at 50 m, potential spike at ${fx(p50, 1)} m.`,
      ],
    },
    {
      heading: 'Proving the reading',
      body: [
        'Fluke’s check: move the potential spike about 1 m towards the electrode and 1 m away from it, and measure again. If the three readings agree closely, the spikes are far enough apart. If they change a lot (Fluke cites about 30 %), move the current spike further out and repeat.',
        'The fuller method is to take readings at several positions along the line and plot them (Megger describes readings at 40, 50 and 60 % and averaging). The true value is on the flat part of the curve. No flat part means the current spike is too close.',
        'Run the leads in a straight line, away from buried metal pipes and parallel cables, which distort the potential field.',
      ],
    },
    {
      heading: 'Clamp-on (stakeless) method and its limits',
      body: [
        'A clamp-on tester induces a voltage in the earth loop and measures the resulting current. It needs a loop: the electrode under test in series with all the other earths in parallel.',
        'It works where many electrodes are connected in parallel, because their combined resistance is small compared with the one under test. Fluke states that where there is only one path to ground, as at many single buildings, the method will not give an acceptable value and fall-of-potential must be used.',
        'It also reads any metallic loop (bonding, cable screens) that closes around the jaw, which can read low and look good when the electrode itself is poor.',
      ],
    },
    {
      heading: 'Who sets the target value',
      body: [
        'There is no single value that applies to every electrode. The required value comes from what the electrode has to do: automatic disconnection, lightning protection, a generator neutral earth, a telecom or IT reference, or a substation where step and touch voltages govern.',
        `For a TT installation protected by an RCD, IEC 60364-4-41 411.5.3 (BS 7671 411.5.3) requires RA × IΔn ≤ 50 V. For a 30 mA RCD that is ${fx(ra30, 0)} Ω; for 100 mA it is ${fx(ra100, 0)} Ω. BS 7671 adds a note that a value above 200 Ω may not be stable, because soil dries and freezes.`,
        'The often-quoted 25 Ω is from the US National Electrical Code (250.53): a single rod above 25 Ω must be supplemented by a second electrode. It is not a performance target and it is not Kenyan law.',
        'We did not find a numeric earth electrode resistance in the Kenyan installation rules we read (the 2006 Rules contain no test values). Where a value is set by the system designer, a lightning protection design, Kenya Power for a supply-side earth, or an equipment maker, that value governs.',
      ],
    },
  ],
  procedures: [
    {
      system: 'earthing',
      title: 'Building or installation electrode by fall-of-potential',
      setup: 'Three-pole earth tester, two spikes, leads long enough for the chosen distance. The installation supply isolated, or a second earth path kept in place, before the electrode is disconnected.',
      steps: [
        'Make the installation safe first. With the electrode disconnected, the installation has no earth: isolate the supply, or keep another earth path connected and test with the clamp-on method instead.',
        'Open the test link so the tester measures the electrode alone, not the electrode in parallel with the supply earth.',
        'Drive the current spike C in a straight line from the electrode, at a distance several times the electrode’s size. Fluke’s spacing table: a 3 m rod with the potential spike at 20 m and the current spike at 30 m.',
        'Drive the potential spike P at 62 % of the distance to C.',
        'Connect E to the electrode, P and C to the spikes. Check the tester’s spike-resistance and noise indications. Measure.',
        'Move P about 1 m nearer and 1 m further and measure again. Accept the value only if the three agree closely.',
        'Close the test link and check it is tight before restoring supply.',
      ],
      record: 'Value, spike distances and direction, weather and soil condition (wet or dry season), and the three readings.',
    },
    {
      system: 'generator',
      title: 'Generator neutral earth electrode',
      setup: 'As above. Set stopped and locked off, mains isolated if the set is connected to an ATS.',
      steps: [
        'Identify the electrode the set’s neutral-earth link is bonded to, and its test link.',
        'With the set and supply isolated, open the test link and measure by fall-of-potential.',
        'Compare with the value in the installation design. On a TN-S system the generator earth also gives the fault path for automatic disconnection, which is checked by earth fault loop impedance, not by electrode resistance alone.',
        'Reconnect and check the neutral-earth link arrangement matches the design (one link, at the source in service).',
      ],
    },
    {
      system: 'earthing',
      title: 'Clamp-on test on a multi-earthed system',
      setup: 'Clamp-on earth tester. Use only where the electrode is one of many in parallel.',
      steps: [
        'Clamp around the conductor from the electrode to the rest of the system, below any bonding that would form a local loop.',
        'Read the loop resistance. A very low reading may be a metal loop, not the electrode.',
        'Confirm any doubtful electrode by fall-of-potential.',
      ],
    },
    {
      system: 'solar-pv',
      title: 'PV array and inverter earthing',
      setup: 'Earth tester for the electrode; low-resistance ohmmeter for bonding continuity.',
      steps: [
        'Measure the electrode the array frame and the inverter earth are connected to, by fall-of-potential.',
        'Check continuity of protective earthing and equipotential bonding of the array frames (an IEC 62446-1 Category 1 test) with a low-resistance ohmmeter. That is continuity, not electrode resistance.',
        'Lightning protection earthing, where fitted, follows its own design and is not replaced by the array earth.',
      ],
    },
  ],
  readings: [
    {
      system: 'earthing',
      quantity: 'TT installation electrode with RCD protection',
      expected: 'RA × IΔn ≤ 50 V',
      tolerance: `30 mA RCD: RA ≤ ${fx(ra30, 0)} Ω. 100 mA RCD: RA ≤ ${fx(ra100, 0)} Ω. Above 200 Ω may not be stable.`,
      source: 'IEC 60364-4-41 / BS 7671 411.5.3, and BS 7671 Table 41.5 note, as explained by the IET (Wiring Matters, Sept 2021).',
      sourceIds: ['iet-tt'],
      basis: 'standard',
    },
    {
      system: 'earthing',
      quantity: 'Fall-of-potential potential spike position',
      expected: '61.8 % of the electrode-to-current-spike distance (uniform soil)',
      tolerance: 'Readings with the spike moved about 1 m either way agree closely; a large change (Fluke cites about 30 %) means the spikes are too close',
      source: 'IEEE 81-2012 Annex C via Metrel; Fluke fall-of-potential note; Megger application note.',
      sourceIds: ['metrel-62', 'fluke-fop', 'megger-ground'],
      basis: 'manufacturer',
    },
    {
      system: 'earthing',
      quantity: 'Clamp-on method validity',
      expected: 'Valid only on a multi-earthed system with a low-resistance parallel return',
      tolerance: 'Single electrode with no other path: no valid reading; use fall-of-potential',
      source: 'Fluke, stakeless method.',
      sourceIds: ['fluke-stakeless'],
      basis: 'manufacturer',
    },
    {
      system: 'generator',
      quantity: 'Generator, lightning protection, telecom or substation earth',
      expected: 'The value in the system design or the equipment maker’s requirement',
      tolerance: 'No universal figure. We found no numeric value in the Kenyan installation rules we read.',
      source: 'Installation design; Kenya Power for supply-side earths; Electric Power (Electrical Installation Work) Rules 2006 read and found to contain no test values.',
      sourceIds: ['ke-rules-2006'],
      basis: 'nameplate',
    },
  ],
  meter: {
    checks: [
      'Test on a known resistance: most makers describe a check with a fixed resistor connected across E, P and C, or supply a check resistor.',
      'Read the tester’s spike-resistance and noise warnings. A high spike resistance (dry soil) or high noise invalidates the reading; wet the spikes or move them.',
      'Repeat with the spikes on a different line (90° away). Agreement within the tester’s accuracy shows the result does not depend on one direction.',
      'Calibration traceable through an ISO/IEC 17025 accredited laboratory; interval set by the user (ILAC-G24).',
    ],
    errors: [
      { cause: 'Spikes too close', effect: 'Overlapping resistance zones; reading depends on spike position', control: 'Move C further out until readings agree' },
      { cause: 'Test link left closed', effect: 'Measures the electrode in parallel with the supply earth: reads low', control: 'Open the test link (with the installation made safe)' },
      { cause: 'Buried metal or parallel leads', effect: 'Distorted potential field', control: 'Change direction; separate the P and C leads' },
      { cause: 'Season', effect: 'Dry-season readings are higher than wet-season', control: 'Record the season; design for the dry-season value' },
      { cause: 'Clamp-on used on a single electrode or around a bonding loop', effect: 'No reading, or a low reading from metal', control: 'Use fall-of-potential' },
    ],
    uncertainty: {
      quantity: 'Earth electrode resistance',
      unit: 'Ω',
      reading: 25.0,
      decimals: 1,
      spec: { form: 'pct+digits', pctOfReading: 2.0, digits: 3, resolution: 0.1 },
      conclusion:
        'The instrument contributes about ±0.92 Ω at 95 % confidence (24.1 to 25.9 Ω). In practice the spike position and the season move an electrode reading by far more than this. The instrument specification is the smallest part of the uncertainty; the method is the largest.',
    },
  },
  mistakes: [
    'Disconnecting the main earth with the installation energised.',
    'Taking one reading at 62 % and not moving the spike to prove it.',
    'Using the clamp-on method on a house with one rod.',
    'Quoting 25 Ω, 10 Ω or 1 Ω as “the standard” without saying whose requirement it is.',
    'Measuring an electrode with a multimeter.',
  ],
  safety: [
    'An earth conductor can carry current. Check it with a clamp before disconnecting.',
    'Long test leads across a site can pick up dangerous voltage during a fault elsewhere, and during lightning. Do not test during a thunderstorm.',
    'Make the installation safe before opening a test link, and close the link before restoring supply.',
  ],
  related: [
    { href: '/repair-centre/safety', label: 'Safety hub' },
    { href: '/repair-centre/industrial-electronics/drive-motor-cable-screening-earth-leakage', label: 'Drive motor cable screening and earth leakage' },
    { href: '/repair-centre/solar/solar-string-fault-diagnosis', label: 'Solar string fault diagnosis' },
    { href: '/repair-centre/testing-tools', label: 'Testing tools hub' },
  ],
  citedIn: ['metrel-62', 'fluke-fop', 'megger-ground', 'fluke-stakeless', 'iet-tt', 'nec-250-53', 'ke-rules-2006', 'iec62446-1', 'ilac-g24'],
};
