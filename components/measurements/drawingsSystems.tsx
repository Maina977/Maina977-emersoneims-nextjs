import { Arrow, Box, C, Lead, Meter, Probe, T, Terminal, Tick } from './svgParts';
import { TROJAN_FLOODED_TABLE } from '@/lib/measurements/instruments/battery-tester';
import { EMISSIVITY } from '@/lib/measurements/instruments/thermal-imaging';
import { potentialProbeDistance } from '@/lib/measurements/calc';

/**
 * Drawings for the earth tester, PV tester, battery tester, power analyser,
 * frequency/tachometer and thermal pages. 480 × 300 each.
 */

export function EarthFopLayout() {
  const E = 60, Cx = 440;
  const P = E + potentialProbeDistance(Cx - E);
  return (
    <g>
      <rect x={20} y={40} width={70} height={60} fill={C.panel} stroke={C.line} />
      <T x={55} y={34} s="Building" anchor="middle" size={10} fill={C.muted} />
      <line x1={0} y1={200} x2={480} y2={200} stroke="#713f12" strokeWidth={2} />
      <T x={470} y={218} s="ground" anchor="end" size={10} fill={C.muted} />
      <line x1={E} y1={200} x2={E} y2={270} stroke={C.copper} strokeWidth={6} />
      <T x={E} y={290} s="E electrode" anchor="middle" size={11} />
      <rect x={E - 8} y={150} width={16} height={14} fill="none" stroke={C.red} strokeWidth={2} />
      <T x={E + 14} y={160} s="test link OPEN" size={10} fill={C.red} />
      <line x1={P} y1={190} x2={P} y2={240} stroke={C.sky} strokeWidth={5} />
      <T x={P} y={260} s="P spike" anchor="middle" size={11} fill={C.sky} />
      <line x1={Cx} y1={190} x2={Cx} y2={240} stroke={C.amber} strokeWidth={5} />
      <T x={Cx} y={260} s="C spike" anchor="middle" size={11} fill={C.amber} />
      <Box x={100} y={110} w={90} h={50} />
      <T x={145} y={132} s="Earth tester" anchor="middle" size={10} fill={C.muted} />
      <T x={145} y={150} s="E   P   C" anchor="middle" size={11} weight={700} />
      <Lead d={`M120 160 L${E} 175`} color={C.copper} />
      <Lead d={`M145 160 Q ${(145 + P) / 2} 182 ${P} 190`} color={C.sky} />
      <Lead d={`M170 160 Q ${(170 + Cx) / 2} 170 ${Cx} 190`} color={C.amber} />
      <line x1={E} y1={110} x2={Cx} y2={110} stroke={C.muted} strokeDasharray="4 4" />
      <T x={Cx - 4} y={104} s="D" anchor="end" size={12} weight={700} />
      <line x1={E} y1={126} x2={P} y2={126} stroke={C.sky} strokeDasharray="2 3" />
      <T x={(E + P) / 2 + 60} y={122} s="0.618 D" anchor="middle" size={11} fill={C.sky} />
      <T x={240} y={24} s="Straight line, uniform soil assumed (IEEE 81 Annex C via Metrel)" anchor="middle" size={11} fill={C.muted} />
    </g>
  );
}

export function EarthFopCurve() {
  const X = (p: number) => 60 + p * 3.8;
  // SVG y grows downwards: y = 230 − R (arbitrary units, shape only).
  const good = (p: number) => 230 - (100 * (1 - Math.exp(-p / 10)) + 80 * Math.exp((p - 100) / 6));
  const close = (p: number) => 230 - (1.2 * p + 60 * Math.exp((p - 100) / 14));
  const path = (f: (p: number) => number) => Array.from({ length: 49 }, (_, i) => 2 + i * 2).map((p, i) => `${i ? 'L' : 'M'}${X(p).toFixed(1)} ${f(p).toFixed(1)}`).join(' ');
  return (
    <g>
      <line x1={60} y1={240} x2={440} y2={240} stroke={C.line} strokeWidth={2} />
      <line x1={60} y1={240} x2={60} y2={30} stroke={C.line} strokeWidth={2} />
      <T x={250} y={280} s="Potential spike position, % of distance to the current spike" anchor="middle" size={11} fill={C.muted} />
      <T x={30} y={140} s="R" size={12} fill={C.muted} />
      <line x1={X(61.8)} y1={30} x2={X(61.8)} y2={240} stroke={C.sky} strokeDasharray="4 4" />
      <T x={X(61.8)} y={258} s="62 %" anchor="middle" size={11} fill={C.sky} />
      {[0, 50, 100].map((p) => (
        <T key={p} x={X(p)} y={258} s={`${p}`} anchor="middle" size={10} fill={C.muted} />
      ))}
      <path d={path(good)} stroke={C.green} strokeWidth={3} fill="none" />
      <path d={path(close)} stroke={C.red} strokeWidth={3} fill="none" />
      <T x={250} y={60} s="Good spacing: flat plateau around 62 %" size={11} fill={C.green} />
      <T x={250} y={78} s="Too close: no plateau, move C further" size={11} fill={C.red} />
      <T x={70} y={225} s="Shape only; no scale implied." size={10} fill={C.muted} />
    </g>
  );
}

export function EarthClampLimits() {
  return (
    <g>
      <T x={120} y={26} s="Multi-earthed: valid" anchor="middle" fill={C.green} weight={700} />
      <T x={360} y={26} s="Single electrode: no loop" anchor="middle" fill={C.red} weight={700} />
      <line x1={20} y1={70} x2={220} y2={70} stroke={C.green} strokeWidth={3} />
      {[40, 100, 160, 210].map((x) => (
        <g key={x}>
          <line x1={x} y1={70} x2={x} y2={200} stroke={C.copper} strokeWidth={4} />
        </g>
      ))}
      <line x1={10} y1={200} x2={230} y2={200} stroke="#713f12" strokeWidth={2} strokeDasharray="6 4" />
      <ellipse cx={40} cy={120} rx={18} ry={12} fill="none" stroke={C.amber} strokeWidth={6} />
      <path d="M40 140 L40 200 L210 200 L210 70 L40 70 Z" fill="none" stroke={C.cyan} strokeWidth={1.5} strokeDasharray="3 3" />
      <T x={120} y={240} s="Loop closes through the other" anchor="middle" size={11} />
      <T x={120} y={256} s="earths in parallel" anchor="middle" size={11} />
      <line x1={360} y1={70} x2={360} y2={200} stroke={C.copper} strokeWidth={4} />
      <line x1={250} y1={200} x2={470} y2={200} stroke="#713f12" strokeWidth={2} strokeDasharray="6 4" />
      <ellipse cx={360} cy={120} rx={18} ry={12} fill="none" stroke={C.amber} strokeWidth={6} />
      <Tick x={360} y={240} ok={false} />
      <T x={360} y={270} s="Use fall-of-potential (Fluke)" anchor="middle" size={11} />
    </g>
  );
}

function ivPath(x0: number, y0: number, w: number, h: number, voc: number, step?: { at: number; drop: number }) {
  const pts: string[] = [];
  for (let i = 0; i <= 60; i++) {
    const v = (voc * i) / 60;
    let iv = 1 - Math.exp((v - voc) / 0.06);
    if (step && v > step.at) iv = Math.min(iv, 1 - step.drop);
    pts.push(`${i ? 'L' : 'M'}${(x0 + v * w).toFixed(1)} ${(y0 - Math.max(0, iv) * h).toFixed(1)}`);
  }
  return pts.join(' ');
}

export function PvIvCurve() {
  const x0 = 60, y0 = 240, w = 380, h = 180;
  return (
    <g>
      <line x1={x0} y1={y0} x2={x0 + w + 10} y2={y0} stroke={C.line} strokeWidth={2} />
      <line x1={x0} y1={y0} x2={x0} y2={40} stroke={C.line} strokeWidth={2} />
      <T x={x0 + w / 2} y={275} s="Voltage" anchor="middle" size={11} fill={C.muted} />
      <T x={20} y={140} s="Current" size={11} fill={C.muted} />
      <path d={ivPath(x0, y0, w, h, 1)} stroke={C.green} strokeWidth={3} fill="none" />
      <path d={ivPath(x0, y0, w, h, 0.9, { at: 0.55, drop: 0.08 })} stroke={C.red} strokeWidth={3} fill="none" strokeDasharray="6 3" />
      <T x={x0 + 6} y={y0 - h - 6} s="Isc" size={12} weight={700} />
      <T x={x0 + w} y={y0 + 16} s="Voc" anchor="middle" size={12} weight={700} />
      <circle cx={x0 + 0.86 * w} cy={y0 - 0.9 * h} r={6} fill={C.amber} />
      <T x={x0 + 0.86 * w - 10} y={y0 - 0.9 * h - 12} s="MPP" anchor="end" size={11} fill={C.amber} />
      <T x={x0 + 20} y={y0 - 60} s="Healthy string" size={11} fill={C.green} />
      <T x={x0 + 20} y={y0 - 40} s="Step and lower Voc: bypass diode conducting" size={11} fill={C.red} />
      <T x={x0 + 20} y={y0 - 20} s="Shape only. Compare with the expected curve at ≥ 400 W/m²." size={10} fill={C.muted} />
    </g>
  );
}

export function PvCombinerVoc() {
  return (
    <g>
      <Box x={20} y={30} w={250} h={240} label="Combiner (isolator OPEN)" />
      <rect x={60} y={60} width={20} height={36} rx={3} fill="none" stroke={C.muted} strokeDasharray="3 3" />
      <T x={86} y={82} s="fuse removed" size={10} fill={C.muted} />
      <line x1={70} y1={100} x2={70} y2={250} stroke={C.red} strokeWidth={5} />
      <line x1={180} y1={100} x2={180} y2={250} stroke={C.black} strokeWidth={5} />
      <T x={70} y={264} s="String +" anchor="middle" size={10} />
      <T x={180} y={264} s="String −" anchor="middle" size={10} />
      <Probe x={70} y={160} color="red" angle={0} />
      <Probe x={180} y={160} color="black" angle={180} />
      <Lead d="M100 160 C 260 140, 300 120, 320 110" color="red" />
      <Lead d="M150 160 C 240 200, 300 160, 330 130" color="black" />
      <rect x={310} y={70} width={150} height={60} rx={8} fill="#111827" stroke={C.amber} strokeWidth={2} />
      <T x={448} y={110} s="454.9 V⎓" anchor="end" size={18} fill={C.cyan} mono weight={700} />
      <T x={310} y={160} s="Positive: polarity correct" size={12} fill={C.green} />
      <T x={310} y={180} s="Negative: string reversed" size={12} fill={C.red} />
      <T x={310} y={210} s="Compare with modules × Voc" size={11} />
      <T x={310} y={226} s="corrected to cell temperature" size={11} />
      <T x={310} y={258} s="Meter DC rating above the" size={10} fill={C.muted} />
      <T x={310} y={272} s="cold-morning Voc" size={10} fill={C.muted} />
    </g>
  );
}

export function PvIrradiance() {
  return (
    <g>
      <line x1={20} y1={260} x2={460} y2={260} stroke={C.line} />
      <g transform="rotate(-15 240 200)">
        <rect x={60} y={170} width={360} height={60} fill="#1e3a8a" stroke={C.sky} strokeWidth={2} />
        {[1, 2, 3, 4, 5].map((i) => (
          <line key={i} x1={60 + i * 60} y1={170} x2={60 + i * 60} y2={230} stroke={C.sky} strokeWidth={0.8} />
        ))}
        <rect x={380} y={150} width={36} height={18} rx={3} fill={C.amber} />
        <T x={398} y={144} s="irradiance sensor" anchor="middle" size={10} fill={C.amber} />
      </g>
      <line x1={180} y1={245} x2={150} y2={280} stroke={C.cyan} strokeWidth={2} />
      <circle cx={180} cy={240} r={5} fill={C.cyan} />
      <T x={60} y={290} s="temperature probe on module back" size={10} fill={C.cyan} />
      <Arrow x1={300} y1={30} x2={330} y2={120} color={C.amber} />
      <Arrow x1={350} y1={20} x2={380} y2={110} color={C.amber} />
      <T x={20} y={36} s="Sensor at the same tilt and azimuth as the modules" size={12} />
      <T x={20} y={56} s="(plane of array, IEC 61724-1: pyranometer or" size={11} fill={C.muted} />
      <T x={20} y={72} s="matched reference cell)" size={11} fill={C.muted} />
      <T x={20} y={100} s="Record irradiance with every string reading" size={12} />
    </g>
  );
}

export function BattHydrometer() {
  return (
    <g>
      <rect x={40} y={140} width={160} height={130} fill="#1f2937" stroke={C.line} strokeWidth={2} />
      <rect x={45} y={170} width={150} height={95} fill="#334155" opacity={0.6} />
      <T x={120} y={160} s="electrolyte" anchor="middle" size={10} fill={C.muted} />
      <rect x={100} y={30} width={40} height={160} rx={18} fill="none" stroke={C.text} strokeWidth={2} />
      <rect x={104} y={110} width={32} height={76} fill="#334155" opacity={0.8} />
      <rect x={112} y={60} width={16} height={90} rx={6} fill={C.panel} stroke={C.amber} />
      <line x1={92} y1={110} x2={150} y2={110} stroke={C.cyan} strokeDasharray="3 2" />
      <T x={156} y={114} s="read here, eye level: 1.250" size={11} fill={C.cyan} />
      <rect x={175} y={60} width={8} height={160} rx={4} fill="none" stroke={C.text} />
      <rect x={177} y={120} width={4} height={98} fill={C.red} />
      <T x={190} y={74} s="thermometer: 100 °F (37.8 °C)" size={11} />
      <Box x={250} y={150} w={210} h={120} />
      <T x={260} y={174} s="Trojan correction:" size={12} weight={700} />
      <T x={260} y={196} s="+0.004 per 10 °F above 80 °F" size={12} />
      <T x={260} y={222} s="1.250 + 2 × 0.004 = 1.258" size={13} fill={C.cyan} mono />
      <T x={260} y={252} s="Goggles and acid-resistant gloves" size={10} fill={C.amber} />
    </g>
  );
}

export function BattBankIr() {
  return (
    <g>
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <rect x={30 + i * 110} y={130} width={95} height={90} rx={6} fill="#1f2937" stroke={i === 1 ? C.amber : C.line} strokeWidth={2} />
          <T x={77 + i * 110} y={185} s={`Block ${i + 1}`} anchor="middle" size={11} fill={C.muted} />
          <rect x={40 + i * 110} y={118} width={18} height={12} fill="#6b7280" />
          <rect x={97 + i * 110} y={118} width={18} height={12} fill="#6b7280" />
          {i < 3 ? <path d={`M${106 + i * 110} 118 Q ${128 + i * 110} 100 ${149 + i * 110} 118`} stroke={C.copper} strokeWidth={4} fill="none" /> : null}
        </g>
      ))}
      <Probe x={159} y={118} color="red" angle={-90} />
      <Probe x={216} y={118} color="black" angle={-90} />
      <T x={150} y={70} s="Kelvin probe: current pin + sense pin" anchor="middle" size={10} fill={C.muted} />
      <Lead d="M159 88 C 159 40, 340 40, 360 60" color="red" />
      <Lead d="M216 88 C 230 60, 340 60, 370 70" color="black" />
      <rect x={340} y={20} width={130} height={60} rx={8} fill="#111827" stroke={C.amber} strokeWidth={2} />
      <T x={458} y={58} s="4.00 mΩ" anchor="end" size={18} fill={C.cyan} mono weight={700} />
      <T x={30} y={250} s="Probe the post, not the strap. Same order, same instrument, every survey." size={11} />
      <T x={30} y={270} s="Compare each block with its own baseline (Fluke: ≥ 20 % rise needs attention)." size={11} fill={C.muted} />
    </g>
  );
}

export function BattOcvCurves() {
  const X = (soc: number) => 50 + soc * 1.8;
  const Y = (v: number) => 250 - (v - 11.4) * 140;
  const lead = TROJAN_FLOODED_TABLE.slice().sort((a, b) => a.soc - b.soc);
  const d = lead.map((p, i) => `${i ? 'L' : 'M'}${X(p.soc).toFixed(1)} ${Y(p.ocv12).toFixed(1)}`).join(' ');
  const lx = (s: number) => 280 + s * 1.8;
  const lfp = Array.from({ length: 51 }, (_, i) => i * 2).map((s, i) => {
    const y = 160 - 10 * Math.tanh((s - 50) / 40) - 60 * Math.exp((s - 100) / 5) + 60 * Math.exp(-s / 5);
    return `${i ? 'L' : 'M'}${lx(s).toFixed(1)} ${y.toFixed(1)}`;
  }).join(' ');
  return (
    <g>
      <T x={140} y={24} s="Flooded lead-acid 12 V (Trojan Table 7)" anchor="middle" size={11} weight={700} />
      <line x1={50} y1={250} x2={230} y2={250} stroke={C.line} strokeWidth={2} />
      <line x1={50} y1={250} x2={50} y2={40} stroke={C.line} strokeWidth={2} />
      <path d={d} stroke={C.green} strokeWidth={3} fill="none" />
      {lead.filter((p) => p.soc === 10 || p.soc === 50 || p.soc === 100).map((p) => (
        <g key={p.soc}>
          <circle cx={X(p.soc)} cy={Y(p.ocv12)} r={4} fill={C.green} />
          <T x={X(p.soc) - 6} y={Y(p.ocv12) - 8} s={`${p.ocv12.toFixed(2)} V`} anchor="end" size={10} />
        </g>
      ))}
      <T x={140} y={272} s="State of charge 10 → 100 %" anchor="middle" size={10} fill={C.muted} />
      <T x={360} y={24} s="LFP (illustrative shape only)" anchor="middle" size={11} weight={700} />
      <line x1={280} y1={250} x2={460} y2={250} stroke={C.line} strokeWidth={2} />
      <line x1={280} y1={250} x2={280} y2={40} stroke={C.line} strokeWidth={2} />
      <path d={lfp} stroke={C.amber} strokeWidth={3} fill="none" />
      <T x={370} y={140} s="nearly flat: a few mV per %" anchor="middle" size={10} fill={C.amber} />
      <T x={370} y={272} s="State of charge 0 → 100 %" anchor="middle" size={10} fill={C.muted} />
      <T x={240} y={292} s="LFP state of charge comes from the BMS, not from voltage (Analog Devices; TI)." anchor="middle" size={10} fill={C.muted} />
    </g>
  );
}

export function BattLoadTest() {
  return (
    <g>
      <rect x={40} y={140} width={170} height={110} rx={8} fill="#1f2937" stroke={C.line} strokeWidth={2} />
      <T x={125} y={200} s="12 V starting battery" anchor="middle" size={11} fill={C.muted} />
      <T x={125} y={218} s="600 CCA, fully charged" anchor="middle" size={11} fill={C.muted} />
      <rect x={60} y={126} width={26} height={14} fill="#6b7280" />
      <rect x={164} y={126} width={26} height={14} fill="#6b7280" />
      <Box x={270} y={40} w={180} h={150} label="Carbon-pile load tester" size={10} />
      <rect x={290} y={70} width={140} height={40} rx={4} fill="#0b2530" />
      <T x={420} y={98} s="9.9 V" anchor="end" size={18} fill={C.cyan} mono weight={700} />
      <T x={290} y={132} s="Load: 300 A (½ CCA)" size={11} />
      <T x={290} y={150} s="Time: 15 s" size={11} />
      <T x={290} y={168} s="Read at the end of 15 s" size={11} />
      <Lead d="M73 126 C 73 60, 250 60, 300 190" color="red" />
      <Lead d="M177 126 C 177 90, 250 100, 330 190" color="black" />
      <Tick x={300} y={225} ok />
      <T x={320} y={230} s="≥ 9.6 V at about 21 °C: pass" size={12} fill={C.green} />
      <T x={40} y={285} s="East Penn; Discover Battery. Charge fully first: a part-charged battery fails a good test." size={10} fill={C.muted} />
    </g>
  );
}

export function PqConnection() {
  const rows = ['L1', 'L2', 'L3', 'N'];
  const col = [C.copper, '#a3a3a3', '#78716c', '#60a5fa'];
  return (
    <g>
      <Box x={10} y={60} w={70} h={130} label="Gen" />
      {rows.map((r, i) => (
        <g key={r}>
          <line x1={80} y1={90 + i * 28} x2={460} y2={90 + i * 28} stroke={col[i]} strokeWidth={4} />
          <T x={466} y={94 + i * 28} s={r} size={10} fill={C.muted} />
        </g>
      ))}
      <T x={430} y={70} s="→ load" size={11} fill={C.muted} anchor="end" />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <ellipse cx={240 + i * 50} cy={90 + i * 28} rx={12} ry={12} fill="none" stroke={C.amber} strokeWidth={5} />
          <Arrow x1={228 + i * 50} y1={76 + i * 28} x2={254 + i * 50} y2={76 + i * 28} color={C.amber} w={1.5} />
        </g>
      ))}
      {rows.map((r, i) => (
        <g key={`v${r}`}>
          <circle cx={140} cy={90 + i * 28} r={4} fill={C.text} />
          <line x1={140} y1={90 + i * 28} x2={110 + i * 22} y2={240} stroke={col[i]} strokeWidth={1.5} />
        </g>
      ))}
      <Box x={90} y={230} w={300} h={56} />
      <T x={240} y={252} s="Analyser: V1 V2 V3 VN  |  I1 I2 I3" anchor="middle" size={11} weight={700} />
      <T x={240} y={272} s="Clamp arrows towards the load; check the phasor screen" anchor="middle" size={10} fill={C.muted} />
    </g>
  );
}

export function PhaseRotation() {
  return (
    <g>
      {['L1', 'L2', 'L3'].map((t, i) => (
        <Terminal key={t} x={60 + i * 70} y={80} label={t} />
      ))}
      <Lead d="M60 89 C 60 150, 280 140, 300 160" color={C.copper} />
      <Lead d="M130 89 C 130 160, 290 160, 320 170" color={C.black} />
      <Lead d="M200 89 C 210 170, 300 180, 340 180" color="#78716c" />
      <circle cx={360} cy={170} r={70} fill="#111827" stroke={C.amber} strokeWidth={2} />
      {[0, 1, 2].map((i) => {
        const a = (-90 + i * 120) * (Math.PI / 180);
        return (
          <g key={i}>
            <circle cx={360 + 45 * Math.cos(a)} cy={170 + 45 * Math.sin(a)} r={9} fill={C.amber} />
            <T x={360 + 45 * Math.cos(a)} y={174 + 45 * Math.sin(a)} s={`${i + 1}`} anchor="middle" size={10} fill="#000" weight={700} />
          </g>
        );
      })}
      <path d="M 340 150 A 28 28 0 1 1 335 182" stroke={C.green} strokeWidth={3} fill="none" />
      <polygon points="330,176 342,184 330,190" fill={C.green} />
      <T x={360} y={260} s="clockwise: L1-L2-L3" anchor="middle" size={12} fill={C.green} />
      <T x={20} y={200} s="Check both sides of an ATS or" size={11} />
      <T x={20} y={218} s="sync breaker before closing it." size={11} />
      <T x={20} y={250} s="Swapping any two phases" size={11} fill={C.muted} />
      <T x={20} y={268} s="reverses the sequence." size={11} fill={C.muted} />
    </g>
  );
}

export function PqWaveform() {
  const X = (t: number) => 40 + t * 400;
  const v = Array.from({ length: 101 }, (_, i) => i / 100).map((t, i) => `${i ? 'L' : 'M'}${X(t).toFixed(1)} ${(150 - 80 * Math.sin(2 * Math.PI * t)).toFixed(1)}`).join(' ');
  const pulse = (t: number) => {
    const s = Math.sin(2 * Math.PI * t);
    return Math.sign(s) * Math.max(0, Math.abs(s) - 0.85) / 0.15;
  };
  const c = Array.from({ length: 201 }, (_, i) => i / 200).map((t, i) => `${i ? 'L' : 'M'}${X(t).toFixed(1)} ${(150 - 110 * pulse(t)).toFixed(1)}`).join(' ');
  return (
    <g>
      <line x1={40} y1={150} x2={440} y2={150} stroke={C.line} />
      <path d={v} stroke={C.sky} strokeWidth={2.5} fill="none" />
      <path d={c} stroke={C.hot} strokeWidth={2.5} fill="none" />
      <T x={40} y={30} s="Voltage: near sine" size={12} fill={C.sky} />
      <T x={250} y={30} s="Rectifier current: pulses at the peaks" size={12} fill={C.hot} />
      <T x={40} y={280} s="One 50 Hz cycle (20 ms). High crest factor and THD: average-responding meters read wrong." size={10} fill={C.muted} />
    </g>
  );
}

export function PolesDiagram() {
  const cx = 130, cy = 150;
  return (
    <g>
      <circle cx={cx} cy={cy} r={110} fill="none" stroke={C.line} strokeWidth={10} />
      {['N', 'S', 'N', 'S'].map((p, i) => {
        const a = (i * 90 - 90) * (Math.PI / 180);
        return (
          <g key={i}>
            <rect x={cx + 55 * Math.cos(a) - 22} y={cy + 55 * Math.sin(a) - 22} width={44} height={44} rx={8} fill={p === 'N' ? '#b91c1c' : '#1d4ed8'} />
            <T x={cx + 55 * Math.cos(a)} y={cy + 55 * Math.sin(a) + 6} s={p} anchor="middle" size={16} weight={700} />
          </g>
        );
      })}
      <circle cx={cx} cy={cy} r={10} fill={C.muted} />
      <rect x={cx + 104} y={cy - 12} width={16} height={24} fill={C.copper} />
      <T x={cx + 126} y={cy - 18} s="stator coil" size={10} fill={C.muted} />
      <T x={290} y={60} s="4 poles = 2 pole pairs" size={13} weight={700} />
      <T x={290} y={84} s="1 revolution = 2 cycles" size={12} />
      <T x={290} y={108} s="1,500 rpm = 25 rev/s" size={12} />
      <T x={290} y={132} s="25 × 2 = 50 Hz" size={12} fill={C.cyan} />
      <T x={290} y={176} s="f = p · n / 120" size={18} fill={C.amber} mono weight={700} />
      <T x={290} y={200} s="= 4 × 1500 / 120 = 50 Hz" size={13} mono />
      <T x={290} y={236} s="p = poles (not pairs)" size={11} fill={C.muted} />
      <T x={290} y={252} s="n = speed in rpm" size={11} fill={C.muted} />
    </g>
  );
}

export function TachOptical() {
  return (
    <g>
      <circle cx={140} cy={150} r={90} fill="#1f2937" stroke={C.line} strokeWidth={4} />
      <circle cx={140} cy={150} r={14} fill={C.muted} />
      <rect x={180} y={95} width={26} height={12} fill={C.text} transform="rotate(30 193 101)" />
      <T x={140} y={262} s="Fan or crank pulley" anchor="middle" size={11} fill={C.muted} />
      <rect x={20} y={20} width={260} height={250} fill="none" stroke={C.amber} strokeWidth={1.5} strokeDasharray="6 4" />
      <T x={26} y={36} s="guard" size={10} fill={C.amber} />
      <rect x={340} y={60} width={110} height={60} rx={10} fill="#111827" stroke={C.amber} strokeWidth={2} />
      <T x={440} y={98} s="1500 rpm" anchor="end" size={16} fill={C.cyan} mono weight={700} />
      <line x1={340} y1={100} x2={210} y2={108} stroke={C.red} strokeWidth={2} strokeDasharray="5 4" />
      <T x={300} y={160} s="Tape fitted with the set" size={11} />
      <T x={300} y={176} s="locked out; read from" size={11} />
      <T x={300} y={192} s="outside the guard." size={11} />
      <T x={300} y={222} s="One mark only:" size={11} fill={C.muted} />
      <T x={300} y={238} s="two marks read double." size={11} fill={C.muted} />
    </g>
  );
}

export function FreqMeterFace() {
  const x = 40, w = 150;
  return (
    <g>
      <Meter x={x} y={40} w={w} display="50.00 Hz" dial={['OFF', 'V~', 'V⎓', 'Hz', 'Ω']} selected={3} jacks={[{ label: 'A' }, { label: 'COM', lead: 'black' }, { label: 'VΩHz', lead: 'red' }]} caption="Multimeter on Hz" />
      <T x={230} y={60} s="At the output breaker, L-N" />
      <T x={230} y={90} s="No load: compare with rated 50 Hz" />
      <T x={230} y={114} s="Each load step: record f" />
      <T x={230} y={138} s="Droop = (f no-load − f full-load) / f rated" size={11} />
      <T x={230} y={180} s="ISO 8528-5 steady-state band width:" size={11} fill={C.muted} />
      <T x={230} y={198} s="G1 1.25 Hz, G2 0.75 Hz, G3 0.25 Hz" size={11} fill={C.cyan} />
      <T x={230} y={230} s="1,530 rpm on a 4-pole set = 51.0 Hz" size={11} fill={C.muted} />
    </g>
  );
}

export function IrSpotSize() {
  return (
    <g>
      <rect x={20} y={120} width={40} height={60} rx={6} fill="#111827" stroke={C.amber} strokeWidth={2} />
      <T x={40} y={200} s="12:1" anchor="middle" size={11} fill={C.amber} />
      <path d="M60 140 L160 135 L160 165 L60 160 Z" fill={C.cyan} opacity={0.25} />
      <path d="M60 140 L460 110 L460 190 L60 160 Z" fill={C.cyan} opacity={0.08} />
      <rect x={155} y={132} width={10} height={36} fill={C.copper} />
      <T x={160} y={118} s="300 mm: spot 25 mm" anchor="middle" size={11} fill={C.green} />
      <T x={160} y={190} s="fits the lug" anchor="middle" size={10} fill={C.green} />
      <rect x={455} y={132} width={10} height={36} fill={C.copper} />
      <ellipse cx={460} cy={150} rx={6} ry={40} fill="none" stroke={C.red} strokeWidth={2} />
      <T x={455} y={90} s="1,200 mm: spot 100 mm" anchor="end" size={11} fill={C.red} />
      <T x={455} y={220} s="averages lug + busbar + air" anchor="end" size={10} fill={C.red} />
      <T x={20} y={270} s="D:S 12:1 means a 1-unit spot at 12 units distance (Fluke)." size={11} fill={C.muted} />
    </g>
  );
}

export function ThermalHotspot() {
  const temps = [41, 68, 42];
  return (
    <g>
      <rect x={60} y={40} width={360} height={200} rx={10} fill="#1e1b4b" />
      {temps.map((t, i) => {
        const hot = t > 50;
        return (
          <g key={i}>
            <rect x={110 + i * 110} y={70} width={50} height={140} rx={6} fill={hot ? '#7c2d12' : '#312e81'} />
            <circle cx={135 + i * 110} cy={110} r={hot ? 26 : 16} fill={hot ? C.hot : '#6366f1'} opacity={0.85} />
            <circle cx={135 + i * 110} cy={110} r={hot ? 12 : 8} fill={hot ? '#fde047' : '#a5b4fc'} />
            <T x={135 + i * 110} y={230} s={`L${i + 1}: ${t} °C`} anchor="middle" size={12} weight={700} fill={hot ? C.hot : C.text} />
          </g>
        );
      })}
      <T x={240} y={270} s={`ΔT between similar components = ${temps[1] - Math.max(temps[0], temps[2])} °C: NETA "major discrepancy" (> 15 °C)`} anchor="middle" size={11} fill={C.hot} />
      <T x={240} y={290} s="Same breaker, same load current on each phase (clamp it). Illustrative values." anchor="middle" size={10} fill={C.muted} />
    </g>
  );
}

export function EmissivityTape() {
  const cu = EMISSIVITY.find((e) => e.material === 'Copper, polished')!.e;
  const tape = EMISSIVITY.find((e) => e.material === 'Black plastic electrical tape')!.e;
  return (
    <g>
      <rect x={40} y={120} width={400} height={50} rx={4} fill="#f59e0b" />
      <rect x={260} y={118} width={60} height={54} fill="#111" />
      <T x={150} y={150} s="polished copper" anchor="middle" size={11} fill="#000" />
      <T x={290} y={150} s="tape" anchor="middle" size={11} fill={C.text} />
      <T x={150} y={100} s={`ε = ${cu.toFixed(2)}: mostly reflection`} anchor="middle" size={12} fill={C.red} />
      <T x={290} y={100} s={`ε = ${tape.toFixed(2)}`} anchor="middle" size={12} fill={C.green} />
      <Arrow x1={150} y1={60} x2={150} y2={112} color={C.red} />
      <Arrow x1={290} y1={60} x2={290} y2={112} color={C.green} />
      <T x={150} y={48} s="reads near room temperature" anchor="middle" size={11} fill={C.red} />
      <T x={290} y={48} s="reads the joint" anchor="middle" size={11} fill={C.green} />
      <T x={40} y={210} s="Same bar, same temperature. Emissivities from Fluke's chart." size={11} />
      <T x={40} y={232} s="Fit the tape with the equipment dead; measure when it is back on load." size={11} fill={C.amber} />
    </g>
  );
}
