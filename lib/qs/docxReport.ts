/**
 * Building Suite Pro: Word (.docx) report and extraction report (Stage 8 follow-up, 2026-12-11).
 *
 * The Word report carries the same content as the PDF report (lib/qs/pdfReport.ts): DRAFT notice,
 * price status, the bill by section with each line's quantity, rate and price sources, rate
 * build-ups, the summary, and an appendix listing every measurement taken (the extraction report).
 * It is generated in the browser with the `docx` library: nothing is uploaded.
 *
 * The extraction report lists each take-off measurement with its sheet, kind, gross, deductions and
 * net quantity, how its points were placed (snapped to drawing geometry or free clicks), who took it
 * and when, and which bill items use it. Measurements used by no bill item are marked, so nothing
 * measured is silently left out of the bill.
 */
import { AlignmentType, Document, HeadingLevel, Packer, Paragraph, Table, TableCell, TableRow, TextRun, WidthType } from 'docx';
import { DRAFT_NOTICE, PRELIMINARY_NOTICE, incompleteNotice, type Boq } from './boq';
import type { ItemDraft } from './project';
import { TIER_SHORT } from './rateBuildUp';
import type { Measurement, Quantity } from './takeoff';

export const DOCX_REPORT_VERSION = 'qs-docx-report 1.0.0 (2026-12-11)';

const money = (x: number) => Math.round(x * 100) / 100;
const kes = (x: number | null) => (x === null ? '—' : x.toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
const q3 = (x: number) => x.toLocaleString('en-KE', { maximumFractionDigits: 3 });

// ---------------------------------------------------------------- extraction report
export interface ExtractionRow {
  id: string; sheet: string; kind: string; label: string; unit: string;
  gross: number; deductions: number; net: number;
  placement: string; takenBy: string; at: string; revision: string; usedBy: string[];
}

/** Measurement ids an item uses: its direct link, and every take-off id held in a Trades form (keys ending in "Id"). */
export function measurementIdsOf(it: ItemDraft): string[] {
  const ids = new Set<string>();
  if (it.measurementId) ids.add(it.measurementId);
  const walk = (v: unknown, key: string, depth: number) => {
    if (depth > 6 || v === null || v === undefined) return;
    if (typeof v === 'string') { if (/Id$/.test(key) && v) ids.add(v); return; }
    if (Array.isArray(v)) { v.forEach((x) => walk(x, key, depth + 1)); return; }
    if (typeof v === 'object') for (const [k, x] of Object.entries(v as Record<string, unknown>)) walk(x, k, depth + 1);
  };
  if (it.trade) walk(it.trade.form, '', 0);
  return [...ids];
}

export function extractionRows(ms: Measurement[], quantities: Map<string, Quantity>, items: ItemDraft[]): ExtractionRow[] {
  const used = new Map<string, string[]>();
  const known = new Set(ms.map((m) => m.id));
  for (const it of items) for (const id of measurementIdsOf(it)) if (known.has(id)) used.set(id, [...new Set([...(used.get(id) ?? []), it.code || '(no code)'])]);
  return ms.map((m) => {
    const q = quantities.get(m.id);
    const snaps = m.snaps ?? [];
    const snapped = snaps.filter((s) => s !== 'none').length;
    const placement = snaps.length ? `${snapped} of ${snaps.length} point(s) snapped to drawing geometry` : `${m.points.length} point(s), placement not recorded`;
    return {
      id: m.id, sheet: m.sheetId, kind: m.kind, label: m.label, unit: q?.unit ?? '',
      gross: q?.gross ?? 0, deductions: q?.deductions ?? 0, net: q?.net ?? 0,
      placement, takenBy: m.user, at: m.at, revision: m.revision, usedBy: used.get(m.id) ?? [],
    };
  });
}

const csvCell = (v: unknown) => {
  const s = String(v ?? '');
  // Formula injection guard as in the other CSV exports: a leading = + - @ is neutralised.
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

export function extractionCsv(rows: ExtractionRow[]): string {
  const head = ['Measurement', 'Sheet', 'Kind', 'Label', 'Unit', 'Gross', 'Deductions', 'Net', 'Placement', 'Taken by', 'At', 'Revision', 'Used by bill items'];
  const body = rows.map((r) => [r.id, r.sheet, r.kind, r.label, r.unit, r.gross.toFixed(3), r.deductions.toFixed(3), r.net.toFixed(3), r.placement, r.takenBy, r.at, r.revision, r.usedBy.length ? r.usedBy.join(' ') : 'NOT USED IN THE BILL']);
  return [head, ...body].map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

// ---------------------------------------------------------------- Word report
const P = (text: string, opts: { bold?: boolean; color?: string; size?: number } = {}) =>
  new Paragraph({ children: [new TextRun({ text, bold: opts.bold, color: opts.color, size: opts.size })] });
const cell = (text: string, opts: { bold?: boolean; right?: boolean; span?: number } = {}) =>
  new TableCell({ columnSpan: opts.span, children: text.split('\n').map((t) => new Paragraph({ alignment: opts.right ? AlignmentType.RIGHT : AlignmentType.LEFT, children: [new TextRun({ text: t, bold: opts.bold, size: 16 })] })) });
const table = (rows: TableRow[]) => new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows });

export interface DocxMeta { project: string; preparedBy: string; date: string; drawings?: string[] }

export function boqDocument(boq: Boq, meta: DocxMeta, extraction?: ExtractionRow[]): Document {
  const incomplete = incompleteNotice(boq);
  const out: Array<Paragraph | Table> = [
    new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun(`DRAFT Bill of Quantities: ${meta.project}`)] }),
    P(`Revision ${boq.revision} · prepared by ${meta.preparedBy} · ${meta.date}`),
    P(DRAFT_NOTICE, { bold: true, color: 'B45309' }),
  ];
  if (boq.priceStatus.notice) out.push(P(boq.priceStatus.notice, { color: 'B45309' }));
  if (incomplete) { out.push(P(incomplete, { bold: true, color: 'B91C1C' })); for (const e of boq.errors) out.push(P(`Error: ${e}`, { color: 'B91C1C' })); }
  if (meta.drawings?.length) out.push(P(`Measured from: ${meta.drawings.join('; ')}`));

  for (const s of boq.sections) {
    const lines = boq.lines.filter((l) => l.section === s.section);
    const priced = money(lines.reduce((a, l) => a + (l.amount ?? 0), 0));
    out.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(s.section)] }));
    out.push(table([
      new TableRow({ tableHeader: true, children: ['Item', 'Unit', 'Quantity', 'Rate (KES)', 'Amount (KES)'].map((h, i) => cell(h, { bold: true, right: i >= 2 })) }),
      ...lines.map((l) => new TableRow({ children: [
        cell(`${l.code}  ${l.description}\nQuantity: ${l.quantitySource}\nRate: ${l.rateNote}\nPrice status: ${l.tierNote}`),
        cell(l.unit), cell(q3(l.quantity), { right: true }), cell(kes(l.rate), { right: true }), cell(l.amount === null ? 'rate required' : kes(l.amount), { right: true }),
      ] })),
      new TableRow({ children: [
        cell(s.unpriced ? `Subtotal: ${s.section} (priced items only — INCOMPLETE, ${s.unpriced} unpriced)` : `Subtotal: ${s.section}`, { bold: true, span: 4 }),
        cell(kes(s.unpriced ? priced : s.subtotal), { bold: true, right: true }),
      ] }),
    ]));
  }

  const built = boq.lines.filter((x) => x.buildUp);
  if (built.length) out.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun('Rate build-ups')] }));
  for (const l of built) {
    const b = l.buildUp!;
    const n2 = (x: number | null, d = 2) => (x === null ? '—' : x.toLocaleString('en-KE', { minimumFractionDigits: d, maximumFractionDigits: d }));
    const totals = b.rate === null
      ? [new TableRow({ children: [cell(`Build-up incomplete — rate required: ${[...b.errors, ...b.missing].join('; ')}`, { bold: true, span: 5 })] })]
      : [
        ...([['Materials', b.materials], ['Labour', b.labour], ['Plant', b.plant], ['Transport', b.transport], ['Net unit rate', b.net], [`Overheads & profit ${b.ohpPct} % (${b.ohpSource})`, b.ohp]] as Array<[string, number | null]>)
          .map(([t, v]) => new TableRow({ children: [cell(t, { span: 4 }), cell(n2(v), { right: true })] })),
        new TableRow({ children: [cell(`Unit rate per ${l.unit} (to the BOQ) — ${TIER_SHORT[b.tier!]}`, { bold: true, span: 4 }), cell(n2(b.rate), { bold: true, right: true })] }),
      ];
    out.push(P(`${l.code}: ${l.description} (per ${l.unit})`, { bold: true }));
    out.push(table([
      new TableRow({ tableHeader: true, children: ['Resource', 'Qty / unit', 'Price (KES)', 'Waste %', 'Amount (KES)'].map((h, i) => cell(h, { bold: true, right: i >= 1 })) }),
      ...b.lines.map((r) => new TableRow({ children: [
        cell(`${r.kind}: ${r.description} (${r.unit})\nPrice: ${r.source || '—'}, ${r.date || '—'}\nStatus: ${r.tier ? TIER_SHORT[r.tier] : TIER_SHORT.unpriced}`),
        cell(n2(r.quantity, 3), { right: true }), cell(r.price === null ? 'price required' : n2(r.price), { right: true }), cell(String(r.wastePct), { right: true }), cell(r.amount === null ? 'price required' : n2(r.amount), { right: true }),
      ] })),
      ...totals,
    ]));
  }

  out.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun('Summary')] }));
  const sum: Array<[string, string, boolean?]> = incomplete
    ? [['Priced items only (INCOMPLETE — not a bill total)', kes(boq.pricedSubtotal)], ['TOTAL: not available until every item is priced and every error is resolved', '—', true]]
    : [['Measured works', kes(boq.measuredWorks)], ['Preliminaries', kes(boq.preliminaries)], ['Contingency', kes(boq.contingency)], ['Overheads & profit', kes(boq.overheadsProfit)], ['Subtotal before VAT', kes(boq.subtotalBeforeVat)], ['VAT', kes(boq.vat)], ['TOTAL', kes(boq.grandTotal), true]];
  sum.push(
    [`Priced at verified EmersonEIMS rates (${boq.priceStatus.verifiedItems.length} item(s), before adjustments)`, kes(boq.priceStatus.verified)],
    [`Priced at indicative market rates, preliminary budget only (${boq.priceStatus.indicativeItems.length} item(s), before adjustments)`, kes(boq.priceStatus.indicative)],
    [`Unpriced, quotation required: ${boq.priceStatus.unpricedItems.length} item(s)${boq.priceStatus.unpricedItems.length ? ` (${boq.priceStatus.unpricedItems.join(', ')})` : ''}`, '—'],
  );
  out.push(table([
    new TableRow({ tableHeader: true, children: [cell('Summary', { bold: true }), cell('Amount (KES)', { bold: true, right: true })] }),
    ...sum.map(([t, v, b]) => new TableRow({ children: [cell(t, { bold: b }), cell(v, { bold: b, right: true })] })),
  ]));
  out.push(P(boq.priceStatus.preliminary ? PRELIMINARY_NOTICE : 'All items at verified rates. Still a DRAFT: not certified.', { bold: true }));
  if (!incomplete) for (const b of boq.basis) out.push(P(b));

  if (extraction) {
    out.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun('Appendix: extraction report (every measurement taken)')] }));
    const unused = extraction.filter((r) => !r.usedBy.length).length;
    out.push(P(`${extraction.length} measurement(s); ${unused} not used by any bill item${unused ? ' (check they are meant to be left out)' : ''}.`));
    out.push(table([
      new TableRow({ tableHeader: true, children: ['Measurement', 'Sheet / kind', 'Net (gross − deductions)', 'Placement', 'Taken', 'Used by'].map((h) => cell(h, { bold: true })) }),
      ...extraction.map((r) => new TableRow({ children: [
        cell(`${r.id}${r.label ? `\n${r.label}` : ''}`), cell(`${r.sheet}\n${r.kind}`),
        cell(`${q3(r.net)} ${r.unit}\n(${q3(r.gross)} − ${q3(r.deductions)})`, { right: true }), cell(r.placement), cell(`${r.takenBy}\n${r.at}\nrev ${r.revision}`),
        cell(r.usedBy.length ? r.usedBy.join(', ') : 'NOT USED IN THE BILL', { bold: !r.usedBy.length }),
      ] })),
    ]));
  }
  out.push(P(`${boq.version} · ${DOCX_REPORT_VERSION}`, { size: 14 }));
  out.push(P(DRAFT_NOTICE, { bold: true, color: 'B45309' }));
  return new Document({ creator: 'EmersonEIMS Building Suite Pro', title: `DRAFT BOQ ${meta.project}`, sections: [{ children: out }] });
}

/** Browser: a Blob ready to download. */
export async function boqToDocxBlob(boq: Boq, meta: DocxMeta, extraction?: ExtractionRow[]): Promise<Blob> {
  return Packer.toBlob(boqDocument(boq, meta, extraction));
}
