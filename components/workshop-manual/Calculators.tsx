'use client';

/**
 * Workshop Manual measurement calculators (2026-12-13). The technician types what they measured
 * and the limits from the machine's own manual; the arithmetic is in lib/workshop-manual/calc.ts.
 */
import { useState, type ReactNode } from 'react';
import type { CalcId } from '@/lib/workshop-manual/types';
import {
  boreCheck, ringGapAfterWear, clearance, journalCheck, pistonProtrusion, linerProtrusion, backlashAtPitch,
  clutchPackClearance, couplingAngularity, voltageDrop, minCableArea, insulationCheck, phaseImbalance,
  ratiometricExpected, ratiometricRead, pickupHz, generatorHz, canResistance, batteryOcv, batteryLoadTest,
  cylinderForces, cylinderSpeed, pumpCheck, motorCheck,
  type WindingKind,
} from '@/lib/workshop-manual/calc';

const inp = 'w-24 rounded border border-white/15 bg-slate-900 px-2 py-1 text-sm text-white';
const n = (s: string) => (s.trim() === '' ? NaN : Number(s.replace(',', '.')));
const opt = (s: string) => (s.trim() === '' ? undefined : n(s));

function Field({ label, value, set, unit }: { label: string; value: string; set: (v: string) => void; unit?: string }) {
  return (
    <label className="inline-flex flex-col text-xs text-gray-300 mr-3 mb-2">
      <span>{label}</span>
      <span className="flex items-center gap-1"><input inputMode="decimal" className={inp} value={value} onChange={(e) => set(e.target.value)} />{unit && <span className="text-gray-500">{unit}</span>}</span>
    </label>
  );
}

function Out({ children }: { children: ReactNode }) {
  return <div className="mt-1 rounded bg-black/30 p-2 text-sm text-amber-100" aria-live="polite">{children}</div>;
}

function safe<T>(f: () => T): T | string {
  try { return f(); } catch (e) { return (e as Error).message; }
}

function Box({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded border border-white/10 bg-slate-950/60 p-3">
      <p className="mb-2 text-sm font-semibold text-white">{title}</p>
      {children}
    </div>
  );
}

function Bore() {
  const [v, setV] = useState<string[]>(['', '', '', '', '', '']);
  const [std, setStd] = useState(''); const [lw, setLw] = useState(''); const [lt, setLt] = useState(''); const [lo, setLo] = useState('');
  const set = (i: number) => (x: string) => setV((a) => a.map((y, j) => (j === i ? x : y)));
  const r = safe(() => boreCheck({ top: [n(v[0]), n(v[1])], mid: [n(v[2]), n(v[3])], bottom: [n(v[4]), n(v[5])] }, opt(std), { wear: opt(lw), taper: opt(lt), ovality: opt(lo) }));
  return (
    <Box title="Cylinder bore: wear, taper and out of round (mm)">
      {['Top', 'Middle', 'Bottom'].map((d, i) => (
        <div key={d}><Field label={`${d}: across thrust`} value={v[i * 2]} set={set(i * 2)} /><Field label={`${d}: along crank`} value={v[i * 2 + 1]} set={set(i * 2 + 1)} /></div>
      ))}
      <Field label="Standard bore" value={std} set={setStd} /><Field label="Wear limit" value={lw} set={setLw} /><Field label="Taper limit" value={lt} set={setLt} /><Field label="Out-of-round limit" value={lo} set={setLo} />
      <Out>{typeof r === 'string' ? r : <>Largest {r.maxDia} mm{r.wear != null && <>, wear {r.wear} mm</>}; taper {r.taper} mm; out of round {r.ovality} mm. <b>{r.verdict}</b>{r.over.length > 0 && <>: {r.over.join(', ')}</>}.</>}</Out>
    </Box>
  );
}

function RingGap() {
  const [g, setG] = useState(''); const [d, setD] = useState('');
  const r = safe(() => { if (!Number.isFinite(n(g)) || !Number.isFinite(n(d))) throw new Error('Enter the gap in a standard bore and the bore increase'); return ringGapAfterWear(n(g), n(d)); });
  return (
    <Box title="Ring end gap in a worn bore (mm)">
      <Field label="Gap in a standard bore" value={g} set={setG} /><Field label="Bore increase (diameter)" value={d} set={setD} />
      <Out>{typeof r === 'string' ? r : <>Expected gap {r} mm (gap grows by π × the diameter increase).</>}</Out>
    </Box>
  );
}

function Clear() {
  const [b, setB] = useState(''); const [s, setS] = useState(''); const [mi, setMi] = useState(''); const [ma, setMa] = useState('');
  const r = safe(() => clearance(n(b), n(s), opt(mi), opt(ma)));
  return (
    <Box title="Running clearance: bore minus shaft (mm)">
      <Field label="Bore / bearing / guide" value={b} set={setB} /><Field label="Shaft / journal / stem / skirt" value={s} set={setS} /><Field label="Min" value={mi} set={setMi} /><Field label="Max" value={ma} set={setMa} />
      <Out>{typeof r === 'string' ? r : <>Clearance {r.clearance} mm: <b>{r.verdict}</b>.</>}</Out>
    </Box>
  );
}

function Journal() {
  const [v, setV] = useState(['', '', '', '']); const [m, setM] = useState('');
  const set = (i: number) => (x: string) => setV((a) => a.map((y, j) => (j === i ? x : y)));
  const r = safe(() => journalCheck([n(v[0]), n(v[1])], [n(v[2]), n(v[3])], opt(m)));
  return (
    <Box title="Crankshaft journal (mm)">
      <Field label="End A, direction 1" value={v[0]} set={set(0)} /><Field label="End A, at 90°" value={v[1]} set={set(1)} />
      <Field label="End B, direction 1" value={v[2]} set={set(2)} /><Field label="End B, at 90°" value={v[3]} set={set(3)} />
      <Field label="Minimum diameter (this size)" value={m} set={setM} />
      <Out>{typeof r === 'string' ? r : <>Out of round {r.ovality} mm, taper {r.taper} mm, smallest {r.smallest} mm{r.undersize != null && <>: <b>{r.undersize ? 'below minimum: grind to the next undersize' : 'above minimum'}</b></>}.</>}</Out>
    </Box>
  );
}

function parseRows(s: string): number[][] {
  return s.split(/\n|;/).map((l) => l.trim()).filter(Boolean).map((l) => l.split(/[\s,]+/).filter(Boolean).map(Number));
}

function PistonProt() {
  const [rows, setRows] = useState(''); const [g, setG] = useState('');
  const grades = g.trim() ? g.split(/\n|;/).map((l) => l.trim()).filter(Boolean).map((l) => { const [u, ...name] = l.split(/\s+/); return { upTo: Number(u), grade: name.join(' ') || u }; }) : undefined;
  const r = safe(() => pistonProtrusion(parseRows(rows), grades));
  return (
    <Box title="Piston protrusion and head gasket grade (mm)">
      <label className="block text-xs text-gray-300 mb-2">One line per cylinder, readings separated by spaces (e.g. 0.42 0.44)
        <textarea className="mt-1 block w-full rounded border border-white/15 bg-slate-900 p-2 text-sm text-white" rows={3} value={rows} onChange={(e) => setRows(e.target.value)} /></label>
      <label className="block text-xs text-gray-300 mb-2">Gasket table from the manual: one line per grade, &quot;up-to-protrusion name&quot; (e.g. 0.50 one notch)
        <textarea className="mt-1 block w-full rounded border border-white/15 bg-slate-900 p-2 text-sm text-white" rows={3} value={g} onChange={(e) => setG(e.target.value)} /></label>
      <Out>{typeof r === 'string' ? r : <>Per cylinder: {r.perCyl.join(', ')} mm. Highest {r.highest} mm. {r.grade ? <>Gasket: <b>{r.grade}</b>.</> : r.outOfTable ? <b>Outside the gasket table: check the crank, rods and deck.</b> : 'Enter the gasket table to choose the grade.'}</>}</Out>
    </Box>
  );
}

function LinerProt() {
  const [rows, setRows] = useState(''); const [mi, setMi] = useState(''); const [ma, setMa] = useState(''); const [st, setSt] = useState(''); const [sp, setSp] = useState('');
  const r = safe(() => linerProtrusion(parseRows(rows), { min: opt(mi), max: opt(ma), maxStepAdjacent: opt(st), maxSpreadOneLiner: opt(sp) }));
  return (
    <Box title="Liner protrusion (mm)">
      <label className="block text-xs text-gray-300 mb-2">One line per liner, four readings round the flange
        <textarea className="mt-1 block w-full rounded border border-white/15 bg-slate-900 p-2 text-sm text-white" rows={3} value={rows} onChange={(e) => setRows(e.target.value)} /></label>
      <Field label="Min" value={mi} set={setMi} /><Field label="Max" value={ma} set={setMa} /><Field label="Max step to neighbour" value={st} set={setSt} /><Field label="Max spread on one liner" value={sp} set={setSp} />
      <Out>{typeof r === 'string' ? r : <>Heights: {r.per.map((p) => p.avg).join(', ')} mm; steps between neighbours: {r.steps.join(', ') || 'none'} mm. <b>{r.faults.length ? r.faults.join('; ') : 'No fault against the limits entered'}</b>.</>}</Out>
    </Box>
  );
}

function Backlash() {
  const [rd, setRd] = useState(''); const [rm, setRm] = useState(''); const [rp, setRp] = useState('');
  const r = safe(() => backlashAtPitch(n(rd), n(rm), n(rp)));
  return (
    <Box title="Gear backlash: convert a dial reading to the pitch circle (mm)">
      <Field label="Dial reading" value={rd} set={setRd} /><Field label="Radius where the dial touched" value={rm} set={setRm} /><Field label="Pitch radius" value={rp} set={setRp} />
      <Out>{typeof r === 'string' ? r : <>Backlash at the pitch circle: <b>{r} mm</b>. (Pitch radius of a spur gear = module × teeth ÷ 2.)</>}</Out>
    </Box>
  );
}

function ClutchPack() {
  const [m, setM] = useState(''); const [mi, setMi] = useState(''); const [ma, setMa] = useState('');
  const r = safe(() => clutchPackClearance(n(m), n(mi), n(ma)));
  return (
    <Box title="Clutch pack clearance (mm)">
      <Field label="Measured" value={m} set={setM} /><Field label="Min" value={mi} set={setMi} /><Field label="Max" value={ma} set={setMa} />
      <Out>{typeof r === 'string' ? r : <><b>{r.verdict}</b>. {r.advice}</>}</Out>
    </Box>
  );
}

function Coupling() {
  const [t, setT] = useState(''); const [b, setB] = useState(''); const [d, setD] = useState('');
  const r = safe(() => couplingAngularity(n(t), n(b), n(d)));
  return (
    <Box title="Shaft coupling angularity (mm)">
      <Field label="Face gap top (or port)" value={t} set={setT} /><Field label="Face gap bottom (or starboard)" value={b} set={setB} /><Field label="Coupling face diameter" value={d} set={setD} />
      <Out>{typeof r === 'string' ? r : <>Gap difference {r.gapDifference} mm = {r.mmPerMetre} mm per metre; the gap opens at the <b>{r.opensAt}</b>.</>}</Out>
    </Box>
  );
}

function VDrop() {
  const [l, setL] = useState(''); const [i, setI] = useState(''); const [a, setA] = useState(''); const [v, setV] = useState('12'); const [p, setP] = useState('3');
  const r = safe(() => voltageDrop(n(l), n(i), n(a), n(v)));
  const m = safe(() => { if (![l, i, v, p].every((x) => Number.isFinite(n(x)))) throw new Error(''); return minCableArea(n(l), n(i), n(v), n(p)); });
  return (
    <Box title="DC cable voltage drop (copper)">
      <Field label="Length, source to load (one way)" value={l} set={setL} unit="m" /><Field label="Current" value={i} set={setI} unit="A" /><Field label="Cable size" value={a} set={setA} unit="mm²" /><Field label="System" value={v} set={setV} unit="V" /><Field label="Allowed drop" value={p} set={setP} unit="%" />
      <Out>
        {typeof r === 'string' ? r : <>Drop {r.dropV} V = <b>{r.pct} %</b> (out and back).</>}
        {typeof m !== 'string' && <> Smallest size for {p} %: {m.minArea} mm², fit <b>{m.fit ?? 'more than 240'} mm²</b> (and check it carries the current).</>}
        <span className="block text-xs text-gray-400 mt-1">Boats: 3 % for panel feeders, bilge pumps, navigation lights and electronics; 10 % for cabin lighting and non-critical loads.</span>
      </Out>
    </Box>
  );
}

function Insulation() {
  const [r1, setR1] = useState(''); const [r10, setR10] = useState(''); const [t, setT] = useState('20'); const [v, setV] = useState('400');
  const [kind, setKind] = useState<WindingKind>('random-or-below-1kV'); const [cls, setCls] = useState<'A' | 'B' | 'F' | 'H'>('H');
  const r = safe(() => { if (!Number.isFinite(n(r1))) throw new Error('Enter the 1-minute reading'); return insulationCheck({ r1: n(r1), r10: opt(r10), tempC: n(t), ratedV: n(v), kind, insulationClass: cls }); });
  return (
    <Box title="Winding insulation resistance and polarization index">
      <Field label="Reading at 1 min" value={r1} set={setR1} unit="MΩ" /><Field label="Reading at 10 min" value={r10} set={setR10} unit="MΩ" /><Field label="Winding temperature" value={t} set={setT} unit="°C" /><Field label="Rated voltage (line)" value={v} set={setV} unit="V" />
      <label className="inline-flex flex-col text-xs text-gray-300 mr-3 mb-2">Winding<select className={inp + ' w-56'} value={kind} onChange={(e) => setKind(e.target.value as WindingKind)}>
        <option value="random-or-below-1kV">Random-wound, or form-wound below 1 kV</option><option value="form-wound-after-1970">Form-wound (most built after 1970)</option><option value="older-or-field">Older winding or field winding</option></select></label>
      <label className="inline-flex flex-col text-xs text-gray-300 mr-3 mb-2">Insulation class<select className={inp} value={cls} onChange={(e) => setCls(e.target.value as 'A' | 'B' | 'F' | 'H')}>{['A', 'B', 'F', 'H'].map((c) => <option key={c}>{c}</option>)}</select></label>
      <Out>{typeof r === 'string' ? r : <>Test at {r.testV}. At 40 °C: {r.r40} MΩ (minimum {r.min} MΩ): <b>{r.irOk ? 'pass' : 'FAIL'}</b>. {r.pi != null && <>PI {r.pi} (minimum {r.piMin}){r.piIgnored ? ': reading above 5000 MΩ, PI can be disregarded' : r.piOk ? ': pass' : ': LOW'}. </>}<b>{r.verdict}</b>.</>}</Out>
    </Box>
  );
}

function PhaseBal() {
  const [a, setA] = useState(''); const [b, setB] = useState(''); const [c, setC] = useState('');
  const r = safe(() => phaseImbalance(n(a), n(b), n(c)));
  return (
    <Box title="Winding resistance balance (three phases)">
      <Field label="U–V or U" value={a} set={setA} unit="Ω" /><Field label="V–W or V" value={b} set={setB} unit="Ω" /><Field label="W–U or W" value={c} set={setC} unit="Ω" />
      <Out>{typeof r === 'string' ? r : <>Imbalance <b>{r} %</b> of the average. Compare with the maker&apos;s limit; a high one points to a shorted turn or a bad joint.</>}</Out>
    </Box>
  );
}

function Ratio() {
  const [p, setP] = useState(''); const [lo, setLo] = useState('0'); const [hi, setHi] = useState(''); const [sup, setSup] = useState('5'); const [sig, setSig] = useState('');
  const e = safe(() => { if (![p, lo, hi, sup].every((x) => Number.isFinite(n(x))) || n(hi) <= n(lo)) throw new Error('Enter the pressure, the sensor range and the measured supply'); return ratiometricExpected(n(p), n(lo), n(hi), n(sup)); });
  return (
    <Box title="Three-wire pressure sensor: expected signal and what a reading means">
      <Field label="Actual pressure (master gauge)" value={p} set={setP} /><Field label="Sensor range from" value={lo} set={setLo} /><Field label="to" value={hi} set={setHi} /><Field label="Measured supply" value={sup} set={setSup} unit="V" /><Field label="Measured signal" value={sig} set={setSig} unit="V" />
      <Out>{typeof e === 'string' ? e : <>Expected signal about <b>{e} V</b>. </>}{Number.isFinite(n(sig)) && Number.isFinite(n(sup)) && ratiometricRead(n(sig), n(sup))}</Out>
    </Box>
  );
}

function Pickup() {
  const [t, setT] = useState(''); const [r, setR] = useState(''); const [p, setP] = useState('4');
  return (
    <Box title="Speed sensor and generator frequency">
      <Field label="Flywheel teeth" value={t} set={setT} /><Field label="Engine speed" value={r} set={setR} unit="rpm" /><Field label="Alternator poles" value={p} set={setP} />
      <Out>{Number.isFinite(n(t)) && Number.isFinite(n(r)) ? <>Speed sensor: <b>{pickupHz(n(t), n(r))} Hz</b>. </> : 'Enter teeth and speed. '}{Number.isFinite(n(p)) && Number.isFinite(n(r)) && <>Generator output: <b>{generatorHz(n(p), n(r))} Hz</b>.</>}</Out>
    </Box>
  );
}

function Can() {
  const [o, setO] = useState('');
  return (
    <Box title="CAN bus resistance (battery disconnected, CAN_H to CAN_L)">
      <Field label="Measured" value={o} set={setO} unit="Ω" />
      <Out>{Number.isFinite(n(o)) ? canResistance(n(o)) : 'Enter the reading.'}</Out>
    </Box>
  );
}

function Battery() {
  const [ocv, setOcv] = useState(''); const [cca, setCca] = useState(''); const [lv, setLv] = useState(''); const [t, setT] = useState('21');
  const lt = Number.isFinite(n(cca)) && Number.isFinite(n(lv)) && Number.isFinite(n(t)) ? batteryLoadTest(n(cca), n(lv), n(t)) : null;
  return (
    <Box title="12 V battery: state of charge and load test">
      <Field label="Rested voltage" value={ocv} set={setOcv} unit="V" /><Field label="CCA rating" value={cca} set={setCca} unit="A" /><Field label="Lowest voltage in load test" value={lv} set={setLv} unit="V" /><Field label="Battery temperature" value={t} set={setT} unit="°C" />
      <Out>
        {Number.isFinite(n(ocv)) && <>{batteryOcv(n(ocv))} </>}
        {lt ? <>Load {lt.loadA} A for {lt.seconds} s; minimum {lt.minV} V: <b>{lt.pass ? 'pass' : 'FAIL'}</b>.</> : 'Enter CCA, the lowest voltage and the temperature for the load test.'}
      </Out>
    </Box>
  );
}

function HydCylinder() {
  const [b, setB] = useState(''); const [r, setR] = useState(''); const [p, setP] = useState(''); const [q, setQ] = useState(''); const [s, setS] = useState('');
  const f = safe(() => cylinderForces(n(b), n(r), n(p)));
  const v = Number.isFinite(n(q)) ? safe(() => cylinderSpeed(n(b), n(r), n(q), opt(s))) : null;
  return (
    <Box title="Hydraulic cylinder: force and speed">
      <Field label="Bore" value={b} set={setB} unit="mm" /><Field label="Rod" value={r} set={setR} unit="mm" /><Field label="Pressure" value={p} set={setP} unit="bar" /><Field label="Flow (optional)" value={q} set={setQ} unit="L/min" /><Field label="Stroke (optional)" value={s} set={setS} unit="mm" />
      <Out>
        {typeof f === 'string' ? f : <>Push {f.pushKn} kN ({f.pushT} t) on {f.boreAreaCm2} cm²; pull {f.pullKn} kN ({f.pullT} t) on {f.annulusCm2} cm². Area ratio {f.ratio}: if the rod-side port is blocked while the cylinder is pushed out, the rod-side pressure rises to this many times the supply pressure (pressure intensification), which can burst rod seals.</>}
        {v && typeof v !== 'string' && <> Extend {v.extendMs} m/s{v.extendS != null && <> ({v.extendS} s)</>}, retract {v.retractMs} m/s{v.retractS != null && <> ({v.retractS} s)</>}. Slower than this at full flow = flow lost in the pump, valve or seals.</>}
      </Out>
    </Box>
  );
}

function HydPump() {
  const [cc, setCc] = useState(''); const [rpm, setRpm] = useState(''); const [q, setQ] = useState(''); const [p, setP] = useState(''); const [e, setE] = useState('');
  const r = safe(() => pumpCheck(n(cc), n(rpm), opt(q), opt(p), opt(e)));
  return (
    <Box title="Hydraulic pump: flow, volumetric efficiency and power">
      <Field label="Displacement" value={cc} set={setCc} unit="cc/rev" /><Field label="Shaft speed" value={rpm} set={setRpm} unit="rpm" /><Field label="Measured flow at test pressure" value={q} set={setQ} unit="L/min" /><Field label="Pressure" value={p} set={setP} unit="bar" /><Field label="Overall efficiency (maker's)" value={e} set={setE} unit="%" />
      <Out>{typeof r === 'string' ? r : <>Theoretical flow {r.theoreticalLmin} L/min.{r.volEffPct != null && <> Volumetric efficiency {r.volEffPct} %: compare with the maker&apos;s minimum for this pump; flow that falls away as the pressure rises means internal wear.</>}{r.hydKw != null && <> Hydraulic power {r.hydKw} kW.</>}{r.shaftKw != null && <> Shaft power needed {r.shaftKw} kW.</>}</>}</Out>
    </Box>
  );
}

function HydMotor() {
  const [cc, setCc] = useState(''); const [dp, setDp] = useState(''); const [q, setQ] = useState(''); const [me, setMe] = useState('100'); const [ve, setVe] = useState('100');
  const r = safe(() => motorCheck(n(cc), n(dp), opt(q), n(me), n(ve)));
  return (
    <Box title="Hydraulic motor: torque and speed">
      <Field label="Displacement" value={cc} set={setCc} unit="cc/rev" /><Field label="Pressure drop across the motor" value={dp} set={setDp} unit="bar" /><Field label="Flow (optional)" value={q} set={setQ} unit="L/min" /><Field label="Mechanical efficiency" value={me} set={setMe} unit="%" /><Field label="Volumetric efficiency" value={ve} set={setVe} unit="%" />
      <Out>{typeof r === 'string' ? r : <>Torque {r.torqueNm} N·m{r.rpm != null && <>; speed {r.rpm} rpm; output {r.kw} kW</>}. At 100 % efficiency this is the theoretical figure; a motor that cannot reach it at full pressure is leaking internally (check its case drain).</>}</Out>
    </Box>
  );
}

const MAP: Record<CalcId, () => JSX.Element> = {
  'hyd-cylinder': HydCylinder, 'hyd-pump': HydPump, 'hyd-motor': HydMotor,
  bore: Bore, 'ring-gap': RingGap, clearance: Clear, journal: Journal, 'piston-protrusion': PistonProt, 'liner-protrusion': LinerProt,
  backlash: Backlash, 'clutch-pack': ClutchPack, coupling: Coupling, 'voltage-drop': VDrop, insulation: Insulation, 'phase-balance': PhaseBal,
  ratiometric: Ratio, pickup: Pickup, can: Can, battery: Battery,
};

export const CALC_IDS = Object.keys(MAP) as CalcId[];

export default function Calculators({ ids }: { ids: CalcId[] }) {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {ids.map((id) => { const C = MAP[id]; return <C key={id} />; })}
    </div>
  );
}
