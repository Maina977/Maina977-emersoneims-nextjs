/**
 * Electric-fence technical diagrams (400-unit wide viewBoxes, labels 11-13 units).
 * Figures used are typical installation guidance only; site design follows the
 * energiser maker's instructions and IEC 60335-2-76.
 */
import { Bolt, C, Callout, Dim, Frame, Lines, T, r1, ref, type IllustrationProps } from './_shared';

const strand = (i: number) => (i % 2 === 0 ? C.amber : C.emerald);

function Legend({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <circle cx={x} cy={y - 4} r={4} fill={C.amber} />
      <T x={x + 8} y={y} size={11} fill={C.amber}>
        Live
      </T>
      <circle cx={x + 48} cy={y - 4} r={4} fill={C.emerald} />
      <T x={x + 56} y={y} size={11} fill={C.emerald}>
        Earth
      </T>
    </g>
  );
}

function WallSection({ id, x, top, bottom }: { id: string; x: number; top: number; bottom: number }) {
  return (
    <g>
      <rect x={x} y={top + 8} width={40} height={bottom - top - 8} fill="#1e293b" stroke="#334155" />
      <rect x={x} y={top + 8} width={40} height={bottom - top - 8} fill={ref(id, 'hatch')} opacity={0.5} />
      <rect x={x - 5} y={top} width={50} height={8} rx={2} fill="#475569" />
    </g>
  );
}

export function WallTopFenceSection({ className, idPrefix = 'sec-wall-top-section' }: IllustrationProps) {
  const id = idPrefix;
  const ys = [48, 70, 92, 114, 136];
  const ang = [0, 1, 2, 3, 4].map((k) => {
    const d = 22 + k * 22;
    return { x: r1(300 - d * 0.7071), y: r1(140 - d * 0.7071) };
  });
  return (
    <Frame
      id={id}
      width={400}
      height={320}
      grid
      className={className}
      title="Wall-top electric fence cross-section: straight and angled brackets"
      desc="Cross-sections of a perimeter wall with a straight wall-top bracket and a 45 degree angled bracket leaning outward. Five strands alternate live and earth on insulators, typically 100 to 150 mm apart. Brackets are fixed every 2.5 to 3 m along the wall."
    >
      <T x={100} y={22} size={13} anchor="middle" weight={700} fill="#e2e8f0">
        Straight bracket
      </T>
      <T x={300} y={22} size={13} anchor="middle" weight={700} fill="#e2e8f0">
        Angled 45° bracket
      </T>
      <line x1={200} y1={34} x2={200} y2={280} stroke={C.slateDark} strokeDasharray="4 4" />

      {/* Straight */}
      <WallSection id={id} x={85} top={152} bottom={280} />
      <rect x={103} y={40} width={5} height={114} fill={ref(id, 'metalH')} />
      {ys.map((y, i) => (
        <g key={y}>
          <rect x={90} y={y - 5} width={14} height={10} rx={2} fill="#0f172a" stroke={C.slateLight} />
          <circle cx={95} cy={y} r={4} fill={strand(i)} filter={i % 2 === 0 ? ref(id, 'glow') : undefined} />
        </g>
      ))}
      <Dim id={id} x1={72} y1={48} x2={72} y2={70} label="100–150 mm" lx={66} ly={63} anchor="end" />
      <Dim id={id} x1={140} y1={160} x2={140} y2={280} label="Wall" lx={146} ly={216} anchor="start" />
      <T x={146} y={230} size={11}>
        height
      </T>

      {/* Angled */}
      <WallSection id={id} x={280} top={152} bottom={280} />
      <path d="M300 152 V140 L210 50" fill="none" stroke={ref(id, 'metalH')} strokeWidth={5} strokeLinejoin="round" />
      <path d="M300 152 V140 L210 50" fill="none" stroke={C.slateLight} strokeWidth={1} opacity={0.5} />
      {ang.map((p, i) => (
        <g key={p.x}>
          <rect x={p.x - 7} y={p.y - 5} width={14} height={10} rx={2} fill="#0f172a" stroke={C.slateLight} transform={`rotate(-45 ${p.x} ${p.y})`} />
          <circle cx={p.x} cy={p.y} r={4} fill={strand(i)} filter={i % 2 === 0 ? ref(id, 'glow') : undefined} />
        </g>
      ))}
      <path d="M300 122 A18 18 0 0 0 287.3 127.3" fill="none" stroke={C.cyan} strokeWidth={1.4} />
      <T x={306} y={128} size={12} fill={C.cyan} weight={700}>
        45°
      </T>
      <Dim id={id} x1={340} y1={160} x2={340} y2={280} label="Wall" lx={346} ly={216} anchor="start" />
      <T x={346} y={230} size={11}>
        height
      </T>
      <Callout x={232} y={72} tx={240} ty={44} text="Leans outward" color={C.cyan} size={11} />

      <line x1={10} y1={280} x2={390} y2={280} stroke={C.slateMid} strokeWidth={1.4} />
      <T x={14} y={296} size={11} fill={C.slate}>
        ◄ Outside
      </T>
      <T x={386} y={296} size={11} fill={C.slate} anchor="end">
        Inside ►
      </T>
      <Legend x={120} y={312} />
      <T x={224} y={312} size={11} fill={C.slate}>
        Brackets every 2.5–3 m
      </T>
    </Frame>
  );
}

export function FreeStandingFenceElevation({ className, idPrefix = 'sec-free-standing-elevation' }: IllustrationProps) {
  const id = idPrefix;
  const ground = 200;
  const ys = [70, 90, 110, 130, 150, 170];
  const posts = [120, 200, 280];
  return (
    <Frame
      id={id}
      width={400}
      height={290}
      grid
      className={className}
      title="Free-standing electric fence elevation"
      desc="Side elevation of a free-standing electric fence run: strain posts with stays at each end, intermediate posts typically 3 to 5 m apart, in-line tensioners on each strand, evenly spaced strands about 100 to 150 mm apart alternating live and earth, and warning signs at intervals of not more than 10 m. Strainers are placed at corners, gates and roughly every 50 m on long runs."
    >
      <rect x={0} y={ground} width={400} height={90} fill={ref(id, 'soil')} />
      <line x1={0} y1={ground} x2={400} y2={ground} stroke={C.slateMid} strokeWidth={1.4} />
      {/* stays */}
      <line x1={36} y1={64} x2={10} y2={ground} stroke={C.slateLight} strokeWidth={1.8} />
      <line x1={364} y1={64} x2={390} y2={ground} stroke={C.slateLight} strokeWidth={1.8} />
      {/* strands */}
      {ys.map((y, i) => (
        <line key={y} x1={56} y1={y} x2={344} y2={y} stroke={strand(i)} strokeWidth={1.6} filter={i % 2 === 0 ? ref(id, 'glow') : undefined} />
      ))}
      {/* strain posts */}
      {[40, 360].map((x) => (
        <g key={x}>
          <rect x={x - 6} y={56} width={12} height={ground - 56 + 14} fill={ref(id, 'metalH')} />
          {ys.map((y) => (
            <rect key={y} x={x < 200 ? x + 6 : x - 22} y={y - 3} width={16} height={6} rx={3} fill="#0f172a" stroke={C.slateLight} strokeWidth={0.8} />
          ))}
        </g>
      ))}
      {/* tensioners */}
      {ys.map((y) => (
        <g key={y}>
          <rect x={66} y={y - 4} width={12} height={8} rx={2} fill="#475569" stroke={C.slateLight} strokeWidth={0.8} />
          <circle cx={72} cy={y} r={2} fill={C.slateLight} />
        </g>
      ))}
      {/* intermediate posts */}
      {posts.map((x) => (
        <g key={x}>
          <rect x={x - 3} y={62} width={6} height={ground - 62 + 10} fill={ref(id, 'metalH')} />
          {ys.map((y) => (
            <rect key={y} x={x + 3} y={y - 3} width={7} height={6} rx={1.5} fill="#0f172a" stroke={C.slateLight} strokeWidth={0.8} />
          ))}
        </g>
      ))}
      {/* warning sign */}
      <path d="M156 110 V114 M178 110 V114" stroke={C.slateLight} strokeWidth={1} />
      <rect x={152} y={113} width={30} height={14} rx={1.5} fill={C.yellow} stroke="#111" strokeWidth={0.8} />
      <Bolt x={167} y={120} s={0.55} fill="#111" />

      <Callout x={40} y={58} tx={40} ty={40} text="Strain post" anchor="middle" />
      <Callout x={72} y={110} tx={128} ty={40} text="Tensioners" anchor="middle" />
      <Callout x={167} y={113} tx={214} ty={40} text="Warning sign" anchor="middle" />
      <Callout x={280} y={62} tx={316} ty={40} text="Intermediate post" anchor="middle" />
      <T x={14} y={150} size={11} fill={C.slate}>
        Stay
      </T>

      <Dim id={id} x1={120} y1={218} x2={200} y2={218} label="3–5 m" />
      <Dim id={id} x1={40} y1={246} x2={360} y2={246} label="Strainers ≈ every 50 m, at corners and gates" />
      <Legend x={16} y={280} />
      <T x={120} y={280} size={11} fill={C.slate}>
        Even strand spacing ≈ 100–150 mm · signs ≤ 10 m apart
      </T>
    </Frame>
  );
}

export function EarthingDiagram({ className, idPrefix = 'sec-earthing' }: IllustrationProps) {
  const id = idPrefix;
  const ground = 150;
  const spikes = [210, 280, 350];
  return (
    <Frame
      id={id}
      width={400}
      height={330}
      grid
      className={className}
      title="Energiser earthing system"
      desc="The energiser earth terminal is connected by earth wire to at least three earth spikes, each about 1 to 1.5 m or longer, spaced about 3 m apart. The earth field is kept well away from the building or utility earth, a common guide being at least 10 m. The earth should be measured at commissioning. Not to scale."
    >
      <rect x={0} y={ground} width={400} height={180} fill={ref(id, 'soil')} />
      <line x1={0} y1={ground} x2={400} y2={ground} stroke={C.slateMid} strokeWidth={1.4} />
      {/* building */}
      <path d="M10 150 V70 L50 40 L90 70 V150 Z" fill="#0f172a" stroke={C.slate} strokeWidth={1.4} />
      <T x={50} y={110} size={11} anchor="middle" fill={C.slate}>
        Building
      </T>
      {/* building earth */}
      <line x1={50} y1={150} x2={50} y2={240} stroke="#a8a29e" strokeWidth={3} />
      <T x={50} y={256} size={11} anchor="middle" fill="#a8a29e">
        Building earth
      </T>
      {/* energiser */}
      <rect x={100} y={60} width={56} height={44} rx={6} fill={ref(id, 'panel')} stroke={C.amber} strokeWidth={1.4} />
      <T x={128} y={86} size={11} anchor="middle" fill="#e2e8f0" weight={700}>
        Energiser
      </T>
      <path d="M114 60 V36 H392" fill="none" stroke={C.amber} strokeWidth={2} filter={ref(id, 'glow')} />
      <T x={392} y={30} size={11} anchor="end" fill={C.amber}>
        To fence (live)
      </T>
      {/* earth lead */}
      <path d={`M142 104 V164 H${spikes[2]}`} fill="none" stroke={C.emerald} strokeWidth={2.2} />
      <circle cx={142} cy={104} r={3} fill={C.emerald} />
      {spikes.map((x) => (
        <g key={x}>
          <rect x={x - 3} y={160} width={6} height={90} fill={ref(id, 'metalH')} />
          <path d={`M${x - 3} 250 L${x} 258 L${x + 3} 250 Z`} fill="#94a3b8" />
          <rect x={x - 6} y={158} width={12} height={8} rx={1} fill="#b45309" />
        </g>
      ))}
      <Callout x={176} y={164} tx={166} ty={196} text={['Galvanised', 'earth wire']} color={C.emerald} size={11} anchor="end" />
      <Dim id={id} x1={210} y1={136} x2={280} y2={136} label="≈ 3 m" />
      <Dim id={id} x1={280} y1={136} x2={350} y2={136} label="≈ 3 m" />
      <Dim id={id} x1={376} y1={164} x2={376} y2={256} label="≈ 1–1.5 m+" lx={370} ly={210} rotate={-90} />
      <T x={280} y={276} size={11} anchor="middle" fill={C.emerald}>
        At least 3 earth spikes
      </T>
      <Dim id={id} x1={50} y1={294} x2={210} y2={294} label="Well away · common guide ≥ 10 m" ly={289} />
      <rect x={60} y={304} width={280} height={20} rx={4} fill={C.emerald} fillOpacity={0.12} stroke={C.emerald} strokeOpacity={0.6} />
      <T x={200} y={318} size={12} anchor="middle" fill={C.emerald} weight={700}>
        Measure earth at commissioning
      </T>
      <T x={392} y={318} size={11} anchor="end" fill={C.slateMid}>
        Not to scale
      </T>
    </Frame>
  );
}

export function GateUnderRunDiagram({ className, idPrefix = 'sec-gate-under-run' }: IllustrationProps) {
  const id = idPrefix;
  const ground = 180;
  const ys = [80, 100, 120, 140, 160];
  return (
    <Frame
      id={id}
      width={400}
      height={290}
      grid
      className={className}
      title="Gate under-run: HT cable in conduit beneath the driveway"
      desc="At a gate opening the fence is continued underground: double-insulated high-voltage cable runs inside a conduit beneath the driveway to connect the fence on both sides of the gate. An insulated gate handle on a spring wire is an optional way to keep the circuit across the opening."
    >
      <rect x={0} y={ground} width={400} height={110} fill={ref(id, 'soil')} />
      <line x1={0} y1={ground} x2={400} y2={ground} stroke={C.slateMid} strokeWidth={1.4} />
      <rect x={120} y={ground - 3} width={160} height={6} fill="#475569" />
      {/* fences */}
      {ys.map((y, i) => (
        <g key={y}>
          <line x1={0} y1={y} x2={112} y2={y} stroke={strand(i)} strokeWidth={1.6} />
          <line x1={288} y1={y} x2={400} y2={y} stroke={strand(i)} strokeWidth={1.6} />
        </g>
      ))}
      {[40, 360].map((x) => (
        <rect key={x} x={x - 3} y={70} width={6} height={ground - 66} fill={ref(id, 'metalH')} />
      ))}
      {[116, 284].map((x) => (
        <rect key={x} x={x - 6} y={60} width={12} height={ground - 52} fill={ref(id, 'metalH')} />
      ))}
      {/* gate leaf (not live) */}
      <rect x={126} y={84} width={148} height={92} fill="none" stroke={C.slate} strokeWidth={2} />
      {[146, 166, 186, 206, 226, 246].map((x) => (
        <line key={x} x1={x} y1={84} x2={x} y2={176} stroke={C.slateMid} strokeWidth={1.2} />
      ))}
      <T x={200} y={138} size={11} anchor="middle" fill={C.slate}>
        Gate
      </T>
      {/* optional gate handle */}
      <path d="M122 66 q5 -8 10 0 q5 8 10 0 q5 -8 10 0 q5 8 10 0 q5 -8 10 0 q5 8 10 0 q5 -8 10 0 q5 8 10 0 q5 -8 10 0 q5 8 10 0 q5 -8 10 0 q5 8 10 0 q5 -8 10 0 q5 8 10 0 H258" fill="none" stroke={C.amber} strokeWidth={1.4} strokeDasharray="3 2" />
      <rect x={258} y={60} width={18} height={12} rx={5} fill={C.yellow} />
      <T x={200} y={50} size={11} anchor="middle" fill={C.yellow}>
        Option: insulated gate handle
      </T>
      {/* conduit + cable */}
      <path d="M116 170 V236 H284 V170" fill="none" stroke="#475569" strokeWidth={10} strokeLinejoin="round" />
      <path d="M116 170 V236 H284 V170" fill="none" stroke="#1e293b" strokeWidth={6} strokeLinejoin="round" />
      <path d="M112 80 H116 V236 H284 V80 H288" fill="none" stroke={C.amber} strokeWidth={1.8} filter={ref(id, 'glow')} />
      <T x={200} y={204} size={11} anchor="middle" fill={C.amber}>
        Double-insulated HT cable
      </T>
      <T x={200} y={256} size={11} anchor="middle" fill={C.slateLight}>
        in conduit under the driveway
      </T>
      <Dim id={id} x1={122} y1={276} x2={278} y2={276} label="Gate opening" ly={271} />
      <T x={6} y={64} size={11} fill={C.slate}>
        Fence
      </T>
      <T x={394} y={64} size={11} fill={C.slate} anchor="end">
        Fence
      </T>
    </Frame>
  );
}

export function FenceZonesDiagram({ className, idPrefix = 'sec-fence-zones' }: IllustrationProps) {
  const id = idPrefix;
  return (
    <Frame
      id={id}
      width={400}
      height={330}
      grid
      className={className}
      title="Fence zones plan from a multi-zone energiser"
      desc="Plan view of a property. A two-zone energiser on the house feeds Zone 1 (left and top boundaries) and Zone 2 (right and bottom boundaries), so an alarm shows which side was touched. A keypad inside arms and disarms each zone, a siren sounds outside, and the earth field is placed away from the building earth. The gate is crossed by under-gate cable."
    >
      <rect x={30} y={50} width={340} height={240} fill="#0b1220" opacity={0.6} />
      {/* Zone 1: left + top */}
      <path d="M30 284 V50 H364" fill="none" stroke={C.amber} strokeWidth={3} filter={ref(id, 'glow')} />
      {/* Zone 2: right + bottom with gate gap */}
      <path d="M370 56 V290 H230 M180 290 H36" fill="none" stroke={C.yellow} strokeWidth={3} strokeDasharray="10 4" />
      <path d="M180 290 V302 H230 V290" fill="none" stroke={C.yellow} strokeWidth={1.4} strokeDasharray="3 2" />
      <T x={205} y={318} size={11} anchor="middle" fill={C.slate}>
        Gate · under-gate cable
      </T>
      <T x={200} y={40} size={13} anchor="middle" weight={800} fill={C.amber}>
        ZONE 1
      </T>
      <T x={384} y={175} size={13} anchor="middle" weight={800} fill={C.yellow} transform="rotate(90 384 175)">
        ZONE 2
      </T>
      {/* house */}
      <rect x={140} y={110} width={120} height={90} rx={4} fill="#0f172a" stroke={C.slate} strokeWidth={1.6} />
      <T x={200} y={160} size={12} anchor="middle" weight={700} fill="#e2e8f0">
        House
      </T>
      {/* energiser + feeds */}
      <rect x={144} y={114} width={26} height={16} rx={3} fill={C.amber} fillOpacity={0.2} stroke={C.amber} />
      <path d="M150 114 V50" stroke={C.amber} strokeWidth={1.6} />
      <path d="M164 114 V76 H370" fill="none" stroke={C.yellow} strokeWidth={1.6} strokeDasharray="5 3" />
      <Callout x={144} y={122} tx={40} ty={96} text={['2-zone', 'energiser']} color={C.amber} size={11} />
      {/* keypad */}
      <rect x={236} y={150} width={14} height={18} rx={2} fill="#020617" stroke={C.cyan} />
      <Callout x={250} y={159} tx={282} ty={150} text="Keypad" color={C.cyan} size={11} />
      {/* siren */}
      <circle cx={256} cy={114} r={6} fill={C.red} filter={ref(id, 'glow')} />
      <Callout x={262} y={112} tx={292} ty={100} text="Siren" color={C.red} size={11} />
      {/* earth field */}
      <path d="M158 130 V240 H68" fill="none" stroke={C.emerald} strokeWidth={1.6} />
      {[68, 88, 108].map((x) => (
        <g key={x}>
          <circle cx={x} cy={240} r={4} fill={C.emerald} />
        </g>
      ))}
      <Lines x={46} y={258} lines={['Earth field, away', 'from building earth']} size={11} fill={C.emerald} />
    </Frame>
  );
}
