/**
 * Hub Quote/Audit Exporters
 * -------------------------
 * Pure functions that take an audit payload and produce a downloadable
 * file in the browser. jsPDF + ExcelJS are loaded via dynamic import so
 * they stay out of the initial Hub bundle (~250 KB combined).
 *
 * Every number is a verbatim copy of what the user entered or saw on screen.
 *
 * Changed 2026-12-06 (audit C5): the report used to be headed "Indicative quotation", said its
 * prices referenced "current Kenyan supplier RFQs and KEMSA / KPLC tariff bands", compared each
 * line with an unsourced "catalogue benchmark", and appended premium / balanced / budget
 * "alternative bills" (a ±18 % multiple of the quote naming tier-1 generator brands). None of
 * that had a source, and the generator brands named are not sold new by us. Withdrawn: the
 * benchmark columns, the variance figure and the tier section. The report is now headed as an
 * audit of the customer's own quote; where a line matches a sourced, dated market reference its
 * indicative range is printed with the citation; the methodology lines come from the tool.
 */

import { CONTACT } from '@/lib/constants/contact';

// ────────────────────────────────────────────────────────────────────
// Public payload shape
// ────────────────────────────────────────────────────────────────────

export interface ExportLine {
  ref: string;
  description: string;
  scope: string;          // human-readable label (e.g. "Generator")
  qty: number;
  unit?: string;          // optional ("m", "ea", ...)
  /** As quoted; null when the quote gives no price. */
  unitPriceKes: number | null;
  /** Indicative market reference text with its citation, where a sourced row applies. */
  marketReference?: string;
}

export interface ExportFinding {
  ref: string;
  severity: 'danger' | 'warning' | 'info' | 'success';
  rule: string;
  detail: string;
}

export interface ExportScopeRow {
  label: string;
  present: boolean;
  reason: string;          // why it matters when missing
  severity: 'danger' | 'warning' | 'info';
}

export interface ExportPayload {
  /** Document title — e.g. "Quotation Audit". */
  title: string;
  /** Optional client / project name. */
  project?: string;
  /** Optional reference number; auto-generated if omitted. */
  reference?: string;
  /** Optional preparedFor recipient (company, contact). */
  preparedFor?: string;
  lines: ExportLine[];
  findings: ExportFinding[];
  scopeCoverage: ExportScopeRow[];
  /** Pre-calculated totals so the exporter never re-derives them. */
  totalKes: number;
  unpricedLines: number;
  /** Project inputs used by the checks (label, value). */
  inputs?: Array<[string, string]>;
  /** How the checks were made, one sentence each. */
  methodology: string[];
}

const NOTICE_TITLE = 'Audit of a quotation you entered: not a price offer';
const NOTICE_TEXT =
  'This report checks the lines of a supplier’s quotation against engineering rules (ratings, cable and breaker sizes, ' +
  'voltages, missing items, wording). It is guidance, not a design or a quotation. Price notes appear only where a line ' +
  'matches a sourced, dated indicative market reference. For a firm price ask for a site survey and a written quotation.';

// ────────────────────────────────────────────────────────────────────
// Helpers
// ────────────────────────────────────────────────────────────────────

const KES = (n: number | null) =>
  n == null || !Number.isFinite(n) ? '—' : new Intl.NumberFormat('en-KE', { maximumFractionDigits: 0 }).format(Math.round(n));

const todayLabel = () =>
  new Intl.DateTimeFormat('en-KE', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  }).format(new Date());

const refToken = () =>
  `EEIMS-${new Date().getFullYear()}-${Math.random()
    .toString(36)
    .slice(2, 7)
    .toUpperCase()}`;

const downloadBlob = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Defer revocation so Safari/Firefox finish the download stream.
  setTimeout(() => URL.revokeObjectURL(url), 4000);
};

const countBy = (p: ExportPayload, s: ExportFinding['severity']) => p.findings.filter((f) => f.severity === s).length;

function summaryRows(p: ExportPayload): Array<[string, string]> {
  return [
    ['Quotation total, priced lines (KES)', KES(p.totalKes)],
    ['Lines without a price', String(p.unpricedLines)],
    ['Problems', String(countBy(p, 'danger'))],
    ['Checks to settle', String(countBy(p, 'warning'))],
    ['Notes', String(countBy(p, 'info'))],
    ['Lines audited', String(p.lines.length)],
    ...(p.inputs ?? []),
  ];
}

// ────────────────────────────────────────────────────────────────────
// PDF EXPORT
// ────────────────────────────────────────────────────────────────────

/**
 * Multi-page PDF:
 *   1. Cover page (title + project + reference + date + contact + audit notice)
 *   2. Summary (totals, finding counts, project inputs)
 *   3. Scope coverage matrix
 *   4. Findings table
 *   5. Line items as quoted, with indicative market references where they apply
 *   6. Method
 */
export async function exportQuotePdf(payload: ExportPayload): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const autoTableMod = await import('jspdf-autotable');
  // jspdf-autotable extends jsPDF's prototype as a side-effect of import.
  const autoTable = (autoTableMod as unknown as { default: typeof autoTableMod.default })
    .default ?? autoTableMod;

  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 40;
  const reference = payload.reference ?? refToken();

  /* ── 1. Cover ───────────────────────────────────────────── */
  doc.setFillColor(11, 18, 32); // brand navy
  doc.rect(0, 0, pageWidth, 110, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('EmersonEIMS', margin, 50);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('Solar & UPS Intelligence Hub', margin, 68);
  doc.text(`${CONTACT.PRIMARY_PHONE_INTL}  ·  ${CONTACT.PRIMARY_EMAIL}`, margin, 84);

  doc.setTextColor(20, 20, 20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text(payload.title, margin, 160);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  let y = 190;
  if (payload.project) {
    doc.text(`Project: ${payload.project}`, margin, y); y += 16;
  }
  if (payload.preparedFor) {
    doc.text(`Prepared for: ${payload.preparedFor}`, margin, y); y += 16;
  }
  doc.text(`Reference: ${reference}`, margin, y); y += 16;
  doc.text(`Date: ${todayLabel()}`, margin, y); y += 16;

  doc.setFillColor(255, 247, 219);
  doc.setDrawColor(201, 166, 74);
  doc.roundedRect(margin, y + 12, pageWidth - margin * 2, 84, 6, 6, 'FD');
  doc.setTextColor(120, 80, 0);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(NOTICE_TITLE, margin + 12, y + 32);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(NOTICE_TEXT, margin + 12, y + 48, { maxWidth: pageWidth - margin * 2 - 24 });

  /* ── 2. Summary ─────────────────────────────────────────── */
  doc.addPage();
  doc.setTextColor(20, 20, 20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('Summary', margin, 60);

  autoTable(doc, {
    startY: 80,
    head: [['Item', 'Value']],
    body: summaryRows(payload),
    styles: { fontSize: 10, cellPadding: 6 },
    headStyles: { fillColor: [11, 18, 32], textColor: 255 },
    theme: 'grid',
    margin: { left: margin, right: margin },
  });

  /* ── 3. Scope coverage ──────────────────────────────────── */
  if (payload.scopeCoverage.length > 0) {
    autoTable(doc, {
      startY:
        ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable
          ?.finalY ?? 80) + 24,
      head: [['Scope', 'In the quote?', 'If missing']],
      body: payload.scopeCoverage.map((s) => [
        s.label,
        s.present ? 'Yes' : 'No',
        s.present ? '—' : s.reason,
      ]),
      styles: { fontSize: 9, cellPadding: 5 },
      headStyles: { fillColor: [11, 18, 32], textColor: 255 },
      didParseCell: (data) => {
        if (data.section === 'body' && data.column.index === 1) {
          const txt = String(data.cell.raw);
          if (txt === 'No') data.cell.styles.textColor = [180, 30, 30];
          if (txt === 'Yes') data.cell.styles.textColor = [25, 130, 60];
        }
      },
      theme: 'striped',
      margin: { left: margin, right: margin },
    });
  }

  /* ── 4. Findings ────────────────────────────────────────── */
  if (payload.findings.length > 0) {
    doc.addPage();
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.text('Findings', margin, 60);

    autoTable(doc, {
      startY: 80,
      head: [['Severity', 'Ref', 'Check', 'Detail']],
      body: payload.findings.map((f) => [f.severity.toUpperCase(), f.ref, f.rule, f.detail]),
      styles: { fontSize: 9, cellPadding: 5, valign: 'top' },
      headStyles: { fillColor: [11, 18, 32], textColor: 255 },
      columnStyles: {
        0: { cellWidth: 60 },
        1: { cellWidth: 40, font: 'courier' },
      },
      didParseCell: (data) => {
        if (data.section === 'body' && data.column.index === 0) {
          const sev = String(data.cell.raw).toLowerCase();
          if (sev === 'danger') data.cell.styles.textColor = [180, 30, 30];
          else if (sev === 'warning') data.cell.styles.textColor = [180, 110, 0];
          else if (sev === 'success') data.cell.styles.textColor = [25, 130, 60];
        }
      },
      margin: { left: margin, right: margin },
    });
  }

  /* ── 5. Line items as quoted ────────────────────────────── */
  doc.addPage();
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('Lines as quoted', margin, 60);

  autoTable(doc, {
    startY: 80,
    head: [['Ref', 'Description', 'Scope', 'Qty', 'Unit', 'Unit price (KES)', 'Line total (KES)']],
    body: payload.lines.map((l) => [
      l.ref,
      l.marketReference ? `${l.description}\nIndicative: ${l.marketReference}` : l.description,
      l.scope,
      String(l.qty),
      l.unit ?? 'ea',
      KES(l.unitPriceKes),
      l.unitPriceKes == null ? 'no price' : KES(l.qty * l.unitPriceKes),
    ]),
    foot: [['', '', '', '', '', 'TOTAL', KES(payload.totalKes)]],
    styles: { fontSize: 8, cellPadding: 4, valign: 'top' },
    headStyles: { fillColor: [11, 18, 32], textColor: 255 },
    footStyles: { fillColor: [240, 240, 240], textColor: 20, fontStyle: 'bold' },
    columnStyles: {
      0: { cellWidth: 36, font: 'courier' },
      3: { halign: 'right' },
      5: { halign: 'right' },
      6: { halign: 'right' },
    },
    margin: { left: margin, right: margin },
  });

  /* ── 6. Method ──────────────────────────────────────────── */
  doc.addPage();
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('How the checks were made', margin, 60);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  let my = 90;
  for (const line of [...payload.methodology, NOTICE_TEXT].map((m) => `• ${m}`)) {
    const split = doc.splitTextToSize(line, pageWidth - margin * 2);
    doc.text(split, margin, my);
    my += split.length * 14 + 6;
  }

  // Page footer with reference + page numbers
  const pageCount = doc.getNumberOfPages();
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(120, 120, 120);
    doc.text(
      `${reference}  ·  ${todayLabel()}  ·  Page ${p} / ${pageCount}`,
      margin,
      doc.internal.pageSize.getHeight() - 18,
    );
  }

  doc.save(`${reference}-quotation-audit.pdf`);
}

// ────────────────────────────────────────────────────────────────────
// EXCEL EXPORT
// ────────────────────────────────────────────────────────────────────

/**
 * Multi-sheet workbook:
 *   • Cover        (title, project, reference, date, contact, summary, notice)
 *   • Lines        (every line as quoted, with formulae for line total)
 *   • Findings     (severity-coloured rows)
 *   • Scope        (covered / missing matrix)
 *   • Method       (one note per row)
 */
export async function exportQuoteExcel(payload: ExportPayload): Promise<void> {
  const ExcelJS = (await import('exceljs')).default;

  const wb = new ExcelJS.Workbook();
  wb.creator = 'EmersonEIMS Solar & UPS Hub';
  wb.created = new Date();

  const reference = payload.reference ?? refToken();
  const header = (ws: import('exceljs').Worksheet) => {
    ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0B1220' } };
  };

  /* ── Cover ──────────────────────────────────────────────── */
  const cover = wb.addWorksheet('Cover');
  cover.columns = [{ width: 34 }, { width: 70 }];
  const coverRows: Array<[string, string]> = [
    ['EmersonEIMS', 'Solar & UPS Intelligence Hub'],
    ['Document', payload.title],
    ['Project', payload.project ?? '—'],
    ['Prepared for', payload.preparedFor ?? '—'],
    ['Reference', reference],
    ['Date', todayLabel()],
    ['Phone', CONTACT.PRIMARY_PHONE_INTL],
    ['Email', CONTACT.PRIMARY_EMAIL],
    ['', ''],
    ...summaryRows(payload),
    ['', ''],
    [NOTICE_TITLE, NOTICE_TEXT],
  ];
  coverRows.forEach((r, i) => {
    const row = cover.addRow(r);
    if (i === 0) {
      row.font = { bold: true, size: 14, color: { argb: 'FFFFFFFF' } };
      row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0B1220' } };
    } else {
      row.getCell(1).font = { bold: true };
    }
  });
  cover.getRow(coverRows.length).getCell(2).alignment = { wrapText: true };

  /* ── Lines ──────────────────────────────────────────────── */
  const boq = wb.addWorksheet('Lines as quoted');
  boq.columns = [
    { header: 'Ref',              key: 'ref',         width: 10 },
    { header: 'Description',      key: 'description', width: 50 },
    { header: 'Scope',            key: 'scope',       width: 20 },
    { header: 'Qty',              key: 'qty',         width: 8  },
    { header: 'Unit',             key: 'unit',        width: 8  },
    { header: 'Unit price (KES)', key: 'unitPrice',   width: 18 },
    { header: 'Line total (KES)', key: 'lineTotal',   width: 20 },
    { header: 'Indicative market reference (sourced, dated)', key: 'market', width: 70 },
  ];
  header(boq);
  payload.lines.forEach((l, i) => {
    const rowIdx = i + 2; // header is row 1
    const row = boq.addRow({
      ref: l.ref,
      description: l.description,
      scope: l.scope,
      qty: l.qty,
      unit: l.unit ?? 'ea',
      unitPrice: l.unitPriceKes,
      // formula keeps total live if a buyer edits qty / unit price in Excel
      lineTotal: l.unitPriceKes == null ? null : { formula: `D${rowIdx}*F${rowIdx}` },
      market: l.marketReference ?? '',
    });
    row.alignment = { wrapText: true, vertical: 'top' };
  });
  const totalRowIdx = payload.lines.length + 2;
  const totalRow = boq.addRow({ unitPrice: 'TOTAL', lineTotal: { formula: `SUM(G2:G${totalRowIdx - 1})` } });
  totalRow.font = { bold: true };
  totalRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFEFEF' } };
  ['F', 'G'].forEach((col) => { boq.getColumn(col).numFmt = '#,##0'; });

  /* ── Findings ──────────────────────────────────────────── */
  const findings = wb.addWorksheet('Findings');
  findings.columns = [
    { header: 'Severity', key: 'severity', width: 12 },
    { header: 'Ref',      key: 'ref',      width: 10 },
    { header: 'Check',    key: 'rule',     width: 34 },
    { header: 'Detail',   key: 'detail',   width: 90 },
  ];
  header(findings);
  for (const f of payload.findings) {
    const row = findings.addRow({ severity: f.severity.toUpperCase(), ref: f.ref, rule: f.rule, detail: f.detail });
    const colour =
      f.severity === 'danger'  ? 'FFFFE3E3' :
      f.severity === 'warning' ? 'FFFFF3D6' :
      f.severity === 'success' ? 'FFE3F7E0' :
      'FFE9F2FF';
    row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colour } };
    row.alignment = { wrapText: true, vertical: 'top' };
  }

  /* ── Scope coverage ────────────────────────────────────── */
  const scope = wb.addWorksheet('Scope Coverage');
  scope.columns = [
    { header: 'Scope',          key: 'label',    width: 26 },
    { header: 'In the quote?',  key: 'present',  width: 14 },
    { header: 'Severity',       key: 'severity', width: 12 },
    { header: 'If missing — why it matters', key: 'reason', width: 80 },
  ];
  header(scope);
  for (const s of payload.scopeCoverage) {
    const row = scope.addRow({ label: s.label, present: s.present ? 'Yes' : 'No', severity: s.severity.toUpperCase(), reason: s.reason });
    if (!s.present) row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF3D6' } };
    row.alignment = { wrapText: true, vertical: 'top' };
  }

  /* ── Method ───────────────────────────────────────────── */
  const method = wb.addWorksheet('Method');
  method.columns = [{ header: 'How the checks were made', key: 'note', width: 120 }];
  header(method);
  for (const n of [...payload.methodology, NOTICE_TEXT]) {
    const r = method.addRow({ note: n });
    r.alignment = { wrapText: true, vertical: 'top' };
  }

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  downloadBlob(blob, `${reference}-quotation-audit.xlsx`);
}
