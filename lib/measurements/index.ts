import type { InstrumentGuide, SystemKey } from './types';
import { DIGITAL_MULTIMETER } from './instruments/digital-multimeter';
import { CLAMP_METER } from './instruments/clamp-meter';
import { INSULATION_RESISTANCE_TESTER } from './instruments/insulation-resistance-tester';
import { EARTH_RESISTANCE_TESTER } from './instruments/earth-resistance-tester';
import { PV_TESTER } from './instruments/pv-tester';
import { BATTERY_TESTER } from './instruments/battery-tester';
import { POWER_QUALITY_ANALYSER } from './instruments/power-quality-analyser';
import { FREQUENCY_AND_SPEED } from './instruments/frequency-and-speed';
import { NON_CONTACT_VOLTAGE_DETECTOR } from './instruments/non-contact-voltage-detector';
import { TWO_POLE_VOLTAGE_TESTER } from './instruments/two-pole-voltage-tester';
import { THERMAL_IMAGING } from './instruments/thermal-imaging';

import { MEASUREMENTS_PATH, MEASUREMENTS_URL } from './paths';

export { MEASUREMENTS_PATH, MEASUREMENTS_URL };

/** Order is the order shown in the picker: safety instruments first. */
export const INSTRUMENTS: InstrumentGuide[] = [
  TWO_POLE_VOLTAGE_TESTER,
  DIGITAL_MULTIMETER,
  CLAMP_METER,
  INSULATION_RESISTANCE_TESTER,
  EARTH_RESISTANCE_TESTER,
  PV_TESTER,
  BATTERY_TESTER,
  POWER_QUALITY_ANALYSER,
  FREQUENCY_AND_SPEED,
  THERMAL_IMAGING,
  NON_CONTACT_VOLTAGE_DETECTOR,
];

export const INSTRUMENT_SLUGS = INSTRUMENTS.map((i) => i.slug);

export function getInstrument(slug: string): InstrumentGuide | undefined {
  return INSTRUMENTS.find((i) => i.slug === slug);
}

export const SYSTEM_LABEL: Record<SystemKey, string> = {
  supply: 'Mains supply and installation',
  generator: 'Generators',
  'solar-pv': 'Solar PV',
  batteries: 'Batteries',
  'ups-inverter': 'UPS and inverters',
  'motors-pumps': 'Motors and borehole pumps',
  earthing: 'Earthing',
};

export const SYSTEM_ORDER: SystemKey[] = ['generator', 'solar-pv', 'batteries', 'ups-inverter', 'motors-pumps', 'earthing', 'supply'];

export function instrumentsForSystem(system: SystemKey): InstrumentGuide[] {
  return INSTRUMENTS.filter((i) => i.systems.includes(system));
}
