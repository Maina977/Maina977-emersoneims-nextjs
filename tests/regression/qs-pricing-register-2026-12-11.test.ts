/**
 * Building Suite Pro Stage 4: pricing register. TEST records only.
 */
import { describe, it, expect } from 'vitest';
import { createElement } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { parseRatesFile, RatesFileError, type RatesFile } from '@/lib/qs/rateBuildUp';
import { newRegister, upsertRecord, removeRecord, registerRows, exportRegister, ageDays, priceDate } from '@/lib/qs/pricingRegister';
import PricingRegisterPanel, { recordFromDraft } from '@/components/qs/PricingRegisterPanel';
import type { ItemDraft } from '@/lib/qs/project';

const rec = (code: string, over: Record<string, unknown> = {}) => ({
  code, kind: 'material', description: 'TEST cement', specification: 'TEST 42.5N 50 kg', unit: 'bag', currency: 'KES', value: 800,
  source: { title: 'TEST supplier quote', url: 'https://example.org/q' }, publicationDate: '2026-10-01', retrievalDate: '2026-10-02',
  geography: 'TEST Nairobi', vat: 'inclusive', delivery: 'ex-works', basis: 'materials-only', confidence: 'high', status: 'verified', ...over,
});

describe('pricing register', () => {
  const reg = newRegister('TEST register', 'TEST internal use', rec('C1'));
  it('adds through the import rules and refuses what an import would refuse', () => {
    const r2 = upsertRecord(reg, rec('S1', { description: 'TEST sand', unit: 'm³', value: 2500 }));
    expect(r2.records.map((r) => r.code)).toEqual(['C1', 'S1']);
    expect(() => upsertRecord(reg, rec('X', { source: { title: 't', url: 'http://insecure' } }))).toThrow(/https/);
    expect(() => upsertRecord(reg, rec('X', { status: 'unverified' }))).toThrow(/unverified record has no value/);
    expect(() => upsertRecord(reg, rec('C1', { value: 900 }))).toThrow(/already in the register/);
    expect(upsertRecord(reg, rec('C1', { value: 900 }), true).records[0].value).toBe(900);
  });
  it('age runs from the publication date, or the retrieval date when none is stated', () => {
    expect(ageDays(reg.records[0], '2026-12-11')).toBe(71); // 1 Oct → 11 Dec
    const ns = newRegister('T', 'T', rec('N', { publicationDate: 'not stated' })).records[0];
    expect(priceDate(ns)).toBe('2026-10-02');
  });
  it('flags only against a threshold the user entered, and lists the items citing each record', () => {
    const items = [{ code: '7', source: 'TEST', buildUp: { resources: [{ source: 'TEST supplier quote [C1], …' }] } }] as unknown as ItemDraft[];
    expect(registerRows(reg, items, '2026-12-11', null)[0]).toMatchObject({ ageDays: 71, stale: null, usedBy: ['7'] });
    expect(registerRows(reg, items, '2026-12-11', 60)[0].stale).toBe(true);
    expect(registerRows(reg, items, '2026-12-11', 90)[0].stale).toBe(false);
  });
  it('exports a file that imports back identically; removing the last record empties it', () => {
    expect(parseRatesFile(exportRegister(reg))).toEqual(reg);
    expect(removeRecord(reg, 'C1')).toBeNull();
  });
  it('a typed price that is not a number is refused, not read as zero', () => {
    const d = { code: 'Z', kind: 'material', description: 'd', specification: 's', unit: 'u', value: 'abc', status: 'verified', title: 't', url: 'https://x.org', publicationDate: '2026-01-01', retrievalDate: '2026-01-02', geography: 'g', vat: 'inclusive', delivery: 'd', basis: 'installed', confidence: 'low', note: '' };
    expect(() => upsertRecord(reg, recordFromDraft(d))).toThrow(RatesFileError);
  });
});

describe('Pricing register panel', () => {
  it('shows ages and the citing items, and flags after the entered threshold', () => {
    const reg: RatesFile = newRegister('TEST register', 'TEST internal use', rec('C1'));
    const items = [{ code: '7', source: 'TEST [C1]' }] as unknown as ItemDraft[];
    render(createElement(PricingRegisterPanel, { rates: reg, items, onChange: () => {}, today: '2026-12-11' }));
    fireEvent.click(screen.getByRole('button', { name: /Pricing register/ }));
    const table = screen.getByRole('region', { name: /Pricing register table/ });
    expect(table.textContent).toContain('71');
    expect(table.textContent).toContain('7');
    expect(table.textContent).not.toContain('older than threshold');
    fireEvent.change(screen.getByLabelText('Flag prices older than (days)'), { target: { value: '30' } });
    expect(table.textContent).toContain('older than threshold');
    expect((screen.getByLabelText('remove record C1') as HTMLButtonElement).disabled).toBe(true);
  });
});
