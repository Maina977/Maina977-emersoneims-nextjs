// Sustainability module — carbon footprint, carbon credits, EV charging, microgrid sizing
// All emission factors and assumptions cited inline.

// ---------------------------------------------------------------------------
// Grid emission factors (kg CO2e per kWh) — IEA & national grid operators 2024
// ---------------------------------------------------------------------------
const GRID_EMISSION_FACTORS = {
  source: 'IEA Emissions Factors 2024 + KPLC LCOE 2023; Climate Transparency Report Africa 2024',
  retrieved_at: '2024-12-01',
  unit: 'kg CO2e / kWh',
  values: {
    // Review 2026-12-06: Kenya now uses two dated, cited figures (see KE_FACTORS
    // below; same values as lib/solar/sizing.ts). KE here is the margin factor
    // used for "CO2 avoided by solar"; the source above does not apply to it.
    KE: 0.478,   // Kenya, margin method: IFI harmonized dataset v2.0 (Jul 2019), intermittent renewables
    UG: 0.118,   // Uganda — predominantly hydro
    TZ: 0.428,   // Tanzania — gas+hydro
    RW: 0.420,
    ET: 0.083,   // Ethiopia — hydro dominant
    NG: 0.439,   // Nigeria — gas
    ZA: 0.928,   // South Africa — coal heavy
    EG: 0.473,
    MA: 0.687,
    GH: 0.327,
    GLOBAL_AVG: 0.481  // IEA 2023 world average
  },
  // Kenya's two figures, each dated and cited (review 2026-12-06).
  KE_FACTORS: {
    margin: { value: 0.478, label: 'CO2 avoided by solar (margin method)', source: 'IFI Harmonized Grid Emission Factor dataset v2.0 (Jul 2019), Kenya, intermittent renewables; https://unfccc.int/sites/default/files/resource/Harmonized_Grid_Emission_factor_data_set.pdf. Default for solar because solar displaces marginal generation (CDM TOOL07). The Kenya CDM standardized baseline ASB0050-2020 (CM 0.4087 t/MWh for wind and solar) expired on 28 Dec 2023.' },
    average: { value: 0.095, label: 'Average grid intensity', source: 'Ember via Our World in Data, 2025: 95.44 g/kWh; https://ourworldindata.org/grapher/carbon-intensity-electricity' },
  },
};
// Kenya: the factor's own label and source; other countries: the table's source.
const factorNote = (country, basis) => (country === 'KE' ? `${GRID_EMISSION_FACTORS.KE_FACTORS[basis].label}: ${GRID_EMISSION_FACTORS.KE_FACTORS[basis].source}` : null);
/** Factor for a country, overridable. Kenya: 'margin' (solar avoided, default) or 'average' (footprint of use). */
function gridFactor(country, basis, override) {
  if (override != null && override !== '') {
    const v = Number(override);
    if (!(Number.isFinite(v) && v >= 0 && v <= 1.5)) throw Object.assign(new Error('gridFactorKgPerKwh must be a number from 0 to 1.5'), { statusCode: 400 });
    return { factor: v, note: 'Entered by you' };
  }
  if (country === 'KE') return { factor: GRID_EMISSION_FACTORS.KE_FACTORS[basis].value, note: factorNote('KE', basis) };
  return { factor: GRID_EMISSION_FACTORS.values[country] ?? GRID_EMISSION_FACTORS.values.GLOBAL_AVG, note: null };
}

// PV lifecycle CO2 (manufacturing + installation, amortised) — UNECE 2022, NREL LCA
const PV_LIFECYCLE_KG_PER_KWH = 0.041; // kg CO2e per kWh produced (utility-scale c-Si)
const PV_LIFECYCLE_SOURCE = 'UNECE Carbon Neutrality in the UNECE Region 2022; NREL LCA Harmonization';

// ---------------------------------------------------------------------------
// 1. Carbon footprint of an existing electricity load
// ---------------------------------------------------------------------------
// Footprint of electricity USED: Kenya defaults to the average grid intensity
// (0.095); pass factorBasis 'margin' or gridFactorKgPerKwh to change it.
// Hand check: 1,000 kWh × 0.095 = 95 kg.
function carbonFootprint({ annualKwh, country = 'KE', factorBasis = 'average', gridFactorKgPerKwh }) {
  const { factor, note } = gridFactor(country, factorBasis === 'margin' ? 'margin' : 'average', gridFactorKgPerKwh);
  const annualKg = annualKwh * factor;
  return {
    country,
    annualKwh,
    gridFactorKgPerKwh: factor,
    annualKgCO2e: round2(annualKg),
    annualTonnesCO2e: round2(annualKg / 1000),
    equivalents: emissionEquivalents(annualKg),
    factorNote: note,
    provenance: { ...GRID_EMISSION_FACTORS, factorUsed: factor }
  };
}

// ---------------------------------------------------------------------------
// 2. Solar offset — emissions avoided over project lifetime
// ---------------------------------------------------------------------------
// CO2 AVOIDED by solar: Kenya defaults to the margin factor (0.478).
// Hand check: 1,000 kWh/yr, 1 year, no degradation → 1,000 × 0.478 = 478 kg gross.
function solarOffset({ annualPvKwh, country = 'KE', projectYears = 25, panelDegradationPct = 0.5, factorBasis = 'margin', gridFactorKgPerKwh }) {
  const { factor, note } = gridFactor(country, factorBasis === 'average' ? 'average' : 'margin', gridFactorKgPerKwh);
  let totalKwh = 0;
  for (let y = 1; y <= projectYears; y++) {
    totalKwh += annualPvKwh * Math.pow(1 - panelDegradationPct / 100, y - 1);
  }
  const grossKg = totalKwh * factor;
  const lifecycleKg = totalKwh * PV_LIFECYCLE_KG_PER_KWH;
  const netKg = grossKg - lifecycleKg;
  return {
    projectYears,
    lifetimeKwh: round2(totalKwh),
    grossOffsetKg: round2(grossKg),
    pvLifecycleKg: round2(lifecycleKg),
    netOffsetKg: round2(netKg),
    netOffsetTonnes: round2(netKg / 1000),
    equivalents: emissionEquivalents(netKg),
    provenance: {
      gridFactor: { source: country === 'KE' ? note : GRID_EMISSION_FACTORS.source, value: factor, note },
      pvLifecycle: { source: PV_LIFECYCLE_SOURCE, value: PV_LIFECYCLE_KG_PER_KWH }
    }
  };
}

// Emission equivalents — US EPA Greenhouse Gas Equivalencies Calculator 2024
function emissionEquivalents(kg) {
  return {
    treesPlanted20yr: round2(kg / 21.77),    // EPA: ~21.77 kg CO2/tree-year × 20yr / 20yr ≈ 21.77/yr
    carsOffRoadYear: round2(kg / 4600),       // EPA avg passenger car 4.6 t/yr
    homesPoweredYear: round2(kg / 7240),      // EPA avg US home 7.24 t/yr from electricity
    flightsLondonNairobiOneWay: round2(kg / 1130), // ICAO calculator ~1.13 t/pax economy
    source: 'US EPA Greenhouse Gas Equivalencies Calculator 2024 + ICAO Carbon Emissions Calculator'
  };
}

// ---------------------------------------------------------------------------
// 3. Carbon credit valuation
//    Source: Verra VCS, Gold Standard, Africa Carbon Markets Initiative (ACMI) 2023
// ---------------------------------------------------------------------------
const CARBON_CREDIT_PRICES_USD = {
  source: 'Ecosystem Marketplace State of the Voluntary Carbon Markets 2024 + ACMI Africa pricing',
  retrieved_at: '2024-12-01',
  perTonneUSD: {
    voluntary_low: 4.0,
    voluntary_avg: 7.5,
    voluntary_high: 18.0,
    compliance_eu_ets: 75.0,  // EU ETS reference
    africa_acmi_target: 20.0   // ACMI 2030 target price
  }
};

function carbonCredits({ tonnesCO2, marketTier = 'voluntary_avg', exchangeRateKesPerUsd = 130 }) {
  const usdPerTonne = CARBON_CREDIT_PRICES_USD.perTonneUSD[marketTier];
  if (usdPerTonne == null) {
    return { error: `Unknown market tier. Available: ${Object.keys(CARBON_CREDIT_PRICES_USD.perTonneUSD).join(', ')}` };
  }
  const valueUSD = tonnesCO2 * usdPerTonne;
  return {
    tonnesCO2,
    marketTier,
    pricePerTonneUSD: usdPerTonne,
    valueUSD: round2(valueUSD),
    valueKES: round2(valueUSD * exchangeRateKesPerUsd),
    notes: 'Net of registration & verification fees (~20–35%). Project must be registered with VCS/GS to monetise.',
    provenance: CARBON_CREDIT_PRICES_USD
  };
}

// ---------------------------------------------------------------------------
// 4. EV charging sizing — daily kWh + extra PV needed
//    Review 2026-12-06: one source per row. EPA combined figures are measured
//    at the wall (they already include charging losses), so they are NOT
//    divided by the charging efficiency again. The motorcycle figure is the
//    manufacturer's battery capacity over range (energy into the battery), so
//    charging losses are added. Tuk-tuk, matatu and bus rows are assumptions
//    with no published source: they are labelled so, and every row can be
//    replaced by the user's own figure (efficiencyKwhPerKm).
// ---------------------------------------------------------------------------
const EPA_2024 = 'US EPA 2024 combined rating (fueleconomy.gov/feg/byfuel/EV2024.shtml), measured at the wall';
const EV_EFFICIENCY_KWH_PER_KM = {
  source: 'Per row: US EPA 2024 ratings (at the wall), manufacturer figure (Roam Air), or a labelled assumption.',
  vehicles: {
    // EPA kWh/100 mi ÷ 160.934: 25 → 0.155, 28 → 0.174, 30 → 0.186, 48 → 0.298 ≈ 0.30.
    tesla_model3_lr_rwd: { kwhPerKm: 0.155, measuredAt: 'wall', label: 'Tesla Model 3 Long Range RWD (2024)', source: EPA_2024 },
    tesla_modely_lr_rwd: { kwhPerKm: 0.174, measuredAt: 'wall', label: 'Tesla Model Y Long Range RWD (2024)', source: EPA_2024 },
    ioniq5_lr_rwd:       { kwhPerKm: 0.186, measuredAt: 'wall', label: 'Hyundai Ioniq 5 Long Range RWD (2024)', source: EPA_2024 },
    f150_lightning_4wd:  { kwhPerKm: 0.30,  measuredAt: 'wall', label: 'Ford F-150 Lightning 4WD (2024)', source: EPA_2024 },
    // 6.48 kWh ÷ 180 km = 0.036 kWh/km.
    roam_air_motorcycle: { kwhPerKm: 0.036, measuredAt: 'battery', label: 'Roam Air electric motorcycle', source: 'Manufacturer: 6.48 kWh battery, 180 km range (as reported by Electrek); energy into the battery' },
    tuktuk_ev:           { kwhPerKm: 0.070, measuredAt: 'battery', label: 'Electric tuk-tuk (assumption)', source: 'Assumption, no published source: enter your vehicle\'s figure' },
    matatu_ev:           { kwhPerKm: 0.380, measuredAt: 'battery', label: 'Electric matatu, minibus (assumption)', source: 'Assumption, no published source: enter your vehicle\'s figure' },
    bus_ev:              { kwhPerKm: 0.430, measuredAt: 'battery', label: 'Electric bus (assumption)', source: 'Assumption, no published source: enter your vehicle\'s figure' },
  }
};
// Old keys still accepted by the API (saved projects and links).
const EV_LEGACY_KEYS = { compact_ev: 'tesla_model3_lr_rwd', sedan_ev: 'tesla_model3_lr_rwd', suv_ev: 'tesla_modely_lr_rwd', pickup_ev: 'f150_lightning_4wd', twowheel_ev: 'roam_air_motorcycle', minibus_ev: 'matatu_ev' };

// Audit 2026-12-06 M16: the extra PV was kWh ÷ 4.5 with no performance ratio
// (22 % too small) and a fixed "Kenya average" 4.5 sun-hours. Now
//   extra kWp = daily kWh at the plug × solar share ÷ (peak sun hours × PR)
// with PR 0.78 (lib/solar/sizing.ts PERFORMANCE_RATIO) and the site's peak
// sun hours (default 5.82, NASA POWER long-term mean for Nairobi, the figure
// /solutions/solar-sizing uses; enter your site's).
// Hand checks (tests/regression/solar-genius-review-fixes-2026-12-06.test.ts):
//   Model 3 (EPA, at the wall) 0.155 × 50 km = 7.75 kWh at the plug (no ÷ 0.9);
//   × 0.7 = 5.425 kWh; ÷ (5.82 × 0.78 = 4.5396) = 1.195 kWp.
//   Roam Air (battery) 0.036 × 100 km = 3.6 kWh; ÷ 0.90 = 4.0 kWh at the plug.
const EV_PR = 0.78;
const EV_DEFAULT_PSH = 5.82;
function evCharging({ vehicleType = 'tesla_model3_lr_rwd', kmPerDay = 50, daysPerYear = 330, chargerKw = 7.4, chargingEfficiencyPct = 90, solarOnlyShare = 0.7, peakSunHours = EV_DEFAULT_PSH, efficiencyKwhPerKm, efficiencyAtWall = false } = {}) {
  const key = EV_LEGACY_KEYS[vehicleType] || vehicleType;
  const row = EV_EFFICIENCY_KWH_PER_KM.vehicles[key];
  if (row == null) return { error: `Unknown vehicle type. Available: ${Object.keys(EV_EFFICIENCY_KWH_PER_KM.vehicles).join(', ')}` };
  let eff = row.kwhPerKm;
  let atWall = row.measuredAt === 'wall';
  let effSource = row.source;
  if (efficiencyKwhPerKm != null && efficiencyKwhPerKm !== '') {
    eff = Number(efficiencyKwhPerKm);
    if (!(Number.isFinite(eff) && eff > 0 && eff <= 5)) return { error: 'efficiencyKwhPerKm must be above 0 and at most 5' };
    atWall = efficiencyAtWall === true || efficiencyAtWall === 'true';
    effSource = atWall ? 'Entered by you, measured at the wall' : 'Entered by you, energy into the battery';
  }
  const n = { kmPerDay: Number(kmPerDay), daysPerYear: Number(daysPerYear), chargerKw: Number(chargerKw), chargingEfficiencyPct: Number(chargingEfficiencyPct), solarOnlyShare: Number(solarOnlyShare), peakSunHours: Number(peakSunHours) };
  if (!(n.kmPerDay >= 0 && n.kmPerDay <= 2000)) return { error: 'kmPerDay must be between 0 and 2,000' };
  if (!(n.daysPerYear >= 0 && n.daysPerYear <= 366)) return { error: 'daysPerYear must be between 0 and 366' };
  if (!(n.chargerKw > 0 && n.chargerKw <= 350)) return { error: 'chargerKw must be above 0 and at most 350' };
  if (!(n.chargingEfficiencyPct > 0 && n.chargingEfficiencyPct <= 100)) return { error: 'chargingEfficiencyPct must be 1-100' };
  if (!(n.solarOnlyShare >= 0 && n.solarOnlyShare <= 1)) return { error: 'solarOnlyShare must be a fraction 0-1' };
  if (!(n.peakSunHours > 0 && n.peakSunHours <= 9)) return { error: 'peakSunHours must be above 0 and at most 9 kWh/m²/day' };
  const dailyKwhByRating = n.kmPerDay * eff;
  // Wall figures already include charging losses; battery figures do not.
  const dailyKwhAtPlug = atWall ? dailyKwhByRating : dailyKwhByRating / (n.chargingEfficiencyPct / 100);
  const dailyKwhAtBattery = atWall ? null : dailyKwhByRating;
  const annualKwh = dailyKwhAtPlug * n.daysPerYear;
  const dailyChargeHours = dailyKwhAtPlug / n.chargerKw;
  const additionalPvKwp = (dailyKwhAtPlug * n.solarOnlyShare) / (n.peakSunHours * EV_PR);
  return {
    vehicleType: key,
    vehicleLabel: row.label,
    kmPerDay: n.kmPerDay,
    efficiencyKwhPerKm: eff,
    efficiencyMeasuredAt: atWall ? 'wall' : 'battery',
    efficiencySource: effSource,
    chargingEfficiencyApplied: !atWall,
    dailyKwhAtBattery: dailyKwhAtBattery == null ? null : round2(dailyKwhAtBattery),
    dailyKwhAtPlug: round2(dailyKwhAtPlug),
    annualKwh: round2(annualKwh),
    dailyChargeHours: round2(dailyChargeHours),
    additionalSolarKwpRecommended: round2(additionalPvKwp),
    assumptions: { chargerKw: n.chargerKw, chargingEfficiencyPct: n.chargingEfficiencyPct, solarOnlyShare: n.solarOnlyShare, peakSunHours: n.peakSunHours, performanceRatio: EV_PR },
    method: 'kWh at the plug = km × kWh/km (EPA figures are at the wall; battery-side figures are divided by the charging efficiency). Extra kWp = daily kWh at the plug × solar share ÷ (peak sun hours × PR 0.78). Charging must happen while the sun is up for the solar share to hold.',
    provenance: { ...EV_EFFICIENCY_KWH_PER_KM, peakSunHours: peakSunHours === EV_DEFAULT_PSH ? 'Default 5.82 kWh/m²/day: NASA POWER long-term mean for Nairobi; enter your site\'s value' : 'Entered', performanceRatio: 'lib/solar/sizing.ts PERFORMANCE_RATIO 0.78' },
  };
}

// ---------------------------------------------------------------------------
// 5. Microgrid sizing — community / off-grid
//    Method: Loss-of-load probability target via simplified daily energy balance
//    Reference: HOMER Pro methodology; NREL "Microgrid Design Toolkit"
// ---------------------------------------------------------------------------
function microgridSizing({
  households = 50,
  avgDailyKwhPerHousehold = 4,
  productiveLoadKwh = 30,            // shops / clinics / schools
  peakKwLoad = 25,
  peakSunHours = 4.5,
  autonomyDays = 1.5,                // battery autonomy
  systemLossesPct = 18,
  batteryDoD = 0.85,                 // depth of discharge LiFePO4
  inverterSurgeFactor = 1.3,
  generatorBackupShare = 0.0         // 0 = pure solar+storage; 0.2 = 20% from genset
}) {
  const dailyEnergyKwh = households * avgDailyKwhPerHousehold + productiveLoadKwh;
  const grossDailyKwh = dailyEnergyKwh / (1 - systemLossesPct / 100);
  const pvKwp = (grossDailyKwh * (1 - generatorBackupShare)) / peakSunHours;
  const batteryUsableKwh = dailyEnergyKwh * autonomyDays;
  const batteryNominalKwh = batteryUsableKwh / batteryDoD;
  const inverterKw = peakKwLoad * inverterSurgeFactor;
  return {
    inputs: { households, avgDailyKwhPerHousehold, productiveLoadKwh, peakKwLoad, peakSunHours, autonomyDays },
    sizing: {
      dailyEnergyKwh: round2(dailyEnergyKwh),
      grossDailyKwhWithLosses: round2(grossDailyKwh),
      pvKwp: round2(pvKwp),
      batteryUsableKwh: round2(batteryUsableKwh),
      batteryNominalKwh: round2(batteryNominalKwh),
      inverterKw: round2(inverterKw),
      generatorBackupShare
    },
    notes: 'Simplified daily-balance design. For final sizing run hourly simulation (HOMER Pro / SAM) with 8760 load + GHI series.',
    provenance: { methodology: 'NREL Microgrid Design Toolkit + HOMER Pro daily-balance approach; LiFePO4 DoD per Battery University BU-808' }
  };
}

// ---------------------------------------------------------------------------
// 6. Diesel-vs-solar TCO comparison (off-grid)
// ---------------------------------------------------------------------------
// Diesel CO2 per litre, derived (audit 2026-12-06: it was cited to "DEFRA 2024
// 2.68 kg/L", which was not checked against that publication):
//   IPCC 2006 Guidelines Vol. 2 (Energy), Ch. 1: Table 1.2 net calorific value
//   of gas/diesel oil 43.0 TJ/Gg (= 43.0 MJ/kg); Table 1.4 default CO2 factor
//   74,100 kg/TJ (= 74.1 g/MJ). Density 0.84 kg/L (mid-range of the
//   0.820-0.845 kg/L EN 590 road-diesel limits).
//   74.1 g/MJ × 43.0 MJ/kg × 0.84 kg/L = 2,676.5 g/L = 2.6765 kg CO2/L.
const DIESEL_KG_CO2_PER_L = (74.1 * 43.0 * 0.84) / 1000;
const DIESEL_CO2_SOURCE = 'IPCC 2006 Guidelines, Vol. 2 Ch. 1, Tables 1.2 (NCV 43.0 TJ/Gg) and 1.4 (74,100 kg CO2/TJ), at 0.84 kg/L: 2.68 kg CO2 per litre';

// Current diesel pump price: EPRA maximum, Nairobi (market reference row A19).
function epraDieselRow() {
  try {
    const ref = require('../../../data/pricing/market-reference-2026-11.json');
    return (ref.rows || []).find((r) => r.id === 'A19') || null;
  } catch (_) { return null; }
}

// ---------------------------------------------------------------------------
// Diesel vs solar
// ---------------------------------------------------------------------------
// Audit 2026-12-06 C13: one click gave "payback 1.38 yrs, NPV KES 20.35 M"
// from prefilled sample figures, an unsourced KES 5/kWh maintenance rate, and
// a model in which PV replaced 100 % of the diesel kWh with no battery. Now
// every project figure is the user's: the kWh the generator supplies, the
// share of those kWh solar will replace (daytime only without a battery), the
// generator's own fuel use per kWh, and the quoted PV price. The diesel price
// defaults to the current EPRA Nairobi maximum pump price (row A19, sourced
// and dated). Service and PV running costs count only when entered.
//
//   displaced kWh      = annual kWh × share
//   litres saved       = displaced kWh × L/kWh
//   annual saving      = litres saved × KES/L + generator service per year × share − PV running cost
//   simple payback     = PV price ÷ annual saving      (none if saving ≤ 0)
//   NPV                = Σ_{y=1..N} saving ÷ (1+r)^y − PV price
// Hand check (tests/regression/solar-genius-fixes-2026-12-06.test.ts):
//   20,000 kWh, 60 %, 0.30 L/kWh, KES 227.76/L, PV KES 1,000,000, 15 y, 10 %:
//   12,000 kWh → 3,600 L → KES 819,936/yr; payback 1.2196 y;
//   annuity (1 − 1.1^−15)/0.1 = 7.606080; NPV = 819,936 × 7.606080 − 1,000,000 = 5,236,500.
function dieselVsSolar(args = {}) {
  const num = (k) => (args[k] == null || args[k] === '' ? NaN : Number(args[k]));
  const annualKwh = num('annualKwh');
  const pvCapexKes = num('pvCapexKes');
  const solarSharePct = num('solarSharePct');
  const dieselLitresPerKwh = num('dieselLitresPerKwh');
  const a19 = epraDieselRow();
  const priceGiven = args.dieselKesPerLitre != null && args.dieselKesPerLitre !== '';
  const dieselKesPerLitre = priceGiven ? Number(args.dieselKesPerLitre) : (a19 && a19.typicalKes);
  const service = args.dieselServiceKesPerYear == null || args.dieselServiceKesPerYear === '' ? 0 : Number(args.dieselServiceKesPerYear);
  const pvOpex = args.pvOpexKesPerYear == null || args.pvOpexKesPerYear === '' ? 0 : Number(args.pvOpexKesPerYear);
  const years = args.years == null ? 15 : Number(args.years);
  const discountRate = args.discountRate == null ? 0.10 : Number(args.discountRate);

  const missing = [];
  if (!(annualKwh > 0)) missing.push('annualKwh (kWh a year the generator supplies now)');
  if (!(pvCapexKes > 0)) missing.push('pvCapexKes (your quoted solar price)');
  if (!(solarSharePct > 0 && solarSharePct <= 100)) missing.push('solarSharePct (share of those kWh solar will replace, 1-100 %; daytime use only without a battery)');
  if (!(dieselLitresPerKwh > 0 && dieselLitresPerKwh < 2)) missing.push('dieselLitresPerKwh (your generator\'s fuel use per kWh, from its fuel log or datasheet)');
  if (!(dieselKesPerLitre > 0)) missing.push('dieselKesPerLitre');
  if (!(service >= 0) || !(pvOpex >= 0)) missing.push('service and running costs must be 0 or more');
  if (!(Number.isInteger(years) && years >= 1 && years <= 40)) missing.push('years (1-40)');
  if (!(discountRate >= 0 && discountRate < 1)) missing.push('discountRate (a fraction, e.g. 0.10)');
  if (missing.length) return { status: 'INPUTS REQUIRED', missing, message: 'Enter your own figures: this comparison has no sample values.' };

  const share = solarSharePct / 100;
  const displacedKwh = annualKwh * share;
  const litresSaved = displacedKwh * dieselLitresPerKwh;
  const fuelSavedKes = litresSaved * dieselKesPerLitre;
  const serviceSavedKes = service * share;
  const annualSavingKes = fuelSavedKes + serviceSavedKes - pvOpex;
  let pvFactor = 0;
  for (let y = 1; y <= years; y++) pvFactor += 1 / Math.pow(1 + discountRate, y);
  const npvKes = annualSavingKes * pvFactor - pvCapexKes;
  return {
    status: 'OK',
    displacedKwhPerYear: round2(displacedKwh),
    dieselStillNeededKwhPerYear: round2(annualKwh - displacedKwh),
    litresSavedPerYear: round2(litresSaved),
    fuelSavedKesPerYear: round2(fuelSavedKes),
    serviceSavedKesPerYear: round2(serviceSavedKes),
    pvRunningCostKesPerYear: round2(pvOpex),
    annualSavingKes: round2(annualSavingKes),
    paybackYearsSimple: annualSavingKes > 0 ? round2(pvCapexKes / annualSavingKes) : null,
    npvOfSolarKes: round2(npvKes),
    co2AvoidedTonnesPerYear: round2((litresSaved * DIESEL_KG_CO2_PER_L) / 1000),
    assumptions: {
      annualKwh, solarSharePct, dieselLitresPerKwh, dieselKesPerLitre, pvCapexKes,
      dieselServiceKesPerYear: service, pvOpexKesPerYear: pvOpex, years, discountRate,
      serviceScaling: 'Generator service cost assumed to fall in proportion to the kWh it no longer supplies.',
      notIncluded: [service ? null : 'Generator service cost (not entered)', pvOpex ? null : 'Solar running cost (not entered)', 'Battery and inverter replacement within the period', 'Fuel price changes'].filter(Boolean),
    },
    provenance: {
      dieselPrice: priceGiven ? 'Entered by you' : (a19 ? `${a19.label}: KES ${a19.typicalKes}/L, ${a19.vat} (${a19.officialRef || a19.publisher}). ${a19.note || ''}`.trim() : 'not available'),
      dieselCO2Factor: DIESEL_CO2_SOURCE,
      method: 'Displaced kWh × fuel use × price, plus service saved, less solar running cost; simple payback and discounted NPV.',
    },
  };
}
function round2(x) { return Math.round(x * 100) / 100; }

module.exports = {
  GRID_EMISSION_FACTORS, CARBON_CREDIT_PRICES_USD, EV_EFFICIENCY_KWH_PER_KM,
  carbonFootprint, solarOffset, carbonCredits,
  evCharging, microgridSizing, dieselVsSolar
};
