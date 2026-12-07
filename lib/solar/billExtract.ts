/**
 * Reads candidate figures out of an electricity bill or consumption record (owner request 2026-12-07:
 * "upload a file and get a quotation"). Pure functions, no I/O: the panel extracts text from the file
 * (PDF text layer, spreadsheet cells, plain text) and passes it here.
 *
 * Nothing is guessed. Each figure is offered as a candidate with the text it came from, and the user
 * confirms or corrects it before any sizing runs. Images (photos of a bill or a house) carry no text
 * layer and no OCR library is installed, so for them the user types the figures.
 */

export interface Candidate { value: number; context: string }
export interface BillFigures {
  /** Energy figures written with a kWh/units label, largest first. */
  kwh: Candidate[];
  /** Money figures written with KES/KSh/Ksh, largest first. */
  kes: Candidate[];
}

const num = (s: string): number => Number(s.replace(/,/g, ''));
const ctx = (text: string, i: number, len: number): string =>
  text.slice(Math.max(0, i - 40), Math.min(text.length, i + len + 40)).replace(/\s+/g, ' ').trim();

function uniqueSorted(list: Candidate[]): Candidate[] {
  const seen = new Set<number>();
  return list
    .filter((c) => Number.isFinite(c.value) && c.value > 0 && !seen.has(c.value) && (seen.add(c.value), true))
    .sort((a, b) => b.value - a.value)
    .slice(0, 8);
}

/** Figures from free text (a PDF text layer or a .txt/.csv read as text). */
export function extractBillFigures(text: string): BillFigures {
  const kwh: Candidate[] = [];
  const kes: Candidate[] = [];
  const N = String.raw`(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)`;
  // "312 kWh", "312.5 KWH", "1,250 units" (same line only: "Account 123456\nUnits consumed" is not 123456 units)
  for (const m of text.matchAll(new RegExp(`${N}[ \\t]*(?:kwh|kw[ \\t]*h|units)\\b`, 'gi'))) {
    kwh.push({ value: num(m[1]), context: ctx(text, m.index ?? 0, m[0].length) });
  }
  // "Units consumed: 312", "Consumption (kWh) 312"
  for (const m of text.matchAll(new RegExp(`(?:units[ \\t]+consumed|consumption(?:[ \\t]*\\(kwh\\))?|kwh[ \\t]+used)[ \\t]*[:=]?[ \\t]*${N}`, 'gi'))) {
    kwh.push({ value: num(m[1]), context: ctx(text, m.index ?? 0, m[0].length) });
  }
  // "KES 8,450.00", "KSh 8450", "Ksh. 8,450"
  for (const m of text.matchAll(new RegExp(`\\b(?:kes|kshs|ksh)\\.?[ \\t]*${N}`, 'gi'))) {
    kes.push({ value: num(m[1]), context: ctx(text, m.index ?? 0, m[0].length) });
  }
  return { kwh: uniqueSorted(kwh), kes: uniqueSorted(kes) };
}

/**
 * Monthly consumption from a table (spreadsheet rows or parsed CSV): the first column whose header
 * mentions kWh, units or consumption; its numeric cells below the header are treated as monthly readings.
 * Returns null when no such column or fewer than 1 reading.
 */
export function monthlyKwhFromTable(rows: unknown[][]): { averageKwh: number; months: number; header: string } | null {
  for (let r = 0; r < Math.min(rows.length, 20); r++) {
    const row = rows[r] ?? [];
    for (let c = 0; c < row.length; c++) {
      const h = String(row[c] ?? '');
      if (!/kwh|units|consumption/i.test(h)) continue;
      const vals: number[] = [];
      for (let k = r + 1; k < rows.length; k++) {
        const v = rows[k]?.[c];
        const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? num(v.trim()) : NaN;
        if (Number.isFinite(n) && n > 0) vals.push(n);
      }
      if (vals.length >= 1) {
        const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
        return { averageKwh: Math.round(avg * 10) / 10, months: vals.length, header: h.trim() };
      }
    }
  }
  return null;
}

/** Effective tariff = bill total / kWh on the same bill (the definition the calculator uses). */
export function effectiveTariff(totalKes: number, kwh: number): number | null {
  if (!(totalKes > 0) || !(kwh > 0)) return null;
  return Math.round((totalKes / kwh) * 100) / 100;
}
