/**
 * Automatic diesel fuel transfer sheet on /solutions/diesel-automation (owner 2026-12-18). Every printed number is
 * recomputed here by hand from the stated inputs; the drawings are animated, labelled, and name no outside makes.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import * as F from '@/lib/reference/fuelTransferCalcs';
import FuelTransferSheet from '@/components/reference/FuelTransferSheet';

const html = renderToStaticMarkup(createElement(FuelTransferSheet));
const text = html.replace(/<style>[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ');

describe('fuel transfer calculations, hand-checked', () => {
  const x = F.fuelTransferExample();
  it('1,250 kVA at pf 0.8 = 1,000 kW; full-load fuel 0.273 x 1000 + 0.033 x 1000 = 306 L/h = 5.1 L/min', () => {
    expect(x.lph).toBeCloseTo(306, 9);
    expect(x.lpm).toBeCloseTo(5.1, 9);
  });
  it('setpoints: 35 % = 350 L, 80 % = 800 L, 90 % = 900 L, 20 % = 200 L; reserve 90/20/10 % = 9,000/2,000/1,000 L', () => {
    expect([x.startL, x.stopL, x.hhL, x.critL]).toEqual([350, 800, 900, 200]);
    expect([x.reserveTopL, x.reserveOrderL, x.reserveDryL]).toEqual([9000, 2000, 1000]);
  });
  it('refill 450 L at 40 - 5.1 = 34.9 L/min net = 12.894 min; meter records 40 x 12.894 = 515.76 L (450 + 65.76 burned)', () => {
    expect(x.batch).toBe(450);
    expect(x.netLpm).toBeCloseTo(34.9, 9);
    expect(x.fill).toBeCloseTo(450 / 34.9, 9);
    expect(x.fill).toBeCloseTo(12.8940, 3);
    expect(x.transferredL).toBeCloseTo(515.759, 2);
    expect(x.burnedDuringL).toBeCloseTo(65.759, 2);
    expect(x.transferredL - x.burnedDuringL).toBeCloseTo(450, 9);
    expect(x.pulses).toBeCloseTo(51575.9, 0);
    expect(F.refillMinutes(350, 800, 5, 5.1)).toBeNull(); // a pump slower than the engine never fills the tank
  });
  it('pump power: 840 x 9.81 x (40/60000) x 15 = 82.40 W hydraulic; / 0.4 = 206.0 W shaft', () => {
    expect(x.power.hydraulicW).toBeCloseTo(82.404, 3);
    expect(x.power.shaftW).toBeCloseTo(206.01, 2);
  });
  it('DN32 medium steel tube bore 36.0 mm: v = 0.000667 / (pi x 0.018^2) = 0.655 m/s', () => {
    expect(x.velocity).toBeCloseTo(0.65496, 4);
  });
  it('autonomy: 9,000 - 1,000 = 8,000 L = 17.8 transfers = 26.1 h at 306 L/h; base tank 800 -> 200 L = 1.96 h; bund 11,000 L', () => {
    expect(x.usableReserve).toBe(8000);
    expect(x.batchesPerReserve).toBeCloseTo(17.778, 3);
    expect(x.reserveHours).toBeCloseTo(26.144, 3);
    expect(x.baseHours).toBeCloseTo(1.9608, 4);
    expect(x.bundL).toBeCloseTo(11000, 9);
  });
  it('4-20 mA: 35 % = 9.6 mA, 80 % = 16.8 mA, 90 % = 18.4 mA, 20 % = 7.2 mA; 3.5 mA and 21.5 mA are failures', () => {
    expect(F.maFromPct(35)).toBeCloseTo(9.6, 9);
    expect(F.maFromPct(80)).toBeCloseTo(16.8, 9);
    expect(F.maFromPct(90)).toBeCloseTo(18.4, 9);
    expect(F.maFromPct(20)).toBeCloseTo(7.2, 9);
    expect(F.pctFromMa(9.6)).toBeCloseTo(35, 9);
    expect(F.pctFromMa(12)).toBeCloseTo(50, 9);
    expect(F.pctFromMa(3.5)).toBeNull();
    expect(F.pctFromMa(21.5)).toBeNull();
    expect(F.pctFromMa(Number.NaN)).toBeNull();
  });
});

describe('the sheet as served', () => {
  it('six animated drawings, each with a title and a written caption', () => {
    for (const id of ['eq-ft-system', 'eq-ft-standby', 'eq-ft-protect', 'eq-ft-leak', 'eq-ft-meter', 'eq-ft-panel']) {
      expect(html.split(`id="${id}"`).length - 1, id).toBe(1);
      expect(html).toContain(`id="${id}-t"`);
    }
    expect((html.match(/<figcaption/g) || []).length).toBe(6);
    expect(html).toContain('eqa-q1'); expect(html).toContain('ft-b'); expect(html).toContain('ft-cw');
    expect(html).toContain('prefers-reduced-motion');
  });
  it('prints the hand-checked figures', () => {
    for (const s of ['306 L/h', '5.1 L/min', '450 ÷ 34.9', '12.9 min', '516 L', '66 L the engine burned', '82 W', '206 W', '0.65 m/s',
      '8,000 L', '26.1 h', '2.0 h', '11,000 L', '51,576 pulses', '515.8 L', '9.6 mA', '16.8 mA', '18.4 mA', '7.2 mA', '3.6 mA', '21 mA',
      '350 L', '800 L', '900', '9,000', '2,000', '1,000 L']) expect(text, s).toContain(s);
  });
  it('covers every function the owner listed', () => {
    for (const s of ['standby pump', 'litres in both tanks', 'records every litre', 'leak', 'overfill', 'running the pumps dry', 'alarm',
      'MAN', 'AUTO', 'touchscreen', 'generator controller', 'building management system', 'fail-closed', 'high-high']) expect(text.toLowerCase(), s).toContain(s.toLowerCase());
  });
  it('the common-fault rule: a leak, blockage or overfill stops both pumps, never a changeover', () => {
    expect(text).toMatch(/common to both pumps, so it stops the whole transfer/);
    expect(text).toMatch(/A leak is never a pump fault/);
  });
  it('names no outside makes or sources', () => {
    for (const s of ['Siemens', 'Schneider', 'ABB', 'Omron', 'WIKA', 'Endress', 'PIUSI', 'Caterpillar', 'Cummins', 'SIMATIC', 'cat.com']) expect(text, s).not.toContain(s);
  });
  it('is on /solutions/diesel-automation through the drawing section', () => {
    const src = readFileSync('app/solutions/diesel-automation/layout.tsx', 'utf8');
    expect(src).toContain("sheets={['ats', 'daytank', 'fueltransfer']}");
    expect(readFileSync('components/reference/SheetSection.tsx', 'utf8')).toContain('fueltransfer: FuelTransferSheet');
  });
});
