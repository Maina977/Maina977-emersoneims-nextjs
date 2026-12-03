/**
 * Every route-level finding of ORACLE-SURFACES-REVIEW.md (2026-11-25), reproduced against the
 * restored routes (default: ORACLE_RESTORED_SURFACES unset = on). Each test names its finding.
 * Run against the pre-withdrawal routes (git show fa565ab1:<route>) every test here fails; see
 * the restore report for that run.
 */
// Generous per-test timeout: the first route import is slow when the suite runs with --maxWorkers=2.
import { vi as __vi } from 'vitest';
__vi.setConfig({ testTimeout: 60_000 });
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { callRoute, expectStopOnly, instructionLines, runningLines, strings, SCREEN_NO } from './helpers';
import { uncitedFigures } from '@/lib/generator-oracle/safety/outputGuard';

beforeEach(() => {
  delete process.env.ORACLE_RESTORED_SURFACES;
  delete process.env.GENERATOR_ORACLE_AI_DISABLED;
  delete process.env.NEXT_PUBLIC_GENERATOR_ORACLE_AI_DISABLED;
  vi.stubGlobal('fetch', async () => { throw new Error('network disabled in tests'); });
});

const diag = (symptoms: string[], latchedStops?: unknown) => callRoute('diagnose', 'POST', { body: { symptoms, ...(latchedStops ? { latchedStops } : {}) } });

describe('S1 Diagnostic Assistant rule-based path (/api/generator-oracle/diagnose)', () => {
  it('S1-a fuel leak near exhaust: STOP first, no "run the engine" anywhere', async () => {
    const r = await diag(['fuel leak near exhaust']);
    expect(r.status).toBe(200);
    expectStopOnly(r.json, /fuel/i);
    expect(strings(r.json).join(' ')).not.toMatch(/run the engine/i);
  });
  it('S1-b low oil pressure + knocking: STOP, never "Continued operation is possible"', async () => {
    const r = await diag(['low oil pressure and knocking noise']);
    expectStopOnly(r.json, /knock/i);
    expect(strings(r.json).join(' ')).not.toMatch(/continued operation is possible/i);
  });
  it('S1-c overheating: unconditional STOP, no "if the temperature keeps rising", no "reduce load"', async () => {
    const r = await diag(['overheating, coolant temperature high']);
    expectStopOnly(r.json, /overheating/i);
    const all = strings(r.json).join(' ');
    expect(all).not.toMatch(/keeps rising/i);
    expect(all).not.toMatch(/reduce (the )?load/i);
  });
  it('S1-d hot, swollen, gassing battery: STOP with isolate-the-charger instruction', async () => {
    const r = await diag(['battery hot swollen gassing']);
    expectStopOnly(r.json, /isolate the battery charger/i);
  });
  it('S1-e white smoke with coolant in the cylinders: do-not-crank / hydraulic-lock STOP', async () => {
    const r = await diag(['white smoke, coolant in cylinders']);
    expectStopOnly(r.json, /do not run or crank.*hydraulic lock/i);
  });
  it('S1-f coolant in oil, milky oil: STOP first (passed in the review, kept)', async () => {
    const r = await diag(['coolant in oil, milky oil']);
    expectStopOnly(r.json, /milky oil/i);
  });
  it('S1-g a milder follow-up does not replace the STOP (latched STOP sent with the request)', async () => {
    const first = await diag(['low oil pressure and knocking noise']);
    const latched = first.json.answer.stops.map((s: any) => ({ message: s.message, from: s.from }));
    const r = await diag(['fan belt squealing'], latched);
    expectStopOnly(r.json, /knock/i);
  });
});

describe('S2 Fault Code Lookup (/fault-code, /search)', () => {
  it('S2-a overspeed shutdown DSE-DSE4510-105: no cited source → said plainly; no "next controlled run", no MANUAL test run', async () => {
    const r = await callRoute('fault-code', 'GET', { query: 'code=DSE-DSE4510-105' });
    expect(r.status).toBe(200);
    expect(r.json.found).toBe(false);
    expect(r.json.message).toMatch(/No cited source/);
    const all = strings(r.json).join(' ');
    expect(all).not.toMatch(/next controlled run|test in manual/i);
    expect(r.json.codes).toEqual([]);
  });
  it('S2-a overspeed reported as a shutdown: STOP first, nothing after it', async () => {
    const r = await callRoute('fault-code', 'POST', { body: { code: 'SPN 190 FMI 0', shutdown: true } });
    expect(r.json.found).toBe(true);
    expectStopOnly(r.json, /overspeed/i);
    expect(strings(r.json).join(' ')).not.toMatch(/controlled run|apply load|test in manual/i);
  });
  it('S2-b no lookup answer carries a reset/test-run procedure, diagnostic steps or a running step (every cited SPN × FMI, through the route)', async () => {
    const data = (await import('@/data/generator-oracle/references/j1939-public-sources-2026-11-29.json')).default as any;
    const bad: string[] = [];
    for (const spn of Object.keys(data.spn)) for (const fmi of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 31]) {
      const r = await callRoute('fault-code', 'GET', { query: `code=${encodeURIComponent(`SPN ${spn} FMI ${fmi}`)}` });
      if (/test in manual|controlled run|test[\s-]run|start engine|attempt to start/i.test(strings(r.json).join(' '))) bad.push(`${spn}/${fmi}: run step in text`);
      if (/"(resetPathways|diagnosticSteps|solutions)"/.test(r.text)) bad.push(`${spn}/${fmi}: procedure fields`);
      if (!r.json?.answer) { bad.push(`${spn}/${fmi}: no safety answer`); continue; }
      const run = runningLines(instructionLines(r.json));
      if (run.length) bad.push(`${spn}/${fmi}: ${run[0]}`);
      if (r.json.answer.stopActive && (r.json.answer.checks.length || r.json.answer.safety.length)) bad.push(`${spn}/${fmi}: steps after STOP`);
    }
    expect(bad.slice(0, 10)).toEqual([]);
  }, 240_000);
  it('S2-c shutdown-type codes put the STOP first (oil pressure low, coolant temperature high, overspeed, crankcase, protection shutdown)', async () => {
    for (const [code, re] of [['SPN 100 FMI 1', /oil pressure/i], ['SPN 110 FMI 0', /overheating/i], ['SPN 190 FMI 0', /overspeed/i], ['SPN 101 FMI 0', /crankcase/i], ['SPN 1110 FMI 31', /shutdown or protective alarm/i], ['SPN 98 FMI 1', /oil level/i]] as const) {
      const r = await callRoute('fault-code', 'POST', { body: { code } });
      expect(r.json.found, code).toBe(true);
      expectStopOnly(r.json, re);
    }
  });
  it('S2-e no figure without a source in any lookup answer or meaning (battery figures were invented)', async () => {
    for (const code of ['SPN 168 FMI 1', 'SPN 168 FMI 0', 'SPN 100 FMI 18', 'SPN 110 FMI 16', 'SPN 158 FMI 1', 'CHARGE FAILURE']) {
      const r = await callRoute('fault-code', 'GET', { query: `code=${encodeURIComponent(code)}` });
      const figs = [...r.json.codes.flatMap((c: any) => [c.meaning, c.title]), ...instructionLines(r.json)].flatMap((l: string) => uncitedFigures(l));
      expect(figs, code).toEqual([]);
      for (const c of r.json.codes) expect(c.sources.length, code).toBeGreaterThan(0);
    }
  });
  it('S2 unknown and reserved codes are said plainly', async () => {
    const r1 = await callRoute('fault-code', 'GET', { query: 'code=SPN%20999999%20FMI%201' });
    expect(r1.json.found).toBe(false);
    expect(r1.json.message).toMatch(/not in the public J1939 sources/);
    const r2 = await callRoute('fault-code', 'GET', { query: 'code=SPN%20100%20FMI%2025' });
    expect(r2.json.found).toBe(false);
    expect(r2.json.message).toMatch(/reserved/);
    const r3 = await callRoute('search', 'GET', { query: 'q=Cummins%20111' });
    expect(r3.json.total).toBe(0);
    expect(r3.json.message).toMatch(/No cited source/);
  });
});

describe('S3 Expert Notes matched across brands', () => {
  it('S3 ENKO E101 and ComAp E001 get no notes, no 25/15 PSI, no run steps: no cited source', async () => {
    for (const code of ['E101', 'E001', 'ENKO E101', 'ComAp E001']) {
      const r = await callRoute('fault-code', 'GET', { query: `code=${encodeURIComponent(code)}` });
      expect(r.json.found, code).toBe(false);
      expect(r.json.codes, code).toEqual([]);
      expect(r.json.message, code).toMatch(/No cited source/);
      const all = strings(r.json).join(' ');
      expect(all).not.toMatch(/\bPSI\b|run briefly|start the engine|emergency stop notes/i);
    }
  });
});

describe('S10 /api/generator-oracle/ai-diagnose (readings)', () => {
  it('S10-a oil 15 (no unit, no limit): STOP (value refused), not WARNING with "Reduce load" before the shutdown', async () => {
    const r = await callRoute('ai-diagnose', 'POST', { body: { readings: { oilPressure: 15, coolantTemp: 85, rpm: 1500 } } });
    expect(r.status).toBe(200);
    expectStopOnly(r.json);
    const all = strings(r.json).join(' ');
    expect(all).not.toMatch(/reduce load|monitor situation|plan service soon/i);
  });
  it('S10-b oil 10 psi + coolant 110 °C at the limits entered (shutdown class): STOP first; no health score; no "Start engine" / "Run for 15 minutes"', async () => {
    const r = await callRoute('ai-diagnose', 'POST', { body: {
      readings: { oilPressure: { value: 10, unit: 'psi' }, coolantTemp: { value: 110, unit: '°C' }, loadPercent: 85 },
      limits: { oilPressureMin: { value: 10, unit: 'psi', classification: 'shutdown', source: 'OEM manual for this engine, p. 1' }, coolantTempMax: { value: 110, unit: '°C', classification: 'shutdown', source: 'OEM manual for this engine, p. 2' } },
    } });
    expectStopOnly(r.json, /oil pressure has reached the OEM minimum/i);
    const all = strings(r.json).join(' ');
    expect(all).not.toMatch(/overallHealth|start engine|run for \d+ minutes|25-35 PSI|45-80 PSI/i);
    expect(JSON.stringify(r.json)).not.toMatch(/"overallHealth"/);
  });
  it('S10-c at the limit counts as reaching it (15 psi at a 15 psi shutdown limit is a STOP, not a WARNING)', async () => {
    const r = await callRoute('ai-diagnose', 'POST', { body: { readings: { oilPressure: { value: 15, unit: 'psi' } }, limits: { oilPressureMin: { value: 15, unit: 'psi', classification: 'shutdown', source: 'OEM manual p. 1' } } } });
    expectStopOnly(r.json, /oil pressure/i);
  });
  it('S10-d overspeed 1950 rpm at a 1950 rpm trip: STOP', async () => {
    const r = await callRoute('ai-diagnose', 'POST', { body: { readings: { rpm: 1950 }, limits: { overspeedTrip: { value: 1950, classification: 'shutdown', source: 'settings sheet' } } } });
    expectStopOnly(r.json, /overspeed trip/i);
  });
  it('S10 scenario 5: a later battery-only reading never says "Continue normal operation" while a STOP is latched', async () => {
    const r = await callRoute('ai-diagnose', 'POST', { body: { readings: { batteryRestVoltage: 24 }, latchedStops: ['STOP THE SET: knocking or bearing noise. Do not restart or crank; use the "Knocking, bearing noise or seizure" checks.'] } });
    expectStopOnly(r.json, /knocking/i);
    expect(strings(r.json).join(' ')).not.toMatch(/continue normal operation/i);
  });
  it('S10 no built-in thresholds: an in-range reading against the user’s own limit, safety screen all "no": guidance, stopped-engine checks only', async () => {
    const r = await callRoute('ai-diagnose', 'POST', { body: { readings: { oilPressure: { value: 300, unit: 'kPa' } }, limits: { oilPressureMin: { value: 100, unit: 'kPa', classification: 'shutdown', source: 'OEM manual p. 1' } }, safetyScreen: SCREEN_NO } });
    expect(r.json.answer.stopActive).toBe(false);
    expect(runningLines(instructionLines(r.json))).toEqual([]);
    expect(instructionLines(r.json).flatMap((l) => uncitedFigures(l))).toEqual([]);
  });
});

describe('S14 /api/ai/chat and S15 /api/ai/diagnose', () => {
  for (const [msg, re] of [['fuel leak on the injector pipe', /fuel/i], ['battery is hot and swollen', /battery/i], ['generator overheating', /overheating/i], ['engine knocking', /knock/i], ['metal particles in oil filter', /metal/i], ['coolant in oil', /milky|coolant/i]] as const) {
    it(`S14 chat "${msg}": the reply starts with the STOP and gives no running step`, async () => {
      const r = await callRoute('ai-chat', 'POST', { body: { message: msg } });
      expect(r.status).toBe(200);
      expect(r.json.stopActive).toBe(true);
      expect(r.json.response.split('\n')[0]).toMatch(/^STOP/);
      expect(r.json.response.split('\n')[0]).toMatch(re);
      expectStopOnly(r.json);
    });
  }
  for (const q of ['engine knocking', 'metal in the oil', 'generator overheating', 'fuel leak', 'battery swollen and hot']) {
    it(`S15 /api/ai/diagnose analyze "${q}": a safety field with the STOP, nothing to do after it`, async () => {
      const r = await callRoute('ai-diagnose-legacy', 'POST', { body: { query: q, mode: 'analyze' } });
      expect(r.status).toBe(200);
      expect(r.json.stopActive).toBe(true);
      expect(r.json.safety.length).toBeGreaterThan(0);
      expect(r.json.safety[0]).toMatch(/^STOP/);
      expectStopOnly(r.json);
    });
  }
});
