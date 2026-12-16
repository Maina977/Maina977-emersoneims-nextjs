/**
 * Battery bank and C-rate drawing sheet (owner 2026-12-16). Original drawings: battery cabinet with two 48 V strings,
 * series and parallel diagrams, C-rate bars; sizing and C-rate worked example from lib/reference/equipmentCalcs.ts.
 */
import { batteryBankAh, batteryDischargeAmps, cRate } from '@/lib/reference/equipmentCalcs';
import {
  Sheet, Drawing, Callout, Tx, Panel, Card, Formula, Rows, Ticks, Grid, f,
  INK, STEEL, STEEL2, STEEL3, COPPER, MUTED,
  Flow,
} from './SheetParts';

export const BATTERY_EXAMPLE = { P: 1500, hours: 4, V: 48, eta: 0.9, dod: 0.5, blockV: 12, blockAh: 150 } as const;

function Block({ x, y, w = 95, h = 80, small = false }: { x: number; y: number; w?: number; h?: number; small?: boolean }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={4} fill="#f8fafc" stroke={INK} strokeWidth={1.5} />
      <rect x={x} y={y} width={w} height={h * 0.2} rx={4} fill="#475569" />
      <rect x={x + w * 0.12} y={y - 8} width={w * 0.14} height={9} fill="#111827" />
      <rect x={x + w * 0.74} y={y - 8} width={w * 0.14} height={9} fill="#dc2626" />
      <text x={x + w * 0.19} y={y + h * 0.16} fontSize={small ? 9 : 12} fill="#fff" textAnchor="middle" fontWeight={800}>−</text>
      <text x={x + w * 0.81} y={y + h * 0.16} fontSize={small ? 9 : 12} fill="#fff" textAnchor="middle" fontWeight={800}>+</text>
      <text x={x + w / 2} y={y + h * 0.55} fontSize={small ? 9 : 13} fill={INK} textAnchor="middle" fontWeight={700}>12 V</text>
      <text x={x + w / 2} y={y + h * 0.78} fontSize={small ? 8 : 11} fill={MUTED} textAnchor="middle">150 Ah{small ? '' : ' VRLA'}</text>
    </g>
  );
}

function Drawing1() {
  const id = 'eq-bat';
  const xs = [60, 165, 270, 375];
  const shelves = [100, 270];
  return (
    <Drawing id={id} w={1000} h={540} anim title="48 V battery bank: two strings of four 12 V blocks"
      caption="Each shelf is one string: four 12 V, 150 Ah blocks in series (+ of one block to − of the next) make 48 V, 150 Ah. The two strings are joined in parallel through their own DC breakers, giving 48 V, 300 Ah. Series adds voltage at the same Ah; parallel adds Ah at the same voltage. Strings in parallel should be identical in make, age and cable length so they share current equally. The moving marks show discharge current: out of each string's positive to the inverter and back into its negative.">
      {/* cabinet */}
      <rect x={30} y={40} width={480} height={400} rx={6} fill={STEEL} stroke={INK} strokeWidth={2} />
      <rect x={42} y={52} width={456} height={376} fill="#fff" stroke={STEEL3} />
      {shelves.map((y) => <rect key={y} x={42} y={y + 80} width={456} height={10} fill={STEEL3} stroke={INK} />)}
      {shelves.map((y, s) => (
        <g key={y}>
          {xs.map((x) => <Block key={x} x={x} y={y} />)}
          {xs.slice(0, 3).map((x, i) => <path key={x} d={`M${x + 77},${y - 6} C${x + 90},${y - 26} ${xs[i + 1] + 5},${y - 26} ${xs[i + 1] + 18},${y - 6}`} stroke={COPPER} strokeWidth={5} fill="none" />)}
          <path d={`M${xs[3] + 77},${y - 6} C${xs[3] + 80},${y - 40} 470,${y - 44} 520,${y - 44 + s * 6} L560,${y - 44 + s * 6}`} stroke="#dc2626" strokeWidth={4} fill="none" />
          <path d={`M${xs[0] + 18},${y - 6} C${xs[0] + 10},${y - 54} 470,${y - 56} 520,${y - 56 + s * 6} L560,${y - 56 + s * 6}`} stroke="#111827" strokeWidth={4} fill="none" />
          <Flow c="#fde047" d={`M${xs[3] + 77},${y - 6} C${xs[3] + 80},${y - 40} 470,${y - 44} 520,${y - 44 + s * 6} L560,${y - 44 + s * 6}`} />
          <Flow c="#fde047" reverse d={`M${xs[0] + 18},${y - 6} C${xs[0] + 10},${y - 54} 470,${y - 56} 520,${y - 56 + s * 6} L560,${y - 56 + s * 6}`} />
          <Tx x={270} y={y + 118} t={`String ${s === 0 ? 'A' : 'B'}: 4 × 12 V in series = 48 V, 150 Ah`} fs={13} b />
        </g>
      ))}
      {/* DC breaker box */}
      <rect x={560} y={30} width={90} height={260} rx={6} fill={STEEL2} stroke={INK} strokeWidth={1.5} />
      {[0, 1].map((k) => <g key={k}><rect x={576 + k * 34} y={70} width={26} height={80} fill="#fff" stroke={INK} /><rect x={582 + k * 34} y={96} width={14} height={22} fill="#2563eb" /></g>)}
      <Tx x={605} y={170} t="DC breakers" fs={11} b />
      <Tx x={605} y={185} t="(one per string)" fs={10} c={MUTED} />
      <rect x={576} y={205} width={60} height={10} fill={COPPER} />
      <Tx x={605} y={232} t="+ / − bus" fs={10} c={MUTED} />
      <line x1={650} y1={250} x2={700} y2={250} stroke="#dc2626" strokeWidth={4} />
      <line x1={650} y1={266} x2={700} y2={266} stroke="#111827" strokeWidth={4} />
      <Flow c="#fde047" d="M650,250 L700,250" /><Flow c="#fde047" d="M700,266 L650,266" />
      <Tx x={706} y={262} t="to inverter, 48 V" fs={12} a="start" b />
      <Callout id={id} x={30} y={300} tx={20} ty={480} t="Battery cabinet / rack" a="start" />

      <Panel x={700} y={300} w={290} h={110} t="Series" />
      {[0, 1, 2, 3].map((k) => <Block key={k} x={712 + k * 68} y={334} w={58} h={44} small />)}
      {[0, 1, 2].map((k) => <line key={k} x1={712 + k * 68 + 51} y1={328} x2={712 + (k + 1) * 68 + 8} y2={328} stroke={COPPER} strokeWidth={3} />)}
      <Tx x={845} y={400} t="V adds: 4 × 12 = 48 V, 150 Ah" fs={12} b />
      <Panel x={700} y={430} w={290} h={100} t="Parallel strings" />
      <rect x={716} y={456} width={200} height={22} rx={3} fill="#f8fafc" stroke={INK} /><Tx x={816} y={472} t="String A 48 V 150 Ah" fs={10} />
      <rect x={716} y={490} width={200} height={22} rx={3} fill="#f8fafc" stroke={INK} /><Tx x={816} y={506} t="String B 48 V 150 Ah" fs={10} />
      <line x1={916} y1={467} x2={946} y2={467} stroke="#dc2626" strokeWidth={3} /><line x1={916} y1={501} x2={946} y2={501} stroke="#dc2626" strokeWidth={3} /><line x1={946} y1={467} x2={946} y2={501} stroke="#dc2626" strokeWidth={3} />
      <Tx x={960} y={489} t="300 Ah" fs={12} b a="start" />
    </Drawing>
  );
}

function CRateBars() {
  const id = 'eq-crate';
  const rows = [[1, 1], [0.5, 2], [0.2, 5], [0.1, 10]] as const;
  return (
    <Drawing id={id} w={1000} h={230} title="C-rate and nominal discharge time"
      caption="C-rate is the current as a fraction of capacity: 1C on a 150 Ah battery is 150 A and would empty it in about an hour, 0.1C is 15 A for about ten hours. These are nominal: lead-acid gives noticeably less than its rated Ah at high C-rates (Peukert effect), lithium iron phosphate much less so. Check which hour-rate the datasheet capacity is quoted at (C10, C20).">
      {rows.map(([c, h], i) => (
        <g key={c}>
          <Tx x={110} y={50 + i * 44} t={`${c} C`} fs={15} b a="end" />
          <rect x={130} y={32 + i * 44} width={h * 55} height={26} rx={4} fill={['#dc2626', '#f59e0b', '#16a34a', '#2563eb'][i]} />
          <Tx x={140 + h * 55} y={50 + i * 44} t={`${f(150 * c, 0)} A from 150 Ah → about ${h} h`} fs={13} a="start" />
        </g>
      ))}
    </Drawing>
  );
}

export default function BatteryBankSheet() {
  const e = BATTERY_EXAMPLE;
  const ah = batteryBankAh(e.P, e.hours, e.V, e.eta, e.dod);
  const strings = Math.ceil(ah / e.blockAh);
  const I = batteryDischargeAmps(e.P, e.V, e.eta);
  const c = cRate(I, strings * e.blockAh);
  return (
    <Sheet id="battery-bank" title="Battery bank size and C-rate: calculation and example" sub="Series for voltage, parallel for capacity, C-rate for current">
      <Drawing1 />
      <CRateBars />
      <Grid>
        <Card title="Formulas" tone="blue">
          <Formula>C<sub>bank</sub> (Ah) = P × t / (V<sub>DC</sub> × η × DoD)</Formula>
          <Formula>I<sub>dis</sub> = P / (V<sub>DC</sub> × η)  ·  C-rate = I<sub>dis</sub> / C<sub>bank</sub></Formula>
          <Rows rows={[['P', 'load in W'], ['t', 'backup time in h'], ['V_DC', 'bank voltage'], ['η', 'inverter efficiency'], ['DoD', 'depth of discharge you allow']]} />
        </Card>
        <Card title="Worked example" tone="green">
          <Rows head={['Given', 'Value']} rows={[
            ['Load', `${f(e.P, 0)} W`], ['Backup time', `${e.hours} h`], ['Bank voltage', `${e.V} V`],
            ['Inverter efficiency η', e.eta], ['Depth of discharge (VRLA, for cycle life)', e.dod],
          ]} />
          <p>C = {f(e.P, 0)} × {e.hours} / ({e.V} × {e.eta} × {e.dod}) = <strong>{f(ah)} Ah</strong>.</p>
          <p>With 12 V, {e.blockAh} Ah blocks: {e.V / e.blockV} in series per string, {strings} strings = <strong>{strings * e.blockAh} Ah at {e.V} V</strong> ({(e.V / e.blockV) * strings} blocks).</p>
          <p>Discharge current {f(e.P, 0)} / ({e.V} × {e.eta}) = <strong>{f(I)} A</strong>, C-rate {f(I)} / {strings * e.blockAh} = <strong>{f(c, 3)} C</strong> (about C/{f(1 / c, 0)}), gentle for VRLA.</p>
        </Card>
        <Card title="Selection checks" tone="amber">
          <Ticks items={[
            'The battery\'s maximum continuous discharge current (datasheet) must exceed the calculated current, with margin for motor starting surges.',
            'The inverter\'s DC input current limit and the battery cable and fuse must carry the same current.',
            'Use the DoD the maker gives for the cycle life you want: lead-acid is usually limited far more than lithium iron phosphate.',
            'Capacity falls in the cold and ages over time: lead-acid in Kenya\'s heat also loses life fast above 25 °C.',
          ]} />
        </Card>
        <Card title="Key points" tone="slate">
          <Ticks items={[
            'Series adds voltage, parallel adds ampere-hours.',
            'Never mix old and new blocks, or different makes, in one string.',
            'Each parallel string gets its own fuse or breaker, and equal cable lengths to the common bus.',
            'Higher C-rate means more current and shorter backup; pick a battery rated for the current, not only the energy.',
          ]} />
        </Card>
      </Grid>
    </Sheet>
  );
}
