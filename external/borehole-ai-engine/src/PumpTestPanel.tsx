/**
 * Pumping tests of the boreholes on a property (Pro upgrade, Phase 2, 2026-12-03): import or
 * enter step-drawdown, constant-rate and recovery readings, see the interpretation with each
 * finding's evidence status, and download the interpretation report. Everything stays in the
 * browser with the rest of the project.
 */
import { useMemo, useState, type CSSProperties } from 'react';
import { emptyPumpTest, importRecommendation, interpretPumpTest, parsePumpTestCsv, seriesFromImport, PUMP_CSV_HEADER, PUMP_CSV_HELP, WRA_TEST_RULE_SOURCE, type PumpTestRecord, type PumpEquipment } from './pumpTestInterpretation';
import type { Property } from './siteProperty';
import { readFileText } from './projectFile';

const inp: CSSProperties = { width: '100%', padding: 4, borderRadius: 4, border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)', boxSizing: 'border-box' };
const box: CSSProperties = { border: '1px solid var(--border)', borderRadius: 8, padding: 10, marginBottom: 10, minWidth: 0 };
const grid: CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: 8 };
const num = (s: string): number | null => { const t = s.trim().replace(',', '.'); if (!t) return null; const v = Number(t); return Number.isFinite(v) ? v : NaN; };
const txt = (v: number | null | undefined) => (v == null || !Number.isFinite(v) ? '' : String(v));

type Form = { swl: string; intake: string; obs: string; stop: string };

export function PumpTestPanel({ prop, setProp, now }: { prop: Property; setProp: (p: Property) => void; now: () => Date }) {
  const tests = prop.pumpTests ?? [];
  const [forms, setForms] = useState<Record<string, Form>>({});
  const [csv, setCsv] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<Record<string, string[]>>({});
  const interps = useMemo(() => tests.map(interpretPumpTest), [tests]);

  const put = (id: string, patch: Partial<PumpTestRecord>) => setProp({ ...prop, updatedAt: now().toISOString(), pumpTests: tests.map((t) => (t.id === id ? { ...t, ...patch } : t)) });
  const formOf = (t: PumpTestRecord): Form => forms[t.id] ?? { swl: txt(t.constantRate?.staticWaterLevel_m ?? t.stepTest?.staticWaterLevel_m), intake: txt(t.constantRate?.pumpIntakeDepth_m), obs: txt(t.constantRate?.observationDistance_m), stop: txt(t.constantRate?.pumpingStopped_min) };

  const setForm = (t: PumpTestRecord, f: Form) => {
    setForms((m) => ({ ...m, [t.id]: f }));
    const swl = num(f.swl), intake = num(f.intake), obs = num(f.obs), stop = num(f.stop);
    put(t.id, {
      stepTest: t.stepTest ? { ...t.stepTest, staticWaterLevel_m: swl ?? NaN } : null,
      constantRate: t.constantRate ? { ...t.constantRate, staticWaterLevel_m: swl ?? NaN, pumpIntakeDepth_m: intake, observationDistance_m: obs, pumpingStopped_min: stop } : null,
    });
  };

  const doImport = (t: PumpTestRecord, text: string) => {
    const imp = parsePumpTestCsv(text);
    const f = formOf(t);
    const swl = num(f.swl);
    const out = [...imp.errors];
    if (swl == null || Number.isNaN(swl)) out.push('Enter the static water level (m below ground) before importing.');
    if (out.length) { setMsg((m) => ({ ...m, [t.id]: out })); return; }
    const stop = imp.pumpingStopped_min ?? num(f.stop);
    const series = seriesFromImport({ ...imp, pumpingStopped_min: stop != null && !Number.isNaN(stop) ? stop : null }, { staticWaterLevel_m: swl as number, pumpIntakeDepth_m: num(f.intake), observationDistance_m: num(f.obs) });
    if (imp.pumpingStopped_min != null) setForms((m) => ({ ...m, [t.id]: { ...f, stop: String(imp.pumpingStopped_min) } }));
    put(t.id, { stepTest: imp.steps.length ? { staticWaterLevel_m: swl as number, steps: imp.steps } : null, constantRate: series });
    setMsg((m) => ({ ...m, [t.id]: [`Imported: ${imp.steps.length} step(s), ${imp.constant?.readings.length ?? 0} constant-rate reading(s), ${imp.recovery.length} recovery reading(s).`] }));
  };

  return (
    <div data-testid="pump-test-panel">
      <p style={{ fontSize: 12 }}>Enter or import the readings from the test report. The rule used for permit purposes: {WRA_TEST_RULE_SOURCE}</p>
      {tests.map((t, k) => {
        const it = interps[k];
        const f = formOf(t);
        const rec = t.recommendation;
        const eq = (patch: Partial<PumpEquipment>) => put(t.id, { equipment: { ...t.equipment, ...patch } });
        const setRec = (patch: Record<string, unknown>) => {
          const cur = rec ?? { rate_m3h: NaN, hoursPerDay: null, pumpSetting_m: null, reviewer: '', reportReference: '', date: '' };
          const next = { ...cur, ...patch } as any;
          put(t.id, { recommendation: Number.isFinite(next.rate_m3h) || next.reviewer || next.reportReference ? importRecommendation(next) : null });
        };
        const name = t.boreholeName || `Test ${k + 1}`;
        return (
          <fieldset key={t.id} style={{ ...box, borderWidth: 2 }} data-testid={`pump-test-${k}`}>
            <legend style={{ fontWeight: 800 }}>{`Pumping test ${k + 1}`}</legend>
            <div style={grid}>
              <label style={{ fontSize: 12 }}>{`Test ${k + 1} borehole name`}<input style={inp} value={t.boreholeName} onChange={(e) => put(t.id, { boreholeName: e.target.value })} /></label>
              <label style={{ fontSize: 12 }}>{`Test ${k + 1} location`}
                <select style={inp} value={t.locationId ?? ''} onChange={(e) => put(t.id, { locationId: e.target.value || null })}>
                  <option value="">not linked</option>
                  {prop.locations.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
                </select>
              </label>
              <label style={{ fontSize: 12 }}>{`Test ${k + 1} test date`}<input style={inp} type="date" value={t.testDate} onChange={(e) => put(t.id, { testDate: e.target.value })} /></label>
              <label style={{ fontSize: 12 }}>{`Test ${k + 1} contractor`}<input style={inp} value={t.contractor} onChange={(e) => put(t.id, { contractor: e.target.value })} /></label>
            </div>
            <label style={{ fontSize: 12, display: 'block', marginTop: 6 }}><input type="checkbox" checked={t.boreholeDry} onChange={(e) => put(t.id, { boreholeDry: e.target.checked })} />{` Test ${k + 1}: the borehole was recorded dry (no water to pump)`}</label>
            {!t.boreholeDry && (
              <>
                <div style={{ ...grid, marginTop: 6 }}>
                  <label style={{ fontSize: 12 }}>{`Test ${k + 1} static water level (m below ground)`}<input style={inp} value={f.swl} onChange={(e) => setForm(t, { ...f, swl: e.target.value })} /></label>
                  <label style={{ fontSize: 12 }}>{`Test ${k + 1} pump intake depth (m, optional)`}<input style={inp} value={f.intake} onChange={(e) => setForm(t, { ...f, intake: e.target.value })} /></label>
                  <label style={{ fontSize: 12 }}>{`Test ${k + 1} observation well distance (m; empty = readings in the pumped borehole)`}<input style={inp} value={f.obs} onChange={(e) => setForm(t, { ...f, obs: e.target.value })} /></label>
                  <label style={{ fontSize: 12 }}>{`Test ${k + 1} pump stopped at (min after the start)`}<input style={inp} value={f.stop} onChange={(e) => setForm(t, { ...f, stop: e.target.value })} /></label>
                </div>
                <div style={{ fontSize: 11, marginTop: 6 }}>{PUMP_CSV_HELP}</div>
                <label style={{ fontSize: 12, display: 'block' }}>{`Test ${k + 1} readings (CSV, header ${PUMP_CSV_HEADER})`}
                  <textarea style={{ ...inp, height: 90, fontFamily: 'monospace' }} value={csv[t.id] ?? ''} onChange={(e) => setCsv((m) => ({ ...m, [t.id]: e.target.value }))} />
                </label>
                <label style={{ fontSize: 12, display: 'block' }}>{`Test ${k + 1} readings file (.csv)`}
                  <input type="file" accept=".csv,text/csv,text/plain" style={{ display: 'block', fontSize: 11 }} onChange={async (e) => { const file = e.target.files?.[0]; e.target.value = ''; if (!file) return; const text = await readFileText(file); setCsv((m) => ({ ...m, [t.id]: text })); doImport(t, text); }} />
                </label>
                <button type="button" className="btn btn-secondary" style={{ fontSize: 12 }} onClick={() => doImport(t, csv[t.id] ?? '')}>{`Import readings for test ${k + 1}`}</button>
                <div style={{ ...grid, marginTop: 6 }}>
                  <label style={{ fontSize: 12 }}>{`Test ${k + 1} test-pump capacity (m³/h, optional)`}<input style={inp} value={txt(t.equipment.pumpCapacity_m3h)} onChange={(e) => { const v = num(e.target.value); eq({ pumpCapacity_m3h: v != null && Number.isFinite(v) && v > 0 ? v : null }); }} /></label>
                  <label style={{ fontSize: 12 }}>{`Test ${k + 1} rate measured with`}
                    <select style={inp} value={t.equipment.flowMeasurement} onChange={(e) => eq({ flowMeasurement: e.target.value as PumpEquipment['flowMeasurement'] })}>
                      {['not stated', 'flow meter', 'bucket and stopwatch', 'V-notch or orifice'].map((o) => <option key={o} value={o}>{o}</option>)}
                    </select>
                  </label>
                  <label style={{ fontSize: 12 }}>{`Test ${k + 1} water level measured with`}
                    <select style={inp} value={t.equipment.levelMeasurement} onChange={(e) => eq({ levelMeasurement: e.target.value as PumpEquipment['levelMeasurement'] })}>
                      {['not stated', 'dip meter', 'pressure logger'].map((o) => <option key={o} value={o}>{o}</option>)}
                    </select>
                  </label>
                </div>
                <fieldset style={{ ...box, marginTop: 8 }}>
                  <legend style={{ fontSize: 12, fontWeight: 700 }}>{`Test ${k + 1}: hydrogeologist's recommended pumping rate (if you have one)`}</legend>
                  <div style={{ fontSize: 11 }}>Shown as Indicative: it becomes Professionally assessed only when a verified reviewer approves it (not available yet). You cannot mark it verified here.</div>
                  <div style={grid}>
                    <label style={{ fontSize: 12 }}>{`Test ${k + 1} recommended rate (m³/h)`}<input style={inp} value={txt(rec?.rate_m3h)} onChange={(e) => { const v = num(e.target.value); setRec({ rate_m3h: v ?? NaN }); }} /></label>
                    <label style={{ fontSize: 12 }}>{`Test ${k + 1} hours per day`}<input style={inp} value={txt(rec?.hoursPerDay)} onChange={(e) => setRec({ hoursPerDay: num(e.target.value) })} /></label>
                    <label style={{ fontSize: 12 }}>{`Test ${k + 1} pump setting (m)`}<input style={inp} value={txt(rec?.pumpSetting_m)} onChange={(e) => setRec({ pumpSetting_m: num(e.target.value) })} /></label>
                    <label style={{ fontSize: 12 }}>{`Test ${k + 1} hydrogeologist`}<input style={inp} value={rec?.reviewer ?? ''} onChange={(e) => setRec({ reviewer: e.target.value })} /></label>
                    <label style={{ fontSize: 12 }}>{`Test ${k + 1} report reference`}<input style={inp} value={rec?.reportReference ?? ''} onChange={(e) => setRec({ reportReference: e.target.value })} /></label>
                    <label style={{ fontSize: 12 }}>{`Test ${k + 1} report date`}<input style={inp} type="date" value={rec?.date ?? ''} onChange={(e) => setRec({ date: e.target.value })} /></label>
                  </div>
                </fieldset>
              </>
            )}
            {(msg[t.id] ?? []).length > 0 && <div role="status" style={{ fontSize: 12, color: (msg[t.id] ?? [])[0]?.startsWith('Imported') ? 'inherit' : '#b91c1c' }}>{(msg[t.id] ?? []).map((m) => <div key={m}>{m}</div>)}</div>}
            <div data-testid={`pump-test-${k}-interpretation`} style={{ marginTop: 8, overflowX: 'auto' }}>
              <div style={{ fontSize: 13, fontWeight: 700 }}>{`Interpretation: ${name}`}{it.permit.sufficient ? '' : ` (${it.permit.statement.split(':')[0]})`}</div>
              <table style={{ borderCollapse: 'collapse', fontSize: 11, width: '100%' }}>
                <tbody>{it.rows.map((r, i) => <tr key={i}>{r.map((x, j) => <td key={j} style={{ padding: 3, borderBottom: '1px solid var(--border)', verticalAlign: 'top', fontWeight: j === 0 ? 700 : 400 }}>{x}</td>)}</tr>)}</tbody>
              </table>
            </div>
            <button type="button" className="btn btn-secondary" style={{ fontSize: 11, marginTop: 6 }} onClick={() => setProp({ ...prop, updatedAt: now().toISOString(), pumpTests: tests.filter((x) => x.id !== t.id) })}>{`Remove test ${k + 1}`}</button>
          </fieldset>
        );
      })}
      <button type="button" className="btn btn-secondary" style={{ fontSize: 12 }} onClick={() => setProp({ ...prop, updatedAt: now().toISOString(), pumpTests: [...tests, emptyPumpTest(`pt-${now().getTime()}-${tests.length + 1}`, prop.locations[0]?.id ?? null)] })}>Add a pumping test</button>
    </div>
  );
}

export default PumpTestPanel;
