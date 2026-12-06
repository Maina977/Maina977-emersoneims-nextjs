import type { InstrumentGuide } from '../types';
import { irCorrectedTo40C, irCorrectedTo40CThermoset, polarisationIndex } from '../calc';
import { fx } from '../format';

const r40from30 = irCorrectedTo40C(50, 30);
const r40from20 = irCorrectedTo40C(50, 20);
const r40thermoset20 = irCorrectedTo40CThermoset(50, 20);
const piExample = polarisationIndex(300, 120);

export const INSULATION_RESISTANCE_TESTER: InstrumentGuide = {
  slug: 'insulation-resistance-tester',
  name: 'Insulation resistance tester',
  short: 'Insulation tester',
  metaTitle: 'Insulation Resistance Testing: Megger Method',
  metaDescription:
    'Insulation resistance testing of installations, generators, motors, borehole pumps and PV arrays: test voltage, IEC 60364-6 and IEEE 43 minimums, polarisation index, 40 °C correction, discharge.',
  summary:
    'An insulation resistance tester (often called a megger) applies a DC test voltage between conductors and earth and reports the resistance in megohms. The test voltage is chosen from the circuit voltage, electronics are disconnected first, and the circuit is discharged afterwards.',
  measures: ['Insulation resistance (MΩ, GΩ) at 250, 500, 1 000 V d.c. and higher', 'Timed readings for the polarisation index (1 and 10 minutes)', 'Residual voltage after the test (on testers that display it)'],
  systems: ['supply', 'generator', 'motors-pumps', 'solar-pv', 'ups-inverter'],
  instrumentStandard: [
    'Safety: IEC 61010 series, category and voltage rating for the circuit it is connected to (a tester can be connected to a circuit wrongly believed dead).',
    'A live-circuit warning that inhibits the test when voltage is present, and an automatic discharge with a residual-voltage display.',
    'For PV arrays, a tester whose maker states it is suitable for PV: the array cannot be switched off in daylight, and the tester must withstand the array voltage across its terminals.',
  ],
  illustrations: [
    {
      key: 'ir-face',
      title: 'Insulation tester set to 500 V',
      description:
        'An insulation tester face with the selector on 500 V, test leads in the line (+) and earth (−) terminals, and a display reading 1 250 MΩ. The live-circuit warning lamp and the TEST button are marked.',
    },
    {
      key: 'ir-motor-box',
      title: 'Insulation test of a motor at its terminal box',
      description:
        'A motor terminal box with supply cables removed. Terminals U1, V1 and W1 are linked together and connected to the tester line lead; the earth lead is on the frame earth stud. Arrows show test voltage stressing the insulation between windings and frame.',
    },
    {
      key: 'ir-alternator-avr',
      title: 'Generator alternator: disconnect the AVR first',
      description:
        'An alternator schematic with main stator terminals U, V, W and N linked together to the tester line lead and the frame to the earth lead. The AVR is shown disconnected with its sensing and excitation leads lifted, and the neutral-earth link removed.',
    },
    {
      key: 'ir-pi-curve',
      title: 'Polarisation index: resistance rising with time',
      description:
        'A graph of insulation resistance against time over 10 minutes. A healthy dry winding rises steadily (PI above 2); a wet or contaminated winding stays flat (PI near 1). The 1-minute and 10-minute readings are marked.',
    },
  ],
  principles: [
    {
      heading: 'Choose the test voltage from the circuit voltage',
      body: [
        'For installation circuits, IEC 60364-6 Table 6.1 sets the test voltage: 250 V d.c. for SELV and PELV, 500 V d.c. for circuits up to and including 500 V (230/400 V circuits), 1 000 V d.c. above 500 V.',
        'For rotating machines, IEEE 43-2013 Table 1 gives 500 V d.c. for windings rated below 1 000 V, rising to 500 to 1 000 V for 1 000 to 2 500 V windings, and higher for medium-voltage machines. Rated voltage is line-to-line for three-phase machines.',
        'Where a maker gives a test voltage (the Stamford HC alternator manual uses 500 V; Franklin and Grundfos state theirs for submersible motors) use the maker’s value for that machine.',
      ],
    },
    {
      heading: 'Disconnect electronics first',
      body: [
        'IEC 60364-6 6.4.3.3: surge protective devices and other equipment likely to influence the test or be damaged are disconnected before the test. Where that is not reasonably practicable, the test voltage for that circuit may be reduced to 250 V d.c., with a minimum of 1 MΩ.',
        'The Stamford HC manual states that the AVR contains electronic components that would be damaged by the test voltage and must be disconnected before any insulation test. Voltage transformers and temperature sensors are disconnected too.',
        'Inverters, UPS units, VFDs, chargers, controllers, LED drivers and SPDs are disconnected or the circuit is split so they are outside the test. The repair-centre guide on insulation testing and electronics gives the method.',
      ],
    },
    {
      heading: 'Temperature and the 40 °C correction',
      body: [
        'Insulation resistance falls as temperature rises. IEEE 43-2013 corrects readings to 40 °C: R40 = K_T × R(T). The factor K_T depends on the insulation system (IEEE 43-2013 Table 2).',
        'Modern thermosetting insulation (epoxy and polyester, almost every motor and alternator built since the 1960s) has a flat curve: K_T ≈ 0.8 at 20 °C and 0.9 at 30 °C, rising to 1.5 at 50 °C and 2.3 at 60 °C.',
        'Old thermoplastic insulation (asphaltic, mostly before the 1960s) follows the steeper rule that resistance halves for every 10 °C rise: K_T = 0.5^((40 − T)/10). Many field guides, including Fluke’s, quote this halving rule for every winding; on a modern winding it over-corrects.',
        `Example: 50 MΩ measured at 20 °C on a modern epoxy winding corrects to ${fx(r40thermoset20, 1)} MΩ at 40 °C. Applying the old halving rule would give ${fx(r40from20, 1)} MΩ, making a sound winding look marginal. On thermoplastic insulation, 50 MΩ at 30 °C corrects to ${fx(r40from30, 1)} MΩ.`,
        'The equations were developed on clean, dry bars and may not apply to wet or contaminated windings. For trending, test at a similar temperature each time and record the winding temperature.',
      ],
    },
    {
      heading: 'Polarisation index',
      body: [
        'PI is the 10-minute reading divided by the 1-minute reading, with the test voltage held throughout. Clean, dry insulation keeps absorbing charge and its resistance keeps rising; wet or contaminated insulation leaks and stays flat.',
        `Example: 120 MΩ at 1 minute and 300 MΩ at 10 minutes gives PI = ${fx(piExample, 1)}.`,
        'IEEE 43-2013 minimum PI: 1.5 for class 105 (A) insulation, 2.0 for class 130 (B) and above. Where the 1-minute value corrected to 40 °C is above 5 000 MΩ, the PI may or may not indicate condition (clause 12.2.2).',
      ],
    },
    {
      heading: 'Discharge after the test',
      body: [
        'Cables and windings store charge at the test voltage. Leave the leads connected after the test until the tester shows the circuit discharged; most testers discharge automatically through the leads.',
        'AEMC recommends a discharge time of four to five times the duration the test voltage was applied; IEEE 43 asks for at least four times. Absorbed charge can bring the voltage back if the earthing is removed too soon. The Stamford manual earths the winding for five minutes after each test.',
      ],
    },
  ],
  procedures: [
    {
      system: 'supply',
      title: 'Installation circuits at the distribution board',
      setup: '500 V d.c. for 230/400 V circuits. Circuit isolated, locked off and proved dead.',
      steps: [
        'Disconnect or switch out all loads and electronic equipment. Remove or disconnect SPDs. Remove lamps where practicable.',
        'Test between live conductors (L-N, and L-L on three phase) and between live conductors joined together and the protective conductor.',
        'Where the neutral is linked to earth at the main earthing terminal, IEC 60364-6 requires it disconnected for the test.',
        'Hold the test until the reading settles, typically a minute. Record the value or “> range”.',
        'Let the tester discharge the circuit before removing the leads. Reconnect everything you removed.',
      ],
    },
    {
      system: 'generator',
      title: 'Alternator main stator',
      setup: '500 V d.c. (Stamford HC manual; check your alternator maker). Set stopped, starting locked out, output breaker open and locked.',
      steps: [
        'Disconnect the AVR: sensing leads and exciter leads. Disconnect voltage transformers and any controller sensing; disconnect and earth RTDs or thermistors.',
        'Disconnect the neutral-earth link. Disconnect the load cables at the alternator terminals.',
        'Link U, V, W and N together. Tester line lead to the link, earth lead to the alternator frame.',
        'Apply 500 V for one minute. Record the reading and the winding temperature.',
        'Earth the winding for at least five minutes before touching (Stamford), longer after a long test.',
        'Below the maker’s minimum: dry the winding by the maker’s method and retest. The Stamford manual says the machine must not be put into service until the minimum is achieved.',
        'Reconnect the AVR, neutral-earth link and sensing exactly as found.',
      ],
      record: 'Reading, test voltage, duration, winding temperature, humidity.',
    },
    {
      system: 'motors-pumps',
      title: 'Low-voltage motor, with PI where needed',
      setup: '500 V d.c. for motors rated below 1 000 V (IEEE 43-2013 Table 1). Motor isolated, locked off, proved dead; VFD or soft starter disconnected from the motor cables.',
      steps: [
        'Disconnect the supply cables at the terminal box, or at the starter if testing the cable as well (record which).',
        'Link the line terminals; tester line lead to the link, earth lead to the frame.',
        'For a spot test, read at 1 minute and correct to 40 °C. For PI, keep the voltage on and read at 1 and 10 minutes.',
        'Compare the corrected 1-minute value with IEEE 43 minimums and with the motor’s own history.',
        'Discharge: leave the leads connected for at least four times the test time.',
      ],
    },
    {
      system: 'motors-pumps',
      title: 'Borehole submersible pump motor from the surface',
      setup: 'Test voltage from the motor maker: Franklin AIM values are for 500 V d.c.; Grundfos MS motors are tested at 500 V d.c. for 2 minutes.',
      steps: [
        'Isolate and lock off at the control panel. Disconnect the drop cable conductors from the panel or starter, and any drive.',
        'Test each drop cable conductor to earth (the earth conductor of the drop cable or the pump column if metallic and bonded).',
        'The reading includes the drop cable and its joints. Compare with the maker’s “motor with drop cable” values, not the motor-alone values.',
        'A low reading on all three conductors points to the motor or a common splice; one low conductor points to that cable core or its joint.',
      ],
    },
    {
      system: 'solar-pv',
      title: 'PV array DC insulation',
      setup: 'Test voltage from IEC 62446-1 Table 2 by system voltage. Tester stated by its maker as suitable for PV. Inverter disconnected; SPDs disconnected.',
      steps: [
        'Open the DC isolator and disconnect the string or array from the inverter. The array stays live in daylight: work with insulated tools and gloves.',
        'Either test positive-to-earth and negative-to-earth separately, or short the string positive and negative together through a device rated for the array’s voltage and current and test the shorted pair to earth. Fluke describes both.',
        'Apply the test voltage between the array conductors and earth. Record the reading.',
        'Discharge before removing the leads, then remove any short-circuit switch with the array current in mind.',
      ],
    },
    {
      system: 'ups-inverter',
      title: 'Wiring to and from a UPS or inverter',
      setup: 'Never test through the UPS or inverter. Disconnect it at its input and output terminals; test the cables and the circuits only.',
      steps: [
        'Isolate the UPS input and output, and the battery, and observe the maker’s capacitor discharge time.',
        'Disconnect the input and output cables at the UPS terminals.',
        'Test the cables and downstream circuits at 500 V as for installation circuits.',
        'If the maker allows an insulation test of the unit itself, follow the maker’s method only.',
      ],
    },
  ],
  readings: [
    {
      system: 'supply',
      quantity: 'SELV and PELV circuits',
      expected: 'Test at 250 V d.c.',
      tolerance: '≥ 0.5 MΩ',
      source: 'IEC 60364-6:2016, Table 6.1.',
      sourceIds: ['iec60364-6'],
      basis: 'standard',
    },
    {
      system: 'supply',
      quantity: 'Circuits up to and including 500 V (230/400 V), incl. FELV',
      expected: 'Test at 500 V d.c.',
      tolerance: '≥ 1 MΩ. The standard notes that values are usually much higher.',
      source: 'IEC 60364-6:2016, Table 6.1 and 6.4.3.3.',
      sourceIds: ['iec60364-6'],
      basis: 'standard',
    },
    {
      system: 'supply',
      quantity: 'Circuits above 500 V',
      expected: 'Test at 1 000 V d.c.',
      tolerance: '≥ 1 MΩ',
      source: 'IEC 60364-6:2016, Table 6.1.',
      sourceIds: ['iec60364-6'],
      basis: 'standard',
    },
    {
      system: 'supply',
      quantity: 'Circuit where SPDs or equipment cannot practicably be disconnected',
      expected: 'Test voltage may be reduced to 250 V d.c.',
      tolerance: '≥ 1 MΩ',
      source: 'IEC 60364-6:2016, 6.4.3.3.',
      sourceIds: ['iec60364-6'],
      basis: 'standard',
    },
    {
      system: 'motors-pumps',
      quantity: 'Random-wound stator, or form-wound below 1 kV (most LV motors and alternators)',
      expected: 'Test at 500 V d.c. (winding rated < 1 000 V)',
      tolerance: 'IR 1 min corrected to 40 °C ≥ 5 MΩ',
      source: 'IEEE Std 43-2013, Tables 1 and 4 (inactive-reserved; confirmed in two independent summaries).',
      sourceIds: ['ieee43', 'ieee43-summary', 'baldor-pi'],
      basis: 'standard',
    },
    {
      system: 'motors-pumps',
      quantity: 'Most AC form-wound windings built after about 1970',
      expected: 'Test voltage by rating (IEEE 43 Table 1)',
      tolerance: 'IR 1 min at 40 °C ≥ 100 MΩ',
      source: 'IEEE Std 43-2013, Table 4.',
      sourceIds: ['ieee43', 'ieee43-summary'],
      basis: 'standard',
    },
    {
      system: 'motors-pumps',
      quantity: 'Older windings (before about 1970), field windings and others not listed',
      expected: 'Test voltage by rating',
      tolerance: 'IR 1 min at 40 °C ≥ (rated kV + 1) MΩ',
      source: 'IEEE Std 43-2013, Table 4.',
      sourceIds: ['ieee43', 'ieee43-summary'],
      basis: 'standard',
    },
    {
      system: 'motors-pumps',
      quantity: 'Polarisation index (IR 10 min / IR 1 min)',
      expected: 'Rising resistance over 10 minutes',
      tolerance: 'Class 105 (A) ≥ 1.5; class 130 (B) and above ≥ 2.0. Not required to be met if IR 1 min at 40 °C > 5 000 MΩ.',
      source: 'IEEE Std 43-2013, 12.2.2 (via Baldor/ABB help and the clause guide).',
      sourceIds: ['ieee43', 'baldor-pi', 'ieee43-summary'],
      basis: 'standard',
    },
    {
      system: 'generator',
      quantity: 'Stamford HC alternator main stator, at 500 V',
      expected: 'New: ≥ 10 MΩ. In service: ≥ 5 MΩ.',
      tolerance: 'Below the minimum: dry and retest before service. Other alternators: their maker’s table.',
      source: 'Stamford HC manual A040J849, Table 8.',
      sourceIds: ['stamford-hc'],
      basis: 'manufacturer',
    },
    {
      system: 'motors-pumps',
      quantity: 'Franklin submersible motor, motor alone (no drop cable), 500 V d.c.',
      expected: 'New: ≥ 200 MΩ. Used, fit to reinstall: ≥ 10 MΩ.',
      tolerance: 'From the 2007 AIM manual; other Franklin manuals differ. Use the manual for your motor.',
      source: 'Franklin Electric AIM manual (2007), insulation resistance table.',
      sourceIds: ['franklin-aim'],
      basis: 'manufacturer',
    },
    {
      system: 'motors-pumps',
      quantity: 'Franklin submersible motor in the well (motor plus drop cable), 500 V d.c.',
      expected: 'New motor: ≥ 2.0 MΩ. Good condition: 0.5 to 2.0 MΩ.',
      tolerance: 'Below 0.5 MΩ: insulation damage, locate and repair.',
      source: 'Franklin Electric AIM manual (2007), insulation resistance table.',
      sourceIds: ['franklin-aim'],
      basis: 'manufacturer',
    },
    {
      system: 'motors-pumps',
      // Review 2026-12-06: read from the current MS/MMS installation and operating
      // instructions (98599768, Grundfos literature 6153635). The earlier row said
      // "installed 20 MΩ" and called 0.5 MΩ "good condition"; the manual says the
      // opposite (below 0.5 MΩ: pull out for repair).
      quantity: 'Grundfos MS 402, MS 4000 and MS 6000 motors, 500 V d.c. for 2 minutes',
      expected: 'Without drop cable: new ≥ 200 MΩ, used ≥ 20 MΩ. With drop cable: new ≥ 4 MΩ, used ≥ 2 MΩ.',
      tolerance: 'Values for 20 °C ambient. Below 0.5 MΩ: pull out the pump assembly for motor, cable or termination repair.',
      source: 'Grundfos MS, MMS installation and operating instructions (98599768), insulation resistance.',
      sourceIds: ['grundfos-ms6000'],
      basis: 'manufacturer',
    },
    {
      system: 'solar-pv',
      quantity: 'PV array, system voltage 120 to 500 V',
      expected: 'Test at 500 V d.c.',
      tolerance: '≥ 1 MΩ',
      source: 'IEC 62446-1:2016+AMD1:2018, Table 2 (arrays up to 10 kWp; larger arrays tested in sections). Fluke agrees.',
      sourceIds: ['iec62446-1', 'fluke-pv-ir'],
      basis: 'standard',
    },
    {
      system: 'solar-pv',
      quantity: 'PV array, system voltage 500 to 1 000 V',
      expected: 'Test at 1 000 V d.c.',
      tolerance: '≥ 1 MΩ',
      source: 'IEC 62446-1:2016+AMD1:2018, Table 2 as amended.',
      sourceIds: ['iec62446-1', 'fluke-pv-ir'],
      basis: 'standard',
    },
    {
      system: 'solar-pv',
      quantity: 'PV array, system voltage above 1 000 V',
      expected: 'Test at 1 500 V d.c.',
      tolerance: '≥ 1 MΩ',
      source: 'IEC 62446-1:2016+AMD1:2018, Table 2 (row added by AMD1).',
      sourceIds: ['iec62446-1', 'fluke-pv-ir'],
      basis: 'standard',
    },
  ],
  meter: {
    checks: [
      'Open-circuit check: leads apart, press TEST. The tester should read its maximum (“>” the range).',
      'Short-circuit check: leads together, press TEST. It should read zero (or near), confirming the leads are continuous.',
      'Known resistor: test a high-value resistor rated for the test voltage, or a check box made for insulation testers, at each test voltage. Many test-instrument makers sell check boxes for this.',
      'Test-voltage check: some testers display the actual output voltage during the test. It should reach the selected value on a high resistance.',
      'Calibration traceable through an ISO/IEC 17025 accredited laboratory; interval set by the user (ILAC-G24).',
    ],
    errors: [
      { cause: 'Electronics or SPDs left connected', effect: 'Low readings from the electronics, and damaged equipment', control: 'Disconnect first (IEC 60364-6 6.4.3.3; Stamford AVR rule)' },
      { cause: 'Temperature and humidity', effect: 'Same winding reads very differently on a hot dry day and a cold damp morning', control: 'Record temperature; correct to 40 °C; trend at similar conditions' },
      { cause: 'Surface leakage on dirty terminals', effect: 'Reading low although the winding is sound', control: 'Clean and dry the terminal board; use the guard terminal where fitted' },
      { cause: 'Reading taken too early on a large winding', effect: 'Charging current makes the reading low and rising', control: 'Read at a fixed time (1 minute) and keep it the same each test' },
      { cause: 'Neutral-earth link left in', effect: 'The test sees the earth path, not the insulation', control: 'Disconnect the link for the test, reconnect after' },
      { cause: 'Leads with damaged insulation', effect: 'Leakage between leads reads as poor insulation', control: 'Open-circuit check before each job' },
    ],
    uncertainty: {
      quantity: 'Insulation resistance of a 230 V circuit at 500 V',
      unit: 'MΩ',
      reading: 1.1,
      decimals: 2,
      spec: { form: 'pct+digits', pctOfReading: 3.0, digits: 3, resolution: 0.01 },
      conclusion:
        'At 95 % confidence the true value lies between about 1.03 and 1.17 MΩ, so the circuit meets the 1 MΩ minimum of IEC 60364-6 Table 6.1. It meets it only just: the standard notes that values are usually much higher, so a reading this close to the limit is a reason to find out why, not a clean pass.',
    },
  },
  mistakes: [
    'Testing an alternator with the AVR connected, or a circuit with an inverter, UPS, VFD or SPD connected.',
    'Using 1 000 V on a 230 V circuit because “higher is more thorough”.',
    'Comparing a reading taken through 200 m of drop cable with a motor-alone figure.',
    'Removing the leads straight after the test on a long cable or a large winding.',
    'Reporting a cold-morning reading against a hot-afternoon baseline without temperature correction.',
  ],
  safety: [
    'The test voltage is dangerous. Warn others, guard the far end of cables under test, and keep hands off the circuit during the test.',
    'Prove the circuit dead first. A live-circuit warning on the tester is not a substitute for proving dead.',
    'Discharge after every test and before touching any conductor.',
    'A PV array is live whenever light falls on it. Insulation testing of an array is work on a live DC source.',
  ],
  related: [
    { href: '/repair-centre/testing-tools/insulation-testing-protecting-electronics', label: 'Insulation testing without damaging electronics' },
    { href: '/repair-centre/motors/three-phase-motor-failure-diagnosis', label: 'Three-phase motor failure diagnosis' },
    { href: '/repair-centre/pumps/borehole-drop-cable-and-motor-testing', label: 'Borehole drop cable and motor testing' },
    { href: '/repair-centre/generators/generator-produces-no-voltage-output', label: 'Generator produces no voltage output' },
    { href: '/repair-centre/inverters/solar-inverter-dc-bus-fault', label: 'Solar inverter DC bus and isolation faults' },
  ],
  citedIn: ['iec60364-6', 'ieee43', 'ieee43-summary', 'baldor-pi', 'fluke-ir-temp', 'aemc-ir', 'stamford-hc', 'franklin-aim', 'grundfos-ms6000', 'iec62446-1', 'fluke-pv-ir', 'ilac-g24'],
};
