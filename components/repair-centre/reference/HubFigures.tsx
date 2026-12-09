/**
 * Illustrations for the repair-centre hub references (2026-12-09, batch 2). Server components, inline SVG with a
 * <title> and caption. Schematic, not to scale. Colours: blue = AC power, amber = DC / fuel, violet = mechanical or
 * load, green = earth / coolant, grey = signal, red = danger.
 */
import type { ReactNode } from 'react';
import { Fig, B, L, T, AC, DC, BYP, PE, TXT, SUB, BOX, EDGE, WARN } from './Figures';

/* Generic numbered fault-finding flow used by every hub. */
export function FaultFlow({ id, title, caption, steps }: { id: string; title: string; caption: ReactNode; steps: [string, string][] }) {
  const per = 4, rows = Math.ceil(steps.length / per), w = 900, bw = 200, gap = 22;
  return (
    <Fig id={id} w={w} h={30 + rows * 130} title={title} caption={caption}>
      {steps.map(([t, s], i) => {
        const r = Math.floor(i / per), c = i % per, x = 10 + c * (bw + gap), y = 20 + r * 130;
        const last = i === steps.length - 1;
        const words = s.split(' '); const lines: string[] = []; let cur = '';
        for (const wd of words) { if ((cur + ' ' + wd).trim().length > 30) { lines.push(cur.trim()); cur = wd; } else cur += ' ' + wd; }
        if (cur.trim()) lines.push(cur.trim());
        return (
          <g key={t}>
            <rect x={x} y={y} width={bw} height={96} rx={9} fill={BOX} stroke={i === 0 ? WARN : EDGE} strokeWidth={1.8} />
            <circle cx={x + 18} cy={y + 18} r={11} fill={i === 0 ? WARN : AC} /><T x={x + 18} y={y + 22} t={`${i + 1}`} c="#0b1220" fs={11} a="middle" b />
            <T x={x + 36} y={y + 23} t={t} c={TXT} fs={13} b />
            {lines.slice(0, 4).map((ln, k) => <T key={k} x={x + 12} y={y + 46 + k * 14} t={ln} fs={11} />)}
            {!last && c < per - 1 && <L id={id} p={[[x + bw, y + 48], [x + bw + gap - 2, y + 48]]} k="sg" />}
            {!last && c === per - 1 && <L id={id} p={[[x + bw / 2, y + 96], [x + bw / 2, y + 112], [110, y + 112], [110, y + 128]]} k="sg" />}
          </g>
        );
      })}
    </Fig>
  );
}

/* Generators: genset anatomy. */
export function GensetAnatomy() {
  const id = 'fig-genset-anatomy';
  return (
    <Fig id={id} w={900} h={360} title="Parts of a diesel generating set"
      caption="The diesel engine turns the alternator rotor at a fixed speed. In a brushless alternator the exciter and rotating rectifier feed the main rotor field; the AVR senses the output voltage and adjusts the exciter field to hold it. The controller starts and protects the set and drives the output breaker. Speed sets frequency: n = 120 f ÷ p, so a 4-pole alternator runs at 1500 rpm for 50 Hz and a 2-pole at 3000 rpm.">
      <rect x={10} y={300} width={880} height={26} rx={4} fill={BOX} stroke={EDGE} /><T x={450} y={318} t="base frame with fuel tank" fs={11} a="middle" />
      <B x={20} y={110} w={120} h={170} t="Radiator" s="+ fan" c={PE} />
      <B x={160} y={100} w={260} h={180} t="Diesel engine" s="fuel, air, cooling, lube" c={DC} />
      <line x1={420} y1={190} x2={470} y2={190} stroke={BYP} strokeWidth={8} /><T x={445} y={176} t="shaft" fs={10} a="middle" />
      <rect x={470} y={100} width={260} height={180} rx={8} fill={BOX} stroke={AC} strokeWidth={1.8} />
      <T x={600} y={124} t="Alternator" c={TXT} fs={14} a="middle" b />
      <B x={485} y={140} w={70} h={56} t="Exciter" fs={11} />
      <B x={565} y={140} w={70} h={56} t="Rectifier" s="rotating" fs={10} />
      <B x={645} y={140} w={75} h={56} t="Main rotor" s="field" fs={10} />
      <B x={485} y={210} w={235} h={56} t="Main stator" s="output winding" c={AC} fs={12} />
      <B x={750} y={110} w={130} h={50} t="AVR" s="senses V, drives exciter" fs={11} />
      <L id={id} p={[[750, 140], [720, 140], [720, 150], [555, 150]]} k="sg" dash="4 3" />
      <B x={750} y={180} w={130} h={44} t="Output breaker" c={AC} fs={11} />
      <L id={id} p={[[720, 238], [740, 238], [740, 202], [750, 202]]} />
      <B x={750} y={236} w={130} h={50} t="Controller" s="start, protect, metering" fs={11} />
      <T x={290} y={60} t="n = 120 f / p   (4-pole: 1500 rpm at 50 Hz)" c={TXT} fs={13} a="middle" b />
    </Fig>
  );
}

/* Motors: star and delta connections. */
export function StarDelta() {
  const id = 'fig-star-delta';
  const Box = ({ x, title, delta }: { x: number; title: string; delta: boolean }) => (
    <g>
      <T x={x + 200} y={26} t={title} c={TXT} fs={14} a="middle" b />
      <rect x={x + 60} y={50} width={280} height={120} rx={8} fill={BOX} stroke={EDGE} />
      {[0, 1, 2].map((i) => <g key={i}>
        <circle cx={x + 110 + i * 90} cy={85} r={9} fill="none" stroke={TXT} strokeWidth={2} /><T x={x + 110 + i * 90} y={70} t={['U1', 'V1', 'W1'][i]} fs={11} a="middle" />
        <circle cx={x + 110 + i * 90} cy={140} r={9} fill="none" stroke={TXT} strokeWidth={2} /><T x={x + 110 + i * 90} y={164} t={['W2', 'U2', 'V2'][i]} fs={11} a="middle" />
      </g>)}
      {delta
        ? [0, 1, 2].map((i) => <line key={i} x1={x + 110 + i * 90} y1={94} x2={x + 110 + i * 90} y2={131} stroke={DC} strokeWidth={5} />)
        : <line x1={x + 110} y1={140} x2={x + 290} y2={140} stroke={DC} strokeWidth={5} />}
      {[0, 1, 2].map((i) => <L key={i} id={id} p={[[x + 110 + i * 90, 50], [x + 110 + i * 90, 76]]} />)}
      {[0, 1, 2].map((i) => <T key={i} x={x + 110 + i * 90} y={44} t={`L${i + 1}`} c={AC} fs={11} a="middle" b />)}
      <T x={x + 200} y={200} t={delta ? 'Links vertical: each winding across two lines' : 'Links horizontal: W2-U2-V2 joined = star point'} fs={11} a="middle" />
      <T x={x + 200} y={220} t={delta ? 'winding voltage = line voltage' : 'winding voltage = line voltage ÷ √3'} fs={11} a="middle" />
    </g>
  );
  return (
    <Fig id={id} w={900} h={250} title="Motor terminal box: star and delta links"
      caption="An IEC three-phase motor brings both ends of its three windings (U1-U2, V1-V2, W1-W2) to six terminals laid out so that brass links set the connection. Star: the three links join W2, U2 and V2, and each winding sees the line voltage divided by √3. Delta: the links run vertically and each winding sees full line voltage. The nameplate states the voltage for each, for example 400 V delta / 690 V star; connecting a motor in the wrong arrangement overheats it or leaves it weak. Star-delta starting runs up in star (about one third of the delta starting current and torque) and then changes to delta.">
      <Box x={10} title="Star (Y)" delta={false} />
      <Box x={460} title="Delta (Δ)" delta />
    </Fig>
  );
}

/* Pumps: pump curve, system curve and operating point. */
export function PumpCurve() {
  const id = 'fig-pump-curve';
  const X = (q: number) => 90 + q * 7, Y = (h: number) => 290 - h * 3.2;
  const pump = Array.from({ length: 21 }, (_, i) => { const q = i * 5; return [X(q), Y(70 - 0.0055 * q * q)] as [number, number]; });
  const sys = Array.from({ length: 21 }, (_, i) => { const q = i * 5; return [X(q), Y(20 + 0.004 * q * q)] as [number, number]; });
  const qop = Math.sqrt(50 / 0.0095), hop = 20 + 0.004 * qop * qop;
  return (
    <Fig id={id} w={900} h={340} title="Pump curve, system curve and the operating point"
      caption="The pump curve (head the pump can give at each flow) falls as flow rises. The system curve (head the pipework needs) starts at the static lift and rises with flow because friction grows roughly with the square of velocity. The pump runs where the two cross. A worn impeller lowers the pump curve; a partly closed valve, a blocked strainer or a longer pipe steepens the system curve. Either moves the operating point to less flow. Curves here are illustrative; use the maker's curve for the actual pump.">
      <line x1={90} y1={290} x2={820} y2={290} stroke={SUB} /><line x1={90} y1={290} x2={90} y2={40} stroke={SUB} />
      <T x={455} y={320} t="flow Q →" fs={12} a="middle" /><T x={30} y={160} t="head H" fs={12} />
      <polyline points={pump.map((p) => p.join(',')).join(' ')} fill="none" stroke={AC} strokeWidth={3} />
      <polyline points={sys.map((p) => p.join(',')).join(' ')} fill="none" stroke={DC} strokeWidth={3} />
      <circle cx={X(qop)} cy={Y(hop)} r={7} fill={TXT} />
      <T x={X(qop) + 12} y={Y(hop) - 10} t="operating point" c={TXT} fs={12} b />
      <T x={X(10)} y={Y(72)} t="pump curve" c={AC} fs={12} b />
      <T x={X(70)} y={Y(42)} t="system curve" c={DC} fs={12} b />
      <line x1={90} y1={Y(20)} x2={X(8)} y2={Y(20)} stroke={DC} strokeDasharray="4 3" /><T x={96} y={Y(20) + 16} t="static lift" fs={11} />
    </Fig>
  );
}

/* Solar: string wiring with DC isolation. */
export function SolarString() {
  const id = 'fig-solar-string';
  return (
    <Fig id={id} w={900} h={300} title="A PV string from modules to the inverter"
      caption="Modules in series form a string: voltages add, current stays that of one module. Strings run through string fuses (where three or more strings are paralleled) and a DC isolator to the inverter, then the AC side runs through the AC isolator and breaker to the board. Check that the string's open-circuit voltage at the coldest expected cell temperature stays below the inverter's maximum DC input voltage, and that the operating voltage sits inside its MPPT range.">
      {Array.from({ length: 6 }).map((_, i) => (
        <g key={i}>
          <rect x={20 + i * 70} y={60} width={56} height={80} rx={3} fill="#0b2545" stroke={AC} strokeWidth={1.4} />
          {[0, 1, 2].map((k) => <line key={k} x1={20 + i * 70} y1={80 + k * 20} x2={76 + i * 70} y2={80 + k * 20} stroke={EDGE} strokeWidth={0.8} />)}
          {i < 5 && <line x1={76 + i * 70} y1={100} x2={90 + i * 70} y2={100} stroke={DC} strokeWidth={2.4} />}
        </g>
      ))}
      <T x={225} y={44} t="string: modules in series (V adds)" c={TXT} fs={13} a="middle" b />
      <L id={id} p={[[426, 100], [470, 100]]} k="dc" />
      <B x={470} y={76} w={90} h={48} t="String fuse" s="if ≥ 3 strings" c={DC} fs={11} />
      <L id={id} p={[[560, 100], [590, 100]]} k="dc" />
      <B x={590} y={76} w={90} h={48} t="DC isolator" c={DC} fs={11} />
      <L id={id} p={[[680, 100], [710, 100]]} k="dc" />
      <B x={710} y={60} w={170} h={80} t="Inverter" s="MPPT → AC" />
      <L id={id} p={[[795, 140], [795, 190]]} />
      <B x={720} y={190} w={150} h={46} t="AC isolator + breaker" c={AC} fs={11} />
      <L id={id} p={[[795, 236], [795, 270]]} /><T x={805} y={262} t="to board" fs={11} />
      <line x1={20} y1={190} x2={440} y2={190} stroke={PE} strokeWidth={2} /><T x={20} y={208} t="frame and mounting earthed (equipotential bonding)" fs={11} c={PE} />
    </Fig>
  );
}

/* Controllers: AMF controller I/O. */
export function ControllerIO() {
  const id = 'fig-controller-io';
  const ins = ['Oil pressure sender', 'Coolant temperature', 'Fuel level', 'Speed (MPU or ECU)', 'Emergency stop', 'Battery voltage'];
  const outs = ['Fuel / run solenoid', 'Crank (starter relay)', 'Mains contactor', 'Generator contactor', 'Common alarm', 'Preheat'];
  return (
    <Fig id={id} w={900} h={380} title="What connects to a generator controller"
      caption="Inputs on the left: engine senders and switches (or the engine ECU over CAN J1939 on electronic engines), the speed signal, emergency stop and battery voltage. Outputs on the right: relays for fuel, crank, preheat and the transfer contactors, and alarm outputs. AC sensing measures mains and generator voltage and frequency and, through current transformers, load current. Communication ports link to the engine ECU (CAN) and to a building management system or remote monitoring (RS485 Modbus or Ethernet). Terminal numbers differ by model: wire to the controller's own diagram.">
      <B x={330} y={90} w={240} h={200} t="Controller" s="AMF / auto start" />
      {ins.map((t, i) => <g key={t}><T x={20} y={96 + i * 36} t={t} fs={12} /><L id={id} p={[[200, 92 + i * 36], [330, 110 + i * 32]]} k="sg" /></g>)}
      {outs.map((t, i) => <g key={t}><L id={id} p={[[570, 110 + i * 32], [700, 92 + i * 36]]} k="sg" /><T x={706} y={96 + i * 36} t={t} fs={12} /></g>)}
      <B x={300} y={20} w={140} h={44} t="Mains sensing" c={AC} fs={11} /><L id={id} p={[[370, 64], [370, 90]]} />
      <B x={460} y={20} w={140} h={44} t="Gen sensing + CTs" c={AC} fs={11} /><L id={id} p={[[530, 64], [530, 90]]} />
      <B x={300} y={316} w={140} h={44} t="CAN J1939 to ECU" fs={11} /><L id={id} p={[[370, 290], [370, 316]]} k="sg" />
      <B x={460} y={316} w={140} h={44} t="RS485 / Ethernet" s="BMS, remote" fs={11} /><L id={id} p={[[530, 290], [530, 316]]} k="sg" />
    </Fig>
  );
}

/* Fault codes: J1939 DTC structure. */
export function J1939Dtc() {
  const id = 'fig-j1939-dtc';
  const parts: [string, number, string, string][] = [['SPN', 19, 'what: the parameter (e.g. 100 oil pressure, 110 coolant temperature, 190 engine speed)', AC], ['FMI', 5, 'how it failed (0 – 31)', DC], ['OC', 7, 'how many times', BYP], ['CM', 1, 'conversion method', SUB]];
  let x = 40;
  return (
    <Fig id={id} w={900} h={250} title="How a J1939 diagnostic trouble code is built (SAE J1939-73)"
      caption="Each active fault in an engine ECU's DM1 message is four bytes: the Suspect Parameter Number (SPN, 19 bits) names what is wrong, the Failure Mode Identifier (FMI, 5 bits) says how, the occurrence count (OC, 7 bits) counts how often it happened, and one bit gives the SPN conversion method. Read a code as SPN then FMI, for example 110-0: coolant temperature, data valid but above normal operating range, most severe level. The engine maker's manual gives the cause list for each SPN-FMI pair on that engine.">
      {parts.map(([t, bits, d, c]) => {
        const w = Math.max(bits * 25, 60);
        const xx = x; x += w + 6;
        return (
          <g key={t}>
            <rect x={xx} y={40} width={w} height={60} rx={6} fill={BOX} stroke={c} strokeWidth={2} />
            <T x={xx + w / 2} y={68} t={t} c={TXT} fs={15} a="middle" b /><T x={xx + w / 2} y={88} t={`${bits} bit${bits > 1 ? 's' : ''}`} fs={11} a="middle" />
          </g>
        );
      })}
      {parts.map(([t, , d, c], i) => <g key={t}><circle cx={50} cy={136 + i * 26} r={6} fill={c} /><T x={64} y={140 + i * 26} t={`${t}: ${d}`} fs={12} /></g>)}
    </Fig>
  );
}

/* Engine systems: four-stroke cycle. */
export function FourStroke() {
  const id = 'fig-four-stroke';
  const st: [string, string, boolean, boolean, number][] = [['Intake', 'inlet valve open, piston down, air in', true, false, 1], ['Compression', 'valves shut, piston up, air heats', false, false, 0], ['Power', 'fuel injected, ignites, piston driven down', false, false, 1], ['Exhaust', 'exhaust valve open, piston up, gas out', false, true, 0]];
  return (
    <Fig id={id} w={900} h={300} title="The four-stroke diesel cycle"
      caption="A four-stroke diesel completes one power stroke every two crankshaft revolutions. Air alone is drawn in and compressed until it is hot enough to ignite the fuel injected near the top of the compression stroke (compression ignition, no spark plug). Low compression from worn rings, leaking valves or a failed head gasket therefore shows as hard starting, white smoke and loss of power, which is why a compression test is one of the first engine checks.">
      {st.map(([t, d, inl, exh, down], i) => {
        const x = 20 + i * 220, py = down ? 170 : 110;
        return (
          <g key={t}>
            <rect x={x + 50} y={60} width={110} height={170} rx={4} fill="none" stroke={EDGE} strokeWidth={2} />
            <rect x={x + 54} y={py} width={102} height={40} rx={3} fill={EDGE} />
            <line x1={x + 105} y1={py + 40} x2={x + 105} y2={250} stroke={EDGE} strokeWidth={6} />
            <line x1={x + 70} y1={inl ? 70 : 60} x2={x + 70} y2={inl ? 50 : 40} stroke={inl ? AC : SUB} strokeWidth={5} /><T x={x + 64} y={34} t="in" fs={10} a="end" />
            <line x1={x + 140} y1={exh ? 70 : 60} x2={x + 140} y2={exh ? 50 : 40} stroke={exh ? WARN : SUB} strokeWidth={5} /><T x={x + 146} y={34} t="ex" fs={10} />
            {t === 'Power' && <path d={`M${x + 105} 66 l-8 16 h16 z`} fill={DC} />}
            <T x={x + 105} y={272} t={`${i + 1}. ${t}`} c={TXT} fs={13} a="middle" b />
            <T x={x + 105} y={290} t={d} fs={9.5} a="middle" />
          </g>
        );
      })}
    </Fig>
  );
}

/* Fuel systems: diesel fuel path. */
export function FuelPath() {
  const id = 'fig-fuel-path';
  const s: [string, string][] = [['Tank', 'with drain point'], ['Water separator', 'primary filter'], ['Lift pump', 'feeds the HP pump'], ['Secondary filter', 'fine filtration'], ['HP pump / rail', 'injection pressure'], ['Injectors', 'atomise into cylinder']];
  return (
    <Fig id={id} w={900} h={230} title="Diesel fuel path from tank to injector"
      caption="Fuel leaves the tank through a water-separating primary filter, is lifted to a fine secondary filter and then to the high-pressure pump (in-line or rotary pump, or a common-rail pump and rail), which delivers it to the injectors. Surplus fuel returns to the tank. Most fuel faults are air leaks on the suction side, blocked filters or water in the fuel; after any filter change or a run-dry, bleed the air out as the engine maker describes.">
      {s.map(([t, d], i) => (
        <g key={t}>
          <B x={10 + i * 148} y={50} w={130} h={64} t={t} s={d} c={i >= 4 ? WARN : DC} fs={12} />
          {i < s.length - 1 && <L id={id} p={[[140 + i * 148, 82], [158 + i * 148, 82]]} k="dc" />}
        </g>
      ))}
      <L id={id} p={[[815, 114], [815, 170], [75, 170], [75, 114]]} k="dc" dash="6 4" />
      <T x={445} y={190} t="return line (surplus fuel back to tank)" fs={11} a="middle" />
      <T x={75} y={34} t="low pressure (suction)" fs={11} /><T x={700} y={34} t="high pressure" fs={11} c={WARN} />
    </Fig>
  );
}

/* Safety: lockout / tagout sequence. */
export function Loto() {
  const id = 'fig-loto';
  return (
    <FaultFlow id={id} title="Isolation before work: lock out, tag out, prove dead"
      caption="The order matters: the circuit is not treated as dead until it has been proved dead at the point of work with a tester that was itself proved on a known live source immediately before and after. Every source counts: mains, generator, solar inverter, UPS and battery, and stored energy in capacitors. This sequence follows the principles of OSHA 29 CFR 1910.147 and EN 50110-1 (operation of electrical installations); the site's own permit-to-work rules come first."
      steps={[
        ['Prepare', 'Identify every source of supply and stored energy on the drawings'],
        ['Notify', 'Tell everyone affected and get the permit where one is required'],
        ['Switch off', 'Stop the equipment with its normal controls'],
        ['Isolate', 'Open the isolator for each source, including generators and inverters'],
        ['Lock and tag', 'Personal lock and tag on each isolation point'],
        ['Release energy', 'Discharge capacitors, block or release stored mechanical energy'],
        ['Prove tester', 'Check the tester on a known live source or proving unit'],
        ['Prove dead', 'Test at the point of work, every conductor pair and to earth'],
      ]} />
  );
}

/* Testing tools: meter connections and measurement categories. */
export function MeterUse() {
  const id = 'fig-meter-use';
  return (
    <Fig id={id} w={900} h={320} title="Connecting a meter: voltage, current and resistance"
      caption="Voltage is measured in parallel, across the two points. Current is measured in series with the meter's current input (the circuit is broken and the meter put in it), or, far safer at high current, with a clamp around a single conductor. Resistance and continuity are measured only on a dead, isolated circuit. The measurement category (CAT II, III or IV under IEC 61010-1, with its voltage) printed by each input must match or exceed where the meter is used: CAT IV at the origin of the installation, CAT III at distribution boards and fixed equipment, CAT II at socket-outlet loads.">
      {[['Voltage: in parallel', 'live circuit', 20], ['Current: in series or clamp', 'clamp round ONE conductor', 320], ['Resistance: dead circuit', 'isolated and proved dead', 620]].map(([t, s, x]) => (
        <g key={t as string}>
          <T x={(x as number) + 130} y={30} t={t as string} c={TXT} fs={13} a="middle" b />
          <rect x={(x as number) + 20} y={60} width={220} height={150} rx={6} fill="none" stroke={EDGE} />
          <B x={(x as number) + 80} y={225} w={100} h={56} t="Meter" s={s as string} fs={11} />
        </g>
      ))}
      <line x1={40} y1={135} x2={240} y2={135} stroke={AC} strokeWidth={3} /><rect x={120} y={120} width={40} height={30} fill={BOX} stroke={DC} /><T x={140} y={140} t="load" fs={10} a="middle" />
      <L id={id} p={[[115, 225], [100, 135]]} k="sg" end={false} /><L id={id} p={[[165, 225], [180, 135]]} k="sg" end={false} />
      <line x1={340} y1={135} x2={540} y2={135} stroke={AC} strokeWidth={3} /><ellipse cx={440} cy={135} rx={26} ry={20} fill="none" stroke={DC} strokeWidth={3} />
      <L id={id} p={[[440, 225], [440, 156]]} k="sg" end={false} />
      <line x1={660} y1={135} x2={700} y2={135} stroke={SUB} strokeWidth={3} /><path d="M700 135 l8 -10 l10 20 l10 -20 l10 20 l10 -20 l8 10" fill="none" stroke={SUB} strokeWidth={2.4} /><line x1={756} y1={135} x2={840} y2={135} stroke={SUB} strokeWidth={3} />
      <L id={id} p={[[715, 225], [700, 135]]} k="sg" end={false} /><L id={id} p={[[765, 225], [756, 135]]} k="sg" end={false} />
      <T x={450} y={310} t="CAT IV: origin of supply   •   CAT III: boards, fixed equipment   •   CAT II: socket-outlet loads" fs={12} a="middle" />
    </Fig>
  );
}

/* Industrial electronics: variable-speed drive power stage. */
export function VfdBlock() {
  const id = 'fig-vfd-block';
  return (
    <Fig id={id} w={900} h={260} title="Inside a variable-speed drive (VFD)"
      caption="A rectifier turns the three-phase supply into DC, held on the DC bus by capacitors; from a 400 V supply the bus sits around 540 V to 565 V DC (1.35 to 1.41 times the line voltage). An IGBT inverter switches the bus at high frequency (PWM) to build a variable-frequency, variable-voltage output, keeping volts per hertz roughly constant so the motor's flux and torque hold as speed changes. The bus capacitors stay charged after the supply is removed: wait the time on the drive's warning label and measure the bus before touching anything.">
      <B x={20} y={90} w={110} h={60} t="Supply" s="3-phase 400 V" c={AC} />
      <L id={id} p={[[130, 120], [170, 120]]} />
      <B x={170} y={80} w={140} h={80} t="Rectifier" s="diode bridge" />
      <L id={id} p={[[310, 120], [350, 120]]} k="dc" />
      <B x={350} y={80} w={150} h={80} t="DC bus" s="capacitors ≈ 540-565 V" c={DC} fs={12} />
      <L id={id} p={[[500, 120], [540, 120]]} k="dc" />
      <B x={540} y={80} w={150} h={80} t="IGBT inverter" s="PWM output" />
      <L id={id} p={[[690, 120], [730, 120]]} />
      <B x={730} y={90} w={150} h={60} t="Motor" s="variable speed" c={BYP} />
      <B x={350} y={190} w={150} h={46} t="Control board" s="V/f or vector control" fs={11} />
      <L id={id} p={[[500, 213], [615, 213], [615, 160]]} k="sg" dash="4 3" />
      <T x={425} y={60} t="dangerous stored charge" c={WARN} fs={12} a="middle" b />
    </Fig>
  );
}

/* PCB repair: board-level inspection zones. */
export function PcbZones() {
  const id = 'fig-pcb-zones';
  const z: [string, string, number, number, number, number, string][] = [
    ['Power input', 'fuse, MOV, bridge, bulk caps', 30, 40, 220, 110, WARN], ['Switching stage', 'MOSFETs / IGBTs, drivers, transformer', 270, 40, 260, 110, DC],
    ['Regulators', '5 V / 3.3 V rails', 550, 40, 160, 110, AC], ['Controller', 'MCU / DSP, clock, memory', 270, 170, 260, 100, BYP],
    ['I/O and comms', 'relays, opto-isolators, RS485, CAN', 550, 170, 160, 100, SUB], ['Sensing', 'current shunts, voltage dividers', 30, 170, 220, 100, PE],
  ];
  return (
    <Fig id={id} w={740} h={300} title="Where faults are found on a power-electronics board"
      caption="Work from the power input inwards. Check the fuse, varistor and bridge, then the bulk capacitors (bulging, leakage, high ESR), the switching devices (short from drain to source or collector to emitter), and the low-voltage rails the controller needs. A dead controller is often a missing rail, not a failed processor. Handle boards on an ESD-protected bench (IEC 61340-5-1), and discharge the bulk capacitors before measuring.">
      <rect x={10} y={20} width={720} height={270} rx={10} fill="#052e1a" stroke={PE} strokeWidth={1.4} />
      {z.map(([t, s, x, y, w, h, c]) => <B key={t} x={x} y={y} w={w} h={h} t={t} s={s} c={c} fs={12} />)}
    </Fig>
  );
}
