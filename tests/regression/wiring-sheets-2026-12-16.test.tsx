/**
 * Wiring drawing sheets in the style of the owner's example drawings (2026-12-16): battery connections, motor
 * starters (star-delta and forward/reverse) and a variable-frequency drive, with animated current flow.
 * Every printed number is recomputed here by hand; the example drawings' own errors must not appear.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import * as C from '@/lib/reference/equipmentCalcs';
import BatteryConnectionsSheet from '@/components/reference/BatteryConnectionsSheet';
import MotorStarterSheet from '@/components/reference/MotorStarterSheet';
import VfdSheet from '@/components/reference/VfdSheet';
import TransformerSheet from '@/components/reference/TransformerSheet';
import PlcStarterSheet from '@/components/reference/PlcStarterSheet';
import AtsPanelSheet from '@/components/reference/AtsPanelSheet';
import EngineLubeSheet from '@/components/reference/EngineLubeSheet';
import EngineCoolingSheet from '@/components/reference/EngineCoolingSheet';
import FuelDayTankSheet from '@/components/reference/FuelDayTankSheet';
import PvPlantSheet from '@/components/reference/PvPlantSheet';
import BatteryBankSheet from '@/components/reference/BatteryBankSheet';
import CombinerBoxSheet from '@/components/reference/CombinerBoxSheet';
import InverterSheet from '@/components/reference/InverterSheet';
import GovernorAvrSheet from '@/components/reference/GovernorAvrSheet';
import SpdSheet from '@/components/reference/SpdSheet';
import CanopySheet from '@/components/reference/CanopySheet';
import BilSheet from '@/components/reference/BilSheet';
import ElectricalBasicsSheet from '@/components/reference/ElectricalBasicsSheet';
import { HUB_SHEETS } from '@/lib/repair-centre/hubSheets';

const html = (c: () => JSX.Element) => renderToStaticMarkup(createElement(c));
const text = (h: string) => h.replace(/<[^>]+>/g, ' ').replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ');

describe('calculations, hand-checked', () => {
  it('battery banks: 4 x 12 V 100 Ah in series 48 V 100 Ah; in parallel 12 V 400 Ah; 2S2P 24 V 200 Ah; all 4,800 Wh', () => {
    expect(C.bankOf(12, 100, 4, 1)).toEqual({ v: 48, ah: 100, wh: 4800, blocks: 4 });
    expect(C.bankOf(12, 100, 1, 4)).toEqual({ v: 12, ah: 400, wh: 4800, blocks: 4 });
    expect(C.bankOf(12, 100, 2, 2)).toEqual({ v: 24, ah: 200, wh: 4800, blocks: 4 });
    expect(C.bankOf(12, 100, 10, 1).v).toBe(120); // ten 12 V blocks are 120 V, not 110 V
  });
  it('star-delta, 30 kW, FLC 57 A, locked rotor 7x, 400 V: DOL 399 A, star 133 A, 230.9 V per winding, OLR 32.9 A', () => {
    const s = C.starDelta(57, 7, 400);
    expect(s.dol).toBe(399);
    expect(s.star).toBeCloseTo(133, 9);
    expect(s.windingV).toBeCloseTo(230.94, 2);
    expect(s.olr).toBeCloseTo(32.909, 3);
  });
  it('VFD: 6 V on 0-10 V is 30 Hz; 4-pole at 30 Hz 900 rpm; 240 V at 30 Hz; 7.5 kW x 0.8^3 = 3.84 kW', () => {
    expect(C.aiToHz(6)).toBe(30);
    expect(C.syncRpm(30, 4)).toBe(900);
    expect(C.syncRpm(50, 4)).toBe(1500);
    expect(C.vfVolts(30)).toBe(240);
    expect(C.affinityPower(7.5, 0.8)).toBeCloseTo(3.84, 9);
    expect(C.affinityPower(100, 0.8)).toBeCloseTo(51.2, 9);
  });
});

describe('battery connections sheet', () => {
  const h = html(BatteryConnectionsSheet), t = text(h);
  it('draws all four arrangements, animated, and corrects the 110 V error', () => {
    expect(h).toContain('id="battery-connections"');
    expect(h).toContain('eqa-flow');
    expect(h).toContain('prefers-reduced-motion');
    for (const s of ['48 V', '400 Ah', '200 Ah', '4,800 Wh']) expect(t).toContain(s);
    expect(t).toMatch(/Ten 12 V blocks in series make 120 V ?, not 110 V/);
    expect(t).not.toMatch(/10 ?x ?12 ?V ?= ?110/);
  });
});

describe('motor starter sheet', () => {
  const h = html(MotorStarterSheet), t = text(h);
  it('power circuit and both ladders, with the interlocks and the worked currents', () => {
    expect(h).toContain('id="motor-starters"');
    expect(h).toContain('eqa-p1');
    expect(h).toContain('eqa-p2');
    for (const s of ['KM1', 'KM2', 'KM3', 'KT', 'OLR 95-96', 'OLR 97-98', 'KM2 61-62', 'KM3 61-62', 'KM1 21-22', 'KM2 21-22', 'E-STOP']) expect(t).toContain(s);
    for (const s of ['399 A', '133 A', '231 V', '32.9 A']) expect(t).toContain(s);
  });
});

describe('VFD sheet', () => {
  const h = html(VfdSheet), t = text(h);
  it('wiring with generic terminal names, animated flow, charts and worked example', () => {
    expect(h).toContain('id="vfd-wiring"');
    expect(h).toContain('eqa-flow');
    for (const s of ['+24V', 'DI1', 'DI2', 'COM', 'AI1', '+10V', '0V', 'U', 'V', 'W', 'PE']) expect(t).toContain(s);
    for (const s of ['30 Hz', '900 rpm', '240 V', '3.84 kW', '51 % power']) expect(t).toContain(s);
  });
  it('no maker names copied from the example drawings', () => {
    expect(t).not.toMatch(/\b(LOGO|Siemens|ABB|Schneider|Danfoss|Delta Electronics)\b/);
  });
  it('the wiper sits 60 % up the track from the 0 V end', () => {
    const src = readFileSync('components/reference/VfdSheet.tsx', 'utf8');
    expect(src).toContain('760 - (VFD_EXAMPLE.ai / 10) * 130');
    expect(760 - 0.6 * 130).toBe(682);
  });
});

describe('repair-centre hubs render the sheets', () => {
  it('maps hubs to sheets and the hub page renders them', () => {
    expect(HUB_SHEETS.motors?.sheets).toEqual(['starter']);
    expect(HUB_SHEETS['industrial-electronics']?.sheets).toEqual(['vfd', 'plc', 'starter']);
    for (const k of ['ups', 'inverters', 'solar']) expect(HUB_SHEETS[k]?.sheets).toEqual(['bconn']);
    expect(HUB_SHEETS.generators).toBeUndefined();
    const page = readFileSync('app/repair-centre/[hub]/page.tsx', 'utf8');
    expect(page).toContain('const hubSheets = HUB_SHEETS[hub.slug];');
    expect(page).toContain('hubSheets && <SheetSection id="wiring-drawings"');
  });
});

describe('distribution transformer sheet', () => {
  it('100 kVA 11 kV / 433 V Dyn11: 5.25 A HV, 133.3 A LV, ratio 44.0, 3.33 kA at z 4 %', () => {
    expect(C.lineCurrentA(100, 11000)).toBeCloseTo(100000 / (Math.sqrt(3) * 11000), 9); // 5.2486
    expect(C.lineCurrentA(100, 11000)).toBeCloseTo(5.2486, 4);
    expect(C.lineCurrentA(100, 433)).toBeCloseTo(133.337, 3);
    expect(C.dynTurnsRatio(11000, 433)).toBeCloseTo(44.001, 3);
    expect(C.lvFaultCurrentA(100, 433, 4)).toBeCloseTo(3333.43, 1);
  });
  it('taps: +5 % at 11 kV gives 412.4 V; at 11.5 kV principal 452.7 V and +5 % 431.1 V', () => {
    expect(C.tapLvV(433, 11000, 11000, 5)).toBeCloseTo(433 / 1.05, 9);
    expect(C.tapLvV(433, 11500, 11000, 0)).toBeCloseTo(452.682, 3);
    expect(C.tapLvV(433, 11500, 11000, 5)).toBeCloseTo(433 * 11500 / 11550, 9); // 431.13
    expect(C.tapLvV(433, 11000, 11000, -5)).toBeCloseTo(455.789, 3);
  });
  it('renders the drawings, animated flux, and the worked numbers; shown on /solutions/high-voltage', () => {
    const t = text(html(TransformerSheet));
    const h = html(TransformerSheet);
    expect(h).toContain('id="distribution-transformer"');
    expect(h).toContain('eqa-flow');
    for (const s of ['Front elevation', 'Side elevation', 'Silica-gel', 'Arcing horn gap', 'Off-circuit tap switch', 'Gasket', 'Dyn11', '30°',
      '5.25 A', '133.3 A', '44.0', '3.33 kA', '452.7 V', '431.1 V', '412.4 V', '455.8 V']) expect(t).toContain(s);
    expect(readFileSync('app/solutions/high-voltage/layout.tsx', 'utf8')).toContain("sheets={['transformer', 'bil', 'spd']}");
  });
});

describe('small PLC reversing starter sheet', () => {
  const h = html(PlcStarterSheet), t = text(h);
  it('I/O wiring, power reversal, interlocks twice, ladder program; forward then reverse animation', () => {
    expect(h).toContain('id="plc-reversing-starter"');
    expect(h).toContain('eqa-p1');
    expect(h).toContain('eqa-p2');
    for (const s of ['I1', 'I2', 'I3', 'I4', 'Q1', 'Q2', 'KM2 21-22', 'KM1 21-22', 'seal-in', 'interlock', 'L3 L2 L1', 'STOP wire breaks']) expect(t).toContain(s);
    expect(t).toMatch(/emergency stop must cut the contactor coils/);
  });
  it('generic: no PLC maker or product names from the example drawing', () => {
    expect(t).not.toMatch(/\b(LOGO|Siemens|Allen|Mitsubishi|Omron|Schneider|Delta)\b/);
  });
});

describe('electrical basics sheet', () => {
  it('hand-checked: 12 V / 6 ohm = 2 A, 24 W; 2 kW kettle 8.70 A, 26.45 ohm; 400 V 50 A PF 0.85 = 29.44 kW, 34.64 kVA; 80 kW PF 0.8 = 100 kVA, 60 kVAr', () => {
    expect(12 / 6).toBe(2);
    expect(C.threePhaseW(400, 50, 0.85)).toBeCloseTo(1.7320508 * 400 * 50 * 0.85, 1); // 29,444.9 W
    expect(C.threePhaseW(400, 50, 1)).toBeCloseTo(34641.0, 1);
    const t = C.powerTriangle(80, 0.8);
    expect(t.kVA).toBeCloseTo(100, 9);
    expect(t.kVAr).toBeCloseTo(60, 9);
    expect(t.angleDeg).toBeCloseTo(36.87, 2);
    expect(2000 / 230).toBeCloseTo(8.6957, 4);
    expect(230 * 230 / 2000).toBeCloseTo(26.45, 9);
  });
  it('renders the numbers and the corrections; on /knowledge-base', () => {
    const h = html(ElectricalBasicsSheet), t = text(h);
    expect(h).toContain('id="electrical-basics"');
    expect(h).toContain('eqa-flow');
    for (const s of ['2 A', '24 W', '8.70 A', '26.45 Ω', '29.44 kW', '34.64 kVA', '100 kVA', '60 kVAr', '36.9°', '1 kWh', '3.6 MJ',
      'kW = kVA × PF, not kVA ÷ PF', '100 Ah at 12 V is 1.2 kWh']) expect(t).toContain(s);
    for (const f of ['I × R', 'P ÷ I', '√(P × R)', 'V ÷ R', 'P ÷ V', '√(P ÷ R)', 'V ÷ I', 'V² ÷ P', 'P ÷ I²', 'V × I', 'I² × R', 'V² ÷ R']) expect(t).toContain(f);
    expect(readFileSync('app/knowledge-base/layout.tsx', 'utf8')).toContain("sheets={['basics']}");
  });
});

describe('service pages carry the sheets', () => {
  it('ups-systems gets battery connections, motor-rewinding gets the starter sheet', () => {
    const page = readFileSync('app/services/[service]/page.tsx', 'utf8');
    expect(page).toContain("service.slug === 'ups-systems' && <div className=\"max-w-5xl mx-auto px-4\"><BatteryConnectionsSheet />");
    expect(page).toContain("service.slug === 'motor-rewinding' && <div className=\"max-w-5xl mx-auto px-4\"><MotorStarterSheet />");
  });
});

describe('ATS sheet: animated changeover sequence', () => {
  it('mains phase then generator phase, contactors interlocked, breakers always closed', () => {
    const h = html(AtsPanelSheet), t = text(h);
    expect(h).toContain('id="eq-ats-seq"');
    expect(h.split('id="eq-ats-seq"').length - 1).toBe(1);
    for (const s of ['KM-M', 'KM-G', 'interlock', 'MAINS OK', 'MAINS FAILED', 'RUNNING', 'Utility transformer', 'Generator set', 'Lighting', 'UPS / servers']) expect(t).toContain(s);
    expect(t).toMatch(/can never be closed together/);
    expect(h).toContain('eqa-p1');
    expect(h).toContain('eqa-p2');
  });
});

describe('flow animation on the oil, cooling, fuel and PV drawings', () => {
  it.each([
    ['oil', EngineLubeSheet, 'oil flowing'],
    ['cooling', EngineCoolingSheet, 'coolant, air and exhaust flow'],
    ['fuel', FuelDayTankSheet, 'fuel filling the day tank'],
    ['pv', PvPlantSheet, 'power flowing from the arrays'],
    ['battery bank', BatteryBankSheet, 'discharge current'],
    ['combiner', CombinerBoxSheet, 'current in daylight'],
    ['governor and AVR', GovernorAvrSheet, 'signals round both loops'],
    ['surge protection', SpdSheet, 'diverted to the earthing terminal'],
    ['canopy airflow', CanopySheet, 'cooling air coming in'],
    ['arrester surge path', BilSheet, 'arrester sending it through the tank earth'],
  ] as const)('%s: animated flow marks, reduced-motion rule, caption says so', (_n, S, words) => {
    const h = html(S as () => JSX.Element);
    expect(h).toContain('class="eqa-flow"');
    expect(h).toContain('prefers-reduced-motion');
    expect(text(h)).toContain(words);
  });
});

describe('inverter fault light', () => {
  it('flashes with the F24 code shown', () => {
    const h = html(InverterSheet);
    expect(h).toContain('class="eqa-blink"');
    expect(text(h)).toContain('the FAULT light flashes');
  });
});

describe('four-stroke cycle steps through the strokes', () => {
  it('one highlight per stroke, phased q1..q4, all off under reduced motion', async () => {
    const { default: EngineCoreSheet } = await import('@/components/reference/EngineCoreSheet');
    const h = html(EngineCoreSheet);
    for (const q of ['eqa-q1', 'eqa-q2', 'eqa-q3', 'eqa-q4']) expect(h.split(`class="${q}"`).length - 1).toBe(1);
    expect(h).toMatch(/prefers-reduced-motion:reduce\)\{[^}]*\.eqa-q4\{animation:none\}/);
    expect(text(h)).toContain('steps through the four strokes');
  });
});
