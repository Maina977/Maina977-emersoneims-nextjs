/**
 * Generator Oracle: cited fault-code lookup (re-enable 2026-11-29; review S2, S3).
 *
 * Only two kinds of code are given a meaning, and each carries its citation:
 *   1. SAE J1939 SPN/FMI pairs whose SPN parameter name and FMI failure mode are
 *      listed in the public documents of
 *      data/generator-oracle/references/j1939-public-sources-2026-11-29.json.
 *      The meaning is written in EmersonEIMS's own words (FMI text from
 *      lib/data/j1939FaultCodes.ts); the parameter name is the identifier the
 *      sources give.
 *   2. Controller alarms published in an OEM document held in
 *      data/generator-oracle/references/*.json (alarm-meaning entries), for the
 *      exact controller series that document covers.
 * Everything else, including brand-specific numbers without a cited source, is
 * answered plainly: no meaning, no limits, no reset procedure. No cause list,
 * diagnostic step, threshold or reset step is served from uncited data; the
 * safety answer and the checks come from the guided engine (safeAnswer.ts).
 */
import j1939 from '@/data/generator-oracle/references/j1939-public-sources-2026-11-29.json';
import { REFERENCE_DATASETS } from '@/lib/generator-oracle/diagnostics/oemReferences';
import { J1939_FMI_TEXT } from '@/lib/data/j1939FaultCodes';
import { safeAnswer, type SafeAnswer, type SafeStop } from './safeAnswer';

interface J1939Source { id: string; url: string; publisher: string; title: string; documentDate: string | null; retrieved: string; use: string }
interface J1939Data {
  sources: J1939Source[];
  fmi: Record<string, { sourceIds: string[]; reserved: boolean }>;
  spn: Record<string, { name: string; sourceIds: string[] }>;
}
const DATA = j1939 as unknown as J1939Data;

export interface Citation { title: string; publisher: string; url: string; date: string | null; page?: string; retrieved?: string }

export interface CitedCode {
  /** SF-C: read from a bare number pair, assumed to be J1939; the user must confirm the controller. */
  assumed?: true;
  code: string;
  kind: 'j1939' | 'controller-alarm';
  title: string;
  /** EmersonEIMS wording. */
  meaning: string;
  applicability: string;
  severityNote: string;
  familyHint: string | null;
  sources: Citation[];
}

export interface LookupResult {
  query: string;
  found: boolean;
  codes: CitedCode[];
  /** Plain statement shown when nothing cited matches. */
  message: string;
  /** The guided engine's answer for the code's meaning: STOP first when one applies. */
  answer: SafeAnswer;
}

export const UNKNOWN_CODE = (q: string) => `No cited source in our reference data gives a meaning for "${q}", so Generator Oracle gives no meaning, limits or reset procedure for it. Read the code's meaning in the controller or engine manual for this exact model, or describe what the set is doing.`;
export const RESERVED_FMI = (fmi: number) => `FMI ${fmi} is listed as reserved in the public J1939 sources we hold, so it has no general meaning. The engine maker's documentation defines it for this engine.`;
export const CONFIRM_CONTROLLER = 'Which controller is it (make and model)? Its own manual is the authority for its alarm numbers.';
export const SHUTDOWN_NOTE = 'If the controller shows this code as a shutdown or protective alarm, treat it as a STOP: do not reset and restart to test it.';
const J1939_APPLIES = 'J1939 identifiers are the same on every engine that uses the standard, but the reaction to a code (warning, derate or shutdown) and its limits are set by the engine and controller maker: use the OEM manual for this exact model.';

const srcById = new Map(DATA.sources.map((s) => [s.id, s]));
const cite = (ids: string[]): Citation[] => ids.map((id) => srcById.get(id)).filter((s): s is J1939Source => !!s && s.use === 'cited').map((s) => ({ title: s.title, publisher: s.publisher, url: s.url, date: s.documentDate, retrieved: s.retrieved }));
const FMI_TEXT = new Map(J1939_FMI_TEXT.map((f) => [f.fmi, f]));
const HIGH = new Set([0, 15, 16]);
const LOW = new Set([1, 17, 18]);

/** Guided family that covers an SPN (null when no family does). */
function familyForSpn(spn: number, fmi: number | null): string | null {
  // Review e6cf26cc S-4: high oil temperature is an overheating condition.
  if (spn === 175 && fmi !== null && HIGH.has(fmi)) return 'overheating';
  if ([100, 98, 175, 104].includes(spn)) return 'low-oil-pressure';
  if ([110, 111, 109].includes(spn)) return 'overheating';
  if (spn === 190) return fmi !== null && HIGH.has(fmi) ? 'overspeed' : 'frequency-hunting';
  if ([168, 167, 158].includes(spn)) return 'charging';
  if ([94, 157, 97, 174, 1349, 1347, 1348, 633, 632, 636, 637, 723, 612].includes(spn)) return 'no-start';
  if ([677, 626].includes(spn)) return 'no-crank';
  if ([173, 102, 105, 107, 1180, 3251, 3719].includes(spn)) return 'exhaust-smoke';
  return null;
}

/** Symptom words and observation answers a code's meaning implies (fed to the engine, never shown as advice). */
function implied(spn: number, fmi: number | null): { text: string[]; familyAnswers?: SafeAnswerInputFamily; shutdown: boolean; stops?: string[] } {
  const hi = fmi !== null && HIGH.has(fmi);
  const lo = fmi !== null && LOW.has(fmi);
  if (spn === 100 && lo) return { text: ['low oil pressure'], shutdown: false };
  if (spn === 98 && lo) return { text: [], familyAnswers: { 'low-oil-pressure': { oilLevel: 'low' } }, shutdown: false };
  if (spn === 110 && hi) return { text: ['overheating'], shutdown: false };
  if (spn === 111 && lo) return { text: [], familyAnswers: { overheating: { coolantLevel: 'low' } }, shutdown: false };
  if (spn === 190 && hi) return { text: ['overspeed'], shutdown: false };
  if (spn === 101 && hi) return { text: ['crankcase pressure high'], shutdown: false };
  if (spn === 1110) return { text: [], shutdown: true };
  // Review e6cf26cc S-4.
  if (spn === 175 && hi) return { text: ['overheating'], shutdown: false, stops: [OIL_TEMP_STOP] };
  if (spn === 190 && fmi !== null && SPEED_SIGNAL_FAULT.has(fmi)) return { text: [], shutdown: false, stops: [SPEED_SIGNAL_STOP] };
  return { text: [], shutdown: false };
}
type SafeAnswerInputFamily = Record<string, Record<string, string>>;
export const OIL_TEMP_STOP = 'STOP: the engine reports high oil temperature (SPN 175). Take the load off and stop the engine: hot, thin oil can starve the bearings. Do not restart until the cause has been found by a qualified technician.';
/** A faulty engine-speed signal can leave the overspeed protection without its input. */
export const SPEED_SIGNAL_STOP = 'STOP: the engine-speed signal is reported faulty (SPN 190). Overspeed protection may not work without it. Do not run the set until the speed sensing has been checked by a qualified technician.';
const SPEED_SIGNAL_FAULT = new Set([2, 3, 4, 5, 8, 10, 12, 19]);

/** Parses "SPN 100 FMI 1", "SPN100-FMI1", "100-1", "100/1", "J1939-SPN100-FMI1". */
export function parseJ1939(q: string): { spn: number; fmi: number | null; assumed?: true } | null {
  const s = q.trim();
  // Review e6cf26cc S-4: either order ("FMI 1 SPN 100" as well as "SPN 100 FMI 1").
  // Re-review of 1da39764 SF-1: compact and dashed forms too ("spn100fmi1", "SPN-100-FMI-1", "SPN_100 FMI:1").
  const rev = /(?:^|[^a-z])FMI[\s:#_.-]*(\d{1,2})(?!\d)[\s/,_.–-]*SPN[\s:#_.-]*(\d{1,6})(?!\d)/i.exec(s);
  if (rev) return { spn: Number(rev[2]), fmi: Number(rev[1]) };
  let m = /(?:^|[^a-z])SPN[\s:#_.-]*(\d{1,6})(?!\d)(?:[\s/,_.–-]*FMI[\s:#_.-]*(\d{1,2})(?!\d))?/i.exec(s);
  if (m) return { spn: Number(m[1]), fmi: m[2] !== undefined ? Number(m[2]) : null };
  m = /^\s*(?:J1939[\s-]*)?(\d{1,6})\s*[-/.:]\s*(\d{1,2})\s*$/i.exec(s);
  if (m) return { spn: Number(m[1]), fmi: Number(m[2]) };
  // "code 100/1 on the panel": a pair after a code word. Review of 09f38fb9 SF-C: without SPN, FMI or
  // J1939 in the words this is only an ASSUMED J1939 reading (controllers have their own numbering).
  m = /\b(code|fault|dtc|j1939|alarm|error|err)\b[^0-9]{0,12}(\d{1,6})\s*[/-]\s*(\d{1,2})(?!\d)/i.exec(s);
  if (m) return { spn: Number(m[2]), fmi: Number(m[3]), ...(/j1939/i.test(s) ? {} : { assumed: true as const }) };
  return null;
}

/** Every SPN/FMI pair in the text ("spn 100 fmi 1 and spn 110 fmi 0"), in order, without repeats. */
export function parseJ1939All(q: string): Array<{ spn: number; fmi: number | null; assumed?: true }> {
  const out: Array<{ spn: number; fmi: number | null; assumed?: true }> = [];
  const parts = q.split(/\s*(?:;|\band\b|\bplus\b|&|\n|,(?=\s*spn))\s*/i).filter(Boolean);
  for (const p of parts.length > 1 ? parts : [q]) {
    const r = parseJ1939(p);
    if (r && !out.some((x) => x.spn === r.spn && x.fmi === r.fmi)) out.push(r);
  }
  if (!out.length) { const r = parseJ1939(q); if (r) out.push(r); }
  return out.slice(0, 6);
}

export const ASSUMED_J1939_NOTE = (spn: number, fmi: number) => `ASSUMED reading: the numbers were read as J1939 SPN ${spn} / FMI ${fmi}. Many controllers use their own alarm numbering, so this is only right if your controller reports J1939 (SPN/FMI) codes. Confirm the controller make and model, and check the code in its manual.`;

function j1939Code(spn: number, fmi: number | null): { code: CitedCode | null; message: string | null } {
  const sp = DATA.spn[String(spn)];
  if (!sp) return { code: null, message: `SPN ${spn} is not in the public J1939 sources we hold, so no meaning is given for it. Read it in the engine maker's documentation.` };
  if (fmi === null) {
    return {
      code: {
        code: `SPN ${spn}`, kind: 'j1939', title: sp.name,
        meaning: `SPN ${spn} is the "${sp.name}" parameter. The FMI number that comes with it says what is wrong with that parameter; enter it too (for example SPN ${spn} FMI 1).`,
        applicability: J1939_APPLIES, severityNote: SHUTDOWN_NOTE, familyHint: familyForSpn(spn, null), sources: cite(sp.sourceIds),
      },
      message: null,
    };
  }
  const fd = DATA.fmi[String(fmi)];
  if (!fd) return { code: null, message: `FMI ${fmi} is not a J1939 failure mode number (they run from 0 to 31).` };
  if (fd.reserved) return { code: null, message: RESERVED_FMI(fmi) };
  const ft = FMI_TEXT.get(fmi);
  if (!ft) return { code: null, message: RESERVED_FMI(fmi) };
  return {
    code: {
      code: `SPN ${spn} / FMI ${fmi}`, kind: 'j1939', title: `${sp.name}: ${ft.label}`,
      meaning: `The engine is reporting a problem with "${sp.name}" (SPN ${spn}). FMI ${fmi} means: ${ft.meaning}`,
      applicability: J1939_APPLIES, severityNote: SHUTDOWN_NOTE, familyHint: familyForSpn(spn, fmi),
      sources: [...cite(sp.sourceIds), ...cite(fd.sourceIds).filter((c) => !cite(sp.sourceIds).some((x) => x.url === c.url))],
    },
    message: null,
  };
}

/** Controller alarms from the OEM reference datasets, in EmersonEIMS wording, with the dataset citation. */
interface AlarmDef { entryId: string; names: RegExp; title: string; meaning: string; text: string[]; shutdown: boolean; family: string | null }
const ALARMS: AlarmDef[] = [
  { entryId: 'dse7x-overspeed-shutdown', names: /\bover[\s-]?speed\b/i, title: 'OVERSPEED (shutdown)', meaning: 'The module stopped the engine because its speed went above the overspeed trip configured in the module. The trip value is part of the module configuration; it is not published in the manual we hold.', text: ['overspeed shutdown'], shutdown: true, family: 'overspeed' },
  { entryId: 'dse7x-loss-of-speed-signal', names: /\bloss of speed signal\b|\bspeed signal (lost|loss)\b|\bloss of (mpu|magnetic pick-?up)\b/i, title: 'LOSS OF SPEED SIGNAL (shutdown)', meaning: 'The module stopped the engine because it no longer receives the speed signal from the magnetic pickup.', text: [], shutdown: true, family: 'no-start' },
  { entryId: 'dse7x-charge-failure', names: /\bcharge (alternator )?fail(ure|ed)?\b/i, title: 'CHARGE FAILURE (warning)', meaning: 'A warning: the module sees a low voltage from the engine charge alternator at its charge-alternator (W/L) terminal.', text: ['charge failure'], shutdown: false, family: 'charging' },
  { entryId: 'dse7x-protections-disabled', names: /\bprotections? disabled\b/i, title: 'PROTECTIONS DISABLED', meaning: 'The module has been configured so that shutdown and electrical-trip alarms do not stop the engine: the alarm text is shown but the engine keeps running. Do not rely on any controller shutdown until the configuration has been checked by a qualified technician.', text: [], shutdown: false, family: null },
];
const ENTRY = new Map(REFERENCE_DATASETS.flatMap((d) => d.entries.map((e) => [e.id, { e, s: d.source }] as const)));

function alarmCode(a: AlarmDef): CitedCode | null {
  const hit = ENTRY.get(a.entryId);
  if (!hit) return null;
  const { e, s } = hit;
  return {
    code: e.parameter, kind: 'controller-alarm', title: `${e.equipment.make} ${e.equipment.models.join(' / ')}: ${a.title}`,
    meaning: a.meaning,
    applicability: `Applies only to ${e.equipment.models.join(' and ')} controllers covered by ${s.documentNumber} ${s.revision}. Other controllers word and handle this alarm differently: use their own manual.`,
    severityNote: a.shutdown ? 'This is a shutdown alarm: treat it as a STOP. Do not reset and restart to test it.' : SHUTDOWN_NOTE,
    familyHint: a.family,
    sources: [{ title: `${s.title} (${s.documentNumber}, ${s.revision})`, publisher: s.publisher, url: s.url, date: s.documentDate, page: e.page, retrieved: s.retrieved }],
  };
}

export interface LookupOptions {
  /** The user says the controller shows it as a shutdown. */
  shutdown?: boolean;
  /** STOPs latched in the browser (never cleared here). */
  extraStops?: SafeStop[];
}

/** Exact lookup of one code or alarm name. */
export function lookupCited(query: string, opts: LookupOptions = {}): LookupResult {
  const q = String(query ?? '').trim().slice(0, 120);
  const codes: CitedCode[] = [];
  let message = '';
  const text: string[] = [];
  let familyAnswers: SafeAnswerInputFamily | undefined;
  let shutdown = !!opts.shutdown;
  let familyHint: string | null = null;
  const codeStops: string[] = [];
  const pairs = parseJ1939All(q);
  if (pairs.length) {
    const messages: string[] = [];
    for (const p of pairs) {
      const r = j1939Code(p.spn, p.fmi);
      if (r.code) {
        // Review of 09f38fb9 SF-C: a bare number pair is only an assumed J1939 reading.
        codes.push(p.assumed && p.fmi !== null ? { ...r.code, assumed: true, meaning: `${ASSUMED_J1939_NOTE(p.spn, p.fmi)} ${r.code.meaning}`, applicability: `${r.code.applicability} ${CONFIRM_CONTROLLER}` } : r.code);
        const imp = implied(p.spn, p.fmi);
        text.push(...imp.text);
        if (imp.familyAnswers) familyAnswers = { ...(familyAnswers ?? {}), ...imp.familyAnswers };
        codeStops.push(...(imp.stops ?? []));
        shutdown ||= imp.shutdown;
        familyHint ??= r.code.familyHint;
      }
      if (r.message) messages.push(p.assumed && p.fmi !== null ? `${r.message} ${CONFIRM_CONTROLLER}` : r.message);
    }
    message = messages.join(' ');
  } else {
    for (const a of ALARMS) if (a.names.test(q)) {
      const c = alarmCode(a);
      if (!c) continue;
      codes.push(c);
      text.push(...a.text);
      shutdown ||= a.shutdown;
      familyHint ??= a.family;
    }
  }
  if (!codes.length && !message) message = UNKNOWN_CODE(q);
  const answer = safeAnswer({
    // Review e6cf26cc S-2: the words typed are checked for STOPs too ("low oil pressure shutdown").
    text: [q, ...text],
    familyHint,
    ...(familyAnswers ? { familyAnswers } : {}),
    ...(shutdown ? { safetyScreen: { alarm: 'shutdown' } } : {}),
    extraStops: [...codeStops.map((m) => ({ message: m, from: 'Fault code' })), ...(opts.extraStops ?? [])],
  });
  if (codes.some((c) => c.title.includes('PROTECTIONS DISABLED'))) answer.safety.unshift(codes.find((c) => c.title.includes('PROTECTIONS DISABLED'))!.meaning);
  return { query: q, found: codes.length > 0, codes, message, answer };
}

export interface SearchHit { code: string; kind: CitedCode['kind']; title: string }

/** Word search over the cited names only (SPN parameter names and published controller alarms). */
export function searchCited(query: string, limit = 20): { query: string; total: number; results: SearchHit[]; message: string } {
  const q = String(query ?? '').trim().slice(0, 120);
  if (!q) return { query: q, total: 0, results: [], message: 'Type a J1939 code (for example SPN 100 FMI 1) or words from the alarm.' };
  const exact = lookupCited(q);
  if (parseJ1939(q)) return { query: q, total: exact.codes.length, results: exact.codes.map((c) => ({ code: c.code, kind: c.kind, title: c.title })), message: exact.message };
  const words = q.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !['the', 'and', 'engine', 'fault', 'code', 'alarm', 'generator'].includes(w));
  const results: SearchHit[] = [];
  for (const c of exact.codes) results.push({ code: c.code, kind: c.kind, title: c.title });
  if (words.length) {
    for (const [spn, v] of Object.entries(DATA.spn)) {
      const name = v.name.toLowerCase();
      if (words.every((w) => name.includes(w.replace(/s$/, '')))) results.push({ code: `SPN ${spn}`, kind: 'j1939', title: v.name });
    }
  }
  const total = results.length;
  return { query: q, total, results: results.slice(0, limit), message: total ? '' : UNKNOWN_CODE(q) };
}

/** How many identifiers the cited data covers (for the panel's "about the data" line). */
export const CITED_COUNTS = { spn: Object.keys(DATA.spn).length, fmi: Object.values(DATA.fmi).filter((f) => !f.reserved).length, alarms: ALARMS.length };
export const J1939_SOURCES = DATA.sources.filter((s) => s.use === 'cited');
