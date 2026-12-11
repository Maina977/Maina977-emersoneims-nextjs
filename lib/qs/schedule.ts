/**
 * Schedule import (Building Suite Pro directive v2, stage 2, 2026-12-11): tables from CSV, Excel (XLSX/XLS) and Word
 * (DOCX) files, read in the browser. The user picks the table and says which column is the description, the unit and
 * the quantity; every imported line keeps the file name, its SHA-256 and the row it came from. Units are matched to
 * the bill's units or the row is refused; numbers are read exactly as written (thousands separators removed), never
 * rounded or guessed.
 */
import type { BoqItem } from './boq';

export const SCHEDULE_READER_VERSION = 'qs-schedule 1.0.0 (2026-12-11)';

export class ScheduleError extends Error {}

export interface Table { name: string; rows: string[][] }
export interface ColumnMap { header: number; description: number; unit: number; quantity: number; code?: number }
export interface ImportedLine { row: number; code: string; description: string; unit: BoqItem['unit']; value: number }
export interface ImportResult { lines: ImportedLine[]; refused: Array<{ row: number; reason: string }> }

const UNIT_WORDS: Array<[RegExp, BoqItem['unit']]> = [
  [/^(m|lm|rm|l\.?m\.?|lin\.? ?m|metres?|meters?|running metres?)$/i, 'm'],
  [/^(m2|m²|sq\.? ?m|sqm|square metres?|square meters?|m\^2)$/i, 'm²'],
  [/^(m3|m³|cu\.? ?m|cum|cubic metres?|cubic meters?|m\^3)$/i, 'm³'],
  [/^(no\.?|nr\.?|nos\.?|number|pcs?\.?|pieces?|each|ea\.?|units?)$/i, 'No'],
  [/^(kg|kgs|kilograms?)$/i, 'kg'],
  [/^(t|tonnes?|tons?|mt)$/i, 't'],
  [/^(item|items|sum|ls|l\.s\.|lump sum|prov\.? sum)$/i, 'item'],
];

export function unitOf(s: string): BoqItem['unit'] | null {
  const t = s.trim();
  for (const [re, u] of UNIT_WORDS) if (re.test(t)) return u;
  return null;
}

/** "1,234.50" → 1234.5; "1 234,5" is refused (ambiguous decimal comma); blanks and words → null. */
export function quantityOf(s: string): number | null {
  const t = s.trim().replace(/ /g, ' ');
  if (!t) return null;
  if (/^[-+]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(t)) return Number(t.replace(/,/g, ''));
  if (/^[-+]?\d+(\.\d+)?$/.test(t)) return Number(t);
  if (/^[-+]?\d{1,3}( \d{3})+(\.\d+)?$/.test(t)) return Number(t.replace(/ /g, ''));
  return null;
}

/** Apply a column map to a table. Rows above and including the header row are skipped; blank rows are ignored. */
export function importTable(t: Table, map: ColumnMap): ImportResult {
  const lines: ImportedLine[] = [];
  const refused: ImportResult['refused'] = [];
  for (let i = map.header + 1; i < t.rows.length; i++) {
    const r = t.rows[i];
    const row = i + 1; // 1-based, as a spreadsheet shows it
    const desc = (r[map.description] ?? '').trim();
    const qRaw = (r[map.quantity] ?? '').trim();
    const uRaw = (r[map.unit] ?? '').trim();
    if (!desc && !qRaw && !uRaw) continue;
    if (!qRaw) continue; // heading or note line: no quantity, nothing to import
    const value = quantityOf(qRaw);
    if (value === null) { refused.push({ row, reason: `quantity "${qRaw}" is not a number` }); continue; }
    if (value < 0) { refused.push({ row, reason: 'quantity is negative' }); continue; }
    const unit = unitOf(uRaw);
    if (!unit) { refused.push({ row, reason: uRaw ? `unit "${uRaw}" is not one of m, m², m³, No, kg, t, item` : 'no unit' }); continue; }
    if (!desc) { refused.push({ row, reason: 'no description' }); continue; }
    lines.push({ row, code: map.code !== undefined ? (r[map.code] ?? '').trim() : '', description: desc, unit, value });
  }
  return { lines, refused };
}

/** Guess the header row and columns from their titles; the user confirms or changes them. */
export function guessColumns(t: Table): ColumnMap | null {
  for (let h = 0; h < Math.min(t.rows.length, 15); h++) {
    const r = t.rows[h].map((c) => c.trim().toLowerCase());
    const find = (re: RegExp) => r.findIndex((c) => re.test(c));
    const description = find(/^(description|item description|particulars|element|material|bar mark description|work)/);
    const unit = find(/^(unit|units|uom)$/);
    const quantity = find(/^(qty|quantity|quant\.?|total qty|total quantity|no\.? off)$/);
    if (description >= 0 && unit >= 0 && quantity >= 0) {
      const code = find(/^(item|code|ref|item no\.?|no\.?|bar mark|mark)$/);
      return { header: h, description, unit, quantity, ...(code >= 0 && code !== description ? { code } : {}) };
    }
  }
  return null;
}

// ------------------------------------------------------------------ CSV

/** RFC 4180 CSV (quotes, doubled quotes, embedded newlines); a semicolon-separated file is detected from the first line. */
export function parseCsv(text: string): Table {
  const src = text.replace(/^﻿/, '');
  const firstLine = src.split(/\r?\n/, 1)[0] ?? '';
  const sep = (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ';' : ',';
  const rows: string[][] = [];
  let row: string[] = [], cell = '', q = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (q) {
      if (c === '"') { if (src[i + 1] === '"') { cell += '"'; i++; } else q = false; }
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === sep) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && src[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return { name: 'CSV', rows };
}

// ------------------------------------------------------------------ DOCX (ZIP + WordprocessingML), no library

async function inflateRaw(data: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === 'undefined') throw new ScheduleError('This browser cannot unpack Word files; save the table as CSV or Excel instead.');
  const ds = new DecompressionStream('deflate-raw');
  const body = new Response(data as BodyInit).body;
  if (!body) throw new ScheduleError('The Word document could not be unpacked in this browser.');
  const out = new Response(body.pipeThrough(ds));
  return new Uint8Array(await out.arrayBuffer());
}

/** Read one named entry from a ZIP archive (stored or deflated), via the central directory. */
export async function zipEntry(bytes: Uint8Array, name: string): Promise<Uint8Array | null> {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new ScheduleError('The file is not a valid Word document (no ZIP directory).');
  const count = dv.getUint16(eocd + 10, true);
  let p = dv.getUint32(eocd + 16, true);
  const dec = new TextDecoder();
  for (let k = 0; k < count; k++) {
    if (dv.getUint32(p, true) !== 0x02014b50) throw new ScheduleError('The Word document is damaged (bad ZIP directory).');
    const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true);
    const nlen = dv.getUint16(p + 28, true), xlen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true);
    const local = dv.getUint32(p + 42, true);
    const n = dec.decode(bytes.subarray(p + 46, p + 46 + nlen));
    if (n === name) {
      const lnlen = dv.getUint16(local + 26, true), lxlen = dv.getUint16(local + 28, true);
      const data = bytes.subarray(local + 30 + lnlen + lxlen, local + 30 + lnlen + lxlen + csize);
      if (method === 0) return data;
      if (method === 8) return inflateRaw(data);
      throw new ScheduleError(`The Word document uses an unsupported compression (method ${method}).`);
    }
    p += 46 + nlen + xlen + clen;
  }
  return null;
}

const xmlText = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, d: string) => String.fromCharCode(Number(d))).replace(/&amp;/g, '&');

/** Tables in a WordprocessingML document body. Nested tables are flattened into their cell's text. */
export function docxTables(xml: string): Table[] {
  const tables: Table[] = [];
  const tblRe = /<w:tbl>([\s\S]*?)<\/w:tbl>/g;
  let m: RegExpExecArray | null;
  while ((m = tblRe.exec(xml))) {
    const rows: string[][] = [];
    for (const tr of m[1].match(/<w:tr[ >][\s\S]*?<\/w:tr>/g) ?? []) {
      const cells: string[] = [];
      for (const tc of tr.match(/<w:tc>[\s\S]*?<\/w:tc>/g) ?? []) {
        const paras = (tc.match(/<w:p[ >][\s\S]*?<\/w:p>/g) ?? []).map((p) => (p.match(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>/g) ?? []).map((t) => xmlText(t.replace(/<[^>]+>/g, ''))).join(''));
        cells.push(paras.join(' ').trim());
      }
      rows.push(cells);
    }
    tables.push({ name: `Table ${tables.length + 1}`, rows });
  }
  return tables;
}

export async function readDocx(bytes: Uint8Array): Promise<Table[]> {
  const doc = await zipEntry(bytes, 'word/document.xml');
  if (!doc) throw new ScheduleError('The file is not a Word document (word/document.xml is missing).');
  const tables = docxTables(new TextDecoder().decode(doc));
  if (!tables.length) throw new ScheduleError('The Word document has no tables. Put the schedule in a table, or save it as CSV or Excel.');
  return tables;
}

// ------------------------------------------------------------------ XLSX / XLS (SheetJS, loaded on demand)

export async function readWorkbook(bytes: Uint8Array): Promise<Table[]> {
  const XLSX = await import('xlsx');
  const wb = XLSX.read(bytes, { type: 'array', cellFormula: false, cellHTML: false });
  return wb.SheetNames.map((n) => ({
    name: n,
    rows: (XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: false, defval: '', blankrows: true }) as unknown[][]).map((r) => r.map((c) => String(c ?? ''))),
  }));
}

export async function readScheduleFile(name: string, bytes: Uint8Array): Promise<Table[]> {
  if (/\.csv$/i.test(name) || /\.txt$/i.test(name)) return [{ ...parseCsv(new TextDecoder().decode(bytes)), name: name }];
  if (/\.docx$/i.test(name)) return readDocx(bytes);
  if (/\.(xlsx|xlsm|xls)$/i.test(name)) return readWorkbook(bytes);
  if (/\.doc$/i.test(name)) throw new ScheduleError('Old Word .doc files are not read: save it as .docx, or the table as CSV or Excel.');
  throw new ScheduleError('Schedules can be CSV, Excel (.xlsx, .xls) or Word (.docx).');
}
