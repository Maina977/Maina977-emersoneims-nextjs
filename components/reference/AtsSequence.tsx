/**
 * Animated changeover sequence for the ATS sheet (owner 2026-12-16: example ATS drawing with transformer, generator
 * and outgoing MCBs, "complete with animations"). Original single-line drawing: for 5 s the mains feeds the load
 * through KM-M; then the mains fails, the generator runs, KM-M opens and KM-G closes, and the generator feeds the
 * same load for 5 s. Reduced-motion users see both states faintly (the animation CSS in SheetParts switches off).
 */
import { Drawing, Tx, INK, MUTED, STEEL, STEEL3 } from './SheetParts';

const ON = '#fde047', WIRE = '#334155';

/** Contactor or breaker contact on a vertical line from y to y + 34: closed blade in one phase, open in the other. */
function Contact({ x, y, closedCls, openCls }: { x: number; y: number; closedCls?: string; openCls?: string }) {
  return (
    <g strokeWidth={3}>
      <circle cx={x} cy={y} r={3} fill={INK} /><circle cx={x} cy={y + 34} r={3} fill={INK} />
      <line x1={x} y1={y} x2={x} y2={y + 34} stroke={INK} className={closedCls} />
      {openCls && <line x1={x} y1={y + 34} x2={x - 16} y2={y + 6} stroke={INK} className={openCls} />}
    </g>
  );
}
function Mcb({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x - 12} y={y} width={24} height={34} rx={3} fill="#fff" stroke={INK} strokeWidth={1.5} />
      <path d={`M${x},${y + 6} L${x},${y + 12} L${x + 7},${y + 24} M${x},${y + 26} L${x},${y + 30}`} fill="none" stroke={INK} strokeWidth={1.8} />
    </g>
  );
}

export default function AtsSequence() {
  const id = 'eq-ats-seq';
  const xm = 180, xg = 460, bus = 330, loads: [number, string][] = [[560, 'Lighting'], [660, 'Sockets'], [760, 'Pumps'], [860, 'UPS / servers']];
  const mainsPath = `M${xm},96 L${xm},${bus} L880,${bus}`;
  const genPath = `M${xg},120 L${xg},${bus} L880,${bus}`;
  const loadDrops = loads.map(([x]) => `M${x},${bus} L${x},400`).join(' ');
  return (
    <Drawing id={id} w={1000} h={470} anim title="Changeover sequence, animated: mains fails, generator takes the load"
      caption="Single-line drawing of a standby supply. For the first 5 s the utility transformer feeds the load through the main breaker and the mains contactor KM-M (yellow shows the path). Then the mains fails: the controller waits out a short delay so a flicker does not start the set, starts the generator, lets the voltage and frequency settle, opens KM-M and closes KM-G, and the generator feeds the same busbar and outgoing MCBs. KM-M and KM-G are interlocked so they can never be closed together, which would connect the generator to the utility network. When the mains returns and stays healthy, the controller transfers back and runs the generator off-load to cool down before stopping it.">
      {/* utility transformer */}
      <circle cx={xm} cy={44} r={18} fill="#fff" stroke={INK} strokeWidth={2} /><circle cx={xm} cy={70} r={18} fill="#fff" stroke={INK} strokeWidth={2} />
      <Tx x={xm - 30} y={40} t="Utility transformer" fs={12} b a="end" /><Tx x={xm - 30} y={56} t="11 kV / 433 V" fs={11} c={MUTED} a="end" />
      <path d={`M${xm},88 L${xm},130 M${xm},164 L${xm},220 M${xm},254 L${xm},${bus}`} stroke={WIRE} strokeWidth={3} />
      <Contact x={xm} y={130} />
      <Tx x={xm + 16} y={152} t="Main breaker" fs={11} a="start" />
      {/* generator */}
      <rect x={xg - 70} y={20} width={140} height={80} rx={8} fill={STEEL} stroke={INK} strokeWidth={2} />
      <circle cx={xg + 34} cy={60} r={22} fill="#fff" stroke={INK} strokeWidth={2} /><Tx x={xg + 34} y={66} t="G" fs={16} b />
      <rect x={xg - 60} y={40} width={64} height={40} rx={4} fill={STEEL3} /><Tx x={xg - 28} y={65} t="Engine" fs={11} b c="#fff" />
      <Tx x={xg + 80} y={40} t="Generator set" fs={12} b a="start" />
      <path d={`M${xg},100 L${xg},130 M${xg},164 L${xg},220 M${xg},254 L${xg},${bus}`} stroke={WIRE} strokeWidth={3} />
      <Contact x={xg} y={130} />
      <Tx x={xg + 16} y={152} t="Generator breaker" fs={11} a="start" />
      {/* ATS */}
      <rect x={110} y={196} width={430} height={84} rx={8} fill="none" stroke={MUTED} strokeDasharray="6 5" />
      <Tx x={325} y={214} t="Automatic transfer switch" fs={12} b c={MUTED} />
      <Contact x={xm} y={220} closedCls="eqa-p1" openCls="eqa-p2" />
      <Contact x={xg} y={220} closedCls="eqa-p2" openCls="eqa-p1" />
      <Tx x={xm + 18} y={244} t="KM-M" fs={12} b a="start" /><Tx x={xg + 18} y={244} t="KM-G" fs={12} b a="start" />
      <path d={`M${xm + 30},262 L${xg - 30},262`} stroke="#dc2626" strokeWidth={1.5} strokeDasharray="4 3" />
      <Tx x={320} y={276} t="interlock" fs={10} c="#dc2626" />
      {/* busbar and outgoing MCBs */}
      <path d={`M${xm},${bus} L880,${bus}`} stroke={INK} strokeWidth={5} />
      <Tx x={300} y={bus + 20} t="Load busbar" fs={11} c={MUTED} />
      {loads.map(([x, t]) => (
        <g key={x}>
          <path d={`M${x},${bus} L${x},360 M${x},394 L${x},420`} stroke={WIRE} strokeWidth={3} />
          <Mcb x={x} y={360} /><Tx x={x} y={440} t={t} fs={11} b />
        </g>
      ))}
      {/* energised paths */}
      <g className="eqa-p1" fill="none" stroke={ON} strokeWidth={2}><path d={`${mainsPath} ${loadDrops}`} className="eqa-flow" /></g>
      <g className="eqa-p2" fill="none" stroke={ON} strokeWidth={2}><path d={`${genPath} ${loadDrops}`} className="eqa-flow" /></g>
      {/* status */}
      <g className="eqa-p1"><Tx x={xm + 14} y={118} t="MAINS OK" fs={12} b c="#16a34a" a="start" /></g>
      <g className="eqa-p2">
        <path d={`M${xm - 12},${102} L${xm + 12},${118} M${xm + 12},${102} L${xm - 12},${118}`} stroke="#dc2626" strokeWidth={4} />
        <Tx x={xm - 18} y={115} t="MAINS FAILED" fs={12} b c="#dc2626" a="end" />
        <Tx x={xg + 14} y={118} t="RUNNING" fs={12} b c="#16a34a" a="start" />
      </g>
      <rect x={640} y={30} width={330} height={120} rx={8} fill="#f8fafc" stroke={STEEL3} />
      <g className="eqa-p1"><Tx x={656} y={58} t="0 – 5 s: mains supplies the load" fs={13} b c="#16a34a" a="start" /></g>
      <g className="eqa-p2"><Tx x={656} y={82} t="5 – 10 s: generator supplies the load" fs={13} b c="#ea580c" a="start" /></g>
      <Tx x={656} y={110} t="Order on mains failure: delay, start," fs={11} c={MUTED} a="start" />
      <Tx x={656} y={126} t="warm up, open KM-M, close KM-G." fs={11} c={MUTED} a="start" />
    </Drawing>
  );
}
