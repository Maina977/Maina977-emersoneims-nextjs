// 8-STEP PROJECT CHECKLIST
// Load → Roof → Panels → Inverter → Battery → Safety → Permits → Handover
//
// Audit 2026-12-06 (M16): the wizard could not be finished beyond step 4 (steps
// 4, 5 and 7 had no form, so "Next" stayed disabled; the safety ticks were never
// saved into the project). It also showed durations per step ("1-2 days",
// "3-7 days") with no source, a "typical range 15-35°" roof hint that does not
// fit Kenya's near-equator sites, and three brand-named panel options. Now every
// step has its own inputs, the battery step accepts "no battery", the safety and
// permit ticks are stored in the project, invented durations and brand options
// are gone, and the last step produces a summary that can be printed.
// It is a project record, not a calculator: string, cable and protection checks
// are done in the Design Check.

import React, { useReducer, useCallback } from 'react';

export type ProjectStage =
  | 'site_survey'
  | 'roof_analysis'
  | 'panel_selection'
  | 'inverter_config'
  | 'battery_setup'
  | 'safety_review'
  | 'permits'
  | 'handover';

export interface ProjectData {
  id: string;
  stage: ProjectStage;
  address: string;
  systemSize?: number;
  roofPitch?: number;
  roofAzimuth?: number;
  panelCount?: number;
  panelModel?: string;
  panelWatts?: number;
  inverterModel?: string;
  inverterSize?: number;
  noBattery?: boolean;
  batteryCapacity?: number;
  batteryModel?: string;
  safetyChecklist: Record<string, boolean>;
  permitChecklist: Record<string, boolean>;
  handoverChecklist: Record<string, boolean>;
  completionDate?: string;
  status: 'in_progress' | 'completed';
}

interface ProjectAction {
  type: 'advance' | 'revert' | 'update_data' | 'tick' | 'complete' | 'reopen';
  payload?: any;
}

export const stageSequence: ProjectStage[] = [
  'site_survey', 'roof_analysis', 'panel_selection', 'inverter_config',
  'battery_setup', 'safety_review', 'permits', 'handover',
];

export const SAFETY_ITEMS: { key: string; label: string }[] = [
  { key: 'stringCheck', label: 'String voltages and currents checked against the inverter datasheet (Design Check run, no REFUSE)' },
  { key: 'dcIsolator', label: 'DC isolator and PV string protection fitted and rated for the string voltage and current' },
  { key: 'earthing', label: 'Earthing and equipotential bonding of frames and inverter done and tested' },
  { key: 'spd', label: 'Surge protection fitted where the design calls for it' },
  { key: 'batteryProtection', label: 'Battery fuse or breaker fitted at the battery (or no battery)' },
  { key: 'labels', label: 'Warning labels and isolation instructions fixed at the inverter and DB' },
  { key: 'licensed', label: 'Electrical work done and tested by a licensed electrician / solar technician' },
];

export const PERMIT_ITEMS: { key: string; label: string }[] = [
  { key: 'installerLicence', label: 'Installer holds a current EPRA solar PV technician / contractor licence (Energy (Solar Photovoltaic Systems) Regulations, 2012)' },
  { key: 'utility', label: 'Grid-connected: Kenya Power told / net-metering application made as their current process requires (off-grid: not needed)' },
  { key: 'building', label: 'Building or structural approval checked with the county where the roof or structure is altered' },
  { key: 'documents', label: 'Datasheets, single-line diagram and test results filed with the project' },
];

export const HANDOVER_ITEMS: { key: string; label: string }[] = [
  { key: 'commissioned', label: 'System commissioned and tested; readings recorded' },
  { key: 'shutdown', label: 'Owner shown how to shut down safely (AC, battery and PV isolators)' },
  { key: 'manuals', label: 'Manuals, warranty papers and contacts handed over' },
];

export interface StageMeta { title: string; description: string; icon: string }
export const stageMetadata: Record<ProjectStage, StageMeta> = {
  site_survey: { title: '1. Site Survey', description: 'Where the system goes and how big it is planned to be', icon: '📍' },
  roof_analysis: { title: '2. Roof', description: 'Pitch and direction the panels will face (measure on site)', icon: '🏠' },
  panel_selection: { title: '3. Panels', description: 'Module model from its datasheet, and how many', icon: '☀️' },
  inverter_config: { title: '4. Inverter', description: 'Inverter model and AC rating from its datasheet', icon: '⚙️' },
  battery_setup: { title: '5. Battery', description: 'Battery model and nominal capacity, or no battery', icon: '🔋' },
  safety_review: { title: '6. Safety Review', description: 'Electrical safety checks before switching on', icon: '🛡️' },
  permits: { title: '7. Permits & Documents', description: 'Licences, utility and county steps (confirm current requirements with each authority)', icon: '📋' },
  handover: { title: '8. Commissioning & Handover', description: 'Commissioning, owner briefing and documents', icon: '✅' },
};

const pos = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && v > 0;
const allTicked = (items: { key: string }[], rec: Record<string, boolean>) => items.every((i) => rec[i.key]);

/** Whether the stage's inputs are complete and valid. Exported for tests. */
export function stageComplete(p: ProjectData, stage: ProjectStage = p.stage): boolean {
  switch (stage) {
    case 'site_survey': return p.address.trim().length > 0 && pos(p.systemSize) && (p.systemSize as number) <= 100000;
    case 'roof_analysis': return typeof p.roofPitch === 'number' && p.roofPitch >= 0 && p.roofPitch <= 90 && typeof p.roofAzimuth === 'number' && p.roofAzimuth >= 0 && p.roofAzimuth < 360;
    case 'panel_selection': return (p.panelModel ?? '').trim().length > 0 && pos(p.panelWatts) && Number.isInteger(p.panelCount) && pos(p.panelCount);
    case 'inverter_config': return (p.inverterModel ?? '').trim().length > 0 && pos(p.inverterSize);
    case 'battery_setup': return p.noBattery === true || ((p.batteryModel ?? '').trim().length > 0 && pos(p.batteryCapacity));
    case 'safety_review': return allTicked(SAFETY_ITEMS, p.safetyChecklist);
    case 'permits': return allTicked(PERMIT_ITEMS, p.permitChecklist);
    case 'handover': return allTicked(HANDOVER_ITEMS, p.handoverChecklist);
    default: return false;
  }
}

export function projectReducer(state: ProjectData, action: ProjectAction): ProjectData {
  const i = stageSequence.indexOf(state.stage);
  switch (action.type) {
    case 'advance':
      if (!stageComplete(state) || i >= stageSequence.length - 1) return state;
      return { ...state, stage: stageSequence[i + 1] };
    case 'revert':
      return i > 0 ? { ...state, stage: stageSequence[i - 1], status: 'in_progress', completionDate: undefined } : state;
    case 'update_data':
      return { ...state, ...action.payload };
    case 'tick': {
      const { list, key, value } = action.payload as { list: 'safetyChecklist' | 'permitChecklist' | 'handoverChecklist'; key: string; value: boolean };
      return { ...state, [list]: { ...state[list], [key]: value } };
    }
    case 'complete':
      if (state.stage !== 'handover' || !stageSequence.every((s) => stageComplete(state, s))) return state;
      return { ...state, status: 'completed', completionDate: new Date().toISOString().slice(0, 10) };
    case 'reopen':
      return { ...state, status: 'in_progress', completionDate: undefined };
    default:
      return state;
  }
}

export function newProject(id: string): ProjectData {
  return { id, stage: 'site_survey', address: '', status: 'in_progress', safetyChecklist: {}, permitChecklist: {}, handoverChecklist: {} };
}

/** Parse a number input: blank or invalid → undefined (never NaN in state). */
const numIn = (s: string): number | undefined => {
  if (s.trim() === '') return undefined;
  const n = Number(s);
  return Number.isFinite(n) ? n : undefined;
};

const card: React.CSSProperties = { background: 'rgba(11,18,48,0.55)', border: '1px solid rgba(0,217,255,0.18)', borderRadius: 12, padding: '1rem 1.2rem', marginBottom: '1rem', color: '#E6F1FF' };
const inputStyle: React.CSSProperties = { width: '100%', padding: '0.5rem 0.7rem', borderRadius: 8, border: '1px solid rgba(0,217,255,0.3)', background: 'rgba(0,0,0,0.25)', color: '#E6F1FF', marginBottom: '0.7rem' };
const btn = (primary: boolean, disabled = false): React.CSSProperties => ({ padding: '0.5rem 1rem', borderRadius: 8, border: primary ? 0 : '1px solid rgba(0,217,255,0.35)', background: disabled ? 'rgba(255,255,255,0.12)' : primary ? '#00D9FF' : 'transparent', color: disabled ? 'rgba(230,241,255,0.4)' : primary ? '#050818' : '#00D9FF', fontWeight: 700, cursor: disabled ? 'not-allowed' : 'pointer' });
const hint: React.CSSProperties = { fontSize: '0.8rem', color: 'rgba(230,241,255,0.6)', margin: '-0.3rem 0 0.7rem' };

export const ProjectStateAI: React.FC<{ projectId: string }> = ({ projectId }) => {
  const [project, dispatch] = useReducer(projectReducer, projectId, newProject);
  const idx = stageSequence.indexOf(project.stage);
  const meta = stageMetadata[project.stage];
  const doneCount = stageSequence.filter((s) => stageComplete(project, s)).length;
  const set = useCallback((payload: Partial<ProjectData>) => dispatch({ type: 'update_data', payload }), []);
  const tick = (list: 'safetyChecklist' | 'permitChecklist' | 'handoverChecklist', key: string, value: boolean) => dispatch({ type: 'tick', payload: { list, key, value } });
  const ok = stageComplete(project);

  const field = (label: string, value: string | number | undefined, onChange: (s: string) => void, opts: { type?: string; placeholder?: string; min?: number; max?: number; step?: string } = {}) => (
    <label style={{ display: 'block' }}>
      <span style={{ display: 'block', fontSize: '0.85rem', marginBottom: 4 }}>{label}</span>
      <input style={inputStyle} type={opts.type || 'text'} value={value ?? ''} placeholder={opts.placeholder} min={opts.min} max={opts.max} step={opts.step} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
  const checklist = (items: { key: string; label: string }[], list: 'safetyChecklist' | 'permitChecklist' | 'handoverChecklist') => (
    <div>
      {items.map((it) => (
        <label key={it.key} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', marginBottom: 8 }}>
          <input type="checkbox" checked={!!project[list][it.key]} onChange={(e) => tick(list, it.key, e.target.checked)} />
          <span>{it.label}</span>
        </label>
      ))}
    </div>
  );

  const dcKw = pos(project.panelCount) && pos(project.panelWatts) ? ((project.panelCount as number) * (project.panelWatts as number)) / 1000 : null;

  return (
    <div style={{ maxWidth: 820, margin: '0 auto' }}>
      <div style={card}>
        <h2 style={{ margin: '0 0 0.3rem' }}>🎯 Project Checklist</h2>
        <p style={{ margin: 0, fontSize: '0.85rem', color: 'rgba(230,241,255,0.6)' }}>
          Project {project.id}. A record of the eight steps of a solar installation. It is kept in this browser tab only (not saved online). Sizing and string checks are done in the Design Check.
        </p>
        <div style={{ height: 6, background: 'rgba(0,217,255,0.15)', borderRadius: 3, marginTop: 10, overflow: 'hidden' }}>
          <div style={{ height: '100%', width: `${(doneCount / stageSequence.length) * 100}%`, background: '#00D9FF' }} />
        </div>
        <p style={{ margin: '6px 0 0', fontSize: '0.8rem' }}>{doneCount} of {stageSequence.length} steps complete</p>
        <ol style={{ display: 'flex', flexWrap: 'wrap', gap: 6, listStyle: 'none', padding: 0, margin: '10px 0 0' }}>
          {stageSequence.map((s, i) => (
            <li key={s} style={{ fontSize: '0.75rem', padding: '3px 8px', borderRadius: 999, border: '1px solid rgba(0,217,255,0.3)', background: s === project.stage ? '#00D9FF' : 'transparent', color: s === project.stage ? '#050818' : stageComplete(project, s) ? '#86efac' : '#E6F1FF' }}>
              {stageComplete(project, s) ? '✓ ' : ''}{i + 1}. {stageMetadata[s].title.replace(/^\d+\.\s*/, '')}
            </li>
          ))}
        </ol>
      </div>

      <div style={card}>
        <h3 style={{ marginTop: 0 }}>{meta.icon} {meta.title}</h3>
        <p style={{ marginTop: 0, color: 'rgba(230,241,255,0.75)' }}>{meta.description}</p>

        {project.stage === 'site_survey' && (<>
          {field('Site address *', project.address, (s) => set({ address: s }), { placeholder: 'Plot, road, town' })}
          {field('Planned system size (kWp) *', project.systemSize, (s) => set({ systemSize: numIn(s) }), { type: 'number', min: 0, step: '0.01', placeholder: 'from the Solar Calculator' })}
        </>)}

        {project.stage === 'roof_analysis' && (<>
          {field('Roof pitch (degrees, 0 = flat) *', project.roofPitch, (s) => set({ roofPitch: numIn(s) }), { type: 'number', min: 0, max: 90, step: '0.5' })}
          {field('Direction the panels face (degrees from north: 0 = north, 90 = east, 180 = south) *', project.roofAzimuth, (s) => set({ roofAzimuth: numIn(s) }), { type: 'number', min: 0, max: 359, step: '1' })}
          <p style={hint}>Near the equator a low tilt is common; enough slope for rain to wash dust off is usually wanted. The Design Check and the Solar Design Studio use these values.</p>
        </>)}

        {project.stage === 'panel_selection' && (<>
          {field('Panel model (as on the datasheet) *', project.panelModel, (s) => set({ panelModel: s }))}
          {field('Panel rating (W at STC, from the datasheet) *', project.panelWatts, (s) => set({ panelWatts: numIn(s) }), { type: 'number', min: 1, step: '1' })}
          {field('Number of panels *', project.panelCount, (s) => set({ panelCount: numIn(s) }), { type: 'number', min: 1, step: '1' })}
          {dcKw != null && <p style={hint}>Array: {project.panelCount} × {project.panelWatts} W = {dcKw.toFixed(2)} kWp{pos(project.systemSize) ? ` (planned ${project.systemSize} kWp)` : ''}.</p>}
        </>)}

        {project.stage === 'inverter_config' && (<>
          {field('Inverter model (as on the datasheet) *', project.inverterModel, (s) => set({ inverterModel: s }))}
          {field('Inverter rated AC power (kW) *', project.inverterSize, (s) => set({ inverterSize: numIn(s) }), { type: 'number', min: 0, step: '0.1' })}
          {dcKw != null && pos(project.inverterSize) && <p style={hint}>DC/AC ratio {dcKw.toFixed(2)} ÷ {project.inverterSize} = {(dcKw / (project.inverterSize as number)).toFixed(2)}. Check it, and the string voltages, in the Design Check.</p>}
        </>)}

        {project.stage === 'battery_setup' && (<>
          <label style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
            <input type="checkbox" checked={!!project.noBattery} onChange={(e) => set({ noBattery: e.target.checked })} />
            <span>No battery in this project</span>
          </label>
          {!project.noBattery && (<>
            {field('Battery model (as on the datasheet) *', project.batteryModel, (s) => set({ batteryModel: s }))}
            {field('Nominal capacity (kWh, from the datasheet) *', project.batteryCapacity, (s) => set({ batteryCapacity: numIn(s) }), { type: 'number', min: 0, step: '0.1' })}
          </>)}
        </>)}

        {project.stage === 'safety_review' && checklist(SAFETY_ITEMS, 'safetyChecklist')}
        {project.stage === 'permits' && (<>
          {checklist(PERMIT_ITEMS, 'permitChecklist')}
          <p style={hint}>Requirements and fees change: confirm them with EPRA (epra.go.ke), Kenya Power and your county before applying. Government fees are paid by the client to the authority.</p>
        </>)}
        {project.stage === 'handover' && checklist(HANDOVER_ITEMS, 'handoverChecklist')}

        {!ok && <p style={{ ...hint, color: '#fde68a', margin: '0.3rem 0 0.6rem' }}>Complete the fields marked * (or tick every item) to continue.</p>}

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
          <button type="button" style={btn(false, idx === 0)} disabled={idx === 0} onClick={() => dispatch({ type: 'revert' })}>← Previous</button>
          {idx < stageSequence.length - 1 && (
            <button type="button" style={btn(true, !ok)} disabled={!ok} onClick={() => dispatch({ type: 'advance' })}>Next →</button>
          )}
          {idx === stageSequence.length - 1 && project.status !== 'completed' && (
            <button type="button" style={btn(true, !ok)} disabled={!ok} onClick={() => dispatch({ type: 'complete' })}>✓ Mark project complete</button>
          )}
        </div>
      </div>

      {project.status === 'completed' && (
        <div style={{ ...card, borderColor: 'rgba(34,197,94,0.5)' }}>
          <h3 style={{ marginTop: 0, color: '#86efac' }}>✓ Project complete ({project.completionDate})</h3>
          <ul style={{ lineHeight: 1.6 }}>
            <li>Site: {project.address}</li>
            <li>Roof: {project.roofPitch}° pitch, facing {project.roofAzimuth}° from north</li>
            <li>Panels: {project.panelCount} × {project.panelModel} ({project.panelWatts} W) = {dcKw?.toFixed(2)} kWp</li>
            <li>Inverter: {project.inverterModel}, {project.inverterSize} kW AC</li>
            <li>Battery: {project.noBattery ? 'none' : `${project.batteryModel}, ${project.batteryCapacity} kWh nominal`}</li>
            <li>Safety, permit and handover checklists: all ticked</li>
          </ul>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" style={btn(true)} onClick={() => window.print()}>Print summary</button>
            <button type="button" style={btn(false)} onClick={() => dispatch({ type: 'reopen' })}>Reopen</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectStateAI;
