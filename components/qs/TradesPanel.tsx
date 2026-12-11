'use client';

/**
 * Trades panel (P1, 2026-11-20): turns take-off measurements into trade
 * quantities with lib/qs/trades and appends them to the workbench BOQ.
 *
 * Every parameter is entered as value + source; nothing is pre-filled. The
 * form → engine mapping is in lib/qs/tradeForms.ts (pure, unit-tested); the
 * engine's refusal message is shown verbatim.
 */
import { useState, type ReactNode } from 'react';
import type { Measurement, MeasureKind, Quantity } from '@/lib/qs/takeoff';
import type { BoqItem } from '@/lib/qs/boq';
import { TradeError, TRADES_ENGINE_VERSION, type TradeLine } from '@/lib/qs/trades';
import {
  calculateTrade, emptyForm, emptyOpening, emptyRoom, measurementOptions, tradeBoqItems, TRADE_LABELS,
  emptyPointRow, emptyCircuitRun, emptyEnumeratedRow, emptyFixtureRow, emptyPipeRun, emptyWorksRow, emptyBarRow, emptySpanRow, emptyManholeRow, emptyDrainRunRow,
  type OpeningForm, type ParamForm, type TradeForm, type TradeKind, type ElectricalForm, type PlumbingForm, type WorksForm,
  type MortarMixForm, type RebarForm, type LintelsForm, type MasonryForm, type DrainLevelsForm,
} from '@/lib/qs/tradeForms';
import { BAR_SIZES, SHAPE_LABELS, SHAPE_DIMS, REBAR_ENGINE_VERSION, minRadius } from '@/lib/qs/rebar';
import { MATERIALS_ENGINE_VERSION } from '@/lib/qs/materials';
import { FIXTURE_LABELS, MEP_ENGINE_VERSION, MEP_NOT_MEASURED, POINT_LABELS, SERVICE_LABELS } from '@/lib/qs/mep';
import { WORKS_CATALOGUES, WORKS_ENGINE_VERSION } from '@/lib/qs/works';
import { referralBrief, REFERRAL_VERSION } from '@/lib/qs/referral';

const input = 'rounded bg-slate-900 border border-slate-700 px-2 py-1 text-xs text-white';

function ParamField({ label, unit, value, onChange }: { label: string; unit: string; value: ParamForm; onChange: (v: ParamForm) => void }) {
  return (
    // Narrow screens (390 px): label + value on one row, source below; minmax(0, …) lets inputs shrink instead of overflowing.
    <div className="grid grid-cols-[minmax(0,1fr)_5rem] items-center gap-2 text-xs sm:grid-cols-[10rem_5rem_minmax(0,1fr)]">
      <span>{label} ({unit})</span>
      <input aria-label={`${label} value (${unit})`} value={value.value} onChange={(e) => onChange({ ...value, value: e.target.value })} className={`${input} min-w-0`} inputMode="decimal" />
      <input aria-label={`${label} source`} value={value.source} onChange={(e) => onChange({ ...value, source: e.target.value })} placeholder="source, e.g. Section A-A, drawing A-201 rev C" className={`${input} col-span-2 min-w-0 sm:col-span-1`} />
    </div>
  );
}

function MeasurementPick({ label, kind, value, onChange, quantities, labels, optional }: {
  label: string; kind: MeasureKind; value: string; onChange: (id: string) => void;
  quantities: Map<string, Quantity>; labels: Map<string, string>; optional?: boolean;
}) {
  const opts = measurementOptions(quantities, kind);
  return (
    <label className="flex flex-wrap items-center gap-2 text-xs">
      <span className="w-40">{label} ({kind})</span>
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className={`${input} min-w-0 max-w-full`}>
        <option value="">{optional ? 'none' : opts.length ? 'choose…' : `no ${kind} measurement yet`}</option>
        {opts.map((q) => <option key={q.id} value={q.id}>{q.id} {labels.get(q.id) ?? ''} · {q.net} {q.unit}</option>)}
      </select>
    </label>
  );
}

function OpeningsTable({ rows, onChange }: { rows: OpeningForm[]; onChange: (rows: OpeningForm[]) => void }) {
  const up = (i: number, o: OpeningForm) => onChange(rows.map((x, j) => (j === i ? o : x)));
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs"><span className="font-semibold">Openings</span>
        <button type="button" onClick={() => onChange([...rows, emptyOpening()])} className="rounded bg-slate-700 px-2 py-0.5">Add opening</button></div>
      {rows.length === 0 ? <p className="text-xs text-slate-500">None.</p> : (
        // relative: the sr-only "Remove" header is position:absolute and must stay inside this scroll box (page overflow at 390 px, 2026-11-25).
        <div className="relative overflow-x-auto" role="region" aria-label="Openings table, scrolls sideways" tabIndex={0}><table className="w-full min-w-[40rem] text-xs">
          <thead><tr className="text-left text-slate-400">{['Mark', 'Type', 'Width (m)', 'Width source', 'Height (m)', 'Height source', 'Count'].map((h) => <th key={h} scope="col">{h}</th>)}<th scope="col"><span className="sr-only">Remove</span></th></tr></thead>
          <tbody>
            {rows.map((o, i) => (
              <tr key={i}>
                <td><input aria-label={`opening ${i + 1} mark`} value={o.mark} onChange={(e) => up(i, { ...o, mark: e.target.value })} className={`${input} w-16`} /></td>
                <td><select aria-label={`opening ${i + 1} type`} value={o.type} onChange={(e) => up(i, { ...o, type: e.target.value as OpeningForm['type'] })} className={input}><option value="door">door</option><option value="window">window</option><option value="other">other</option></select></td>
                <td><input aria-label={`opening ${i + 1} width`} value={o.width.value} onChange={(e) => up(i, { ...o, width: { ...o.width, value: e.target.value } })} className={`${input} w-16`} inputMode="decimal" /></td>
                <td><input aria-label={`opening ${i + 1} width source`} value={o.width.source} onChange={(e) => up(i, { ...o, width: { ...o.width, source: e.target.value } })} placeholder="e.g. door schedule A-501" className={`${input} w-full`} /></td>
                <td><input aria-label={`opening ${i + 1} height`} value={o.height.value} onChange={(e) => up(i, { ...o, height: { ...o.height, value: e.target.value } })} className={`${input} w-16`} inputMode="decimal" /></td>
                <td><input aria-label={`opening ${i + 1} height source`} value={o.height.source} onChange={(e) => up(i, { ...o, height: { ...o.height, source: e.target.value } })} placeholder="e.g. door schedule A-501" className={`${input} w-full`} /></td>
                <td><input aria-label={`opening ${i + 1} count`} value={o.count} onChange={(e) => up(i, { ...o, count: e.target.value })} className={`${input} w-12`} inputMode="numeric" /></td>
                <td><button type="button" aria-label={`remove opening ${i + 1}`} onClick={() => onChange(rows.filter((_, j) => j !== i))} className="px-1 text-red-300">×</button></td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}
    </div>
  );
}

type PickProps = { quantities: Map<string, Quantity>; labels: Map<string, string> };

/** A list of rows with Add / Remove; each row is rendered by `row`. */
function RowList<T>({ title, rows, add, onChange, row }: { title: string; rows: T[]; add: () => T; onChange: (rows: T[]) => void; row: (r: T, i: number, up: (r: T) => void) => ReactNode }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs"><span className="font-semibold">{title}</span>
        <button type="button" onClick={() => onChange([...rows, add()])} className="rounded bg-slate-700 px-2 py-0.5">Add {title.toLowerCase().replace(/s$/, '')}</button></div>
      {rows.length === 0 ? <p className="text-xs text-slate-500">None.</p> : rows.map((r, i) => (
        <div key={i} className="space-y-1 rounded border border-slate-800 p-2">
          {row(r, i, (next) => onChange(rows.map((x, j) => (j === i ? next : x))))}
          <button type="button" aria-label={`remove ${title.toLowerCase()} row ${i + 1}`} onClick={() => onChange(rows.filter((_, j) => j !== i))} className="text-xs text-red-300">Remove</button>
        </div>
      ))}
    </div>
  );
}
function TextField({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <label className="flex flex-wrap items-center gap-2 text-xs"><span className="w-40">{label}</span>
      <input aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={`${input} min-w-0 flex-1`} /></label>
  );
}
function ChoiceField({ label, value, options, onChange }: { label: string; value: string; options: Record<string, string>; onChange: (v: string) => void }) {
  return (
    <label className="flex flex-wrap items-center gap-2 text-xs"><span className="w-40">{label}</span>
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className={input}>
        <option value="">choose…</option>
        {Object.entries(options).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </select></label>
  );
}

function ElectricalFields({ f, edit, pick }: { f: ElectricalForm; edit: (f: ElectricalForm) => void; pick: PickProps }) {
  return (
    <>
      <RowList title="Points" rows={f.points} add={emptyPointRow} onChange={(points) => edit({ ...f, points })} row={(r, i, up) => (
        <>
          <ChoiceField label={`Point row ${i + 1} type`} value={r.kind} options={POINT_LABELS} onChange={(v) => up({ ...r, kind: v as typeof r.kind })} />
          <TextField label={`Point row ${i + 1} description`} value={r.label} onChange={(v) => up({ ...r, label: v })} placeholder="e.g. 13 A twin switched socket outlet" />
          <MeasurementPick label={`Point row ${i + 1} count`} kind="count" value={r.countId} onChange={(id) => up({ ...r, countId: id })} {...pick} />
        </>
      )} />
      <RowList title="Circuit runs" rows={f.runs} add={emptyCircuitRun} onChange={(runs) => edit({ ...f, runs })} row={(r, i, up) => (
        <>
          <TextField label={`Run ${i + 1} description`} value={r.label} onChange={(v) => up({ ...r, label: v })} placeholder="e.g. Lighting circuit L1" />
          <MeasurementPick label={`Run ${i + 1} run length`} kind="linear" value={r.runId} onChange={(id) => up({ ...r, runId: id })} {...pick} />
          <MeasurementPick label={`Run ${i + 1} points served (optional)`} kind="count" value={r.pointsId} onChange={(id) => up({ ...r, pointsId: id })} optional {...pick} />
          <ParamField label={`Run ${i + 1} drop per point`} unit="m" value={r.drop} onChange={(v) => up({ ...r, drop: v })} />
          <ParamField label={`Run ${i + 1} allowance (optional)`} unit="%" value={r.allowance} onChange={(v) => up({ ...r, allowance: v })} />
          <ParamField label={`Run ${i + 1} conductors per run`} unit="No" value={r.conductors} onChange={(v) => up({ ...r, conductors: v })} />
          <TextField label={`Run ${i + 1} cable specification`} value={r.cableSpec} onChange={(v) => up({ ...r, cableSpec: v })} placeholder="e.g. 1.5 mm² PVC single-core" />
          <TextField label={`Run ${i + 1} conduit (blank = none)`} value={r.conduitSpec} onChange={(v) => up({ ...r, conduitSpec: v })} placeholder="e.g. 20 mm PVC conduit" />
        </>
      )} />
      <RowList title="Enumerated items" rows={f.enumerated} add={emptyEnumeratedRow} onChange={(enumerated) => edit({ ...f, enumerated })} row={(r, i, up) => (
        <>
          <TextField label={`Enumerated item ${i + 1} description`} value={r.label} onChange={(v) => up({ ...r, label: v })} placeholder="e.g. 12-way distribution board; 20 A MCB" />
          <ParamField label={`Enumerated item ${i + 1} count`} unit="No" value={r.count} onChange={(v) => up({ ...r, count: v })} />
        </>
      )} />
    </>
  );
}

function PlumbingFields({ f, edit, pick }: { f: PlumbingForm; edit: (f: PlumbingForm) => void; pick: PickProps }) {
  return (
    <>
      <RowList title="Fixtures" rows={f.fixtures} add={emptyFixtureRow} onChange={(fixtures) => edit({ ...f, fixtures })} row={(r, i, up) => (
        <>
          <ChoiceField label={`Fixture row ${i + 1} type`} value={r.kind} options={FIXTURE_LABELS} onChange={(v) => up({ ...r, kind: v as typeof r.kind })} />
          <TextField label={`Fixture row ${i + 1} description`} value={r.label} onChange={(v) => up({ ...r, label: v })} placeholder="e.g. close-coupled WC, white" />
          <MeasurementPick label={`Fixture row ${i + 1} count`} kind="count" value={r.countId} onChange={(id) => up({ ...r, countId: id })} {...pick} />
        </>
      )} />
      <RowList title="Pipe runs" rows={f.pipes} add={emptyPipeRun} onChange={(pipes) => edit({ ...f, pipes })} row={(r, i, up) => (
        <>
          <TextField label={`Pipe run ${i + 1} description`} value={r.label} onChange={(v) => up({ ...r, label: v })} placeholder="e.g. cold water to kitchen" />
          <ChoiceField label={`Pipe run ${i + 1} service`} value={r.service} options={SERVICE_LABELS} onChange={(v) => up({ ...r, service: v as typeof r.service })} />
          <TextField label={`Pipe run ${i + 1} material`} value={r.material} onChange={(v) => up({ ...r, material: v })} placeholder="e.g. PPR PN20; uPVC" />
          <ParamField label={`Pipe run ${i + 1} nominal diameter`} unit="mm" value={r.diameter} onChange={(v) => up({ ...r, diameter: v })} />
          <MeasurementPick label={`Pipe run ${i + 1} run length`} kind="linear" value={r.runId} onChange={(id) => up({ ...r, runId: id })} {...pick} />
          <MeasurementPick label={`Pipe run ${i + 1} fixtures served (optional)`} kind="count" value={r.pointsId} onChange={(id) => up({ ...r, pointsId: id })} optional {...pick} />
          <ParamField label={`Pipe run ${i + 1} rise per fixture`} unit="m" value={r.drop} onChange={(v) => up({ ...r, drop: v })} />
          <ParamField label={`Pipe run ${i + 1} allowance (optional)`} unit="%" value={r.allowance} onChange={(v) => up({ ...r, allowance: v })} />
          <ParamField label={`Pipe run ${i + 1} fittings per metre (optional)`} unit="No/m" value={r.fittings} onChange={(v) => up({ ...r, fittings: v })} />
        </>
      )} />
    </>
  );
}

/** Measured-item trades (lib/qs/works): item type from the trade's catalogue, its measurement and dimensions. */
/** Mix proportions and yields (lib/qs/materials). Every value needs its source: nothing is defaulted. */
function MixFields<T extends MortarMixForm>({ label, m, onChange, concrete }: { label: string; m: T; onChange: (m: T) => void; concrete?: boolean }) {
  const c = m as T & { aggregate?: ParamForm };
  return (
    <div className="space-y-2 pl-4">
      <ParamField label={`${label}: sand parts (1 : s)`} unit="parts" value={m.sand} onChange={(v) => onChange({ ...m, sand: v })} />
      {concrete && c.aggregate && <ParamField label={`${label}: aggregate parts (1 : s : a)`} unit="parts" value={c.aggregate} onChange={(v) => onChange({ ...m, aggregate: v })} />}
      <ParamField label={`${label}: dry-volume factor`} unit="×" value={m.dryFactor} onChange={(v) => onChange({ ...m, dryFactor: v })} />
      <ParamField label={`${label}: cement bulk density`} unit="kg/m³" value={m.cementDensity} onChange={(v) => onChange({ ...m, cementDensity: v })} />
      <ParamField label={`${label}: cement bag`} unit="kg" value={m.bag} onChange={(v) => onChange({ ...m, bag: v })} />
      <ParamField label={`${label}: wastage (optional)`} unit="%" value={m.wastage} onChange={(v) => onChange({ ...m, wastage: v })} />
      <p className="text-[11px] text-slate-500">Give each value with its source (specification, textbook or supplier datasheet). Published dry-volume factors range from about 1.25 to 1.57, so the tool does not pick one for you.</p>
    </div>
  );
}

function RebarFields({ f, edit }: { f: RebarForm; edit: (f: RebarForm) => void }) {
  const sizes = Object.fromEntries(BAR_SIZES.map((d) => [String(d), `${d} mm`]));
  return (
    <>
      <RowList title="Bars" rows={f.bars} add={emptyBarRow} onChange={(bars) => edit({ ...f, bars })} row={(r, i, up) => {
        const dims = r.shape ? SHAPE_DIMS[r.shape] : [];
        return (
          <>
            <TextField label={`Bar ${i + 1} mark`} value={r.mark} onChange={(v) => up({ ...r, mark: v })} placeholder="e.g. 01" />
            <TextField label={`Bar ${i + 1} member`} value={r.member} onChange={(v) => up({ ...r, member: v })} placeholder="e.g. Beam B1, bottom" />
            <ChoiceField label={`Bar ${i + 1} size`} value={r.size} options={sizes} onChange={(v) => up({ ...r, size: v })} />
            <ChoiceField label={`Bar ${i + 1} shape`} value={r.shape} options={SHAPE_LABELS} onChange={(v) => up({ ...r, shape: v as typeof r.shape })} />
            {dims.includes('A') && <ParamField label={`Bar ${i + 1} A`} unit="mm" value={r.a} onChange={(v) => up({ ...r, a: v })} />}
            {dims.includes('B') && <ParamField label={`Bar ${i + 1} B`} unit="mm" value={r.b} onChange={(v) => up({ ...r, b: v })} />}
            {dims.includes('C') && <ParamField label={`Bar ${i + 1} ${r.shape === 'link' ? 'C (hook tail)' : 'C'}`} unit="mm" value={r.c} onChange={(v) => up({ ...r, c: v })} />}
            <ParamField label={`Bar ${i + 1} number of members`} unit="No" value={r.members} onChange={(v) => up({ ...r, members: v })} />
            <ParamField label={`Bar ${i + 1} bars per member`} unit="No" value={r.perMember} onChange={(v) => up({ ...r, perMember: v })} />
            {r.shape && r.shape !== 'straight' && <ParamField label={`Bar ${i + 1} bend radius (optional${r.size ? `; minimum ${minRadius(Number(r.size))}` : ''})`} unit="mm" value={r.radius} onChange={(v) => up({ ...r, radius: v })} />}
          </>
        );
      }} />
      <label className="block text-xs"><input type="checkbox" checked={f.lap.enabled} onChange={(e) => edit({ ...f, lap: { ...f.lap, enabled: e.target.checked } })} /> Add laps where a bar is longer than the stock length</label>
      {f.lap.enabled && (
        <div className="space-y-2 pl-4">
          <ParamField label="Stock bar length" unit="m" value={f.lap.stock} onChange={(v) => edit({ ...f, lap: { ...f.lap, stock: v } })} />
          <ParamField label="Lap length" unit="× bar size" value={f.lap.lapDiameters} onChange={(v) => edit({ ...f, lap: { ...f.lap, lapDiameters: v } })} />
        </div>
      )}
      <ParamField label="Wastage (optional)" unit="%" value={f.wastage} onChange={(v) => edit({ ...f, wastage: v })} />
      <div className="rounded border border-amber-500/40 p-2 text-[11px] text-amber-200 space-y-1">
        <p>Enter the outside dimensions from the bar schedule or detail. Cut lengths are the developed centreline (straights plus bend arcs). The fabricator’s BS 8666 schedule governs the cut list. Mass uses the BS 4449 nominal mass (7850 kg/m³); d²/162 is shown beside it for checking.</p>
        <p>Bend radius defaults to the EN 1992-1-1 Table 8.1N minimum (mandrel 4φ up to 16 mm, 7φ above). Lap lengths are a design value: take them from the drawings or the engineer’s notes.</p>
      </div>
    </>
  );
}

function LintelFields({ f, edit }: { f: LintelsForm; edit: (f: LintelsForm) => void }) {
  return (
    <>
      <RowList title="Spans" rows={f.spans} add={emptySpanRow} onChange={(spans) => edit({ ...f, spans })} row={(r, i, up) => (
        <>
          <TextField label={`Lintel ${i + 1} mark`} value={r.mark} onChange={(v) => up({ ...r, mark: v })} placeholder="e.g. D1 / W2" />
          <ParamField label={`Lintel ${i + 1} clear span`} unit="m" value={r.span} onChange={(v) => up({ ...r, span: v })} />
          <TextField label={`Lintel ${i + 1} count`} value={r.count} onChange={(v) => up({ ...r, count: v })} />
        </>
      )} />
      <ParamField label="Bearing each end" unit="m" value={f.bearing} onChange={(v) => edit({ ...f, bearing: v })} />
      <ParamField label="Lintel width" unit="m" value={f.width} onChange={(v) => edit({ ...f, width: v })} />
      <ParamField label="Lintel depth" unit="m" value={f.depth} onChange={(v) => edit({ ...f, depth: v })} />
      <label className="block text-xs"><input type="checkbox" checked={f.concrete.enabled} onChange={(e) => edit({ ...f, concrete: { ...f.concrete, enabled: e.target.checked } })} /> Concrete materials (cement, sand, aggregate)</label>
      {f.concrete.enabled && <MixFields label="Concrete" m={f.concrete} concrete onChange={(m) => edit({ ...f, concrete: m })} />}
      <p className="text-[11px] text-slate-500">Lintel reinforcement goes in the Reinforcement trade (bar schedule).</p>
    </>
  );
}

function DrainLevelFields({ f, edit, pick }: { f: DrainLevelsForm; edit: (f: DrainLevelsForm) => void; pick: PickProps }) {
  return (
    <>
      <RowList title="Manholes (levels from the drainage drawing)" rows={f.manholes} add={emptyManholeRow} onChange={(manholes) => edit({ ...f, manholes })} row={(r, i, up) => (
        <>
          <TextField label={`Manhole ${i + 1} mark`} value={r.mark} onChange={(v) => up({ ...r, mark: v })} placeholder="e.g. MH1" />
          <ParamField label={`Manhole ${i + 1} cover level`} unit="m" value={r.cover} onChange={(v) => up({ ...r, cover: v })} />
          <ParamField label={`Manhole ${i + 1} outgoing invert level`} unit="m" value={r.invert} onChange={(v) => up({ ...r, invert: v })} />
        </>
      )} />
      <RowList title="Pipe runs between manholes" rows={f.runs} add={emptyDrainRunRow} onChange={(runs) => edit({ ...f, runs })} row={(r, i, up) => (
        <>
          <TextField label={`Run ${i + 1} from (upstream manhole)`} value={r.from} onChange={(v) => up({ ...r, from: v })} placeholder="e.g. MH1" />
          <TextField label={`Run ${i + 1} to (downstream manhole)`} value={r.to} onChange={(v) => up({ ...r, to: v })} placeholder="e.g. MH2" />
          <MeasurementPick label={`Run ${i + 1} length`} kind="linear" value={r.lengthId} onChange={(id) => up({ ...r, lengthId: id })} {...pick} />
          <ParamField label={`Run ${i + 1} pipe diameter`} unit="mm" value={r.diameter} onChange={(v) => up({ ...r, diameter: v })} />
          <ParamField label={`Run ${i + 1} inlet invert at the downstream manhole (only for a backdrop)`} unit="m" value={r.inlet} onChange={(v) => up({ ...r, inlet: v })} />
        </>
      )} />
      <ParamField label="Minimum gradient, X of “1 in X” (optional, from the design or the regulation)" unit="" value={f.minOneIn} onChange={(v) => edit({ ...f, minOneIn: v })} />
      <p className="text-[11px] text-slate-500">Manhole depth = cover level − invert level. Each run gives its fall, its gradient (1 in X) and its average invert depth, the basis for the trench depth band in the Below-ground drainage trade. No minimum gradient is assumed: enter the design&apos;s or the regulation&apos;s with its source, and flatter runs are flagged.</p>
    </>
  );
}

function WorksFields({ f, edit, pick }: { f: WorksForm; edit: (f: WorksForm) => void; pick: PickProps }) {
  const cat = WORKS_CATALOGUES[f.trade];
  const options = Object.fromEntries(Object.entries(cat.items).map(([k, c]) => [k, `${c.label} (${c.unit})`]));
  return (
    <>
      <ParamField label="Voids not deducted up to (each, ≤; needed when an area has openings)" unit="m²" value={f.voidRule} onChange={(v) => edit({ ...f, voidRule: v })} />
      <RowList title="Items" rows={f.works} add={emptyWorksRow} onChange={(works) => edit({ ...f, works })} row={(r, i, up) => {
        const c = Object.prototype.hasOwnProperty.call(cat.items, r.item) ? cat.items[r.item] : undefined;
        return (
          <>
            <ChoiceField label={`Item ${i + 1} type`} value={r.item} options={options} onChange={(v) => up({ ...r, item: v, measurementId: '' })} />
            <TextField label={`Item ${i + 1} description`} value={r.spec} onChange={(v) => up({ ...r, spec: v })} placeholder={c?.specHint ?? 'choose the item type first'} />
            {c && <MeasurementPick label={`Item ${i + 1} measurement`} kind={c.takes} value={r.measurementId} onChange={(id) => up({ ...r, measurementId: id })} {...pick} />}
            {c?.dims[0] && <ParamField label={`Item ${i + 1} ${c.dims[0].label}`} unit={c.dims[0].unit} value={r.d1} onChange={(v) => up({ ...r, d1: v })} />}
            {c?.dims[1] && <ParamField label={`Item ${i + 1} ${c.dims[1].label}`} unit={c.dims[1].unit} value={r.d2} onChange={(v) => up({ ...r, d2: v })} />}
            {c?.dims[2] && <ParamField label={`Item ${i + 1} ${c.dims[2].label}`} unit={c.dims[2].unit} value={r.d3} onChange={(v) => up({ ...r, d3: v })} />}
          </>
        );
      }} />
      <div className="rounded border border-amber-500/40 p-2 text-[11px] text-amber-200 space-y-1">
        <p>Measure each item on the drawing (area, length or count tool), then pick it here. A row with no measurement is refused, not guessed. A length, area or volume feeds one item only; a count may feed different items (for example pad concrete and its blinding), never the same item twice.</p>
        {cat.note && <p>{cat.note}</p>}
        <p>Not measured here (price separately or add as your own items): {cat.notMeasured.join('; ')}.</p>
      </div>
    </>
  );
}

export default function TradesPanel({ quantities, measurements, existingCodes, onAdd }: {
  quantities: Map<string, Quantity>; measurements: Measurement[]; existingCodes: string[];
  /** `form` is a copy of the form the items were calculated from: a saved project recomputes the quantities from it. */
  onAdd: (items: BoqItem[], form: TradeForm) => void;
}) {
  const [trade, setTrade] = useState<TradeKind>('masonry');
  const [form, setForm] = useState<TradeForm>(() => emptyForm('masonry'));
  const [section, setSection] = useState(TRADE_LABELS.masonry);
  const [lines, setLines] = useState<TradeLine[] | null>(null);
  const [error, setError] = useState('');
  const [added, setAdded] = useState('');
  const labels = new Map(measurements.map((m) => [m.id, m.label]));
  const pickProps = { quantities, labels };

  // Any edit invalidates the last calculation, so a stale result is never added.
  const edit = (next: TradeForm) => { setForm(next); setLines(null); setError(''); setAdded(''); };
  const choose = (t: TradeKind) => { setTrade(t); setForm(emptyForm(t)); setSection(TRADE_LABELS[t]); setLines(null); setError(''); setAdded(''); };

  const calculate = () => {
    setAdded('');
    try { setLines(calculateTrade(form, quantities)); setError(''); }
    catch (e) { setLines(null); setError(e instanceof TradeError ? e.message : `Unexpected error: ${(e as Error).message}`); }
  };
  const add = () => {
    if (!lines) return;
    try {
      const items = tradeBoqItems(lines, section, existingCodes);
      onAdd(items, JSON.parse(JSON.stringify(form)) as TradeForm); setError(''); setAdded(`${items.length} item(s) added to the BOQ under "${section.trim()}". Enter a dated rate for each.`); setLines(null);
    } catch (e) { setError(e instanceof TradeError ? e.message : `Unexpected error: ${(e as Error).message}`); }
  };

  const f = form;
  return (
    <div className="rounded border border-slate-700 p-3 space-y-3">
      <div className="text-sm font-semibold">Trades: quantities from the take-off</div>
      <p className="text-xs text-slate-400">Pick a trade, the measurement(s) it uses, and enter each parameter with its source (drawing, section, schedule or specification). Nothing is assumed.</p>
      <div className="flex flex-wrap items-center gap-3 text-xs">
        {/* max-w-full: the longer trade names (R-09…R-21) made the select 2 px wider than a 390 px phone (final gate b4dbc823). */}
        <label className="max-w-full">Trade <select aria-label="Trade" value={trade} onChange={(e) => choose(e.target.value as TradeKind)} className={`${input} max-w-full`}>
          {(Object.keys(TRADE_LABELS) as TradeKind[]).map((k) => <option key={k} value={k}>{TRADE_LABELS[k]}</option>)}
        </select></label>
        <label>{f.trade === 'openings' ? 'Code prefix' : 'Item code'} <input aria-label="Trade item code" value={f.code} onChange={(e) => edit({ ...f, code: e.target.value })} placeholder={f.trade === 'openings' ? 'e.g. DW' : 'e.g. M1'} className={`${input} w-20`} /></label>
        {'description' in f && <label className="flex-1">Description <input aria-label="Trade description" value={f.description} onChange={(e) => edit({ ...f, description: e.target.value } as TradeForm)} placeholder="e.g. External walls, ground floor" className={`${input} w-full max-w-md`} /></label>}
      </div>

      <div className="space-y-2">
        {f.trade === 'masonry' && (
          <>
            <MeasurementPick label="Wall length" kind="linear" value={f.wallLengthId} onChange={(id) => edit({ ...f, wallLengthId: id })} {...pickProps} />
            <ParamField label="Wall height" unit="m" value={f.height} onChange={(v) => edit({ ...f, height: v })} />
            <ParamField label="Wall thickness" unit="m" value={f.thickness} onChange={(v) => edit({ ...f, thickness: v })} />
            <ParamField label="Openings not deducted up to (each, ≤)" unit="m²" value={f.minDeducted} onChange={(v) => edit({ ...f, minDeducted: v })} />
            <OpeningsTable rows={f.openings} onChange={(rows) => edit({ ...f, openings: rows })} />
            <label className="block text-xs"><input type="checkbox" checked={f.block.enabled} onChange={(e) => edit({ ...f, block: { ...f.block, enabled: e.target.checked } })} /> Count blocks</label>
            {f.block.enabled && (
              <div className="space-y-2 pl-4">
                <ParamField label="Block length" unit="m" value={f.block.length} onChange={(v) => edit({ ...f, block: { ...f.block, length: v } })} />
                <ParamField label="Block height" unit="m" value={f.block.height} onChange={(v) => edit({ ...f, block: { ...f.block, height: v } })} />
                <ParamField label="Joint" unit="m" value={f.block.joint} onChange={(v) => edit({ ...f, block: { ...f.block, joint: v } })} />
                <ParamField label="Wastage (optional)" unit="%" value={f.block.wastage} onChange={(v) => edit({ ...f, block: { ...f.block, wastage: v } })} />
                <label className="block text-xs"><input type="checkbox" checked={!!f.mortar?.enabled} onChange={(e) => edit({ ...f, mortar: { ...(f.mortar ?? (emptyForm('masonry') as MasonryForm).mortar!), enabled: e.target.checked } } as TradeForm)} /> Mortar (cement and sand)</label>
                {f.mortar?.enabled && <MixFields label="Mortar" m={f.mortar} onChange={(m) => edit({ ...f, mortar: m })} />}
              </div>
            )}
          </>
        )}
        {f.trade === 'plaster' && (
          <>
            <MeasurementPick label="Wall length" kind="linear" value={f.wallLengthId} onChange={(id) => edit({ ...f, wallLengthId: id })} {...pickProps} />
            <ParamField label="Plaster height" unit="m" value={f.height} onChange={(v) => edit({ ...f, height: v })} />
            <label className="flex flex-wrap items-center gap-2 text-xs"><span className="w-40">Faces</span>
              <select aria-label="Faces" value={f.faces} onChange={(e) => edit({ ...f, faces: e.target.value as '' | '1' | '2' })} className={input}><option value="">choose…</option><option value="1">one face</option><option value="2">both faces</option></select></label>
            <ParamField label="Openings not deducted up to (each, ≤)" unit="m²" value={f.minDeducted} onChange={(v) => edit({ ...f, minDeducted: v })} />
            <OpeningsTable rows={f.openings} onChange={(rows) => edit({ ...f, openings: rows })} />
            <label className="block text-xs"><input type="checkbox" checked={f.reveal.enabled} onChange={(e) => edit({ ...f, reveal: { ...f.reveal, enabled: e.target.checked } })} /> Plaster reveals</label>
            {f.reveal.enabled && <div className="pl-4"><ParamField label="Reveal depth" unit="m" value={f.reveal.depth} onChange={(v) => edit({ ...f, reveal: { ...f.reveal, depth: v } })} /></div>}
          </>
        )}
        {f.trade === 'roofing' && (
          <>
            <MeasurementPick label="Roof plan area" kind="area" value={f.planAreaId} onChange={(id) => edit({ ...f, planAreaId: id })} {...pickProps} />
            <ParamField label="Roof pitch" unit="°" value={f.pitch} onChange={(v) => edit({ ...f, pitch: v })} />
            <MeasurementPick label="Ridge (optional)" kind="linear" value={f.ridgeId} onChange={(id) => edit({ ...f, ridgeId: id })} optional {...pickProps} />
            <label className="block text-xs"><input type="checkbox" checked={f.sheet.enabled} onChange={(e) => edit({ ...f, sheet: { ...f.sheet, enabled: e.target.checked } })} /> Count roofing sheets</label>
            {f.sheet.enabled && (
              <div className="space-y-2 pl-4">
                <ParamField label="Effective cover width" unit="m" value={f.sheet.coverWidth} onChange={(v) => edit({ ...f, sheet: { ...f.sheet, coverWidth: v } })} />
                <ParamField label="Sheet length" unit="m" value={f.sheet.length} onChange={(v) => edit({ ...f, sheet: { ...f.sheet, length: v } })} />
                <ParamField label="End lap" unit="m" value={f.sheet.endLap} onChange={(v) => edit({ ...f, sheet: { ...f.sheet, endLap: v } })} />
                <ParamField label="Wastage (optional)" unit="%" value={f.sheet.wastage} onChange={(v) => edit({ ...f, sheet: { ...f.sheet, wastage: v } })} />
              </div>
            )}
          </>
        )}
        {f.trade === 'rooms' && (
          <>
            <div className="flex gap-4 text-xs">
              <label><input type="checkbox" checked={f.ceiling} onChange={(e) => edit({ ...f, ceiling: e.target.checked })} /> Ceiling finish</label>
              <label><input type="checkbox" checked={f.skirting} onChange={(e) => edit({ ...f, skirting: e.target.checked })} /> Skirting</label>
              <button type="button" onClick={() => edit({ ...f, rooms: [...f.rooms, emptyRoom()] })} className="rounded bg-slate-700 px-2 py-0.5">Add room</button>
            </div>
            {f.rooms.map((r, i) => {
              const upRoom = (next: typeof r) => edit({ ...f, rooms: f.rooms.map((x, j) => (j === i ? next : x)) });
              return (
                <div key={i} className="space-y-2 rounded border border-slate-800 p-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="w-40">Room {i + 1} name</span>
                    <input aria-label={`room ${i + 1} name`} value={r.name} onChange={(e) => upRoom({ ...r, name: e.target.value })} className={`${input} min-w-0`} />
                    <button type="button" aria-label={`remove room ${i + 1}`} onClick={() => edit({ ...f, rooms: f.rooms.filter((_, j) => j !== i) })} className="px-1 text-red-300">×</button>
                  </div>
                  <MeasurementPick label="Floor area" kind="area" value={r.areaId} onChange={(id) => upRoom({ ...r, areaId: id })} {...pickProps} />
                  <MeasurementPick label="Perimeter" kind="linear" value={r.perimeterId} onChange={(id) => upRoom({ ...r, perimeterId: id })} {...pickProps} />
                  {f.ceiling && (
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="w-40">Ceiling type (optional)</span>
                      <input aria-label={`room ${i + 1} ceiling type`} maxLength={80} placeholder="e.g. gypsum board on metal grid" value={r.ceilingType ?? ''} onChange={(e) => upRoom({ ...r, ceilingType: e.target.value })} className={`${input} min-w-0 flex-1`} />
                    </div>
                  )}
                  {f.skirting && (
                    <div className="space-y-1 pl-4">
                      {r.doorWidths.map((d, j) => (
                        <div key={j} className="flex items-center gap-1">
                          <div className="min-w-0 flex-1"><ParamField label={`Door ${j + 1} width`} unit="m" value={d} onChange={(v) => upRoom({ ...r, doorWidths: r.doorWidths.map((x, k) => (k === j ? v : x)) })} /></div>
                          <button type="button" aria-label={`remove door ${j + 1}`} onClick={() => upRoom({ ...r, doorWidths: r.doorWidths.filter((_, k) => k !== j) })} className="px-1 text-xs text-red-300">×</button>
                        </div>
                      ))}
                      <button type="button" onClick={() => upRoom({ ...r, doorWidths: [...r.doorWidths, { value: '', source: '' }] })} className="rounded bg-slate-700 px-2 py-0.5 text-xs">Add door width (deducted from skirting)</button>
                    </div>
                  )}
                </div>
              );
            })}
          </>
        )}
        {f.trade === 'strip' && (
          <>
            <MeasurementPick label="Trench length" kind="linear" value={f.trenchLengthId} onChange={(id) => edit({ ...f, trenchLengthId: id })} {...pickProps} />
            <ParamField label="Trench width" unit="m" value={f.width} onChange={(v) => edit({ ...f, width: v })} />
            <ParamField label="Trench depth" unit="m" value={f.depth} onChange={(v) => edit({ ...f, depth: v })} />
            <ParamField label="Concrete thickness" unit="m" value={f.concrete} onChange={(v) => edit({ ...f, concrete: v })} />
            <label className="block text-xs"><input type="checkbox" checked={f.wall.enabled} onChange={(e) => edit({ ...f, wall: { ...f.wall, enabled: e.target.checked } })} /> Wall below ground (gives backfill)</label>
            {f.wall.enabled && (
              <div className="space-y-2 pl-4">
                <ParamField label="Wall thickness" unit="m" value={f.wall.thickness} onChange={(v) => edit({ ...f, wall: { ...f.wall, thickness: v } })} />
                <ParamField label="Wall height below ground" unit="m" value={f.wall.height} onChange={(v) => edit({ ...f, wall: { ...f.wall, height: v } })} />
              </div>
            )}
          </>
        )}
        {f.trade === 'rebar' && <RebarFields f={f} edit={edit} />}
        {f.trade === 'screed' && (
          <>
            <MeasurementPick label="Screed area" kind="area" value={f.areaId} onChange={(id) => edit({ ...f, areaId: id })} {...pickProps} />
            <ParamField label="Screed thickness" unit="m" value={f.thickness} onChange={(v) => edit({ ...f, thickness: v })} />
            <label className="block text-xs"><input type="checkbox" checked={f.mix.enabled} onChange={(e) => edit({ ...f, mix: { ...f.mix, enabled: e.target.checked } })} /> Screed materials (cement and sand)</label>
            {f.mix.enabled && <MixFields label="Screed" m={f.mix} onChange={(m) => edit({ ...f, mix: m })} />}
          </>
        )}
        {f.trade === 'tiling' && (
          <>
            <MeasurementPick label="Tiled area" kind="area" value={f.areaId} onChange={(id) => edit({ ...f, areaId: id })} {...pickProps} />
            <ParamField label="Tile length" unit="m" value={f.length} onChange={(v) => edit({ ...f, length: v })} />
            <ParamField label="Tile width" unit="m" value={f.width} onChange={(v) => edit({ ...f, width: v })} />
            <ParamField label="Joint width" unit="m" value={f.joint} onChange={(v) => edit({ ...f, joint: v })} />
            <ParamField label="Tile thickness" unit="m" value={f.thickness} onChange={(v) => edit({ ...f, thickness: v })} />
            <ParamField label="Tile wastage (optional)" unit="%" value={f.wastage} onChange={(v) => edit({ ...f, wastage: v })} />
            <label className="block text-xs"><input type="checkbox" checked={f.adhesive.enabled} onChange={(e) => edit({ ...f, adhesive: { ...f.adhesive, enabled: e.target.checked } })} /> Adhesive (coverage from the datasheet)</label>
            {f.adhesive.enabled && (
              <div className="space-y-2 pl-4">
                <ParamField label="Adhesive coverage" unit="kg/m²" value={f.adhesive.coverage} onChange={(v) => edit({ ...f, adhesive: { ...f.adhesive, coverage: v } })} />
                <ParamField label="Adhesive bag" unit="kg" value={f.adhesive.bag} onChange={(v) => edit({ ...f, adhesive: { ...f.adhesive, bag: v } })} />
              </div>
            )}
            <label className="block text-xs"><input type="checkbox" checked={f.grout.enabled} onChange={(e) => edit({ ...f, grout: { ...f.grout, enabled: e.target.checked } })} /> Grout (density from the datasheet)</label>
            {f.grout.enabled && <div className="pl-4"><ParamField label="Grout density" unit="kg/m³" value={f.grout.density} onChange={(v) => edit({ ...f, grout: { ...f.grout, density: v } })} /></div>}
          </>
        )}
        {f.trade === 'lintels' && <LintelFields f={f} edit={edit} />}
        {f.trade === 'drainLevels' && <DrainLevelFields f={f} edit={edit} pick={pickProps} />}
        {f.trade === 'openings' && <OpeningsTable rows={f.openings} onChange={(rows) => edit({ ...f, openings: rows })} />}
        {f.trade === 'electrical' && <ElectricalFields f={f} edit={edit} pick={pickProps} />}
        {f.trade === 'plumbing' && <PlumbingFields f={f} edit={edit} pick={pickProps} />}
        {'works' in f && <WorksFields f={f} edit={edit} pick={pickProps} />}
        {(f.trade === 'electrical' || f.trade === 'plumbing') && (
          <div className="rounded border border-amber-500/40 p-2 text-[11px] text-amber-200 space-y-1">
            <p>Count points and fixtures on the drawing with the Count tool, and measure runs with the Length tool (along the run as drawn). Drops, rises, conductors and allowances are entered with their source. A row with no measurement or no sourced count is refused, not guessed.</p>
            {f.trade === 'electrical' && <p>Double counting: if your point rate already includes the wiring back to the board (common in East African BOQs), do not also price the cable and conduit runs.</p>}
            <p>Not measured here (price separately or add as your own items): {MEP_NOT_MEASURED.join('; ')}.</p>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <button type="button" onClick={calculate} className="rounded bg-amber-600 px-3 py-1 text-white">Calculate</button>
        <label>BOQ section <input aria-label="BOQ section for trade items" value={section} onChange={(e) => { setSection(e.target.value); setAdded(''); }} className={`${input} w-40`} /></label>
        <button type="button" onClick={add} disabled={!lines} className="rounded bg-emerald-700 px-3 py-1 text-white disabled:opacity-40">Add to BOQ</button>
      </div>
      {/* Always in the DOM, so screen readers announce the message when it changes. */}
      <p className="text-xs text-red-300" role="alert">{error}</p>
      <p className="text-xs text-emerald-300" role="status">{added}</p>
      {(form.trade === 'hvac' || form.trade === 'drainage') && (
        <div className="rounded border border-sky-500/40 p-2 text-[11px] text-sky-200">
          <p>This trade needs a specialist&apos;s design before it can be priced in full. Download a referral brief listing what has been measured{lines ? ' (the quantities calculated above)' : ''}, what the specialist must provide, and what is excluded, and send it to them.</p>
          <button type="button" className="mt-1 rounded bg-sky-800 px-2 py-0.5 text-xs text-white" onClick={() => {
            const ids = [...new Set(measurements.map((m) => m.sheetId))];
            const text = referralBrief(form.trade as 'hvac' | 'drainage', lines, { project: 'Project', date: new Date().toISOString().slice(0, 10), drawings: ids });
            const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
            const a = document.createElement('a'); a.href = url; a.download = `referral-${form.trade}.txt`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
          }}>Specialist referral brief (.txt)</button>
          <span className="ml-2 text-slate-500">{REFERRAL_VERSION}</span>
        </div>
      )}
      {lines && (
        <div className="relative overflow-x-auto" role="region" aria-label="Calculated trade quantities table, scrolls sideways" tabIndex={0}><table className="w-full min-w-[40rem] text-xs">
          <caption className="sr-only">Calculated trade quantities</caption>
          <thead><tr className="text-left text-slate-400"><th scope="col">Code</th><th scope="col">Description</th><th scope="col" className="text-right">Quantity</th><th scope="col">Unit</th><th scope="col">Formula</th><th scope="col">Inputs</th></tr></thead>
          <tbody>
            {lines.map((l) => (
              <tr key={l.code} className="border-t border-slate-800 align-top">
                <td className="py-1 pr-2">{l.code}</td><td className="pr-2">{l.description}</td>
                <td className="pr-2 text-right">{l.quantity.toLocaleString('en-KE', { maximumFractionDigits: 3 })}</td><td className="pr-2">{l.unit}</td>
                <td className="pr-2 text-slate-300">{l.formula}</td>
                <td className="text-slate-400"><ul>{l.inputs.map((x) => <li key={x}>{x}</li>)}</ul></td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}
      <p className="text-[11px] text-slate-500">{TRADES_ENGINE_VERSION} · {MEP_ENGINE_VERSION} · {WORKS_ENGINE_VERSION} · {REBAR_ENGINE_VERSION} · {MATERIALS_ENGINE_VERSION}</p>
    </div>
  );
}
