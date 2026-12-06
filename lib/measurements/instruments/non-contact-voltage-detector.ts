import type { InstrumentGuide } from '../types';

export const NON_CONTACT_VOLTAGE_DETECTOR: InstrumentGuide = {
  slug: 'non-contact-voltage-detector',
  name: 'Non-contact voltage detector',
  short: 'Non-contact detector',
  metaTitle: 'Non-Contact Voltage Detector: Uses and Limits',
  metaDescription:
    'What a non-contact voltage detector (volt stick) can and cannot tell you: AC field detection, false negatives on shielded cable and DC, why it must never be used to prove a circuit dead.',
  summary:
    'A non-contact voltage detector senses the electric field around an AC conductor and lights or beeps. It is useful for finding which cable is live. It is not a test for dead: HSE GS38 says these devices should only be used to identify live equipment, not to prove it dead.',
  measures: ['Presence of AC voltage near a conductor (indication only, no value)'],
  systems: ['supply', 'generator', 'ups-inverter', 'solar-pv'],
  instrumentStandard: [
    'A non-contact detector gives no voltage value and has no accuracy specification. It is an indicator.',
    'It belongs alongside, never instead of, a two-pole voltage tester to IEC 61243-3 and a proving unit.',
  ],
  illustrations: [
    {
      key: 'ncv-use',
      title: 'Using a non-contact detector to find a live cable',
      description:
        'A detector tip held against the insulation of a single-core cable in a trunking, lit and beeping. A second, dead-looking cable next to it is marked “no indication: not proof of dead”.',
    },
    {
      key: 'ncv-false-negative',
      title: 'Why a detector stays silent on a live conductor',
      description:
        'Four cases where a live conductor gives no indication: a screened or armoured cable whose earthed screen blocks the field; a DC circuit such as a PV string or battery cable; a conductor inside an earthed metal enclosure or conduit; and a detector with a flat battery.',
    },
    {
      key: 'ncv-vs-two-pole',
      title: 'Find live with a detector; prove dead with a two-pole tester',
      description:
        'A decision chart. To find which cable is live, a non-contact detector may be used. To prove a circuit dead before work, use a two-pole voltage tester proved on a proving unit before and after: prove, test, prove.',
    },
  ],
  principles: [
    {
      heading: 'What it senses',
      body: [
        'An AC conductor at a voltage above earth creates an alternating electric field. The detector couples to it capacitively through the user’s body and lights or sounds when the coupled signal passes its threshold.',
        'Fluke lists its common non-contact detectors as AC only. A steady DC voltage creates no alternating field, so the detector cannot see PV strings, battery banks or DC buses.',
      ],
    },
    {
      heading: 'Why silence proves nothing',
      body: [
        'An earthed screen or armour around a cable blocks the field. So does an earthed metal enclosure or conduit.',
        'Fluke notes false readings when the test point touches earthed metal or the cable is partly buried, and that a flat battery stops the indication.',
        'How the user stands (insulating footwear, a ladder) changes the coupling, and so the sensitivity.',
        'EC&M calls the belief that no indication means no voltage a common misconception. HSE GS38 (para 13) is explicit: these devices should only be used for identifying live equipment, not for proving it dead; only devices that make contact with the conductor should be used to prove dead.',
      ],
    },
    {
      heading: 'Why it can also light on a dead conductor',
      body: [
        'A disconnected conductor running alongside a live one picks up coupled voltage and can light the detector. The same ghost voltage fools a high-impedance multimeter. A low-impedance test (a multimeter on LoZ, or a two-pole tester with a load function) shows the difference.',
      ],
    },
  ],
  procedures: [
    {
      system: 'supply',
      title: 'Tracing which cable is live',
      setup: 'Detector checked on a known live socket or the proving unit’s AC output first.',
      steps: [
        'Check the detector lights on a known live source.',
        'Run the tip along each cable. A cable that lights is live (or carries coupled voltage).',
        'Check the detector again on the known source.',
        'Before any work: isolate, lock off and prove dead with a two-pole tester. The detector result is not part of the proof.',
      ],
    },
    {
      system: 'generator',
      title: 'Generator and changeover panels',
      setup: 'As above.',
      steps: [
        'A changeover panel has two sources. A detector may help find which side is live, but a set on auto can start and energise the generator side at any moment.',
        'Isolate both sources and lock off the set’s controller before work; prove dead with a two-pole tester on every incoming and outgoing terminal.',
      ],
    },
    {
      system: 'solar-pv',
      title: 'PV and battery circuits',
      setup: 'Do not use a non-contact detector on DC circuits.',
      steps: [
        'Use a two-pole tester or a multimeter rated for the DC voltage.',
        'Remember that a PV array is live in daylight whatever any instrument shows at an open isolator.',
      ],
    },
    {
      system: 'ups-inverter',
      title: 'UPS output circuits',
      setup: 'Detector proved on a known source.',
      steps: [
        'A UPS output stays live on battery when the input is isolated. A detector may show this quickly.',
        'Before work on the output circuit, isolate the UPS output (and the UPS itself if working inside) and prove dead with a two-pole tester.',
      ],
    },
  ],
  readings: [
    {
      system: 'supply',
      quantity: 'Indication on a known live AC source',
      expected: 'Lamp and/or tone',
      tolerance: 'No indication on a known live source: the detector is faulty or the battery is flat. Do not use it.',
      source: 'HSE GS38, para 20 (prove the device before and after use).',
      sourceIds: ['hse-gs38'],
      basis: 'standard',
    },
    {
      system: 'supply',
      quantity: 'No indication on a conductor',
      expected: 'Means only that this detector did not sense an AC field here',
      tolerance: 'Never proof of dead',
      source: 'HSE GS38, para 13; EC&M.',
      sourceIds: ['hse-gs38', 'ecm-ncv'],
      basis: 'standard',
    },
    {
      system: 'solar-pv',
      quantity: 'DC circuits (PV strings, battery cables, DC bus)',
      expected: 'No indication, whether live or not',
      tolerance: 'Not applicable: AC-only device',
      source: 'Fluke, non-contact voltage testers (DC: no).',
      sourceIds: ['fluke-ncv'],
      basis: 'manufacturer',
    },
  ],
  meter: {
    checks: [
      'Before and after each use, check on a known live AC source or a proving unit with an AC output.',
      'Replace the battery at the maker’s interval, not when it fails; a flat battery gives no indication on a live conductor.',
      'Inspect the case: a cracked tip or case can let moisture in and change sensitivity.',
    ],
    errors: [
      { cause: 'Earthed screen, armour, metal conduit or enclosure', effect: 'No indication on a live conductor', control: 'Do not rely on it; use a two-pole tester at an exposed terminal' },
      { cause: 'DC circuit', effect: 'No indication on a live conductor', control: 'Two-pole tester or DC-rated multimeter' },
      { cause: 'Flat battery', effect: 'No indication on a live conductor', control: 'Check before and after on a known source' },
      { cause: 'Coupled (ghost) voltage', effect: 'Indication on a dead conductor', control: 'Low-impedance test: LoZ, or a two-pole tester with a load function' },
      { cause: 'User insulated from earth', effect: 'Reduced sensitivity', control: 'Do not rely on it; use a two-pole tester' },
    ],
    noUncertaintyReason:
      'A non-contact detector gives an indication, not a value, and has no accuracy specification to turn into an uncertainty. Its errors are false negatives and false positives, listed above.',
  },
  mistakes: [
    'Proving a circuit dead with a non-contact detector.',
    'Checking a PV string or battery cable with one.',
    'Using one through armoured cable, or inside a steel panel, and trusting the silence.',
    'Skipping the check on a known live source because the detector “worked yesterday”.',
  ],
  safety: [
    'Never use a non-contact detector to prove dead (HSE GS38, para 13).',
    'Treat every conductor as live until proved dead with a two-pole tester and a proving unit.',
    'A detector does not reduce the PPE or approach distance needed near live parts.',
  ],
  related: [
    { href: '/repair-centre/safety/safe-isolation-and-proving-dead', label: 'Safe isolation and proving dead' },
    { href: '/repair-centre/measurements/two-pole-voltage-tester', label: 'Two-pole voltage tester and proving unit' },
    { href: '/repair-centre/ats-changeover/ats-not-changing-over', label: 'ATS not changing over' },
    { href: '/repair-centre/safety', label: 'Safety hub' },
  ],
  citedIn: ['hse-gs38', 'fluke-ncv', 'ecm-ncv', 'iec61243-3'],
};
