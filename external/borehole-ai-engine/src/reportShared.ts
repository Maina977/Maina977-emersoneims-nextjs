/**
 * Report helpers the AquaScan page needs while it renders (2026-10-29: moved
 * out of reportGenerator.ts so that file, with jsPDF, ExcelJS and docx, loads
 * only when a report is downloaded - much faster page load).
 */
import type { AnalysisResult } from './types';
import { finalVerdict, salinityEvidence, chemEvidence } from './verdict';
import { auditReport, type AuditReport } from './reportAuditor';
import type { VerificationReport } from './preReportVerification';
import { drillRatePerM, mobilisationUSD, countyRateBand, costSoilType, KES_PER_USD, drillingCostKES, EIMS_RATES_KES, rockClassForCost } from './costModel';
import { projectPricingOf } from './projectPricing';
import { costSourcing } from './costSources';
import { drillingDepthTargetM } from './evidenceGate';

export class AuditBlockError extends Error {
  public audit: AuditReport;
  constructor(audit: AuditReport) {
    super(audit.blockedReason || 'Report blocked: audit failed');
    this.name = 'AuditBlockError';
    this.audit = audit;
  }
}

export class VerificationBlockError extends Error {
  public verification: VerificationReport;
  constructor(verification: VerificationReport) {
    super(verification.summary || 'Report blocked: verification failed');
    this.name = 'VerificationBlockError';
    this.verification = verification;
  }
}

export function runPrePublishAudit(result: AnalysisResult): AuditReport {
  return auditReport(result);
}

let _customerName = '';
let _customerEmail = '';
let _customerOrg = '';

export function setCustomerDetails(name: string, email: string, org: string): void {
  _customerName = name;
  _customerEmail = email;
  _customerOrg = org;
}

/** The customer details set on the page, for the report tracker. */
export function getCustomerDetails(): { name: string; email: string; org: string } {
  return { name: _customerName, email: _customerEmail, org: _customerOrg };
}

const kesRound = (usd: number) => Math.round((usd * KES_PER_USD) / 1000) * 1000;
const fmtKESm = (usd: number) => {
  const kes = usd * KES_PER_USD;
  return kes >= 1_000_000 ? `KSh ${(kes / 1_000_000).toFixed(2)}M` : `KSh ${kesRound(usd).toLocaleString()}`;
};

export function computeCanonicalEconomics(result: AnalysisResult) {
  // 2026-12-03: with the hydrogeologist's reviewed drilling-depth target (B), drilling is priced on it.
  const depthVal = drillingDepthTargetM(result) ?? result.recommendedDepth ?? 50;
  const yieldVal = result.estimatedYield ?? 2;
  // Same basis as the on-screen cost card (costModel.ts, 2026-10-20): measured
  // soil type only, kept inside the county's recorded rate band.
  const soilType = (costSoilType(result) || 'unknown').toLowerCase();
  const cpm = drillRatePerM(soilType, countyRateBand(result), (result as any).rockClassification?.primaryRockType, depthVal);
  const drillingCost = Math.round(drillingCostKES(depthVal, (result as any).rockClassification?.primaryRockType) / KES_PER_USD);
  const mobilisationCost = mobilisationUSD(result.site?.latitude, result.site?.longitude);
  // Sediments (Garissa's Merti beds, Lodwar alluvium) are drilled mud-rotary
  // whatever the topsoil (2026-10-25 audit: every site was priced air/DTH).
  const _geo = String((result as any).rockClassification?.primaryRockType ?? '').toLowerCase();
  // The aquifer province decides first (2026-10-25 audit round 5: "sandstone"
  // hit the "stone" exclusion, so Garissa's Merti sediments were still DTH).
  const _prov = String((result as any).hydroProvince ?? '');
  const _loose = _prov === 'SEDIMENT_NE' || _prov === 'ALLUVIAL'
    || (!_prov && (['sandy', 'silty', 'clay'].includes(soilType) || /sand|alluv|sediment|gravel|clay/.test(_geo) && !/basalt|granite|gneiss|quartzite/.test(_geo)));
  const drillMethod = _loose ? 'mud rotary (loose formation)' : 'air/DTH (consolidated)';

  const wci = (result as any).waterDesign?.waterChemistryIndices;
  const isCorrosive = wci && (wci.langelierSaturationIndex ?? 0) < -1.5;
  // 6-inch steel casing at the EmersonEIMS tender rate (KES 4,200/m); corrosion-
  // resistant casing is priced at the same rate until a supplier quotes it.
  const casingRatePerM = Math.round(EIMS_RATES_KES.steelCasing6inPerM / KES_PER_USD);

  const aqZone = (result as any).subsurfaceModel?.aquiferZones?.[0] ?? (result as any).geophysicsFusion?.aquiferZones?.[0];
  const aquiferThickness = aqZone ? Math.round(aqZone.bottomM - aqZone.topM) : 0;
  const screenLength = aquiferThickness > 0 ? Math.min(aquiferThickness, 20) : Math.min(depthVal * 0.3, 20);
  const screenCost = Math.round(screenLength * 35);
  // AUDIT FIX (2026-07-16, water engineer): screen REPLACES blind casing over
  // its interval — the old model billed full-depth casing PLUS the screen
  // (60 m of string in a 40 m hole, ~$360 double-count). Blind casing = depth
  // minus screen length (min 6 m surface/sump stick-up allowance).
  const blindCasingLen = Math.max(Math.round(depthVal - screenLength), 6);
  const casingCost = Math.round(blindCasingLen * casingRatePerM);
  const casingNote = (isCorrosive
    ? `${blindCasingLen}m blind casing x $${casingRatePerM}/m -- HDPE/SS316L (corrosive water, LSI ${wci.langelierSaturationIndex?.toFixed(2)})`
    : `${blindCasingLen}m blind casing x $${casingRatePerM}/m`)
    + ` (+ ${Math.round(screenLength)}m screen = ${blindCasingLen + Math.round(screenLength)}m string in a ${depthVal}m hole)`;
  // The modelled static water level (for the screen-spans-SWL note below).
  const _swl = (result as any).waterTableDepth ?? (result as any).estimatedWaterTable ?? (result as any).subsurfaceModel?.waterTableDepth_m;
  // AUDIT FIX (2026-07-16 external review): a desktop model must not SPECIFY a
  // screen interval — no lithological log or water strikes exist yet. The
  // interval below is a COSTING ALLOWANCE only.
  const screenNote = (aquiferThickness > 0
    ? `${Math.round(screenLength)}m screen allowance against the ${aquiferThickness}m MODELLED aquifer zone (${Math.round(aqZone.topM)}-${Math.round(aqZone.bottomM)}m)`
    : `${Math.round(screenLength)}m screen allowance (30% of depth, aquifer zone unmodelled)`)
    + '. COSTING ALLOWANCE ONLY — the actual screen interval, gravel pack and sanitary seal are designed from the driller\'s lithological log, water strikes and interpreted ERT, never from this desktop model.'
    + (aqZone && Number.isFinite(_swl) && aqZone.topM <= _swl
      ? ` (The modelled zone spans the modelled static water level ~${Math.round(_swl)}m — normal in an unconfined weathered aquifer.)`
      : '');

  // Prefer the well-design pump SELECTION (real pump curve) so the executive
  // pages and the detailed Pump Selection page describe ONE pump, not three
  // different kW/head figures (re-audit #4). Fall back to the rough estimate
  // only when the well-design engine did not run.
  const _wdPump: any = (result as any).wellDesign?.pump;
  const pumpHead = _wdPump?.totalDynamicHead_m != null
    ? Math.round(_wdPump.totalDynamicHead_m)
    : Math.round(depthVal * 0.5 + 10);
  // 2026-12-06 (audit A1/A2): motorRating_kW is now the IEC motor size, and 0 when not sized (hand pump, or no
  // catalogue pump meets the duty); then the rough planning estimate below is used, never 0 kW.
  const pumpKW = Number(_wdPump?.motorRating_kW) > 0
    ? _wdPump.motorRating_kW
    : Math.max(0.37, Math.round((yieldVal * pumpHead * 9.81 / 3600 / 0.55) * 100) / 100);
  // Submersible pump + motor + controller, scaled with motor size (2026-10-25
  // audit: a 1.9 kW and a 4.3 kW pump were both $3,500).
  const pumpCost = Math.round((900 + 600 * pumpKW) / 50) * 50;
  const pumpNote = _wdPump?.make_model_suggestion && _wdPump?.dutyMet !== false
    ? `${_wdPump.make_model_suggestion} — ~${pumpKW.toFixed(2)} kW, ${pumpHead}m TDH. Budgetary placeholder only; final pump model, duty point and motor rating are selected after the constant-rate pump test confirms sustainable yield, dynamic water level and TDH.`
    : `${yieldVal > 5 ? 'Submersible (high capacity)' : 'Submersible (standard)'}, ~${pumpKW.toFixed(2)} kW, ${pumpHead}m head`;
  const installCost = Math.round(pumpCost * 0.6);
  // AUDIT FIX (2026-07-16, water engineer): when the well-design engine selects
  // a HAND PUMP (correct at very low yields), the system needs NO solar array —
  // the old model billed an Afridev hand pump AND a 1 kW solar power system in
  // the same BOQ, and priced water sales on solar pumping hours.
  const isHandPump = /hand\s*pump|afridev|india\s*mk/i.test(String(_wdPump?.make_model_suggestion ?? pumpNote ?? ''));
  const solarKW = isHandPump ? 0
    : Number.isFinite(_wdPump?.solarPanels_kW)
      ? _wdPump.solarPanels_kW
      : Math.max(1, Math.round(pumpKW / 0.85 * 1.2 * 10) / 10);
  const solarCost = Math.round(solarKW * 1500);
  // 2026-11-21: with a laboratory result its own treatment list governs; the
  // modelled list must not price treatment beside a measurement.
  const _labWq = (result as any).calibrationResult?.calibratedWaterQuality;
  const wqTreatments: string[] = (_labWq ? _labWq.treatmentRequired : result.waterQuality?.treatmentRequired) || [];
  // AUDIT FIX (2026-07-16): right-size treatment. A single MINOR aesthetic iron
  // exceedance (0.3-1.0 mg/L) on a household/hand-pump system needs simple
  // aeration + sand filtration (~KSh 40-50k), not a $1,500 plant — the oversized
  // line was 13% of capex and unfairly sank the project NPV.
  const _iron = Number((_labWq ? _labWq.iron : result.waterQuality?.iron) ?? 0) || 0;
  // Salty water (TDS >= 1,000 mg/L) needs reverse osmosis, not aeration and
  // filtration (2026-10-25 audit: RO recommended for 60 m3/day while $1.5-2.5k
  // was budgeted). Allowance ~$300 per m3/day of plant, min $6,000; a lab test
  // decides whether it is needed at all.
  // 2026-11-21: only a MEASURED salinity (laboratory, or the median of 3+
  // boreholes nearby) sizes or prices a desalination plant. A modelled value
  // gives a screening class only: desalination is then not priced, and the
  // reader is told a laboratory test decides (salinityUnpriced).
  const _sal = salinityEvidence(result);
  const _tds = _sal.measured ? Number(_sal.tds ?? 0) : 0;
  const needsRO = _sal.measured && _tds >= 1000 && !isHandPump;
  const salinityUnpriced = !_sal.measured && (_sal.risk === 'HIGH' || _sal.risk === 'ELEVATED');
  // 2026-11-21: fluoride follows the same rule. Only a MEASURED fluoride
  // (laboratory, or the median of 3+ boreholes nearby) prices defluoridation;
  // a modelled class leaves it unpriced and a laboratory test decides.
  const _fl = chemEvidence(result, 'fluoride');
  const fluorideVal = _fl.measured ? Number(_fl.mgL ?? 0) : 0;
  const fluorideUnpriced = !_fl.measured && (_fl.risk === 'HIGH' || _fl.risk === 'ELEVATED');
  // The generic allowance covers the other listed treatments only: fluoride is
  // priced separately (or unpriced when modelled), and a modelled salinity
  // line buys nothing. Without a laboratory result the water is non-potable
  // only on modelled values, so an empty list buys nothing either.
  const _covered = (t: string) => /fluorid/i.test(t) || (!_sal.measured && /desalin|reverse osmosis|\bro\b|salin|distillation/i.test(t));
  const _pricedTreat = wqTreatments.filter((t: string) => !_covered(String(t)));
  const _ironOnly = _pricedTreat.length <= 1 && _iron > 0.3;
  const _ironMinor = _ironOnly && _iron <= 1.0;
  const roDailyM3 = Math.round(yieldVal * 6);
  // Small brackish RO plants cost about $450 per m³/day of capacity, more
  // above 3,000 mg/L (higher pressure, more pre-treatment). 2026-10-30 audit:
  // $300 per m³/day understated the plant.
  const _potable = _labWq ? !!_labWq.isPotable : !!result.waterQuality?.isPotable;
  const wqTreatmentCost = needsRO
    ? Math.max(8000, Math.round(((_tds >= 3000 ? 700 : 450) * roDailyM3) / 100) * 100)
    : !_potable && (_pricedTreat.length > 0 || (!!_labWq && wqTreatments.length === 0))
      ? (_pricedTreat.length > 2 ? 4000 : _ironMinor && isHandPump ? 400 : _ironOnly ? 1500 : 2500)
      : 0;
  const defluoridationCost = fluorideVal > 1.5 ? 2500 : 0;
  const annualDefluoridation = fluorideVal > 1.5 ? 450 : 0;
  // Statutory pre-drilling costs people forget (Kenya Water Resources
  // Regulations): hydrogeological survey report — REQUIRED for motorised
  // boreholes — runs ≈ KSh 40,000–110,000 (July 2026 market), plus WRA
  // groundwater abstraction approval and post-completion water use permit.
  // Now priced at the EmersonEIMS tender rates below (2026-11-05).
  // EmersonEIMS tender rates (Baringo, 16 Oct 2026): survey KES 85,000; WRA
  // drilling permit 80,000 + abstraction permit 30,000 + county fees 25,000;
  // NEMA report 105,000 for institutional or commercial abstraction (taken as
  // a planned yield of 5 m3/h or more).
  const needsNema = yieldVal >= 5;
  // 2026-11-26 (management decision C): the pricing category and the verified
  // project quotations stored with this project's result. The tender figures
  // below are the tender's; costSourcing decides which apply to this project.
  const pricing = projectPricingOf(result);
  const isTender = pricing.category === 'government_tender';
  const tenderSurveyCost = Math.round(EIMS_RATES_KES.hydrogeologicalSurvey / KES_PER_USD);
  const permitKES = EIMS_RATES_KES.wraDrillingPermit + EIMS_RATES_KES.abstractionPermit + EIMS_RATES_KES.countyFees + (needsNema ? EIMS_RATES_KES.nemaReport : 0);
  const tenderPermitCost = Math.round(permitKES / KES_PER_USD);
  // The tender is named only on a tender project (a private project is never priced at it).
  // 2026-12-03: the tender's "WRA drilling permit" KSh 80,000 is a tender BOQ item, not a
  // statutory fee: the WRA authorisation to drill (Form WRA 004) is Nil under LN 58/2025.
  const permitNote = `tender permits item "WRA drilling permit" KSh 80,000 (a tender BOQ line, not a statutory fee: the WRA authorisation to drill, Form WRA 004, is Nil under LN 58 of 2025) + abstraction permit KSh 30,000 + county fees KSh 25,000${needsNema ? ' + NEMA report KSh 105,000 (institutional/commercial yield)' : ''}${isTender ? ` (${EIMS_RATES_KES.source})` : ''}`;
  // Completion works the tender prices separately: gravel pack, 12 h
  // development, 24 h test pumping, laboratory water test, cap and site finishing.
  const gravelTons = Math.max(1, Math.round(depthVal * EIMS_RATES_KES.gravelTonsPerMetre));
  const completionKES = gravelTons * EIMS_RATES_KES.gravelPackPerTon
    + EIMS_RATES_KES.developmentPerHour * EIMS_RATES_KES.developmentHours
    + EIMS_RATES_KES.testPumpingPerHour * EIMS_RATES_KES.testPumpingHours
    + EIMS_RATES_KES.waterQualityLab + EIMS_RATES_KES.capAndSiteFinishing;
  const completionCost = Math.round(completionKES / KES_PER_USD);
  const completionNote = `Gravel pack ${gravelTons} t x KSh 6,500, development 12 h x KSh 12,500, 24 h test pumping x KSh 9,500, laboratory water test KSh 28,000, cap and site finishing KSh 85,000${isTender ? ` (${EIMS_RATES_KES.source})` : ''}`;
  // 2026-11-26 (real-project test D4): the contingency reads the SAME rock
  // classification as the drilling rate above (it used to test the soil type,
  // so a basalt hole priced at the hard-rock rate got the 15% soft contingency
  // when the soil was "unknown"). No classified rock type: the conservative 25%.
  const rockClass = rockClassForCost((result as any).rockClassification?.primaryRockType);
  const isHardRock = rockClass === 'hard';
  const rockTypeUnknown = rockClass === 'unknown';
  const contingencyRate = isHardRock || rockTypeUnknown ? 0.25 : 0.15;
  const rockType = (result as any).rockClassification?.primaryRockType as string | undefined;
  // ONE cost model (2026-11-26, management): the subtotal, contingency (rate,
  // base and amount) and total are those of the priced lines, the same figures
  // the screen and every export show. Items still to quote are not in them.
  const _cs = costSourcing({
    surveyCost: tenderSurveyCost, permitCost: tenderPermitCost, permitNote, permitKES, needsNema,
    depthVal, drillMethod, drillingCost, rockType, isHardRock, rockTypeUnknown,
    mobilisationCost, casingCost, blindCasingLen, screenCost, gravelTons,
    pumpCost, installCost, solarCost, solarKW, wqTreatmentCost, needsRO, defluoridationCost,
    screenLength, pumpKW, corrosionResistantCasing: !!isCorrosive,
    contingencyRate, pricing,
  });
  const lineUSD = (k: string) => { const l = _cs.lines.find((x) => x.key === k); return l && l.kes != null ? l.usd : 0; };
  const surveyCost = lineUSD('survey');
  const permitCost = lineUSD('permits');
  const subtotalCost = _cs.sourcedSubtotal;
  const contingency = _cs.sourcedContingency;
  const totalCost = _cs.sourcedTotal;
  const annualMaintenance = Math.round(totalCost * 0.045);
  // ONE annual O&M definition used EVERYWHERE (re-audit #6). The recurring
  // defluoridation media ($/yr) is a real operating cost separate from the 4.5%
  // maintenance rate; omitting it from the "steady net return" but including it
  // in the scenario table produced the $450 discrepancy (-$193 vs -$643).
  // Desalination running cost (2026-10-30 re-audit: a salty borehole "paid
  // back in 6 years" as if every m³ were sellable). Brackish RO recovers about
  // 55% as product water at TDS 3,000+ (about 70% below that) and costs about
  // $0.40 per m³ of product for energy, membranes and chemicals.
  const roRecovery = needsRO ? (_tds >= 3000 ? 0.55 : 0.7) : 1;
  // Membranes and chemicals (~$0.3-0.4/m³) plus 1-2 kWh/m³ of power at ~$0.2/kWh.
  const roOpexPerM3 = needsRO ? (_tds >= 3000 ? 0.75 : 0.55) : 0;
  const annualOM = annualMaintenance + annualDefluoridation;

  // Realistic revenue model: solar pump ~6 h/day (hand pump: ~4 h/day of
  // realistic manual pumping), ~300 operating days/yr, $0.80/m3 rural tariff,
  // utilization ramp 60/75/85%. AUDIT FIX (2026-07-16): pumping hours must
  // describe the machine actually in the BOQ.
  const pumpHoursPerDay = isHandPump ? 4 : 6;
  const operatingDaysPerYear = 300;
  const waterTariffPerM3 = 0.80;
  // Only the product water is sold when RO is needed; its cost per m³ comes off the tariff.
  const dailyWaterM3 = yieldVal * pumpHoursPerDay * roRecovery;
  const maxAnnualRevenue = Math.round(dailyWaterM3 * operatingDaysPerYear * (waterTariffPerM3 - roOpexPerM3));
  const yr1Utilization = 0.60, yr2Utilization = 0.75, yr3PlusUtilization = 0.85;
  const yr1Revenue = Math.round(maxAnnualRevenue * yr1Utilization);
  const yr3Revenue = Math.round(maxAnnualRevenue * yr3PlusUtilization);
  const baseAnnualRevenue = yr3Revenue;
  const netAnnual = baseAnnualRevenue - annualOM;

  const projectYears = 20;
  const cashFlows: number[] = [-totalCost];
  for (let t = 1; t <= projectYears; t++) {
    const util = t === 1 ? yr1Utilization : t === 2 ? yr2Utilization : yr3PlusUtilization;
    cashFlows.push(Math.round(maxAnnualRevenue * util) - annualOM);
  }
  const npvAt = (rate: number) => {
    let npv = 0;
    for (let t = 0; t < cashFlows.length; t++) npv += cashFlows[t] / Math.pow(1 + rate, t);
    return npv;
  };
  const npvLowBound = npvAt(-0.5);
  const npvHighBound = npvAt(3.0);
  let irr: number;
  if (npvLowBound <= 0 && npvHighBound <= 0) {
    irr = -999;
  } else if (npvLowBound > 0 && npvHighBound > 0) {
    irr = 999;
  } else {
    let irrLow = -0.5, irrHigh = 3.0;
    for (let iter = 0; iter < 100; iter++) {
      const mid = (irrLow + irrHigh) / 2;
      if (npvAt(mid) > 0) irrLow = mid; else irrHigh = mid;
      if (Math.abs(irrHigh - irrLow) < 0.0001) break;
    }
    irr = Math.round(((irrLow + irrHigh) / 2) * 100);
  }
  let cumCF = -totalCost;
  let paybackMonths = -1;
  // No payback for a site the verdict calls unfavourable (2026-10-30 audit:
  // Garissa, UNFAVOURABLE at TDS 8,495, "paid for itself in 6.1 years").
  const paybackWithheld = /^UNFAVOURABLE/.test(finalVerdict(result).verdict);
  for (let t = 1; t <= projectYears && !paybackWithheld; t++) {
    cumCF += cashFlows[t];
    if (cumCF >= 0) {
      const prevCum = cumCF - cashFlows[t];
      const monthsInYear = Math.round(((-prevCum) / cashFlows[t]) * 12);
      paybackMonths = (t - 1) * 12 + monthsInYear;
      break;
    }
  }
  const discountRate = 0.10;
  let npv10 = 0;
  for (let t = 0; t < cashFlows.length; t++) npv10 += cashFlows[t] / Math.pow(1 + discountRate, t);
  const npv10Rounded = Math.round(npv10);

  return {
    depthVal, yieldVal, soilType, cpm, drillingCost, mobilisationCost, casingCost, casingNote, blindCasingLen,
    screenLength, screenCost, screenNote, pumpKW, pumpHead, pumpCost, pumpNote, corrosionResistantCasing: !!isCorrosive,
    installCost, solarKW, solarCost, isHandPump, wqTreatmentCost, needsRO, salinityUnpriced, fluorideUnpriced, roDailyM3, fluorideVal,
    defluoridationCost, annualDefluoridation, subtotalCost, isHardRock, rockTypeUnknown,
    // 2026-11-26 (management decision C): the pricing category and the verified
    // project quotations stored with this result; the rock type the drilling
    // rate used; the tender's permit total in KSh (used only under a tender).
    pricing, rockType, permitKES, needsNema,
    subtotalKES: _cs.sourcedSubtotalKES, contingencyKES: _cs.sourcedContingencyKES, totalKES: _cs.sourcedTotalKES,
    contingencyRate, contingency, totalCost, annualMaintenance, annualOM,
    pumpHoursPerDay, operatingDaysPerYear, waterTariffPerM3, dailyWaterM3,
    maxAnnualRevenue, yr1Utilization, yr2Utilization, yr3PlusUtilization,
    yr1Revenue, yr3Revenue, baseAnnualRevenue, netAnnual, cashFlows,
    irr, paybackMonths, npv10Rounded, roRecovery, roOpexPerM3, paybackWithheld,
    // Kenya market calibration (July 2026)
    drillMethod, surveyCost, permitCost, permitNote, completionCost, completionNote, gravelTons,
    kesPerUsd: KES_PER_USD,
    kes: fmtKESm,
    cpmKES: Math.round((cpm * KES_PER_USD) / 100) * 100,
  };
}
