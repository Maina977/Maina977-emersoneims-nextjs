import { Arrow, Box, C, Lead, Meter, Probe, T, Terminal, Tick, jackX } from './svgParts';

/**
 * Drawings for the multimeter, clamp meter, insulation tester, two-pole tester
 * and non-contact detector pages. Each function returns the inside of a
 * 480 × 300 SVG; the <title>/<desc> come from lib/measurements data via Fig.
 */

const DMM_DIAL = ['OFF', 'V~', 'V⎓', 'mV', 'Ω', '→|', 'A'];
const DMM_JACKS = (red: 'VΩ' | 'A' | 'mA') => [
  { label: 'A', lead: red === 'A' ? ('red' as const) : undefined },
  { label: 'mA', lead: red === 'mA' ? ('red' as const) : undefined },
  { label: 'COM', lead: 'black' as const },
  { label: 'VΩ', lead: red === 'VΩ' ? ('red' as const) : undefined },
];

export function DmmFaceAcv() {
  const x = 40, w = 150;
  return (
    <g>
      <Meter x={x} y={40} w={w} display="231.4 V~" dial={DMM_DIAL} selected={1} jacks={DMM_JACKS('VΩ')} caption="True-RMS multimeter" />
      <Lead d={`M${jackX(x, w, 4, 2)} 244 C ${jackX(x, w, 4, 2)} 285, 300 285, 330 200`} color="black" />
      <Lead d={`M${jackX(x, w, 4, 3)} 244 C ${jackX(x, w, 4, 3)} 270, 360 270, 400 180`} color="red" />
      <Probe x={330} y={170} color="black" angle={-80} />
      <Probe x={400} y={150} color="red" angle={-80} />
      <T x={260} y={60} s="1  Dial on V~ (AC volts)" fill={C.amber} />
      <T x={260} y={82} s="2  Black lead in COM" />
      <T x={260} y={104} s="3  Red lead in V/Ω" fill={C.red} />
      <T x={260} y={126} s="4  A and mA jacks empty" fill={C.muted} />
      <T x={300} y={150} s="to N" size={11} fill={C.muted} anchor="middle" />
      <T x={420} y={130} s="to L" size={11} fill={C.muted} anchor="middle" />
    </g>
  );
}

export function DmmAlternatorUvwn() {
  return (
    <g>
      <Box x={30} y={40} w={250} h={150} label="Alternator terminal box (set running, covers per maker)" size={10} />
      {['U', 'V', 'W', 'N'].map((t, i) => (
        <Terminal key={t} x={70 + i * 55} y={110} label={t} />
      ))}
      <Probe x={70} y={101} color="red" angle={-100} />
      <Probe x={235} y={101} color="black" angle={-80} />
      <Lead d="M70 70 C 70 20, 360 20, 380 120" color="red" />
      <Lead d="M235 70 C 235 30, 350 40, 360 120" color="black" />
      <Box x={330} y={120} w={120} h={70} />
      <T x={390} y={150} s="400 V class set" anchor="middle" size={10} fill={C.muted} />
      <T x={390} y={175} s="U-N  231 V" anchor="middle" size={14} fill={C.cyan} mono weight={700} />
      <T x={30} y={225} s="Phase-to-neutral: U-N, V-N, W-N" />
      <T x={30} y={247} s="Line-to-line: U-V, V-W, W-U" />
      <T x={30} y={275} s="All three of each pair should agree; compare with the nameplate and the ISO 8528-5 class." size={11} fill={C.muted} />
    </g>
  );
}

export function DmmBatteryDc() {
  return (
    <g>
      <rect x={60} y={120} width={200} height={120} rx={8} fill="#1f2937" stroke={C.line} strokeWidth={2} />
      <T x={160} y={190} s="12 V monobloc" anchor="middle" fill={C.muted} />
      <rect x={85} y={104} width={30} height={16} fill="#6b7280" />
      <rect x={205} y={104} width={30} height={16} fill="#6b7280" />
      <T x={100} y={98} s="+" anchor="middle" size={16} fill={C.red} weight={700} />
      <T x={220} y={98} s="−" anchor="middle" size={16} fill={C.text} weight={700} />
      <Probe x={100} y={104} color="red" angle={-90} />
      <Probe x={220} y={104} color="black" angle={-90} />
      <Lead d="M100 74 C 100 30, 300 30, 340 90" color="red" />
      <Lead d="M220 74 C 220 50, 300 50, 330 90" color="black" />
      <rect x={300} y={90} width={150} height={60} rx={8} fill="#111827" stroke={C.amber} strokeWidth={2} />
      <T x={430} y={130} s="12.73 V⎓" anchor="end" size={20} fill={C.cyan} mono weight={700} />
      <T x={300} y={180} s="Charger off, load off" />
      <T x={300} y={200} s="Rested at least 6 h (Trojan)" />
      <T x={300} y={220} s="Probe the post, not the clamp" />
      <T x={300} y={250} s="12.73 V = 100 % on Trojan's" size={11} fill={C.muted} />
      <T x={300} y={265} s="flooded table; LFP: do not convert" size={11} fill={C.muted} />
    </g>
  );
}

export function DmmCurrentSeries() {
  const x = 300, w = 150;
  return (
    <g>
      <T x={20} y={30} s="Current: break the circuit, meter in series" weight={700} />
      <rect x={30} y={80} width={60} height={30} rx={4} fill={C.panel} stroke={C.line} />
      <T x={60} y={100} s="Supply" anchor="middle" size={11} />
      <rect x={200} y={170} width={60} height={30} rx={4} fill={C.panel} stroke={C.line} />
      <T x={230} y={190} s="Load" anchor="middle" size={11} />
      <path d="M90 95 L150 95" stroke={C.text} strokeWidth={2} />
      <path d="M90 105 L120 105 L120 215 L230 215 L230 200" stroke={C.text} strokeWidth={2} fill="none" />
      <path d="M190 95 L230 95 L230 170" stroke={C.text} strokeWidth={2} fill="none" />
      <circle cx={150} cy={95} r={4} fill={C.red} />
      <circle cx={190} cy={95} r={4} fill={C.black} />
      <T x={170} y={80} s="break" anchor="middle" size={10} fill={C.muted} />
      <Meter x={x} y={40} w={w} h={220} display="0.84 A⎓" dial={DMM_DIAL} selected={6} jacks={DMM_JACKS('A')} />
      <Lead d={`M150 95 C 150 270, ${jackX(x, w, 4, 0)} 290, ${jackX(x, w, 4, 0)} 234`} color="red" />
      <Lead d={`M190 95 C 200 250, ${jackX(x, w, 4, 2)} 290, ${jackX(x, w, 4, 2)} 234`} color="black" />
      <Box x={20} y={232} w={250} h={56} stroke={C.red} />
      <T x={30} y={252} s="Red lead in A or mA: the fused jack." size={11} fill={C.red} />
      <T x={30} y={270} s="Never put these leads across a supply:" size={11} fill={C.red} />
      <T x={30} y={284} s="that is a short circuit through the meter." size={11} fill={C.red} />
    </g>
  );
}

const CLAMP = ({ x, y, display, zero, mode }: { x: number; y: number; display: string; zero?: boolean; mode: string }) => (
  <g>
    <path d={`M${x + 20} ${y + 90} C ${x - 10} ${y + 10}, ${x + 110} ${y - 30}, ${x + 110} ${y + 50} L ${x + 92} ${y + 50} C ${x + 92} ${y}, ${x + 18} ${y + 20}, ${x + 40} ${y + 90} Z`} fill="#111827" stroke={C.amber} strokeWidth={2} />
    <rect x={x} y={y + 90} width={90} height={150} rx={12} fill="#111827" stroke={C.amber} strokeWidth={2} />
    <rect x={x + 10} y={y + 102} width={70} height={30} rx={4} fill="#0b2530" />
    <T x={x + 74} y={y + 124} s={display} anchor="end" size={14} fill={C.cyan} mono weight={700} />
    <T x={x + 45} y={y + 160} s={mode} anchor="middle" size={11} fill={C.amber} weight={700} />
    {zero ? (
      <g>
        <rect x={x + 22} y={y + 175} width={46} height={18} rx={4} fill={C.panel} stroke={C.cyan} />
        <T x={x + 45} y={y + 188} s="ZERO" anchor="middle" size={10} fill={C.cyan} weight={700} />
      </g>
    ) : null}
  </g>
);

export function ClampFaceDcZero() {
  return (
    <g>
      <CLAMP x={50} y={40} display="0.0 A" zero mode="A ⎓ DC" />
      <T x={200} y={60} s="1  Select DC amps" />
      <T x={200} y={84} s="2  Close the jaw, nothing inside" />
      <T x={200} y={108} s="3  Hold in the measuring position" />
      <T x={200} y={132} s="4  Press ZERO: 0.3 A offset → 0.0 A" fill={C.cyan} />
      <T x={200} y={156} s="5  Clamp one conductor; read" />
      <T x={200} y={196} s="The offset comes from the earth's field" size={11} fill={C.muted} />
      <T x={200} y={212} s="and nearby equipment (Fluke). Zero in place," size={11} fill={C.muted} />
      <T x={200} y={228} s="not on the bench." size={11} fill={C.muted} />
    </g>
  );
}

export function ClampOneConductor() {
  return (
    <g>
      <T x={120} y={28} s="Correct" anchor="middle" fill={C.green} weight={700} />
      <T x={360} y={28} s="Wrong" anchor="middle" fill={C.red} weight={700} />
      <circle cx={120} cy={140} r={70} fill="none" stroke={C.amber} strokeWidth={10} />
      <line x1={120} y1={60} x2={120} y2={76} stroke={C.text} strokeWidth={2} />
      <line x1={120} y1={204} x2={120} y2={220} stroke={C.text} strokeWidth={2} />
      <T x={140} y={72} s="alignment mark" size={10} fill={C.muted} />
      <circle cx={120} cy={140} r={12} fill={C.copper} />
      <T x={120} y={176} s="L only" anchor="middle" size={11} />
      <T x={120} y={250} s="Reads the load current" anchor="middle" size={12} fill={C.green} />
      <circle cx={360} cy={140} r={70} fill="none" stroke={C.amber} strokeWidth={10} />
      <circle cx={360} cy={140} r={30} fill="#374151" stroke={C.muted} />
      <circle cx={346} cy={140} r={10} fill={C.copper} />
      <circle cx={374} cy={140} r={10} fill="#60a5fa" />
      <T x={346} y={144} s="L" anchor="middle" size={10} fill="#000" weight={700} />
      <T x={374} y={144} s="N" anchor="middle" size={10} fill="#000" weight={700} />
      <T x={360} y={250} s="L and N cancel: reads about 0" anchor="middle" size={12} fill={C.red} />
      <T x={240} y={285} s="Keep the conductor centred: position error is in each clamp's specification." anchor="middle" size={11} fill={C.muted} />
    </g>
  );
}

export function ClampLeakage() {
  return (
    <g>
      {['L1', 'L2', 'L3', 'N'].map((c, i) => (
        <g key={c}>
          <line x1={20} y1={70 + i * 22} x2={460} y2={70 + i * 22} stroke={i === 3 ? '#60a5fa' : C.copper} strokeWidth={4} />
          <T x={20} y={64 + i * 22} s={c} size={10} fill={C.muted} />
        </g>
      ))}
      <line x1={20} y1={190} x2={460} y2={190} stroke={C.green} strokeWidth={4} strokeDasharray="10 5" />
      <T x={20} y={184} s="PE" size={10} fill={C.green} />
      <ellipse cx={180} cy={103} rx={28} ry={62} fill="none" stroke={C.amber} strokeWidth={8} />
      <T x={180} y={30} s="Clamp 1: L1+L2+L3+N together" anchor="middle" size={11} fill={C.amber} />
      <T x={180} y={240} s="Residual current: whatever leaves" anchor="middle" size={11} />
      <T x={180} y={256} s="by another path (to earth or elsewhere)" anchor="middle" size={11} />
      <ellipse cx={360} cy={190} rx={22} ry={22} fill="none" stroke={C.cyan} strokeWidth={8} />
      <T x={360} y={240} s="Clamp 2: PE alone" anchor="middle" size={11} fill={C.cyan} />
      <T x={360} y={256} s="Current in the intended earth path" anchor="middle" size={11} />
      <T x={240} y={288} s="Leakage clamp with mA resolution. BS 7671 531.3.2: ≤ 30 % of IΔn downstream of an RCD." anchor="middle" size={10} fill={C.muted} />
    </g>
  );
}

export function ClampPvString() {
  return (
    <g>
      <Box x={20} y={30} w={300} h={240} label="PV combiner box" />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <line x1={60 + i * 80} y1={60} x2={60 + i * 80} y2={240} stroke={C.red} strokeWidth={5} />
          <rect x={50 + i * 80} y={190} width={20} height={34} rx={3} fill={C.panel} stroke={C.muted} />
          <T x={60 + i * 80} y={258} s={`String ${i + 1} +`} anchor="middle" size={10} fill={C.muted} />
        </g>
      ))}
      <ellipse cx={140} cy={120} rx={26} ry={22} fill="none" stroke={C.amber} strokeWidth={8} />
      <Arrow x1={140} y1={92} x2={140} y2={70} color={C.amber} />
      <T x={175} y={84} s="arrow = current direction" size={10} fill={C.amber} />
      <rect x={340} y={70} width={120} height={60} rx={8} fill="#111827" stroke={C.amber} strokeWidth={2} />
      <T x={448} y={108} s="9.62 A⎓" anchor="end" size={18} fill={C.cyan} mono weight={700} />
      <T x={340} y={160} s="Hall-effect AC/DC clamp," size={11} />
      <T x={340} y={176} s="zeroed in the box first." size={11} />
      <T x={340} y={200} s="Record irradiance in the" size={11} />
      <T x={340} y={216} s="array plane at the same time." size={11} />
      <T x={340} y={244} s="IEC 62446-1: within 10 %" size={11} fill={C.muted} />
      <T x={340} y={260} s="of the expected value." size={11} fill={C.muted} />
    </g>
  );
}

const IR_DIAL = ['OFF', '250V', '500V', '1000V', 'Ω'];

export function IrFace() {
  const x = 40, w = 150;
  return (
    <g>
      <Meter x={x} y={40} w={w} display="1250 MΩ" dial={IR_DIAL} selected={2} jacks={[{ label: '+ LINE', lead: 'red' }, { label: 'G', lead: undefined }, { label: '− EARTH', lead: 'black' }]} button="TEST" caption="Insulation tester" />
      <circle cx={x + w - 22} cy={112} r={6} fill={C.red} />
      <T x={x + w - 34} y={96} s="live!" size={9} fill={C.red} anchor="middle" />
      <T x={230} y={60} s="1  Circuit isolated and proved dead" />
      <T x={230} y={84} s="2  Electronics and SPDs disconnected" />
      <T x={230} y={108} s="3  500 V for 230/400 V circuits" fill={C.amber} />
      <T x={230} y={132} s="4  Open and short lead checks" />
      <T x={230} y={156} s="5  Press TEST; read at 1 minute" />
      <T x={230} y={180} s="6  Keep leads on until discharged" fill={C.cyan} />
      <T x={230} y={220} s="G: guard terminal, used to bypass" size={11} fill={C.muted} />
      <T x={230} y={236} s="surface leakage on dirty terminals." size={11} fill={C.muted} />
    </g>
  );
}

export function IrMotorBox() {
  return (
    <g>
      <Box x={30} y={40} w={260} h={160} label="Motor terminal box, supply cables removed" size={10} />
      {['U1', 'V1', 'W1'].map((t, i) => (
        <Terminal key={t} x={80 + i * 80} y={110} label={t} />
      ))}
      <path d="M80 110 L240 110" stroke={C.cyan} strokeWidth={3} />
      <T x={160} y={100} s="link" anchor="middle" size={10} fill={C.cyan} />
      <circle cx={260} cy={175} r={8} fill={C.green} />
      <T x={250} y={168} s="⏚ frame" anchor="end" size={11} fill={C.green} />
      <Lead d="M240 110 C 300 60, 360 60, 380 120" color="red" />
      <Lead d="M260 175 C 320 230, 380 220, 400 170" color="black" />
      <Box x={340} y={110} w={120} h={70} />
      <T x={400} y={140} s="500 V d.c." anchor="middle" size={11} fill={C.amber} />
      <T x={400} y={165} s="38 MΩ" anchor="middle" size={16} fill={C.cyan} mono weight={700} />
      <Arrow x1={160} y1={130} x2={160} y2={170} color={C.amber} />
      <T x={30} y={230} s="Test voltage stresses the insulation between windings and frame." size={11} />
      <T x={30} y={250} s="Record winding temperature; correct to 40 °C (IEEE 43-2013)." size={11} />
      <T x={30} y={270} s="VFD or soft starter disconnected from the motor cables first." size={11} fill={C.red} />
    </g>
  );
}

export function IrAlternatorAvr() {
  return (
    <g>
      <Box x={20} y={30} w={250} h={170} label="Alternator main stator" size={11} />
      {['U', 'V', 'W', 'N'].map((t, i) => (
        <Terminal key={t} x={60 + i * 55} y={100} label={t} />
      ))}
      <path d="M60 100 L225 100" stroke={C.cyan} strokeWidth={3} />
      <T x={140} y={88} s="all linked" anchor="middle" size={10} fill={C.cyan} />
      <circle cx={240} cy={170} r={8} fill={C.green} />
      <T x={230} y={175} s="frame ⏚" anchor="end" size={10} fill={C.green} />
      <Lead d="M225 100 C 300 60, 330 60, 360 70" color="red" />
      <Lead d="M240 170 C 300 200, 330 200, 360 150" color="black" />
      <Box x={330} y={60} w={130} h={100} label="Tester 500 V" size={11} />
      <T x={395} y={120} s="≥ 5 MΩ in service" anchor="middle" size={11} fill={C.cyan} />
      <T x={395} y={138} s="(Stamford HC, Table 8)" anchor="middle" size={9} fill={C.muted} />
      <Box x={40} y={215} w={160} h={70} stroke={C.red} />
      <T x={120} y={240} s="AVR" anchor="middle" weight={700} fill={C.red} />
      <T x={120} y={258} s="sensing + exciter leads" anchor="middle" size={10} />
      <T x={120} y={274} s="DISCONNECTED" anchor="middle" size={11} fill={C.red} weight={700} />
      <Tick x={215} y={240} ok={false} />
      <T x={240} y={230} s="Also: N-E link removed," size={11} />
      <T x={240} y={248} s="voltage transformers off," size={11} />
      <T x={240} y={266} s="RTDs disconnected and earthed;" size={11} />
      <T x={240} y={284} s="earth the winding 5 min after." size={11} />
    </g>
  );
}

export function IrPiCurve() {
  const X = (t: number) => 60 + t * 38;
  const good = (t: number) => 250 - 170 * (1 - Math.exp(-t / 3.2));
  const wet = (t: number) => 250 - 50 * (1 - Math.exp(-t / 0.6));
  const path = (f: (t: number) => number) => Array.from({ length: 51 }, (_, i) => i / 5).map((t, i) => `${i ? 'L' : 'M'}${X(t).toFixed(1)} ${f(t).toFixed(1)}`).join(' ');
  return (
    <g>
      <line x1={60} y1={250} x2={450} y2={250} stroke={C.line} strokeWidth={2} />
      <line x1={60} y1={250} x2={60} y2={40} stroke={C.line} strokeWidth={2} />
      <T x={255} y={285} s="Time with test voltage applied (minutes)" anchor="middle" size={11} fill={C.muted} />
      <T x={20} y={150} s="IR" size={11} fill={C.muted} />
      {[1, 10].map((m) => (
        <g key={m}>
          <line x1={X(m)} y1={40} x2={X(m)} y2={250} stroke={C.line} strokeDasharray="4 4" />
          <T x={X(m)} y={268} s={`${m} min`} anchor="middle" size={11} />
        </g>
      ))}
      <path d={path(good)} stroke={C.green} strokeWidth={3} fill="none" />
      <path d={path(wet)} stroke={C.red} strokeWidth={3} fill="none" />
      <T x={300} y={70} s="Clean, dry: keeps rising, PI ≥ 2" size={12} fill={C.green} />
      <T x={300} y={190} s="Wet or dirty: flat, PI near 1" size={12} fill={C.red} />
      <T x={70} y={30} s="PI = IR(10 min) ÷ IR(1 min). Shape only; no scale implied." size={11} fill={C.muted} />
    </g>
  );
}

export function TpProveTestProve() {
  const panel = (x: number, n: string, label: string, lit: boolean, target: string) => (
    <g>
      <Box x={x} y={40} w={140} h={210} />
      <T x={x + 70} y={66} s={n} anchor="middle" size={20} fill={C.amber} weight={700} />
      <T x={x + 70} y={88} s={label} anchor="middle" size={12} weight={700} />
      <rect x={x + 30} y={110} width={80} height={60} rx={6} fill={C.panel} stroke={C.line} />
      <T x={x + 70} y={145} s={target} anchor="middle" size={11} />
      <circle cx={x + 70} cy={200} r={14} fill={lit ? C.amber : '#1f2937'} stroke={C.muted} />
      <T x={x + 70} y={236} s={lit ? 'indicates' : 'no indication'} anchor="middle" size={11} fill={lit ? C.amber : C.muted} />
    </g>
  );
  return (
    <g>
      {panel(15, '1', 'Prove', true, 'Proving unit')}
      {panel(170, '2', 'Test', false, 'Isolated circuit')}
      {panel(325, '3', 'Prove', true, 'Proving unit')}
      <Arrow x1={157} y1={145} x2={168} y2={145} />
      <Arrow x1={312} y1={145} x2={323} y2={145} />
      <T x={240} y={280} s="Step 3 proves the tester still worked during step 2 (HSE GS38, para 20)." anchor="middle" size={11} fill={C.muted} />
    </g>
  );
}

export function TpTestPairs() {
  const pts: Record<string, [number, number]> = { L1: [80, 80], L2: [190, 80], L3: [300, 80], N: [410, 80], E: [245, 230] };
  const pairs = [['L1', 'L2'], ['L2', 'L3'], ['L3', 'L1'], ['L1', 'N'], ['L2', 'N'], ['L3', 'N'], ['L1', 'E'], ['L2', 'E'], ['L3', 'E'], ['N', 'E']];
  return (
    <g>
      {pairs.map(([a, b], i) => {
        const [x1, y1] = pts[a];
        const [x2, y2] = pts[b];
        const bend = a === 'L3' && b === 'L1' ? 'Q 190 10' : a === 'L1' && b === 'N' ? 'Q 245 -20' : a === 'L2' && b === 'N' ? 'Q 300 30' : '';
        const d = bend ? `M${x1} ${y1} ${bend} ${x2} ${y2}` : `M${x1} ${y1} L${x2} ${y2}`;
        return <path key={i} d={d} stroke={i < 3 ? C.cyan : i < 6 ? C.sky : C.amber} strokeWidth={1.6} fill="none" opacity={0.85} />;
      })}
      {Object.entries(pts).map(([k, [x, y]]) => (
        <Terminal key={k} x={x} y={y} label={k} fill={k === 'E' ? C.green : k === 'N' ? '#60a5fa' : C.copper} r={11} />
      ))}
      <T x={20} y={280} s="10 tests on three-phase + N: 3 L-L, 3 L-N, 3 L-E, 1 N-E. Single phase: L-N, L-E, N-E." size={11} fill={C.muted} />
    </g>
  );
}

export function TpProbeTips() {
  return (
    <g>
      <rect x={80} y={60} width={24} height={150} rx={6} fill={C.red} />
      <rect x={66} y={150} width={52} height={10} rx={3} fill={C.red} />
      <rect x={84} y={40} width={16} height={20} fill="#7f1d1d" />
      <line x1={92} y1={40} x2={92} y2={36} stroke={C.text} strokeWidth={3} />
      <T x={120} y={42} s="≤ 4 mm exposed tip, preferably ≤ 2 mm" size={12} fill={C.green} />
      <T x={120} y={60} s="or spring-loaded shrouded tip" size={12} fill={C.green} />
      <T x={130} y={160} s="← finger guard" size={12} />
      <Tick x={92} y={240} ok />
      <rect x={330} y={80} width={20} height={130} rx={6} fill={C.red} />
      <line x1={340} y1={80} x2={340} y2={30} stroke={C.text} strokeWidth={3} />
      <T x={360} y={50} s="long bare tip" size={12} fill={C.red} />
      <T x={360} y={68} s="no guard" size={12} fill={C.red} />
      <Tick x={340} y={240} ok={false} />
      <T x={240} y={285} s="HSE GS38 (4th ed.). Detectors to IEC 61243-3 need no extra lead fuses." anchor="middle" size={11} fill={C.muted} />
    </g>
  );
}

export function NcvUse() {
  return (
    <g>
      <rect x={20} y={110} width={440} height={80} rx={6} fill="#111827" stroke={C.line} />
      <T x={30} y={104} s="Trunking" size={10} fill={C.muted} />
      <line x1={30} y1={135} x2={450} y2={135} stroke={C.copper} strokeWidth={10} strokeLinecap="round" />
      <line x1={30} y1={170} x2={450} y2={170} stroke="#60a5fa" strokeWidth={10} strokeLinecap="round" />
      <g transform="rotate(-20 200 80)">
        <rect x={160} y={30} width={110} height={26} rx={12} fill="#111827" stroke={C.amber} strokeWidth={2} />
        <circle cx={168} cy={43} r={7} fill={C.red} />
      </g>
      <path d="M150 60 q -6 -8 0 -16 M140 64 q -10 -12 0 -24" stroke={C.red} strokeWidth={2} fill="none" />
      <T x={240} y={230} s="Lights on the upper cable: it is live (or carries coupled voltage)." anchor="middle" size={12} />
      <T x={240} y={252} s="No light on the lower cable is NOT proof that it is dead." anchor="middle" size={12} fill={C.red} weight={700} />
      <T x={240} y={278} s="Prove the detector on a known live source before and after." anchor="middle" size={11} fill={C.muted} />
    </g>
  );
}

export function NcvFalseNegative() {
  const cell = (x: number, y: number, title: string, sub: string, draw: JSX.Element) => (
    <g>
      <Box x={x} y={y} w={215} h={120} />
      <T x={x + 10} y={y + 20} s={title} size={12} weight={700} fill={C.red} />
      <T x={x + 10} y={y + 108} s={sub} size={10} fill={C.muted} />
      {draw}
    </g>
  );
  return (
    <g>
      {cell(15, 20, 'Screened or armoured cable', 'Earthed screen blocks the field', (
        <g>
          <circle cx={120} cy={70} r={24} fill="none" stroke={C.green} strokeWidth={5} strokeDasharray="4 3" />
          <circle cx={120} cy={70} r={10} fill={C.copper} />
        </g>
      ))}
      {cell(250, 20, 'DC circuit', 'PV strings, batteries: no AC field', (
        <g>
          <rect x={320} y={55} width={60} height={30} rx={4} fill="#1f2937" stroke={C.line} />
          <T x={350} y={75} s="+  −" anchor="middle" size={14} />
        </g>
      ))}
      {cell(15, 160, 'Inside earthed metal', 'Conduit or steel enclosure', (
        <g>
          <rect x={80} y={190} width={80} height={44} fill="none" stroke={C.green} strokeWidth={4} />
          <line x1={90} y1={212} x2={150} y2={212} stroke={C.copper} strokeWidth={6} />
        </g>
      ))}
      {cell(250, 160, 'Flat battery', 'Prove before and after use', (
        <g>
          <rect x={330} y={195} width={44} height={22} rx={3} fill="none" stroke={C.muted} strokeWidth={2} />
          <rect x={374} y={201} width={4} height={10} fill={C.muted} />
          <rect x={333} y={198} width={6} height={16} fill={C.red} />
        </g>
      ))}
    </g>
  );
}

export function NcvVsTwoPole() {
  return (
    <g>
      <Box x={150} y={20} w={180} h={40} />
      <T x={240} y={45} s="What do you need to know?" anchor="middle" weight={700} />
      <Arrow x1={200} y1={60} x2={110} y2={100} />
      <Arrow x1={280} y1={60} x2={370} y2={100} />
      <Box x={20} y={100} w={190} h={170} stroke={C.amber} />
      <T x={115} y={124} s="Which cable is live?" anchor="middle" weight={700} fill={C.amber} />
      <T x={30} y={150} s="Non-contact detector may" size={12} />
      <T x={30} y={168} s="help find it." size={12} />
      <T x={30} y={196} s="Indication only." size={12} fill={C.muted} />
      <T x={30} y={214} s="Silence proves nothing." size={12} fill={C.red} />
      <Box x={260} y={100} w={200} h={170} stroke={C.green} />
      <T x={360} y={124} s="Is it dead? (before work)" anchor="middle" weight={700} fill={C.green} />
      <T x={270} y={150} s="Two-pole tester, IEC 61243-3" size={12} />
      <T x={270} y={168} s="1 prove on proving unit" size={12} />
      <T x={270} y={186} s="2 test every pair" size={12} />
      <T x={270} y={204} s="3 prove again" size={12} />
      <T x={270} y={236} s="Never a non-contact detector" size={11} fill={C.red} />
      <T x={270} y={252} s="(HSE GS38, para 13)" size={11} fill={C.muted} />
    </g>
  );
}

export function CatLocations() {
  const blocks: { x: number; label: string; sub: string; cat: string; col: string }[] = [
    { x: 10, label: 'Kenya Power', sub: 'meter, cut-out', cat: 'CAT IV', col: C.red },
    { x: 125, label: 'Main switch', sub: 'or generator breaker', cat: 'CAT IV', col: C.red },
    { x: 240, label: 'Sub-board, ATS', sub: 'sockets, starters', cat: 'CAT III', col: C.amber },
    { x: 355, label: 'Plug-in', sub: 'equipment', cat: 'CAT II', col: C.green },
  ];
  return (
    <g>
      {blocks.map((b, i) => (
        <g key={b.label}>
          <Box x={b.x} y={90} w={105} h={80} stroke={b.col} />
          <T x={b.x + 52} y={118} s={b.label} anchor="middle" size={11} weight={700} />
          <T x={b.x + 52} y={136} s={b.sub} anchor="middle" size={10} fill={C.muted} />
          <T x={b.x + 52} y={160} s={b.cat} anchor="middle" size={13} weight={700} fill={b.col} />
          {i < blocks.length - 1 ? <Arrow x1={b.x + 106} y1={130} x2={b.x + 123} y2={130} /> : null}
        </g>
      ))}
      <T x={240} y={50} s="The category is set by where you measure, not by the voltage." anchor="middle" size={12} />
      <T x={240} y={210} s="Closer to the source: higher prospective fault energy and transients." anchor="middle" size={11} fill={C.muted} />
      <T x={240} y={230} s="Use a meter and leads rated for the highest category you will touch." anchor="middle" size={11} fill={C.muted} />
      <T x={240} y={270} s="IEC 61010-2-030 Annex AA; examples from HSE GS38 and Hioki." anchor="middle" size={10} fill={C.muted} />
    </g>
  );
}
