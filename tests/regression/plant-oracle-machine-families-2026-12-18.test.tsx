/**
 * Plant Oracle machine families, control units, ECM diagnostics and the
 * MID/PID/SID decoder (owner brief 2026-12-18). Hand-checked against
 * SAE J1587 (Feb 2002) Tables 5-7 and PID 194, and against the John Deere
 * records already in the engine codes. No outside names shown (owner rule).
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { render, screen, fireEvent } from '@testing-library/react';
import MachineFamilies from '@/components/plant-oracle/MachineFamilies';
import {
  decodeJ1587, J1587_FMIS, J1587_MIDS, J1587_PIDS, J1587_COMMON_SIDS, JOHN_DEERE_ENGINES, JD_EXAMPLE,
  JOHN_DEERE_RANGES, VOLVO_RANGES, MAKE_ENGINE_MAKES, ECM_PROCEDURE, MACHINE_KINDS,
} from '@/lib/plant-oracle/machineFamilies';
import { readPlate } from '@/lib/plant-oracle/machineId';

const codes = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'lib/plant-oracle/data/engine-codes.json'), 'utf8')) as { records: { m: string; f: string; c: string; s: number; i: number }[] };
const jd = codes.records.filter((r) => r.m === 'John Deere');

describe('J1587 tables match the standard (hand-checked rows)', () => {
  it('MIDs, PIDs and SIDs', () => {
    expect(J1587_MIDS[128]).toBe('Engine #1');
    expect(J1587_MIDS[130]).toBe('Transmission');
    expect(J1587_MIDS[140]).toBe('Instrument cluster');
    expect(J1587_MIDS[187]).toBe('Vehicle control head unit / vehicle management system #2');
    expect(J1587_PIDS[100]).toBe('Engine oil pressure');
    expect(J1587_PIDS[110]).toBe('Engine coolant temperature');
    expect(J1587_PIDS[127]).toBe('Transmission oil pressure');
    expect(J1587_PIDS[190]).toBe('Engine speed');
    expect(J1587_COMMON_SIDS[211]).toBe('Sensor supply voltage #2 (+5 V DC)');
    expect(J1587_COMMON_SIDS[212]).toBe('Sensor supply voltage #1 (+5 V DC)');
    expect(J1587_COMMON_SIDS[218]).toBe('ECM main relay');
  });
  it('FMI 0-15, with 14 special instructions', () => {
    expect(J1587_FMIS).toHaveLength(16);
    expect(J1587_FMIS[1]).toBe('Data valid but below normal operational range');
    expect(J1587_FMIS[5]).toBe('Current below normal or open circuit');
    expect(J1587_FMIS[11]).toBe('Failure mode not identifiable');
    expect(J1587_FMIS[14]).toMatch(/^Special instructions/);
  });
});

describe('decodeJ1587', () => {
  it('the brief\'s example MID 187 PID 127 FMI 1', () => {
    const r = decodeJ1587(187, 'PID', 127, 1);
    expect(r.mid).toMatch(/vehicle management system #2/);
    expect(r.item).toBe('PID 127: Transmission oil pressure');
    expect(r.fmi).toBe('FMI 1: Data valid but below normal operational range');
    expect(r.known).toBe(true);
  });
  it('a common SID: MID 128 SID 212 FMI 4 = 5 V supply #1 low', () => {
    const r = decodeJ1587(128, 'SID', 212, 4);
    expect(r.item).toBe('SID 212: Sensor supply voltage #1 (+5 V DC)');
    expect(r.fmi).toBe('FMI 4: Voltage below normal or shorted low');
  });
  it('a controller-specific SID (1-150) is not guessed', () => {
    const r = decodeJ1587(128, 'SID', 1, 3);
    expect(r.known).toBe(false);
    expect(r.note).toMatch(/assigned per controller/);
  });
  it('system diagnostic codes 151-155 point to the maker\'s manual', () => {
    expect(decodeJ1587(128, 'SID', 151, 14).note).toMatch(/maker-defined/);
  });
  it('out-of-range numbers are said, not decoded', () => {
    expect(decodeJ1587(128, 'PID', 100, 16).fmi).toMatch(/outside 0-15/);
    expect(decodeJ1587(99, 'PID', 100, 1).mid).toMatch(/outside the J1587 range/);
  });
});

describe('John Deere tables agree with the data and the maker documents', () => {
  it('engine sizes (maker spec sheets)', () => {
    const by = Object.fromEntries(JOHN_DEERE_ENGINES.map((e) => [e.family.split(' ')[0], e.litres]));
    expect(by['3029']).toMatch(/^2\.9 L, three cylinders/);
    expect(by['4045']).toMatch(/^4\.5 L/);
    expect(by['6068']).toMatch(/^6\.8 L/);
    expect(by['6090']).toMatch(/^9\.0 L/);
    expect(by['6135']).toMatch(/^13\.5 L/);
    expect(by.JD14).toMatch(/^13\.6 L/);
    expect(by.JD18).toMatch(/^18\.0 L/);
  });
  it('every "In the engine codes" claim points to a family that exists in the data', () => {
    const fams = new Set(jd.map((r) => r.f));
    for (const e of JOHN_DEERE_ENGINES.filter((x) => x.codes.startsWith('In the engine codes'))) {
      const name = e.codes.match(/\(([^)]+)\)/)![1];
      expect([...fams].some((f) => f.startsWith(name)), name).toBe(true);
    }
  });
  it('the worked example and the overheating FMIs exist in the John Deere records', () => {
    expect(jd.some((r) => r.c === JD_EXAMPLE.code)).toBe(true);
    for (const f of ['000110.00', '000110.15', '000110.16']) expect(jd.some((r) => r.c === f)).toBe(true);
  });
  it('model lists (maker fleet sheets)', () => {
    const all = JOHN_DEERE_RANGES.flatMap((r) => r.models).join(' ');
    for (const m of ['620G', '872G', '310SL', '710L', '724K', '850L', '1050K', 'X9 1100']) expect(all).toContain(m);
    const vo = VOLVO_RANGES.flatMap((r) => r.models).join(' ');
    for (const m of ['G930', 'G990', 'BL71', 'A60', 'L350', 'EC750']) expect(vo).toContain(m);
  });
});

describe('makes and plate reader', () => {
  it('unconfirmed engine pairings say so instead of guessing', () => {
    for (const m of ['XGMA', 'Sunward', 'Foton']) expect(MAKE_ENGINE_MAKES.find((x) => x.make === m)!.engines).toMatch(/read the engine plate/);
  });
  it('reads the newly added makes from a plate', () => {
    expect(readPlate('FENDT\nMODEL 724 VARIO', null).make).toBe('Fendt');
    expect(readPlate('XGMA\nMODEL XG955', null).make).toBe('XGMA');
    expect(readPlate('LIEBHERR\nTYPE R 924', null).make).toBe('Liebherr');
  });
  it('covers the added machine kinds and a 12-step procedure', () => {
    const k = MACHINE_KINDS.map((x) => x.kind).join(' ');
    for (const w of ['Asphalt pavers', 'Forage harvesters', 'Self-propelled sprayers', 'Sugarcane harvesters', 'Cotton pickers']) expect(k).toContain(w);
    expect(ECM_PROCEDURE).toHaveLength(12);
    expect(ECM_PROCEDURE[3]).toMatch(/before clearing/);
  });
});

describe('section renders, decoder works, no outside names', () => {
  it('renders the four parts with their anchors', () => {
    const html = renderToStaticMarkup(<MachineFamilies />);
    for (const id of ['ecm-diagnostics', 'family-john-deere', 'family-volvo', 'family-makes']) expect(html).toContain(`id="${id}"`);
    expect(html).toContain('Vehicle unit reports transmission oil pressure');
  });
  it('the decoder updates as numbers are typed', () => {
    render(<MachineFamilies />);
    fireEvent.change(screen.getByLabelText('MID'), { target: { value: '128' } });
    fireEvent.change(screen.getByLabelText('PID or SID number'), { target: { value: '100' } });
    fireEvent.change(screen.getByLabelText('FMI'), { target: { value: '1' } });
    const out = document.querySelector('[data-j1587-result]')!.textContent!;
    expect(out).toContain('Engine #1');
    expect(out).toContain('PID 100: Engine oil pressure');
    expect(out).toContain('FMI 1: Data valid but below normal operational range');
  });
  it('names no outside tool, company, website or source', () => {
    const html = renderToStaticMarkup(<MachineFamilies />);
    const src = fs.readFileSync(path.join(process.cwd(), 'lib/plant-oracle/machineFamilies.ts'), 'utf8').replace(/^\s*(\*|\/\/|\/\*\*).*$/gm, '');
    const banned = /Jaltest|TEXA|Service\s*ADVISOR|INSITE|CAT\s*ET\b|Electronic Technician|Tech\s*Tool|VCADS|PROSIS|MATRIS|VODIA|CareTrack|ActiveCare|ServiceMaster|SERDIA|SMARTASSIST|rehlko|deere\.com|volvoce|https?:\/\/|\bSAE\b|\bISO\b|AdBlue|\bDIN\b|\bACEA\b|\bAPI \(|\bAEM\b|Source:/i;
    expect(html).not.toMatch(banned);
    expect(src).not.toMatch(banned);
  });
});
