/**
 * PV module (cell) temperature by mounting type (2026-11-29).
 *
 * MODEL (one model, used everywhere a mounting is known):
 *   PVsyst constant thermal-loss model, the Faiman (2008) form with the wind
 *   term set to zero:
 *
 *     T_cell = T_amb + α × G × (1 − η) / (U_c + U_v × v),   U_v = 0
 *
 *   U_c by mounting (W/m²·K), α = 0.9 (absorptance), η = module efficiency:
 *     open rack / free-standing ......................... 29  (PVsyst "free mounted")
 *     roof-mounted with an air gap behind (air duct) .... 20  (PVsyst "semi-integrated")
 *     flush on the roof / fully insulated back .......... 15  (PVsyst "integrated")
 *
 * SOURCES
 *   - PVsyst 7 Help, "Array Thermal losses" (thermal_loss.htm): the formula,
 *     U_c 29 / 20 / 15 W/m²K for the three mountings, U_v = 0 when wind data
 *     are not reliable, α = 0.9.
 *   - pvlib-python, pvlib.temperature.pvsyst_cell (defaults u_c 29, u_v 0,
 *     module_efficiency 0.1, alpha_absorption 0.9) and its PVsyst parameter
 *     sets freestanding u_c 29 and insulated u_c 15. The 20 W/m²K value for a
 *     roof with an air gap (semi-integrated) is taken from the PVsyst help,
 *     not from pvlib (review of 1ff774d8, N1).
 *   - D. Faiman, "Assessing the outdoor operating temperature of photovoltaic
 *     modules", Progress in Photovoltaics 16(4), 2008, pp. 307–315.
 *
 * η: the datasheet efficiency Pmax / (length × width × 1000 W/m²) when the
 * module dimensions are entered, otherwise 0.1 (the pvlib default, stated):
 * a lower η is slightly hotter, so the fallback is conservative.
 *
 * The wind term is zero: the hourly weather carries no reliable wind at array
 * height, and still air is the conservative case. These are MODELLED
 * temperatures, not measurements.
 *
 * Use in the design:
 *   - string Voc and Vmp at the record low: T_module = T_min (dawn, no
 *     irradiance). Clear-sky radiative cooling can take a module slightly below
 *     air temperature; that is not modelled.
 *   - string Vmp at the record high (MPPT minimum): T_cell at T_max and 1000 W/m².
 *   - energy: T_cell each hour (or step) from that hour's air temperature and POA.
 *   - DC cable ambient (see dcCableAmbient below).
 */

export const MODULE_TEMPERATURE_VERSION = 'module-temperature 1.0.0 (2026-11-29)';

export const MOUNTINGS = ['open-rack', 'roof-gap', 'flush'] as const;
export type Mounting = typeof MOUNTINGS[number];

export const MOUNTING_INFO: Record<Mounting, { label: string; ucWm2K: number; pvsyst: string }> = {
  'open-rack': { label: 'Open rack / free-standing (ground frame or a raised frame with free air all round)', ucWm2K: 29, pvsyst: 'free-standing class' },
  'roof-gap': { label: 'Roof-mounted on rails with an air gap behind the modules', ucWm2K: 20, pvsyst: 'semi-integrated class' },
  'flush': { label: 'Flush on the roof or with an insulated back (no air flow behind)', ucWm2K: 15, pvsyst: 'insulated-back class' },
};

/** Absorptance α (PVsyst and pvlib default). */
export const ALPHA_ABSORPTION = 0.9;
/** Wind coefficient U_v: zero (no reliable wind at array height; still air is conservative). */
export const UV_WM2K_PER_MS = 0;
/** η when the module dimensions are not entered (pvlib.temperature.pvsyst_cell default). */
export const DEFAULT_MODULE_EFFICIENCY = 0.1;
/** Irradiance for the hot-voltage design condition, W/m² (STC irradiance; conservative). */
export const HOT_DESIGN_IRRADIANCE = 1000;

export const MODULE_TEMPERATURE_BASIS = 'PVsyst constant thermal-loss model (Faiman 2008 form, U_v = 0): T_cell = T_amb + α·G·(1 − η)/U_c, U_c 29 / 20 / 15 W/m²K for open rack / roof with air gap / flush or insulated back, α = 0.9 (U_c values and α from the PVsyst 7 Help "Array Thermal losses"; 29 and 15 also in pvlib.temperature.pvsyst_cell)';

/**
 * Review of 1ff774d8, S1: when the record low or high is the weather-year
 * default (one year of gridded reanalysis, which smooths extremes) and the
 * cold-Voc or hot-Vmp margin is below this many per cent, the check is a WARN,
 * not a PASS, until a station record confirms it. Our engineering margin: at
 * β_Voc about −0.3 %/°C, 3 % covers a record low about 10 °C below the
 * reanalysis minimum.
 */
export const MODELLED_TEMPERATURE_MARGIN_PCT = 3;
/** Start of the sentence that marks weather-year defaults in the temperature source (used to replace an old one). */
export const WEATHER_DEFAULT_MARK = 'Modelled default from the weather year';

/**
 * Review of f204ded1, R2: which site temperatures the source text itself says
 * are weather-year defaults. The note written by the form names each value
 * ("record low 11.1 °C", "high 31.6 °C"); a value counts only while it equals
 * the one entered. The engine ORs this with any flag the client sends, so a
 * request cannot clear it by leaving the flag out.
 */
export function modelledFromSource(source: string, recordLowC: number, maxAmbientC: number): { recordLowModelled: boolean; maxAmbientModelled: boolean } {
  const at = typeof source === 'string' ? source.indexOf(WEATHER_DEFAULT_MARK) : -1;
  if (at < 0) return { recordLowModelled: false, maxAmbientModelled: false };
  const note = source.slice(at);
  const low = /record low (-?\d+(?:\.\d+)?) °C/.exec(note);
  const high = /\bhigh (-?\d+(?:\.\d+)?) °C/.exec(note);
  return {
    recordLowModelled: !!low && Number(low[1]) === recordLowC,
    maxAmbientModelled: !!high && Number(high[1]) === maxAmbientC,
  };
}

export const isMounting = (x: unknown): x is Mounting => typeof x === 'string' && (MOUNTINGS as readonly string[]).includes(x);

/** PVsyst / Faiman cell temperature, °C. */
export function cellTemperaturePvsyst(ambientC: number, poaWm2: number, ucWm2K: number, efficiency: number, alpha = ALPHA_ABSORPTION): number {
  return ambientC + (alpha * poaWm2 * (1 - efficiency)) / ucWm2K; // wind term U_v × v is zero (UV_WM2K_PER_MS);
}

export interface ThermalModel {
  mounting: Mounting;
  /** True when the designer did not choose the mounting and it was assumed (see resolveThermal). */
  mountingAssumed: boolean;
  /** Why this mounting (entered, or the stated assumption). */
  mountingBasis: string;
  ucWm2K: number; alpha: number; efficiency: number; efficiencySource: string;
}

/** η from the datasheet (Pmax over the module area) when the dimensions are given, else the stated 0.1. */
export function moduleEfficiency(m: { pmaxW?: number; lengthMm?: number; widthMm?: number }): { efficiency: number; source: string } {
  const { pmaxW, lengthMm, widthMm } = m;
  if (typeof pmaxW === 'number' && typeof lengthMm === 'number' && typeof widthMm === 'number' && pmaxW > 0 && lengthMm > 0 && widthMm > 0) {
    const eta = pmaxW / ((lengthMm / 1000) * (widthMm / 1000) * 1000);
    if (eta > 0.05 && eta < 0.3) return { efficiency: eta, source: `datasheet: ${pmaxW} W ÷ (${lengthMm} × ${widthMm} mm × 1000 W/m²) = ${round(eta * 100, 2)} %` };
    // Review of 1ff774d8, N2: say why the datasheet value was not used.
    return { efficiency: DEFAULT_MODULE_EFFICIENCY, source: `the entered dimensions give an implausible η of ${round(eta * 100, 1)} % (${pmaxW} W ÷ (${lengthMm} × ${widthMm} mm × 1000 W/m²), expected 5–30 %): check the Pmax and dimensions; η = 0.1 used meanwhile (pvlib default; conservative)` };
  }
  return { efficiency: DEFAULT_MODULE_EFFICIENCY, source: 'module dimensions not entered: η = 0.1 assumed (pvlib default; conservative)' };
}

/**
 * The thermal model for a design. Mounting not chosen: a ground-mounted site is
 * taken as open rack; any other (roof, or not stated) as roof-mounted with an
 * air gap, the usual rail mounting; both are flagged as assumed.
 */
export function resolveThermal(o: { mounting?: Mounting | null; siteMounting?: 'roof' | 'ground'; module?: { pmaxW?: number; lengthMm?: number; widthMm?: number } }): ThermalModel {
  const eta = moduleEfficiency(o.module ?? {});
  let mounting: Mounting, assumed: boolean, basis: string;
  if (isMounting(o.mounting)) { mounting = o.mounting; assumed = false; basis = `entered: ${MOUNTING_INFO[mounting].label}`; }
  else if (o.siteMounting === 'ground') { mounting = 'open-rack'; assumed = true; basis = 'assumed from the ground-mounted site: open rack'; }
  else { mounting = 'roof-gap'; assumed = true; basis = `assumed: roof-mounted with an air gap (the usual rail mounting)${o.siteMounting === 'roof' ? '' : '; site mounting not stated'}. Choose "flush / insulated back" if the modules sit on the roof sheet or insulation`; }
  return { mounting, mountingAssumed: assumed, mountingBasis: basis, ucWm2K: MOUNTING_INFO[mounting].ucWm2K, alpha: ALPHA_ABSORPTION, efficiency: eta.efficiency, efficiencySource: eta.source };
}

export const thermalCellC = (t: ThermalModel, ambientC: number, poaWm2: number) => cellTemperaturePvsyst(ambientC, poaWm2, t.ucWm2K, t.efficiency, t.alpha);

/** One line stating the model and its values (UI, exports, check formulas). */
export function thermalText(t: ThermalModel): string {
  return `Module temperature (modelled, ${MODULE_TEMPERATURE_VERSION}): ${MOUNTING_INFO[t.mounting].label}, U_c ${t.ucWm2K} W/m²K (PVsyst ${MOUNTING_INFO[t.mounting].pvsyst} value), U_v 0, α ${t.alpha}, η ${round(t.efficiency, 4)} (${t.efficiencySource}). Mounting ${t.mountingBasis}.`;
}

export interface DesignTemperatures {
  thermal: ThermalModel;
  recordLowC: number; maxAmbientC: number;
  /** Module temperature at the record low (dawn, no irradiance) = T_min. */
  coldModuleC: number;
  /** Module temperature at T_max and HOT_DESIGN_IRRADIANCE. */
  hotModuleC: number;
}
export function designTemperatures(temps: { recordLowC: number; maxAmbientC: number }, thermal: ThermalModel): DesignTemperatures {
  return { thermal, recordLowC: temps.recordLowC, maxAmbientC: temps.maxAmbientC, coldModuleC: temps.recordLowC, hotModuleC: thermalCellC(thermal, temps.maxAmbientC, HOT_DESIGN_IRRADIANCE) };
}

// ------------------------------------------------------------------ DC cables
/**
 * Where a DC PV cable runs; the hottest part of the route governs its rating
 * (IEC 60364-5-52: the rating is set by the most onerous part of the route).
 *  - in-array: tied to the module frames / rails in the space behind the modules:
 *    cable ambient = the modelled module temperature at T_max and 1000 W/m²
 *    (conservative: the cable lies against, or just below, the backsheet).
 *  - roof-surface: on (less than 23 mm above) a sunlit roof: T_max + 33 °C, the
 *    rooftop adder of NFPA 70 (NEC) 2020/2023 310.15(B)(2). IEC 60364-5-52 gives
 *    no rooftop adder, so the NEC figure is used as the stated engineering basis.
 *  - clear-of-roof: in shade, indoors or at least 23 mm above the roof: T_max.
 */
export const DC_CABLE_ROUTES = ['in-array', 'roof-surface', 'clear-of-roof'] as const;
export type DcCableRoute = typeof DC_CABLE_ROUTES[number];
export const isDcCableRoute = (x: unknown): x is DcCableRoute => typeof x === 'string' && (DC_CABLE_ROUTES as readonly string[]).includes(x);
export const DC_CABLE_ROUTE_LABEL: Record<DcCableRoute, string> = {
  'in-array': 'behind the modules (tied to frames or rails)',
  'roof-surface': 'on a sunlit roof surface (under 23 mm above it)',
  'clear-of-roof': 'shaded, indoors or 23 mm or more above the roof',
};
/** NFPA 70 (NEC) 2020/2023 310.15(B)(2): raceways or cables in sunlight less than 23 mm (7/8 in) above a roof. */
export const ROOFTOP_ADDER_C = 33;
export const ROOFTOP_ADDER_BASIS = 'rooftop adder 33 °C for cables in sunlight under 23 mm above the roof, from NFPA 70 (NEC) 2020/2023 310.15(B)(2) (to be confirmed against the purchased code; IEC 60364-5-52 gives no rooftop adder, so this is our stated engineering basis)';

export interface DcCableAmbient { route: DcCableRoute; ambientC: number; text: string }
export function dcCableAmbient(route: DcCableRoute, maxAmbientC: number, thermal: ThermalModel): DcCableAmbient {
  if (route === 'in-array') {
    const t = thermalCellC(thermal, maxAmbientC, HOT_DESIGN_IRRADIANCE);
    return { route, ambientC: round(t, 1), text: `cable ${DC_CABLE_ROUTE_LABEL[route]}: modelled cable ambient = module temperature ${round(t, 1)} °C (${maxAmbientC} + ${thermal.alpha} × ${HOT_DESIGN_IRRADIANCE} × (1 − ${round(thermal.efficiency, 4)}) ÷ ${thermal.ucWm2K})` };
  }
  if (route === 'roof-surface') {
    const t = maxAmbientC + ROOFTOP_ADDER_C;
    return { route, ambientC: t, text: `cable ${DC_CABLE_ROUTE_LABEL[route]}: modelled cable ambient ${maxAmbientC} + ${ROOFTOP_ADDER_C} = ${t} °C (${ROOFTOP_ADDER_BASIS})` };
  }
  return { route, ambientC: maxAmbientC, text: `cable ${DC_CABLE_ROUTE_LABEL[route]}: cable ambient = site design ambient ${maxAmbientC} °C` };
}

// ------------------------------------------------------------------ weather defaults
/**
 * Default design temperatures from the fetched hourly weather year: record low
 * = the lowest hourly air temperature, record high = the highest air
 * temperature in a daylight hour (GHI > 0). One year of reanalysis (NASA POWER
 * T2M, about 50 km cells) smooths extremes: it is NOT a station record, and a
 * station record low below it raises the cold Voc. Labelled as such wherever shown.
 */
export function weatherTemperatureDefaults(w: { tempC: number[]; ghiWm2: number[]; source: string }): { recordLowC: number; maxAmbientC: number; source: string } | null {
  const t = w.tempC ?? [], g = w.ghiWm2 ?? [];
  if (!t.length || t.length !== g.length || t.some((x) => !Number.isFinite(x))) return null;
  const low = Math.min(...t);
  const day = t.filter((_, h) => g[h] > 0);
  if (!day.length) return null;
  const high = Math.max(...day);
  return {
    recordLowC: round(low, 1), maxAmbientC: round(high, 1),
    source: `Modelled default from the weather year: lowest hourly air temperature ${round(low, 1)} °C and highest daylight-hour air temperature ${round(high, 1)} °C, ${w.source}. One year of gridded reanalysis, not a station record: replace with the station's record low and high where known.`,
  };
}

function round(x: number, d: number): number { const k = 10 ** d; return Math.round(x * k) / k; }
