/**
 * Maps live readings, J1939 SPNs and controller alarm names to the parts of the engine-and-alternator diagram
 * (Generator Oracle live screens, 2026-12-08). SPN meanings as SAE J1939-71 / lib/generator-oracle/j1939/decode.ts.
 */
export type PartId = 'fuel' | 'injection' | 'air' | 'turbo' | 'exhaust' | 'cooling' | 'lube' | 'mpu' | 'governor' | 'battery' | 'alternator' | 'avr';

export const PART_NAMES: Record<PartId, string> = {
  fuel: 'Fuel supply (tank, lift pump, filters)', injection: 'Injection pump / common rail and injectors', air: 'Air filter and intake',
  turbo: 'Turbocharger', exhaust: 'Exhaust', cooling: 'Cooling system', lube: 'Lubrication (oil pump, filter, sump)',
  mpu: 'Speed sensor (MPU)', governor: 'Governor / speed control', battery: 'Battery and charge alternator',
  alternator: 'Alternator (generator end)', avr: 'AVR and excitation',
};

const SPN_PART: Record<number, PartId> = {
  94: 'fuel', 174: 'fuel', 183: 'fuel', 96: 'fuel', 97: 'fuel',
  157: 'injection', 164: 'injection', 651: 'injection', 652: 'injection', 653: 'injection', 654: 'injection', 655: 'injection', 656: 'injection',
  102: 'turbo', 103: 'turbo', 104: 'turbo',
  105: 'air', 106: 'air', 107: 'air', 172: 'air',
  173: 'exhaust',
  110: 'cooling', 109: 'cooling', 111: 'cooling',
  100: 'lube', 175: 'lube', 98: 'lube',
  190: 'mpu', 723: 'mpu',
  515: 'governor', 91: 'governor', 513: 'governor',
  158: 'battery', 167: 'battery', 168: 'battery',
};
/** Part a J1939 SPN belongs to, or null when the reader has no mapping for it. */
export const partForSpn = (spn: number): PartId | null => SPN_PART[spn] ?? null;

const ALARM_PART: [RegExp, PartId][] = [
  [/magnetic pick ?up|speed sensor/i, 'mpu'],
  [/over ?speed|under ?speed|frequency/i, 'governor'],
  [/oil/i, 'lube'],
  [/coolant|radiator|fan/i, 'cooling'],
  [/fuel/i, 'fuel'],
  [/charge alternator|battery/i, 'battery'],
  [/excitation|avr/i, 'avr'],
  [/generator.*(voltage|current|over ?load|kw|earth|short|phase)|over ?current|over ?voltage|under ?voltage/i, 'alternator'],
  [/turbo|boost/i, 'turbo'],
  [/air filter|inlet/i, 'air'],
  [/exhaust/i, 'exhaust'],
];
/** Part a controller alarm name points to, or null. First match wins. */
export function partForAlarm(name: string): PartId | null {
  for (const [re, p] of ALARM_PART) if (re.test(name)) return p;
  return null;
}
