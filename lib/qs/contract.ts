/**
 * Building Suite Pro: contract sums, variations, interim valuations and the
 * closing statement (draft final account) (Stage 4, 2026-12-11).
 *
 * Works from a COMPLETE bill (lib/qs/boq). Every amount is entered with its
 * source. The terms are not defaulted: retention, its limit and VAT come from
 * the contract and the bill. Everything here is a DRAFT for a quantity
 * surveyor. Nothing is certified.
 *
 * Rules applied, stated on every statement:
 * 1. Contract sum (excl. VAT) = bill subtotal before VAT (measured works +
 *    preliminaries + contingency + overheads & profit) + provisional sums
 *    + prime cost sums + the contractor's profit on each PC sum + attendance.
 *    VAT at the bill's rate.
 * 2. Bill rates in this workbench exclude the bill-level overheads & profit
 *    (O&P) percentage. Work valued at bill or pro-rata rates therefore carries
 *    that percentage. Star rates and dayworks are taken as agreed, inclusive.
 * 3. Interim valuation, gross =
 *      measured work to date × bill rates, plus preliminaries to date, with O&P added
 *      + variations × % complete
 *      + provisional sum spend to date
 *      + PC spend to date with the tendered profit %, and attendance pro rata
 *      + materials on site.
 *    Retention = gross × retention %, capped at the limit % of the contract
 *    sum (excl. VAT). Due = gross − retention − amounts previously paid. VAT
 *    is added on the amount due.
 * 4. Closing statement = contract sum (excl. VAT)
 *      − contingency and its O&P (a client reserve, not earned)
 *      − all PS and PC sums as tendered (with profit and attendance)
 *      + actual PS spend, and actual PC spend with tendered profit % and attendance
 *      + all variations
 *      + remeasurement (final qty − bill qty) × bill rate, with O&P added
 *    VAT is added.
 */
import type { Boq, Adjustments } from './boq';
import { roundMoney } from './rateBuildUp';

export const CONTRACT_ENGINE_VERSION = 'qs-contract 1.0.0 (2026-12-11)';
const money = roundMoney;

export type SumKind = 'provisional' | 'prime-cost';
export type RateBasis = 'bill rate' | 'pro-rata' | 'star rate' | 'daywork';
export const RATE_BASES: RateBasis[] = ['bill rate', 'pro-rata', 'star rate', 'daywork'];

// ---------------------------------------------------------------- drafts (as typed; strings)
export interface SumDraft { code: string; kind: SumKind | ''; description: string; amount: string; source: string; profitPct: string; attendance: string }
export interface VarItemDraft { code: string; description: string; unit: string; qtyChange: string; rate: string; basis: RateBasis | ''; rateSource: string }
export interface VariationDraft { ref: string; date: string; instructedBy: string; description: string; items: VarItemDraft[] }
export interface WorkDoneDraft { code: string; qtyToDate: string }
export interface VarDoneDraft { ref: string; pctDone: string }
export interface SumSpentDraft { code: string; spentToDate: string; source: string }
export interface MaterialDraft { description: string; value: string; source: string }
export interface ValuationDraft { no: string; date: string; work: WorkDoneDraft[]; variations: VarDoneDraft[]; sums: SumSpentDraft[]; materials: MaterialDraft[]; prelimsToDate: string; prelimsSource: string; previousPaid: string }
export interface RemeasureDraft { code: string; finalQty: string; source: string }
export interface SumActualDraft { code: string; actual: string; source: string }
export interface ContractDraft {
  sums: SumDraft[];
  terms: { retentionPct: string; retentionLimitPct: string; source: string };
  variations: VariationDraft[];
  valuations: ValuationDraft[];
  closing: { remeasure: RemeasureDraft[]; sumsActual: SumActualDraft[] };
}
export const emptySum = (): SumDraft => ({ code: '', kind: '', description: '', amount: '', source: '', profitPct: '', attendance: '' });
export const emptyVarItem = (): VarItemDraft => ({ code: '', description: '', unit: '', qtyChange: '', rate: '', basis: '', rateSource: '' });
export const emptyVariation = (): VariationDraft => ({ ref: '', date: '', instructedBy: '', description: '', items: [emptyVarItem()] });
export const emptyWorkDone = (): WorkDoneDraft => ({ code: '', qtyToDate: '' });
export const emptyVarDone = (): VarDoneDraft => ({ ref: '', pctDone: '' });
export const emptySumSpent = (): SumSpentDraft => ({ code: '', spentToDate: '', source: '' });
export const emptyMaterial = (): MaterialDraft => ({ description: '', value: '', source: '' });
export const emptyValuation = (): ValuationDraft => ({ no: '', date: '', work: [], variations: [], sums: [], materials: [], prelimsToDate: '', prelimsSource: '', previousPaid: '' });
export const emptyRemeasure = (): RemeasureDraft => ({ code: '', finalQty: '', source: '' });
export const emptySumActual = (): SumActualDraft => ({ code: '', actual: '', source: '' });
export const emptyContract = (): ContractDraft => ({ sums: [], terms: { retentionPct: '', retentionLimitPct: '', source: '' }, variations: [], valuations: [], closing: { remeasure: [], sumsActual: [] } });

// ---------------------------------------------------------------- parsing helpers (collect errors, never default)
class Errs {
  list: string[] = [];
  num(label: string, s: string, min: number, max: number): number {
    const t = s.trim();
    if (t === '') { this.list.push(`${label} is required`); return NaN; }
    const n = Number(t);
    if (!Number.isFinite(n)) { this.list.push(`${label}: "${s}" is not a number`); return NaN; }
    if (!(n >= min && n <= max)) { this.list.push(`${label} = ${n} is outside ${min}–${max}`); return NaN; }
    return n;
  }
  text(label: string, s: string): string { const t = s.trim(); if (!t) this.list.push(`${label} is required`); return t; }
  date(label: string, s: string): string { const t = s.trim(); if (!/^\d{4}-\d{2}-\d{2}$/.test(t) || Number.isNaN(Date.parse(t))) this.list.push(`${label}: give the date as YYYY-MM-DD`); return t; }
}
const BIG = 1e13;

export interface Line { label: string; amount: number; basis: string }
export interface Statement { lines: Line[]; total: number | null; errors: string[]; warnings: string[]; basis: string[] }

function billReady(boq: Boq | null, adj: Adjustments | null): string | null {
  if (!boq || !adj || boq.grandTotal === null || boq.subtotalBeforeVat === null) return 'The bill is incomplete: every item needs a rate and every adjustment a value before contract sums can be worked out.';
  return null;
}

// ---------------------------------------------------------------- sums
export interface SumValue { code: string; kind: SumKind; description: string; amount: number; profitPct: number; profit: number; attendance: number; total: number; source: string }
export function parseSums(sums: SumDraft[], e: Errs): SumValue[] {
  const seen = new Set<string>();
  return sums.map((s, i) => {
    const tag = `Sum ${s.code || i + 1}`;
    const code = e.text(`${tag}: code`, s.code);
    if (code && seen.has(code)) e.list.push(`${tag}: code repeated`);
    seen.add(code);
    if (s.kind !== 'provisional' && s.kind !== 'prime-cost') e.list.push(`${tag}: choose provisional sum or prime cost sum`);
    e.text(`${tag}: description`, s.description);
    const amount = e.num(`${tag}: amount (KES)`, s.amount, 0, BIG);
    e.text(`${tag}: source of the amount`, s.source);
    let profit = 0, attendance = 0, pct = 0;
    if (s.kind === 'prime-cost') {
      pct = e.num(`${tag}: contractor's profit %`, s.profitPct, 0, 100);
      attendance = e.num(`${tag}: attendance (KES)`, s.attendance, 0, BIG);
      profit = money(amount * pct / 100);
    } else if (s.profitPct.trim() || s.attendance.trim()) e.list.push(`${tag}: profit and attendance apply to prime cost sums only`);
    return { code, kind: s.kind as SumKind, description: s.description.trim(), amount, profitPct: pct, profit, attendance, total: money(amount + profit + attendance), source: s.source.trim() };
  });
}

// ---------------------------------------------------------------- contract sum
export function contractSum(boq: Boq | null, adj: Adjustments | null, d: ContractDraft): Statement & { beforeVat: number | null; sums: SumValue[] } {
  const e = new Errs();
  const notReady = billReady(boq, adj);
  const sums = parseSums(d.sums, e);
  const basis = ['Contract sum (excl. VAT) = bill subtotal before VAT + provisional sums + prime cost sums + profit on PC sums + attendance', `VAT at the bill rate${adj ? ` (${adj.vat.pct} % from ${adj.vat.effectiveFrom})` : ''}`];
  if (notReady) return { lines: [], total: null, beforeVat: null, sums, errors: [notReady, ...e.list], warnings: [], basis };
  const lines: Line[] = [{ label: 'Bill subtotal before VAT (measured works, preliminaries, contingency, O&P)', amount: boq!.subtotalBeforeVat!, basis: `bill revision ${boq!.revision}` }];
  for (const s of sums) {
    lines.push({ label: `${s.kind === 'provisional' ? 'Provisional sum' : 'Prime cost sum'} ${s.code}: ${s.description}`, amount: s.amount, basis: s.source });
    if (s.kind === 'prime-cost') {
      lines.push({ label: `  Profit on ${s.code}`, amount: s.profit, basis: `${s.profitPct} % of ${s.amount}` });
      lines.push({ label: `  Attendance on ${s.code}`, amount: s.attendance, basis: 'as tendered' });
    }
  }
  if (e.list.length) return { lines, total: null, beforeVat: null, sums, errors: e.list, warnings: [], basis };
  const beforeVat = money(lines.reduce((a, l) => a + l.amount, 0));
  const vat = money(beforeVat * adj!.vat.pct / 100);
  lines.push({ label: 'Contract sum before VAT', amount: beforeVat, basis: 'sum of the above' }, { label: `VAT ${adj!.vat.pct} %`, amount: vat, basis: `from ${adj!.vat.effectiveFrom}` });
  return { lines, total: money(beforeVat + vat), beforeVat, sums, errors: [], warnings: [], basis };
}

// ---------------------------------------------------------------- variations
export interface VariationValue { ref: string; date: string; description: string; net: number; ohp: number; total: number; items: Array<{ code: string; amount: number; basis: string }> }
export function valueVariations(boq: Boq | null, adj: Adjustments | null, d: ContractDraft): { variations: VariationValue[]; errors: string[]; warnings: string[]; total: number | null } {
  const e = new Errs();
  const notReady = billReady(boq, adj);
  if (notReady) return { variations: [], errors: [notReady], warnings: [], total: null };
  const warnings: string[] = [];
  const lines = new Map(boq!.lines.map((l) => [l.code, l]));
  const refs = new Set<string>();
  const ohpPct = adj!.overheadsProfitPct;
  const variations = d.variations.map((v, i) => {
    const tag = `Variation ${v.ref || i + 1}`;
    const ref = e.text(`${tag}: reference`, v.ref);
    if (ref && refs.has(ref)) e.list.push(`${tag}: reference repeated`);
    refs.add(ref);
    const date = e.date(`${tag}: date`, v.date);
    e.text(`${tag}: instructed by`, v.instructedBy);
    e.text(`${tag}: description`, v.description);
    if (!v.items.length) e.list.push(`${tag}: add at least one item`);
    let withOhp = 0, inclusive = 0;
    const items = v.items.map((it, k) => {
      const t = `${tag} item ${k + 1}`;
      const qty = e.num(`${t}: quantity added (+) or omitted (−)`, it.qtyChange, -BIG, BIG);
      if (qty === 0) e.list.push(`${t}: the quantity change is zero`);
      const rate = e.num(`${t}: rate (KES)`, it.rate, 0, BIG);
      if (!RATE_BASES.includes(it.basis as RateBasis)) e.list.push(`${t}: choose the rate basis`);
      e.text(`${t}: rate source`, it.rateSource);
      e.text(`${t}: unit`, it.unit);
      if (it.basis === 'bill rate') {
        const l = lines.get(it.code.trim());
        if (!l) e.list.push(`${t}: "bill rate" needs the code of a bill item (${it.code || 'none given'})`);
        else {
          if (l.unit !== it.unit.trim()) e.list.push(`${t}: unit ${it.unit} differs from bill item ${l.code} (${l.unit})`);
          if (l.rate !== rate) e.list.push(`${t}: rate ${rate} differs from the bill rate of ${l.code} (${l.rate}); use pro-rata or star rate for a different rate`);
        }
      } else e.text(`${t}: description`, it.description);
      const amount = money(qty * rate);
      if (it.basis === 'bill rate' || it.basis === 'pro-rata') withOhp += amount; else inclusive += amount;
      return { code: it.code.trim(), amount, basis: `${qty} ${it.unit} × ${rate} (${it.basis}; ${it.rateSource})` };
    });
    const ohp = money(withOhp * ohpPct / 100);
    const net = money(withOhp + inclusive);
    return { ref, date, description: v.description.trim(), net, ohp, total: money(net + ohp), items };
  });
  if (e.list.length) return { variations, errors: e.list, warnings, total: null };
  return { variations, errors: [], warnings, total: money(variations.reduce((a, v) => a + v.total, 0)) };
}

// ---------------------------------------------------------------- interim valuation
export function valuation(boq: Boq | null, adj: Adjustments | null, d: ContractDraft, index: number): Statement & { gross: number | null; retention: number | null; due: number | null } {
  const e = new Errs();
  const warnings: string[] = [];
  const cs = contractSum(boq, adj, d);
  const vs = valueVariations(boq, adj, d);
  const v = d.valuations[index];
  const basis = [
    'Gross = (measured work to date × bill rates + preliminaries to date) × (1 + O&P %) + variations × % complete + PS/PC spend to date (PC with tendered profit %, attendance pro rata) + materials on site',
    'Retention = gross × retention %, capped at the limit % of the contract sum (excl. VAT)',
    'Due = gross − retention − amounts previously paid; VAT added on the amount due',
  ];
  const fail = (errs: string[]) => ({ lines: [], total: null, gross: null, retention: null, due: null, errors: errs, warnings, basis });
  if (!v) return fail(['No such valuation']);
  if (cs.errors.length || cs.beforeVat === null) return fail(['Contract sum: ' + cs.errors.join('; ')]);
  if (vs.errors.length) return fail(['Variations: ' + vs.errors.join('; ')]);
  const ret = e.num('Retention %', d.terms.retentionPct, 0, 100);
  const limit = e.num('Retention limit (% of contract sum)', d.terms.retentionLimitPct, 0, 100);
  e.text('Retention terms: source (contract clause)', d.terms.source);
  const tag = `Valuation ${v.no || index + 1}`;
  e.text(`${tag}: number`, v.no);
  e.date(`${tag}: date`, v.date);
  const lines: Line[] = [];
  const bill = new Map(boq!.lines.map((l) => [l.code, l]));
  const ohpPct = adj!.overheadsProfitPct;
  let work = 0;
  const seenWork = new Set<string>();
  for (const [k, w] of v.work.entries()) {
    const l = bill.get(w.code.trim());
    if (!l) { e.list.push(`${tag} work row ${k + 1}: ${w.code || 'no code'} is not a bill item`); continue; }
    if (seenWork.has(l.code)) e.list.push(`${tag}: bill item ${l.code} entered twice`);
    seenWork.add(l.code);
    const q = e.num(`${tag} ${l.code}: quantity to date`, w.qtyToDate, 0, BIG);
    if (q > l.quantity) warnings.push(`${l.code}: ${q} ${l.unit} to date exceeds the bill quantity ${l.quantity}; remeasure in the closing statement or issue a variation.`);
    const a = money(q * (l.rate ?? 0));
    work += a;
    lines.push({ label: `${l.code} ${l.description}`, amount: a, basis: `${q} ${l.unit} × ${l.rate}` });
  }
  let prelims = 0;
  if (v.prelimsToDate.trim() || v.prelimsSource.trim()) {
    prelims = e.num(`${tag}: preliminaries to date (KES)`, v.prelimsToDate, 0, BIG);
    e.text(`${tag}: preliminaries source`, v.prelimsSource);
    if (prelims > (boq!.preliminaries ?? 0)) warnings.push(`Preliminaries to date ${prelims} exceed the bill preliminaries ${boq!.preliminaries}.`);
    lines.push({ label: 'Preliminaries to date', amount: prelims, basis: v.prelimsSource.trim() });
  }
  const ohp = money((work + prelims) * ohpPct / 100);
  lines.push({ label: `Overheads & profit ${ohpPct} % on work and preliminaries to date`, amount: ohp, basis: 'bill-level percentage' });
  const vmap = new Map(vs.variations.map((x) => [x.ref, x]));
  for (const x of v.variations) {
    const vv = vmap.get(x.ref.trim());
    if (!vv) { e.list.push(`${tag}: variation ${x.ref || '(none)'} is not in the variation register`); continue; }
    const pct = e.num(`${tag} ${vv.ref}: % complete`, x.pctDone, 0, 100);
    lines.push({ label: `Variation ${vv.ref}: ${vv.description}`, amount: money(vv.total * pct / 100), basis: `${pct} % of ${vv.total}` });
  }
  const smap = new Map(cs.sums.map((s) => [s.code, s]));
  for (const x of v.sums) {
    const s = smap.get(x.code.trim());
    if (!s) { e.list.push(`${tag}: sum ${x.code || '(none)'} is not in the contract sums`); continue; }
    const spent = e.num(`${tag} ${s.code}: spend to date (KES)`, x.spentToDate, 0, BIG);
    e.text(`${tag} ${s.code}: source (invoice / account)`, x.source);
    lines.push({ label: `${s.kind === 'provisional' ? 'PS' : 'PC'} ${s.code} spend to date`, amount: spent, basis: x.source.trim() });
    if (s.kind === 'prime-cost') {
      lines.push({ label: `  Profit on ${s.code}`, amount: money(spent * s.profitPct / 100), basis: `${s.profitPct} % as tendered` });
      lines.push({ label: `  Attendance on ${s.code} (pro rata)`, amount: s.amount ? money(s.attendance * Math.min(1, spent / s.amount)) : 0, basis: `${s.attendance} × min(1, spend ÷ ${s.amount})` });
    }
  }
  for (const [k, m] of v.materials.entries()) {
    const val = e.num(`${tag} materials row ${k + 1}: value (KES)`, m.value, 0, BIG);
    e.text(`${tag} materials row ${k + 1}: description`, m.description);
    e.text(`${tag} materials row ${k + 1}: source (delivery note / invoice)`, m.source);
    lines.push({ label: `Materials on site: ${m.description.trim()}`, amount: val, basis: m.source.trim() });
  }
  const prev = e.num(`${tag}: amounts previously paid (KES)`, v.previousPaid, 0, BIG);
  if (e.list.length) return { lines, total: null, gross: null, retention: null, due: null, errors: e.list, warnings, basis };
  const gross = money(lines.reduce((a, l) => a + l.amount, 0));
  const retention = money(Math.min(gross * ret / 100, cs.beforeVat * limit / 100));
  const due = money(gross - retention - prev);
  if (due < 0) warnings.push(`The amount due is negative (${due}): payments to date exceed the value of work less retention.`);
  const vat = money(due * adj!.vat.pct / 100);
  lines.push(
    { label: 'Gross valuation', amount: gross, basis: 'sum of the above' },
    { label: `Less retention ${ret} % (limit ${limit} % of ${cs.beforeVat})`, amount: -retention, basis: d.terms.source.trim() },
    { label: 'Less amounts previously paid', amount: -prev, basis: 'as entered' },
    { label: 'Amount due before VAT', amount: due, basis: '' },
    { label: `VAT ${adj!.vat.pct} %`, amount: vat, basis: `from ${adj!.vat.effectiveFrom}` },
  );
  return { lines, total: money(due + vat), gross, retention, due, errors: [], warnings, basis };
}

// ---------------------------------------------------------------- closing statement (draft final account)
export function closingStatement(boq: Boq | null, adj: Adjustments | null, d: ContractDraft): Statement {
  const e = new Errs();
  const warnings: string[] = [];
  const cs = contractSum(boq, adj, d);
  const vs = valueVariations(boq, adj, d);
  const basis = [
    'Contract sum (excl. VAT) − contingency and its O&P − PS/PC sums as tendered + actual PS/PC (PC with tendered profit % and attendance) + variations + remeasurement × (1 + O&P %); VAT added',
  ];
  if (cs.errors.length || cs.beforeVat === null) return { lines: [], total: null, errors: ['Contract sum: ' + cs.errors.join('; ')], warnings, basis };
  if (vs.errors.length) return { lines: [], total: null, errors: ['Variations: ' + vs.errors.join('; ')], warnings, basis };
  const ohpPct = adj!.overheadsProfitPct;
  const lines: Line[] = [{ label: 'Contract sum before VAT', amount: cs.beforeVat, basis: 'contract sum statement' }];
  const cont = boq!.contingency ?? 0;
  if (cont) lines.push({ label: 'Less contingency (client reserve) and its O&P', amount: -money(cont * (1 + ohpPct / 100)), basis: `${cont} × (1 + ${ohpPct} %)` });
  const actual = new Map<string, { v: number; src: string }>();
  for (const [k, x] of d.closing.sumsActual.entries()) {
    const code = x.code.trim();
    if (!cs.sums.some((s) => s.code === code)) { e.list.push(`Actual sum row ${k + 1}: ${code || '(none)'} is not in the contract sums`); continue; }
    if (actual.has(code)) e.list.push(`Actual sum ${code} entered twice`);
    actual.set(code, { v: e.num(`Actual ${code} (KES)`, x.actual, 0, BIG), src: e.text(`Actual ${code}: source (final account / invoices)`, x.source) });
  }
  for (const s of cs.sums) {
    lines.push({ label: `Less ${s.kind === 'provisional' ? 'PS' : 'PC'} ${s.code} as tendered`, amount: -s.total, basis: s.kind === 'prime-cost' ? `${s.amount} + profit ${s.profit} + attendance ${s.attendance}` : `${s.amount}` });
    const a = actual.get(s.code);
    if (!a) { e.list.push(`Sum ${s.code}: enter the actual expenditure (0 if not spent)`); continue; }
    lines.push({ label: `Add ${s.code} actual`, amount: a.v, basis: a.src });
    if (s.kind === 'prime-cost') {
      lines.push({ label: `  Profit on ${s.code} actual`, amount: money(a.v * s.profitPct / 100), basis: `${s.profitPct} % as tendered` }, { label: `  Attendance on ${s.code}`, amount: s.attendance, basis: 'as tendered' });
    }
  }
  for (const v of vs.variations) lines.push({ label: `Variation ${v.ref}: ${v.description}`, amount: v.total, basis: `net ${v.net} + O&P ${v.ohp}` });
  const bill = new Map(boq!.lines.map((l) => [l.code, l]));
  const varied = new Set(vs.variations.flatMap((v) => v.items.map((i) => i.code)).filter(Boolean));
  const seen = new Set<string>();
  for (const [k, r] of d.closing.remeasure.entries()) {
    const l = bill.get(r.code.trim());
    if (!l) { e.list.push(`Remeasure row ${k + 1}: ${r.code || '(none)'} is not a bill item`); continue; }
    if (seen.has(l.code)) e.list.push(`Remeasure: ${l.code} entered twice`);
    seen.add(l.code);
    if (varied.has(l.code)) warnings.push(`${l.code} is both remeasured and in a variation: check it is not counted twice.`);
    const q = e.num(`Remeasure ${l.code}: final quantity`, r.finalQty, 0, BIG);
    e.text(`Remeasure ${l.code}: source`, r.source);
    const diff = money((q - l.quantity) * (l.rate ?? 0));
    lines.push({ label: `Remeasure ${l.code} ${l.description}`, amount: money(diff * (1 + ohpPct / 100)), basis: `(${q} − ${l.quantity}) ${l.unit} × ${l.rate} × (1 + ${ohpPct} %)` });
  }
  if (e.list.length) return { lines, total: null, errors: e.list, warnings, basis };
  const beforeVat = money(lines.reduce((a, l) => a + l.amount, 0));
  const vat = money(beforeVat * adj!.vat.pct / 100);
  lines.push({ label: 'Adjusted sum before VAT', amount: beforeVat, basis: 'sum of the above' }, { label: `VAT ${adj!.vat.pct} %`, amount: vat, basis: `from ${adj!.vat.effectiveFrom}` });
  return { lines, total: money(beforeVat + vat), errors: [], warnings, basis };
}

// ---------------------------------------------------------------- saved-file validation (strict; used by lib/qs/project)
/** Shape by example: arrays hold one element template. */
const TEMPLATE = {
  sums: [emptySum()],
  terms: emptyContract().terms,
  variations: [{ ...emptyVariation(), items: [emptyVarItem()] }],
  valuations: [{ ...emptyValuation(), work: [emptyWorkDone()], variations: [emptyVarDone()], sums: [emptySumSpent()], materials: [emptyMaterial()] }],
  closing: { remeasure: [emptyRemeasure()], sumsActual: [emptySumActual()] },
};
const CHOICES: Record<string, readonly string[]> = { kind: ['', 'provisional', 'prime-cost'], basis: ['', ...RATE_BASES] };
export class ContractFileError extends Error {}
function check(v: unknown, t: unknown, path: string): unknown {
  const fail = (what: string): never => { throw new ContractFileError(`${path} ${what}`); };
  if (Array.isArray(t)) {
    if (!Array.isArray(v)) return fail('is not a list');
    if (v.length > 2000) return fail('is too long');
    return v.map((x, i) => check(x, t[0], `${path}[${i}]`));
  }
  if (typeof t === 'string') {
    if (typeof v !== 'string') return fail('is not text');
    if (v.length > 2000) return fail('is too long');
    return v;
  }
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return fail('is not an object');
  const o = v as Record<string, unknown>, tt = t as Record<string, unknown>;
  const extra = Object.keys(o).filter((k) => !(k in tt));
  if (extra.length) return fail(`has fields this format does not have (${extra.join(', ')})`);
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(tt)) {
    if (!(k in o)) return fail(`is missing ${k}`);
    out[k] = check(o[k], tt[k], `${path}.${k}`);
    if (k in CHOICES && typeof tt[k] === 'string' && !CHOICES[k].includes(out[k] as string)) return fail(`.${k} is not an allowed value`);
  }
  return out;
}
/** Validates a saved contract section: exactly the fields above, text values only, allowed choices only. */
export function contractFromJson(v: unknown): ContractDraft { return check(v, TEMPLATE, 'contract') as ContractDraft; }
/** True when the user has entered anything (an untouched section is not saved). */
export function contractHasWork(d: ContractDraft): boolean { return JSON.stringify(d) !== JSON.stringify(emptyContract()); }
