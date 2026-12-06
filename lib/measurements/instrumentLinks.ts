import { MEASUREMENTS_PATH } from './paths';

/**
 * Maps a repair-centre diagnostic step's free-text `instrument` string to the
 * measurement guides that cover it. Used to add "How to measure" links under a
 * step without changing the guide's own text.
 *
 * Rules are deliberately narrow. Known traps, each covered by a test:
 * - "RCD or earth-leakage tester" is an RCD tester, not an earth electrode tester.
 * - "Refractometer or hydrometer" in the overheating guide is for coolant, so
 *   "hydrometer" is not mapped to the battery page.
 * - "Low-resistance ohmmeter" has no page; it is not a multimeter.
 * - "Power quality meter" is the analyser page, not the multimeter page.
 */
interface Rule {
  slug: string;
  label: string;
  test: RegExp;
}

const RULES: Rule[] = [
  { slug: 'two-pole-voltage-tester', label: 'Two-pole tester and proving unit', test: /two-pole voltage|proving unit/i },
  { slug: 'digital-multimeter', label: 'Digital multimeter', test: /multimeter|low-impedance mode/i },
  { slug: 'clamp-meter', label: 'Clamp meter', test: /clamp(?!-on)/i },
  { slug: 'insulation-resistance-tester', label: 'Insulation resistance tester', test: /insulation (?:resistance )?(?:tester|measurement)/i },
  { slug: 'earth-resistance-tester', label: 'Earth resistance tester', test: /earth (?:resistance |electrode )?tester|ground (?:resistance )?tester/i },
  { slug: 'pv-tester', label: 'PV tester and irradiance meter', test: /irradiance|i-v curve|pv tester/i },
  { slug: 'battery-tester', label: 'Battery tester', test: /battery (?:load|impedance|conductance|capacity)|impedance analyser|internal resistance meter|load tester|capacity tester/i },
  { slug: 'power-quality-analyser', label: 'Phase rotation and power analyser', test: /phase rotation|power quality|power analyser|power meter/i },
  { slug: 'frequency-meter-and-tachometer', label: 'Frequency meter and tachometer', test: /frequency|tachometer/i },
  { slug: 'infrared-thermometer-and-thermal-camera', label: 'Infrared thermometer and thermal camera', test: /infrared thermometer|thermal camera/i },
  { slug: 'non-contact-voltage-detector', label: 'Non-contact voltage detector', test: /non-contact voltage|voltage stick/i },
];

export interface InstrumentLink {
  slug: string;
  label: string;
  href: string;
}

export function instrumentLinksFor(instrument: string): InstrumentLink[] {
  // "earth-leakage tester" must never match the earth electrode rule.
  const text = instrument.replace(/earth-leakage tester/gi, 'residual current tester');
  return RULES.filter((r) => r.test.test(text)).map((r) => ({
    slug: r.slug,
    label: r.label,
    href: `${MEASUREMENTS_PATH}/${r.slug}`,
  }));
}
