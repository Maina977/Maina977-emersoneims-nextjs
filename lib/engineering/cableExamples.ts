/**
 * Worked examples for /repair-centre/cable-sizing. Every number is computed by
 * lib/engineering/cables.ts; tests/engineering/cables.test.ts hand-checks them.
 */
import {
  smallestSizeTwoLoaded, smallestSizeThreeLoadedB1, voltageDrop, adiabaticMinMm2, threePhaseCurrent, coordinationOk,
} from './cables';
import { AMBIENT_AIR_PVC } from '@/lib/solar/cableCorrections';

export const CABLE_SIZING_PATH = '/repair-centre/cable-sizing';
export const CABLE_SIZING_URL = `https://www.emersoneims.com${CABLE_SIZING_PATH}`;
export const CABLE_SIZING_TITLE = 'Cable Sizing Reference: Generators, Solar, UPS, Motors';
export const CABLE_SIZING_DESCRIPTION =
  'How to choose cable type and size for generators, solar PV, inverters, batteries, UPS, motors and borehole pumps: IEC 60364-5-52 current ratings, correction factors, voltage drop, fault withstand and worked examples.';

const f1 = (x: number) => x.toFixed(1);
const f2 = (x: number) => x.toFixed(2);

export interface CableExample { title: string; given: string; steps: string[]; result: string }

const CA40 = AMBIENT_AIR_PVC[40];

// 1. Single-phase inverter output.
const inv = (() => {
  const ib = 5000 / 230;
  const inA = 25;
  const pick = smallestSizeTwoLoaded('C', inA, CA40)!;
  const vd = voltageDrop({ b: 2, lengthM: 20, mm2: pick.mm2, ibA: ib, cosPhi: 1, u0: 230 });
  return { ib, inA, pick, vd, ok: coordinationOk(ib, inA, pick.iz) };
})();

// 2. 100 kVA generator to the changeover.
const gen = (() => {
  const ib = threePhaseCurrent(100, 400);
  const inA = 160;
  const pick = smallestSizeThreeLoadedB1(inA, CA40)!;
  const vd = voltageDrop({ b: 1, lengthM: 50, mm2: pick.mm2, ibA: ib, cosPhi: 0.8, u0: 230 });
  return { ib, inA, pick, vd, ok: coordinationOk(ib, inA, pick.iz) };
})();

// 3. Fault withstand.
const fault = adiabaticMinMm2(6000, 0.1, 115);

export const CABLE_EXAMPLES: CableExample[] = [
  {
    title: 'Inverter AC output, 5 kW single phase',
    given: '230 V, unity power factor, 20 m run, cable clipped direct (method C), PVC copper, 40 °C ambient, not grouped.',
    steps: [
      `Ib = 5 000 / 230 = ${f1(inv.ib)} A.`,
      `In: next standard breaker above Ib = ${inv.inA} A (check the inverter manual for its recommended breaker).`,
      `Ca at 40 °C = ${f2(CA40)}. Needed tabulated rating ≥ ${inv.inA} / ${f2(CA40)} = ${f1(inv.inA / CA40)} A.`,
      `Method C, two loaded: ${inv.pick.mm2} mm² is ${inv.pick.izTab} A; Iz = ${inv.pick.izTab} × ${f2(CA40)} = ${f1(inv.pick.iz)} A ≥ ${inv.inA} A.`,
      `Voltage drop: 2 × (0.0225 × 20 / ${inv.pick.mm2}) × ${f1(inv.ib)} = ${f2(inv.vd.volts)} V = ${f2(inv.vd.pct)} % of 230 V.`,
    ],
    result: `${inv.pick.mm2} mm² copper: Iz ${f1(inv.pick.iz)} A, drop ${f2(inv.vd.pct)} % (within 5 %).${inv.ok ? '' : ' (coordination check failed)'}`,
  },
  {
    title: 'Generator output, 100 kVA three phase',
    given: '400 V, power factor 0.8, 50 m to the changeover switch, single-core PVC copper in trunking (method B1), 40 °C ambient, one circuit.',
    steps: [
      `Ib = 100 000 / (√3 × 400) = ${f1(gen.ib)} A.`,
      `In = ${gen.inA} A output breaker.`,
      `Needed tabulated rating ≥ ${gen.inA} / ${f2(CA40)} = ${f1(gen.inA / CA40)} A.`,
      `Method B1, three loaded: ${gen.pick.mm2} mm² is ${gen.pick.izTab} A; Iz = ${f1(gen.pick.iz)} A ≥ ${gen.inA} A.`,
      `Voltage drop (b = 1, to neutral): (0.0225 × 50 / ${gen.pick.mm2} × 0.8 + 0.00008 × 50 × 0.6) × ${f1(gen.ib)} = ${f2(gen.vd.volts)} V = ${f2(gen.vd.pct)} % of 230 V.`,
    ],
    result: `${gen.pick.mm2} mm² copper per phase: Iz ${f1(gen.pick.iz)} A, drop ${f2(gen.vd.pct)} % (within the 8 % private-supply limit).${gen.ok ? '' : ' (coordination check failed)'}`,
  },
  {
    title: 'Fault withstand check',
    given: 'Prospective fault current 6 kA, cleared in 0.1 s by a device that is not current limiting, PVC copper (k = 115).',
    steps: [
      `S ≥ √(6 000² × 0.1) / 115 = ${f1(fault)} mm².`,
      'A 16 mm² cable would not survive this fault for 0.1 s; 25 mm² would. With a current-limiting MCB or fuse, use its let-through I²t from the maker’s curve instead.',
    ],
    result: `Minimum ${f1(fault)} mm²: choose 25 mm², or a faster or current-limiting device.`,
  },
];
export const CABLE_WORKED = { inv, gen, fault, CA40 };
