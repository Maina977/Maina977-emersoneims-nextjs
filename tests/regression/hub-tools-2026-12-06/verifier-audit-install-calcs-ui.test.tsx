/**
 * Hub audit 2026-12-06, screens: C1-C4 Verifier, C5 Quotation Audit (+ exporters), C7 Installation,
 * M6 Solar & UPS, and the new calculators. Renders each client and checks the figures against the
 * hand-worked values in verifier-audit-cable-calcs.test.ts.
 */
import * as React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent, screen } from '@testing-library/react';
import fs from 'fs';
import path from 'path';

vi.mock('@/components/charts/dataviz', async (orig) => ({ ...(await orig<typeof import('@/components/charts/dataviz')>()), LockedChart: () => null }));

import VerifierClient from '@/components/hub/VerifierClient';
import QuoteAuditClient from '@/components/hub/QuoteAuditClient';
import InstallationClient from '@/components/hub/InstallationClient';
import SolarUpsClient from '@/components/hub/SolarUpsClient';
import EngineeringCalculators from '@/components/hub/EngineeringCalculators';

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8');
const BRANDS = /Deye|Victron|Pylontech|Growatt|Voltronic|Felicity|Luminous|BYD|Cummins|Caterpillar|Perkins|Eaton|APC|Schneider|Huawei|Jinko|Longi|Trina/;
const clean = (t: string) => {
  expect(t).not.toMatch(/NaN|Infinity|undefined/);
  expect(t).not.toMatch(BRANDS);
};
const input = (label: RegExp, i = 0) => screen.getAllByLabelText(label)[i] as HTMLInputElement;
const set = (el: HTMLElement, v: string) => fireEvent.change(el, { target: { value: v } });

describe('C1-C4 Combination Verifier', () => {
  it('renders typical loads with no brands, no alternatives and no NaN', () => {
    const { container } = render(<VerifierClient />);
    const t = container.textContent ?? '';
    clean(t);
    // ("Catalogue" alone is the Product Intelligence link in the connect strip.)
    expect(t).not.toMatch(/cheaper|premium|alternative package|catalogue (benchmark|price)/i);
    expect(t).toMatch(/Typical figures, replace with nameplate values/);
  });

  it('a 5 kW inverter counts 5 kW; the same unit rated 5 kVA counts 4 kW at pf 0.8 (C1)', () => {
    const { container } = render(<VerifierClient />);
    fireEvent.click(screen.getByRole('button', { name: '+ Inverter' }));
    set(input(/Continuous rating/), '5');
    expect(container.textContent).toMatch(/Inverter continuous5 kW/);
    set(screen.getByLabelText(/Rating unit/), 'kVA');
    expect(container.textContent).toMatch(/Inverter continuous4 kW/);
    clean(container.textContent ?? '');
  });

  it('lithium battery with "No BMS" is a problem; 3 × 12 V on a 48 V inverter is a voltage mismatch (C3)', () => {
    const { container } = render(<VerifierClient />);
    fireEvent.click(screen.getByRole('button', { name: '+ Inverter' }));
    set(input(/Continuous rating/), '5');
    set(input(/Battery \(DC\) voltage/), '48');
    fireEvent.click(screen.getByRole('button', { name: '+ Battery' }));
    set(screen.getAllByLabelText(/Item/)[1], 'battery');
    set(input(/Unit voltage/), '12');
    set(input(/Unit capacity/), '200');
    set(screen.getAllByLabelText(/Qty/).at(-1)!, '3');
    set(screen.getByLabelText(/Battery management/), 'none');
    const t = container.textContent ?? '';
    expect(t).toMatch(/Lithium battery without a BMS/);
    expect(t).toMatch(/Battery voltage does not match the inverter/);
    expect(t).toMatch(/This combination will not work as quoted/);
    clean(t);
  });

  it('battery replacements are priced from the quoted battery price only (C2)', () => {
    const { container } = render(<VerifierClient />);
    fireEvent.click(screen.getByRole('button', { name: '+ Battery' }));
    set(input(/Unit voltage/), '12');
    set(input(/Unit capacity/), '200');
    set(screen.getByLabelText(/Chemistry/), 'agm');
    // 10 years, 3-year life: ceil(10/3) - 1 = 3 replacements; no price yet -> no cost shown.
    expect(container.textContent).toMatch(/Battery replacements in 10 years: 3/);
    expect(container.textContent).toMatch(/Enter the quoted battery price to cost its replacements/);
    set(input(/Price each/), '28000');
    // 3 × 28,000 = 84,000.
    expect(container.textContent).toMatch(/KES 84,000/);
  });
});

describe('C5 Quotation Audit', () => {
  it('starts empty, then audits the example quote: 361 A, the 95 mm² cable is flagged, no brands or tiers', () => {
    const { container } = render(<QuoteAuditClient />);
    expect(container.textContent).not.toMatch(/Missing:/);
    fireEvent.click(screen.getByRole('button', { name: 'Load an example quote' }));
    const t = container.textContent ?? '';
    expect(t).toMatch(/Example quote for illustration, not a real offer or price/);
    expect(t).toMatch(/360\.8 A/); // 250 kVA × 1000 ÷ (√3 × 400)
    expect(t).toMatch(/Cable may be too small: confirm its rating/);
    expect(t).toMatch(/KES 8,412,000/);
    expect(t).toMatch(/Missing: Earthing/);
    expect(t).not.toMatch(/Premium|Budget|Balanced|benchmark|tier alternatives|catalogue (benchmark|price)/i);
    clean(t);
  });

  it('reads pasted lines typed by the user', () => {
    const { container } = render(<QuoteAuditClient />);
    set(screen.getByLabelText('Quote lines'), 'Hybrid inverter 5 kW 48 V | 1 | ea | 100000\nLiFePO4 battery 51.2 V 100 Ah | 2 | ea | 120000');
    fireEvent.click(screen.getByRole('button', { name: 'Read these lines' }));
    const t = container.textContent ?? '';
    expect(t).toMatch(/KES 340,000/);
    expect(t).toMatch(/BMS not shown for a lithium battery/);
    clean(t);
  });

  it('exporters carry no invented provenance or alternatives', () => {
    const s = read('lib/hub/quoteExporters.ts');
    const code = s.slice(s.indexOf('import { CONTACT }'));
    expect(code).not.toMatch(/KEMSA|RFQ|Catalogue benchmark|Tier Alternatives|Indicative quotation/);
  });
});

describe('C7 Installation', () => {
  it('battery cable at the LiFePO₄ cut-off: 5 kW at 44 V -> 126.3 A, 160 A fuse, 70 mm²; 3 × 8 kW bunched -> 2 × 150 mm²', () => {
    // 5,000 ÷ (44 × 0.9) = 126.26 A; × 1.25 = 157.8 → 160 A; 70 mm²: 213 × 0.87 = 185.3 A.
    const { container } = render(<InstallationClient />);
    let t = container.textContent ?? '';
    expect(t).toMatch(/126\.3 A/);
    expect(t).toMatch(/160 A/);
    expect(t).toMatch(/70 mm²/);
    expect(t).toMatch(/2\.75 V per cell × 16 cells = 44 V \(assumption/);
    expect(t).not.toMatch(/10 mm² Cu battery|25 mm² Cu battery/);
    expect(t).not.toMatch(/≤ 5 Ω|≤ 2 Ω|≤ 1 Ω|CFM/);
    clean(t);
    fireEvent.click(screen.getByRole('button', { name: /SME 24 kW/ }));
    t = container.textContent ?? '';
    // 8,000 ÷ (44 × 0.9) = 202.0 A → 315 A; 3 pairs bunched need 517 A > 240 mm², so 2 runs, 6 grouped (Cg 0.57) → 150 mm².
    expect(t).toMatch(/2 × 150 mm²/);
    expect(t).toMatch(/Cg 0\.57 for 6 pairs/);
    clean(t);
  });
});

describe('M6 Solar & UPS + calculators', () => {
  it('opens on the calculators; example tabs are badged and never say Live or Today', () => {
    const { container } = render(<SolarUpsClient />);
    expect(container.textContent).toMatch(/Battery bank size and layout/);
    fireEvent.click(screen.getByRole('button', { name: 'Solar PV example' }));
    let t = container.textContent ?? '';
    expect(t).not.toMatch(/\bLive\b|Today|Last 24 h/);
    expect(t).toMatch(/Example site, not a measurement/);
    clean(t);
    fireEvent.click(screen.getByRole('button', { name: 'UPS example' }));
    t = container.textContent ?? '';
    expect(t).not.toMatch(/Live UPS|Today|Last 24 h|4–10 ms|Class 1/);
    expect(t).toMatch(/Example site, not a measurement/);
    clean(t);
  });

  it('blank calculators show messages, not NaN', () => {
    const { container } = render(<EngineeringCalculators />);
    const t = container.textContent ?? '';
    expect(t).toMatch(/Enter the energy the battery must supply per day/);
    expect(t).toMatch(/Enter the load in W/);
    expect(t).toMatch(/Generator hours per day must be/);
    clean(t);
  });

  it('battery bank: 10 kWh/day, 90 % DoD, 90 % efficiency, 12.8 V 100 Ah units on 51.2 V -> 4 S × 3 P', () => {
    const { container } = render(<EngineeringCalculators />);
    // 10 ÷ (0.9 × 0.9) = 12.35 kWh -> 241.1 Ah at 51.2 V -> 3 strings of 4 units; 12 × 1.28 kWh = 15.36 kWh.
    set(input(/Energy from the battery per day/), '10');
    const t = container.textContent ?? '';
    expect(t).toMatch(/4 S × 3 P/);
    expect(t).toMatch(/15\.36 kWh/);
    clean(t);
  });

  it('runtime: 1000 W on 48 V 100 Ah, 90 % DoD, 90 % efficiency -> 233.3 min', () => {
    const { container } = render(<EngineeringCalculators />);
    // 4800 Wh × 0.9 × 0.9 ÷ 1000 W × 60 = 233.28 min; Peukert k = 1 gives the same.
    set(input(/^Load \(W\)/), '1000');
    expect(container.textContent).toMatch(/233\.3 min/);
    set(input(/^Load \(W\)/), '-5');
    expect(container.textContent).toMatch(/Enter the load in W/);
    clean(container.textContent ?? '');
  });
});

describe('hub guide text', () => {
  it('no longer describes withdrawn behaviour', () => {
    const g = read('components/tools/guides/HubGuides.tsx');
    expect(g).not.toMatch(/looks live|weighted checklist|confidence score|Battery replacements are not included|4–10 ms/);
    expect(g).toMatch(/href: '\/hub\/verifier'/);
    expect(g).toMatch(/href: '\/hub\/quote-audit'/);
  });
});

describe('Review 2026-12-06: unsourced benchmarks and names', () => {
  it('Solar & UPS keeps only the sourced 1 MΩ insulation limit', () => {
    const src = read('components/hub/SolarUpsClient.tsx');
    expect(src).not.toMatch(/danger: 65|success: 94|warning: 5, success: 10|danger: 460|warning: 70, danger: 90/);
    expect(src).toMatch(/IEC 62446-1/);
  });
  it('guides: no "PR above 80 % is good", derating reference is ISO 3046-1', () => {
    const g = read('components/tools/guides/HubGuides.tsx');
    expect(g).not.toMatch(/Above about 80 % is good|ISO 8528-1 practice/);
    expect(g).toMatch(/ISO 3046-1/);
  });
  it('Safety uses the IEC 62485-2 formula, not max(50, kWh × 6) CFM', () => {
    const src = read('components/hub/SafetyClient.tsx');
    expect(src).not.toMatch(/Math\.max\(50, i\.bankKwh \* 6\)/);
    expect(src).toMatch(/0\.05 \* cellAh/);
  });
  it('the tool is called "UPS Lab" everywhere', () => {
    for (const f of ['components/hub/hub-tools.ts', 'app/hub/ups-lab/page.tsx', 'components/tools/guides/HubGuides.tsx', 'components/hub/SolarUpsClient.tsx', 'app/hub/page.tsx', 'public/llms.txt']) {
      const src = read(f).replace(/\/\/[^\n]*/g, '');
      expect(src, f).not.toMatch(/UPS Live Lab/);
    }
  });
});
