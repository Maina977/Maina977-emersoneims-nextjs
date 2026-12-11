/**
 * Page-depth batch 4 (2026-12-11): drawings and method notes on the pages the 2026-12-09 inventory still listed as
 * thin (blog posts, troubleshooting, plant fault codes, East Africa, Kenya, sectors, locations, telecoms, resources,
 * emergency guide, Hub tools, diagnostics, terms). Every figure is titled with a unique id and carries no prices;
 * every number in the new text is pinned with its hand-worked value.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import PageVisuals, { type VisualTopic } from '@/components/repair-centre/reference/PageVisuals';
import SiteEngineeringNotes from '@/components/repair-centre/reference/SiteEngineeringNotes';
import HubMethodNotes, { type HubMethodKey } from '@/components/hub/HubMethodNotes';

const NEW_TOPICS: VisualTopic[] = ['threephase', 'backup', 'hv', 'loadmgmt', 'outage', 'diagnosis', 'plantcodes', 'maintenance'];
const HUB: HubMethodKey[] = ['quote-audit', 'authenticity', 'maintenance', 'safety', 'abuse', 'power-quality', 'lifecycle', 'learn', 'diagnostics'];

function figuresOk(h: string) {
  const figs = (h.match(/<figure/g) || []).length;
  expect(figs).toBeGreaterThan(0);
  expect((h.match(/<svg[^>]*role="img"/g) || []).length).toBe(figs);
  const ids = [...h.matchAll(/<figure[^>]*id="([^"]+)"/g)].map((m) => m[1]);
  expect(new Set(ids).size).toBe(ids.length);
  expect(h).not.toMatch(/KES ?\d/);
}

const src = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

describe('page-depth batch 4', () => {
  for (const t of NEW_TOPICS) it(`topic ${t}: titled figures, unique ids, no prices`, () => figuresOk(renderToStaticMarkup(<PageVisuals topic={t} />)));

  it('the HV drawing states Kenya voltage levels and the earthed star point', () => {
    const h = renderToStaticMarkup(<PageVisuals topic="hv" />);
    expect(h).toContain('400 kV, 220 kV and 132 kV');
    expect(h).toContain('33 kV or 11 kV');
    expect(h).toContain('star point earthed');
  });

  it('site notes: 60 kW ÷ 0.8 = 75 kVA, four regulators, no invented voltages abroad', () => {
    expect(60 / 0.8).toBe(75);
    const ke = renderToStaticMarkup(<SiteEngineeringNotes region="kenya" />);
    expect(ke).toContain('60 ÷ 0.8 = 75 kVA'); expect(ke).toContain('EPRA'); expect(ke).toContain('415/240 V, 50 Hz');
    const ea = renderToStaticMarkup(<SiteEngineeringNotes region="eastafrica" />);
    for (const r of ['EPRA', 'ERA', 'EWURA', 'RURA', '50 Hz']) expect(ea).toContain(r);
    expect(ea).not.toMatch(/\b(230|240|400|415) ?V\b/);
    figuresOk(ea);
  });

  for (const k of HUB) it(`hub method notes: ${k}`, () => {
    const h = renderToStaticMarkup(<HubMethodNotes tool={k} />);
    expect(h).toContain('How this tool works');
    expect(h).toContain('Limits:');
    expect(h).not.toMatch(/KES ?\d/);
  });

  it('hub method numbers are hand-checked', () => {
    // Generator current, 100 kVA at 400 V three-phase.
    expect((100 * 1000) / (Math.sqrt(3) * 400)).toBeCloseTo(144.3, 1);
    expect(renderToStaticMarkup(<HubMethodNotes tool="quote-audit" />)).toContain('about 144 A');
    // EN 50272-2 example: 10 kWh AGM, n × Crt = 5,000 Ah, Q = 0.25 m³/h, opening 7 cm².
    const q = 0.05 * (10_000 / 2) * 1 * 1e-3;
    expect(q).toBeCloseTo(0.25, 10); expect(28 * q).toBeCloseTo(7, 10);
    const s = renderToStaticMarkup(<HubMethodNotes tool="safety" />);
    expect(s).toContain('0.25 m³/h'); expect(s).toContain('opening 28 × 0.25 = 7 cm²');
    // Lifecycle: a 10-year life inside 25 years is replaced in years 10 and 20.
    expect(renderToStaticMarkup(<HubMethodNotes tool="lifecycle" />)).toContain('replacements in years 10 and 20');
    // IEEE 519: individual 5 % and total 8 % at or below 1 kV.
    expect(renderToStaticMarkup(<HubMethodNotes tool="power-quality" />)).toContain('5% for any single harmonic and 8% total');
  });

  it('emergency plan: unsourced timing advice removed, runtime example worked', () => {
    const p = src('app/blog/emergency-response-plan/page.tsx');
    expect(p).not.toContain('Wait 2-5 minutes');
    expect(p).not.toContain('voltage surge risk');
    expect(400 / 20).toBe(20);
    expect(p).toContain('Runtime: 400 ÷ 20');
    expect(p).toContain('carbon monoxide');
  });

  it('every thin page found by the inventory now renders a depth section', () => {
    const pages: Record<string, string> = {
      'app/blog/three-phase-power-explained/page.tsx': 'PageVisuals topic="threephase"',
      'app/blog/ups-vs-generator-which-is-right/page.tsx': 'PageVisuals topic="backup"',
      'app/blog/maintenance-contracts-roi/page.tsx': 'PageVisuals topic="maintenance"',
      'app/blog/motor-rewinding-repair-vs-replace/page.tsx': 'PageVisuals topic="motors"',
      'app/blog/high-voltage-systems-industrial-power/page.tsx': 'PageVisuals topic="hv"',
      'app/blog/electrical-load-management/page.tsx': 'PageVisuals topic="loadmgmt"',
      'app/blog/emergency-response-plan/page.tsx': 'PageVisuals topic="outage"',
      'app/blog/water-pump-maintenance-5-checks/page.tsx': 'PageVisuals topic="pumps"',
      'app/blog/grid-reliability-africa/page.tsx': 'PageVisuals topic="backup"',
      'app/troubleshooting/layout.tsx': 'PageVisuals topic="diagnosis"',
      'app/diagnostics/layout.tsx': 'PageVisuals topic="diagnosis"',
      'app/faults/plant/page.tsx': 'PageVisuals topic="plantcodes"',
      'app/resources/page.tsx': 'PageVisuals topic="diagnosis"',
      'app/guides/emergency-response/page.tsx': 'PageVisuals topic="outage"',
      'app/east-africa/page.tsx': 'SiteEngineeringNotes region="eastafrica"',
      'app/east-africa/uganda/page.tsx': 'SiteEngineeringNotes region="eastafrica"',
      'app/east-africa/tanzania/page.tsx': 'SiteEngineeringNotes region="eastafrica"',
      'app/east-africa/rwanda/page.tsx': 'SiteEngineeringNotes region="eastafrica"',
      'app/kenya/page.tsx': 'SiteEngineeringNotes region="kenya"',
      'app/sectors/page.tsx': 'SiteEngineeringNotes region="kenya"',
      'app/locations/[location]/page.tsx': 'SiteEngineeringNotes region="kenya"',
      'app/industries/telecommunications/page.tsx': 'SiteEngineeringNotes region="kenya"',
      'app/terms/page.tsx': 'Quotations, repairs and turnaround',
    };
    for (const [p, needle] of Object.entries(pages)) expect(src(p), p).toContain(needle);
    for (const k of HUB) expect(src(`app/hub/${k}/page.tsx`), k).toContain(`<HubMethodNotes tool="${k}" />`);
  });
});
