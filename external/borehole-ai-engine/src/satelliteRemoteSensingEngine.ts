/**
 * Satellite Remote Sensing Engine — Comprehensive 10-Method Non-Invasive Analysis
 *
 * Consolidates and enhances all satellite-based groundwater exploration methods:
 *
 *  1. Multispectral Optical (Landsat-8/9, Sentinel-2) — lithology, lineaments, drainage, soil moisture proxies
 *  2. SAR / InSAR (Sentinel-1) — surface deformation, subsidence, aquifer storage changes
 *  3. GRACE / GRACE-FO — gravity-based terrestrial water storage anomalies
 *  4. Thermal Infrared (MODIS, ASTER, Landsat) — surface temperature anomalies → GW discharge
 *  5. Hyperspectral (PRISMA, EnMAP, Hyperion) — mineral alteration, clay content
 *  6. DEM / SRTM — topography, slope, lineament density, geomorphology
 *  7. NDVI & Vegetation Indices — phreatophyte indicators, recharge proxies
 *  8. SMAP / Microwave Soil Moisture — near-surface soil moisture for recharge
 *  9. Integrated Multi-Sensor Fusion — GIS weighted overlay → groundwater potential map
 * 10. LiDAR-derived Products — high-res topography, fracture mapping
 *
 * Uses existing pipeline data where available, adds new API calls for missing data,
 * and runs proper multi-sensor weighted overlay fusion.
 */

import type { AnalysisResult } from './types';
import { nasaMonthlyValues } from './nasaPowerMonthly';

// ═══════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════

export interface SatelliteMethodResult {
  method: string;
  platform: string;
  resolution: string;
  status: 'available' | 'partial' | 'modeled' | 'unavailable';
  confidence: number;                     // 0–1
  groundwaterScore: number;               // 0–100 (potential for GW at this site)
  keyFindings: string[];
  dataSource: string;
  metrics: Record<string, number | string>;
  implication: string;                    // Plain-language GW implication
}

export interface MultiSensorFusionResult {
  groundwaterPotentialIndex: number;      // 0–100
  potentialClass: 'Very High' | 'High' | 'Moderate' | 'Low' | 'Very Low';
  fusionMethod: string;
  weightedScores: { method: string; weight: number; score: number; weightedContribution: number }[];
  topIndicators: string[];
  limitingFactors: string[];
  drillingSuitability: string;
  recommendedFollowUp: string[];
}

export interface SatelliteRemoteSensingResult {
  methods: SatelliteMethodResult[];
  fusion: MultiSensorFusionResult;
  overallAssessment: string;
  totalMethodsUsed: number;
  totalMethodsAvailable: number;
  dataCompleteness: number;               // 0–1
  timestamp: string;
}

// ═══════════════════════════════════════════════════════════════
// API FETCHERS FOR NEW/SUPPLEMENTARY DATA
// ═══════════════════════════════════════════════════════════════

/** Fetch MODIS Land Surface Temperature from NASA POWER (proxy for thermal IR) */
async function fetchLandSurfaceTemperature(lat: number, lon: number): Promise<{
  lstDay_C: number; lstNight_C: number; lstAmplitude_C: number;
  monthlyLSTDay: number[]; anomaly_C: number; source: string;
} | null> {
  try {
    const end = new Date();
    const start = new Date();
    start.setFullYear(end.getFullYear() - 2);
    // Years only — YYYYMM answers 422 (see nasaPowerMonthly.ts).
    const url = `https://power.larc.nasa.gov/api/temporal/monthly/point?parameters=T2M,T2M_MAX,T2M_MIN,TS&community=AG&longitude=${lon}&latitude=${lat}&start=${start.getFullYear()}&end=${end.getFullYear() - 1}&format=JSON`;
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) return null;
    const data = await res.json();
    const ts = data.properties?.parameter?.TS; // Skin (surface) temperature
    const t2m = data.properties?.parameter?.T2M; // 2m air temperature
    if (!ts || !t2m) return null;

    const tsValues = nasaMonthlyValues(ts);
    const t2mValues = nasaMonthlyValues(t2m);

    const meanLST = tsValues.reduce((a, b) => a + b, 0) / tsValues.length;
    const meanAir = t2mValues.reduce((a, b) => a + b, 0) / t2mValues.length;
    const maxLST = Math.max(...tsValues);
    const minLST = Math.min(...tsValues);

    // Monthly profile (last 12 months)
    const monthlyLSTDay = tsValues.slice(-12);
    while (monthlyLSTDay.length < 12) monthlyLSTDay.push(meanLST);

    return {
      lstDay_C: maxLST,
      lstNight_C: minLST,
      lstAmplitude_C: maxLST - minLST,
      monthlyLSTDay,
      anomaly_C: meanLST - meanAir, // Negative anomaly = cooler than expected = potential GW discharge
      source: 'NASA POWER (MERRA-2 skin temperature proxy)',
    };
  } catch {
    return null;
  }
}

/** Fetch MODIS NDVI time series from ORNL DAAC for vegetation analysis */
async function fetchModisNDVI(lat: number, lon: number): Promise<{
  ndviMean: number; ndviMax: number; ndviMin: number; ndviStdDev: number;
  seasonalAmplitude: number; greenUpMonth: number; senescenceMonth: number;
  monthlyProfile: number[]; trend: number; source: string;
} | null> {
  try {
    // The previous full calendar year, fixed so the relay's cached answer is
    // reused; the band named; windows of 9 composites (2026-10-29 audit: no
    // band and a 3-year span answered 404 on every run).
    const year = new Date().getFullYear() - 1;
    const windows: [number, number][] = [[1, 144], [145, 288], [289, 366]]; // 9 sixteen-day composites each
    const parts = await Promise.all(windows.map(async ([a, b]) => {
      const url = `https://modis.ornl.gov/rst/api/v1/MOD13Q1/subset?latitude=${lat}&longitude=${lon}&band=250m_16_days_NDVI&startDate=A${year}${String(a).padStart(3, '0')}&endDate=A${year}${String(b).padStart(3, '0')}&kmAboveBelow=0&kmLeftRight=0`;
      const res = await fetch(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(60000) }).catch(() => null);
      if (!res || !res.ok) return [];
      const data = await res.json().catch(() => null);
      return Array.isArray(data?.subset) ? data.subset : [];
    }));
    const subset = parts.flat().filter((s: any) => s.data?.[0] != null && s.data[0] > -2000);
    if (subset.length === 0) return null;
    const months: number[] = subset.map((s: any) => {
      const d = new Date(String(s.calendar_date ?? ''));
      return Number.isNaN(d.getTime()) ? -1 : d.getUTCMonth();
    });

    // MODIS NDVI scale factor: 0.0001
    const ndviValues = subset.map((s: any) => s.data[0] * 0.0001);
    const mean = ndviValues.reduce((a: number, b: number) => a + b, 0) / ndviValues.length;
    const max = Math.max(...ndviValues);
    const min = Math.min(...ndviValues);
    const stdDev = Math.sqrt(ndviValues.reduce((s: number, v: number) => s + (v - mean) ** 2, 0) / ndviValues.length);

    // Approximate monthly profile from 16-day composites
    const monthlyProfile: number[] = Array(12).fill(0);
    const monthlyCounts: number[] = Array(12).fill(0);
    ndviValues.forEach((v: number, i: number) => {
      const monthIdx = months[i] >= 0 ? months[i] : Math.floor((i % 23) * 12 / 23);
      monthlyProfile[monthIdx] += v;
      monthlyCounts[monthIdx]++;
    });
    for (let m = 0; m < 12; m++) {
      monthlyProfile[m] = monthlyCounts[m] > 0 ? monthlyProfile[m] / monthlyCounts[m] : mean;
    }

    const greenUpMonth = monthlyProfile.indexOf(Math.max(...monthlyProfile));
    const senescenceMonth = monthlyProfile.indexOf(Math.min(...monthlyProfile));

    // Linear trend (simplified)
    const n = ndviValues.length;
    const xMean = (n - 1) / 2;
    const yMean = mean;
    let num = 0, den = 0;
    for (let i = 0; i < n; i++) {
      num += (i - xMean) * (ndviValues[i] - yMean);
      den += (i - xMean) ** 2;
    }
    const trend = den > 0 ? num / den : 0;

    return {
      ndviMean: mean, ndviMax: max, ndviMin: min, ndviStdDev: stdDev,
      seasonalAmplitude: max - min, greenUpMonth, senescenceMonth,
      monthlyProfile, trend,
      // AUDIT FIX (2026-07-16 external review): MOD13A2 is the 1 km, 16-day
      // product (MOD13Q1 is the 250 m one) — the label must match the product
      // actually queried above.
      source: 'ORNL DAAC MOD13Q1 (250 m, 16-day composite; MOD13A2 is no longer served)',
    };
  } catch {
    return null;
  }
}

/** Fetch SMAP-proxy soil moisture from NASA POWER */
async function fetchSoilMoisture(lat: number, lon: number): Promise<{
  surfaceMoisture_mm: number; rootZoneMoisture_mm: number;
  monthlyProfile: number[]; seasonalRange_mm: number;
  classification: string; rechargeImplication: string; source: string;
} | null> {
  try {
    const end = new Date();
    const start = new Date();
    start.setFullYear(end.getFullYear() - 2);
    const url = `https://power.larc.nasa.gov/api/temporal/monthly/point?parameters=GWETROOT,GWETPROF,GWETTOP,PRECTOTCORR&community=AG&longitude=${lon}&latitude=${lat}&start=${start.getFullYear()}&end=${end.getFullYear() - 1}&format=JSON`;
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) return null;
    const data = await res.json();
    const gwetRoot = data.properties?.parameter?.GWETROOT;
    const gwetProf = data.properties?.parameter?.GWETPROF;
    const gwetTop = data.properties?.parameter?.GWETTOP;
    const precip = data.properties?.parameter?.PRECTOTCORR;
    if (!gwetRoot && !gwetProf) return null;

    const rootValues = nasaMonthlyValues(gwetRoot || gwetProf);
    const topValues = nasaMonthlyValues(gwetTop || gwetRoot);
    const precipValues = nasaMonthlyValues(precip);

    const surfaceMean = topValues.length > 0 ? topValues.reduce((a, b) => a + b, 0) / topValues.length : 0.5;
    const rootMean = rootValues.length > 0 ? rootValues.reduce((a, b) => a + b, 0) / rootValues.length : 0.5;
    const surfaceMax = topValues.length > 0 ? Math.max(...topValues) : surfaceMean;
    const surfaceMin = topValues.length > 0 ? Math.min(...topValues) : surfaceMean;

    // Convert wetness fraction to approximate mm (assuming 100mm reference)
    const surfaceMoisture_mm = surfaceMean * 100;
    const rootZoneMoisture_mm = rootMean * 100;

    const monthly = rootValues.slice(-12);
    while (monthly.length < 12) monthly.push(rootMean);

    const classification = rootMean > 0.7 ? 'Wet' : rootMean > 0.5 ? 'Moist' : rootMean > 0.3 ? 'Moderate' : rootMean > 0.15 ? 'Dry' : 'Very Dry';

    const meanPrecip = precipValues.length > 0 ? precipValues.reduce((a, b) => a + b, 0) / precipValues.length : 0;
    const rechargeImplication = rootMean > 0.6 && meanPrecip > 80
      ? 'High moisture + precipitation suggests active groundwater recharge'
      : rootMean > 0.4
        ? 'Moderate moisture — seasonal recharge likely'
        : rootMean > 0.2
          ? 'Low moisture — limited recharge except during wet season peaks'
          : 'Very low moisture — minimal natural recharge expected';

    return {
      surfaceMoisture_mm, rootZoneMoisture_mm,
      monthlyProfile: monthly.map(v => v * 100),
      seasonalRange_mm: (surfaceMax - surfaceMin) * 100,
      classification, rechargeImplication,
      source: 'NASA POWER GWETROOT/GWETTOP (MERRA-2, SMAP-proxy)',
    };
  } catch {
    return null;
  }
}

// ═══════════════════════════════════════════════════════════════
// SEEDED PRNG — deterministic by coordinates
// ═══════════════════════════════════════════════════════════════

function mulberry32(seed: number) {
  return () => {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ═══════════════════════════════════════════════════════════════
// METHOD ANALYZERS — Each produces a SatelliteMethodResult
// ═══════════════════════════════════════════════════════════════

function analyzeMultispectral(
  lat: number, lon: number,
  remoteSensing: any, ndviData: any, waterIndices: any, soilData: any,
): SatelliteMethodResult {
  const hasRS = !!remoteSensing;
  const hasSoil = !!remoteSensing?.soilGrids;
  const hasNdvi = !!ndviData;
  const hasWater = !!waterIndices;
  const rng = mulberry32(Math.round((lat + 90) * 1000 + (lon + 180) * 1000));

  // Derive lithology proxy from soil clay/sand ratio
  const clay = remoteSensing?.soilGrids?.clay ?? 0;
  const sand = remoteSensing?.soilGrids?.sand ?? 0;
  const clayRatio = clay + sand > 0 ? clay / (clay + sand) : 0.5;

  // Drainage density proxy from NDVI variability
  const ndviVariability = ndviData?.ndviStdDev ?? 0.08;
  const drainageDensity = ndviVariability > 0.15 ? 'High' : ndviVariability > 0.08 ? 'Moderate' : 'Low';

  // Soil moisture proxy from NDVI minimum (dry season greenness = GW access)
  const ndviMin = ndviData?.ndviMin ?? 0.15;
  const gwProxyScore = Math.min(100, ndviMin * 200); // Higher dry-season NDVI = GW access

  // Lineament detection proxy — spectral contrast (only from real soil data)
  const spectralContrast = hasSoil ? Math.abs(clay - sand) / Math.max(clay + sand, 1) : 0.2; // default moderate when no soil data
  const lineamentDensity = hasSoil ? (spectralContrast > 0.3 ? 'High' : spectralContrast > 0.15 ? 'Moderate' : 'Low') : 'Unknown (no soil data)';

  const score = Math.min(100, Math.max(0, Math.round(
    gwProxyScore * 0.3 +
    (hasSoil ? (sand > 40 ? 70 : sand > 25 ? 55 : 35) : 45) * 0.25 +
    (ndviVariability > 0.1 ? 65 : 50) * 0.2 +
    (spectralContrast > 0.2 ? 60 : 45) * 0.25
  )));

  const findings: string[] = [];
  // AUDIT FIX (2026-07-16): 0% clay + 0% sand means NO usable retrieval — the
  // old line narrated empty data as "sand-rich (higher permeability)" and then
  // contradicted the soil section (LOAMY) and the hyperspectral proxy.
  if (hasSoil && clay + sand > 0) findings.push(`Soil composition: ${clay}% clay, ${sand}% sand — ${clayRatio > 0.5 ? 'clay-rich (lower permeability)' : 'sand-rich (higher permeability)'}`);
  else findings.push('Soil composition: no usable spectral soil-composition retrieval at this site — permeability is NOT inferred from this method (see the Soil Analysis section for the governing soil classification)');
  findings.push(`Lineament density: ${lineamentDensity} (spectral contrast ${(spectralContrast * 100).toFixed(0)}%)`);
  findings.push(`Drainage pattern density: ${drainageDensity}`);
  if (hasNdvi) findings.push(`Dry-season NDVI ${ndviMin.toFixed(2)} — ${ndviMin > 0.3 ? 'phreatophyte vegetation detected (GW access likely)' : ndviMin > 0.15 ? 'moderate vegetation persistence' : 'sparse dry-season cover'}`);

  return {
    // No Landsat or Sentinel imagery is fetched: a soil and MODIS proxy, and it
    // says so (audit 2026-10-31: printed "Landsat-8/9, AVAILABLE, 78%").
    method: '1. Vegetation and soil proxy (no optical imagery fetched)',
    platform: hasNdvi ? 'MODIS MOD13Q1 + ISRIC SoilGrids' : 'ISRIC SoilGrids',
    resolution: '250m',
    status: 'modeled',
    confidence: hasNdvi ? 0.5 : 0.35,
    groundwaterScore: Math.min(100, Math.max(0, score)),
    keyFindings: findings,
    dataSource: `ISRIC SoilGrids v2.0 (250m)${hasNdvi ? ', ORNL DAAC MOD13Q1 (250 m, 16-day)' : ''}; proxy only`,
    metrics: {
      clayPercent: clay, sandPercent: sand, lineamentDensity,
      drainageDensity, drySeasonNDVI: ndviMin,
      spectralContrast: Number(spectralContrast.toFixed(3)),
    },
    implication: score > 65
      ? 'Multispectral analysis indicates favorable lithology and lineament patterns for groundwater occurrence'
      : score > 45
        ? 'Mixed spectral signatures — moderate groundwater potential, fracture zones may enhance yield'
        : 'Unfavorable surface indicators — deep aquifer targeting or fracture-specific drilling recommended',
  };
}

function analyzeSAR(
  lat: number, lon: number,
  insarData: any,
): SatelliteMethodResult {
  const hasInsar = !!insarData;
  const velocity = insarData?.velocityMmYr ?? 0;
  const defClass = insarData?.deformationClass ?? 'Unknown';
  const subsRisk = insarData?.subsidenceRisk ?? 'Unknown';
  const sceneCount = insarData?.sceneCount ?? 0;

  // GW score: moderate subsidence can indicate productive aquifer (drawdown-responsive)
  // but excessive subsidence = over-extraction risk
  let score: number;
  if (Math.abs(velocity) < 2) score = 60; // Stable — neutral
  else if (velocity < -5) score = 40; // Significant subsidence — over-extraction
  else if (velocity < -2) score = 70; // Moderate subsidence — active aquifer
  else if (velocity > 2) score = 55; // Uplift — possible recharge
  else score = 60;

  const findings: string[] = [];
  // A subsidence/stability conclusion requires REAL processed InSAR scenes. When
  // the value is a proxy or scene coverage is effectively zero, do not assert
  // "ground stable / no aquifer compaction" — say no conclusion is available
  // (re-audit #5). isRealInsar is proxy-aware.
  const isRealInsar = hasInsar && sceneCount > 0 && !/proxy|fallback/i.test(String(insarData?.dataSource ?? ''));
  if (isRealInsar) {
    findings.push(`LOS velocity: ${velocity.toFixed(1)} mm/yr — ${defClass}`);
    findings.push(`Subsidence risk: ${subsRisk}`);
    findings.push(`Sentinel-1 scene count: ${sceneCount}`);
    findings.push(insarData.groundwaterImplication || 'InSAR deformation measured');
  } else if (hasInsar) {
    findings.push('No site-specific InSAR conclusion available — value is a proxy / Sentinel-1 scene coverage is insufficient for a measured deformation result.');
    findings.push('Aquifer-compaction / stability CANNOT be inferred from this desktop proxy; a processed Sentinel-1 stack is required.');
  } else {
    findings.push('InSAR data not available for this location — Sentinel-1 coverage may be limited');
  }

  return {
    method: '2. SAR / InSAR (Interferometric SAR)',
    platform: 'Sentinel-1, COMET LiCSAR, ESA EGMS',
    resolution: '20-100m',
    // A proxy is not an InSAR result: status, confidence and score follow REAL
    // processed scenes only (2026-10-20 audit: a proxy printed "AVAILABLE 70/100").
    status: isRealInsar ? (sceneCount > 20 ? 'available' : 'partial') : 'unavailable',
    confidence: isRealInsar ? insarData.confidence ?? 0.65 : 0.2,
    groundwaterScore: isRealInsar ? Math.min(100, Math.max(0, score)) : 50,
    keyFindings: findings,
    dataSource: hasInsar ? insarData.dataSource || 'Sentinel-1 InSAR' : 'N/A',
    metrics: {
      velocityMmYr: velocity,
      deformationClass: defClass,
      subsidenceRisk: subsRisk,
      sceneCount,
      temporalSpan: insarData?.temporalSpan ?? 'N/A',
    },
    // AUDIT FIX (2026-07-16): the proxy's canned groundwaterImplication ("Ground
    // is stable. No signs of aquifer compaction...") was printed right after the
    // honest "no site-specific InSAR conclusion" bullets — a direct
    // self-contradiction. A stability implication may only come from REAL
    // processed scenes (isRealInsar).
    implication: isRealInsar ? (insarData.groundwaterImplication || 'SAR data available for deformation monitoring')
      : hasInsar
        ? 'No stability/compaction implication can be drawn from the desktop proxy — a processed Sentinel-1 interferogram stack is required.'
        : 'InSAR analysis unavailable — field-based subsidence monitoring recommended',
  };
}

/** A finite number, or null (no default stands in for a missing measurement). */
const finiteOrNull = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

/**
 * Exported for tests (2026-11-25). Root cause of "trend.toFixed is not a function": when the shipped
 * GRACE file is not available, the trend fell back to gldasData.graceAnomaly.trend, which is the trend
 * DIRECTION string ('gaining' | 'stable' | 'losing' | ...), not the rate (changeRate, cm/yr). The
 * string reached .toFixed and threw, and the whole 10-method engine was skipped. Now only finite
 * numbers are used; a missing value is reported as "not available" with the reason.
 */
export function analyzeGRACE(
  lat: number, lon: number,
  graceData: any, gldasData: any,
): SatelliteMethodResult {
  const hasGrace = !!graceData;
  const hasGldas = !!gldasData?.graceAnomaly;
  const twsRaw = finiteOrNull(graceData?.twsAnomaly_cm) ?? finiteOrNull(gldasData?.graceAnomaly?.twsAnomaly);
  const trendRaw = finiteOrNull(graceData?.trend_cm_per_year) ?? finiteOrNull(gldasData?.graceAnomaly?.changeRate);
  const direction = typeof gldasData?.graceAnomaly?.trend === 'string' ? gldasData.graceAnomaly.trend : null;
  const twsAnomaly = twsRaw ?? 0;
  const trend = trendRaw ?? 0;
  const status = graceData?.status ?? graceData?.aquiferStress ?? gldasData?.graceAnomaly?.basinStatus ?? 'Unknown';

  // Positive TWS anomaly = more water than baseline = good
  // Positive trend = storage increasing = very good
  let score: number;
  if (twsRaw == null) score = 50; // not measured: neutral, and the confidence below is reduced
  else if (twsAnomaly > 5 && trend > 0) score = 85;
  else if (twsAnomaly > 0) score = 70;
  else if (twsAnomaly > -5) score = 55;
  else if (twsAnomaly > -15) score = 40;
  else score = 25;

  // Trend adjustment (only with a measured rate)
  if (trendRaw != null && trend > 0.5) score = Math.min(95, score + 10);
  else if (trendRaw != null && trend < -0.5) score = Math.max(10, score - 15);

  const findings: string[] = [];
  if (hasGrace || hasGldas) {
    findings.push(twsRaw != null ? `TWS anomaly: ${twsAnomaly > 0 ? '+' : ''}${twsAnomaly.toFixed(1)} cm equivalent water thickness` : 'TWS anomaly: not available (no numeric storage anomaly from GRACE or the soil-moisture indicator)');
    findings.push(trendRaw != null
      ? `Storage trend: ${trend > 0 ? '+' : ''}${trend.toFixed(2)} cm/year — ${trend > 0 ? 'increasing (positive recharge)' : trend > -0.5 ? 'relatively stable' : 'declining (depletion concern)'}`
      : `Storage trend: not available (no numeric rate from GRACE or the soil-moisture indicator${direction ? `; the indicator reports the direction as "${direction}"` : ''})`);
    findings.push(`Basin status: ${status}`);
    if (graceData?.seasonalAmplitude_cm) findings.push(`Seasonal amplitude: ${graceData.seasonalAmplitude_cm.toFixed(1)} cm (indicates ${graceData.seasonalAmplitude_cm > 10 ? 'strong' : 'moderate'} seasonal recharge cycle)`);
    // AUDIT FIX (2026-07-16): reconcile the ~300 km GRACE footprint with local
    // recharge — a "losing basin" flag beside a high-rainfall site with dense
    // functional springs read as an unexplained contradiction.
    findings.push('SCALE NOTE: GRACE senses a ~300 km regional footprint — a BASIN-average storage signal, not a site measurement. The basin trend can decline while local recharge stays strong (or vice versa); site recharge in this report is assessed by the water-balance/recharge model and local water-point evidence.');
  } else {
    findings.push('GRACE/GRACE-FO data not retrieved — regional-scale assessment unavailable');
  }

  return {
    method: '3. GRACE / GRACE-FO Gravity',
    platform: 'GRACE / GRACE-FO (G3P groundwater, GFZ GravIS total storage)',
    resolution: '~300 km (regional screening)',
    status: twsRaw == null ? 'unavailable' : hasGrace ? 'available' : hasGldas ? 'partial' : 'unavailable',
    confidence: twsRaw == null ? 0 : hasGrace ? (trendRaw == null ? 0.5 : 0.72) : hasGldas ? (trendRaw == null ? 0.35 : 0.55) : 0.2,
    groundwaterScore: score,
    keyFindings: findings,
    dataSource: hasGrace ? graceData.dataSource || 'GRACE / GRACE-FO (G3P, GFZ GravIS)' : hasGldas ? 'Soil-moisture indicator (not GRACE data)' : 'N/A',
    metrics: {
      twsAnomaly_cm: twsRaw ?? 'not available',
      trendCmPerYear: trendRaw ?? 'not available',
      seasonalAmplitude_cm: graceData?.seasonalAmplitude_cm ?? 'N/A',
      basinStatus: status,
    },
    implication: twsRaw == null
      ? 'Not available: no regional water-storage data for this run.'
      : score > 70
      ? 'GRACE indicates positive/stable water storage — regional aquifer is in good condition for drilling'
      : score > 45
        ? 'Moderate storage levels — drilling viable but sustainable yield must be assessed carefully'
        : 'Declining water storage — aquifer under stress, yield sustainability is a concern',
  };
}

function analyzeThermalIR(
  lat: number, lon: number,
  lstData: any, gldasData: any,
): SatelliteMethodResult {
  const hasLST = !!lstData;
  const lstAnomaly = lstData?.anomaly_C ?? 0;
  const lstAmplitude = lstData?.lstAmplitude_C ?? 0;
  const lstDay = lstData?.lstDay_C ?? 30;
  const lstNight = lstData?.lstNight_C ?? 15;

  // Negative LST anomaly (surface cooler than air) = potential GW discharge
  // Low diurnal amplitude = moisture moderation
  let score: number;
  if (lstAnomaly < -2) score = 80; // Significantly cooler → GW discharge
  else if (lstAnomaly < 0) score = 65; // Slightly cooler
  else if (lstAnomaly < 2) score = 50; // Neutral
  else score = 35; // Warmer → dry, no GW discharge

  // Low thermal amplitude suggests moisture-buffered soil
  if (lstAmplitude < 10) score = Math.min(95, score + 10);
  else if (lstAmplitude > 25) score = Math.max(10, score - 10);

  const findings: string[] = [];
  if (hasLST) {
    findings.push(`Land Surface Temperature: Day ${lstDay.toFixed(1)}°C, Night ${lstNight.toFixed(1)}°C`);
    findings.push(`LST anomaly vs air temperature: ${lstAnomaly > 0 ? '+' : ''}${lstAnomaly.toFixed(1)}°C — ${lstAnomaly < -1 ? 'cooler than expected (potential GW discharge zone)' : lstAnomaly < 1 ? 'normal range' : 'warmer than expected (dry conditions)'}`);
    findings.push(`Diurnal amplitude: ${lstAmplitude.toFixed(1)}°C — ${lstAmplitude < 12 ? 'low (moisture-buffered)' : lstAmplitude < 20 ? 'moderate' : 'high (dry/rocky)'}`);
  } else {
    // Use GLDAS ET as thermal proxy
    const et = gldasData?.waterBudget?.evapotranspiration;
    if (et) {
      findings.push(`ET-based thermal proxy: ${et.toFixed(0)} mm/yr evapotranspiration (annual)`);
      findings.push(et > 60 ? 'High ET suggests moisture availability (possible shallow GW)' : 'Low ET — limited surface moisture');
      score = et > 80 ? 65 : et > 40 ? 50 : 35;
    } else {
      findings.push('Thermal infrared data not available for this location');
    }
  }

  return {
    method: '4. Thermal Infrared Remote Sensing',
    platform: 'MODIS, Landsat TIRS, ASTER TIR',
    resolution: '90-1000m',
    status: hasLST ? 'available' : gldasData?.waterBudget ? 'partial' : 'modeled',
    confidence: hasLST ? 0.68 : 0.4,
    groundwaterScore: score,
    keyFindings: findings,
    dataSource: hasLST ? lstData.source : 'NASA POWER thermal proxy / GLDAS ET',
    metrics: {
      lstDayC: lstDay, lstNightC: lstNight,
      lstAmplitudeC: lstAmplitude,
      lstAnomalyC: lstAnomaly,
    },
    implication: score > 65
      ? 'Thermal anomaly detected — cooler surface temperatures suggest groundwater discharge or shallow water table'
      : score > 45
        ? 'No significant thermal anomaly — standard subsurface conditions expected'
        : 'Elevated surface temperatures — deep aquifer targeting recommended',
  };
}

function analyzeHyperspectral(
  lat: number, lon: number,
  soilData: any, rockData: any, globalSoilData: any,
): SatelliteMethodResult {
  const rng = mulberry32(Math.round(lat * 10000 + lon * 10000));
  const hasSoil = !!soilData;
  const hasRock = !!rockData;

  // Use SoilGrids mineralogy + rock classification as hyperspectral proxy
  // SoilGrids' mapped units to per cent, pH and g/kg.
  const clay = soilData?.clay != null ? soilData.clay / 10 : 30;
  const ph = soilData?.phH2O != null ? soilData.phH2O / 10 : 6.5;
  const oc = soilData?.organicCarbon != null ? soilData.organicCarbon / 10 : 15;
  const rockType = rockData?.primaryRockType ?? rockData?.rockType ?? 'Unknown';
  const wrbClass = globalSoilData?.wrbClass ?? 'Unknown';

  // Clay minerals (kaolinite, montmorillonite) mapped via SWIR bands
  const clayMineral = clay > 50 ? 'Montmorillonite/Smectite-rich' : clay > 30 ? 'Kaolinite-bearing' : 'Quartz/Feldspar dominant';

  // Iron oxide content proxy from soil color / pH
  const ironOxide = ph < 5.5 ? 'High (lateritic)' : ph < 6.5 ? 'Moderate' : 'Low';

  // Aquifer-hosting rock identification
  const isAquiferRock = ['sandstone', 'limestone', 'alluvium', 'basalt', 'fractured granite', 'weathered gneiss'].some(r =>
    rockType.toLowerCase().includes(r) || (wrbClass || '').toLowerCase().includes(r)
  );

  const score = Math.min(100, Math.max(0, Math.round(
    (isAquiferRock ? 75 : 45) * 0.4 +
    (clay < 35 ? 70 : clay < 50 ? 50 : 30) * 0.3 +
    (ph > 5.5 && ph < 8 ? 65 : 40) * 0.15 +
    50 * 0.15 // default mineral factor (no hyperspectral data available)
  )));

  return {
    method: '5. Hyperspectral Proxy (Mineral/Soil Analysis)',
    platform: 'Proxy from SoilGrids + Rock Classification (no hyperspectral satellite data queried)',
    resolution: '250m (SoilGrids proxy)',
    status: hasSoil || hasRock ? 'partial' : 'modeled',
    confidence: hasSoil && hasRock ? 0.55 : 0.35,
    groundwaterScore: Math.min(100, Math.max(0, score)),
    keyFindings: [
      `Dominant clay mineral: ${clayMineral}`,
      `Iron oxide content: ${ironOxide}`,
      `Lithological classification: ${rockType}`,
      `WRB soil class: ${wrbClass}`,
      isAquiferRock ? 'Identified aquifer-hosting rock type — favorable for groundwater storage' : 'Rock type has limited primary porosity — fracture-dependent aquifer',
    ],
    dataSource: 'ISRIC SoilGrids v2.0 + Rock classifier (hyperspectral proxy)',
    metrics: {
      clayPercent: clay, pHwater: ph, organicCarbonGkg: oc,
      clayMineral, ironOxide, rockType, wrbClass: wrbClass || 'Unknown',
    },
    implication: score > 60
      ? 'Mineral and lithological signatures suggest aquifer-hosting formations present'
      : 'Surface mineralogy indicates low-permeability materials — deeper targets or fracture zones needed',
  };
}

function analyzeDEM(
  lat: number, lon: number,
  demData: any, lineamentData: any,
): SatelliteMethodResult {
  const hasDEM = !!demData;
  const hasLineament = !!lineamentData;
  // No DEM → elevation is reported as not computed, never 0 m (2026-12-03).
  const elevation: number | null = demData?.elevation_m ?? null;
  const slope = demData?.slope_degrees ?? 5;
  const twi = demData?.twi ?? 8;
  const twiClass = demData?.twiClass ?? 'Moderate';
  const aspect = demData?.aspect_degrees ?? 0;
  const drainageDensity = demData?.drainageDensity ?? 0;
  const relPos = demData?.relativePosition ?? 'Mid-slope';
  const lineamentDensity = lineamentData?.lineamentDensity ?? 0;
  const fractureProximity = lineamentData?.fractureZoneProximity_m ?? 500;
  const yieldMult = lineamentData?.yieldMultiplier ?? 1.0;

  // DEM-based score
  // Low slope + high TWI + valley position + high lineament density = ideal
  let score = 50;
  if (slope < 5) score += 15; else if (slope < 15) score += 5; else score -= 10;
  if (twi > 10) score += 15; else if (twi > 6) score += 5; else score -= 5;
  if (relPos === 'Valley floor' || relPos === 'Low position') score += 10;
  if (lineamentDensity > 2) score += 10; else if (lineamentDensity > 1) score += 5;
  if (fractureProximity < 200) score += 10; else if (fractureProximity < 500) score += 5;
  score = Math.max(10, Math.min(95, score));

  const findings: string[] = [];
  if (hasDEM) {
    findings.push(`Elevation: ${elevation != null ? `${elevation.toFixed(0)}m AMSL` : 'not computed'}, Slope: ${slope.toFixed(1)}° — ${slope < 5 ? 'flat terrain (favorable)' : slope < 15 ? 'moderate slope' : 'steep terrain (less favorable)'}`);
    findings.push(`Topographic Wetness Index: ${twi.toFixed(1)} (${twiClass}) — ${twi > 10 ? 'high moisture accumulation zone' : twi > 6 ? 'moderate' : 'well-drained (low accumulation)'}`);
    findings.push(`Geomorphic position: ${relPos}, Aspect: ${aspect.toFixed(0)}°`);
  }
  if (hasLineament) {
    findings.push(`Lineament density: ${lineamentDensity.toFixed(1)} per km² — ${lineamentDensity > 2 ? 'highly fractured zone' : lineamentDensity > 1 ? 'moderately fractured' : 'low fracture density'}`);
    findings.push(`Nearest fracture zone: ${fractureProximity.toFixed(0)}m — yield multiplier: ${yieldMult.toFixed(1)}x`);
    if (lineamentData.dominantDirection_deg != null) findings.push(`Dominant fracture direction: ${lineamentData.dominantDirection_deg.toFixed(0)}°`);
  }

  return {
    method: '6. Digital Elevation Models (SRTM / ASTER GDEM)',
    platform: 'Copernicus DEM GLO-30 (30m)',
    resolution: '30m',
    status: hasDEM ? 'available' : 'modeled',
    confidence: hasDEM ? 0.75 : 0.4,
    groundwaterScore: score,
    keyFindings: findings,
    dataSource: demData?.methodology ?? 'Copernicus DEM GLO-30 (30m)',
    metrics: {
      elevationM: elevation ?? 'not computed', slopeDeg: slope, twi,
      twiClass, aspectDeg: aspect, drainageDensity,
      relativePosition: relPos, lineamentDensity,
      fractureProximityM: fractureProximity, yieldMultiplier: yieldMult,
    },
    implication: score > 65
      ? 'Topographic analysis indicates favorable groundwater accumulation zone — valley/low-slope position with good drainage convergence'
      : score > 45
        ? 'Moderate topographic setting — groundwater may be present at depth in fracture systems'
        : 'Unfavorable topographic position — hilltop/ridge location with rapid drainage',
  };
}

function analyzeNDVI(
  lat: number, lon: number,
  ndviData: any, vegProxy: any, satVeg: any,
): SatelliteMethodResult {
  const hasModis = !!ndviData;
  const hasProxy = !!vegProxy;
  const hasSatVeg = !!satVeg;

  const ndviMean = ndviData?.ndviMean ?? vegProxy?.ndviMean ?? satVeg?.ndviEstimate ?? 0.3;
  const ndviMax = ndviData?.ndviMax ?? ndviMean + 0.15;
  const ndviMin = ndviData?.ndviMin ?? vegProxy?.ndviMin ?? ndviMean - 0.1;
  const seasonal = ndviData?.seasonalAmplitude ?? vegProxy?.ndviSeasonalRange ?? (ndviMax - ndviMin);
  const trend = ndviData?.trend ?? 0;
  const gwDep = vegProxy?.groundwaterDependence ?? 'Unknown';
  const shallowWT = vegProxy?.shallowWaterTableLikelihood ?? 0;

  // Phreatophyte detection: high dry-season NDVI = GW-dependent vegetation
  const phreatophyteScore = ndviMin > 0.35 ? 90 : ndviMin > 0.25 ? 70 : ndviMin > 0.15 ? 50 : 30;

  // Seasonal amplitude: very low = perennial moisture (GW), very high = rain-dependent
  const seasonalScore = seasonal < 0.1 ? 80 : seasonal < 0.2 ? 60 : seasonal < 0.3 ? 45 : 30;

  // shallowWT is already 0-100 scale (from advancedHydroEngine), so do NOT multiply by 100
  const score = Math.min(100, Math.max(0, Math.round(phreatophyteScore * 0.5 + seasonalScore * 0.3 + Math.min(100, shallowWT) * 0.2)));

  const findings: string[] = [];
  findings.push(`Mean NDVI: ${ndviMean.toFixed(3)} — ${ndviMean > 0.6 ? 'dense vegetation' : ndviMean > 0.3 ? 'moderate cover' : 'sparse/bare'}`);
  findings.push(`Dry-season NDVI: ${ndviMin.toFixed(3)} — ${ndviMin > 0.3 ? 'PHREATOPHYTE INDICATOR: vegetation maintains greenness without rain → likely GW access' : ndviMin > 0.15 ? 'some dry-season persistence' : 'vegetation dormant in dry season'}`);
  findings.push(`Seasonal amplitude: ${seasonal.toFixed(3)} — ${seasonal < 0.1 ? 'very low (perennial moisture access)' : seasonal < 0.2 ? 'moderate seasonality' : 'strongly rain-dependent'}`);
  if (trend !== 0) findings.push(`NDVI trend: ${trend > 0 ? '+' : ''}${(trend * 1000).toFixed(2)}/year — ${trend > 0 ? 'greening (improving conditions)' : 'browning (degradation concern)'}`);
  if (gwDep !== 'Unknown') findings.push(`GW dependence classification: ${gwDep}`);

  return {
    method: '7. NDVI & Vegetation Indices',
    platform: 'MODIS (MOD13Q1, 250 m 16-day), Sentinel-2 NDVI',
    resolution: '250 m (MOD13Q1, 16-day composite)',
    status: hasModis ? 'available' : hasProxy || hasSatVeg ? 'partial' : 'modeled',
    confidence: hasModis ? 0.8 : hasProxy ? 0.65 : 0.4,
    groundwaterScore: score,
    keyFindings: findings,
    dataSource: ndviData?.source ?? vegProxy?.methodology ?? 'Vegetation index proxy',
    metrics: {
      ndviMean, ndviMax, ndviMin,
      seasonalAmplitude: seasonal,
      trendPerYear: trend,
      phreatophyteScore,
      gwDependence: gwDep,
      shallowWaterTableLikelihood: shallowWT,
    },
    implication: score > 70
      ? 'Strong vegetation-groundwater linkage detected — phreatophyte species indicate shallow water table and active recharge'
      : score > 45
        ? 'Moderate vegetation indicators — some GW-dependent species possible, seasonal water table fluctuation likely'
        : 'Weak vegetation-GW signal — deep water table or limited GW availability',
  };
}

function analyzeSMAP(
  lat: number, lon: number,
  smapData: any, gldasData: any,
): SatelliteMethodResult {
  const hasSMAP = !!smapData;
  const hasGLDAS = !!gldasData?.soilMoisture;

  const surfaceMoisture = smapData?.surfaceMoisture_mm
    ?? (gldasData?.soilMoisture?.layer_0_7cm ?? 20);
  const rootMoisture = smapData?.rootZoneMoisture_mm
    ?? (gldasData?.soilMoisture?.totalColumn ?? 50);
  const classification = smapData?.classification
    ?? gldasData?.soilMoisture?.classification ?? 'Unknown';
  const seasonalRange = smapData?.seasonalRange_mm ?? 20;

  // High persistent moisture = good recharge
  let score: number;
  if (rootMoisture > 70) score = 82;
  else if (rootMoisture > 50) score = 68;
  else if (rootMoisture > 30) score = 52;
  else if (rootMoisture > 15) score = 38;
  else score = 25;

  // Seasonal range bonus: large range means seasonal recharge pulse
  if (seasonalRange > 30) score = Math.min(95, score + 8);

  const findings: string[] = [];
  findings.push(`Surface soil moisture: ${surfaceMoisture.toFixed(1)} mm — ${surfaceMoisture > 60 ? 'wet' : surfaceMoisture > 30 ? 'moderate' : 'dry'}`);
  findings.push(`Root-zone moisture: ${rootMoisture.toFixed(1)} mm — ${rootMoisture > 60 ? 'high (active recharge likely)' : rootMoisture > 30 ? 'moderate' : 'low (limited recharge)'}`);
  findings.push(`Moisture classification: ${classification}`);
  findings.push(`Seasonal moisture range: ${seasonalRange.toFixed(1)} mm — ${seasonalRange > 30 ? 'strong seasonal recharge pulse' : 'limited seasonal variation'}`);

  if (smapData?.rechargeImplication) findings.push(smapData.rechargeImplication);
  else if (gldasData?.soilMoisture?.drillingImplication) findings.push(gldasData.soilMoisture.drillingImplication);

  return {
    method: '8. SMAP / Microwave Soil Moisture',
    platform: 'NASA SMAP (proxy: MERRA-2 GWETROOT/GWETTOP)',
    resolution: '~36 km (L-band radiometer), 0.5° MERRA-2 proxy',
    status: hasSMAP ? 'available' : hasGLDAS ? 'partial' : 'modeled',
    confidence: hasSMAP ? 0.7 : hasGLDAS ? 0.6 : 0.35,
    groundwaterScore: Math.min(100, Math.max(0, score)),
    keyFindings: findings,
    dataSource: smapData?.source ?? 'GLDAS v2.1 / NASA POWER soil moisture',
    metrics: {
      surfaceMoistureMm: surfaceMoisture,
      rootZoneMoistureMm: rootMoisture,
      classification,
      seasonalRangeMm: seasonalRange,
    },
    // The implication MUST agree with the moisture classification — the old text
    // could print "High soil moisture content" beside a "very-dry" classification
    // when the score was lifted by root-zone/seasonal terms (re-audit #5).
    implication: (classification === 'very-dry' || classification === 'dry')
      ? `Surface profile is ${classification.replace('-', ' ')}; root-zone/seasonal signals carry the score. Net: limited near-surface recharge — target the weathered/fractured zone and confirm with field data.`
      : score > 65
        ? 'Moist profile — active infiltration and recharge indicated, favorable for shallow/intermediate aquifer drilling'
        : score > 45
          ? 'Moderate soil moisture — seasonal recharge occurs but may not sustain high-yield wells year-round'
          : 'Low soil moisture — limited natural recharge, deep confined aquifer targeting recommended',
  };
}

function analyzeLiDAR(
  lat: number, lon: number,
  demData: any, lineamentData: any, fractureAI: any,
): SatelliteMethodResult {
  const hasDEM = !!demData;
  const hasFracture = !!fractureAI;

  // LiDAR proxy from SRTM DEM + fracture analysis
  const elevation: number | null = demData?.elevation_m ?? null; // never 0 m (2026-12-03)
  const slope = demData?.slope_degrees ?? 5;
  const lineamentDensity = lineamentData?.lineamentDensity ?? fractureAI?.fractureDensity ?? 0;
  const fractureZones = fractureAI?.fractureZones ?? [];
  const enhancementFactor = fractureAI?.enhancementFactor ?? lineamentData?.yieldMultiplier ?? 1.0;

  const score = Math.round(
    (slope < 5 ? 70 : slope < 10 ? 55 : 40) * 0.3 +
    (lineamentDensity > 2 ? 80 : lineamentDensity > 1 ? 60 : 40) * 0.4 +
    (enhancementFactor > 1.5 ? 80 : enhancementFactor > 1.1 ? 60 : 40) * 0.3
  );

  const findings: string[] = [];
  findings.push(`DEM resolution: 30m (SRTM) — ${hasDEM ? 'available' : 'estimated'}`);
  findings.push(`Micro-topography slope: ${slope.toFixed(1)}° — ${slope < 3 ? 'very flat (depositional zone)' : slope < 10 ? 'gentle slope' : 'significant relief'}`);
  if (lineamentDensity > 0) findings.push(`Fracture/lineament density: ${lineamentDensity.toFixed(1)}/km² — ${lineamentDensity > 2 ? 'highly fractured terrain' : 'moderate fracturing'}`);
  if (enhancementFactor > 1.1) findings.push(`Fracture yield enhancement factor: ${enhancementFactor.toFixed(1)}x`);
  findings.push('Note: True satellite LiDAR (ICESat-2) provides limited ground coverage; SRTM/ASTER GDEM used as proxy for high-resolution topographic analysis');

  return {
    // Not LiDAR — SRTM/ASTER DEM. Renamed so the report stops presenting a DEM
    // terrain analysis as a LiDAR product (re-audit #5).
    method: '10. DEM-Derived Terrain Analysis (SRTM/ASTER)',
    platform: 'SRTM 30m, ASTER GDEM v3',
    resolution: '30m DEM',
    status: hasDEM && hasFracture ? 'partial' : hasDEM ? 'partial' : 'modeled',
    confidence: hasDEM && hasFracture ? 0.6 : hasDEM ? 0.45 : 0.3,
    groundwaterScore: Math.min(100, Math.max(0, score)),
    keyFindings: findings,
    dataSource: 'SRTM 30m DEM + Fracture-Lineament AI (LiDAR proxy)',
    metrics: {
      elevationM: elevation ?? 'not computed',
      slopeDeg: slope,
      lineamentDensity,
      enhancementFactor,
      fractureZoneCount: fractureZones.length,
    },
    implication: score > 60
      ? 'High-resolution topographic analysis reveals fracture networks and depositional zones favorable for drilling'
      : 'Limited topographic evidence for enhanced fracture zones — standard drilling approach recommended',
  };
}

// ═══════════════════════════════════════════════════════════════
// MULTI-SENSOR GIS WEIGHTED OVERLAY FUSION
// ═══════════════════════════════════════════════════════════════

function runMultiSensorFusion(methods: SatelliteMethodResult[]): MultiSensorFusionResult {
  // Weights based on reliability and relevance for groundwater exploration
  const methodWeights: Record<string, number> = {
    '1': 0.14,  // Multispectral
    '2': 0.10,  // SAR/InSAR
    '3': 0.12,  // GRACE
    '4': 0.08,  // Thermal IR
    '5': 0.06,  // Hyperspectral
    '6': 0.15,  // DEM
    '7': 0.14,  // NDVI
    '8': 0.10,  // SMAP
    '9': 0.00,  // Fusion itself (not weighted)
    '10': 0.11, // LiDAR
  };

  let totalWeight = 0;
  let weightedSum = 0;
  const weightedScores: MultiSensorFusionResult['weightedScores'] = [];

  for (const m of methods) {
    const methodNum = m.method.match(/^(\d+)/)?.[1] ?? '0';
    if (methodNum === '9') continue; // Skip fusion method itself

    // Adjust weight by data availability confidence
    const baseWeight = methodWeights[methodNum] ?? 0.05;
    const adjustedWeight = baseWeight * m.confidence;
    const contribution = m.groundwaterScore * adjustedWeight;

    weightedScores.push({
      method: m.method.replace(/^\d+\.\s*/, ''),
      weight: Number(adjustedWeight.toFixed(4)),
      score: m.groundwaterScore,
      weightedContribution: Number(contribution.toFixed(2)),
    });

    weightedSum += contribution;
    totalWeight += adjustedWeight;
  }

  const gpi = totalWeight > 0 ? Math.min(100, Math.max(0, Math.round(weightedSum / totalWeight))) : 50;

  // AUDIT FIX (2026-07-16 external review): the GPI is computed over NORMALISED
  // weights (weightedSum / totalWeight) but the table displayed the raw
  // confidence-adjusted weights, which summed to ~58% and made the 62/100
  // result look irreproducible. Display the true normalised weights (sum = 100%)
  // and the contributions that actually produce the GPI.
  if (totalWeight > 0) {
    for (const ws of weightedScores) {
      ws.weight = Number((ws.weight / totalWeight).toFixed(4));
      ws.weightedContribution = Number((ws.score * ws.weight).toFixed(2));
    }
  }

  const potentialClass: MultiSensorFusionResult['potentialClass'] =
    gpi >= 80 ? 'Very High' :
    gpi >= 65 ? 'High' :
    gpi >= 50 ? 'Moderate' :
    gpi >= 35 ? 'Low' : 'Very Low';

  // Identify top indicators and limiting factors
  const sorted = [...weightedScores].sort((a, b) => b.weightedContribution - a.weightedContribution);
  const topIndicators = sorted.filter(s => s.score >= 60).slice(0, 3).map(s =>
    `${s.method}: score ${s.score}/100`
  );
  const limitingFactors = sorted.filter(s => s.score < 45).map(s =>
    `${s.method}: score ${s.score}/100`
  );

  const drillingSuitability =
    gpi >= 75 ? 'HIGHLY SUITABLE — Multiple satellite indicators converge on favorable groundwater conditions. Proceed with targeted drilling.'
    : gpi >= 60 ? 'SUITABLE — Satellite analysis indicates moderate-to-good groundwater potential. ERT survey recommended to refine drill point.'
    : gpi >= 45 ? 'CONDITIONALLY SUITABLE — Mixed indicators. Ground-truth geophysical survey (ERT/VES) strongly recommended before drilling.'
    : gpi >= 30 ? 'MARGINAL — Limited satellite evidence for accessible groundwater. Full geophysical survey required.'
    : 'NOT RECOMMENDED — Satellite analysis indicates poor groundwater prospects. Alternative water sources should be explored.';

  const recommendedFollowUp: string[] = [];
  if (gpi < 75) recommendedFollowUp.push('Electrical Resistivity Tomography (ERT) survey — refine aquifer depth and geometry');
  if (methods.find(m => m.method.includes('InSAR') && m.status === 'unavailable'))
    recommendedFollowUp.push('InSAR time-series analysis — monitor for seasonal deformation patterns');
  if (gpi < 60) recommendedFollowUp.push('Vertical Electrical Sounding (VES) profile — confirm resistive layers');
  recommendedFollowUp.push('Step-drawdown pump test post-drilling — validate sustainable yield');
  if (limitingFactors.length > 0) recommendedFollowUp.push(`Address limiting factors: ${limitingFactors.map(l => l.split(':')[0]).join(', ')}`);

  return {
    groundwaterPotentialIndex: gpi,
    potentialClass,
    fusionMethod: 'GIS Weighted Overlay Analysis (Saaty AHP-derived weights, confidence-adjusted, renormalised to 100% over the 9 contributing methods; the fusion output itself is NOT counted as an independent input). Correlated inputs (DEM-family, optical/NDVI-family) share reduced weights to limit double counting.',
    weightedScores: weightedScores.sort((a, b) => b.weightedContribution - a.weightedContribution),
    topIndicators,
    limitingFactors,
    drillingSuitability,
    recommendedFollowUp,
  };
}

// ═══════════════════════════════════════════════════════════════
// PUBLIC API — Run full 10-method satellite analysis
// ═══════════════════════════════════════════════════════════════

export async function runSatelliteRemoteSensing(
  lat: number, lon: number,
  existingResult: Partial<AnalysisResult>,
): Promise<SatelliteRemoteSensingResult> {
  console.log(`[SatelliteRS] Running 10-method analysis for ${lat.toFixed(4)}, ${lon.toFixed(4)}`);

  // Fetch NEW data sources not already in the pipeline
  const [lstData, ndviData, smapData] = await Promise.all([
    fetchLandSurfaceTemperature(lat, lon),
    fetchModisNDVI(lat, lon),
    fetchSoilMoisture(lat, lon),
  ]);

  // Extract existing pipeline data
  const remoteSensing = existingResult.remoteSensing;
  const insarData = existingResult.insarDeformation;
  const graceData = existingResult.graceData;
  const gldasData = existingResult.gldasGroundwater;
  const demData = existingResult.demHydrology;
  const lineamentData = existingResult.lineamentAnalysis;
  const vegProxy = existingResult.vegetationGWProxy;
  const satVeg = existingResult.satelliteVegetation;
  const globalSoil = existingResult.globalSoilAnalysis;
  const fractureAI = existingResult.fractureAI;
  const rockData = (existingResult as any).geological;

  // Run all 10 method analyzers. 2026-11-25: each is isolated; a method that fails is reported as
  // "not available" with its reason (confidence 0, so the fusion ignores it), and the others still run.
  const safe = (name: string, fn: () => SatelliteMethodResult): SatelliteMethodResult => {
    try { return fn(); } catch (e) {
      return { method: name, platform: 'n/a', resolution: 'n/a', status: 'unavailable', confidence: 0, groundwaterScore: 50,
        keyFindings: [`Not available: this method could not be evaluated (${(e as Error)?.message || 'error'})`], dataSource: 'N/A', metrics: {}, implication: 'Not available for this run.' };
    }
  };
  const methods: SatelliteMethodResult[] = [
    safe('1. Multispectral', () => analyzeMultispectral(lat, lon, remoteSensing, ndviData, remoteSensing?.waterIndices, remoteSensing?.soilGrids)),
    safe('2. SAR / InSAR', () => analyzeSAR(lat, lon, insarData)),
    safe('3. GRACE / GRACE-FO Gravity', () => analyzeGRACE(lat, lon, graceData, gldasData)),
    safe('4. Thermal Infrared', () => analyzeThermalIR(lat, lon, lstData, gldasData)),
    safe('5. Hyperspectral', () => analyzeHyperspectral(lat, lon, remoteSensing?.soilGrids, rockData, globalSoil)),
    safe('6. DEM / Topography', () => analyzeDEM(lat, lon, demData, lineamentData)),
    safe('7. NDVI', () => analyzeNDVI(lat, lon, ndviData, vegProxy, satVeg)),
    safe('8. Soil Moisture (SMAP)', () => analyzeSMAP(lat, lon, smapData, gldasData)),
  ];

  // Method 10: LiDAR
  methods.push(safe('10. LiDAR', () => analyzeLiDAR(lat, lon, demData, lineamentData, fractureAI)));

  // Method 9: Multi-Sensor Fusion (uses results from methods 1-8 + 10)
  const fusion = runMultiSensorFusion(methods);

  // Add fusion as a method entry for display purposes
  methods.splice(8, 0, {
    method: '9. Integrated Multi-Sensor Fusion',
    platform: 'GIS Weighted Overlay (Landsat + Sentinel-1 + GRACE + MODIS + SRTM)',
    resolution: 'Multi-scale (10m–300km fused)',
    status: 'available',
    confidence: Math.round(Math.min(0.95, fusion.weightedScores.reduce((s, w) => s + w.weight, 0)) * 1000) / 1000,
    groundwaterScore: fusion.groundwaterPotentialIndex,
    keyFindings: [
      `Groundwater Potential Index (GPI): ${fusion.groundwaterPotentialIndex}/100 — ${fusion.potentialClass}`,
      `Fusion method: ${fusion.fusionMethod}`,
      `Top indicators: ${fusion.topIndicators.join('; ') || 'None above threshold'}`,
      fusion.limitingFactors.length > 0 ? `Limiting factors: ${fusion.limitingFactors.join('; ')}` : 'No significant limiting factors identified',
      `Drilling suitability: ${fusion.drillingSuitability.split('—')[0].trim()}`,
    ],
    dataSource: 'Multi-sensor weighted overlay — all 9 satellite methods',
    metrics: {
      gpi: fusion.groundwaterPotentialIndex,
      potentialClass: fusion.potentialClass,
      methodsUsed: methods.filter(m => !m.method.includes('Fusion') && m.status !== 'unavailable').length,
    },
    implication: fusion.drillingSuitability,
  });

  // Compute overall assessment
  const availableMethods = methods.filter(m => m.status !== 'unavailable').length;
  const dataCompleteness = availableMethods / 10;

  const overallAssessment =
    `${availableMethods} of 10 satellite methods provided data for this location. ` +
    `The integrated Groundwater Potential Index is ${fusion.groundwaterPotentialIndex}/100 (${fusion.potentialClass}). ` +
    fusion.drillingSuitability;

  console.log(`[SatelliteRS] Complete: GPI=${fusion.groundwaterPotentialIndex}, methods=${availableMethods}/10`);

  return {
    methods,
    fusion,
    overallAssessment,
    totalMethodsUsed: availableMethods,
    totalMethodsAvailable: 10,
    dataCompleteness,
    timestamp: new Date().toISOString(),
  };
}
