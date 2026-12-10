// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render } from '@testing-library/react';

vi.mock('next/navigation', () => ({ usePathname: () => '/services/generators' }));

async function mountWith(search: string) {
  vi.resetModules();
  sessionStorage.clear();
  delete (window as unknown as { __eimsLeadHook?: boolean }).__eimsLeadHook;
  window.history.replaceState({}, '', `/services/generators${search}`);
  const calls: { url: string; body: string }[] = [];
  window.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ url: String(input), body: String(init?.body ?? '') });
    return new Response('{}', { status: 200 });
  }) as unknown as typeof fetch;
  const { default: AnalyticsTracker } = await import('@/components/AnalyticsTracker');
  render(<AnalyticsTracker />);
  return calls;
}

describe('Google Ads click attribution on enquiries', () => {
  beforeEach(() => { vi.restoreAllMocks(); });

  it('tags the enquiry source when the visit came from an ad click (gclid)', async () => {
    const calls = await mountWith('?gclid=abc123');
    await window.fetch('/api/contact', { method: 'POST', body: JSON.stringify({ name: 'A', source: 'quote_form' }) });
    const sent = JSON.parse(calls.at(-1)!.body);
    expect(sent.source).toBe('quote_form + google_ads');
    expect(sent.name).toBe('A');
    expect(sessionStorage.getItem('eims-ad-click')).toBe('google_ads');
    expect(calls.at(-1)!.body).not.toContain('abc123'); // the click id itself is never stored or sent
  });

  it('leaves organic enquiries unchanged', async () => {
    const calls = await mountWith('');
    const body = JSON.stringify({ name: 'B', source: 'quote_form' });
    await window.fetch('/api/contact', { method: 'POST', body });
    expect(calls.at(-1)!.body).toBe(body);
  });

  it('does not touch other requests or non-JSON bodies', async () => {
    const calls = await mountWith('?gbraid=x');
    await window.fetch('/api/other', { method: 'POST', body: '{"source":"s"}' });
    expect(calls.at(-1)!.body).toBe('{"source":"s"}');
    await window.fetch('/api/contact', { method: 'POST', body: 'not json' });
    expect(calls.at(-1)!.body).toBe('not json');
  });
});
