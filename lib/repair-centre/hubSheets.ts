/**
 * Wiring drawing sheets shown on repair-centre hubs (owner 2026-12-16: drawings in the style of the examples, with
 * animation). Kept outside the page file because Next page files may not have extra exports.
 */
import type { SheetKey } from '@/components/reference/SheetSection';

export type HubSheets = { title: string; intro: string; sheets: SheetKey[] };

const BATTERY: HubSheets = {
  title: 'Battery bank wiring',
  intro: 'How blocks join in series, in parallel and in series-parallel, what each gives in volts, amp-hours and energy, and the wiring rules that keep the blocks sharing current evenly.',
  sheets: ['bconn'],
};

export const HUB_SHEETS: Record<string, HubSheets | undefined> = {
  motors: {
    title: 'Motor starter wiring',
    intro: 'The star-delta power circuit with its three contactors, the control ladder with the timer and interlocks, and a forward/reverse starter, with the starting currents worked out for a 30 kW motor.',
    sheets: ['starter'],
  },
  'industrial-electronics': {
    title: 'Drive, PLC and starter wiring',
    intro: 'How a variable-frequency drive is wired for power, run and reverse and a speed potentiometer, and what it does to voltage, speed and pump power; how a small PLC runs a reversing starter, with its wiring and program; and the contactor starters that drives often replace.',
    sheets: ['vfd', 'plc', 'starter'],
  },
  ups: BATTERY,
  inverters: BATTERY,
  solar: BATTERY,
};
