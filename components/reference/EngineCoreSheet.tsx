/**
 * Diesel engine cylinder sheet (owner 2026-12-16: spare-parts pages need drawings that teach). Original section
 * through one cylinder of an overhead-valve diesel, a front view of the timing gears, and the four-stroke cycle;
 * worked example from lib/reference/equipmentCalcs.ts (illustrative engine, labelled on the page).
 */
import { displacementL, meanPistonSpeed, compressionRatio, bmepBar } from '@/lib/reference/equipmentCalcs';
import {
  Sheet, Drawing, Callout, Tx, Card, Formula, Rows, Ticks, Grid, f,
  INK, STEEL, STEEL2, STEEL3, MUTED,
} from './SheetParts';

export const ENGINE_EXAMPLE = { bore: 105, stroke: 127, cyl: 4, clearanceL: 0.0611, kW: 80, rpm: 1500 } as const;
const COOL = '#bfdbfe', OIL = '#d97706', HOT = '#ea580c', AIR = '#2563eb';

function Section() {
  const id = 'eq-eng';
  return (
    <Drawing id={id} w={1000} h={610} title="Diesel engine section through one cylinder, with the timing gears"
      caption="An overhead-valve diesel cut through one cylinder. The camshaft lifts the tappet and pushrod, the rocker arm opens the valve against its spring; the injector sprays fuel into the bowl in the piston crown. The piston rides in a wet liner sealed to the block by O-rings, with coolant around it; the connecting rod joins the gudgeon pin to the crankpin through the big-end bearing, and the crankshaft turns in main bearings with oil from the sump. On the right, the timing gears at the front of the engine: the cam gear has twice the teeth of the crank gear, so the camshaft turns once for every two crank turns.">
      {/* rocker cover and head */}
      <rect x={260} y={22} width={320} height={36} rx={8} fill={STEEL2} stroke={INK} strokeWidth={1.6} />
      <rect x={260} y={58} width={320} height={94} fill={STEEL} stroke={INK} strokeWidth={1.8} />
      {/* ports */}
      <path d="M260,112 L340,112 L366,140 L384,140 L352,90 L260,90 Z" fill="#dbeafe" stroke={INK} />
      <path d="M580,112 L500,112 L474,140 L456,140 L488,90 L580,90 Z" fill="#fed7aa" stroke={INK} />
      {/* valves: stems, springs, heads */}
      {[375, 465].map((x) => (
        <g key={x}>
          <rect x={x - 3} y={66} width={6} height={80} fill={STEEL3} stroke={INK} />
          <path d={`M${x - 18},146 L${x + 18},146 L${x + 6},140 L${x - 6},140 Z`} fill={STEEL3} stroke={INK} />
          {[0, 1, 2, 3, 4].map((k) => <line key={k} x1={x - 10} y1={70 + k * 6} x2={x + 10} y2={73 + k * 6} stroke={INK} strokeWidth={1.6} />)}
        </g>
      ))}
      {/* injector */}
      <rect x={414} y={28} width={12} height={118} fill="#475569" stroke={INK} />
      <path d="M416,146 L424,146 L420,154 Z" fill="#475569" />
      {/* rocker arms and shaft */}
      <line x1={275} y1={62} x2={378} y2={64} stroke={INK} strokeWidth={5} strokeLinecap="round" />
      <circle cx={325} cy={60} r={6} fill="#fff" stroke={INK} strokeWidth={2} />
      <line x1={468} y1={64} x2={555} y2={62} stroke={INK} strokeWidth={5} strokeLinecap="round" />
      <circle cx={512} cy={60} r={6} fill="#fff" stroke={INK} strokeWidth={2} />
      {/* block with coolant jackets */}
      <rect x={260} y={152} width={320} height={250} fill={STEEL2} stroke={INK} strokeWidth={1.8} />
      <rect x={305} y={160} width={40} height={140} fill={COOL} stroke={INK} />
      <rect x={495} y={160} width={40} height={140} fill={COOL} stroke={INK} />
      {/* pushrod passage and pushrod */}
      <rect x={267} y={152} width={16} height={222} fill="#f8fafc" stroke={INK} />
      <line x1={275} y1={66} x2={275} y2={370} stroke={INK} strokeWidth={4} />
      {/* liner */}
      <rect x={345} y={152} width={10} height={200} fill={STEEL3} stroke={INK} />
      <rect x={485} y={152} width={10} height={200} fill={STEEL3} stroke={INK} />
      {[350, 490].map((x) => [292, 304].map((y) => <circle key={`${x}${y}`} cx={x + (x < 400 ? -7 : 7)} cy={y} r={4} fill="#111827" />))}
      {/* cylinder bore above the piston */}
      <rect x={355} y={152} width={130} height={60} fill="#fff" />
      {/* piston */}
      <path d="M356,192 L382,192 Q420,236 458,192 L484,192 L484,276 L356,276 Z" fill="#e5e7eb" stroke={INK} strokeWidth={1.8} />
      {[200, 210, 224].map((y, i) => (
        <g key={y}>
          <rect x={356} y={y} width={12} height={i === 2 ? 6 : 4} fill="#111827" />
          <rect x={472} y={y} width={12} height={i === 2 ? 6 : 4} fill="#111827" />
        </g>
      ))}
      <circle cx={420} cy={248} r={12} fill={STEEL3} stroke={INK} strokeWidth={2} />
      {/* connecting rod */}
      <path d="M412,250 L446,446 L464,442 L428,248 Z" fill={STEEL3} stroke={INK} strokeWidth={1.6} />
      {/* crankcase, crank and bearings */}
      <rect x={260} y={402} width={320} height={100} fill="#f1f5f9" stroke={INK} strokeWidth={1.8} />
      <path d="M420,470 L424.4,527.8 A58,58 0 0,1 367.7,444.9 Z" fill={STEEL3} stroke={INK} strokeWidth={1.6} />
      <line x1={420} y1={470} x2={455} y2={446} stroke={STEEL3} strokeWidth={30} strokeLinecap="round" />
      <circle cx={455} cy={446} r={20} fill="none" stroke={OIL} strokeWidth={5} />
      <circle cx={455} cy={446} r={14} fill="#94a3b8" stroke={INK} />
      <circle cx={420} cy={470} r={26} fill="none" stroke={OIL} strokeWidth={6} />
      <circle cx={420} cy={470} r={19} fill="#cbd5e1" stroke={INK} strokeWidth={1.6} />
      {/* camshaft and tappet */}
      <rect x={267} y={370} width={16} height={14} fill="#475569" stroke={INK} />
      <path d="M261,400 A14,14 0 1 0 289,400 L281,388 Q275,383 269,388 Z" fill="#cbd5e1" stroke={INK} strokeWidth={1.6} />
      {/* sump with oil */}
      <path d="M260,502 L282,582 L558,582 L580,502" fill="#fff" stroke={INK} strokeWidth={1.8} />
      <path d="M270,544 L561,544 L558,580 L283,580 Z" fill={OIL} opacity={0.35} />
      {/* air in, exhaust out */}
      <line x1={292} y1={101} x2={336} y2={101} stroke={AIR} strokeWidth={3} markerEnd={`url(#${id}-ar)`} />
      <line x1={510} y1={101} x2={556} y2={101} stroke={HOT} strokeWidth={3} markerEnd={`url(#${id}-ar)`} />
      {/* left labels */}
      <Callout id={id} x={300} y={63} tx={232} ty={30} t="Rocker arm" a="end" />
      <Callout id={id} x={366} y={82} tx={232} ty={72} t={'Valve\nspring'} a="end" />
      <Callout id={id} x={366} y={146} tx={232} ty={142} t={'Intake\nvalve'} a="end" />
      <Callout id={id} x={325} y={200} tx={232} ty={196} t={'Coolant\njacket'} a="end" />
      <Callout id={id} x={275} y={290} tx={232} ty={280} t="Pushrod" a="end" />
      <Callout id={id} x={267} y={377} tx={232} ty={352} t="Tappet" a="end" />
      <Callout id={id} x={262} y={402} tx={232} ty={410} t="Camshaft" a="end" />
      <Callout id={id} x={262} y={470} tx={232} ty={470} t={'Cylinder\nblock'} a="end" />
      <Callout id={id} x={300} y={560} tx={232} ty={560} t={'Sump\n(oil)'} a="end" />
      {/* right labels */}
      <Callout id={id} x={426} y={40} tx={612} ty={34} t="Injector" />
      <Callout id={id} x={474} y={146} tx={612} ty={128} t={'Exhaust\nvalve'} />
      <Callout id={id} x={490} y={175} tx={612} ty={178} t="Wet liner" />
      <Callout id={id} x={484} y={212} tx={612} ty={214} t="Piston rings" />
      <Callout id={id} x={432} y={248} tx={612} ty={250} t="Gudgeon pin" />
      <Callout id={id} x={497} y={298} tx={612} ty={292} t={'Liner\nO-rings'} />
      <Callout id={id} x={437} y={350} tx={612} ty={348} t={'Connecting\nrod'} />
      <Callout id={id} x={474} y={446} tx={612} ty={420} t={'Big-end\nbearing'} />
      <Callout id={id} x={446} y={474} tx={612} ty={478} t={'Main bearing\nand crankshaft'} />
      <Callout id={id} x={392} y={500} tx={612} ty={540} t="Counterweight" />
      {/* timing gears inset */}
      <rect x={760} y={60} width={226} height={520} rx={10} fill="#f8fafc" stroke={STEEL3} />
      <Tx x={873} y={86} t="Front view: timing gears" fs={13} b />
      {[[833, 236.6, 64], [880, 380, 32], [880, 318, 30], [935.4, 286, 34]].map(([x, y, r]) => (
        <g key={`${x}`}>
          <circle cx={x} cy={y} r={r} fill={STEEL} stroke={INK} strokeWidth={2} strokeDasharray="3 2" />
          <circle cx={x} cy={y} r={5} fill={INK} />
        </g>
      ))}
      {[[880, 353], [880, 343], [867.5, 296.3], [862.5, 287.7]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r={3.5} fill="#dc2626" />)}
      <Tx x={833} y={160} t="Cam gear (twice the teeth)" fs={12} b />
      <Tx x={880} y={432} t="Crank gear" fs={12} b />
      <Tx x={935} y={244} t="Fuel pump" fs={11} />
      <Tx x={914} y={346} t="Idler" fs={11} a="start" />
      <Tx x={873} y={462} t="Red dots: timing marks lined up" fs={11} c="#dc2626" />
      {['The crank gear drives the idler;', 'the idler drives the cam gear', 'and the fuel injection pump gear.', 'Remove a gear only with the marks', 'lined up, or the valve and', 'injection timing will be wrong.'].map((t, i) => <Tx key={t} x={873} y={496 + i * 16} t={t} fs={11} c={MUTED} />)}
    </Drawing>
  );
}

function Cycle() {
  const id = 'eq-4st';
  const strokes: { n: string; deg: string; piston: number; dir: 'down' | 'up'; inOpen: boolean; exOpen: boolean; gas: string; note: string }[] = [
    { n: '1 Intake', deg: '0–180°', piston: 150, dir: 'down', inOpen: true, exOpen: false, gas: '#dbeafe', note: 'air drawn in' },
    { n: '2 Compression', deg: '180–360°', piston: 80, dir: 'up', inOpen: false, exOpen: false, gas: '#bfdbfe', note: 'air heats to ignite fuel' },
    { n: '3 Power', deg: '360–540°', piston: 150, dir: 'down', inOpen: false, exOpen: false, gas: '#fdba74', note: 'fuel injected, burns' },
    { n: '4 Exhaust', deg: '540–720°', piston: 80, dir: 'up', inOpen: false, exOpen: true, gas: '#e5e7eb', note: 'gas pushed out' },
  ];
  return (
    <Drawing id={id} w={1000} h={300} anim title="The four-stroke diesel cycle"
      caption="One cycle takes two turns of the crankshaft (720°). Only the power stroke does work; the flywheel carries the engine through the other three. Diesel engines draw in air only and ignite the fuel by the heat of compression, which is why low compression (worn rings, liners or valves) shows first as hard starting and white smoke when cold. The highlight steps through the four strokes in order, two seconds each.">
      {strokes.map((s, i) => {
        const x = 40 + i * 245;
        return (
          <g key={s.n}>
            <rect x={x - 14} y={24} width={224} height={266} rx={10} fill="#fef3c7" stroke="#f59e0b" strokeWidth={3} className={`eqa-q${i + 1}`} />
            <rect x={x} y={40} width={150} height={20} fill={STEEL2} stroke={INK} />
            <rect x={x} y={60} width={10} height={140} fill={STEEL3} stroke={INK} />
            <rect x={x + 140} y={60} width={10} height={140} fill={STEEL3} stroke={INK} />
            <rect x={x + 10} y={60} width={130} height={s.piston - 60} fill={s.gas} />
            <rect x={x + 10} y={s.piston} width={130} height={40} fill="#e5e7eb" stroke={INK} strokeWidth={1.6} />
            <line x1={x + 75} y1={s.piston + 40} x2={x + 75} y2={240} stroke={STEEL3} strokeWidth={8} />
            {[[x + 40, s.inOpen, AIR], [x + 110, s.exOpen, HOT]].map(([vx, open, c]) => (
              <g key={String(vx)}>
                <line x1={vx as number} y1={30} x2={vx as number} y2={open ? 70 : 60} stroke={c as string} strokeWidth={3} />
                <rect x={(vx as number) - 12} y={open ? 70 : 57} width={24} height={4} fill={c as string} />
              </g>
            ))}
            {s.n === '3 Power' && <path d={`M${x + 75},62 L${x + 60},90 M${x + 75},62 L${x + 90},90 M${x + 75},62 L${x + 75},94`} stroke={HOT} strokeWidth={2} />}
            <line x1={x + 185} y1={s.dir === 'down' ? 90 : 170} x2={x + 185} y2={s.dir === 'down' ? 170 : 90} stroke={INK} strokeWidth={2.4} markerEnd={`url(#${id}-ar)`} />
            <Tx x={x + 75} y={262} t={s.n} fs={14} b />
            <Tx x={x + 75} y={280} t={`${s.deg} · ${s.note}`} fs={11} c={MUTED} />
          </g>
        );
      })}
      <Tx x={500} y={20} t="intake valve (blue) · exhaust valve (orange)" fs={12} c={MUTED} />
    </Drawing>
  );
}

export default function EngineCoreSheet() {
  const e = ENGINE_EXAMPLE;
  const V = displacementL(e.bore, e.stroke, e.cyl);
  const Vs = V / e.cyl;
  const cm = meanPistonSpeed(e.stroke, e.rpm);
  const cr = compressionRatio(Vs, e.clearanceL);
  const bmep = bmepBar(e.kW, V, e.rpm);
  return (
    <Sheet id="engine-core" title="Diesel engine: cylinder, piston, crank and timing gears" sub="What each internal part does, and the numbers a rebuild works to">
      <Section />
      <Cycle />
      <Grid>
        <Card title="Formulas" tone="blue">
          <Formula>V = π/4 × bore² × stroke × cylinders</Formula>
          <Formula>mean piston speed = 2 × stroke × rpm / 60</Formula>
          <Formula>compression ratio = (V<sub>swept</sub> + V<sub>clearance</sub>) / V<sub>clearance</sub></Formula>
          <Formula>bmep (bar) = kW × 1200 / (litres × rpm)   (four-stroke)</Formula>
        </Card>
        <Card title="Worked example (illustrative engine)" tone="green">
          <Rows head={['Given', 'Value']} rows={[['Bore × stroke', `${e.bore} × ${e.stroke} mm, ${e.cyl} cylinders`], ['Clearance volume', `${f(e.clearanceL * 1000, 1)} cm³ per cylinder`], ['Output', `${e.kW} kW at ${e.rpm} rpm`]]} />
          <p>Swept volume: π/4 × 10.5² × 12.7 = {f(Vs * 1000, 0)} cm³ per cylinder, <strong>{f(V, 2)} L</strong> in all.</p>
          <p>Mean piston speed: 2 × 0.127 × {e.rpm} / 60 = <strong>{f(cm, 2)} m/s</strong>.</p>
          <p>Compression ratio: ({f(Vs * 1000, 0)} + {f(e.clearanceL * 1000, 1)}) / {f(e.clearanceL * 1000, 1)} = <strong>{f(cr, 1)} : 1</strong>.</p>
          <p>bmep: {e.kW} × 1200 / ({f(V, 2)} × {e.rpm}) = <strong>{f(bmep, 1)} bar</strong>, the average pressure on the piston that would give this power.</p>
        </Card>
        <Card title="What a rebuild measures" tone="amber">
          <Ticks items={[
            'Liner or bore wear: measure at top, middle and bottom of the ring travel, in two directions at right angles, for wear and ovality.',
            'Ring end gap: push each ring square into its bore and measure the gap with feeler gauges.',
            'Crankshaft journals: micrometer readings for size, ovality and taper on every main and crankpin.',
            'Bearing clearance: measure with the bearing caps torqued to the figure in the manual.',
            'Wet-liner protrusion above the block: dial gauge at several points, with new O-rings fitted.',
            'Use the engine’s workshop manual for every limit and torque; they differ between engines.',
          ]} />
        </Card>
        <Card title="Symptom and the parts it points to" tone="red">
          <Rows head={['Symptom', 'Usual parts']} rows={[
            ['Blue smoke, oil use rising', 'Rings, liners, valve stem seals, turbo seals'],
            ['Crankcase blow-by (breather smoking)', 'Rings and liners'],
            ['Hard starting, white smoke when cold', 'Low compression (rings, valves), injectors'],
            ['Deep knock that rises with load', 'Big-end or main bearings: stop the engine'],
            ['Coolant in the oil (milky dipstick)', 'Liner O-rings, head gasket, oil cooler'],
            ['Ticking from the top', 'Valve clearance, rocker or tappet wear'],
          ]} />
        </Card>
      </Grid>
    </Sheet>
  );
}
