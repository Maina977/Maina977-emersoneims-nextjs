/**
 * Plant & Equipment Oracle diagnostic machine (2026-12-11). Every expected number is worked by hand in the test name.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { createElement } from 'react';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import axe from 'axe-core';
import { NextRequest } from 'next/server';
import { evaluate, diagnose, parseSession, treeProblems, loadTestMinimum, reportText, TESTS, TREES, SOURCES } from '@/lib/plant-oracle/diagnostics';
import PlantDiagnosticMachine from '@/components/plant-oracle/PlantDiagnosticMachine';

describe('measurement tests', () => {
  it('oil temperature: 85 °C fault (≥ 82 °C), 70 °C normal; a manual maximum of 75 °C makes 78 °C a fault', () => {
    expect(evaluate('oil-temp', { tempC: '85' }).status).toBe('fault');
    expect(evaluate('oil-temp', { tempC: '70' }).status).toBe('normal');
    const m = evaluate('oil-temp', { tempC: '78', manualMaxC: '75' });
    expect(m.status).toBe('fault'); expect(m.sources).toContain('manual');
    expect(evaluate('oil-temp', { tempC: '82' }).sources).toEqual(['ml-overheat']);
  });
  it('case drain: 2.7/90 = 3.0 % normal; 4.5/90 = 5.0 % watch; 9/90 = 10.0 % fault; vane 4/100 = 4 % normal', () => {
    expect(evaluate('case-drain', { drainLpm: '2.7', maxFlowLpm: '90', type: 'piston' })).toMatchObject({ status: 'normal', result: expect.stringContaining('3.0 %') });
    expect(evaluate('case-drain', { drainLpm: '4.5', maxFlowLpm: '90', type: 'piston' })).toMatchObject({ status: 'watch', result: expect.stringContaining('5.0 %') });
    expect(evaluate('case-drain', { drainLpm: '9', maxFlowLpm: '90', type: 'piston' })).toMatchObject({ status: 'fault', result: expect.stringContaining('10.0 %') });
    expect(evaluate('case-drain', { drainLpm: '4', maxFlowLpm: '100', type: 'vane' }).status).toBe('normal');
    expect(evaluate('case-drain', { drainLpm: '95', maxFlowLpm: '90', type: 'piston' }).status).toBe('invalid');
    expect(evaluate('case-drain', { drainLpm: '2', maxFlowLpm: '90' }).status).toBe('invalid'); // type not chosen
  });
  it('pump flow: 45 cc × 2000 rpm ÷ 1000 = 90 L/min; 81 measured = 90.0 %; no rating → check; rating 92 → fault; 90 → normal; 95 → over 100 % → invalid', () => {
    const base = { flowLpm: '81', dispCc: '45', rpm: '2000', pressureBar: '250' };
    const c = evaluate('pump-ve', base);
    expect(c.status).toBe('check'); expect(c.result).toContain('= 90.0 L/min'); expect(c.result).toContain('90.0 %'); expect(c.result).toContain('at 250 bar');
    expect(evaluate('pump-ve', { ...base, minVePct: '92' }).status).toBe('fault');
    expect(evaluate('pump-ve', { ...base, minVePct: '90' }).status).toBe('normal');
    expect(evaluate('pump-ve', { ...base, flowLpm: '95' }).status).toBe('invalid'); // 105.6 %
  });
  it('relief: 320 against 343 ±10 bar is 23 bar low → fault; 340 → normal; no tolerance → check', () => {
    const low = evaluate('relief', { measuredBar: '320', specBar: '343', tolBar: '10' });
    expect(low.status).toBe('fault'); expect(low.result).toContain('-23 bar,'); expect(low.result).toContain('-6.7 %');
    expect(evaluate('relief', { measuredBar: '340', specBar: '343', tolBar: '10' }).status).toBe('normal');
    expect(evaluate('relief', { measuredBar: '360', specBar: '343', tolBar: '10' }).basis).toMatch(/high/);
    expect(evaluate('relief', { measuredBar: '340', specBar: '343' }).status).toBe('check');
  });
  it('cycle time: 4.4 s against 4.0 s +10 % is exactly +10.0 % → normal; 4.6 s = +15.0 %, flow 4.0/4.6 = 87 % → fault', () => {
    expect(evaluate('cycle', { function: 'boom raise', measuredS: '4.4', specS: '4.0', tolPct: '10' }).status).toBe('normal');
    const f = evaluate('cycle', { function: 'boom raise', measuredS: '4.6', specS: '4.0', tolPct: '10' });
    expect(f.status).toBe('fault'); expect(f.result).toContain('+15.0 %'); expect(f.result).toContain('about 87 %');
    expect(evaluate('cycle', { measuredS: '4.6', specS: '4.0', tolPct: '10' }).status).toBe('invalid'); // function name required
  });
  it('battery load test: 16 °C uses the 60 °F / 16 °C row (9.5 V); 15.6 °C the colder 50 °F / 10 °C row (9.4 V); 9.4 V at 21.1 °C (9.6 V) fails; below −18 °C → check', () => {
    expect(loadTestMinimum(16)).toEqual({ v: 9.5, rowF: 60 });
    expect(loadTestMinimum(15.6)).toEqual({ v: 9.4, rowF: 50 });
    expect(loadTestMinimum(21.1)).toEqual({ v: 9.6, rowF: 70 });
    expect(loadTestMinimum(-1)!.rowF).toBe(30);
    expect(loadTestMinimum(-18.5)).toBeNull();
    expect(evaluate('battery', { volts: '9.5', tempC: '16' }).status).toBe('normal');
    expect(evaluate('battery', { volts: '9.5', tempC: '16' }).result).toContain('minimum 9.5 V');
    expect(evaluate('battery', { volts: '9.4', tempC: '21.1' }).status).toBe('fault');
    expect(evaluate('battery', { volts: '9.4', tempC: '-20' }).status).toBe('check');
    expect(evaluate('battery', { volts: '24.1', tempC: '20' }).status).toBe('invalid'); // a 24 V pair, not one battery
  });
  it('engine oil pressure and coolant are judged only against the manual values entered', () => {
    expect(evaluate('oil-pressure', { measuredBar: '1.2', minBar: '1.5' }).status).toBe('fault');
    expect(evaluate('oil-pressure', { measuredBar: '1.2' }).status).toBe('invalid');
    expect(evaluate('coolant', { tempC: '104', alarmC: '103' }).status).toBe('fault');
    expect(evaluate('coolant', { tempC: '90', alarmC: '103' }).status).toBe('normal');
  });
  it('decimal commas are read; nonsense is refused', () => {
    expect(evaluate('oil-temp', { tempC: '85,5' }).result).toContain('85.5 °C');
    expect(evaluate('oil-temp', { tempC: 'hot' }).status).toBe('invalid');
    expect(evaluate('nope', {}).status).toBe('invalid');
  });
  it('every fixed limit cites a published source with a URL', () => {
    for (const s of SOURCES) if (s.id !== 'manual') expect(s.url).toMatch(/^https:\/\//);
  });
});

describe('guided procedures', () => {
  it('every option leads to a real node or a conclusion, and every test referenced exists', () => {
    expect(treeProblems()).toEqual([]);
    expect(TREES.length).toBe(8); // 6 in 1.0.0; smoke and low-power added in 1.1.0 (2026-12-11)
    for (const t of TREES) expect(t.safety.length).toBeGreaterThan(40);
  });
  it('the overheating procedure states the heat formula with a worked example: 300 bar × 100 L/min ÷ 600 = 50 kW', () => {
    const n = TREES.find((t) => t.id === 'overheat')!.nodes.find((x) => x.id === 'relief')!;
    expect(n.how).toContain('bar × L/min ÷ 600');
    expect(n.how).toContain('300 bar × 100 L/min over the relief is 50 kW');
    expect((300 * 100) / 600).toBe(50);
  });
});

describe('diagnosis, session and report', () => {
  const session = { machine: { type: 'Excavator', make: 'TEST', model: 'TEST-200', serial: '', hours: '8123' }, results: [
    { testId: 'oil-temp', input: { tempC: '70' } }, { testId: 'case-drain', input: { drainLpm: '4.5', maxFlowLpm: '90', type: 'piston' } }, { testId: 'relief', input: { measuredBar: '320', specBar: '343', tolBar: '10' } },
  ] };
  it('ranks worst first and counts each status', () => {
    const d = diagnose(parseSession(session));
    expect(d.findings.map((f) => f.status)).toEqual(['fault', 'watch', 'normal']);
    expect(d.summary).toEqual({ fault: 1, watch: 1, check: 0, normal: 1, invalid: 0 });
    expect(d.worst).toBe('fault');
  });
  it('the server-side parser refuses unknown tests, long text and too many results', () => {
    expect(() => parseSession({ ...session, results: [{ testId: 'x', input: {} }] })).toThrow(/Unknown test/);
    expect(() => parseSession({ ...session, machine: { make: 'x'.repeat(81) } })).toThrow();
    expect(() => parseSession({ ...session, results: Array(41).fill(session.results[0]) })).toThrow();
    expect(() => parseSession([])).toThrow();
  });
  it('the report names the machine, lists findings and claims no certification', () => {
    const s = parseSession(session);
    const t = reportText(s, diagnose(s), '2026-12-11 10:00');
    expect(t).toContain('Excavator TEST TEST-200');
    expect(t).toContain('[FAULT] Main (or circuit) relief pressure');
    expect(t).toContain('not a certificate of inspection');
    // Owner, 2026-12-13: outside sources are never printed in the report.
    expect(t).not.toMatch(/Sources:/);
    for (const src of SOURCES) if (src.url) { expect(t).not.toContain(src.url); expect(t).not.toContain(src.title); }
  });
});

describe('backend routes', () => {
  it('POST /api/plant-oracle/diagnose runs the engine; bad JSON 400; unknown test 400; oversize 413', async () => {
    const { POST } = await import('@/app/api/plant-oracle/diagnose/route');
    const req = (body: string) => new NextRequest('https://www.emersoneims.com/api/plant-oracle/diagnose', { method: 'POST', body });
    const ok = await POST(req(JSON.stringify({ machine: {}, results: [{ testId: 'battery', input: { volts: '9.4', tempC: '21.1' } }] })));
    expect(ok.status).toBe(200);
    const j = await ok.json();
    expect(j.diagnosis.findings[0].status).toBe('fault');
    expect((await POST(req('{'))).status).toBe(400);
    expect((await POST(req(JSON.stringify({ results: [{ testId: 'x' }] })))).status).toBe(400);
    expect((await POST(req('x'.repeat(17 * 1024)))).status).toBe(413);
  });
  it('GET /api/plant-oracle/health reports counts read from the modules and is CDN-cached', async () => {
    const { GET } = await import('@/app/api/plant-oracle/health/route');
    const res = await GET();
    const j = await res.json();
    expect(j.totals.measurementTests).toBe(TESTS.length);
    expect(j.totals.guidedTests).toBe(TREES.length);
    expect(j.totals.faultCodes).toBeGreaterThan(1000);
    expect(res.headers.get('cache-control')).toMatch(/s-maxage=86400/);
  });
});

describe('diagnostic console', { timeout: 30_000 }, () => {
  afterEach(() => { vi.unstubAllGlobals(); localStorage.clear(); });
  it('records a battery test, shows its status at once, and diagnoses in the browser when the backend is unreachable', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    render(createElement(PlantDiagnosticMachine));
    await waitFor(() => expect(screen.getByText(/Backend unreachable/)).toBeInTheDocument());
    fireEvent.change(screen.getByLabelText('Test'), { target: { value: 'battery' } });
    expect(screen.getByText(/Working principle\./)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Voltage at 15 s (V)'), { target: { value: '9.4' } });
    fireEvent.change(screen.getByLabelText('Battery temperature (°C)'), { target: { value: '21.1' } });
    expect(screen.getByText(/FAULT: Battery load test/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Run diagnosis \(1 test\)/ }));
    await waitFor(() => expect(screen.getByText(/in this browser \(backend unreachable; same engine\)/)).toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Download report (.txt)' })).toBeInTheDocument();
  });
  it('uses the backend when it answers', async () => {
    const backend = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.endsWith('/health')) return { json: async () => ({ ok: true, engine: 'plant-diag TEST', totals: { measurementTests: 8, guidedTests: 6, faultCodes: 2000, j1939Spns: 50 } }) };
      const { POST } = await import('@/app/api/plant-oracle/diagnose/route');
      const res = await POST(new NextRequest('https://x/api/plant-oracle/diagnose', { method: 'POST', body: String(init?.body) }));
      return { json: () => res.json() };
    });
    vi.stubGlobal('fetch', backend);
    render(createElement(PlantDiagnosticMachine));
    await waitFor(() => expect(screen.getByText(/Diagnostic backend connected · plant-diag TEST/)).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: /Test point 1: Hydraulic oil temperature/ }));
    fireEvent.change(screen.getByLabelText('Oil temperature (°C)'), { target: { value: '88' } });
    fireEvent.click(screen.getByRole('button', { name: /Run diagnosis/ }));
    await waitFor(() => expect(screen.getByText(/by the diagnostic backend/)).toBeInTheDocument());
    expect(backend).toHaveBeenCalledWith('/api/plant-oracle/diagnose', expect.objectContaining({ method: 'POST' }));
  });
  it('walks a guided procedure to a conclusion, with the safety note first', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    render(createElement(PlantDiagnosticMachine));
    fireEvent.click(screen.getByRole('tab', { name: 'Guided troubleshooting' }));
    fireEvent.change(screen.getByLabelText('Symptom'), { target: { value: 'one-slow' } });
    expect(screen.getByRole('note')).toHaveTextContent(/relieve pressure/);
    fireEvent.click(screen.getByRole('button', { name: 'Drifts (creeps) with the lever in neutral' }));
    fireEvent.click(screen.getByRole('button', { name: 'Oil flows from the open port' }));
    const c = screen.getByText('Cylinder piston seal leaking.').closest('[role=status]') as HTMLElement;
    expect(within(c).getByText(/Reseal the cylinder/)).toBeInTheDocument();
  });
  it('passes the accessibility rules used across the site (axe)', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    const { container } = render(createElement(PlantDiagnosticMachine));
    const r = await axe.run(container, { runOnly: { type: 'rule', values: ['label', 'button-name', 'select-name', 'aria-allowed-role', 'aria-valid-attr-value', 'svg-img-alt'] } });
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' | ')}`)).toEqual([]);
  });
});
