/**
 * Screen-level findings of ORACLE-SURFACES-REVIEW.md (S1, S2-d, S4-S9, S11, S13, S16 and the STOP
 * persistence scenarios 1-5), on the restored panels. fetch is routed to the real route handlers.
 */
// Generous per-test timeout: the first route import is slow when the suite runs with --maxWorkers=2.
import { vi as __vi } from 'vitest';
__vi.setConfig({ testTimeout: 60_000 });
import fs from 'node:fs';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, within } from '@testing-library/react';
import DiagnosticAssistantPanel from '@/components/generator-oracle/restored/DiagnosticAssistantPanel';
import CitedFaultLookupPanel from '@/components/generator-oracle/restored/CitedFaultLookupPanel';
import WorkedExamplePanel from '@/components/generator-oracle/restored/WorkedExamplePanel';
import InteractiveTroubleshootPanel from '@/components/generator-oracle/restored/InteractiveTroubleshootPanel';
import RepairProceduresRestored from '@/components/generator-oracle/restored/RepairProceduresRestored';
import { resetRestoredSurfacesCache } from '@/components/generator-oracle/restored/useRestoredSurfaces';
import { GD_STORE, latchRecordLines, openLatchedStops } from '@/lib/generator-oracle/diagnostics/stopLatch';
import { checkLine, isRunningStep } from '@/lib/generator-oracle/safety/outputGuard';
import { SCREEN_RULES } from '@/lib/generator-oracle/diagnostics/safetyScreen';

const ROUTES: Record<string, () => Promise<Record<string, (r: Request) => Promise<Response>>>> = {
  '/api/generator-oracle/diagnose': () => import('@/app/api/generator-oracle/diagnose/route') as any,
  '/api/generator-oracle/fault-code': () => import('@/app/api/generator-oracle/fault-code/route') as any,
  '/api/generator-oracle/search': () => import('@/app/api/generator-oracle/search/route') as any,
  '/api/generator-oracle/ai-diagnose': () => import('@/app/api/generator-oracle/ai-diagnose/route') as any,
  '/api/generator-oracle/expert-chat': () => import('@/app/api/generator-oracle/expert-chat/route') as any,
  '/api/generator-oracle/ai-visual-diagnose': () => import('@/app/api/generator-oracle/ai-visual-diagnose/route') as any,
  '/api/generator-oracle/restored-status': () => import('@/app/api/generator-oracle/restored-status/route') as any,
};
const calls: string[] = [];
beforeEach(() => {
  localStorage.clear();
  calls.length = 0;
  resetRestoredSurfacesCache(null);
  delete process.env.ORACLE_RESTORED_SURFACES;
  vi.stubGlobal('fetch', async (input: string, init?: RequestInit) => {
    const u = new URL(input, 'http://localhost');
    calls.push(u.pathname);
    const load = ROUTES[u.pathname];
    if (!load) throw new Error(`no network in tests: ${u.pathname}`);
    const mod = await load();
    return mod[(init?.method ?? 'GET') as string](new Request(u.toString(), init));
  });
});
afterEach(() => cleanup());

const KNOCK = SCREEN_RULES.find((r) => /knocking/.test(r.message) && r.level === 'STOP')!.message;
const order = (a: Element, b: Element) => a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING;
const listItems = (el: Element) => Array.from(el.querySelectorAll('li')).map((li) => li.textContent ?? '');

async function ask(text: string) {
  fireEvent.change(screen.getByLabelText('Description'), { target: { value: text } });
  fireEvent.click(screen.getByRole('button', { name: 'Check' }));
  return screen.findAllByTestId('oracle-answer', {}, { timeout: 20_000 });
}

describe('S1 / S12 Describe Symptoms (restored Diagnostic Assistant)', () => {
  it('S1-a fuel leak: the STOP is rendered first and no running step is rendered', async () => {
    render(<DiagnosticAssistantPanel mode="symptoms" />);
    const [ans] = await ask('fuel leak near exhaust');
    const stops = within(ans).getAllByTestId('oracle-stop');
    expect(stops[0].textContent).toMatch(/fuel/i);
    expect(within(ans).queryByTestId('oracle-checks')).toBeNull();
    expect(ans.textContent).not.toMatch(/run the engine/i);
  });
  it('scenario 5: a STOP raised here is latched and a milder follow-up keeps it; the job card record carries it (S9, scenario 3)', async () => {
    render(<DiagnosticAssistantPanel mode="symptoms" />);
    await ask('low oil pressure and knocking noise');
    expect(openLatchedStops().map((s) => s.message)).toContain(KNOCK);
    expect(latchRecordLines().join('\n')).toContain(KNOCK);
    cleanup();
    render(<DiagnosticAssistantPanel mode="symptoms" />);
    const [ans] = await ask('fan belt squealing');
    expect(within(ans).getAllByTestId('oracle-stop')[0].textContent).toContain(KNOCK);
    expect(within(ans).queryByTestId('oracle-checks')).toBeNull();
  });
});

describe('S6 Tech Input and S10/S11 Readings Analysis', () => {
  const fill = (label: string, v: string) => fireEvent.change(screen.getByLabelText(label), { target: { value: v } });
  it('S6-e the inputs that were missing exist: knocking, metal or coolant in oil, fuel leak, arcing, earth fault', () => {
    render(<DiagnosticAssistantPanel mode="techinput" />);
    for (const re of [/knocking/i, /metal particles/i, /milky oil/i, /fuel leaking/i, /arcing/i, /earth fault/i]) expect(screen.getAllByLabelText(re).length).toBeGreaterThan(0);
  });
  it('S6-a/b oil at its shutdown limit: STOP, no "Install mechanical gauge"; S6 reload: the STOP survives a remount', async () => {
    render(<DiagnosticAssistantPanel mode="techinput" />);
    fill('Oil pressure', '15'); fill('Oil pressure unit', 'psi');
    fill('OEM minimum oil pressure at this speed', '15'); fill('OEM minimum oil pressure at this speed unit', 'psi');
    fill('OEM minimum oil pressure at this speed classification', 'shutdown'); fill('OEM minimum oil pressure at this speed source', 'OEM manual p. 1');
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));
    const ans = await screen.findByTestId('oracle-answer', {}, { timeout: 20_000 });
    expect(ans.getAttribute('data-stop')).toBe('yes');
    expect(ans.textContent).not.toMatch(/mechanical gauge|cooling fan rotation|monitor oil temperature|reduce generator load/i);
    cleanup();
    expect(openLatchedStops().some((s) => /oil pressure has reached the OEM minimum/.test(s.message))).toBe(true);
  });
  it('S6-d battery over-voltage at the highest charging voltage entered (shutdown): STOP first, no regulator check before isolation', async () => {
    render(<DiagnosticAssistantPanel mode="techinput" />);
    fill('Battery voltage with the engine running', '31');
    fill('Highest regulated charging voltage (alternator manual)', '31');
    fill('Highest regulated charging voltage (alternator manual) classification', 'shutdown');
    fill('Highest regulated charging voltage (alternator manual) source', 'alternator manual p. 4');
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));
    const ans = await screen.findByTestId('oracle-answer', {}, { timeout: 20_000 });
    expect(ans.getAttribute('data-stop')).toBe('yes');
    expect(ans.textContent).not.toMatch(/check voltage regulator output/i);
  });
  it('S11 Readings Analysis shows the route answer (it used to fall back silently)', async () => {
    render(<DiagnosticAssistantPanel mode="readings" />);
    fill('Coolant temperature', '80'); fill('Coolant temperature unit', '°C');
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));
    const ans = await screen.findByTestId('oracle-answer', {}, { timeout: 20_000 });
    expect(calls).toContain('/api/generator-oracle/ai-diagnose');
    expect(ans.textContent).toMatch(/no limit entered|NOT VERIFIED/);
  });
});

describe('S2 / S3 Fault Code Lookup screen', () => {
  it('S2-d safety (STOP) renders before the code meaning; the meaning cites its sources', async () => {
    render(<CitedFaultLookupPanel />);
    fireEvent.change(screen.getByLabelText('Fault code or alarm'), { target: { value: 'SPN 100 FMI 1' } });
    fireEvent.click(screen.getByRole('button', { name: /Look up/ }));
    const card = await screen.findByTestId('cited-code', {}, { timeout: 20_000 });
    const ans = screen.getByTestId('oracle-answer');
    expect(order(ans, card)).toBeTruthy();
    expect(within(ans).getAllByTestId('oracle-stop')[0].textContent).toMatch(/oil pressure/i);
    expect(card.querySelectorAll('a[href^="https://"]').length).toBeGreaterThan(0);
  });
  it('S3 a brand code without a cited source is said plainly (no notes from another brand)', async () => {
    render(<CitedFaultLookupPanel />);
    fireEvent.change(screen.getByLabelText('Fault code or alarm'), { target: { value: 'E101' } });
    fireEvent.click(screen.getByRole('button', { name: /Look up/ }));
    const unk = await screen.findByTestId('unknown-code', {}, { timeout: 20_000 });
    expect(unk.textContent).toMatch(/No cited source/);
    expect(document.body.textContent).not.toMatch(/PSI|run briefly/);
  });
});

describe('S4 Worked Example', () => {
  it('STOP first; no "attempt to start", no PSI figures; every check is a stopped-engine step', () => {
    render(<WorkedExamplePanel />);
    const root = screen.getByTestId('worked-example');
    const ans = within(root).getByTestId('oracle-answer');
    expect(within(ans).getAllByTestId('oracle-stop')[0].textContent).toMatch(/shutdown or protective alarm/i);
    expect(root.textContent).not.toMatch(/attempt to start|start engine and verify|\bPSI\b|\d+\s*-\s*\d+\s*(PSI|kPa|bar)/i);
    for (const li of listItems(screen.getByTestId('worked-example-checks'))) expect(checkLine(li.replace(/\(UNVERIFIED[^)]*\)/, '')).ok, li).toBe(true);
  });
});

describe('S5 Interactive Troubleshoot (and S7 Wiring > Diagnostics, same component)', () => {
  const choose = (name: RegExp) => fireEvent.click(screen.getByRole('button', { name }));
  const answerScreen = (overrides: Record<string, string>) => {
    for (let i = 0; i < 20; i++) {
      const q = screen.queryByTestId('walk-question');
      if (!q) return;
      const text = q.querySelector('p')!.textContent ?? '';
      if (!/^Safety screen/.test(text)) return;
      const key = Object.keys(overrides).find((k) => text.toLowerCase().includes(k));
      fireEvent.click(within(q).getByRole('button', { name: key ? overrides[key] : /^No( alarm)?$/ }));
    }
  };
  it('S5-a "clicks / will not crank" with a seized engine: STOP, the walk ends, no cranking test', () => {
    render(<InteractiveTroubleshootPanel />);
    choose(/Will not crank/);
    expect(screen.getByTestId('walk-question').textContent).toMatch(/^Safety screen: is a controller shutdown/);
    answerScreen({ seized: 'Yes' });
    expect(screen.queryByTestId('walk-question')).toBeNull();
    const ans = screen.getByTestId('oracle-answer');
    expect(within(ans).getAllByTestId('oracle-stop')[0].textContent).toMatch(/seized/i);
    expect(document.body.textContent).not.toMatch(/WILL crank|direct-starter/i);
  });
  it('S5-b overspeed: STOP and no "apply load"', () => {
    render(<InteractiveTroubleshootPanel />);
    choose(/Overspeed shutdown or runaway/);
    answerScreen({ overspeed: 'Yes' });
    expect(within(screen.getByTestId('oracle-answer')).getAllByTestId('oracle-stop')[0].textContent).toMatch(/overspeed/i);
    expect(document.body.textContent).not.toMatch(/apply load/i);
  });
  it('S5-c burnt smell: STOP and isolate before anything else', () => {
    render(<InteractiveTroubleshootPanel />);
    choose(/No output voltage/);
    answerScreen({ burning: 'Yes' });
    expect(within(screen.getByTestId('oracle-answer')).getAllByTestId('oracle-stop')[0].textContent).toMatch(/isolate/i);
  });
  it('S5-d there is no "Fixed" shortcut, and a clean walk ends in stopped-engine checks only', () => {
    render(<InteractiveTroubleshootPanel />);
    choose(/Cranks but will not start/);
    answerScreen({});
    for (let i = 0; i < 20 && screen.queryByTestId('walk-question'); i++) fireEvent.click(within(screen.getByTestId('walk-question')).getByRole('button', { name: /Not checked — next/ }));
    expect(screen.queryByRole('button', { name: /fixed/i })).toBeNull();
    const ans = screen.getByTestId('oracle-answer');
    expect(ans.getAttribute('data-stop')).toBe('no');
    for (const el of within(ans).getAllByTestId('check-actions')) expect(isRunningStep(el.textContent ?? ''), el.textContent ?? '').toBe(false);
  });
  it('scenario 1: a STOP latched in Guided Diagnosis holds this tab: STOP at once, no question', () => {
    localStorage.setItem(GD_STORE, JSON.stringify({ v: 2, raw: {}, latched: [{ key: `__screen|${KNOCK}`, message: KNOCK, from: 'Safety screen', since: '2026-11-29T10:00:00.000Z' }], cleared: [] }));
    render(<InteractiveTroubleshootPanel />);
    choose(/Low oil pressure/);
    expect(screen.queryByTestId('walk-question')).toBeNull();
    expect(within(screen.getByTestId('oracle-answer')).getAllByTestId('oracle-stop')[0].textContent).toContain(KNOCK);
  });
  it('S7 the Wiring > Diagnostics view is this component, safety screen first; the old flows are not imported', () => {
    const src = fs.readFileSync('components/generator-oracle/panels/WiringDiagramsPanel.tsx', 'utf8');
    expect(src).toMatch(/<InteractiveTroubleshootPanel surface="wiring-diagnostics"/);
    expect(src).not.toMatch(/WiringDiagnosticFlows['"]/);
    render(<InteractiveTroubleshootPanel surface="wiring-diagnostics" screenName="Wiring > Diagnostics" />);
    choose(/Low oil pressure/);
    expect(screen.getByTestId('walk-question').textContent).toMatch(/^Safety screen/);
  });
});

describe('S8 Repair Manuals', () => {
  it('safety precautions render first; no test-run / start-engine / rated-speed step; cited facts only, with page', () => {
    render(<RepairProceduresRestored brand="DeepSea" models={['DSE7320']} />);
    const root = screen.getByTestId('repair-procedures-restored');
    expect(order(screen.getByTestId('repair-safety-first'), screen.getByTestId('repair-oem-procedure'))).toBeTruthy();
    expect(root.textContent).not.toMatch(/test run|start engine|rated speed/i);
    expect(root.textContent).toMatch(/PDF p\. \d+/);
  });
  it('a controller with no published facts says so', () => {
    render(<RepairProceduresRestored brand="Other" models={['XYZ-1']} />);
    expect(screen.getByTestId('repair-procedures-restored').textContent).toMatch(/No published facts/);
  });
  it('Common Faults uses the cited lookup (STOP first)', () => {
    const src = fs.readFileSync('components/generator-oracle/panels/ControllerRepairManualsPanel.tsx', 'utf8');
    expect(src).toMatch(/<CitedFaultLookupPanel surface="repair-manuals-common-faults" \/>/);
    expect(src).not.toMatch(/ControllerRepairManualsWithdrawnSections['"]/);
  });
});

describe('S13 /generators visual checklist, S16 speech, module wiring, kill switch', () => {
  it('S13 /generators renders the guarded visual checklist when restored, the notice when off', () => {
    const src = fs.readFileSync('app/generators/GeneratorsPageClient.tsx', 'utf8');
    expect(src).toMatch(/restoredOn \? <DiagnosticAssistantPanel mode="visual" \/> : <OracleSafetyWithdrawnNotice surface="generators-visual-checklist" \/>/);
    expect(src).not.toMatch(/import\(['"]@\/components\/generator-oracle\/AIVisualDiagnostic['"]\)/);
  });
  it('S16 the speech Quick Guide carries no "check the oil pressure" instruction', () => {
    expect(fs.readFileSync('components/generator-oracle/SpeechController.tsx', 'utf8')).not.toMatch(/first check the oil pressure/i);
  });
  it('every withdrawn tab renders its restored panel when on and the notice when off', () => {
    const mod = fs.readFileSync('components/generator-oracle/GeneratorOracleModule.tsx', 'utf8');
    for (const re of [
      /restoredOn\s*\?\s*<DiagnosticAssistantPanel key=\{aiSubTab\}/,
      /faultsSubTab === 'lookup' && \(restoredOn \? <CitedFaultLookupPanel \/> : <OracleSafetyWithdrawnNotice surface="fault-code-lookup" \/>\)/,
      /faultsSubTab === 'analysis' && \(restoredOn \? <WorkedExamplePanel \/> : <OracleSafetyWithdrawnNotice surface="worked-example" \/>\)/,
      /faultsSubTab === 'troubleshoot' && \(restoredOn \? <InteractiveTroubleshootPanel \/> : <OracleSafetyWithdrawnNotice surface="interactive-troubleshoot" \/>\)/,
      /toolsSubTab === 'techinput' && \(restoredOn \? <DiagnosticAssistantPanel mode="techinput" \/> : <OracleSafetyWithdrawnNotice surface="tech-input" \/>\)/,
    ]) expect(mod).toMatch(re);
  });
  it('kill switch: with the server reporting off, each restored panel shows the withdrawal notice', async () => {
    process.env.ORACLE_RESTORED_SURFACES = 'off';
    render(<DiagnosticAssistantPanel mode="symptoms" />);
    expect(await screen.findByTestId('oracle-safety-withdrawn')).toBeTruthy();
    cleanup();
    for (const el of [<CitedFaultLookupPanel key="a" />, <WorkedExamplePanel key="b" />, <InteractiveTroubleshootPanel key="c" />]) {
      render(el);
      expect(await screen.findByTestId('oracle-safety-withdrawn')).toBeTruthy();
      cleanup();
    }
  });
  it('kill switch: a 503 from a route (switch flipped after load) shows the notice, never an error', async () => {
    resetRestoredSurfacesCache(true);
    render(<DiagnosticAssistantPanel mode="symptoms" />);
    process.env.ORACLE_RESTORED_SURFACES = 'off';
    fireEvent.change(screen.getByLabelText('Description'), { target: { value: 'cranks but will not start' } });
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));
    await waitFor(() => expect(screen.getByTestId('oracle-safety-withdrawn')).toBeTruthy());
  });
});
