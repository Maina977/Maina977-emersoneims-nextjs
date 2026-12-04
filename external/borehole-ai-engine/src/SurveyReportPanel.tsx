/**
 * Survey reports (output B) and the indicative drilling-cost estimate (Pro upgrade, Phase 2
 * part 2, 2026-12-03; management Option A). The customer uploads or enters a hydrogeologist's
 * survey report; AquaScan reads candidate figures from it (in the browser), the customer checks
 * them, and the reported target is shown as "Reported drilling target — verification pending"
 * (UNVERIFIED). The file is never uploaded: only its name, size and SHA-256 are kept.
 */
import { useState, type CSSProperties } from 'react';
import {
  emptySurveyReport, normaliseSurveyReport, validateSurveyReport, surveyReportRows, extractSurveyFields, applyExtracted, sha256OfBytes, pdfTextInBrowser,
  REPORTED_TARGET_LABEL, SURVEY_UNVERIFIED_NOTE, FINAL_REPORT_DISABLED, MAX_SURVEY_FILE_BYTES, type SurveyReportRecord,
} from './surveyReport';
import { drillingCostEstimate, estimateRows, REQUEST_EIMS_QUOTATION } from './drillingCostEstimate';
import type { Property } from './siteProperty';
import { readFileText, readFileBytes } from './projectFile';

const inp: CSSProperties = { width: '100%', padding: 4, borderRadius: 4, border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)', boxSizing: 'border-box' };
const box: CSSProperties = { border: '1px solid var(--border)', borderRadius: 8, padding: 10, marginBottom: 10, minWidth: 0 };
const grid: CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: 8 };
const td: CSSProperties = { padding: 3, borderBottom: '1px solid var(--border)', verticalAlign: 'top' };

export type PdfReader = (bytes: ArrayBuffer) => Promise<string>;

/** Site coordinates for a report: its location's own, else the property's. */
export function siteForSurvey(prop: Property, r: SurveyReportRecord): { lat: number; lon: number } | null {
  const g = prop.locations.find((l) => l.id === r.locationId)?.gps ?? prop.gps;
  return g ? { lat: g.latitude, lon: g.longitude } : null;
}

export function SurveyReportPanel({ prop, setProp, now, readPdf = pdfTextInBrowser }: { prop: Property; setProp: (p: Property) => void; now: () => Date; readPdf?: PdfReader }) {
  const recs = prop.surveyReports ?? [];
  const [raw, setRaw] = useState<Record<string, Record<string, string>>>({});
  const [msg, setMsg] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const put = (r: SurveyReportRecord) => setProp({ ...prop, updatedAt: now().toISOString(), surveyReports: recs.map((x) => (x.id === r.id ? normaliseSurveyReport(r, r.id) : x)) });
  const field = (r: SurveyReportRecord, k: keyof SurveyReportRecord, v: string) => {
    setRaw((m) => ({ ...m, [r.id]: { ...(m[r.id] ?? {}), [k]: v } }));
    put(normaliseSurveyReport({ ...r, [k]: v }, r.id));
  };
  const shown = (r: SurveyReportRecord, k: keyof SurveyReportRecord) => raw[r.id]?.[k as string] ?? (r[k] == null ? '' : String(r[k]));

  const onFile = async (r: SurveyReportRecord, f: File) => {
    // Re-review N4: refuse files over the cap before reading any byte.
    if (f.size > MAX_SURVEY_FILE_BYTES) { setMsg((m) => ({ ...m, [r.id]: [`${f.name} is larger than ${MAX_SURVEY_FILE_BYTES / 1024 / 1024} MB and was not read. Enter the figures from the report below.`] })); return; }
    setBusy((b) => ({ ...b, [r.id]: true }));
    const out: string[] = [];
    try {
      const bytes = await readFileBytes(f);
      const sha = await sha256OfBytes(bytes);
      let text = '';
      try { text = /\.pdf$/i.test(f.name) || f.type === 'application/pdf' ? await readPdf(bytes) : await readFileText(f); }
      catch { out.push('The text of this file could not be read in the browser (for example a scanned PDF). Enter the figures from the report below.'); }
      const ex = text ? extractSurveyFields(text) : [];
      const next = applyExtracted({ ...r, file: { name: f.name.slice(0, 200), bytes: f.size, sha256: sha } }, ex);
      setRaw((m) => ({ ...m, [r.id]: {} }));
      put(next);
      if (text) out.push(ex.length ? `Read from the document (check each against the report): ${ex.map((x) => `${x.field} = ${x.value}`).join('; ')}.` : 'No target, name or date could be read from the text: enter them from the report.');
      out.push('The file stays in this browser; only its name, size and fingerprint (SHA-256) are kept. Status: UNVERIFIED.');
    } catch (e) { out.push(`The file could not be read: ${(e as Error).message}`); }
    setMsg((m) => ({ ...m, [r.id]: out }));
    setBusy((b) => ({ ...b, [r.id]: false }));
  };

  return (
    <div data-testid="survey-report-panel">
      <p style={{ fontSize: 12 }}>{SURVEY_UNVERIFIED_NOTE}</p>
      <p style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{FINAL_REPORT_DISABLED}</p>
      {recs.map((r, k) => {
        const L = `Survey ${k + 1}`;
        const errs = validateSurveyReport(r);
        const est = drillingCostEstimate(r, siteForSurvey(prop, r));
        const f = (key: keyof SurveyReportRecord, label: string, type = 'text') => (
          <label style={{ fontSize: 12 }}>{`${L} ${label}`}<input style={inp} type={type} value={shown(r, key)} onChange={(e) => field(r, key, e.target.value)} /></label>
        );
        return (
          <fieldset key={r.id} style={{ ...box, borderWidth: 2 }} data-testid={`survey-report-${k}`}>
            <legend style={{ fontWeight: 800 }}>{`Survey report ${k + 1} (UNVERIFIED)`}</legend>
            <label style={{ fontSize: 12, display: 'block' }}>{`${L} report file (PDF or text; read in this browser, not uploaded)`}
              <input type="file" accept=".pdf,.txt,application/pdf,text/plain" disabled={!!busy[r.id]} style={{ display: 'block', fontSize: 11 }} onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ''; if (file) void onFile(r, file); }} />
            </label>
            {(msg[r.id] ?? []).length > 0 && <div role="status" style={{ fontSize: 12 }}>{(msg[r.id] ?? []).map((m) => <div key={m}>{m}</div>)}</div>}
            <div style={{ ...grid, marginTop: 6 }}>
              <label style={{ fontSize: 12 }}>{`${L} location`}
                <select style={inp} value={r.locationId ?? ''} onChange={(e) => put({ ...r, locationId: e.target.value || null })}>
                  <option value="">not linked</option>
                  {prop.locations.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
                </select>
              </label>
              {f('targetDepthM', 'target depth (m)')}
              {f('targetFromM', 'or interval from (m)')}
              {f('targetToM', 'interval to (m)')}
              <label style={{ fontSize: 12 }}>{`${L} formation at the target (as the report states)`}
                <select style={inp} value={r.formation} onChange={(e) => put({ ...r, formation: e.target.value as SurveyReportRecord['formation'] })}>
                  <option value="not stated">not stated</option><option value="soft">soft / sedimentary</option><option value="hard">hard rock</option>
                </select>
              </label>
              {f('casingLengthM', 'casing length (m, if given)')}
              {f('screenLengthM', 'screen length (m, if given)')}
              {f('hydrogeologist', 'hydrogeologist (as printed)')}
              {f('registrationNo', 'registration number (as printed)')}
              {f('company', 'company')}
              {f('reportReference', 'report reference')}
              {f('reportDate', 'report date', 'date')}
            </div>
            {errs.length > 0 && <ul style={{ fontSize: 12, color: '#b91c1c' }}>{errs.map((x) => <li key={x}>{x}</li>)}</ul>}
            <table data-testid={`survey-report-${k}-rows`} style={{ borderCollapse: 'collapse', fontSize: 11, width: '100%', marginTop: 6 }}>
              <tbody>{surveyReportRows(r).map((row, i) => <tr key={i}>{row.map((x, j) => <td key={j} style={{ ...td, fontWeight: j === 0 ? 700 : 400 }}>{x}</td>)}</tr>)}</tbody>
            </table>
            <div data-testid={`survey-report-${k}-estimate`} style={{ marginTop: 8, overflowX: 'auto' }}>
              <div style={{ fontSize: 13, fontWeight: 700 }}>{`Indicative drilling-cost estimate for the ${REPORTED_TARGET_LABEL.toLowerCase()} (${est.target})`}</div>
              <table style={{ borderCollapse: 'collapse', fontSize: 11, width: '100%' }}>
                <thead><tr>{['Item', 'Quantity and rate', 'Amount', 'Approval and source'].map((h) => <th key={h} style={{ ...td, textAlign: 'left' }}>{h}</th>)}</tr></thead>
                <tbody>{estimateRows(est).map((row, i) => <tr key={i}>{row.map((x, j) => <td key={j} style={{ ...td, fontWeight: j === 0 || x === REQUEST_EIMS_QUOTATION ? 700 : 400 }}>{x}</td>)}</tr>)}</tbody>
              </table>
              <div style={{ fontSize: 12, fontWeight: 700, marginTop: 4 }}>{est.subtotalLabel}</div>
              {est.notes.map((n) => <div key={n} style={{ fontSize: 11 }}>{n}</div>)}
            </div>
            <button type="button" className="btn btn-secondary" style={{ fontSize: 11, marginTop: 6 }} onClick={() => setProp({ ...prop, updatedAt: now().toISOString(), surveyReports: recs.filter((x) => x.id !== r.id) })}>{`Remove survey report ${k + 1}`}</button>
          </fieldset>
        );
      })}
      <button type="button" className="btn btn-secondary" style={{ fontSize: 12 }} onClick={() => setProp({ ...prop, updatedAt: now().toISOString(), surveyReports: [...recs, emptySurveyReport(`sr-${now().getTime()}-${recs.length + 1}`, prop.locations[0]?.id ?? null)] })}>Add a survey report</button>
    </div>
  );
}

export default SurveyReportPanel;
