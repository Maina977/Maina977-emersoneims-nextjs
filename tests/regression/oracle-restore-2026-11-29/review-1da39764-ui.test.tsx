/** Re-review of 1da39764 on the screens: checklist first on non-STOP answers; general questions not latched (SF-2). */
// Generous per-test timeout: the first route import is slow when the suite runs with --maxWorkers=2.
import { vi as __vi } from 'vitest';
__vi.setConfig({ testTimeout: 60_000 });
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react';
import DiagnosticAssistantPanel from '@/components/generator-oracle/restored/DiagnosticAssistantPanel';
import RepairProceduresRestored from '@/components/generator-oracle/restored/RepairProceduresRestored';
import { resetRestoredSurfacesCache } from '@/components/generator-oracle/restored/useRestoredSurfaces';
import { openLatchedStops } from '@/lib/generator-oracle/diagnostics/stopLatch';
import { STOP_CHECKLIST_TITLE } from '@/lib/generator-oracle/safety/stopTriggers';

beforeEach(() => {
  localStorage.clear();
  resetRestoredSurfacesCache(null);
  delete process.env.ORACLE_RESTORED_SURFACES;
  vi.stubGlobal('fetch', async (input: string, init?: RequestInit) => {
    const u = new URL(input, 'http://localhost');
    const mod: any = u.pathname.endsWith('restored-status') ? await import('@/app/api/generator-oracle/restored-status/route') : await import('@/app/api/generator-oracle/expert-chat/route');
    return mod[(init?.method ?? 'GET') as string](new Request(u.toString(), init));
  });
});
afterEach(() => cleanup());

async function ask(text: string) {
  fireEvent.change(screen.getByLabelText('Description'), { target: { value: text } });
  fireEvent.click(screen.getByRole('button', { name: 'Check' }));
  return screen.findByTestId('oracle-answer', {}, { timeout: 20_000 });
}

describe('screens', () => {
  it('a non-STOP answer opens with the STOP checklist (before the family and the checks)', async () => {
    render(<DiagnosticAssistantPanel mode="symptoms" />);
    const ans = await ask('cranks but will not start');
    const list = within(ans).getByTestId('oracle-stop-checklist');
    expect(list.textContent).toContain(STOP_CHECKLIST_TITLE);
    const checks = within(ans).getByTestId('oracle-checks');
    expect(list.compareDocumentPosition(checks) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
  it('SF-2: a general question is explained with the checklist and nothing is latched; a report is latched', async () => {
    render(<DiagnosticAssistantPanel mode="symptoms" />);
    const ans = await ask('what does knocking mean in a diesel?');
    expect(ans.getAttribute('data-stop')).toBe('no');
    expect(within(ans).getByTestId('oracle-explain').textContent).toMatch(/it is a STOP/);
    expect(openLatchedStops()).toEqual([]);
    cleanup();
    render(<DiagnosticAssistantPanel mode="symptoms" />);
    const rep = await ask('my engine is knocking');
    expect(rep.getAttribute('data-stop')).toBe('yes');
    expect(openLatchedStops().length).toBeGreaterThan(0);
  });
  it('Repair Procedures opens with the STOP checklist', () => {
    render(<RepairProceduresRestored brand="DeepSea" models={['DSE7320']} />);
    const root = screen.getByTestId('repair-procedures-restored');
    expect(root.firstElementChild?.getAttribute('data-testid')).toBe('oracle-stop-checklist');
  });
});
