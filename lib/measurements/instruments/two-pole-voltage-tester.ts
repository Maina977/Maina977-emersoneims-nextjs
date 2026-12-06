import type { InstrumentGuide } from '../types';

/** Every pair a two-pole tester must check on a three-phase four-wire circuit with earth. */
export const THREE_PHASE_TEST_PAIRS = [
  'L1-L2', 'L2-L3', 'L3-L1',
  'L1-N', 'L2-N', 'L3-N',
  'L1-E', 'L2-E', 'L3-E',
  'N-E',
];
export const SINGLE_PHASE_TEST_PAIRS = ['L-N', 'L-E', 'N-E'];

export const TWO_POLE_VOLTAGE_TESTER: InstrumentGuide = {
  slug: 'two-pole-voltage-tester',
  name: 'Two-pole voltage tester and proving unit',
  short: 'Two-pole tester',
  metaTitle: 'Proving Dead: Two-Pole Tester and Proving Unit',
  metaDescription:
    'How to prove a circuit dead before work with a two-pole voltage tester to IEC 61243-3 and a proving unit: prove-test-prove, every test pair on single and three-phase circuits, probe tips per GS38.',
  summary:
    'Proving dead is the one measurement where a wrong answer kills. The instrument is a two-pole voltage tester to IEC 61243-3, used with a proving unit in the sequence prove, test, prove. The method matters more than the make.',
  measures: ['Presence or absence of AC or DC voltage between two points, by contact'],
  systems: ['supply', 'generator', 'ups-inverter', 'solar-pv', 'motors-pumps'],
  instrumentStandard: [
    'IEC 61243-3: two-pole low-voltage detectors for AC up to 1 000 V and DC up to 1 500 V. The standard says these are not measuring instruments.',
    'HSE GS38: two-pole detectors to BS EN 61243-3 need no additional fuses in their leads. Probes with no more than 4 mm of exposed tip, preferably 2 mm or less, or spring-loaded shrouded tips; finger guards.',
    'A proving unit: a small battery-powered source made to prove the tester’s indication, so you do not need to touch a live circuit to prove the tester.',
  ],
  illustrations: [
    {
      key: 'tp-prove-test-prove',
      title: 'Prove, test, prove',
      description:
        'Three panels in sequence. One: the two-pole tester on the proving unit, indicating voltage. Two: the tester on the isolated circuit, no indication. Three: the tester back on the proving unit, indicating voltage again, which proves it was working during step two.',
    },
    {
      key: 'tp-test-pairs',
      title: 'All ten test pairs on a three-phase isolator',
      description:
        'The outgoing terminals of a locked-off three-phase isolator, L1, L2, L3, N and the earth bar. Lines connect each tested pair: L1-L2, L2-L3, L3-L1, L1-N, L2-N, L3-N, L1-E, L2-E, L3-E and N-E.',
    },
    {
      key: 'tp-probe-tips',
      title: 'Probe tips and finger guards per GS38',
      description:
        'A probe with a finger guard and a shrouded tip, showing no more than 4 mm of exposed metal and preferably 2 mm or less; beside it, an unshrouded long-tip probe marked unsuitable.',
    },
  ],
  principles: [
    {
      heading: 'Prove, test, prove',
      body: [
        'HSE GS38 (para 20): devices used to prove dead should be proved before and after use, preferably on a proving unit, or otherwise on a known live source.',
        'Proving before shows the tester works now. Proving after shows it did not fail during the test. Without the second proof, a tester that died between the two steps reports a live circuit as dead.',
      ],
    },
    {
      heading: 'Test every pair',
      body: [
        'A conductor can be live to one point and not another. Test between every pair of conductors and from each to earth.',
        'Single phase: L-N, L-E, N-E (three tests).',
        'Three phase with neutral: L1-L2, L2-L3, L3-L1, L1-N, L2-N, L3-N, L1-E, L2-E, L3-E, N-E (ten tests).',
        'Test at the point of work, on the conductors you will touch, after isolation and lock-off. A dead outgoing terminal on the isolator does not prove a cable fed from elsewhere is dead.',
      ],
    },
    {
      heading: 'Why not a multimeter, and why not a detector',
      body: [
        'A multimeter can be used if it is proved before and after on the same range, but it is easy to leave on the wrong range or with a lead in the current jack. A dedicated two-pole tester has no ranges to get wrong.',
        'A non-contact detector must not be used to prove dead (GS38 para 13).',
      ],
    },
    {
      heading: 'Who may do it in Kenya',
      body: [
        'Isolation and proving dead are part of electrical installation work. In Kenya that work is licensed by EPRA under the Energy Act 2019; the gazetted Electric Power (Electrical Installation Work) Rules, 2006 set the worker licence classes. Work on live circuits, including the proving step at a live board, is for competent, licensed persons.',
      ],
    },
  ],
  procedures: [
    {
      system: 'supply',
      title: 'Proving a final circuit dead at the board',
      setup: 'Two-pole tester to IEC 61243-3, proving unit, personal padlock and tag.',
      steps: [
        'Identify the circuit. Switch off and lock off the circuit breaker or isolator with your own padlock. Tag it.',
        'Prove the tester on the proving unit.',
        'At the point of work, test L-N, L-E, N-E.',
        'Prove the tester again on the proving unit.',
        'Only then treat the circuit as dead. If anyone else removes a lock, start again.',
      ],
    },
    {
      system: 'generator',
      title: 'Proving dead on a generator or changeover panel',
      setup: 'As above, plus the set’s controller switched to off or stop and locked, and the starting battery disconnected where the work requires it.',
      steps: [
        'Isolate the mains supply and the generator output, and lock off both. Lock the controller in off so the set cannot auto-start.',
        'Prove the tester. Test all ten pairs on each incoming side of the changeover and on the outgoing terminals.',
        'Prove the tester again.',
        'Remember control circuits: a panel can have separately fed auxiliary supplies, battery-charger supplies and heater supplies. Test them too.',
      ],
    },
    {
      system: 'ups-inverter',
      title: 'Proving dead on UPS or inverter circuits',
      setup: 'Two-pole tester rated for the DC voltage of the battery and DC bus.',
      steps: [
        'Isolate the input, the battery and the output, following the maker’s shutdown sequence.',
        'Wait the maker’s stated capacitor discharge time.',
        'Prove the tester, test the AC terminals (all pairs) and the DC terminals (positive-negative, each to earth), then prove the tester again.',
      ],
    },
    {
      system: 'solar-pv',
      title: 'PV DC circuits',
      setup: 'Two-pole tester with a DC rating above the array maximum Voc.',
      steps: [
        'Open the DC isolator. The array side remains live in daylight: the proof applies only to the inverter side of the open isolator.',
        'Prove, test positive-negative and each to earth on the side you will work on, prove again.',
      ],
    },
    {
      system: 'motors-pumps',
      title: 'Motor terminal box',
      setup: 'Isolator at the motor (local isolator) and at the starter both locked off where fitted.',
      steps: [
        'Prove the tester. At the terminal box, test all three phases to each other and to earth (and any heater or thermistor circuit, which may be fed separately).',
        'Prove the tester again.',
        'For a motor driven by a VFD, wait the drive’s stated DC bus discharge time before opening the terminal box.',
      ],
    },
  ],
  readings: [
    {
      system: 'supply',
      quantity: 'Tester on the proving unit, before and after',
      expected: 'Voltage indication',
      tolerance: 'No indication: do not use the tester',
      source: 'HSE GS38, para 20.',
      sourceIds: ['hse-gs38'],
      basis: 'standard',
    },
    {
      system: 'supply',
      quantity: 'Single-phase circuit, isolated',
      expected: 'No indication on L-N, L-E, N-E (3 tests)',
      tolerance: 'Any indication: not dead. Stop and find the source.',
      source: 'HSE GS38; IEC 61243-3 tester.',
      sourceIds: ['hse-gs38', 'iec61243-3'],
      basis: 'standard',
    },
    {
      system: 'supply',
      quantity: 'Three-phase four-wire circuit, isolated',
      expected: 'No indication on all 10 pairs',
      tolerance: 'Any indication: not dead',
      source: 'HSE GS38; IEC 61243-3 tester.',
      sourceIds: ['hse-gs38', 'iec61243-3'],
      basis: 'standard',
    },
    {
      system: 'supply',
      quantity: 'Probe exposed tip',
      expected: '≤ 4 mm; preferably ≤ 2 mm or spring-loaded shrouded',
      tolerance: 'Longer tips: replace the probes',
      source: 'HSE GS38 (4th ed.).',
      sourceIds: ['hse-gs38'],
      basis: 'standard',
    },
    {
      system: 'solar-pv',
      quantity: 'Tester voltage range',
      expected: 'Up to 1 000 V AC and 1 500 V DC for IEC 61243-3 devices (check your tester’s marking)',
      tolerance: 'Tester rating must exceed the highest voltage present, including cold-morning PV Voc',
      source: 'IEC 61243-3:2014, scope.',
      sourceIds: ['iec61243-3'],
      basis: 'standard',
    },
  ],
  meter: {
    checks: [
      'Prove before and after every test on the proving unit (GS38 para 20).',
      'Check the proving unit itself: its own battery indication, and that it lights a second known-good tester.',
      'Inspect leads and probes before use: no cuts, cracks or exposed conductor; tips per GS38.',
      'Check the tester’s self-test or continuity function if it has one.',
    ],
    errors: [
      { cause: 'Tester failed during the test', effect: 'A live circuit reads dead', control: 'Prove after, as well as before' },
      { cause: 'Not every pair tested', effect: 'Live conductor missed (for example L-E on a lost neutral)', control: 'Test all pairs, every time' },
      { cause: 'Testing at the isolator instead of the point of work', effect: 'Back-feed or a second supply missed', control: 'Test where you will work' },
      { cause: 'Capacitive or induced voltage on a long dead cable', effect: 'Indication on an isolated circuit', control: 'Treat as live until the source is understood; follow the site’s procedure for induced voltage' },
    ],
    noUncertaintyReason:
      'IEC 61243-3 detectors indicate the presence of voltage; the standard states they are not measuring instruments. There is no accuracy specification to turn into an uncertainty. Their reliability comes from prove-test-prove.',
  },
  mistakes: [
    'Proving the tester before but not after.',
    'Testing L-N only and missing a live L-E.',
    'Using a non-contact detector or a test lamp of unknown condition.',
    'Assuming a dead isolator means a dead panel: generator panels, UPS outputs and PV have other sources.',
  ],
  safety: [
    'Lock off with your own padlock before testing; keep the key.',
    'Keep fingers behind the probe finger guards.',
    'Do not hold both probes in one hand across a live board.',
    'If any test indicates voltage, stop. Do not start work until the source is found and isolated.',
  ],
  related: [
    { href: '/repair-centre/safety/safe-isolation-and-proving-dead', label: 'Safe isolation and proving dead' },
    { href: '/repair-centre/measurements/non-contact-voltage-detector', label: 'Non-contact voltage detector: limits' },
    { href: '/repair-centre/ups/ups-will-not-power-on', label: 'UPS will not power on' },
    { href: '/repair-centre/safety', label: 'Safety hub' },
  ],
  citedIn: ['iec61243-3', 'hse-gs38', 'ke-rules-2006', 'ke-energy-act-2019'],
};
