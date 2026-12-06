'use client';

import * as React from 'react';
import Link from 'next/link';
import { Card, SectionHeading, SampleBadge, HubConnectStrip } from '@/components/hub/HubShell';
import ReportExportButtons from '@/components/hub/ReportExportButtons';
import { NumField, TextField, SelectField, FindingList, Readout, MethodList } from '@/components/hub/HubForm';
import type { ExportPayload } from '@/lib/hub/quoteExporters';
import {
  auditQuote, parseQuoteText, guessScope, readRatings, generatorCurrentA, EXAMPLE_QUOTE_TEXT, SCOPE_LABEL, GEN_PF,
  type AuditLine, type Scope,
} from '@/lib/hub/quoteAudit';
import { CHEMISTRY_LABEL, type Chemistry } from '@/lib/hub/verifier';
import { parseNumber, show, kes } from '@/lib/hub/num';

/**
 * Quotation Audit (rewritten 2026-12-06, audit C5).
 *
 * The customer pastes or types the lines of the quote they were given; lib/hub/quoteAudit.ts checks
 * ratings, cable and breaker sizes, voltages, missing items and wording, and prices only against
 * the sourced, dated, indicative market rows.
 *
 * Withdrawn from the previous version (git history keeps it), with reasons:
 *  - the fixed built-in sample was the only thing audited: the customer could not enter a quote;
 *  - its "catalogue" prices (a new 250 kVA set of a named make at KES 4.95 M and others) had no
 *    source, and the make named is one we do not sell new;
 *  - the premium / balanced / budget "alternatives" (quote × 1.18 / × 0.82, naming generator makes
 *    and warranty terms) were invented offers;
 *  - its engineering checks missed the sample's own undersized cable and ignored quantities.
 */

type NumKey = 'qty' | 'unitPriceKes' | 'kva' | 'kw' | 'ratedA' | 'designA' | 'csaMm2' | 'cableRatedA' | 'unitV' | 'unitAh' | 'dcV' | 'panelW';
const NUM_KEYS: NumKey[] = ['qty', 'unitPriceKes', 'kva', 'kw', 'ratedA', 'designA', 'csaMm2', 'cableRatedA', 'unitV', 'unitAh', 'dcV', 'panelW'];

interface Row {
  id: string; ref: string; description: string; scope: Scope; unit: string;
  circuit: NonNullable<AuditLine['circuit']>; insulation: NonNullable<AuditLine['insulation']>;
  chemistry: Chemistry; inverterType: NonNullable<AuditLine['inverterType']>; protectsRef: string;
  n: Record<NumKey, string>;
}

const SCOPE_OPTIONS = (Object.keys(SCOPE_LABEL) as Scope[]).map((s) => [s, SCOPE_LABEL[s]] as const);
const CHEM_OPTIONS = (Object.keys(CHEMISTRY_LABEL) as Chemistry[]).map((c) => [c, CHEMISTRY_LABEL[c]] as const);

let seq = 0;
const nid = () => `qa-${++seq}`;

function fromLine(l: AuditLine): Row {
  const n = {} as Record<NumKey, string>;
  for (const k of NUM_KEYS) {
    const v = l[k];
    n[k] = typeof v === 'number' && Number.isFinite(v) ? String(v) : '';
  }
  return {
    id: nid(), ref: l.ref, description: l.description, scope: l.scope, unit: l.unit,
    circuit: l.circuit ?? (l.scope === 'cable' ? '3ph' : '1ph'), insulation: l.insulation ?? 'PVC',
    chemistry: l.chemistry ?? 'lfp', inverterType: l.inverterType ?? 'unknown', protectsRef: l.protectsRef ?? '', n,
  };
}

function toLine(r: Row): AuditLine {
  const g = (k: NumKey) => parseNumber(r.n[k]);
  return {
    id: r.id, ref: r.ref, description: r.description, scope: r.scope, unit: r.unit,
    qty: g('qty') ?? 0, unitPriceKes: g('unitPriceKes'),
    kva: g('kva'), kw: g('kw'), ratedA: g('ratedA'), designA: g('designA'), csaMm2: g('csaMm2'), cableRatedA: g('cableRatedA'),
    unitV: g('unitV'), unitAh: g('unitAh'), dcV: g('dcV'), panelW: g('panelW'),
    circuit: r.circuit, insulation: r.insulation, chemistry: r.chemistry, inverterType: r.inverterType,
    protectsRef: r.protectsRef.trim() || undefined,
  };
}

function blankRow(index: number): Row {
  return fromLine({ id: '', ref: `L${index}`, description: '', scope: 'other', qty: 1, unit: 'ea', unitPriceKes: null });
}

export const AUDIT_METHOD: string[] = [
  `Generator: kW = kVA × ${GEN_PF} (the rated power factor of a generating set); the kVA needed = design load kW ÷ the load power factor. Site derating for altitude and temperature is not included.`,
  'Full-load current: three-phase kVA × 1000 ÷ (√3 × 400 V); single-phase kVA × 1000 ÷ 230 V. A 250 kVA set gives 361 A.',
  'Cable: design current against the cable rating. The rating is the cable maker’s figure you enter, or the IEC 60364-5-52 method B1 table for PVC copper (1.5–95 mm²) × the ambient-temperature factor (40 °C assumed when not entered). For XLPE cable without the maker’s rating the PVC figure is only a lower bound, so going over it is a “confirm” check, not a fail. Voltage drop and grouping are not checked here.',
  'Breakers and ATS: design current ≤ device rating ≤ the rating of the cable it protects (I_B ≤ I_n ≤ I_z). An ATS must be rated for the set’s full-load current.',
  'Batteries: the units must make whole series strings at the inverter’s DC voltage; lithium batteries must have a BMS.',
  'Missing items depend on what the quote contains (a generator needs an ATS; PV needs a combiner / DC isolator and mounting; a UPS needs a maintenance bypass; every quote needs earthing, labour and a written warranty).',
  'Wording: vague lines (“as per site”, “lump sum”, “sundries”) and claims that need evidence (“original”, “genuine”, “up to”).',
  'Prices: no price is judged except where a line matches a sourced, dated indicative market reference (panels 550–620 W, LiFePO₄ 48/51.2 V, 5 kW 48 V and 3 kW 24 V hybrid inverters).',
];

export default function QuoteAuditClient() {
  const [paste, setPaste] = React.useState('');
  const [rows, setRows] = React.useState<Row[]>([]);
  const [project, setProject] = React.useState({ name: '', systemV: '400' as '400' | '230', loadKw: '', pf: '0.8', ambient: '' });
  const [isExample, setIsExample] = React.useState(false);

  const lines = React.useMemo(() => rows.map(toLine), [rows]);
  const result = React.useMemo(() => auditQuote(lines, {
    systemV: project.systemV === '230' ? 230 : 400,
    designLoadKw: parseNumber(project.loadKw),
    loadPf: parseNumber(project.pf) ?? 0.8,
    ambientC: parseNumber(project.ambient),
  }), [lines, project]);

  const setRow = (id: string, patch: Partial<Row>) => setRows((p) => p.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const setNum = (id: string, k: NumKey, v: string) => setRows((p) => p.map((r) => (r.id === id ? { ...r, n: { ...r.n, [k]: v } } : r)));
  const load = (text: string, example: boolean) => {
    const parsed = parseQuoteText(text);
    setRows(parsed.map(fromLine));
    setIsExample(example);
  };
  const onDescription = (r: Row, d: string) => {
    // A newly typed line takes its scope and plain ratings from the description until the user sets them.
    if (r.description === '' && r.scope === 'other') {
      const guessed = { ...toLine({ ...r, description: d }), ...readRatings(d), scope: guessScope(d) };
      setRows((p) => p.map((x) => (x.id === r.id ? { ...fromLine(guessed), id: r.id, ref: r.ref, description: d } : x)));
    } else setRow(r.id, { description: d });
  };

  const counts = {
    danger: result.findings.filter((f) => f.severity === 'danger').length,
    warning: result.findings.filter((f) => f.severity === 'warning').length,
  };

  const buildExportPayload = React.useCallback((): ExportPayload => ({
    title: 'Quotation Audit',
    project: project.name || undefined,
    lines: lines.map((l) => ({
      ref: l.ref, description: l.description, scope: SCOPE_LABEL[l.scope], qty: l.qty, unit: l.unit, unitPriceKes: l.unitPriceKes,
      marketReference: result.prices.find((p) => p.ref === l.ref)?.check.text,
    })),
    findings: result.findings.map((f) => ({ ref: f.ref, severity: f.severity, rule: f.rule, detail: f.detail })),
    scopeCoverage: result.scope.map((s) => ({ label: SCOPE_LABEL[s.scope], present: s.present, reason: s.reason, severity: s.severity })),
    totalKes: result.totalKes,
    unpricedLines: result.unpricedLines,
    inputs: [
      ['Supply', project.systemV === '230' ? 'Single-phase 230 V' : 'Three-phase 400 V'],
      ['Design load', parseNumber(project.loadKw) === null ? 'not entered' : `${project.loadKw} kW at pf ${project.pf || '0.8'}`],
      ['Ambient temperature', parseNumber(project.ambient) === null ? '40 °C assumed' : `${project.ambient} °C`],
      ...(isExample ? [['Source of lines', 'Example quote supplied with the tool (illustration, not a real offer)'] as [string, string]] : []),
    ],
    methodology: AUDIT_METHOD,
  }), [lines, result, project, isExample]);

  return (
    <div className="space-y-6">
      <Card>
        <SectionHeading
          eyebrow="Step 1"
          title="Enter the quote you were given"
          caption="Paste the lines from a spreadsheet or type them, one item per line: description | qty | unit | unit price (KES). Columns may be separated by a TAB or a “|”. Ratings written plainly in the description (250 kVA, 400 A, 4×95 mm², 48 V, 200 Ah, 550 W) are read automatically; check them in step 2."
        />
        <textarea
          aria-label="Quote lines"
          value={paste}
          onChange={(e) => setPaste(e.target.value)}
          rows={6}
          placeholder={'Diesel generator 100 kVA prime | 1 | ea | 2500000\nATS 200 A 4-pole | 1 | ea | 250000'}
          className="w-full rounded-md border bg-surface-base p-2 font-mono text-xs"
          style={{ borderColor: 'var(--color-border-subtle)' }}
        />
        <div className="mt-2 flex flex-wrap gap-2 text-xs">
          <button type="button" className="rounded-md border px-3 py-1.5 font-semibold" style={{ borderColor: 'var(--color-border-subtle)' }} onClick={() => load(paste, false)} disabled={!paste.trim()}>
            Read these lines
          </button>
          <button type="button" className="rounded-md border px-3 py-1.5" style={{ borderColor: 'var(--color-border-subtle)' }} onClick={() => setRows((p) => [...p, blankRow(p.length + 1)])}>
            + Add a line by hand
          </button>
          <button type="button" className="rounded-md border px-3 py-1.5" style={{ borderColor: 'var(--color-border-subtle)' }} onClick={() => { setPaste(EXAMPLE_QUOTE_TEXT); load(EXAMPLE_QUOTE_TEXT, true); }}>
            Load an example quote
          </button>
          {rows.length > 0 && (
            <button type="button" className="rounded-md border px-3 py-1.5" style={{ borderColor: 'var(--color-border-subtle)' }} onClick={() => { setRows([]); setIsExample(false); }}>
              Clear
            </button>
          )}
        </div>
        {isExample && <div className="mt-2"><SampleBadge label="Example quote for illustration, not a real offer or price" /></div>}
      </Card>

      <Card>
        <SectionHeading eyebrow="Step 2" title="Project" caption="Used for the generator, cable and breaker checks." />
        <div className="grid grid-cols-2 gap-2 md:grid-cols-5">
          <TextField label="Project name (for the report)" value={project.name} onChange={(x) => setProject((p) => ({ ...p, name: x }))} />
          <SelectField label="Supply" value={project.systemV} onChange={(x) => setProject((p) => ({ ...p, systemV: x }))} options={[['400', 'Three-phase 400 V'], ['230', 'Single-phase 230 V']]} />
          <NumField label="Design load" unit="kW" value={project.loadKw} onChange={(x) => setProject((p) => ({ ...p, loadKw: x }))} hint="from the load schedule" />
          <NumField label="Load power factor" value={project.pf} onChange={(x) => setProject((p) => ({ ...p, pf: x }))} hint="0.8" />
          <NumField label="Ambient temperature" unit="°C" value={project.ambient} onChange={(x) => setProject((p) => ({ ...p, ambient: x }))} hint="40 assumed" />
        </div>
      </Card>

      {rows.length > 0 && (
        <Card>
          <SectionHeading eyebrow="Step 3" title="Check each line" caption="Correct the item type and ratings where the description was read wrongly. Blank price = the quote gives no price." />
          <div className="space-y-3">
            {rows.map((r) => {
              const pc = result.prices.find((p) => p.ref === r.ref);
              return (
                <fieldset key={r.id} className="rounded-md border p-3" style={{ borderColor: 'var(--color-border-subtle)' }}>
                  <div className="grid grid-cols-2 gap-2 md:grid-cols-[0.5fr_2.5fr_1.2fr_0.6fr_0.6fr_1fr_auto]">
                    <TextField label="Ref" value={r.ref} onChange={(x) => setRow(r.id, { ref: x })} />
                    <TextField label="Description" value={r.description} onChange={(x) => onDescription(r, x)} />
                    <SelectField label="Item type" value={r.scope} onChange={(x) => setRow(r.id, { scope: x })} options={SCOPE_OPTIONS} />
                    <NumField label="Qty" value={r.n.qty} onChange={(x) => setNum(r.id, 'qty', x)} />
                    <TextField label="Unit" value={r.unit} onChange={(x) => setRow(r.id, { unit: x })} />
                    <NumField label="Unit price" unit="KES" value={r.n.unitPriceKes} onChange={(x) => setNum(r.id, 'unitPriceKes', x)} />
                    <button type="button" className="self-end pb-2 text-xs text-ink-link" onClick={() => setRows((p) => p.filter((x) => x.id !== r.id))}>Remove</button>
                  </div>
                  <LineDetail r={r} setNum={setNum} setRow={setRow} />
                  {pc && <p className="mt-2 text-xs text-ink-muted">{pc.check.text}</p>}
                </fieldset>
              );
            })}
          </div>
        </Card>
      )}

      {rows.length > 0 && (
        <>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
            <Readout label="Quoted total (priced lines)" value={kes(result.totalKes)} note={result.unpricedLines > 0 ? `${result.unpricedLines} line(s) without a price` : undefined} />
            <Readout label="Labour share" value={result.labourSharePct === null ? '—' : show(result.labourSharePct, 1, '%')} />
            <Readout label="Generator" value={result.generatorKva > 0 ? `${show(result.generatorKva, 0, 'kVA')} · ${show(result.generatorKva * GEN_PF, 0, 'kW')}` : '—'} />
            <Readout label="Full-load current" value={result.generatorA === null ? '—' : show(result.generatorA, 1, 'A')} />
            <Readout label="Problems · checks" value={`${counts.danger} · ${counts.warning}`} />
          </div>

          <Card>
            <SectionHeading eyebrow="Findings" title="What the audit found" />
            <FindingList items={result.findings.map((f) => ({ severity: f.severity, title: f.rule, detail: f.detail, ref: f.ref === '—' ? undefined : f.ref }))} />
          </Card>

          <Card>
            <SectionHeading eyebrow="Completeness" title="Items this kind of quote should include" />
            {result.scope.length === 0 ? <p className="text-sm text-ink-secondary">Add lines to see which items are expected.</p> : (
              <ul className="grid gap-1 text-sm md:grid-cols-2">
                {result.scope.map((s) => (
                  <li key={s.scope} className="flex items-start gap-2">
                    <span className={`status-chip status-chip--${s.present ? 'success' : s.severity}`}>{s.present ? 'In quote' : 'Missing'}</span>
                    <span><strong>{SCOPE_LABEL[s.scope]}</strong>{s.present ? '' : `: ${s.reason}`}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <ReportExportButtons buildPayload={buildExportPayload} />
        </>
      )}

      <Card>
        <SectionHeading eyebrow="Method" title="How the checks are made" />
        <MethodList lines={AUDIT_METHOD} />
        <p className="mt-3 text-xs text-ink-muted">
          A 250 kVA generator, for reference: {show(250 * GEN_PF, 0, 'kW')} at 0.8 pf, {show(generatorCurrentA(250, 400), 1, 'A')} full-load current at 400 V.
          {' '}This is an audit of the quote you enter, not a design or a price offer. Check the combination against your loads in the{' '}
          <Link href="/hub/verifier" className="text-ink-link">Combination Verifier</Link>, and size cables and batteries with the calculators on the{' '}
          <Link href="/hub/solar-ups" className="text-ink-link">Solar &amp; UPS page</Link>.
        </p>
      </Card>

      <HubConnectStrip active="/hub/quote-audit" />
    </div>
  );
}

function LineDetail({ r, setNum, setRow }: { r: Row; setNum: (id: string, k: NumKey, v: string) => void; setRow: (id: string, p: Partial<Row>) => void }) {
  const grid = 'mt-2 grid grid-cols-2 gap-2 md:grid-cols-5';
  switch (r.scope) {
    case 'generator':
      return <div className={grid}><NumField label="Rating" unit="kVA" value={r.n.kva} onChange={(x) => setNum(r.id, 'kva', x)} /></div>;
    case 'ups':
    case 'inverter':
      return (
        <div className={grid}>
          <NumField label="Rating" unit="kVA" value={r.n.kva} onChange={(x) => setNum(r.id, 'kva', x)} />
          <NumField label="or rating" unit="kW" value={r.n.kw} onChange={(x) => setNum(r.id, 'kw', x)} />
          {r.scope === 'inverter' && (
            <>
              <NumField label="Battery (DC) voltage" unit="V" value={r.n.dcV} onChange={(x) => setNum(r.id, 'dcV', x)} />
              <SelectField label="Type" value={r.inverterType} onChange={(x) => setRow(r.id, { inverterType: x })} options={[['unknown', 'Not stated'], ['hybrid', 'Hybrid'], ['off-grid', 'Off-grid'], ['grid-tie', 'Grid-tie']]} />
            </>
          )}
        </div>
      );
    case 'ats':
    case 'breaker':
      return (
        <div className={grid}>
          <NumField label="Rated current" unit="A" value={r.n.ratedA} onChange={(x) => setNum(r.id, 'ratedA', x)} />
          <NumField label="Design current" unit="A" value={r.n.designA} onChange={(x) => setNum(r.id, 'designA', x)} hint="blank = generator FLC" />
          {r.scope === 'breaker' && <TextField label="Ref of the cable it protects" value={r.protectsRef} onChange={(x) => setRow(r.id, { protectsRef: x })} hint="e.g. L3" />}
        </div>
      );
    case 'cable':
      return (
        <div className={grid}>
          <NumField label="Conductor size" unit="mm²" value={r.n.csaMm2} onChange={(x) => setNum(r.id, 'csaMm2', x)} />
          <SelectField label="Circuit" value={r.circuit} onChange={(x) => setRow(r.id, { circuit: x })} options={[['3ph', 'Three-phase'], ['1ph', 'Single-phase'], ['dc', 'DC']]} />
          <SelectField label="Insulation" value={r.insulation} onChange={(x) => setRow(r.id, { insulation: x })} options={[['PVC', 'PVC'], ['XLPE', 'XLPE']]} />
          <NumField label="Maker’s current rating" unit="A" value={r.n.cableRatedA} onChange={(x) => setNum(r.id, 'cableRatedA', x)} hint="for the installation method" />
          <NumField label="Design current" unit="A" value={r.n.designA} onChange={(x) => setNum(r.id, 'designA', x)} hint="blank = generator FLC" />
        </div>
      );
    case 'battery':
      return (
        <div className={grid}>
          <SelectField label="Chemistry" value={r.chemistry} onChange={(x) => setRow(r.id, { chemistry: x })} options={CHEM_OPTIONS} />
          <NumField label="Unit voltage" unit="V" value={r.n.unitV} onChange={(x) => setNum(r.id, 'unitV', x)} />
          <NumField label="Unit capacity" unit="Ah" value={r.n.unitAh} onChange={(x) => setNum(r.id, 'unitAh', x)} />
        </div>
      );
    case 'pv-module':
      return <div className={grid}><NumField label="Module rating" unit="W" value={r.n.panelW} onChange={(x) => setNum(r.id, 'panelW', x)} /></div>;
    default:
      return null;
  }
}
