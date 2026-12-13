// @vitest-environment jsdom
/**
 * Marine fault codes and alarms (2026-12-14): the Marine Oracle had no fault-code lookup.
 * Checks the alarm register, the outboard warning systems, the per-make reading notes (no invented
 * numbered outboard codes), the search, the API calls the component makes and the page wiring.
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { render, cleanup, fireEvent, waitFor } from '@testing-library/react';
import {
  VP_ALARMS, OUTBOARD_WARNINGS, MAKE_READING, MARINE_DIESEL_MAKES, VP_PREFIX_NOTE, searchMarineAlarms,
} from '@/lib/marine-oracle/faultCodes';
import MarineFaultLookup from '@/components/marine-oracle/MarineFaultLookup';
import engineCodes from '@/lib/plant-oracle/data/engine-codes.json';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const visibleText = () => JSON.stringify({ VP_ALARMS, OUTBOARD_WARNINGS, MAKE_READING, VP_PREFIX_NOTE });

describe('marine alarm data', () => {
  it('holds the 27 display alarms, unique, each with a meaning and at least one check', () => {
    expect(VP_ALARMS).toHaveLength(27);
    expect(new Set(VP_ALARMS.map((a) => a.msg)).size).toBe(27);
    for (const a of VP_ALARMS) {
      expect(a.meaning.length).toBeGreaterThan(10);
      expect(a.checks.length).toBeGreaterThan(0);
    }
  });

  it('levels follow the prefix: Sd = shutdown, Fls = system fault', () => {
    for (const a of VP_ALARMS) {
      if (a.msg.startsWith('Sd ')) expect(a.level).toBe('shutdown');
      if (/Fls$/.test(a.msg) || a.msg.startsWith('Fls')) expect(a.level).toBe('fault');
    }
    expect(VP_ALARMS.filter((a) => a.level === 'shutdown').map((a) => a.msg).sort()).toEqual(['Sd Coolant Temp', 'Sd Gear Oil Press', 'Sd Oil Pressure', 'Sd Overspeed SDU']);
  });

  it('engineering content: sea-water checks on temperature alarms, heavy-sea note on oil level, neutral on communication fault', () => {
    const by = (m: string) => VP_ALARMS.find((a) => a.msg === m)!;
    expect(by('Sd Coolant Temp').checks.join(' ')).toMatch(/impeller/);
    expect(by('EngCool Temp Wrn').checks.join(' ')).toMatch(/strainer/);
    expect(by('EngineOilLevel Wrn').meaning).toMatch(/heavy/);
    expect(by('Fls').checks.join(' ')).toMatch(/neutral/);
    expect(by('Sd Gear Oil Press').checks.join(' ')).toMatch(/Gearbox oil level/);
  });

  it('covers every outboard warning system', () => {
    expect(OUTBOARD_WARNINGS.map((w) => w.id)).toEqual(['overheat', 'oil-pressure', 'over-rev', 'charging', 'sensor', 'water-fuel', 'service']);
    expect(OUTBOARD_WARNINGS.find((w) => w.id === 'overheat')!.checks.join(' ')).toMatch(/tell-tale/);
    expect(OUTBOARD_WARNINGS.find((w) => w.id === 'over-rev')!.checks.join(' ')).toMatch(/pitch/);
  });

  it('per-make notes: every outboard make, no numbered outboard codes invented', () => {
    const outboards = MAKE_READING.filter((m) => m.kind === 'outboard').map((m) => m.make);
    expect(outboards).toEqual(['Yamaha', 'Mercury', 'Suzuki', 'Honda', 'Tohatsu']);
    expect(MAKE_READING.some((m) => m.make === 'Volvo Penta')).toBe(true);
    for (const m of MAKE_READING.filter((r) => r.kind === 'outboard')) expect(m.how).not.toMatch(/\bcode \d/);
  });

  it('diesel makes searched all exist in the engine-code set', () => {
    const makes = new Set((engineCodes as { records: { m: string }[] }).records.map((r) => r.m));
    for (const m of MARINE_DIESEL_MAKES) expect(makes.has(m)).toBe(true);
  });

  it('no outside sources or standard names in visible text', () => {
    const t = visibleText();
    expect(t).not.toMatch(/https?:|www\.|\.com|\.pdf|47709806|J1939|SAE|ISO|ABYC|operator's manual 4/i);
  });
});

describe('searchMarineAlarms', () => {
  it('exact message wins', () => {
    expect(searchMarineAlarms('sd oil pressure').alarms.map((a) => a.msg)).toEqual(['Sd Oil Pressure']);
    expect(searchMarineAlarms('SeaWaterPressWrn').alarms.map((a) => a.msg)).toEqual(['SeaWater Press Wrn']);
  });
  it('symptom words find alarms and outboard warnings', () => {
    const r = searchMarineAlarms('water in fuel');
    expect(r.alarms.map((a) => a.msg)).toContain('Water in fuel Wrn');
    expect(r.warnings.map((w) => w.id)).toContain('water-fuel');
    expect(searchMarineAlarms('impeller').warnings.map((w) => w.id)).toContain('overheat');
  });
  it('empty query gives nothing', () => {
    expect(searchMarineAlarms('  ')).toEqual({ alarms: [], warnings: [] });
  });
});

describe('MarineFaultLookup component', () => {
  it('shows the reference lists and per-make notes', () => {
    const { container } = render(<MarineFaultLookup />);
    expect(container.querySelectorAll('[data-vp-alarms] [data-alarm]')).toHaveLength(27);
    expect(container.querySelectorAll('[data-outboard-warnings] [data-warning]')).toHaveLength(7);
    expect(container.querySelectorAll('[data-make-reading] [data-make]')).toHaveLength(MAKE_READING.length);
  });

  it('search: local alarms plus the engine API, filtered to marine diesel makes', async () => {
    const f = vi.fn(async () => new Response(JSON.stringify({ ok: true, results: [
      { code: '100-1', brand: 'Yanmar', model: 'common rail', description: 'Oil pressure low', causes: [], remedies: [] },
      { code: 'CA135', brand: 'Komatsu', model: 'x', description: 'machine code', causes: [], remedies: [] },
    ] })));
    vi.stubGlobal('fetch', f);
    const { container, getByLabelText, getByText } = render(<MarineFaultLookup />);
    fireEvent.change(getByLabelText('Alarm, warning or code'), { target: { value: 'oil pressure' } });
    fireEvent.change(getByLabelText('Engine make'), { target: { value: 'Yanmar' } });
    fireEvent.click(getByText('Search'));
    await waitFor(() => expect(container.querySelector('[data-engine-results]')).not.toBeNull());
    const url = String((f.mock.calls[0] as unknown[])[0]);
    expect(url).toMatch(/^\/api\/plant-oracle\/search\?/);
    expect(url).toMatch(/q=oil\+pressure/);
    expect(url).toMatch(/brand=Yanmar/);
    const er = container.querySelector('[data-engine-results]')!.textContent!;
    expect(er).toMatch(/100-1/);
    expect(er).not.toMatch(/CA135/);
    expect(container.querySelector('[data-local-results]')!.textContent).toMatch(/Sd Oil Pressure|EngOil Press Wrn/);
  });

  it('SPN/FMI decode calls the API and shows the reading and checks', async () => {
    const f = vi.fn(async () => new Response(JSON.stringify({ ok: true, decoded: { ok: true, reading: 'Coolant temperature: above normal, most severe' }, makerNames: [], proprietary: false, engineMatches: [], checks: { title: 'Mechanical', steps: ['Check the cooling'] } })));
    vi.stubGlobal('fetch', f);
    const { getByLabelText, getByText, findByText } = render(<MarineFaultLookup />);
    fireEvent.change(getByLabelText('SPN'), { target: { value: '110' } });
    fireEvent.change(getByLabelText('FMI'), { target: { value: '0' } });
    fireEvent.click(getByText('Decode'));
    await findByText('Coolant temperature: above normal, most severe');
    expect(String((f.mock.calls[0] as unknown[])[0])).toBe('/api/plant-oracle/search?spn=110&fmi=0');
    expect(getByText('Check the cooling')).toBeTruthy();
  });

  it('a network failure keeps the local results and says so', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline'); }));
    const { container, getByLabelText, getByText, findByRole } = render(<MarineFaultLookup />);
    fireEvent.change(getByLabelText('Alarm, warning or code'), { target: { value: 'overheat' } });
    fireEvent.click(getByText('Search'));
    expect((await findByRole('alert')).textContent).toMatch(/no signal/);
    expect(container.querySelector('[data-local-results]')!.textContent).toMatch(/Overheat/);
  });
});

describe('page wiring', () => {
  it('marine page has the #fault-codes section and a hero link to it', () => {
    const src = fs.readFileSync(path.join(process.cwd(), 'app/marine-oracle/page.tsx'), 'utf8');
    expect(src).toMatch(/id="fault-codes"/);
    expect(src).toMatch(/href="#fault-codes"/);
    expect(src).toMatch(/<MarineFaultLookup \/>/);
    expect(src.indexOf('id="fault-codes"')).toBeLessThan(src.indexOf('id="fault-finder"'));
  });
});
