import type { InstrumentGuide } from '../types';
import { synchronousFrequencyHz, synchronousSpeedRpm } from '../calc';
import { fx } from '../format';

const f4 = synchronousFrequencyHz(4, 1500);
const n2 = synchronousSpeedRpm(2, 50);
const n6 = synchronousSpeedRpm(6, 50);
const f1530 = synchronousFrequencyHz(4, 1530);

export const FREQUENCY_AND_SPEED: InstrumentGuide = {
  slug: 'frequency-meter-and-tachometer',
  name: 'Frequency meter and tachometer',
  short: 'Frequency / tacho',
  metaTitle: 'Generator Frequency and Speed: f = p·n/120',
  metaDescription:
    'Measuring generator frequency and engine or motor speed: f = p·n/120, 50 Hz at 1,500 rpm for a 4-pole set, ISO 8528-5 frequency bands and droop, optical tachometer method, meter checks.',
  summary:
    'On a synchronous generator, frequency and shaft speed are locked together by the number of poles: f = p·n/120. Measure one and you know the other, which is why a frequency reading is the quickest speed check on a set. A tachometer is still needed when the alternator is not producing voltage, and for induction motors, which run below synchronous speed.',
  measures: ['Frequency (Hz) of a voltage', 'Shaft speed (rpm) by optical, contact or strobe tachometer'],
  systems: ['generator', 'motors-pumps'],
  instrumentStandard: [
    'Frequency: a multimeter with a Hz function, the generator controller, or a power analyser. The meter’s voltage rating applies because it is connected to the supply.',
    'Speed: an optical (laser or LED) tachometer reading reflective tape, or a contact tachometer on a shaft centre. No electrical connection, but the rotating machinery hazard is real.',
  ],
  illustrations: [
    {
      key: 'poles-diagram',
      title: 'A four-pole rotor: why 1,500 rpm gives 50 Hz',
      description:
        'A rotor with four poles, N S N S, inside a stator. One revolution passes two complete north-south pairs past each stator coil, giving two electrical cycles per revolution. At 1,500 rpm, 25 revolutions per second, that is 50 cycles per second. The formula f = p·n/120 is shown.',
    },
    {
      key: 'tach-optical',
      title: 'Optical tachometer on reflective tape',
      description:
        'A piece of reflective tape on a fan pulley or shaft end, and an optical tachometer aimed at it from outside the guard at a short distance, its beam at right angles to the surface. The display reads 1 500 rpm.',
    },
    {
      key: 'freq-meter-face',
      title: 'Multimeter on Hz at the generator output',
      description:
        'A multimeter face with the dial on V AC and the Hz function selected, leads on a phase and neutral at the generator output breaker. The display reads 50.00 Hz.',
    },
  ],
  principles: [
    {
      heading: 'f = p·n/120',
      body: [
        'f is frequency in hertz, p the number of poles (not pairs), n the speed in rpm. The 120 is 60 seconds per minute times 2 poles per pair. NEMA and Oriental Motor give the same relation as synchronous speed n = 120·f/p.',
        `4-pole at 1,500 rpm: f = 4 × 1500 / 120 = ${fx(f4, 0)} Hz. This is the usual Kenyan diesel set.`,
        `For 50 Hz, a 2-pole machine runs at ${fx(n2, 0)} rpm and a 6-pole at ${fx(n6, 0)} rpm.`,
        `A 4-pole set running at 1,530 rpm gives ${fx(f1530, 1)} Hz. Frequency error on a set is speed error at the engine governor.`,
      ],
    },
    {
      heading: 'Induction motors run below synchronous speed',
      body: [
        'An induction motor’s rotor turns slower than the rotating field: that difference, the slip, is what induces rotor current. So the nameplate speed of a 4-pole 50 Hz motor is below 1,500 rpm.',
        'Slip = (synchronous speed − actual speed) / synchronous speed. It rises with load. A motor running much slower than its nameplate speed at normal load is overloaded or under-supplied.',
      ],
    },
    {
      heading: 'Droop and steady-state band',
      body: [
        'ISO 8528-5 Table 4 limits the width of the steady-state frequency band (G1 2.5 %, G2 1.5 %, G3 0.5 % of rated frequency) and the frequency droop from no load to rated load (G1 8 %, G2 5 %, G3 3 %).',
        'Mechanical governors droop by design. Electronic governors can run isochronous (zero droop). Sets that share load in parallel use droop or a load-sharing controller.',
      ],
    },
  ],
  procedures: [
    {
      system: 'generator',
      title: 'Generator frequency and speed check',
      setup: 'Multimeter with Hz, or the analyser, on L-N at the output breaker. Optical tachometer for confirmation.',
      steps: [
        'Read the nameplate rated speed and frequency (50 Hz, 1,500 rpm for a 4-pole set).',
        'At no load, measure frequency. Compare with rated.',
        'Apply load in steps and record frequency at each. Calculate droop: (f no-load − f full-load) / f rated.',
        'Watch frequency over a minute at constant load; the spread is the steady-state band. Hunting (slow swings) points to the governor or fuel system.',
        'If the controller shows speed from a magnetic pickup, compare it with the frequency-derived speed. A mismatch means the controller’s flywheel teeth setting or pickup signal is wrong.',
      ],
      record: 'Frequency at each load step, droop, band over one minute.',
    },
    {
      system: 'generator',
      title: 'Speed when there is no output voltage',
      setup: 'Optical tachometer, reflective tape. Set stopped and locked out while the tape is applied.',
      steps: [
        'With the set stopped and locked out, fix a small piece of reflective tape to the fan pulley, crank pulley or alternator shaft end where it can be seen from outside the guard.',
        'Remove the lock-out, start the set and aim the tachometer at the tape from outside the guard, at the distance its maker states.',
        'Read rpm. If the speed is correct and there is no voltage, the fault is electrical (excitation, AVR, windings), not the engine.',
      ],
    },
    {
      system: 'motors-pumps',
      title: 'Motor speed and slip',
      setup: 'Optical tachometer and reflective tape on the shaft or coupling, applied with the motor locked out.',
      steps: [
        'Read synchronous speed from the pole count (1,500 rpm for a 4-pole motor at 50 Hz) and nameplate speed.',
        'Measure speed at normal load. Calculate slip and compare with nameplate slip.',
        'For a motor on a VFD, speed follows the drive output frequency; read the drive output frequency too.',
      ],
    },
  ],
  readings: [
    {
      system: 'generator',
      quantity: '4-pole set at rated speed',
      expected: `1,500 rpm gives ${fx(f4, 0)} Hz`,
      tolerance: 'Exact relation for a synchronous machine',
      source: 'f = p·n/120: NEMA motor terminology guide; Oriental Motor (4-pole, 50 Hz = 1,500 r/min).',
      sourceIds: ['nema-terms', 'oriental-sync'],
      basis: 'physics',
    },
    {
      system: 'generator',
      quantity: 'Steady-state frequency band width at 50 Hz',
      expected: '50 Hz',
      tolerance: 'G1 ≤ 2.5 % (1.25 Hz); G2 ≤ 1.5 % (0.75 Hz); G3 ≤ 0.5 % (0.25 Hz)',
      source: 'ISO 8528-5:2005, Table 4.',
      sourceIds: ['iso8528-5'],
      basis: 'standard',
    },
    {
      system: 'generator',
      quantity: 'Frequency droop, no load to rated load',
      expected: 'As set by the governor (zero for isochronous)',
      tolerance: 'G1 ≤ 8 %; G2 ≤ 5 %; G3 ≤ 3 %',
      source: 'ISO 8528-5:2005, Table 4.',
      sourceIds: ['iso8528-5'],
      basis: 'standard',
    },
    {
      system: 'motors-pumps',
      quantity: 'Induction motor speed at rated load',
      expected: 'Nameplate speed, below synchronous speed',
      tolerance: 'From the motor nameplate',
      source: 'Motor nameplate; synchronous speed from n = 120·f/p (NEMA).',
      sourceIds: ['nema-terms'],
      basis: 'nameplate',
    },
  ],
  meter: {
    checks: [
      'Frequency: check against the grid on a known supply, or against a second instrument on the same terminals. Agreement within both specifications confirms both.',
      'Tachometer: compare with frequency-derived speed on a running generator (rpm = 120·f/p), which is an independent reference.',
      'Optical tachometer: make sure only one reflective mark is in view; two marks double the reading.',
      'Calibration traceable through an ISO/IEC 17025 accredited laboratory; interval set by the user (ILAC-G24).',
    ],
    errors: [
      { cause: 'Distorted or noisy voltage (VFD output, heavy harmonics)', effect: 'Frequency counter triggers on noise and reads high or unstable', control: 'Use the meter’s low-pass filter where fitted, or an analyser' },
      { cause: 'Two reflective marks, or a shiny keyway', effect: 'Speed reads double', control: 'One mark; mask other reflections' },
      { cause: 'Wrong pole count assumed', effect: 'Wrong speed from frequency', control: 'Read the pole count or rated speed from the nameplate' },
      { cause: 'Reading taken during a transient', effect: 'Frequency is not the steady-state value', control: 'Wait for the reading to settle at each load step' },
    ],
    uncertainty: {
      quantity: 'Generator output frequency',
      unit: 'Hz',
      reading: 50.0,
      decimals: 2,
      spec: { form: 'pct+digits', pctOfReading: 0.1, digits: 2, resolution: 0.01 },
      conclusion:
        'The true frequency lies between about 49.92 and 50.08 Hz at 95 % confidence. That is small compared with even the G3 steady-state band width of 0.25 Hz, so this meter is adequate for checking any performance class.',
    },
  },
  mistakes: [
    'Using p as pole pairs in f = p·n/120 and getting half the answer.',
    'Expecting an induction motor to run at 1,500 rpm.',
    'Adjusting the governor to match a controller display that has the wrong flywheel tooth count.',
    'Reading the tachometer through a guard mesh that reflects the beam.',
  ],
  safety: [
    'Never reach inside a guard or apply tape to a running machine. Lock out before fitting tape.',
    'Contact tachometers are used only where a shaft end is safely accessible; optical tachometers keep hands out of the machine.',
    'Remote or automatic sets can start without warning. Lock out the controller and the starting battery before working near rotating parts.',
  ],
  related: [
    { href: '/repair-centre/generators/generator-unstable-voltage', label: 'Generator unstable voltage and frequency' },
    { href: '/repair-centre/generators/generator-produces-no-voltage-output', label: 'Generator produces no voltage output' },
    { href: '/repair-centre/motors/three-phase-motor-failure-diagnosis', label: 'Three-phase motor failure diagnosis' },
    { href: '/repair-centre/generators', label: 'Generator repair hub' },
  ],
  citedIn: ['nema-terms', 'oriental-sync', 'iso8528-5', 'ilac-g24'],
};
