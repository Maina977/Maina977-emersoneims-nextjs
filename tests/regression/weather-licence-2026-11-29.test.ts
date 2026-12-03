/**
 * Weather licence fix (FREE-DATA-SOURCES-2026-11-29.md §6 item 2): MET Norway
 * first; OpenWeather only as a keyed fallback that always carries its
 * obligatory credit; the unused OpenWeather call in building/climate is gone.
 * Network mocked.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { _clearMetCache } from '@/lib/data-sources/metNorway';

const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { 'content-type': 'application/json' } });
const MET = {
  properties: {
    meta: { updated_at: '2026-11-29T06:00:00Z' },
    timeseries: [
      { time: '2026-11-29T06:00:00Z', data: { instant: { details: { air_temperature: 22, cloud_area_fraction: 20, wind_speed: 3, wind_from_direction: 90, relative_humidity: 60, air_pressure_at_sea_level: 1015 } }, next_1_hours: { summary: { symbol_code: 'partlycloudy_day' }, details: { precipitation_amount: 0 } } } },
      { time: '2026-11-29T07:00:00Z', data: { instant: { details: { air_temperature: 24, cloud_area_fraction: 40, wind_speed: 4 } }, next_1_hours: { details: { precipitation_amount: 0.5 } } } },
    ],
  },
};
const OWM = { name: 'Nairobi', sys: { country: 'KE', sunrise: 1764385200, sunset: 1764429000 }, main: { temp: 21, feels_like: 21, humidity: 55, pressure: 1016 }, wind: { speed: 2, deg: 80 }, clouds: { all: 30 }, visibility: 10000, weather: [{ description: 'scattered clouds', icon: '03d' }] };
const months = Object.fromEntries(['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC', 'ANN'].map((m) => [m, 20]));
const NASA = { properties: { parameter: { T2M: months, T2M_MAX: months, T2M_MIN: months, RH2M: months, PRECTOTCORR: months, WS10M: months, WS10M_MAX: months, ALLSKY_SFC_SW_DWN: months, ALLSKY_SFC_UV_INDEX: months } } };

let n = 0;
const req = (url: string, body: unknown) => new NextRequest(url, { method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': `198.18.0.${++n}` }, body: JSON.stringify(body) });
const calls = (spy: ReturnType<typeof vi.fn>) => spy.mock.calls.map((c) => String(c[0]));

beforeEach(() => { _clearMetCache(); vi.spyOn(console, 'log').mockImplementation(() => {}); vi.spyOn(console, 'error').mockImplementation(() => {}); });
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks(); });

describe('/api/solar/weather', () => {
  it('MET Norway answers: used first, with its credit; OpenWeather never called even when a key is set', async () => {
    vi.stubEnv('OPENWEATHERMAP_API_KEY', 'TEST-KEY');
    const spy = vi.fn(async (u: string) => (String(u).includes('api.met.no') ? json(MET) : json(OWM)));
    vi.stubGlobal('fetch', spy);
    const { POST } = await import('@/app/api/solar/weather/route');
    const res = await POST(req('https://site.test/api/solar/weather', { latitude: -1.29, longitude: 36.82, type: 'forecast' }));
    expect(res.status).toBe(200);
    const j = await res.json();
    expect(j.data.current.temperature).toBe(22);
    expect(j.data.current.pressure).toBe(1015);
    expect(j.data.current.feelsLike).toBeNull(); // MET does not give it; not invented
    expect(j.data.source).toMatch(/Data from MET Norway/);
    expect(j.data.dataSources.line).toBe('Data sources: Data from MET Norway.');
    expect(j.data.forecast.length).toBeGreaterThan(0);
    expect(j.data.attribution).toBeUndefined();
    expect(calls(spy).some((u) => u.includes('openweathermap'))).toBe(false);
  });
  it('MET down + key set: OpenWeather fallback carries "Weather data provided by OpenWeather" with the link', async () => {
    vi.stubEnv('OPENWEATHERMAP_API_KEY', 'TEST-KEY');
    vi.stubGlobal('fetch', vi.fn(async (u: string) => (String(u).includes('api.met.no') ? new Response('', { status: 503 }) : json(OWM))));
    const { POST } = await import('@/app/api/solar/weather/route');
    const res = await POST(req('https://site.test/api/solar/weather', { latitude: -1.29, longitude: 36.82 }));
    expect(res.status).toBe(200);
    const j = await res.json();
    expect(j.data.current.temperature).toBe(21);
    expect(j.data.attribution).toEqual({ text: 'Weather data provided by OpenWeather', url: 'https://openweathermap.org/', attributionRequired: true });
    expect(j.data.dataSources.line).toBe('Data sources: Weather data provided by OpenWeather.');
  });
  it('MET down and no key: 503 with the reason, no invented weather', async () => {
    vi.stubEnv('OPENWEATHERMAP_API_KEY', '');
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 503 })));
    const { POST } = await import('@/app/api/solar/weather/route');
    const res = await POST(req('https://site.test/api/solar/weather', { latitude: -1.29, longitude: 36.82 }));
    expect(res.status).toBe(503);
    expect((await res.json()).error).toMatch(/Weather unavailable: MET Norway HTTP 503/);
  });
});

describe('/api/building/climate', () => {
  it('NASA POWER only (the unused OpenWeather call is gone), with the NASA credit line', async () => {
    vi.stubEnv('OPENWEATHERMAP_API_KEY', 'TEST-KEY');
    const spy = vi.fn(async (u: string) => (String(u).includes('power.larc.nasa.gov') ? json(NASA) : json(OWM)));
    vi.stubGlobal('fetch', spy);
    const { POST } = await import('@/app/api/building/climate/route');
    const res = await POST(req('https://site.test/api/building/climate', { latitude: -1.29, longitude: 36.82 }));
    expect(res.status).toBe(200);
    const j = await res.json();
    expect(j.data.dataSourcesCredit).toMatch(/^Data sources: Data from the NASA POWER Project/);
    expect(calls(spy).some((u) => u.includes('openweathermap'))).toBe(false);
  });
});
