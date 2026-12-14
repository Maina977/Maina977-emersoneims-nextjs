'use client';

/**
 * Pro Workshop (restored 2026-12-07, owner instruction "BOTH A + B ... we had all those features").
 *
 * The systems, controllers/ECM and monitoring screens were taken off the Oracle on 2026-11-25 (independent
 * safety review ORACLE-SURFACES-REVIEW.md, finding S23). Their files were never deleted. They come back here
 * with the review's corrections applied:
 *   - every panel opens with the STOP-first strip (shut down, isolate, do not restart under a STOP condition);
 *   - every panel that draws readings from a simulation says so ("training simulator"), because none of these
 *     panels is connected to an engine: the Oracle has never had a cable connection (git history checked
 *     2026-12-07: no navigator.serial / navigator.usb in any commit). The real J1939 / Modbus connection is
 *     Phase B;
 *   - figures inside these panels are labelled as typical training values, not limits for a given engine
 *     (the review's own correction for S2: "per OEM manual for the exact model");
 *   - ECM programming screens are a procedure trainer: nothing is sent to an ECM.
 * Not brought back, with the reason:
 *   - ECMHardwarePanel: its "connect" screen pretended to connect. Phase B replaces it with a real connection.
 *   - HistoryPanel: it filled itself with SAMPLE_HISTORY (invented sessions). Tools > History shows real ones.
 *   - AIAnalysisPanel, ExpertAIChatPanel, FaultDiagnosticsPanel, TechnicianAssistantPanel: replaced on
 *     2026-11-29 by the guarded restored panels already on the Diagnostic Assistant and Fault Center tabs.
 *   - SettingsPanel and VoiceCommandPanel: the Oracle's own settings and speech controller already do this.
 *   - InteractiveDiagnosticSystem: it embeds the withdrawn rule-based assistant (S1) and calls expert-chat.
 *   - WiringDiagnosticFlows: its flows are the S7 Diagnostics view, still withdrawn inside Wiring & Manuals (pinouts stay).
 */
import { useState, type ReactNode } from 'react';
import { resilient } from '@/lib/loading/ResilientModule';
import { CONTROLLER_TYPES } from '../controllerTypes';

type ControllerType = keyof typeof CONTROLLER_TYPES;

const ControllerSimulator = resilient(() => import('../ControllerSimulator'), { name: 'Controller Simulator', variant: 'panel' });
const EnginePanel = resilient(() => import('../panels/EnginePanel'), { name: 'Engine', variant: 'panel' });
const ElectricalPanel = resilient(() => import('../panels/ElectricalPanel'), { name: 'Electrical', variant: 'panel' });
const SensorDiagnosticsPanel = resilient(() => import('../panels/SensorDiagnosticsPanel'), { name: 'Sensor Diagnostics', variant: 'panel' });
const EngineeringCalculatorsPanel = resilient(() => import('../panels/EngineeringCalculatorsPanel'), { name: 'Engineering Calculators', variant: 'panel' });
const ECMDiagnosticsPanel = resilient(() => import('../panels/ECMDiagnosticsPanel'), { name: 'ECM Diagnostics', variant: 'panel' });
const ECMDiagnosticSuite = resilient(() => import('../panels/ECMDiagnosticSuite'), { name: 'ECM Diagnostic Suite', variant: 'panel' });
const ECMProgrammingPanel = resilient(() => import('../panels/ECMProgrammingPanel'), { name: 'ECM Programming Trainer', variant: 'panel' });
const ECMProgrammingSystemPanel = resilient(() => import('../panels/ECMProgrammingSystemPanel'), { name: 'ECM Programming System Trainer', variant: 'panel' });
const ECMReprogrammingGuidePanel = resilient(() => import('../panels/ECMReprogrammingGuidePanel'), { name: 'ECM Reprogramming Guide', variant: 'panel' });
const ProfessionalDiagnosticTools = resilient(() => import('../panels/ProfessionalDiagnosticTools'), { name: 'Professional Diagnostic Tools', variant: 'panel' });
const ProfessionalDiagnosticInterface = resilient(() => import('../panels/ProfessionalDiagnosticInterface'), { name: 'Professional Diagnostic Interface', variant: 'panel' });
const UniversalDiagnosticPanel = resilient(() => import('../panels/UniversalDiagnosticPanel'), { name: 'Universal Diagnostics', variant: 'panel' });
const UnifiedDiagnosticsPanel = resilient(() => import('../panels/UnifiedDiagnosticsPanel'), { name: 'Unified Diagnostics', variant: 'panel' });
const CompleteDiagnosticPanel = resilient(() => import('../panels/CompleteDiagnosticPanel'), { name: 'Complete Diagnostic', variant: 'panel' });
const RealTimeMonitoringPanel = resilient(() => import('../panels/RealTimeMonitoringPanel'), { name: 'Real-time Monitoring', variant: 'panel' });
const CANbusMonitorPanel = resilient(() => import('../panels/CANbusMonitorPanel'), { name: 'CAN-bus Monitor', variant: 'panel' });
const OBDProtocolPanel = resilient(() => import('../panels/OBDProtocolPanel'), { name: 'Protocols', variant: 'panel' });
const DataRecordingPanel = resilient(() => import('../panels/DataRecordingPanel'), { name: 'Data Recording', variant: 'panel' });
const ODIDashboardPanel = resilient(() => import('../panels/ODIDashboardPanel'), { name: 'ODI Dashboard', variant: 'panel' });
const FleetDashboardPanel = resilient(() => import('../panels/FleetDashboardPanel'), { name: 'Fleet Dashboard', variant: 'panel' });
const PredictiveMaintenancePanel = resilient(() => import('../panels/PredictiveMaintenancePanel'), { name: 'Predictive Maintenance', variant: 'panel' });
const RemoteConnectivityPanel = resilient(() => import('../panels/RemoteConnectivityPanel'), { name: 'Remote Connectivity', variant: 'panel' });
const PartsCompatibilityPanel = resilient(() => import('../panels/PartsCompatibilityPanel'), { name: 'Parts Compatibility', variant: 'panel' });
const CertificationPanel = resilient(() => import('../panels/CertificationPanel'), { name: 'Technician Training', variant: 'panel' });
const GeneratorSynchronizationGuide = resilient(() => import('@/components/generators/GeneratorSynchronizationGuide'), { name: 'Synchronisation Guide', variant: 'panel' });
const SynchronizationVideo = resilient(() => import('@/components/generators/SynchronizationVideo'), { name: 'Synchronisation Animation', variant: 'panel' });
const CylinderTestRecorder = resilient(() => import('./CylinderTestRecorder'), { name: 'Engine Test Recorder', variant: 'panel' });
const EngineEcuPanel = resilient(() => import('./EngineEcuPanel'), { name: 'Engine ECU Reader', variant: 'panel' });
// 2026-12-14 owner directive: two-way reader (stored codes, clear codes, code recognition), shared with Plant and Marine Oracles.
const MachineDiagnosticReader = resilient(() => import('@/components/diagnostics/MachineDiagnosticReader'), { name: 'Engine ECU Reader (two-way)', variant: 'panel' });
const LiveControllerPanel = resilient(() => import('./LiveControllerPanel'), { name: 'Live Controller Connection', variant: 'panel' });
const CommunityFaultCodesPanel = resilient(() => import('../panels/CommunityFaultCodesPanel'), { name: 'Community Fault Notes', variant: 'panel' });

type Kind = 'simulator' | 'trainer' | 'reference' | 'live' | 'test';

/** STOP-first strip plus the simulator / trainer / figures notice. Shown above every restored panel. */
export function WorkshopNotice({ kind }: { kind: Kind }) {
  return (
    <div className="space-y-2 mb-4" data-testid={`workshop-notice-${kind}`}>
      <div role="alert" className="rounded-xl border border-red-500/60 bg-red-950/40 p-3 text-sm text-red-100">
        <strong>STOP first.</strong> Smoke, fire, a fuel or oil leak, oil in the coolant, a knocking or grinding noise,
        a high-temperature or low-oil-pressure shutdown, a burning smell or an exposed live conductor: shut the set down,
        isolate the fuel and electrical supply, and do not restart. Use the Diagnostic Assistant and call a qualified engineer.
      </div>
      {kind === 'simulator' && (
        <div className="rounded-xl border border-amber-500/60 bg-amber-950/40 p-3 text-sm text-amber-100" data-testid="workshop-simulator-label">
          <strong>Training simulator.</strong> The readings on this screen are simulated. They are not from your engine or
          controller, and this screen is not connected to any equipment.
        </div>
      )}
      {kind === 'live' && (
        <div className="rounded-xl border border-emerald-500/60 bg-emerald-950/40 p-3 text-sm text-emerald-100" data-testid="workshop-live-label">
          <strong>Live connection, read-only.</strong> Readings on this screen come from the controller you connect. Nothing is
          written to the controller or the engine: no settings, no commands, no start or stop.
        </div>
      )}
      {kind === 'test' && (
        <div className="rounded-xl border border-sky-500/60 bg-sky-950/40 p-3 text-sm text-sky-100" data-testid="workshop-test-label">
          <strong>Test recorder.</strong> You enter the readings you measured and the limits from the maker&apos;s manual. Nothing on
          this screen is assumed or sent to any equipment.
        </div>
      )}
      {kind === 'trainer' && (
        <div className="rounded-xl border border-amber-500/60 bg-amber-950/40 p-3 text-sm text-amber-100" data-testid="workshop-trainer-label">
          <strong>Procedure trainer.</strong> Nothing on this screen is sent to an ECM. Parameter changes and software
          installation are done only in the engine manufacturer&apos;s licensed service tool, with its security access and
          a verified backup.
        </div>
      )}
      {kind !== 'live' && kind !== 'test' && (
        <p className="text-xs text-slate-400">
          Figures on this screen are typical training values, not the limits for your engine or controller. Use the value in
          the manufacturer&apos;s manual for your exact model and serial number.
        </p>
      )}
    </div>
  );
}

type Group = 'live' | 'controllers' | 'sync' | 'ecm' | 'systems' | 'monitoring' | 'protools' | 'learning';
const GROUPS: { id: Group; label: string; icon: string }[] = [
  { id: 'live', label: 'Live Connection', icon: '🔌' },
  { id: 'controllers', label: 'Controller Simulators', icon: '🎛️' },
  { id: 'sync', label: 'Synchronisation', icon: '🔄' },
  { id: 'ecm', label: 'ECM Centre', icon: '🧠' },
  { id: 'systems', label: 'Engine & Electrical', icon: '⚙️' },
  { id: 'monitoring', label: 'Monitoring', icon: '📡' },
  { id: 'protools', label: 'Pro Diagnostics', icon: '🧰' },
  { id: 'learning', label: 'Training & Parts', icon: '🎓' },
];

type Item = { id: string; label: string; kind: Kind; render: () => ReactNode };

export default function ProWorkshopScreen({
  parameters,
  onParameterChange,
}: {
  parameters: unknown;
  onParameterChange: (key: string, value: number) => void;
}) {
  const [group, setGroup] = useState<Group>('controllers');
  const [controller, setController] = useState<ControllerType>(Object.keys(CONTROLLER_TYPES)[0] as ControllerType);
  const [itemId, setItemId] = useState<Record<Group, string>>({
    live: 'liveecu', controllers: 'sim', sync: 'syncguide', ecm: 'ecmdiag', systems: 'engine', monitoring: 'realtime', protools: 'protools', learning: 'training',
  });

  const items: Record<Group, Item[]> = {
    live: [
      { id: 'liveecu', label: 'Engine ECU (J1939 CAN)', kind: 'live', render: () => <EngineEcuPanel /> },
      { id: 'ecutwoway', label: 'Engine ECU: read + clear codes', kind: 'live', render: () => <MachineDiagnosticReader context="generator" /> },
      { id: 'livectl', label: 'DSE Controller (RS485 Modbus)', kind: 'live', render: () => <LiveControllerPanel /> },
      { id: 'tests', label: 'Compression, Injector & Pump Tests', kind: 'test', render: () => <CylinderTestRecorder /> },
    ],
    controllers: [
      {
        id: 'sim', label: 'Controller Simulator', kind: 'simulator', render: () => (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Controller">
              {(Object.keys(CONTROLLER_TYPES) as ControllerType[]).map((type) => (
                <button key={type} type="button" onClick={() => setController(type)} aria-pressed={controller === type}
                  className={`px-4 py-2 rounded-lg text-sm ${controller === type ? 'bg-cyan-500 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}>
                  {(CONTROLLER_TYPES[type] as { shortName?: string }).shortName || type}
                </button>
              ))}
            </div>
            <ControllerSimulator controllerType={controller} />
          </div>
        ),
      },
    ],
    sync: [
      { id: 'syncguide', label: 'Synchronisation Guide', kind: 'reference', render: () => <GeneratorSynchronizationGuide /> },
      { id: 'syncanim', label: 'Synchroscope Animation', kind: 'reference', render: () => <SynchronizationVideo /> },
      { id: 'synccheck', label: 'Sync Check Calculator', kind: 'reference', render: () => <EngineeringCalculatorsPanel /> },
    ],
    ecm: [
      { id: 'ecmdiag', label: 'ECM Diagnostics', kind: 'reference', render: () => <ECMDiagnosticsPanel /> },
      { id: 'ecmsuite', label: 'ECM Diagnostic Suite', kind: 'simulator', render: () => <ECMDiagnosticSuite /> },
      { id: 'ecmprog', label: 'Programming Trainer', kind: 'trainer', render: () => <ECMProgrammingPanel /> },
      { id: 'ecmsys', label: 'Programming System Trainer', kind: 'trainer', render: () => <ECMProgrammingSystemPanel /> },
      { id: 'ecmguide', label: 'Reprogramming Guide', kind: 'trainer', render: () => <ECMReprogrammingGuidePanel /> },
    ],
    systems: [
      { id: 'engine', label: 'Engine', kind: 'simulator', render: () => <EnginePanel parameters={parameters as never} onParameterChange={onParameterChange as never} /> },
      { id: 'electrical', label: 'Electrical', kind: 'simulator', render: () => <ElectricalPanel parameters={parameters as never} onParameterChange={onParameterChange as never} /> },
      { id: 'sensors', label: 'Sensor Diagnostics', kind: 'reference', render: () => <SensorDiagnosticsPanel /> },
      { id: 'calcs', label: 'Engineering Calculators', kind: 'reference', render: () => <EngineeringCalculatorsPanel /> },
    ],
    monitoring: [
      { id: 'realtime', label: 'Real-time Monitoring', kind: 'simulator', render: () => <RealTimeMonitoringPanel /> },
      { id: 'canbus', label: 'CAN-bus Monitor', kind: 'simulator', render: () => <CANbusMonitorPanel /> },
      { id: 'protocols', label: 'J1939 / OBD Protocols', kind: 'simulator', render: () => <OBDProtocolPanel /> },
      { id: 'recording', label: 'Data Recording', kind: 'simulator', render: () => <DataRecordingPanel /> },
      { id: 'odi', label: 'ODI Dashboard', kind: 'simulator', render: () => <ODIDashboardPanel /> },
      { id: 'fleet', label: 'Fleet Dashboard', kind: 'simulator', render: () => <FleetDashboardPanel /> },
      { id: 'predictive', label: 'Predictive Maintenance', kind: 'reference', render: () => <PredictiveMaintenancePanel /> },
      { id: 'remote', label: 'Remote Connectivity', kind: 'reference', render: () => <RemoteConnectivityPanel /> },
    ],
    protools: [
      { id: 'protools', label: 'Professional Tools', kind: 'simulator', render: () => <ProfessionalDiagnosticTools /> },
      { id: 'prointerface', label: 'Diagnostic Interface', kind: 'simulator', render: () => <ProfessionalDiagnosticInterface /> },
      { id: 'universal', label: 'Universal Diagnostics', kind: 'simulator', render: () => <UniversalDiagnosticPanel /> },
      { id: 'unified', label: 'Unified Diagnostics', kind: 'reference', render: () => <UnifiedDiagnosticsPanel /> },
      { id: 'complete', label: 'Complete Diagnostic', kind: 'reference', render: () => <CompleteDiagnosticPanel /> },
    ],
    learning: [
      { id: 'training', label: 'Technician Training', kind: 'reference', render: () => <CertificationPanel /> },
      { id: 'community', label: 'Community Fault Notes', kind: 'reference', render: () => <CommunityFaultCodesPanel /> },
      { id: 'parts', label: 'Parts Compatibility', kind: 'reference', render: () => <PartsCompatibilityPanel /> },
    ],
  };

  const list = items[group];
  const current = list.find((i) => i.id === itemId[group]) ?? list[0];

  return (
    <div className="space-y-4" data-testid="pro-workshop">
      <div className="text-center mb-2">
        <h2 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-sky-400 to-indigo-400">
          Pro Workshop
        </h2>
        <p className="text-slate-400 text-sm">Controller simulators, ECM centre, engine and electrical systems, monitoring and pro diagnostics</p>
      </div>
      <div role="tablist" aria-label="Workshop sections" className="flex flex-nowrap sm:flex-wrap overflow-x-auto gap-2 p-2 bg-slate-900/50 rounded-xl border border-slate-700/50">
        {GROUPS.map((g) => (
          <button key={g.id} type="button" role="tab" aria-selected={group === g.id} onClick={() => setGroup(g.id)}
            className={`shrink-0 flex items-center gap-2 px-3 py-2 rounded-lg text-sm ${group === g.id ? 'bg-cyan-500/20 border border-cyan-500/50 text-cyan-300' : 'text-slate-400 hover:text-white hover:bg-slate-800/50'}`}>
            <span aria-hidden="true">{g.icon}</span><span className="whitespace-nowrap">{g.label}</span>
          </button>
        ))}
      </div>
      {list.length > 1 && (
        <div role="tablist" aria-label="Workshop tools" className="flex flex-wrap gap-2">
          {list.map((i) => (
            <button key={i.id} type="button" role="tab" aria-selected={current.id === i.id}
              onClick={() => setItemId((s) => ({ ...s, [group]: i.id }))}
              className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm ${current.id === i.id ? 'bg-slate-200 text-slate-900' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}>
              {i.label}
            </button>
          ))}
        </div>
      )}
      <WorkshopNotice kind={current.kind} />
      <div key={`${group}-${current.id}`}>{current.render()}</div>
    </div>
  );
}
