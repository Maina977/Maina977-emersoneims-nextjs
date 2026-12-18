/**
 * ECM simulator drawings (19 Dec 2026). Original EmersonEIMS SVG drawings, generated from data so each one
 * matches the code or the test on screen:
 *  - CircuitDrawing: the circuit behind a code (3-wire sensor, NTC sensor, magnetic pick-up, injector, 5 V supply,
 *    battery and charging, CAN bus, or the mechanical-gauge check for a genuine reading), with the multimeter
 *    probe positions and the fault drawn on the wire;
 *  - ClearFlowDrawing: how to erase a code on the machine, step by step, with the loop back when it returns;
 *  - MachineEffectDrawing: which engine or machine system the code belongs to and what it does to the machine.
 */
import type { DrawKind, FaultKind, SystemId, MachineType } from '@/lib/plant-oracle/ecmSim';
import { SYSTEM_EFFECT, DERATE_ON_MACHINE, MACHINE_TYPES } from '@/lib/plant-oracle/ecmSim';

const INK = '#cbd5e1', DIM = '#64748b', AMBER = '#fbbf24', RED = '#f87171', CYAN = '#67e8f9', GREEN = '#86efac';
const T = ({ x, y, s = 12, c = INK, a = 'start', w = 400, children }: { x: number; y: number; s?: number; c?: string; a?: 'start' | 'middle' | 'end'; w?: number; children: React.ReactNode }) => (
  <text x={x} y={y} fontSize={s} fill={c} textAnchor={a} fontWeight={w} fontFamily="ui-sans-serif, system-ui, sans-serif">{children}</text>
);

/** Split text into lines of about n characters. */
export function wrap(text: string, n: number): string[] {
  const out: string[] = []; let line = '';
  for (const w of text.split(' ')) { if ((line + ' ' + w).trim().length > n && line) { out.push(line); line = w; } else line = (line + ' ' + w).trim(); }
  if (line) out.push(line);
  return out;
}

const Ground = ({ x, y }: { x: number; y: number }) => (
  <g stroke={INK} strokeWidth={2}><line x1={x} y1={y} x2={x} y2={y + 8} /><line x1={x - 12} y1={y + 8} x2={x + 12} y2={y + 8} /><line x1={x - 7} y1={y + 13} x2={x + 7} y2={y + 13} /><line x1={x - 3} y1={y + 18} x2={x + 3} y2={y + 18} /></g>
);
const Resistor = ({ x, y, vertical = false, label }: { x: number; y: number; vertical?: boolean; label?: string }) => {
  const pts = Array.from({ length: 7 }, (_, i) => (vertical ? `${x + (i % 2 ? 6 : -6) * (i === 0 || i === 6 ? 0 : 1)},${y + i * 6}` : `${x + i * 6},${y + (i % 2 ? 6 : -6) * (i === 0 || i === 6 ? 0 : 1)}`)).join(' ');
  return <g><polyline points={pts} fill="none" stroke={INK} strokeWidth={2} />{label && <T x={vertical ? x + 10 : x + 18} y={vertical ? y + 22 : y - 10} s={10} c={DIM} a={vertical ? 'start' : 'middle'}>{label}</T>}</g>;
};
const Probe = ({ x, y, c, label }: { x: number; y: number; c: string; label: string }) => (
  <g><circle cx={x} cy={y} r={9} fill="none" stroke={c} strokeWidth={3} /><line x1={x} y1={y - 9} x2={x + 14} y2={y - 34} stroke={c} strokeWidth={4} /><T x={x + 16} y={y - 36} s={10} c={c} w={700}>{label}</T></g>
);
const Pt = ({ x, y, id }: { x: number; y: number; id: string }) => <g><circle cx={x} cy={y} r={4} fill={CYAN} /><title>{id}</title></g>;
const Break = ({ x, y }: { x: number; y: number }) => (
  <g><rect x={x - 9} y={y - 6} width={18} height={12} fill="#0f172a" /><line x1={x - 9} y1={y - 8} x2={x - 3} y2={y + 8} stroke={RED} strokeWidth={3} /><line x1={x + 3} y1={y - 8} x2={x + 9} y2={y + 8} stroke={RED} strokeWidth={3} /><T x={x} y={y - 12} s={10} c={RED} a="middle" w={700}>OPEN</T></g>
);
const Short = ({ x1, y1, x2, y2, label }: { x1: number; y1: number; x2: number; y2: number; label: string }) => (
  <g><polyline points={`${x1},${y1} ${(x1 + x2) / 2 + 6},${(y1 + y2) / 2 - 6} ${(x1 + x2) / 2 - 6},${(y1 + y2) / 2 + 6} ${x2},${y2}`} fill="none" stroke={RED} strokeWidth={3} /><T x={x1 + 10} y={(y1 + y2) / 2} s={10} c={RED} w={700}>{label}</T></g>
);

type Coords = Record<string, [number, number]>;
const COORDS: Record<Exclude<DrawKind, 'system'>, Coords> = {
  ratiometric: { 'ecm-sig': [200, 150], 'ecm-ret': [200, 210], sup: [365, 90], sig: [365, 150], ret: [365, 210], chassis: [300, 262] },
  ntc: { 'ecm-sig': [200, 120], sig: [365, 120], ret: [365, 200], 's-sig': [420, 120], 's-ret': [420, 200], chassis: [300, 262] },
  magnetic: { 's-a': [365, 120], 's-b': [365, 200], chassis: [300, 262] },
  solenoid: { 's-a': [365, 120], 's-b': [365, 200], chassis: [300, 262] },
  supply: { sup: [430, 90], chassis: [300, 262] },
  battery: { 'bat+': [130, 95], 'bat-': [130, 215], alt: [330, 95] },
  can: { 'can-h': [330, 120], 'can-l': [330, 180], chassis: [330, 262] },
};

const ECM = ({ title = 'ECM' }: { title?: string }) => (
  <g><rect x={20} y={50} width={180} height={190} rx={8} fill="#111827" stroke={INK} strokeWidth={2} /><T x={110} y={72} a="middle" w={700}>{title}</T></g>
);

export function CircuitDrawing({ kind, fault, red, black, unplugged = false, caption }: { kind: DrawKind; fault?: FaultKind; red?: string; black?: string; unplugged?: boolean; caption?: string }) {
  const c = kind === 'system' ? null : COORDS[kind];
  const conn = (ys: number[]) => (
    <g>
      <rect x={358} y={ys[0] - 22} width={14} height={ys[ys.length - 1] - ys[0] + 44} fill="#1f2937" stroke={INK} />
      <rect x={unplugged ? 404 : 374} y={ys[0] - 22} width={14} height={ys[ys.length - 1] - ys[0] + 44} fill="#1f2937" stroke={INK} />
      <T x={373} y={ys[0] - 28} s={10} c={DIM} a="middle">{unplugged ? 'connector UNPLUGGED' : 'connector'}</T>
    </g>
  );
  const sx = unplugged ? 418 : 388; // sensor-side wire start
  let body: React.ReactNode = null;
  let title = '';
  if (kind === 'ratiometric') {
    title = '3-wire sensor (pressure, position): 5 V supply, signal 0.5 to 4.5 V, return';
    body = (<g>
      <ECM /><T x={36} y={96} s={11}>5 V supply</T><T x={36} y={146} s={11}>signal in</T><T x={36} y={206} s={11}>return (ground)</T>
      <Resistor x={150} y={156} vertical label="pull-down" /><line x1={150} y1={192} x2={150} y2={200} stroke={INK} strokeWidth={2} />
      {[90, 150, 210].map((y) => <line key={y} x1={200} y1={y} x2={358} y2={y} stroke={y === 90 ? AMBER : y === 150 ? CYAN : DIM} strokeWidth={3} />)}
      {conn([90, 150, 210])}
      {[90, 150, 210].map((y) => <line key={'s' + y} x1={sx} y1={y} x2={470} y2={y} stroke={y === 90 ? AMBER : y === 150 ? CYAN : DIM} strokeWidth={3} />)}
      <rect x={470} y={60} width={140} height={180} rx={10} fill="#111827" stroke={INK} strokeWidth={2} /><T x={540} y={140} a="middle" w={700}>SENSOR</T><T x={540} y={158} a="middle" s={10} c={DIM}>0.5 V at zero</T><T x={540} y={172} a="middle" s={10} c={DIM}>4.5 V at full scale</T>
      <T x={478} y={86} s={10}>A</T><T x={478} y={146} s={10}>B</T><T x={478} y={206} s={10}>C</T>
      <Ground x={300} y={248} /><T x={318} y={266} s={10} c={DIM}>chassis</T>
      {fault === 'open-signal' && <Break x={285} y={150} />}
      {fault === 'open-supply' && <Break x={285} y={90} />}
      {fault === 'open-return' && <Break x={285} y={210} />}
      {fault === 'short-ground' && <Short x1={300} y1={150} x2={300} y2={248} label="short to ground" />}
      {fault === 'short-supply' && <Short x1={250} y1={90} x2={250} y2={150} label="short to 5 V" />}
      {fault === 'sensor-stuck-high' && <g><line x1={490} y1={80} x2={590} y2={220} stroke={RED} strokeWidth={4} /><line x1={590} y1={80} x2={490} y2={220} stroke={RED} strokeWidth={4} /></g>}
      {fault === 'intermittent' && <T x={373} y={244} s={10} c={RED} a="middle" w={700}>loose pin</T>}
      {fault === 'supply-short' && <Short x1={250} y1={90} x2={250} y2={160} label="5 V supply shorted" />}
    </g>);
  } else if (kind === 'ntc') {
    title = '2-wire temperature sensor (NTC): pull-up to 5 V inside the ECM';
    body = (<g>
      <ECM /><T x={36} y={96} s={11}>5 V</T><Resistor x={110} y={92} /><T x={128} y={112} s={10} c={DIM} a="middle">pull-up</T><line x1={60} y1={92} x2={110} y2={92} stroke={INK} strokeWidth={2} /><line x1={146} y1={92} x2={170} y2={92} stroke={INK} strokeWidth={2} /><line x1={170} y1={92} x2={170} y2={120} stroke={INK} strokeWidth={2} />
      <T x={36} y={126} s={11}>signal in</T><T x={36} y={206} s={11}>return</T>
      {[120, 200].map((y) => <line key={y} x1={170} y1={y} x2={358} y2={y} stroke={y === 120 ? CYAN : DIM} strokeWidth={3} />)}
      {conn([120, 200])}
      {[120, 200].map((y) => <line key={'s' + y} x1={sx} y1={y} x2={500} y2={y} stroke={y === 120 ? CYAN : DIM} strokeWidth={3} />)}
      <line x1={500} y1={120} x2={500} y2={140} stroke={INK} strokeWidth={2} /><Resistor x={500} y={140} vertical /><line x1={500} y1={176} x2={500} y2={200} stroke={INK} strokeWidth={2} /><line x1={485} y1={170} x2={518} y2={146} stroke={AMBER} strokeWidth={2} />
      <T x={520} y={150} s={11} w={700}>NTC</T><T x={520} y={166} s={10} c={DIM}>hotter = lower ohms</T><T x={520} y={182} s={10} c={DIM}>= lower volts</T>
      <Ground x={300} y={248} /><T x={318} y={266} s={10} c={DIM}>chassis</T>
      {fault === 'open-signal' && <Break x={285} y={120} />}
      {fault === 'short-ground' && <Short x1={300} y1={120} x2={300} y2={248} label="short to ground" />}
    </g>);
  } else if (kind === 'magnetic') {
    title = 'Magnetic speed pick-up: makes AC as the teeth pass';
    body = (<g>
      <ECM /><T x={36} y={126} s={11}>speed in +</T><T x={36} y={206} s={11}>speed in -</T>
      {[120, 200].map((y) => <line key={y} x1={200} y1={y} x2={358} y2={y} stroke={y === 120 ? CYAN : DIM} strokeWidth={3} />)}
      {conn([120, 200])}
      {[120, 200].map((y) => <line key={'s' + y} x1={sx} y1={y} x2={470} y2={y} stroke={y === 120 ? CYAN : DIM} strokeWidth={3} />)}
      <rect x={470} y={130} width={70} height={60} rx={6} fill="#111827" stroke={INK} strokeWidth={2} /><T x={505} y={165} a="middle" s={10}>coil</T><line x1={470} y1={120} x2={470} y2={130} stroke={INK} /><line x1={470} y1={200} x2={470} y2={190} stroke={INK} />
      <circle cx={600} cy={160} r={34} fill="none" stroke={INK} strokeWidth={2} />
      {Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return <rect key={i} x={600 + Math.cos(a) * 36 - 3} y={160 + Math.sin(a) * 36 - 3} width={6} height={6} fill={INK} />; })}
      <T x={548} y={120} s={10} c={DIM}>air gap</T><line x1={540} y1={160} x2={562} y2={160} stroke={fault === 'air-gap' ? RED : AMBER} strokeWidth={2} strokeDasharray="3 2" />
      <T x={600} y={214} s={10} c={DIM} a="middle">tone wheel</T>
      <Ground x={300} y={248} /><T x={318} y={266} s={10} c={DIM}>chassis</T>
      {fault === 'open-coil' && <Break x={505} y={150} />}
      {fault === 'air-gap' && <T x={548} y={104} s={10} c={RED} w={700}>gap too large</T>}
    </g>);
  } else if (kind === 'solenoid') {
    title = 'Injector / solenoid: the ECM switches the coil on and off';
    body = (<g>
      <ECM /><T x={36} y={126} s={11}>high-side driver</T><T x={36} y={206} s={11}>low-side driver</T>
      {[120, 200].map((y) => <line key={y} x1={200} y1={y} x2={358} y2={y} stroke={y === 120 ? AMBER : CYAN} strokeWidth={3} />)}
      {conn([120, 200])}
      {[120, 200].map((y) => <line key={'s' + y} x1={sx} y1={y} x2={500} y2={y} stroke={y === 120 ? AMBER : CYAN} strokeWidth={3} />)}
      <line x1={500} y1={120} x2={500} y2={132} stroke={INK} strokeWidth={2} />
      {[0, 1, 2, 3].map((i) => <path key={i} d={`M500 ${132 + i * 14} q 14 7 0 14`} fill="none" stroke={INK} strokeWidth={2} />)}
      <line x1={500} y1={188} x2={500} y2={200} stroke={INK} strokeWidth={2} /><T x={520} y={160} s={11} w={700}>coil</T><T x={520} y={176} s={10} c={DIM}>ohms: see manual</T>
      <Ground x={300} y={248} /><T x={318} y={266} s={10} c={DIM}>chassis</T>
      {fault === 'open-coil' && <Break x={285} y={120} />}
      {fault === 'short-coil' && <Short x1={540} y1={130} x2={540} y2={190} label="shorted turns" />}
    </g>);
  } else if (kind === 'supply') {
    title = 'Shared 5 V sensor supply: one short pulls every sensor on it down';
    body = (<g>
      <ECM /><T x={36} y={96} s={11}>5 V supply 1</T>
      <line x1={200} y1={90} x2={600} y2={90} stroke={AMBER} strokeWidth={3} />
      {['oil', 'boost', 'rail', 'fuel', 'throttle'].map((n, i) => (<g key={n}><line x1={260 + i * 80} y1={90} x2={260 + i * 80} y2={150} stroke={AMBER} strokeWidth={2} /><rect x={232 + i * 80} y={150} width={56} height={40} rx={5} fill="#111827" stroke={INK} /><T x={260 + i * 80} y={175} s={10} a="middle">{n}</T></g>))}
      <Ground x={300} y={248} /><T x={318} y={266} s={10} c={DIM}>chassis</T>
      {fault === 'supply-short' && <g><Short x1={420} y1={90} x2={330} y2={248} label="" /><T x={350} y={236} s={10} c={RED} w={700}>chafed: shorted to ground</T></g>}
    </g>);
  } else if (kind === 'battery') {
    title = 'Battery and charging (24 V system)';
    body = (<g>
      <rect x={60} y={110} width={140} height={90} rx={6} fill="#111827" stroke={INK} strokeWidth={2} /><T x={130} y={160} a="middle" w={700}>BATTERY 24 V</T>
      <line x1={130} y1={110} x2={130} y2={95} stroke={RED} strokeWidth={3} /><line x1={130} y1={95} x2={560} y2={95} stroke={RED} strokeWidth={3} /><T x={140} y={88} s={10} c={RED}>+</T>
      <line x1={130} y1={200} x2={130} y2={215} stroke={INK} strokeWidth={3} /><Ground x={130} y={215} />
      <circle cx={330} cy={150} r={40} fill="#111827" stroke={INK} strokeWidth={2} /><T x={330} y={154} a="middle" s={11} w={700}>ALT</T><line x1={330} y1={110} x2={330} y2={95} stroke={RED} strokeWidth={3} /><T x={340} y={130} s={10} c={DIM}>B+</T>
      <rect x={480} y={110} width={120} height={80} rx={6} fill="#111827" stroke={INK} strokeWidth={2} /><T x={540} y={154} a="middle" w={700}>ECM</T><line x1={560} y1={95} x2={560} y2={110} stroke={RED} strokeWidth={3} />
      <T x={330} y={230} a="middle" s={10} c={DIM}>belt drives the alternator from the crankshaft</T>
      {fault === 'alternator' && <g><line x1={300} y1={120} x2={360} y2={180} stroke={RED} strokeWidth={4} /><line x1={360} y1={120} x2={300} y2={180} stroke={RED} strokeWidth={4} /><T x={330} y={204} a="middle" s={10} c={RED} w={700}>not charging</T></g>}
    </g>);
  } else if (kind === 'can') {
    title = 'CAN bus: two wires, a 120 ohm resistor at each end, every controller on the pair';
    body = (<g>
      <line x1={60} y1={120} x2={600} y2={120} stroke={AMBER} strokeWidth={3} /><line x1={60} y1={180} x2={600} y2={180} stroke={CYAN} strokeWidth={3} />
      <T x={64} y={112} s={10} c={AMBER}>CAN-High</T><T x={64} y={198} s={10} c={CYAN}>CAN-Low</T>
      {[60, 600].map((x) => <g key={x}><Resistor x={x} y={126} vertical label="120 Ω" /><line x1={x} y1={162} x2={x} y2={180} stroke={INK} strokeWidth={2} /></g>)}
      {[['ECM', 150], ['display', 250], ['transmission', 440], ['hydraulic', 530]].map(([n, x]) => (<g key={n as string}><rect x={(x as number) - 40} y={40} width={80} height={40} rx={5} fill="#111827" stroke={INK} /><T x={x as number} y={65} s={10} a="middle">{n}</T><line x1={(x as number) - 10} y1={80} x2={(x as number) - 10} y2={120} stroke={AMBER} /><line x1={(x as number) + 10} y1={80} x2={(x as number) + 10} y2={180} stroke={CYAN} /></g>))}
      <rect x={305} y={205} width={50} height={36} rx={5} fill="#1f2937" stroke={INK} /><T x={330} y={256} s={10} c={DIM} a="middle">diagnostic connector</T>
      <line x1={320} y1={120} x2={320} y2={205} stroke={AMBER} strokeDasharray="3 2" /><line x1={340} y1={180} x2={340} y2={205} stroke={CYAN} strokeDasharray="3 2" />
      {fault === 'can-short' && <g><Short x1={480} y1={120} x2={480} y2={180} label="" /><T x={490} y={156} s={10} c={RED} w={700}>H shorted to L</T></g>}
    </g>);
  } else {
    title = 'Genuine reading out of range: prove it with a mechanical gauge';
    body = (<g>
      <rect x={30} y={60} width={250} height={170} rx={12} fill="#111827" stroke={INK} strokeWidth={2} /><T x={155} y={84} a="middle" w={700}>ENGINE / SYSTEM</T>
      <line x1={155} y1={150} x2={420} y2={150} stroke={AMBER} strokeWidth={4} /><circle cx={330} cy={150} r={7} fill={AMBER} /><T x={330} y={140} a="middle" s={10} c={DIM}>tee</T>
      <rect x={420} y={120} width={70} height={60} rx={6} fill="#111827" stroke={INK} /><T x={455} y={155} a="middle" s={10}>sensor → ECM</T>
      <line x1={330} y1={150} x2={330} y2={200} stroke={AMBER} strokeWidth={3} /><circle cx={330} cy={225} r={26} fill="#0f172a" stroke={GREEN} strokeWidth={3} /><line x1={330} y1={225} x2={346} y2={211} stroke={GREEN} strokeWidth={3} />
      <T x={370} y={232} s={11} c={GREEN} w={700}>mechanical gauge</T>
      <T x={520} y={110} s={11} w={700}>Gauge AGREES</T><T x={520} y={126} s={10} c={DIM}>→ repair the system</T>
      <T x={520} y={160} s={11} w={700}>Gauge DISAGREES</T><T x={520} y={176} s={10} c={DIM}>→ the sensor is wrong</T>
    </g>);
  }
  return (
    <figure className="rounded border border-slate-700 bg-slate-950 p-2">
      <svg viewBox="0 0 640 290" className="w-full h-auto" role="img" aria-label={title}>
        <title>{title}</title>
        <T x={320} y={24} a="middle" w={700} s={13}>{title}</T>
        {body}
        {c && Object.entries(c).map(([id, [x, y]]) => <Pt key={id} x={x} y={y} id={id} />)}
        {c && red && c[red] && <Probe x={c[red][0]} y={c[red][1]} c={RED} label="red +" />}
        {c && black && c[black] && <Probe x={c[black][0]} y={c[black][1]} c="#e5e7eb" label="black COM" />}
      </svg>
      <figcaption className="text-xs text-slate-400 mt-1">{caption ?? 'Simplified circuit. Blue dots are test points. Original EmersonEIMS drawing; real pin letters and values are in the machine\'s manual.'}</figcaption>
    </figure>
  );
}

const FLOW = ['Read and write down every code', 'Find the cause (meter, gauge, test)', 'Repair the cause', 'Key ON, engine stopped: clear the codes', 'Start and run under the same condition', 'Read again: is the code back?'];

/** How to erase a code on the machine, with the loop back when the code returns. */
export function ClearFlowDrawing({ at }: { at?: number }) {
  return (
    <figure className="rounded border border-slate-700 bg-slate-950 p-2">
      <svg viewBox="0 0 640 252" className="w-full h-auto" role="img" aria-label="How to erase a fault code: read, find the cause, repair, clear with the key on, run, read again">
        <title>How to erase a fault code</title>
        <T x={320} y={22} a="middle" w={700} s={13}>How to erase a code so it stays erased</T>
        {FLOW.map((s, i) => {
          const x = 12 + (i % 3) * 210, y = i < 3 ? 40 : 130;
          const hot = at === i;
          return (<g key={i}>
            <rect x={x} y={y} width={190} height={64} rx={8} fill={hot ? '#422006' : '#111827'} stroke={hot ? AMBER : INK} strokeWidth={hot ? 3 : 1.5} />
            <T x={x + 12} y={y + 22} w={700} c={AMBER}>{i + 1}</T>
            {wrap(s, 24).map((l, j) => <T key={j} x={x + 30} y={y + 22 + j * 15} s={11}>{l}</T>)}
            {i % 3 < 2 && <path d={`M${x + 190} ${y + 32} h 18`} stroke={INK} strokeWidth={2} markerEnd="url(#ar)" />}
          </g>);
        })}
        <path d="M517 104 v 12 h -410 v 12" stroke={INK} strokeWidth={2} fill="none" markerEnd="url(#ar)" />
        <path d="M517 194 v 18 h -20" stroke={RED} strokeWidth={2} fill="none" markerEnd="url(#arR)" />
        <T x={490} y={216} s={11} c={RED} w={700} a="end">Code back = the fault is still there: go back to step 2</T>
        <T x={490} y={240} s={11} c={GREEN} w={700} a="end">Not back = done: record the job</T>
        <defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill={INK} /></marker><marker id="arR" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill={RED} /></marker></defs>
      </svg>
      <figcaption className="text-xs text-slate-400 mt-1">Original EmersonEIMS drawing. Clearing a code never repairs anything; it only erases the record.</figcaption>
    </figure>
  );
}

const SYS_ORDER: SystemId[] = ['lubrication', 'cooling', 'fuel', 'air', 'speed', 'electrical', 'aftertreatment', 'network', 'operator', 'hydraulics', 'transmission', 'machine'];

/** Which system the code is in, and what it does to the whole machine. */
export function MachineEffectDrawing({ system, machine, effect }: { system: SystemId; machine: MachineType; effect: string }) {
  const e = SYSTEM_EFFECT[system];
  const eff = wrap(effect, 46), risk = wrap(e.risk, 50);
  const riskY = 84 + eff.length * 15 + 14;
  const H = Math.max(300, riskY + 18 + risk.length * 14 + 14);
  return (
    <figure className="rounded border border-slate-700 bg-slate-950 p-2">
      <svg viewBox={`0 0 640 ${H}`} className="w-full h-auto" role="img" aria-label={`${e.system}: what this fault means for the ${MACHINE_TYPES[machine]}`}>
        <title>{`${e.system}: effect on the machine`}</title>
        <T x={320} y={22} a="middle" w={700} s={13}>{`What it means for the whole machine: ${e.system}`}</T>
        {SYS_ORDER.map((id, i) => {
          const x = 14 + (i % 3) * 98, y = 40 + Math.floor(i / 3) * 56; const hot = id === system;
          return (<g key={id}><rect x={x} y={y} width={92} height={48} rx={6} fill={hot ? '#422006' : '#111827'} stroke={hot ? AMBER : DIM} strokeWidth={hot ? 3 : 1} />
            {wrap(SYSTEM_EFFECT[id].system, 14).slice(0, 2).map((l, j) => <T key={j} x={x + 46} y={y + 20 + j * 13} s={10} a="middle" c={hot ? AMBER : INK} w={hot ? 700 : 400}>{l}</T>)}</g>);
        })}
        <path d="M312 150 h 26" stroke={AMBER} strokeWidth={3} markerEnd="url(#ar2)" />
        <rect x={344} y={40} width={284} height={H - 50} rx={8} fill="#111827" stroke={INK} />
        <T x={356} y={62} w={700} c={AMBER}>{MACHINE_TYPES[machine]}</T>
        {eff.map((l, j) => <T key={'e' + j} x={356} y={84 + j * 15} s={11}>{l}</T>)}
        <T x={356} y={riskY} w={700} s={11} c={RED}>Risk if ignored</T>
        {risk.map((l, j) => <T key={'r' + j} x={356} y={riskY + 18 + j * 14} s={10} c={INK}>{l}</T>)}
        <defs><marker id="ar2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill={AMBER} /></marker></defs>
      </svg>
      <figcaption className="text-xs text-slate-400 mt-1">{e.meaning} Original EmersonEIMS drawing.</figcaption>
    </figure>
  );
}

export { DERATE_ON_MACHINE };
