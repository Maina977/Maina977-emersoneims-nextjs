/**
 * Electrical basics sheet (owner 2026-12-16: like the example formulas sheet, with its errors corrected, and animated).
 * Original drawings: a measured DC circuit with the current animated, the V-I-R-P formula wheel, and the power
 * triangle; units, prefixes, single- and three-phase formulas, and worked examples. Numbers from
 * lib/reference/equipmentCalcs.ts or computed inline and checked in the tests.
 */
import { threePhaseW, powerTriangle } from '@/lib/reference/equipmentCalcs';
import { Sheet, Drawing, Tx, Card, Formula, Rows, Ticks, Grid, f, INK, MUTED } from './SheetParts';

export const BASICS_EXAMPLE = { v: 12, r: 6, kw: 80, pf: 0.8, v3: 400, i3: 50, pf3: 0.85, kettleW: 2000, mains: 230 } as const;

const Q = {
  V: { c: '#dc2626', f: ['I × R', 'P ÷ I', '√(P × R)'] },
  I: { c: '#2563eb', f: ['V ÷ R', 'P ÷ V', '√(P ÷ R)'] },
  R: { c: '#16a34a', f: ['V ÷ I', 'V² ÷ P', 'P ÷ I²'] },
  P: { c: '#ea580c', f: ['V × I', 'I² × R', 'V² ÷ R'] },
} as const;

function Basics() {
  const id = 'eq-basic';
  const e = BASICS_EXAMPLE;
  const i = e.v / e.r, p = e.v * i;
  const loop = 'M60,120 L60,60 L300,60 L300,300 L60,300 L60,200';
  const cx = 530, cy = 195, R0 = 140;
  const order: (keyof typeof Q)[] = ['V', 'I', 'R', 'P'];
  const tri = powerTriangle(e.kw, e.pf);
  const bx = 930, by = 290, sc = 1.5;
  return (
    <Drawing id={id} w={1000} h={400} anim title="Ohm's law in a real circuit, the formula wheel, and the power triangle"
      caption={`Left: a ${e.v} V battery drives current through a ${e.r} Ω resistor. The ammeter is in series with the load and reads I = V ÷ R = ${f(i, 0)} A; the voltmeter is across the resistor and reads ${e.v} V; the resistor turns P = V × I = ${f(p, 0)} W into heat. Conventional current flows out of the + terminal (moving dashes). Middle: each quarter of the wheel gives one quantity three ways from the other two. Right: in AC circuits with motors or transformers the current and voltage are out of step; the real power (kW) does the work, the reactive power (kVAr) builds magnetic fields, and the apparent power (kVA) is what the cables, generator and transformer must carry. kW = kVA × power factor.`}>
      {/* DC circuit */}
      <path d={loop} fill="none" stroke={INK} strokeWidth={3} />
      <path d={loop} fill="none" stroke="#fde047" strokeWidth={1.6} className="eqa-flow" />
      <rect x={40} y={120} width={40} height={80} fill="#fff" />
      <path d="M40,140 L80,140 M48,152 L72,152 M40,164 L80,164 M48,176 L72,176" stroke={INK} strokeWidth={3} />
      <Tx x={30} y={146} t="+" fs={16} b c="#dc2626" a="end" /><Tx x={30} y={184} t="−" fs={16} b a="end" />
      <Tx x={96} y={166} t={`${e.v} V`} fs={14} b a="start" />
      <rect x={150} y={46} width={60} height={28} fill="#fff" stroke={INK} strokeWidth={2} />
      <Tx x={180} y={98} t={`R = ${e.r} Ω`} fs={13} b />
      <circle cx={300} cy={180} r={24} fill="#fff" stroke={INK} strokeWidth={2} /><Tx x={300} y={186} t="A" fs={16} b c="#2563eb" />
      <Tx x={336} y={186} t={`${f(i, 0)} A`} fs={14} b c="#2563eb" a="start" />
      <path d="M136,60 L136,22 L162,22 M224,60 L224,22 L198,22" fill="none" stroke={MUTED} strokeWidth={1.5} />
      <circle cx={136} cy={60} r={3} fill={INK} /><circle cx={224} cy={60} r={3} fill={INK} />
      <circle cx={180} cy={22} r={18} fill="#fff" stroke={INK} strokeWidth={2} /><Tx x={180} y={28} t="V" fs={15} b c="#dc2626" />
      <Tx x={250} y={28} t={`${e.v} V`} fs={14} b c="#dc2626" a="start" />
      <Tx x={180} y={330} t={`P = ${e.v} V × ${f(i, 0)} A = ${f(p, 0)} W`} fs={14} b c="#ea580c" />
      <Tx x={180} y={354} t="Ammeter in series, voltmeter in parallel" fs={11} c={MUTED} />
      {/* wheel */}
      <circle cx={cx} cy={cy} r={R0} fill="#f8fafc" stroke={INK} />
      {order.map((k, qi) => {
        const a0 = -90 + qi * 90;
        const pt = (r: number, d: number) => [cx + r * Math.cos((d * Math.PI) / 180), cy + r * Math.sin((d * Math.PI) / 180)];
        const [x1, y1] = pt(R0, a0), [x2, y2] = pt(R0, a0 + 90), [ix1, iy1] = pt(56, a0), [ix2, iy2] = pt(56, a0 + 90);
        const [lx, ly] = pt(30, a0 + 45);
        return (
          <g key={k}>
            <path d={`M${ix1},${iy1} L${x1},${y1} A${R0},${R0} 0 0 1 ${x2},${y2} L${ix2},${iy2} A56,56 0 0 0 ${ix1},${iy1} Z`} fill={Q[k].c} opacity={0.12} stroke={Q[k].c} />
            <path d={`M${cx},${cy} L${ix1},${iy1} A56,56 0 0 1 ${ix2},${iy2} Z`} fill={Q[k].c} />
            <Tx x={lx} y={ly + 7} t={k} fs={20} b c="#fff" />
            {Q[k].f.map((t, j) => { const [fx, fy] = pt(98, a0 + 18 + j * 27); return <Tx key={t} x={fx} y={fy + 5} t={t} fs={13} b c={Q[k].c} />; })}
          </g>
        );
      })}
      <Tx x={cx} y={365} t="V volts · I amperes · R ohms · P watts" fs={11} c={MUTED} />
      {/* power triangle */}
      <path d={`M${bx - e.kw * sc},${by} L${bx},${by} L${bx},${by - tri.kVAr * sc} Z`} fill="#fff7ed" stroke={INK} strokeWidth={2} />
      <line x1={bx - e.kw * sc} y1={by} x2={bx} y2={by} stroke="#16a34a" strokeWidth={4} />
      <line x1={bx} y1={by} x2={bx} y2={by - tri.kVAr * sc} stroke="#7c3aed" strokeWidth={4} />
      <line x1={bx - e.kw * sc} y1={by} x2={bx} y2={by - tri.kVAr * sc} stroke="#ea580c" strokeWidth={4} />
      <Tx x={bx - (e.kw * sc) / 2} y={by + 22} t={`${e.kw} kW (real)`} fs={13} b c="#16a34a" />
      <Tx x={bx + 8} y={by - (tri.kVAr * sc) / 2} t={`${f(tri.kVAr, 0)} kVAr`} fs={13} b c="#7c3aed" a="start" />
      <Tx x={bx - (e.kw * sc) / 2 - 22} y={by - (tri.kVAr * sc) / 2 - 10} t={`${f(tri.kVA, 0)} kVA`} fs={13} b c="#ea580c" />
      <path d={`M${bx - e.kw * sc + 40},${by} A40,40 0 0 0 ${bx - e.kw * sc + 40 * Math.cos((tri.angleDeg * Math.PI) / 180)},${by - 40 * Math.sin((tri.angleDeg * Math.PI) / 180)}`} fill="none" stroke={INK} />
      <Tx x={bx - e.kw * sc + 52} y={by - 8} t="φ" fs={13} b a="start" />
      <Tx x={bx - (e.kw * sc) / 2} y={by + 46} t={`PF = cos φ = ${e.pf} (φ = ${f(tri.angleDeg, 1)}°)`} fs={12} c={MUTED} />
    </Drawing>
  );
}

export default function ElectricalBasicsSheet() {
  const e = BASICS_EXAMPLE;
  const p3 = threePhaseW(e.v3, e.i3, e.pf3);
  const s3 = threePhaseW(e.v3, e.i3, 1);
  const tri = powerTriangle(e.kw, e.pf);
  const kettleI = e.kettleW / e.mains, kettleR = (e.mains * e.mains) / e.kettleW;
  return (
    <Sheet id="electrical-basics" title="Electrical basics: units, Ohm's law and power" sub="The formulas every electrician uses daily, with worked examples and common mistakes corrected">
      <Basics />
      <Grid>
        <Card title="Quantities and units" tone="blue">
          <Rows head={['Quantity', 'Symbol', 'Unit']} rows={[
            ['Voltage', 'V (U)', 'volt, V'], ['Current', 'I', 'ampere, A'], ['Resistance', 'R', 'ohm, Ω'], ['Real power', 'P', 'watt, W'],
            ['Apparent power', 'S', 'volt-ampere, VA'], ['Reactive power', 'Q', 'var'], ['Energy', 'E', 'joule, J; 1 kWh = 3.6 MJ'],
            ['Charge', 'Q', 'coulomb, C; 1 Ah = 3,600 C'], ['Frequency', 'f', 'hertz, Hz'], ['Capacitance', 'C', 'farad, F'], ['Inductance', 'L', 'henry, H'],
          ]} />
        </Card>
        <Card title="Prefixes and formulas" tone="slate">
          <Rows head={['Prefix', 'Factor']} rows={[['µ micro', '0.000 001'], ['m milli', '0.001'], ['k kilo', '1,000'], ['M mega', '1,000,000'], ['G giga', '1,000,000,000']]} />
          <Formula>Single-phase: P = V × I × PF</Formula>
          <Formula>Three-phase: P = √3 × V<sub>L</sub> × I<sub>L</sub> × PF</Formula>
          <Formula>Star: V<sub>L</sub> = √3 × V<sub>ph</sub>, I<sub>L</sub> = I<sub>ph</sub></Formula>
          <Formula>Delta: V<sub>L</sub> = V<sub>ph</sub>, I<sub>L</sub> = √3 × I<sub>ph</sub></Formula>
          <Formula>Energy: E = P × t</Formula>
        </Card>
        <Card title="Worked examples" tone="green">
          <p>A {f(e.kettleW, 0)} W kettle on {e.mains} V: I = {f(e.kettleW, 0)} ÷ {e.mains} = <strong>{f(kettleI, 2)} A</strong>; its element is {e.mains}² ÷ {f(e.kettleW, 0)} = <strong>{f(kettleR, 2)} Ω</strong>.</p>
          <p>A three-phase load drawing {e.i3} A at {e.v3} V, PF {e.pf3}: P = √3 × {e.v3} × {e.i3} × {e.pf3} = <strong>{f(p3 / 1000, 2)} kW</strong>; the supply carries √3 × {e.v3} × {e.i3} = <strong>{f(s3 / 1000, 2)} kVA</strong>.</p>
          <p>{e.kw} kW at PF {e.pf}: {e.kw} ÷ {e.pf} = <strong>{f(tri.kVA, 0)} kVA</strong> and √({f(tri.kVA, 0)}² − {e.kw}²) = <strong>{f(tri.kVAr, 0)} kVAr</strong>. A generator rated 100 kVA at 0.8 PF gives 80 kW.</p>
          <p>A 100 W lamp for 10 hours: 100 × 10 = 1,000 Wh = <strong>1 kWh</strong> = 3.6 MJ.</p>
        </Card>
        <Card title="Common mistakes corrected" tone="red">
          <Ticks items={[
            'kW = kVA × PF, not kVA ÷ PF: a 100 kVA set at 0.8 PF gives 80 kW, not 125 kW.',
            'Three-phase power uses √3 (1.732) with the line voltage, not 3: 3 × V × I is only right with the phase voltage (230 V), never with 400 V.',
            'Amp-hours are charge, not energy: 100 Ah at 12 V is 1.2 kWh, at 48 V it is 4.8 kWh.',
            'kW is power (a rate); kWh is energy (power × time). Energy is billed in kWh; larger customers also pay a kVA demand charge.',
            'An ammeter goes in series and a voltmeter across the load. An ammeter across a supply is a short circuit.',
          ]} />
        </Card>
      </Grid>
    </Sheet>
  );
}
