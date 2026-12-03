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
 * a record with no stated licence, or a licence that forbids commercial use
 * (NonCommercial), is dropped.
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

/** False for licences that do not allow commercial reuse. */
export function licencePermitsCommercialUse(licence: string): boolean {
  return !/non-?commercial|\bBY-NC\b/i.test(licence);
}

const DAY_MS = 24 * 60 * 60 * 1000;
const cache = new Map<number, { at: number; licence: string | null }>();
export function _resetIgracLicenceCacheForTests() { cache.clear(); }

/** Licence of one record; undefined when the page could not be read (not the same as "none stated"). */
export async function fetchIgracLicence(id: number, fetchImpl: typeof fetch = fetch, now = Date.now()): Promise<string | null | undefined> {
  const hit = cache.get(id);
  if (hit && now - hit.at < DAY_MS) return hit.licence;
  try {
    const r = await fetchImpl(IGRAC_RECORD_URL(id), { headers: { 'User-Agent': USER_AGENT, Accept: 'text/html' }, signal: AbortSignal.timeout(10000), redirect: 'follow' });
    if (!r.ok) return undefined;
    const licence = parseIgracLicence(await r.text());
    if (cache.size >= 5000) cache.delete(cache.keys().next().value as number);
    cache.set(id, { at: now, licence });
    return licence;
  } catch {
    return undefined;
  }
}

/** Licences for many records, five pages at a time. */
export async function fetchIgracLicences(ids: number[], fetchImpl: typeof fetch = fetch): Promise<Record<number, string | null | undefined>> {
  const out: Record<number, string | null | undefined> = {};
  for (let i = 0; i < ids.length; i += 5) {
    const chunk = ids.slice(i, i + 5);
    const got = await Promise.all(chunk.map((id) => fetchIgracLicence(id, fetchImpl)));
    chunk.forEach((id, k) => { out[id] = got[k]; });
  }
  return out;
}
