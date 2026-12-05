/**
 * Electric-fence material illustrations (catalogue tiles). Generic equipment only, no brands.
 * Each tile uses a 200 x 160 viewBox; labels are 11-14 units so they stay legible on a phone.
 */
import { Bolt, C, Dim, Frame, T, r1, ref, type IllustrationProps } from './_shared';

const W = 200;
const H = 160;

/** Alternating live (amber) / earth (emerald) strand colour. */
const strand = (i: number) => (i % 2 === 0 ? C.amber : C.emerald);

function Shadow({ cx = 100, cy = 150, rx = 70 }: { cx?: number; cy?: number; rx?: number }) {
  return <ellipse cx={cx} cy={cy} rx={rx} ry={5} fill="#000" opacity={0.45} />;
}

export function EnergiserIllustration({ className, idPrefix = 'sec-energiser' }: IllustrationProps) {
  const id = idPrefix;
  return (
    <Frame
      id={id}
      width={W}
      height={H}
      className={className}
      title="Electric fence energiser"
      desc="Wall-mounted fence energiser with a voltage display, a FENCE (live) output terminal and an EARTH terminal. It sends a short high-voltage pulse along the fence, typically about one pulse per second."
    >
      <Shadow cy={152} />
      <rect x={38} y={14} width={124} height={128} rx={12} fill={ref(id, 'panel')} stroke={C.slate} strokeWidth={1.5} />
      <rect x={44} y={18} width={112} height={6} rx={3} fill="#fff" opacity={0.08} />
      <rect x={54} y={30} width={92} height={34} rx={4} fill="#031419" stroke={C.cyan} strokeWidth={1.2} />
      <T x={100} y={53} size={16} fill={C.cyan} anchor="middle" weight={700} mono>
        8.0 kV
      </T>
      <path
        d="M54 86 h14 v-12 h3 v12 h26 v-12 h3 v12 h26 v-12 h3 v12 h17"
        fill="none"
        stroke={C.amber}
        strokeWidth={1.8}
        filter={ref(id, 'glow')}
      />
      <circle cx={60} cy={100} r={3} fill={C.emerald} filter={ref(id, 'glow')} />
      <circle cx={72} cy={100} r={3} fill={C.amber} />
      <circle cx={84} cy={100} r={3} fill={C.slateDark} />
      <Bolt x={140} y={100} s={0.8} fill={C.yellow} />
      <T x={70} y={118} size={11} fill={C.amber} anchor="middle" weight={700}>
        FENCE
      </T>
      <T x={130} y={118} size={11} fill={C.emerald} anchor="middle" weight={700}>
        EARTH
      </T>
      <circle cx={70} cy={130} r={6} fill={C.amber} stroke="#000" strokeWidth={1} />
      <circle cx={130} cy={130} r={6} fill={C.emerald} stroke="#000" strokeWidth={1} />
      <path d="M70 136 V158" stroke={C.amber} strokeWidth={2.2} />
      <path d="M130 136 V158" stroke={C.emerald} strokeWidth={2.2} />
    </Frame>
  );
}

export function HtWireIllustration({ className, idPrefix = 'sec-ht-wire' }: IllustrationProps) {
  const id = idPrefix;
  const rings = Array.from({ length: 11 }, (_, i) => 26 + i * 3.4);
  return (
    <Frame
      id={id}
      width={W}
      height={H}
      className={className}
      title="High-tensile fence wire coil"
      desc="A coil of high-tensile galvanised steel or aluminium fence wire, used for the live and earth strands of an electric fence."
    >
      <Shadow cy={146} rx={64} />
      <circle cx={92} cy={76} r={64} fill="#0f172a" />
      {rings.map((rad, i) => (
        <circle
          key={rad}
          cx={92}
          cy={76}
          r={r1(rad)}
          fill="none"
          stroke={i % 2 === 0 ? '#e2e8f0' : '#64748b'}
          strokeWidth={2.4}
          opacity={0.9}
        />
      ))}
      <circle cx={92} cy={76} r={22} fill={C.ink} stroke={C.slate} strokeWidth={1.2} />
      <path d="M154 90 C170 104, 176 124, 196 132" fill="none" stroke="#e2e8f0" strokeWidth={2.4} />
      <rect x={70} y={70} width={44} height={12} rx={3} fill={C.amber} opacity={0.9} />
      <T x={92} y={155} size={12} anchor="middle" weight={600}>
        HT wire
      </T>
    </Frame>
  );
}

export function WallTopBracketIllustration({ className, idPrefix = 'sec-wall-top-bracket' }: IllustrationProps) {
  const id = idPrefix;
  const ys = [30, 48, 66, 84, 102];
  return (
    <Frame
      id={id}
      width={W}
      height={H}
      className={className}
      title="Straight wall-top bracket"
      desc="A straight steel wall-top bracket bolted to the coping, carrying five strands on insulators. Strands alternate live and earth, typically 100 to 150 mm apart; brackets are fixed every 2.5 to 3 m."
    >
      <rect x={30} y={120} width={150} height={40} fill="#1e293b" />
      {[128, 140, 152].map((y, i) => (
        <g key={y} stroke="#0f172a" strokeWidth={1.5}>
          <line x1={30} y1={y} x2={180} y2={y} />
          {[0, 1, 2, 3, 4].map((k) => (
            <line key={k} x1={45 + k * 30 + (i % 2) * 15} y1={y - 12} x2={45 + k * 30 + (i % 2) * 15} y2={y} />
          ))}
        </g>
      ))}
      <rect x={26} y={113} width={158} height={8} rx={2} fill="#475569" />
      {ys.map((y, i) => (
        <line key={y} x1={36} y1={y} x2={192} y2={y} stroke={strand(i)} strokeWidth={1.8} />
      ))}
      <rect x={96} y={18} width={8} height={96} fill={ref(id, 'metalH')} />
      <rect x={84} y={108} width={32} height={6} rx={1} fill="#94a3b8" />
      <circle cx={89} cy={111} r={1.8} fill="#0f172a" />
      <circle cx={111} cy={111} r={1.8} fill="#0f172a" />
      {ys.map((y) => (
        <rect key={y} x={104} y={y - 4} width={12} height={8} rx={2} fill="#0f172a" stroke={C.slateLight} strokeWidth={1} />
      ))}
      <Dim id={id} x1={26} y1={30} x2={26} y2={48} label="100–150 mm" lx={14} ly={60} rotate={-90} />
    </Frame>
  );
}

export function AngledBracketIllustration({ className, idPrefix = 'sec-angled-bracket' }: IllustrationProps) {
  const id = idPrefix;
  const pts = [0, 1, 2, 3, 4].map((k) => {
    const d = 18 + k * 17;
    return { x: r1(130 - d * 0.7071), y: r1(92 - d * 0.7071) };
  });
  return (
    <Frame
      id={id}
      width={W}
      height={H}
      className={className}
      title="Angled 45 degree wall-top bracket"
      desc="Side view of a wall-top bracket angled 45 degrees outward over the outside face of the wall, carrying alternating live and earth strands on insulators."
    >
      <rect x={110} y={104} width={40} height={56} fill="#1e293b" />
      <rect x={106} y={98} width={48} height={7} rx={2} fill="#475569" />
      <path d="M130 98 V92 L52 14" fill="none" stroke={ref(id, 'metalH')} strokeWidth={6} strokeLinecap="round" />
      <path d="M130 98 V92 L52 14" fill="none" stroke="#cbd5e1" strokeWidth={1} opacity={0.6} />
      {pts.map((p, i) => (
        <g key={p.x}>
          <rect x={p.x - 7} y={p.y - 5} width={14} height={10} rx={2} fill="#0f172a" stroke={C.slateLight} transform={`rotate(-45 ${p.x} ${p.y})`} />
          <circle cx={p.x} cy={p.y} r={3.6} fill={strand(i)} filter={i % 2 === 0 ? ref(id, 'glow') : undefined} />
        </g>
      ))}
      <path d="M130 78 A14 14 0 0 0 120.1 82.1" fill="none" stroke={C.cyan} strokeWidth={1.2} />
      <T x={136} y={84} size={12} fill={C.cyan} weight={700}>
        45°
      </T>
      <T x={8} y={146} size={11} fill={C.slate}>
        ◄ OUTSIDE
      </T>
      <T x={194} y={146} size={11} fill={C.slate} anchor="end">
        INSIDE ►
      </T>
    </Frame>
  );
}

export function IntermediatePostIllustration({ className, idPrefix = 'sec-intermediate-post' }: IllustrationProps) {
  const id = idPrefix;
  const ys = [32, 50, 68, 86, 104, 122];
  return (
    <Frame
      id={id}
      width={W}
      height={H}
      className={className}
      title="Free-standing intermediate post with insulators"
      desc="A galvanised steel intermediate fence post set in the ground, with an insulator for each strand. Strands alternate live and earth; intermediate posts are typically 3 to 5 m apart."
    >
      <rect x={0} y={140} width={W} height={20} fill={ref(id, 'soil')} />
      <line x1={0} y1={140} x2={W} y2={140} stroke={C.slateMid} strokeWidth={1.2} />
      {ys.map((y, i) => (
        <line key={y} x1={10} y1={y} x2={190} y2={y} stroke={strand(i)} strokeWidth={1.8} />
      ))}
      <rect x={94} y={20} width={12} height={136} fill={ref(id, 'metalH')} />
      <rect x={94} y={140} width={12} height={16} fill="#000" opacity={0.35} />
      {ys.map((y) => (
        <g key={y}>
          <rect x={106} y={y - 4} width={14} height={8} rx={2} fill="#0f172a" stroke={C.slateLight} />
          <circle cx={116} cy={y} r={2} fill={C.slate} />
        </g>
      ))}
    </Frame>
  );
}

export function StrainPostIllustration({ className, idPrefix = 'sec-strain-post' }: IllustrationProps) {
  const id = idPrefix;
  const ys = [34, 52, 70, 88, 106, 124];
  return (
    <Frame
      id={id}
      width={W}
      height={H}
      className={className}
      title="Strain or corner post with stay"
      desc="A heavy strain post used at corners, gates and on long runs, braced by a stay. Each strand terminates on a strain insulator so the post stays isolated from the live wire."
    >
      <rect x={0} y={140} width={W} height={20} fill={ref(id, 'soil')} />
      <line x1={0} y1={140} x2={W} y2={140} stroke={C.slateMid} strokeWidth={1.2} />
      <line x1={62} y1={30} x2={18} y2={140} stroke={C.slateLight} strokeWidth={2} />
      <rect x={10} y={138} width={16} height={8} rx={1} fill="#475569" />
      <T x={20} y={84} size={11} fill={C.slate}>
        Stay
      </T>
      <rect x={60} y={16} width={16} height={140} fill={ref(id, 'metalH')} />
      {ys.map((y, i) => (
        <g key={y}>
          <line x1={76} y1={y} x2={88} y2={y} stroke={C.slate} strokeWidth={1.4} />
          <rect x={88} y={y - 4} width={22} height={8} rx={4} fill="#0f172a" stroke={C.slateLight} />
          <circle cx={93} cy={y} r={1.6} fill={C.slate} />
          <circle cx={105} cy={y} r={1.6} fill={C.slate} />
          <line x1={110} y1={y} x2={198} y2={y} stroke={strand(i)} strokeWidth={1.8} />
        </g>
      ))}
      <T x={198} y={150} size={11} fill={C.slate} anchor="end">
        Strain insulators
      </T>
    </Frame>
  );
}

export function InsulatorsIllustration({ className, idPrefix = 'sec-insulators' }: IllustrationProps) {
  const id = idPrefix;
  return (
    <Frame
      id={id}
      width={W}
      height={H}
      className={className}
      title="Fence insulators: pin, ring and strain"
      desc="Three common UV-stabilised insulator types: a pin or bracket insulator, a ring (bobbin) insulator that the wire runs through, and a strain insulator used where a strand terminates."
    >
      {/* Pin insulator */}
      <rect x={24} y={34} width={22} height={34} rx={5} fill="#111827" stroke={C.slateLight} />
      <line x1={24} y1={46} x2={46} y2={46} stroke={C.slate} />
      <line x1={10} y1={46} x2={60} y2={46} stroke={C.amber} strokeWidth={1.8} />
      <rect x={32} y={68} width={6} height={36} fill={ref(id, 'metalH')} />
      <path d="M32 74 l6 3 M32 80 l6 3 M32 86 l6 3 M32 92 l6 3 M32 98 l6 3" stroke="#334155" strokeWidth={1} />
      {/* Ring insulator */}
      <rect x={97} y={88} width={6} height={20} fill={ref(id, 'metalH')} />
      <circle cx={100} cy={70} r={15} fill="none" stroke="#111827" strokeWidth={9} />
      <circle cx={100} cy={70} r={15} fill="none" stroke={C.slateLight} strokeWidth={1} />
      <line x1={70} y1={70} x2={130} y2={70} stroke={C.amber} strokeWidth={1.8} />
      {/* Strain insulator */}
      <rect x={146} y={62} width={40} height={16} rx={8} fill="#111827" stroke={C.slateLight} />
      <circle cx={154} cy={70} r={3} fill={C.ink} stroke={C.slate} />
      <circle cx={178} cy={70} r={3} fill={C.ink} stroke={C.slate} />
      <path d="M154 67 C146 56, 140 64, 136 70" fill="none" stroke={C.slate} strokeWidth={1.6} />
      <path d="M178 73 C186 84, 192 76, 198 70" fill="none" stroke={C.amber} strokeWidth={1.8} />
      <T x={35} y={134} size={12} anchor="middle" weight={600}>
        Pin
      </T>
      <T x={100} y={134} size={12} anchor="middle" weight={600}>
        Ring
      </T>
      <T x={166} y={134} size={12} anchor="middle" weight={600}>
        Strain
      </T>
    </Frame>
  );
}

export function TensionerIllustration({ className, idPrefix = 'sec-tensioner' }: IllustrationProps) {
  const id = idPrefix;
  const teeth = 16;
  const pts: string[] = [];
  for (let i = 0; i < teeth * 2; i++) {
    const a = (Math.PI * i) / teeth;
    const rad = i % 2 === 0 ? 24 : 19;
    pts.push(`${r1(100 + rad * Math.cos(a))},${r1(80 + rad * Math.sin(a))}`);
  }
  return (
    <Frame
      id={id}
      width={W}
      height={H}
      className={className}
      title="In-line wire tensioner (strainer)"
      desc="An in-line ratchet strainer: the wire winds onto a toothed drum held by a pawl, so each strand can be tensioned and re-tensioned without cutting it."
    >
      <line x1={6} y1={80} x2={80} y2={80} stroke={C.amber} strokeWidth={2} />
      <line x1={120} y1={86} x2={194} y2={86} stroke={C.amber} strokeWidth={2} />
      <rect x={66} y={70} width={68} height={20} rx={4} fill="#334155" stroke={C.slate} />
      <polygon points={pts.join(' ')} fill={ref(id, 'metal')} stroke="#475569" strokeWidth={1} />
      <circle cx={100} cy={80} r={12} fill="#1e293b" stroke={C.amber} strokeWidth={2} />
      <circle cx={100} cy={80} r={4} fill={C.slateLight} />
      <path d="M118 64 L132 52" stroke={C.slateLight} strokeWidth={3} strokeLinecap="round" />
      <path d="M100 44 C120 40, 136 50, 140 66" fill="none" stroke={C.cyan} strokeWidth={1.4} markerEnd={ref(id, 'a-cyan')} />
      <T x={100} y={130} size={12} anchor="middle" weight={600}>
        Ratchet strainer
      </T>
    </Frame>
  );
}

export function EarthSpikeIllustration({ className, idPrefix = 'sec-earth-spike' }: IllustrationProps) {
  const id = idPrefix;
  return (
    <Frame
      id={id}
      width={W}
      height={H}
      className={className}
      title="Earth spike with clamp"
      desc="A galvanised earth spike driven vertically into the soil with an earth clamp at the top connecting the earth wire. Energiser earth spikes are typically at least 1 to 1.5 m long."
    >
      <rect x={0} y={44} width={W} height={116} fill={ref(id, 'soil')} />
      <line x1={0} y1={44} x2={W} y2={44} stroke={C.slateMid} strokeWidth={1.2} />
      {[60, 80, 100, 120, 140].map((y, i) => (
        <circle key={y} cx={40 + (i * 37) % 120} cy={y} r={1.4} fill="#57534e" />
      ))}
      <rect x={96} y={34} width={8} height={116} fill={ref(id, 'metalH')} />
      <path d="M96 150 L100 158 L104 150 Z" fill="#94a3b8" />
      <rect x={90} y={30} width={20} height={12} rx={2} fill="#b45309" stroke="#fbbf24" strokeWidth={1} />
      <circle cx={106} cy={36} r={2} fill="#fde68a" />
      <path d="M90 36 C70 36, 50 20, 14 20" fill="none" stroke={C.emerald} strokeWidth={2.2} />
      <T x={14} y={14} size={11} fill={C.emerald}>
        To energiser earth
      </T>
      <Dim id={id} x1={130} y1={44} x2={130} y2={156} label="≈ 1–1.5 m+" lx={136} ly={104} anchor="start" />
    </Frame>
  );
}

export function LightningDiverterIllustration({ className, idPrefix = 'sec-lightning-diverter' }: IllustrationProps) {
  const id = idPrefix;
  return (
    <Frame
      id={id}
      width={W}
      height={H}
      className={className}
      title="Lightning diverter"
      desc="A lightning diverter connected between the fence live line and its own earth spike. Its spark gap passes a lightning surge to earth instead of through the energiser."
    >
      <line x1={6} y1={30} x2={194} y2={30} stroke={C.amber} strokeWidth={2} />
      <T x={6} y={22} size={11} fill={C.amber}>
        Fence live
      </T>
      <line x1={100} y1={30} x2={100} y2={52} stroke={C.amber} strokeWidth={2} />
      <rect x={70} y={52} width={60} height={50} rx={6} fill={ref(id, 'panel')} stroke={C.slate} />
      <path d="M86 77 H95 M105 77 H114" stroke={C.slateLight} strokeWidth={3} strokeLinecap="round" />
      <path d="M95 77 L98 72 L101 80 L104 74" fill="none" stroke={C.cyan} strokeWidth={1.4} filter={ref(id, 'glow')} />
      <Bolt x={52} y={60} s={1.4} fill={C.yellow} />
      <line x1={100} y1={102} x2={100} y2={124} stroke={C.emerald} strokeWidth={2} />
      <g stroke={C.emerald} strokeWidth={2} strokeLinecap="round">
        <line x1={88} y1={124} x2={112} y2={124} />
        <line x1={92} y1={129} x2={108} y2={129} />
        <line x1={96} y1={134} x2={104} y2={134} />
      </g>
      <T x={118} y={130} size={11} fill={C.emerald}>
        Own earth spike
      </T>
      <T x={100} y={152} size={12} anchor="middle" weight={600}>
        Spark gap to earth
      </T>
    </Frame>
  );
}

export function HtCableIllustration({ className, idPrefix = 'sec-ht-cable' }: IllustrationProps) {
  const id = idPrefix;
  return (
    <Frame
      id={id}
      width={W}
      height={H}
      className={className}
      title="Double-insulated HT under-gate cable"
      desc="Double-insulated high-voltage lead-out cable in cross-section: a conductor core with two insulation layers. It carries the fence pulse underground, inside a conduit, beneath gates and driveways."
    >
      <path d="M8 120 C40 140, 70 100, 60 70 C52 46, 20 52, 30 80 C40 108, 90 120, 112 92" fill="none" stroke="#020617" strokeWidth={9} strokeLinecap="round" />
      <path d="M8 120 C40 140, 70 100, 60 70 C52 46, 20 52, 30 80 C40 108, 90 120, 112 92" fill="none" stroke="#475569" strokeWidth={1.2} />
      <circle cx={146} cy={66} r={34} fill="#0f172a" stroke={C.slateLight} strokeWidth={1.4} />
      <circle cx={146} cy={66} r={24} fill="#334155" />
      <circle cx={146} cy={66} r={12} fill={ref(id, 'metal')} stroke={C.amber} strokeWidth={1.4} />
      <T x={146} y={120} size={12} anchor="middle" weight={600}>
        Core + 2 insulation
      </T>
      <T x={146} y={136} size={12} anchor="middle" weight={600}>
        layers
      </T>
      <T x={8} y={152} size={11} fill={C.slate}>
        Run in conduit under gates
      </T>
    </Frame>
  );
}

export function WarningSignIllustration({ className, idPrefix = 'sec-warning-sign' }: IllustrationProps) {
  const id = idPrefix;
  return (
    <Frame
      id={id}
      width={W}
      height={H}
      className={className}
      title="Electric fence warning sign"
      desc="Yellow warning sign with a black hand-and-lightning symbol and the words WARNING ELECTRIC FENCE. Signs are at least 100 by 200 mm and fixed at intervals of not more than 10 m (IEC 60335-2-76)."
    >
      <line x1={0} y1={26} x2={W} y2={26} stroke={C.amber} strokeWidth={2} />
      <path d="M40 26 V36 M160 26 V36" stroke={C.slateLight} strokeWidth={2} />
      <rect x={10} y={34} width={180} height={90} rx={4} fill={C.yellow} />
      <rect x={14} y={38} width={172} height={82} rx={3} fill="none" stroke="#111" strokeWidth={2} />
      <path
        d="M24 110 L24 78 Q24 73 28.5 73 Q33 73 33 78 L33 64 Q33 59 37.5 59 Q42 59 42 64 L42 62 Q42 57 46.5 57 Q51 57 51 62 L51 66 Q51 61 55.5 61 Q60 61 60 66 L60 96 Q60 110 46 112 Z"
        fill="none"
        stroke="#111"
        strokeWidth={2.4}
        strokeLinejoin="round"
      />
      <path d="M52 42 L38 66 L48 66 L36 92 L64 58 L52 58 L62 42 Z" fill="#111" />
      <T x={128} y={68} size={16} fill="#111" anchor="middle" weight={800}>
        WARNING
      </T>
      <T x={128} y={88} size={13} fill="#111" anchor="middle" weight={700}>
        ELECTRIC
      </T>
      <T x={128} y={105} size={13} fill="#111" anchor="middle" weight={700}>
        FENCE
      </T>
      <T x={100} y={146} size={11} fill={C.slate} anchor="middle">
        min. 100 × 200 mm · every ≤ 10 m
      </T>
    </Frame>
  );
}

export function GateContactIllustration({ className, idPrefix = 'sec-gate-contact' }: IllustrationProps) {
  const id = idPrefix;
  const coil: string[] = ['M70 70'];
  for (let i = 0; i < 12; i++) coil.push(`q 4 -10 8 0 q 4 10 8 0`);
  return (
    <Frame
      id={id}
      width={W}
      height={H}
      className={className}
      title="Insulated gate handle with spring gate wire"
      desc="An insulated gate handle on a spring wire. The handle hooks onto a live anchor on the gate post and can be unhooked safely by its insulated grip."
    >
      <rect x={14} y={20} width={14} height={130} fill={ref(id, 'metalH')} />
      <rect x={28} y={64} width={14} height={12} rx={3} fill="#0f172a" stroke={C.slateLight} />
      <circle cx={48} cy={70} r={6} fill="none" stroke={C.amber} strokeWidth={2.2} />
      <path d={coil.join(' ')} fill="none" stroke={C.amber} strokeWidth={1.8} />
      <line x1={166} y1={70} x2={196} y2={70} stroke={C.amber} strokeWidth={1.8} />
      <rect x={56} y={52} width={16} height={46} rx={7} fill={C.yellow} stroke="#a16207" strokeWidth={1} />
      {[60, 66, 72, 78, 84, 90].map((y) => (
        <line key={y} x1={58} y1={y} x2={70} y2={y} stroke="#a16207" strokeWidth={1} />
      ))}
      <path d="M58 60 C46 60, 42 64, 44 70" fill="none" stroke={C.slateLight} strokeWidth={2} />
      <T x={64} y={122} size={11} anchor="middle" fill={C.yellow}>
        Insulated grip
      </T>
      <T x={128} y={98} size={11} anchor="middle" fill={C.amber}>
        Spring wire
      </T>
    </Frame>
  );
}

export function SirenIllustration({ className, idPrefix = 'sec-siren' }: IllustrationProps) {
  const id = idPrefix;
  return (
    <Frame
      id={id}
      width={W}
      height={H}
      className={className}
      title="Alarm siren and strobe"
      desc="An outdoor alarm siren with a red strobe light that sounds and flashes when the fence alarm is triggered."
    >
      <rect x={20} y={40} width={10} height={80} rx={2} fill="#334155" />
      <path d="M30 66 L66 50 V110 L30 94 Z" fill={ref(id, 'metal')} stroke={C.slate} />
      <ellipse cx={66} cy={80} rx={6} ry={30} fill="#0f172a" stroke={C.slateLight} />
      {[0, 1, 2].map((k) => (
        <path
          key={k}
          d={`M${78 + k * 10} ${60 - k * 6} Q${90 + k * 12} 80 ${78 + k * 10} ${100 + k * 6}`}
          fill="none"
          stroke={C.amber}
          strokeWidth={1.6}
          opacity={1 - k * 0.25}
        />
      ))}
      <rect x={130} y={100} width={50} height={14} rx={3} fill="#1e293b" stroke={C.slate} />
      <circle cx={155} cy={74} r={36} fill={ref(id, 'redglow')} opacity={0.6} />
      <path d="M135 100 V82 A20 20 0 0 1 175 82 V100 Z" fill={C.red} opacity={0.9} stroke="#fecaca" strokeWidth={1} />
      <path d="M143 84 A12 12 0 0 1 152 70" fill="none" stroke="#fff" strokeWidth={2} opacity={0.6} />
      <T x={100} y={146} size={12} anchor="middle" weight={600}>
        Siren + strobe
      </T>
    </Frame>
  );
}

export function KeypadIllustration({ className, idPrefix = 'sec-keypad' }: IllustrationProps) {
  const id = idPrefix;
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];
  return (
    <Frame
      id={id}
      width={W}
      height={H}
      className={className}
      title="LCD keypad alarm panel"
      desc="Wall-mounted LCD keypad used to arm and disarm the fence alarm by zone, showing zone status."
    >
      <rect x={40} y={6} width={120} height={150} rx={10} fill={ref(id, 'panel')} stroke={C.slate} strokeWidth={1.4} />
      <rect x={50} y={16} width={100} height={30} rx={3} fill="#031419" stroke={C.cyan} />
      <T x={100} y={35} size={11} fill={C.cyan} anchor="middle" mono weight={700}>
        ZONE 1 ARMED
      </T>
      <circle cx={56} cy={56} r={3} fill={C.red} filter={ref(id, 'glow')} />
      <circle cx={68} cy={56} r={3} fill={C.emerald} />
      {keys.map((k, i) => {
        const x = 56 + (i % 3) * 30;
        const y = 66 + Math.floor(i / 3) * 22;
        return (
          <g key={k}>
            <rect x={x} y={y} width={26} height={17} rx={4} fill="#1e293b" stroke="#475569" />
            <T x={x + 13} y={y + 13} size={11} anchor="middle" fill={C.slateLight} weight={700}>
              {k}
            </T>
          </g>
        );
      })}
    </Frame>
  );
}

export function GsmModuleIllustration({ className, idPrefix = 'sec-gsm-module' }: IllustrationProps) {
  const id = idPrefix;
  return (
    <Frame
      id={id}
      width={W}
      height={H}
      className={className}
      title="GSM and app monitoring module"
      desc="A GSM communicator with antenna and SIM card that sends fence alarms and status to a phone by SMS, call or app notification."
    >
      <line x1={48} y1={50} x2={48} y2={14} stroke={C.slateLight} strokeWidth={3} strokeLinecap="round" />
      <rect x={14} y={50} width={80} height={70} rx={8} fill={ref(id, 'panel')} stroke={C.slate} />
      <path d="M26 64 H48 L54 70 V96 H26 Z" fill="#b45309" stroke="#fbbf24" />
      <rect x={30} y={74} width={16} height={14} rx={1} fill="#fbbf24" />
      {[0, 1, 2, 3].map((k) => (
        <rect key={k} x={62 + k * 7} y={92 - k * 6} width={4} height={8 + k * 6} fill={C.cyan} />
      ))}
      <T x={54} y={136} size={11} anchor="middle" fill={C.slate}>
        GSM
      </T>
      {[0, 1, 2].map((k) => (
        <path key={k} d={`M${102 + k * 8} 70 q6 15 0 30`} fill="none" stroke={C.cyan} strokeWidth={1.6} opacity={1 - k * 0.25} />
      ))}
      <rect x={136} y={30} width={50} height={100} rx={8} fill="#0f172a" stroke={C.slateLight} strokeWidth={1.4} />
      <rect x={141} y={40} width={40} height={80} rx={3} fill="#020617" />
      <rect x={144} y={56} width={34} height={36} rx={3} fill={C.red} opacity={0.85} />
      <T x={161} y={72} size={11} anchor="middle" fill="#fff" weight={700}>
        ALERT
      </T>
      <T x={161} y={86} size={11} anchor="middle" fill="#fff">
        Zone 1
      </T>
    </Frame>
  );
}

export function FenceTesterIllustration({ className, idPrefix = 'sec-fence-tester' }: IllustrationProps) {
  const id = idPrefix;
  return (
    <Frame
      id={id}
      width={W}
      height={H}
      className={className}
      title="Digital fence voltage tester and fault finder"
      desc="A hand-held digital tester: the hook touches the live strand and the earth lead goes to ground to read the pulse voltage; fault-finder arrows point towards the leak."
    >
      <line x1={0} y1={16} x2={W} y2={16} stroke={C.amber} strokeWidth={2} />
      <path d="M100 16 C92 16, 92 28, 100 30 V40" fill="none" stroke={C.slateLight} strokeWidth={2.4} />
      <rect x={70} y={40} width={60} height={96} rx={10} fill={ref(id, 'panel')} stroke={C.slate} strokeWidth={1.4} />
      <rect x={78} y={50} width={44} height={26} rx={3} fill="#031419" stroke={C.cyan} />
      <T x={100} y={68} size={13} fill={C.cyan} anchor="middle" mono weight={700}>
        7.9kV
      </T>
      <path d="M80 94 l8 -6 v12 Z" fill={C.amber} />
      <path d="M120 94 l-8 -6 v12 Z" fill={C.slateDark} />
      <T x={100} y={98} size={11} anchor="middle" fill={C.slate}>
        A
      </T>
      <rect x={86} y={108} width={28} height={12} rx={3} fill="#1e293b" stroke="#475569" />
      <path d="M100 136 C100 150, 150 150, 160 132 V122" fill="none" stroke={C.emerald} strokeWidth={2} />
      <rect x={156} y={112} width={8} height={12} rx={1} fill="#94a3b8" />
      <line x1={140} y1={152} x2={196} y2={152} stroke={C.slateMid} />
      <line x1={160} y1={132} x2={160} y2={152} stroke={C.slateLight} strokeWidth={2} />
      <T x={6} y={152} size={11} fill={C.emerald}>
        Earth probe
      </T>
      <T x={6} y={34} size={11} fill={C.amber}>
        Live
      </T>
    </Frame>
  );
}
