import type { SourceId, SystemKey } from './types';

/**
 * Content of the /repair-centre/measurements index: safety, measurement
 * categories, the Kenyan licensing position and the "which meter for which
 * job" table. Every statement with a number or a rule names its source.
 */

export const INDEX_TITLE = 'Measuring Correctly: Test Instrument Reference';
export const INDEX_DESCRIPTION =
  'How to measure correctly on generators, solar PV, batteries, UPS, motors, pumps and earthing: measurement categories, proving dead, which meter for which job, and how to prove the meter reads right.';
export const INDEX_INTRO =
  'A reference for taking measurements correctly with the test instruments used on generators, solar PV, batteries, UPS and inverters, motors and borehole pumps, and earthing. Each instrument page shows how to connect it, what a correct reading looks like with the source of every value, and how to prove that the instrument itself reads correctly.';

export interface CategoryRow {
  cat: 'CAT II' | 'CAT III' | 'CAT IV';
  where: string;
  kenya: string;
}

export const CATEGORY_ROWS: CategoryRow[] = [
  {
    cat: 'CAT IV',
    where: 'At the source of the low-voltage installation: the supply meter, primary overcurrent protection, the service cable.',
    kenya: 'Kenya Power meter and cut-out, the service cable, the incoming terminals of the main switch. A generator output breaker feeding the main switchboard is also the source of the installation it supplies; we treat it the same way.',
  },
  {
    cat: 'CAT III',
    where: 'In the building installation: distribution boards, socket-outlets of the fixed installation, permanently connected equipment.',
    kenya: 'Sub-distribution boards, ATS and changeover panels, motor starters, socket-outlets, fixed three-phase equipment.',
  },
  {
    cat: 'CAT II',
    where: 'Circuits directly connected to the low-voltage installation: the equipment side of a plug, appliances, portable tools.',
    kenya: 'Measurements on plug-in equipment downstream of its plug.',
  },
];

/** Peak impulse transient withstand by rating (Fluke, "ABCs of multimeter safety"). */
export const CATEGORY_IMPULSE: { rating: string; impulseV: number }[] = [
  { rating: 'CAT II 600 V', impulseV: 4000 },
  { rating: 'CAT II 1000 V', impulseV: 6000 },
  { rating: 'CAT III 600 V', impulseV: 6000 },
  { rating: 'CAT III 1000 V', impulseV: 8000 },
  { rating: 'CAT IV 600 V', impulseV: 8000 },
];

export const KENYA_LICENCE_CLASSES: { cls: string; scope: string }[] = [
  { cls: 'C-2', scope: 'Single-phase low-voltage installations, buildings of up to two storeys, not factories or places of public entertainment.' },
  { cls: 'C-1', scope: 'As C-2, plus three-phase low-voltage, buildings of up to four storeys.' },
  { cls: 'B', scope: 'As C-1 without the storey or use limits, for supplies metered at voltages not exceeding medium voltage.' },
  { cls: 'A-1', scope: 'All kinds of electrical installation work.' },
  { cls: 'A-2', scope: 'Specialised electrical installation work.' },
];

export interface JobRow {
  system: SystemKey;
  job: string;
  instruments: string[];
  note: string;
}

/** Which meter for which job. `instruments` are instrument slugs. */
export const JOBS: JobRow[] = [
  { system: 'generator', job: 'Output voltage and phase balance', instruments: ['digital-multimeter', 'power-quality-analyser'], note: 'True-RMS; compare with the ISO 8528-5 class' },
  { system: 'generator', job: 'Frequency and speed', instruments: ['frequency-meter-and-tachometer'], note: 'f = p·n/120; tachometer when there is no voltage' },
  { system: 'generator', job: 'Load test', instruments: ['power-quality-analyser', 'clamp-meter'], note: 'kW, kVA, pf, V, f at each step' },
  { system: 'generator', job: 'Alternator winding insulation', instruments: ['insulation-resistance-tester'], note: 'AVR disconnected first' },
  { system: 'generator', job: 'Starting battery', instruments: ['battery-tester', 'digital-multimeter'], note: 'Charge fully before a load test' },
  { system: 'generator', job: 'Phase rotation before ATS or paralleling', instruments: ['power-quality-analyser'], note: 'Same sequence both sides' },
  { system: 'solar-pv', job: 'Polarity and string Voc', instruments: ['pv-tester', 'digital-multimeter'], note: 'Correct to cell temperature' },
  { system: 'solar-pv', job: 'String current', instruments: ['pv-tester', 'clamp-meter'], note: 'With irradiance in the array plane' },
  { system: 'solar-pv', job: 'Array insulation', instruments: ['insulation-resistance-tester', 'pv-tester'], note: 'IEC 62446-1 Table 2' },
  { system: 'solar-pv', job: 'Hot cells, diodes, connectors', instruments: ['infrared-thermometer-and-thermal-camera'], note: 'Stable sun; avoid sky reflection' },
  { system: 'batteries', job: 'State of charge (lead-acid)', instruments: ['battery-tester', 'digital-multimeter'], note: 'Rested OCV, or SG with temperature correction' },
  { system: 'batteries', job: 'Ageing', instruments: ['battery-tester'], note: 'Internal resistance against own baseline; capacity test' },
  { system: 'batteries', job: 'LFP state of charge and balance', instruments: ['digital-multimeter'], note: 'BMS for state of charge; meter to check BMS voltage' },
  { system: 'ups-inverter', job: 'Input and output voltage', instruments: ['digital-multimeter', 'power-quality-analyser'], note: 'True-RMS only' },
  { system: 'ups-inverter', job: 'Input current and distortion', instruments: ['clamp-meter', 'power-quality-analyser'], note: 'True-RMS clamp; THD on the analyser' },
  { system: 'ups-inverter', job: 'Proving dead before work', instruments: ['two-pole-voltage-tester'], note: 'AC and DC terminals; wait discharge time' },
  { system: 'motors-pumps', job: 'Winding insulation', instruments: ['insulation-resistance-tester'], note: 'IEEE 43 or the pump maker’s table' },
  { system: 'motors-pumps', job: 'Winding resistance balance', instruments: ['digital-multimeter'], note: 'Null leads; subtract drop cable' },
  { system: 'motors-pumps', job: 'Running and starting current', instruments: ['clamp-meter'], note: 'Inrush function for starting' },
  { system: 'motors-pumps', job: 'Rotation, speed and slip', instruments: ['power-quality-analyser', 'frequency-meter-and-tachometer'], note: 'Check rotation before coupling' },
  { system: 'earthing', job: 'Electrode resistance', instruments: ['earth-resistance-tester'], note: 'Fall-of-potential; prove with spike moves' },
  { system: 'earthing', job: 'Standing leakage', instruments: ['clamp-meter'], note: 'Leakage clamp, all live conductors together' },
  { system: 'supply', job: 'Proving dead', instruments: ['two-pole-voltage-tester'], note: 'Prove, test, prove; never a non-contact detector' },
  { system: 'supply', job: 'Finding which cable is live', instruments: ['non-contact-voltage-detector'], note: 'Indication only' },
  { system: 'supply', job: 'Supply voltage survey', instruments: ['power-quality-analyser'], note: 'At least seven days (Grid Code)' },
  { system: 'supply', job: 'Loose connections', instruments: ['infrared-thermometer-and-thermal-camera'], note: 'At normal load; ΔT between phases' },
];

export const INDEX_SOURCES: SourceId[] = [
  'iec61010-2-030', 'iec61010-2-032', 'hse-gs38', 'hioki-cat', 'fluke-abc-safety', 'ke-rules-2006', 'ke-energy-act-2019', 'epra-draft-2025',
  'ke-kndc-2024', 'iec60038', 'gum', 'ilac-g24', 'kenas', 'kebs-metrology', 'iec61243-3',
];
