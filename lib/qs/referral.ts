/**
 * Building Suite Pro: specialist referral brief (Stage 8 follow-up, 2026-12-11).
 *
 * For trades this tool measures but does not design (HVAC, below-ground drainage), the QS can hand a
 * specialist a written brief: what has been measured so far (with its trace), what the specialist must
 * design or confirm, and what is excluded. It is plain text, built in the browser, sent by the user.
 * The brief asks for the design; it does not size anything itself.
 */
import type { TradeLine } from './trades';
import { WORKS_CATALOGUES } from './works';

export const REFERRAL_VERSION = 'qs-referral 1.0.0 (2026-12-11)';

export type ReferralTrade = 'hvac' | 'drainage';

const ASKS: Record<ReferralTrade, { specialist: string; provide: string[] }> = {
  hvac: {
    specialist: 'a qualified mechanical (building services) engineer',
    provide: [
      'Cooling and heating load calculation for each space, with the design conditions used',
      'Equipment selection and schedule (capacities, electrical supply needed, weights for supports)',
      'Duct and pipe layouts with sizes, insulation and fittings, so they can be measured',
      'Controls description and the testing, balancing and commissioning requirements',
      'Builder’s work: holes, sleeves, plinths, supports and access panels',
    ],
  },
  drainage: {
    specialist: 'the drainage designer (civil or public-health engineer) and the county approving authority',
    provide: [
      'Drainage layout with pipe sizes, materials, gradients, invert and cover levels for every manhole',
      'Septic tank and soakaway (or treatment unit) design, sized from a percolation test on this site',
      'Manhole and inspection chamber details (size, construction, cover grade)',
      'Testing requirements (air or water test, CCTV) and the connection to any public sewer',
      'The county approval reference once granted',
    ],
  },
};

export function referralBrief(trade: ReferralTrade, lines: TradeLine[] | null, meta: { project: string; date: string; drawings?: string[] }): string {
  const a = ASKS[trade];
  const cat = WORKS_CATALOGUES[trade];
  const out: string[] = [
    `SPECIALIST REFERRAL — ${cat.trade}`,
    `Project: ${meta.project}`,
    `Date: ${meta.date}`,
    meta.drawings?.length ? `Drawings measured: ${meta.drawings.join('; ')}` : 'Drawings measured: (list the drawing numbers when sending)',
    '',
    `To: ${a.specialist}`,
    '',
    'Why this referral',
    cat.note ?? 'This trade needs a specialist design before it can be priced in full.',
    '',
    'Please provide',
    ...a.provide.map((p, i) => `  ${i + 1}. ${p}`),
    '',
    'Measured so far (draft quantities from the drawings; please confirm or correct)',
  ];
  if (lines?.length) for (const l of lines) out.push(`  ${l.code}  ${l.description}: ${l.quantity} ${l.unit}  [${l.formula}; ${l.inputs.join('; ')}]`);
  else out.push('  Nothing measured yet for this trade.');
  out.push('', 'Not measured by the quantity surveyor (to be designed, priced or confirmed by the specialist)', ...cat.notMeasured.map((x) => `  - ${x}`));
  out.push('', 'Please return the design drawings and schedules so the quantities can be re-measured from them.', '', `Prepared with Building Suite Pro (draft for QS review) · ${REFERRAL_VERSION}`);
  return out.join('\r\n') + '\r\n';
}
