/**
 * /hub/verifier and /hub/installation: "How this tool works" notes (2026-12-16 thin-page upgrade). Each worked figure
 * in the notes is recomputed here with the tool's own functions, so the text cannot drift from what the tool does.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { renderToStaticMarkup } from 'react-dom/server';
import HubMethodNotes from '@/components/hub/HubMethodNotes';
import { sizeDcBatteryCable, CUTOFF_V, AMPACITY_A } from '@/lib/hub/dcCable';
import { ASSUMED_DOD, continuousW } from '@/lib/hub/verifier';
import { PERFORMANCE_RATIO, DISCHARGE_PATH_EFFICIENCY } from '@/lib/solar/sizing';

describe('hub notes: verifier and installation', () => {
  it('installation worked example equals the cable calculator', () => {
    const one = sizeDcBatteryCable({ inverterKw: 5, inverters: 1, batteryV: CUTOFF_V.lfp.v48, efficiency: 0.9, oneWayM: 2, maxDropPct: 1, ambientC: 30 });
    expect(one.designA.toFixed(1)).toBe('126.3');
    expect(one.deviceA).toBe(160);
    expect(one.mm2).toBe(50);
    expect(one.izA).toBe(168);
    expect(one.dropPct).toBe(0.65);
    const three = sizeDcBatteryCable({ inverterKw: 5, inverters: 3, batteryV: 44, efficiency: 0.9, oneWayM: 2, maxDropPct: 1, ambientC: 30 });
    expect(three.cg).toBe(0.7);
    expect(three.mm2).toBe(95);
    expect(Object.fromEntries(AMPACITY_A)[70] * 0.7).toBeLessThan(160);
    const h = renderToStaticMarkup(<HubMethodNotes tool="installation" />);
    for (const t of ['126.3 A', '160 A', '50 mm² carries 168 A', '0.65 %', 'each then needs 95 mm²', '44 V', '42 V']) expect(h).toContain(t);
  });

  it('verifier notes state the code’s own assumptions and example', () => {
    expect(ASSUMED_DOD).toEqual({ lfp: 0.9, nmc: 0.85, agm: 0.5, gel: 0.5, flooded: 0.4 });
    expect(PERFORMANCE_RATIO).toBe(0.78);
    expect(DISCHARGE_PATH_EFFICIENCY).toBe(0.9);
    expect(continuousW([{ id: 'a', category: 'inverter', description: '', qty: 1, rating: 5, ratingUnit: 'kVA' } as never], 'inverter', 0.8)).toBe(4000);
    expect((10 / (5 * PERFORMANCE_RATIO)).toFixed(2)).toBe('2.56');
    expect((5 / (ASSUMED_DOD.lfp * DISCHARGE_PATH_EFFICIENCY)).toFixed(1)).toBe('6.2');
    const h = renderToStaticMarkup(<HubMethodNotes tool="verifier" />);
    for (const t of ['4.0 kW continuous', 'LiFePO₄ 90 %', 'flooded 40 %', '2.56 kWp', '6.2 kWh', '× 0.78']) expect(h).toContain(t);
  });

  it('both pages render the notes', () => {
    expect(readFileSync('app/hub/verifier/page.tsx', 'utf8')).toContain('<HubMethodNotes tool="verifier" />');
    expect(readFileSync('app/hub/installation/page.tsx', 'utf8')).toContain('<HubMethodNotes tool="installation" />');
  });
});
