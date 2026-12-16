/**
 * Commercial PV plant single-line diagram sheet (owner 2026-12-16): arrays, combiners, inverters, AC combiner,
 * LV board and meter; DC/AC ratio and inverter AC current worked examples from lib/reference/equipmentCalcs.ts.
 */
import { threePhaseAmps } from '@/lib/reference/equipmentCalcs';
import { Sheet, Drawing, Tx, Card, Formula, Rows, Ticks, Grid, f, INK, STEEL, MUTED, COPPER, Flow } from './SheetParts';

export const PV_PLANT_EXAMPLE = { inverters: 2, invKW: 50, ratio: 1.25, moduleW: 550, V: 400, pf: 1 } as const;
const DCC = '#d97706', ACC = '#2563eb';

function Sld() {
  const id = 'eq-pv-sld';
  return (
    <Drawing id={id} w={1000} h={330} anim title="Single-line diagram of a 100 kW rooftop PV plant"
      caption="Two groups of strings feed two 50 kW inverters through DC combiner boxes (amber = DC). The inverter AC outputs (blue) meet in an AC combiner panel with one breaker per inverter, then connect to the site's LV main board, where the bidirectional meter records import and export. Larger plants add a step-up transformer to medium voltage after the AC combiner. The moving marks show power flowing from the arrays (white, DC) through the inverters (yellow, AC), and out to the grid at times when the plant makes more than the site uses.">
      {[50, 200].map((y, i) => (
        <g key={y}>
          <rect x={20} y={y} width={110} height={60} rx={3} fill="#1e3a8a" stroke={INK} />
          {[1, 2, 3].map((k) => <line key={k} x1={20 + k * 27.5} y1={y} x2={20 + k * 27.5} y2={y + 60} stroke="#93c5fd" />)}
          <Tx x={75} y={y + 78} t={`PV array ${i + 1}`} fs={12} b />
          <line x1={130} y1={y + 30} x2={170} y2={y + 30} stroke={DCC} strokeWidth={3} />
          <rect x={170} y={y + 10} width={70} height={40} rx={4} fill={STEEL} stroke={INK} />
          <Tx x={205} y={y + 28} t="DC" fs={11} b />
          <Tx x={205} y={y + 42} t="combiner" fs={10} />
          <line x1={240} y1={y + 30} x2={290} y2={y + 30} stroke={DCC} strokeWidth={3} />
          <rect x={290} y={y} width={100} height={60} rx={6} fill="#f1f5f9" stroke={INK} strokeWidth={1.5} />
          <Tx x={340} y={y + 26} t="Inverter" fs={12} b />
          <Tx x={340} y={y + 44} t="50 kW AC" fs={11} />
          <path d={`M390,${y + 30} L440,${y + 30} L440,${i === 0 ? 140 : 170} L470,${i === 0 ? 140 : 170}`} stroke={ACC} strokeWidth={3} fill="none" />
        </g>
      ))}
      <rect x={470} y={110} width={110} height={90} rx={6} fill={STEEL} stroke={INK} strokeWidth={1.5} />
      <Tx x={525} y={128} t="AC combiner" fs={11} b />
      {[140, 170].map((y) => <rect key={y} x={484} y={y - 8} width={30} height={16} fill="#fff" stroke={INK} />)}
      <rect x={540} y={134} width={8} height={44} fill={COPPER} />
      <line x1={514} y1={140} x2={540} y2={140} stroke={ACC} strokeWidth={2} />
      <line x1={514} y1={170} x2={540} y2={170} stroke={ACC} strokeWidth={2} />
      <line x1={580} y1={155} x2={640} y2={155} stroke={ACC} strokeWidth={3} />
      <rect x={640} y={110} width={120} height={90} rx={6} fill={STEEL} stroke={INK} strokeWidth={1.5} />
      <Tx x={700} y={130} t="LV main board" fs={11} b />
      <circle cx={700} cy={164} r={18} fill="#fff" stroke={INK} />
      <Tx x={700} y={169} t="kWh" fs={10} b />
      <Tx x={700} y={194} t="import / export" fs={9} c={MUTED} />
      <line x1={760} y1={155} x2={830} y2={155} stroke={ACC} strokeWidth={3} />
      <circle cx={850} cy={155} r={20} fill="none" stroke={INK} strokeWidth={2} />
      <circle cx={874} cy={155} r={20} fill="none" stroke={INK} strokeWidth={2} />
      <line x1={894} y1={155} x2={980} y2={155} stroke={INK} strokeWidth={3} markerEnd={`url(#${id}-ar)`} />
      <Tx x={862} y={200} t="utility transformer" fs={10} c={MUTED} />
      <Tx x={940} y={145} t="grid" fs={12} b />
      {/* moving current: DC from the arrays, AC to the board and, when the site uses less than the plant makes, out to the grid */}
      <Flow c="#fff" d="M130,80 L170,80 M240,80 L290,80 M130,230 L170,230 M240,230 L290,230" />
      <Flow c="#fde047" d="M390,80 L440,80 L440,140 L484,140 M390,230 L440,230 L440,170 L484,170 M580,155 L640,155 M760,155 L830,155 M894,155 L970,155" />
      <Tx x={520} y={240} t="400 V three-phase, 50 Hz" fs={12} c={ACC} b />
      <Tx x={205} y={300} t="DC side: up to the inverter's maximum input voltage" fs={11} c={DCC} b />
    </Drawing>
  );
}

export default function PvPlantSheet() {
  const e = PV_PLANT_EXAMPLE;
  const pac = e.inverters * e.invKW;
  const pdcTarget = pac * e.ratio;
  const modules = Math.ceil((pdcTarget * 1000) / e.moduleW);
  const pdc = (modules * e.moduleW) / 1000;
  const iEach = threePhaseAmps(e.invKW * 1000, e.V, e.pf);
  return (
    <Sheet id="pv-plant-sld" title="Solar PV plant single-line diagram: DC/AC ratio and AC current" sub="How a commercial rooftop plant is laid out and checked">
      <Sld />
      <Grid>
        <Card title="DC/AC ratio" tone="blue">
          <Formula>DC/AC = P<sub>DC</sub> (kWp) / P<sub>AC</sub> (kW)</Formula>
          <p>A ratio above 1 keeps the inverter near full output for more hours of the day, at the cost of some clipping at midday. The right ratio comes from an hourly yield simulation; the inverter datasheet also limits the DC power and current it accepts.</p>
        </Card>
        <Card title="Worked example: array size" tone="green">
          <Rows head={['Given', 'Value']} rows={[['AC capacity', `${e.inverters} × ${e.invKW} kW = ${pac} kW`], ['Chosen DC/AC', e.ratio], ['Module', `${e.moduleW} W`]]} />
          <p>P<sub>DC</sub> = {pac} × {e.ratio} = {f(pdcTarget, 0)} kWp → {f(pdcTarget * 1000, 0)} / {e.moduleW} = {f((pdcTarget * 1000) / e.moduleW, 1)}, so <strong>{modules} modules = {f(pdc, 1)} kWp</strong> (ratio {f(pdc / pac, 3)}).</p>
        </Card>
        <Card title="Inverter AC current" tone="amber">
          <Formula>I<sub>AC</sub> = P<sub>AC</sub> / (√3 × V<sub>LL</sub> × pf)</Formula>
          <p>Each {e.invKW} kW inverter at {e.V} V, pf {e.pf}: {e.invKW} 000 / (1.732 × {e.V} × {e.pf}) = <strong>{f(iEach)} A</strong>. Both together: <strong>{f(iEach * e.inverters)} A</strong> at the LV board. Size breakers and cables from the inverter datasheet&apos;s maximum AC output current, which is a little above this.</p>
        </Card>
        <Card title="Key points" tone="slate">
          <Ticks items={[
            'Check the array\'s cold open-circuit voltage against the inverter maximum, and the hot MPP voltage against its MPPT range.',
            'One breaker per inverter in the AC combiner, so one inverter can be isolated while the rest run.',
            'Export to the grid needs the utility\'s approval and a bidirectional meter.',
            'Keep DC cable runs short and protected; the DC side cannot be switched off while the sun shines.',
          ]} />
        </Card>
      </Grid>
    </Sheet>
  );
}
