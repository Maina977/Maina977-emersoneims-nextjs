// @vitest-environment jsdom
/**
 * Measurement sheet in the browser: machine + maker's figure + reading -> PASS / FAIL; the figure
 * is remembered for that make and model; saving puts a job record in the list.
 */
import { describe, it, expect, afterEach, beforeEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import MeasureSheet from '@/components/workshop-manual/MeasureSheet';
import JobRecords from '@/components/workshop-manual/JobRecords';
import { JOBS_KEY, SPECBOOK_KEY } from '@/lib/workshop-manual/specbook';

const MEASURES = [
  { what: 'Pack clearance', how: 'Feeler', limit: "Maker's clearance range" },
  { what: 'Disc thickness', how: 'Micrometer', limit: "Maker's minimum" },
];
const type = (label: string, v: string) => fireEvent.change(screen.getByLabelText(label), { target: { value: v } });

beforeEach(() => window.localStorage.clear());
afterEach(() => cleanup());

describe('MeasureSheet', () => {
  it('judges, remembers the maker figure per model, and saves a job record', async () => {
    const { container, unmount } = render(<><MeasureSheet procedureId="clutch-pack-overhaul" procedureTitle="Clutch pack overhaul" measures={MEASURES} /><JobRecords /></>);
    type('Machine make', 'CAT'); type('Machine model', '950H');
    type("Pack clearance: maker's minimum", '1.5'); type("Pack clearance: maker's maximum", '2.5'); type('Pack clearance: unit', 'mm');
    type('Pack clearance: reading', '3.1');
    type("Disc thickness: maker's minimum", '2.6'); type('Disc thickness: reading', '2.8');
    const v = () => [...container.querySelectorAll('[data-verdict]')].map((e) => e.getAttribute('data-verdict'));
    expect(v()).toEqual(['fail', 'pass']);
    expect(screen.getByText('1 reading outside the maker\'s figure')).toBeTruthy();
    const wa = screen.getByText('Send to the workshop on WhatsApp').getAttribute('href') ?? '';
    expect(decodeURIComponent(wa)).toContain('Pack clearance: 3.1 mm (limit 1.5 to 2.5 mm) FAIL');

    const book = JSON.parse(window.localStorage.getItem(SPECBOOK_KEY) ?? '{}');
    expect(book['cat|950h']['clutch-pack-overhaul::pack clearance']).toMatchObject({ min: 1.5, max: 2.5, unit: 'mm' });

    fireEvent.click(screen.getByText('Save job record'));
    expect(JSON.parse(window.localStorage.getItem(JOBS_KEY) ?? '[]')).toHaveLength(1);
    await waitFor(() => expect(screen.getByText('Job records on this device (1)')).toBeTruthy());
    expect(screen.getByText('1 pass, 1 fail')).toBeTruthy();
    expect(screen.getByText(/CAT 950H · 2 figures/)).toBeTruthy();
    unmount();

    // A new visit with the same machine: the figures come back, only the reading is typed.
    render(<MeasureSheet procedureId="clutch-pack-overhaul" procedureTitle="Clutch pack overhaul" measures={MEASURES} />);
    await waitFor(() => expect((screen.getByLabelText('Machine model') as HTMLInputElement).value).toBe('950H'));
    expect((screen.getByLabelText("Pack clearance: maker's minimum") as HTMLInputElement).value).toBe('1.5');
    type('Pack clearance: reading', '2.0');
    expect(document.querySelector('[data-verdict]')?.getAttribute('data-verdict')).toBe('pass');

    // A different model has no figures yet.
    type('Machine model', '966H');
    expect((screen.getByLabelText("Pack clearance: maker's minimum") as HTMLInputElement).value).toBe('');
    expect(document.querySelector('[data-verdict]')?.getAttribute('data-verdict')).toBe('no limit');
  });

  it('nothing to send or save before a reading', () => {
    render(<MeasureSheet procedureId="p" procedureTitle="P" measures={MEASURES} />);
    expect((screen.getByText('Save job record') as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText('Send to the workshop on WhatsApp').getAttribute('href')).toBe('#');
  });
});
