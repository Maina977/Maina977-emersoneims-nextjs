import React, { useEffect, useMemo, useRef, useState } from 'react';
import { REQUEST_QUOTATION } from '@/lib/solar/sizing';
import { simulateHourly, type HourlyResult } from '@/lib/solar/design/hourly';
import { simulateHybrid, type HybridResult } from '@/lib/solar/design/hybrid';
import type { Proposal } from '@/lib/solar/design/proposal';
import type { Check } from '@/lib/solar/design/validate';
import { sldToSvg, type SldModel } from '@/lib/solar/design/sld';
import { horizonElevationDeg, shadingRows, SHADING_HEAD, type HorizonProfile, type ShadingSummary } from '@/lib/solar/design/shading';
import { onBeforeRecoveryReload } from '@/lib/loading/resilientImport';
import { applySiteHandoff, browserStore, prefillSource, replaceWithHandoff, takeSiteHandoff, type Prefill } from '@/lib/solar/design/siteHandoff';
import { proposalRevisionHash, APPROVAL_LOCKED_NOTICE } from '@/lib/solar/design/proposalApproval';
import ToolAccountPanel from '@/components/accounts/ToolAccountPanel';
import { MOUNTINGS, MOUNTING_INFO, DC_CABLE_ROUTES, DC_CABLE_ROUTE_LABEL, designTemperatures, dcCableAmbient, weatherTemperatureDefaults, MODULE_TEMPERATURE_BASIS } from '@/lib/solar/design/moduleTemperature';
import {
  applyWeatherTemperatureDefaults, temperatureModelled, thermalFromForm, buildHourlyInput, buildHybridInput, formToProposalInput, horizonFromForm, hybridRequested, lastFullYear, parseLoadCsv, sldPreviewFromForm,
  cableRunCount, cableRunPrefix, removeCableRun, MAX_CABLE_RUNS,
  EMPTY_BOM_ROW, LOSSES_SOURCE, LOSSES_SOURCE_WITH_HORIZON, WORKED_EXAMPLE_BOM, WORKED_EXAMPLE_FORM, WORKED_EXAMPLE_PRODUCTION,
  type BomRow, type ProposalForm, type WeatherOk,
} from '@/lib/solar/design/proposalForm';
import {
  clearDraft, loadDraft, projectFileName, readProject, saveDraft, serializeProject,
  MAX_PROJECT_BYTES, SAVED_HERE_ONLY_NOTE, SIGN_OFFS_NOT_RESTORED, type SavedProduction, type SavedProject,
} from '@/lib/solar/design/proposalSave';

/**
 * Proposal (P1, 2026-11-20). Design-to-proposal workflow: datasheets with
 * provenance → array design → hourly simulation on fetched weather → optional
 * hybrid balance → priced bill of materials → sourced finance inputs → the
 * proposal from /api/solar/proposal (engine: lib/solar/design/proposal.ts),
 * with Excel and PDF downloads. Every field starts empty; nothing is assumed.
 * There are no approval inputs: approval is given through an EmersonEIMS
 * account (r48, components/accounts/ToolAccountPanel.tsx): the signed-in
 * client saves these exact inputs and submits them; EmersonEIMS (or a
 * verified reviewer) approves that revision, and the server then builds the
 * proposal FOR ISSUE for that revision only. The revision hash is shown.
 * Saved projects (2026-11-21, lib/solar/design/proposalSave.ts): the draft is
 * autosaved in this browser and can be saved to / opened from a .json file.
 * Saved data never restores a datasheet sign-off or an approval; everything
 * is recomputed after a restore or import.
 */

type FieldKind = 'text' | 'date' | 'check' | 'yesno' | 'select';
type Field = [key: string, label: string, unit: string, kind?: FieldKind, options?: Array<[value: string, label: string]>];
type Group = { id: string; title: string; note?: string; items: Field[] };

const prov = (p: string): Field[] => [
  [`${p}.manufacturer`, 'Manufacturer', ''], [`${p}.datasheetUrl`, 'Datasheet URL (https)', ''], [`${p}.datasheetRevision`, 'Datasheet revision', ''],
  [`${p}.datasheetDate`, 'Datasheet date', '', 'date'], [`${p}.enteredBy`, 'Entered by', ''], [`${p}.enteredOn`, 'Entered on', '', 'date'],
];
const verification = (p: string): Field[] => [[`${p}.verified`, 'Verified against the datasheet by a second person', '', 'check'], [`${p}.verifiedBy`, 'Verified by', ''], [`${p}.verifiedOn`, 'Verified on', '', 'date']];

const GROUPS: Group[] = [
  { id: 'client', title: 'Client and site', items: [['ref', 'Proposal reference', ''], ['c.name', 'Client name', ''], ['c.address', 'Site address', ''], ['c.lat', 'Latitude', '°'], ['c.lon', 'Longitude', '°'], ['s.elevationM', 'Site elevation (optional)', 'm'], ['s.elevationSource', 'Source of the elevation (survey, drawing, map; not needed for the Dashboard lookup)', ''], ['s.elevationVerified', 'The elevation source is an independent survey or engineer measurement', '', 'check'], ['s.mounting', 'Mounting: roof or ground (optional)', ''], ['s.usableAreaM2', 'Usable area for the array (optional)', 'm²'], ['s.source', 'Source of the mounting and usable area (survey, drawing, the customer)', ''], ['s.verified', 'The mounting and area source is an independent survey or engineer measurement', '', 'check']] },
  { id: 'module', title: 'Module (datasheet)', items: [...prov('m'), ['m.model', 'Model', ''], ['m.pmaxW', 'Pmax', 'W'], ['m.vocV', 'Voc', 'V'], ['m.iscA', 'Isc', 'A'], ['m.vmpV', 'Vmp', 'V'], ['m.impA', 'Imp', 'A'], ['m.betaVocPct', 'β Voc', '%/°C'], ['m.betaVmpPct', 'β Vmp', '%/°C'], ['m.alphaIscPct', 'α Isc', '%/°C'], ['m.gammaPmaxPct', 'γ Pmax', '%/°C'], ['m.noctC', 'NOCT', '°C'], ['m.maxSystemV', 'Max system voltage', 'V'], ['m.maxSeriesFuseA', 'Max series fuse', 'A'], ['m.lengthMm', 'Length (optional)', 'mm'], ['m.widthMm', 'Width (optional)', 'mm'], ...verification('m')] },
  { id: 'inverter', title: 'Inverter (datasheet)', items: [...prov('i'), ['i.model', 'Model', ''], ['i.acKw', 'AC power', 'kW'], ['i.nominalEfficiency', 'Nominal efficiency (0–1)', ''], ['i.maxDcV', 'Max DC voltage', 'V'], ['i.mpptMinV', 'MPPT min', 'V'], ['i.mpptMaxV', 'MPPT max', 'V'], ['i.mpptCount', 'MPPTs', 'No'], ['i.maxInputA', 'Max input current per MPPT', 'A'], ['i.maxIscA', 'Max Isc per MPPT', 'A'], ['i.batteryMaxDischargeKw', 'Battery discharge power (required with a battery)', 'kW'], ['i.batteryMaxChargeKw', 'Battery charge power (required with a battery)', 'kW'], ['i.generatorCompatibility', 'Generator compatibility statement (required with a generator)', ''], ['i.batteryMinV', 'Battery voltage window, min (optional)', 'V'], ['i.batteryMaxV', 'Battery voltage window, max (optional)', 'V'], ['i.batteryMaxChargeA', 'Battery max charge current (optional)', 'A'], ['i.batteryMaxDischargeA', 'Battery max discharge current (optional)', 'A'], ['i.antiIslanding', 'Anti-islanding statement, e.g. IEC 62116 certificate (needed with a grid connection)', ''], ['i.maxAcOutputA', 'Max AC output current (for the AC breaker check)', 'A'], ['i.rcdTypeRequired', 'RCD type the datasheet or manual states for the AC circuit', '', 'select', [['', '— not stated'], ['not-required', 'no particular type required'], ['AC', 'type AC'], ['A', 'type A'], ['F', 'type F'], ['B', 'type B']]], ...verification('i')] },
  { id: 'battery', title: 'Battery (optional, datasheet)', note: 'Leave empty for a system without a battery.', items: [...prov('b'), ['b.model', 'Model', ''], ['b.nominalKwh', 'Nominal energy per unit', 'kWh'], ['b.usableDoD', 'Usable DoD (0–1)', ''], ['b.dischargeEfficiency', 'Discharge efficiency (0–1)', ''], ['b.maxDischargeC', 'Max discharge', 'C'], ['b.maxChargeC', 'Max charge', 'C'], ['b.chemistry', 'Chemistry (optional)', ''], ['b.nominalV', 'Nominal voltage per unit (optional)', 'V'], ['b.chargeV', 'Full-charge voltage per unit (optional)', 'V'], ['b.cutoffV', 'Cut-off voltage per unit (optional)', 'V'], ['b.cycleLife', 'Cycle life (optional)', 'cycles'], ['b.cycleLifeDoD', 'at DoD (0–1, optional)', ''], ['b.minTempC', 'Operating temperature min (optional)', '°C'], ['b.maxTempC', 'Operating temperature max (optional)', '°C'], ['b.warrantyYears', 'Warranty (optional)', 'years'], ['b.units', 'Units', 'No'], ['b.seriesPerString', 'Units in series per string (optional; blank = 1)', 'No'], ['b.requiredUsableAcKwh', 'Energy needed from the battery per cycle', 'kWh'], ...verification('b')] },
  { id: 'design', title: 'Array design', items: [['d.modulesPerString', 'Modules per string', 'No'], ['d.stringsPerMppt', 'Strings on each MPPT (e.g. 1,1)', ''], ['d.inverterCount', 'Inverter count', 'No'], ['d.tilt', 'Tilt', '°'], ['d.azimuth', 'Azimuth (0 = N, 180 = S)', '°'], ['d.albedo', 'Ground albedo (optional; blank = 0.2)', '']] },
  { id: 'load', title: 'Load (optional; from the bills, a logger or a survey)', note: 'Used for the checks it allows (inverter peak, critical backup) and stated in the proposal. Nothing is filled in for you.', items: [['l.monthlyKwh', 'Monthly kWh, January–December (12 numbers)', 'kWh'], ['l.peakKw', 'Peak load', 'kW'], ['l.motorStartingKva', 'Largest motor starting', 'kVA'], ['l.criticalLoadKw', 'Critical load', 'kW'], ['l.outageHoursPerDay', 'Outage hours per day', 'h'], ['l.diesel', 'Diesel price', 'KES/L'], ['l.dieselSource', 'Source of the diesel price', ''], ['l.source', 'Source of the load data', '']] },
  { id: 'temps', title: 'Site temperatures and module mounting', note: 'Blank temperatures are filled from the fetched weather year as a modelled default (lowest hour and hottest daylight hour), labelled as such; a station record is better. The mounting sets how hot the modules run: blank = assumed from the site (ground = open rack, otherwise roof with an air gap).', items: [['t.recordLowC', 'Site record low', '°C'], ['t.maxAmbientC', 'Max ambient while generating', '°C'], ['t.source', 'Source of these temperatures', ''],
    ['t.mounting', 'Module mounting (sets the modelled module temperature)', '', 'select', [['', '— not chosen (assumed from the site)'], ...MOUNTINGS.map((m): [string, string] => [m, `${MOUNTING_INFO[m].label} (U_c ${MOUNTING_INFO[m].ucWm2K})`])]]] },
  { id: 'sld', title: 'Connections (for the single-line diagram)', note: 'Leave unanswered if not yet decided: the diagram then marks it "to be specified by the engineer".', items: [['sld.grid', 'Connected to the utility grid', '', 'yesno'], ['sld.generator', 'Generator connected', '', 'yesno'], ['sld.pvBackfeed', 'With a generator: can PV feed power back into the running generator (no export limiting or reverse-power relay)? Unanswered is refused', '', 'yesno'], ['sld.genMinSiteLoadKw', 'With a generator: lowest site load while it runs', 'kW'], ['sld.genOemMinLoadPct', 'With a generator: OEM minimum load (if stated; 30 % assumed otherwise)', '%']] },
];
/** REQ-05: one fieldset per cable run (prefix k., k2., …); each run is checked on its own. */
const cableRunGroup = (n: number): Group => {
  const p = cableRunPrefix(n);
  return { id: `cable-${n}`, title: `Cable run ${n}`, note: n === 1 ? 'Optional. Values from IEC 60364-5-52 for the installation method; a run with anything in it must be complete. Each run is checked for capacity, voltage drop and the current it must carry.' : undefined, items: [
    [`${p}name`, 'Name (unique)', ''], [`${p}from`, 'From', ''], [`${p}to`, 'To', ''],
    [`${p}kind`, 'Carries', '', 'select', [['', '— not stated (currents checked as dc-pv; no cable-temperature check: choose the kind)'], ['dc-pv', 'dc-pv: all strings of an MPPT'], ['dc-string', 'dc-string: one string'], ['dc-battery', 'dc-battery'], ['ac', 'ac']]],
    [`${p}mppt`, 'PV cable: MPPT it serves (blank = the most loaded MPPT)', 'No'], [`${p}invertersCarried`, 'AC cable: inverters it carries (1 = one inverter; needed with more than one inverter)', 'No'], [`${p}stringFuseA`, 'dc-string: string fuse rating In (blank = unfused)', 'A'],
    [`${p}lengthM`, 'One-way length', 'm'], [`${p}method`, 'Installation method (IEC 60364-5-52 reference method, e.g. C)', ''],
    [`${p}conductor`, 'Conductor', '', 'select', [['', '—'], ['copper', 'copper'], ['aluminium', 'aluminium']]],
    [`${p}csaMm2`, 'Cross-section', 'mm²'], [`${p}designCurrentA`, 'Design current', 'A'], [`${p}systemV`, 'System voltage', 'V'],
    [`${p}tabulatedAmpacityA`, 'Tabulated ampacity It', 'A'], [`${p}ambientFactor`, 'Ambient factor Ca', ''], [`${p}groupingFactor`, 'Grouping factor Cg', ''], [`${p}maxDropPct`, 'Max voltage drop', '%'],
    [`${p}route`, 'DC PV cable: hottest part of the route (for the cable temperature check)', '', 'select', [['', '— not stated (not checked)'], ...DC_CABLE_ROUTES.map((r): [string, string] => [r, DC_CABLE_ROUTE_LABEL[r]])]],
    [`${p}insulation`, 'DC PV cable: insulation the Ca was read for', '', 'select', [['', '— not stated'], ['pvc', 'PVC (70 °C)'], ['xlpe', 'XLPE / EPR or PV cable (90 °C)']]],
  ] };
};
/** REQ-05: AC protective devices on each inverter's AC circuit. */
const acProtectionGroup = (runNames: string[]): Group => ({ id: 'ac-protection', title: 'AC protection (each inverter)', note: 'Checked: breaker rating ≥ the inverter maximum AC output current, breaker rating ≤ I_z of the AC cable it protects, and the RCD type against what the inverter manufacturer states. Anything not entered is shown as NOT CHECKED, never as a pass.', items: [
  ['ap.breakerA', 'AC breaker / MCB rating In', 'A'], ['ap.device', 'Device (e.g. MCB, C curve, 4-pole)', ''], ['ap.deviceType', 'Device type', '', 'select', [['', '— not stated'], ['circuit-breaker', 'circuit-breaker (MCB / MCCB)'], ['fuse', 'fuse']]],
  ['ap.cable', 'AC cable run it protects', '', 'select', [['', '—'], ...runNames.map((n): [string, string] => [n, n])]],
  ['ap.rcdType', 'RCD fitted', '', 'select', [['', '—'], ['none', 'none'], ['AC', 'type AC'], ['A', 'type A'], ['F', 'type F'], ['B', 'type B']]],
] });
const HYBRID_GROUPS: Group[] = [
  { id: 'hb', title: 'Hybrid battery (optional)', items: [['hb.usableKwh', 'Usable energy', 'kWh'], ['hb.maxChargeKw', 'Max charge power', 'kW'], ['hb.maxDischargeKw', 'Max discharge power', 'kW'], ['hb.roundTripEfficiency', 'Round-trip efficiency (0.5–1)', ''], ['hb.minSocFrac', 'Minimum SOC (0–1)', ''], ['hb.initialSocFrac', 'Initial SOC (0–1)', ''], ['hb.source', 'Source (datasheet)', '']] },
  { id: 'hg', title: 'Grid (optional)', items: [['hg.exportAllowed', 'Export allowed', '', 'yesno'], ['hg.importLimitKw', 'Import limit (optional)', 'kW'], ['hg.exportLimitKw', 'Export limit (optional)', 'kW'], ['hg.source', 'Source (utility agreement, outage record)', '']] },
  { id: 'hgen', title: 'Generator (optional)', items: [['hgen.ratedKw', 'Rated power', 'kW'], ['hgen.minLoadFrac', 'Minimum load (0–1)', ''], ['hgen.fuelA', 'Fuel coefficient a', 'L/h per kW rated'], ['hgen.fuelB', 'Fuel coefficient b', 'L/kWh'], ['hgen.fuelCurveSource', 'Fuel curve source (datasheet)', '']] },
];
const sourcedRow = (k: string, label: string, unit: string): Field[] => [[`f.${k}`, label, unit], [`f.${k}Source`, `Source of ${label.toLowerCase()}`, '']];
const FINANCE: Group = { id: 'finance', title: 'Finance (each value with its source)', note: 'Use the customer\'s own bill or tariff schedule and the module warranty. Nothing is filled in for you.', items: [
  ...sourcedRow('tariff', 'Tariff', 'KES/kWh'), ...sourcedRow('exportTariff', 'Export tariff (optional; only with an export agreement)', 'KES/kWh'),
  ...sourcedRow('escalation', 'Tariff escalation', '%/yr'), ...sourcedRow('discount', 'Discount rate', '%'), ...sourcedRow('degradation', 'Degradation', '%/yr'),
  ...sourcedRow('om', 'O&M', 'KES/yr'), ...sourcedRow('selfConsumed', 'Self-consumed fraction (0–1; used when there is no hybrid balance)', ''),
  ['f.lifetime', 'Lifetime', 'years'],
  ['f.replacements', 'Component replacements (quoted): item; year; cost KES; source; date — several separated by |, e.g. Inverter; 12; 320000; Supplier quote Q-7; 2026-11-01', ''],
] };

const colour: Record<Check['verdict'], string> = { PASS: '#22c55e', WARN: '#f59e0b', REFUSE: '#ef4444' };
const statusColour: Record<Proposal['status'], string> = { REFUSED: '#ef4444', DRAFT: '#f59e0b', 'FOR ISSUE': '#22c55e' };
const box: React.CSSProperties = { background: 'rgba(15,23,42,0.7)', border: '1px solid #334155', borderRadius: 12, padding: 16 };
const inputStyle: React.CSSProperties = { display: 'block', width: '100%', marginTop: 4, padding: '6px 8px', borderRadius: 6, border: '1px solid #475569', background: '#0f172a', color: '#fff' };
const btn: React.CSSProperties = { padding: '6px 12px', borderRadius: 8, border: '1px solid #475569', background: '#1e293b', color: '#e2e8f0', cursor: 'pointer' };
const primary: React.CSSProperties = { ...btn, background: '#b45309', border: '1px solid #f59e0b', color: '#fff', fontWeight: 600 };
const th: React.CSSProperties = { textAlign: 'left', padding: '4px 6px', borderBottom: '1px solid #334155', color: '#94a3b8', fontWeight: 600 };
const td: React.CSSProperties = { padding: '4px 6px', borderBottom: '1px solid #1e293b', verticalAlign: 'top' };
const kes = (x: number | null | undefined) => (x === null || x === undefined ? REQUEST_QUOTATION : `KES ${Math.round(x).toLocaleString('en-KE')}`);

function Fieldset({ g, f, set }: { g: Group; f: ProposalForm; set: (k: string, v: string) => void }) {
  return (
    <fieldset style={box}>
      <legend style={{ fontWeight: 600, color: '#fbbf24', padding: '0 4px' }}>{g.title}</legend>
      {g.note ? <p style={{ fontSize: 12, color: '#94a3b8', margin: '0 0 8px' }}>{g.note}</p> : null}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 8 }}>
        {g.items.map(([k, l, u, kind = 'text', options]) => kind === 'check' ? (
          <label key={k} style={{ fontSize: 12, color: '#cbd5e1', display: 'flex', gap: 6, alignItems: 'center', gridColumn: '1 / -1' }}>
            <input type="checkbox" checked={f[k] === 'yes'} onChange={(e) => set(k, e.target.checked ? 'yes' : '')} /> {l}
          </label>
        ) : (
          <label key={k} style={{ fontSize: 12, color: '#cbd5e1' }}>
            {l}{u ? <span style={{ color: '#94a3b8' }}> ({u})</span> : null}
            {kind === 'yesno' ? (
              <select value={f[k] ?? ''} onChange={(e) => set(k, e.target.value)} style={inputStyle}>
                <option value="">—</option><option value="yes">yes</option><option value="no">no</option>
              </select>
            ) : kind === 'select' ? (
              <select value={f[k] ?? ''} onChange={(e) => set(k, e.target.value)} style={inputStyle}>
                {(options ?? []).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
                {f[k] && !(options ?? []).some(([v]) => v === f[k]) ? <option value={f[k]}>{f[k]} (not a listed value)</option> : null}
              </select>
            ) : (
              <input type={kind === 'date' ? 'date' : 'text'} value={f[k] ?? ''} onChange={(e) => set(k, e.target.value)} inputMode={u ? 'decimal' : undefined} style={inputStyle} />
            )}
            {prefillSource(f, k) ? <span data-prefill-source={k} style={{ display: 'block', fontSize: 11, color: '#7dd3fc', marginTop: 2 }}>Pre-filled from the Dashboard: {prefillSource(f, k)}</span> : null}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** File text; FileReader where Blob.text() is missing (older Safari). */
function readText(file: File): Promise<string> {
  if (typeof file.text === 'function') return file.text();
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result ?? ''));
    r.onerror = () => reject(r.error ?? new Error('read failed'));
    r.readAsText(file);
  });
}

async function postProposal(input: unknown, format: 'json' | 'xlsx' | 'pdf'): Promise<Response> {
  return fetch('/api/solar/proposal', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ input, format }) });
}
async function errorOf(r: Response): Promise<string> {
  const ct = r.headers.get('content-type') || '';
  if (ct.includes('application/json')) { const j = await r.json().catch(() => null); if (j?.error) return j.error; }
  return `HTTP ${r.status}`;
}

export default function ProposalPage() {
  const [f, setF] = useState<ProposalForm>({});
  const [bom, setBom] = useState<BomRow[]>([{ ...EMPTY_BOM_ROW }]);
  const [example, setExample] = useState(false);
  const [weather, setWeather] = useState<WeatherOk | null>(null);
  const [weatherMsg, setWeatherMsg] = useState('');
  const [busy, setBusy] = useState('');
  const [load, setLoad] = useState<number[] | null>(null);
  const [loadMsg, setLoadMsg] = useState('');
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [builtFor, setBuiltFor] = useState('');
  const [serverError, setServerError] = useState('');
  // REQ-27: the site confirmed on the Dashboard (address, coordinates, elevation if ticked).
  const [handoff, setHandoff] = useState<{ confirmedAt: string; applied: Prefill[]; differences: Array<Prefill & { current: string }> } | null>(null);
  const set = (k: string, v: string) => setF((x) => ({ ...x, [k]: v }));
  // Runs shown: at least up to the last filled run, or more if "Add cable run" was pressed.
  const [runsRequested, setRunsRequested] = useState(1);
  const runsShown = Math.min(MAX_CABLE_RUNS, Math.max(cableRunCount(f), runsRequested));
  const setRow = (i: number, k: keyof BomRow, v: string) => setBom((rows) => rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  const year = lastFullYear();

  const production = useMemo((): { result: HourlyResult | null; error: string } => {
    if (!weather) return { result: example ? WORKED_EXAMPLE_PRODUCTION : null, error: '' };
    const h = buildHourlyInput(f, weather);
    if (!h.input) return { result: null, error: h.errors.join('; ') };
    try { return { result: simulateHourly(h.input), error: '' }; } catch (e) { return { result: null, error: (e as Error).message }; }
  }, [f, weather, example]);

  const hybrid = useMemo((): { result: HybridResult | null; error: string } => {
    if (!hybridRequested(f) && !load) return { result: null, error: '' };
    const h = buildHybridInput(f, production.result?.hourlyAcKwh ?? [], load);
    if (!h.input) return { result: null, error: h.errors.join('; ') };
    try { return { result: simulateHybrid(h.input), error: '' }; } catch (e) { return { result: null, error: (e as Error).message }; }
  }, [f, load, production.result]);

  const mapped = useMemo(() => formToProposalInput(f, bom, production.result, hybrid.result), [f, bom, production.result, hybrid.result]);
  const inputKey = mapped.input ? JSON.stringify(mapped.input) : '';
  const revision = useMemo(() => (mapped.input ? proposalRevisionHash(mapped.input) : ''), [mapped.input]);
  const stale = proposal !== null && builtFor !== inputKey;

  // ---------------------------------------------------------------- saved project
  const [hydrated, setHydrated] = useState(false);
  const [autosavePaused, setAutosavePaused] = useState(false);
  const [restored, setRestored] = useState<{ savedAt: string; production: SavedProduction; stripped: string[] } | null>(null);
  const [storageMsg, setStorageMsg] = useState('');
  const [draftError, setDraftError] = useState('');
  const [lastSaved, setLastSaved] = useState('');
  const [opened, setOpened] = useState<{ name: string; savedAt: string; fileRevision: string | null; production: SavedProduction; stripped: string[] } | null>(null);
  const [openError, setOpenError] = useState('');
  const openInput = useRef<HTMLInputElement>(null);
  const savedProduction: SavedProduction = weather ? { kind: 'weather', label: weather.source } : example ? { kind: 'test-example', label: WORKED_EXAMPLE_PRODUCTION.assumptions[0] } : { kind: 'none', label: '' };
  const current: SavedProject = { form: f, bom, production: savedProduction };

  /** Put a restored or imported project on the page. Nothing computed is taken from it. */
  const applyProject = (p: SavedProject) => {
    setF(p.form); setBom(p.bom.length ? p.bom : [{ ...EMPTY_BOM_ROW }]); setExample(p.production.kind === 'test-example');
    setWeather(null); setWeatherMsg(''); setLoad(null); setLoadMsg(''); setProposal(null); setBuiltFor(''); setServerError('');
  };

  useEffect(() => {
    const r = loadDraft();
    let base: ProposalForm = {};
    if (r.status === 'restored') { applyProject(r.project); base = r.project.form; setRestored({ savedAt: r.savedAt, production: r.project.production, stripped: r.stripped }); }
    else if (r.status === 'blocked') setStorageMsg(r.message);
    else if (r.status === 'rejected') { setDraftError(r.message); if (r.reason === 'newer') setAutosavePaused(true); }
    // REQ-27: a site the user confirmed on the Dashboard fills the blank fields only, labelled with its source.
    const h = takeSiteHandoff(browserStore());
    if (h) { const a = applySiteHandoff(base, h); setF(a.form); setHandoff({ confirmedAt: h.confirmedAt, applied: a.applied, differences: a.differences }); }
    setHydrated(true);
    // Runs once, on mount.
  }, []);

  const draftJson = JSON.stringify(current);
  useEffect(() => {
    if (!hydrated || autosavePaused) return;
    const t = setTimeout(() => {
      const r = saveDraft(JSON.parse(draftJson) as SavedProject, revision || null);
      if (r.ok) { setStorageMsg(''); setLastSaved(r.removed ? '' : r.savedAt); } else setStorageMsg(r.message);
    }, 400);
    return () => clearTimeout(t);
  }, [draftJson, revision, hydrated, autosavePaused]);
  // A recovery "Reload page" (lib/loading) writes the draft at once instead of losing the last 400 ms.
  const flushRef = useRef<() => void>(() => {});
  flushRef.current = () => { if (hydrated && !autosavePaused) saveDraft(JSON.parse(draftJson) as SavedProject, revision || null); };
  useEffect(() => onBeforeRecoveryReload(() => flushRef.current()), []);

  const discardDraft = () => {
    if (typeof window !== 'undefined' && !window.confirm('Clear the draft saved in this browser and empty the form? Save a project file first if you want to keep it.')) return;
    const r = clearDraft();
    setStorageMsg(r.ok ? '' : r.message);
    setRestored(null); setDraftError(''); setAutosavePaused(false); setLastSaved(''); setOpened(null); setOpenError('');
    applyProject({ form: {}, bom: [{ ...EMPTY_BOM_ROW }], production: { kind: 'none', label: '' } });
  };

  const saveFile = () => {
    try {
      const url = URL.createObjectURL(new Blob([serializeProject(current, revision || null)], { type: 'application/json' }));
      const a = document.createElement('a'); a.href = url; a.download = projectFileName(f.ref ?? ''); document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) { setOpenError(`The project file could not be prepared: ${(e as Error).message}`); }
  };

  const openFile = async (file: File | undefined) => {
    if (openInput.current) openInput.current.value = '';
    if (!file) return;
    setOpenError('');
    if (file.size > MAX_PROJECT_BYTES) { setOpenError(`Project file not opened: ${file.name} is larger than ${MAX_PROJECT_BYTES.toLocaleString('en-KE')} bytes, far more than a proposal project.`); return; }
    let text: string;
    try { text = await readText(file); } catch (e) { setOpenError(`Project file not opened: ${file.name} could not be read (${(e as Error).message}).`); return; }
    const r = readProject(text, 'file');
    if (!r.ok) { setOpenError(r.message.replace('Project file not opened', `Project file not opened (${file.name})`)); return; }
    applyProject(r.project); setRestored(null); setDraftError(''); setAutosavePaused(false);
    setOpened({ name: file.name, savedAt: r.savedAt, fileRevision: r.fileRevisionHash, production: r.project.production, stripped: r.stripped });
  };
  const when = (iso: string) => new Date(iso).toLocaleString('en-KE');

  /** Reopen a project saved to the EmersonEIMS account: the same strict check as a project file. */
  const openFromAccount = (editor: unknown) => {
    setOpenError('');
    const r = readProject(serializeProject(editor as SavedProject, null), 'file');
    if (!r.ok) { setOpenError(r.message.replace('Project file not opened', 'Saved account version not opened')); return; }
    applyProject(r.project); setRestored(null); setDraftError(''); setAutosavePaused(false);
    setOpened({ name: 'your EmersonEIMS account', savedAt: new Date().toISOString(), fileRevision: null, production: r.project.production, stripped: r.stripped });
  };

  const fetchWeather = async () => {
    const lat = Number(f['c.lat']), lon = Number(f['c.lon']);
    if (!(f['c.lat'] ?? '').trim() || !(f['c.lon'] ?? '').trim() || !Number.isFinite(lat) || !Number.isFinite(lon)) { setWeatherMsg('Enter the site latitude and longitude first.'); return; }
    setBusy('weather'); setWeatherMsg('');
    try {
      const r = await fetch(`/api/solar/hourly-weather?lat=${lat}&lon=${lon}&year=${year}`);
      const ct = r.headers.get('content-type') || '';
      if (!ct.includes('application/json')) { setWeatherMsg(`SERVICE UNAVAILABLE: HTTP ${r.status}`); return; }
      const j = await r.json();
      if (j?.status === 'OK') {
        setWeather(j as WeatherOk);
        // Blank site temperatures get the weather year's modelled defaults (labelled; typed values are kept).
        const d = applyWeatherTemperatureDefaults(f, j as WeatherOk);
        if (d.filled.length) { setF((x) => applyWeatherTemperatureDefaults(x, j as WeatherOk).form); setWeatherMsg(`Site temperatures filled from the weather year as a MODELLED default (${d.filled.filter((k) => k !== 't.source').map((k) => (k === 't.recordLowC' ? `record low ${d.form[k]} °C` : `high ${d.form[k]} °C`)).join(', ')}): replace them with the station record where you have it.`); }
      }
      else { setWeather(null); setWeatherMsg(j?.error ?? (j?.reason ? `${j.status}: ${j.reason}` : `HTTP ${r.status}`)); }
    } catch (e) { setWeatherMsg(`SERVICE UNAVAILABLE: ${(e as Error).message}`); }
    finally { setBusy(''); }
  };

  const onLoadFile = async (file: File | undefined) => {
    if (!file) return;
    let text: string;
    try { text = await readText(file); } catch (e) { setLoad(null); setLoadMsg(`${file.name} could not be read (${(e as Error).message}).`); return; }
    const p = parseLoadCsv(text, weather?.hours);
    if (p.values) { setLoad(p.values); setLoadMsg(`${file.name}: ${p.values.length} hourly values, ${Math.round(p.values.reduce((a, b) => a + b, 0)).toLocaleString('en-KE')} kWh in total.`); }
    else { setLoad(null); setLoadMsg(p.error); }
  };

  const build = async () => {
    if (!mapped.input) return;
    setBusy('json'); setServerError('');
    try {
      const r = await postProposal(mapped.input, 'json');
      if (!r.ok) { setProposal(null); setServerError(await errorOf(r)); return; }
      setProposal(await r.json()); setBuiltFor(inputKey);
    } catch (e) { setServerError((e as Error).message); }
    finally { setBusy(''); }
  };

  const download = async (format: 'xlsx' | 'pdf') => {
    if (!mapped.input) return;
    setBusy(format); setServerError('');
    try {
      const r = await postProposal(mapped.input, format);
      if (!r.ok) { setServerError(await errorOf(r)); return; }
      const name = /filename="([^"]+)"/.exec(r.headers.get('content-disposition') || '')?.[1] ?? `solar-proposal.${format}`;
      const url = URL.createObjectURL(await r.blob());
      const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) { setServerError((e as Error).message); }
    finally { setBusy(''); }
  };

  const loadExample = () => { setF(WORKED_EXAMPLE_FORM); setRunsRequested(1); setBom(WORKED_EXAMPLE_BOM.map((r) => ({ ...r }))); setExample(true); setWeather(null); setWeatherMsg(''); setLoad(null); setLoadMsg(''); setProposal(null); setServerError(''); setRestored(null); setOpened(null); };
  const clear = () => { setF({}); setRunsRequested(1); setBom([{ ...EMPTY_BOM_ROW }]); setExample(false); setWeather(null); setWeatherMsg(''); setLoad(null); setLoadMsg(''); setProposal(null); setServerError(''); setRestored(null); setOpened(null); };

  const p = production.result;
  const h = hybrid.result;
  const horizon = horizonFromForm(f);
  const sldPreview = sldPreviewFromForm(f);

  return (
    <div style={{ padding: 16, color: '#e2e8f0', maxWidth: 1200, margin: '0 auto' }}>
      <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 4 }}>Proposal</h1>
      <p style={{ fontSize: 13, color: '#94a3b8', marginBottom: 12 }}>
        From datasheets to a technical and commercial proposal: design checks, hourly production on a past weather year, optional hybrid balance, priced bill of materials and the customer&apos;s own tariff. Any REFUSE blocks the proposal; an unpriced item leaves it without a total; a proposal stays DRAFT until EmersonEIMS approves its exact inputs through your EmersonEIMS account (sign in below).
      </p>
      <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
        <button type="button" onClick={loadExample} style={btn}>Load worked example (test values, not a recommendation)</button>
        <button type="button" onClick={clear} style={{ ...btn, background: 'transparent', color: '#94a3b8' }}>Clear</button>
        <a href="#/design-check" style={{ fontSize: 13, color: '#fbbf24', alignSelf: 'center' }}>← Design Check</a>
      </div>
      {example ? (
        <div role="note" style={{ ...box, borderColor: '#f59e0b', color: '#fde68a', fontSize: 13, marginBottom: 12 }}>
          TEST VALUES: the worked example uses the module, inverter, prices, tariff and production figures from the regression test. They are not a product recommendation, a real price or a real tariff. The production figures are test values, not a simulation, until you fetch the hourly weather.
        </div>
      ) : null}

      {handoff ? (
        <section role="status" aria-label="Site from the Dashboard" style={{ ...box, borderColor: '#38bdf8', marginBottom: 12, fontSize: 13 }}>
          <div style={{ fontWeight: 600, color: '#7dd3fc' }}>Site from the Dashboard (confirmed {when(handoff.confirmedAt)})</div>
          {handoff.applied.length ? <div>Pre-filled: {handoff.applied.map((x) => `${x.label} ${x.value}`).join(' · ')}. Each is labelled with its source; edit any of them freely.</div> : <div>Nothing was pre-filled: every field it carries was already filled.</div>}
          {handoff.differences.length ? (
            <div style={{ marginTop: 6 }}>
              Already filled here, so not changed: {handoff.differences.map((x) => `${x.label}: "${x.current}" here, "${x.value}" on the Dashboard`).join(' · ')}
              <div style={{ marginTop: 6 }}><button type="button" style={btn} onClick={() => { setF((x) => replaceWithHandoff(x, handoff.differences)); setHandoff({ ...handoff, applied: [...handoff.applied, ...handoff.differences], differences: [] }); }}>Use the Dashboard values instead</button></div>
            </div>
          ) : null}
          <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>Not carried: irradiance, the current air temperature and the roof footprint (not design values). Fetch the hourly weather below for this site.</div>
        </section>
      ) : null}

      <section style={{ ...box, marginBottom: 12 }} aria-label="Saved project">
        <h2 style={{ fontSize: 16, fontWeight: 600, color: '#fbbf24', margin: '0 0 8px' }}>Saved project</h2>
        <p role="note" style={{ fontSize: 12, color: '#fde68a', margin: '0 0 8px' }}>{SAVED_HERE_ONLY_NOTE}</p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <button type="button" onClick={saveFile} style={btn}>Save project file (.json)</button>
          <button type="button" onClick={() => openInput.current?.click()} style={btn}>Open project file</button>
          <input ref={openInput} type="file" accept=".json,application/json" aria-label="Open project file (.json)" hidden onChange={(e) => openFile(e.target.files?.[0])} />
          <button type="button" onClick={discardDraft} style={{ ...btn, background: 'transparent', color: '#94a3b8' }}>Clear draft</button>
        </div>
        <p style={{ fontSize: 12, color: '#94a3b8', margin: '8px 0 0' }}>
          The form and the bill of materials are saved in this browser as you type{lastSaved ? ` (last saved ${when(lastSaved)})` : ''}. The project file also holds the production source and the revision. Hourly weather, the load file and the built proposal are not saved: they are recomputed. {SIGN_OFFS_NOT_RESTORED}
        </p>
        {restored ? (
          <div role="status" style={{ fontSize: 13, color: '#cbd5e1', marginTop: 8 }}>
            Restored your draft from this browser (saved {when(restored.savedAt)}).
            {restored.production.kind === 'weather' ? ` Production was from ${restored.production.label}; the hourly weather is not stored, so fetch it again to recompute production and the revision.` : ''}
            {restored.stripped.length ? ` Not restored: ${restored.stripped.join(', ')}.` : ''}
          </div>
        ) : null}
        {opened ? (
          <div role="status" style={{ fontSize: 13, color: '#cbd5e1', marginTop: 8, wordBreak: 'break-word' }}>
            Opened {opened.name} (saved {when(opened.savedAt)}). The proposal is DRAFT.
            {opened.production.kind === 'weather' ? ` Production was from ${opened.production.label}; fetch the hourly weather again to recompute it.` : ''}
            {opened.stripped.length ? ` Ignored from the file: ${opened.stripped.join(', ')}.` : ''}
            <div style={{ fontSize: 12, marginTop: 4, wordBreak: 'break-all' }}>
              Revision recomputed from the opened inputs: {revision ? <code>{revision}</code> : 'available once the inputs are complete'}
              {opened.fileRevision ? <> · the file stated <code>{opened.fileRevision}</code> ({revision === opened.fileRevision ? 'matches' : revision ? 'differs: the recomputed one applies' : 'not yet comparable'})</> : ' · the file stated no revision'}
            </div>
          </div>
        ) : null}
        {storageMsg ? <p role="alert" style={{ color: '#fca5a5', fontSize: 13, margin: '8px 0 0' }}>{storageMsg}</p> : null}
        {draftError ? <p role="alert" style={{ color: '#fca5a5', fontSize: 13, margin: '8px 0 0' }}>{draftError}{autosavePaused ? ' Autosave is paused so that draft is not overwritten; use Clear draft to start again.' : ''}</p> : null}
        {openError ? <p role="alert" style={{ color: '#fca5a5', fontSize: 13, margin: '8px 0 0' }}>{openError}</p> : null}
      </section>

      <div style={{ display: 'grid', gap: 12 }}>
        {GROUPS.map((g) => <Fieldset key={g.id} g={g} f={f} set={set} />)}

        <section style={box} aria-label="Cable runs">
          <h2 style={{ fontSize: 16, fontWeight: 600, color: '#fbbf24', margin: '0 0 8px' }}>Cable runs (optional)</h2>
          <div style={{ display: 'grid', gap: 8 }}>
            {Array.from({ length: runsShown }, (_, k) => (
              <div key={k}>
                <Fieldset g={cableRunGroup(k + 1)} f={f} set={set} />
                {runsShown > 1 ? <button type="button" onClick={() => { setF((x) => removeCableRun(x, k + 1)); setRunsRequested(Math.max(1, runsShown - 1)); }} style={{ ...btn, marginTop: 4 }} aria-label={`Remove cable run ${k + 1}`}>Remove cable run {k + 1}</button> : null}
              </div>
            ))}
          </div>
          <button type="button" onClick={() => setRunsRequested(runsShown + 1)} disabled={runsShown >= MAX_CABLE_RUNS} style={{ ...btn, marginTop: 8, opacity: runsShown >= MAX_CABLE_RUNS ? 0.5 : 1 }}>Add cable run{runsShown >= MAX_CABLE_RUNS ? ` (${MAX_CABLE_RUNS} at most)` : ''}</button>
        </section>
        <Fieldset g={acProtectionGroup(Array.from({ length: runsShown }, (_, k) => (f[`${cableRunPrefix(k + 1)}name`] ?? '').trim()).filter(Boolean))} f={f} set={set} />

        <section style={box} aria-label="Weather and production">
          <h2 style={{ fontSize: 16, fontWeight: 600, color: '#fbbf24', margin: '0 0 8px' }}>Weather and production</h2>
          <p style={{ fontSize: 12, color: '#94a3b8', margin: '0 0 8px' }}>Hourly irradiance and temperature for {year} at the site coordinates, then an hourly simulation with losses: {horizon.profile ? LOSSES_SOURCE_WITH_HORIZON : `${LOSSES_SOURCE} (14.08 %)`}.</p>
          <button type="button" onClick={fetchWeather} disabled={busy === 'weather'} style={btn}>{busy === 'weather' ? 'Fetching…' : 'Fetch hourly weather'}</button>
          {weatherMsg ? <p style={{ color: '#fca5a5', fontSize: 13, marginTop: 8 }}>{weatherMsg}</p> : null}
          {weather ? <p style={{ fontSize: 12, color: '#cbd5e1', marginTop: 8 }}>Weather: {weather.source} ({weather.hours} hours).{weather.notes?.length ? ` ${weather.notes.join(' ')}` : ''}</p> : null}
          <ModuleTemperaturePanel f={f} weather={weather} />
          {production.error ? <p style={{ color: '#fbbf24', fontSize: 13 }}>Production: {production.error}</p> : null}
          {p ? (
            <div style={{ marginTop: 8, fontSize: 13 }}>
              <div style={{ fontWeight: 700 }}>{weather ? 'Simulated' : 'TEST values (not a simulation)'}: {p.annualKwh.toLocaleString('en-KE')} kWh/year · specific yield {p.specificYieldKwhPerKwp} kWh/kWp · clipped {p.clippedKwh} kWh · PR {p.performanceRatio}</div>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>{p.assumptions[0]} {p.engineVersion}</div>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>{p.temperatureModel ? `${p.temperatureModel.text}${p.temperatureLossPct !== undefined ? ` Temperature loss ${p.temperatureLossPct} % of the DC energy at 25 °C (modelled).` : ''}` : 'Module temperature model not stated by this result (test values): fetch the weather to simulate with the chosen mounting.'}</div>
              {p.shading ? <ShadingView s={p.shading} /> : null}
            </div>
          ) : null}
        </section>

        <section style={box} aria-label="Horizon shading">
          <h2 style={{ fontSize: 16, fontWeight: 600, color: '#fbbf24', margin: '0 0 8px' }}>Horizon shading (optional)</h2>
          <p style={{ fontSize: 12, color: '#94a3b8', margin: '0 0 8px' }}>
            Obstructions seen from the array (survey with an inclinometer and compass, or a horizon photo). Azimuth clockwise from north (0 = N, 90 = E, 180 = S, 270 = W). Direct sunlight is blocked whenever the sun is lower than the horizon at its azimuth; diffuse light is not reduced. With a horizon, the PVWatts 3 % shading allowance is replaced by this calculation. Leave all three empty for no horizon shading. Method: docs/engineering/solar-sld-and-shading.md.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 8 }}>
            <label style={{ fontSize: 12, color: '#cbd5e1' }}>Sectors: from azimuth, to azimuth, elevation (°), one per line
              <textarea aria-label="Horizon sectors" rows={4} value={f['sh.sectors'] ?? ''} onChange={(e) => set('sh.sectors', e.target.value)} placeholder="e.g. 60,120,15" style={{ ...inputStyle, fontFamily: 'monospace' }} />
            </label>
            <label style={{ fontSize: 12, color: '#cbd5e1' }}>Obstacles: name, height above array (m), distance (m), azimuth (°), width (m), one per line
              <textarea aria-label="Obstacles" rows={4} value={f['sh.obstacles'] ?? ''} onChange={(e) => set('sh.obstacles', e.target.value)} placeholder="e.g. water tank,4,12,90,3" style={{ ...inputStyle, fontFamily: 'monospace' }} />
            </label>
            <label style={{ fontSize: 12, color: '#cbd5e1' }}>Source of the horizon (survey, date, by whom)
              <input value={f['sh.source'] ?? ''} onChange={(e) => set('sh.source', e.target.value)} style={inputStyle} />
            </label>
          </div>
          {horizon.errors.length ? <ul role="alert" style={{ fontSize: 12, color: '#fca5a5', paddingLeft: 16 }}>{horizon.errors.map((x) => <li key={x}>{x}</li>)}</ul> : null}
          {horizon.profile ? <HorizonChart profile={horizon.profile} /> : null}
          {horizon.profile && !p?.shading ? <p style={{ fontSize: 12, color: '#94a3b8' }}>The monthly losses appear under Weather and production once the hourly weather is fetched.</p> : null}
        </section>

        <section style={box} aria-label="Single-line diagram">
          <h2 style={{ fontSize: 16, fontWeight: 600, color: '#fbbf24', margin: '0 0 8px' }}>Single-line diagram (preview)</h2>
          {sldPreview.model ? <SldView m={sldPreview.model} /> : <p style={{ fontSize: 12, color: '#94a3b8' }}>Shown once the module, inverter, array design and site temperatures are complete. Waiting for: {sldPreview.errors.join('; ')}</p>}
        </section>

        <section style={box} aria-label="Hybrid balance">
          <h2 style={{ fontSize: 16, fontWeight: 600, color: '#fbbf24', margin: '0 0 8px' }}>Hybrid balance (optional)</h2>
          <p style={{ fontSize: 12, color: '#94a3b8', margin: '0 0 8px' }}>Upload an hourly load: one kWh value per hour, one per line (a header line and a timestamp column are allowed), the same number of hours as the weather year. Gaps are not filled.</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 8 }}>
            <label style={{ fontSize: 12, color: '#cbd5e1' }}>Hourly load file (CSV)
              <input type="file" accept=".csv,.txt,text/csv,text/plain" onChange={(e) => onLoadFile(e.target.files?.[0])} style={{ ...inputStyle, padding: 4 }} />
            </label>
            <label style={{ fontSize: 12, color: '#cbd5e1' }}>Load source (required)
              <input value={f['h.loadSource'] ?? ''} onChange={(e) => set('h.loadSource', e.target.value)} style={inputStyle} />
            </label>
          </div>
          {loadMsg ? <p style={{ fontSize: 12, color: load ? '#cbd5e1' : '#fca5a5' }}>{loadMsg}</p> : null}
          <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>{HYBRID_GROUPS.map((g) => <Fieldset key={g.id} g={g} f={f} set={set} />)}</div>
          {hybrid.error ? <p style={{ color: '#fbbf24', fontSize: 13 }}>Hybrid: {hybrid.error}</p> : null}
          {h ? (
            <div style={{ marginTop: 8, fontSize: 13 }}>
              <div style={{ fontWeight: 700 }}>Renewable fraction {(h.renewableFraction * 100).toFixed(1)} % · unserved {h.totals.unservedKwh} kWh in {h.unservedHours} h</div>
              <table style={{ fontSize: 12, borderCollapse: 'collapse', marginTop: 4 }}><tbody>
                {([['Load', h.totals.loadKwh], ['PV', h.totals.pvKwh], ['PV to load', h.totals.pvToLoadKwh], ['PV to battery', h.totals.pvToBatteryKwh], ['Battery to load', h.totals.batteryToLoadKwh], ['Grid import', h.totals.gridImportKwh], ['Grid export', h.totals.gridExportKwh], ['Generator', h.totals.generatorKwh], ['Generator fuel (L)', h.totals.generatorFuelL], ['Generator hours', h.totals.generatorHours], ['Curtailed', h.totals.curtailedKwh]] as Array<[string, number]>).map(([k, v]) => (
                  <tr key={k}><td style={td}>{k}</td><td style={{ ...td, textAlign: 'right' }}>{v.toLocaleString('en-KE')}{/fuel|hours/i.test(k) ? '' : ' kWh'}</td></tr>
                ))}
              </tbody></table>
              <ul style={{ fontSize: 11, color: '#94a3b8', paddingLeft: 16 }}>{h.assumptions.map((a) => <li key={a}>{a}</li>)}</ul>
            </div>
          ) : null}
        </section>

        <section style={box} aria-label="Bill of materials">
          <h2 style={{ fontSize: 16, fontWeight: 600, color: '#fbbf24', margin: '0 0 8px' }}>Bill of materials</h2>
          <p style={{ fontSize: 12, color: '#94a3b8', margin: '0 0 8px' }}>Leave a rate empty if it is not yet quoted: the item shows as &quot;{REQUEST_QUOTATION}&quot; and the proposal has no total. A rate needs its source and date.</p>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ fontSize: 12, borderCollapse: 'collapse', width: '100%', minWidth: 760 }}>
              <thead><tr>{['Item', 'Model', 'Qty', 'Unit', 'Rate (KES)', 'Rate source', 'Rate date', ''].map((x) => <th key={x} style={th}>{x}</th>)}</tr></thead>
              <tbody>
                {bom.map((r, i) => (
                  <tr key={i}>
                    {(['item', 'model', 'quantity', 'unit', 'rate', 'rateSource', 'rateDate'] as Array<keyof BomRow>).map((k) => (
                      <td key={k} style={td}><input aria-label={`${k} row ${i + 1}`} type={k === 'rateDate' ? 'date' : 'text'} value={r[k]} placeholder={k === 'rate' ? REQUEST_QUOTATION : ''} onChange={(e) => setRow(i, k, e.target.value)} style={{ ...inputStyle, marginTop: 0 }} /></td>
                    ))}
                    <td style={td}><button type="button" onClick={() => setBom((rows) => rows.filter((_, j) => j !== i))} style={{ ...btn, padding: '4px 8px' }} aria-label={`Remove row ${i + 1}`}>×</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button type="button" onClick={() => setBom((rows) => [...rows, { ...EMPTY_BOM_ROW }])} style={{ ...btn, marginTop: 8 }}>Add row</button>
        </section>

        <Fieldset g={FINANCE} f={f} set={set} />
        <ToolAccountPanel
          tool="solar" documentType="proposal" content={mapped.input ?? null} revision={revision} editor={current}
          defaultName={(f.ref ?? '').trim() || (f['c.name'] ?? '').trim() || 'Solar proposal'} onOpen={openFromAccount}
          returnPath={typeof window === 'undefined' ? '/solar-genius-pro' : `${window.location.pathname}${window.location.hash}`}
        />
        <section style={{ ...box, borderColor: '#f59e0b' }} aria-label="Engineer approval">
          <h2 style={{ fontSize: 16, fontWeight: 600, color: '#fbbf24', margin: '0 0 8px' }}>Approval</h2>
          <p role="note" style={{ fontSize: 13, color: '#fde68a', margin: 0 }}>{APPROVAL_LOCKED_NOTICE}</p>
          <p style={{ fontSize: 12, color: '#94a3b8', margin: '6px 0 0' }}>An approval will be locked to this revision of the inputs; any later edit returns the proposal to DRAFT.</p>
          <p style={{ fontSize: 12, color: '#cbd5e1', margin: '6px 0 0', wordBreak: 'break-all' }}>Revision (SHA-256 of the inputs): {revision ? <code>{revision}</code> : 'available once the inputs are complete'}</p>
        </section>

        <section style={box} aria-live="polite" aria-label="Proposal">
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
            <button type="button" onClick={build} disabled={!mapped.input || busy !== ''} style={{ ...primary, opacity: mapped.input ? 1 : 0.5 }}>{busy === 'json' ? 'Building…' : 'Build proposal'}</button>
            <button type="button" onClick={() => download('xlsx')} disabled={!mapped.input || busy !== ''} style={{ ...btn, opacity: mapped.input ? 1 : 0.5 }}>{busy === 'xlsx' ? 'Preparing…' : 'Download Excel'}</button>
            <button type="button" onClick={() => download('pdf')} disabled={!mapped.input || busy !== ''} style={{ ...btn, opacity: mapped.input ? 1 : 0.5 }}>{busy === 'pdf' ? 'Preparing…' : 'Download PDF'}</button>
          </div>
          {mapped.errors.length ? (
            <div style={{ fontSize: 12, color: '#fca5a5' }}>Before a proposal can be built:<ul style={{ paddingLeft: 16, margin: '4px 0' }}>{mapped.errors.map((e) => <li key={e}>{e}</li>)}</ul></div>
          ) : null}
          {mapped.warnings.length ? <ul style={{ fontSize: 12, color: '#fbbf24', paddingLeft: 16 }}>{mapped.warnings.map((w) => <li key={w}>{w}</li>)}</ul> : null}
          {serverError ? <p style={{ color: '#fca5a5', fontSize: 13 }}>Refused: {serverError}</p> : null}
          {proposal ? <ProposalView p={proposal} stale={stale} /> : null}
        </section>
      </div>
    </div>
  );
}

/** The modelled module and DC cable temperatures for the current form (2026-11-29), shown before the proposal is built. */
function ModuleTemperaturePanel({ f, weather }: { f: ProposalForm; weather: WeatherOk | null }) {
  const t = thermalFromForm(f);
  const lo = Number(f['t.recordLowC']), hi = Number(f['t.maxAmbientC']);
  const have = (f['t.recordLowC'] ?? '').trim() !== '' && (f['t.maxAmbientC'] ?? '').trim() !== '' && Number.isFinite(lo) && Number.isFinite(hi);
  const d = have ? designTemperatures({ recordLowC: lo, maxAmbientC: hi }, t) : null;
  const w = weather ? weatherTemperatureDefaults(weather) : null;
  const r1 = (x: number) => Math.round(x * 10) / 10;
  return (
    <div aria-label="Module temperature (modelled)" style={{ marginTop: 8, fontSize: 12, borderLeft: '3px solid #f59e0b', paddingLeft: 8 }}>
      <div style={{ fontWeight: 600 }}>Module temperature (modelled, not measured)</div>
      <div>Mounting: {MOUNTING_INFO[t.mounting].label}{t.mountingAssumed ? ' — ASSUMED' : ''} · U_c {t.ucWm2K} W/m²K · α {t.alpha} · η {r1(t.efficiency * 1000) / 10} % ({t.efficiencySource})</div>
      {d ? (
        <div>Cold (record low {lo} °C, dawn): module {r1(d.coldModuleC)} °C · hot ({hi} °C, 1000 W/m²): module {r1(d.hotModuleC)} °C. DC cable ambient: {DC_CABLE_ROUTES.map((r) => `${DC_CABLE_ROUTE_LABEL[r]} ${dcCableAmbient(r, hi, t).ambientC} °C`).join(' · ')}.</div>
      ) : <div style={{ color: '#94a3b8' }}>Enter the record low and high (or fetch the weather to fill them) to see the modelled module temperatures.</div>}
      {w ? <div style={{ color: '#94a3b8' }}>Weather year (modelled default): lowest hour {w.recordLowC} °C, hottest daylight hour {w.maxAmbientC} °C.</div> : null}
      {temperatureModelled(f, 't.recordLowC') || temperatureModelled(f, 't.maxAmbientC') ? <div style={{ color: '#fbbf24' }}>The {[temperatureModelled(f, 't.recordLowC') ? 'record low' : null, temperatureModelled(f, 't.maxAmbientC') ? 'high' : null].filter(Boolean).join(' and ')} above came from the weather year, not a station record: a string close to its voltage limit is shown as WARN until you enter the station value.</div> : null}
      <div style={{ fontSize: 11, color: '#94a3b8' }}>{MODULE_TEMPERATURE_BASIS}. Wind cooling ignored (conservative).</div>
    </div>
  );
}

function ProposalView({ p, stale }: { p: Proposal; stale: boolean }) {
  const h2: React.CSSProperties = { fontSize: 15, fontWeight: 600, color: '#fbbf24', margin: '16px 0 6px' };
  // FOR ISSUE is shown only with a verified approval.
  const shown: Proposal['status'] = p.status === 'FOR ISSUE' && !p.approval ? 'DRAFT' : p.status;
  return (
    <div>
      {stale ? <p style={{ fontSize: 12, color: '#fbbf24' }}>The inputs have changed since this proposal was built. Build it again before using it.</p> : null}
      <div style={{ border: `2px solid ${statusColour[shown]}`, borderRadius: 10, padding: 12 }}>
        <div style={{ fontSize: 18, fontWeight: 700, color: statusColour[shown] }}>{shown === 'FOR ISSUE' ? 'FOR ISSUE' : `${shown}: NOT FOR ISSUE`} · {p.reference}</div>
        <div style={{ fontSize: 12, color: '#cbd5e1' }}>{p.client.name} · {p.client.siteAddress} ({p.client.lat}, {p.client.lon}){p.site ? ` · ${[p.site.mounting ? `${p.site.mounting}-mounted` : null, p.site.elevationM !== undefined ? `${p.site.elevationM} m elevation` : null, p.site.usableAreaM2 !== undefined ? `${p.site.usableAreaM2} m² usable` : null].filter(Boolean).join(', ')}` : ''} · {p.system.dcKwp} kWp DC / {p.system.acKw} kW AC · {p.system.modules} modules in {p.system.strings} strings{p.system.batteryKwh !== null ? ` · battery ${p.system.batteryKwh} kWh nominal` : ''}</div>
        <div style={{ fontSize: 12, color: '#cbd5e1', wordBreak: 'break-all' }}>Revision (SHA-256 of the inputs): <code>{p.revisionHash}</code></div>
        <div style={{ fontSize: 12, color: '#fde68a' }}>{p.approval ? (p.approval.registration === 'EmersonEIMS company approval' ? `APPROVED FOR ISSUE BY EMERSONEIMS: approved by ${p.approval.reviewerName} on ${p.approval.approvedAt.slice(0, 10)} for this revision` : `Approved by ${p.approval.reviewerName} (${p.approval.registration}) on ${p.approval.approvedAt} for this revision`) : APPROVAL_LOCKED_NOTICE}</div>
        {p.statusReasons.length ? <ul style={{ fontSize: 12, paddingLeft: 16, margin: '6px 0 0' }}>{p.statusReasons.map((r) => <li key={r}>{r}</li>)}</ul> : null}
      </div>

      <h3 style={h2}>Design checks</h3>
      <div style={{ overflowX: 'auto' }}><table style={{ fontSize: 12, borderCollapse: 'collapse', width: '100%' }}>
        <thead><tr>{['Check', 'Verdict', 'Value', 'Limit', 'Margin', 'Reference'].map((x) => <th key={x} style={th}>{x}</th>)}</tr></thead>
        <tbody>{p.checks.map((c) => (
          <tr key={c.id}><td style={td}>{c.title}{c.note ? <div style={{ color: '#fbbf24' }}>{c.note}</div> : null}</td><td style={{ ...td, color: colour[c.verdict], fontWeight: 700 }}>{c.verdict}</td><td style={td}>{c.value} {c.unit}</td><td style={td}>{c.limit} {c.unit}</td><td style={td}>{c.marginPct} %</td><td style={{ ...td, color: '#94a3b8' }}>{c.formula} · {c.reference}</td></tr>
        ))}</tbody>
      </table></div>

      <h3 style={h2}>Schedule</h3>
      <table style={{ fontSize: 12, borderCollapse: 'collapse', width: '100%' }}>
        <thead><tr>{['Item', 'Model', 'Qty', 'Unit', 'Datasheet'].map((x) => <th key={x} style={th}>{x}</th>)}</tr></thead>
        <tbody>{p.schedule.map((s, i) => (
          <tr key={i}><td style={td}>{s.item}</td><td style={td}>{s.model}</td><td style={td}>{s.quantity}</td><td style={td}>{s.unit}</td><td style={{ ...td, color: '#94a3b8' }}>{s.datasheet ?? ''}{s.verified === undefined ? '' : s.verified ? ' (verified)' : ' (NOT verified)'}</td></tr>
        ))}</tbody>
      </table>

      <h3 style={h2}>Costing</h3>
      <div style={{ overflowX: 'auto' }}><table style={{ fontSize: 12, borderCollapse: 'collapse', width: '100%' }}>
        <thead><tr>{['Item', 'Model', 'Qty', 'Rate', 'Source / date', 'Amount'].map((x) => <th key={x} style={th}>{x}</th>)}</tr></thead>
        <tbody>
          {p.costing.lines.map((l, i) => (
            <tr key={i}><td style={td}>{l.item}</td><td style={td}>{l.model}</td><td style={td}>{l.quantity} {l.unit}</td><td style={td}>{l.rate ? kes(l.rate.valueKes) : REQUEST_QUOTATION}</td><td style={{ ...td, color: '#94a3b8' }}>{l.rate ? `${l.rate.source}, ${l.rate.date}` : ''}</td><td style={{ ...td, textAlign: 'right' }}>{kes(l.amountKes)}</td></tr>
          ))}
          <tr><td style={{ ...td, fontWeight: 700 }} colSpan={5}>Capital cost</td><td style={{ ...td, textAlign: 'right', fontWeight: 700 }}>{p.costing.capexKes === null ? `no total: ${REQUEST_QUOTATION.toLowerCase()} for ${p.costing.unpriced.join(', ')}` : kes(p.costing.capexKes)}</td></tr>
        </tbody>
      </table></div>

      <h3 style={h2}>Energy</h3>
      <div style={{ fontSize: 12 }}>
        Year 1: {p.energy.year1Kwh.toLocaleString('en-KE')} kWh · used on site {p.energy.usefulYear1Kwh === null ? 'unknown' : `${p.energy.usefulYear1Kwh.toLocaleString('en-KE')} kWh`} · exported {p.energy.exportYear1Kwh.toLocaleString('en-KE')} kWh · clipped {p.energy.clippedKwh} kWh · specific yield {p.energy.specificYield} kWh/kWp · PR {p.energy.performanceRatio}
        <div style={{ color: '#94a3b8' }}>{p.energy.source}</div>
      </div>

      <h3 style={h2}>Temperatures (modelled)</h3>
      <div style={{ fontSize: 12 }} aria-label="Modelled temperatures">
        Site design temperatures: record low {p.temperature.recordLowC} °C{p.temperature.recordLowModelled ? ' (MODELLED weather-year default)' : ''}, high {p.temperature.maxAmbientC} °C{p.temperature.maxAmbientModelled ? ' (MODELLED weather-year default)' : ''} ({p.temperature.source}).
        <div>Mounting: {p.temperature.mountingLabel}{p.temperature.mountingAssumed ? ' (ASSUMED: choose the mounting to confirm)' : ''} · U_c {p.temperature.ucWm2K} W/m²K · η {p.temperature.efficiency}</div>
        <div>Modelled module temperature: {p.temperature.coldModuleC} °C at the record low (dawn), {p.temperature.hotModuleC} °C at the high in full sun (1000 W/m²).</div>
        <div style={{ color: '#94a3b8' }}>{p.temperature.basis}. Energy simulation: {p.temperature.productionModel ?? 'model not stated by the production result'}</div>
      </div>

      <h3 style={h2}>Single-line diagram</h3>
      <SldView m={p.sld} />

      {p.shading ? <><h3 style={h2}>Horizon shading</h3><ShadingView s={p.shading} /></> : null}

      <h3 style={h2}>Finance</h3>
      {p.finance ? (
        <>
          <div style={{ fontSize: 12 }}>NPV {kes(p.finance.npvKes)} · IRR {p.finance.irrPct === null ? 'no unique IRR' : `${p.finance.irrPct} %`} · simple payback {p.finance.simplePaybackYears === null ? 'not within the lifetime' : `${p.finance.simplePaybackYears} years`} · LCOE KES {p.finance.lcoeKesPerKwh}/kWh</div>
          <div style={{ overflowX: 'auto', maxHeight: 320, overflowY: 'auto' }}><table style={{ fontSize: 12, borderCollapse: 'collapse', width: '100%', marginTop: 6 }}>
            <thead><tr>{['Year', 'Energy (kWh)', 'Savings (KES)', 'O&M (KES)', 'Replacements (KES)', 'Net (KES)', 'Cumulative (KES)'].map((x) => <th key={x} style={th}>{x}</th>)}</tr></thead>
            <tbody>{p.finance.cashflows.map((c) => (
              <tr key={c.year}>{[c.year, c.energyKwh, c.savingsKes, c.omKes, c.replacementKes, c.netKes, c.cumulativeKes].map((v, i) => <td key={i} style={{ ...td, textAlign: 'right', color: i === 6 && v < 0 ? '#fca5a5' : undefined }}>{v.toLocaleString('en-KE')}</td>)}</tr>
            ))}</tbody>
          </table></div>
          <h4 style={{ fontSize: 13, margin: '10px 0 4px' }}>Sensitivity</h4>
          <div style={{ fontSize: 11, color: '#94a3b8' }}>{p.finance.sensitivity.note}</div>
          <table aria-label="Finance sensitivity" style={{ fontSize: 12, borderCollapse: 'collapse', width: '100%', marginTop: 4 }}>
            <thead><tr>{['Variable', 'Change', 'NPV (KES)', 'IRR', 'Payback'].map((x) => <th key={x} style={th}>{x}</th>)}</tr></thead>
            <tbody>{p.finance.sensitivity.rows.map((r) => (
              <tr key={`${r.variable}${r.changePct}`}><td style={td}>{r.variable}</td><td style={td}>{r.changePct > 0 ? '+' : ''}{r.changePct} %</td><td style={{ ...td, textAlign: 'right' }}>{r.npvKes.toLocaleString('en-KE')}</td><td style={td}>{r.irrPct === null ? 'no unique IRR' : `${r.irrPct} %`}</td><td style={td}>{r.simplePaybackYears === null ? 'not within the lifetime' : `${r.simplePaybackYears} years`}</td></tr>
            ))}</tbody>
          </table>
        </>
      ) : <p style={{ fontSize: 12, color: '#94a3b8' }}>No financial result: it needs every item priced and a known self-consumption (see the reasons above).</p>}

      <h3 style={h2}>Disclosures</h3>
      <ul style={{ fontSize: 12, color: '#cbd5e1', paddingLeft: 16 }}>{p.disclosures.map((d) => <li key={d}>{d}</li>)}</ul>
      <div style={{ fontSize: 11, color: '#94a3b8' }}>{p.versions.join(' · ')}</div>
    </div>
  );
}

/** The diagram as SVG text from sld.ts (all text escaped there); the PDF draws the same model. */
function SldView({ m }: { m: SldModel }) {
  const svg = useMemo(() => sldToSvg(m), [m]);
  return (
    <div>
      <div style={{ overflowX: 'auto', background: '#fff', borderRadius: 8 }}>
        <div style={{ minWidth: 900 }} dangerouslySetInnerHTML={{ __html: svg }} />
      </div>
      <p style={{ fontSize: 11, color: '#94a3b8', margin: '4px 0 0' }}>{m.legend} {m.engineVersion}</p>
    </div>
  );
}

function ShadingView({ s }: { s: ShadingSummary }) {
  return (
    <div style={{ marginTop: 8 }}>
      <div style={{ fontSize: 13, fontWeight: 700 }}>Horizon shading (computed factor, included above): AC energy loss {s.annual.energyLossPct ?? 0} % · beam loss {s.annual.beamLossPct ?? 0} % · {s.annual.unshadedAnnualKwh.toLocaleString('en-KE')} kWh unshaded → {s.annual.shadedAnnualKwh.toLocaleString('en-KE')} kWh</div>
      <div style={{ overflowX: 'auto' }}><table style={{ fontSize: 12, borderCollapse: 'collapse', width: '100%', marginTop: 4 }}>
        <thead><tr>{SHADING_HEAD.map((x) => <th key={x} style={th}>{x}</th>)}</tr></thead>
        <tbody>{shadingRows(s).map((r) => <tr key={r[0]}>{r.map((v, i) => <td key={i} style={{ ...td, textAlign: i ? 'right' : 'left', fontWeight: r[0] === 'Year' ? 700 : undefined }}>{v}</td>)}</tr>)}</tbody>
      </table></div>
      <ul style={{ fontSize: 11, color: '#94a3b8', paddingLeft: 16 }}>
        <li>{s.method}</li><li>{s.diffuseTreatment}</li>
        <li>Sky-view factor (horizontal) {s.skyViewFactorHorizontal}; indicative diffuse loss NOT applied: {s.indicativeDiffuseLossPct ?? 0} % of plane-of-array irradiation.</li>
        <li>Horizon source: {s.horizon.source}. {s.engineVersion}</li>
      </ul>
    </div>
  );
}

/** Horizon elevation against azimuth (input check only; the numbers are in the table). */
function HorizonChart({ profile }: { profile: HorizonProfile }) {
  const W = 720, H = 160, L = 34, B = 20;
  const pts = Array.from({ length: 361 }, (_, a) => `${L + (a / 360) * (W - L - 6)},${H - B - (horizonElevationDeg(profile, a) / 90) * (H - B - 8)}`).join(' ');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Horizon elevation by azimuth" style={{ maxWidth: W, marginTop: 8 }}>
      <rect x={L} y={8} width={W - L - 6} height={H - B - 8} fill="none" stroke="#475569" />
      {[0, 90, 180, 270, 360].map((a) => <text key={a} x={L + (a / 360) * (W - L - 6)} y={H - 6} fontSize="10" fill="#94a3b8" textAnchor="middle">{a}°</text>)}
      {[0, 30, 60, 90].map((e) => <text key={e} x={L - 4} y={H - B - (e / 90) * (H - B - 8) + 3} fontSize="10" fill="#94a3b8" textAnchor="end">{e}°</text>)}
      <polyline points={pts} fill="none" stroke="#fbbf24" strokeWidth="1.5" />
    </svg>
  );
}
