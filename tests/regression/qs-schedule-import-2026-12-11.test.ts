/**
 * Schedule import (Building Suite Pro stage 2): CSV, Excel and Word tables to bill lines with their row.
 * The Word files are built here byte by byte (stored and deflated ZIP entries).
 */
import { describe, it, expect } from 'vitest';
import * as XLSX from 'xlsx';
import { parseCsv, importTable, guessColumns, quantityOf, unitOf, readDocx, readWorkbook, readScheduleFile, ScheduleError } from '@/lib/qs/schedule';

const CSV = 'Item,Description,Unit,Qty\r\nA,"Excavate trench, 600 wide",m3,18.00\r\nB,Blockwork 200 mm,m2,"1,234.50"\r\n,SUBSTRUCTURE,,\r\nC,Y12 bars,kg,412\r\nD,Bad unit,bags,10\r\nE,Words,m,about ten\r\n';

describe('schedule import', () => {
  it('reads quoted CSV and maps the columns from their titles', () => {
    const t = parseCsv(CSV);
    expect(t.rows[1]).toEqual(['A', 'Excavate trench, 600 wide', 'm3', '18.00']);
    const map = guessColumns(t)!;
    expect(map).toEqual({ header: 0, description: 1, unit: 2, quantity: 3, code: 0 });
    const r = importTable(t, map);
    expect(r.lines).toEqual([
      { row: 2, code: 'A', description: 'Excavate trench, 600 wide', unit: 'm³', value: 18 },
      { row: 3, code: 'B', description: 'Blockwork 200 mm', unit: 'm²', value: 1234.5 },
      { row: 5, code: 'C', description: 'Y12 bars', unit: 'kg', value: 412 },
    ]);
    expect(r.refused).toEqual([
      { row: 6, reason: 'unit "bags" is not one of m, m², m³, No, kg, t, item' },
      { row: 7, reason: 'quantity "about ten" is not a number' },
    ]);
  });

  it('reads numbers exactly and refuses an ambiguous decimal comma', () => {
    expect(quantityOf('1,234.50')).toBe(1234.5);
    expect(quantityOf('12 500')).toBe(12500);
    expect(quantityOf('0.125')).toBe(0.125);
    expect(quantityOf('1 234,5')).toBeNull();
    expect(quantityOf('12,5')).toBeNull();
    expect(unitOf('Sq m')).toBe('m²'); expect(unitOf('Nr')).toBe('No'); expect(unitOf('tonnes')).toBe('t'); expect(unitOf('bags')).toBeNull();
  });

  it('semicolon CSV', () => {
    const t = parseCsv('Description;Unit;Quantity\nPlaster;m2;40\n');
    expect(importTable(t, guessColumns(t)!).lines[0]).toMatchObject({ unit: 'm²', value: 40 });
  });

  it('reads an Excel sheet', async () => {
    const ws = XLSX.utils.aoa_to_sheet([['Bar schedule'], [], ['Mark', 'Description', 'Unit', 'Quantity'], ['01', 'Y16 bottom bars', 'kg', 1520.6], ['02', 'R8 links', 'kg', 210]]);
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Rebar');
    const bytes = new Uint8Array(XLSX.write(wb, { type: 'array', bookType: 'xlsx' }));
    const [t] = await readWorkbook(bytes);
    expect(t.name).toBe('Rebar');
    const map = guessColumns(t)!;
    expect(map.header).toBe(2);
    expect(importTable(t, map).lines).toEqual([
      { row: 4, code: '01', description: 'Y16 bottom bars', unit: 'kg', value: 1520.6 },
      { row: 5, code: '02', description: 'R8 links', unit: 'kg', value: 210 },
    ]);
  });

  const DOC = '<?xml version="1.0"?><w:document xmlns:w="x"><w:body><w:p><w:r><w:t>Door schedule</w:t></w:r></w:p><w:tbl><w:tblPr/>'
    + '<w:tr><w:tc><w:p><w:r><w:t>Ref</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>Description</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>Unit</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>Qty</w:t></w:r></w:p></w:tc></w:tr>'
    + '<w:tr><w:tc><w:p><w:r><w:t>D1</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t xml:space="preserve">Flush door </w:t></w:r><w:r><w:t>900 &amp; frame</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>No</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>6</w:t></w:r></w:p></w:tc></w:tr>'
    + '</w:tbl></w:body></w:document>';

  async function zip(name: string, content: Uint8Array, deflate: boolean): Promise<Uint8Array> {
    let data = content;
    if (deflate) data = new Uint8Array(await new Response(new Response(content as BodyInit).body!.pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
    const n = new TextEncoder().encode(name);
    const local = new Uint8Array(30 + n.length + data.length); const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true); lv.setUint16(8, deflate ? 8 : 0, true); lv.setUint32(18, data.length, true); lv.setUint32(22, content.length, true); lv.setUint16(26, n.length, true);
    local.set(n, 30); local.set(data, 30 + n.length);
    const cen = new Uint8Array(46 + n.length); const cv = new DataView(cen.buffer);
    cv.setUint32(0, 0x02014b50, true); cv.setUint16(10, deflate ? 8 : 0, true); cv.setUint32(20, data.length, true); cv.setUint32(24, content.length, true); cv.setUint16(28, n.length, true); cv.setUint32(42, 0, true);
    cen.set(n, 46);
    const end = new Uint8Array(22); const ev = new DataView(end.buffer);
    ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, 1, true); ev.setUint16(10, 1, true); ev.setUint32(12, cen.length, true); ev.setUint32(16, local.length, true);
    const out = new Uint8Array(local.length + cen.length + end.length); out.set(local, 0); out.set(cen, local.length); out.set(end, local.length + cen.length);
    return out;
  }

  for (const deflate of [false, true]) {
    it(`reads a Word table (${deflate ? 'deflated' : 'stored'} entry), joining runs and decoding entities`, async () => {
      const [t] = await readDocx(await zip('word/document.xml', new TextEncoder().encode(DOC), deflate));
      expect(t.rows[1]).toEqual(['D1', 'Flush door 900 & frame', 'No', '6']);
      expect(importTable(t, guessColumns(t)!).lines).toEqual([{ row: 2, code: 'D1', description: 'Flush door 900 & frame', unit: 'No', value: 6 }]);
    });
  }

  it('refuses .doc and unknown types, and a Word file with no table', async () => {
    await expect(readScheduleFile('old.doc', new Uint8Array(4))).rejects.toThrow(/\.docx/);
    await expect(readScheduleFile('x.pdf', new Uint8Array(4))).rejects.toThrow(ScheduleError);
    const noTable = await zip('word/document.xml', new TextEncoder().encode('<w:document><w:body><w:p/></w:body></w:document>'), false);
    await expect(readDocx(noTable)).rejects.toThrow(/no tables/);
  });
});
