/**
 * Solar Design Studio engine (/solar-design-studio), 2026-12-06.
 *
 * The independent audit of 2026-12-06 found three engineering errors in the
 * studio, all fixed here by REUSING the engines that the audit confirmed:
 *
 *  C10  cold Voc was checked at 10 °C, so Auto-Fill could push a string over
 *       the inverter's maximum DC voltage on a cold highland morning. Now the
 *       string checks are lib/solar/design/validate.ts validateStrings(), the
 *       Design Check engine, at the site record low the user enters (default
 *       0 °C, a stated conservative assumption):
 *         Voc,max = N × Voc × [1 + β_Voc × (T_min − 25)]   (IEC 62548-1 practice;
 *         module datasheet temperature coefficient).
 *  M9   the sun was about 3 h early (solar noon taken as 12 − lon/15 against the
 *       EAT clock). Now lib/solar/design/sunPosition.ts solarPosition(), the
 *       NOAA / Meeus algorithm already benchmarked against Meeus and pvlib, fed
 *       with the local clock time converted to UTC with the site's UTC offset.
 *  M10  every module of 400 W or more used one generic 550 W data set. Now the
 *       module's own datasheet values are used: a manufacturer datasheet record
 *       from data/solar/equipment/*.json, or the values the user types from
 *       their own datasheet. The MPPT input current and short-circuit current
 *       are checked (validateStrings imp-mppt / isc-mppt).
 *
 * Nothing in this file is a price, and no module or inverter value is invented:
 * a value the datasheet record does not print is either derived with the
 * derivation stated (β_Vmp, below) or must be entered.
 */
import { solarPosition } from './design/sunPosition';
import { validateStrings, type Module, type Inverter, type Check, type SiteTemps } from './design/validate';
import { resolveThermal, thermalCellC, HOT_DESIGN_IRRADIANCE, type Mounting } from './design/moduleTemperature';
import jinko from '../../data/solar/equipment/jinko-jkm590n-72hl4-v-f8-en.json';
import deye from '../../data/solar/equipment/deye-sun-8k-sg01lp1-eu-20260911.json';

const D = Math.PI / 180;

// ---------------------------------------------------------------------------
// Sun position and angle of incidence
// ---------------------------------------------------------------------------

/** Kenya keeps East Africa Time all year: UTC+3 (no daylight saving). */
export const EAT_UTC_OFFSET_H = 3;

/**
 * Sun altitude and azimuth (° ; azimuth clockwise from north) at a LOCAL clock
 * time. utcMs = midnight UTC of the date + (localHour − utcOffsetH) h, then the
 * NOAA / Meeus solar position (lib/solar/design/sunPosition.ts). Altitude is
 * the geometric altitude 90° − zenith (no refraction), floored at 0 (night).
 */
export function studioSunPosition(lat: number, lon: number, dateYmd: string, localHour: number, utcOffsetH = EAT_UTC_OFFSET_H): { altitude: number; azimuth: number; valid: boolean } {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateYmd);
  if (!m || !Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180 || !Number.isFinite(localHour) || !Number.isFinite(utcOffsetH)) {
    return { altitude: 0, azimuth: 0, valid: false };
  }
  const utcMs = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) + (localHour - utcOffsetH) * 3600000;
  const p = solarPosition(utcMs, lat, lon);
  return { altitude: Math.max(0, 90 - p.zenith), azimuth: p.azimuth, valid: true };
}

/**
 * Cosine of the angle of incidence of the beam on a tilted plane:
 *   cos θ = cos Z · cos β + sin Z · sin β · cos(A_s − γ)
 * Z sun zenith, β panel tilt, A_s sun azimuth, γ panel azimuth (both clockwise
 * from north). Duffie & Beckman, "Solar Engineering of Thermal Processes", §1.6
 * (angle of incidence on a surface); the same expression as pvlib
 * irradiance.aoi_projection. Negative (sun behind the panel) is returned as 0.
 */
export function incidenceCos(sunAltitudeDeg: number, sunAzimuthDeg: number, tiltDeg: number, panelAzimuthDeg: number): number {
  if (!(sunAltitudeDeg > 0)) return 0;
  const z = (90 - sunAltitudeDeg) * D, b = tiltDeg * D;
  const c = Math.cos(z) * Math.cos(b) + Math.sin(z) * Math.sin(b) * Math.cos((sunAzimuthDeg - panelAzimuthDeg) * D);
  return Math.max(0, Math.min(1, c));
}

// ---------------------------------------------------------------------------
// Module and inverter data
// ---------------------------------------------------------------------------

type Rec = { manufacturer: string; model: string; datasheet: { title: string; revision: string | null; date: string | null; url: string; retrieved: string }; verification: { status: string }; parameters: Record<string, { value: number | string | null }> };
const num = (r: Rec, k: string): number => { const v = r.parameters[k]?.value; if (typeof v !== 'number') throw new Error(`${r.model}: ${k} not printed`); return v; };
const ref = (r: Rec) => `${r.manufacturer} "${r.datasheet.title}", ${r.datasheet.revision ?? r.datasheet.date} (${r.datasheet.url}, retrieved ${r.datasheet.retrieved}); manufacturer specification, ${r.verification.status}`;

export interface StudioModule extends Module {
  lengthMm: number; widthMm: number;
  /** Notes shown with the module (derived or missing values). */
  notes: string[];
}

/**
 * The Jinko Tiger Neo JKM590N-72HL4-V datasheet record (the only module record
 * in data/solar/equipment). Its datasheet prints no β_Vmp and no NOCT:
 *  - β_Vmp is DERIVED from Pmp = Vmp × Imp, so γ_Pmax = β_Vmp + α_Imp, taking
 *    α_Imp ≈ α_Isc (the datasheet prints α_Isc only):
 *      β_Vmp ≈ γ_Pmax − α_Isc = −0.29 − 0.045 = −0.335 %/°C (labelled as derived);
 *  - NOCT is not used: the hot cell temperature comes from the PVsyst thermal
 *    model for the chosen mounting (moduleTemperature.ts), not from NOCT.
 * The record lists 1000 V and 1500 V versions; the conservative 1000 V version
 * is used as the module maximum system voltage until the supplied version is known.
 */
export function jinkoModule(): StudioModule {
  const r = jinko as unknown as Rec;
  const gamma = num(r, 'tempCoeffPmax'), alpha = num(r, 'tempCoeffIsc');
  const betaVmp = Math.round((gamma - alpha) * 1000) / 1000;
  return {
    model: `Jinko ${r.model} (${num(r, 'pmax')} W)`,
    pmaxW: num(r, 'pmax'), vocV: num(r, 'voc'), iscA: num(r, 'isc'), vmpV: num(r, 'vmp'), impA: num(r, 'imp'),
    betaVocPct: num(r, 'tempCoeffVoc'), betaVmpPct: betaVmp, alphaIscPct: alpha, gammaPmaxPct: gamma,
    noctC: Number.NaN, // not printed; not used (thermal model by mounting)
    maxSystemV: 1000, maxSeriesFuseA: num(r, 'maxSeriesFuseRating'),
    lengthMm: num(r, 'lengthMm'), widthMm: num(r, 'widthMm'),
    datasheet: ref(r),
    notes: [
      `β_Vmp is not printed on this datasheet: derived as γ_Pmax − α_Isc = ${gamma} − ${alpha} = ${betaVmp} %/°C (from Pmp = Vmp × Imp).`,
      'The datasheet lists 1000 V and 1500 V versions: the 1000 V limit is used until the supplied version is confirmed.',
      'Datasheet values entered by an automated extraction; not yet checked against the PDF by a second person.',
    ],
  };
}

/** The Deye SUN-8K-SG01LP1-EU datasheet record (2 MPPT, per-MPPT limits). */
export function deyeInverter(): Inverter {
  const r = deye as unknown as Rec;
  return {
    model: `Deye ${r.model}`, acKw: num(r, 'ratedAcOutputActivePower') / 1000,
    maxDcV: num(r, 'maxDcInputVoltage'), mpptMinV: num(r, 'mpptVoltageMin'), mpptMaxV: num(r, 'mpptVoltageMax'),
    mpptCount: num(r, 'numberOfMppts'), maxInputA: num(r, 'maxInputCurrentPerMppt'), maxIscA: num(r, 'maxShortCircuitCurrentPerMppt'),
    generatorCompatibility: null, datasheet: ref(r),
  };
}

/** Strings spread as evenly as possible over the MPPTs: 3 strings on 2 MPPTs = [2, 1]. */
export function spreadStrings(parallel: number, mpptCount: number): number[] {
  const p = Math.max(1, Math.floor(parallel)), m = Math.max(1, Math.floor(mpptCount));
  const used = Math.min(p, m);
  return Array.from({ length: used }, (_, i) => Math.floor(p / used) + (i < p % used ? 1 : 0));
}

export interface StudioTemps { recordLowC: number; maxAmbientC: number; mounting: Mounting }

export function studioSiteTemps(t: StudioTemps, module: Pick<Module, 'pmaxW'> & { lengthMm?: number; widthMm?: number }): SiteTemps {
  return { recordLowC: t.recordLowC, maxAmbientC: t.maxAmbientC, thermal: resolveThermal({ mounting: t.mounting, module }) };
}

/** The Design Check engine's string checks for series × parallel on this module and inverter. */
export function studioStringCheck(module: StudioModule, inverter: Inverter, series: number, parallel: number, t: StudioTemps) {
  return validateStrings(module, inverter, { modulesPerString: series, stringsPerMppt: spreadStrings(parallel, inverter.mpptCount) }, studioSiteTemps(t, module));
}

// ---------------------------------------------------------------------------
// String sizing (min / max modules per string, max strings per MPPT)
// ---------------------------------------------------------------------------

export interface StringWindow {
  valid: boolean; errors: string[];
  /** Per module: Voc at T_min, Vmp at the hot cell temperature, Vmp at T_min. */
  vocColdV: number; vmpHotV: number; vmpColdV: number; tCellHotC: number;
  /** Lower of the inverter max DC voltage and the module max system voltage. */
  voltageLimitV: number;
  maxByVoltage: number; maxByMppt: number; minByMppt: number;
  /** min..max modules in series; max < min means no series count fits. */
  minSeries: number; maxSeries: number;
  /** Strings that one MPPT can take: Imp × n ≤ max input A and 1.25 × Isc × n ≤ max Isc. */
  maxStringsPerMppt: number;
  lines: string[];
}

/**
 * String sizing window (the same formulas as validateStrings):
 *   N_max(voltage) = floor( min(V_dc,max inverter, V_sys,max module) ÷ (Voc × [1 + β_Voc (T_min − 25)]) )
 *   N_max(MPPT)    = floor( V_mppt,max ÷ (Vmp × [1 + β_Vmp (T_min − 25)]) )
 *   N_min(MPPT)    = ceil ( V_mppt,min ÷ (Vmp × [1 + β_Vmp (T_cell,hot − 25)]) )
 *   strings/MPPT   = min( floor(I_in,max ÷ Imp), floor(I_sc,max ÷ (1.25 × Isc)) )
 * T_cell,hot from the PVsyst thermal model at 1000 W/m² (moduleTemperature.ts).
 * References: IEC 62548-1 PV array design practice (rule to be confirmed against
 * the purchased standard); module and inverter datasheets.
 */
export function stringWindow(module: StudioModule | Module, inverter: Inverter, t: StudioTemps): StringWindow {
  const errors: string[] = [];
  const pos = (x: number, name: string) => { if (!(Number.isFinite(x) && x > 0)) errors.push(`${name} must be a positive number`); };
  pos(module.vocV, 'Module Voc'); pos(module.vmpV, 'Module Vmp'); pos(module.iscA, 'Module Isc'); pos(module.impA, 'Module Imp'); pos(module.maxSystemV, 'Module max system voltage');
  pos(inverter.maxDcV, 'Inverter max DC voltage'); pos(inverter.mpptMinV, 'MPPT minimum'); pos(inverter.mpptMaxV, 'MPPT maximum'); pos(inverter.maxInputA, 'MPPT max input current'); pos(inverter.maxIscA, 'MPPT max short-circuit current');
  if (!(module.betaVocPct < 0 && module.betaVocPct > -1)) errors.push('β_Voc must be negative and in %/°C (e.g. −0.25)');
  if (!(module.betaVmpPct < 0 && module.betaVmpPct > -1)) errors.push('β_Vmp must be negative and in %/°C (e.g. −0.34)');
  if (module.vmpV >= module.vocV) errors.push('Module Vmp must be below Voc');
  if (module.impA >= module.iscA) errors.push('Module Imp must be below Isc');
  if (inverter.mpptMinV >= inverter.mpptMaxV) errors.push('MPPT minimum must be below the MPPT maximum');
  if (!(t.recordLowC > -60 && t.recordLowC < 50)) errors.push('Site record low must be a real temperature (°C)');
  if (!(t.maxAmbientC > t.recordLowC && t.maxAmbientC < 60)) errors.push('Site high must be above the record low and below 60 °C');
  const empty: StringWindow = { valid: false, errors, vocColdV: NaN, vmpHotV: NaN, vmpColdV: NaN, tCellHotC: NaN, voltageLimitV: NaN, maxByVoltage: 0, maxByMppt: 0, minByMppt: 0, minSeries: 0, maxSeries: 0, maxStringsPerMppt: 0, lines: [] };
  if (errors.length) return empty;

  const thermal = resolveThermal({ mounting: t.mounting, module: module as StudioModule });
  const tCellHot = thermalCellC(thermal, t.maxAmbientC, HOT_DESIGN_IRRADIANCE);
  const vocCold = module.vocV * (1 + (module.betaVocPct / 100) * (t.recordLowC - 25));
  const vmpCold = module.vmpV * (1 + (module.betaVmpPct / 100) * (t.recordLowC - 25));
  const vmpHot = module.vmpV * (1 + (module.betaVmpPct / 100) * (tCellHot - 25));
  const vLimit = Math.min(inverter.maxDcV, module.maxSystemV);
  // A tiny epsilon so that an exact fit (e.g. 500 / 50.000) is not lost to floating point.
  const maxByVoltage = Math.floor(vLimit / vocCold + 1e-9);
  const maxByMppt = Math.floor(inverter.mpptMaxV / vmpCold + 1e-9);
  const minByMppt = Math.ceil(inverter.mpptMinV / vmpHot - 1e-9);
  const maxSeries = Math.min(maxByVoltage, maxByMppt);
  const maxStrings = Math.max(0, Math.min(Math.floor(inverter.maxInputA / module.impA + 1e-9), Math.floor(inverter.maxIscA / (1.25 * module.iscA) + 1e-9)));
  const r2 = (x: number) => Math.round(x * 100) / 100;
  const lines = [
    `Voc at the record low ${t.recordLowC} °C: ${module.vocV} × (1 + ${module.betaVocPct}/100 × (${t.recordLowC} − 25)) = ${r2(vocCold)} V per module; limit ${vLimit} V (lower of inverter ${inverter.maxDcV} V and module ${module.maxSystemV} V) → at most ${maxByVoltage} in series.`,
    `Vmp at the record low: ${module.vmpV} × (1 + ${module.betaVmpPct}/100 × (${t.recordLowC} − 25)) = ${r2(vmpCold)} V; MPPT maximum ${inverter.mpptMaxV} V → at most ${maxByMppt} in series.`,
    `Hot cell ${r2(tCellHot)} °C (PVsyst model, ${thermal.mounting}, ${t.maxAmbientC} °C air, 1000 W/m²): Vmp = ${module.vmpV} × (1 + ${module.betaVmpPct}/100 × (${r2(tCellHot)} − 25)) = ${r2(vmpHot)} V; MPPT minimum ${inverter.mpptMinV} V → at least ${minByMppt} in series.`,
    `Strings per MPPT: Imp ${module.impA} A against ${inverter.maxInputA} A, and 1.25 × Isc = ${r2(1.25 * module.iscA)} A against ${inverter.maxIscA} A → at most ${maxStrings}.`,
  ];
  return { valid: maxSeries >= minByMppt && maxStrings >= 1, errors: [], vocColdV: r2(vocCold), vmpHotV: r2(vmpHot), vmpColdV: r2(vmpCold), tCellHotC: r2(tCellHot), voltageLimitV: vLimit, maxByVoltage, maxByMppt, minByMppt, minSeries: minByMppt, maxSeries, maxStringsPerMppt: maxStrings, lines };
}

/**
 * Auto-Fill string plan for n placed modules: the series × parallel that uses
 * the most modules with NO REFUSE in the Design Check string checks (cold Voc
 * at the record low, hot and cold Vmp, MPPT currents). Ties: more in series
 * (fewer strings). null = no plan fits (say so; never the longest string).
 */
export function autoStringPlan(n: number, module: StudioModule, inverter: Inverter, t: StudioTemps): { series: number; parallel: number; used: number } | null {
  if (!(Number.isInteger(n) && n >= 1)) return null;
  const w = stringWindow(module, inverter, t);
  if (!w.valid) return null;
  let best: { series: number; parallel: number; used: number } | null = null;
  const maxP = w.maxStringsPerMppt * inverter.mpptCount;
  for (let s = w.minSeries; s <= Math.min(w.maxSeries, n); s++) {
    const p = Math.min(Math.floor(n / s), maxP);
    if (p < 1) continue;
    const check = studioStringCheck(module, inverter, s, p, t);
    if (!check.valid) continue;
    const used = s * p;
    if (!best || used > best.used || (used === best.used && s > best.series)) best = { series: s, parallel: p, used };
  }
  return best;
}

export type { Check };
