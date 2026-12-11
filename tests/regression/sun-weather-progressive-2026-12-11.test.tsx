/**
 * 2026-12-11 gate finding: the Sun & Weather "Now" card showed bare dashes
 * until ALL five sources answered (Promise.all). NASA POWER is slow, so the
 * temperature was hidden even after the weather had arrived. Each source now
 * renders as it lands, and the card says "Loading…" until the weather answers.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';

vi.mock('recharts', () => {
  const Stub = ({ children }: { children?: unknown }) => <div>{children as never}</div>;
  return { LineChart: Stub, Line: Stub, BarChart: Stub, Bar: Stub, XAxis: Stub, YAxis: Stub, CartesianGrid: Stub, Tooltip: Stub, ResponsiveContainer: Stub, Legend: Stub };
});

import SunWeatherPage from '@/components/solar-modules/crc/src/pages/SunWeatherPage';

const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });

describe('Sun & Weather Now card', () => {
  afterEach(() => { vi.restoreAllMocks(); });

  it('shows Loading… first, then the temperature while NASA has still not answered', async () => {
    let releaseWeather: (r: Response) => void = () => {};
    vi.spyOn(globalThis, 'fetch').mockImplementation((input: RequestInfo | URL) => {
      const u = String(input);
      if (u.includes('/api/nasa/')) return new Promise<Response>(() => {}); // never answers
      if (u.includes('/api/weather/')) return new Promise<Response>((res) => { releaseWeather = res; });
      return Promise.resolve(json({ success: true, data: null }));
    });
    render(<SunWeatherPage />);
    expect(await screen.findByText('Loading…', { selector: '.value' })).toBeTruthy();
    releaseWeather(json({ success: true, data: { current: { temperature: 23.4, cloudCover: 40, windSpeed: 3, humidity: 60 }, source: 'MET Norway' } }));
    await waitFor(() => expect(screen.getByText('23.4°C')).toBeTruthy());
  });

  it('shows the weather error instead of a silent dash when the weather fails', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((input: RequestInfo | URL) => {
      const u = String(input);
      if (u.includes('/api/weather/')) return Promise.resolve(new Response(JSON.stringify({ success: false, error: 'upstream down' }), { status: 502, headers: { 'content-type': 'application/json' } }));
      if (u.includes('/api/nasa/')) return new Promise<Response>(() => {});
      return Promise.resolve(json({ success: true, data: null }));
    });
    render(<SunWeatherPage />);
    await waitFor(() => expect(screen.getByText(/weather: upstream down/)).toBeTruthy());
    expect(screen.queryByText('Loading…', { selector: '.value' })).toBeNull();
  });
});
