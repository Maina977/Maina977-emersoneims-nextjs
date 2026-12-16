/**
 * Surge protective device (SPD) Type 1, 2 and 3 drawing sheet (owner 2026-12-16). Original drawing: building section
 * with the three SPD locations and the IEC 60364-4-44 impulse withstand categories; minimum ratings from
 * IEC 60364-5-534, test classes from IEC 61643-11; worked lead-length example from lib/reference/equipmentCalcs.ts.
 */
import { IMPULSE_WITHSTAND_KV, effectiveUpKV } from '@/lib/reference/equipmentCalcs';
import {
  Sheet, Drawing, Callout, Tx, Panel, PeWire, Card, Formula, Rows, Ticks, Grid, f,
  INK, STEEL, STEEL2, STEEL3, COPPER, SPDRED, MUTED,
  Flow,
} from './SheetParts';

export const SPD_EXAMPLE = { up12: 1.5, shortLead: 0.5, longLead: 1.5, up3: 1.0 } as const;

function Building() {
  const id = 'eq-spd';
  const cats: [keyof typeof IMPULSE_WITHSTAND_KV, string, string][] = [
    ['IV', 'meter, origin', 'of supply'], ['III', 'boards, fixed', 'wiring'], ['II', 'appliances,', 'tools'], ['I', 'sensitive', 'electronics'],
  ];
  const kvY = (kv: number) => 440 - kv * 50;
  return (
    <Drawing id={id} w={1000} h={540} anim title="Where Type 1, Type 2 and Type 3 SPDs go"
      caption="Type 1 at the origin of the installation takes the partial lightning current that comes in on the supply lines or through the building's lightning protection; Type 2 in each distribution board limits switching and induced surges; Type 3 next to sensitive equipment limits what is left. The chart shows the impulse voltage each category of equipment must withstand in a 230/400 V installation (IEC 60364-4-44): every SPD's protection level, plus its lead voltage, must stay below the withstand of the equipment it protects. The flashing bolt and moving marks show a strike: its current runs down the down conductor to earth, and the surge that arrives on the supply is diverted to the earthing terminal by the Type 1+2 SPD.">
      {/* building */}
      <line x1={10} y1={470} x2={600} y2={470} stroke={INK} strokeWidth={2} />
      <polygon points="120,150 320,70 520,150" fill={STEEL2} stroke={INK} strokeWidth={1.5} />
      <rect x={120} y={150} width={400} height={320} fill="#f8fafc" stroke={INK} strokeWidth={1.5} />
      <rect x={120} y={306} width={400} height={8} fill={STEEL3} />
      {/* LPS */}
      <line x1={320} y1={70} x2={320} y2={36} stroke={COPPER} strokeWidth={4} />
      <polyline points="320,70 540,150 540,470 540,505" fill="none" stroke={COPPER} strokeWidth={4} />
      <line x1={540} y1={470} x2={540} y2={510} stroke={COPPER} strokeWidth={6} />
      <polygon points="372,4 344,30 358,30 334,58 376,22 360,22 384,4" fill="#facc15" stroke="#a16207" className="eqa-blink" />
      {/* supply */}
      <path d="M10,440 L150,440" stroke={INK} strokeWidth={5} />
      <Tx x={20} y={432} t="incoming supply" fs={11} c={MUTED} a="start" />
      {/* main board */}
      <rect x={150} y={360} width={110} height={90} rx={4} fill={STEEL} stroke={INK} strokeWidth={1.5} />
      <Tx x={205} y={377} t="Main board" fs={11} b />
      <rect x={162} y={386} width={52} height={50} fill={SPDRED} stroke={INK} />
      <Tx x={188} y={408} t="T1+T2" fs={10} b c="#fff" />
      <Tx x={188} y={424} t="SPD" fs={10} b c="#fff" />
      <rect x={222} y={386} width={28} height={50} fill="#fff" stroke={INK} />
      {/* MET and earth */}
      <rect x={150} y={455} width={110} height={10} fill={COPPER} />
      <PeWire d="M260,460 L540,460" w={4} />
      <PeWire d="M188,436 L188,455" w={3} />
      {/* sub-board */}
      <line x1={240} y1={360} x2={240} y2={250} stroke={INK} strokeWidth={4} />
      <rect x={200} y={190} width={90} height={70} rx={4} fill={STEEL} stroke={INK} strokeWidth={1.5} />
      <Tx x={245} y={206} t="Sub-board" fs={11} b />
      <rect x={212} y={214} width={34} height={38} fill={SPDRED} stroke={INK} />
      <Tx x={229} y={238} t="T2" fs={11} b c="#fff" />
      {/* equipment */}
      <line x1={290} y1={230} x2={400} y2={230} stroke={INK} strokeWidth={3} />
      <rect x={400} y={214} width={34} height={34} rx={3} fill="#fff" stroke={INK} />
      <rect x={404} y={250} width={26} height={22} fill={SPDRED} stroke={INK} />
      <Tx x={417} y={266} t="T3" fs={10} b c="#fff" />
      <rect x={448} y={196} width={56} height={80} rx={4} fill="#1f2937" />
      {[0, 1, 2, 3].map((k) => <rect key={k} x={454} y={206 + k * 16} width={44} height={10} fill="#374151" />)}
      <Tx x={476} y={292} t="server" fs={11} c={MUTED} />
      {/* surge paths: strike current down the down conductor; supply surge through the T1+T2 SPD to the earthing terminal */}
      <Flow c="#fde047" w={2} d="M320,36 L320,70 L540,150 L540,505" />
      <Flow c="#fde047" w={2} d="M10,440 L150,440 M188,436 L188,455 M260,460 L540,460 L540,505" />
      <Callout id={id} x={320} y={44} tx={140} ty={40} t="Air terminal" a="end" />
      <Callout id={id} x={540} y={300} tx={556} ty={250} t={'Down\nconductor'} />
      <Callout id={id} x={540} y={505} tx={556} ty={532} t="Earth electrode" />
      <Callout id={id} x={156} y={462} tx={140} ty={505} t={'Main earthing\nterminal'} a="end" />

      {/* category chart */}
      <Panel x={640} y={40} w={350} h={480} t="Impulse withstand, 230/400 V" />
      <line x1={680} y1={440} x2={975} y2={440} stroke={INK} />
      {[1, 2, 3, 4, 5, 6].map((kv) => <g key={kv}><line x1={676} y1={kvY(kv)} x2={680} y2={kvY(kv)} stroke={INK} /><Tx x={672} y={kvY(kv) + 4} t={`${kv}`} fs={10} a="end" c={MUTED} /></g>)}
      <Tx x={660} y={130} t="kV" fs={11} c={MUTED} />
      {cats.map(([c, a, b], i) => {
        const kv = IMPULSE_WITHSTAND_KV[c];
        const x = 696 + i * 70;
        return (
          <g key={c}>
            <rect x={x} y={kvY(kv)} width={48} height={kv * 50} fill={['#1e3a8a', '#2563eb', '#60a5fa', '#bfdbfe'][i]} stroke={INK} />
            <Tx x={x + 24} y={kvY(kv) - 6} t={`${kv} kV`} fs={12} b />
            <Tx x={x + 24} y={458} t={`Cat ${c}`} fs={12} b />
            <Tx x={x + 24} y={474} t={a} fs={10} c={MUTED} />
            <Tx x={x + 24} y={488} t={b} fs={10} c={MUTED} />
          </g>
        );
      })}
      <line x1={680} y1={kvY(1.5)} x2={975} y2={kvY(1.5)} stroke={SPDRED} strokeDasharray="6 4" strokeWidth={1.6} />
      <line x1={790} y1={96} x2={822} y2={96} stroke={SPDRED} strokeDasharray="6 4" strokeWidth={1.6} /><Tx x={828} y={100} t="example SPD Up = 1.5 kV" fs={11} c={SPDRED} a="start" b />
    </Drawing>
  );
}

export default function SpdSheet() {
  const e = SPD_EXAMPLE;
  const ok = effectiveUpKV(e.up12, e.shortLead);
  const bad = effectiveUpKV(e.up12, e.longLead);
  return (
    <Sheet id="spd-types" title="SPD Type 1, Type 2 and Type 3: selection" sub="Protect the installation from lightning and switching surges">
      <Building />
      <Grid>
        <Card title="The three types (IEC 61643-11, IEC 60364-5-534)" tone="blue">
          <Rows head={['', 'Type 1', 'Type 2', 'Type 3']} rows={[
            ['Where', 'Origin (main board)', 'Distribution boards', 'Next to the equipment'],
            ['Test wave', '10/350 µs, Iimp', '8/20 µs, In', 'Combination wave, Uoc'],
            ['Minimum', 'Iimp ≥ 12.5 kA per pole when not calculated', 'In ≥ 5 kA per pole', 'Per equipment'],
            ['Needed when', 'Lightning protection on the building, or an overhead supply', 'In every installation needing surge protection', 'Sensitive equipment far from the Type 2'],
          ]} />
        </Card>
        <Card title="Lead length decides the result" tone="amber">
          <p>The equipment sees the SPD&apos;s protection level plus the voltage on its connecting leads, about 1 kV per metre at a large surge (rule of thumb):</p>
          <Formula>U<sub>equipment</sub> ≈ U<sub>p</sub> + L<sub>leads</sub> × 1 kV/m</Formula>
          <p>Keep the total lead length (live to SPD plus SPD to earth bar) at or under 0.5 m (IEC 60364-5-534).</p>
        </Card>
        <Card title="Worked example" tone="green">
          <p>Office with a roof lightning protection system, 230/400 V. Main board: Type 1+2 SPD, Iimp 12.5 kA per pole, U<sub>p</sub> = {e.up12} kV. Board equipment and appliances: Category II, {IMPULSE_WITHSTAND_KV.II} kV.</p>
          <Rows head={['Leads', 'Equipment sees', 'Against 2.5 kV']} rows={[
            [`${e.shortLead} m`, `${f(e.up12)} + ${e.shortLead} = ${f(ok)} kV`, 'Protected'],
            [`${e.longLead} m`, `${f(e.up12)} + ${e.longLead} = ${f(bad)} kV`, 'Not protected'],
          ]} />
          <p>The server room adds a Type 3 at the rack with U<sub>p</sub> = {f(e.up3)} kV, below Category I ({IMPULSE_WITHSTAND_KV.I} kV).</p>
        </Card>
        <Card title="Key points" tone="slate">
          <Ticks items={[
            'Type 1 at the origin when the building has lightning protection or an overhead line feed; Type 2 in every board.',
            'Fit the backup fuse or breaker the SPD maker states, so a failed SPD is disconnected safely.',
            'Coordinate Type 1 and Type 2 as the maker states (a minimum cable length between them, or a combined Type 1+2).',
            'Look at the indicator windows after every storm; a red window means the cartridge has failed and protects nothing.',
            'The SPD is only as good as the earth: one bonded earthing system, short and straight conductors.',
          ]} />
        </Card>
      </Grid>
    </Sheet>
  );
}
