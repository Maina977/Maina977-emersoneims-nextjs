/**
 * Automatic transfer switch (ATS) panel drawing sheet (owner 2026-12-16). Original drawings: panel interior with
 * labelled parts, wiring schematic with front and side elevations; sizing worked example from
 * lib/reference/equipmentCalcs.ts; IEC 60947-6-1 utilisation categories.
 */
import { gensetAmps, nextRating, ATS_FRAMES_A } from '@/lib/reference/equipmentCalcs';
import {
  Sheet, Drawing, Callout, Tx, Dim, Panel, PeWire, Card, Formula, Rows, Ticks, Grid, f,
  INK, STEEL, STEEL2, STEEL3, COPPER, SPDRED, MUTED, L1, L2, L3, NEU,
} from './SheetParts';
import AtsSequence from './AtsSequence';

export const ATS_EXAMPLE = { kVA: 100, V: 400 } as const;
const PH = [L1, L2, L3, NEU];

function Mccb({ x, y, t }: { x: number; y: number; t: string }) {
  return (
    <g>
      <rect x={x} y={y} width={90} height={120} rx={5} fill="#d1d5db" stroke={INK} strokeWidth={1.5} />
      <rect x={x + 8} y={y + 8} width={74} height={18} rx={2} fill="#fff" stroke={STEEL3} />
      <Tx x={x + 45} y={y + 21} t={t} fs={10} b />
      <rect x={x + 30} y={y + 40} width={30} height={46} rx={3} fill="#9ca3af" stroke={INK} />
      <rect x={x + 36} y={y + 46} width={18} height={22} rx={2} fill="#dc2626" />
      {[0, 1, 2, 3].map((k) => <circle key={k} cx={x + 15 + k * 20} cy={y + 108} r={5} fill={STEEL3} stroke={INK} />)}
    </g>
  );
}

function Pictorial() {
  const id = 'eq-ats-pic';
  return (
    <Drawing id={id} w={1000} h={580} title="ATS changeover panel, door removed"
      caption="Mains and generator each arrive through their own 4-pole MCCB, feed the two sides of a motorised 4-pole automatic transfer switch, and the switch output feeds the outgoing breakers. The controller watches the mains voltage, starts the generator and drives the switch. A surge protective device sits on the load side, and the neutral and earth bars are separate. Conductor colours follow IEC 60445: brown, black and grey phases, blue neutral, green/yellow earth.">
      <polygon points="300,40 322,26 742,26 720,40" fill="#f1f5f9" stroke={INK} strokeWidth={1.5} />
      <polygon points="720,40 742,26 742,496 720,510" fill={STEEL2} stroke={INK} strokeWidth={1.5} />
      <rect x={300} y={40} width={420} height={470} rx={8} fill={STEEL} stroke={INK} strokeWidth={2} />
      <rect x={318} y={58} width={384} height={434} rx={4} fill="#fdba74" stroke={INK} />
      <Mccb x={334} y={74} t="MAINS 160 A" />
      <Mccb x={436} y={74} t="GEN 160 A" />
      {/* SPD */}
      <rect x={540} y={80} width={82} height={92} rx={3} fill={SPDRED} stroke={INK} strokeWidth={1.5} />
      {[0, 1, 2, 3].map((k) => <g key={k}><rect x={543 + k * 19.5} y={98} width={16} height={46} fill="#ef4444" stroke="#7f1d1d" /><rect x={545 + k * 19.5} y={150} width={12} height={7} fill="#22c55e" /></g>)}
      <Tx x={581} y={93} t="SPD T2" fs={10} b c="#fff" />
      {/* controller */}
      <rect x={632} y={78} width={60} height={96} rx={4} fill="#1f2937" stroke={INK} />
      <rect x={640} y={88} width={44} height={26} fill="#4ade80" />
      <Tx x={662} y={105} t="MAINS OK" fs={8} b />
      {[0, 1, 2].map((k) => <circle key={k} cx={646 + k * 16} cy={130} r={5} fill={['#22c55e', '#f59e0b', '#ef4444'][k]} />)}
      <rect x={642} y={146} width={40} height={14} rx={2} fill="#374151" />
      {/* cables MCCBs -> ATS */}
      {[0, 1, 2, 3].map((k) => <path key={`m${k}`} d={`M${349 + k * 20},${194} C${349 + k * 20},${230} ${360 + k * 18},${236} ${360 + k * 18},${272}`} stroke={PH[k]} strokeWidth={5} fill="none" />)}
      {[0, 1, 2, 3].map((k) => <path key={`g${k}`} d={`M${451 + k * 20},${194} C${451 + k * 20},${230} ${500 + k * 18},${236} ${500 + k * 18},${272}`} stroke={PH[k]} strokeWidth={5} fill="none" />)}
      {/* ATS */}
      <rect x={340} y={272} width={290} height={100} rx={5} fill="#e5e7eb" stroke={INK} strokeWidth={1.8} />
      <rect x={348} y={280} width={120} height={20} fill="#fff" stroke={STEEL3} />
      <Tx x={408} y={294} t="I  MAINS" fs={10} b />
      <rect x={488} y={280} width={120} height={20} fill="#fff" stroke={STEEL3} />
      <Tx x={548} y={294} t="II  GENERATOR" fs={10} b />
      <rect x={440} y={308} width={90} height={40} rx={4} fill="#9ca3af" stroke={INK} />
      <Tx x={485} y={333} t="I – 0 – II" fs={12} b />
      <rect x={560} y={310} width={58} height={36} rx={4} fill="#fbbf24" stroke={INK} />
      <Tx x={589} y={332} t="motor" fs={10} />
      {['R', 'S', 'T', 'N'].map((t, k) => <g key={t}><rect x={360 + k * 22} y={352} width={18} height={14} fill="#fff" stroke={INK} /><Tx x={369 + k * 22} y={363} t={t} fs={9} b /></g>)}
      {/* ATS -> outgoing */}
      {[0, 1, 2].map((k) => <path key={`o${k}`} d={`M${369 + k * 22},${366} C${369 + k * 22},${400} ${648 + k * 18},${380} ${648 + k * 18},${402}`} stroke={PH[k]} strokeWidth={5} fill="none" />)}
      <path d="M435,366 C435,420 380,420 380,452" stroke={NEU} strokeWidth={5} fill="none" />
      {/* outgoing breakers */}
      {[0, 1, 2].map((k) => <g key={k}><rect x={640 + k * 18} y={402} width={18} height={62} fill="#fff" stroke={INK} /><rect x={644 + k * 18} y={424} width={10} height={14} fill="#2563eb" /></g>)}
      <Tx x={667} y={480} t="outgoing" fs={10} c={MUTED} />
      {/* N and PE bars */}
      <rect x={340} y={452} width={120} height={14} fill={COPPER} stroke={INK} />
      {[0, 1, 2, 3, 4].map((k) => <circle key={k} cx={356 + k * 22} cy={459} r={4} fill="#fde68a" />)}
      <rect x={340} y={440} width={22} height={12} fill={NEU} /><Tx x={351} y={450} t="N" fs={9} b c="#fff" />
      <rect x={486} y={452} width={120} height={14} fill={COPPER} stroke={INK} />
      {[0, 1, 2, 3, 4].map((k) => <circle key={k} cx={502 + k * 22} cy={459} r={4} fill="#fde68a" />)}
      <PeWire d="M546,466 L546,512" w={5} />
      <PeWire d="M612,172 L640,196 L640,384 L596,452" w={4} />
      {/* glands */}
      {[360, 420, 480, 620, 680].map((x) => <g key={x}><polygon points={`${x - 12},510 ${x + 12},510 ${x + 10},524 ${x - 10},524`} fill="#1f2937" /><rect x={x - 7} y={524} width={14} height={30} fill="#111827" /></g>)}
      <Callout id={id} x={300} y={110} tx={260} ty={60} t={'Enclosure\n(IP54 steel)'} a="end" />
      <Callout id={id} x={340} y={130} tx={260} ty={140} t={'Mains MCCB\n(incoming)'} a="end" />
      <Callout id={id} x={470} y={190} tx={260} ty={220} t={'Generator MCCB\n(incoming)'} a="end" />
      <Callout id={id} x={344} y={320} tx={260} ty={320} t={'Automatic transfer\nswitch, 4-pole'} a="end" />
      <Callout id={id} x={342} y={459} tx={260} ty={430} t={'Neutral bar (N)'} a="end" />
      <Callout id={id} x={360} y={540} tx={260} ty={530} t="Cable glands" a="end" />
      <Callout id={id} x={692} y={110} tx={780} ty={70} t="ATS controller" />
      <Callout id={id} x={622} y={130} tx={780} ty={140} t={'Surge protective\ndevice (Type 2)'} />
      <Callout id={id} x={704} y={240} tx={780} ty={240} t={'Mounting plate'} />
      <Callout id={id} x={698} y={430} tx={780} ty={400} t={'Outgoing\nbreakers'} />
      <Callout id={id} x={606} y={459} tx={780} ty={470} t={'Earth bar (PE)'} />
      <Callout id={id} x={618} y={316} tx={780} ty={320} t={'Motor operator'} />
    </Drawing>
  );
}

function Schematic() {
  const id = 'eq-ats-sch';
  return (
    <Drawing id={id} w={1000} h={340} title="ATS wiring schematic, with front and side elevations"
      caption="Single-line view: two sources, each with its own breaker, meet only inside the transfer switch, which is interlocked so they can never be closed together. The controller senses the mains on all three phases, sends the start signal to the generator and switches over when the generator voltage and frequency are healthy. All four poles switch, including the neutral. The elevations show the outline the panel needs on the wall (H x W x D from the maker's drawing).">
      <rect x={20} y={40} width={110} height={50} rx={6} fill="#dbeafe" stroke={INK} />
      <Tx x={75} y={62} t="Mains" fs={14} b />
      <Tx x={75} y={79} t="R S T N" fs={11} />
      <rect x={20} y={200} width={110} height={50} rx={6} fill="#fef3c7" stroke={INK} />
      <Tx x={75} y={222} t="Generator" fs={14} b />
      <Tx x={75} y={239} t="R S T N" fs={11} />
      <line x1={130} y1={65} x2={220} y2={65} stroke={INK} strokeWidth={2.4} />
      <line x1={130} y1={225} x2={220} y2={225} stroke={INK} strokeWidth={2.4} />
      <rect x={220} y={50} width={60} height={30} fill="#d1d5db" stroke={INK} /><Tx x={250} y={70} t="MCCB" fs={11} b />
      <rect x={220} y={210} width={60} height={30} fill="#d1d5db" stroke={INK} /><Tx x={250} y={230} t="MCCB" fs={11} b />
      <line x1={280} y1={65} x2={360} y2={65} stroke={INK} strokeWidth={2.4} />
      <line x1={280} y1={225} x2={360} y2={225} stroke={INK} strokeWidth={2.4} />
      <line x1={360} y1={65} x2={360} y2={110} stroke={INK} strokeWidth={2.4} />
      <line x1={360} y1={225} x2={360} y2={180} stroke={INK} strokeWidth={2.4} />
      <rect x={330} y={110} width={150} height={70} rx={6} fill="#e5e7eb" stroke={INK} strokeWidth={1.8} />
      <Tx x={405} y={140} t="ATS 4-pole" fs={14} b />
      <Tx x={405} y={160} t="interlocked I – 0 – II" fs={11} />
      <line x1={480} y1={145} x2={560} y2={145} stroke={INK} strokeWidth={2.4} />
      <rect x={560} y={115} width={14} height={60} fill={COPPER} />
      <Tx x={567} y={106} t="load bus" fs={11} />
      {[125, 145, 165].map((y) => <g key={y}><line x1={574} y1={y} x2={640} y2={y} stroke={INK} strokeWidth={2} /><rect x={640} y={y - 7} width={30} height={14} fill="#fff" stroke={INK} /><line x1={670} y1={y} x2={700} y2={y} stroke={INK} strokeWidth={2} markerEnd={`url(#${id}-ar)`} /></g>)}
      <rect x={520} y={220} width={60} height={36} fill={SPDRED} stroke={INK} /><Tx x={550} y={243} t="SPD" fs={12} b c="#fff" />
      <line x1={550} y1={150} x2={550} y2={220} stroke={INK} strokeWidth={1.5} />
      <PeWire d="M550,256 L550,300 L620,300" w={4} />
      <Tx x={660} y={304} t="PE bar" fs={11} />
      <rect x={150} y={120} width={110} height={50} rx={6} fill="#1f2937" />
      <Tx x={205} y={142} t="Controller" fs={12} b c="#fff" />
      <Tx x={205} y={158} t="senses · starts · switches" fs={9} c="#cbd5e1" />
      <polyline points="205,120 205,65" fill="none" stroke={MUTED} strokeDasharray="5 4" /><circle cx={205} cy={65} r={4} fill={MUTED} />
      <Tx x={212} y={100} t="mains sensing" fs={10} c={MUTED} a="start" />
      <polyline points="175,170 175,190 132,190 132,200" fill="none" stroke={MUTED} strokeDasharray="5 4" markerEnd={`url(#${id}-ar)`} />
      <Tx x={182} y={186} t="start signal" fs={10} c={MUTED} a="start" />
      <polyline points="260,145 330,145" fill="none" stroke={MUTED} strokeDasharray="5 4" markerEnd={`url(#${id}-ar)`} />

      <Panel x={730} y={30} w={130} h={290} t="Front" />
      <rect x={755} y={60} width={80} height={200} rx={4} fill={STEEL} stroke={INK} strokeWidth={1.5} />
      <rect x={765} y={72} width={60} height={20} fill="#1f2937" />
      <circle cx={812} cy={160} r={6} fill="#dc2626" stroke={INK} />
      <rect x={773} y={196} width={44} height={16} fill="#facc15" stroke={INK} />
      <Dim id={id} x1={755} y1={284} x2={835} y2={284} t="W" />
      <Dim id={id} x1={748} y1={60} x2={748} y2={260} t="H" />
      <Panel x={880} y={30} w={105} h={290} t="Side" />
      <rect x={915} y={60} width={40} height={200} rx={4} fill={STEEL2} stroke={INK} strokeWidth={1.5} />
      <Dim id={id} x1={915} y1={284} x2={955} y2={284} t="D" />
    </Drawing>
  );
}

export default function AtsPanelSheet() {
  const e = ATS_EXAMPLE;
  const I = gensetAmps(e.kVA, e.V);
  const frame = nextRating(I, ATS_FRAMES_A);
  return (
    <Sheet id="ats-panel" title="Automatic transfer switch panel: parts, wiring and sizing" sub="What is inside a changeover panel and how it is sized">
      <Pictorial />
      <Schematic />
      <AtsSequence />
      <Grid>
        <Card title="Sizing formula" tone="blue">
          <p>The switch must carry the larger of the generator&apos;s full-load current and the site&apos;s maximum demand on mains:</p>
          <Formula>I = S / (√3 × V<sub>LL</sub>)</Formula>
          <p className="text-sm text-slate-600">S in VA, V<sub>LL</sub> line-to-line voltage. Then choose the next standard frame at or above I, in the utilisation category of the load.</p>
        </Card>
        <Card title="Worked example" tone="green">
          <Rows head={['Given', 'Value']} rows={[['Generator', `${e.kVA} kVA`], ['Voltage', `${e.V} V three-phase`]]} />
          <p>I = {e.kVA} 000 / (1.732 × {e.V}) = <strong>{f(I)} A</strong>. Next frame: <strong>{frame} A, 4-pole</strong>, with both incoming MCCBs at {frame} A and cables sized for them.</p>
        </Card>
        <Card title="Utilisation categories (IEC 60947-6-1)" tone="amber">
          <Rows head={['Category', 'Load it switches']} rows={[
            ['AC-31A / B', 'Non-inductive or slightly inductive loads'],
            ['AC-32A / B', 'Mixed resistive and inductive loads, including moderate overloads'],
            ['AC-33A / B', 'Motor loads or mixed loads with motors, resistive loads and up to 30 % incandescent lamps'],
            ['AC-35A / B', 'Electric discharge lamp loads'],
            ['AC-36A / B', 'Incandescent lamp loads'],
          ]} />
          <p className="text-sm text-slate-600">A = frequent operation, B = infrequent. A site with pumps and air conditioning needs AC-33.</p>
        </Card>
        <Card title="Key points" tone="slate">
          <Ticks items={[
            'The two sources must never meet: the switch is mechanically and electrically interlocked.',
            'Switch the neutral (4-pole) when the generator neutral is earthed at the set, so the neutral current has one path and earth-leakage devices do not trip.',
            'Check the phase rotation of both sources is the same before the first changeover, or motors run backwards on generator.',
            'Test monthly on load: mains fail, start, changeover, mains return, return delay, cool-down run.',
            'Isolate both sources before working inside: the generator can start by itself when the mains drops.',
          ]} />
        </Card>
      </Grid>
    </Sheet>
  );
}
