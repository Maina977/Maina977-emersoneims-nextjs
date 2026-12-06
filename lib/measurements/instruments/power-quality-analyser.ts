import type { InstrumentGuide } from '../types';
import { fx } from '../format';

const fBand = (pct: number) => fx((50 * pct) / 100, 2);

export const POWER_QUALITY_ANALYSER: InstrumentGuide = {
  slug: 'power-quality-analyser',
  name: 'Phase rotation meter and power quality analyser',
  short: 'Power analyser',
  metaTitle: 'Phase Rotation and Power Quality Analyser Method',
  metaDescription:
    'Checking phase rotation, then measuring voltage, current, kW, kVA, power factor, THD and frequency with a power quality analyser, including a generator load test, with expected values and sources.',
  summary:
    'A phase rotation meter answers one question: is the sequence L1-L2-L3 the same on both sides of a connection? A power quality analyser measures voltage, current, power, power factor, harmonics and frequency together, and logs them over time. Most analysis errors are connection errors, so the connection gets as much care as the reading.',
  measures: ['Phase sequence (rotation)', 'RMS voltage and current per phase', 'Active power (kW), apparent power (kVA), reactive power (kvar), power factor', 'Voltage and current harmonics and THD', 'Frequency', 'Events: dips, swells, interruptions (on logging analysers)'],
  systems: ['generator', 'supply', 'ups-inverter', 'motors-pumps'],
  instrumentStandard: [
    'Measurement category and voltage rating for the point of connection; most analysers are connected at switchboards (CAT III or CAT IV).',
    'Current clamps or flexible current probes matched to the analyser and set to the right range in its configuration.',
  ],
  illustrations: [
    {
      key: 'pq-connection',
      title: 'Analyser connection at a generator output: four voltage leads, three current clamps',
      description:
        'A three-phase four-wire supply L1, L2, L3, N with earth. Voltage leads go to L1, L2, L3 and N; current clamps on L1, L2 and L3 with their arrows pointing towards the load. Each clamp is on the same phase as the voltage lead with the same colour.',
    },
    {
      key: 'phase-rotation',
      title: 'Phase rotation meter showing clockwise sequence',
      description:
        'A phase rotation meter with three leads on L1, L2 and L3 of a supply. The indicator shows a clockwise arrow and lamps lit in the order 1-2-3. A note says swapping any two phases reverses the sequence.',
    },
    {
      key: 'pq-waveform',
      title: 'Sinusoidal voltage and a distorted rectifier current',
      description:
        'Two waveforms over one 50 Hz cycle. The voltage is close to a sine wave. The current drawn by a rectifier load is narrow, tall pulses near the voltage peaks, with a much higher crest factor and a high THD.',
    },
  ],
  principles: [
    {
      heading: 'Phase rotation first',
      body: [
        'Phase rotation (sequence) is the order in which the phases reach their peaks. A rotation meter shows it directly; the convention on the display is clockwise for L1-L2-L3.',
        'A three-phase motor runs backwards on reversed rotation; swapping any two supply phases reverses it. Pumps, fans and compressors can be damaged by reverse running, so check the supply before connecting a motor or after any change of supply cables.',
        'Generators can be synchronised only with the same phase rotation (IEEE IAS paralleling guidance). Check rotation on both sides of a changeover switch or a synchronising breaker before it is ever closed: a reversed set on an ATS reverses every motor on site.',
      ],
    },
    {
      heading: 'Connect so the numbers mean something',
      body: [
        'Each current clamp must be on the same phase as the voltage lead the analyser pairs it with, and its arrow must point towards the load. A clamp on the wrong phase or reversed gives wrong kW and power factor, and can show negative power on a phase that is consuming.',
        'Before logging, check the analyser’s vector (phasor) display: three voltages 120° apart in the right order, and each current near its own voltage. Most analysers have this screen for exactly this purpose.',
        'Set the nominal voltage, frequency, wiring configuration and clamp type in the analyser. A wrong clamp setting scales every current and power reading.',
      ],
    },
    {
      heading: 'Power factor and the 0.8 rating',
      body: [
        'Generating set ratings are expressed in kW at rated frequency and a power factor of 0.8 lagging unless otherwise stated (ISO 8528-1, 13.2). kVA = kW / pf.',
        'A site at low power factor can overload the alternator in current (kVA) while the engine is lightly loaded in kW. Read both.',
        'Leading power factor (capacitive loads, lightly loaded UPS input filters, over-sized power factor correction) can make an AVR lose control of voltage. The analyser shows whether the load is leading or lagging.',
      ],
    },
    {
      heading: 'Harmonics',
      body: [
        'Rectifier loads (UPS, VFDs, chargers, IT) draw current in pulses. The analyser shows the harmonic spectrum and total harmonic distortion (THD).',
        'IEEE 519-2022 sets voltage distortion limits at the point of common coupling: for a bus of 1.0 kV and below, 5.0 % for any individual harmonic and 8.0 % THD. It is a limit at the utility interface, not a rating for one machine.',
        'Alternator data sheets state the alternator’s own waveform distortion. Example: the Stamford UCI224G data sheet gives less than 1.5 % at no load and less than 5.0 % on a non-distorting balanced linear load. Non-linear loads raise the voltage distortion on a generator more than on the grid, because the alternator’s impedance is higher.',
      ],
    },
  ],
  procedures: [
    {
      system: 'generator',
      title: 'Generator load test with an analyser',
      setup: 'Analyser at the set’s output breaker load side, or at the load bank connection. Phase rotation checked first. Load bank or controllable site load.',
      steps: [
        'Record nameplate kVA, kW, voltage, frequency, power factor and the set’s declared ISO 8528-5 performance class.',
        'Connect the analyser and check the phasor display.',
        'Start and run at no load until stable. Record voltage per phase, frequency and THD.',
        'Apply load in steps (for example 25, 50, 75 and 100 % of rated kW, as the test plan or the maker states). Hold each step until temperatures settle and record V, I, kW, kVA, pf, frequency and THD.',
        'If the analyser records transients, record the voltage and frequency dip and recovery time on each load step and on load rejection.',
        'Compare steady-state voltage and frequency with the performance-class limits, and transient results with the set maker’s data.',
      ],
      record: 'A table per load step, the analyser file, ambient temperature, altitude.',
    },
    {
      system: 'supply',
      title: 'Supply voltage survey at the intake',
      setup: 'Logging analyser at the main switchboard, 10-minute or 15-minute aggregation. The Distribution Grid Code assesses voltage over at least seven consecutive days.',
      steps: [
        'Connect at the main incomer. Check the phasor display.',
        'Log for at least seven days to cover weekday and weekend load.',
        'Compare the record with the Grid Code band for the customer (urban ±6 %, rural ±10 % for at least 97 % of the time).',
        'Correlate dips with site events (motor starts) before attributing them to the supply.',
      ],
    },
    {
      system: 'ups-inverter',
      title: 'UPS input current distortion and output voltage',
      setup: 'Analyser on the UPS input, then the output. True-RMS throughout.',
      steps: [
        'Record input current THD and power factor at the present load.',
        'Record output voltage, THD and frequency on mains and on battery.',
        'Where the UPS is fed by a generator, repeat with the generator supplying, and compare voltage distortion on the generator bus with the mains result.',
      ],
    },
    {
      system: 'motors-pumps',
      title: 'Motor phase rotation and voltage balance',
      setup: 'Phase rotation meter, then analyser or meter.',
      steps: [
        'Check rotation at the starter outgoing terminals with the motor disconnected, or with a motor-rotation tester on the de-energised motor.',
        'Connect and run. Record phase voltages and currents. Unequal voltages cause unequal currents and heating.',
        'For a borehole pump, record kW and pf with the flow and head, to compare with the pump curve.',
      ],
    },
  ],
  readings: [
    {
      system: 'generator',
      quantity: 'Phase sequence, both sides of an ATS or synchronising breaker',
      expected: 'The same sequence on both sides (L1-L2-L3)',
      tolerance: 'No tolerance: a mismatch is corrected before closing',
      source: 'IEEE IAS paralleling presentation; Control.com phase rotation article.',
      sourceIds: ['ieee-ias-sync', 'control-phase'],
      basis: 'standard',
    },
    {
      system: 'generator',
      quantity: 'Steady-state frequency band (width, at 50 Hz)',
      expected: '50 Hz rated',
      tolerance: `G1 ≤ 2.5 % (${fBand(2.5)} Hz); G2 ≤ 1.5 % (${fBand(1.5)} Hz); G3 ≤ 0.5 % (${fBand(0.5)} Hz)`,
      source: 'ISO 8528-5:2005, Table 4.',
      sourceIds: ['iso8528-5'],
      basis: 'standard',
    },
    {
      system: 'generator',
      quantity: 'Steady-state voltage deviation',
      expected: 'Rated voltage from the nameplate',
      tolerance: 'G1 ≤ ±5 %; G2 ≤ ±2.5 %; G3 ≤ ±1 %',
      source: 'ISO 8528-5:2005, Table 4.',
      sourceIds: ['iso8528-5'],
      basis: 'standard',
    },
    {
      system: 'generator',
      quantity: 'Rated power factor for set ratings',
      expected: '0.8 lagging unless the maker states otherwise',
      tolerance: 'kVA = kW / pf: a 0.8 pf set rated 80 kW is 100 kVA',
      source: 'ISO 8528-1:2005, 13.2.',
      sourceIds: ['iso8528-1'],
      basis: 'standard',
    },
    {
      system: 'generator',
      quantity: 'Alternator voltage waveform distortion (example data sheet)',
      expected: 'From the alternator data sheet',
      tolerance: 'Example (Stamford UCI224G): < 1.5 % no load; < 5.0 % non-distorting balanced linear load',
      source: 'Stamford UCI224G technical data sheet.',
      sourceIds: ['stamford-uci224g'],
      basis: 'manufacturer',
    },
    {
      system: 'supply',
      quantity: 'Voltage THD at the point of common coupling, ≤ 1.0 kV',
      expected: 'Below the limit',
      tolerance: 'THD ≤ 8.0 %; individual harmonic ≤ 5.0 %',
      source: 'IEEE Std 519-2022, Table 1.',
      sourceIds: ['ieee519'],
      basis: 'standard',
    },
    {
      system: 'supply',
      quantity: 'Kenyan LV supply voltage over a survey',
      expected: '230 V L-N, 400 V L-L',
      tolerance: 'Urban ±6 %, rural ±10 %, for at least 97 % of the time; survey at least seven consecutive days',
      source: 'Kenya National Distribution Grid Code (March 2024), Table 9-1, §9.6.3.1 and §9.6.3.2.',
      sourceIds: ['ke-kndc-2024', 'iec60038'],
      basis: 'regulator',
    },
  ],
  meter: {
    checks: [
      'Compare the analyser’s voltage readings with a calibrated multimeter on the same terminals.',
      'Compare each current channel with a calibrated clamp on the same conductor.',
      'Check the phasor display on a known balanced supply: voltages 120° apart, right sequence.',
      'Phase rotation meter: check it on a supply whose sequence is known, before and after use.',
      'Calibration traceable through an ISO/IEC 17025 accredited laboratory, for the analyser and its clamps together where the maker specifies them as a set; interval set by the user (ILAC-G24).',
    ],
    errors: [
      { cause: 'Clamp on the wrong phase or reversed', effect: 'Wrong or negative kW and pf on that phase', control: 'Phasor display check before logging' },
      { cause: 'Wrong clamp type or range in the set-up', effect: 'Every current and power reading scaled wrongly', control: 'Check set-up against the clamp label' },
      { cause: 'Wiring configuration set wrong (3-wire vs 4-wire)', effect: 'Phase voltages and powers wrong', control: 'Set the configuration to the actual system' },
      { cause: 'Clamp accuracy not included', effect: 'Power uncertainty understated', control: 'Combine analyser and clamp specifications' },
      { cause: 'Too short a log', effect: 'Daily and weekly patterns missed', control: 'Log at least seven days for supply surveys' },
    ],
    uncertainty: {
      quantity: 'Total active power during a generator load step',
      unit: 'kW',
      reading: 80.0,
      decimals: 1,
      spec: { form: 'pct+digits', pctOfReading: 1.0, digits: 5, resolution: 0.1 },
      conclusion:
        'From the analyser specification alone, the true power lies between about 78.5 and 81.5 kW at 95 % confidence. The clamps add their own error, so combine the two standard uncertainties (root sum of squares) before deciding whether a set reached its rating.',
    },
  },
  mistakes: [
    'Logging for a week with one clamp reversed.',
    'Reading kW only and missing a kVA overload at low power factor.',
    'Connecting a reversed-rotation generator to an ATS and finding out when the first pump runs backwards.',
    'Applying an IEEE 519 PCC limit to a single machine’s terminals.',
  ],
  safety: [
    'Connecting voltage leads at a switchboard is live work: competent person, correct PPE, fused leads and the analyser’s category rating.',
    'Never open the secondary of a CT that is carrying current; analyser clamps are safe, installed CTs are not.',
    'Route leads so that doors close and nothing is strained when someone else opens the panel.',
  ],
  related: [
    { href: '/repair-centre/generators/generator-unstable-voltage', label: 'Generator unstable voltage' },
    { href: '/repair-centre/generators/generator-avr-fault-diagnosis', label: 'Generator AVR fault diagnosis' },
    { href: '/repair-centre/ats-changeover/ats-not-changing-over', label: 'ATS not changing over' },
    { href: '/repair-centre/ups/ups-on-battery-with-mains-present', label: 'UPS on battery with mains present' },
    { href: '/repair-centre/motors', label: 'Motors repair hub' },
  ],
  citedIn: ['ieee-ias-sync', 'control-phase', 'iso8528-1', 'iso8528-5', 'ieee519', 'stamford-uci224g', 'ke-kndc-2024', 'ilac-g24'],
};
