/**
 * ONE water-quality status for the screen and every export (re-review of f89698e8, BLOCKING 3,
 * 2026-11-25). A potability or treatment conclusion exists only with a laboratory result (the
 * entered lab analysis, or a calibration from one). Before, the full PDF's executive line printed
 * "WATER QUALITY POTABLE (modelled)" while the screen said "Not known: needs a laboratory test".
 */
export function hasLabWaterResult(result: any): boolean {
  return !!(result?.calibrationResult?.calibratedWaterQuality || result?.fieldData?.labWaterAnalysis);
}

export interface WaterQualityStatus {
  known: boolean;
  /** The potability line, as on the screen. */
  potability: string;
  /** NOT KNOWN | NO | YES */
  treatment: 'NOT KNOWN' | 'NO' | 'YES';
  treatmentNote: string;
  /** Short form for a "Safe to drink" cell. */
  safeToDrink: string;
}

export const WQ_NEEDS_LAB = 'Not known: needs a laboratory test of a water sample';

/**
 * Review finding 5 (2026-12-03): the core panel without which drinking-water suitability is not
 * established, microbiology included. Interim rule until the WHO-based Phase 3 assessment.
 */
export const CORE_PANEL: readonly { key: string; name: string }[] = [
  { key: 'pH', name: 'pH' }, { key: 'tds', name: 'TDS' }, { key: 'fluoride', name: 'fluoride' }, { key: 'nitrate', name: 'nitrate' },
  { key: 'arsenic', name: 'arsenic' }, { key: 'iron', name: 'iron' }, { key: 'turbidity', name: 'turbidity' }, { key: 'coliform', name: 'coliform bacteria (microbiology)' },
];
export const NOT_ESTABLISHED = 'Drinking-water suitability not established';

/** Core-panel parameters the laboratory result does not give (all of them without a lab result). */
export function corePanelMissing(result: any): string[] {
  const lab = result?.fieldData?.labWaterAnalysis;
  return CORE_PANEL.filter((p) => !(lab && typeof lab[p.key] === 'number' && Number.isFinite(lab[p.key]))).map((p) => p.name);
}

export function waterQualityStatus(result: any): WaterQualityStatus {
  if (!hasLabWaterResult(result)) {
    return { known: false, potability: WQ_NEEDS_LAB, treatment: 'NOT KNOWN', treatmentNote: 'Needs a laboratory test of a water sample (modelled water quality only)', safeToDrink: 'NOT KNOWN (needs a laboratory test)' };
  }
  const ok = !!result?.waterQuality?.isPotable;
  if (!ok) return { known: true, potability: 'Treatment required (laboratory result)', treatment: 'YES', treatmentNote: 'Per the laboratory result', safeToDrink: 'NO without treatment (laboratory result)' };
  // Re-review S2 (finding 5 on every surface): a passing result states nothing about suitability
  // until the full core panel, microbiology included, was tested.
  const missing = corePanelMissing(result);
  if (missing.length) {
    return { known: true, potability: `${NOT_ESTABLISHED} (not tested: ${missing.join(', ')})`, treatment: 'NOT KNOWN', treatmentNote: `Needs the full core panel; not tested: ${missing.join(', ')}`, safeToDrink: `${NOT_ESTABLISHED.toUpperCase()} (core panel incomplete; not tested: ${missing.join(', ')})` };
  }
  return { known: true, potability: 'Meets the guideline values on the parameters the laboratory tested', treatment: 'NO', treatmentNote: 'Disinfection only (standard)', safeToDrink: 'YES on the parameters the laboratory tested (full core panel, microbiology included)' };
}
