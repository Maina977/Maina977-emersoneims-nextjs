/**
 * Owner 2026-12-18: "where is the MUST inverter diagnostic page? I can't find it anywhere in the website". The page
 * (/solar-genius-pro/fault-codes/must-inverter, r46) was linked only from the fault-codes page. It is now reachable
 * from the Engineering Tools menu, the Solar Genius Pro band on every Solar Genius Pro page, the Solar Genius Pro
 * guide, the solar inverters service page and the site footer (owner: "we want this in website and footer as well").
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'fs';

const HREF = '/solar-genius-pro/fault-codes/must-inverter';
describe('MUST inverter page is linked where visitors look', () => {
  it('the page exists', () => expect(existsSync('app/solar-genius-pro/fault-codes/must-inverter/page.tsx')).toBe(true));
  for (const [f, label] of [
    ['components/navigation/TeslaStyleNavigation.tsx', 'MUST Inverter Codes'],
    ['components/solar-modules/SolarGeniusGlobalBand.tsx', 'MUST inverter codes'],
    ['components/tools/guides/SolarGeniusGuide.tsx', 'MUST inverter fault codes'],
    ['app/services/solar-inverters/page.tsx', 'MUST inverter fault codes'],
    ['components/solar/FaultCodeReference.tsx', 'MUST inverters'],
    ['components/layout/PremiumFooter.tsx', 'MUST Inverter Fault Codes'], // owner 2026-12-18: "in website and footer as well"
  ] as const) {
    it(`${f} links it`, () => {
      const s = readFileSync(f, 'utf8');
      expect(s).toContain(HREF);
      expect(s).toContain(label);
    });
  }
  it('the guide no longer says other brands are unverified (each make is checked against its manual since r44)', () => {
    expect(readFileSync('components/tools/guides/SolarGeniusGuide.tsx', 'utf8')).not.toContain('marked unverified');
  });
});
