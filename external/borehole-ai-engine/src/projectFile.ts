/**
 * Local-first project storage (management approval item 3, 2026-12-03; Phase 2).
 *
 * - The project (property, locations, photos, pump tests, completion records) is kept in this
 *   browser: IndexedDB when available, otherwise the existing localStorage record. Nothing is
 *   uploaded.
 * - A project file can be downloaded and imported again (backup, another device). It can be
 *   encrypted with a passphrase: AES-GCM 256 with a key from PBKDF2-SHA256 (Web Crypto, in
 *   the browser). The passphrase is never stored; if it is lost, the file cannot be opened.
 * - On import nothing in the file is trusted beyond what the customer could type: photo checks
 *   are recomputed from the photo facts, groundwater records are dropped (checked again for the
 *   coordinates), and review / verification flags are cleared.
 */
import { checkPhoto, SITE_PHOTO_THRESHOLDS, type PhotoFacts } from './sitePhotoChecks';
import { emptyChecklist, CONTAMINATION_KINDS, type Checklist, type ContaminationKind } from './siteConstraints';
import type { Property, CandidateLocation, StoredPhoto } from './siteProperty';
import type { LocationEvidence } from './locationEvidence';
import { emptyPumpTest, importRecommendation, type PumpTestRecord } from './pumpTestInterpretation';
import { normaliseCompletionRecord } from './completionRecord';
import { normaliseSurveyReport } from './surveyReport';

export const PROJECT_FORMAT = 'aquascan-project';
export const PROJECT_ENCRYPTED_FORMAT = 'aquascan-project-encrypted';
export const PROJECT_FILE_VERSION = 1;
export const PBKDF2_ITERATIONS = 600_000;

export const DATA_LOSS_WARNING = 'Your project is kept only in this browser on this device. It is lost if you clear the browser\'s data (history, cookies or site data), use private browsing, or change device or browser. Download a project file to keep a copy, and import it to restore the project.';
export const IMPORT_NOTE = 'On import, photo checks are measured again, groundwater records are checked again for each location\'s coordinates, and nothing in the file can mark a document or review as verified (survey reports stay UNVERIFIED).';

/** A chosen file's text (Blob.text where available, else FileReader). Read in the browser only. */
export function readFileText(f: Blob): Promise<string> {
  if (typeof (f as any).text === 'function') return (f as any).text();
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result ?? '')); r.onerror = () => rej(r.error); r.readAsText(f); });
}

/** A chosen file's bytes (Blob.arrayBuffer where available, else FileReader). */
export function readFileBytes(f: Blob): Promise<ArrayBuffer> {
  if (typeof (f as any).arrayBuffer === 'function') return (f as any).arrayBuffer();
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result as ArrayBuffer); r.onerror = () => rej(r.error); r.readAsArrayBuffer(f); });
}

/* ───────────────────────── export / import ───────────────────────── */

export function exportProject(p: Property, now = new Date()): string {
  return JSON.stringify({ format: PROJECT_FORMAT, version: PROJECT_FILE_VERSION, exportedAt: now.toISOString(), property: p });
}

const isObj = (x: unknown): x is Record<string, any> => !!x && typeof x === 'object' && !Array.isArray(x);
const fin = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const str = (x: unknown, max = 500) => (typeof x === 'string' ? x.slice(0, max) : '');
const gpsOf = (g: unknown) => (isObj(g) && fin(g.latitude) && fin(g.longitude) && Math.abs(g.latitude) <= 90 && Math.abs(g.longitude) <= 180 ? { latitude: g.latitude, longitude: g.longitude } : null);
const DATA_URL = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/;

function factsOf(f: unknown): PhotoFacts | null {
  if (!isObj(f) || !isObj(f.metrics) || !isObj(f.exif)) return null;
  const m = f.metrics;
  if (![f.bytes, f.width, f.height, m.meanLuma, m.darkFraction, m.brightFraction, m.laplacianVariance].every(fin) || typeof m.dHash !== 'string' || !/^[0-9a-f]{16}$/.test(m.dHash)) return null;
  return {
    fileName: str(f.fileName, 200), type: str(f.type, 40), bytes: f.bytes, width: f.width, height: f.height,
    metrics: { meanLuma: m.meanLuma, darkFraction: m.darkFraction, brightFraction: m.brightFraction, laplacianVariance: m.laplacianVariance, dHash: m.dHash, analysedWidth: fin(m.analysedWidth) ? m.analysedWidth : 0, analysedHeight: fin(m.analysedHeight) ? m.analysedHeight : 0 },
    exif: { gps: gpsOf(f.exif.gps), capturedAt: typeof f.exif.capturedAt === 'string' ? f.exif.capturedAt.slice(0, 40) : null, make: typeof f.exif.make === 'string' ? f.exif.make.slice(0, 80) : null, model: typeof f.exif.model === 'string' ? f.exif.model.slice(0, 80) : null },
  };
}

function checklistOf(c: unknown): Checklist {
  const e = emptyChecklist();
  if (!isObj(c)) return e;
  const ans = (a: unknown, d: any) => (isObj(a) && typeof a.value === 'string' ? { ...d, value: a.value, photo: fin(a.photo) ? a.photo : null, ...(fin(a.distanceM) ? { distanceM: a.distanceM } : {}) } : d);
  return {
    powerLines: ans(c.powerLines, e.powerLines), structures: ans(c.structures, e.structures), slope: ans(c.slope, e.slope), flooding: ans(c.flooding, e.flooding), access: ans(c.access, e.access), existingWells: ans(c.existingWells, e.existingWells),
    contaminationNoneSeen: c.contaminationNoneSeen === true,
    contamination: Array.isArray(c.contamination) ? c.contamination.slice(0, 20).filter(isObj).filter((x) => CONTAMINATION_KINDS.some((k) => k.key === x.kind)).map((x) => ({ kind: x.kind as ContaminationKind, distanceM: fin(x.distanceM) ? x.distanceM : null, photo: fin(x.photo) ? x.photo : null })) : [],
  };
}

export type ImportResult = { ok: true; property: Property; notes: string[] } | { ok: false; errors: string[] };

/** Parses a (decrypted) project file. Refuses anything that is not a project; rebuilds every part. */
/** Review finding 7: project files above this size are refused (four photos per location fit easily). */
export const MAX_PROJECT_FILE_BYTES = 50 * 1024 * 1024;

export function importProject(text: string, opts: { keepEvidence?: boolean } = {}): ImportResult {
  if (typeof text !== 'string' || text.length > MAX_PROJECT_FILE_BYTES) return { ok: false, errors: [`The file is larger than ${MAX_PROJECT_FILE_BYTES / 1024 / 1024} MB: not an AquaScan project file this page can open.`] };
  let o: any;
  try { o = JSON.parse(text); } catch { return { ok: false, errors: ['The file is not a project file (not JSON).'] }; }
  if (isObj(o) && o.format === PROJECT_ENCRYPTED_FORMAT) return { ok: false, errors: ['This project file is encrypted: enter its passphrase.'] };
  if (!isObj(o) || o.format !== PROJECT_FORMAT || !isObj(o.property)) return { ok: false, errors: ['The file is not an AquaScan project file.'] };
  if (o.version !== PROJECT_FILE_VERSION) return { ok: false, errors: [`Project file version ${String(o.version)} is not supported (this page reads version ${PROJECT_FILE_VERSION}).`] };
  const p = o.property;
  if (!Array.isArray(p.locations)) return { ok: false, errors: ['The project file has no locations list.'] };
  const notes: string[] = [IMPORT_NOTE];
  const locations: CandidateLocation[] = p.locations.slice(0, 26).filter(isObj).map((l: any, i: number) => {
    const photos: StoredPhoto[] = (Array.isArray(l.photos) ? l.photos : []).slice(0, SITE_PHOTO_THRESHOLDS.maxPhotosPerLocation).flatMap((ph: any, k: number) => {
      const facts = factsOf(ph?.facts);
      if (!facts) { notes.push(`Location ${String.fromCharCode(65 + i)}: photo ${k + 1} was damaged in the file and was left out.`); return []; }
      const addedAt = typeof ph.addedAt === 'string' && !Number.isNaN(Date.parse(ph.addedAt)) ? ph.addedAt : new Date().toISOString();
      const dataUrl = typeof ph.dataUrl === 'string' && DATA_URL.test(ph.dataUrl) ? ph.dataUrl : null;
      return [{ id: str(ph.id, 100) || `imported-${i}-${k}`, facts, checks: checkPhoto(facts, new Date(addedAt)), dataUrl, addedAt }];
    });
    if (Array.isArray(l.photos) && l.photos.length > SITE_PHOTO_THRESHOLDS.maxPhotosPerLocation) notes.push(`Location ${String.fromCharCode(65 + i)}: only the first ${SITE_PHOTO_THRESHOLDS.maxPhotosPerLocation} photos were kept.`);
    return {
      id: str(l.id, 100) || `loc-${i}`, label: `Location ${String.fromCharCode(65 + i)}`, description: str(l.description), gps: gpsOf(l.gps), photos,
      checklist: checklistOf(l.checklist),
      history: (Array.isArray(l.history) ? l.history : []).filter(isObj).slice(0, 200).map((r: any) => ({ at: str(r.at, 40), outcome: str(r.outcome, 60), reasons: Array.isArray(r.reasons) ? r.reasons.map((x: unknown) => str(x)) : [], photos: Array.isArray(r.photos) ? r.photos.map((x: unknown) => str(x, 200)) : [], checklist: checklistOf(r.checklist) })),
      // Imports drop the records check (checked again); a reload from this browser's own storage keeps a well-formed one.
      createdAt: str(l.createdAt, 40), evidence: opts.keepEvidence ? evidenceOf(l.evidence) : null,
    };
  });
  const pumpTests: PumpTestRecord[] = (Array.isArray(p.pumpTests) ? p.pumpTests : []).filter(isObj).slice(0, 50).map((t: any, i: number) => {
    const base = emptyPumpTest(str(t.id, 100) || `pt-${i}`, typeof t.locationId === 'string' ? t.locationId : null);
    return {
      ...base, boreholeName: str(t.boreholeName), testDate: str(t.testDate, 40), contractor: str(t.contractor), boreholeDry: t.boreholeDry === true,
      stepTest: isObj(t.stepTest) && Array.isArray(t.stepTest.steps) ? { staticWaterLevel_m: Number(t.stepTest.staticWaterLevel_m), steps: t.stepTest.steps.filter(isObj).slice(0, 20).map((s: any) => ({ rate_m3h: Number(s.rate_m3h), duration_min: Number(s.duration_min), endDrawdown_m: Number(s.endDrawdown_m) })) } : null,
      constantRate: isObj(t.constantRate) && Array.isArray(t.constantRate.readings) ? {
        rate_m3h: Number(t.constantRate.rate_m3h), staticWaterLevel_m: Number(t.constantRate.staticWaterLevel_m),
        rateChanges: (Array.isArray(t.constantRate.rateChanges) ? t.constantRate.rateChanges : []).filter(isObj).slice(0, 50).map((c: any) => ({ t_min: Number(c.t_min), rate_m3h: Number(c.rate_m3h) })),
        readings: t.constantRate.readings.filter(isObj).slice(0, 2000).map((r: any) => ({ t_min: Number(r.t_min), s_m: Number(r.s_m) })),
        recovery: (Array.isArray(t.constantRate.recovery) ? t.constantRate.recovery : []).filter(isObj).slice(0, 2000).map((r: any) => ({ tPrime_min: Number(r.tPrime_min), sResidual_m: Number(r.sResidual_m) })),
        pumpingStopped_min: fin(t.constantRate.pumpingStopped_min) ? t.constantRate.pumpingStopped_min : null,
        observationDistance_m: fin(t.constantRate.observationDistance_m) ? t.constantRate.observationDistance_m : null,
        pumpIntakeDepth_m: fin(t.constantRate.pumpIntakeDepth_m) ? t.constantRate.pumpIntakeDepth_m : null,
      } : null,
      equipment: {
        pumpCapacity_m3h: fin(t.equipment?.pumpCapacity_m3h) ? t.equipment.pumpCapacity_m3h : null,
        flowMeasurement: ['flow meter', 'bucket and stopwatch', 'V-notch or orifice'].includes(t.equipment?.flowMeasurement) ? t.equipment.flowMeasurement : 'not stated',
        levelMeasurement: ['dip meter', 'pressure logger'].includes(t.equipment?.levelMeasurement) ? t.equipment.levelMeasurement : 'not stated',
      },
      recommendation: isObj(t.recommendation) && fin(t.recommendation.rate_m3h) ? importRecommendation(t.recommendation as any) : null,
    };
  });
  const completionRecords = (Array.isArray(p.completionRecords) ? p.completionRecords : []).filter(isObj).slice(0, 50).map((r: any, i: number) => normaliseCompletionRecord(r, str(r.id, 100) || `cr-${i}`));
  // Survey reports: always UNVERIFIED on import, whatever the file says.
  const surveyReports = (Array.isArray(p.surveyReports) ? p.surveyReports : []).filter(isObj).slice(0, 50).map((r: any, i: number) => normaliseSurveyReport(r, str(r.id, 100) || `sr-${i}`));
  const property: Property = {
    name: str(p.name), county: str(p.county, 100), gps: gpsOf(p.gps), locations, updatedAt: new Date().toISOString(),
    coordsConfirmedAt: typeof p.coordsConfirmedAt === 'string' && gpsOf(p.gps) ? p.coordsConfirmedAt.slice(0, 40) : null,
    pumpTests, completionRecords, surveyReports,
  };
  return { ok: true, property, notes };
}

/** A stored records check, kept only when every field has the expected type (no status beyond the two regional ones). */
function evidenceOf(e: unknown): LocationEvidence | null {
  if (!isObj(e) || !gpsOf(e.for) || typeof e.at !== 'string' || typeof e.checked !== 'boolean' || !['Regional estimate', 'Unknown'].includes(e.availabilityStatus) || !Array.isArray(e.ranges)) return null;
  const ranges = e.ranges.filter(isObj).slice(0, 8).map((r: any) => ({ label: str(r.label), status: r.status === 'Regional estimate' ? 'Regional estimate' as const : 'Unknown' as const, value: str(r.value), radiusKm: fin(r.radiusKm) ? r.radiusKm : null }));
  const o = isObj(e.outcomes) && [e.outcomes.radiusKm, e.outcomes.n, e.outcomes.successOrModerate, e.outcomes.failed, e.outcomes.notRecorded].every(fin) ? { radiusKm: e.outcomes.radiusKm, n: e.outcomes.n, successOrModerate: e.outcomes.successOrModerate, failed: e.outcomes.failed, notRecorded: e.outcomes.notRecorded } : null;
  return { for: gpsOf(e.for)!, at: str(e.at, 40), version: str(e.version, 100), checked: e.checked, availabilityStatus: e.availabilityStatus, availability: str(e.availability, 1000), nextInvestigation: str(e.nextInvestigation, 1000), ranges, radiusKm: fin(e.radiusKm) ? e.radiusKm : null, outcomes: o, bgs: typeof e.bgs === 'string' ? str(e.bgs) : null, unavailableSources: Array.isArray(e.unavailableSources) ? e.unavailableSources.slice(0, 10).map((x: unknown) => str(x)) : [] };
}

/**
 * Review finding 2: a project read back from this browser's storage (IndexedDB or
 * localStorage) goes through the same sanitiser as an imported file, so editing browser
 * storage cannot set a review, a verification or a photo-check result.
 */
export function sanitiseStoredProperty(raw: unknown): Property | null {
  if (!isObj(raw)) return null;
  const r = importProject(JSON.stringify({ format: PROJECT_FORMAT, version: PROJECT_FILE_VERSION, property: raw }), { keepEvidence: true });
  return r.ok ? { ...r.property, updatedAt: typeof raw.updatedAt === 'string' ? str(raw.updatedAt, 40) : r.property.updatedAt } : null;
}

/* ───────────────────────── encryption (Web Crypto) ───────────────────────── */

const subtle = () => { const c = (globalThis as any).crypto; if (!c?.subtle) throw new Error('This browser cannot encrypt files (Web Crypto unavailable).'); return c as Crypto; };
function b64(bytes: Uint8Array): string { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(s); }
function unb64(s: string): Uint8Array { const bin = atob(s); const out = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out; }

async function keyFrom(passphrase: string, salt: Uint8Array, iterations: number): Promise<CryptoKey> {
  const c = subtle();
  const base = await c.subtle.importKey('raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  return c.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

export const MIN_PASSPHRASE = 10;

export async function encryptProject(json: string, passphrase: string, iterations = PBKDF2_ITERATIONS): Promise<string> {
  if (passphrase.length < MIN_PASSPHRASE) throw new Error(`Use a passphrase of at least ${MIN_PASSPHRASE} characters.`);
  const c = subtle();
  const salt = c.getRandomValues(new Uint8Array(16)), iv = c.getRandomValues(new Uint8Array(12));
  const key = await keyFrom(passphrase, salt, iterations);
  const ct = new Uint8Array(await c.subtle.encrypt({ name: 'AES-GCM', iv: iv as BufferSource }, key, new TextEncoder().encode(json)));
  return JSON.stringify({ format: PROJECT_ENCRYPTED_FORMAT, version: PROJECT_FILE_VERSION, cipher: 'AES-GCM-256', kdf: 'PBKDF2-SHA256', iterations, salt: b64(salt), iv: b64(iv), data: b64(ct) });
}

export function isEncryptedProject(text: string): boolean {
  try { const o = JSON.parse(text); return isObj(o) && o.format === PROJECT_ENCRYPTED_FORMAT; } catch { return false; }
}

export async function decryptProject(text: string, passphrase: string): Promise<string> {
  const o = JSON.parse(text);
  if (!isObj(o) || o.format !== PROJECT_ENCRYPTED_FORMAT || o.cipher !== 'AES-GCM-256' || o.kdf !== 'PBKDF2-SHA256' || !fin(o.iterations) || o.iterations < 100_000 || o.iterations > 10_000_000) throw new Error('Not an encrypted AquaScan project file.');
  const key = await keyFrom(passphrase, unb64(o.salt), o.iterations);
  try {
    const pt = await subtle().subtle.decrypt({ name: 'AES-GCM', iv: unb64(o.iv) as BufferSource }, key, unb64(o.data) as BufferSource);
    return new TextDecoder().decode(pt);
  } catch { throw new Error('Wrong passphrase, or the file has been changed.'); }
}

/* ───────────────────────── IndexedDB store ───────────────────────── */

export interface AsyncStore { get(): Promise<string | null>; set(v: string): Promise<void>; kind: string }

const DB = 'aquascan-projects', OS = 'projects', KEY = 'current';

/** The browser's IndexedDB, or null when it is not available (then the caller keeps localStorage). */
export function indexedDbStore(): AsyncStore | null {
  const idb: IDBFactory | undefined = typeof indexedDB !== 'undefined' ? indexedDB : undefined;
  if (!idb) return null;
  const open = () => new Promise<IDBDatabase>((res, rej) => {
    const r = idb.open(DB, 1);
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(OS)) r.result.createObjectStore(OS); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
  const tx = async <T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>) => {
    const db = await open();
    try {
      return await new Promise<T>((res, rej) => { const q = f(db.transaction(OS, mode).objectStore(OS)); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
    } finally { db.close(); }
  };
  return {
    kind: 'IndexedDB',
    get: async () => { const v = await tx<unknown>('readonly', (s) => s.get(KEY)); return typeof v === 'string' ? v : null; },
    set: async (v: string) => { await tx('readwrite', (s) => s.put(v, KEY)); },
  };
}
