// @vitest-environment jsdom
/**
 * Plant page size (2026-12-14). The r35 preview failed R27 because the plant
 * page HTML reached 1,164,841 bytes, over the 1 MB limit Bing reads.
 *
 * The fix, guarded here:
 *  1. The measurement sheet and calculators of a procedure mount only when the
 *     procedure is opened. Before that, a plain text list of the measurements
 *     stays in the HTML. The rebuild planner mounts when its panel is opened.
 *  2. The large static plant sections are client components, so their content
 *     goes into the HTML once and is not sent again in the page's React data.
 *     The engineering library is split: a server wrapper works out the counts
 *     from the big code lists and passes small props to a client view.
 *  3. A budget on the rendered Workshop Manual HTML.
 */
import { describe, it, expect, afterEach } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { render, fireEvent, cleanup, act } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import WorkshopManual from '@/components/workshop-manual/WorkshopManual';

afterEach(() => cleanup());

const src = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

function openDetails(el: HTMLDetailsElement) {
  act(() => {
    el.open = true;
    fireEvent(el, new Event('toggle'));
  });
}

describe('Workshop Manual mounts the heavy parts only when opened', () => {
  it('a procedure shows the measurement list first, and the live sheet and calculators after opening', () => {
    const { container } = render(<WorkshopManual family="plant" />);
    const proc = container.querySelector('details[data-procedure="hydraulic-test-sheet"]') as HTMLDetailsElement;
    expect(proc).toBeTruthy();
    const placeholder = proc.querySelector('[data-measure-sheet="hydraulic-test-sheet"]');
    expect(placeholder).toBeTruthy();
    expect(placeholder!.textContent).toContain('Limit:');
    expect(proc.querySelectorAll('input').length).toBe(0);
    expect(proc.textContent).not.toContain('Calculators');

    openDetails(proc);
    expect(proc.querySelectorAll('input').length).toBeGreaterThan(10);
    expect(proc.querySelector('[data-measure-sheet="hydraulic-test-sheet"] table')).toBeTruthy();
    expect(proc.textContent).toContain('Calculators');
  });

  it('the rebuild planner mounts when its panel is opened', () => {
    const { container, getByText } = render(<WorkshopManual family="plant" />);
    const summary = getByText('Open the rebuild planner');
    const panel = summary.closest('details') as HTMLDetailsElement;
    expect(panel.querySelectorAll('input, textarea, select').length).toBe(0);
    openDetails(panel);
    expect(panel.querySelectorAll('input, textarea, select').length).toBeGreaterThan(0);
    expect(container.querySelector('#service-schedules')).toBeTruthy();
    expect(container.querySelector('#parts-register')).toBeTruthy();
  });
});

describe('HTML budget', () => {
  it('the plant Workshop Manual renders under 400 KB of HTML (was 369 KB in r35 before the new sections)', () => {
    const n = renderToString(<WorkshopManual family="plant" />).length;
    expect(n).toBeLessThan(400_000);
  });
});

describe('static plant sections are client components (content sent once)', () => {
  for (const f of ['CommonProblems', 'FleetMakes', 'HydraulicIllustrations', 'PlantEngineeringLibraryView']) {
    it(`${f} starts with 'use client'`, () => {
      expect(src(`components/plant-oracle/${f}.tsx`).startsWith("'use client';")).toBe(true);
    });
  }
  it('the library wrapper stays on the server and keeps the big code lists out of the client view', () => {
    const wrapper = src('components/plant-oracle/PlantEngineeringLibrary.tsx');
    const view = src('components/plant-oracle/PlantEngineeringLibraryView.tsx');
    expect(wrapper).not.toContain("'use client'");
    expect(wrapper).toContain('PlantEngineeringLibraryView');
    expect(view).not.toMatch(/engineCodes|oemFaultCodes|engine-codes\.json/);
  });
});

describe('opened before the page finished loading', () => {
  it('a procedure already open when React mounts gets its measurement sheet', () => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const html = renderToString(<WorkshopManual family="plant" />).replace('data-procedure="hydraulic-test-sheet"', 'data-procedure="hydraulic-test-sheet" open=""');
    host.innerHTML = html;
    const { container } = render(<WorkshopManual family="plant" />, { container: host, hydrate: true });
    const proc = container.querySelector('details[data-procedure="hydraulic-test-sheet"]') as HTMLDetailsElement;
    expect(proc.open).toBe(true);
    expect(proc.querySelectorAll('input').length).toBeGreaterThan(10);
    host.remove();
  });
});
