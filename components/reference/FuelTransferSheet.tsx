/**
 * Automatic diesel fuel transfer sheet (owner 2026-12-18: upgrade /solutions/diesel-automation with animated
 * illustrations of each function: the mechanism and how it is used). Original drawings: reserve tank, duty and
 * standby transfer pumps, flow meter, fail-closed valve, generator base tank with continuous level transmitter and
 * independent high-high switch, leak detection, hard-wired safety chain, touchscreen panel and integration.
 * Every number comes from lib/reference/fuelTransferCalcs.ts (hand-checked in
 * tests/regression/fuel-transfer-sheet-2026-12-18.test.tsx). Server component; CSS animation only (stops for
 * visitors who ask for reduced motion).
 */
import {
  BASE_SETPOINTS, DIESEL_DENSITY, FT_EXAMPLE, RESERVE_SETPOINTS, fuelTransferExample, litresAt, maFromPct,
} from '@/lib/reference/fuelTransferCalcs';
import {
  Sheet, Drawing, Callout, Tx, Card, Formula, Rows, Ticks, Grid, f, Flow,
  INK, STEEL, STEEL3, MUTED,
} from './SheetParts';

const FUEL = '#b45309', SIG = '#2563eb', RUN = '#16a34a', STOP = '#dc2626', WARN = '#f59e0b';
/** Two clean states on a 10 s cycle (ft-a 0-5 s, ft-b 5-10 s; reduced motion shows state b still), gear rotation and
 *  pulses for the flow meter. The shared eqa-p classes leave the other state faintly visible, which overprints labels. */
const GEAR_CSS = `.ft-a{animation:ft-a 10s steps(1,end) infinite}.ft-b{animation:ft-b 10s steps(1,end) infinite}@keyframes ft-a{0%{opacity:1}50%{opacity:0}}@keyframes ft-b{0%{opacity:0}50%{opacity:1}}@media (prefers-reduced-motion:reduce){.ft-a{animation:none;opacity:0}.ft-b{animation:none;opacity:1}}.ft-cw{animation:ft-r 3s linear infinite}.ft-ccw{animation:ft-r 3s linear infinite reverse}@keyframes ft-r{to{transform:rotate(360deg)}}@media (prefers-reduced-motion:reduce){.ft-cw,.ft-ccw{animation:none}}`;

function Pump({ x, y, label, c = '#1e3a8a' }: { x: number; y: number; label: string; c?: string }) {
  return (
    <g>
      <rect x={x - 34} y={y - 11} width={30} height={22} rx={3} fill="#2563eb" stroke={INK} />
      <circle cx={x} cy={y} r={13} fill={c} stroke={INK} strokeWidth={1.5} />
      <path d={`M${x - 6},${y + 7} L${x + 8},${y} L${x - 6},${y - 7} z`} fill="#fff" opacity={0.85} />
      <Tx x={x - 19} y={y + 30} t={label} fs={12} b />
    </g>
  );
}
function Nrv({ x, y }: { x: number; y: number }) {
  return <g><circle cx={x} cy={y} r={8} fill="#fff" stroke={INK} /><path d={`M${x - 5},${y - 5} L${x + 4},${y} L${x - 5},${y + 5}`} fill="none" stroke={INK} strokeWidth={1.5} /></g>;
}
function ValveBody({ x, y, c }: { x: number; y: number; c: string }) {
  return <polygon points={`${x - 11},${y - 8} ${x + 11},${y + 8} ${x + 11},${y - 8} ${x - 11},${y + 8}`} fill={c} stroke={INK} strokeWidth={1.4} />;
}
function Inst({ x, y, t }: { x: number; y: number; t: string }) {
  return <g><circle cx={x} cy={y} r={15} fill="#fff" stroke={SIG} strokeWidth={2} /><Tx x={x} y={y + 4} t={t} fs={11} b c={SIG} /></g>;
}
function Lamp({ x, y, c, t, blink = false }: { x: number; y: number; c: string; t: string; blink?: boolean }) {
  return <g><circle cx={x} cy={y} r={9} fill={c} stroke={INK} className={blink ? 'eqa-blink' : undefined} /><Tx x={x + 15} y={y + 4} t={t} fs={11} a="start" /></g>;
}

/* ── 1. The whole system, one automatic cycle ─────────────────────────────────────────────────── */
function SystemDrawing({ x }: { x: ReturnType<typeof fuelTransferExample> }) {
  const id = 'eq-ft-system';
  const T0 = 120, T1 = 250, H = T1 - T0; // base tank inner top/bottom
  const lv = (p: number) => T1 - (H * p) / 100;
  const fill = 'M300,432 L340,432 M372,432 L392,432 L392,392 L420,392 M440,392 L470,392 M486,392 L520,392 L520,300 L560,300 M600,300 L640,300 M662,300 L690,300 L690,140 L700,140';
  const phases: [string, number, string, string][] = [
    ['eqa-q1', 35, '1 · Base tank falls to 35 % (350 L): the PLC requests a transfer', STOP],
    ['eqa-q2', 52, '2 · Interlocks healthy: XV opens, its open position is confirmed, duty pump P1 starts', RUN],
    ['eqa-q3', 68, '3 · The flow meter counts the litres; the PLC watches flow and pressure', RUN],
    ['eqa-q4', 80, `4 · 80 % (800 L): P1 stops, XV closes; ${f(x.transferredL, 0)} L recorded; next cycle P2 is duty`, STOP],
  ];
  return (
    <Drawing id={id} w={1000} h={560} anim title="Automatic fuel transfer, animated: one filling cycle from 350 L to 800 L"
      caption={<>Conceptual arrangement. The reserve tank feeds two transfer pumps (duty P1, standby P2) through a filter and water separator; each pump has a non-return valve. Fuel then passes the flow meter (FM) and the normally closed automatic valve (XV, fail-closed, with position feedback) into the generator base tank. The continuous level transmitter (LT) tells the PLC the level; the independent high-high switch (HH) and the low-low switches (LL) are separate from it. The animation runs the four steps of one cycle: the yellow dashes show fuel moving. While the set runs it keeps drawing fuel from the base tank, so the pump must deliver more than the engine burns. The overflow returns fuel to the reserve tank by gravity only if the base tank stands above the reserve tank; otherwise the high-high trip is the protection.</>}>
      <line x1={10} y1={480} x2={990} y2={480} stroke={INK} strokeWidth={2} />
      {/* reserve tank in its bund */}
      <polyline points="22,330 22,480 318,480 318,330" fill="none" stroke={STEEL3} strokeWidth={6} />
      <rect x={40} y={350} width={250} height={110} rx={48} fill={STEEL} stroke={INK} strokeWidth={1.8} />
      <rect x={48} y={392} width={234} height={62} rx={28} fill={FUEL} opacity={0.35} />
      <Tx x={165} y={384} t={`Reserve tank ${f(FT_EXAMPLE.reserveTankL, 0)} L`} fs={14} b />
      <line x1={110} y1={350} x2={110} y2={318} stroke={SIG} strokeWidth={2} /><Inst x={110} y={303} t="LT" />
      <line x1={200} y1={350} x2={200} y2={318} stroke={SIG} strokeWidth={2} /><Inst x={200} y={303} t="LL" />
      <rect x={292} y={466} width={20} height={10} fill="#a855f7" stroke={INK} /><Tx x={302} y={500} t="LD-1" fs={11} b />
      {/* suction, filter, pumps */}
      <path d="M290,432 L340,432" stroke={FUEL} strokeWidth={4} fill="none" />
      <rect x={340} y={418} width={32} height={30} rx={4} fill="#fef3c7" stroke={INK} />
      <Tx x={356} y={470} t="Filter /" fs={11} /><Tx x={356} y={483} t="separator" fs={11} />
      <path d="M372,432 L392,432 L392,392 L420,392 M392,432 L392,452 L420,452" stroke={FUEL} strokeWidth={4} fill="none" />
      <Pump x={454} y={392} label="P1 duty" /><Pump x={454} y={452} label="P2 standby" />
      <path d="M440,392 L470,392 M440,452 L470,452" stroke={FUEL} strokeWidth={4} fill="none" />
      <Nrv x={478} y={392} /><Nrv x={478} y={452} />
      <path d="M486,392 L520,392 M486,452 L520,452 L520,300" stroke={FUEL} strokeWidth={4} fill="none" />
      {/* relief back to the reserve tank */}
      <path d="M520,346 L548,346 L548,262 L250,262 L250,350" stroke={FUEL} strokeWidth={2} strokeDasharray="4 4" fill="none" />
      <Tx x={398} y={256} t="pressure relief back to the reserve tank" fs={11} c={MUTED} />
      <circle cx={520} cy={330} r={9} fill="#fff" stroke={INK} /><Tx x={506} y={334} t="PS" fs={10} b a="end" />
      {/* flow meter, valve, riser */}
      <path d="M520,300 L560,300" stroke={FUEL} strokeWidth={4} fill="none" />
      <rect x={560} y={286} width={40} height={28} rx={6} fill="#e0f2fe" stroke={INK} /><Tx x={580} y={305} t="FM" fs={12} b />
      <path d="M600,300 L640,300 M662,300 L690,300 L690,140 L700,140" stroke={FUEL} strokeWidth={4} fill="none" />
      <g className="eqa-q1"><ValveBody x={651} y={300} c={STOP} /></g>
      <g className="eqa-q2"><ValveBody x={651} y={300} c={RUN} /></g>
      <g className="eqa-q3"><ValveBody x={651} y={300} c={RUN} /></g>
      <g className="eqa-q4"><ValveBody x={651} y={300} c={STOP} /></g>
      <rect x={643} y={270} width={16} height={14} fill="#fff" stroke={INK} /><Tx x={651} y={264} t="XV · NC" fs={11} b />
      {/* overflow */}
      <path d="M700,126 L620,126 L620,240 L282,240 L282,350" stroke={FUEL} strokeWidth={3} strokeDasharray="9 6" fill="none" />
      <Tx x={450} y={234} t="overflow (gravity, only if the base tank is higher)" fs={11} c={MUTED} />
      {/* generator on its base tank */}
      <rect x={700} y={40} width={210} height={78} rx={6} fill="#166534" stroke={INK} strokeWidth={1.6} />
      {[0, 1, 2, 3].map((k) => <line key={k} x1={716} y1={56 + k * 14} x2={800} y2={56 + k * 14} stroke="#4ade80" strokeWidth={2} />)}
      <Tx x={858} y={84} t="Generating set" fs={12} b c="#fff" />
      <rect x={700} y={T0} width={210} height={H} fill={STEEL} stroke={INK} strokeWidth={2} />
      {phases.map(([cls, p]) => <g key={cls} className={cls}><rect x={702} y={lv(p)} width={206} height={T1 - lv(p)} fill={FUEL} opacity={0.4} /></g>)}
      <Tx x={820} y={T0 + 50} t={`Base tank ${f(FT_EXAMPLE.baseTankL, 0)} L`} fs={13} b />
      {/* level marks */}
      {[90, 80, 35, 20].map((p) => <g key={p}><line x1={910} y1={lv(p)} x2={924} y2={lv(p)} stroke={INK} /><Tx x={928} y={lv(p) + 4} t={`${p} %`} fs={11} a="start" /></g>)}
      <line x1={730} y1={T0 + 34} x2={730} y2={T1 - 6} stroke={SIG} strokeWidth={2} /><Inst x={730} y={T0 + 20} t="LT" />
      <rect x={868} y={lv(90) - 4} width={12} height={8} fill="#facc15" stroke={INK} /><Tx x={862} y={lv(90) + 4} t="HH" fs={10} b a="end" />
      <rect x={868} y={lv(20) - 4} width={12} height={8} fill="#facc15" stroke={INK} /><Tx x={862} y={lv(20) + 4} t="LL" fs={10} b a="end" />
      <rect x={700} y={T1 + 2} width={210} height={8} fill="#a855f7" opacity={0.25} /><rect x={890} y={T1 + 2} width={18} height={8} fill="#a855f7" stroke={INK} /><Tx x={940} y={T1 + 12} t="LD-2" fs={11} b a="start" />
      {/* engine draws fuel all the time */}
      <path d="M860,124 L860,100" stroke={FUEL} strokeWidth={3} fill="none" />
      <Flow c="#fff" w={1.4} d="M860,124 L860,100" reverse />
      {/* moving fuel while transferring */}
      <g className="eqa-q2"><Flow d={fill} w={2} /></g>
      <g className="eqa-q3"><Flow d={fill} w={2} /></g>
      {/* control panel and signals */}
      <rect x={630} y={372} width={350} height={150} rx={8} fill="#f8fafc" stroke={INK} strokeWidth={1.6} />
      <Tx x={805} y={394} t="Control panel: PLC · HMI · safety relay" fs={13} b />
      <path d="M882,236 L975,236 L975,372 M580,286 L580,272 L612,272 L612,350 L700,350 L700,372 M659,277 L690,277 M110,288 L110,280 L60,280 L60,520 L630,520 M302,476 L302,510 L630,510 M520,321 L560,321 L560,365 L640,365 L640,372" stroke={SIG} strokeWidth={1.4} strokeDasharray="5 4" fill="none" />
      {phases.map(([cls, , t, c]) => <g key={cls} className={cls}>
        <Tx x={20} y={30} t={t} fs={14} b c={c} a="start" />
        <rect x={648} y={406} width={314} height={100} rx={6} fill="#0f172a" />
        <Tx x={664} y={432} t={cls === 'eqa-q1' ? 'BASE 350 L · TRANSFER REQUESTED' : cls === 'eqa-q4' ? 'BASE 800 L · TRANSFER COMPLETE' : 'TRANSFER IN PROGRESS'} fs={12} b c="#fde047" a="start" />
        <Tx x={664} y={456} t={cls === 'eqa-q2' || cls === 'eqa-q3' ? `P1 RUN · ${f(FT_EXAMPLE.pumpLpm, 0)} L/min · XV OPEN` : 'P1 OFF · P2 OFF · XV CLOSED'} fs={12} c="#e2e8f0" a="start" />
        <Tx x={664} y={480} t={cls === 'eqa-q4' ? `Recorded this cycle: ${f(x.transferredL, 0)} L` : cls === 'eqa-q1' ? 'Checking interlocks…' : 'Flow meter counting…'} fs={12} c="#e2e8f0" a="start" />
      </g>)}
      <Callout id={id} x={430} y={384} tx={440} ty={318} t={'Duty / standby\npumps'} a="end" />
      <Callout id={id} x={478} y={400} tx={530} ty={432} t={'Non-return\nvalves'} />
    </Drawing>
  );
}

/* ── 2. Duty and standby: a pump fault, and what is NOT a pump fault ──────────────────────────── */
function StandbyDrawing() {
  const id = 'eq-ft-standby';
  const branch = (y: number) => `M120,${y} L200,${y} M262,${y} L330,${y} M346,${y} L420,${y}`;
  return (
    <Drawing id={id} w={1000} h={430} anim title="Duty and standby pumps, animated: the duty pump trips, the standby takes over"
      caption={<>For 5 s the duty pump P1 runs. Then its motor-protection breaker trips (an overload): the PLC switches P1 off, holds it out of service, raises an alarm naming the failed pump, and starts the standby pump P2, which carries the transfer on to the stop level. The fault stays in the alarm history until someone resets it. The PLC also swaps duty and standby after every good cycle so both pumps share the hours. A leak, a blocked or closed line, an overfill or a sensor failure is common to both pumps, so it stops the whole transfer instead of starting the standby pump.</>}>
      <style>{GEAR_CSS}</style>
      {/* headers */}
      <path d="M60,215 L120,215 M120,140 L120,290 M420,140 L420,290 M420,215 L560,215" stroke={FUEL} strokeWidth={4} fill="none" />
      <Tx x={70} y={204} t="from reserve" fs={11} c={MUTED} a="start" /><Tx x={500} y={204} t="to flow meter" fs={11} c={MUTED} />
      {[140, 290].map((y) => <path key={y} d={branch(y)} stroke={FUEL} strokeWidth={4} fill="none" />)}
      <Pump x={240} y={140} label="P1" /><Pump x={240} y={290} label="P2" />
      <Nrv x={338} y={140} /><Nrv x={338} y={290} />
      <g className="ft-a"><Flow d={`${branch(140)} M60,215 L120,215 L120,140 M420,140 L420,215 L560,215`} w={2} /></g>
      <g className="ft-b"><Flow d={`${branch(290)} M60,215 L120,215 L120,290 M420,290 L420,215 L560,215`} w={2} /></g>
      {/* motor feeders */}
      <rect x={600} y={40} width={370} height={350} rx={8} fill="#f8fafc" stroke={INK} strokeWidth={1.6} />
      <Tx x={785} y={64} t="Motor feeders in the panel" fs={13} b />
      {([['P1', 120], ['P2', 270]] as const).map(([p, y]) => (
        <g key={p}>
          <rect x={620} y={y - 30} width={80} height={44} rx={4} fill="#fff" stroke={INK} /><Tx x={660} y={y - 4} t={`MPCB ${p}`} fs={11} b />
          <rect x={720} y={y - 30} width={80} height={44} rx={4} fill="#fff" stroke={INK} /><Tx x={760} y={y - 4} t={`K-${p}`} fs={11} b />
          <path d={`M700,${y - 8} L720,${y - 8} M800,${y - 8} L830,${y - 8}`} stroke={INK} strokeWidth={2} />
        </g>
      ))}
      <g className="ft-a">
        <Lamp x={845} y={112} c={RUN} t="P1 RUNNING" /><Lamp x={845} y={262} c="#cbd5e1" t="P2 READY" />
        <Tx x={620} y={352} t="0 – 5 s: P1 duty, normal flow" fs={13} b c={RUN} a="start" />
      </g>
      <g className="ft-b">
        <rect x={622} y={92} width={76} height={40} rx={4} fill={STOP} opacity={0.25} />
        <Tx x={660} y={150} t="TRIPPED" fs={12} b c={STOP} />
        <Lamp x={845} y={112} c={STOP} t="P1 FAULT" blink /><Lamp x={845} y={262} c={RUN} t="P2 RUNNING" />
        <Tx x={620} y={352} t="5 – 10 s: P1 overload, P2 takes over" fs={13} b c="#ea580c" a="start" />
        <line x1={222} y1={122} x2={258} y2={158} stroke={STOP} strokeWidth={4} /><line x1={258} y1={122} x2={222} y2={158} stroke={STOP} strokeWidth={4} />
      </g>
      <Tx x={620} y={378} t="A common fault (leak, blockage, overfill) stops both pumps." fs={12} c={MUTED} a="start" />
      <Callout id={id} x={338} y={148} tx={330} ty={60} t={'Non-return valve stops\nback-flow through the idle pump'} a="middle" />
    </Drawing>
  );
}

/* ── 3. Level measurement and the hard-wired overfill / dry-run chain ──────────────────────────── */
function ProtectionDrawing() {
  const id = 'eq-ft-protect';
  const T0 = 70, T1 = 370, H = T1 - T0;
  const lv = (p: number) => T1 - (H * p) / 100;
  const chain = 'M470,90 L520,90 M560,90 L610,90 M650,90 L700,90 M740,90 L790,90 L790,150';
  return (
    <Drawing id={id} w={1000} h={470} anim title="Overfill and dry-running protection, animated: the high-high switch trips the safety chain"
      caption={<>Left: the base tank. The continuous transmitter (4–20 mA) gives the PLC the level for normal start and stop; the high-high float switch (HH, 90 %) is a separate device wired into a safety chain together with the emergency stop and the reserve tank's low-low switch (10 %, dry-running). The chain holds the safety relay KS in; KS's contacts feed the pump contactors and the valve coil. For 5 s the level is normal and the chain is healthy (yellow). Then the level reaches 90 %: the HH contact opens, KS drops out, both pumps stop and the valve closes even if the PLC or the transmitter has failed, and the siren sounds. Reset is manual, after the cause is found.</>}>
      <style>{GEAR_CSS}</style>
      <rect x={60} y={T0} width={200} height={H} fill={STEEL} stroke={INK} strokeWidth={2} />
      <g className="ft-a"><rect x={62} y={lv(60)} width={196} height={T1 - lv(60)} fill={FUEL} opacity={0.4} /></g>
      <g className="ft-b"><rect x={62} y={lv(90)} width={196} height={T1 - lv(90)} fill={FUEL} opacity={0.4} /></g>
      <Tx x={160} y={T0 - 12} t="Base tank" fs={14} b />
      {BASE_SETPOINTS.map((s) => <g key={s.pct}><line x1={260} y1={lv(s.pct)} x2={280} y2={lv(s.pct)} stroke={INK} /><Tx x={286} y={lv(s.pct) + 4} t={`${s.pct} % · ${f(maFromPct(s.pct), 1)} mA`} fs={11} a="start" /></g>)}
      <line x1={110} y1={T0} x2={110} y2={T1 - 8} stroke={SIG} strokeWidth={3} /><Inst x={110} y={T0} t="LT" />
      <line x1={210} y1={T0} x2={210} y2={lv(90)} stroke={INK} strokeWidth={2} /><rect x={200} y={lv(90) - 6} width={20} height={12} fill="#facc15" stroke={INK} />
      <Tx x={210} y={lv(90) + 26} t="HH" fs={11} b />
      {/* safety chain */}
      <rect x={430} y={40} width={540} height={400} rx={8} fill="#f8fafc" stroke={INK} strokeWidth={1.6} />
      <Tx x={700} y={62} t="Hard-wired safety chain (24 V DC)" fs={13} b />
      <Tx x={450} y={94} t="+24 V" fs={11} b a="start" />
      {([['E-STOP', 520], ['HH base', 610], ['LL reserve', 700]] as const).map(([t, x]) => (
        <g key={t}>
          <rect x={x} y={76} width={40} height={28} rx={3} fill="#fff" stroke={INK} />
          <Tx x={x + 20} y={124} t={t} fs={11} b />
        </g>
      ))}
      <g className="ft-a"><line x1={524} y1={90} x2={556} y2={90} stroke={INK} strokeWidth={3} /><line x1={614} y1={90} x2={646} y2={90} stroke={INK} strokeWidth={3} /><line x1={704} y1={90} x2={736} y2={90} stroke={INK} strokeWidth={3} /><Flow d={chain} w={2.4} /></g>
      <g className="ft-b"><line x1={524} y1={90} x2={556} y2={90} stroke={INK} strokeWidth={3} /><line x1={614} y1={90} x2={642} y2={78} stroke={STOP} strokeWidth={3} /><line x1={704} y1={90} x2={736} y2={90} stroke={INK} strokeWidth={3} /></g>
      <path d={chain} stroke={INK} strokeWidth={1.5} fill="none" />
      <circle cx={790} cy={170} r={20} fill="#fff" stroke={INK} strokeWidth={2} /><Tx x={790} y={175} t="KS" fs={12} b />
      <path d="M790,190 L790,210" stroke={INK} strokeWidth={1.5} /><Tx x={810} y={214} t="0 V" fs={11} a="start" />
      {([['K-P1 coil', 280], ['K-P2 coil', 330], ['XV coil', 380]] as const).map(([t, y]) => (
        <g key={t}>
          <path d={`M470,${y} L560,${y} M600,${y} L700,${y}`} stroke={INK} strokeWidth={1.5} fill="none" />
          <rect x={560} y={y - 12} width={40} height={24} rx={3} fill="#fff" stroke={INK} /><Tx x={580} y={y + 4} t="KS" fs={10} b />
          <circle cx={720} cy={y} r={14} fill="#fff" stroke={INK} /><Tx x={746} y={y + 4} t={t} fs={11} a="start" />
        </g>
      ))}
      <Tx x={450} y={250} t="KS contacts in series with every output:" fs={12} c={MUTED} a="start" />
      <g className="ft-a">
        {[280, 330, 380].map((y) => <line key={y} x1={564} y1={y} x2={596} y2={y} stroke={INK} strokeWidth={3} />)}
        <Lamp x={830} y={300} c={RUN} t="Safety chain healthy" />
        <Tx x={60} y={430} t="0 – 5 s: level 60 %, transfer allowed" fs={13} b c={RUN} a="start" />
      </g>
      <g className="ft-b">
        {[280, 330, 380].map((y) => <line key={y} x1={564} y1={y} x2={592} y2={y - 10} stroke={STOP} strokeWidth={3} />)}
        <Lamp x={830} y={300} c={STOP} t="OVERFILL: siren" blink />
        <Tx x={60} y={430} t="5 – 10 s: level 90 %, HH opens: pumps and valve off" fs={13} b c={STOP} a="start" />
      </g>
    </Drawing>
  );
}

/* ── 4. Leak detection ───────────────────────────────────────────────────────────────────────── */
function LeakDrawing() {
  const id = 'eq-ft-leak';
  return (
    <Drawing id={id} w={1000} h={380} anim title="Diesel leak detection, animated: a pump seal weeps into the drip tray"
      caption={<>Sensors sit at the low points where leaked fuel collects: the sump of the reserve tank's bund (LD-1) and the drip tray under the pump set (LD-2), with one under the base tank if it has a containment tray. For 5 s all is dry. Then a pump seal weeps: diesel runs into the tray and reaches LD-2. A leak is never a pump fault: the PLC stops both pumps, closes the valve, sounds the alarm and names the sensor; transfer stays locked out until the leak is cleaned and the alarm is reset. Outdoors, choose a sensor that tells diesel from rainwater, or rain in the bund gives false alarms.</>}>
      <style>{GEAR_CSS}</style>
      <line x1={10} y1={330} x2={990} y2={330} stroke={INK} strokeWidth={2} />
      {/* bund + tank */}
      <polyline points="40,200 40,330 420,330 420,200" fill="none" stroke={STEEL3} strokeWidth={6} />
      <rect x={70} y={210} width={320} height={100} rx={46} fill={STEEL} stroke={INK} strokeWidth={1.8} />
      <Tx x={230} y={266} t="Reserve tank in its bund" fs={13} b />
      <path d="M380,330 L380,346 L410,346 L410,330" fill="#e2e8f0" stroke={INK} /><rect x={386} y={334} width={18} height={10} fill="#a855f7" stroke={INK} />
      <Tx x={396} y={366} t="LD-1 (bund sump)" fs={11} b />
      {/* pump skid with drip tray */}
      <rect x={520} y={300} width={300} height={22} rx={3} fill="#e5e7eb" stroke={INK} />
      <Pump x={640} y={268} label="" /><Pump x={760} y={268} label="" />
      <path d="M470,268 L606,268 M654,268 L726,268 M774,268 L860,268" stroke={FUEL} strokeWidth={4} fill="none" />
      <rect x={790} y={304} width={20} height={14} fill="#a855f7" stroke={INK} /><Tx x={800} y={350} t="LD-2 (drip tray)" fs={11} b />
      <g className="ft-a"><Lamp x={600} y={60} c={RUN} t="No leak" /><Tx x={600} y={100} t="0 – 5 s: dry" fs={13} b c={RUN} a="start" /></g>
      <g className="ft-b">
        {[0, 1, 2].map((k) => <ellipse key={k} cx={648 + k * 3} cy={286 + k * 6} rx={3} ry={4} fill={FUEL} className="eqa-blink" />)}
        <rect x={600} y={310} width={210} height={10} fill={FUEL} opacity={0.6} />
        <Lamp x={600} y={60} c={STOP} t="LEAK LD-2: transfer locked out" blink />
        <Tx x={600} y={100} t="5 – 10 s: seal leak, both pumps stop" fs={13} b c={STOP} a="start" />
      </g>
      <Callout id={id} x={652} y={282} tx={520} ty={180} t={'Mechanical seal\nweeping'} a="end" />
    </Drawing>
  );
}

/* ── 5. How the flow meter measures litres ────────────────────────────────────────────────────── */
function MeterDrawing({ x }: { x: ReturnType<typeof fuelTransferExample> }) {
  const id = 'eq-ft-meter';
  return (
    <Drawing id={id} w={1000} h={380} anim title="Oval-gear flow meter, animated: each turn passes a fixed volume and sends pulses"
      caption={<>A positive-displacement (oval-gear) meter. The two oval gears mesh; fuel pressure turns them, and each turn carries a fixed volume trapped between gear and housing from inlet to outlet, so the turns count litres directly. A magnet in a gear passes a sensor, which sends pulses to the PLC. The PLC divides the pulses by the meter's K-factor (pulses per litre, from its calibration certificate) to get litres, logs each transfer, and compares the flow with what the pump should give: no pulses while a pump runs means no flow.</>}>
      <style>{GEAR_CSS}</style>
      <path d="M40,190 L190,190 M410,190 L560,190" stroke={FUEL} strokeWidth={10} fill="none" />
      <Flow d="M40,190 L190,190 M410,190 L560,190" w={2.4} />
      <rect x={190} y={70} width={220} height={240} rx={110} fill="#e0f2fe" stroke={INK} strokeWidth={2.4} />
      {/* oval gears mesh with their centres a + b apart (70 + 40 = 110), one turned 90° to the other */}
      <g className="ft-cw" style={{ transformOrigin: '300px 125px' }}>
        <ellipse cx={300} cy={125} rx={70} ry={40} fill="#94a3b8" stroke={INK} strokeWidth={2} />
        <circle cx={350} cy={125} r={7} fill={STOP} stroke={INK} />
      </g>
      <g className="ft-ccw" style={{ transformOrigin: '300px 235px' }}>
        <ellipse cx={300} cy={235} rx={40} ry={70} fill="#cbd5e1" stroke={INK} strokeWidth={2} />
      </g>
      <circle cx={300} cy={125} r={6} fill={INK} /><circle cx={300} cy={235} r={6} fill={INK} />
      <rect x={292} y={44} width={16} height={22} fill="#fff" stroke={INK} /><Tx x={300} y={36} t="pulse sensor" fs={11} b />
      {/* pulse train */}
      <path d="M308,55 L600,55 L600,100 L620,100" stroke={SIG} strokeWidth={1.5} fill="none" />
      <Flow d="M308,55 L600,55 L600,100 L620,100" c="#93c5fd" w={2.2} />
      <path d="M620,120 L640,120 L640,80 L660,80 L660,120 L680,120 L680,80 L700,80 L700,120 L720,120 L720,80 L740,80 L740,120 L760,120 L760,80 L780,80 L780,120 L800,120" stroke={SIG} strokeWidth={3} fill="none" />
      <Tx x={710} y={146} t="pulses to the PLC counter" fs={12} c={SIG} />
      <rect x={610} y={180} width={360} height={130} rx={8} fill="#0f172a" />
      <Tx x={630} y={212} t="litres = pulses ÷ K" fs={15} b c="#fde047" a="start" />
      <Tx x={630} y={244} t={`${f(x.pulses, 0)} pulses ÷ ${FT_EXAMPLE.kFactor} pulses/L`} fs={13} c="#e2e8f0" a="start" />
      <Tx x={630} y={272} t={`= ${f(x.transferredL, 1)} L this cycle`} fs={13} b c="#e2e8f0" a="start" />
      <Callout id={id} x={356} y={125} tx={470} ty={110} t={'Magnet in the gear'} />
      <Callout id={id} x={240} y={240} tx={100} ty={300} t={'Oval gears turn\nin opposite directions'} a="start" />
    </Drawing>
  );
}

/* ── 6. Touchscreen panel and integration ─────────────────────────────────────────────────────── */
function PanelDrawing({ x }: { x: ReturnType<typeof fuelTransferExample> }) {
  const id = 'eq-ft-panel';
  const bar = (x0: number, label: string, pct: number, litres: string) => (
    <g>
      <rect x={x0} y={100} width={40} height={130} fill="#1e293b" stroke="#64748b" />
      <rect x={x0} y={230 - 1.3 * pct} width={40} height={1.3 * pct} fill={FUEL} />
      <Tx x={x0 + 20} y={250} t={label} fs={11} b c="#e2e8f0" />
      <Tx x={x0 + 20} y={266} t={litres} fs={11} c="#fde047" />
    </g>
  );
  return (
    <Drawing id={id} w={1000} h={470} anim title="Local touchscreen panel and integration with the generator controller or building management system"
      caption={<>The panel front: a 7-inch touchscreen shows the litres in both tanks, pump status, live flow, the transfer log and active alarms; below it the MAN–OFF–AUTO selector, pump push-buttons, lamps, the latching emergency stop and the reset button, with a siren and beacon on top. The panel sits outside any hazardous zone around the tanks. Right: integration. Volt-free contacts give the generator controller simple signals it can act on or display (transfer fault, base tank low, leak), and a Modbus link (RTU or TCP) gives the building management system every level, flow, counter and alarm. The moving dots show data on the link.</>}>
      <rect x={40} y={30} width={420} height={420} rx={10} fill="#e5e7eb" stroke={INK} strokeWidth={2} />
      <rect x={210} y={14} width={80} height={16} rx={4} fill="#9ca3af" stroke={INK} /><circle cx={250} cy={14} r={8} fill={WARN} stroke={INK} className="eqa-blink" />
      <rect x={70} y={60} width={360} height={240} rx={6} fill="#0f172a" stroke={INK} strokeWidth={2} />
      <Tx x={84} y={84} t="FUEL TRANSFER · AUTO" fs={13} b c="#fde047" a="start" />
      {bar(100, 'BASE', 80, `${f(x.stopL, 0)} L`)}
      {bar(170, 'RESERVE', 64.5, `${f(litresAt(FT_EXAMPLE.reserveTankL, 64.5), 0)} L`)}
      <Tx x={240} y={116} t="P1  STANDBY (next duty)" fs={12} c="#e2e8f0" a="start" />
      <Tx x={240} y={140} t="P2  READY" fs={12} c="#e2e8f0" a="start" />
      <Tx x={240} y={164} t="Flow  0.0 L/min" fs={12} c="#e2e8f0" a="start" />
      <Tx x={240} y={188} t={`Last transfer  ${f(x.transferredL, 0)} L`} fs={12} c="#e2e8f0" a="start" />
      <Tx x={240} y={212} t="Alarms  none active" fs={12} c="#4ade80" a="start" />
      <Tx x={240} y={236} t="Log · Trends · Setpoints" fs={11} c="#94a3b8" a="start" />
      {/* controls */}
      <circle cx={110} cy={350} r={24} fill="#fff" stroke={INK} strokeWidth={2} /><line x1={110} y1={350} x2={128} y2={334} stroke={INK} strokeWidth={5} strokeLinecap="round" />
      <Tx x={110} y={392} t="MAN · OFF · AUTO" fs={11} b />
      {[[190, RUN, 'P1'], [240, RUN, 'P2']].map(([cx, c, t]) => <g key={t as string}><circle cx={cx as number} cy={350} r={16} fill={c as string} stroke={INK} /><Tx x={cx as number} y={392} t={t as string} fs={11} b /></g>)}
      <circle cx={300} cy={350} r={11} fill={WARN} stroke={INK} /><Tx x={300} y={392} t="Reserve low" fs={10} />
      <circle cx={380} cy={350} r={28} fill={STOP} stroke={INK} strokeWidth={2} /><circle cx={380} cy={350} r={36} fill="none" stroke="#facc15" strokeWidth={8} />
      <Tx x={380} y={406} t="EMERGENCY STOP" fs={10} b />
      <rect x={180} y={410} width={60} height={24} rx={4} fill="#1d4ed8" stroke={INK} /><Tx x={210} y={427} t="RESET" fs={10} b c="#fff" />
      {/* integration */}
      <rect x={620} y={60} width={330} height={110} rx={8} fill="#166534" stroke={INK} />
      <Tx x={785} y={96} t="Generator controller" fs={14} b c="#fff" />
      <Tx x={785} y={122} t="inputs: transfer fault · base tank low · leak" fs={11} c="#dcfce7" />
      <Tx x={785} y={142} t="output: generator running (optional)" fs={11} c="#dcfce7" />
      <rect x={620} y={300} width={330} height={110} rx={8} fill="#1e3a8a" stroke={INK} />
      <Tx x={785} y={336} t="Building management system" fs={14} b c="#fff" />
      <Tx x={785} y={362} t="levels · flow · litres log · pump hours · alarms" fs={11} c="#dbeafe" />
      <path d="M460,140 L620,140" stroke={INK} strokeWidth={2} fill="none" /><Tx x={540} y={130} t="volt-free contacts" fs={11} c={MUTED} />
      <path d="M460,350 L620,350" stroke={SIG} strokeWidth={3} fill="none" /><Tx x={540} y={340} t="Modbus RTU / TCP" fs={11} c={SIG} />
      <Flow d="M460,350 L620,350" c="#60a5fa" w={2} />
      <Flow d="M620,358 L460,358" c="#93c5fd" w={1.4} />
      <Callout id={id} x={430} y={180} tx={560} ty={230} t={'7-inch touchscreen'} />
    </Drawing>
  );
}

export default function FuelTransferSheet() {
  const e = FT_EXAMPLE;
  const x = fuelTransferExample();
  return (
    <Sheet id="fuel-transfer" title="Automatic diesel fuel transfer: reserve tank to generator base tank" sub="How each function works, how it is used, and the sizing behind it">
      <SystemDrawing x={x} />
      <Grid>
        <Card title="What the system does" tone="blue">
          <Ticks items={[
            'Transfers fuel automatically from the reserve tank as the generator base tank level falls, and stops at the set level.',
            'Starts the standby pump automatically if the duty pump has a fault of its own.',
            'Shows the litres in both tanks continuously and records every litre transferred.',
            'Detects diesel leaks; protects against overfilling and against running the pumps dry.',
            'Sounds and shows alarms; runs in manual or automatic mode with safety interlocks.',
            'Local touchscreen; links to the generator controller or the building management system.',
          ]} />
        </Card>
        <Card title="Sequence of operation (automatic)" tone="slate">
          <ol className="list-decimal space-y-1 pl-5">
            <li>The PLC watches both levels, the leak sensors, the supply and the pump condition.</li>
            <li>Base tank falls to {BASE_SETPOINTS[2].pct} % ({f(x.startL, 0)} L): a transfer is requested.</li>
            <li>Interlocks checked: reserve above {RESERVE_SETPOINTS[2].pct} %, no leak, no overfill, emergency stop healthy, transmitters healthy. If any fails: no transfer, alarm.</li>
            <li>The valve XV opens and its open position is confirmed; then the duty pump starts.</li>
            <li>The flow meter must show flow within a set time; the PLC logs the litres and watches the pressure.</li>
            <li>At {BASE_SETPOINTS[1].pct} % ({f(x.stopL, 0)} L) the pump stops and the valve closes; duty passes to the other pump.</li>
            <li>Back to monitoring.</li>
          </ol>
        </Card>
      </Grid>
      <StandbyDrawing />
      <ProtectionDrawing />
      <Grid>
        <Card title="Base tank setpoints (commissioning values)" tone="amber">
          <Rows head={['Level', 'Litres', 'Signal', 'Action']} rows={BASE_SETPOINTS.map((s) => [`${s.pct} %`, f(litresAt(e.baseTankL, s.pct), 0), `${f(maFromPct(s.pct), 1)} mA`, s.action])} />
          <p>Between {f(x.startL, 0)} L and {f(x.stopL, 0)} L is the normal band: the gap between start and stop (the hysteresis) stops the pump cycling. A transmitter signal below 3.6 mA or above 21 mA means a failed transmitter or wire: automatic transfer is inhibited and an alarm is raised.</p>
        </Card>
        <Card title="Reserve tank setpoints" tone="amber">
          <Rows head={['Level', 'Litres', 'Action']} rows={RESERVE_SETPOINTS.map((s) => [`${s.pct} %`, f(litresAt(e.reserveTankL, s.pct), 0), s.action])} />
          <p>Set the percentages on the <em>usable</em> capacity, measured at commissioning (the outlet is above the tank floor). Bund: at least 110 % of the tank, {f(x.bundL, 0)} L.</p>
        </Card>
      </Grid>
      <LeakDrawing />
      <MeterDrawing x={x} />
      <PanelDrawing x={x} />
      <Grid>
        <Card title="Worked example: pump size and refilling time" tone="green">
          <Rows head={['Given', 'Value']} rows={[
            ['Generator', `${f(e.kVA, 0)} kVA = ${f(e.kVA * e.pf, 0)} kW at pf ${e.pf}, full load`],
            ['Fuel use (site fit, use the maker’s curve)', `0.273 × ${f(e.kVA * e.pf, 0)} + 0.033 × ${f(e.kVA * e.pf, 0)} = ${f(x.lph, 0)} L/h = ${f(x.lpm, 1)} L/min`],
            ['Pump delivery, each pump', `${f(e.pumpLpm, 0)} L/min (${f(x.pumpToGen, 1)} × the engine’s use)`],
          ]} />
          <Formula>t = (V<sub>stop</sub> − V<sub>start</sub>) ÷ (Q<sub>pump</sub> − q<sub>engine</sub>)</Formula>
          <p>({f(x.stopL, 0)} − {f(x.startL, 0)}) ÷ ({f(e.pumpLpm, 0)} − {f(x.lpm, 1)}) = {f(x.batch, 0)} ÷ {f(x.netLpm, 1)} = <strong>{f(x.fill, 1)} min</strong>. The meter records {f(e.pumpLpm, 0)} × {f(x.fill, 1)} = <strong>{f(x.transferredL, 0)} L</strong>: the {f(x.batch, 0)} L gained plus {f(x.burnedDuringL, 0)} L the engine burned meanwhile.</p>
        </Card>
        <Card title="Pump power and pipe" tone="blue">
          <Formula>P = ρ × g × Q × H ÷ η</Formula>
          <p>Q = {f(e.pumpLpm, 0)} L/min = {f(e.pumpLpm / 60, 3)} L/s; total head H = {e.headM} m (lift plus pipe losses, confirm on site); ρ = {f(DIESEL_DENSITY, 0)} kg/m³; η = {e.pumpEff}.</p>
          <p>Hydraulic power {f(x.power.hydraulicW, 0)} W; shaft power {f(x.power.shaftW, 0)} W. A 0.55 kW motor leaves margin for priming, cold fuel and filter loading.</p>
          <p>In DN32 steel tube (bore {f(e.pipeIdMm, 1)} mm) the velocity is {f(x.velocity, 2)} m/s, low enough for a quiet line with small friction loss.</p>
        </Card>
        <Card title="Autonomy" tone="slate">
          <p>Usable reserve between {f(x.reserveTopL, 0)} L and the dry-running cut-out at {f(x.reserveDryL, 0)} L: <strong>{f(x.usableReserve, 0)} L</strong>, about {f(x.batchesPerReserve, 1)} transfers, or <strong>{f(x.reserveHours, 1)} h</strong> of full-load running at {f(x.lph, 0)} L/h. Order fuel at {f(x.reserveOrderL, 0)} L.</p>
          <p>If transfer stops, the base tank alone runs the set {f(x.baseHours, 1)} h at full load from {f(x.stopL, 0)} L to the critical alarm at {f(x.critL, 0)} L: time to act on the alarm.</p>
        </Card>
        <Card title="Manual mode and its interlocks" tone="red">
          <Ticks items={[
            'MAN: the operator starts a pump from the panel; automatic starts are off and the mode change is logged.',
            'The valve must be proven open before a pump can start, in MAN as in AUTO.',
            'The hard-wired chain (emergency stop, high-high, reserve low-low) still stops the pump in MAN; the PLC cannot bypass it.',
            'A leak alarm or a failed transmitter blocks pumping in both modes until reset.',
            'OFF: nothing runs; use it for maintenance, with the supply isolated and locked.',
          ]} />
        </Card>
      </Grid>
      <Grid>
        <Card title="Components (selected after hydraulic calculation and site survey)" tone="blue">
          <Rows head={['Item', 'What to specify']} rows={[
            ['PLC', 'Industrial PLC with enough analogue and digital I/O, plus spare'],
            ['Touchscreen', '7-inch industrial HMI'],
            ['Level transmitters', 'Diesel-compatible, continuous, 4–20 mA, one per tank'],
            ['Safety switches', 'Independent diesel-rated float switches: HH (base), LL (both tanks)'],
            ['Flow meter', 'Oval-gear (positive displacement), about 10–100 L/min, pulse output'],
            ['Transfer pumps', 'Two self-priming, continuous-duty diesel pumps, each able to give the full flow alone'],
            ['Automatic valve', 'Normally closed (fail-closed), 24 V DC, diesel-rated, with position switch'],
            ['Non-return and relief valves', 'One NRV per pump discharge; relief sized for each pump, returning to the reserve tank'],
            ['Filter', 'Replaceable diesel filter with water separator'],
            ['Pressure', 'Pressure switch and gauge on the discharge'],
            ['Leak sensors', 'Diesel-sensitive, in the bund sump and the pump drip tray'],
            ['Panel', 'IP65, outside any hazardous zone; MPCBs, contactors, overloads, 24 V DC supply with battery backup'],
            ['Communication', 'Modbus RTU or TCP, plus volt-free alarm contacts'],
            ['Emergency stop', 'Latching mushroom head, manual reset'],
          ]} />
        </Card>
        <Card title="Key points and commissioning tests" tone="slate">
          <Ticks items={[
            'Each pump must give the full flow on its own at the real lift, pipe length and fittings: calculate, then measure at commissioning.',
            'Keep the high-high trip independent of the PLC and its transmitter; test it by lifting the float, not by changing a setpoint.',
            'Simulate every fault once: duty pump trip, no flow, leak at each sensor, transmitter wire off, reserve low-low, emergency stop.',
            'Check the meter against a measured volume and record the K-factor used.',
            'Fit the overflow only where the base tank is higher than the reserve tank; otherwise rely on the high-high trip and a check of the fill-line route.',
            'Drain water from both tanks and change the filter element on a schedule.',
          ]} />
        </Card>
      </Grid>
    </Sheet>
  );
}
