/**
 * Building Suite Pro Stage 4: contract sums, variations, interim valuations,
 * closing statement. TEST values throughout; every expected figure worked by hand.
 *
 * Bill:
 *   A  100 m² × 1,000   = 100,000
 *   B   10 m³ × 15,000  = 150,000
 *   measured works 250,000
 *   preliminaries 10 % = 25,000
 *   contingency 5 % × 275,000 = 13,750
 *   O&P 10 % × 288,750 = 28,875
 *   subtotal before VAT 317,625
 *   VAT 16 % = 50,820
 * Sums:
 *   PS1 50,000
 *   PC1 100,000 + 5 % profit 5,000 + attendance 2,000 = 107,000
 * Contract sum before VAT = 317,625 + 50,000 + 107,000 = 474,625
 * VAT 75,940; contract sum 550,565
 */
import { describe, it, expect } from 'vitest';
import { buildBoq, type BoqItem, type Adjustments } from '@/lib/qs/boq';
import { contractSum, valueVariations, valuation, closingStatement, emptyContract, emptyValuation, type ContractDraft } from '@/lib/qs/contract';

const rate = (value: number) => ({ value, currency: 'KES' as const, source: 'TEST rates', date: '2026-11-01', location: 'TEST', kind: 'rate-library' as const, tier: 'verified' as const });
const items: BoqItem[] = [
  { code: 'A', section: 'S', trade: '', description: 'TEST walling', unit: 'm²', links: [], scheduledQuantity: { value: 100, source: 'TEST' }, rate: rate(1000) },
  { code: 'B', section: 'S', trade: '', description: 'TEST concrete', unit: 'm³', links: [], scheduledQuantity: { value: 10, source: 'TEST' }, rate: rate(15000) },
];
const adj: Adjustments = { preliminaries: { kind: 'percent', pct: 10 }, contingencyPct: 5, overheadsProfitPct: 10, vat: { pct: 16, effectiveFrom: '2023-07-01' } };
const boq = buildBoq(items, new Map(), adj, 'A');

function draft(): ContractDraft {
  const d = emptyContract();
  d.sums = [
    { code: 'PS1', kind: 'provisional', description: 'TEST landscaping', amount: '50000', source: 'TEST bill p.12', profitPct: '', attendance: '' },
    { code: 'PC1', kind: 'prime-cost', description: 'TEST lift', amount: '100000', source: 'TEST bill p.13', profitPct: '5', attendance: '2000' },
  ];
  d.terms = { retentionPct: '10', retentionLimitPct: '5', source: 'TEST conditions cl. 34' };
  d.variations = [
    { ref: 'V1', date: '2026-12-01', instructedBy: 'TEST architect', description: 'TEST extra walling and fittings', items: [
      { code: 'A', description: '', unit: 'm²', qtyChange: '20', rate: '1000', basis: 'bill rate', rateSource: 'bill item A' },
      { code: '', description: 'TEST fittings', unit: 'No', qtyChange: '5', rate: '3000', basis: 'star rate', rateSource: 'TEST agreed 2026-12-01' },
    ] },
    { ref: 'V2', date: '2026-12-02', instructedBy: 'TEST architect', description: 'TEST omit concrete', items: [
      { code: 'B', description: '', unit: 'm³', qtyChange: '-2', rate: '15000', basis: 'bill rate', rateSource: 'bill item B' },
    ] },
  ];
  return d;
}

describe('contract sum', () => {
  it('bill 317,625 + PS 50,000 + PC 107,000 = 474,625; with VAT 550,565', () => {
    expect(boq.subtotalBeforeVat).toBe(317625);
    const cs = contractSum(boq, adj, draft());
    expect(cs.errors).toEqual([]);
    expect(cs.beforeVat).toBe(474625);
    expect(cs.total).toBe(550565);
  });
  it('refuses when the bill is incomplete', () => {
    const open = buildBoq([{ ...items[0], rate: null }], new Map(), adj, 'A');
    expect(contractSum(open, adj, draft()).errors[0]).toMatch(/bill is incomplete/);
  });
  it('refuses profit on a provisional sum and a PC sum with no profit %', () => {
    const d = draft(); d.sums[0].profitPct = '5'; d.sums[1].profitPct = '';
    const errs = contractSum(boq, adj, d).errors.join(' | ');
    expect(errs).toMatch(/prime cost sums only/);
    expect(errs).toMatch(/profit % is required/);
  });
});

describe('variations', () => {
  it('V1 = 20,000 (+ O&P 2,000) + 15,000 star rate = 37,000; V2 = −30,000 − 3,000 = −33,000', () => {
    const v = valueVariations(boq, adj, draft());
    expect(v.errors).toEqual([]);
    expect(v.variations.map((x) => [x.net, x.ohp, x.total])).toEqual([[35000, 2000, 37000], [-30000, -3000, -33000]]);
    expect(v.total).toBe(4000);
  });
  it('a "bill rate" that differs from the bill is refused', () => {
    const d = draft(); d.variations[0].items[0].rate = '1100';
    expect(valueVariations(boq, adj, d).errors.join(' ')).toMatch(/differs from the bill rate of A/);
  });
});

describe('interim valuation', () => {
  function withVal(ret = '10') {
    const d = draft();
    d.terms.retentionPct = ret;
    d.valuations = [{ ...emptyValuation(), no: '1', date: '2026-12-10',
      work: [{ code: 'A', qtyToDate: '50' }, { code: 'B', qtyToDate: '4' }],
      variations: [{ ref: 'V1', pctDone: '50' }],
      sums: [{ code: 'PC1', spentToDate: '40000', source: 'TEST invoice 77' }],
      materials: [{ description: 'TEST blocks', value: '5000', source: 'TEST delivery note 12' }],
      prelimsToDate: '10000', prelimsSource: 'TEST prelims schedule', previousPaid: '0' }];
    return d;
  }
  it('gross 198,300; retention 19,830; due 178,470; with VAT 207,025.20', () => {
    // work 110,000 + prelims 10,000 + O&P 12,000 + V1 18,500 + PC 40,000 + profit 2,000 + attendance 800 + materials 5,000
    const r = valuation(boq, adj, withVal(), 0);
    expect(r.errors).toEqual([]);
    expect([r.gross, r.retention, r.due, r.total]).toEqual([198300, 19830, 178470, 207025.2]);
  });
  it('retention is capped at the limit: 20 % of 198,300 = 39,660 > 5 % × 474,625 = 23,731.25', () => {
    expect(valuation(boq, adj, withVal('20'), 0).retention).toBe(23731.25);
  });
  it('warns when work to date exceeds the bill quantity', () => {
    const d = withVal(); d.valuations[0].work[1].qtyToDate = '12';
    expect(valuation(boq, adj, d, 0).warnings.join(' ')).toMatch(/exceeds the bill quantity 10/);
  });
  it('refuses missing retention terms instead of assuming them', () => {
    const d = withVal(); d.terms.retentionPct = '';
    expect(valuation(boq, adj, d, 0).errors.join(' ')).toMatch(/Retention % is required/);
  });
});

describe('closing statement (draft final account)', () => {
  it('474,625 − 15,125 − 50,000 + 45,000 − 107,000 + 117,500 + 4,000 + 19,800 = 488,800; with VAT 567,008', () => {
    const d = draft();
    d.closing = { sumsActual: [{ code: 'PS1', actual: '45000', source: 'TEST account' }, { code: 'PC1', actual: '110000', source: 'TEST account' }], remeasure: [{ code: 'A', finalQty: '118', source: 'TEST remeasure sheet 3' }] };
    const r = closingStatement(boq, adj, d);
    expect(r.errors).toEqual([]);
    expect(r.lines.find((l) => l.label === 'Adjusted sum before VAT')!.amount).toBe(488800);
    expect(r.total).toBe(567008);
    expect(r.warnings.join(' ')).toMatch(/A is both remeasured and in a variation/);
  });
  it('with nothing changed, it equals the contract sum less the contingency and its O&P', () => {
    const d = draft(); d.variations = [];
    d.closing = { sumsActual: [{ code: 'PS1', actual: '50000', source: 'TEST' }, { code: 'PC1', actual: '100000', source: 'TEST' }], remeasure: [] };
    const r = closingStatement(boq, adj, d);
    expect(r.lines.find((l) => l.label === 'Adjusted sum before VAT')!.amount).toBe(474625 - 15125);
  });
  it('every sum needs its actual expenditure', () => {
    const d = draft();
    expect(closingStatement(boq, adj, d).errors.join(' ')).toMatch(/Sum PS1: enter the actual expenditure/);
  });
});

// ---------------------------------------------------------------- saved file and panel
import { createElement } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { contractFromJson, contractHasWork, ContractFileError } from '@/lib/qs/contract';
import ContractPanel, { statementCsv } from '@/components/qs/ContractPanel';

describe('contract section in the project file', () => {
  it('round-trips exactly and refuses extra fields, wrong types and unknown choices', () => {
    const d = draft();
    expect(contractFromJson(JSON.parse(JSON.stringify(d)))).toEqual(d);
    expect(() => contractFromJson({ ...d, approvedBy: 'x' })).toThrow(ContractFileError);
    const wrongType = JSON.parse(JSON.stringify(d)); wrongType.sums[0].amount = 50000;
    expect(() => contractFromJson(wrongType)).toThrow(/contract.sums\[0\].amount is not text/);
    const wrongChoice = JSON.parse(JSON.stringify(d)); wrongChoice.variations[0].items[0].basis = 'guess';
    expect(() => contractFromJson(wrongChoice)).toThrow(/basis is not an allowed value/);
  });
  it('an untouched section is not work', () => {
    expect(contractHasWork(emptyContract())).toBe(false);
    expect(contractHasWork(draft())).toBe(true);
  });
});

describe('statement CSV', () => {
  it('keeps negative amounts as numbers and neutralises formula-like text', () => {
    const csv = statementCsv('TEST', { lines: [{ label: '=HYPERLINK("x")', amount: -15125, basis: '-note' }], total: 1, errors: [], warnings: [], basis: [] });
    expect(csv).toContain('"-15125.00"');
    expect(csv).toContain(`"'=HYPERLINK(""x"")"`);
    expect(csv).toContain(`"'-note"`);
    expect(csv.split('\r\n')[0]).toMatch(/DRAFT/);
  });
});

describe('Contract panel', () => {
  it('shows the contract sum for a complete bill and refuses an incomplete one', () => {
    const { rerender } = render(createElement(ContractPanel, { boq, adj, value: draft(), onChange: () => {} }));
    fireEvent.click(screen.getByRole('button', { name: /Contract: sums, variations/ }));
    expect(screen.getByTestId('statement-contract-sum').textContent).toContain('550,565.00');
    expect(screen.getByTestId('statement-variations').textContent).toContain('4,000.00');
    const open = buildBoq([{ ...items[0], rate: null }], new Map(), adj, 'A');
    rerender(createElement(ContractPanel, { boq: open, adj, value: draft(), onChange: () => {} }));
    expect(screen.getByTestId('statement-contract-sum').textContent).toMatch(/bill is incomplete/);
  });
});
