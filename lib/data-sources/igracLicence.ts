/**
 * Per-record licence of IGRAC GGIS groundwater well records.
 *
 * 2026-11-29 (FREE-DATA-SOURCES-2026-11-29.md §6 item 6): GGIS states that
 * "licenses might apply!" and the licence is set per record by the data
 * provider. The WFS layer groundwater:Groundwater_Well has no licence field
 * (DescribeFeatureType read 3 Dec 2026), so the licence is read from the
 * record's public page https://ggis.un-igrac.org/groundwater/record/<id>/,
 * where it is the selected option of the "License" field (<select
 * id="id_license">). Sampled 3 Dec 2026: Kenya (Acquifera, Laikipia North),
 * South Africa DWS, HSGME Greece and Alkurd (Levant) records all read
 * "Attribution 4.0 International (CC BY 4.0)".
 *
 * Rules applied by AquaScan: a record is shown only with its stated licence;
 * a record with no stated licence, or a licence outside the allow-list in
 * licencePermitsCommercialUse (open licences only), is dropped.
 */

export const IGRAC_RECORD_URL = (id: number) => `https://ggis.un-igrac.org/groundwater/record/${id}/`;
const USER_AGENT = 'EmersonEIMS-website/1.0 (+https://www.emersoneims.com)';

/** The selected licence on a GGIS record page, or null when none is stated. */
export function parseIgracLicence(html: string): string | null {
  const at = html.indexOf('id="id_license"');
  if (at < 0) return null;
  const end = html.indexOf('</select>', at);
  const seg = html.slice(at, end > at ? end : at + 5000);
  const m = /<option\s+value="([^"]*)"\s+selected\s*>([^<]*)</i.exec(seg);
  if (!m || !m[1]) return null; // the "---------" placeholder has an empty value
  const text = m[2].replace(/\s+/g, ' ').trim();
  return text || null;
}

/**
 * Allow-list (review S3, 2026-12-03): only licences known to allow commercial
 * reuse with attribution at most: CC0, CC BY, CC BY-SA, ODbL, ODC-By, PDDL,
 * the UK Open Government Licence, and public domain. Everything else
 * (NonCommercial, NoDerivatives, "All rights reserved", "Other", provider
 * texts, unknown) is refused. Shared by the server route and the AquaScan engine.
 */
export function licencePermitsCommercialUse(licence: string | null | undefined): boolean {
  const s = String(licence ?? '').replace(/\s+/g, ' ').trim();
  if (!s) return false;
  if (/non-?commercial|no-?derivatives|no ?derivs|\bBY-N[CD]\b|\bCC[ -]BY[ -]N[CD]\b|all rights reserved|proprietary/i.test(s)) return false;
  return /\bCC0\b|creative commons zero/i.test(s)
    || /\bCC[ -]BY(?:[ -]SA)?\b/i.test(s)
    || /^Attribution(?:-ShareAlike)? \d\.\d\b/i.test(s)
    || /\bODbL\b|open database licen[cs]e/i.test(s)
    || /\bODC[ -]By\b|open data commons attribution licen[cs]e/i.test(s)
    || /\bPDDL\b|public domain dedication and licen[cs]e/i.test(s)
    || /\bOGL\b|open government licen[cs]e(?! for)/i.test(s)
    || /^public domain\b/i.test(s);
}

/** Whole-request deadline for record-page reads (review S2): well inside the 30 s function limit. */
export const IGRAC_DEADLINE_MS = 13000;
/** A record page is ~220 KB; anything beyond this is not read (review N4). */
export const IGRAC_MAX_PAGE_BYTES = 1024 * 1024;

async function readCapped(r: Response, max: number): Promise<string | null> {
  if (!r.body) return null;
  const reader = r.body.getReader();
  const chunks: Uint8Array[] = [];
  let n = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    n += value.byteLength;
    if (n > max) { try { await reader.cancel(); } catch { /* ignore */ } return null; }
    chunks.push(value);
  }
  const all = new Uint8Array(n);
  let at = 0;
  for (const c of chunks) { all.set(c, at); at += c.byteLength; }
  return new TextDecoder().decode(all);
}

const DAY_MS = 24 * 60 * 60 * 1000;
const cache = new Map<number, { at: number; licence: string | null }>();
export function _resetIgracLicenceCacheForTests() { cache.clear(); }

/** Licence of one record; undefined when the page could not be read (not the same as "none stated"). */
export async function fetchIgracLicence(id: number, fetchImpl: typeof fetch = fetch, now = Date.now(), signal?: AbortSignal): Promise<string | null | undefined> {
  const hit = cache.get(id);
  if (hit && now - hit.at < DAY_MS) return hit.licence;
  try {
    // Fixed host, integer id, no redirects followed, body capped (review N4).
    const r = await fetchImpl(IGRAC_RECORD_URL(id), { headers: { 'User-Agent': USER_AGENT, Accept: 'text/html' }, signal: signal ?? AbortSignal.timeout(IGRAC_DEADLINE_MS), redirect: 'error' });
    if (!r.ok) return undefined;
    const html = await readCapped(r, IGRAC_MAX_PAGE_BYTES);
    if (html === null) return undefined;
    const licence = parseIgracLicence(html);
    if (cache.size >= 5000) cache.delete(cache.keys().next().value as number);
    cache.set(id, { at: now, licence });
    return licence;
  } catch {
    return undefined;
  }
}

/**
 * Licences for many records: five pages in flight at a time, all under ONE
 * deadline (review S2). Pages not read by the deadline are returned as
 * undefined (unknown), so the caller drops those records.
 */
export async function fetchIgracLicences(ids: number[], fetchImpl: typeof fetch = fetch, deadlineMs = IGRAC_DEADLINE_MS): Promise<Record<number, string | null | undefined>> {
  const out: Record<number, string | null | undefined> = {};
  const signal = AbortSignal.timeout(deadlineMs);
  const queue = [...ids];
  const worker = async () => {
    for (;;) {
      if (signal.aborted) return;
      const id = queue.shift();
      if (id === undefined) return;
      out[id] = await fetchIgracLicence(id, fetchImpl, Date.now(), signal);
    }
  };
  await Promise.all(Array.from({ length: Math.min(5, ids.length) }, worker));
  for (const id of ids) if (!(id in out)) out[id] = undefined;
  return out;
}
