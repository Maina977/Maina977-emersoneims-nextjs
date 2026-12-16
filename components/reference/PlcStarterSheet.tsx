/**
 * Small-PLC reversing starter sheet (owner 2026-12-16: drawings like the example PLC wiring with two contactors and a
 * push-button station, animated; brand-neutral). Original drawings: the PLC's 24 V DC inputs and relay outputs wired
 * to a STOP / FORWARD / REVERSE station, the overload contact and two contactors with hard-wired interlocks; the
 * reversing power circuit; and the ladder program. The animation runs forward for 5 s, then reverse for 5 s.
 */
import { Sheet, Drawing, Tx, Card, Rows, Ticks, Grid, INK, MUTED, L1, L2, L3, STEEL, STEEL3 } from './SheetParts';

const ON = '#fde047', AC = '#dc2626', DC = '#2563eb';

/** Contact on a vertical wire from y to y + 30; nc adds the slash. */
function VContact({ x, y, nc = false, c = INK }: { x: number; y: number; nc?: boolean; c?: string }) {
  return (
    <g stroke={c} strokeWidth={2} fill="none">
      <path d={`M${x},${y} L${x},${y + 8} M${x - 9},${y + 8} L${x + 9},${y + 8} M${x - 9},${y + 22} L${x + 9},${y + 22} M${x},${y + 22} L${x},${y + 30}`} />
      {nc && <path d={`M${x - 12},${y + 26} L${x + 12},${y + 4}`} />}
    </g>
  );
}
/** Push button (actuator bar on the left) on a vertical wire. */
function VButton({ x, y, nc = false }: { x: number; y: number; nc?: boolean }) {
  return <g><VContact x={x} y={y} nc={nc} /><path d={`M${x - 24},${y + 8} L${x - 24},${y + 22} M${x - 24},${y + 15} L${x - 12},${y + 15}`} stroke={nc ? AC : INK} strokeWidth={2.4} /></g>;
}
function Coil({ x, y, t, cls }: { x: number; y: number; t: string; cls?: string }) {
  return (
    <g>
      <rect x={x - 22} y={y} width={44} height={26} fill="#fff" stroke={INK} strokeWidth={2} />
      {cls && <rect x={x - 22} y={y} width={44} height={26} fill="#16a34a" className={cls} />}
      <Tx x={x} y={y + 18} t={t} fs={12} b />
    </g>
  );
}

function Wiring() {
  const id = 'eq-plc';
  const ins: [number, string, string, boolean][] = [[420, 'I1', 'STOP', true], [490, 'I2', 'FWD', false], [560, 'I3', 'REV', false], [630, 'I4', 'OLR 95-96', true]];
  return (
    <Drawing id={id} w={1000} h={600} anim title="Small PLC reversing starter: push buttons, PLC inputs and outputs, contactors and motor"
      caption="Inputs (blue, 24 V DC): the STOP button and the overload relay's 95-96 contact are normally closed, so their inputs are ON while all is well and a broken wire stops the motor; FORWARD and REVERSE are normally open. Outputs (red, 230 V AC): relay outputs Q1 and Q2 switch the contactor coils from the common terminal C. Each coil is also fed through the other contactor's normally-closed 21-22 contact, so even a program fault cannot close both. In the power circuit KM2 swaps L1 and L3, which reverses the motor. The highlight runs forward for 5 s, then reverse for 5 s (in practice, stop between the two).">
      {/* 24 V supply and input bus */}
      <rect x={30} y={30} width={140} height={60} rx={6} fill={STEEL} stroke={INK} />
      <Tx x={100} y={56} t="24 V DC supply" fs={12} b /><Tx x={70} y={80} t="−" fs={14} b /><Tx x={140} y={80} t="+" fs={14} b />
      <path d={`M140,90 L140,125 L640,125`} fill="none" stroke={DC} strokeWidth={2.4} />
      <path d="M70,90 L70,175 L330,175 L330,200" fill="none" stroke={INK} strokeWidth={2.4} />
      <path d="M370,125 L370,200" fill="none" stroke={DC} strokeWidth={2.4} />
      {ins.map(([x, , t, nc]) => (
        <g key={x}>
          <path d={`M${x},125 L${x},140 M${x},170 L${x},200`} stroke={DC} strokeWidth={2.4} />
          <VButton x={x} y={140} nc={nc} />
          <Tx x={x} y={112} t={t} fs={11} b />
        </g>
      ))}
      {/* PLC body */}
      <rect x={290} y={200} width={450} height={140} rx={8} fill="#e5e7eb" stroke={INK} strokeWidth={2} />
      <rect x={300} y={222} width={430} height={10} fill={STEEL3} />
      {[['M', 330], ['L+', 370], ...ins.map(([x, n]) => [n, x] as [string, number]), ['I5', 700]].map(([t, x]) => (
        <g key={t as string}><rect x={(x as number) - 15} y={200} width={30} height={20} fill="#fff" stroke={INK} /><Tx x={x as number} y={214} t={t as string} fs={10} b /></g>
      ))}
      <rect x={470} y={246} width={120} height={44} rx={4} fill="#a7f3d0" stroke={INK} />
      <Tx x={530} y={273} t="RUN" fs={14} b c="#065f46" />
      {ins.map(([x, , , nc]) => <circle key={x} cx={x} cy={238} r={4} fill={nc ? '#16a34a' : '#d1d5db'} />)}
      <circle cx={490} cy={238} r={4} fill="#16a34a" className="eqa-p1" /><circle cx={560} cy={238} r={4} fill="#16a34a" className="eqa-p2" />
      <Tx x={660} y={272} t="Small PLC" fs={13} b /><Tx x={660} y={288} t="24 V DC in, relay out" fs={10} c={MUTED} />
      {[['C', 380], ['Q1', 440], ['Q2', 520]].map(([t, x]) => <g key={t as string}><rect x={(x as number) - 15} y={320} width={30} height={20} fill="#fff" stroke={INK} /><Tx x={x as number} y={334} t={t as string} fs={10} b /></g>)}
      <path d="M380,320 L380,298 L530,298 M440,320 L440,312 L428,302 M520,320 L520,312 L508,302" fill="none" stroke={MUTED} strokeWidth={1.5} />
      {/* output circuit */}
      <Tx x={40} y={360} t="L 230 V" fs={12} b c={AC} a="start" />
      <path d="M40,365 L380,365 L380,340" fill="none" stroke={AC} strokeWidth={2.4} />
      <path d="M440,340 L440,400 M440,430 L440,460 M520,340 L520,400 M520,430 L520,460" fill="none" stroke={AC} strokeWidth={2.4} />
      <VContact x={440} y={400} nc /><VContact x={520} y={400} nc />
      <Tx x={410} y={420} t="KM2 21-22" fs={10} a="end" /><Tx x={550} y={420} t="KM1 21-22" fs={10} a="start" />
      <Coil x={440} y={460} t="KM1" cls="eqa-p1" /><Coil x={520} y={460} t="KM2" cls="eqa-p2" />
      <path d="M440,486 L440,520 M520,486 L520,520 M40,520 L520,520" fill="none" stroke={DC} strokeWidth={2.4} />
      <Tx x={40} y={540} t="N" fs={12} b c={DC} a="start" />
      <path d="M440,340 L440,400" stroke={ON} strokeWidth={1.6} className="eqa-p1" /><path d="M520,340 L520,400" stroke={ON} strokeWidth={1.6} className="eqa-p2" />
      {/* power circuit */}
      {[[800, 'L1', L1], [830, 'L2', L2], [860, 'L3', L3]].map(([x, t, c], i) => (
        <g key={t as string}>
          <Tx x={x as number} y={40} t={t as string} fs={12} b />
          <path d={`M${x},48 L${x},200 M${x},${150 + i * 10} L${(x as number) + 100},${150 + i * 10} L${(x as number) + 100},200`} fill="none" stroke={c as string} strokeWidth={3} />
          <circle cx={x as number} cy={150 + i * 10} r={3.5} fill={INK} />
        </g>
      ))}
      {[800, 830, 860, 900, 930, 960].map((x) => <VContact key={x} x={x} y={200} />)}
      <Tx x={782} y={220} t="KM1" fs={11} b a="end" /><Tx x={972} y={220} t="KM2" fs={11} b a="start" />
      <path d="M800,230 L800,320 M830,230 L830,320 M860,230 L860,320" fill="none" stroke={INK} strokeWidth={3} />
      <path d="M960,230 L960,270 L800,270 M930,230 L930,280 L830,280 M900,230 L900,290 L860,290" fill="none" stroke={INK} strokeWidth={3} />
      {[[800, 270], [830, 280], [860, 290]].map(([x, y]) => <circle key={x} cx={x} cy={y} r={3.5} fill={INK} />)}
      <g className="eqa-p1" fill="none" stroke={ON} strokeWidth={1.6}><path d="M800,60 L800,320 M830,60 L830,320 M860,60 L860,320" className="eqa-flow" /></g>
      <g className="eqa-p2" fill="none" stroke={ON} strokeWidth={1.6}><path d="M800,60 L800,150 L900,150 L900,290 L860,290 L860,320 M830,60 L830,160 L930,160 L930,280 L830,280 L830,320 M860,60 L860,170 L960,170 L960,270 L800,270 L800,320" className="eqa-flow" /></g>
      <rect x={785} y={320} width={90} height={34} fill="#fff" stroke={INK} strokeWidth={2} /><Tx x={830} y={342} t="OLR" fs={12} b />
      <path d="M800,354 L800,380 M830,354 L830,380 M860,354 L860,380" stroke={INK} strokeWidth={3} />
      <circle cx={830} cy={420} r={40} fill="#1e40af" stroke={INK} /><Tx x={830} y={418} t="M" fs={18} b c="#fff" /><Tx x={830} y={436} t="3~" fs={12} c="#dbeafe" />
      <Tx x={830} y={490} t="KM1 forward: L1 L2 L3" fs={11} c={MUTED} /><Tx x={830} y={506} t="KM2 reverse: L3 L2 L1" fs={11} c={MUTED} />
      <g className="eqa-p1"><Tx x={930} y={430} t="FORWARD" fs={14} b c="#16a34a" /></g>
      <g className="eqa-p2"><Tx x={930} y={450} t="REVERSE" fs={14} b c="#ea580c" /></g>
    </Drawing>
  );
}

/** Ladder contact on a horizontal rung, centred at x. */
function HContact({ x, y, nc = false, t, sub }: { x: number; y: number; nc?: boolean; t: string; sub: string }) {
  return (
    <g>
      <rect x={x - 10} y={y - 14} width={20} height={28} fill="#fff" />
      <path d={`M${x - 8},${y - 14} L${x - 8},${y + 14} M${x + 8},${y - 14} L${x + 8},${y + 14}`} stroke={INK} strokeWidth={2.4} />
      {nc && <path d={`M${x - 12},${y + 12} L${x + 12},${y - 12}`} stroke={INK} strokeWidth={2} />}
      <Tx x={x} y={y - 22} t={t} fs={12} b /><Tx x={x} y={y + 30} t={sub} fs={10} c={MUTED} />
    </g>
  );
}
function HCoil({ x, y, t, sub }: { x: number; y: number; t: string; sub: string }) {
  return (
    <g>
      <rect x={x - 14} y={y - 14} width={28} height={28} fill="#fff" />
      <path d={`M${x - 6},${y - 13} A14,14 0 0 0 ${x - 6},${y + 13} M${x + 6},${y - 13} A14,14 0 0 1 ${x + 6},${y + 13}`} fill="none" stroke={INK} strokeWidth={2.4} />
      <Tx x={x} y={y - 22} t={t} fs={12} b /><Tx x={x} y={y + 30} t={sub} fs={10} c={MUTED} />
    </g>
  );
}

function Ladder() {
  const id = 'eq-plcl';
  const rung = (y: number, inp: string, inSub: string, self: string, other: string, cls: string) => (
    <g>
      <path d={`M60,${y} L900,${y} M370,${y} L370,${y + 70} L490,${y + 70} L490,${y}`} fill="none" stroke={INK} strokeWidth={2} />
      <g className={cls} fill="none" stroke={ON} strokeWidth={3}><path d={`M60,${y} L900,${y}`} className="eqa-flow" /></g>
      <HContact x={160} y={y} t="I1" sub="STOP (wired NC)" />
      <HContact x={270} y={y} t="I4" sub="OLR (wired NC)" />
      <HContact x={430} y={y} t={inp} sub={inSub} />
      <HContact x={430} y={y + 70} t={self} sub="seal-in" />
      <HContact x={620} y={y} nc t={other} sub="interlock" />
      <HCoil x={820} y={y} t={self} sub={self === 'Q1' ? 'KM1 forward' : 'KM2 reverse'} />
    </g>
  );
  return (
    <Drawing id={id} w={1000} h={360} anim title="The program: two ladder rungs"
      caption="The program reads the inputs and sets the outputs once every scan. STOP and the overload contact are wired normally closed, so in the program they are normally-open contacts that are made while the input is ON; pressing STOP, a trip or a broken wire all turn the input OFF and drop the output. Each rung latches through its own output (seal-in) and is blocked by the other output (interlock), matching the hard-wired 21-22 interlock. The yellow line shows which rung is true: forward first, then reverse.">
      <line x1={60} y1={40} x2={60} y2={340} stroke={INK} strokeWidth={4} /><line x1={900} y1={40} x2={900} y2={340} stroke={INK} strokeWidth={4} />
      {rung(80, 'I2', 'FWD', 'Q1', 'Q2', 'eqa-p1')}
      {rung(230, 'I3', 'REV', 'Q2', 'Q1', 'eqa-p2')}
      <Tx x={30} y={84} t="1" fs={13} b c={MUTED} /><Tx x={30} y={234} t="2" fs={13} b c={MUTED} />
    </Drawing>
  );
}

export default function PlcStarterSheet() {
  return (
    <Sheet id="plc-reversing-starter" title="Small PLC: wiring a reversing motor starter" sub="Push-button station, PLC inputs and relay outputs, two contactors, and the program">
      <Wiring />
      <Ladder />
      <Grid>
        <Card title="Inputs and outputs" tone="blue">
          <Rows head={['Terminal', 'Wired to', 'Normal state']} rows={[
            ['I1', 'STOP button, normally closed', 'ON'], ['I2', 'FORWARD button, normally open', 'OFF'], ['I3', 'REVERSE button, normally open', 'OFF'],
            ['I4', 'Overload relay 95-96, normally closed', 'ON'], ['Q1', 'KM1 coil via KM2 21-22', 'OFF'], ['Q2', 'KM2 coil via KM1 21-22', 'OFF'],
          ]} />
        </Card>
        <Card title="What happens" tone="green">
          <Rows head={['Action', 'Q1 (KM1)', 'Q2 (KM2)']} rows={[
            ['Press FORWARD', 'ON, latches', 'OFF'], ['Press REVERSE while running forward', 'stays ON', 'blocked'], ['Press STOP', 'OFF', 'OFF'],
            ['Press REVERSE', 'OFF', 'ON, latches'], ['Overload trips', 'OFF', 'OFF'], ['STOP wire breaks', 'OFF', 'OFF'],
          ]} />
        </Card>
        <Card title="Rules" tone="red">
          <Ticks items={[
            'The emergency stop must cut the contactor coils (or the supply) directly, not only through a PLC input.',
            'Interlock reversing contactors twice: in the program and with the 21-22 contacts. A mechanical interlock is better still.',
            'Wire stop and trip contacts normally closed, so a broken wire is a stop, not a start.',
            'Check the output relay rating against the coil: inrush when a contactor closes is several times its holding current.',
            'Inputs are sinking or sourcing: wire the common (M or L+) as the PLC manual shows for its type.',
          ]} />
        </Card>
        <Card title="Fault-finding with the input lights" tone="slate">
          <Ticks items={[
            'I1 and I4 lights should be ON at rest. If either is off, the motor will not start: check the STOP wiring or reset the overload.',
            'Press FORWARD: I2 should light. If it does not, the fault is the button or its wire, not the program.',
            'I2 lights but Q1 does not: look at the program state (STOP, overload, Q2 interlock) or the PLC mode.',
            'Q1 lights but KM1 does not close: measure 230 V at the coil; check the KM2 21-22 contact and the coil itself.',
          ]} />
        </Card>
      </Grid>
    </Sheet>
  );
}
