/**
 * PV DC combiner box drawing sheet (owner 2026-12-16). Original drawings: pictorial view with the door open,
 * elevations, exploded view, component details and wiring schematic; string-fuse rule (IEC 62548 / IEC 60364-7-712)
 * with a worked example computed in lib/reference/equipmentCalcs.ts; which inverter fault codes start in this box.
 */
import { stringFuseWindow, stringFusesNeeded, coldStringVoc } from '@/lib/reference/equipmentCalcs';
import {
  Sheet, Drawing, Callout, Tx, Dim, Panel, PeWire, Card, Formula, Rows, Ticks, Grid, f,
  INK, STEEL, STEEL2, STEEL3, COPPER, SPDRED, MUTED,
  Flow,
} from './SheetParts';

/** Worked example used on the sheet and in the test. */
export const COMBINER_EXAMPLE = { iscMod: 13.9, maxSeriesFuse: 25, strings: 3, modulesPerString: 14, vocStc: 49.6, beta: -0.0026, tMin: 5 } as const;

function FuseHolder({ x, y, h = 130, pol = '+' }: { x: number; y: number; h?: number; pol?: '+' | '−' }) {
  return (
    <g>
      <rect x={x} y={y} width={24} height={h} rx={3} fill="#fff" stroke={INK} strokeWidth={1.5} />
      <circle cx={x + 12} cy={y + 10} r={5} fill={STEEL3} stroke={INK} />
      <circle cx={x + 12} cy={y + h - 10} r={5} fill={STEEL3} stroke={INK} />
      <text x={x + 12} y={y + 30} fontSize={12} fill={pol === '+' ? '#dc2626' : INK} textAnchor="middle" fontWeight={800}>{pol}</text>
      <rect x={x + 4} y={y + 36} width={16} height={h * 0.38} rx={2} fill="#1f2937" />
      <rect x={x + 7} y={y + 44} width={10} height={8} fill="#ef4444" />
      <text x={x + 12} y={y + h - 22} fontSize={9} fill={INK} textAnchor="middle" fontWeight={700}>25A</text>
    </g>
  );
}
function Spd({ x, y, h = 130 }: { x: number; y: number; h?: number }) {
  return (
    <g>
      <rect x={x} y={y} width={84} height={h} rx={3} fill={SPDRED} stroke={INK} strokeWidth={1.5} />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={x + 3 + i * 27.5} y={y + 22} width={23} height={h * 0.5} rx={2} fill="#ef4444" stroke="#7f1d1d" />
          <rect x={x + 7 + i * 27.5} y={y + 26 + h * 0.5} width={15} height={8} fill="#22c55e" stroke="#14532d" />
        </g>
      ))}
      <text x={x + 42} y={y + 15} fontSize={11} fill="#fff" textAnchor="middle" fontWeight={700}>SPD</text>
      <text x={x + 42} y={y + h - 8} fontSize={9} fill="#fff" textAnchor="middle" fontWeight={700}>PV Type 2</text>
    </g>
  );
}
function Isolator({ x, y, h = 130 }: { x: number; y: number; h?: number }) {
  return (
    <g>
      <rect x={x} y={y} width={60} height={h} rx={3} fill="#fff" stroke={INK} strokeWidth={1.5} />
      <circle cx={x + 15} cy={y + 10} r={5} fill={STEEL3} stroke={INK} />
      <circle cx={x + 45} cy={y + 10} r={5} fill={STEEL3} stroke={INK} />
      <circle cx={x + 15} cy={y + h - 10} r={5} fill={STEEL3} stroke={INK} />
      <circle cx={x + 45} cy={y + h - 10} r={5} fill={STEEL3} stroke={INK} />
      <text x={x + 30} y={y + 30} fontSize={8} fill={INK} textAnchor="middle" fontWeight={700}>DC 1000 V</text>
      <rect x={x + 10} y={y + 40} width={40} height={h * 0.36} rx={3} fill={STEEL} stroke={INK} />
      <rect x={x + 17} y={y + 46} width={26} height={h * 0.16} rx={2} fill="#2563eb" stroke="#1e3a8a" />
      <text x={x + 30} y={y + h - 22} fontSize={9} fill={INK} textAnchor="middle" fontWeight={700}>32 A</text>
    </g>
  );
}
function Connector({ x, y, pos }: { x: number; y: number; pos: boolean }) {
  return (
    <g>
      <polygon points={`${x - 9},${y} ${x + 9},${y} ${x + 7},${y + 12} ${x - 7},${y + 12}`} fill="#1f2937" />
      <rect x={x - 6} y={y + 12} width={12} height={26} rx={2} fill="#111827" />
      {[18, 24, 30].map((d) => <line key={d} x1={x - 6} y1={y + d} x2={x + 6} y2={y + d} stroke="#4b5563" />)}
      <rect x={x - 4} y={y + 38} width={8} height={12} fill="#374151" />
      <circle cx={x} cy={y + 6} r={3} fill={pos ? '#ef4444' : '#e5e7eb'} />
    </g>
  );
}
function Gland({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <polygon points={`${x - 11},${y} ${x + 11},${y} ${x + 9},${y + 14} ${x - 9},${y + 14}`} fill="#1f2937" />
      <rect x={x - 6} y={y + 14} width={12} height={8} fill="#374151" />
    </g>
  );
}

/* Figure 1: pictorial view, door open. */
function Pictorial() {
  const id = 'eq-cb-pic';
  const xs = [362, 387, 412, 437, 462, 487];
  return (
    <Drawing id={id} w={1000} h={560} anim title="PV DC combiner box, door open"
      caption="A three-string-ready, one-output DC combiner box. Each string's positive and negative pass through a gPV fuse, the strings join on internal links, a PV surge protective device clamps surges to earth, and a DC load-break isolator switches the output to the inverter. String cables enter through PV connectors and cable glands underneath; the earth cable bonds the SPD and the metal parts. The moving marks show the current in daylight: up from each string positive, out to the inverter, and back down to the string negatives.">
      {/* top and side faces */}
      <polygon points="330,70 352,54 732,54 710,70" fill="#f1f5f9" stroke={INK} strokeWidth={1.5} />
      <polygon points="710,70 732,54 732,374 710,390" fill={STEEL2} stroke={INK} strokeWidth={1.5} />
      <rect x={330} y={70} width={380} height={320} rx={12} fill={STEEL} stroke={INK} strokeWidth={2} />
      <rect x={346} y={86} width={348} height={288} rx={10} fill="none" stroke="#111827" strokeWidth={7} />
      <rect x={352} y={92} width={336} height={276} fill="#f8fafc" stroke={STEEL3} />
      {/* labels */}
      <rect x={362} y={104} width={80} height={24} rx={3} fill="#fff" stroke={INK} />
      <Tx x={402} y={121} t="3 IN / 1 OUT" fs={11} b />
      <rect x={470} y={102} width={150} height={38} rx={3} fill="#facc15" stroke={INK} />
      <polygon points="482,132 492,110 502,132" fill="none" stroke={INK} strokeWidth={2} />
      <Tx x={497} y={129} t="!" fs={12} b />
      <Tx x={560} y={118} t="WARNING" fs={13} b />
      <Tx x={560} y={133} t="DC live with daylight" fs={9} />
      {/* DIN rail and devices */}
      <rect x={362} y={228} width={316} height={10} fill={STEEL3} />
      {xs.map((x, i) => <FuseHolder key={x} x={x} y={168} pol={i % 2 ? '−' : '+'} />)}
      <Spd x={518} y={168} />
      <Isolator x={612} y={168} />
      {/* internal links and PE bar */}
      <rect x={362} y={318} width={150} height={8} fill={COPPER} />
      <rect x={620} y={330} width={56} height={10} fill={COPPER} />
      {[630, 646, 662].map((x) => <circle key={x} cx={x} cy={335} r={3} fill="#fde68a" />)}
      {/* wiring from devices to glands */}
      {xs.map((x, i) => <line key={x} x1={x + 12} y1={293} x2={[372, 404, 436, 468, 500, 532][i]} y2={390} stroke={i % 2 ? '#111827' : '#dc2626'} strokeWidth={3} />)}
      <line x1={627} y1={293} x2={580} y2={390} stroke="#dc2626" strokeWidth={3} />
      <line x1={657} y1={293} x2={620} y2={390} stroke="#111827" strokeWidth={3} />
      {/* bottom: connectors, glands, earth */}
      {[372, 404, 436, 468, 500, 532].map((x, i) => <Connector key={x} x={x} y={390} pos={i % 2 === 0} />)}
      <Gland x={580} y={390} />
      <Gland x={620} y={390} />
      <Gland x={680} y={390} />
      <path d="M580,412 C580,460 560,470 540,500" stroke="#dc2626" strokeWidth={7} fill="none" />
      <path d="M620,412 C620,460 610,480 600,505" stroke="#111827" strokeWidth={7} fill="none" />
      <PeWire d="M680,412 C690,470 740,470 780,470" />
      <circle cx={792} cy={470} r={10} fill="none" stroke={COPPER} strokeWidth={4} />
      {/* moving current: in on the string positives, out on the output positive, and back on the negatives */}
      <Flow c="#fde047" d="M372,390 L374,293 M436,390 L424,293 M500,390 L474,293 M627,293 L580,390 M580,412 C580,460 560,470 540,500" />
      <Flow c="#fde047" d="M600,505 C610,480 620,460 620,412 M620,390 L657,293 M399,293 L404,390 M449,293 L468,390 M499,293 L532,390" />
      {/* door, open to the left */}
      <polygon points="330,74 170,118 170,420 330,386" fill="#bae6fd" fillOpacity={0.35} stroke={INK} strokeWidth={2} />
      <polygon points="316,92 184,130 184,404 316,370" fill="#e0f2fe" fillOpacity={0.5} stroke={STEEL3} />
      <line x1={210} y1={160} x2={250} y2={340} stroke="#fff" strokeWidth={4} opacity={0.8} />
      <line x1={232} y1={150} x2={262} y2={290} stroke="#fff" strokeWidth={2} opacity={0.8} />
      <rect x={322} y={122} width={14} height={30} rx={3} fill={STEEL3} stroke={INK} />
      <rect x={322} y={318} width={14} height={30} rx={3} fill={STEEL3} stroke={INK} />
      {/* callouts */}
      <Callout id={id} x={215} y={210} tx={150} ty={150} t={'Transparent\ndoor cover'} a="end" />
      <Callout id={id} x={326} y={334} tx={150} ty={300} t="Door hinge" a="end" />
      <Callout id={id} x={404} y={432} tx={150} ty={470} t={'PV connectors\n(string inputs)'} a="end" />
      <Callout id={id} x={430} y={322} tx={150} ty={400} t={'Internal + / − links'} a="end" />
      <Callout id={id} x={374} y={176} tx={300} ty={30} t="DC string fuses (gPV)" a="middle" />
      <Callout id={id} x={560} y={102} tx={560} ty={30} t="Warning label" a="middle" />
      <Callout id={id} x={732} y={120} tx={790} ty={70} t={'Enclosure body\n(IP65, UV-stable)'} />
      <Callout id={id} x={694} y={160} tx={790} ty={140} t="Rubber gasket seal" />
      <Callout id={id} x={594} y={210} tx={790} ty={200} t={'Surge protective\ndevice (SPD)'} />
      <Callout id={id} x={672} y={262} tx={790} ty={262} t={'DC isolator\n(load-break)'} />
      <Callout id={id} x={676} y={335} tx={790} ty={330} t="Earth (PE) bar" />
      <Callout id={id} x={620} y={404} tx={790} ty={400} t={'Cable glands\n(output)'} />
      <Callout id={id} x={782} y={472} tx={830} ty={510} t="Earth (PE) cable" />
    </Drawing>
  );
}

/* Figure 2: elevations, exploded view and component details. */
function Views() {
  const id = 'eq-cb-views';
  return (
    <Drawing id={id} w={1000} h={600} title="Combiner box: elevations, exploded view and component details"
      caption="Front, side and top views show the outline the box needs on the wall or array frame (W x H x D are on the maker's drawing); cables always enter from underneath so water runs off the glands. The exploded view shows the order of assembly: door cover, gasket, front frame, DIN-rail assembly, body. Component details: the fuse holder carries a 10 x 38 mm gPV fuse rated 1000-1500 V DC; the SPD has plug-in cartridges with a green/red window; the isolator must be DC-rated and load-break.">
      <Panel x={20} y={24} w={290} h={250} t="Front elevation" />
      <rect x={60} y={60} width={200} height={170} rx={8} fill={STEEL} stroke={INK} strokeWidth={1.5} />
      <rect x={70} y={70} width={180} height={150} rx={6} fill="none" stroke="#111827" strokeWidth={3} />
      {[80, 98, 116, 134].map((x) => <rect key={x} x={x} y={110} width={14} height={70} fill="#fff" stroke={INK} />)}
      <rect x={156} y={110} width={44} height={70} fill={SPDRED} stroke={INK} />
      <rect x={206} y={110} width={32} height={70} fill="#fff" stroke={INK} />
      <rect x={214} y={130} width={16} height={14} fill="#2563eb" />
      <rect x={120} y={80} width={70} height={16} fill="#facc15" stroke={INK} />
      {[80, 98, 116, 134, 152, 170, 200, 222, 244].map((x) => <rect key={x} x={x - 5} y={230} width={10} height={14} fill="#1f2937" />)}
      <Dim id={id} x1={60} y1={266} x2={260} y2={266} t="W" />
      <Dim id={id} x1={44} y1={60} x2={44} y2={230} t="H" />

      <Panel x={330} y={24} w={170} h={250} t="Side elevation" />
      <rect x={390} y={60} width={60} height={170} rx={6} fill={STEEL2} stroke={INK} strokeWidth={1.5} />
      <rect x={390} y={60} width={10} height={170} fill="#bae6fd" stroke={INK} />
      {[405, 425].map((x) => <rect key={x} x={x} y={230} width={10} height={14} fill="#1f2937" />)}
      <Dim id={id} x1={390} y1={266} x2={450} y2={266} t="D" />

      <Panel x={520} y={24} w={460} h={110} t="Top view" />
      <rect x={570} y={60} width={300} height={50} rx={6} fill={STEEL} stroke={INK} strokeWidth={1.5} />
      <rect x={570} y={102} width={300} height={8} fill="#bae6fd" stroke={INK} />
      <Tx x={720} y={90} t="door side (front)" fs={11} c={MUTED} i />
      <Dim id={id} x1={890} y1={60} x2={890} y2={110} t="D" />

      <Panel x={520} y={160} w={460} h={114} t="Component details" />
      <rect x={560} y={186} width={30} height={70} fill="#fff" stroke={INK} />
      <rect x={566} y={202} width={18} height={30} fill="#1f2937" />
      <Tx x={575} y={270} t="Fuse holder" fs={11} />
      <rect x={660} y={186} width={66} height={70} fill={SPDRED} stroke={INK} />
      {[0, 1, 2].map((i) => <rect key={i} x={664 + i * 21} y={200} width={17} height={32} fill="#ef4444" stroke="#7f1d1d" />)}
      {[0, 1, 2].map((i) => <rect key={i} x={667 + i * 21} y={238} width={11} height={7} fill="#22c55e" />)}
      <Tx x={693} y={270} t="SPD (green = OK)" fs={11} />
      <rect x={800} y={186} width={50} height={70} fill="#fff" stroke={INK} />
      <rect x={812} y={206} width={26} height={18} fill="#2563eb" />
      <Tx x={825} y={270} t="DC isolator" fs={11} />
      <rect x={890} y={206} width={60} height={20} rx={3} fill="#1f2937" />
      <Tx x={920} y={244} t="10 x 38 fuse" fs={11} />

      <Panel x={20} y={310} w={960} h={270} t="Exploded view (assembly)" />
      {[
        { x: 60, t: 'Door cover', fill: '#bae6fd' },
        { x: 240, t: 'Rubber gasket', fill: 'none' },
        { x: 420, t: 'Front frame', fill: STEEL },
        { x: 600, t: 'Component assembly (DIN rail)', fill: '#f8fafc' },
        { x: 790, t: 'Enclosure body', fill: STEEL2 },
      ].map((p, i) => (
        <g key={p.t}>
          <polygon points={`${p.x},${380} ${p.x + 40},${355} ${p.x + 160},${355} ${p.x + 120},${380}`} fill={p.fill === 'none' ? '#fff' : p.fill} stroke={INK} opacity={0.9} />
          <polygon points={`${p.x},${380} ${p.x + 120},${380} ${p.x + 120},${520} ${p.x},${520}`} fill={p.fill === 'none' ? '#fff' : p.fill} stroke={INK} strokeWidth={i === 1 ? 6 : 1.5} fillOpacity={i === 0 ? 0.5 : 1} />
          {i === 1 && <rect x={p.x + 14} y={394} width={92} height={112} fill="#fff" stroke="none" />}
          {i === 2 && <rect x={p.x + 18} y={398} width={84} height={104} fill="#fff" stroke={INK} />}
          {i === 3 && <g><rect x={p.x + 10} y={440} width={100} height={6} fill={STEEL3} />{[0, 1, 2, 3].map((k) => <rect key={k} x={p.x + 12 + k * 12} y={412} width={10} height={60} fill="#fff" stroke={INK} />)}<rect x={p.x + 62} y={412} width={26} height={60} fill={SPDRED} stroke={INK} /><rect x={p.x + 92} y={412} width={16} height={60} fill="#fff" stroke={INK} /></g>}
          {i === 4 && <g>{[0, 1, 2, 3, 4].map((k) => <rect key={k} x={p.x + 10 + k * 22} y={520} width={10} height={12} fill="#1f2937" />)}</g>}
          <Tx x={p.x + 60} y={556} t={p.t} fs={13} b />
          {i < 4 && <line x1={p.x + 128} y1={450} x2={p.x + 172} y2={450} stroke={MUTED} strokeDasharray="5 4" markerEnd={`url(#${id}-ar)`} />}
        </g>
      ))}
    </Drawing>
  );
}

/* Figure 3: wiring schematic. */
function Wiring() {
  const id = 'eq-cb-wire';
  const ys = [60, 140, 220];
  return (
    <Drawing id={id} w={1000} h={330} title="Combiner box wiring schematic"
      caption="Each string's + and − go through their own fuse to the + and − links. The SPD connects from + and − to the earth bar. The 2-pole DC isolator switches the combined output to the inverter's PV input. The earth bar is bonded to the array frame and to the installation earth.">
      {ys.map((y, i) => (
        <g key={y}>
          <rect x={20} y={y - 22} width={110} height={56} rx={4} fill="#1e3a8a" stroke={INK} />
          {[0, 1, 2].map((k) => <line key={k} x1={20 + 27.5 * (k + 1)} y1={y - 22} x2={20 + 27.5 * (k + 1)} y2={y + 34} stroke="#93c5fd" />)}
          <Tx x={75} y={y + 52} t={`String ${i + 1} (14 modules)`} fs={11} />
          <line x1={130} y1={y - 8} x2={300} y2={y - 8} stroke="#dc2626" strokeWidth={2.4} />
          <line x1={130} y1={y + 20} x2={300} y2={y + 20} stroke="#111827" strokeWidth={2.4} />
          <rect x={300} y={y - 15} width={44} height={14} fill="#fff" stroke={INK} />
          <rect x={300} y={y + 13} width={44} height={14} fill="#fff" stroke={INK} />
          <Tx x={322} y={y - 4} t="F+ 25 A" fs={8} />
          <Tx x={322} y={y + 24} t="F− 25 A" fs={8} />
          <line x1={344} y1={y - 8} x2={420} y2={y - 8} stroke="#dc2626" strokeWidth={2.4} />
          <line x1={344} y1={y + 20} x2={460} y2={y + 20} stroke="#111827" strokeWidth={2.4} />
        </g>
      ))}
      <rect x={416} y={40} width={8} height={200} fill={COPPER} />
      <rect x={456} y={60} width={8} height={190} fill={COPPER} />
      <Tx x={420} y={32} t="+ link" fs={11} b />
      <Tx x={460} y={270} t="− link" fs={11} b />
      <line x1={424} y1={100} x2={620} y2={100} stroke="#dc2626" strokeWidth={2.4} />
      <line x1={464} y1={180} x2={620} y2={180} stroke="#111827" strokeWidth={2.4} />
      <rect x={620} y={80} width={70} height={120} rx={4} fill="#fff" stroke={INK} strokeWidth={1.5} />
      <line x1={636} y1={100} x2={668} y2={88} stroke={INK} strokeWidth={2} />
      <line x1={636} y1={180} x2={668} y2={168} stroke={INK} strokeWidth={2} />
      <line x1={652} y1={94} x2={652} y2={174} stroke={INK} strokeDasharray="4 3" />
      <Tx x={655} y={220} t="DC isolator" fs={11} b />
      <line x1={690} y1={100} x2={860} y2={100} stroke="#dc2626" strokeWidth={2.4} markerEnd={`url(#${id}-ar)`} />
      <line x1={690} y1={180} x2={860} y2={180} stroke="#111827" strokeWidth={2.4} markerEnd={`url(#${id}-ar)`} />
      <rect x={862} y={70} width={120} height={140} rx={6} fill="#f1f5f9" stroke={INK} strokeWidth={1.5} />
      <Tx x={922} y={130} t="Inverter" fs={14} b />
      <Tx x={922} y={150} t="PV input" fs={12} />
      <rect x={520} y={250} width={70} height={46} rx={4} fill={SPDRED} stroke={INK} />
      <Tx x={555} y={278} t="SPD" fs={13} b c="#fff" />
      <line x1={540} y1={100} x2={540} y2={250} stroke="#dc2626" strokeWidth={1.6} />
      <line x1={570} y1={180} x2={570} y2={250} stroke="#111827" strokeWidth={1.6} />
      <PeWire d="M590,280 L760,280" w={4} />
      <rect x={760} y={272} width={90} height={14} fill={COPPER} />
      <Tx x={805} y={308} t="Earth bar → array frame & earth electrode" fs={11} />
    </Drawing>
  );
}

export default function CombinerBoxSheet() {
  const e = COMBINER_EXAMPLE;
  const w = stringFuseWindow(e.iscMod, e.maxSeriesFuse);
  const voc = coldStringVoc(e.modulesPerString, e.vocStc, e.beta, e.tMin);
  return (
    <Sheet id="combiner-box" title="PV DC combiner box: parts, wiring and string fuses" sub="Where string, insulation and surge faults start">
      <Pictorial />
      <Views />
      <Wiring />
      <Grid>
        <Card title="String fuse rule (IEC 62548 / IEC 60364-7-712)" tone="blue">
          <p>Fuses are needed when the other strings can push more reverse current into a faulted string than its modules can take:</p>
          <Formula>(N<sub>s</sub> − 1) × I<sub>sc,mod</sub> &gt; I<sub>max series fuse</sub></Formula>
          <p>If they are needed, the fuse rating sits in this window, on both + and − of a floating array:</p>
          <Formula>1.5 × I<sub>sc,mod</sub> &lt; I<sub>n</sub> &lt; 2.4 × I<sub>sc,mod</sub> and I<sub>n</sub> ≤ I<sub>max series fuse</sub></Formula>
          <p className="text-sm text-slate-600">Use gPV fuses (IEC 60269-6) rated for the array&apos;s maximum DC voltage.</p>
        </Card>
        <Card title="Worked example" tone="green">
          <Rows head={['Given', 'Value']} rows={[
            ['Module short-circuit current Isc', `${e.iscMod} A`],
            ['Module maximum series fuse (datasheet)', `${e.maxSeriesFuse} A`],
            ['Strings in parallel', e.strings],
            ['Modules per string, Voc each', `${e.modulesPerString} × ${e.vocStc} V`],
          ]} />
          <p>Reverse current into a faulted string: ({e.strings} − 1) × {e.iscMod} = <strong>{f((e.strings - 1) * e.iscMod)} A</strong> &gt; {e.maxSeriesFuse} A, so fuses are <strong>{stringFusesNeeded(e.strings, e.iscMod, e.maxSeriesFuse) ? 'needed' : 'not needed'}</strong> (with two strings it is {e.iscMod} A, and they are not).</p>
          <p>Window: 1.5 × {e.iscMod} = {f(w.min, 2)} A up to min(2.4 × {e.iscMod} = {f(2.4 * e.iscMod, 2)} A, {e.maxSeriesFuse} A) = {f(w.max, 0)} A. Choose <strong>{w.pick} A gPV</strong>.</p>
          <p>Cold string voltage at {e.tMin} °C with −0.26 %/°C: {e.modulesPerString} × {e.vocStc} × (1 + 0.0026 × {25 - e.tMin}) = <strong>{f(voc)} V</strong>, inside a 1000 V box; check it is also below your inverter's own maximum DC input voltage.</p>
        </Card>
        <Card title="Fault codes that start in this box" tone="red">
          <Rows head={['Inverter shows', 'Look here first']} rows={[
            ['Insulation / ISO / Riso low / ground fault', 'Water in a gland or connector, a cable nicked against the frame, a failed SPD cartridge leaking to earth'],
            ['One string current zero or low', 'Blown string fuse, open fuse holder, a PV connector not latched'],
            ['PV over-voltage', 'Too many modules in series for cold mornings; check the cold Voc as in the example'],
            ['PV reverse polarity', '+ and − swapped at a connector or fuse holder'],
            ['SPD alarm / window red', 'SPD cartridge has done its job after a surge; replace the cartridge'],
          ]} />
        </Card>
        <Card title="Safe checks and key points" tone="slate">
          <Ticks items={[
            'Stop the inverter and open the DC isolator before touching fuses. Never pull a fuse holder under load: DC arcs do not go out on their own.',
            'Remember the cables from the array are still live in daylight even with the isolator open.',
            'Measure each string\'s Voc and polarity at the fuse holders before inserting fuses; strings should agree within a few volts.',
            'Insulation test the strings (IEC 62446-1) with the SPD disconnected, or the test reads the SPD, not the cable.',
            'Keep glands tight and the box out of standing water; most insulation faults are water, not the inverter.',
          ]} />
        </Card>
      </Grid>
    </Sheet>
  );
}
