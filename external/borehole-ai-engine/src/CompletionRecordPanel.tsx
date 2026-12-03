/**
 * Completion records (output C, actual drilled depth) for the boreholes on a property
 * (Pro upgrade, Phase 2, 2026-12-03). Entered or imported by the customer; every figure is
 * shown as "Measured, document not verified".
 */
import { useState, type CSSProperties } from 'react';
import { emptyCompletionRecord, normaliseCompletionRecord, parseCompletionCsv, validateCompletionRecord, completionRows, COMPLETION_FORM_NOTE, COMPLETION_STATUS_LABEL, type CompletionRecord } from './completionRecord';
import type { Property } from './siteProperty';
import { readFileText } from './projectFile';

const inp: CSSProperties = { width: '100%', padding: 4, borderRadius: 4, border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)', boxSizing: 'border-box' };
const box: CSSProperties = { border: '1px solid var(--border)', borderRadius: 8, padding: 10, marginBottom: 10, minWidth: 0 };
const grid: CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: 8 };

export const COMPLETION_IMPORT_HELP = 'Import a JSON file with the field names below, or CSV lines "field,value" (for example "totalDepth_m,84" and "waterStrikes_m,42;61"; one line "screen,60-78" per screen).';

export function CompletionRecordPanel({ prop, setProp, now }: { prop: Property; setProp: (p: Property) => void; now: () => Date }) {
  const recs = prop.completionRecords ?? [];
  const [text, setText] = useState<Record<string, string>>({});
  const [raw, setRaw] = useState<Record<string, Record<string, string>>>({});
  const [msg, setMsg] = useState<Record<string, string>>({});
  const put = (r: CompletionRecord) => setProp({ ...prop, updatedAt: now().toISOString(), completionRecords: recs.map((x) => (x.id === r.id ? r : x)) });
  const field = (r: CompletionRecord, k: string, v: string) => {
    setRaw((m) => ({ ...m, [r.id]: { ...(m[r.id] ?? {}), [k]: v } }));
    put(normaliseCompletionRecord({ ...r, [k]: v }, r.id));
  };
  const shown = (r: CompletionRecord, k: keyof CompletionRecord) => raw[r.id]?.[k as string] ?? (Array.isArray(r[k]) ? (r[k] as number[]).join('; ') : r[k] == null ? '' : String(r[k]));
  const doImport = (r: CompletionRecord, t: string) => {
    let rec: CompletionRecord; let errs: string[] = [];
    try { rec = normaliseCompletionRecord(JSON.parse(t), r.id); } catch { const c = parseCompletionCsv(t, r.id); rec = c.record; errs = c.errors; }
    rec = { ...rec, locationId: rec.locationId && prop.locations.some((l) => l.id === rec.locationId) ? rec.locationId : r.locationId };
    setRaw((m) => ({ ...m, [r.id]: {} }));
    put(rec);
    setMsg((m) => ({ ...m, [r.id]: errs.length ? errs.join(' ') : 'Imported. Check every figure against the paper record.' }));
  };

  return (
    <div data-testid="completion-record-panel">
      <p style={{ fontSize: 12 }}>{COMPLETION_FORM_NOTE} Figures are shown as "{COMPLETION_STATUS_LABEL}".</p>
      {recs.map((r, k) => {
        const errs = validateCompletionRecord(r);
        const L = `Record ${k + 1}`;
        const f = (key: keyof CompletionRecord, label: string, type = 'text') => (
          <label style={{ fontSize: 12 }}>{`${L} ${label}`}<input style={inp} type={type} value={shown(r, key)} onChange={(e) => field(r, key as string, e.target.value)} /></label>
        );
        return (
          <fieldset key={r.id} style={{ ...box, borderWidth: 2 }} data-testid={`completion-record-${k}`}>
            <legend style={{ fontWeight: 800 }}>{`Completion record ${k + 1}`}</legend>
            <div style={grid}>
              {f('boreholeName', 'borehole name')}
              <label style={{ fontSize: 12 }}>{`${L} location`}
                <select style={inp} value={r.locationId ?? ''} onChange={(e) => put({ ...r, locationId: e.target.value || null })}>
                  <option value="">not linked</option>
                  {prop.locations.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
                </select>
              </label>
              {f('formReference', 'Form 008A reference')}
              {f('authorisationReference', 'WRA authorisation reference')}
              {f('driller', 'driller')}
              {f('drillerLicence', 'driller licence')}
              {f('dateCompleted', 'date completed', 'date')}
              {f('totalDepth_m', 'total drilled depth (m)')}
              {f('waterStrikes_m', 'water strikes (m, separate with ;)')}
              {f('restWaterLevel_m', 'rest water level (m)')}
              {f('casingDepth_m', 'casing depth (m)')}
              {f('casingDiameter_mm', 'casing diameter (mm)')}
              {f('completionYield_m3h', 'yield on completion (m³/h)')}
              {f('yieldMethod', 'yield method (e.g. airlift)')}
              <label style={{ fontSize: 12 }}>{`${L} outcome as recorded`}
                <select style={inp} value={r.outcome} onChange={(e) => put({ ...r, outcome: e.target.value as CompletionRecord['outcome'] })}>
                  {['not stated', 'productive', 'low yield', 'dry'].map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
              </label>
            </div>
            <div style={{ fontSize: 11, marginTop: 6 }}>{COMPLETION_IMPORT_HELP}</div>
            <label style={{ fontSize: 12, display: 'block' }}>{`${L} import (JSON or CSV)`}
              <textarea style={{ ...inp, height: 70, fontFamily: 'monospace' }} value={text[r.id] ?? ''} onChange={(e) => setText((m) => ({ ...m, [r.id]: e.target.value }))} />
            </label>
            <label style={{ fontSize: 12, display: 'block' }}>{`${L} import file`}
              <input type="file" accept=".json,.csv,application/json,text/csv,text/plain" style={{ display: 'block', fontSize: 11 }} onChange={async (e) => { const file = e.target.files?.[0]; e.target.value = ''; if (file) doImport(r, await readFileText(file)); }} />
            </label>
            <button type="button" className="btn btn-secondary" style={{ fontSize: 12 }} onClick={() => doImport(r, text[r.id] ?? '')}>{`Import record ${k + 1}`}</button>
            {msg[r.id] && <div role="status" style={{ fontSize: 12 }}>{msg[r.id]}</div>}
            {errs.length > 0 && <ul style={{ fontSize: 12, color: '#b91c1c' }}>{errs.map((x) => <li key={x}>{x}</li>)}</ul>}
            <table data-testid={`completion-record-${k}-rows`} style={{ borderCollapse: 'collapse', fontSize: 11, width: '100%', marginTop: 6 }}>
              <tbody>{completionRows(r).map((row, i) => <tr key={i}>{row.map((x, j) => <td key={j} style={{ padding: 3, borderBottom: '1px solid var(--border)', verticalAlign: 'top', fontWeight: j === 0 ? 700 : 400 }}>{x}</td>)}</tr>)}</tbody>
            </table>
            <button type="button" className="btn btn-secondary" style={{ fontSize: 11, marginTop: 6 }} onClick={() => setProp({ ...prop, updatedAt: now().toISOString(), completionRecords: recs.filter((x) => x.id !== r.id) })}>{`Remove record ${k + 1}`}</button>
          </fieldset>
        );
      })}
      <button type="button" className="btn btn-secondary" style={{ fontSize: 12 }} onClick={() => setProp({ ...prop, updatedAt: now().toISOString(), completionRecords: [...recs, emptyCompletionRecord(`cr-${now().getTime()}-${recs.length + 1}`, prop.locations[0]?.id ?? null)] })}>Add a completion record</button>
    </div>
  );
}

export default CompletionRecordPanel;
