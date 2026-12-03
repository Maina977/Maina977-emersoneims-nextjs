/**
 * Appliance calculator engine (rewritten 2026-10-30 after an audit).
 *
 * The old engine set sun-hours to GHI/1000 for any city but Nairobi (5,188
 * panels for a Mombasa home), sized cable at 2.5 mm² whenever the current was
 * off its chart (153 A on 2.5 mm²), sized the inverter on the single largest
 * appliance and priced everything at a flat KES 250,000 per kW.
 *
 * Now it only turns the appliance list into a daily energy and a peak demand.
 * Sizing, sun-hours (NASA POWER), prices and payback come from the shared
 * calculator (lib/solar/sizing.ts through /api/solar/calculate), so this tab
 * and the main calculator always agree. Cables are sized here from IEC
 * 60364-5-52 current ratings and a voltage-drop limit.
 */
import {
  PANEL_KES_PER_W, PV_KES_PER_KWP_BANDS, BATTERY_KES_PER_KWH, INSTALLATION_FACTOR,
  tieredKes, inverterBands, pricesVerified, type SizingResult, type SystemType,
} from '@/lib/solar/sizing';
import { resolveConditions, cableBasisText, type CableConditions, type PvCableConditions } from '@/lib/solar/cableCorrections';

// ==================== TYPES ====================

export interface Location {
  latitude: number;
  longitude: number;
  country: string;
  city: string;
  altitude: number; // metres
}

export interface Appliance {
  name: string;
  wattage: number;
  dailyHours: number;
  quantity: number;
  priority: 'essential' | 'important' | 'optional';
}

export interface LoadProfile {
  totalDailyEnergy: number; // kWh/day
  /** Simultaneous peak demand, kW (largest load plus half of the rest). */
  peakLoad: number;
  averageLoad: number; // kW
  appliances: Appliance[];
}

export interface SystemRecommendation {
  systemType: SystemType;
  systemSizeKW: number;
  panelCount: number;
  panelWattage: number;
  panelType: string;
  inverterSize: number; // kW
  inverterType: string;
  batteryCapacityKWh: number; // nominal
  batteryUsableKWh: number;
  batteryType: string;
  batteryVoltage: number;
  estimatedProduction: number; // kWh/year
  paybackYears: number | null;
  sunHours: number;
  sunHoursSource: string;
}

export interface CostEstimate {
  pvArray: number;       // panels, mounting and DC cabling
  inverter: number;
  battery: number;
  installation: number;  // installation, AC cabling and protection
  total: number;
  low: number;
  high: number;
  panelsAlone: number;   // panel equipment only, for comparing quotes
  currency: 'KES';
  basis: string;
}

export interface WiringSpec {
  segment: string;
  voltage: number;
  current: number;   // design current, A
  distance: number;  // one-way, m
  cableSize: string; // mm², or '—' when beyond a single cable
  cableType: string;
  colors: string[];
  breaker: string;
  disconnect: boolean;
  notes: string;
  /** Method, ambient, Ca, Cg, Iz and In of cableSize, shown next to the size (review 328c44aa, M4). */
  sizingBasis: string;
}

export interface CalculationResult {
  location: Location;
  loadProfile: LoadProfile;
  recommendation: SystemRecommendation;
  /** Null: "Request a quotation" (no verified prices; price policy 2026-11-13). */
  costEstimate: CostEstimate | null;
  wiringSpecs: WiringSpec[];
  assumptions: string[];
  qualityWarnings: string[];
  safetyNotes: string[];
}

/** What /api/solar/calculate returns (SizingResult plus the sun-hours used). */
// cost is null unless the price basis is verified (price policy 2026-11-13).
export type SizingResponse = Omit<SizingResult, 'cost'> & { cost: SizingResult['cost'] | null; sunHours: { annual: number; source: string; note: string }; warning?: string };

// ==================== APPLIANCES ====================

/** Typical appliance draws. Fridges and freezers cycle: the hours are compressor running time. */
export const APPLIANCE_DATABASE = {
  lights: [
    { name: 'LED Light (10W)', wattage: 10, dailyHours: 4 },
    { name: 'LED Light (20W)', wattage: 20, dailyHours: 4 },
  ],
  kitchen: [
    { name: 'Electric Kettle (2000W)', wattage: 2000, dailyHours: 0.25 },
    { name: 'Refrigerator (150W, compressor ~10 h/day)', wattage: 150, dailyHours: 10 },
    { name: 'Chest Freezer (120W, compressor ~12 h/day)', wattage: 120, dailyHours: 12 },
    { name: 'Microwave (1000W)', wattage: 1000, dailyHours: 0.25 },
    { name: 'Blender (500W)', wattage: 500, dailyHours: 0.1 },
  ],
  entertainment: [
    { name: 'TV 32" (60W)', wattage: 60, dailyHours: 5 },
    { name: 'TV 55" (120W)', wattage: 120, dailyHours: 5 },
    { name: 'Laptop (65W)', wattage: 65, dailyHours: 6 },
    { name: 'Wi-Fi router (12W)', wattage: 12, dailyHours: 24 },
  ],
  climate: [
    { name: 'Air Conditioner 12,000 BTU (1100W)', wattage: 1100, dailyHours: 6 },
    { name: 'Fan (60W)', wattage: 60, dailyHours: 8 },
    { name: 'Instant shower (3000W)', wattage: 3000, dailyHours: 0.3 },
  ],
  other: [
    { name: 'Washing Machine (500W)', wattage: 500, dailyHours: 1 },
    { name: 'Iron (1200W)', wattage: 1200, dailyHours: 0.5 },
    { name: 'Water Pump (750W)', wattage: 750, dailyHours: 1.5 },
  ],
};

// ==================== CABLES ====================

/** Copper, PVC, two loaded conductors, IEC 60364-5-52 Table B.52.2 method C (A). (2026-11-27: was labelled B.52.4, the three-loaded-conductor table.) */
const AMPACITY_A: [number, number][] = [
  [1.5, 19.5], [2.5, 27], [4, 36], [6, 46], [10, 63], [16, 85], [25, 112], [35, 138],
  [50, 168], [70, 213], [95, 258], [120, 299], [150, 344], [185, 392], [240, 461],
];
const RHO_70C = 0.0225; // Ω·mm²/m, copper at 70 °C operating temperature
export const BREAKERS_A = [10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630];

export interface ConductorChoice { mm2: number; dropPct: number; izTabA: number; ca: number; cg: number; izA: number }

/**
 * Smallest conductor whose DERATED rating carries `currentA` (the protective device rating In)
 * with the drop within the limit, or null. Review 328c44aa, M4 (management 2026-11-27): the
 * tabulated method-C rating was used at 30 °C with no correction, so a 4 mm² cable (36 A at
 * 30 °C, 31.3 A at 40 °C) was put on a 32 A breaker. Now Iz = Iz,tab × Ca × Cg ≥ In, with Ca
 * (Table B.52.14) and Cg (Table B.52.17) from lib/solar/cableCorrections (lib's own tables);
 * the ambient defaults to an assumed 40 °C and the grouping to one circuit.
 */
export function sizeConductor(currentA: number, oneWayM: number, volts: number, maxDropPct: number, conditions: CableConditions = {}): ConductorChoice | null {
  const { ca, cg } = resolveConditions(conditions);
  if (ca === undefined || cg === undefined) return null;
  for (const [mm2, amp] of AMPACITY_A) {
    const iz = amp * ca * cg;
    if (iz < currentA) continue;
    const dropPct = ((2 * oneWayM * currentA * RHO_70C) / mm2 / volts) * 100;
    if (dropPct <= maxDropPct) return { mm2, dropPct: Math.round(dropPct * 100) / 100, izTabA: amp, ca, cg, izA: iz };
  }
  return null;
}
/** The basis line shown next to a size chosen by sizeConductor. */
export const conductorBasis = (choice: ConductorChoice | null, inA: number, conditions: CableConditions = {}) =>
  cableBasisText({ method: 'C (clipped direct)', cond: resolveConditions(conditions), izTabA: choice?.izTabA, izA: choice?.izA, inA: Math.round(inA * 10) / 10, mm2: choice?.mm2 });
const breakerFor = (designA: number) => BREAKERS_A.find((b) => b >= designA) ?? null;

// ==================== ENGINE ====================

/** Shown with the PV string size when no mounting or cable route was chosen (2026-11-29). */
export const PV_CABLE_AIR_ONLY_NOTE = 'Rated at the air temperature only: choose the array mounting and the PV cable route to rate it at the modelled rooftop / behind-module temperature, which is usually hotter.';

export class SolarCalculatorEngine {
  /**
   * PV string cable route and array mounting (2026-11-29). Set: the PV string cable is rated at
   * the modelled cable ambient (lib/solar/design/moduleTemperature.ts) with the 90 °C XLPE factor.
   * Not set: rated at the site air temperature, as before, and the basis says so.
   */
  pvCable?: PvCableConditions;

  /** Daily energy and a simultaneous peak (largest load plus half of the others). */
  calculateLoadProfile(appliances: Appliance[]): LoadProfile {
    const bad = appliances.find((a) => !(a.wattage > 0 && a.wattage <= 50_000) || !(a.dailyHours >= 0 && a.dailyHours <= 24) || !(Number.isInteger(a.quantity) && a.quantity >= 1 && a.quantity <= 500));
    if (bad) throw new Error(`Check "${bad.name}": watts must be 1 to 50,000, hours 0 to 24 and quantity a whole number from 1 to 500.`);
    const loads = appliances.map((a) => (a.wattage * a.quantity) / 1000);
    const totalDailyEnergy = appliances.reduce((s, a) => s + (a.wattage * a.dailyHours * a.quantity) / 1000, 0);
    const largest = Math.max(0, ...loads);
    const peakLoad = largest + 0.5 * (loads.reduce((s, x) => s + x, 0) - largest);
    return { totalDailyEnergy, peakLoad, averageLoad: totalDailyEnergy / 24, appliances };
  }

  /** Request body for /api/solar/calculate. */
  sizingRequest(location: Location, load: LoadProfile, systemType: SystemType, tariffKes?: number) {
    return {
      consumption: Math.round(load.totalDailyEnergy * 30 * 10) / 10,
      lat: location.latitude,
      lon: location.longitude,
      systemType,
      peakLoadKw: Math.round(load.peakLoad * 100) / 100,
      ...(tariffKes ? { tariff: tariffKes } : {}),
    };
  }

  /** Cost split on the calculator's own price list (before VAT). */
  costFrom(s: SizingResponse): CostEstimate | null {
    if (!s.cost || !pricesVerified()) return null;
    const pvArray = tieredKes(s.pvKwp, PV_KES_PER_KWP_BANDS);
    const inverter = tieredKes(s.inverterKw, inverterBands(s.systemType));
    const battery = s.batteryKwh * BATTERY_KES_PER_KWH;
    const equipment = pvArray + inverter + battery;
    const round = (x: number) => Math.round(x / 1000) * 1000;
    return {
      pvArray: round(pvArray), inverter: round(inverter), battery: round(battery),
      installation: round(equipment * (INSTALLATION_FACTOR - 1)),
      total: s.cost.midKes, low: s.cost.lowKes, high: s.cost.highKes,
      panelsAlone: round(s.panels * s.panelWatt * PANEL_KES_PER_W),
      currency: 'KES',
      basis: 'Typical Kenyan installed prices, mid-2026, before VAT; not a quotation.',
    };
  }

  /** Wiring for a 48 V battery system: string, battery and AC cables. */
  generateWiringSpecs(s: SizingResponse, conditionsIn: CableConditions = {}): WiringSpec[] {
    const specs: WiringSpec[] = [];
    // The PV cable conditions apply to the PV string only; battery and AC cables stay at the air temperature.
    const { pvCable: pvGiven, ...conditions } = conditionsIn;
    const pvRoute = pvGiven ?? this.pvCable;
    const pvConditions: CableConditions = pvRoute ? { ...conditions, pvCable: pvRoute } : conditions;
    // 550 W module: Isc about 14 A, Vmp about 41.6 V. Up to 9 in series keeps
    // Voc at 10 °C under a typical 500 V MPPT input.
    const perString = Math.min(9, Math.max(s.panels >= 4 ? 4 : s.panels, Math.ceil(s.panels / Math.ceil(s.panels / 9))));
    const strings = Math.ceil(s.panels / perString);
    // Breaker first, then a cable that carries it (In ≤ Iz) within the drop
    // limit (2026-10-30 re-audit: 50 A MCB on 6 mm², Iz 46 A).
    const stringA = 14 * 1.25;
    // IEC 62548 (rule to be confirmed against the purchased standard): string fuse at least 1.5 × Isc (21 A for Isc 14 A) and not
    // above the module's maximum series fuse (typically 25-30 A).
    const stringFuse = BREAKERS_A.find((b) => b >= 14 * 1.5) ?? 25;
    const pvIn = Math.max(stringA, stringFuse);
    const pvSized = sizeConductor(pvIn, 25, perString * 41.6, 1.5, pvConditions);
    // Never below 4 mm² for PV strings: state the rating of the size actually shown.
    const pvMin = AMPACITY_A.find(([mm2]) => mm2 === 4)![1];
    const pv = pvSized && pvSized.mm2 < 4 ? { ...pvSized, mm2: 4, izTabA: pvMin, izA: pvMin * pvSized.ca * pvSized.cg } : pvSized;
    specs.push({
      segment: `PV strings to inverter (${strings} × ${perString} panels)`, voltage: Math.round(perString * 41.6), current: Math.round(stringA * 10) / 10, distance: 25,
      cableSize: pv ? String(pv.mm2) : '—', cableType: 'PV1-F / H1Z2Z2-K solar cable', colors: ['Red (+)', 'Black (−)'],
      breaker: strings > 2 ? `${stringFuse} A gPV fuse per string (≥ 1.5 × Isc; check the module's maximum series fuse)` : 'DC isolator', disconnect: true,
      notes: 'UV-rated cable, MC4 connectors of one make; DC isolator at the inverter',
      sizingBasis: conductorBasis(pv, pvIn, pvConditions) + (pvRoute ? '' : ` ${PV_CABLE_AIR_ONLY_NOTE}`),
    });
    if (s.batteryKwh > 0) {
      const battA = ((s.inverterKw * 1000) / (48 * 0.9)) * 1.25;
      const battBreaker = breakerFor(battA);
      const b = battBreaker ? sizeConductor(battBreaker, 3, 48, 1, conditions) : null;
      specs.push({
        segment: 'Battery to inverter (48 V)', voltage: 48, current: Math.round(battA), distance: 3,
        cableSize: b ? String(b.mm2) : '—', cableType: 'Flexible battery cable', colors: ['Red (+)', 'Black (−)'],
        breaker: battBreaker && b ? `${battBreaker} A DC breaker or fuse` : '—', disconnect: true,
        notes: b ? `Voltage drop ${b.dropPct}% over 3 m` : 'Above a single 240 mm² cable: use parallel runs sized by an electrician, or a higher-voltage battery',
        sizingBasis: conductorBasis(b, battBreaker ?? battA, conditions),
      });
    }
    const acA = ((s.inverterKw * 1000) / 230) * 1.25;
    const acBreaker = breakerFor(acA);
    const ac = acBreaker ? sizeConductor(acBreaker, 20, 230, 3, conditions) : null;
    specs.push({
      segment: 'Inverter AC out to distribution board (single-phase 230 V)', voltage: 230, current: Math.round(acA), distance: 20,
      cableSize: ac ? String(ac.mm2) : '—', cableType: 'PVC copper', colors: ['Brown (L)', 'Blue (N)', 'Green/Yellow (PE)'],
      breaker: acBreaker && ac ? `${acBreaker} A AC MCB` : '—', disconnect: true,
      notes: s.inverterKw > 10 ? 'Above about 10 kW use a three-phase inverter and size per phase' : (ac ? `Voltage drop ${ac.dropPct}% over 20 m` : 'Beyond a single cable: engineer to size'),
      sizingBasis: conductorBasis(ac, acBreaker ?? acA, conditions),
    });
    return specs;
  }

  /** Everything the page shows, from the appliance list and the shared calculator's answer. */
  buildResult(location: Location, load: LoadProfile, s: SizingResponse, conditions: CableConditions = {}): CalculationResult {
    const wiringSpecs = this.generateWiringSpecs(s, conditions);
    const recommendation: SystemRecommendation = {
      systemType: s.systemType,
      systemSizeKW: s.pvKwp,
      panelCount: s.panels,
      panelWattage: s.panelWatt,
      panelType: `Monocrystalline ${s.panelWatt} W (tier-1 brand)`,
      inverterSize: s.inverterKw,
      inverterType: s.systemType === 'off-grid' ? 'Off-grid inverter-charger' : s.systemType === 'hybrid' ? 'Hybrid inverter' : 'Grid-tie inverter',
      batteryCapacityKWh: s.batteryKwh,
      batteryUsableKWh: s.batteryUsableKwh,
      batteryType: s.batteryKwh > 0 ? 'LiFePO4' : 'None',
      batteryVoltage: 48,
      estimatedProduction: s.annualEnergyKwh,
      paybackYears: s.paybackYears,
      sunHours: s.sunHours.annual,
      sunHoursSource: s.sunHours.note,
    };
    const assumptions = [
      `Your appliances use ${load.totalDailyEnergy.toFixed(1)} kWh a day (${Math.round(load.totalDailyEnergy * 30)} kWh a month).`,
      `Peak demand ${load.peakLoad.toFixed(2)} kW: the largest appliance plus half of the others running at once.`,
      ...s.assumptions,
    ];
    const qualityWarnings: string[] = [];
    if (wiringSpecs.some((w) => w.cableSize === '—')) qualityWarnings.push('A cable run is beyond a single cable: have a qualified electrician design it.');
    if (s.warning) qualityWarnings.push(s.warning);
    if (s.notWorthwhile) qualityWarnings.push(s.assumptions[0]);
    return {
      location, loadProfile: load, recommendation, costEstimate: this.costFrom(s), wiringSpecs, assumptions, qualityWarnings,
      safetyNotes: [
        'Installation by an EPRA-licensed solar technician (Energy (Solar Photovoltaic Systems) Regulations 2012).',
        'DC isolator between the array and the inverter; battery breaker or fuse next to the battery; AC isolator on the output.',
        'Earth the array frame and the inverter; surge protection on DC and AC sides (lightning is common in Kenya).',
        'Use UV-rated solar cable and matching MC4 connectors; label every isolator.',
      ],
    };
  }
}

export default SolarCalculatorEngine;
