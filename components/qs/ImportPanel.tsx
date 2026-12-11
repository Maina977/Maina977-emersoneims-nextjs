'use client';

/**
 * Import quantities from a model or a schedule (Building Suite Pro stage 2, 2026-12-11).
 * IFC: base quantities grouped by class, storey and material; the user ticks the totals to bill.
 * CSV / Excel / Word: the user picks the table and the description, unit and quantity columns.
 * Every line keeps its file, SHA-256 and row or element group. Nothing leaves the browser.
 */
import { useEffect, useState } from 'react';
import type { ItemDraft } from '@/lib/qs/project';
import { readIfc, groupIfc, IfcError, type IfcGroupRow, type IfcModel } from '@/lib/qs/ifc';
import { readScheduleFile, importTable, guessColumns, ScheduleError, type ColumnMap, type Table } from '@/lib/qs/schedule';
import { sha256Hex } from '@/lib/qs/pdfSheet';

const input = 'rounded border border-slate-600 bg-slate-900 px-2 py-1 text-xs';
const fmt = (x: number, d = 3) => x.toLocaleString('en-KE', { maximumFractionDigits: d });

/** File bytes; FileReader where Blob.arrayBuffer is missing (older browsers, test DOMs). */
function fileBytes(f: Blob): Promise<Uint8Array> {
  if (typeof f.arrayBuffer === 'function') return f.arrayBuffer().then((b) => new Uint8Array(b));
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(new Uint8Array(r.result as ArrayBuffer));
    r.onerror = () => reject(r.error ?? new Error('the file could not be read'));
    r.readAsArrayBuffer(f);
  });
}

function blankItem(code: string, section: string, description: string, unit: NonNullable<ItemDraft['imported']>['unit'], value: number, source: string): ItemDraft {
  return { code, section, description, measurementId: '', factor: '', rate: '', rateKind: '', source: '', date: '', location: '', imported: { unit, value, source } };
}

export default function ImportPanel({ existingCodes, onAdd, initialFile }: { existingCodes: string[]; onAdd: (items: ItemDraft[]) => void; initialFile?: File | null }) {
  const [file, setFile] = useState<{ name: string; sha: string } | null>(null);
  const [ifc, setIfc] = useState<{ model: IfcModel; rows: IfcGroupRow[] } | null>(null);
  const [picked, setPicked] = useState<Record<string, boolean>>({});
  const [tables, setTables] = useState<Table[] | null>(null);
  const [ti, setTi] = useState(0);
  const [map, setMap] = useState<ColumnMap | null>(null);
  const [section, setSection] = useState('Imported');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const nextCodes = (n: number, prefix: string) => {
    const used = new Set(existingCodes);
    const out: string[] = [];
    for (let k = 1; out.length < n; k++) { const c = `${prefix}${k}`; if (!used.has(c)) { out.push(c); used.add(c); } }
    return out;
  };

  const open = async (f: File) => {
    setErr(''); setMsg(''); setIfc(null); setTables(null); setPicked({}); setMap(null); setBusy(true);
    try {
      const bytes = await fileBytes(f);
      const sha = await sha256Hex(bytes);
      setFile({ name: f.name, sha });
      if (/\.ifc$/i.test(f.name)) {
        const model = readIfc(new TextDecoder().decode(bytes));
        setIfc({ model, rows: groupIfc(model.elements) });
      } else {
        const t = await readScheduleFile(f.name, bytes);
        setTables(t); setTi(0); setMap(guessColumns(t[0]));
      }
    } catch (e) {
      setErr(e instanceof IfcError || e instanceof ScheduleError ? e.message : `Could not read the file: ${(e as Error).message}`);
    }
    setBusy(false);
  };

  // A model or schedule opened as the project file is read at once.
  useEffect(() => { if (initialFile) void open(initialFile); }, [initialFile]);

  const ifcKey = (r: IfcGroupRow, k: number) => `${r.ifcClass}|${r.storey}|${r.material}|${k}`;
  const addIfc = () => {
    if (!ifc || !file) return;
    const sel: Array<{ r: IfcGroupRow; t: IfcGroupRow['totals'][number] }> = [];
    for (const r of ifc.rows) r.totals.forEach((t, k) => { if (picked[ifcKey(r, k)] && t.mode === 'sum') sel.push({ r, t }); });
    if (!sel.length) { setErr('Tick at least one quantity to add'); return; }
    if (!section.trim()) { setErr('Enter the bill section for the imported items'); return; }
    const codes = nextCodes(sel.length, 'M');
    onAdd(sel.map(({ r, t }, i) => blankItem(codes[i], section.trim(),
      `${r.ifcClass.replace(/^Ifc/, '')}${r.material ? `, ${r.material}` : ''}${r.storey ? `, ${r.storey}` : ''}: ${t.name}`,
      t.unit === 'kg' ? 'kg' : t.unit, Number(t.value.toFixed(6)),
      `${file.name} (SHA-256 ${file.sha.slice(0, 12)}…), IFC ${t.set}.${t.name}, sum of ${t.elements} ${r.ifcClass} element${t.elements === 1 ? '' : 's'}${r.storey ? ` on ${r.storey}` : ''}`)));
    setMsg(`${sel.length} item(s) added under "${section.trim()}". Enter a dated rate for each.`); setErr(''); setPicked({});
  };

  const table = tables?.[ti];
  const result = table && map ? importTable(table, map) : null;
  const addTable = () => {
    if (!table || !map || !result || !file) return;
    if (!result.lines.length) { setErr('No lines can be imported with these columns'); return; }
    if (!section.trim()) { setErr('Enter the bill section for the imported items'); return; }
    const codes = nextCodes(result.lines.length, 'S');
    onAdd(result.lines.map((l, i) => blankItem(l.code && !existingCodes.includes(l.code) ? l.code : codes[i], section.trim(), l.description, l.unit, l.value,
      `${file.name} (SHA-256 ${file.sha.slice(0, 12)}…), ${table.name}, row ${l.row}`)));
    setMsg(`${result.lines.length} line(s) added under "${section.trim()}"${result.refused.length ? `; ${result.refused.length} row(s) not imported (listed above)` : ''}. Enter a dated rate for each.`); setErr('');
  };
  const cols = table ? Math.max(0, ...table.rows.slice(0, 30).map((r) => r.length)) : 0;
  const colOptions = Array.from({ length: cols }, (_, i) => i);
  const headerCells = table && map ? table.rows[map.header] ?? [] : [];
  const colName = (i: number) => `${String.fromCharCode(65 + (i % 26))}${i >= 26 ? Math.floor(i / 26) : ''}${headerCells[i] ? `: ${headerCells[i].slice(0, 24)}` : ''}`;

  return (
    <div className="rounded border border-slate-700 p-3 space-y-3">
      <div className="text-sm font-semibold">Import quantities from a model or schedule</div>
      <p className="text-xs text-slate-400">
        An IFC model with base quantities, or a schedule table in CSV, Excel (.xlsx, .xls) or Word (.docx): bar schedules, door and window
        schedules, an existing bill. Each line keeps the file and the row it came from. The file stays in your browser.
      </p>
      <label className="block text-xs">Model or schedule file:{' '}
        <input type="file" accept=".ifc,.csv,.txt,.xlsx,.xlsm,.xls,.docx" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) open(f); }} className="max-w-full text-xs" />
      </label>
      {busy && <p className="text-xs text-amber-300" role="status">Reading the file…</p>}
      <label className="block text-xs">Bill section for imported items <input value={section} onChange={(e) => setSection(e.target.value)} className={`${input} ml-1 w-40`} /></label>

      {ifc && (
        <div className="space-y-2">
          <p className="text-xs text-slate-300">
            {ifc.model.project || 'IFC model'} · {ifc.model.schema} · {ifc.model.elements.length} building elements · lengths in {ifc.model.units.length}
          </p>
          {ifc.model.warnings.map((w) => <p key={w} className="text-xs text-amber-300">{w}</p>)}
          <div className="max-h-80 overflow-auto">
            <table className="w-full text-xs">
              <thead><tr className="text-left text-slate-400"><th>Add</th><th>Class</th><th>Storey</th><th>Material</th><th>Elements</th><th>Quantity</th><th className="text-right">Total</th></tr></thead>
              <tbody>
                {ifc.rows.flatMap((r) => (r.totals.length ? r.totals : [null]).map((t, k) => (
                  <tr key={`${ifcKey(r, k)}`} className="border-t border-slate-800">
                    <td>{t && t.mode === 'sum' && <input type="checkbox" aria-label={`Add ${r.ifcClass} ${t.name}`} checked={!!picked[ifcKey(r, k)]} onChange={(e) => setPicked({ ...picked, [ifcKey(r, k)]: e.target.checked })} />}</td>
                    <td>{r.ifcClass}</td><td>{r.storey || '—'}</td><td>{r.material || '—'}</td>
                    <td>{t ? `${t.elements} of ${r.count}` : r.count}</td>
                    <td>{t ? `${t.set}.${t.name}` : <span className="text-amber-300">no exported quantities</span>}</td>
                    <td className="text-right">{!t ? '' : t.mode === 'sum' ? `${fmt(t.value)} ${t.unit}` : <span className="text-slate-400" title="A size of each element: not added up, not billable">{t.min === t.max ? `each ${fmt(t.min)} ${t.unit}` : `${fmt(t.min)}–${fmt(t.max)} ${t.unit}`}</span>}</td>
                  </tr>
                )))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-slate-400">A total covers only the elements that carry that quantity (shown as “n of m”). Sizes of single elements (width, depth, height, cross-section, perimeter) are shown as “each” or a range and are never added up. Quantities are those the authoring program exported; check a sample against the drawings.</p>
          <button type="button" onClick={addIfc} className="rounded bg-amber-600 px-3 py-1 text-xs text-white">Add ticked quantities to the bill</button>
        </div>
      )}

      {tables && table && (
        <div className="space-y-2">
          {tables.length > 1 && (
            <label className="block text-xs">Table <select value={ti} onChange={(e) => { const n = Number(e.target.value); setTi(n); setMap(guessColumns(tables[n])); }} className={input}>{tables.map((t, i) => <option key={i} value={i}>{t.name} ({t.rows.length} rows)</option>)}</select></label>
          )}
          {!map && <p className="text-xs text-amber-300">The description, unit and quantity columns could not be found from their titles: choose them below.</p>}
          <div className="flex flex-wrap gap-2 text-xs">
            <label>Header row <input type="number" min={1} value={(map?.header ?? 0) + 1} onChange={(e) => setMap({ ...(map ?? { description: 0, unit: 1, quantity: 2 }), header: Math.max(0, Number(e.target.value) - 1) } as ColumnMap)} className={`${input} w-16`} /></label>
            {(['description', 'unit', 'quantity'] as const).map((k) => (
              <label key={k}>{k[0].toUpperCase() + k.slice(1)} <select value={map?.[k] ?? ''} onChange={(e) => setMap({ ...(map ?? { header: 0, description: 0, unit: 1, quantity: 2 }), [k]: Number(e.target.value) } as ColumnMap)} className={input}>
                {colOptions.map((i) => <option key={i} value={i}>{colName(i)}</option>)}
              </select></label>
            ))}
            <label>Code <select value={map?.code ?? ''} onChange={(e) => { if (!map) return; const { code: _c, ...rest } = map; void _c; setMap(e.target.value === '' ? rest : { ...rest, code: Number(e.target.value) }); }} className={input}>
              <option value="">none</option>{colOptions.map((i) => <option key={i} value={i}>{colName(i)}</option>)}
            </select></label>
          </div>
          {result && (
            <>
              <div className="max-h-64 overflow-auto">
                <table className="w-full text-xs">
                  <thead><tr className="text-left text-slate-400"><th>Row</th><th>Code</th><th>Description</th><th className="text-right">Quantity</th><th>Unit</th></tr></thead>
                  <tbody>{result.lines.map((l) => <tr key={l.row} className="border-t border-slate-800"><td>{l.row}</td><td>{l.code}</td><td>{l.description}</td><td className="text-right">{fmt(l.value, 6)}</td><td>{l.unit}</td></tr>)}</tbody>
                </table>
              </div>
              {result.refused.length > 0 && (
                <div className="text-xs text-amber-300">Not imported: {result.refused.map((r) => `row ${r.row} (${r.reason})`).join('; ')}</div>
              )}
              <button type="button" onClick={addTable} className="rounded bg-amber-600 px-3 py-1 text-xs text-white">Add {result.lines.length} line(s) to the bill</button>
            </>
          )}
        </div>
      )}
      <p className="text-xs text-emerald-300" role="status">{msg}</p>
      <p className="text-xs text-red-300" role="alert">{err}</p>
    </div>
  );
}
