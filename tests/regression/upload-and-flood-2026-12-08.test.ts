/**
 * 2026-12-08: SolarGenius upload (bill figures read from text, user confirms) and the Building Suite
 * flood/riparian check. Expected values worked by hand.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { extractBillFigures, monthlyKwhFromTable, effectiveTariff } from '@/lib/solar/billExtract';
import { riparianAdvice, RIPARIAN_CONFIRM_WITHIN_M } from '@/components/building-suite/FloodRiparianCheck';

const root = process.cwd();
const src = (p: string) => readFileSync(join(root, p), 'utf8');

describe('bill figures', () => {
  it('reads kWh and KES with their labels, thousands separators and decimals', () => {
    const f = extractBillFigures('Account 123456\nUnits consumed: 312\nEnergy 312 kWh\nTotal due KES 8,450.50\nPrevious Ksh. 7,900');
    expect(f.kwh.map((c) => c.value)).toEqual([312]); // two mentions of the same figure → one candidate
    expect(f.kes.map((c) => c.value)).toEqual([8450.5, 7900]); // largest first
    expect(f.kwh[0].context).toMatch(/312/);
  });
  it('finds nothing in text with no labelled figures (no guessing)', () => {
    const f = extractBillFigures('Meter 4455 reading date 12/11/2026 phone 0768860665');
    expect(f.kwh).toEqual([]);
    expect(f.kes).toEqual([]);
  });
  it('averages the kWh column of a table', () => {
    // (300 + 330 + 360) / 3 = 330
    const t = monthlyKwhFromTable([['Month', 'Units (kWh)', 'Amount'], ['Jan', 300, 8000], ['Feb', '330', 8800], ['Mar', 360, 9600], ['Total', '', '']]);
    expect(t).toEqual({ averageKwh: 330, months: 3, header: 'Units (kWh)' });
    expect(monthlyKwhFromTable([['Month', 'Amount'], ['Jan', 8000]])).toBeNull();
  });
  it('effective tariff = bill total / kWh', () => {
    expect(effectiveTariff(8450.5, 312)).toBe(27.08); // 8450.5 / 312 = 27.0849
    expect(effectiveTariff(0, 312)).toBeNull();
    expect(effectiveTariff(8000, 0)).toBeNull();
  });
});

describe('riparian advice', () => {
  it('asks for WRA and county confirmation when water is close, and names no unconfirmed width', () => {
    const near = riparianAdvice(40);
    expect(near).toMatch(/40 m/);
    expect(near).toMatch(/Water Resources Authority/);
    expect(near).not.toMatch(/\b(6|30) ?m\b/);
    expect(RIPARIAN_CONFIRM_WITHIN_M).toBe(100);
    expect(riparianAdvice(100)).toMatch(/riparian reserve, where building is restricted/);
    expect(riparianAdvice(101)).toMatch(/nearest mapped river or lake is about 101 m/);
    expect(riparianAdvice(null)).toMatch(/not mapped/);
  });
});

describe('pages and engine text', () => {
  it('Building Suite page mounts the upload entry and the flood check', () => {
    const p = src('app/solutions/building/page.tsx');
    expect(p).toMatch(/<BuildingUploadEntry \/>/);
    expect(p).toMatch(/<FloodRiparianCheck \/>/);
  });
  it('SolarGenius Pro page mounts the upload panel', () => {
    expect(src('app/solar-genius-pro/page.tsx')).toMatch(/<SolarUploadQuote \/>/);
  });
  it('flood engine no longer prescribes foundations or unsourced heights', () => {
    const r = src('app/api/building/flood/route.ts');
    expect(r).not.toMatch(/push\('(Pile foundation|Standard foundation|Raft foundation|Elevate building foundation minimum|Elevate foundation 0\.6m)/);
  });
  it('upload panel sends nothing to a server except the confirmed figures to the calculator', () => {
    const c = src('components/solar-modules/SolarUploadQuote.tsx');
    const fetches = c.match(/fetch\(/g) ?? [];
    expect(fetches.length).toBe(1);
    expect(c).toMatch(/fetch\('\/api\/solar\/calculate'/);
  });
});
