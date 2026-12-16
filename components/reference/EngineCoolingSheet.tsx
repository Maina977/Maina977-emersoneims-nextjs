/**
 * Diesel engine cooling, belt drive and turbocharged air path sheet (owner 2026-12-16: spare-parts pages need
 * drawings that teach). Original schematic; worked examples from lib/reference/equipmentCalcs.ts (belt deflection,
 * compressor pressure ratio, boiling point under the pressure cap) and the standard-atmosphere pressure the
 * altitude article uses (lib/blog/workedExamples.ts).
 */
import { beltDeflectionMm, pressureRatio, waterBoilC } from '@/lib/reference/equipmentCalcs';
import { stdPressureKPa } from '@/lib/blog/workedExamples';
import {
  Sheet, Drawing, Callout, Tx, Panel, Card, Formula, Rows, Ticks, Grid, f,
  INK, STEEL, STEEL2, STEEL3, MUTED,
  Flow,
} from './SheetParts';

export const COOLING_EXAMPLE = { spanMm: 400, boostKPa: 150, capKPa: 100, nairobiM: 1795 } as const;
const COOL = '#2563eb', HOTC = '#dc2626', AIR = '#0891b2', EXH = '#ea580c', BELT = '#111827';
const SEA = 101.325;

type C = [number, number, number];
/** Outer tangent between two pulleys, on the side away from (cx, cy). */
function tangent(a: C, b: C, cx: number, cy: number): [number, number, number, number] {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
  const ux = dx / L, uy = dy / L, k = (a[2] - b[2]) / L, h = Math.sqrt(1 - k * k);
  const pick = [1, -1].map((s) => [k * ux - s * h * uy, k * uy + s * h * ux]).sort((p, q) =>
    (q[0] * (a[0] - cx) + q[1] * (a[1] - cy) + q[0] * (b[0] - cx) + q[1] * (b[1] - cy)) -
    (p[0] * (a[0] - cx) + p[1] * (a[1] - cy) + p[0] * (b[0] - cx) + p[1] * (b[1] - cy)))[0];
  return [a[0] + a[2] * pick[0], a[1] + a[2] * pick[1], b[0] + b[2] * pick[0], b[1] + b[2] * pick[1]];
}

function Belt({ ps }: { ps: C[] }) {
  const cx = ps.reduce((s, p) => s + p[0], 0) / ps.length, cy = ps.reduce((s, p) => s + p[1], 0) / ps.length;
  return (
    <g>
      {ps.map((p, i) => {
        const [x1, y1, x2, y2] = tangent(p, ps[(i + 1) % ps.length], cx, cy);
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={BELT} strokeWidth={4} />;
      })}
      {ps.map(([x, y, r]) => <g key={`${x}${y}`}><circle cx={x} cy={y} r={r} fill={STEEL} stroke={BELT} strokeWidth={4} /><circle cx={x} cy={y} r={4} fill={INK} /></g>)}
    </g>
  );
}

function Layout() {
  const id = 'eq-cool';
  const fan: C = [262, 330, 20], wp: C = [400, 372, 16], crank: C = [480, 470, 30], alt: C = [340, 486, 14];
  return (
    <Drawing id={id} w={1000} h={560} anim title="Diesel generator engine: cooling circuit, belt drive and turbocharged air path"
      caption="Coolant (blue cold, red hot) leaves the water pump through the block and head, then the thermostat: shut when cold, so coolant returns through the bypass and the engine warms quickly; open when hot, so it goes through the top hose to the radiator and back through the bottom hose. The expansion tank and pressure cap keep the system full and pressurised. On a generating set the fan usually pushes air out through the radiator. The belt from the crank pulley drives the fan, water pump and alternator. Air goes through the filter to the turbocharger compressor, through the charge-air cooler to the intake manifold; exhaust drives the turbine and leaves through the silencer. The moving marks show which way coolant, air and exhaust flow.">
      {/* expansion tank */}
      <rect x={20} y={104} width={80} height={40} rx={6} fill="#dbeafe" stroke={INK} strokeWidth={1.6} />
      <circle cx={60} cy={98} r={8} fill="#facc15" stroke={INK} />
      <path d="M60,144 L60,206 L120,206" stroke={COOL} strokeWidth={2.4} fill="none" strokeDasharray="6 4" />
      {/* charge-air cooler and radiator */}
      <rect x={120} y={90} width={50} height={100} fill="#cffafe" stroke={INK} strokeWidth={1.8} />
      {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => <line key={k} x1={124} y1={98 + k * 11} x2={166} y2={98 + k * 11} stroke={AIR} />)}
      <rect x={120} y={200} width={50} height={240} fill="#fee2e2" stroke={INK} strokeWidth={1.8} />
      {Array.from({ length: 21 }, (_, k) => <line key={k} x1={124} y1={208 + k * 11} x2={166} y2={208 + k * 11} stroke="#f87171" />)}
      {/* air out through the radiator */}
      {[280, 340, 400].map((y) => <line key={y} x1={112} y1={y} x2={70} y2={y} stroke={MUTED} strokeWidth={3} markerEnd={`url(#${id}-ar)`} />)}
      {/* pusher fan */}
      <ellipse cx={222} cy={330} rx={12} ry={92} fill={STEEL2} stroke={INK} strokeWidth={1.6} />
      <line x1={222} y1={330} x2={262} y2={330} stroke={INK} strokeWidth={4} />
      {/* engine */}
      <rect x={440} y={190} width={290} height={40} fill={STEEL} stroke={INK} strokeWidth={1.8} />
      <rect x={440} y={230} width={290} height={200} fill={STEEL2} stroke={INK} strokeWidth={1.8} />
      <Tx x={600} y={340} t="Engine block" fs={15} b />
      <rect x={470} y={150} width={120} height={22} rx={4} fill="#cffafe" stroke={INK} />
      <rect x={606} y={150} width={114} height={22} rx={4} fill="#fed7aa" stroke={INK} />
      {[490, 530, 570].map((x) => <line key={x} x1={x} y1={172} x2={x} y2={190} stroke={AIR} strokeWidth={5} />)}
      {[626, 666, 706].map((x) => <line key={x} x1={x} y1={172} x2={x} y2={190} stroke={EXH} strokeWidth={5} />)}
      {/* thermostat, hoses, bypass, water pump */}
      <rect x={398} y={196} width={42} height={28} rx={4} fill="#fde68a" stroke={INK} strokeWidth={1.6} />
      <path d="M398,210 L170,210" stroke={HOTC} strokeWidth={6} fill="none" />
      <path d="M170,430 L300,430 L300,372 L384,372" stroke={COOL} strokeWidth={6} fill="none" strokeLinejoin="round" />
      <path d="M412,224 L412,356" stroke={COOL} strokeWidth={2.4} strokeDasharray="6 4" />
      <path d="M416,372 L440,372" stroke={COOL} strokeWidth={6} />
      {/* belt drive */}
      <rect x={316} y={470} width={48} height={36} rx={6} fill={STEEL3} stroke={INK} opacity={0.6} />
      <Belt ps={[fan, wp, crank, alt]} />
      {/* air and exhaust path */}
      <rect x={600} y={62} width={100} height={40} rx={10} fill="#ecfeff" stroke={INK} strokeWidth={1.6} />
      <Tx x={650} y={87} t="Air filter" fs={13} b />
      <path d="M700,82 L720,82 L720,130 L736,130" stroke={AIR} strokeWidth={5} fill="none" />
      <circle cx={760} cy={130} r={24} fill="#cffafe" stroke={INK} strokeWidth={2} />
      <circle cx={820} cy={130} r={24} fill="#fed7aa" stroke={INK} strokeWidth={2} />
      <line x1={784} y1={130} x2={796} y2={130} stroke={INK} strokeWidth={5} />
      <path d="M760,106 L760,40 L150,40 L150,90" stroke={AIR} strokeWidth={5} fill="none" strokeLinejoin="round" />
      <path d="M170,180 L456,180 L456,161 L470,161" stroke={AIR} strokeWidth={5} fill="none" strokeLinejoin="round" />
      <path d="M720,161 L800,161 L806,150" stroke={EXH} strokeWidth={5} fill="none" strokeLinejoin="round" />
      <path d="M820,106 L820,64 L850,64" stroke={EXH} strokeWidth={5} fill="none" />
      <rect x={850} y={46} width={110} height={36} rx={18} fill="#e5e7eb" stroke={INK} strokeWidth={1.6} />
      <line x1={960} y1={64} x2={994} y2={64} stroke={EXH} strokeWidth={3} markerEnd={`url(#${id}-ar)`} />
      {/* moving coolant, air and exhaust */}
      <Flow c="#fff" d="M398,210 L170,210 M170,430 L300,430 L300,372 L384,372 M416,372 L440,372" />
      <Flow c="#fff" d="M700,82 L720,82 L720,130 L736,130 M760,106 L760,40 L150,40 L150,90 M170,180 L456,180 L456,161 L470,161 M112,280 L76,280 M112,340 L76,340 M112,400 L76,400" />
      <Flow c="#fde047" d="M720,161 L800,161 L806,150 M820,106 L820,64 L850,64 M960,64 L990,64" />
      {/* labels */}
      <Callout id={id} x={60} y={92} tx={20} ty={40} t={'Expansion tank\nand pressure cap'} />
      <Callout id={id} x={145} y={140} tx={250} ty={112} t={'Charge-air\ncooler'} />
      <Callout id={id} x={145} y={300} tx={30} ty={470} t="Radiator" />
      <Callout id={id} x={222} y={260} tx={250} ty={250} t={'Pusher\nfan'} />
      <Callout id={id} x={300} y={210} tx={330} ty={240} t={'Top hose\n(hot)'} />
      <Callout id={id} x={220} y={430} tx={120} ty={520} t={'Bottom hose\n(cooled)'} />
      <Callout id={id} x={419} y={202} tx={380} ty={160} t="Thermostat" a="end" />
      <Callout id={id} x={412} y={300} tx={470} ty={270} t="Bypass" />
      <Callout id={id} x={400} y={386} tx={470} ty={400} t="Water pump" />
      <Callout id={id} x={500} y={496} tx={560} ty={520} t="Crank pulley" />
      <Callout id={id} x={326} y={500} tx={250} ty={544} t="Alternator" a="end" />
      <Callout id={id} x={300} y={350} tx={240} ty={470} t="Belt" a="end" />
      <Callout id={id} x={540} y={150} tx={530} ty={124} t="Intake manifold" a="end" />
      <Callout id={id} x={680} y={172} tx={760} ty={230} t="Exhaust manifold" />
      <Callout id={id} x={760} y={154} tx={700} ty={124} t="Compressor" a="end" />
      <Callout id={id} x={840} y={146} tx={870} ty={180} t={'Turbine\n(turbocharger)'} />
      <Callout id={id} x={905} y={82} tx={905} ty={120} t="Silencer" a="middle" />
    </Drawing>
  );
}

function Details() {
  const id = 'eq-belt';
  const e = COOLING_EXAMPLE;
  const a: C = [110, 160, 50], b: C = [400, 160, 32];
  const [x1, y1, x2, y2] = tangent(a, b, 255, 260);
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  const pn = stdPressureKPa(e.nairobiM);
  const bars: [string, number][] = [
    ['Sea level, cap open', waterBoilC(SEA)],
    [`Sea level, ${e.capKPa} kPa cap`, waterBoilC(SEA + e.capKPa)],
    ['Nairobi, cap open', waterBoilC(pn)],
    [`Nairobi, ${e.capKPa} kPa cap`, waterBoilC(pn + e.capKPa)],
  ];
  const bx = 700, s = 6;
  return (
    <Drawing id={id} w={1000} h={300} title="Belt tension check, and the boiling point under the pressure cap"
      caption={`Left: push the belt at the middle of its longest span with the force the belt maker gives; it should move about 1/64 of the span (shown exaggerated). Right: boiling point of plain water. At Nairobi (${f(e.nairobiM, 0)} m) the air pressure is about ${f(pn, 1)} kPa, so an open system boils near ${f(waterBoilC(pn), 0)} °C; the pressure cap adds its rating on top of the local air pressure. A glycol coolant mix boils higher than water.`}>
      <Panel x={14} y={24} w={470} h={260} t="Belt tension check" />
      <circle cx={a[0]} cy={a[1]} r={a[2]} fill={STEEL} stroke={BELT} strokeWidth={4} />
      <circle cx={b[0]} cy={b[1]} r={b[2]} fill={STEEL} stroke={BELT} strokeWidth={4} />
      <polyline points={`${x1},${y1} ${mx},${my + 22} ${x2},${y2}`} fill="none" stroke={BELT} strokeWidth={4} />
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={MUTED} strokeWidth={1.2} strokeDasharray="5 4" />
      {(() => { const [p, q, r, t] = tangent(a, b, 255, 60); return <line x1={p} y1={q} x2={r} y2={t} stroke={BELT} strokeWidth={4} />; })()}
      <line x1={mx} y1={my - 50} x2={mx} y2={my + 16} stroke={HOTC} strokeWidth={3} markerEnd={`url(#${id}-ar)`} />
      <Tx x={mx + 8} y={my - 38} t="test force" fs={12} c={HOTC} a="start" />
      <line x1={mx - 26} y1={my - 2} x2={mx - 26} y2={my + 24} stroke={MUTED} strokeWidth={1.2} markerStart={`url(#${id}-ar)`} markerEnd={`url(#${id}-ar)`} />
      <Tx x={mx - 34} y={my + 16} t="δ" fs={14} b c={MUTED} a="end" />
      <Tx x={mx} y={my + 62} t="δ = span / 64" fs={14} b c={MUTED} />
      <line x1={x1} y1={y1 - 22} x2={x2} y2={y2 - 22} stroke={MUTED} strokeWidth={1.2} markerStart={`url(#${id}-ar)`} markerEnd={`url(#${id}-ar)`} />
      <Tx x={mx} y={my - 58} t="span" fs={13} b c={MUTED} />
      <Tx x={a[0]} y={246} t="Crank pulley" fs={12} />
      <Tx x={b[0]} y={246} t="Alternator or fan" fs={12} />
      <Panel x={514} y={24} w={472} h={260} t="Boiling point, plain water" />
      {bars.map(([t, v], i) => (
        <g key={t}>
          <Tx x={bx - 8} y={78 + i * 48} t={t} fs={12} a="end" />
          <rect x={bx} y={60 + i * 48} width={(v - 80) * s} height={26} rx={4} fill={i < 2 ? '#93c5fd' : '#2563eb'} />
          <Tx x={bx + (v - 80) * s - 6} y={78 + i * 48} t={`${f(v, 1)} °C`} fs={12} b c="#fff" a="end" />
        </g>
      ))}
      <line x1={bx} y1={250} x2={bx + 45 * s} y2={250} stroke={INK} />
      {[80, 90, 100, 110, 120].map((t) => <g key={t}><line x1={bx + (t - 80) * s} y1={250} x2={bx + (t - 80) * s} y2={256} stroke={INK} /><Tx x={bx + (t - 80) * s} y={272} t={`${t}`} fs={11} c={MUTED} /></g>)}
      <Tx x={bx + 45 * s} y={272} t="°C" fs={11} c={MUTED} a="end" />
    </Drawing>
  );
}

export default function EngineCoolingSheet() {
  const e = COOLING_EXAMPLE;
  const pn = stdPressureKPa(e.nairobiM);
  const abs = e.boostKPa + SEA;
  const prSea = pressureRatio(e.boostKPa, SEA);
  const prNbo = abs / pn;
  return (
    <Sheet id="engine-cooling-air" title="Diesel engine: cooling, belt drive and turbocharged air" sub="Radiator, thermostat, pump, belts, hoses, charge-air cooler and turbocharger">
      <Layout />
      <Details />
      <Grid>
        <Card title="Formulas" tone="blue">
          <Formula>belt deflection δ ≈ span / 64   (at the maker&apos;s test force)</Formula>
          <Formula>pressure ratio = (boost gauge + air pressure) / air pressure</Formula>
          <Formula>air pressure p = 101.325 × (1 − 2.25577×10⁻⁵ h)^5.25588 kPa</Formula>
        </Card>
        <Card title="Worked example" tone="green">
          <p><strong>Belt:</strong> span {e.spanMm} mm, so δ = {e.spanMm} / 64 = <strong>{f(beltDeflectionMm(e.spanMm), 1)} mm</strong>.</p>
          <p><strong>Turbo:</strong> {e.boostKPa} kPa boost at sea level is {f(abs, 1)} kPa absolute, a pressure ratio of {f(abs, 1)} / {f(SEA, 1)} = <strong>{f(prSea, 2)}</strong>. At Nairobi the air is {f(pn, 1)} kPa, so the same {f(abs, 1)} kPa in the manifold needs {f(abs, 1)} / {f(pn, 1)} = <strong>{f(prNbo, 2)}</strong>, {f((prNbo / prSea - 1) * 100, 0)} % more work from the compressor. This is why turbocharged sets also have altitude limits on their ratings.</p>
          <p><strong>Cap:</strong> a {e.capKPa} kPa cap at Nairobi holds {f(pn + e.capKPa, 1)} kPa absolute; water then boils at <strong>{f(waterBoilC(pn + e.capKPa), 1)} °C</strong> instead of {f(waterBoilC(pn), 1)} °C.</p>
        </Card>
        <Card title="Checks at every service" tone="amber">
          <Ticks items={[
            'Coolant level cold, in the expansion tank; never open a hot cap.',
            'Coolant mix and inhibitor strength as the manual specifies; plain water corrodes and boils sooner.',
            'Radiator and charge-air cooler fins clean; blow dust out against the normal airflow, never straight into the fins.',
            'Belts: cracks, glazing and tension; replace a matched set together.',
            'Hoses: soft, swollen or cracked hoses and loose clamps; retighten clamps after the first warm run.',
            'Charge-air pipes: oil or dust inside shows a leak or a failing filter or turbo seal.',
          ]} />
        </Card>
        <Card title="Symptom and the parts it points to" tone="red">
          <Rows head={['Symptom', 'Usual parts']} rows={[
            ['Overheats on load', 'Blocked radiator or charge-air cooler, slack belt, thermostat, water pump'],
            ['Slow to warm up, runs cold', 'Thermostat stuck open'],
            ['Losing coolant, no visible leak', 'Pressure cap, head gasket, oil cooler, liner O-rings'],
            ['Squeal on start or load', 'Belt slack or glazed, worn pulley or tensioner'],
            ['Black smoke, low power', 'Air filter, charge-air leak, turbo'],
            ['Whine or blue smoke from the turbo', 'Turbo bearings or seals; check its oil feed and drain'],
          ]} />
        </Card>
      </Grid>
    </Sheet>
  );
}
