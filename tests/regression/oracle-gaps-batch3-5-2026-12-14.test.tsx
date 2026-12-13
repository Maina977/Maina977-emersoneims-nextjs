// @vitest-environment jsdom
/**
 * Owner gap list 2026-12-14, items 3 to 5: make notes, test sheets and test data, service schedules,
 * parts register with request, general reference values (from sourced standards only).
 */
import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import { SCHEDULES, TIERS, schedulesFor, nextDue } from '@/lib/workshop-manual/schedules';
import { PART_GROUPS, partsRequestMessage, generalReference } from '@/lib/workshop-manual/partsRegister';
import { TEST_DATA_PROCEDURES } from '@/lib/workshop-manual/procedures/tests-data';
import { proceduresFor } from '@/lib/workshop-manual';
import { NO_PUBLIC_LIST_MAKES } from '@/lib/plant-oracle/learning';
import ServiceSchedule from '@/components/workshop-manual/ServiceSchedule';
import PartsRegister from '@/components/workshop-manual/PartsRegister';

afterEach(cleanup);

describe('service schedules', () => {
  it('every machine type on every Oracle, each with shift checks and an oil or major level', () => {
    expect(schedulesFor('plant').map((s) => s.id)).toEqual(['excavator', 'wheel-loader', 'backhoe-loader', 'dozer', 'grader', 'skid-steer', 'roller', 'dump-truck', 'forklift', 'tractor', 'combine']);
    expect(schedulesFor('generator').map((s) => s.id)).toEqual(['generator-set']);
    expect(schedulesFor('marine').map((s) => s.id)).toEqual(['marine-inboard', 'outboard']);
    for (const s of SCHEDULES) {
      expect(s.tasks.shift?.length, s.id).toBeGreaterThan(0);
      expect((s.tasks.oil?.length ?? 0) + (s.tasks.major?.length ?? 0), s.id).toBeGreaterThan(0);
      for (const t of Object.keys(s.tasks)) expect(TIERS.some((x) => x.id === t), `${s.id}:${t}`).toBe(true);
    }
  });
  it('no interval is invented: no hour figures in the task text', () => {
    const txt = JSON.stringify([SCHEDULES, TIERS]);
    expect(txt).not.toMatch(/\d/);
  });
  it('tracked machines get undercarriage tasks, wheeled machines get brake tests, boats get the raw-water checks', () => {
    const t = (id: string) => JSON.stringify(SCHEDULES.find((s) => s.id === id)!.tasks);
    expect(t('excavator')).toMatch(/Track tension/);
    expect(t('excavator')).toMatch(/Slew ring/);
    expect(t('wheel-loader')).toMatch(/Brake test/);
    expect(t('marine-inboard')).toMatch(/seacock/);
    expect(t('outboard')).toMatch(/Tell-tale/);
    expect(t('outboard')).not.toMatch(/Valve clearance check and adjustment|Coolant test/); // petrol outboard: no diesel engine list
  });
  it('next due hours (hand-checked)', () => {
    expect(nextDue(0, 250)).toEqual({ at: 250, inHours: 250 });
    expect(nextDue(480, 250)).toEqual({ at: 500, inHours: 20 });
    expect(nextDue(500, 250)).toEqual({ at: 500, inHours: 0 });
    expect(nextDue(1234, 500)).toEqual({ at: 1500, inHours: 266 });
    expect(nextDue(100, 0)).toBeNull();
    expect(nextDue(Number.NaN, 250)).toBeNull();
  });
  it('the sheet shows the next due hours from the maker\'s interval the technician enters', () => {
    const { getByLabelText, container } = render(<ServiceSchedule family="plant" />);
    expect(container.querySelector('[data-service-schedule="excavator"]')).not.toBeNull();
    fireEvent.change(getByLabelText('Hour meter now'), { target: { value: '480' } });
    fireEvent.change(getByLabelText("Maker's interval in hours: Engine oil service"), { target: { value: '250' } });
    expect(container.querySelector('[data-due="oil"]')!.textContent).toBe('Next due at 500 h (in 20 h)');
    fireEvent.change(getByLabelText('Machine type for the service schedule'), { target: { value: 'dozer' } });
    expect(container.querySelector('[data-service-schedule="dozer"]')).not.toBeNull();
    expect(container.querySelector('[data-due="oil"]')).toBeNull(); // intervals reset for another machine
  });
});

describe('test sheets and test data', () => {
  it('hydraulic test sheet, oil analysis and injector trim procedures on the right Oracles', () => {
    expect(TEST_DATA_PROCEDURES.map((p) => p.id)).toEqual(['hydraulic-test-sheet', 'oil-analysis', 'injector-trim-ecu-calibration']);
    expect(proceduresFor('plant').some((p) => p.id === 'hydraulic-test-sheet')).toBe(true);
    for (const f of ['plant', 'generator', 'marine'] as const) {
      expect(proceduresFor(f).some((p) => p.id === 'oil-analysis'), f).toBe(true);
      expect(proceduresFor(f).some((p) => p.id === 'injector-trim-ecu-calibration'), f).toBe(true);
    }
    expect(TEST_DATA_PROCEDURES[0].measures!.length).toBeGreaterThanOrEqual(10);
    for (const p of TEST_DATA_PROCEDURES) for (const m of p.measures!) expect(m.limit, `${p.id}: ${m.what}`).toMatch(/Maker|Laboratory|Exact|maker/);
  });
  it('oil analysis names the sources of each wear metal and the coolant signs', () => {
    const t = JSON.stringify(TEST_DATA_PROCEDURES[1]);
    for (const w of ['chromium', 'copper', 'silicon', 'sodium', 'glycol', 'Fuel dilution', 'Soot']) expect(t).toMatch(new RegExp(w, 'i'));
  });
});

describe('make notes (fault codes for more makes)', () => {
  it('every make the owner named is covered by a code list, the decoder or an honest note', () => {
    const txt = NO_PUBLIC_LIST_MAKES.map((m) => m.make).join(' | ');
    for (const m of ['Caterpillar', 'Perkins', 'Volvo Penta', 'Doosan', 'Case', 'New Holland', 'Liebherr', 'Massey Ferguson', 'Claas', 'Forklift', 'John Deere', 'MAN', 'Weichai', 'Yuchai']) expect(txt, m).toMatch(new RegExp(m, 'i'));
    expect(JSON.stringify(NO_PUBLIC_LIST_MAKES)).not.toMatch(/dealer|supplier|distributor/i);
  });
});

describe('parts register', () => {
  it('groups per Oracle, no part numbers, no stock claims, no outside names', () => {
    expect(PART_GROUPS.plant.map((g) => g.id)).toEqual(['engine-service', 'engine-overhaul', 'hydraulic', 'drivetrain', 'wear', 'electrical', 'cab']);
    expect(PART_GROUPS.generator.map((g) => g.id)).toContain('generator');
    expect(PART_GROUPS.marine.map((g) => g.id)).toContain('marine');
    const txt = JSON.stringify(PART_GROUPS);
    expect(txt).not.toMatch(/\d{3,}/);
    expect(txt).not.toMatch(/in stock|dealer|supplier|distributor/i);
  });
  it('request message carries only the filled fields and the ticked parts', () => {
    const m = partsRequestMessage('plant', ['Cutting edges and end bits'], { make: 'Shantui', model: 'SD16', serial: ' ', hours: '8200' });
    expect(m).toBe('Parts request (Plant Oracle)\nMake: Shantui\nModel: SD16\nHours: 8200\nParts:\n- Cutting edges and end bits\nPlease confirm the part number, price, availability and lead time.');
  });
  it('general reference values come from the sourced standards', () => {
    const t = JSON.stringify(generalReference());
    expect(t).toMatch(/12\.6 V/);
    expect(t).toMatch(/0\.5 to 4\.5 V/);
    expect(t).toMatch(/about 60 Ω/);
    expect(t).toMatch(/50 % of the CCA rating for 15 s; at least 9\.6 V at 21 °C/);
    expect(t).toMatch(/3 % for panel feeders/);
    expect(t).not.toMatch(/ABYC|IEEE|IEC|SAE|ISO/);
  });
  it('ticking parts builds the WhatsApp link; nothing is posted', () => {
    const { getByLabelText, container } = render(<PartsRegister family="marine" />);
    fireEvent.click(getByLabelText(/Propellers/));
    fireEvent.change(getByLabelText('Make'), { target: { value: 'Yamaha' } });
    const a = container.querySelector('[data-parts-request]') as HTMLAnchorElement;
    expect(a.textContent).toBe('Request 1 part on WhatsApp');
    const text = decodeURIComponent(a.href.split('?text=')[1]);
    expect(a.href).toMatch(/^https:\/\/wa\.me\/254768860665\?text=/);
    expect(text).toMatch(/Parts request \(Marine Oracle\)\nMake: Yamaha\nParts:\n- Propellers/);
    expect(container.querySelector('form')).toBeNull();
  });
});
