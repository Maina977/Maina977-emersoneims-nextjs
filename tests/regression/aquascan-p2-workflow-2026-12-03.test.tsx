// @vitest-environment jsdom
/**
 * AquaScan Pro Phase 2 (2026-12-03): the four-photo, alternative-location workflow in the real
 * component: property and coordinates confirmed, Location A and B each with their own photos,
 * observations and groundwater records, side-by-side comparison with investigation flags,
 * a pumping-test import, a completion record, the comparative report downloads and the
 * project file. Every photo, reading and record is SYNTHETIC; the record lookup is injected.
 * Nothing may be fetched: the coordinates and photos never leave the browser.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, within } from '@testing-library/react';
import { SitePhotoWorkflow } from '@/external/borehole-ai-engine/src/SitePhotoWorkflow';
import type { Decoder } from '@/external/borehole-ai-engine/src/sitePhotoBrowser';
import type { RgbaImage } from '@/external/borehole-ai-engine/src/sitePhotoChecks';
import type { RegionalGuidance, RegionalRange } from '@/external/borehole-ai-engine/src/regionalGuidance';
import { CONTAMINATION_HAZARD, GROUNDWATER_DISCLAIMER } from '@/external/borehole-ai-engine/src/siteConstraints';
import { NOT_A_WATER_RANKING } from '@/external/borehole-ai-engine/src/locationEvidence';
import { DATA_LOSS_WARNING } from '@/external/borehole-ai-engine/src/projectFile';
import { sharpImage, jpegWithExif, pngDataUrl } from './aquascan-site-photo-fixtures';

afterEach(cleanup);
vi.setConfig({ testTimeout: 90000 });
const NOW = new Date('2026-12-03T10:00:00Z');
const A = { lat: -1.2921, lon: 36.8219 }, B = { lat: -1.2913, lon: 36.8226 };

const range = (q: RegionalRange['quantity'], label: string, unit: 'm' | 'm³/h', v: [number, number, number] | null, n: number, radius: number | null): RegionalRange => ({ quantity: q, label, unit, status: v ? 'Regional estimate' : 'Unknown', n, radiusKm: radius, p25: v?.[0] ?? null, median: v?.[1] ?? null, p75: v?.[2] ?? null, min: v?.[0] ?? null, max: v?.[2] ?? null, nWithinMaxRadius: n, sources: ['TEST records'], recordDates: 'not stated', method: 'TEST', excluded: [], limitations: [] });
/** Synthetic lookup: strong records at A's coordinates, too few at B's. */
const lookups: [number, number][] = [];
const guidance = async (lat: number, lon: number): Promise<RegionalGuidance> => {
  lookups.push([lat, lon]);
  const strong = Math.abs(lat - A.lat) < 1e-9;
  return {
    version: 'TEST', lat, lon,
    depthToWater: range('depthToWater', 'Depth to water (rest water level)', 'm', strong ? [20, 30, 45] : null, strong ? 14 : 3, strong ? 10 : null),
    drillingDepth: range('drillingDepth', 'Drilling depth (drilled depth of completed boreholes)', 'm', strong ? [80, 110, 150] : null, strong ? 40 : 2, strong ? 10 : null),
    productiveFormation: range('productiveFormation', 'Depth to productive formation (first water strike)', 'm', null, 4, null),
    yield: range('yield', 'Yield (recorded borehole yields)', 'm³/h', strong ? [2, 4, 7] : null, strong ? 25 : 1, strong ? 25 : null),
    outcomes: strong ? { radiusKm: 25, n: 25, successOrModerate: 20, failed: 5, notRecorded: 0 } : null, bgs: null,
    availability: strong ? { status: 'Regional estimate', statement: 'Boreholes have been drilled and recorded within 25 km of this site (TEST).', nextInvestigation: 'Survey (TEST).' } : { status: 'Unknown', statement: 'Groundwater availability undetermined: too few records (TEST).', nextInvestigation: 'Survey (TEST).' },
    unavailableSources: [],
  };
};

const pixels: Record<string, RgbaImage> = {};
const decoder: Decoder = async (f) => ({ width: 4000, height: 3000, pixels: pixels[f.name], dataUrl: pngDataUrl() });
const file = (name: string, seed: number, at: { lat: number; lon: number }) => { pixels[name] = sharpImage(1200, 900, seed); return new File([jpegWithExif({ lat: at.lat, lon: at.lon, date: '2026:11:30 09:00:00' }) as BlobPart], name, { type: 'image/jpeg' }); };
const choose = (label: RegExp, value: string) => fireEvent.change(screen.getAllByLabelText(label)[0], { target: { value } });
const type = (label: RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const blobText = (b: Blob) => new Promise<string>((res) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.readAsText(b); });

function answerAll(loc: string, over: Record<string, string> = {}) {
  const v = { 'Overhead power lines': 'none', 'Buildings or structures': 'none', 'Ground slope': 'flat', 'Signs of flooding': 'none', 'Access route': 'truck-to-spot', 'Existing boreholes': 'none', ...over };
  for (const [q, x] of Object.entries(v)) choose(new RegExp(`^${loc} ${q}(?! photo)`), x);
}

describe('Phase 2 workflow in the component', () => {
  it('property → A and B with their own photos and records → comparison and flags → pump test → completion record → reports → project file; nothing fetched', async () => {
    const fetchSpy = vi.fn(async () => new Response('{}'));
    const origFetch = globalThis.fetch;
    globalThis.fetch = fetchSpy as unknown as typeof fetch;
    const blobs: Blob[] = [];
    const origCreate = URL.createObjectURL, origRevoke = URL.revokeObjectURL;
    URL.createObjectURL = vi.fn((b: Blob) => { blobs.push(b); return `blob:test-${blobs.length}`; }) as unknown as typeof URL.createObjectURL;
    URL.revokeObjectURL = vi.fn();
    const mem: Record<string, string> = {};
    try {
      render(<SitePhotoWorkflow decode={decoder} storage={{ getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } }} now={() => NOW} guidance={guidance} projectStore={null} />);
      expect(screen.getByRole('note').textContent).toBe(GROUNDWATER_DISCLAIMER);
      expect(screen.getByTestId('data-loss-warning').textContent).toContain(DATA_LOSS_WARNING);

      // 1. Property and coordinates confirmed (offline Kenya land and water check).
      type(/^Property name/, 'TEST shamba, Kiambu (synthetic)');
      type(/^County/, 'Kiambu');
      type(/^Property latitude/, String(A.lat));
      type(/^Property longitude/, String(A.lon));
      fireEvent.click(screen.getByText('Confirm property and coordinates'));
      await waitFor(() => expect(screen.getByTestId('property-confirmation').textContent).toMatch(/^Confirmed by you: TEST shamba, Kiambu \(synthetic\), Kiambu County, -1\.29210, 36\.82190/));

      // 2. Location A: own coordinates, 3 photos, a livestock pen (hazard explained), records.
      type(/^Location A latitude/, String(A.lat));
      type(/^Location A longitude/, String(A.lon));
      fireEvent.change(screen.getByLabelText(/^Location A photos/), { target: { files: [file('a1.jpg', 1, A), file('a2.jpg', 2, A), file('a3.jpg', 3, A)] } });
      await waitFor(() => expect(screen.getByLabelText(/^Location A photos \(3 of 4\)/)).toBeTruthy());
      answerAll('Location A');
      fireEvent.click(screen.getByLabelText(/^Location A: Livestock pen or kraal/));
      type(/^Location A Livestock pen or kraal distance/, '15');
      fireEvent.click(screen.getByText('Assess Location A'));
      const aBox = screen.getByTestId('Location A-assessment');
      expect(aBox.textContent).toMatch(/OBSERVABLE CONSTRAINTS FOUND/);
      expect(aBox.textContent).toContain(CONTAMINATION_HAZARD['livestock-pen']);
      fireEvent.click(screen.getByText('Check groundwater records for Location A'));
      await waitFor(() => expect(screen.getByTestId('Location A-evidence').textContent).toMatch(/\[Regional estimate\]/));
      expect(screen.getByTestId('Location A-evidence').textContent).toMatch(/80-150 m \(median 110 m; 40 records within 10 km\)/);

      // 3. Location B: its own coordinates, 2 photos, no hazard, weak records.
      fireEvent.click(within(aBox).getByText('Add another location'));
      type(/^Location B latitude/, String(B.lat));
      type(/^Location B longitude/, String(B.lon));
      fireEvent.change(screen.getByLabelText(/^Location B photos/), { target: { files: [file('b1.jpg', 6, B), file('b2.jpg', 7, B)] } });
      await waitFor(() => expect(screen.getByLabelText(/^Location B photos \(2 of 4\)/)).toBeTruthy());
      answerAll('Location B', { 'Ground slope': 'gentle' });
      fireEvent.click(screen.getByLabelText(/^Location B: none seen/));
      fireEvent.click(screen.getByText('Assess Location B'));
      expect(screen.getByTestId('Location B-assessment').textContent).toMatch(/NO BLOCKING CONSTRAINT OBSERVED/);
      fireEvent.click(screen.getByText('Check groundwater records for Location B'));
      await waitFor(() => expect(screen.getByTestId('Location B-evidence').textContent).toMatch(/Groundwater availability undetermined/));
      expect(lookups).toEqual([[A.lat, A.lon], [B.lat, B.lon]]);
      // No cross-contamination: B shows none of A's records, photos or hazard; A unchanged.
      expect(screen.getByTestId('Location B-evidence').textContent).not.toMatch(/80-150 m/);
      expect(screen.getByTestId('Location A-evidence').textContent).toMatch(/80-150 m/);
      expect(screen.getByTestId('Location B-assessment').textContent).not.toMatch(/Livestock/);
      expect(screen.queryByAltText('Location B, photo 3')).toBeNull();

      // 4. Side-by-side comparison and flags; never a water ranking.
      const cmp = screen.getByTestId('project-comparison').textContent ?? '';
      expect(cmp).toContain(NOT_A_WATER_RANKING);
      expect(screen.getByTestId('Location A-compare-row').textContent).toMatch(/INVESTIGATE BEFORE CHOOSING\. Livestock pen or kraal nearby/);
      expect(screen.getByTestId('Location B-compare-row').textContent).toMatch(/INVESTIGATE BEFORE CHOOSING\. Groundwater availability undetermined/);
      expect(cmp).toMatch(/Location A and Location B are \d+ m apart, well inside the 25 km record search/);
      expect(screen.getByTestId('site-photo-comparison').textContent).toMatch(/Location B is a better candidate for a field hydrogeological survey based on observable access and hazards/);
      const page = document.body.textContent ?? '';
      for (const bad of [/\bhas water\b/i, /\bbetter for water\b/i, /\bsuitable for (water|drilling)\b/i, /\b\d{1,3}\s*%\s*(chance|probability)/i]) expect(page).not.toMatch(bad);

      // 5. Pumping test: import a short test → flagged insufficient for permit purposes.
      fireEvent.click(screen.getByText('Pumping tests (0)'));
      fireEvent.click(screen.getByText('Add a pumping test'));
      type(/^Test 1 borehole name/, 'BH-A1 (synthetic)');
      type(/^Test 1 static water level/, '18');
      const csv = ['phase,time_min,drawdown_m,rate_m3h', ...[1, 2, 4, 8, 15, 30, 60, 120, 240, 360].map((t) => `constant,${t},${(0.8 + 0.9 * Math.log10(t)).toFixed(3)},6`), 'stop,360,,', ...[1, 5, 15, 30, 60, 120].map((t) => `recovery,${t},${(0.9 * Math.log10((360 + t) / t)).toFixed(3)},`)].join('\n');
      type(/^Test 1 readings \(CSV/, csv);
      fireEvent.click(screen.getByText('Import readings for test 1'));
      await waitFor(() => expect(screen.getByTestId('pump-test-0-interpretation').textContent).toMatch(/INSUFFICIENT FOR PERMIT PURPOSES: pumping lasted 6 h/));
      const interp = screen.getByTestId('pump-test-0-interpretation').textContent ?? '';
      expect(interp).toMatch(/Sustainable yieldNot determined\[Unknown\]/);
      expect(interp).toMatch(/Recovery[\d.]+ % after 2 h\[Measured\]/);
      expect(interp.match(/Sustainable yield/g)).toHaveLength(2); // the row label and its explanation, once

      // 6. Completion record (output C): Measured, document not verified.
      fireEvent.click(screen.getByText('Completion records (0)'));
      fireEvent.click(screen.getByText('Add a completion record'));
      type(/^Record 1 import \(JSON or CSV\)/, 'field,value\nboreholeName,BH-A1 (synthetic)\nformReference,WRA-008A-TEST-1\ntotalDepth_m,84\nwaterStrikes_m,42;61\nrestWaterLevel_m,18.5\ndocumentVerified,true');
      fireEvent.click(screen.getByText('Import record 1'));
      await waitFor(() => expect(screen.getByTestId('completion-record-0-rows').textContent).toMatch(/C\. Actual drilled depth84 m\[Measured, document not verified\]/));

      // 7. Reports: comparative CSV and PDF, pumping-test JSON.
      fireEvent.click(screen.getByText('Comparative report (CSV)'));
      await waitFor(() => expect(blobs.length).toBe(1));
      const csvOut = await blobText(blobs[0]);
      for (const k of ['Location A', 'Location B', 'INVESTIGATE BEFORE CHOOSING', 'INSUFFICIENT FOR PERMIT PURPOSES', 'Measured, document not verified', 'B. Professional drilling target: Not yet supplied', 'No location is ranked by groundwater']) expect(csvOut).toContain(k);
      fireEvent.click(screen.getByText('Comparative report (PDF)'));
      await waitFor(() => expect(blobs.length).toBe(2));
      expect((await blobText(blobs[1])).slice(0, 5)).toBe('%PDF-');
      fireEvent.click(screen.getByText('Pumping-test report (JSON)'));
      await waitFor(() => expect(blobs.length).toBe(3));
      expect(JSON.parse(await blobText(blobs[2])).title).toMatch(/pumping-test interpretation/);

      // 8. Project file: download, then import it back (replaces, with undo).
      fireEvent.click(screen.getByText('Download project file'));
      await waitFor(() => expect(blobs.length).toBe(4));
      const proj = await blobText(blobs[3]);
      expect(JSON.parse(proj).property.locations).toHaveLength(2);
      fireEvent.change(screen.getByLabelText(/^Import project file/), { target: { files: [new File([proj], 'project.json', { type: 'application/json' })] } });
      await waitFor(() => expect(screen.getByTestId('project-file').textContent).toMatch(/Project imported from project\.json/));
      expect(screen.getByText('Undo import')).toBeTruthy();
      // Records are checked again after import (not taken from the file).
      expect(screen.queryByTestId('Location A-evidence')).toBeNull();
      expect(mem['aquascan.sitePhotos.v1']).toBeTruthy();

      // Nothing was uploaded: the only requests are the engine's own shipped record files
      // (same-origin GETs started when the engine loads, localData.ts), with no body and no
      // coordinates; no photo, coordinate or document left the browser.
      for (const c of fetchSpy.mock.calls as unknown[][]) {
        expect(String(c[0])).toMatch(/^\/data\/[\w-]+\.json$/);
        const init = (c[1] ?? {}) as RequestInit;
        expect(init.body).toBeUndefined();
        expect((init.method ?? 'GET').toUpperCase()).toBe('GET');
      }
    } finally {
      globalThis.fetch = origFetch;
      URL.createObjectURL = origCreate; URL.revokeObjectURL = origRevoke;
    }
  });

  it('IndexedDB-style store: loads the saved project and saves changes there', async () => {
    let saved: string | null = JSON.stringify({ name: 'TEST saved (synthetic)', county: 'Nakuru', gps: null, locations: [], updatedAt: NOW.toISOString() });
    const store = { kind: 'test', get: vi.fn(async () => saved), set: vi.fn(async (v: string) => { saved = v; }) };
    render(<SitePhotoWorkflow decode={decoder} storage={null} now={() => NOW} guidance={guidance} projectStore={store} />);
    await waitFor(() => expect((screen.getByLabelText(/^Property name/) as HTMLInputElement).value).toBe('TEST saved (synthetic)'));
    type(/^County/, 'Nakuru West');
    await waitFor(() => expect(JSON.parse(saved as string).county).toBe('Nakuru West'));
  });
});
