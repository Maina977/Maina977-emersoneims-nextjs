/**
 * Plant Oracle OFFLINE mode (2026-12-12).
 *
 * A technician on a remote site has no signal and no scanner. The page itself
 * is kept by the service worker once visited; this module keeps the CODES:
 * the offline pack (/api/plant-oracle/pack, a static file built at deploy) is
 * stored in IndexedDB on the phone and searched here, in the browser, with the
 * same ranking as the server. IndexedDB is used rather than the Cache API
 * because the service worker deletes old caches on every version bump.
 *
 * Client-safe: imports only the pure search module and the 14 KB J1939 tables,
 * never the 860 KB data file.
 */
import { searchEngineIn, searchOemIn, oemPairMatches, checkKindForFmi, CHECKS, isProprietarySpn, type EngineCode, type OemLite } from './engineSearch';
import { decodeJ1939 } from './j1939';

export interface OfflinePack { v: string; engine: EngineCode[]; oem: OemLite[] }

export const PACK_URL = '/api/plant-oracle/pack';

export interface OfflineHit {
  code: string; brand: string; model: string; description: string; causes: string[]; remedies: string[];
  spn?: number; fmi?: number; blink?: string; checkTitle?: string; checks?: string[];
}

export function engineDisplayCode(r: EngineCode): string {
  if (r.c) return r.c;
  if (r.s >= 0 && r.i >= 0) return `SPN ${r.s} FMI ${r.i}`;
  return r.b ? `Blink ${r.b}` : '';
}

export function engineToHit(r: EngineCode): OfflineHit {
  const kind = r.i >= 0 ? checkKindForFmi(r.i) : null;
  return {
    code: engineDisplayCode(r), brand: r.m, model: r.f, description: r.x ? `${r.p}: ${r.x}` : r.p, causes: [], remedies: [],
    spn: r.s >= 0 ? r.s : undefined, fmi: r.i >= 0 ? r.i : undefined, blink: r.b || undefined,
    checkTitle: kind ? CHECKS[kind].title : undefined, checks: kind ? CHECKS[kind].steps : undefined,
  };
}

/** Same order as the server's searchPlantCodes: machine-maker codes first, then engine codes. */
export function offlineSearch(pack: OfflinePack, query: string, brand?: string, limit = 40): OfflineHit[] {
  const oem = searchOemIn(pack.oem, query, { brand, limit }).map((r) => ({ code: r.code, brand: r.brand, model: r.family, description: r.description, causes: [], remedies: [] }));
  const engine = searchEngineIn(pack.engine, query, { make: brand, limit }).map(engineToHit);
  return [...oem, ...engine].slice(0, limit);
}

/** Same response shape as the server's J1939 path. */
export function offlineDecode(pack: OfflinePack | null, spnN: number, fmiN: number) {
  const decoded = decodeJ1939(spnN, fmiN);
  const kind = Number.isInteger(fmiN) && fmiN >= 0 && fmiN <= 31 ? checkKindForFmi(fmiN) : null;
  const makerNames: { make: string; name: string }[] = [];
  if (pack && Number.isInteger(spnN)) {
    const seen = new Set<string>();
    for (const r of pack.engine) if (r.s === spnN && r.p && !seen.has(r.m)) { seen.add(r.m); makerNames.push({ make: r.m, name: r.p }); }
  }
  const engineMatches = pack && Number.isInteger(spnN) && Number.isInteger(fmiN)
    ? [...oemPairMatches(pack.oem, spnN, fmiN), ...searchEngineIn(pack.engine, `${spnN}-${fmiN}`, { limit: 12 }).filter((r) => r.matchedOn === 'spn-fmi')]
    : [];
  return { ok: true, decoded, makerNames, proprietary: Number.isInteger(spnN) ? isProprietarySpn(spnN) : false, engineMatches, checks: kind ? CHECKS[kind] : null };
}

/* ---------- IndexedDB storage (browser only) ---------- */
const DB_NAME = 'eims-plant-oracle';
const STORE = 'pack';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadSavedPack(): Promise<OfflinePack | null> {
  if (typeof indexedDB === 'undefined') return null;
  try {
    const db = await openDb();
    return await new Promise((resolve) => {
      const g = db.transaction(STORE, 'readonly').objectStore(STORE).get('current');
      g.onsuccess = () => resolve((g.result as OfflinePack) ?? null);
      g.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function savePack(pack: OfflinePack): Promise<boolean> {
  if (typeof indexedDB === 'undefined') return false;
  try {
    const db = await openDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(pack, 'current');
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  } catch {
    return false;
  }
}

/** Download the pack and keep it. Returns the pack, or null if offline or storage refused. */
export async function downloadPack(): Promise<OfflinePack | null> {
  try {
    const r = await fetch(PACK_URL);
    if (!r.ok) return null;
    const pack = (await r.json()) as OfflinePack;
    if (!pack || !Array.isArray(pack.engine) || !Array.isArray(pack.oem)) return null;
    await savePack(pack);
    return pack;
  } catch {
    return null;
  }
}
