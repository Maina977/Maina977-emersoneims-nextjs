/**
 * Worked examples and drawings for the engineering blog articles (2026-12-16, thin-page upgrade).
 * Server component; every number comes from lib/blog/workedExamples.ts and is hand-checked in
 * tests/regression/blog-worked-examples-2026-12-16.test.tsx. Illustrative inputs are labelled on the page.
 */
import type { ReactNode } from 'react';
import { Fig, T, AC, DC, PE, TXT, SUB, EDGE, WARN, BYP } from '@/components/repair-centre/reference/Figures';
import * as W from '@/lib/blog/workedExamples';
import PageVisuals, { type VisualTopic } from '@/components/repair-centre/reference/PageVisuals';

const f0 = (n: number) => Math.round(n).toLocaleString('en-GB');
const f1 = (n: number) => n.toLocaleString('en-GB', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const f2 = (n: number) => n.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function Steps({ rows }: { rows: [string, string][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <tbody>
          {rows.map(([a, b]) => (
            <tr key={a} className="border-b border-gray-800">
              <th scope="row" className="py-2 pr-4 text-left align-top font-medium text-gray-300">{a}</th>
              <td className="py-2 text-gray-200">{b}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Block({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="py-10 px-4 border-t border-gray-800">
      <div className="max-w-4xl mx-auto space-y-5 text-gray-300 leading-relaxed">
        <h2 className="text-2xl font-bold text-white">{title}</h2>
        {children}
      </div>
    </section>
  );
}

/* ---------- 1. Altitude ---------- */
const TOWNS: [string, number][] = [['Mombasa', 15], ['Kisumu', 1130], ['Nyeri', 1750], ['Nairobi', 1795], ['Nakuru', 1850], ['Eldoret', 2100]];

function AltitudeChart() {
  const id = 'fig-altitude-pressure';
  const x0 = 130, w = 560;
  return (
    <Fig id={id} w={900} h={300} title="Air pressure and the quoted derate rule, town by town"
      caption="Bars: air pressure from the standard atmosphere as a share of the 100 kPa rating reference. Red figures: output lost under the rule quoted for naturally aspirated engines (3.5 % per 300 m above 1,000 m). A turbocharged set rated for altitude may lose nothing; the engine maker's curve decides.">
      {TOWNS.map(([t, h], i) => {
        const p = W.stdPressureKPa(h);
        const y = 30 + i * 42;
        const bw = (Math.min(p, 102) / 102) * w;
        return (
          <g key={t}>
            <T x={x0 - 10} y={y + 18} t={`${t} (${f0(h)} m)`} c={TXT} fs={12} a="end" />
            <rect x={x0} y={y} width={bw} height={26} rx={4} fill={AC} opacity={0.75} />
            <T x={x0 + bw - 8} y={y + 18} t={`${f1(p)} kPa`} c="#0b1220" fs={12} a="end" b />
            <T x={x0 + w + 20} y={y + 18} t={W.altitudeRuleDerate(h) > 0 ? `−${f1(W.altitudeRuleDerate(h) * 100)} %` : '0 %'} c={WARN} fs={13} b />
          </g>
        );
      })}
      <line x1={x0 + (100 / 102) * w} y1={22} x2={x0 + (100 / 102) * w} y2={284} stroke={DC} strokeDasharray="5 4" />
      <T x={x0 + (100 / 102) * w - 4} y={18} t="100 kPa reference" c={DC} fs={11} a="end" />
    </Fig>
  );
}

function Altitude() {
  const d = W.altitudeRuleDerate(2100);
  const need = 90 / (1 - d);
  return (
    <Block id="worked-example" title="Worked example: a 90 kVA load in Eldoret">
      <AltitudeChart />
      <Steps rows={[
        ['Site', 'Eldoret, about 2,100 m; naturally aspirated engine; the rule above used for illustration'],
        ['Derate', `(2,100 − 1,000) ÷ 300 × 3.5 % = ${f1(d * 100)} %`],
        ['Set needed', `90 kVA ÷ (1 − ${d.toFixed(4)}) =${f1(need)} kVA, so the next standard size above it`],
        ['Then', 'check the maker’s curve for the set offered: if it holds full output to 2,500 m, a 100 kVA set is enough'],
      ]} />
    </Block>
  );
}

/* ---------- 2. UPS runtime (Peukert) ---------- */
function PeukertChart() {
  const id = 'fig-ups-peukert';
  const X = (I: number) => 80 + (I / 100) * 760, Y = (h: number) => 250 - (h / 20) * 220;
  const pts = (fn: (I: number) => number) => Array.from({ length: 96 }, (_, i) => 5 + i).map((I) => `${X(I)},${Y(Math.min(fn(I), 20))}`).join(' ');
  return (
    <Fig id={id} w={900} h={300} title="Battery runtime against discharge current: linear guess and Peukert"
      caption="A 12 V 100 Ah battery rated at the 20-hour rate, Peukert exponent 1.2 (lead-acid is typically about 1.1 to 1.3; lithium iron phosphate is much closer to 1). At the rated 5 A both curves give 20 hours. At 50 A the linear guess says 2 hours; Peukert gives about 1.3.">
      <line x1={80} y1={250} x2={850} y2={250} stroke={EDGE} /><line x1={80} y1={30} x2={80} y2={250} stroke={EDGE} />
      {[0, 25, 50, 75, 100].map((I) => <T key={I} x={X(I)} y={268} t={`${I} A`} fs={11} a="middle" />)}
      {[0, 5, 10, 15, 20].map((h) => <T key={h} x={72} y={Y(h) + 4} t={`${h} h`} fs={11} a="end" />)}
      <polyline points={pts((I) => 100 / I)} fill="none" stroke={SUB} strokeWidth={2} strokeDasharray="6 4" />
      <polyline points={pts((I) => W.peukertHours(100, 20, 1.2, I))} fill="none" stroke={DC} strokeWidth={2.6} />
      <circle cx={X(50)} cy={Y(2)} r={5} fill={SUB} /><T x={X(50) + 10} y={Y(2) - 6} t="linear: 2.0 h" fs={12} />
      <circle cx={X(50)} cy={Y(W.peukertHours(100, 20, 1.2, 50))} r={5} fill={DC} /><T x={X(50) + 10} y={Y(W.peukertHours(100, 20, 1.2, 50)) + 16} t={`Peukert: ${f1(W.peukertHours(100, 20, 1.2, 50))} h`} c={DC} fs={12} b />
      <T x={600} y={60} t="dashed: capacity ÷ current" fs={12} /><T x={600} y={80} t="solid: Peukert, k = 1.2" c={DC} fs={12} />
    </Fig>
  );
}

function Ups() {
  const t25 = W.peukertHours(100, 20, 1.2, 25), t50 = W.peukertHours(100, 20, 1.2, 50);
  return (
    <Block id="worked-example" title="Worked example: why doubling the load more than halves the runtime">
      <PeukertChart />
      <p>Peukert’s law, for a battery of capacity C rated at the H-hour rate:</p>
      <p className="font-mono text-amber-300">t = H × (C ÷ (I × H))<sup>k</sup></p>
      <Steps rows={[
        ['Battery', '12 V 100 Ah at the 20-hour rate (H = 20, C = 100), k = 1.2'],
        ['At 25 A', `t = 20 × (100 ÷ 500)^1.2 = ${f2(t25)} h (the linear guess says 4 h)`],
        ['At 50 A', `t = 20 × (100 ÷ 1,000)^1.2 = ${f2(t50)} h (the linear guess says 2 h)`],
        ['Result', `doubling the current from 25 A to 50 A cuts runtime from ${f2(t25)} h to ${f2(t50)} h: ${f0((t50 / t25) * 100)} % of it, not 50 %`],
      ]} />
      <p className="text-sm text-gray-400">The exponent comes from the battery data sheet’s discharge table (runtime at several currents). Use the table itself when you have it; Peukert is the way to read between its rows.</p>
    </Block>
  );
}

/* ---------- 3. Power factor ---------- */
function PfTriangles() {
  const id = 'fig-pf-triangles';
  const e = W.pfcExample(200, 0.75, 0.95, 415);
  const s = 1.3, x0 = 80, y0 = 290;
  return (
    <Fig id={id} w={900} h={320} title="Power triangle before and after correction, drawn to scale"
      caption={`200 kW of real power. At power factor 0.75 the supply carries ${f1(e.S1)} kVA, of which ${f1(e.Q1)} kVAr is reactive. A ${f1(e.Qc)} kVAr capacitor bank supplies most of that reactive power on site, leaving ${f1(e.Q2)} kVAr from the supply and ${f1(e.S2)} kVA at power factor 0.95.`}>
      <line x1={x0} y1={y0} x2={x0 + 200 * s} y2={y0} stroke={AC} strokeWidth={3} />
      <T x={x0 + 100 * s} y={y0 + 22} t="P = 200 kW (real)" c={AC} fs={13} a="middle" b />
      <line x1={x0 + 200 * s} y1={y0} x2={x0 + 200 * s} y2={y0 - e.Q1 * s} stroke={BYP} strokeWidth={3} />
      <line x1={x0} y1={y0} x2={x0 + 200 * s} y2={y0 - e.Q1 * s} stroke={WARN} strokeWidth={2.4} />
      <line x1={x0} y1={y0} x2={x0 + 200 * s} y2={y0 - e.Q2 * s} stroke={PE} strokeWidth={2.4} />
      <line x1={x0 + 200 * s - 4} y1={y0 - e.Q2 * s} x2={x0 + 200 * s + 4} y2={y0 - e.Q2 * s} stroke={PE} strokeWidth={3} />
      <T x={x0 + 200 * s + 12} y={y0 - e.Q1 * s + 4} t={`Q before ${f1(e.Q1)} kVAr`} c={BYP} fs={12} />
      <T x={x0 + 200 * s + 12} y={y0 - e.Q2 * s + 4} t={`Q after ${f1(e.Q2)} kVAr`} c={PE} fs={12} />
      <T x={x0 + 200 * s + 12} y={y0 - ((e.Q1 + e.Q2) / 2) * s + 4} t={`capacitors supply ${f1(e.Qc)} kVAr`} c={TXT} fs={12} b />
      <T x={x0 + 20} y={y0 - 150} t={`S before ${f1(e.S1)} kVA (pf 0.75)`} c={WARN} fs={12} />
      <T x={x0 + 120} y={y0 - 20} t={`S after ${f1(e.S2)} kVA (pf 0.95)`} c={PE} fs={12} />
    </Fig>
  );
}

function Pfc() {
  const e = W.pfcExample(200, 0.75, 0.95, 415);
  return (
    <Block id="worked-example" title="Worked example: 200 kW from 0.75 to 0.95, what changes at the cable">
      <PfTriangles />
      <Steps rows={[
        ['Apparent power', `before 200 ÷ 0.75 = ${f1(e.S1)} kVA; after 200 ÷ 0.95 = ${f1(e.S2)} kVA`],
        ['Capacitors', `Q = 200 × (tan φ₁ − tan φ₂) = 200 × (${Math.tan(Math.acos(0.75)).toFixed(3)} − ${Math.tan(Math.acos(0.95)).toFixed(3)}) = ${f1(e.Qc)} kVAr`],
        ['Line current at 415 V', `I = S ÷ (√3 × 415): ${f0(e.I1)} A before, ${f0(e.I2)} A after`],
        ['Cable and transformer loss', `scales with current squared: (${f0(e.I2)} ÷ ${f0(e.I1)})² = ${f2(e.lossRatio)}, so ${f0((1 - e.lossRatio) * 100)} % less heat in the same cables`],
        ['Freed capacity', `${f1(e.S1 - e.S2)} kVA of transformer and cable capacity released for new load`],
      ]} />
    </Block>
  );
}

/* ---------- 4. Borehole TDH ---------- */
function TdhBar({ parts }: { parts: [string, number, string][] }) {
  const id = 'fig-borehole-tdh';
  const total = parts.reduce((n, p) => n + p[1], 0);
  const sc = 230 / 100;
  let y = 270;
  return (
    <Fig id={id} w={900} h={300} title="Total dynamic head, built up part by part"
      caption="The pump lifts from the pumping water level, not from the borehole bottom: resting level plus drawdown, then the height to the tank, then pipe friction. Head is drawn to scale.">
      {parts.map(([t, h, c]) => {
        const hh = h * sc; y -= hh;
        return (
          <g key={t}>
            <rect x={300} y={y} width={160} height={hh} fill={c} opacity={0.8} stroke="#0b1220" />
            <T x={480} y={hh < 16 ? y - 2 : y + hh / 2 + 4} t={`${t}: ${f1(h)} m`} c={TXT} fs={12} />
          </g>
        );
      })}
      <T x={290} y={y - 8} t={`TDH = ${f1(total)} m`} c={DC} fs={14} a="end" b />
      <line x1={300} y1={270} x2={460} y2={270} stroke={EDGE} />
    </Fig>
  );
}

function Borehole() {
  const hf = W.hazenWilliamsHead(180, 5, 0.05, 140);
  const tdh = 60 + 20 + 10 + hf;
  const e = W.specificEnergyKWhPerM3(tdh, 0.45);
  return (
    <Block id="worked-example" title="Worked example: head and running energy for a 5 m³/h borehole">
      <TdhBar parts={[['Depth to resting water level', 60, '#0ea5e9'], ['Drawdown at 5 m³/h', 20, '#38bdf8'], ['Tank height above wellhead', 10, '#a78bfa'], ['Pipe friction', hf, DC]]} />
      <p className="text-sm text-gray-400">Illustrative borehole: test-pumping gave resting level 60 m and 20 m drawdown at 5 m³/h; 180 m of pipe (80 m rising main plus 100 m to the tank) with 50 mm bore.</p>
      <Steps rows={[
        ['Friction (Hazen-Williams, C = 140)', `h = 10.67 × L × Q^1.852 ÷ (C^1.852 × D^4.87) = ${f2(hf)} m`],
        ['TDH', `60 + 20 + 10 + ${f2(hf)} = ${f1(tdh)} m`],
        ['Specific energy', `E = ρgH ÷ (3.6 × 10⁶ × η) = 1000 × 9.81 × ${f1(tdh)} ÷ (3.6 × 10⁶ × 0.45) = ${f2(e)} kWh/m³ (wire-to-water efficiency 45 %)`],
        ['Daily energy, 30 m³', `30 × ${f2(e)} = ${f1(30 * e)} kWh a day, which sizes the supply, the generator or the solar array`],
      ]} />
      <p>Friction is small here because the pipe is generous. Halve the bore to 25 mm and friction rises about 2<sup>4.87</sup> ≈ 29 times, to about {f0(W.hazenWilliamsHead(180, 5, 0.025, 140))} m: the pump then works mostly against its own pipe.</p>
    </Block>
  );
}

/* ---------- 5. HV intake / transformer ---------- */
function TxEffChart() {
  const id = 'fig-transformer-efficiency';
  const X = (x: number) => 80 + x * 760, Y = (eff: number) => 250 - ((eff - 0.98) / 0.02) * 220;
  const curve = (P0: number, Pk: number) => Array.from({ length: 91 }, (_, i) => 0.1 + i * 0.01).map((x) => `${X(x)},${Y(W.transformerAt(1000, x, 0.9, P0, Pk).eff)}`).join(' ');
  const xb = W.transformerBestLoad(0.693, 7.6);
  return (
    <Fig id={id} w={900} h={300} title="Efficiency of two 1,000 kVA transformers across the load range"
      caption={`Illustrative data-sheet losses: low-loss unit 0.693 kW no-load and 7.6 kW full-load; cheaper unit 1.4 kW and 12 kW. Power factor 0.9. The low-loss unit peaks at x = √(P₀ ÷ Pₖ) = ${f0(xb * 100)} % load.`}>
      <line x1={80} y1={250} x2={850} y2={250} stroke={EDGE} /><line x1={80} y1={30} x2={80} y2={250} stroke={EDGE} />
      {[0.1, 0.25, 0.5, 0.75, 1].map((x) => <T key={x} x={X(x)} y={268} t={`${x * 100} %`} fs={11} a="middle" />)}
      {[0.98, 0.985, 0.99, 0.995, 1].map((e) => <T key={e} x={72} y={Y(e) + 4} t={`${(e * 100).toFixed(1)} %`} fs={11} a="end" />)}
      <polyline points={curve(0.693, 7.6)} fill="none" stroke={PE} strokeWidth={2.6} />
      <polyline points={curve(1.4, 12)} fill="none" stroke={WARN} strokeWidth={2.2} />
      <circle cx={X(xb)} cy={Y(W.transformerAt(1000, xb, 0.9, 0.693, 7.6).eff)} r={5} fill={PE} />
      <T x={600} y={Y(0.9955)} t="low-loss unit" c={PE} fs={12} b /><T x={600} y={Y(0.9895)} t="cheaper unit" c={WARN} fs={12} b />
    </Fig>
  );
}

function HvIntake() {
  const a = W.transformerAt(1000, 0.5, 0.9, 0.693, 7.6), b = W.transformerAt(1000, 0.5, 0.9, 1.4, 12);
  return (
    <Block id="worked-example" title="Worked example: current, losses and the lifetime cost of a transformer">
      <TxEffChart />
      <Steps rows={[
        ['1,000 kVA at 415 V', `I = 1,000,000 ÷ (√3 × 415) = ${f0(W.lineCurrent(1000, 415))} A per phase`],
        ['1,000 kVA at 11 kV', `I = 1,000,000 ÷ (√3 × 11,000) = ${f1(W.lineCurrent(1000, 11000))} A, which is why the incomer is a small cable`],
        ['Losses at 50 % load', `low-loss: 0.693 + 0.5² × 7.6 = ${f2(a.loss)} kW; cheaper: 1.4 + 0.5² × 12 = ${f2(b.loss)} kW`],
        ['A year at that load', `${f0(a.loss * 8760)} kWh against ${f0(b.loss * 8760)} kWh: ${f0((b.loss - a.loss) * 8760)} kWh a year more for the cheaper unit`],
        ['Over 25 years', `${f0((b.loss - a.loss) * 8760 * 25)} kWh; multiply by your energy price and compare with the difference in purchase price`],
      ]} />
      <p className="text-sm text-gray-400">A constant 50 % load is a simplification; with a daily load profile, sum the copper loss hour by hour. The no-load loss runs all 8,760 hours whatever the load.</p>
    </Block>
  );
}

/* ---------- 6. Battery chemistry ---------- */
function BatteryChart() {
  const id = 'fig-battery-lifetime';
  const la = W.lifetimeKWh(10, 0.5, 900), lfp = W.lifetimeKWh(10, 0.9, 4000);
  const sc = 600 / lfp;
  return (
    <Fig id={id} w={900} h={220} title="Energy a 10 kWh battery delivers over its life"
      caption="Mid-range figures from the table above: sealed lead-acid (AGM) 50 % depth of discharge for 900 cycles; lithium iron phosphate 90 % for 4,000 cycles. Use the data sheet of the battery offered, at your temperature.">
      {[['Lead-acid', la, WARN], ['LiFePO4', lfp, PE]].map(([t, v, c], i) => (
        <g key={t as string}>
          <T x={150} y={70 + i * 70} t={t as string} c={TXT} fs={13} a="end" b />
          <rect x={160} y={50 + i * 70} width={Math.max((v as number) * sc, 4)} height={30} rx={4} fill={c as string} opacity={0.8} />
          <T x={170 + Math.max((v as number) * sc, 4)} y={70 + i * 70} t={`${f0(v as number)} kWh`} c={TXT} fs={13} />
        </g>
      ))}
    </Fig>
  );
}

function Battery() {
  return (
    <Block id="worked-example" title="Worked example: 6 kWh a day from each chemistry">
      <BatteryChart />
      <Steps rows={[
        ['Nameplate needed', `lead-acid at 50 %: 6 ÷ 0.5 = 12 kWh; LiFePO4 at 90 %: 6 ÷ 0.9 = ${f1(6 / 0.9)} kWh`],
        ['Life at one cycle a day', `AGM lead-acid 900 cycles ≈ ${f1(900 / 365)} years; LiFePO4 4,000 cycles ≈ ${f1(4000 / 365)} years, if temperature allows`],
        ['Energy over life, per 10 kWh', `AGM lead-acid 10 × 0.5 × 900 = ${f0(W.lifetimeKWh(10, 0.5, 900))} kWh; LiFePO4 10 × 0.9 × 4,000 = ${f0(W.lifetimeKWh(10, 0.9, 4000))} kWh`],
        ['What it means', `per kWh of capacity the lithium bank delivers ${f0(W.lifetimeKWh(10, 0.9, 4000) / W.lifetimeKWh(10, 0.5, 900))} times the energy, so it can cost up to that multiple and still tie on cost per delivered kWh`],
        ['Heat', 'a lead-acid bank kept at 35 °C instead of 25 °C can lose about half its life (the 8 to 10 °C halving rule)'],
      ]} />
    </Block>
  );
}

/* ---------- 7. Earthing ---------- */
function WennerDrawing() {
  const id = 'fig-wenner-test';
  const xs = [150, 350, 550, 750];
  return (
    <Fig id={id} w={900} h={280} title="Measuring soil resistivity: the four-pin (Wenner) test"
      caption="Four pins in a straight line at equal spacing a, driven no deeper than a ÷ 20 (drawn to that depth). The tester drives current between the outer pins (C1, C2) and measures the voltage between the inner pins (P1, P2); it shows R = V ÷ I. Soil resistivity ρ = 2π a R, mostly representing the soil down to about depth a. Repeat at several spacings and directions.">
      <rect x={0} y={150} width={900} height={130} fill="#3f2d1d" opacity={0.5} />
      <T x={20} y={145} t="ground level" fs={11} />
      {xs.map((x, i) => (
        <g key={x}>
          <line x1={x} y1={120} x2={x} y2={160} stroke={TXT} strokeWidth={4} />
          <T x={x} y={112} t={['C1', 'P1', 'P2', 'C2'][i]} c={i === 0 || i === 3 ? DC : AC} fs={13} a="middle" b />
        </g>
      ))}
      <rect x={380} y={20} width={140} height={44} rx={6} fill="#0f172a" stroke={EDGE} />
      <T x={450} y={47} t="Earth tester" c={TXT} fs={13} a="middle" b />
      <polyline points="150,100 150,42 380,42" fill="none" stroke={DC} strokeWidth={2} />
      <polyline points="750,100 750,42 520,42" fill="none" stroke={DC} strokeWidth={2} />
      <polyline points="350,100 350,58 380,58" fill="none" stroke={AC} strokeWidth={2} />
      <polyline points="550,100 550,58 520,58" fill="none" stroke={AC} strokeWidth={2} />
      {[0, 1, 2].map((i) => <g key={i}><line x1={xs[i]} y1={205} x2={xs[i + 1]} y2={205} stroke={SUB} /><T x={(xs[i] + xs[i + 1]) / 2} y={222} t="a" c={TXT} fs={13} a="middle" b /></g>)}
      {[0.3, 0.55, 0.8].map((r, i) => <path key={i} d={`M150 160 Q 450 ${160 + r * 160} 750 160`} fill="none" stroke={DC} strokeOpacity={0.35} strokeDasharray="4 4" />)}
      <T x={450} y={268} t="current spreads through the soil to a depth of about a" fs={11} a="middle" />
    </Fig>
  );
}

function Earthing() {
  const rho = W.wennerResistivity(3, 5.3);
  return (
    <Block id="worked-example" title="Worked example: from a soil test to the earth you will get">
      <WennerDrawing />
      <Steps rows={[
        ['Wenner test', `pins 3 m apart, tester reads 5.3 Ω: ρ = 2π × 3 × 5.3 = ${f0(rho)} Ω·m`],
        ['One 2.4 m rod, 16 mm', `R = ρ ÷ (2πL) × (ln(8L ÷ d) − 1) = ${f1(W.rodResistance(100, 2.4, 0.016))} Ω in 100 Ω·m soil`],
        ['Same rod, other soils', `${f1(W.rodResistance(30, 2.4, 0.016))} Ω in 30 Ω·m (moist clay); ${f0(W.rodResistance(1000, 2.4, 0.016))} Ω in 1,000 Ω·m (dry laterite or rock)`],
        ['Is it enough? (TT supply with RCD)', `touch voltage limit 50 V: R ≤ 50 ÷ IΔn = ${f0(W.ttMaxEarthOhms(0.03))} Ω for a 30 mA RCD, ${f0(W.ttMaxEarthOhms(0.3))} Ω for 300 mA`],
        ['What to do', 'where one rod is too high, add rods spaced at least their own length apart, drive deeper, or lay a horizontal conductor; then measure the finished electrode'],
      ]} />
      <p className="text-sm text-gray-400">The RCD check is the shock-protection test only. Lightning protection systems, generator neutral earths and substations set their own, lower targets in their design standards; the measured value is what goes on the certificate.</p>
    </Block>
  );
}

/* ---------- 8. Cooling load ---------- */
function CoolingChart({ parts }: { parts: [string, number, string][] }) {
  const id = 'fig-cooling-load';
  const total = parts.reduce((n, p) => n + p[1], 0);
  const sc = 760 / total;
  let x = 70;
  return (
    <Fig id={id} w={900} h={200} title="Where the cooling load of one office comes from"
      caption="Illustrative 30 m² office, six people, afternoon sun on a west window; walls, roof and fresh air excluded. Every block is a separate heat source, which is why floor area alone cannot size the unit.">
      {parts.map(([t, v, c]) => {
        const w = v * sc; const xx = x; x += w;
        return (
          <g key={t}>
            <rect x={xx} y={50} width={w} height={50} fill={c} opacity={0.85} stroke="#0b1220" />
            <T x={xx + w / 2} y={80} t={`${f0(v)} W`} c="#0b1220" fs={12} a="middle" b />
            <T x={xx + w / 2} y={125} t={t} c={TXT} fs={11} a="middle" />
          </g>
        );
      })}
      <T x={70} y={165} t={`Total ${f0(total)} W = ${f2(total / 1000 / W.KW_PER_TR)} TR = ${f0((total / 1000) * W.BTUH_PER_KW)} BTU/h`} c={DC} fs={14} b />
    </Fig>
  );
}

function Cooling() {
  const window = 4 * 0.6 * 500, shaded = 4 * 0.25 * 500;
  const parts: [string, number, string][] = [['West window', window, DC], ['People, sensible', 6 * 75, AC], ['People, latent', 6 * 55, '#7dd3fc'], ['Computers', 600, BYP], ['Lighting', 240, PE]];
  const total = parts.reduce((n, p) => n + p[1], 0);
  return (
    <Block id="worked-example" title="Worked example: one office, block by block">
      <CoolingChart parts={parts} />
      <Steps rows={[
        ['Window (solar gain)', `Q = area × SHGC × irradiance = 4 m² × 0.6 × 500 W/m² = ${f0(window)} W`],
        ['People', '6 × 75 W sensible + 6 × 55 W latent (moderately active office work) = 450 W + 330 W'],
        ['Computers and lighting', '6 × 100 W + 30 m² × 8 W/m² = 600 W + 240 W'],
        ['Total', `${f0(total)} W = ${f2(total / 1000 / W.KW_PER_TR)} TR, about ${f0((total / 1000) * W.BTUH_PER_KW)} BTU/h before walls, roof and fresh air`],
        ['Shade the window', `external shading bringing SHGC to about 0.25 makes the window ${f0(shaded)} W: the load falls by ${f0(window - shaded)} W, ${f0(((window - shaded) / total) * 100)} %`],
      ]} />
      <p className="text-sm text-gray-400">Inputs are illustrative; a design calculation uses the measured glazing, orientation and the city’s design conditions. The latent share grows at the coast, where fresh air carries far more moisture than in Nairobi.</p>
    </Block>
  );
}

/* ---------- 9. Diesel fuel per kWh against load ---------- */
function FuelCurveChart({ wetZone = false }: { wetZone?: boolean }) {
  const id = wetZone ? 'fig-fuel-curve-load' : 'fig-fuel-curve-cost';
  const X = (x: number) => 90 + ((x - 0.1) / 0.9) * 740, Y = (l: number) => 250 - ((l - 0.25) / 0.35) * 210;
  const pts = Array.from({ length: 91 }, (_, i) => 0.1 + i * 0.01).map((x) => `${X(x)},${Y(W.fuelLPerKWh(x, 80))}`).join(' ');
  const marks: number[] = [0.25, 0.75, 1];
  return (
    <Fig id={id} w={900} h={300} title="Litres of diesel per kWh against the load on the set"
      caption="From the linear fuel curve the article uses: litres per hour = 0.273 × kW out + 0.033 × kW rated, so litres per kWh = 0.273 + 0.033 ÷ load fraction. The fixed part (the engine turning over at no load) is shared over fewer kWh as the load falls. Shape only: use the data-sheet consumption of your own set.">
      {wetZone && <rect x={X(0.1)} y={40} width={X(0.3) - X(0.1)} height={210} fill={WARN} opacity={0.12} />}
      {wetZone && <T x={X(0.2)} y={232} t="wet stacking zone" c={WARN} fs={12} a="middle" b />}
      <line x1={90} y1={250} x2={840} y2={250} stroke={EDGE} /><line x1={90} y1={40} x2={90} y2={250} stroke={EDGE} />
      {[0.1, 0.25, 0.5, 0.75, 1].map((x) => <T key={x} x={X(x)} y={268} t={`${Math.round(x * 100)} %`} fs={11} a="middle" />)}
      {[0.3, 0.4, 0.5, 0.6].map((l) => <T key={l} x={82} y={Y(l) + 4} t={l.toFixed(1)} fs={11} a="end" />)}
      <T x={20} y={34} t="L/kWh" fs={11} />
      <T x={830} y={290} t="load as a share of rating" fs={11} a="end" />
      <polyline points={pts} fill="none" stroke={DC} strokeWidth={2.6} />
      {marks.map((x) => (
        <g key={x}>
          <circle cx={X(x)} cy={Y(W.fuelLPerKWh(x, 80))} r={5} fill={DC} />
          <T x={X(x)} y={Y(W.fuelLPerKWh(x, 80)) - 12} t={`${f2(W.fuelLPerKWh(x, 80))} L/kWh`} c={TXT} fs={12} a={x === 1 ? 'end' : 'middle'} b />
        </g>
      ))}
    </Fig>
  );
}

function TrueCost() {
  const lph = W.fuelLph(60, 80);
  return (
    <Block id="worked-example" title="Worked example: what each kWh from a 100 kVA set costs in fuel, at three loads">
      <FuelCurveChart />
      <Steps rows={[
        ['Set', '100 kVA = 80 kW at power factor 0.8'],
        ...([0.25, 0.75, 1] as const).map((x): [string, string] => [
          `At ${Math.round(x * 100)} % (${f0(80 * x)} kW)`,
          `${f1(W.fuelLph(80 * x, 80))} L/h, ${f2(W.fuelLPerKWh(x, 80))} L/kWh, about KES ${f0(W.fuelLPerKWh(x, 80) * W.DIESEL_KES_PER_L)} per kWh in fuel at KES ${W.DIESEL_KES_PER_L}/L`,
        ]),
        ['Article example (60 kW)', `0.273 × 60 + 0.033 × 80 = ${f2(lph)} L/h; × ${W.DIESEL_KES_PER_L} ÷ 60 = KES ${f0((lph * W.DIESEL_KES_PER_L) / 60)} per kWh`],
        ['Against the grid', `KES 29.73 per kWh all-in (the article’s small-commercial figure): fuel alone at 75 % load costs ${f1(((lph * W.DIESEL_KES_PER_L) / 60) / 29.73)} times as much`],
      ]} />
      <p className="text-sm text-gray-400">The pump price is EPRA’s Nairobi maximum for 15 Nov to 14 Dec 2026; it changes monthly. Oil, filters, servicing and the overhaul come on top of fuel.</p>
    </Block>
  );
}

function BestPractices() {
  return (
    <Block id="worked-example" title="Why light load wastes fuel: the numbers behind load management">
      <FuelCurveChart wetZone />
      <Steps rows={[
        ['80 kW set at 20 % (16 kW)', `${f1(W.fuelLph(16, 80))} L/h for 16 kWh: ${f2(W.fuelLPerKWh(0.2, 80))} L per kWh`],
        ['Same set at 75 % (60 kW)', `${f1(W.fuelLph(60, 80))} L/h for 60 kWh: ${f2(W.fuelLPerKWh(0.75, 80))} L per kWh`],
        ['Difference', `each kWh costs ${f0((W.fuelLPerKWh(0.2, 80) / W.fuelLPerKWh(0.75, 80) - 1) * 100)} % more fuel at 20 % load, and the cylinders run too cool to burn it cleanly`],
        ['What to do', 'size the set to the real load; on a large set with long light-load hours, consider two smaller sets or a load bank run as part of the monthly exercise'],
      ]} />
    </Block>
  );
}

/* ---------- 10. Generator ROI: outage cost against fuel cost ---------- */
function BreakEvenChart() {
  const id = 'fig-roi-breakeven';
  const fuelPerH = W.fuelLph(12, 16) * W.DIESEL_KES_PER_L;
  const X = (h: number) => 90 + (h / 300) * 740, Y = (k: number) => 250 - (k / 900000) * 210;
  return (
    <Fig id={id} w={900} h={300} title="Outage cost avoided against fuel burned, by outage hours a year"
      caption={`The article’s restaurant: KES 3,000 of margin lost per outage hour, covered by a 20 kVA set carrying 12 kW at about KES ${f0(fuelPerH)} of fuel per hour. The gap between the lines is what pays for the set, its maintenance and its installation.`}>
      <line x1={90} y1={250} x2={840} y2={250} stroke={EDGE} /><line x1={90} y1={40} x2={90} y2={250} stroke={EDGE} />
      {[0, 100, 200, 300].map((h) => <T key={h} x={X(h)} y={268} t={`${h} h`} fs={11} a="middle" />)}
      {[0, 300000, 600000, 900000].map((k) => <T key={k} x={82} y={Y(k) + 4} t={`${k / 1000}k`} fs={11} a="end" />)}
      <T x={20} y={34} t="KES a year" fs={11} />
      <line x1={X(0)} y1={Y(0)} x2={X(300)} y2={Y(3000 * 300)} stroke={PE} strokeWidth={2.6} />
      <line x1={X(0)} y1={Y(0)} x2={X(300)} y2={Y(fuelPerH * 300)} stroke={WARN} strokeWidth={2.6} />
      <T x={X(180)} y={Y(3000 * 180) - 14} t="outage cost avoided" c={PE} fs={12} a="end" b />
      <T x={X(300) - 6} y={Y(fuelPerH * 300) - 8} t="fuel" c={WARN} fs={12} a="end" b />
      <line x1={X(100)} y1={Y(fuelPerH * 100)} x2={X(100)} y2={Y(300000)} stroke={TXT} strokeDasharray="4 3" />
      <T x={X(100) + 8} y={Y(200000)} t={`at 100 h: ${f0(300000 - fuelPerH * 100)} KES a year before maintenance`} c={TXT} fs={12} />
    </Fig>
  );
}

function Roi() {
  const fuelPerH = W.fuelLph(12, 16) * W.DIESEL_KES_PER_L;
  return (
    <Block id="worked-example" title="Worked example: what each outage hour is worth to the restaurant">
      <BreakEvenChart />
      <Steps rows={[
        ['Fuel per outage hour', `${f2(W.fuelLph(12, 16))} L/h × KES ${W.DIESEL_KES_PER_L} = KES ${f0(fuelPerH)}`],
        ['Saved per outage hour', `3,000 − ${f0(fuelPerH)} = KES ${f0(3000 - fuelPerH)} before maintenance`],
        ['At 100 hours a year', `KES ${f0(300000 - fuelPerH * 100)} a year, less the maintenance quotation (M)`],
        ['Payback', 'quoted one-off cost ÷ (that figure − M). The more outage hours, the faster it pays: both lines grow with hours, but the gap grows too'],
      ]} />
    </Block>
  );
}

const BY_SLUG: Record<string, () => ReactNode> = {
  'true-cost-per-kwh-kenya': TrueCost,
  'diesel-generator-best-practices': BestPractices,
  'generator-roi-analysis-kenya': Roi,
  'generator-altitude-derating-kenya': Altitude,
  'ups-sizing-runtime-kenya': Ups,
  'power-factor-correction-kenya': Pfc,
  'borehole-pump-selection-kenya': Borehole,
  'hv-intake-upgrade-kenya': HvIntake,
  'solar-battery-chemistries-kenya': Battery,
  'earthing-lightning-protection-kenya': Earthing,
  'hvac-cooling-load-sizing-kenya': Cooling,
};

export const WORKED_SLUGS = Object.keys(BY_SLUG);

/** Articles without a worked example of their own get the matching reference drawings. */
export const BLOG_TOPIC: Record<string, VisualTopic> = {
  'diy-generator-maintenance-home': 'maintenance',
  'generator-servicing-cost-kenya': 'maintenance',
  'generator-procurement-kenya': 'generators',
  'weather-impact-generators-kenya-counties': 'generators',
  'solar-installation-tips-kenya': 'solar',
  'solar-energy-solutions-kenya': 'solar',
  'generator-maintenance-tips-kenya': 'maintenance',
  'generator-cost-saving-strategies': 'maintenance',
  'generator-safety-tips-kenya': 'safety',
  'generator-fire-safety-prevention': 'generators',
  'generator-buying-guide-kenya': 'generators',
};

export default function ArticleWorked({ slug }: { slug: string }) {
  const C = BY_SLUG[slug];
  if (C) return <>{C()}</>;
  return BLOG_TOPIC[slug] ? <PageVisuals topic={BLOG_TOPIC[slug]} /> : null;
}
