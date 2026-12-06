/**
 * Hub audit 2026-12-06, screens: C6 Diagnostics, M1 Library, M2 Maintenance, M3 Abuse,
 * M4 Lifecycle, M5 Power Quality. Renders each client and checks what the audit found wrong.
 */
import * as React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent, screen } from '@testing-library/react';
import fs from 'fs';
import path from 'path';

// chart.js cannot measure a canvas in jsdom; the charts are not under test here.
vi.mock('@/components/charts/dataviz', async (orig) => ({ ...(await orig<typeof import('@/components/charts/dataviz')>()), LockedChart: () => null }));

import PowerQualityClient from '@/components/hub/PowerQualityClient';
import LifecycleClient from '@/components/hub/LifecycleClient';
import MaintenanceClient from '@/components/hub/MaintenanceClient';
import AbuseClient from '@/components/hub/AbuseClient';
import DiagnosticsClient from '@/components/hub/DiagnosticsClient';
import LibraryClient from '@/components/hub/LibraryClient';
import { repairGuideLinks, SOLAR_UPS_REPAIR_HUBS } from '@/lib/hub/repairGuides';
import { REPAIR_ARTICLES } from '@/lib/repair-centre';

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8');
const noNonsense = (t: string) => expect(t).not.toMatch(/NaN|Infinity|undefined/);

describe('M5 Power Quality', () => {
  it('no fabricated "Measured" series, no "V-THD ≤ 5 %" claim; blank form evaluates nothing', () => {
    const { container } = render(<PowerQualityClient />);
    const t = container.textContent ?? '';
    expect(t).not.toMatch(/Measured(?! voltage \(V\))/); // the input label is fine; a 'Measured' series is not
    expect(t).not.toMatch(/V-THD ≤ 5 %/);
    expect(t).toMatch(/Not evaluated/);
    expect(t).not.toMatch(/Within limit|Outside limit/);
    noNonsense(t);
  });
  it('entered flicker Pst 1.2 is flagged', () => {
    const { container } = render(<PowerQualityClient />);
    const pst = screen.getByText(/Flicker Pst/).closest('label')!.querySelector('input')!;
    fireEvent.change(pst, { target: { value: '1.2' } });
    expect(container.textContent).toMatch(/Short-term flicker Pst: 1\.2/);
    expect(container.textContent).toMatch(/Outside limit/);
  });
  it('source no longer builds a profile from one reading', () => {
    expect(read('components/hub/PowerQualityClient.tsx')).not.toMatch(/Math\.sin\(/);
  });
});

describe('M4 Lifecycle', () => {
  it('nothing prefilled that has no source; asks for the tariff first', () => {
    const { container } = render(<LifecycleClient />);
    const t = container.textContent ?? '';
    expect(t).toMatch(/Enter your grid tariff/);
    expect(t).not.toMatch(/2024|Pylontech|BYD|EPRA/);
    noNonsense(t);
    expect(read('components/hub/LifecycleClient.tsx')).not.toMatch(/tariff: 27|tariffEsc: 7|fuelPrice: 195/);
  });
  it('with a tariff and daily kWh it shows the comparison and the replacement assumptions', () => {
    const { container } = render(<LifecycleClient />);
    const set = (label: RegExp, v: string) => fireEvent.change(screen.getByText(label).closest('label')!.querySelector('input')!, { target: { value: v } });
    set(/^Daily energy use/, '10');
    set(/^Grid tariff/, '20');
    set(/^Capital cost \(your quote\)/, '100000');
    set(/^Share of energy from solar/, '50');
    set(/^Battery replacement cost/, '5000');
    set(/^Battery life/, '10');
    const t = container.textContent ?? '';
    expect(t).toMatch(/Battery replaced in years 10, 20/);
    expect(t).toMatch(/0\.5 %\/yr is an assumption/);
    expect(t).toMatch(/Lowest discounted cost/);
    noNonsense(t);
  });
});

describe('M2 Maintenance', () => {
  it('example schedule labelled; no SoH curve; no unsourced acceptance numbers', () => {
    const { container } = render(<MaintenanceClient />);
    const t = container.textContent ?? '';
    expect(t).toMatch(/Example schedule — replace with your own/);
    expect(t).not.toMatch(/state-of-health|46 %|30 mV|25 K|≤ 5 Ω/);
    expect(container.querySelectorAll('input[type="date"]').length).toBeGreaterThan(5);
    noNonsense(t);
  });
  it('editing an interval and date drives the status', () => {
    const { container } = render(<MaintenanceClient />);
    const first = container.querySelector('li input[type="date"]') as HTMLInputElement;
    fireEvent.change(first, { target: { value: '2000-01-01' } });
    expect(container.textContent).toMatch(/days overdue \(was due/);
    expect(container.textContent).toMatch(/From your entries/);
  });
});

describe('M3 Abuse', () => {
  it('qualitative only: no life years, multipliers or health curves; soiling is recoverable', () => {
    const { container } = render(<AbuseClient />);
    expect(container.textContent).not.toMatch(/cost multiplier|Expected life|State-of-health/);
    fireEvent.click(screen.getByText('Leaving PV modules dirty'));
    expect(container.textContent).toMatch(/not ageing/);
  });
});

describe('C6 Diagnostics', () => {
  const guides = { UPS: [{ title: 'UPS guide', href: '/repair-centre/ups/ups-bypass-fault' }] };
  it('no live telemetry wording; example rows relative to today; nothing overdue by construction of the example except the ATS', () => {
    const { container } = render(<DiagnosticsClient guides={guides} />);
    const t = container.textContent ?? '';
    expect(t).not.toMatch(/Live ·|telemetry|Engineering instruments|Fault and event log/);
    expect(t).toMatch(/Example — replace with your assets/);
    // ATS example: 400 days ago, 365-day interval → 35 days overdue, today whatever the date.
    expect(t).toMatch(/35 days overdue/);
    // UPS example: 170 days ago, 180-day interval → due in 10 days.
    expect(t).toMatch(/due in 10 days/);
    expect(t).toContain('UPS guide');
    noNonsense(t);
  });
  it('server page maps every asset type to guides that exist in the registry', () => {
    const src = read('app/hub/diagnostics/page.tsx');
    expect(src).toMatch(/repairGuideLinks/);
    for (const hub of ['generators', 'ups', 'inverters', 'solar', 'ats-changeover']) expect(repairGuideLinks([hub]).length).toBeGreaterThan(0);
  });
});

describe('M1 Library', () => {
  const items = repairGuideLinks(SOLAR_UPS_REPAIR_HUBS).map((g) => ({ title: g.title, href: g.href, summary: g.summary, tags: [g.hubTitle], lastReviewed: g.lastReviewed }));
  it('every item is a real published guide, rendered as a link', () => {
    expect(items.length).toBeGreaterThanOrEqual(15);
    const known = new Set(REPAIR_ARTICLES.map((a) => `/repair-centre/${a.hub}/${a.slug}`));
    for (const i of items) expect(known.has(i.href)).toBe(true);
    const { container } = render(<LibraryClient items={items} />);
    const hrefs = Array.from(container.querySelectorAll('a')).map((a) => a.getAttribute('href'));
    for (const i of items) expect(hrefs).toContain(i.href);
  });
  it('invented manuals, training and case studies are gone', () => {
    const src = read('components/hub/LibraryClient.tsx').split('*/').slice(1).join('*/');
    expect(src).not.toMatch(/payback 4\.6|Mombasa industrial|Tier-III data centre|Rev 4\.2/);
  });
});
