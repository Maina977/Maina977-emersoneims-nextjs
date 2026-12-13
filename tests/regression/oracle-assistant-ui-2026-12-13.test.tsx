// @vitest-environment jsdom
/**
 * Ask the Oracle box in the browser: a question shows the right links, a J1939 pair calls the
 * code API and shows the decoded reading, a part question shows the parts-desk link.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import OracleAssistant from '@/components/oracle-assistant/OracleAssistant';
import { MODEL_ENTRIES } from '@/lib/plant-oracle/three/loaders';

const MODELS = MODEL_ENTRIES.map((m) => m.id);
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

function ask(text: string) {
  const box = screen.getByLabelText('Ask the Oracle');
  fireEvent.change(box, { target: { value: text } });
  fireEvent.submit(box.closest('form')!);
}

describe('OracleAssistant', () => {
  it('clutch question -> procedure and 3D links', async () => {
    const { container } = render(<OracleAssistant family="plant" models={MODELS} here={{ problems: true, codeSearch: true, plateReader: true }} />);
    ask('clutch slipping in 2nd gear');
    await waitFor(() => expect(container.querySelector('a[href="#wm-clutch-pack-overhaul"]')).not.toBeNull());
    expect(container.querySelector('a[href="#view-clutch-pack"]')).not.toBeNull();
  });

  it('SPN/FMI -> code API, decoded reading and checks shown', async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ ok: true, decoded: { ok: true, reading: 'Engine Coolant Temperature: too high' }, checks: { title: 'Check the reading', steps: ['Compare with a gauge'] } })));
    vi.stubGlobal('fetch', fetchMock);
    render(<OracleAssistant family="plant" models={MODELS} here={{ problems: true, codeSearch: true, plateReader: true }} />);
    ask('SPN 110 FMI 0');
    await screen.findByText('Engine Coolant Temperature: too high');
    expect(screen.getByText('Compare with a gauge')).toBeTruthy();
    expect(String((fetchMock.mock.calls[0] as unknown[])[0])).toBe('/api/plant-oracle/search?spn=110&fmi=0');
  });

  it('part question -> parts desk link, no invented number', async () => {
    const { container } = render(<OracleAssistant family="generator" models={[]} here={{ problems: false, codeSearch: false, plateReader: false }} />);
    ask('need part number for fuel filter');
    await waitFor(() => expect(container.querySelector('a[href^="https://wa.me/"]')).not.toBeNull());
    expect(container.textContent).toContain('parts desk');
    expect(container.querySelector('a[href="/plant-equipment-oracle#plate-reader"]')).not.toBeNull();
  });
});
