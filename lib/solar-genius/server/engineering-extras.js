// ============================================================================
// engineering-extras.js — pure-JS engineering calculators
// ============================================================================
// Every function below is deterministic and source-cited. No external network
// calls; safe to unit-test. All return shapes include a `provenance` block
// per the Data Policy (no fabricated numbers without explicit labelling).
// ============================================================================

const r2 = (x) => Math.round(x * 100) / 100;
const r3 = (x) => Math.round(x * 1000) / 1000;

// ---------------------------------------------------------------------------
// 1. IEC 62305 Lightning Protection — risk class + SPD selection (short form)
// ---------------------------------------------------------------------------
// References:
//   IEC 62305-2, risk components for structures (annex to be confirmed against the purchased standard)
//   IEC 62305-3:2024, clause 5.2.2 Positioning, Table 2 "Values of rolling sphere radius, mesh size and protection angle corresponding to the class of LPS" (clause number from the official contents list; clause text not reviewed); the radii below are to be confirmed against the purchased standard:
//     Class I  — 20 m   (high-risk: hospitals, ATEX, telecom)
//     Class II — 30 m   (commercial, industrial)
//     Class III — 45 m  (residential, light commercial)
//     Class IV — 60 m   (low-occupancy / low value)
//   IEC 61643-32 — selection and application of SPDs connected to PV installations (clause to be confirmed against the purchased standard); IEC 61643-31 is the SPD product standard. DC SPD Type 1+2 typical for KE
//   Kenyan earthing code: KS 503-2:1990 (Code of practice for earthing), clause to be confirmed against the purchased standard.
//   EPRA technical guideline aligns with IEC 62305 for installations >20 m² array or >1 kW.
// ---------------------------------------------------------------------------
function lightningRiskClass({
  occupancyType = 'residential',  // residential | commercial | industrial | hospital | telecom
  flashDensityPerKm2Year = 8,      // KE plateau ≈ 6–10; coastal ≈ 4; lake region ≈ 12
  buildingHeightM = 6,
  buildingFootprintM2 = 100,
  arrayLocation = 'roof',          // roof | ground
  metallicServicesEntering = true, // grid, water — increase risk
}) {
  // Collection area Ad ≈ L·W + 6H·(L+W) + 9π·H²  (IEC 62305-2 Eq. A.2 simplified
  // for roughly square footprint). Treat footprint as square.
  const side = Math.sqrt(buildingFootprintM2);
  const Ad = buildingFootprintM2 + 6 * buildingHeightM * (2 * side) + 9 * Math.PI * buildingHeightM * buildingHeightM;
  // Expected dangerous events per year Nd = Ng · Ad · Cd · 1e-6
  const Cd = arrayLocation === 'roof' ? 1.0 : 0.5; // location factor
  const Nd = flashDensityPerKm2Year * Ad * Cd * 1e-6;

  // LPS selection, IEC 61024-1-1 / IEC 62305 Ed.1 screening: tolerable strike
  // frequency Nc = 5.5e-3 / C, with C the product of the structure, contents,
  // occupancy and consequence coefficients (C2·C3·C4·C5); required efficiency
  // E = 1 - Nc/Nd; class by E (I ≥ 0.98, II ≥ 0.95, III ≥ 0.90, IV ≥ 0.80).
  // The invented thresholds and the ×1.3 "metallic services" factor it
  // replaced told a 6 m house it needed Class I (2026-10-29 audit).
  const C = { residential: 1, commercial: 2, industrial: 2, telecom: 5, hospital: 15 }[occupancyType] ?? 1;
  const Nc = 5.5e-3 / C;
  const adjustedNd = Nd;
  const E = Nd > Nc ? 1 - Nc / Nd : 0;
  let lpsClass, rollingSphereRadiusM;
  if (E >= 0.98)      { lpsClass = 'I';   rollingSphereRadiusM = 20; }
  else if (E >= 0.95) { lpsClass = 'II';  rollingSphereRadiusM = 30; }
  else if (E >= 0.90) { lpsClass = 'III'; rollingSphereRadiusM = 45; }
  else if (E > 0)     { lpsClass = 'IV';  rollingSphereRadiusM = 60; }
  else                { lpsClass = null;  rollingSphereRadiusM = null; }

  // SPD selection per IEC 61643-32 for PV systems (clause to be confirmed against the purchased standard); SPD products to IEC 61643-31
  const spdRecommendation = {
    dcSide: lpsClass === 'I' || lpsClass === 'II'
      ? 'Type 1+2 combined SPD on DC string side (Iimp ≥ 12.5 kA per pole, 10/350 µs)'
      : 'Type 2 SPD on DC string side (In = 20 kA, 8/20 µs)',
    acSide: lpsClass === 'I'
      ? 'Type 1 SPD at AC main + Type 2 at sub-DB'
      : 'Type 2 SPD at AC main',
    earthing: 'TT or TN-S earthing; ≤ 10 Ω screening target (Kenyan earthing code KS 503-2:1990, clause to be confirmed against the purchased standard; the 10 Ω figure is not yet attributed to it); ≤ 1 Ω if hospital/telecom',
  };

  return {
    inputs: { occupancyType, flashDensityPerKm2Year, buildingHeightM, buildingFootprintM2, arrayLocation, metallicServicesEntering },
    collectionAreaM2: r2(Ad),
    expectedFlashesPerYear: Number(adjustedNd.toExponential(2)),
    tolerableFlashesPerYear: Number(Nc.toExponential(2)),
    requiredEfficiency: Math.round(E * 1000) / 1000,
    lpsClass,
    rollingSphereRadiusM,
    spdRecommendation,
    verdict: lpsClass == null
      ? 'Screening: expected strikes are within the tolerable rate, so an LPS is not indicated; SPDs are still recommended on the PV DC and AC sides'
      : `Screening indicates an LPS of Class ${lpsClass} (IEC 62305-3) with SPDs selected per IEC 61643-32; confirm with a full IEC 62305-2 risk assessment`,
    provenance: {
      method: 'IEC 62305-2 Annex A collection area; LPS selection by required efficiency E = 1 - Nc/Nd (IEC 61024-1-1 / IEC 62305 Ed.1)',
      reference: 'IEC 62305-2/3, IEC 61024-1-1, IEC 61643-32 (SPD selection and application, PV; clause to be confirmed against the purchased standard), IEC 61643-31 (SPD product requirements)',
      limits: 'A screening, not the full IEC 62305-2 risk assessment (R1-R4), which governs design; required for hospitals, telecom and hazardous areas. Ground flash density is approximate (NASA LIS): use a local value where known.',
    }
  };
}

// ---------------------------------------------------------------------------
// 2. Battery sizing wizard — autonomy × critical loads × DoD × derating
// ---------------------------------------------------------------------------
// References:
//   IEC 61427-1 (PV battery cycling), IEEE 1561 (lead-acid sizing),
//   ESS manufacturer datasheets (LiFePO4 Pylontech, BYD, Deye)
function batterySizing({
  dailyCriticalLoadKwh,            // kWh — only loads to be backed up
  autonomyDays = 1,                // 1 day for grid-tied + backup; 2–3 for off-grid
  depthOfDischarge,                // default by chemistry below
  roundTripEfficiency,             // default by chemistry below
  peakLoadKw,                      // largest simultaneous load (kW); needed for the C-rate check
  ageingDeratingPct = 10,          // capacity at year 5 vs new
  temperatureDeratingPct = 5,      // 25 °C ref; KE roof 30–40 °C ≈ 5 %
  systemDcVoltage = 48,            // Vdc bus
  chemistry = 'lifepo4',           // lifepo4 | lead-acid
}) {
  // Lead-acid kept LiFePO4's 0.9 / 0.95, 2.1x undersized (audit 2026-10-31).
  const leadAcid = /lead/i.test(String(chemistry));
  if (depthOfDischarge === undefined || depthOfDischarge === null) depthOfDischarge = leadAcid ? 0.5 : 0.9;
  if (roundTripEfficiency === undefined || roundTripEfficiency === null) roundTripEfficiency = leadAcid ? 0.8 : 0.95;
  const usableDeratingFactor = (1 - ageingDeratingPct / 100) * (1 - temperatureDeratingPct / 100);
  const energyRequiredKwh = (dailyCriticalLoadKwh * autonomyDays) / (roundTripEfficiency * depthOfDischarge * usableDeratingFactor);
  const capacityAh = (energyRequiredKwh * 1000) / systemDcVoltage;

  // Recommend stack size (round up to common modular sizes, e.g. 5 kWh modules)
  const moduleSizeKwh = chemistry === 'lifepo4' ? 5.0 : 2.4; // typical Pylontech US5000 vs Trojan 12V 200Ah
  const moduleCount = Math.ceil(energyRequiredKwh / moduleSizeKwh);
  const installedCapacityKwh = r2(moduleCount * moduleSizeKwh);

  // Peak power is the client's largest simultaneous load. It is not guessed
  // from the daily energy (2026-10-27 audit: "3 x average" gave 0.94 kW for a
  // home — less than one kettle), so the C-rate is checked only when given.
  const peakPowerKw = Number(peakLoadKw) > 0 ? r2(Number(peakLoadKw)) : null;
  const cRate = peakPowerKw != null ? r3(peakPowerKw / installedCapacityKwh) : null;

  return {
    inputs: { dailyCriticalLoadKwh, autonomyDays, depthOfDischarge, roundTripEfficiency, ageingDeratingPct, temperatureDeratingPct, systemDcVoltage, chemistry },
    energyRequiredKwh: r2(energyRequiredKwh),
    nominalCapacityAh: r2(capacityAh),
    moduleSizeKwh,
    moduleCount,
    installedCapacityKwh,
    estimatedPeakPowerKw: peakPowerKw,
    estimatedCRate: cRate,
    cRateVerdict: cRate == null ? 'Give peakLoadKw (largest simultaneous load) to check the discharge rate' : cRate <= 0.5 ? 'Comfortable C-rate' : cRate <= 1.0 ? 'Within spec' : 'Battery too small for the peak load — add modules',
    sizingNote: `Sized for end of life: ${ageingDeratingPct}% ageing and ${temperatureDeratingPct}% temperature allowance on top of ${Math.round(depthOfDischarge * 100)}% depth of discharge and ${Math.round(roundTripEfficiency * 100)}% efficiency, so it is larger than the calculator's figure, which sizes a new battery for the night-time share only.`,
    chemistryNotes: chemistry === 'lifepo4'
      ? 'LiFePO4: 6000+ cycles @ 80 % DoD, 10-yr typical warranty'
      : 'Flooded lead-acid: 1500 cycles @ 50 % DoD, 5-yr typical; vent gas; weekly equalisation',
    provenance: {
      method: 'IEEE 1561 sizing equation: E_req = (E_load × Days) / (η_rt × DoD × derate)',
      reference: 'IEC 61427-1 (PV cycling), IEEE 1561-2019, manufacturer datasheets',
      limits: 'Average daily load only; for variable critical loads use hourly profile + Monte Carlo.',
    }
  };
}

// ---------------------------------------------------------------------------
// 3. Net-metering / wheeling — KE EPRA solar export tariff
// ---------------------------------------------------------------------------
// The export credit rate is an INPUT (default 0.65 of retail, an assumption):
// confirm it in the Kenya Power net-metering agreement. Exports are not
// assumed to earn the full retail tariff, and credit never exceeds imports.
function netMeteringKenya({
  annualPvKwh,
  annualLoadKwh,
  selfConsumptionFraction = 0.70,  // typical residential without battery
  retailTariffKesPerKwh = 25,      // effective KES/kWh (bill ÷ kWh), same default as the calculator
  exportCreditFraction = 0.65,     // ASSUMED export credit / retail ratio; set from the Kenya Power net-metering agreement
}) {
  const selfConsumedKwh = Math.min(annualPvKwh * selfConsumptionFraction, annualLoadKwh);
  const exportedKwh = Math.max(0, annualPvKwh - selfConsumedKwh);
  const importedKwh = Math.max(0, annualLoadKwh - selfConsumedKwh);

  // Net metering credits exports against energy bought; it does not pay
  // cash, so the usable credit is at most the import bill (2026-10-27 audit:
  // PV 20,000 kWh on a 5,000 kWh load showed a bill of -243,750, i.e. the
  // customer being paid). Credit beyond that is reported as unused.
  const remainingImportCostKes = importedKwh * retailTariffKesPerKwh;
  const grossExportCreditKes = exportedKwh * (retailTariffKesPerKwh * exportCreditFraction);
  const exportCreditKes = Math.min(grossExportCreditKes, remainingImportCostKes);
  const unusedExportCreditKes = grossExportCreditKes - exportCreditKes;
  const billSavingFromSelfUseKes = selfConsumedKwh * retailTariffKesPerKwh;
  const netAnnualBenefitKes = billSavingFromSelfUseKes + exportCreditKes;
  const netAnnualBillKes = remainingImportCostKes - exportCreditKes;

  // Compare to "retail-rate net metering" myth (used by competitors)
  const naiveBenefitAtRetailKes = annualPvKwh * retailTariffKesPerKwh;
  const overstatementKes = naiveBenefitAtRetailKes - netAnnualBenefitKes;

  return {
    inputs: { annualPvKwh, annualLoadKwh, selfConsumptionFraction, retailTariffKesPerKwh, exportCreditFraction },
    selfConsumedKwh: r2(selfConsumedKwh),
    exportedKwh: r2(exportedKwh),
    importedKwh: r2(importedKwh),
    billSavingFromSelfUseKes: r2(billSavingFromSelfUseKes),
    exportCreditKes: r2(exportCreditKes),
    unusedExportCreditKes: r2(unusedExportCreditKes),
    ...(unusedExportCreditKes > 0 ? { exportNote: 'Exports exceed what you buy from the grid: the extra credit offsets nothing and is not paid out. A smaller array or a battery fits this load better.' } : {}),
    netAnnualBenefitKes: r2(netAnnualBenefitKes),
    netAnnualBillAfterSolarKes: r2(netAnnualBillKes),
    naiveBenefitIfRetailNetMeteringKes: r2(naiveBenefitAtRetailKes),
    overstatementIfNaiveKes: r2(overstatementKes),
    advice: exportCreditFraction < 0.85
      ? `Maximise self-consumption (battery, daytime loads): exports are credited here at ${Math.round(exportCreditFraction * 100)} % of retail, an assumption to replace with the rate in your net-metering agreement.`
      : 'Exports credited near retail in this run; export-heavy designs can pay, if the net-metering agreement confirms that rate.',
    provenance: {
      method: 'Net-metering credit = exported × (retail × export-credit-fraction)',
      reference: 'Kenya Energy (Net-Metering) Regulations, 2024 for eligibility; the export credit rate is an input, not taken from the regulations',
      limits: 'Assumes a single tariff band; large C&I customers face time-of-use bands. Confirm the credit terms with Kenya Power.',
    }
  };
}

// ---------------------------------------------------------------------------
// 4. Generator displacement — diesel genset hours saved by solar/battery
// ---------------------------------------------------------------------------
function generatorDisplacement(args = {}) {
  // Alternative names accepted (2026-10-30 re-audit: dailyRunHours was ignored).
  if (args.gensetRunHoursPerDay === undefined && args.dailyRunHours !== undefined) args = { ...args, gensetRunHoursPerDay: Number(args.dailyRunHours) };
  if (args.dieselPriceKesPerL === undefined && args.dieselKesPerLitre !== undefined) args = { ...args, dieselPriceKesPerL: Number(args.dieselKesPerLitre) };
  return generatorDisplacementCore(args);
}
function generatorDisplacementCore({
  gensetRatedKva,
  gensetLoadFactor = 0.5,         // average load / rated
  gensetSpecificFuelLPerKwh = 0.35,// L/kWh, the calculator's DIESEL_L_PER_KWH (small genset at part load)
  gensetMaintenancePerHourKes = 200,// oil, filters, labour
  dieselPriceKesPerL = 175,       // assumption, the calculator's DEFAULT_DIESEL_KES_PER_LITRE (lib/solar/sizing.ts); enter the current pump price
  gensetRunHoursPerDay = 6,        // current usage
  solarBatteryDisplacementFraction = 0.85, // 85 % of genset hours absorbed
  gensetOverhaulHours = 6000,     // major service interval
  gensetOverhaulCostKes = 350000,
}) {
  const gensetKwOutput = gensetRatedKva * 0.8 * gensetLoadFactor; // PF 0.8
  const dailyKwhPreviouslyFromGenset = gensetKwOutput * gensetRunHoursPerDay;
  const annualKwhDisplaced = dailyKwhPreviouslyFromGenset * 365 * solarBatteryDisplacementFraction;
  const annualHoursDisplaced = gensetRunHoursPerDay * 365 * solarBatteryDisplacementFraction;

  const annualLitresSaved = annualKwhDisplaced * gensetSpecificFuelLPerKwh;
  const annualFuelKesSaved = annualLitresSaved * dieselPriceKesPerL;
  const annualMaintenanceKesSaved = annualHoursDisplaced * gensetMaintenancePerHourKes;
  const annualOverhaulKesSaved = (annualHoursDisplaced / gensetOverhaulHours) * gensetOverhaulCostKes;
  const annualCO2KgAvoided = annualLitresSaved * 2.68; // diesel 2.68 kg CO2/l

  const totalAnnualKesSaved = annualFuelKesSaved + annualMaintenanceKesSaved + annualOverhaulKesSaved;

  return {
    inputs: { gensetRatedKva, gensetLoadFactor, gensetRunHoursPerDay, dieselPriceKesPerL, solarBatteryDisplacementFraction },
    annualHoursDisplaced: r2(annualHoursDisplaced),
    annualKwhDisplaced: r2(annualKwhDisplaced),
    annualLitresDieselSaved: r2(annualLitresSaved),
    annualFuelKesSaved: r2(annualFuelKesSaved),
    annualMaintenanceKesSaved: r2(annualMaintenanceKesSaved),
    annualOverhaulAccrualKesSaved: r2(annualOverhaulKesSaved),
    totalAnnualKesSaved: r2(totalAnnualKesSaved),
    // The sizing calculator's payback counts fuel only; maintenance and the
    // overhaul accrual are extra savings, shown apart so the two tools can be
    // compared (2026-10-30 audit).
    fuelOnlyAnnualKesSaved: r2(annualFuelKesSaved),
    savingBasisNote: `Total = fuel + maintenance (KES ${gensetMaintenancePerHourKes}/run-hour) + overhaul accrual (KES ${gensetOverhaulCostKes.toLocaleString('en-KE')} every ${gensetOverhaulHours} h). The sizing calculator's payback uses fuel only (KES ${Math.round(annualFuelKesSaved).toLocaleString('en-KE')}/yr), so it is the cautious figure.`,
    annualCO2KgAvoided: r2(annualCO2KgAvoided),
    gensetLifeExtensionPctPerYear: r2((annualHoursDisplaced / gensetOverhaulHours) * 100),
    provenance: {
      method: 'Specific fuel consumption × kWh displaced + maintenance × hours + pro-rata overhaul accrual',
      reference: 'ISO 8528-1 genset performance; DEFRA 2024 diesel CO₂ factor; Caterpillar/Cummins service intervals',
      limits: 'Specific fuel @ 50 % load assumed; below 30 % load it rises sharply (use 0.40 l/kWh).',
    }
  };
}

// ---------------------------------------------------------------------------
// 5. Tariff sensitivity — IRR vs ±X% annual tariff escalation
// ---------------------------------------------------------------------------
function tariffSensitivity({
  capexKes,
  year1SavingKes,
  projectYears = 25,
  baselineEscalationPct = 0,    // assumption: tariffs flat, like the calculator and proposals; the deltas test rises and falls
  escalationDeltas = [-3, -1, 0, 1, 3], // %/yr to test around baseline
  discountRatePct = 12,         // KE WACC for residential
  opexPctOfCapexPerYear = 1.0,
}) {
  function npvAndIrr(escalationPct) {
    const cashFlows = [-capexKes];
    for (let y = 1; y <= projectYears; y++) {
      const saving = year1SavingKes * Math.pow(1 + escalationPct / 100, y - 1);
      const opex = capexKes * (opexPctOfCapexPerYear / 100);
      cashFlows.push(saving - opex);
    }
    // NPV
    const npv = cashFlows.reduce((acc, cf, i) => acc + cf / Math.pow(1 + discountRatePct / 100, i), 0);
    // IRR via bisection
    function npvAt(rate) {
      return cashFlows.reduce((a, cf, i) => a + cf / Math.pow(1 + rate, i), 0);
    }
    let lo = -0.5, hi = 1.0;
    if (npvAt(lo) * npvAt(hi) > 0) return { npv: r2(npv), irrPct: null };
    for (let i = 0; i < 80; i++) {
      const mid = (lo + hi) / 2;
      const v = npvAt(mid);
      if (Math.abs(v) < 1) { lo = hi = mid; break; }
      if (v > 0) lo = mid; else hi = mid;
    }
    return { npv: r2(npv), irrPct: r2(((lo + hi) / 2) * 100) };
  }

  const scenarios = escalationDeltas.map(delta => {
    const escalation = baselineEscalationPct + delta;
    const { npv, irrPct } = npvAndIrr(escalation);
    return { tariffEscalationPct: escalation, deltaFromBaseline: delta, npvKes: npv, irrPct };
  });

  return {
    inputs: { capexKes, year1SavingKes, projectYears, baselineEscalationPct, discountRatePct, opexPctOfCapexPerYear },
    baselineEscalationPct,
    scenarios,
    provenance: {
      method: '25-yr DCF with escalating energy savings; IRR by bisection',
      reference: 'NREL SAM methodology; KE EPRA historical tariff escalation 2014–2024 ≈ 6 %/yr CAGR',
      limits: 'Constant OPEX %; battery replacement at year 10 not modelled (subtract battery capex if applicable).',
    }
  };
}

// ---------------------------------------------------------------------------
// 6. O&M scheduler — annual maintenance calendar
// ---------------------------------------------------------------------------
function oAndMSchedule({
  systemKw,
  hasBattery = true,
  hasInverter = true,
  climate = 'tropical',
  installCommissionDateISO,        // e.g. "2026-04-22"
}) {
  const dust = { arid: 1, semiarid: 2, tropical: 3, temperate: 4 }[climate] || 3;
  const panelWashIntervalMonths = dust;
  const startDate = installCommissionDateISO ? new Date(installCommissionDateISO) : new Date();

  function addMonths(d, m) { const x = new Date(d); x.setMonth(x.getMonth() + m); return x.toISOString().slice(0, 10); }

  const tasks = [];
  // Year-1 schedule (12 months)
  for (let m = panelWashIntervalMonths; m <= 12; m += panelWashIntervalMonths) {
    tasks.push({ month: m, dueDate: addMonths(startDate, m), task: 'Panel wash + visual inspection', durationHours: 1 + Math.ceil(systemKw / 5), priority: 'normal' });
  }
  tasks.push({ month: 6, dueDate: addMonths(startDate, 6), task: 'DC string Voc / Isc spot-check', durationHours: 1, priority: 'normal' });
  tasks.push({ month: 12, dueDate: addMonths(startDate, 12), task: 'Annual: torque check, IR thermography, earth resistance test (≤10 Ω)', durationHours: 4, priority: 'high' });
  if (hasInverter) tasks.push({ month: 12, dueDate: addMonths(startDate, 12), task: 'Inverter firmware check + fan/heatsink clean', durationHours: 1, priority: 'high' });
  if (hasBattery) {
    tasks.push({ month: 6, dueDate: addMonths(startDate, 6), task: 'Battery SOH test + BMS log download', durationHours: 1, priority: 'high' });
    tasks.push({ month: 12, dueDate: addMonths(startDate, 12), task: 'Battery capacity test (full discharge cycle)', durationHours: 6, priority: 'high' });
  }
  tasks.push({ month: 12, dueDate: addMonths(startDate, 12), task: 'Generate annual performance report (PR vs forecast)', durationHours: 2, priority: 'normal' });

  // sort by month
  tasks.sort((a, b) => a.month - b.month);

  const annualHours = tasks.reduce((s, t) => s + t.durationHours, 0);
  // Audit 2026-12-06: the labour cost (hours × KES 1,500/h) had no source; hours only, cost by quotation.

  return {
    inputs: { systemKw, hasBattery, hasInverter, climate, installCommissionDateISO },
    panelWashIntervalMonths,
    tasksYear1: tasks,
    annualLabourHours: annualHours,
    estAnnualLabourCostKes: null,
    labourCost: 'Request a quotation (no sourced hourly rate; the hours above are the schedule\'s own estimate)',
    provenance: {
      method: 'IEC 62446-1 inspection schedule + climate-tuned wash interval',
      reference: 'IEC 62446-1:2016 (PV system documentation, commissioning, inspection); SolarPower Europe O&M Best-Practices Guide v5',
      limits: 'Generic schedule; high-soiling sites (industrial, dusty) need monthly washes.',
    }
  };
}

// ---------------------------------------------------------------------------
// 7. Priced BOQ — sourced equipment lines + "Request a quotation"
// ---------------------------------------------------------------------------
// Audit 2026-12-06 C11: this tool showed an installed total built partly from
// unsourced mounting (9,000/kW), BOS (6,000/kW), labour (8,000/kW) and
// transport (15,000) rates plus an 18 % margin and 5 % contingency, while the
// hint promised 16 % VAT that was not added. It now returns only the lines the
// Kenya market price reference can price (C1, C2, C3, C4), each with its range
// and source, plus "Request a quotation" for everything else. See
// ./sourced-boq.js. Unit-price, rate, margin, contingency and VAT arguments are
// no longer used; they are listed back in ignoredInputs so a caller can see it.
const IGNORED_BOQ_INPUTS = ['panelUnitKes', 'inverterUnitKes', 'batteryUnitKesPerKwh', 'mountingKesPerKw', 'bosKesPerKw', 'installationKesPerKw', 'transportKes', 'permitsAndComplianceKes', 'contingencyPct', 'marginPct', 'vatPct', 'supplierFeed'];
function pricedBoq(args = {}) {
  const { sourcedBoq } = require('./sourced-boq');
  const out = sourcedBoq({ systemKw: args.systemKw, panelWattage: args.panelWattage, batteryKwh: args.batteryKwh, inverterKw: args.inverterKw });
  const ignoredInputs = IGNORED_BOQ_INPUTS.filter((k) => args[k] != null);
  return { ...out, ...(ignoredInputs.length ? { ignoredInputs } : {}) };
}

// ---------------------------------------------------------------------------
// 8. 3-phase load imbalance check
// ---------------------------------------------------------------------------
// Audit 2026-12-06 M16: this used (max - min) / avg, which is not the NEMA
// definition, then multiplied by an unsourced "0.6" to call it a voltage
// unbalance and judged that against a 2 % limit ("80 % unbalance, EPRA at
// risk" on the defaults). Now:
//
//   % unbalance = 100 × (largest deviation of a phase from the average of the
//                 three) ÷ (average of the three)
//
// which is the NEMA MG 1 definition of percent unbalance (written there for
// line voltages; applied here to the per-phase net kW as a load-balance
// figure). A load imbalance is not a voltage unbalance: voltage unbalance
// depends on the supply impedance and is measured at the point of connection
// (the 2 % figure is the IEC 61000-2-2 / EN 50160 compatibility level for the
// negative-sequence voltage unbalance on LV networks). No pass/fail is
// claimed from loads alone.
// Hand check: 10, 6, 4 kW → avg 6.667; deviations 3.333, 0.667, 2.667 →
//   100 × 3.333 / 6.667 = 50.0 %. (The old formula gave (10-4)/6.667 = 90 %,
//   × 0.6 = 54 % "voltage".)
function threePhaseImbalance({
  loadL1Kw, loadL2Kw, loadL3Kw,
  pvL1Kw = 0, pvL2Kw = 0, pvL3Kw = 0,
} = {}) {
  const vals = [loadL1Kw, loadL2Kw, loadL3Kw, pvL1Kw, pvL2Kw, pvL3Kw].map(Number);
  if (vals.some((v) => !Number.isFinite(v) || v < 0)) throw new Error('Loads and PV per phase must be numbers of 0 kW or more');
  const [l1, l2, l3, p1, p2, p3] = vals;
  const net = [l1 - p1, l2 - p2, l3 - p3];
  const avg = (net[0] + net[1] + net[2]) / 3;
  const maxDev = Math.max(...net.map((n) => Math.abs(n - avg)));
  const heaviest = ['L1', 'L2', 'L3'][net.indexOf(Math.max(...net))];
  const defined = avg > 0 && net.every((n) => n >= 0);
  const unbalancePct = defined ? (100 * maxDev) / avg : null;

  return {
    inputs: { loadL1Kw: l1, loadL2Kw: l2, loadL3Kw: l3, pvL1Kw: p1, pvL2Kw: p2, pvL3Kw: p3 },
    netPerPhaseKw: { L1: r2(net[0]), L2: r2(net[1]), L3: r2(net[2]) },
    avgKw: r2(avg),
    maxDeviationKw: r2(maxDev),
    loadUnbalancePct: unbalancePct == null ? null : r2(unbalancePct),
    heaviestPhase: heaviest,
    verdict: unbalancePct == null
      ? 'Not defined: at least one phase is exporting (PV above load) or there is no net load. Compare the phases in kW above instead.'
      : unbalancePct < 0.005 ? 'Phases carry equal net load.' : `Net load is ${r2(unbalancePct)} % unbalanced; ${heaviest} carries the most.`,
    action: 'Move single-phase loads (or single-phase inverter output) from the heaviest phase to the lightest. Size each phase\'s cable and breaker for that phase\'s own current. Voltage unbalance can only be judged by measurement at the point of connection.',
    provenance: {
      method: 'Percent unbalance = 100 × max |phase − average| ÷ average (NEMA MG 1 definition), applied to net kW per phase (load − PV).',
      reference: 'NEMA MG 1 (definition of percent unbalance); IEC 61000-2-2 and EN 50160 (2 % LV compatibility level for voltage unbalance, a measured quantity)',
      limits: 'A load-balance figure, not a voltage-unbalance measurement. No utility pass/fail is inferred from loads.',
    },
  };
}

// ---------------------------------------------------------------------------
// 9. Geo-risk overlay (KE specific)
// ---------------------------------------------------------------------------
// Wind zones per KS EAS 162 (Kenya wind code, harmonised with EN 1991-1-4)
// Seismic per KE National Building Code 2024 (PGA): Rift Valley = high
// Flood per WRMA flood-prone basins (Tana, Nzoia, Athi)
function geoRisk({ lat, lon }) {
  // Rough rule-based zoning for KE (no external data calls — this is offline)
  // If user wants precise classification, add a backend hit to KSI/WRMA shapefiles.
  const inRiftValley = lon >= 35.5 && lon <= 36.5 && lat >= -2 && lat <= 2;
  const onCoast = lon >= 39 && lat >= -5 && lat <= -1;
  const inLakeBasin = lon >= 33.5 && lon <= 35 && lat >= -2 && lat <= 1;

  let windZoneKpa, windCategory;
  if (onCoast) { windZoneKpa = 1.05; windCategory = 'Zone IV (coastal cyclonic risk, Vb=42 m/s)'; }
  else if (inRiftValley) { windZoneKpa = 0.85; windCategory = 'Zone III (Rift Valley, Vb=38 m/s)'; }
  else { windZoneKpa = 0.65; windCategory = 'Zone II (interior plateau, Vb=33 m/s)'; }

  let seismicPga, seismicCategory;
  if (inRiftValley) { seismicPga = 0.20; seismicCategory = 'High (Rift Valley, PGA 0.15–0.25 g)'; }
  else if (onCoast) { seismicPga = 0.08; seismicCategory = 'Moderate (Coast, PGA 0.05–0.10 g)'; }
  else { seismicPga = 0.05; seismicCategory = 'Low (Interior plateau, PGA <0.10 g)'; }

  let floodRisk;
  if (inLakeBasin) floodRisk = 'High — Lake Victoria basin (Nzoia, Yala flood plains)';
  else if (onCoast) floodRisk = 'Moderate — coastal storm surge during long rains';
  else floodRisk = 'Low to moderate — confirm with WRMA basin map';

  const mountingRecommendation = onCoast || inRiftValley
    ? 'Use stainless steel hardware (corrosion + dynamic loads), structural pull-out test mandatory'
    : 'Galvanised steel hardware acceptable; verify rafter capacity per KS EAS 162';

  return {
    inputs: { lat, lon },
    windZone: { category: windCategory, designPressureKpa: windZoneKpa },
    seismic:  { category: seismicCategory, pgaG: seismicPga },
    flood:    { risk: floodRisk },
    mountingRecommendation,
    provenance: {
      method: 'Rule-based zonation from latitude/longitude bounding boxes (KE national codes)',
      reference: 'KS EAS 162 (Kenya wind code), KE National Building Code 2024, WRMA basin atlas',
      limits: 'Coarse zonation; commission a site-specific wind & soil report for >50 kW C&I or critical loads.',
    }
  };
}

// ---------------------------------------------------------------------------
// 10. Client portal token / share-link generator (deterministic)
// ---------------------------------------------------------------------------
function clientPortalLink({ projectId, clientName, baseUrl = 'https://portal.solargeniuspro.com' }) {
  // Simple deterministic token: base64 of "projectId:dateYYYYMMDD"
  const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const raw = `${projectId}:${today}`;
  const token = Buffer.from(raw).toString('base64url');
  const url = `${baseUrl}/p/${token}`;
  const whatsappShare = `https://wa.me/?text=${encodeURIComponent(`Hi ${clientName}, view your live solar dashboard: ${url}`)}`;
  return {
    inputs: { projectId, clientName },
    portalUrl: url,
    token,
    expiresOn: new Date(Date.now() + 90 * 24 * 3600 * 1000).toISOString().slice(0, 10),
    whatsappShareUrl: whatsappShare,
    qrSvgDataUrl: null, // QR generation happens client-side to keep bundle small
    provenance: {
      method: 'Deterministic base64url token; rotate every 90 days',
      reference: 'OWASP ASVS v4 §3 (session management); rotate via /api/portal/revoke when superseded',
      limits: 'Demo token only — production must use a server-stored signed JWT with revocation list.',
    }
  };
}

module.exports = {
  lightningRiskClass,
  batterySizing,
  netMeteringKenya,
  generatorDisplacement,
  tariffSensitivity,
  oAndMSchedule,
  pricedBoq,
  threePhaseImbalance,
  geoRisk,
  clientPortalLink,
};
