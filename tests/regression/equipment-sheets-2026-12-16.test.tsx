/**
 * Equipment drawing sheets (owner 2026-12-16: "the kind of illustrations that we want" - labelled equipment drawings
 * with elevations, exploded views, formulas, worked examples and key points). Every number printed on a sheet is
 * recomputed here by hand, and every sheet renders its drawings with a title and caption.
 */
import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import * as C from '@/lib/reference/equipmentCalcs';
import { fuelLph } from '@/lib/blog/workedExamples';
import CombinerBoxSheet from '@/components/reference/CombinerBoxSheet';
import AtsPanelSheet from '@/components/reference/AtsPanelSheet';
import BatteryBankSheet from '@/components/reference/BatteryBankSheet';
import SpdSheet from '@/components/reference/SpdSheet';
import BilSheet from '@/components/reference/BilSheet';
import FuelDayTankSheet from '@/components/reference/FuelDayTankSheet';
import PvPlantSheet from '@/components/reference/PvPlantSheet';
import CanopySheet from '@/components/reference/CanopySheet';
import SheetSection from '@/components/reference/SheetSection';
import InverterSheet, { inverterLossW } from '@/components/reference/InverterSheet';
import FaultCodeReference from '@/components/solar/FaultCodeReference';
import LabelCheckSheet, { fillFactor, leadAcidKgRange } from '@/components/reference/LabelCheckSheet';
import PageVisuals from '@/components/repair-centre/reference/PageVisuals';

const html = (c: () => JSX.Element) => renderToStaticMarkup(createElement(c));
const text = (h: string) => h.replace(/<[^>]+>/g, ' ').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

describe('equipment calculations, hand-checked', () => {
  it('string fuses: 3 strings of Isc 13.9 A, module max fuse 25 A', () => {
    expect(C.stringFusesNeeded(2, 13.9, 25)).toBe(false); // 13.9 A reverse current
    expect(C.stringFusesNeeded(3, 13.9, 25)).toBe(true); // 27.8 A > 25 A
    const w = C.stringFuseWindow(13.9, 25);
    expect(w.min).toBeCloseTo(20.85, 2);
    expect(w.max).toBe(25); // min(33.36, 25)
    expect(w.pick).toBe(25);
    expect(C.coldStringVoc(14, 49.6, -0.0026, 5)).toBeCloseTo(14 * 49.6 * 1.052, 1); // 730.5 V
  });
  it('ATS: 100 kVA at 400 V is 144.3 A, frame 160 A', () => {
    expect(C.gensetAmps(100)).toBeCloseTo(100000 / (1.7320508 * 400), 2);
    expect(C.gensetAmps(100)).toBeCloseTo(144.34, 2);
    expect(C.nextRating(144.34, C.ATS_FRAMES_A)).toBe(160);
  });
  it('battery: 1500 W x 4 h at 48 V, eta 0.9, DoD 0.5 is 277.8 Ah; 34.7 A; 0.116 C on 300 Ah', () => {
    expect(C.batteryBankAh(1500, 4, 48, 0.9, 0.5)).toBeCloseTo(6000 / 21.6, 3);
    expect(C.batteryBankAh(1500, 4, 48, 0.9, 0.5)).toBeCloseTo(277.78, 2);
    expect(C.batteryDischargeAmps(1500, 48, 0.9)).toBeCloseTo(34.72, 2);
    expect(C.cRate(34.722, 300)).toBeCloseTo(0.1157, 4);
  });
  it('SPD: Up 1.5 kV with 0.5 m leads gives 2.0 kV (below 2.5), 1.5 m gives 3.0 kV (above)', () => {
    expect(C.effectiveUpKV(1.5, 0.5)).toBe(2);
    expect(C.effectiveUpKV(1.5, 1.5)).toBe(3);
    expect(C.IMPULSE_WITHSTAND_KV).toEqual({ IV: 6, III: 4, II: 2.5, I: 1.5 });
  });
  it('lightning impulse curve is 1.2/50 µs with crest 1.0', () => {
    let pk = 0, t30 = 0, t90 = 0, tHalf = 0;
    for (let t = 0.001; t < 200; t += 0.001) {
      const v = C.impulse(t);
      if (v > pk) pk = v;
      if (!t30 && v >= 0.3) t30 = t;
      if (!t90 && v >= 0.9) t90 = t;
      if (t > 2 && !tHalf && v <= 0.5) tHalf = t;
    }
    const T1 = 1.67 * (t90 - t30);
    const O1 = t30 - 0.3 * T1;
    expect(pk).toBeCloseTo(1, 4);
    expect(T1).toBeGreaterThan(1.2 * 0.7); // IEC 60060-1 tolerance ±30 %
    expect(T1).toBeCloseTo(1.2, 1);
    expect(tHalf - O1).toBeCloseTo(50, 0);
  });
  it('BIL: 170 / 108 = 1.57, above IEEE C62.22 1.20', () => {
    expect(C.protectiveRatio(170, 108)).toBeCloseTo(1.574, 3);
    expect(C.IEC60071_LEVELS.map((l) => [l.um, l.pfw, ...l.liwl])).toEqual([[12, 28, 60, 75], [24, 50, 95, 125], [36, 70, 145, 170]]);
  });
  it('day tank: 500 kVA at 75 % uses 95.1 L/h; 8 h needs 761 L; 1000 L tank; 1100 L bund', () => {
    expect(fuelLph(300, 400)).toBeCloseTo(0.273 * 300 + 0.033 * 400, 6);
    expect(fuelLph(300, 400)).toBeCloseTo(95.1, 6);
    expect(C.nextRating(95.1 * 8, C.DAY_TANK_SIZES_L)).toBe(1000);
    expect(C.bundLitres(1000)).toBeCloseTo(1100, 6);
  });
  it('PV plant: 100 kW x 1.25 = 125 kWp = 228 x 550 W (125.4 kWp); 50 kW at 400 V is 72.2 A', () => {
    expect(Math.ceil(125000 / 550)).toBe(228);
    expect((228 * 550) / 1000).toBeCloseTo(125.4, 6);
    expect(C.threePhaseAmps(50000, 400, 1)).toBeCloseTo(72.17, 2);
  });
});

describe('sheets print the hand-checked numbers', () => {
  it('combiner box', () => {
    const t = text(html(CombinerBoxSheet));
    for (const s of ['27.8 A', '20.85 A', '33.36 A', '25 A gPV', '730.5 V', 'needed']) expect(t).toContain(s);
    expect(t).toContain('IEC 62548');
  });
  it('ATS', () => {
    const t = text(html(AtsPanelSheet));
    for (const s of ['144.3 A', '160 A, 4-pole', 'AC-33A', 'IEC 60947-6-1']) expect(t).toContain(s);
  });
  it('battery bank', () => {
    const t = text(html(BatteryBankSheet));
    for (const s of ['277.8 Ah', '300 Ah at 48 V', '8 blocks', '34.7 A', '0.116 C', '4 × 12 = 48 V']) expect(t).toContain(s);
    expect(t).not.toMatch(/10 × 12 V = 110 V/);
  });
  it('SPD', () => {
    const t = text(html(SpdSheet));
    for (const s of ['12.5 kA per pole', 'In ≥ 5 kA', '2.0 kV', '3.0 kV', 'Not protected', '10/350 µs', '8/20 µs', '0.5 m']) expect(t).toContain(s);
  });
  it('BIL', () => {
    const t = text(html(BilSheet));
    for (const s of ['170 / 108 = 1.57', 'Margin 57 %', 'IEEE C62.22', '145 / 170', '60 / 75']) expect(t).toContain(s);
  });
  it('fuel day tank', () => {
    const t = text(html(FuelDayTankSheet));
    for (const s of ['95.1 L/h', '761 L', '1,000 L', '1,100 L', 'Fire valve']) expect(t).toContain(s);
  });
  it('PV plant', () => {
    const t = text(html(PvPlantSheet));
    for (const s of ['228 modules = 125.4 kWp', 'ratio 1.254', '72.2 A', '144.3 A']) expect(t).toContain(s);
  });
});

describe('canopy: noise against the Kenya limits and cooling air', () => {
  it('limits are the First Schedule of L.N. 61 of 2009', () => {
    expect(C.KENYA_NOISE_LIMITS_DBA.map((l) => [l.day, l.night])).toEqual([[40, 35], [40, 35], [45, 35], [50, 35], [55, 35], [60, 35]]);
  });
  it('75 dB(A) at 7 m: 39.4 m to 60, 124.5 m to 50, 700 m to 35; 63.0 dB(A) at 28 m; 60 kW at 10 K needs 4.98 m3/s', () => {
    expect(C.distanceForLimit(75, 7, 60)).toBeCloseTo(7 * 5.6234, 2);
    expect(C.distanceForLimit(75, 7, 50)).toBeCloseTo(7 * 17.7828, 2);
    expect(C.distanceForLimit(75, 7, 35)).toBeCloseTo(700, 6);
    expect(C.splAtDistance(75, 7, 28)).toBeCloseTo(75 - 12.041, 3);
    expect(C.coolingAirM3s(60, 10)).toBeCloseTo(60 / 12.06, 4);
    const t = text(html(CanopySheet));
    for (const s of ['39.4 m', '124.5 m', '700 m', '63.0 dB(A)', '4.98 m³/s', 'Noise and Excessive Vibration Pollution']) expect(t).toContain(s);
  });
  it('sheet sections render the chosen sheets once each', () => {
    const h = html(() => createElement(SheetSection, { id: 'x', title: 'T', intro: 'I', sheets: ['canopy', 'daytank', 'ats'] }));
    for (const id of ['generator-canopy', 'fuel-day-tank', 'ats-panel']) expect(h.split(`id="${id}"`).length - 1).toBe(1);
  });
});

describe('drawings are accessible and original', () => {
  const all = [CombinerBoxSheet, AtsPanelSheet, BatteryBankSheet, SpdSheet, BilSheet, FuelDayTankSheet, PvPlantSheet, CanopySheet, InverterSheet, LabelCheckSheet];
  it('every svg has a title and a figcaption; no outside images or watermarks', () => {
    for (const c of all) {
      const h = html(c);
      const svgs = h.match(/<svg/g)?.length ?? 0;
      expect(svgs).toBeGreaterThan(0);
      expect(h.match(/<title/g)?.length).toBe(svgs);
      expect(h.match(/<figcaption/g)?.length).toBe(svgs);
      expect(h).not.toMatch(/<img|<image|www\.|\.com/i);
    }
  });
  it('PageVisuals shows the sheet for each topic', () => {
    expect(html(() => createElement(PageVisuals, { topic: 'solar' }))).toContain('id="combiner-box"');
    expect(html(() => createElement(PageVisuals, { topic: 'solar' }))).toContain('id="pv-plant-sld"');
    expect(html(() => createElement(PageVisuals, { topic: 'ups' }))).toContain('id="battery-bank"');
    expect(html(() => createElement(PageVisuals, { topic: 'backup' }))).toContain('id="ats-panel"');
    expect(html(() => createElement(PageVisuals, { topic: 'electrical' }))).toContain('id="spd-types"');
    expect(html(() => createElement(PageVisuals, { topic: 'hv' }))).toContain('id="bil-coordination"');
    expect(html(() => createElement(PageVisuals, { topic: 'generators' }))).toContain('id="fuel-day-tank"');
  });
});

describe('solar fault-codes page carries the inverter, combiner and battery sheets', () => {
  it('5 kW at 96 % dissipates 208.3 W', () => {
    expect(inverterLossW(5000, 0.96)).toBeCloseTo(5000 / 0.96 - 5000, 6);
    expect(inverterLossW(5000, 0.96)).toBeCloseTo(208.33, 2);
    const t = text(html(InverterSheet));
    for (const s of ['208.3 W', 'F24', 'BMS communication lost', 'Over-temperature']) expect(t).toContain(s);
  });
  it('each sheet appears once on the page', () => {
    const h = html(FaultCodeReference);
    for (const id of ['inverter-anatomy', 'combiner-box', 'battery-bank']) expect(h.split(`id="${id}"`).length - 1).toBe(1);
  });
});

describe('nameplate checks (/hub/authenticity)', () => {
  it('550 W label: 41.96 x 13.11 = 550.1 W, FF 0.798; 12 V 200 Ah lead-acid at 30-45 Wh/kg weighs 53-80 kg; 35 kg holds at most 1,575 Wh (131 Ah)', () => {
    expect(41.96 * 13.11).toBeCloseTo(550.1, 1);
    expect(fillFactor(550, 49.6, 13.9)).toBeCloseTo(550 / 689.44, 6);
    expect(fillFactor(550, 49.6, 13.9)).toBeCloseTo(0.798, 3);
    const [lo, hi] = leadAcidKgRange(12, 200, 30, 45);
    expect(lo).toBeCloseTo(2400 / 45, 6);
    expect(hi).toBeCloseTo(80, 6);
    const t = text(html(LabelCheckSheet));
    for (const s of ['550.1 W', '0.798', '53–80 kg', '1,575 Wh', '131 Ah', 'IEC 61215']) expect(t).toContain(s);
  });
});
