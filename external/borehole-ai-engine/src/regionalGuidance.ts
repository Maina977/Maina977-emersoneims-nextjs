/**
 * Regional depth and yield guidance (AquaScan Pro upgrade, Phase 1, 2026-12-03).
 *
 * Owner decision (2026-11-29): AquaScan gives REGIONAL ranges for depth and
 * yield. Directive §2/§3/§7: each range comes only from shipped, sourced
 * records near the site, with the source names, the sample size n, the search
 * radius, the record dates and the method. With too few relevant records the
 * answer is Unknown plus the next investigation. A regional range is never a
 * drilling instruction or a guaranteed site rate.
 *
 * Records used (all shipped in /public/data, all open):
 * - wra-boreholes.json: field completion records (Acacia Water / Kenya RAPID+
 *   and Rural Focus / TMAM via UNESCO IHP-WINS): drilled depth, yield, outcome.
 * - gov-wells-kenya.json: UNESCO IHP-WINS Kenya registry (mWater): drilled
 *   depth of points typed "Borehole or tubewell" only (dug wells and springs
 *   are not boreholes and are left out).
 * - kenya-gw-measured.json: rest water level and first water strike measured
 *   at boreholes (UNESCO IHP-WINS datasets).
 * - kenya-gw-maps.json (BGS / MacDonald et al. 2012): map classes, reported
 *   separately as Indicative context, never mixed into the record statistics.
 *
 * Three depths are kept apart (directive §2): depth to water (rest water
 * level), drilling depth (drilled depth of completed boreholes) and depth to
 * the productive formation (the first water strike recorded while drilling).
 */
import { loadLocalJson } from './localData';
import { bgsGroundwaterMaps, type BgsGroundwaterMaps } from './openGroundwaterData';

export const REGIONAL_GUIDANCE_VERSION = 'aquascan-regional-guidance 1.0.0 (2026-12-03)';
/**
 * The regional sampling rule, in one place. Approved as defaults by management on 2026-12-03:
 * - minRecords: the fewest relevant records for a quartile range (fewer than about 10 values
 *   give unstable quartiles); below it the answer is Unknown plus the next investigation;
 * - radiiKm: search radii tried in order; the smallest one holding minRecords is used, and
 *   nothing beyond the last one counts as near the site.
 * Change these only with a management decision; every output quotes them.
 */
export const REGIONAL_SAMPLING = { minRecords: 10, radiiKm: [10, 25, 50] } as const;
/** Fewest relevant records for a quartile range (REGIONAL_SAMPLING.minRecords). */
export const REGIONAL_MIN_N = REGIONAL_SAMPLING.minRecords;
/** Search radii tried in order (REGIONAL_SAMPLING.radiiKm). */
export const REGIONAL_RADII_KM = REGIONAL_SAMPLING.radiiKm;
/** A point shared by this many records was geocoded to a town centre (same rule as advancedHydroEngine). */
const APPROX_SHARED = 5;

export const REGIONAL_METHOD =
  `Median and interquartile range (25th to 75th percentile, linear interpolation) of the relevant records; ` +
  `the smallest search radius of ${REGIONAL_RADII_KM.join(', ')} km holding at least ${REGIONAL_MIN_N} records is used`;

export const NOT_A_DRILLING_INSTRUCTION =
  'Regional estimate from records of other boreholes: not a drilling depth, yield or guarantee for this plot.';

export type RegionalQuantity = 'depthToWater' | 'drillingDepth' | 'productiveFormation' | 'yield';

export interface RegionalRange {
  quantity: RegionalQuantity;
  label: string;
  unit: 'm' | 'm³/h';
  status: 'Regional estimate' | 'Unknown';
  /** Records used (0 when Unknown with none found). */
  n: number;
  /** Radius the records were taken from; null when no radius held enough records. */
  radiusKm: number | null;
  p25: number | null; median: number | null; p75: number | null; min: number | null; max: number | null;
  /** Records found within the largest radius, when fewer than the minimum. */
  nWithinMaxRadius: number;
  /** Source names of the records used (or found), with the count from each. */
  sources: string[];
  /** What is known about when the records were made. */
  recordDates: string;
  method: string;
  /** Records left out, and why. */
  excluded: string[];
  limitations: string[];
  /** For yield: how many of the records used are recorded dry or failed (0 m³/h). */
  dryOrFailed?: number;
  /** When Unknown: the specific investigation that would answer it. */
  nextInvestigation?: string;
}

export interface RegionalOutcomes { radiusKm: number; n: number; successOrModerate: number; failed: number; notRecorded: number }

export interface RegionalGuidance {
  version: string;
  lat: number; lon: number;
  depthToWater: RegionalRange;
  drillingDepth: RegionalRange;
  productiveFormation: RegionalRange;
  yield: RegionalRange;
  /** Recorded outcomes of completed boreholes, at the radius used for drilling depth or yield. */
  outcomes: RegionalOutcomes | null;
  /** BGS map classes for the site's 5 km cell: Indicative context, not part of the ranges. */
  bgs: (BgsGroundwaterMaps & { status: 'Indicative' }) | null;
  availability: { status: 'Regional estimate' | 'Unknown'; statement: string; nextInvestigation: string };
  /** Data files that could not be loaded: their records were NOT checked (never reported as "no records"). */
  unavailableSources: string[];
}

/* ───────────────────────── inputs ───────────────────────── */

export interface RegionalInputs {
  wra: unknown;        // wra-boreholes.json
  gov: unknown;        // gov-wells-kenya.json
  measured: unknown;   // kenya-gw-measured.json
  bgs?: BgsGroundwaterMaps | null;
}

const FILE_NAMES = {
  wra: 'field completion records (wra-boreholes.json)',
  gov: 'UNESCO IHP-WINS Kenya registry (gov-wells-kenya.json)',
  measured: 'measured groundwater levels (kenya-gw-measured.json)',
} as const;

function haversineKm(a: number, b: number, c: number, d: number): number {
  const R = 6371, dLa = ((c - a) * Math.PI) / 180, dLo = ((d - b) * Math.PI) / 180;
  const x = Math.sin(dLa / 2) ** 2 + Math.cos((a * Math.PI) / 180) * Math.cos((c * Math.PI) / 180) * Math.sin(dLo / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}
const fin = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const key4 = (lat: number, lon: number) => `${lat.toFixed(4)},${lon.toFixed(4)}`;

/** Linear-interpolation quantile (R type 7) of a sorted array. */
export function quantile(sorted: number[], q: number): number | null {
  if (!sorted.length) return null;
  const h = (sorted.length - 1) * q, lo = Math.floor(h), hi = Math.ceil(h);
  return sorted[lo] + (h - lo) * (sorted[hi] - sorted[lo]);
}

interface Rec { km: number; value: number; source: string; approx: boolean; dry?: boolean; outcome?: string }

/** Records with a value, each with its distance and source. */
interface Pool { recs: Rec[]; recordDates: string; available: boolean; fileLabel: string[] }

function sharedCounts(points: Array<[number, number]>): Map<string, number> {
  const m = new Map<string, number>();
  for (const [la, lo] of points) { const k = key4(la, lo); m.set(k, (m.get(k) ?? 0) + 1); }
  return m;
}

const stripField = (s: unknown) => String(s ?? 'Field completion record').replace(/\s*[—-]+\s*FIELD\s*$/i, '').trim();

/* ───────────────────────── pools ───────────────────────── */

function wraRecords(wra: unknown, lat: number, lon: number): { rows: Array<{ km: number; r: any; approx: boolean }>; ok: boolean } {
  if (!Array.isArray(wra)) return { rows: [], ok: false };
  const valid = wra.filter((r) => r && typeof r === 'object' && fin(r.lat) !== null && fin(r.lon) !== null && typeof r.source === 'string');
  const shared = sharedCounts(valid.map((r) => [r.lat, r.lon]));
  const rows = valid
    .map((r) => ({ km: haversineKm(lat, lon, r.lat, r.lon), r, approx: (shared.get(key4(r.lat, r.lon)) ?? 0) >= APPROX_SHARED }))
    .filter((x) => x.km <= REGIONAL_RADII_KM[REGIONAL_RADII_KM.length - 1]);
  return { rows, ok: valid.length > 0 };
}

function govBoreholes(gov: unknown, lat: number, lon: number): { rows: Array<{ km: number; depth: number; approx: boolean; la: number; lo: number }>; ok: boolean; generated: string | null } {
  const g = gov as { wells?: unknown; generated?: unknown } | null;
  if (!g || !Array.isArray(g.wells)) return { rows: [], ok: false, generated: null };
  const valid = (g.wells as unknown[]).filter((t): t is any[] => Array.isArray(t) && fin(t[1]) !== null && fin(t[2]) !== null);
  const shared = sharedCounts(valid.map((t) => [t[1], t[2]]));
  const rows = valid
    .filter((t) => t[5] === 'Borehole or tubewell' && (fin(t[3]) ?? 0) > 0)
    .map((t) => ({ km: haversineKm(lat, lon, t[1], t[2]), depth: t[3] as number, approx: (shared.get(key4(t[1], t[2])) ?? 0) >= APPROX_SHARED, la: t[1] as number, lo: t[2] as number }))
    .filter((x) => x.km <= REGIONAL_RADII_KM[REGIONAL_RADII_KM.length - 1]);
  return { rows, ok: valid.length > 0, generated: typeof g.generated === 'string' ? g.generated : null };
}

function measuredRows(measured: unknown, lat: number, lon: number): { rows: Array<{ km: number; r: any[]; source: string; approx: boolean }>; ok: boolean; generated: string | null } {
  const f = measured as { records?: unknown; sources?: unknown; generated?: unknown } | null;
  if (!f || !Array.isArray(f.records) || !Array.isArray(f.sources)) return { rows: [], ok: false, generated: null };
  const sources = f.sources as unknown[];
  const valid = (f.records as unknown[]).filter((r): r is any[] => Array.isArray(r) && fin(r[0]) !== null && fin(r[1]) !== null);
  // Review finding 8 (2026-12-03): the same town-centre check as the other record files.
  const shared = sharedCounts(valid.map((r) => [r[0], r[1]]));
  const rows = valid
    .map((r) => ({ km: haversineKm(lat, lon, r[0], r[1]), r, source: typeof sources[r[11]] === 'string' ? String(sources[r[11]]) : 'UNESCO IHP-WINS measured dataset', approx: (shared.get(key4(r[0], r[1])) ?? 0) >= APPROX_SHARED }))
    .filter((x) => x.km <= REGIONAL_RADII_KM[REGIONAL_RADII_KM.length - 1]);
  return { rows, ok: rows.length > 0 || (f.records as unknown[]).length > 0, generated: typeof f.generated === 'string' ? f.generated : null };
}

/* ───────────────────────── statistics ───────────────────────── */

const NEXT_DEPTH = 'Ask the Water Resources Authority (WRA) regional office for completion records (drilled depth, water strike, rest water level, tested yield) of boreholes within 10 km, and commission a hydrogeological survey with geophysics (VES/ERT) at the plot.';
const NEXT_YIELD = 'Ask the WRA for test-pumping records of boreholes within 10 km; only a pumping test of a drilled borehole gives the yield at the plot.';

const DEFAULT_LIMITS: Record<RegionalQuantity, string[]> = {
  depthToWater: ['Rest water levels of other boreholes, measured once; they vary with season, pumping and year.', 'Not the depth to water under this plot.'],
  drillingDepth: ['Drilled depths of other boreholes: each depends on the contractor, the target and the purpose.', 'Not filtered by geology: the records may sit on a different formation from this plot.'],
  productiveFormation: ['First water strike recorded while drilling other boreholes: the depth where water was first met, not necessarily the main water-bearing layer.', 'Not filtered by geology.'],
  yield: ['Yields recorded for other boreholes, often from short tests; not a sustainable pumping rate.', 'A regional yield is never a guaranteed rate for this plot; only a pumping test gives it.'],
};

function range(
  quantity: RegionalQuantity, label: string, unit: 'm' | 'm³/h', all: Rec[], recordDates: string, excludedBase: string[], available: boolean, unavailableName: string | null, dp: number,
): RegionalRange {
  const approxN = all.filter((r) => r.approx).length;
  const usable = all.filter((r) => !r.approx);
  const excluded = [...excludedBase, ...(approxN ? [`${approxN} record${approxN === 1 ? '' : 's'} left out: location approximate (geocoded to a town centre)`] : [])];
  const maxR = REGIONAL_RADII_KM[REGIONAL_RADII_KM.length - 1];
  const nMax = usable.length;
  let radiusKm: number | null = null;
  let used: Rec[] = [];
  for (const R of REGIONAL_RADII_KM) {
    const within = usable.filter((r) => r.km <= R);
    if (within.length >= REGIONAL_MIN_N) { radiusKm = R; used = within; break; }
  }
  const srcList = (recs: Rec[]) => {
    const c = new Map<string, number>();
    for (const r of recs) c.set(r.source, (c.get(r.source) ?? 0) + 1);
    return [...c].sort((a, b) => b[1] - a[1]).map(([s, k]) => `${s} (${k})`);
  };
  const rnd = (v: number | null) => (v == null ? null : Math.round(v * 10 ** dp) / 10 ** dp);
  if (radiusKm === null) {
    const why = !available && unavailableName
      ? `${unavailableName} could not be loaded, so these records were not checked.`
      : nMax === 0
        ? `No relevant records within ${maxR} km.`
        : `Only ${nMax} relevant record${nMax === 1 ? '' : 's'} within ${maxR} km; at least ${REGIONAL_MIN_N} are needed for a range.`;
    return {
      quantity, label, unit, status: 'Unknown', n: nMax, radiusKm: null,
      p25: null, median: null, p75: null, min: null, max: null, nWithinMaxRadius: nMax,
      sources: srcList(usable), recordDates, method: REGIONAL_METHOD, excluded,
      limitations: [why, ...DEFAULT_LIMITS[quantity]],
      nextInvestigation: quantity === 'yield' ? NEXT_YIELD : NEXT_DEPTH,
      ...(quantity === 'yield' ? { dryOrFailed: usable.filter((r) => r.dry).length } : {}),
    };
  }
  const v = used.map((r) => r.value).sort((a, b) => a - b);
  return {
    quantity, label, unit, status: 'Regional estimate', n: used.length, radiusKm,
    p25: rnd(quantile(v, 0.25)), median: rnd(quantile(v, 0.5)), p75: rnd(quantile(v, 0.75)), min: rnd(v[0]), max: rnd(v[v.length - 1]),
    nWithinMaxRadius: nMax, sources: srcList(used), recordDates, method: REGIONAL_METHOD, excluded,
    limitations: DEFAULT_LIMITS[quantity],
    ...(quantity === 'yield' ? { dryOrFailed: used.filter((r) => r.dry).length } : {}),
  };
}

/** Regional guidance from the shipped records. Pure: the data are passed in. */
export function computeRegionalGuidance(lat: number, lon: number, data: RegionalInputs): RegionalGuidance {
  const wra = wraRecords(data.wra, lat, lon);
  const gov = govBoreholes(data.gov, lat, lon);
  const meas = measuredRows(data.measured, lat, lon);
  const unavailableSources = [
    ...(wra.ok ? [] : [FILE_NAMES.wra]),
    ...(gov.ok ? [] : [FILE_NAMES.gov]),
    ...(meas.ok ? [] : [FILE_NAMES.measured]),
  ];
  const wraDates = 'Drilling and test dates are not stated in the shipped records (UNESCO IHP-WINS extracts)';
  const measDates = `Measurement dates are not stated per record; datasets as published on UNESCO IHP-WINS${meas.generated ? `, extract of ${meas.generated}` : ''}`;
  const govDates = `Record dates are not stated${gov.generated ? `; registry extract of ${gov.generated}` : ''}`;

  // Depth to water: rest water level measured at boreholes.
  const swl: Rec[] = meas.rows
    .filter((x) => { const v = fin(x.r[8]); return v !== null && v >= 0 && v <= 300; })
    .map((x) => ({ km: x.km, value: x.r[8], source: x.source, approx: x.approx }));
  // Depth to productive formation: first water strike recorded while drilling.
  const strike: Rec[] = meas.rows
    .filter((x) => { const v = fin(x.r[9]); return v !== null && v > 0 && v <= 400; })
    .map((x) => ({ km: x.km, value: x.r[9], source: x.source, approx: x.approx }));
  // Drilling depth: completed boreholes, plus registry boreholes not already in the completion records.
  const wraKeys = new Set(wra.rows.map((x) => key4(x.r.lat, x.r.lon)));
  const drilled: Rec[] = [
    ...wra.rows.filter((x) => { const d = fin(x.r.depth_m); return d !== null && d >= 1 && d <= 400; })
      .map((x) => ({ km: x.km, value: x.r.depth_m, source: stripField(x.r.source), approx: x.approx })),
    ...gov.rows.filter((x) => x.depth >= 1 && x.depth <= 400 && !wraKeys.has(key4(x.la, x.lo)))
      .map((x) => ({ km: x.km, value: x.depth, source: 'UNESCO IHP-WINS Kenya registry (mWater)', approx: x.approx })),
  ];
  // Yield: recorded yields; a "Fail" record with 0 is a dry hole, a 0 elsewhere is a missing value.
  // Review finding 1 (2026-12-03): a "Fail" record with NO yield value is a dry or failed hole too,
  // counted at 0 m³/h; leaving it out hid the dry holes from the range.
  const yields: Rec[] = wra.rows
    .filter((x) => { const y = fin(x.r.yield_m3h); return x.r.outcome === 'Fail' ? (y === null || (y >= 0 && y <= 100)) : (y !== null && y > 0 && y <= 100); })
    .map((x) => ({ km: x.km, value: x.r.outcome === 'Fail' ? (fin(x.r.yield_m3h) ?? 0) : x.r.yield_m3h, source: stripField(x.r.source), approx: x.approx, dry: x.r.outcome === 'Fail' }));

  const both = (a: boolean, b: boolean) => a || b;
  const r = {
    depthToWater: range('depthToWater', 'Depth to water (rest water level)', 'm', swl, measDates, [], meas.ok, FILE_NAMES.measured, 0),
    drillingDepth: range('drillingDepth', 'Drilling depth (drilled depth of completed boreholes)', 'm', drilled, `${wraDates}. ${govDates}`, ['Dug wells and springs left out (not boreholes)'], both(wra.ok, gov.ok), `${FILE_NAMES.wra} and ${FILE_NAMES.gov}`, 0),
    productiveFormation: range('productiveFormation', 'Depth to productive formation (first water strike)', 'm', strike, measDates, [], meas.ok, FILE_NAMES.measured, 0),
    yield: range('yield', 'Yield (recorded borehole yields)', 'm³/h', yields, wraDates, ['Records with yield 0 and no "failed" outcome left out (missing value, not a dry hole)'], wra.ok, FILE_NAMES.wra, 1),
  };

  // Recorded outcomes of completed boreholes at the radius used (yield first, else drilling depth).
  const oR = r.yield.radiusKm ?? r.drillingDepth.radiusKm;
  let outcomes: RegionalOutcomes | null = null;
  if (oR !== null && wra.ok) {
    const recs = wra.rows.filter((x) => !x.approx && x.km <= oR);
    outcomes = {
      radiusKm: oR, n: recs.length,
      successOrModerate: recs.filter((x) => x.r.outcome === 'Success' || x.r.outcome === 'Moderate').length,
      failed: recs.filter((x) => x.r.outcome === 'Fail').length,
      notRecorded: recs.filter((x) => !['Success', 'Moderate', 'Fail'].includes(x.r.outcome)).length,
    };
  }

  const bgs = data.bgs ? { ...data.bgs, status: 'Indicative' as const } : null;
  const recordsSupport = r.yield.status === 'Regional estimate' || r.drillingDepth.status === 'Regional estimate';
  const nextInvestigation = 'Commission a hydrogeological survey with geophysics (VES/ERT) at the plot, and ask the Water Resources Authority (WRA) for completion and test-pumping records of boreholes within 10 km.';
  let availability: RegionalGuidance['availability'];
  if (recordsSupport) {
    const o = outcomes;
    const parts = [
      `Boreholes have been drilled and recorded within ${oR} km of this site`,
      o ? `: ${o.n} completion record${o.n === 1 ? '' : 's'}, ${o.successOrModerate} recorded as successful or moderate, ${o.failed} as failed or dry, ${o.notRecorded} with no outcome recorded` : '',
      '. This shows what drilling found nearby; it does not establish groundwater at your plot.',
    ];
    availability = { status: 'Regional estimate', statement: parts.join(''), nextInvestigation };
  } else {
    const missing = unavailableSources.length ? ` Not checked: ${unavailableSources.join('; ')} could not be loaded.` : '';
    availability = {
      status: 'Unknown',
      statement: `Groundwater availability undetermined: there are too few relevant borehole records near this site to say what drilling would find.${missing}`,
      nextInvestigation,
    };
  }
  return { version: REGIONAL_GUIDANCE_VERSION, lat, lon, ...r, outcomes, bgs, availability, unavailableSources };
}

/** Loads the shipped files (shared, retried downloads) and computes the guidance. Never throws. */
export async function regionalGuidanceFor(lat: number, lon: number): Promise<RegionalGuidance | null> {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  try {
    const [wra, gov, measured, bgs] = await Promise.all([
      loadLocalJson('/data/wra-boreholes.json'),
      loadLocalJson('/data/gov-wells-kenya.json'),
      loadLocalJson('/data/kenya-gw-measured.json'),
      bgsGroundwaterMaps(lat, lon).catch(() => null),
    ]);
    return computeRegionalGuidance(lat, lon, { wra, gov, measured, bgs });
  } catch {
    return null;
  }
}

/* ───────────────────────── text ───────────────────────── */

const fmtN = (v: number | null, unit: string) => (v == null ? '—' : `${unit === 'm' ? Math.round(v) : v.toFixed(1)}`);

/** "25-48 m (median 36 m; 41 records within 25 km)" or "Unknown". */
export function rangeValueText(r: RegionalRange): string {
  if (r.status !== 'Regional estimate') return r.quantity === 'yield' && r.dryOrFailed != null && r.nWithinMaxRadius > 0 ? `Unknown (${dryText(r.dryOrFailed, r.nWithinMaxRadius)} of the records within ${REGIONAL_RADII_KM[REGIONAL_RADII_KM.length - 1]} km)` : 'Unknown';
  const u = r.unit;
  return `${fmtN(r.p25, u)}-${fmtN(r.p75, u)} ${u} (median ${fmtN(r.median, u)} ${u}; ${r.n} records within ${r.radiusKm} km${r.quantity === 'yield' && r.dryOrFailed != null ? `; ${dryText(r.dryOrFailed, r.n)}` : ''})`;
}

/** Review finding 1: the dry or failed count and share, stated on every yield row. */
export function dryText(dry: number, n: number): string {
  return `${dry} of ${n} recorded dry or failed (${n > 0 ? Math.round((dry / n) * 100) : 0} %)`;
}

/** Source, coverage, dates and method in one line, for reports. */
export function rangeBasisText(r: RegionalRange): string {
  const parts = [
    r.sources.length ? `Source: ${r.sources.join('; ')}` : 'Source: no relevant records',
    r.status === 'Regional estimate' ? `Coverage: ${r.n} records within ${r.radiusKm} km of the site` : `Coverage: ${r.nWithinMaxRadius} relevant records within ${REGIONAL_RADII_KM[REGIONAL_RADII_KM.length - 1]} km (minimum ${REGIONAL_MIN_N})`,
    `Dates: ${r.recordDates}`,
    `Method: ${r.method}`,
    ...(r.status === 'Regional estimate' && r.min != null ? [`Full spread of the records: ${fmtN(r.min, r.unit)}-${fmtN(r.max, r.unit)} ${r.unit}`] : []),
    ...(r.quantity === 'yield' && r.dryOrFailed != null ? [`Dry or failed holes are counted at 0 m³/h: ${dryText(r.dryOrFailed, r.status === 'Regional estimate' ? r.n : r.nWithinMaxRadius)}`] : []),
    ...r.excluded,
    ...r.limitations,
    ...(r.nextInvestigation ? [`Next: ${r.nextInvestigation}`] : []),
  ];
  return parts.join('. ').replace(/\.\./g, '.');
}
