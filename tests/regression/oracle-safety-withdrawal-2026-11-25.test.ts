import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ORACLE_SAFETY_WITHDRAWN_MESSAGE } from '@/lib/generator-oracle/safety/withdrawal';
import { jobCardReport, cardIntegrityProblems, recordNotTaken, transition, READINGS_NOT_TAKEN_STOP, STOP_NOT_CARRIED_NOTICE, SIGNOFF, type Asset, type JobCard } from '@/lib/generator-oracle/service/maintenance';
import { jobCardToPdf } from '@/lib/generator-oracle/service/jobCardPdf';
import { emptyState, reduce, type ServiceAction, type ServiceState } from '@/lib/generator-oracle/service/store';

// Safety withdrawal (management rule, 2026-11-25): an instruction-giving workflow that is
// not safe stays unavailable until corrected and independently re-verified. The independent
// review (ORACLE-SURFACES-REVIEW.md) found S1-S8 and S10-S15 gave running/cranking/live-circuit
// steps under STOP conditions, used invented thresholds, or omitted STOPs.

const NOTICE = 'This part of Generator Oracle is temporarily unavailable while safety checks are being updated. Please consult the applicable OEM service manual and a qualified technician.';

/** Withdrawn modules (path without extension, relative to the repo root). */
const WITHDRAWN = [
  'components/generator-oracle/RuleBasedAssistantPanel', // S1 rule-based Diagnostic Assistant
  'components/generator-oracle/panels/ExpertAIChatPanel', // S12 Describe Symptoms
  'components/generator-oracle/AIVisualDiagnostic', // S13 Visual Checklist (also /generators)
  'components/generator-oracle/panels/AIAnalysisPanel', // S10/S11 Readings Analysis
  'components/generator-oracle/panels/FaultDiagnosticsPanel', // S2/S3 Fault Code Lookup + Expert Notes
  'components/generator-oracle/DetailedFaultExample', // S4 Worked Example
  'components/generator-oracle/DetailedFaultDisplay', // S4 renderer
  'components/generator-oracle/InteractiveTroubleshooter', // S5
  'components/generator-oracle/TechnicianInputDiagnostics', // S6
  'components/generator-oracle/panels/WiringDiagnosticFlows', // S7 Wiring > Diagnostics flows
  'components/generator-oracle/panels/ControllerRepairManualsWithdrawnSections', // S8 Repair Procedures / Fault Codes
  'components/generator-oracle/panels/InteractiveDiagnosticSystem', // hidden; mounted S1 and called expert-chat
  'components/generator-oracle/panels/TechnicianAssistantPanel', // P3, withdrawn earlier
  // Second pass (2026-11-25): S3 data behind /maintenance-hub/generators, and data with the same defects
  'lib/generator-oracle/enhanced-fault-database', // S3 Expert Notes data
  'lib/generator-oracle/data/comprehensive-faults-index', // the /maintenance-hub/generators source
  'lib/generator-oracle/data/comprehensive-faults-part1',
  'lib/generator-oracle/data/comprehensive-faults-part2',
  'lib/maintenance-hub/comprehensive-fault-database', // "25-65 PSI at operating temperature"
  'lib/data/cumminsErrorCodes', // "Install mechanical gauge to verify actual pressure"
  'components/maintenance-companion/shared/RepairStepCard', // Repair Guide Library step renderer
  // Third pass (2026-11-25, withdrawal review N1/R3)
  'lib/maintenance-companion/predictiveEngine', // N1 invented limits, no overheating STOP
  'components/maintenance-companion/PredictiveAnalyzer',
  'components/maintenance-companion/shared/PredictionCard',
  'lib/generator-oracle/controller-repair-manuals-withdrawn-data', // R3 Common Faults / Procedures data
  // Fourth pass (2026-11-25, review S23): hidden Oracle screens and never-rendered panels.
  // RESTORED 2026-12-07 (owner instruction) inside restored/ProWorkshopScreen.tsx with the S23 corrections:
  // ControllerSimulator, Engine/Electrical, RealTime, OBD/protocols, Remote, Predictive, DataRecording,
  // SensorDiagnostics, ECM diagnostics/suite/programming/reprogramming guide, Unified, CANbus, Fleet, Complete,
  // Universal, ODI, ProfessionalDiagnosticInterface/Tools. They are pinned by RESTORED_1207 below instead.
  'components/generator-oracle/panels/ECMHardwarePanel', // pretended to connect; Phase B replaces it
  'components/generator-oracle/ReportBuilder',
  'components/generator-oracle/PossibleCausesPanel',
  // Not withdrawn by this change but must stay out of the build (unsourced 80-95 °C figures)
  'lib/generator-oracle/data/spare-parts-database',
  'lib/maintenance-hub/enhanced-services-data',
];

const ROOT = path.resolve('.');
const EXTS = ['.ts', '.tsx', '.js', '.jsx', '.mjs'];
const rel = (f: string) => path.relative(ROOT, f).split(path.sep).join('/');
const noExt = (f: string) => rel(f).replace(/\.(tsx?|jsx?|mjs)$/, '');

function walk(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return e.name === 'node_modules' ? [] : walk(p);
    return /\.(tsx?|jsx?|mjs)$/.test(e.name) ? [p] : [];
  });
}

function resolveSpec(from: string, spec: string): string | null {
  let base: string;
  if (spec.startsWith('@/')) base = path.join(ROOT, spec.slice(2));
  else if (spec.startsWith('.')) base = path.resolve(path.dirname(from), spec);
  else return null;
  const tries = [base, ...EXTS.map((e) => base + e), ...EXTS.map((e) => path.join(base, 'index' + e))];
  return tries.find((t) => fs.existsSync(t) && fs.statSync(t).isFile()) ?? null;
}

/** Value imports (type-only imports are erased and never reach the build). */
function importsOf(file: string): string[] {
  const src = fs.readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  const specs: string[] = [];
  const re = /(?:^|[^.\w])(?:import|export)\s+(type\s+)?(?:[\w*{}\s,]+?\s+from\s+)?['"]([^'"]+)['"]|import\(\s*['"`]([^'"`]+)['"`]\s*\)|require\(\s*['"]([^'"]+)['"]\s*\)/gm;
  for (const m of src.matchAll(re)) {
    if (m[1]) continue;
    const s = m[2] ?? m[3] ?? m[4];
    if (s) specs.push(s);
  }
  return specs;
}

/** Next.js bundles only these app/ files (and what they import); other files under app/ are not built on their own. */
const NEXT_ENTRY = /[\\/](page|layout|route|template|error|global-error|not-found|loading|default|forbidden|unauthorized|sitemap|robots|manifest|opengraph-image|twitter-image|icon|apple-icon)\.(tsx?|jsx?|mjs)$/;

/** Every file reachable from a Next entry file under app/ (pages, layouts, routes, sitemap, ...) plus middleware/proxy/instrumentation. */
function reachable(): Map<string, string> {
  const entries = [...walk(path.join(ROOT, 'app')).filter((f) => NEXT_ENTRY.test(f)), ...['middleware.ts', 'proxy.ts', 'instrumentation.ts'].map((f) => path.join(ROOT, f)).filter((f) => fs.existsSync(f))];
  const seen = new Map<string, string>(); // file -> who imported it
  const queue = entries.map((e) => { seen.set(e, '(entry)'); return e; });
  while (queue.length) {
    const f = queue.shift()!;
    for (const spec of importsOf(f)) {
      const r = resolveSpec(f, spec);
      if (r && !seen.has(r)) { seen.set(r, rel(f)); queue.push(r); }
    }
  }
  return seen;
}

describe('Oracle safety withdrawal 2026-11-25: withdrawn modules are not in the build', () => {
  const graph = reachable();
  it('the import graph from app/ was built (sanity)', () => {
    const names = [...graph.keys()].map(noExt);
    expect(names).toContain('components/generator-oracle/GeneratorOracleModule');
    expect(names).toContain('components/generator-oracle/panels/GuidedDiagnosisPanel');
    expect(names).toContain('components/generator-oracle/panels/WiringDiagramsPanel');
    expect(names).toContain('components/generator-oracle/OracleSafetyWithdrawnNotice');
  }, 60_000); // CA-41: walks the source tree; explicit 60 s (the 5 s default is too short when suites run in parallel)
  for (const w of WITHDRAWN) {
    it(`${w} is not reachable from any shipped entry point`, () => {
      const hit = [...graph.entries()].filter(([f]) => noExt(f) === w).map(([f, by]) => `${rel(f)} <- ${by}`);
      expect(hit).toEqual([]);
    }, 60_000); // CA-41: walks the source tree; explicit 60 s (the 5 s default is too short when suites run in parallel)
  }
  it('2026-12-07 restore: the S23 panels are reachable only through the Pro Workshop, which carries the notices', () => {
    const RESTORED_1207 = ['ControllerSimulator', 'panels/ECMProgrammingPanel', 'panels/CANbusMonitorPanel', 'panels/RealTimeMonitoringPanel'];
    for (const r of RESTORED_1207) {
      const hit = [...graph.entries()].filter(([f]) => noExt(f) === `components/generator-oracle/${r}`);
      expect(hit.length, r).toBe(1);
    }
    const ws = fs.readFileSync('components/generator-oracle/restored/ProWorkshopScreen.tsx', 'utf8');
    expect(ws).toMatch(/<WorkshopNotice kind=\{current\.kind\} \/>/);
    expect(ws).toMatch(/Training simulator\.<\/strong> The readings on this screen are simulated/);
    expect(ws).toMatch(/Procedure trainer\.<\/strong> Nothing on this screen is sent to an ECM/);
    expect(ws).toMatch(/<strong>STOP first\.<\/strong>/);
    for (const sim of ['RealTimeMonitoringPanel', 'CANbusMonitorPanel', 'ODIDashboardPanel', 'ECMDiagnosticSuite', 'ProfessionalDiagnosticTools']) {
      expect(ws).toMatch(new RegExp(`kind: 'simulator', render: \\(\\) => <${sim}`));
    }
    for (const tr of ['ECMProgrammingPanel', 'ECMProgrammingSystemPanel', 'ECMReprogrammingGuidePanel']) {
      expect(ws).toMatch(new RegExp(`kind: 'trainer', render: \\(\\) => <${tr}`));
    }
  }, 60_000);
  it('no shipped (reachable) source file names a withdrawn module in an import', () => {
    const offenders: string[] = [];
    for (const f of graph.keys()) {
      for (const spec of importsOf(f)) {
        const r = resolveSpec(f, spec);
        if (r && WITHDRAWN.includes(noExt(r))) offenders.push(`${rel(f)} -> ${spec}`);
      }
    }
    expect(offenders).toEqual([]);
  }, 60_000); // CA-41: walks the source tree; explicit 60 s (the 5 s default is too short when suites run in parallel)
});

const ROUTES = [
  'app/api/generator-oracle/diagnose/route',
  'app/api/generator-oracle/fault-code/route',
  'app/api/generator-oracle/search/route',
  'app/api/generator-oracle/ai-diagnose/route',
  'app/api/generator-oracle/expert-chat/route',
  'app/api/generator-oracle/ai-visual-diagnose/route',
  'app/api/ai/chat/route',
  'app/api/ai/diagnose/route',
  'app/api/ai/chat/stream/route', // R2
];
const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'] as const;

describe('Oracle safety withdrawal 2026-11-25: withdrawn API routes answer 503 before any work', () => {
  // Restored 2026-11-29 (owner decision): the routes serve the corrected implementation by default;
  // the kill switch ORACLE_RESTORED_SURFACES=off must still give exactly this withdrawal.
  // The default (on) state is covered in tests/regression/oracle-restore-2026-11-29/.
  beforeAll(() => { process.env.ORACLE_RESTORED_SURFACES = 'off'; });
  afterAll(() => { delete process.env.ORACLE_RESTORED_SURFACES; });
  it('the shared notice is the exact management wording', () => {
    expect(ORACLE_SAFETY_WITHDRAWN_MESSAGE).toBe(NOTICE);
  });
  for (const r of ROUTES) {
    it(`${r}: every method returns 503 { error: 'temporarily_unavailable', message: notice }`, async () => {
      const mod = (await import(/* @vite-ignore */ pathToFileURL(path.join(ROOT, `${r}.ts`)).href)) as Record<string, (req: Request) => Promise<Response>>;
      for (const m of METHODS) {
        expect(typeof mod[m], `${r} ${m}`).toBe('function');
        const body = m === 'GET' || m === 'HEAD' ? undefined : JSON.stringify({ symptoms: ['low oil pressure'], query: 'SPN 100 FMI 1', message: 'engine knocking', readings: { oilPressure: 10 } });
        const res = await mod[m](new Request(`http://localhost/${r.replace(/^app\//, '').replace(/\/route$/, '')}?code=SPN%20100%20FMI%201&q=overheating`, { method: m, body, headers: { 'content-type': 'application/json' } }));
        expect(res.status, `${r} ${m}`).toBe(503);
        expect(res.headers.get('cache-control')).toBe('no-store');
        expect(await res.json()).toEqual({ error: 'temporarily_unavailable', message: NOTICE });
      }
    });
    it(`${r}: imports nothing but the withdrawal helper`, () => {
      const file = resolveSpec(path.join(ROOT, 'x.ts'), `@/${r}`)!;
      expect(importsOf(file)).toEqual(['@/lib/generator-oracle/safety/withdrawal']);
    });
  }
});

describe('Oracle safety withdrawal 2026-11-25: sync download withdrawn', () => {
  it('POST /api/generator-oracle/sync (full fault library with steps) answers 503 with the notice', async () => {
    const mod = (await import(/* @vite-ignore */ pathToFileURL(path.join(ROOT, 'app/api/generator-oracle/sync/route.ts')).href)) as { POST: (r?: Request) => Promise<Response> };
    const res = await mod.POST(new Request('http://localhost/api/generator-oracle/sync', { method: 'POST', body: '{"fromVersion":"0.0.0"}' }));
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: 'temporarily_unavailable', message: NOTICE });
    const src = fs.readFileSync('app/api/generator-oracle/sync/route.ts', 'utf8');
    expect(src).not.toContain('controllerFaultCodes');
  });
});

describe('Oracle safety withdrawal 2026-11-25: screens', () => {
  const mod = fs.readFileSync('components/generator-oracle/GeneratorOracleModule.tsx', 'utf8');
  it('the default Fault Center sub-tab is Guided Diagnosis, and Fault Center is the default screen', () => {
    expect(mod).toMatch(/useState<'guided' \| 'lookup' \| 'analysis' \| 'troubleshoot'>\('guided'\)/);
    expect(mod).toMatch(/'command' \| 'ai' \| 'faults' \| 'systems' \| 'controllers' \| 'wiring' \| 'monitoring' \| 'tools' \| 'service' \| 'workshop'\s*>\('faults'\)/);
    expect(mod).toMatch(/faultsSubTab === 'guided' && <GuidedDiagnosisPanel \/>/);
  });
  it('every withdrawn tab renders the shared notice', () => {
    expect(mod).toMatch(/<OracleSafetyWithdrawnNotice surface=\{`diagnostic-assistant-\$\{aiSubTab\}`\} \/>/);
    for (const s of ['fault-code-lookup', 'worked-example', 'interactive-troubleshoot', 'tech-input']) expect(mod).toContain(`<OracleSafetyWithdrawnNotice surface="${s}" />`);
    const wiring = fs.readFileSync('components/generator-oracle/panels/WiringDiagramsPanel.tsx', 'utf8');
    expect(wiring).toContain('<OracleSafetyWithdrawnNotice surface="wiring-diagnostics-flows" />');
    expect(wiring).not.toMatch(/DIAGNOSTIC_TROUBLESHOOTING\s*[:=[.]/);
    const manuals = fs.readFileSync('components/generator-oracle/panels/ControllerRepairManualsPanel.tsx', 'utf8');
    expect(manuals).toContain('<OracleSafetyWithdrawnNotice surface="repair-manuals-procedures" />');
    expect(manuals).toContain('<OracleSafetyWithdrawnNotice surface="repair-manuals-common-faults" />');
    const gens = fs.readFileSync('app/generators/GeneratorsPageClient.tsx', 'utf8');
    expect(gens).toContain('<OracleSafetyWithdrawnNotice surface="generators-visual-checklist" />');
    const notice = fs.readFileSync('components/generator-oracle/OracleSafetyWithdrawnNotice.tsx', 'utf8');
    expect(notice).toContain('{ORACLE_SAFETY_WITHDRAWN_MESSAGE}');
  });
  it('second pass: public pages show the notice in place of the withdrawn instructions', () => {
    const mh = fs.readFileSync('app/maintenance-hub/generators/page.tsx', 'utf8');
    expect(mh).toContain('<OracleSafetyWithdrawnNotice surface="maintenance-hub-generators-fault-detail" />');
    expect(mh).toContain("from '@/lib/maintenance-hub/generator-fault-identification'");
    for (const gone of ['resetSequences', 'repairProcedures', 'aiInsights', 'caseStudies', 'diagnosticProcedures', 'technicalOverview', 'alternativeCodes']) expect(mh).not.toContain(gone);
    const gp = fs.readFileSync('app/generator-problems/[problem]/page.tsx', 'utf8');
    expect(gp).toContain('<OracleSafetyWithdrawnNotice surface="generator-problems-check-procedure" />');
    expect(gp).not.toContain('checkProcedure.map');
    const edu = fs.readFileSync('components/generators/GeneratorEducationPanel.tsx', 'utf8');
    expect(edu).toContain('<OracleSafetyWithdrawnNotice surface="generator-education-check-procedure" />');
    expect(edu).not.toContain('checkProcedure');
    const rg = fs.readFileSync('components/maintenance-companion/RepairGuideLibrary.tsx', 'utf8');
    expect(rg).toContain('<OracleSafetyWithdrawnNotice surface="maintenance-companion-repair-steps" />');
    expect(rg).not.toMatch(/selectedGuide\.steps\.map|<RepairStepCard/);
    const gens = fs.readFileSync('app/generators/GeneratorsPageClient.tsx', 'utf8');
    for (const gone of ['get the matching diagnostic guides', 'Step-by-step diagnosis', 'full diagnostic suite', 'Open Visual Checklist']) expect(gens).not.toContain(gone);
    expect(gens).toContain('The visual checklist is temporarily unavailable while safety checks are being updated.');
  });
  it('the identification list carries no instructions, thresholds or cross-brand codes', async () => {
    const { GENERATOR_FAULT_IDENTIFICATION } = await import('@/lib/maintenance-hub/generator-fault-identification');
    expect(GENERATOR_FAULT_IDENTIFICATION.length).toBe(8);
    for (const f of GENERATOR_FAULT_IDENTIFICATION) {
      expect(Object.keys(f).sort()).toEqual(['category', 'code', 'severity', 'title']);
      expect(f.title).not.toMatch(/\d\s?(PSI|bar|°C)|start the engine|run the engine|test[- ]run|crank the|under load/i);
    }
  });
  it('the Technician Assistant keeps its own notice text', () => {
    expect(mod).toContain("Technician Assistant is temporarily unavailable while safety checks are being updated. Please consult the applicable OEM service manual and a qualified technician.");
  });
});

const LINE = 'Generator Oracle cannot confirm a set is safe to run. A STOP from Guided Diagnosis is kept only in this browser — record it on this card. Do not test-run a set with an unresolved STOP.';

describe('Oracle safety withdrawal 2026-11-25: job card carries the STOP line', () => {
  type Pdfjs = typeof import('pdfjs-dist/legacy/build/pdf.mjs');
  let pdfjs: Pdfjs;
  beforeAll(async () => {
    pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = pathToFileURL(path.resolve('node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs')).href;
  });
  const run = (s: ServiceState, ...acts: ServiceAction[]) => acts.reduce(reduce, s);
  const s = run(emptyState(),
    { type: 'saveAsset', asset: { make: 'TEST', model: 'T-100', engine: 'TEST-ENG', controller: 'TEST-CTRL', serial: 'S-1', ratedKva: 100 } },
    { type: 'openCard', card: { assetId: 'A-1', opened: '2026-11-25', reportedFault: 'TEST knocking', faultCodes: [], technician: 'TECH-A' } });
  const card: JobCard = s.jobCards[0];
  const asset: Asset = s.assets[0];

  it('the wording is exact', () => expect(STOP_NOT_CARRIED_NOTICE).toBe(LINE));
  it('the .txt report has it right under the title', () => {
    const lines = jobCardReport(card, asset).split('\n');
    expect(lines[1]).toBe(`SAFETY: ${LINE}`);
  });
  it('the PDF has it', async () => {
    const doc = await pdfjs.getDocument({ data: jobCardToPdf(card, asset).slice() }).promise;
    const text = (await (await doc.getPage(1)).getTextContent()).items.map((i) => ('str' in i ? i.str : '')).join(' ').replace(/\s+/g, ' ');
    expect(text).toContain(LINE);
  });
  it('the job-card screen shows it at the top', () => {
    const panel = fs.readFileSync('components/generator-oracle/panels/ServiceManagementPanel.tsx', 'utf8');
    expect(panel).toMatch(/<div className="space-y-4 min-w-0">\s*\{\/\*[^*]*\*\/\}\s*<p role="note" data-testid="stop-not-carried-notice"[^>]*>\s*<strong>Safety\.<\/strong> \{STOP_NOT_CARRIED_NOTICE\}/);
  });
});

describe('Oracle safety withdrawal 2026-11-25, pass 3', () => {
  it('N1: the Maintenance Companion Predictive tab shows the notice', () => {
    const mc = fs.readFileSync('components/maintenance-companion/MainCompanionModule.tsx', 'utf8');
    expect(mc).toContain('<OracleSafetyWithdrawnNotice surface="maintenance-companion-predictive" />');
    expect(mc).not.toMatch(/<PredictiveAnalyzer/);
  });
  it('R3: Repair Manuals data ships with empty Repair Procedures / Common Faults', async () => {
    const { CONTROLLER_MANUALS } = await import('@/lib/generator-oracle/controller-repair-manuals');
    expect(CONTROLLER_MANUALS.length).toBe(10);
    for (const m of CONTROLLER_MANUALS) { expect(m.repairProcedures).toEqual([]); expect(m.commonFaults).toEqual([]); }
  });
  it('R5: wording fixes', () => {
    expect(fs.readFileSync('lib/generator-oracle/educationalContent.ts', 'utf8')).not.toContain('80-95°C');
    expect(fs.readFileSync('components/generator-oracle/SpeechController.tsx', 'utf8')).not.toContain('first check the oil pressure');
    const edu = fs.readFileSync('components/generators/GeneratorEducationPanel.tsx', 'utf8');
    expect(edu).toContain('if you find one, do not run the generator');
    expect(edu).not.toContain("'Run generator under load for 30 minutes'");
  });
});

describe('R1: a job card with an unresolved STOP completes and signs off without test-run readings', () => {
  const run = (st: ServiceState, ...acts: ServiceAction[]) => acts.reduce(reduce, st);
  const base = () => run(emptyState(),
    { type: 'saveAsset', asset: { make: 'TEST', model: 'T-100', engine: 'TEST-ENG', controller: 'TEST-CTRL', serial: 'S-1', ratedKva: 100 } },
    { type: 'openCard', card: { assetId: 'A-1', opened: '2026-11-25', reportedFault: 'TEST knocking', faultCodes: [], technician: 'TECH-A' } },
    { type: 'transition', cardId: 'JC-1', to: 'IN PROGRESS', by: 'TECH-A', at: '2026-11-25T08:00' }).jobCards[0];
  const work = { tasks: ['TEST inspected, knock confirmed'], engineHoursAtJob: 1200, labourHours: 1 };

  it('without the phrase, test-run readings are still required', () => {
    expect(() => transition(base(), 'COMPLETED', 'TECH-A', '2026-11-25T10:00', { ...work, findings: 'TEST knock' })).toThrow(/test-run readings/);
  });
  // F10-R3 (2026-11-26): the phrase in the findings satisfies nothing; the structured action does.
  it('with the recorded "readings not taken — STOP in force" action: COMPLETED, then SIGNOFF, no readings, card intact, report says so', () => {
    expect(READINGS_NOT_TAKEN_STOP).toBe('Readings not taken: STOP in force');
    expect(() => transition(base(), 'COMPLETED', 'TECH-A', '2026-11-25T10:00', { ...work, findings: `TEST knock. ${READINGS_NOT_TAKEN_STOP}` })).toThrow(/test-run readings/);
    const marked = { ...base(), guidedSafety: recordNotTaken(undefined, { at: '2026-11-25T09:30', by: 'TECH-A', confirmed: true }) };
    const done = transition(marked, 'COMPLETED', 'TECH-A', '2026-11-25T10:00', { ...work, findings: 'TEST knock.' });
    expect(done.status).toBe('COMPLETED');
    expect(done.readings).toEqual([]);
    const signed = transition(done, SIGNOFF, 'SUPERVISOR-B', '2026-11-25T11:00');
    expect(signed.status).toBe(SIGNOFF);
    expect(cardIntegrityProblems(signed)).toEqual([]);
    const report = jobCardReport(signed, { id: 'A-1', make: 'TEST', model: 'T-100', engine: '', controller: '', serial: 'S-1', ratedKva: 100 } as Asset);
    expect(report).toMatch(/TEST READINGS\n {2}none: readings not taken — STOP in force/);
    expect(report).toMatch(/Recorded: readings not taken — STOP in force — by TECH-A \(typed name, UNVERIFIED\)/);
    expect(report).not.toContain(READINGS_NOT_TAKEN_STOP);
  });
  it('the job-card screen offers the structured action next to the readings', () => {
    const panel = fs.readFileSync('components/generator-oracle/panels/ServiceManagementPanel.tsx', 'utf8');
    expect(panel).toContain('Do not test-run a set with an unresolved STOP. Instead, record the action below');
    expect(panel).toContain('Record: {NOT_TAKEN_ACTION}</button>');
  });
});

describe('Oracle safety withdrawal 2026-11-25, pass 4: no navigation points at a removed screen', () => {
  const mod = fs.readFileSync('components/generator-oracle/GeneratorOracleModule.tsx', 'utf8');
  it('only the six reachable screens are rendered or offered (Pro Workshop restored 2026-12-07)', () => {
    const rendered = [...mod.matchAll(/\{activeScreen === '(\w+)' && \(/g)].map((m) => m[1]).sort();
    expect(rendered).toEqual(['ai', 'faults', 'service', 'tools', 'wiring', 'workshop']);
    const navTargets = [...mod.matchAll(/setActiveScreen\('(\w+)'\)/g)].map((m) => m[1]);
    expect(navTargets.length).toBeGreaterThan(0);
    for (const t of navTargets) expect(rendered).toContain(t);
    const options = [...mod.matchAll(/<option value="(\w+)">/g)].map((m) => m[1]).sort();
    expect(options).toEqual(['ai', 'faults', 'service', 'tools', 'wiring', 'workshop']);
    expect(mod).toMatch(/>\('faults'\)/);
  });
});
