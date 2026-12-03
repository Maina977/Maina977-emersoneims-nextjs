/**
 * Borehole completion record (output C, actual drilled depth): entered or imported by the
 * customer from a WRA 008A-style completion record (Pro upgrade, Phase 2, 2026-12-03).
 *
 * The figures are what the driller measured, so their evidence status is Measured; the
 * document itself has not been checked, so every output says "Measured, document not
 * verified". documentVerified can only be set by a future verification workflow:
 * normaliseCompletionRecord() always clears it.
 */
export const COMPLETION_STATUS_LABEL = 'Measured, document not verified';
export const COMPLETION_FORM_NOTE = 'Enter the figures exactly as they appear on the driller\'s completion record (WRA Form 008A or equivalent). EmersonEIMS has not checked the document.';

export interface CompletionRecord {
  id: string;
  locationId: string | null;
  boreholeName: string;
  /** WRA completion record (Form 008A) reference, as printed. */
  formReference: string;
  /** WRA authorisation / permit reference for drilling, as printed. */
  authorisationReference: string;
  driller: string;
  drillerLicence: string;
  dateCompleted: string;
  totalDepth_m: number | null;
  waterStrikes_m: number[];
  restWaterLevel_m: number | null;
  casingDepth_m: number | null;
  casingDiameter_mm: number | null;
  screens: { from_m: number; to_m: number }[];
  /** Yield measured on completion (e.g. airlift), as recorded. */
  completionYield_m3h: number | null;
  yieldMethod: string;
  outcome: 'productive' | 'low yield' | 'dry' | 'not stated';
  /** Only a verification workflow may set this (none exists yet). */
  documentVerified: false;
}

const fin = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const numOrNull = (x: unknown): number | null => { const v = typeof x === 'string' && x.trim() !== '' ? Number(x.trim().replace(',', '.')) : x; return fin(v) ? v : null; };

export function emptyCompletionRecord(id: string, locationId: string | null = null): CompletionRecord {
  return { id, locationId, boreholeName: '', formReference: '', authorisationReference: '', driller: '', drillerLicence: '', dateCompleted: '', totalDepth_m: null, waterStrikes_m: [], restWaterLevel_m: null, casingDepth_m: null, casingDiameter_mm: null, screens: [], completionYield_m3h: null, yieldMethod: '', outcome: 'not stated', documentVerified: false };
}

/** Any object (form, JSON import) → a record; unknown fields dropped, verification cleared. */
export function normaliseCompletionRecord(x: any, id: string): CompletionRecord {
  const o = x && typeof x === 'object' ? x : {};
  const nums = (v: unknown): number[] => (Array.isArray(v) ? v : typeof v === 'string' ? v.split(/[;|\s]+/) : []).map(numOrNull).filter((n): n is number => n !== null);
  const screens = Array.isArray(o.screens) ? o.screens.map((s: any) => ({ from_m: numOrNull(s?.from_m), to_m: numOrNull(s?.to_m) })).filter((s: any) => s.from_m !== null && s.to_m !== null) : [];
  const outcome = ['productive', 'low yield', 'dry'].includes(o.outcome) ? o.outcome : 'not stated';
  return {
    id, locationId: typeof o.locationId === 'string' ? o.locationId : null,
    boreholeName: String(o.boreholeName ?? ''), formReference: String(o.formReference ?? ''), authorisationReference: String(o.authorisationReference ?? ''),
    driller: String(o.driller ?? ''), drillerLicence: String(o.drillerLicence ?? ''), dateCompleted: String(o.dateCompleted ?? ''),
    totalDepth_m: numOrNull(o.totalDepth_m), waterStrikes_m: nums(o.waterStrikes_m), restWaterLevel_m: numOrNull(o.restWaterLevel_m),
    casingDepth_m: numOrNull(o.casingDepth_m), casingDiameter_mm: numOrNull(o.casingDiameter_mm), screens,
    completionYield_m3h: numOrNull(o.completionYield_m3h), yieldMethod: String(o.yieldMethod ?? ''), outcome, documentVerified: false,
  };
}

/** "key,value" lines (CSV) → record. Keys are the field names above; water strikes separated by ";". */
export function parseCompletionCsv(text: string, id: string): { record: CompletionRecord; errors: string[] } {
  const obj: Record<string, unknown> = {};
  const errors: string[] = [];
  const screens: { from_m: string; to_m: string }[] = [];
  String(text ?? '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean).forEach((l, i) => {
    const k = l.indexOf(',');
    if (k < 0) { errors.push(`Line ${i + 1}: expected "field,value".`); return; }
    const key = l.slice(0, k).trim(), val = l.slice(k + 1).trim().replace(/^"|"$/g, '');
    if (key === 'field') return;
    if (key === 'screen') { const [a, b] = val.split(/[-;]/).map((s) => s.trim()); screens.push({ from_m: a, to_m: b }); return; }
    obj[key] = val;
  });
  obj.screens = screens;
  return { record: normaliseCompletionRecord(obj, id), errors };
}

/** Problems with the figures as entered (they are refused, never corrected). */
export function validateCompletionRecord(r: CompletionRecord): string[] {
  const e: string[] = [];
  const D = r.totalDepth_m;
  if (D === null) e.push('Total drilled depth is required (metres below ground, as recorded).');
  else if (!(D > 0 && D <= 1500)) e.push(`Total drilled depth ${D} m is not plausible (more than 0, at most 1500 m).`);
  if (D !== null && D > 0) {
    for (const w of r.waterStrikes_m) if (!(w > 0 && w <= D)) e.push(`Water strike at ${w} m is outside the drilled depth (0-${D} m).`);
    if (r.restWaterLevel_m !== null && !(r.restWaterLevel_m >= 0 && r.restWaterLevel_m < D)) e.push(`Rest water level ${r.restWaterLevel_m} m must be between 0 and the drilled depth (${D} m).`);
    if (r.casingDepth_m !== null && !(r.casingDepth_m > 0 && r.casingDepth_m <= D)) e.push(`Casing depth ${r.casingDepth_m} m is outside the drilled depth.`);
    for (const s of r.screens) if (!(s.from_m >= 0 && s.to_m > s.from_m && s.to_m <= D)) e.push(`Screen ${s.from_m}-${s.to_m} m is not a valid interval within the drilled depth.`);
  }
  if (r.completionYield_m3h !== null && !(r.completionYield_m3h >= 0 && r.completionYield_m3h <= 500)) e.push(`Completion yield ${r.completionYield_m3h} m³/h is not plausible.`);
  if (r.outcome === 'dry' && r.completionYield_m3h !== null && r.completionYield_m3h > 0) e.push('The record says dry but gives a yield above 0: check the record.');
  if (r.outcome === 'dry' && r.waterStrikes_m.length) e.push('The record says dry but lists water strikes: check the record.');
  if (!r.formReference.trim()) e.push('The completion record (Form 008A) reference is required so the document can be traced.');
  return e;
}

export type ReportRow = [string, string, string];

/** Report rows; every figure carries the "Measured, document not verified" label. */
export function completionRows(r: CompletionRecord): ReportRow[] {
  const L = `[${COMPLETION_STATUS_LABEL}] `;
  const src = `Completion record ${r.formReference || '(no reference)'}${r.driller ? `, driller ${r.driller}` : ''}${r.drillerLicence ? ` (licence ${r.drillerLicence})` : ''}${r.dateCompleted ? `, completed ${r.dateCompleted}` : ''}${r.authorisationReference ? `; authorisation ${r.authorisationReference}` : ''}.`;
  const rows: ReportRow[] = [['Completion record', r.boreholeName || 'Borehole (not named)', `${L}${src} ${COMPLETION_FORM_NOTE}`]];
  rows.push(['C. Actual drilled depth', r.totalDepth_m !== null ? `${r.totalDepth_m} m` : 'not entered', `${L}Drilled depth as recorded by the driller.`]);
  rows.push(['C. Depth to productive formation (water strikes)', r.waterStrikes_m.length ? r.waterStrikes_m.map((w) => `${w} m`).join(', ') : r.outcome === 'dry' ? 'none (dry)' : 'not recorded', `${L}Water strikes logged while drilling.`]);
  rows.push(['C. Rest water level', r.restWaterLevel_m !== null ? `${r.restWaterLevel_m} m below ground` : 'not recorded', `${L}Level after completion; it changes with the seasons.`]);
  if (r.casingDepth_m !== null || r.casingDiameter_mm !== null) rows.push(['Casing', `${r.casingDepth_m ?? '-'} m${r.casingDiameter_mm !== null ? `, ${r.casingDiameter_mm} mm` : ''}`, `${L}As recorded.`]);
  if (r.screens.length) rows.push(['Screens', r.screens.map((s) => `${s.from_m}-${s.to_m} m`).join(', '), `${L}As recorded.`]);
  rows.push(['Yield on completion', r.completionYield_m3h !== null ? `${r.completionYield_m3h} m³/h${r.yieldMethod ? ` (${r.yieldMethod})` : ''}` : 'not recorded', `${L}A completion (e.g. airlift) yield is short and is not a sustainable yield; only a full pumping test reviewed by a hydrogeologist gives that.`]);
  rows.push(['Outcome as recorded', r.outcome, r.outcome === 'dry' ? `${L}Recorded dry: do not install a pump; ask the hydrogeologist to review the log and consider another location.` : `${L}As recorded.`]);
  return rows;
}

/** Fields for FieldValidationData.completionRecord (feeds the three depths, slot C). */
export function completionForFieldData(r: CompletionRecord): { submittedDate: string; referenceNo?: string; totalDepthM?: number; waterStrikesM?: number[]; restWaterLevelM?: number; documentVerified: false } {
  return {
    submittedDate: r.dateCompleted, referenceNo: r.formReference || undefined,
    ...(r.totalDepth_m !== null ? { totalDepthM: r.totalDepth_m } : {}),
    ...(r.waterStrikes_m.length ? { waterStrikesM: [...r.waterStrikes_m] } : {}),
    ...(r.restWaterLevel_m !== null ? { restWaterLevelM: r.restWaterLevel_m } : {}),
    documentVerified: false,
  };
}
