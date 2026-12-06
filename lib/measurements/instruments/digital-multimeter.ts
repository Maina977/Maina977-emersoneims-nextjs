import type { InstrumentGuide } from '../types';
import { band } from '../calc';
import { range } from '../format';

const [urbLo, urbHi] = band(230, 6);
const [rurLo, rurHi] = band(230, 10);
const [urbLLo, urbLHi] = band(400, 6);
const [rurLLo, rurLHi] = band(400, 10);
const [g2Lo, g2Hi] = band(400, 2.5);

export const DIGITAL_MULTIMETER: InstrumentGuide = {
  slug: 'digital-multimeter',
  name: 'Digital multimeter',
  short: 'Multimeter',
  metaTitle: 'Digital Multimeter: Correct Measurement Method',
  metaDescription:
    'How to measure voltage, resistance, continuity, diodes and current with a digital multimeter on generators, solar, batteries, UPS and motors, with expected readings and sources.',
  summary:
    'The multimeter is the instrument used most and trusted too readily. This page covers the settings that decide whether a reading means anything: true-RMS or average-responding, high or low input impedance, the lead null, the diode range and the fused current jack.',
  measures: ['AC and DC voltage', 'Resistance and continuity', 'Diode forward voltage', 'DC and AC current in series (mA and A jacks)', 'Frequency (on meters that have it)'],
  systems: ['supply', 'generator', 'solar-pv', 'batteries', 'ups-inverter', 'motors-pumps'],
  instrumentStandard: [
    'Measurement category and voltage rating to IEC 61010-2-030 at least equal to the point of measurement (see the categories table on the index page). For PV, a DC voltage rating above the array’s maximum open-circuit voltage at the coldest expected cell temperature.',
    'Test leads and probes rated to IEC 61010-031 at the same category. HSE GS38 recommends an exposed probe tip of no more than 4 mm, preferably 2 mm or less, or spring-loaded shrouded tips.',
    'Current jacks protected by high-breaking-capacity fuses, which GS38 also expects of the leads when measuring on high-energy circuits.',
  ],
  illustrations: [
    {
      key: 'dmm-face-acv',
      title: 'Digital multimeter set to AC volts',
      description:
        'A multimeter face with the rotary switch on V AC, the black lead in COM, the red lead in the V/Ω jack and the A and mA jacks empty. The display reads 231.4 V AC.',
    },
    {
      key: 'dmm-alternator-uvwn',
      title: 'Measuring generator output at the alternator terminals',
      description:
        'An alternator terminal box with terminals U, V, W and N. The meter probes are on U and N for phase-to-neutral voltage; the line-to-line pairs U-V, V-W and W-U are listed beside the box.',
    },
    {
      key: 'dmm-battery-dc',
      title: 'Measuring battery open-circuit voltage',
      description:
        'A 12 V monobloc battery with the load and charger disconnected. Red probe on the positive post, black on the negative post, meter on V DC reading 12.73 V.',
    },
    {
      key: 'dmm-current-series',
      title: 'DC current measured in series through the fused jack',
      description:
        'A circuit broken at one point with the meter inserted in series. The red lead is moved from the V/Ω jack to the mA or A jack, which is fused. A warning shows that leads left in the current jack and placed across a supply make a short circuit.',
    },
  ],
  principles: [
    {
      heading: 'True-RMS or average-responding',
      body: [
        'An average-responding meter rectifies the waveform, measures the average and multiplies by 1.11. That factor is correct only for a pure sine wave.',
        'On distorted waveforms the error is large. Fluke’s published table: current drawn by a single-phase diode rectifier load reads about 40 % low, a three-phase rectifier load 5 to 30 % low, and a square wave about 10 % high. Inverter outputs, VFD outputs, UPS input currents and LED or IT loads all distort the waveform.',
        'Use a true-RMS meter for any AC measurement on inverters, UPS, drives, chargers or electronic loads. Check the meter’s crest factor rating: crest factor is peak divided by RMS, √2 for a sine wave and much higher for rectifier currents.',
      ],
    },
    {
      heading: 'High input impedance, LoZ and ghost voltages',
      body: [
        'A normal multimeter voltage input is in the megohms (10 MΩ is typical). It draws almost no current, so capacitive coupling from a live cable run alongside can show a “ghost” voltage on a disconnected conductor.',
        'A low-impedance (LoZ) mode, on the order of 3 kΩ on the meters Fluke documents, loads the circuit so that coupled voltage collapses while a real supply holds up. A reading that falls to near zero on LoZ was coupled, not supplied.',
        'LoZ draws current. Used from phase to earth it can trip an RCD, and it must not be used on sensitive electronic circuits. It is a check, not the normal voltage range.',
      ],
    },
    {
      heading: 'Lead resistance and the null',
      body: [
        'On low-resistance ranges the leads are part of the measurement. GS38 notes that fused leads alone can add up to 2 Ω.',
        'Short the probes together, read the lead resistance and use the meter’s relative (REL, Δ or ZERO) function to subtract it. Repeat when changing leads. Without the null, a 0.4 Ω winding reads as 0.6 Ω or more.',
        'For resistances below about 1 Ω (alternator stator windings, busbar joints, battery straps) a multimeter is the wrong instrument. Use a four-wire low-resistance ohmmeter.',
      ],
    },
    {
      heading: 'Diode test and continuity',
      body: [
        'The diode range passes a small current and displays the forward voltage. Fluke gives about 0.5 to 0.8 V for a good silicon diode forward, OL in reverse. OL both ways is an open diode; the same low reading both ways is a shorted one.',
        'Continuity (the beeper) has a threshold set by the meter maker and stated in its manual; it is not a pass value for a joint. A beep proves a path, not a good joint. Read the resistance value when it matters.',
        'All resistance, continuity and diode tests are made on circuits that are isolated and proved dead, with capacitors discharged.',
      ],
    },
    {
      heading: 'Current in series, and the fused jack',
      body: [
        'For current the meter goes in series: break the circuit and let the current flow through the meter. The red lead moves to the mA or A jack, which has a low resistance and is fused.',
        'Leads left in the current jack and then placed across a voltage are a short circuit through the meter. The fuse is what stops this becoming an arc in the operator’s hand, so it must be the high-breaking-capacity type the maker specifies, never a glass fuse or a wire.',
        'For anything above the meter’s current range, or where breaking the circuit is not practical, use a clamp meter.',
      ],
    },
  ],
  procedures: [
    {
      system: 'supply',
      title: 'Mains supply voltage at the distribution board',
      setup: 'True-RMS meter on V AC, leads in COM and V/Ω, CAT III or CAT IV rated for the point of measurement. Prove the meter on a known source first.',
      steps: [
        'Measure L-N, L-E and N-E at the incoming terminals of the main switch, on the supply side only if you are competent and authorised for live work there.',
        'On three-phase, measure all three L-L pairs (L1-L2, L2-L3, L3-L1) and all three L-N.',
        'Record time of day and load. Supply voltage varies through the day, so one reading is a snapshot, not a compliance measurement. The Distribution Grid Code measures compliance over at least seven days.',
        'On a TN system neutral and earth are joined at the source, so an N-E voltage is the volt drop of neutral current along the neutral. A value that rises with load, or differs sharply between boards, points to a high-resistance neutral connection. Investigate before blaming equipment.',
        'Prove the meter again on the known source.',
      ],
      record: 'L-N, L-L, N-E values, time, load condition, meter model and serial.',
    },
    {
      system: 'generator',
      title: 'Generator output voltage at the alternator or breaker',
      setup: 'True-RMS meter on V AC. Set running at rated speed; access to live terminals only behind the manufacturer’s covers and by a competent person.',
      steps: [
        'Read the rated voltage, frequency and connection (star or delta) from the alternator nameplate.',
        'With the set at rated speed and no load, measure U-N, V-N, W-N and U-V, V-W, W-U at the output breaker load-side terminals.',
        'The three L-N readings should agree closely with each other. Unequal phase voltages at no load point to the alternator, its connections or the AVR sensing wiring.',
        'Apply load (site load or load bank) and repeat. Compare the change with the set’s declared ISO 8528-5 performance class.',
        'If the controller display disagrees with the meter by more than the two instruments’ combined accuracy, check the controller’s voltage sensing fuses and wiring before adjusting anything.',
      ],
      record: 'Six voltages at no load and at each load step, with frequency and load in kW.',
    },
    {
      system: 'batteries',
      title: 'Battery open-circuit voltage',
      setup: 'Meter on V DC. Charger off and load disconnected, battery rested (Trojan: at least 6 hours, preferably up to 24 hours after charge or discharge).',
      steps: [
        'Clean the post tops so the probe touches the post, not the clamp or corrosion.',
        'Red probe on positive, black on negative. Read to two decimal places.',
        'In a series string, measure each monobloc or cell as well as the total. One low unit in a string is the usual finding.',
        'Convert to state of charge only with the battery maker’s table for that chemistry. For LFP, do not convert: the curve is too flat (see the battery tester page).',
      ],
      record: 'Each unit’s voltage, total, rest time and temperature.',
    },
    {
      system: 'ups-inverter',
      title: 'UPS or inverter input and output voltage',
      setup: 'True-RMS meter on V AC, rated for the UPS input category. DC bus measurements only on V DC with a meter rated above the bus voltage.',
      steps: [
        'Measure input L-N at the UPS input terminals and output L-N at the output terminals, on mains and then on battery.',
        'An average-responding meter on a stepped or modified-sine inverter output can read well away from the true value. Use true-RMS.',
        'Measure the battery voltage at the UPS battery terminals while on battery, and compare with the voltage at the battery posts. The difference is the voltage drop in cables, fuses and breakers.',
        'Do not measure inside the unit unless you are trained on it: DC bus capacitors hold a lethal charge after the unit is switched off. Observe the manufacturer’s discharge time.',
      ],
    },
    {
      system: 'motors-pumps',
      title: 'Motor supply voltage and winding resistance',
      setup: 'True-RMS meter on V AC for supply; on Ω with the motor isolated, locked off and proved dead for winding resistance.',
      steps: [
        'With the motor running, measure all three L-L voltages at the starter output or motor terminals. Unequal voltages cause unequal currents and heating.',
        'Isolate, lock off and prove dead. Remove the supply leads at the terminal box.',
        'Null the leads. Measure winding resistance U1-U2, V1-V2, W1-W2 (or between line terminals on a star or delta connected motor without links removed).',
        'Compare the three. Fluke states that readings differing by more than a few percent mean the motor is probably unsafe to energise. No standard gives one universal figure.',
        'For a borehole pump measured from the surface, the drop cable resistance is included. Subtract it using the cable maker’s resistance per length, as the Franklin Electric AIM manual instructs.',
      ],
    },
    {
      system: 'solar-pv',
      title: 'PV string voltage at the combiner',
      setup: 'Meter on V DC with a DC rating above the array maximum Voc. String isolated from the inverter (DC isolator open). Never open a fuse holder or connector under load.',
      steps: [
        'With the string isolator open, measure across the string positive and negative at the combiner. The reading is the string open-circuit voltage.',
        'A negative reading means reversed polarity. Find and correct it before closing anything: a reversed string in parallel with others drives current backwards.',
        'Measure each string pole to earth. A voltage that is a fraction of the string voltage points to an earth fault part way along the string.',
        'Compare with the expected value from the datasheet, corrected for temperature (see the PV tester page).',
      ],
    },
  ],
  readings: [
    {
      system: 'supply',
      quantity: 'Nominal LV supply voltage',
      expected: '230 V phase-to-neutral, 400 V phase-to-phase, 50 Hz',
      tolerance: 'Supply should not differ from nominal by more than ±10 % under normal operating conditions (IEC statement)',
      source: 'IEC 60038:2009, Table 1 and clause 4. Older 240/415 V systems still exist (Table 1 footnote).',
      sourceIds: ['iec60038'],
      basis: 'standard',
    },
    {
      system: 'supply',
      quantity: 'Kenyan LV supply, urban customer, steady state',
      expected: `230 V (L-N), 400 V (L-L)`,
      tolerance: `±6 %: ${range(urbLo, urbHi, 1, 'V')} L-N, ${range(urbLLo, urbLHi, 0, 'V')} L-L, for at least 97 % of the time`,
      source: 'Kenya National Distribution Grid Code (EPRA, March 2024), Table 9-1 and §9.6.3.1. The code gives the percentage; the 230/400 V nominal is IEC 60038.',
      sourceIds: ['ke-kndc-2024', 'iec60038'],
      basis: 'regulator',
    },
    {
      system: 'supply',
      quantity: 'Kenyan LV supply, rural customer, steady state',
      expected: '230 V (L-N), 400 V (L-L)',
      tolerance: `±10 %: ${range(rurLo, rurHi, 0, 'V')} L-N, ${range(rurLLo, rurLHi, 0, 'V')} L-L, for at least 97 % of the time`,
      source: 'Kenya National Distribution Grid Code (EPRA, March 2024), Table 9-1 and §9.6.3.1.',
      sourceIds: ['ke-kndc-2024', 'iec60038'],
      basis: 'regulator',
    },
    {
      system: 'generator',
      quantity: 'Generator steady-state voltage',
      expected: 'Rated voltage from the alternator nameplate',
      tolerance: 'Steady-state voltage deviation: G1 ≤ ±5 %, G2 ≤ ±2.5 %, G3 ≤ ±1 %, G4 by agreement',
      source: 'ISO 8528-5:2005, Table 4. The set’s performance class is declared by the set maker.',
      sourceIds: ['iso8528-5'],
      basis: 'standard',
    },
    {
      system: 'generator',
      quantity: 'Example: 400 V set declared as class G2',
      expected: '400 V L-L',
      tolerance: `±2.5 %: ${range(g2Lo, g2Hi, 0, 'V')}`,
      source: 'Arithmetic on ISO 8528-5:2005, Table 4 (G2).',
      sourceIds: ['iso8528-5'],
      basis: 'standard',
    },
    {
      system: 'batteries',
      quantity: 'Flooded lead-acid 12 V, fully charged, rested',
      expected: '12.73 V (2.122 V per cell)',
      tolerance: '50 % state of charge is 12.10 V on the same table. Values are Trojan’s; use your battery maker’s table.',
      source: 'Trojan Battery User’s Guide, Table 7 (sourced there to the BCI Service Manual).',
      sourceIds: ['trojan-guide'],
      basis: 'manufacturer',
    },
    {
      system: 'batteries',
      quantity: 'AGM 12 V, fully charged, rested',
      expected: '12.84 V',
      tolerance: '50 % state of charge is 12.24 V on the same table. Use your battery maker’s table.',
      source: 'Trojan Battery User’s Guide, Table 7.',
      sourceIds: ['trojan-guide'],
      basis: 'manufacturer',
    },
    {
      system: 'batteries',
      quantity: 'LFP cell voltage',
      expected: 'Nominal 3.2 V per cell; charge cut-off and discharge cut-off from the cell datasheet',
      tolerance: 'Example datasheet: charge cut-off 3.65 V, discharge cut-off 2.5 V. OCV does not indicate state of charge reliably.',
      source: 'Cell maker’s specification (example: EVE LF280K). Flat OCV curve: Analog Devices; Texas Instruments.',
      sourceIds: ['eve-lf280k', 'adi-lfp', 'ti-lfp'],
      basis: 'manufacturer',
    },
    {
      system: 'motors-pumps',
      quantity: 'Three-phase winding resistance balance',
      expected: 'Three phase resistances nearly equal; absolute value from the motor maker',
      tolerance: 'No universal standard figure. Fluke: readings differing by more than a few percent mean the motor is probably unsafe to energise.',
      source: 'Fluke, sequential insulation resistance tests. Absolute values: motor maker’s data.',
      sourceIds: ['fluke-winding'],
      basis: 'manufacturer',
    },
    {
      system: 'ups-inverter',
      quantity: 'Silicon diode, rectifier or freewheel diode (isolated, out of circuit where possible)',
      expected: 'About 0.5 to 0.8 V forward on the diode range; OL reverse',
      tolerance: 'OL both ways: open. Same low reading both ways: shorted.',
      source: 'Fluke, how to test diodes with a digital multimeter.',
      sourceIds: ['fluke-diode'],
      basis: 'manufacturer',
    },
  ],
  meter: {
    checks: [
      'Prove on a known source before and after: a voltage proving unit or a known live socket for the V AC range, a known battery for V DC.',
      'Short the probes on Ω: the meter should read a fraction of an ohm. A higher or unstable reading means a damaged lead or a worn jack. Null it with REL before low-resistance work.',
      'Check the current-jack fuse: many meters have a fuse test, or read the resistance from V/Ω to the A jack with the meter on Ω as the maker’s manual describes.',
      'Replace the battery when the low-battery symbol shows. Some meters read wrongly before they switch off; do not take readings with the symbol lit.',
      'Compare two meters on the same stable source. A disagreement larger than the two specifications combined means one is out.',
      'Calibration: set an interval in your own quality system (ILAC-G24 says there is no universal interval) and use a laboratory accredited to ISO/IEC 17025. In Kenya, KENAS accredits calibration laboratories, and KEBS operates electrical metrology laboratories.',
    ],
    errors: [
      { cause: 'Average-responding meter on a distorted waveform', effect: 'Reads tens of percent wrong on rectifier, inverter and VFD waveforms', control: 'Use true-RMS within its crest-factor rating' },
      { cause: 'Ghost voltage on a high-impedance input', effect: 'A dead, disconnected conductor shows a voltage', control: 'Check on LoZ, or with a two-pole voltage tester' },
      { cause: 'Lead and fuse resistance', effect: 'Low resistances read high', control: 'REL null; four-wire ohmmeter below 1 Ω' },
      { cause: 'Measuring resistance on a live or charged circuit', effect: 'Meaningless reading and a damaged meter', control: 'Isolate, prove dead, discharge capacitors' },
      { cause: 'Low battery', effect: 'Drift or wrong readings before shutdown', control: 'Replace at the first low-battery indication' },
      { cause: 'Temperature outside the specified range', effect: 'The accuracy specification applies only over the temperature range the manual states; outside it a temperature coefficient is added', control: 'Read the manual; let the meter acclimatise' },
    ],
    uncertainty: {
      quantity: 'Generator phase-to-neutral voltage',
      unit: 'V',
      reading: 230.0,
      decimals: 1,
      spec: { form: 'pct+digits', pctOfReading: 1.0, digits: 3, resolution: 0.1 },
      conclusion:
        'A reading of 230.0 V on this meter means the true value lies between about 227.0 and 233.0 V at 95 % confidence. That is narrow compared with the ±5 % G1 band (218.5 to 241.5 V), so the meter is adequate for that check. It is not adequate to prove a G3 set is within ±1 % (227.7 to 232.3 V): the meter’s own uncertainty is larger than the band.',
    },
  },
  mistakes: [
    'Using an average-responding meter on an inverter or UPS output and adjusting the unit to match it.',
    'Leaving the red lead in the A jack after a current measurement, then measuring voltage.',
    'Trusting the continuity beep on a joint that needs a resistance value.',
    'Measuring battery voltage while charging and reading it as state of charge.',
    'Using a multimeter to prove dead without proving it before and after, or on a range other than voltage.',
    'Measuring winding resistance on the 200 Ω range without nulling the leads.',
  ],
  safety: [
    'Use a meter and leads whose measurement category and voltage rating are at least those of the point you touch.',
    'Prove-test-prove when the reading will be used to decide that a circuit is dead.',
    'Keep fingers behind the probe guards. Use GS38-type probes with short or shrouded tips.',
    'Never measure resistance, continuity or diodes on a live circuit or a charged capacitor bank.',
    'DC from PV arrays and battery banks cannot be switched off at the source in daylight or while connected. Treat it as live.',
  ],
  related: [
    { href: '/repair-centre/testing-tools/test-instruments-and-measurement-errors', label: 'Test instruments and measurement errors' },
    { href: '/repair-centre/safety/safe-isolation-and-proving-dead', label: 'Safe isolation and proving dead' },
    { href: '/repair-centre/generators/generator-unstable-voltage', label: 'Generator unstable voltage' },
    { href: '/repair-centre/generators/generator-battery-not-charging', label: 'Generator battery not charging' },
    { href: '/repair-centre/inverters/inverter-mosfet-failure-diagnosis', label: 'Inverter MOSFET failure diagnosis' },
    { href: '/repair-centre/pumps/borehole-drop-cable-and-motor-testing', label: 'Borehole drop cable and motor testing' },
  ],
  citedIn: ['fluke-trms', 'fluke-loz', 'hse-gs38', 'fluke-diode', 'iec61010-2-030', 'franklin-aim', 'ilac-g24', 'kenas', 'kebs-metrology', 'gum'],
};
