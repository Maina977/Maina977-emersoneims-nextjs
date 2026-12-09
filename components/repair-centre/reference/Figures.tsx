/**
 * Illustrations for the UPS and inverter reference sections (2026-12-08). Server components: every figure is inline
 * SVG in the server HTML, with a <title> and a written caption, so it reads without images or JavaScript.
 * Drawings are schematic (not to scale) unless a dimension is marked. Colours: blue = AC power, amber = DC,
 * violet = bypass, green = earth, grey = signal / mechanical.
 */
import type { ReactNode } from 'react';
import { RACK_UNIT_MM, RACK_PANEL_WIDTH_MM } from '@/lib/repair-centre/powerCalcs';

const AC = '#38bdf8', DC = '#f59e0b', BYP = '#a78bfa', PE = '#22c55e', TXT = '#e2e8f0', SUB = '#94a3b8', BOX = '#0f172a', EDGE = '#64748b', WARN = '#f87171';

function Fig({ id, title, caption, w, h, children }: { id: string; title: string; caption: ReactNode; w: number; h: number; children: ReactNode }) {
  return (
    <figure className="my-6 rounded-xl border border-slate-700 bg-slate-900/60 p-3" id={id}>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto" role="img" aria-labelledby={`${id}-t`}>
        <title id={`${id}-t`}>{title}</title>
        <defs>
          {[['ac', AC], ['dc', DC], ['byp', BYP], ['pe', PE], ['sg', SUB]].map(([k, c]) => (
            <marker key={k} id={`${id}-${k}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" fill={c} />
            </marker>
          ))}
        </defs>
        {children}
      </svg>
      <figcaption className="mt-2 text-sm text-slate-400 leading-relaxed"><strong className="text-slate-200">{title}.</strong> {caption}</figcaption>
    </figure>
  );
}

function B({ x, y, w, h, t, s, c = EDGE, fill = BOX, fs = 13 }: { x: number; y: number; w: number; h: number; t: string; s?: string; c?: string; fill?: string; fs?: number }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={7} fill={fill} stroke={c} strokeWidth={1.6} />
      <text x={x + w / 2} y={y + (s ? h / 2 - 3 : h / 2 + 4)} fill={TXT} fontSize={fs} fontWeight={600} textAnchor="middle">{t}</text>
      {s && <text x={x + w / 2} y={y + h / 2 + 13} fill={SUB} fontSize={fs - 2} textAnchor="middle">{s}</text>}
    </g>
  );
}
type K = 'ac' | 'dc' | 'byp' | 'pe' | 'sg';
const COL: Record<K, string> = { ac: AC, dc: DC, byp: BYP, pe: PE, sg: SUB };
function L({ id, p, k = 'ac', dash, end = true, w = 2.4 }: { id: string; p: [number, number][]; k?: K; dash?: string; end?: boolean; w?: number }) {
  return <polyline points={p.map((q) => q.join(',')).join(' ')} fill="none" stroke={COL[k]} strokeWidth={w} strokeDasharray={dash} markerEnd={end ? `url(#${id}-${k})` : undefined} />;
}
function T({ x, y, t, c = SUB, fs = 12, a = 'start', b = false }: { x: number; y: number; t: string; c?: string; fs?: number; a?: 'start' | 'middle' | 'end'; b?: boolean }) {
  return <text x={x} y={y} fill={c} fontSize={fs} textAnchor={a} fontWeight={b ? 700 : 400}>{t}</text>;
}
function Legend({ x, y, items }: { x: number; y: number; items: [K, string][] }) {
  return <g>{items.map(([k, t], i) => <g key={k}><line x1={x + i * 150} y1={y} x2={x + i * 150 + 26} y2={y} stroke={COL[k]} strokeWidth={3} strokeDasharray={k === 'byp' ? '6 4' : undefined} /><T x={x + i * 150 + 32} y={y + 4} t={t} /></g>)}</g>;
}

/* 1. UPS topologies (IEC 62040-3 input-dependency classes). */
export function UpsTopologies() {
  const id = 'fig-ups-topologies';
  return (
    <Fig id={id} w={900} h={560} title="The three UPS types (IEC 62040-3 classes VFD, VI and VFI)"
      caption="Standby (offline, VFD): the load runs straight from the mains and is switched to the inverter when the mains fails, with a short transfer break. Line-interactive (VI): an automatic voltage regulator (buck/boost transformer) corrects the mains voltage, and a bidirectional inverter/charger takes over on failure. Online double-conversion (VFI): the load always runs from the inverter, fed by a DC bus that the rectifier and the battery both supply, so there is no transfer on mains failure; the static bypass carries the load if the inverter faults or is overloaded.">
      <T x={10} y={22} t="Standby / offline: VFD" c={TXT} fs={15} b />
      <B x={10} y={40} w={110} h={46} t="Mains" />
      <B x={360} y={40} w={150} h={46} t="Transfer switch" s="relay" />
      <B x={760} y={40} w={120} h={46} t="Load" />
      <L id={id} p={[[120, 63], [360, 63]]} />
      <L id={id} p={[[510, 63], [760, 63]]} />
      <B x={150} y={110} w={110} h={40} t="Charger" />
      <B x={300} y={110} w={110} h={40} t="Battery" c={DC} />
      <B x={450} y={110} w={110} h={40} t="Inverter" s="runs on failure" fs={12} />
      <L id={id} p={[[90, 86], [90, 130], [150, 130]]} />
      <L id={id} p={[[260, 130], [300, 130]]} k="dc" />
      <L id={id} p={[[410, 130], [450, 130]]} k="dc" />
      <L id={id} p={[[505, 110], [470, 86]]} />

      <T x={10} y={200} t="Line-interactive: VI" c={TXT} fs={15} b />
      <B x={10} y={218} w={110} h={46} t="Mains" />
      <B x={180} y={218} w={170} h={46} t="AVR transformer" s="buck / boost" />
      <B x={420} y={218} w={150} h={46} t="Transfer switch" />
      <B x={760} y={218} w={120} h={46} t="Load" />
      <L id={id} p={[[120, 241], [180, 241]]} />
      <L id={id} p={[[350, 241], [420, 241]]} />
      <L id={id} p={[[570, 241], [760, 241]]} />
      <B x={420} y={292} w={150} h={42} t="Inverter / charger" s="bidirectional" fs={12} />
      <B x={620} y={292} w={110} h={42} t="Battery" c={DC} />
      <L id={id} p={[[495, 292], [495, 264]]} />
      <L id={id} p={[[570, 313], [620, 313]]} k="dc" />

      <T x={10} y={378} t="Online double-conversion: VFI" c={TXT} fs={15} b />
      <B x={10} y={420} w={110} h={46} t="Mains" />
      <B x={160} y={420} w={120} h={46} t="Rectifier" s="AC → DC" />
      <B x={330} y={420} w={110} h={46} t="DC bus" c={DC} />
      <B x={490} y={420} w={120} h={46} t="Inverter" s="DC → AC" />
      <B x={650} y={420} w={100} h={46} t="Static switch" fs={12} />
      <B x={790} y={420} w={100} h={46} t="Load" />
      <B x={330} y={500} w={110} h={40} t="Battery" c={DC} />
      <L id={id} p={[[120, 443], [160, 443]]} />
      <L id={id} p={[[280, 443], [330, 443]]} k="dc" />
      <L id={id} p={[[440, 443], [490, 443]]} k="dc" />
      <L id={id} p={[[610, 443], [650, 443]]} />
      <L id={id} p={[[750, 443], [790, 443]]} />
      <L id={id} p={[[385, 500], [385, 466]]} k="dc" end={false} />
      <L id={id} p={[[65, 420], [65, 396], [700, 396], [700, 420]]} k="byp" dash="7 5" />
      <T x={380} y={390} t="static bypass (mains direct to the load)" c={BYP} a="middle" />
      <Legend x={500} y={548} items={[['ac', 'AC'], ['dc', 'DC'], ['byp', 'Bypass']]} />
    </Fig>
  );
}

/* 2. Inverter system types. */
export function InverterTypes() {
  const id = 'fig-inverter-types';
  return (
    <Fig id={id} w={900} h={520} title="Off-grid, grid-tied and hybrid inverter systems"
      caption="Off-grid: the battery is the only source when the mains is absent; an inverter/charger recharges it from the mains or a generator when one is available. Grid-tied: solar power is fed into the building and the grid with no battery; the inverter must stop exporting when the grid fails (anti-islanding), so it gives no backup. Hybrid: solar, battery and grid meet at one inverter, which supplies an essential-loads board through a power cut and can also use or export solar power while the grid is on.">
      <T x={10} y={22} t="Off-grid / backup inverter" c={TXT} fs={15} b />
      <B x={10} y={40} w={130} h={46} t="Mains or generator" fs={12} />
      <B x={240} y={40} w={170} h={46} t="Inverter / charger" />
      <B x={520} y={40} w={170} h={46} t="Essential loads board" fs={12} />
      <B x={240} y={110} w={170} h={40} t="Battery bank" c={DC} />
      <L id={id} p={[[140, 63], [240, 63]]} />
      <L id={id} p={[[410, 63], [520, 63]]} />
      <L id={id} p={[[325, 86], [325, 110]]} k="dc" />

      <T x={10} y={196} t="Grid-tied (no battery)" c={TXT} fs={15} b />
      <B x={10} y={214} w={130} h={46} t="Solar array" c={DC} />
      <B x={240} y={214} w={170} h={46} t="Grid-tie inverter" s="stops on grid failure" fs={12} />
      <B x={520} y={214} w={170} h={46} t="Main board" />
      <B x={760} y={214} w={120} h={46} t="Grid / meter" fs={12} />
      <L id={id} p={[[140, 237], [240, 237]]} k="dc" />
      <L id={id} p={[[410, 237], [520, 237]]} />
      <L id={id} p={[[690, 237], [760, 237]]} />
      <L id={id} p={[[760, 250], [690, 250]]} />

      <T x={10} y={330} t="Hybrid (solar + battery + grid)" c={TXT} fs={15} b />
      <B x={10} y={350} w={130} h={46} t="Solar array" c={DC} />
      <B x={240} y={350} w={170} h={60} t="Hybrid inverter" s="MPPT + charger + inverter" fs={12} />
      <B x={520} y={350} w={170} h={46} t="Essential loads board" fs={12} />
      <B x={240} y={440} w={170} h={40} t="Battery bank" c={DC} />
      <B x={760} y={350} w={120} h={46} t="Grid / meter" fs={12} />
      <L id={id} p={[[140, 373], [240, 373]]} k="dc" />
      <L id={id} p={[[410, 373], [520, 373]]} />
      <L id={id} p={[[325, 410], [325, 440]]} k="dc" />
      <L id={id} p={[[820, 396], [820, 425], [410, 425], [410, 400]]} />
      <Legend x={520} y={500} items={[['ac', 'AC'], ['dc', 'DC']]} />
    </Fig>
  );
}

/* 3. Tower vs rack-mount, and a 12U rack elevation with dimensions. */
export function TowerAndRack() {
  const id = 'fig-tower-rack';
  const u = 26; // drawing pixels per U
  const rows: [number, number, string, string][] = [
    // [from U (bottom = 1), height U, label, colour]
    [1, 3, 'External battery pack (heaviest)', DC],
    [4, 3, 'External battery pack', DC],
    [7, 2, 'UPS (rack-mount, 2U)', AC],
    [9, 1, 'Blanking panel (airflow)', EDGE],
    [10, 1, 'Switch', EDGE],
    [11, 2, 'Server', EDGE],
  ];
  const rackX = 470, rackY = 40, rackH = 12 * u;
  return (
    <Fig id={id} w={900} h={420} title="Tower and rack-mount UPS, and how a rack is loaded"
      caption={`A tower UPS stands on the floor or a desk and carries its batteries inside or in matching side cabinets. A rack-mount UPS fits a standard 19-inch rack (panel width ${RACK_PANEL_WIDTH_MM} mm; 1U = ${RACK_UNIT_MM} mm of height, EIA-310 / IEC 60297) on rails that carry its weight at the front and back. Heavy items go at the bottom (battery packs, then the UPS) so the rack cannot tip when a unit is slid out; blanking panels close empty spaces so hot exhaust air is not drawn back to the front. Many models convert between tower and rack with a kit.`}>
      <T x={30} y={24} t="Tower" c={TXT} fs={15} b />
      <rect x={40} y={50} width={120} height={250} rx={10} fill={BOX} stroke={AC} strokeWidth={2} />
      <rect x={60} y={70} width={80} height={36} rx={4} fill="#1e293b" stroke={EDGE} />
      <T x={100} y={93} t="display" a="middle" />
      {[0, 1, 2, 3].map((i) => <rect key={i} x={58} y={130 + i * 38} width={84} height={30} rx={3} fill="#1e293b" stroke={DC} />)}
      <T x={100} y={322} t="internal batteries" a="middle" c={DC} />
      <rect x={180} y={90} width={90} height={210} rx={10} fill={BOX} stroke={DC} strokeWidth={1.6} />
      <T x={225} y={200} t="battery" a="middle" c={DC} /><T x={225} y={216} t="cabinet" a="middle" c={DC} />
      <L id={id} p={[[160, 280], [180, 280]]} k="dc" end={false} />

      <T x={rackX} y={24} t="19-inch rack (12U shown)" c={TXT} fs={15} b />
      <rect x={rackX - 18} y={rackY - 6} width={300} height={rackH + 12} rx={6} fill="none" stroke={EDGE} strokeWidth={2} />
      {Array.from({ length: 12 }, (_, i) => <T key={i} x={rackX - 8} y={rackY + rackH - i * u - 6} t={String(i + 1)} a="end" fs={10} />)}
      {rows.map(([from, hU, label, c]) => {
        const y = rackY + rackH - (from - 1 + hU) * u;
        return <g key={label}><rect x={rackX} y={y + 1} width={264} height={hU * u - 2} rx={3} fill={BOX} stroke={c} strokeWidth={1.6} /><T x={rackX + 132} y={y + (hU * u) / 2 + 4} t={label} a="middle" c={TXT} /></g>;
      })}
      <line x1={rackX + 290} y1={rackY + rackH - 9 * u} x2={rackX + 290} y2={rackY + rackH - 8 * u} stroke={TXT} />
      <T x={rackX + 296} y={rackY + rackH - 8.3 * u} t={`1U = ${RACK_UNIT_MM} mm`} c={TXT} />
      <line x1={rackX} y1={rackY + rackH + 22} x2={rackX + 264} y2={rackY + rackH + 22} stroke={TXT} />
      <T x={rackX + 132} y={rackY + rackH + 38} t={`front panel width ${RACK_PANEL_WIDTH_MM} mm (19 in)`} a="middle" c={TXT} />
    </Fig>
  );
}

/* 4. UPS size ladder. */
export function UpsSizes() {
  const id = 'fig-ups-sizes';
  return (
    <Fig id={id} w={900} h={330} title="UPS sizes: small plug-in, medium hard-wired, large three-phase"
      caption="Small units (commonly up to about 3 kVA) plug into a wall socket and supply their own outlets from internal batteries. Medium units (commonly about 5 to 20 kVA, single or three phase) are hard-wired through a breaker, usually with an external battery cabinet and a maintenance bypass switch. Large three-phase systems are cabinets, often several in parallel for capacity or redundancy, with separate battery cabinets or a battery room and a bypass panel. The size bands are typical market ranges, not limits in a standard; the rating plate decides.">
      <rect x={40} y={180} width={90} height={100} rx={8} fill={BOX} stroke={AC} strokeWidth={2} />
      <T x={85} y={235} t="UPS" a="middle" c={TXT} />
      <rect x={60} y={150} width={60} height={28} rx={3} fill={BOX} stroke={EDGE} /><T x={90} y={168} t="PC" a="middle" fs={10} />
      <L id={id} p={[[130, 260], [170, 260], [170, 300]]} end={false} />
      <rect x={160} y={300} width={22} height={14} fill={BOX} stroke={EDGE} /><T x={150} y={328} t="wall socket" fs={10} />
      <T x={85} y={40} t="Small" a="middle" c={TXT} fs={15} b /><T x={85} y={58} t="0.6 to 3 kVA, plug-in" a="middle" />

      <rect x={300} y={130} width={110} height={150} rx={8} fill={BOX} stroke={AC} strokeWidth={2} /><T x={355} y={210} t="UPS" a="middle" c={TXT} />
      <rect x={420} y={130} width={90} height={150} rx={8} fill={BOX} stroke={DC} strokeWidth={2} /><T x={465} y={200} t="battery" a="middle" c={DC} /><T x={465} y={216} t="cabinet" a="middle" c={DC} />
      <rect x={300} y={70} width={110} height={44} rx={5} fill={BOX} stroke={BYP} strokeWidth={1.6} /><T x={355} y={96} t="bypass switch" a="middle" c={BYP} fs={11} />
      <T x={400} y={40} t="Medium" a="middle" c={TXT} fs={15} b /><T x={400} y={58} t="5 to 20 kVA, hard-wired" a="middle" />

      {[0, 1, 2].map((i) => <g key={i}><rect x={600 + i * 62} y={110} width={56} height={170} rx={6} fill={BOX} stroke={i < 2 ? AC : BYP} strokeWidth={2} /><T x={628 + i * 62} y={200} t={i < 2 ? `UPS ${i + 1}` : 'bypass'} a="middle" c={TXT} fs={11} /></g>)}
      {[0, 1].map((i) => <g key={`b${i}`}><rect x={800 + i * 46} y={110} width={40} height={170} rx={6} fill={BOX} stroke={DC} strokeWidth={2} /></g>)}
      <T x={843} y={300} t="batteries" a="middle" c={DC} fs={11} />
      <T x={735} y={40} t="Large" a="middle" c={TXT} fs={15} b /><T x={735} y={58} t="20 kVA and above, three phase, parallel" a="middle" />
    </Fig>
  );
}

/* 5. Inverter size ladder. */
export function InverterSizes() {
  const id = 'fig-inverter-sizes';
  return (
    <Fig id={id} w={900} h={330} title="Inverter sizes and battery voltages"
      caption="Small backup inverters (about 1 to 3 kW) commonly run from 12 or 24 V with one to four batteries. Mid-size (about 3 to 6 kW) are almost always 48 V with a battery rack or lithium modules. Larger systems use 48 V units in parallel, three single-phase units for a three-phase supply, or high-voltage battery systems. The battery voltage rises with power because DC current is power divided by voltage: the table under this figure shows how fast the current, and the cable size, grow at 12 V.">
      <rect x={60} y={120} width={90} height={110} rx={8} fill={BOX} stroke={AC} strokeWidth={2} /><T x={105} y={180} t="inverter" a="middle" c={TXT} />
      {[0, 1].map((i) => <rect key={i} x={50 + i * 56} y={250} width={50} height={50} rx={4} fill={BOX} stroke={DC} strokeWidth={1.6} />)}
      <T x={105} y={322} t="2 × 12 V = 24 V" a="middle" c={DC} fs={11} />
      <T x={105} y={40} t="Small" a="middle" c={TXT} fs={15} b /><T x={105} y={58} t="1 to 3 kW, 12 / 24 V" a="middle" />

      <rect x={340} y={90} width={110} height={130} rx={8} fill={BOX} stroke={AC} strokeWidth={2} /><T x={395} y={160} t="inverter" a="middle" c={TXT} />
      <rect x={470} y={90} width={80} height={210} rx={6} fill={BOX} stroke={EDGE} strokeWidth={1.4} />
      {[0, 1, 2, 3].map((i) => <rect key={i} x={478} y={100 + i * 49} width={64} height={42} rx={3} fill={BOX} stroke={DC} />)}
      <T x={510} y={322} t="48 V battery rack" a="middle" c={DC} fs={11} />
      <T x={445} y={40} t="Mid-size" a="middle" c={TXT} fs={15} b /><T x={445} y={58} t="3 to 6 kW, 48 V" a="middle" />

      {[0, 1, 2].map((i) => <g key={i}><rect x={640 + i * 74} y={90} width={66} height={110} rx={7} fill={BOX} stroke={AC} strokeWidth={2} /><T x={673 + i * 74} y={150} t={`L${i + 1}`} a="middle" c={TXT} /></g>)}
      <rect x={640} y={220} width={214} height={80} rx={6} fill={BOX} stroke={DC} strokeWidth={1.6} /><T x={747} y={265} t="shared 48 V battery bank" a="middle" c={DC} />
      <T x={747} y={40} t="Large" a="middle" c={TXT} fs={15} b /><T x={747} y={58} t="parallel or three-phase sets" a="middle" />
    </Fig>
  );
}

/* 6. House installation cutaway. */
export function HouseInstallation() {
  const id = 'fig-house';
  return (
    <Fig id={id} w={900} h={470} title="A house with a backup inverter on an essential-loads board"
      caption="The supply comes through the meter to the main board. One way from the main board feeds the inverter, and the inverter feeds a separate essential-loads board (lights, sockets for the fridge, TV, router and computers). Heavy loads (water heater, cooker, pump, iron) stay on the main board, so they do not drain the battery in a power cut. A changeover (maintenance bypass) switch lets the essential board be fed straight from the mains while the inverter is serviced. Batteries sit beside the inverter on a stand, with a short, fused cable. Solar panels are optional (dashed). Everything is bonded to the earth electrode.">
      <polygon points="80,170 450,50 820,170" fill="#111827" stroke={EDGE} strokeWidth={2} />
      <rect x={110} y={170} width={680} height={250} fill="#0b1220" stroke={EDGE} strokeWidth={2} />
      {[0, 1, 2].map((i) => <rect key={i} x={500 + i * 80} y={66 + i * 26} width={70} height={22} fill="#1e3a5f" stroke={DC} strokeDasharray="4 3" transform={`rotate(18 ${535 + i * 80} ${77 + i * 26})`} />)}
      <T x={700} y={62} t="solar panels (optional)" c={DC} fs={11} />
      <B x={20} y={240} w={70} h={44} t="Meter" fs={12} />
      <L id={id} p={[[0, 262], [20, 262]]} end={false} />
      <B x={140} y={210} w={110} h={60} t="Main board" s="all circuits" fs={12} />
      <L id={id} p={[[90, 262], [140, 250]]} />
      <B x={290} y={210} w={120} h={60} t="Changeover" s="bypass switch" fs={12} c={BYP} />
      <L id={id} p={[[250, 240], [290, 240]]} />
      <B x={450} y={210} w={110} h={60} t="Inverter" s="wall-mounted" fs={12} c={AC} />
      <L id={id} p={[[410, 230], [450, 230]]} />
      <L id={id} p={[[450, 255], [410, 255]]} />
      <B x={610} y={210} w={150} h={60} t="Essential board" s="lights, sockets" fs={12} />
      <L id={id} p={[[410, 265], [430, 290], [610, 290], [640, 270]]} />
      <rect x={455} y={320} width={100} height={60} rx={4} fill={BOX} stroke={DC} strokeWidth={1.8} /><T x={505} y={355} t="batteries" a="middle" c={DC} />
      <L id={id} p={[[505, 270], [505, 320]]} k="dc" end={false} />
      <T x={512} y={300} t="fuse + isolator" c={DC} fs={10} />
      <L id={id} p={[[560, 140], [520, 205]]} k="dc" dash="5 4" />
      {['fridge', 'TV', 'router', 'lights'].map((t, i) => <T key={t} x={620 + (i % 2) * 80} y={312 + Math.floor(i / 2) * 18} t={`• ${t}`} c={TXT} fs={11} />)}
      {['water heater', 'cooker', 'pump'].map((t, i) => <T key={t} x={140} y={300 + i * 18} t={`• ${t} (main board only)`} c={WARN} fs={11} />)}
      <line x1={195} y1={420} x2={195} y2={455} stroke={PE} strokeWidth={2.4} />
      {[0, 1, 2].map((i) => <line key={i} x1={183 + i * 4} y1={455 + i * 5} x2={207 - i * 4} y2={455 + i * 5} stroke={PE} strokeWidth={2} />)}
      <T x={215} y={452} t="earth electrode" c={PE} fs={11} />
    </Fig>
  );
}

/* 7. Shop / office UPS installation. */
export function OfficeInstallation() {
  const id = 'fig-office';
  return (
    <Fig id={id} w={900} h={300} title="A shop or office: UPS on dedicated sockets"
      caption="A medium UPS is hard-wired from its own breaker in the main board and feeds a small UPS board. That board supplies dedicated, clearly marked sockets (often a different colour) for computers, point-of-sale terminals, the router and the alarm panel. Kettles, heaters, printers with heating drums and air conditioners are kept off the UPS sockets: they would overload it and shorten its battery time. Labelling the UPS sockets stops people plugging the wrong load in.">
      <B x={20} y={110} w={120} h={60} t="Main board" s="UPS breaker" fs={12} />
      <B x={190} y={110} w={130} h={60} t="UPS" s="+ battery cabinet" fs={12} c={AC} />
      <B x={370} y={110} w={130} h={60} t="UPS board" s="outgoing MCBs" fs={12} />
      <L id={id} p={[[140, 140], [190, 140]]} />
      <L id={id} p={[[320, 140], [370, 140]]} />
      {['computers', 'POS terminals', 'router / switch', 'alarm / CCTV'].map((t, i) => (
        <g key={t}><L id={id} p={[[500, 140], [560, 50 + i * 60], [600, 50 + i * 60]]} />
          <rect x={600} y={36 + i * 60} width={30} height={28} rx={4} fill="#7f1d1d" stroke={WARN} /><T x={640} y={55 + i * 60} t={t} c={TXT} /></g>
      ))}
      <T x={20} y={230} t="Keep off the UPS sockets:" c={WARN} fs={12} b />
      <T x={20} y={250} t="kettles, heaters, laser printers, air conditioners, fridges" c={WARN} fs={12} />
    </Fig>
  );
}

/* 8. Server room. */
export function ServerRoomInstallation() {
  const id = 'fig-server-room';
  return (
    <Fig id={id} w={900} h={330} title="A server or communications room"
      caption="The generator and the mains meet at an automatic transfer switch (ATS) upstream. From the main panel, the UPS has an input breaker and, on larger systems, a separate bypass feed. An external maintenance bypass panel lets the UPS be isolated and removed while the racks stay powered from the mains. The UPS output goes to a distribution board and then to rack power distribution units (PDUs). Two separate feeds (A and B) to dual-corded servers give redundancy. The battery cabinet sits next to the UPS with its own DC isolator.">
      <B x={10} y={40} w={100} h={44} t="Mains" fs={12} />
      <B x={10} y={120} w={100} h={44} t="Generator" fs={12} />
      <B x={150} y={80} w={90} h={44} t="ATS" fs={12} />
      <L id={id} p={[[110, 62], [150, 95]]} /><L id={id} p={[[110, 142], [150, 110]]} />
      <B x={280} y={80} w={110} h={44} t="Main panel" fs={12} />
      <L id={id} p={[[240, 102], [280, 102]]} />
      <B x={430} y={60} w={140} h={84} t="Maintenance" s="bypass panel" fs={12} c={BYP} />
      <L id={id} p={[[390, 102], [430, 102]]} />
      <B x={430} y={200} w={140} h={50} t="UPS" fs={13} c={AC} />
      <B x={430} y={270} w={140} h={44} t="Battery cabinet" fs={12} c={DC} />
      <L id={id} p={[[470, 144], [470, 200]]} />
      <L id={id} p={[[530, 200], [530, 144]]} />
      <L id={id} p={[[500, 250], [500, 270]]} k="dc" end={false} />
      <B x={620} y={80} w={110} h={44} t="UPS output DB" fs={12} />
      <L id={id} p={[[570, 102], [620, 102]]} />
      {[0, 1].map((i) => <g key={i}><rect x={770 + i * 60} y={40} width={50} height={250} rx={4} fill={BOX} stroke={EDGE} strokeWidth={1.6} />
        <rect x={776 + i * 60} y={60} width={8} height={210} fill={AC} opacity={0.6} /><T x={795 + i * 60} y={310} t={`rack ${i + 1}`} a="middle" fs={11} /></g>)}
      <L id={id} p={[[730, 95], [780, 95]]} /><L id={id} p={[[730, 110], [840, 110]]} />
      <T x={765} y={30} t="PDUs (A and B feeds)" c={AC} fs={11} />
    </Fig>
  );
}

/* 9. UPS single-line diagram with protection. */
export function UpsSingleLine() {
  const id = 'fig-ups-sld';
  return (
    <Fig id={id} w={900} h={380} title="Single-line diagram: hard-wired UPS with external maintenance bypass"
      caption="Q1 feeds the rectifier, Q2 the internal (static) bypass, Q3 is the external maintenance bypass and Q4 the UPS output; Q3 and Q4 are interlocked so the UPS output and the bypass are never connected at the same time out of sequence. The battery has its own fuses or DC breaker (F1) as close to the battery as practical. A surge protective device (SPD) sits at the incoming board. The UPS frame, battery cabinet and output board share one protective earth. Breaker sizes come from the UPS maker's installation manual (input current at full load and battery recharge) and the cable calculations, not from the kVA alone.">
      <line x1={40} y1={60} x2={860} y2={60} stroke={AC} strokeWidth={4} /><T x={40} y={46} t="Incoming board (with SPD)" c={TXT} />
      {[[140, 'Q1 rectifier'], [300, 'Q2 bypass'], [720, 'Q3 maint. bypass']].map(([x, t]) => (
        <g key={t as string}><line x1={x as number} y1={60} x2={x as number} y2={110} stroke={t === 'Q3 maint. bypass' ? BYP : AC} strokeWidth={2.4} />
          <rect x={(x as number) - 14} y={110} width={28} height={28} fill={BOX} stroke={EDGE} /><T x={(x as number) + 20} y={128} t={t as string} c={TXT} fs={11} /></g>
      ))}
      <rect x={110} y={170} width={260} height={110} rx={8} fill={BOX} stroke={AC} strokeWidth={2} />
      <T x={240} y={190} t="UPS" a="middle" c={TXT} b />
      <B x={125} y={200} w={70} h={34} t="Rectifier" fs={11} /><B x={215} y={200} w={60} h={34} t="Inverter" fs={11} /><B x={290} y={200} w={70} h={34} t="Static sw." fs={11} />
      <L id={id} p={[[140, 138], [140, 200]]} /><L id={id} p={[[300, 138], [300, 175], [325, 175], [325, 200]]} k="byp" dash="6 4" />
      <L id={id} p={[[195, 217], [215, 217]]} k="dc" /><L id={id} p={[[275, 217], [290, 217]]} />
      <L id={id} p={[[160, 234], [160, 310]]} k="dc" end={false} />
      <rect x={130} y={310} width={60} height={46} rx={4} fill={BOX} stroke={DC} strokeWidth={1.6} /><T x={160} y={338} t="battery" a="middle" c={DC} fs={11} />
      <T x={170} y={300} t="F1 DC fuse / breaker" c={DC} fs={11} />
      <L id={id} p={[[325, 234], [325, 260], [520, 260]]} />
      <rect x={520} y={246} width={28} height={28} fill={BOX} stroke={EDGE} /><T x={524} y={296} t="Q4 output" c={TXT} fs={11} />
      <L id={id} p={[[548, 260], [640, 260]]} />
      <L id={id} p={[[720, 138], [720, 260], [680, 260]]} k="byp" dash="6 4" />
      <T x={600} y={214} t="Q3 ⟷ Q4 interlocked" c={BYP} fs={11} />
      <line x1={640} y1={240} x2={640} y2={340} stroke={AC} strokeWidth={4} /><T x={652} y={330} t="UPS output board → loads" c={TXT} fs={11} />
      <line x1={40} y1={360} x2={420} y2={360} stroke={PE} strokeWidth={2.4} /><T x={430} y={364} t="protective earth: UPS frame, battery cabinet, output board" c={PE} fs={11} />
    </Fig>
  );
}

/* 10. Inverter single-line diagram. */
export function InverterSingleLine() {
  const id = 'fig-inverter-sld';
  return (
    <Fig id={id} w={900} h={380} title="Single-line diagram: hybrid / backup inverter"
      caption="Battery side: a fuse or DC breaker rated for the battery's short-circuit current sits within reach of the battery terminal, then a DC isolator, then the inverter; the fuse protects the cable, so the cable's current rating must be at least the fuse rating. Solar side (optional): a PV DC isolator and DC surge protection before the MPPT input. AC side: the inverter's AC input is fed from its own breaker in the main board; its AC output goes through an RCD-protected essential-loads board. In battery mode the inverter is the source, so neutral must be bonded to earth at the inverter (many models switch this bond automatically) or the RCD downstream cannot see an earth fault: check the manual and test the RCD in battery mode.">
      <rect x={60} y={250} width={110} height={70} rx={6} fill={BOX} stroke={DC} strokeWidth={2} /><T x={115} y={290} t="Battery bank" a="middle" c={DC} />
      <L id={id} p={[[170, 270], [230, 270]]} k="dc" end={false} />
      <rect x={230} y={256} width={40} height={28} fill={BOX} stroke={DC} /><T x={250} y={248} t="fuse" a="middle" c={DC} fs={11} />
      <L id={id} p={[[270, 270], [320, 270]]} k="dc" end={false} />
      <rect x={320} y={256} width={40} height={28} fill={BOX} stroke={DC} /><T x={340} y={248} t="isolator" a="middle" c={DC} fs={11} />
      <L id={id} p={[[360, 270], [420, 270], [420, 230]]} k="dc" />
      <rect x={60} y={60} width={110} height={60} rx={6} fill={BOX} stroke={DC} strokeWidth={2} /><T x={115} y={95} t="Solar array" a="middle" c={DC} />
      <L id={id} p={[[170, 90], [230, 90]]} k="dc" end={false} />
      <rect x={230} y={76} width={40} height={28} fill={BOX} stroke={DC} /><T x={250} y={68} t="PV isolator" a="middle" c={DC} fs={11} />
      <rect x={290} y={76} width={40} height={28} fill={BOX} stroke={DC} /><T x={310} y={68} t="DC SPD" a="middle" c={DC} fs={11} />
      <L id={id} p={[[330, 90], [420, 90], [420, 140]]} k="dc" />
      <B x={380} y={140} w={160} h={90} t="Inverter" s="MPPT · charger · inverter" fs={12} c={AC} />
      <B x={630} y={50} w={150} h={50} t="Main board" s="inverter AC-in MCB" fs={11} />
      <L id={id} p={[[705, 100], [705, 160], [540, 160]]} />
      <B x={630} y={230} w={150} h={60} t="Essential board" s="RCD + MCBs" fs={11} />
      <L id={id} p={[[540, 205], [600, 205], [600, 260], [630, 260]]} />
      <T x={545} y={198} t="AC out" c={AC} fs={11} /><T x={545} y={152} t="AC in" c={AC} fs={11} />
      <line x1={460} y1={230} x2={460} y2={350} stroke={PE} strokeWidth={2.4} />
      <T x={470} y={330} t="N–E bond in battery mode (check manual)" c={PE} fs={11} />
      <line x1={60} y1={350} x2={800} y2={350} stroke={PE} strokeWidth={2.4} /><T x={60} y={370} t="protective earth to the main earth terminal and electrode" c={PE} fs={11} />
    </Fig>
  );
}

/* 11. Battery arrangements. */
export function BatteryArrangements() {
  const id = 'fig-batteries';
  const bat = (x: number, y: number, t: string) => (
    <g key={`${x}-${y}`}><rect x={x} y={y} width={70} height={46} rx={4} fill={BOX} stroke={DC} strokeWidth={1.6} />
      <T x={x + 8} y={y + 15} t="+" c={WARN} fs={14} b /><T x={x + 56} y={y + 15} t="−" c={TXT} fs={14} b /><T x={x + 35} y={y + 36} t={t} a="middle" c={DC} fs={11} /></g>
  );
  return (
    <Fig id={id} w={900} h={360} title="Battery banks: series, parallel and series-parallel"
      caption="Series (+ of one to − of the next) adds voltage at the same capacity: four 12 V 200 Ah batteries make 48 V 200 Ah. Parallel (+ to +, − to −) adds capacity at the same voltage. In a series-parallel bank, take the positive from one end and the negative from the opposite end (diagonal take-off), with equal-length links, so every string carries the same current. Use batteries of the same type, capacity, make and age in one bank; for lithium, follow the maker's limit on parallel strings and let the battery management system (BMS) communicate with the inverter.">
      <T x={20} y={26} t="Series: 4 × 12 V 200 Ah = 48 V 200 Ah" c={TXT} fs={13} b />
      {[0, 1, 2, 3].map((i) => bat(20 + i * 100, 40, '12 V'))}
      {[0, 1, 2].map((i) => <L key={i} id={id} p={[[84 + i * 100, 52], [100 + i * 100, 52], [100 + i * 100, 64], [128 + i * 100, 64], [128 + i * 100, 52]]} k="dc" end={false} />)}
      <T x={20} y={110} t="+48 V out" c={WARN} fs={11} /><T x={330} y={110} t="0 V out" c={TXT} fs={11} />

      <T x={480} y={26} t="Parallel: 2 × 12 V 200 Ah = 12 V 400 Ah" c={TXT} fs={13} b />
      {bat(480, 40, '12 V')}{bat(480, 110, '12 V')}
      <L id={id} p={[[488, 50], [470, 50], [470, 120], [488, 120]]} k="dc" end={false} />
      <L id={id} p={[[540, 50], [570, 50], [570, 120], [540, 120]]} k="dc" end={false} />

      <T x={20} y={196} t="Series-parallel with diagonal take-off: 2 strings × (2 × 12 V) = 24 V 400 Ah" c={TXT} fs={13} b />
      {bat(60, 214, '12 V')}{bat(160, 214, '12 V')}{bat(60, 290, '12 V')}{bat(160, 290, '12 V')}
      <L id={id} p={[[124, 226], [168, 226]]} k="dc" end={false} /><L id={id} p={[[124, 302], [168, 302]]} k="dc" end={false} />
      <L id={id} p={[[68, 224], [40, 224], [40, 300], [68, 300]]} k="dc" end={false} />
      <L id={id} p={[[224, 224], [250, 224], [250, 300], [224, 300]]} k="dc" end={false} />
      <L id={id} p={[[40, 224], [40, 212], [12, 212]]} k="dc" />
      <L id={id} p={[[250, 300], [250, 340], [290, 340]]} k="dc" />
      <T x={300} y={344} t="− out, taken from the opposite corner" c={TXT} fs={11} /><T x={2} y={244} t="+ out" c={WARN} fs={11} />
      <T x={430} y={250} t="Why diagonal: each string then sees the same total link length," c={SUB} fs={12} />
      <T x={430} y={268} t="so the strings share current and age evenly. Taking + and −" c={SUB} fs={12} />
      <T x={430} y={286} t="from the same battery makes that string work hardest." c={SUB} fs={12} />
    </Fig>
  );
}

/* 12. Positioning / plan view. */
export function Positioning() {
  const id = 'fig-positioning';
  return (
    <Fig id={id} w={900} h={340} title="Positioning: plan view of an inverter or UPS installation"
      caption="Mount the inverter or UPS on a solid, non-combustible wall or floor with the clearances its manual gives on every side, in a dry, shaded, ventilated space away from water pipes, cookers and direct sun. Put the batteries directly next to it so the DC cable is as short as possible; DC current is high and every metre adds voltage drop. Keep the fan intake and exhaust clear. Vented lead-acid batteries give off hydrogen when charging (flammable from 4 % in air), so they need a ventilated enclosure or room sized to IEC 62485-2 from the maker's data and must not sit under sockets or switches that spark. Lithium batteries need the temperature range in their datasheet.">
      <rect x={40} y={30} width={820} height={280} fill="#0b1220" stroke={EDGE} strokeWidth={2} />
      <T x={52} y={50} t="wall" c={SUB} fs={11} />
      <rect x={300} y={34} width={150} height={60} rx={4} fill={BOX} stroke={AC} strokeWidth={2} /><T x={375} y={70} t="inverter / UPS" a="middle" c={TXT} />
      <rect x={270} y={34} width={210} height={150} fill="none" stroke={BYP} strokeDasharray="6 5" />
      <T x={375} y={176} t="maker's clearance zone" a="middle" c={BYP} fs={11} />
      <rect x={500} y={40} width={150} height={70} rx={4} fill={BOX} stroke={DC} strokeWidth={2} /><T x={575} y={80} t="batteries on stand" a="middle" c={DC} />
      <L id={id} p={[[450, 60], [500, 60]]} k="dc" end={false} /><T x={460} y={124} t="short DC run" c={DC} fs={11} />
      <L id={id} p={[[375, 230], [375, 190]]} k="sg" /><T x={385} y={240} t="cool air in" fs={11} />
      <L id={id} p={[[340, 34], [340, 4]]} k="sg" /><T x={260} y={14} t="hot air out" fs={11} />
      <T x={700} y={70} t="no water pipes," c={WARN} fs={11} /><T x={700} y={84} t="no sockets above" c={WARN} fs={11} /><T x={700} y={98} t="vented batteries" c={WARN} fs={11} />
      <rect x={60} y={200} width={120} height={80} fill="none" stroke={EDGE} strokeDasharray="4 4" /><T x={120} y={244} t="door / access" a="middle" fs={11} />
    </Fig>
  );
}

/* 13. UPS repair block diagram with test points. */
export function UpsRepairBlocks() {
  const id = 'fig-ups-repair';
  const tp = (x: number, y: number, n: number) => <g key={n}><circle cx={x} cy={y} r={11} fill="#422006" stroke={DC} strokeWidth={2} /><T x={x} y={y + 4} t={`T${n}`} a="middle" c={TXT} fs={10} b /></g>;
  return (
    <Fig id={id} w={900} h={360} title="Inside an online UPS: blocks, test points and what fails"
      caption="Measure in this order with the unit isolated or on a bench supply as the guides describe: T1 input voltage and frequency at the rectifier; T2 DC bus voltage (stored charge: discharge and verify before touching); T3 battery voltage at rest and on load; T4 inverter output voltage and waveform; T5 the static switch and bypass input. Common failures by block: rectifier (input fuse, thyristors or PFC transistors, surge damage), DC bus (bulged or dried electrolytic capacitors), battery (end of life, loose links, failed charger), inverter (IGBT or MOSFET bridge, gate drivers, fans), static switch (thyristors, sensing), control (power supply board, firmware or configuration). Work on internal parts is for trained technicians: DC bus capacitors stay charged after switch-off.">
      <B x={20} y={120} w={110} h={60} t="AC input" s="fuse · EMI filter" fs={12} />
      <B x={180} y={120} w={120} h={60} t="Rectifier / PFC" fs={12} />
      <B x={350} y={120} w={110} h={60} t="DC bus" s="capacitors" fs={12} c={DC} />
      <B x={510} y={120} w={120} h={60} t="Inverter bridge" s="IGBT / MOSFET" fs={12} />
      <B x={680} y={120} w={100} h={60} t="Static switch" fs={12} />
      <B x={810} y={120} w={80} h={60} t="Output" fs={12} />
      <B x={350} y={240} w={110} h={50} t="Charger + battery" fs={11} c={DC} />
      <B x={510} y={240} w={250} h={50} t="Control board · aux power supply · fans" fs={11} />
      <L id={id} p={[[130, 150], [180, 150]]} /><L id={id} p={[[300, 150], [350, 150]]} k="dc" />
      <L id={id} p={[[460, 150], [510, 150]]} k="dc" /><L id={id} p={[[630, 150], [680, 150]]} /><L id={id} p={[[780, 150], [810, 150]]} />
      <L id={id} p={[[405, 180], [405, 240]]} k="dc" end={false} />
      <L id={id} p={[[75, 120], [75, 80], [730, 80], [730, 120]]} k="byp" dash="7 5" /><T x={400} y={72} t="bypass" c={BYP} a="middle" />
      <L id={id} p={[[635, 240], [635, 182]]} k="sg" dash="3 3" />
      {tp(155, 110, 1)}{tp(405, 110, 2)}{tp(470, 265, 3)}{tp(655, 110, 4)}{tp(730, 100, 5)}
    </Fig>
  );
}

/* 14. Inverter repair block diagram. */
export function InverterRepairBlocks() {
  const id = 'fig-inverter-repair';
  const tp = (x: number, y: number, n: number) => <g key={n}><circle cx={x} cy={y} r={11} fill="#422006" stroke={DC} strokeWidth={2} /><T x={x} y={y + 4} t={`T${n}`} a="middle" c={TXT} fs={10} b /></g>;
  return (
    <Fig id={id} w={900} h={360} title="Inside a battery inverter: power path, test points and what fails"
      caption="T1 battery voltage at the inverter terminals, at rest and under load (a large difference points to cable, lug or fuse resistance); T2 DC bus across the main capacitors; T3 the output of the bridge or transformer; T4 the AC output after the output relay; T5 the AC input and transfer relay. Low-frequency inverters use a large transformer after the bridge (heavy, high surge capacity); high-frequency inverters boost the DC first and use small transformers or none. Common failures: bridge MOSFETs or IGBTs (often after a short or overload), gate drivers, DC bus capacitors, the charger stage, relays, the temperature sensor and cooling fan, and the control board power supply. The repair guides linked on this page walk each one.">
      <B x={20} y={130} w={100} h={56} t="Battery" fs={12} c={DC} />
      <B x={160} y={130} w={110} h={56} t="DC fuse · bus caps" fs={11} c={DC} />
      <B x={310} y={130} w={130} h={56} t="Bridge" s="MOSFET / IGBT" fs={12} />
      <B x={480} y={130} w={130} h={56} t="Transformer" s="+ output filter" fs={12} />
      <B x={650} y={130} w={110} h={56} t="Transfer relay" fs={11} />
      <B x={800} y={130} w={90} h={56} t="AC out" fs={12} />
      <B x={650} y={40} w={110} h={46} t="AC in" fs={12} />
      <B x={310} y={250} w={300} h={50} t="Control board · gate drivers · charger control · fan" fs={11} />
      <L id={id} p={[[120, 158], [160, 158]]} k="dc" /><L id={id} p={[[270, 158], [310, 158]]} k="dc" />
      <L id={id} p={[[440, 158], [480, 158]]} /><L id={id} p={[[610, 158], [650, 158]]} /><L id={id} p={[[760, 158], [800, 158]]} />
      <L id={id} p={[[705, 86], [705, 130]]} />
      <L id={id} p={[[460, 250], [460, 188]]} k="sg" dash="3 3" />
      {tp(140, 118, 1)}{tp(215, 118, 2)}{tp(545, 118, 3)}{tp(780, 118, 4)}{tp(780, 63, 5)}
    </Fig>
  );
}

/* Shared drawing helpers, reused by SwitchingFigures.tsx (2026-12-09). */
export { Fig, B, L, T, Legend, AC, DC, BYP, PE, TXT, SUB, BOX, EDGE, WARN };
