/**
 * Quotation Audit engine (audit 2026-12-06, C5).
 *
 * The old tool audited one built-in sample only (no inputs), priced a NEW Cummins 250 kVA at a
 * "catalogue" KES 4.95 M, offered "Premium / Budget" alternatives at ×1.18 / ×0.82 of the total
 * with Cummins/Caterpillar and 12/6-month warranties, missed the sample's own undersized cable
 * (4 × 95 mm² on a 250 kVA set, 361 A) and ignored quantity in the labour ratio. All withdrawn.
 *
 * Now the user's own lines are audited for ENGINEERING CONSISTENCY and COMPLETENESS:
 *  - generator kVA/kW against the design load (sets are rated at 0.8 pf, ISO 8528-1);
 *  - generator full-load current I = kVA × 1000 ÷ (√3 × 400 V) (or ÷ 230 V single-phase);
 *  - cable current rating: the cable maker's rating the user enters, or the repo's IEC 60364-5-52
 *    method B1 PVC tables (components/solar/acCableSizing.ts, to 95 mm²) × the ambient factor
 *    (lib/solar/cableCorrections, 40 °C assumed when not entered). For XLPE cable without an entered
 *    rating the PVC figure is only a lower bound, so exceeding it is a "confirm" warning, not a fail;
 *  - protective device coordination I_B ≤ I_n ≤ I_z (IEC 60364-4-43), ATS rating ≥ set current;
 *  - battery voltage against the inverter's DC voltage, lithium without a BMS;
 *  - missing scope, depending on what the quote contains;
 *  - vague or unverifiable wording; labour share (quantity × price);
 *  - prices only against the sourced, dated, indicative market rows (lib/hub/marketCheck.ts).
 * No alternatives, no invented prices, no brand recommendations.
 */
import { CABLE_B1_THREE_LOADED, CABLE_B1_TWO_LOADED } from '@/components/solar/acCableSizing';
import { resolveConditions } from '@/lib/solar/cableCorrections';
import { batteryVoltageCheck, isLithium, type Chemistry } from '@/lib/hub/verifier';
import { priceCheck, type PriceCheck } from '@/lib/hub/marketCheck';

export type Severity = 'danger' | 'warning' | 'info' | 'success';
export type Scope =
  | 'generator' | 'ats' | 'tank' | 'cable' | 'breaker' | 'switchgear' | 'earthing' | 'spd'
  | 'inverter' | 'battery' | 'bms' | 'pv-module' | 'mounting' | 'combiner' | 'ups' | 'bypass'
  | 'labour' | 'warranty' | 'accessories' | 'other';

export const SCOPE_LABEL: Record<Scope, string> = {
  generator: 'Generator', ats: 'ATS / changeover', tank: 'Fuel tank', cable: 'Cable', breaker: 'Breaker / fuse',
  switchgear: 'Switchgear / distribution', earthing: 'Earthing', spd: 'Surge protection (SPD)', inverter: 'Inverter',
  battery: 'Battery', bms: 'BMS', 'pv-module': 'PV module', mounting: 'Mounting / racking', combiner: 'PV combiner / DC isolator',
  ups: 'UPS', bypass: 'Maintenance bypass', labour: 'Labour / commissioning', warranty: 'Warranty', accessories: 'Accessories', other: 'Other',
};

/** Rated power factor of a generating set: kW = kVA × 0.8 (ISO 8528-1). */
export const GEN_PF = 0.8;

export interface AuditLine {
  id: string;
  ref: string;
  description: string;
  scope: Scope;
  qty: number;
  unit: string;
  unitPriceKes: number | null;
  /** Generator / UPS / inverter rating. */
  kva?: number | null;
  kw?: number | null;
  /** Breaker, ATS or fuse rating, A. */
  ratedA?: number | null;
  /** Cable: conductor size, circuit type, insulation, the maker's current rating if known, design current. */
  csaMm2?: number | null;
  circuit?: '3ph' | '1ph' | 'dc';
  insulation?: 'PVC' | 'XLPE';
  cableRatedA?: number | null;
  designA?: number | null;
  /** Breaker: the ref of the cable it protects. */
  protectsRef?: string;
  /** Battery / inverter. */
  unitV?: number | null;
  unitAh?: number | null;
  chemistry?: Chemistry;
  dcV?: number | null;
  inverterType?: 'hybrid' | 'off-grid' | 'grid-tie' | 'unknown';
  panelW?: number | null;
}

export interface AuditProject {
  /** 400 = three-phase 400 V, 230 = single-phase. */
  systemV: 400 | 230;
  designLoadKw: number | null;
  loadPf: number;
  ambientC: number | null;
}

export interface AuditFinding { ref: string; severity: Severity; rule: string; detail: string }
export interface ScopeRow { scope: Scope; present: boolean; severity: Exclude<Severity, 'success'>; reason: string }

const fin = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const pos = (x: unknown): x is number => fin(x) && x > 0;

export const VAGUE_PATTERNS: RegExp[] = [/\bas\s+per\s+(site|spec)\b/i, /\bto\s+suit\b/i, /\ballowance\b/i, /\bmiscellaneous\b/i, /\bsundries?\b/i, /\betc\.?(?=\s|$)/i, /\blump\s*sum\b/i, /\bprovisional\b/i];
export const MISLEADING_PATTERNS: Array<{ re: RegExp; reason: string }> = [
  { re: /\boriginal\b/i, reason: '"Original": ask for the manufacturer’s documents and serial numbers.' },
  { re: /\bgenuine\b/i, reason: '"Genuine": ask for proof of supply from an authorised dealer.' },
  { re: /\bequivalent\b/i, reason: '"Equivalent": ask for the exact substitute model and its data sheet.' },
  { re: /\bbrand\s*new\b/i, reason: '"Brand new": ask for the serial number and the manufacture date.' },
  { re: /\b(lifetime|forever)\b/i, reason: 'Open-ended warranty: ask for the written warranty terms.' },
  { re: /\bup\s*to\b/i, reason: '"Up to": ask for the minimum guaranteed value.' },
];

/** Full-load current of a set: three-phase kVA × 1000 ÷ (√3 × 400 V); single-phase ÷ 230 V. 250 kVA → 360.8 A. */
export function generatorCurrentA(kva: number, systemV: 400 | 230): number {
  return systemV === 400 ? (kva * 1000) / (Math.sqrt(3) * 400) : (kva * 1000) / 230;
}

/**
 * The cable's current rating Iz for the check, with how it was found:
 *  - 'maker': the rating the user entered from the cable maker (used as given);
 *  - 'pvc-table': IEC 60364-5-52 method B1 PVC table × Ca (exact for PVC; a LOWER BOUND for XLPE);
 *  - null: size not in the table (above 95 mm²) and no rating entered.
 */
export function cableRating(l: AuditLine, ambientC: number | null): { izA: number; basis: 'maker' | 'pvc-table'; text: string } | null {
  if (pos(l.cableRatedA)) return { izA: l.cableRatedA, basis: 'maker', text: `${l.cableRatedA} A (your entry from the cable maker’s data)` };
  if (!pos(l.csaMm2)) return null;
  // No circuit given: three-phase, the same default the design-current check uses (review 2026-12-06).
  const threePhase = (l.circuit ?? '3ph') === '3ph';
  const table = threePhase ? CABLE_B1_THREE_LOADED : CABLE_B1_TWO_LOADED;
  const row = table.find(([mm2]) => mm2 === l.csaMm2);
  if (!row) return null;
  const cond = resolveConditions({ ambientC: fin(ambientC) ? ambientC : undefined });
  if (cond.ca === undefined) return null;
  const izA = row[1] * cond.ca;
  return { izA, basis: 'pvc-table', text: `${row[1]} A (method B1, PVC, ${threePhase ? 'three' : 'two'} loaded conductors) × Ca ${cond.ca.toFixed(2)} (${cond.ambientAssumed ? `assumed ${cond.ambientC} °C` : `${cond.ambientC} °C`}) = ${izA.toFixed(0)} A` };
}

export interface AuditResult {
  findings: AuditFinding[];
  scope: ScopeRow[];
  totalKes: number;
  unpricedLines: number;
  labourSharePct: number | null;
  generatorKva: number;
  generatorA: number | null;
  prices: Array<{ ref: string; check: PriceCheck }>;
}

export function auditQuote(linesIn: AuditLine[], p: AuditProject): AuditResult {
  const f: AuditFinding[] = [];
  const lines = linesIn.filter((l) => fin(l.qty) && l.qty > 0);
  const has = (s: Scope) => lines.some((l) => l.scope === s);
  const pf = fin(p.loadPf) && p.loadPf >= 0.5 && p.loadPf <= 1 ? p.loadPf : 0.8;
  const V: 400 | 230 = p.systemV === 230 ? 230 : 400;

  // Totals and labour share (quantity × price; the old ratio ignored quantity).
  const priced = lines.filter((l) => fin(l.unitPriceKes) && (l.unitPriceKes as number) >= 0);
  const totalKes = priced.reduce((t, l) => t + (l.unitPriceKes as number) * l.qty, 0);
  const unpricedLines = lines.length - priced.length;
  const labourKes = priced.filter((l) => l.scope === 'labour').reduce((t, l) => t + (l.unitPriceKes as number) * l.qty, 0);
  const labourSharePct = totalKes > 0 && has('labour') ? (labourKes / totalKes) * 100 : null;
  if (unpricedLines > 0) f.push({ ref: '—', severity: 'info', rule: 'Lines without a price', detail: `${unpricedLines} line(s) have no price; ask for every item to be priced or marked "included".` });
  if (labourSharePct !== null) f.push({ ref: '—', severity: 'info', rule: 'Labour share', detail: `Labour and commissioning are ${labourSharePct.toFixed(1)} % of the priced total. Ask for it itemised (days, people, tests) so it can be compared.` });

  // Generators: kVA/kW against the design load; full-load current.
  const gens = lines.filter((l) => l.scope === 'generator' && pos(l.kva));
  const generatorKva = gens.reduce((t, l) => t + (l.kva as number) * l.qty, 0);
  const generatorA = generatorKva > 0 ? generatorCurrentA(generatorKva, V) : null;
  if (lines.some((l) => l.scope === 'generator' && !pos(l.kva))) f.push({ ref: '—', severity: 'warning', rule: 'Generator rating missing', detail: 'Enter the kVA rating of each generator line (prime or standby as quoted).' });
  if (generatorKva > 0 && pos(p.designLoadKw)) {
    const kwCap = generatorKva * GEN_PF;
    const kvaNeed = p.designLoadKw / pf;
    if (kwCap < p.designLoadKw) f.push({ ref: '—', severity: 'danger', rule: 'Generator kW below the design load', detail: `${generatorKva} kVA × ${GEN_PF} (rated power factor) = ${kwCap.toFixed(0)} kW < ${p.designLoadKw} kW design load.` });
    else if (generatorKva < kvaNeed) f.push({ ref: '—', severity: 'danger', rule: 'Generator kVA below the design load', detail: `${p.designLoadKw} kW at pf ${pf} needs ${kvaNeed.toFixed(0)} kVA; ${generatorKva} kVA quoted.` });
    else f.push({ ref: '—', severity: 'success', rule: 'Generator rating covers the design load', detail: `${generatorKva} kVA (${kwCap.toFixed(0)} kW at 0.8 pf) for ${p.designLoadKw} kW at pf ${pf} (${kvaNeed.toFixed(0)} kVA). Site derating for altitude and temperature is not included: check it in Smart Sizing.` });
  }
  if (generatorKva > 0 && gens.length > 0 && gens.reduce((t, l) => t + l.qty, 0) > 1) f.push({ ref: '—', severity: 'info', rule: 'Several generators', detail: 'The sets’ kVA are added as if they share the load in parallel. If one is standby for the other, check one set against the load.' });

  // Cables: current rating against the design current.
  const cableIz = new Map<string, { izA: number; basis: 'maker' | 'pvc-table'; insulation?: string }>();
  for (const c of lines.filter((l) => l.scope === 'cable')) {
    const designA = pos(c.designA) ? c.designA : generatorA !== null && (c.circuit ?? '3ph') === (V === 400 ? '3ph' : '1ph') ? generatorA : null;
    const designBasis = pos(c.designA) ? 'your design current' : 'the generator full-load current (assumed: this cable carries the set’s output)';
    const r = cableRating(c, p.ambientC);
    if (r) cableIz.set(c.ref, { ...r, insulation: c.insulation });
    if (designA === null) { f.push({ ref: c.ref, severity: 'info', rule: 'Cable not checked', detail: 'Enter the design current this cable carries (A) to check its size.' }); continue; }
    if (!r) { f.push({ ref: c.ref, severity: 'info', rule: 'Cable rating unknown', detail: `Enter the cable maker’s current rating for the installation method; the built-in PVC table covers ${CABLE_B1_THREE_LOADED[0][0]}–${CABLE_B1_THREE_LOADED[CABLE_B1_THREE_LOADED.length - 1][0]} mm² only. Design current ${designA.toFixed(0)} A (${designBasis}).` }); continue; }
    if (designA <= r.izA) f.push({ ref: c.ref, severity: 'success', rule: 'Cable rating covers the design current', detail: `${designA.toFixed(0)} A (${designBasis}) ≤ ${r.text}. Voltage drop and grouping are not checked here.` });
    else if (r.basis === 'pvc-table' && c.insulation === 'XLPE') f.push({ ref: c.ref, severity: 'warning', rule: 'Cable may be too small: confirm its rating', detail: `${designA.toFixed(0)} A (${designBasis}) is above the PVC rating ${r.text}. XLPE cable rates higher than PVC, but by less than this in most installations: ask the supplier for the cable maker’s rating at the installation method and enter it.` });
    else f.push({ ref: c.ref, severity: 'danger', rule: 'Cable too small for the design current', detail: `${designA.toFixed(0)} A (${designBasis}) > ${r.text}. The cable would overheat.` });
  }

  // Breakers / ATS: I_B ≤ I_n ≤ I_z.
  for (const b of lines.filter((l) => (l.scope === 'breaker' || l.scope === 'ats') && pos(l.ratedA))) {
    const In = b.ratedA as number;
    const IB = pos(b.designA) ? b.designA : generatorA;
    if (IB !== null && In < IB) f.push({ ref: b.ref, severity: 'danger', rule: b.scope === 'ats' ? 'ATS rated below the supply current' : 'Breaker below the design current', detail: `${In} A < ${IB.toFixed(0)} A (${pos(b.designA) ? 'your design current' : 'generator full-load current'}). It will trip or overheat at full load.` });
    else if (IB !== null) f.push({ ref: b.ref, severity: 'success', rule: b.scope === 'ats' ? 'ATS rating covers the supply current' : 'Breaker covers the design current', detail: `${In} A ≥ ${IB.toFixed(0)} A.` });
    const cab = b.protectsRef ? cableIz.get(b.protectsRef) : undefined;
    if (b.protectsRef && !cab) f.push({ ref: b.ref, severity: 'info', rule: 'Breaker–cable coordination not checked', detail: `The rating of cable ${b.protectsRef} is not known; enter its size or the maker’s rating.` });
    if (cab && In > cab.izA) {
      const lower = cab.basis === 'pvc-table' && cab.insulation === 'XLPE';
      f.push({ ref: b.ref, severity: lower ? 'warning' : 'danger', rule: 'Breaker larger than the cable it protects', detail: `I_n ${In} A > cable rating ${cab.izA.toFixed(0)} A (${b.protectsRef})${lower ? ', the PVC lower bound for this XLPE cable: confirm the maker’s rating' : ': the cable is not protected against overload'}.` });
    }
  }
  if (has('ats') && generatorA !== null && lines.some((l) => l.scope === 'ats' && !pos(l.ratedA))) f.push({ ref: '—', severity: 'info', rule: 'ATS rating missing', detail: `Enter the ATS current rating; the generator full-load current is ${generatorA.toFixed(0)} A.` });

  // Batteries and inverters.
  const invs = lines.filter((l) => l.scope === 'inverter');
  for (const b of lines.filter((l) => l.scope === 'battery')) {
    const chem: Chemistry = b.chemistry ?? 'lfp';
    if (isLithium(chem) && !has('bms') && !/\bbms\b|battery management/i.test(b.description)) f.push({ ref: b.ref, severity: 'warning', rule: 'BMS not shown for a lithium battery', detail: 'Ask for written confirmation that the battery has a BMS and that it communicates with the inverter.' });
    for (const inv of invs) {
      if (!pos(inv.dcV) || !pos(b.unitV)) continue;
      const c = batteryVoltageCheck(inv.dcV, b.unitV, b.qty);
      f.push(c.ok ? { ref: b.ref, severity: 'success', rule: 'Battery voltage matches the inverter', detail: c.text } : { ref: b.ref, severity: 'danger', rule: 'Battery voltage does not match the inverter', detail: c.text });
    }
  }
  if (pos(p.designLoadKw)) {
    const invKw = invs.reduce((t, l) => t + (pos(l.kw) ? l.kw : pos(l.kva) ? l.kva * pf : 0) * l.qty, 0);
    if (invs.length > 0 && invKw > 0 && invKw < p.designLoadKw && generatorKva === 0) f.push({ ref: '—', severity: 'warning', rule: 'Inverter below the design load', detail: `${invKw.toFixed(1)} kW of inverter (kVA × pf ${pf}) for a ${p.designLoadKw} kW design load.` });
  }

  // Scope coverage, depending on what the quote contains.
  const scope: ScopeRow[] = [];
  const need = (s: Scope, when: boolean, severity: ScopeRow['severity'], reason: string) => { if (when) scope.push({ scope: s, present: has(s), severity, reason }); };
  const gen = has('generator'), pv = has('pv-module'), bat = has('battery'), ups = has('ups'), inv = has('inverter');
  const lithium = lines.some((l) => l.scope === 'battery' && isLithium(l.chemistry ?? 'lfp'));
  need('ats', gen, 'danger', 'A standby generator needs an ATS or a changeover switch so it can never back-feed the utility supply.');
  need('tank', gen, 'info', 'No fuel tank line: confirm the base tank size and hours of running it gives.');
  need('cable', gen || pv || bat || ups || inv, 'warning', 'No cable line: confirm the size and length of every power cable are included.');
  need('switchgear', gen || ups || inv, 'warning', 'No distribution or switchgear line: confirm where the new supply connects and how it is protected.');
  need('earthing', true, 'danger', 'No earthing line: earthing and bonding are life-safety items.');
  need('spd', gen || pv || inv || ups, 'warning', 'No surge protection line.');
  need('bms', lithium && !lines.some((l) => /\bbms\b|battery management/i.test(l.description)), 'warning', 'Lithium batteries need a BMS; confirm it is built in.');
  need('combiner', pv, 'warning', 'No PV combiner box or DC isolator line.');
  need('mounting', pv, 'warning', 'No mounting / racking line for the panels.');
  need('bypass', ups, 'info', 'No maintenance bypass: the UPS cannot be serviced without switching the load off.');
  need('labour', true, 'warning', 'No installation and commissioning line.');
  need('warranty', true, 'warning', 'No warranty line: ask for the term in writing and who honours it.');
  for (const s of scope) if (!s.present) f.push({ ref: '—', severity: s.severity, rule: `Missing: ${SCOPE_LABEL[s.scope]}`, detail: s.reason });

  // Wording.
  for (const l of lines) {
    const vague = VAGUE_PATTERNS.find((re) => re.test(l.description));
    if (vague) f.push({ ref: l.ref, severity: 'warning', rule: 'Vague line', detail: `"${l.description}" does not say exactly what is supplied. Ask for it itemised.` });
    for (const m of MISLEADING_PATTERNS) if (m.re.test(l.description)) f.push({ ref: l.ref, severity: 'warning', rule: 'Claim needs evidence', detail: m.reason });
  }

  // Prices: sourced, dated, indicative references only.
  const prices: AuditResult['prices'] = [];
  for (const l of lines) {
    const cat = l.scope === 'pv-module' ? 'panel' : l.scope;
    const pc = priceCheck({ category: cat, unitPriceKes: l.unitPriceKes, panelW: l.panelW, chemistry: l.chemistry, unitV: l.unitV, unitAh: l.unitAh, inverterKw: l.kw, inverterType: l.inverterType, dcV: l.dcV });
    if (!pc) continue;
    prices.push({ ref: l.ref, check: pc });
    if (pc.position === 'above' || pc.position === 'below') f.push({ ref: l.ref, severity: 'info', rule: `Price ${pc.position} the indicative market range`, detail: pc.text });
  }

  const order: Record<Severity, number> = { danger: 0, warning: 1, info: 2, success: 3 };
  f.sort((a, b) => order[a.severity] - order[b.severity]);
  return { findings: f, scope, totalKes, unpricedLines, labourSharePct, generatorKva, generatorA, prices };
}

/* ───────────────────────── pasted quote text ───────────────────────── */

const num = (s: string | undefined) => {
  if (s === undefined) return null;
  const n = Number(s.replace(/[,\s]/g, '').replace(/^KES|^KSH|^Ksh/i, ''));
  return Number.isFinite(n) ? n : null;
};

/** Best guess of the scope from the description; the user can change it. */
export function guessScope(d: string): Scope {
  const t = d.toLowerCase();
  if (/\bats\b|changeover|transfer switch/.test(t)) return 'ats';
  if (/generat|genset|\bkva\b.*(diesel|prime|standby)|diesel.*\bkva\b/.test(t)) return 'generator';
  if (/\bups\b/.test(t)) return 'ups';
  if (/bypass/.test(t)) return 'bypass';
  if (/inverter/.test(t)) return 'inverter';
  if (/\bbms\b|battery management/.test(t)) return 'bms';
  if (/batter|lifepo|lfp|\bagm\b|\bah\b/.test(t)) return 'battery';
  if (/panel|module|\bpv\b/.test(t) && !/distribution/.test(t)) return 'pv-module';
  if (/combiner|dc isolator/.test(t)) return 'combiner';
  if (/mount|rack|rail/.test(t)) return 'mounting';
  if (/cable|wire|mm²|mm2/.test(t)) return 'cable';
  if (/mccb|mcb|breaker|fuse|rcbo|rccb/.test(t)) return 'breaker';
  if (/\bspd\b|surge/.test(t)) return 'spd';
  if (/earth|ground rod|bonding/.test(t)) return 'earthing';
  if (/tank/.test(t)) return 'tank';
  if (/distribution|switchgear|\bdb\b|panel board|busbar/.test(t)) return 'switchgear';
  if (/labour|labor|install|commission|transport/.test(t)) return 'labour';
  if (/warrant/.test(t)) return 'warranty';
  if (/lug|gland|sundr|accessor|label/.test(t)) return 'accessories';
  return 'other';
}

/** Ratings read from the description, where written plainly ("250 kVA", "4×95 mm²", "400 A", "48 V", "200 Ah", "550 W", "5 kW"). */
export function readRatings(d: string): Partial<AuditLine> {
  const g = (re: RegExp) => { const m = d.match(re); return m ? Number(m[1]) : null; };
  const out: Partial<AuditLine> = {};
  const kva = g(/(\d+(?:\.\d+)?)\s*kva\b/i); if (kva) out.kva = kva;
  const kw = g(/(\d+(?:\.\d+)?)\s*kw\b(?!h)/i); if (kw) out.kw = kw;
  const mm2 = g(/(?:\d+\s*[x×]\s*)?(\d+(?:\.\d+)?)\s*(?:mm²|mm2|sq\.?\s*mm)/i); if (mm2) out.csaMm2 = mm2;
  const a = g(/(\d+(?:\.\d+)?)\s*a\b(?!h)/i); if (a) out.ratedA = a;
  const ah = g(/(\d+(?:\.\d+)?)\s*ah\b/i); if (ah) out.unitAh = ah;
  const v = g(/(\d+(?:\.\d+)?)\s*v\b/i); if (v) out.unitV = v;
  const w = g(/(\d{3})\s*w(?:p|att)?\b/i); if (w) out.panelW = w;
  if (/xlpe/i.test(d)) out.insulation = 'XLPE'; else if (/pvc/i.test(d)) out.insulation = 'PVC';
  if (/lifepo|\blfp\b|lithium/i.test(d)) out.chemistry = 'lfp'; else if (/\bagm\b/i.test(d)) out.chemistry = 'agm'; else if (/\bgel\b/i.test(d)) out.chemistry = 'gel';
  if (/\b4\s*[x×]|\b3\.5\s*core|\b4\s*core|three[- ]phase|3[- ]?ph/i.test(d)) out.circuit = '3ph';
  return out;
}

/**
 * Lines pasted from a spreadsheet or typed: one item per line, columns separated by TAB or "|":
 *   description | qty | unit | unit price (KES)
 * Missing qty → 1; missing price → null (shown as "no price"). Header rows and blank lines are skipped.
 */
export function parseQuoteText(text: string): AuditLine[] {
  const out: AuditLine[] = [];
  const rows = String(text ?? '').split(/\r?\n/).map((r) => r.trim()).filter(Boolean);
  rows.forEach((row) => {
    const cols = (row.includes('\t') ? row.split('\t') : row.split('|')).map((c) => c.trim());
    const description = cols[0] ?? '';
    if (!description || /^(description|item)\b/i.test(description)) return;
    const qty = num(cols[1]);
    const price = num(cols[3]);
    const scope = guessScope(description);
    out.push({
      id: `p${out.length + 1}-${Math.abs(hash(row))}`,
      ref: `L${out.length + 1}`,
      description,
      scope,
      qty: qty !== null && qty > 0 ? qty : 1,
      unit: cols[2] || (scope === 'cable' ? 'm' : 'ea'),
      unitPriceKes: price !== null && price >= 0 ? price : null,
      ...readRatings(description),
    });
  });
  return out;
}

function hash(s: string): number { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; }

/**
 * Example quote (clearly labelled on screen): the old built-in sample without its "catalogue"
 * prices and without the brand name. It contains the undersized cable the old tool missed.
 */
export const EXAMPLE_QUOTE_TEXT = [
  'Diesel generator 250 kVA prime, sound-attenuated | 1 | ea | 5400000',
  'ATS 400 A, 4-pole, IP54 | 1 | ea | 480000',
  '4×95 mm² Cu XLPE cable, three-phase | 40 | m | 18500',
  'Bunded day tank 1,000 L | 1 | ea | 285000',
  'Installation, commissioning, T&C as per site allowance | 1 | lot | 1250000',
  'MCCB 400 A, Icu 50 kA | 2 | ea | 96000',
  'Original manufacturer warranty up to 12 months | 1 | ea | 0',
  'Miscellaneous sundries and accessories etc. | 1 | lot | 65000',
].join('\n');
