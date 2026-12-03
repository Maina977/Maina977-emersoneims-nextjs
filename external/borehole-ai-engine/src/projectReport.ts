/**
 * The comparative location report and the pumping-test interpretation report (Pro upgrade,
 * Phase 2, 2026-12-03). Same content model as the site-photo report (sitePhotoReport.ts), so
 * the PDF, Word and Excel writers are shared; CSV and JSON are added here.
 *
 * Report tier (directive section 8): always "Preliminary" here. Field Evidence Reviewed and
 * Final Professional Report need a verified reviewer, which does not exist yet.
 */
import { buildSitePhotoReport, type SitePhotoReport, type ReportSection } from './sitePhotoReport';
import { assess, comparison, type Property } from './siteProperty';
import { NOT_A_GROUNDWATER_RANKING, GROUNDWATER_DISCLAIMER } from './siteConstraints';
import { currentEvidence, evidenceRows, investigationFlag, sharedRecordNotes, NOT_A_WATER_RANKING, EVIDENCE_NOT_FROM_PHOTOS } from './locationEvidence';
import { interpretPumpTest, INSUFFICIENT_FOR_PERMIT, PUMP_TEST_INTERPRETATION_VERSION, type PumpTestInterpretation } from './pumpTestInterpretation';
import { completionRows, validateCompletionRecord, COMPLETION_STATUS_LABEL } from './completionRecord';
import { DATA_LOSS_WARNING } from './projectFile';
import { surveyReportRows, validateSurveyReport, targetMetres, REPORTED_TARGET_LABEL } from './surveyReport';
import { drillingCostEstimate, estimateRows } from './drillingCostEstimate';
import { EVIDENCE_STATUSES, EVIDENCE_STATUS_MEANING, NOT_YET_SUPPLIED } from './evidenceRegister';

export const PROJECT_REPORT_VERSION = 'aquascan-project-report 1.0.0 (2026-12-03)';
export const REPORT_TIER = 'Report tier: Preliminary. Field Evidence Reviewed and Final Professional Report need an authorised, verified reviewer; none is appointed yet, and customers cannot self-certify.';
export const DRILL_TARGET_B = `B. Professional drilling target: ${NOT_YET_SUPPLIED} (a hydrogeologist's reviewed target after field and geophysical work).`;

const where = (g: { latitude: number; longitude: number } | null) => (g ? `${g.latitude.toFixed(5)}, ${g.longitude.toFixed(5)}` : 'not entered');
const locLabel = (p: Property, id: string | null) => p.locations.find((l) => l.id === id)?.label ?? 'not linked to a location';

function statusNotes(): string[] {
  return [REPORT_TIER, ...EVIDENCE_STATUSES.map((s) => `${s}: ${EVIDENCE_STATUS_MEANING[s]}`), `${COMPLETION_STATUS_LABEL}: figures copied from a completion record the customer entered; EmersonEIMS has not checked the document.`];
}

/** Pumping-test sections (shared by both reports). */
export function pumpTestSections(p: Property): { sections: ReportSection[]; interps: PumpTestInterpretation[] } {
  const interps = (p.pumpTests ?? []).map(interpretPumpTest);
  const sections = interps.map((it) => ({ title: `Pumping test: ${it.boreholeName} (${locLabel(p, it.locationId)})`, rows: it.rows, photos: [], sheet: `Test ${it.boreholeName}`.slice(0, 31) }));
  return { sections, interps };
}

export function completionSections(p: Property): ReportSection[] {
  return (p.completionRecords ?? []).map((r) => {
    const errs = validateCompletionRecord(r);
    const rows = completionRows(r);
    if (errs.length) rows.push(['Problems in the record as entered', String(errs.length), errs.join(' ')]);
    return { title: `Completion record: ${r.boreholeName || 'borehole'} (${locLabel(p, r.locationId)})`, rows, photos: [], sheet: `Record ${r.boreholeName || r.id}`.slice(0, 31) };
  });
}

/** Survey reports (slot B, UNVERIFIED) with their indicative cost estimate and the statutory fees. */
export function surveySections(p: Property): ReportSection[] {
  return (p.surveyReports ?? []).map((r) => {
    const g = p.locations.find((l) => l.id === r.locationId)?.gps ?? p.gps;
    const est = drillingCostEstimate(r, g ? { lat: g.latitude, lon: g.longitude } : null);
    const errs = validateSurveyReport(r);
    const rows: [string, string, string][] = [
      ...surveyReportRows(r),
      ...(errs.length ? [['Problems in the report as entered', String(errs.length), errs.join(' ')] as [string, string, string]] : []),
      ...estimateRows(est).map(([a, b, c, d]): [string, string, string] => [a, [b, c].filter(Boolean).join(': '), d]),
      ...est.notes.map((n): [string, string, string] => ['Note', '', n]),
    ];
    return { title: `Survey report: ${r.reportReference || r.hydrogeologist || 'not referenced'} (${locLabel(p, r.locationId)}, UNVERIFIED)`, rows, photos: [], sheet: `Survey ${r.reportReference || r.id}`.slice(0, 31) };
  });
}

export function drillTargetB(p: Property): string {
  const n = (p.surveyReports ?? []).filter((r) => targetMetres(r)).length;
  return n ? `B. ${REPORTED_TARGET_LABEL}: ${n} customer-supplied survey report${n === 1 ? '' : 's'}, Professionally assessed (document unverified). Not a guaranteed depth.` : DRILL_TARGET_B;
}

/** The comparative report: photos and observations per location, each location's own evidence, flags, tests, records. */
export function buildProjectReport(p: Property, when = new Date()): SitePhotoReport {
  const base = buildSitePhotoReport(p, when);
  const cmp = comparison(p);
  const evs = p.locations.map((l) => ({ label: l.label, gps: l.gps, ev: currentEvidence(l.gps, l.evidence) }));
  const sections: ReportSection[] = p.locations.map((l, i) => {
    const a = assess(p, l).assessment;
    const ev = evs[i].ev;
    const flag = investigationFlag(a, l.gps, ev);
    return {
      ...base.sections[i],
      sheet: l.label,
      rows: [
        ['Needs investigation', flag.level, flag.reasons.join(' ')],
        ...base.sections[i].rows,
        ['Groundwater evidence', 'This location\'s coordinates only', EVIDENCE_NOT_FROM_PHOTOS],
        ...evidenceRows(ev, l.gps),
      ],
    };
  });
  const pt = pumpTestSections(p);
  sections.push(...pt.sections, ...completionSections(p), ...surveySections(p));

  const byLabel = new Map(p.locations.map((l, i) => [l.label, i]));
  const rows = cmp.order.map((r) => {
    const i = byLabel.get(r.label)!;
    const l = p.locations[i], ev = evs[i].ev, a = assess(p, l).assessment;
    const flag = investigationFlag(a, l.gps, ev);
    const rg = (k: number) => (ev?.ranges[k] ? `[${ev.ranges[k].status}] ${ev.ranges[k].value}` : '[Unknown] not checked');
    return [String(r.rank), r.label, where(l.gps), r.outcome, String(r.constraints), String(r.checks),
      ev ? `[${ev.availabilityStatus}] ${ev.availabilityStatus === 'Unknown' ? 'Groundwater availability undetermined' : 'records of nearby boreholes'}` : '[Unknown] not checked',
      rg(1), rg(3), `${flag.level}: ${flag.reasons.join(' ')}`];
  });
  const shared = sharedRecordNotes(evs);
  return {
    title: `AquaScan Pro: comparative location report (${when.toISOString().slice(0, 10)})`,
    banner: `${GROUNDWATER_DISCLAIMER} ${REPORT_TIER}`,
    property: [
      ...base.property,
      ['Coordinates confirmed by the customer', p.coordsConfirmedAt ? p.coordsConfirmedAt.replace('T', ' ').slice(0, 16) : 'not confirmed'],
      ['Pumping tests', String((p.pumpTests ?? []).length)], ['Completion records', String((p.completionRecords ?? []).length)],
      ['Drilling-depth target', drillTargetB(p)],
    ],
    sections,
    comparison: {
      head: ['Rank (access and hazards only)', 'Location', 'Coordinates', 'Photos and observations', 'Constraints', 'Checks on site', 'Groundwater evidence', 'Drilling depth of nearby boreholes', 'Yield of nearby boreholes', 'Needs investigation'],
      rows,
      note: [cmp.summary, NOT_A_GROUNDWATER_RANKING, NOT_A_WATER_RANKING, ...shared].filter(Boolean).join(' '),
    },
    notes: [...base.notes, drillTargetB(p), ...statusNotes(), DATA_LOSS_WARNING, `${PROJECT_REPORT_VERSION} · EmersonEIMS`],
  };
}

/** The pumping-test interpretation report (all tests on the property). */
export function buildPumpTestReport(p: Property, when = new Date()): SitePhotoReport {
  const { sections, interps } = pumpTestSections(p);
  return {
    title: `AquaScan Pro: pumping-test interpretation (${when.toISOString().slice(0, 10)})`,
    banner: `A pumping test describes one borehole at the tested rate, for the test duration and season. A sustainable yield needs a registered hydrogeologist's review. ${REPORT_TIER}`,
    property: [['Property', p.name || 'not named'], ['County', p.county || 'not entered'], ['Property GPS', where(p.gps)], ['Tests', String(interps.length)]],
    sections,
    comparison: {
      head: ['Borehole', 'Location', 'Outcome', 'WRA test rule', 'Specific capacity (end of test)', 'Recovery', 'Sustainable yield'],
      rows: interps.map((it) => [it.boreholeName, locLabel(p, it.locationId), it.outcome, it.permit.sufficient ? 'meets the rule' : INSUFFICIENT_FOR_PERMIT,
        it.constant?.specificCapacity ? `${Number(it.constant.specificCapacity.value_m3h_per_m.toPrecision(3))} m³/h per m [Measured]` : '-',
        it.recoveryPercent != null ? `${Math.round(it.recoveryPercent)} % [Measured]` : '-', `${it.sustainable.value} [${it.sustainable.status}]`]),
      note: 'Each test is interpreted on its own readings. Model parameters (transmissivity, storativity, well losses) are Indicative: they depend on the stated assumptions.',
    },
    notes: [...statusNotes(), DATA_LOSS_WARNING, `${PUMP_TEST_INTERPRETATION_VERSION}; ${PROJECT_REPORT_VERSION} · EmersonEIMS`],
  };
}

/* ───────────────────────── CSV and JSON ───────────────────────── */

const csvCell = (s: string) => { const t = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s; return /[",\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };

export function reportCsv(r: SitePhotoReport): string {
  const out: string[][] = [['section', 'item', 'value', 'basis'], ['', 'Title', r.title, ''], ['', 'Notice', r.banner, '']];
  for (const [k, v] of r.property) out.push(['Property', k, v, '']);
  out.push(['Comparison', 'Columns', r.comparison.head.join(' | '), '']);
  for (const row of r.comparison.rows) out.push(['Comparison', row[1] ?? '', row.join(' | '), '']);
  out.push(['Comparison', 'Note', r.comparison.note, '']);
  for (const s of r.sections) {
    for (const [a, b, c] of s.rows) out.push([s.title, a, b, c]);
    for (const ph of s.photos) out.push([s.title, 'Photo', ph.caption, 'Image in the PDF, Word and Excel reports']);
  }
  for (const n of r.notes) out.push(['Notes', '', n, '']);
  return '﻿' + out.map((row) => row.map(csvCell).join(',')).join('\r\n');
}

/** JSON: the same content; photo images left out (they are in the PDF, Word and Excel reports). */
export function reportJson(r: SitePhotoReport): string {
  return JSON.stringify({ ...r, sections: r.sections.map((s) => ({ title: s.title, rows: s.rows, photos: s.photos.map((ph) => ({ label: ph.label, caption: ph.caption })) })), version: PROJECT_REPORT_VERSION }, null, 2);
}
