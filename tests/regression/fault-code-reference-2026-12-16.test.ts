// Solar fault-code reference (owner 2026-12-16: the page must teach reading and erasing codes, their
// meaning and how to go about them, with drawings). Hand-checked values are from the manuals kept in
// EmersonEIMS-proposals/fault-code-research-2026-12-16/raw.
import { readFileSync } from 'fs';
import { describe, expect, it } from 'vitest';
import { BRAND_REFERENCES, TOTAL_REFERENCE_CODES } from '@/lib/solar/faultCodeReference';

const read = (p: string) => readFileSync(p, 'utf8');
const find = (brand: string, code: string) =>
  BRAND_REFERENCES.find((b) => b.brand === brand)?.codes.find((c) => c.code === code);

describe('fault-code reference data', () => {
  it('nine makes, each with a named manual, read and clear steps, and unique codes', () => {
    expect(BRAND_REFERENCES.map((b) => b.brand)).toEqual(['Deye', 'Growatt', 'Victron Energy', 'Huawei', 'Sungrow', 'Solis', 'SMA', 'GoodWe', 'Fronius']);
    for (const b of BRAND_REFERENCES) {
      expect(b.manual.length).toBeGreaterThan(30);
      expect(b.howToRead.length).toBeGreaterThan(0);
      expect(b.howToClear.length).toBeGreaterThan(0);
      expect(new Set(b.codes.map((c) => c.code)).size).toBe(b.codes.length);
    }
    expect(TOTAL_REFERENCE_CODES).toBe(BRAND_REFERENCES.reduce((n, b) => n + b.codes.length, 0));
    expect(TOTAL_REFERENCE_CODES).toBeGreaterThanOrEqual(150);
  });

  it('meanings match the manuals (hand-checked)', () => {
    expect(find('Deye', 'F48')?.name).toMatch(/under-frequency/i);
    expect(find('Deye', 'F56')?.meaning).toMatch(/battery voltage low/i);
    expect(find('Deye', 'F24')?.family).toBe('insulation');
    expect(find('Growatt', '07')?.meaning).toMatch(/110%/);
    expect(find('Growatt', '02')?.meaning).toMatch(/100 °C/);
    expect(find('Huawei', '2001')?.name).toMatch(/High string input voltage/i);
    expect(find('Huawei', '2032')?.clears).toBe('auto');
    expect(find('Huawei', '2062')?.clears).toBe('fix');
    expect(find('Victron Energy', 'Err 33')?.name).toMatch(/PV over-voltage/);
    expect(find('Victron Energy', 'VE.Bus 26')?.clears).toBe('restart');
    expect(find('SMA', '3501')?.meaning).toMatch(/Ground fault/i);
    expect(find('Fronius', '1173')?.action).toMatch(/acknowledge/i);
    expect(find('Solis', 'NO-Grid')?.family).toBe('grid');
    expect(find('GoodWe', 'Relay Check Failure')?.action).toMatch(/10 V/);
  });

  it('clearing steps carry the manuals\' waits', () => {
    const clear = (id: string) => BRAND_REFERENCES.find((b) => b.id === id)!.howToClear.join(' ');
    expect(clear('huawei')).toMatch(/5 minutes/);
    expect(clear('solis')).toMatch(/wait 5 minutes/);
    expect(clear('growatt-spf')).toMatch(/battery only/);
    expect(clear('goodwe-es')).toMatch(/15 minutes/);
    expect(clear('fronius-gen24')).toMatch(/3 seconds/);
  });
});

describe('fault-codes page', () => {
  const page = read('app/solar-genius-pro/fault-codes/page.tsx');
  const ref = read('components/solar/FaultCodeReference.tsx');

  it('is a server component that renders the reference under the client tool', () => {
    expect(page).not.toMatch(/^'use client'/m);
    expect(page).toMatch(/<FaultCodesTool \/>/);
    expect(page).toMatch(/<FaultCodeReference \/>/);
    expect(read('app/solar-genius-pro/fault-codes/FaultCodesTool.tsx')).toMatch(/^'use client'/);
  });

  it('teaches read, clear and fix with five drawings and stops animation for reduced motion', () => {
    for (const id of ['fc-read', 'fc-clear', 'fc-system', 'fc-families', 'fc-brands', 'fc-symptoms', 'fc-faq']) expect(ref).toContain(`id="${id}"`);
    expect((ref.match(/role="img"/g) || []).length).toBe(5);
    expect(ref).toMatch(/prefers-reduced-motion: reduce/);
  });

  it('worked example: 10 × 49.5 V × [1 + (−0.0027)(5 − 25)] = 521.7 V', () => {
    expect(+(10 * 49.5 * (1 + -0.0027 * (5 - 25))).toFixed(1)).toBe(521.7);
    expect(ref).toContain('521.7 V');
  });

  it('the search tool uses the verified reference, not the unverified JSON', () => {
    const tool = read('components/solar-modules/crc/components/decision/FaultCodesAI.tsx');
    expect(tool).toMatch(/from '@\/lib\/solar\/faultCodeReference'/);
    expect(tool).not.toMatch(/import faultCodesData/);
    expect(tool).not.toMatch(/not yet verified&quot;/);
  });
});
