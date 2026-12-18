/**
 * ECM simulator page: every item of the owner's brief (19 Dec 2026) is on the page and counted.
 *  1 big, live simulator            6 enter keys, fault codes, error codes
 *  2 clears (deletes) codes         7 meters and gauges
 *  3 universal: any ECM code         8 multimeter
 *  4 instructions for the equipment  9 sensor reader
 *  5 answers a typed question, each  10 check-engine errors and solutions
 *    with drawings (erase + meaning)
 */
import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import EcmSimulator from '@/components/plant-oracle/ecm-simulator/EcmSimulator';
import { CodeExplainer } from '@/components/plant-oracle/ecm-simulator/CodeExplainer';
import { ClearGuide, MeterGuide, matchProblems } from '@/components/plant-oracle/ecm-simulator/AskSimulator';
import Page from '@/app/plant-equipment-oracle/ecm-simulator/page';
import { FAULTS } from '@/lib/plant-oracle/ecmSim';
import { readFileSync } from 'fs';

const sim = renderToStaticMarkup(<EcmSimulator />);
const page = renderToStaticMarkup(<Page />);
const count = (h: string, re: RegExp) => (h.match(re) ?? []).length;

describe('ECM simulator page: the owner brief, item by item', () => {
  it('1 live simulator, with pause and reset', () => {
    expect(sim).toContain('LIVE · SIMULATED');
    expect(sim).toMatch(/>Pause</); expect(sim).toMatch(/>Reset</);
    expect(readFileSync('components/plant-oracle/ecm-simulator/EcmSimulator.tsx', 'utf8')).toMatch(/setInterval\(\(\) => setSt\(\(s\) => step\(s, 0\.25\)\), 250\)/);
  });
  it('2 clears codes: service tool DM11 / DM3 and the display menu', () => {
    expect(sim).toContain('Clear active codes (DM11)');
    expect(sim).toContain('Clear stored codes (DM3)');
    expect(sim).toContain('service code');
  });
  it('3 universal: any SPN/FMI, maker codes, P-codes, blink codes go through the full search', () => {
    const src = readFileSync('components/plant-oracle/ecm-simulator/AskSimulator.tsx', 'utf8');
    expect(src).toContain('/api/plant-oracle/search?spn=');
    expect(src).toContain('/api/plant-oracle/search?q=');
    expect(page).toMatch(/codes across \d+ brands/);
  });
  it('4 instructions for clearing on the equipment: rules and three methods', () => {
    const g = renderToStaticMarkup(<ClearGuide />);
    expect(g).toContain('From the machine');
    expect(g).toContain('With a service tool');
    expect(g).toContain('When the fault clears itself');
    expect(page).toContain('How to clear fault codes on a real machine');
  });
  it('5 every code answer has the three drawings: circuit, whole machine, erase flow', () => {
    for (const [spn, fmi] of [[110, 3], [100, 1], [639, 9], [651, 5], [99999, 4]]) {
      const h = renderToStaticMarkup(<CodeExplainer spn={spn} fmi={fmi} machine="excavator" />);
      expect(count(h, /<svg/g)).toBe(3);
      expect(h).toContain('What it means for the whole machine');
      expect(h).toContain('How to erase it on the machine');
    }
    const maker = renderToStaticMarkup(<CodeExplainer machine="generator" title="Komatsu: CA559" words="Supply pump no pressure" />);
    expect(count(maker, /<svg/g)).toBe(3);
    expect(count(renderToStaticMarkup(<ClearGuide />), /<svg/g)).toBe(1);
    expect(count(renderToStaticMarkup(<MeterGuide />), /<svg/g)).toBe(1);
    expect(matchProblems('excavator slow and weak on every function').length).toBeGreaterThan(0);
  });
  it('6 keys, codes and error codes can be entered: keypad and question box', () => {
    for (const k of ['MENU', 'OK', 'ESC', 'DEL', '▲', '▼', '0', '9', '.']) expect(sim).toContain(`aria-label="Display key ${k}"`);
    expect(sim).toContain('aria-label="Fault code or question"');
  });
  it('7 gauges: six dials and four bar gauges, plus warning lamps', () => {
    expect(count(sim, /<figcaption class="text-xs text-slate-300 -mt-1">/g)).toBe(6);
    for (const b of ['Fuel delivery pressure', 'DPF soot load', 'DEF dosing pressure', 'Intake temperature']) expect(sim).toContain(b);
    for (const l of ['Amber warning', 'Red stop', 'Emissions (MIL)', 'Engine protection / derate']) expect(sim).toContain(l);
  });
  it('8 multimeter with four modes and both probes', () => {
    expect(sim).toContain('Multimeter on the circuit');
    for (const m of ['DC volts', 'AC volts', 'Ohms', 'Frequency']) expect(sim).toContain(m);
    expect(sim).toContain('Red probe'); expect(sim).toContain('Black probe');
  });
  it('9 sensor reader: live data with signal volts and the mechanical value', () => {
    expect(sim).toContain('Sensor reader (live data)');
    expect(sim).toContain('Signal volts');
    expect(sim).toContain('Actual (mechanical gauge)');
  });
  it('10 check-engine errors and solutions: every fault listed with its codes and repair', () => {
    expect(count(page, /<tr class="border-t border-white\/10">/g)).toBe(FAULTS.length);
    for (const f of FAULTS) expect(page).toContain(f.repair);
  });
  it('says plainly it is a simulator and the values are illustrative; no outside sources shown', () => {
    expect(page).toContain('Simulator only: nothing on this page connects to a machine');
    expect(page).toContain('illustrative training values');
    const text = (page + sim).replace(/<[^>]+>/g, ' ');
    expect(text).not.toMatch(/https?:\/\/|\bSAE\b|\bISO\b|AdBlue|Source:/);
  });
});
