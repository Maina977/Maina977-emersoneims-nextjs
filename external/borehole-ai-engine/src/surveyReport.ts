/**
 * Hydrogeologist's survey report: the reported drilling target (output B), uploaded or entered
 * by the customer (Pro upgrade, Phase 2 part 2, 2026-12-03; management Option A).
 *
 * Safeguards:
 *  - Every customer-supplied report is UNVERIFIED. documentStatus is the literal 'UNVERIFIED':
 *    normaliseSurveyReport() sets it on every path (form, file, import, project file), and no
 *    code path here can produce a verified report. Verification needs an independent check
 *    (reviewer workflow, not built; Final Professional Report stays disabled).
 *  - The target is shown as "Reported drilling target — verification pending", evidence status
 *    "Indicative (document unverified)" (re-review B1: "Professionally assessed" needs a verified
 *    reviewer, as for a pump-test recommendation). It is never a guaranteed depth. It is
 *    slot B, distinct from A (regional records) and C (completion record).
 *  - Text read from a document only pre-fills the form; the customer checks each figure. The
 *    hydrogeologist's name and registration are kept exactly as typed or read, never checked
 *    against a register here, and never invented.
 *  - The file itself stays in the browser: only its name, size and SHA-256 are kept.
 */
export const REPORTED_TARGET_LABEL = 'Reported drilling target — verification pending';
export const SURVEY_STATUS_LABEL = 'Indicative (document unverified)';
export const SURVEY_UNVERIFIED_NOTE = 'Survey report supplied by the customer: UNVERIFIED until EmersonEIMS or an appointed reviewer checks it against the original. The name and registration are shown as typed; they have not been checked. A reported target is the hydrogeologist\'s recommendation, not a guaranteed depth: the depth at which water is found is known only after drilling.';
export const FINAL_REPORT_DISABLED = 'Professional approval and the Final Professional Report are disabled until management appoints and verifies a reviewer.';

export type Formation = 'soft' | 'hard' | 'not stated';

export interface SurveyReportRecord {
  id: string;
  locationId: string | null;
  company: string;
  hydrogeologist: string;
  /** As typed or read from the report: NOT checked against any register. */
  registrationNo: string;
  reportReference: string;
  reportDate: string;
  /** A single target depth, or an interval (from-to). */
  targetDepthM: number | null;
  targetFromM: number | null;
  targetToM: number | null;
  /** The formation the report expects at the target (customer selects from the report). */
  formation: Formation;
  /** Casing and screen lengths if the report recommends them. */
  casingLengthM: number | null;
  screenLengthM: number | null;
  file: { name: string; bytes: number; sha256: string } | null;
  /** Always UNVERIFIED for anything a customer supplies. */
  documentStatus: 'UNVERIFIED';
}

const fin = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const numOrNull = (x: unknown): number | null => { const v = typeof x === 'string' && x.trim() !== '' ? Number(x.trim().replace(',', '.')) : x; return fin(v) ? v : null; };
const s = (x: unknown, max = 200) => (typeof x === 'string' ? x.slice(0, max) : '');

export function emptySurveyReport(id: string, locationId: string | null = null): SurveyReportRecord {
  return { id, locationId, company: '', hydrogeologist: '', registrationNo: '', reportReference: '', reportDate: '', targetDepthM: null, targetFromM: null, targetToM: null, formation: 'not stated', casingLengthM: null, screenLengthM: null, file: null, documentStatus: 'UNVERIFIED' };
}

/** Any object (form, import, project file) → a record. Unknown fields dropped; status forced UNVERIFIED. */
export function normaliseSurveyReport(x: any, id: string): SurveyReportRecord {
  const o = x && typeof x === 'object' ? x : {};
  const f = o.file && typeof o.file === 'object' && typeof o.file.sha256 === 'string' && /^[0-9a-f]{64}$/.test(o.file.sha256) ? { name: s(o.file.name), bytes: fin(o.file.bytes) ? o.file.bytes : 0, sha256: o.file.sha256 } : null;
  return {
    id, locationId: typeof o.locationId === 'string' ? o.locationId : null,
    company: s(o.company), hydrogeologist: s(o.hydrogeologist), registrationNo: s(o.registrationNo, 60), reportReference: s(o.reportReference, 120), reportDate: s(o.reportDate, 40),
    targetDepthM: numOrNull(o.targetDepthM), targetFromM: numOrNull(o.targetFromM), targetToM: numOrNull(o.targetToM),
    formation: o.formation === 'soft' || o.formation === 'hard' ? o.formation : 'not stated',
    casingLengthM: numOrNull(o.casingLengthM), screenLengthM: numOrNull(o.screenLengthM),
    file: f, documentStatus: 'UNVERIFIED',
  };
}

/** The metres to drill: [shallowest, deepest] of the reported target, or null. */
export function targetMetres(r: SurveyReportRecord): [number, number] | null {
  if (fin(r.targetFromM) && fin(r.targetToM) && r.targetFromM > 0 && r.targetToM >= r.targetFromM) return [r.targetFromM, r.targetToM];
  if (fin(r.targetDepthM) && r.targetDepthM > 0) return [r.targetDepthM, r.targetDepthM];
  return null;
}

export function targetText(r: SurveyReportRecord): string {
  const m = targetMetres(r);
  if (!m) return 'not entered';
  return m[0] === m[1] ? `${m[0]} m` : `${m[0]}-${m[1]} m`;
}

export function validateSurveyReport(r: SurveyReportRecord): string[] {
  const e: string[] = [];
  const m = targetMetres(r);
  if (!m) e.push('Enter the drilling target from the report: one depth, or an interval (from and to, in metres).');
  else if (m[1] > 1500) e.push(`A drilling target of ${m[1]} m is not plausible (at most 1500 m).`);
  if (fin(r.targetFromM) !== fin(r.targetToM)) e.push('An interval needs both "from" and "to".');
  if (fin(r.targetFromM) && fin(r.targetToM) && !(r.targetToM >= r.targetFromM)) e.push('The interval "to" must be deeper than "from".');
  if (fin(r.targetDepthM) && fin(r.targetFromM)) e.push('Enter either one target depth or an interval, not both.');
  if (!r.hydrogeologist.trim()) e.push('Enter the hydrogeologist\'s name as printed on the report.');
  if (!r.reportDate.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(r.reportDate)) e.push('Enter the report date (YYYY-MM-DD).');
  if (m && r.casingLengthM != null && !(r.casingLengthM > 0 && r.casingLengthM <= m[1])) e.push(`Casing length ${r.casingLengthM} m must be more than 0 and not deeper than the target (${m[1]} m).`);
  if (m && r.screenLengthM != null && !(r.screenLengthM > 0 && r.screenLengthM <= m[1])) e.push(`Screen length ${r.screenLengthM} m must be more than 0 and not longer than the target depth (${m[1]} m).`);
  return e;
}

export type ReportRow = [string, string, string];

/** Report rows for slot B. */
export function surveyReportRows(r: SurveyReportRecord): ReportRow[] {
  const L = `[${SURVEY_STATUS_LABEL}] `;
  return [
    ['B. ' + REPORTED_TARGET_LABEL, targetText(r), `${L}${SURVEY_UNVERIFIED_NOTE}`],
    ['Hydrogeologist (as typed)', `${r.hydrogeologist || 'not entered'}${r.registrationNo ? `, registration ${r.registrationNo} (as typed, not checked)` : ', registration not entered'}`, 'Not checked against the WRA or professional register.'],
    ['Company', r.company || 'not entered', 'As typed.'],
    ['Report', `${r.reportReference || 'no reference'}, dated ${r.reportDate || 'not entered'}`, r.file ? `File kept in this browser only: ${r.file.name} (${r.file.bytes} bytes), SHA-256 ${r.file.sha256}.` : 'No file attached; figures entered by the customer.'],
    ['Formation at the target (from the report)', r.formation === 'not stated' ? 'not stated' : r.formation === 'hard' ? 'hard rock' : 'soft / sedimentary', 'As selected by the customer from the report.'],
    ['Document status', 'UNVERIFIED', `${FINAL_REPORT_DISABLED}`],
  ];
}

/** For FieldValidationData.professionalDrillingTarget (slot B; reviewVerified always false). */
export function surveyForFieldData(r: SurveyReportRecord) {
  const m = targetMetres(r);
  if (!m) return undefined;
  return {
    drillingDepthM: m[1], ...(m[0] !== m[1] ? { fromM: m[0], toM: m[1] } : {}),
    source: [r.hydrogeologist, r.company].filter(Boolean).join(', ') || 'survey report (customer supplied)',
    reportReference: r.reportReference || 'not referenced', date: r.reportDate,
    hydrogeologist: r.hydrogeologist, registrationNo: r.registrationNo, company: r.company,
    reviewVerified: false as const,
  };
}

/* ───────────────────── reading the report text ───────────────────── */

export interface Extracted { field: keyof SurveyReportRecord; value: string | number; text: string }

const NUM = '(\\d{1,4}(?:[.,]\\d+)?)';
/**
 * Candidate figures from the report's text. Pre-fill only: the customer must check each one
 * against the report. Nothing is guessed: a field the text does not state is left empty, and
 * the formation is never inferred from geology words.
 */
export function extractSurveyFields(text: string): Extracted[] {
  const t = String(text ?? '').replace(/\s+/g, ' ');
  const out: Extracted[] = [];
  const num = (v: string) => Number(v.replace(',', '.'));
  const tgt = new RegExp(`(recommended|proposed|target|drilling)\\s+(?:drilling\\s+)?depth[^0-9]{0,40}?${NUM}\\s*(?:m|metres|meters)?\\s*(?:-|–|to)\\s*${NUM}\\s*(?:m\\b|metres|meters)`, 'i').exec(t);
  if (tgt) {
    out.push({ field: 'targetFromM', value: num(tgt[2]), text: tgt[0] }, { field: 'targetToM', value: num(tgt[3]), text: tgt[0] });
  } else {
    const one = new RegExp(`(recommended|proposed|target|drilling)\\s+(?:drilling\\s+)?depth[^0-9]{0,40}?${NUM}\\s*(?:m\\b|metres|meters)`, 'i').exec(t)
      ?? new RegExp(`drill(?:ed)?\\s+to\\s+(?:a\\s+depth\\s+of\\s+)?${NUM}\\s*(?:m\\b|metres|meters)`, 'i').exec(t);
    if (one) out.push({ field: 'targetDepthM', value: num(one[one.length - 1]), text: one[0] });
  }
  const pick = (field: keyof SurveyReportRecord, re: RegExp) => { const m = re.exec(t); if (m) out.push({ field, value: m[1].trim().replace(/[.,;]+$/, ''), text: m[0] }); };
  pick('hydrogeologist', /hydrogeologist\s*(?:name)?\s*[:\-]\s*([A-Z][A-Za-z.'\- ]{2,60}?)(?=\s+(?:registration|reg\.|licen[cs]e|company|date|report|signature|$)|[,;]|$)/i);
  pick('registrationNo', /(?:registration|reg\.?)\s*(?:no\.?|number)?\s*[:\-]\s*([A-Z0-9][A-Z0-9/\-]{2,29})/i);
  pick('company', /(?:company|consultants?|firm|prepared by)\s*[:\-]\s*([A-Z][A-Za-z0-9&.'\- ]{2,80}?)(?=\s+(?:hydrogeologist|registration|date|report|$)|[,;]|$)/i);
  pick('reportReference', /report\s*(?:no\.?|ref(?:erence)?\.?|number)\s*[:\-]?\s*([A-Z0-9][A-Z0-9/\-]{2,39})/i);
  const d = /(?:report\s+)?date\s*[:\-]\s*(\d{4}-\d{2}-\d{2}|\d{1,2}[/.]\d{1,2}[/.]\d{4})/i.exec(t);
  if (d) {
    const v = d[1];
    const iso = /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : (() => { const [a, b, c] = v.split(/[/.]/).map(Number); return `${c}-${String(b).padStart(2, '0')}-${String(a).padStart(2, '0')}`; })();
    if (!Number.isNaN(Date.parse(iso))) out.push({ field: 'reportDate', value: iso, text: d[0] });
  }
  pick('casingLengthM', new RegExp(`casing\\s*(?:length)?\\s*[:\\-]\\s*${NUM}\\s*m\\b`, 'i'));
  pick('screenLengthM', new RegExp(`screen\\s*(?:length)?\\s*[:\\-]\\s*${NUM}\\s*m\\b`, 'i'));
  return out.map((x) => (x.field === 'casingLengthM' || x.field === 'screenLengthM' ? { ...x, value: num(String(x.value)) } : x));
}

/** Applies extracted candidates to a record (as pre-fill), re-normalised: still UNVERIFIED. */
export function applyExtracted(r: SurveyReportRecord, ex: Extracted[]): SurveyReportRecord {
  const o: Record<string, unknown> = { ...r };
  for (const x of ex) o[x.field] = x.value;
  return normaliseSurveyReport(o, r.id);
}

/** SHA-256 of the file, in the browser (Web Crypto). The file is not uploaded. */
export async function sha256OfBytes(bytes: ArrayBuffer): Promise<string> {
  const d = await (globalThis as any).crypto.subtle.digest('SHA-256', Uint8Array.from(new Uint8Array(bytes)));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Re-review N4: survey files over this size are refused before reading (same cap as a project file). */
export const MAX_SURVEY_FILE_BYTES = 50 * 1024 * 1024;

/** Text of a PDF in the browser (pdfjs-dist, loaded on demand). Throws when it cannot be read. */
export async function pdfTextInBrowser(bytes: ArrayBuffer): Promise<string> {
  if (bytes.byteLength > MAX_SURVEY_FILE_BYTES) throw new Error(`The file is larger than ${MAX_SURVEY_FILE_BYTES / 1024 / 1024} MB.`);
  const pdfjs: any = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();
  const doc = await pdfjs.getDocument({ data: new Uint8Array(bytes) }).promise;
  const parts: string[] = [];
  for (let p = 1; p <= Math.min(doc.numPages, 60); p++) {
    const c = await (await doc.getPage(p)).getTextContent();
    parts.push(c.items.map((i: any) => i.str).join(' '));
  }
  return parts.join('\n');
}
