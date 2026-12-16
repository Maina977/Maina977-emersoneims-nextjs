/**
 * Fault-code and generator-problem pages get the drawing of the system behind the fault (owner 2026-12-16: fault
 * pages must teach). Each code maps only to the system its cause sits in; the problem layout keeps its metadata.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import SheetSection from '@/components/reference/SheetSection';
import { FAULT_SHEETS, PROBLEM_SHEETS } from '@/lib/data/faultSheets';
import { FAULT_CODES } from '@/lib/data/faultCodes';
import { getProblemSeo } from '@/lib/seo/generatorProblems';

describe('fault and problem system drawings', () => {
  it('every mapped code exists and maps to the right system', () => {
    const codes = FAULT_CODES.map((f) => f.code);
    for (const k of Object.keys(FAULT_SHEETS)) expect(codes, k).toContain(k);
    for (const k of ['SPN-100', 'PERKINS-100', 'DSE-LOW-OIL-PRESSURE', 'COMAP-LOW-OIL-PRESSURE']) expect(FAULT_SHEETS[k].sheets).toEqual(['lube']);
    for (const k of ['SPN-110', 'PERKINS-110', 'DSE-HIGH-COOLANT-TEMPERATURE', 'COMAP-HIGH-COOLANT-TEMPERATURE', 'SPN-102', 'SPN-105']) expect(FAULT_SHEETS[k].sheets).toEqual(['cooling']);
    for (const k of ['SPN-94', 'PERKINS-94', 'DSE-LOW-FUEL-LEVEL']) expect(FAULT_SHEETS[k].sheets).toEqual(['daytank']);
    for (const k of ['SPN-190', 'PERKINS-190', 'CUMMINS-115', 'COMAP-SPEED-SIGNAL-LOST', 'COMAP-OVERSPEED', 'DSE-UNDERSPEED', 'COMAP-GENERATOR-OVER-FREQUENCY', 'DSE-GENERATOR-OVER-VOLTAGE', 'DSE-GENERATOR-UNDER-VOLTAGE']) expect(FAULT_SHEETS[k].sheets).toEqual(['governor']);
    for (const k of ['DSE-REVERSE-POWER', 'DSE-EARTH-FAULT', 'SPN-639', 'DSE-EMERGENCY-STOP', 'CUMMINS-111', 'COMAP-LOW-BATTERY-VOLTAGE', 'SPN-157']) expect(FAULT_SHEETS[k], k).toBeUndefined();
  });
  it('every problem slug is real; voltage and frequency get the governor and AVR sheet', () => {
    for (const k of Object.keys(PROBLEM_SHEETS)) expect(getProblemSeo(k), k).toBeDefined();
    expect(PROBLEM_SHEETS['voltage-frequency-unstable'].sheets).toEqual(['governor']);
    expect(PROBLEM_SHEETS['low-oil-pressure'].sheets).toEqual(['lube']);
  });
  it('a section renders each sheet once', () => {
    const h = renderToStaticMarkup(createElement(SheetSection, { id: 'system-drawings', title: 'T', intro: 'I', sheets: PROBLEM_SHEETS['exhaust-smoke'].sheets }));
    for (const id of ['system-drawings', 'engine-core', 'engine-cooling-air']) expect(h.split(`id="${id}"`).length - 1, id).toBe(1);
  });
  it('pages render the maps; the problem layout keeps its own metadata and canonical', () => {
    expect(readFileSync('app/faults/[code]/page.tsx', 'utf8')).toContain('FAULT_SHEETS[fault.code]');
    const lay = readFileSync('app/generator-problems/[problem]/layout.tsx', 'utf8');
    expect(lay).toContain('export async function generateMetadata');
    expect(lay).toContain('alternates: { canonical: `https://www.emersoneims.com/generator-problems/${problem}` }');
    expect(lay).toContain('PROBLEM_SHEETS[problem]');
  });
});

describe('governor and AVR sheet, hand-checked', () => {
  it('4 poles at 1500 rpm = 50 Hz; 2 poles need 3000 rpm; 120 teeth at 1500 rpm = 3000 Hz; 1560/1500 = 4.0 % droop', async () => {
    const C = await import('@/lib/reference/equipmentCalcs');
    expect(C.syncFrequencyHz(4, 1500)).toBe(50);
    expect(C.syncFrequencyHz(2, 3000)).toBe(50);
    expect(C.pickupHz(120, 1500)).toBe(3000);
    expect(C.droopPct(1560, 1500)).toBeCloseTo(4, 10);
    const { default: G } = await import('@/components/reference/GovernorAvrSheet');
    const h = renderToStaticMarkup(createElement(G));
    const t = h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    for (const s of ['50.0 Hz', '3,000 rpm', '3,000 Hz', '4.0 %', 'Rotating diodes', 'PMG']) expect(t, s).toContain(s);
    expect(h.match(/<svg/g)?.length).toBe(2);
    expect(h.match(/<figcaption/g)?.length).toBe(2);
    expect(h).not.toMatch(/<img|www\.|\.com/i);
  });
});
