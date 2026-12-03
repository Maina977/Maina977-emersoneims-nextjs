/**
 * Official statutory fees for a borehole in Kenya (Pro upgrade, Phase 2 part 2, 2026-12-03).
 *
 * Copied from EmersonEIMS-proposals/aquascan-pro-upgrade-2026-12-03/permits.json and
 * KENYA-GROUNDWATER-PERMITS.md (verified 2026-12-03 against the gazette page images).
 * Paid by the client to the authority; never part of an EmersonEIMS price or total.
 * Nothing here grants or implies an approval.
 */
export const STATUTORY_VERIFIED_ON = '2026-12-03';

export const LN58 = 'The Water (Resources) Regulations, 2025, Legal Notice No. 58 of 2025 (Kenya Gazette Supplement No. 34, 7 March 2025)';
export const LN52 = 'Environmental Management and Co-ordination (Strategic and Integrated Environmental Assessments and Environmental Audits) Regulations, 2025, Legal Notice No. 52 of 2025 (Kenya Gazette Supplement No. 27, 28 February 2025)';

export const STATUTORY_DISCLAIMER = 'Official statutory fees are guidance only. They are paid by the client to the authority, are separate from EmersonEIMS prices, and are not approvals. AquaScan grants nothing.';

/** WRA authorisation to construct works (drill), Form WRA 004: Nil (LN 58/2025, Second Schedule Part A item 1). */
export const WRA_004_FEE_KES = 0;

export const WRA_CATEGORY_FEES = {
  /** WRA 001: assessment of application. */
  assessment: { A: 2000, B: 20000, C: 40000, D: 80000 },
  /** WRA 010: inspection and issuance of the water permit (5 years). */
  issuance: { A: 1000, B: 25000, C: 50000, D: 100000 },
  /** Inspection and renewal. */
  renewal: { A: 1000, B: 45000, C: 90000, D: 180000 },
} as const;

/** NEMA integrated EA licence: 0.1 % of project cost with a minimum by risk level (LN 52/2025, Fourth Schedule). */
export const NEMA_FEE = { percentOfProjectCost: 0.1, minimumKES: { low: 20000, medium: 50000, high: 100000 } } as const;
export const NEMA_TIER_UNVERIFIED = 'The NEMA risk tier for borehole drilling is UNVERIFIED: the current list (Legal Notice 31 of 2019) could not be read, so it is not known whether this borehole is low, medium or high risk, or whether all boreholes need the licence.';

export interface StatutoryRow { item: string; amount: string; source: string; verified: string }

const k = (n: number) => `KSh ${n.toLocaleString('en-KE')}`;
const cat = (o: Record<string, number>) => Object.entries(o).map(([c, v]) => `Category ${c} ${k(v)}`).join('; ');

/**
 * The statutory-fee rows. With an indicative project cost range, the NEMA line also shows what
 * 0.1 % of it is (the licence uses the certified project cost).
 */
export function statutoryFeeRows(projectCostKES: [number, number] | null = null): StatutoryRow[] {
  const v = `Verified ${STATUTORY_VERIFIED_ON}`;
  const nemaPct = projectCostKES
    ? ` 0.1 % of the indicative subtotal (${k(projectCostKES[0])}${projectCostKES[1] !== projectCostKES[0] ? `-${k(projectCostKES[1])}` : ''}) is ${k(Math.round(projectCostKES[0] * 0.001))}${projectCostKES[1] !== projectCostKES[0] ? `-${k(Math.round(projectCostKES[1] * 0.001))}` : ''}, so the minimum for the tier would apply unless the certified project cost is far higher.`
    : '';
  return [
    { item: 'WRA authorisation to construct works (drill), Form WRA 004', amount: 'Nil (no fee)', source: `${LN58}, Second Schedule Part A item 1 (p. 608). Extension of time: KSh 4,000.`, verified: v },
    { item: 'WRA groundwater application, Form WRA 001: assessment', amount: cat(WRA_CATEGORY_FEES.assessment), source: `${LN58}, Second Schedule. WRA decides the category case by case (reg. 8(3)); numeric thresholds are not in the Regulations (UNVERIFIED).`, verified: v },
    { item: 'WRA laboratory analysis with the groundwater application', amount: 'Physical-chemical KSh 5,000; biological KSh 3,500', source: `${LN58}, Second Schedule Part C (p. 613), note (a) to the application fees.`, verified: v },
    { item: 'WRA completion certificate, Form WRA 008 (completion record WRA 008A within 28 days)', amount: 'Nil (no fee)', source: `${LN58}, reg. 56 and reg. 29.`, verified: v },
    { item: 'WRA water permit, Form WRA 010: inspection and issuance (5 years)', amount: cat(WRA_CATEGORY_FEES.issuance), source: `${LN58}, Second Schedule. Renewal: ${cat(WRA_CATEGORY_FEES.renewal)}.`, verified: v },
    { item: 'NEMA EIA licence (integrated environmental assessment)', amount: `0.1 % of the project cost, minimum ${k(NEMA_FEE.minimumKES.low)} (low risk), ${k(NEMA_FEE.minimumKES.medium)} (medium) or ${k(NEMA_FEE.minimumKES.high)} (high)`, source: `${LN52}, Fourth Schedule. ${NEMA_TIER_UNVERIFIED}${nemaPct}`, verified: v },
    { item: 'Water use charges (after the permit)', amount: 'Domestic KSh 2.50/m³; public and livestock KSh 2/m³; commercial/industrial KSh 5-6/m³; irrigation KSh 2-2.5/m³', source: `${LN58}, Second Schedule Part B (p. 611); Categories B-D. Subject to a pending High Court petition (Nov 2026).`, verified: v },
    { item: 'County charges', amount: 'UNVERIFIED: confirm with your county', source: 'Set by each county Finance Act; none was read.', verified: v },
  ];
}
