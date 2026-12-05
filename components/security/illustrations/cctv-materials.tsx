/**
 * CCTV material illustrations (catalogue tiles). Generic equipment only, no brands.
 * Each tile uses a 200 x 160 viewBox.
 */
import { Bolt, C, Frame, T, ref, type IllustrationProps } from './_shared';

const W = 200;
const H = 160;

function Shadow({ cx = 100, cy = 150, rx = 70 }: { cx?: number; cy?: number; rx?: number }) {
  return <ellipse cx={cx} cy={cy} rx={rx} ry={5} fill="#000" opacity={0.45} />;
}

function IrRing({ cx, cy, rad, n = 8 }: { cx: number; cy: number; rad: number; n?: number }) {
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const a = (2 * Math.PI * i) / n;
        return (
          <circle
            key={i}
            cx={Math.round((cx + rad * Math.cos(a)) * 10) / 10}
            cy={Math.round((cy + rad * Math.sin(a)) * 10) / 10}
            r={1.6}
            fill="#7f1d1d"
            stroke={C.red}
            strokeWidth={0.6}
          />
        );
      })}
    </g>
  );
}

export function BulletCameraIllustration({ className, idPrefix = 'sec-bullet-camera' }: IllustrationProps) {
  const id = idPrefix;
  return (
    <Frame
      id={id}
      width={W}
      height={H}
      className={className}
      title="Bullet camera"
      desc="Wall-mounted bullet CCTV camera with sunshield, lens and infrared LEDs for night vision. Night range depends on the model's data sheet."
    >
      <path d="M170 72 L200 52 V100 Z" fill={C.cyan} opacity={0.1} />
      <rect x={10} y={56} width={10} height={60} rx={2} fill="#334155" stroke={C.slate} />
      <path d="M20 86 H48 L62 80" fill="none" stroke={C.slateLight} strokeWidth={5} strokeLinecap="round" />
      <rect x={52} y={58} width={118} height={30} rx={12} fill={ref(id, 'metal')} stroke={C.slate} />
      <rect x={46} y={50} width={130} height={8} rx={4} fill="#e2e8f0" stroke={C.slate} />
      <ellipse cx={168} cy={73} rx={9} ry={15} fill="#0f172a" stroke={C.slateLight} />
      <IrRing cx={168} cy={73} rad={10} />
      <circle cx={168} cy={73} r={6} fill={ref(id, 'glass')} />
      <T x={100} y={130} size={12} anchor="middle" weight={600}>
        Bullet
      </T>
    </Frame>
  );
}

export function DomeCameraIllustration({ className, idPrefix = 'sec-dome-camera' }: IllustrationProps) {
  const id = idPrefix;
  return (
    <Frame
      id={id}
      width={W}
      height={H}
      className={className}
      title="Dome camera"
      desc="Ceiling or eave-mounted dome camera with a protective clear dome over the lens, harder to tamper with and discreet."
    >
      <rect x={30} y={30} width={140} height={8} rx={2} fill="#334155" />
      <ellipse cx={100} cy={46} rx={56} ry={10} fill={ref(id, 'metal')} stroke={C.slate} />
      <path d="M50 50 A50 50 0 0 0 150 50 Z" fill="#0f172a" opacity={0.85} stroke={C.slateLight} />
      <path d="M50 50 A50 50 0 0 0 150 50" fill="none" stroke={C.cyan} strokeWidth={1} opacity={0.6} />
      <circle cx={100} cy={70} r={16} fill="#020617" stroke={C.slate} />
      <IrRing cx={100} cy={70} rad={20} n={10} />
      <circle cx={100} cy={70} r={8} fill={ref(id, 'glass')} />
      <path d="M68 60 A36 36 0 0 0 80 88" fill="none" stroke="#fff" strokeWidth={2} opacity={0.25} />
      <T x={100} y={130} size={12} anchor="middle" weight={600}>
        Dome
      </T>
    </Frame>
  );
}

export function TurretCameraIllustration({ className, idPrefix = 'sec-turret-camera' }: IllustrationProps) {
  const id = idPrefix;
  return (
    <Frame
      id={id}
      width={W}
      height={H}
      className={className}
      title="Turret (eyeball) camera"
      desc="Turret or eyeball camera: a ball-shaped camera in an open cup mount, with infrared LEDs around the lens and no dome to reflect IR light."
    >
      <rect x={40} y={22} width={120} height={8} rx={2} fill="#334155" />
      <path d="M58 30 H142 L134 58 H66 Z" fill={ref(id, 'metal')} stroke={C.slate} />
      <circle cx={100} cy={74} r={34} fill={ref(id, 'dark')} stroke={C.slateLight} strokeWidth={1.2} />
      <circle cx={108} cy={80} r={18} fill="#020617" stroke={C.slate} />
      <IrRing cx={108} cy={80} rad={14} n={10} />
      <circle cx={108} cy={80} r={8} fill={ref(id, 'glass')} />
      <T x={100} y={136} size={12} anchor="middle" weight={600}>
        Turret
      </T>
    </Frame>
  );
}

export function PtzCameraIllustration({ className, idPrefix = 'sec-ptz-camera' }: IllustrationProps) {
  const id = idPrefix;
  return (
    <Frame
      id={id}
      width={W}
      height={H}
      className={className}
      title="PTZ camera"
      desc="Pan-tilt-zoom camera on a pendant wall mount. It can be steered and zoomed remotely to follow activity across a wide area."
    >
      <rect x={10} y={10} width={10} height={50} rx={2} fill="#334155" />
      <path d="M20 26 H90 V40" fill="none" stroke={C.slateLight} strokeWidth={6} strokeLinejoin="round" />
      <rect x={66} y={40} width={48} height={34} rx={8} fill={ref(id, 'metal')} stroke={C.slate} />
      <path d="M62 74 H118 A28 28 0 0 1 62 74 Z" fill="#0f172a" stroke={C.slateLight} />
      <circle cx={96} cy={86} r={9} fill={ref(id, 'glass')} />
      <path d="M132 60 A40 12 0 1 1 48 60" fill="none" stroke={C.cyan} strokeWidth={1.6} markerEnd={ref(id, 'a-cyan')} />
      <path d="M140 76 A30 30 0 0 1 132 112" fill="none" stroke={C.cyan} strokeWidth={1.6} markerEnd={ref(id, 'a-cyan')} />
      <T x={150} y={48} size={11} fill={C.cyan}>
        Pan
      </T>
      <T x={150} y={100} size={11} fill={C.cyan}>
        Tilt
      </T>
      <T x={100} y={140} size={12} anchor="middle" weight={600}>
        PTZ
      </T>
    </Frame>
  );
}

function RecorderBox({ id, label }: { id: string; label: string }) {
  return (
    <g>
      <path d="M20 54 L36 40 H196 L180 54 Z" fill="#334155" />
      <rect x={20} y={54} width={160} height={36} rx={3} fill={ref(id, 'panel')} stroke={C.slate} />
      <T x={34} y={77} size={13} fill={C.cyan} weight={800} spacing={1}>
        {label}
      </T>
      <rect x={80} y={64} width={50} height={16} rx={2} fill="#020617" stroke="#475569" />
      <circle cx={146} cy={72} r={2.5} fill={C.emerald} />
      <circle cx={156} cy={72} r={2.5} fill={C.cyan} />
      <circle cx={166} cy={72} r={2.5} fill={C.red} />
    </g>
  );
}

export function NvrIllustration({ className, idPrefix = 'sec-nvr' }: IllustrationProps) {
  const id = idPrefix;
  return (
    <Frame
      id={id}
      width={W}
      height={H}
      className={className}
      title="NVR network video recorder"
      desc="A network video recorder (NVR) that records IP cameras over the network onto internal surveillance hard drives, with network (RJ45) ports on the rear."
    >
      <Shadow cy={98} rx={84} />
      <RecorderBox id={id} label="NVR" />
      <rect x={20} y={108} width={160} height={30} rx={3} fill="#0f172a" stroke="#475569" />
      {[0, 1, 2, 3, 4, 5].map((k) => (
        <rect key={k} x={30 + k * 18} y={116} width={13} height={12} rx={1} fill="#020617" stroke={C.cyan} />
      ))}
      <T x={176} y={127} size={11} fill={C.slate} anchor="end">
        RJ45
      </T>
      <T x={100} y={154} size={11} fill={C.slate} anchor="middle">
        Rear: network ports
      </T>
    </Frame>
  );
}

export function DvrIllustration({ className, idPrefix = 'sec-dvr' }: IllustrationProps) {
  const id = idPrefix;
  return (
    <Frame
      id={id}
      width={W}
      height={H}
      className={className}
      title="DVR digital video recorder"
      desc="A digital video recorder (DVR) for analogue cameras, connected by coaxial cable to BNC inputs on the rear and recording to an internal hard drive."
    >
      <Shadow cy={98} rx={84} />
      <RecorderBox id={id} label="DVR" />
      <rect x={20} y={108} width={160} height={30} rx={3} fill="#0f172a" stroke="#475569" />
      {[0, 1, 2, 3, 4, 5].map((k) => (
        <g key={k}>
          <circle cx={36 + k * 18} cy={122} r={6} fill={ref(id, 'metal')} />
          <circle cx={36 + k * 18} cy={122} r={2} fill="#020617" />
        </g>
      ))}
      <T x={176} y={127} size={11} fill={C.slate} anchor="end">
        BNC
      </T>
      <T x={100} y={154} size={11} fill={C.slate} anchor="middle">
        Rear: coax inputs
      </T>
    </Frame>
  );
}

export function HddIllustration({ className, idPrefix = 'sec-hdd' }: IllustrationProps) {
  const id = idPrefix;
  return (
    <Frame
      id={id}
      width={W}
      height={H}
      className={className}
      title="Surveillance hard drive"
      desc="A 3.5-inch surveillance-class hard drive, designed for continuous video recording in an NVR or DVR."
    >
      <rect x={44} y={12} width={112} height={136} rx={6} fill={ref(id, 'metal')} stroke={C.slate} />
      <circle cx={100} cy={66} r={42} fill="#0f172a" stroke={C.slateLight} />
      <circle cx={100} cy={66} r={38} fill="none" stroke={C.cyan} strokeOpacity={0.25} />
      <circle cx={100} cy={66} r={28} fill="none" stroke={C.cyan} strokeOpacity={0.2} />
      <circle cx={100} cy={66} r={7} fill={C.slateLight} />
      <path d="M140 120 L112 76" stroke={C.slateLight} strokeWidth={4} strokeLinecap="round" />
      <circle cx={140} cy={120} r={7} fill="#475569" stroke={C.slateLight} />
      <rect x={60} y={132} width={50} height={8} rx={1} fill="#1e293b" />
    </Frame>
  );
}

export function PoeSwitchIllustration({ className, idPrefix = 'sec-poe-switch' }: IllustrationProps) {
  const id = idPrefix;
  return (
    <Frame
      id={id}
      width={W}
      height={H}
      className={className}
      title="PoE network switch"
      desc="A Power-over-Ethernet switch: each RJ45 port sends both data and power to an IP camera over one network cable, plus an uplink port to the NVR or router."
    >
      <Shadow cy={112} rx={88} />
      <path d="M10 64 L24 50 H196 L182 64 Z" fill="#334155" />
      <rect x={10} y={64} width={172} height={42} rx={3} fill={ref(id, 'panel')} stroke={C.slate} />
      {Array.from({ length: 8 }, (_, k) => (
        <g key={k}>
          <circle cx={24 + k * 17} cy={72} r={1.8} fill={C.emerald} />
          <path
            d={`M${18 + k * 17} 80 h13 v14 h-3 v3 h-7 v-3 h-3 Z`}
            fill="#020617"
            stroke={C.cyan}
            strokeWidth={1}
          />
        </g>
      ))}
      <path d="M160 80 h13 v14 h-3 v3 h-7 v-3 h-3 Z" fill="#020617" stroke={C.amber} strokeWidth={1} />
      <Bolt x={30} y={130} s={1} fill={C.yellow} />
      <T x={42} y={135} size={12} weight={700} fill={C.yellow}>
        PoE: data + power
      </T>
      <T x={166} y={124} size={11} anchor="middle" fill={C.amber}>
        Uplink
      </T>
    </Frame>
  );
}

export function Cat6Illustration({ className, idPrefix = 'sec-cat6' }: IllustrationProps) {
  const id = idPrefix;
  const pairs = [
    ['#f97316', '#fed7aa'],
    ['#22c55e', '#bbf7d0'],
    ['#3b82f6', '#bfdbfe'],
    ['#a16207', '#fde68a'],
  ];
  return (
    <Frame
      id={id}
      width={W}
      height={H}
      className={className}
      title="Cat6 cable with RJ45 plug"
      desc="Cat6 network cable with four twisted pairs, terminated in an RJ45 plug. One cable carries video data and PoE power to an IP camera."
    >
      <path d="M6 110 C40 110, 50 80, 80 80" fill="none" stroke="#1d4ed8" strokeWidth={14} strokeLinecap="round" />
      {pairs.map(([a, b], i) => (
        <g key={a}>
          <path d={`M80 ${74 + i * 4} C96 ${74 + i * 4}, 100 ${70 + i * 6}, 116 ${70 + i * 6}`} fill="none" stroke={a} strokeWidth={2.2} />
          <path d={`M80 ${74 + i * 4} C96 ${76 + i * 4}, 100 ${72 + i * 6}, 116 ${72 + i * 6}`} fill="none" stroke={b} strokeWidth={1.4} strokeDasharray="3 2" />
        </g>
      ))}
      <path d="M116 62 H176 V100 H116 Z" fill="#cbd5e1" fillOpacity={0.2} stroke={C.slateLight} />
      <path d="M140 100 V108 H160 V100" fill="none" stroke={C.slateLight} />
      {Array.from({ length: 8 }, (_, k) => (
        <rect key={k} x={166} y={65 + k * 4} width={8} height={2} fill="#facc15" />
      ))}
      <T x={30} y={140} size={12} weight={700} fill={C.cyan}>
        Cat6 + RJ45
      </T>
    </Frame>
  );
}

export function CoaxIllustration({ className, idPrefix = 'sec-coax' }: IllustrationProps) {
  const id = idPrefix;
  return (
    <Frame
      id={id}
      width={W}
      height={H}
      className={className}
      title="Siamese coax and power cable with BNC"
      desc="Siamese cable for analogue cameras: a coaxial video cable bonded to a red and black power pair, ending in a BNC video connector and a 12 V DC plug."
    >
      <path d="M6 60 H96 C112 60, 116 46, 130 46" fill="none" stroke="#111827" strokeWidth={10} strokeLinecap="round" />
      <path d="M6 72 H96 C112 72, 116 92, 130 92" fill="none" stroke="#7f1d1d" strokeWidth={4} />
      <path d="M6 77 H96 C112 77, 116 97, 130 97" fill="none" stroke="#111" strokeWidth={4} />
      <rect x={130} y={36} width={20} height={20} rx={2} fill={ref(id, 'metal')} />
      <rect x={150} y={40} width={20} height={12} fill={ref(id, 'metalH')} />
      <circle cx={174} cy={46} r={3} fill="#e2e8f0" />
      <rect x={130} y={86} width={30} height={16} rx={3} fill="#111827" stroke={C.slate} />
      <rect x={160} y={90} width={14} height={8} fill={ref(id, 'metalH')} />
      <T x={150} y={28} size={11} anchor="middle" fill={C.cyan}>
        BNC
      </T>
      <T x={150} y={122} size={11} anchor="middle" fill={C.red}>
        12 V DC
      </T>
      <T x={6} y={140} size={12} weight={600}>
        Coax + power
      </T>
    </Frame>
  );
}

export function JunctionBoxIllustration({ className, idPrefix = 'sec-junction-box' }: IllustrationProps) {
  const id = idPrefix;
  return (
    <Frame
      id={id}
      width={W}
      height={H}
      className={className}
      title="Weatherproof junction box"
      desc="A weatherproof camera junction box with a gasketed lid and cable glands, keeping connections dry at the camera position."
    >
      <rect x={50} y={30} width={100} height={84} rx={8} fill={ref(id, 'dark')} stroke={C.slateLight} />
      <rect x={56} y={36} width={88} height={72} rx={6} fill="none" stroke={C.cyan} strokeOpacity={0.5} strokeDasharray="4 3" />
      {[
        [60, 40],
        [140, 40],
        [60, 104],
        [140, 104],
      ].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={3} fill={C.slate} />
      ))}
      {[76, 124].map((x) => (
        <g key={x}>
          <rect x={x - 8} y={114} width={16} height={10} fill="#475569" />
          <path d={`M${x} 124 V150`} stroke="#111827" strokeWidth={6} />
        </g>
      ))}
      <T x={100} y={78} size={11} anchor="middle" fill={C.cyan}>
        Gasket seal
      </T>
    </Frame>
  );
}

export function PsuIllustration({ className, idPrefix = 'sec-psu' }: IllustrationProps) {
  const id = idPrefix;
  return (
    <Frame
      id={id}
      width={W}
      height={H}
      className={className}
      title="12 V CCTV power supply box"
      desc="A metal 12 V DC power supply enclosure with individually fused outputs for analogue cameras."
    >
      <rect x={30} y={14} width={140} height={132} rx={6} fill={ref(id, 'panel')} stroke={C.slate} />
      <rect x={42} y={26} width={116} height={46} rx={3} fill="#1e293b" stroke="#475569" />
      {[0, 1, 2, 3, 4, 5, 6].map((k) => (
        <line key={k} x1={52 + k * 14} y1={32} x2={52 + k * 14} y2={66} stroke="#334155" strokeWidth={4} />
      ))}
      <T x={100} y={92} size={13} anchor="middle" fill={C.red} weight={800}>
        12 V DC
      </T>
      {[0, 1, 2, 3].map((k) => (
        <g key={k}>
          <rect x={48 + k * 28} y={104} width={20} height={10} rx={2} fill="#020617" stroke={C.slateLight} />
          <circle cx={58 + k * 28} cy={124} r={2.5} fill={C.emerald} />
          <rect x={52 + k * 28} y={130} width={12} height={8} fill={ref(id, 'metalH')} />
        </g>
      ))}
    </Frame>
  );
}

export function UpsIllustration({ className, idPrefix = 'sec-ups' }: IllustrationProps) {
  const id = idPrefix;
  return (
    <Frame
      id={id}
      width={W}
      height={H}
      className={className}
      title="UPS uninterruptible power supply"
      desc="An uninterruptible power supply with a battery that keeps the recorder, PoE switch and energiser running through a power cut or generator changeover."
    >
      <Shadow cy={150} rx={44} />
      <rect x={64} y={10} width={72} height={138} rx={8} fill={ref(id, 'panel')} stroke={C.slate} />
      <rect x={74} y={22} width={52} height={30} rx={3} fill="#031419" stroke={C.cyan} />
      <rect x={82} y={30} width={30} height={14} rx={2} fill="none" stroke={C.emerald} strokeWidth={1.5} />
      <rect x={112} y={34} width={4} height={6} fill={C.emerald} />
      <rect x={84} y={32} width={20} height={10} fill={C.emerald} opacity={0.8} />
      <circle cx={100} cy={72} r={9} fill="#1e293b" stroke={C.cyan} />
      <path d="M100 66 V72 M95 68 A7 7 0 1 0 105 68" fill="none" stroke={C.cyan} strokeWidth={1.4} />
      {[92, 100, 108, 116, 124, 132].map((y) => (
        <line key={y} x1={74} y1={y} x2={126} y2={y} stroke="#334155" strokeWidth={2} />
      ))}
      <T x={40} y={86} size={13} anchor="middle" weight={800} fill={C.cyan}>
        UPS
      </T>
    </Frame>
  );
}

export function MonitorIllustration({ className, idPrefix = 'sec-monitor' }: IllustrationProps) {
  const id = idPrefix;
  const cell = (x: number, y: number, k: number) => (
    <g key={k}>
      <rect x={x} y={y} width={70} height={40} fill="#0b1726" stroke="#1e293b" />
      {k === 0 ? <path d={`M${x + 18} ${y + 32} V${y + 18} L${x + 35} ${y + 8} L${x + 52} ${y + 18} V${y + 32} Z`} fill="none" stroke={C.slate} /> : null}
      {k === 1 ? <path d={`M${x} ${y + 26} H${x + 70} M${x} ${y + 20} H${x + 70} M${x} ${y + 14} H${x + 70}`} stroke={C.amber} strokeOpacity={0.7} /> : null}
      {k === 2 ? (
        <g>
          <circle cx={x + 35} cy={y + 12} r={4} fill={C.slateLight} />
          <path d={`M${x + 29} ${y + 36} V${y + 20} H${x + 41} V${y + 36}`} fill={C.slateLight} />
          <rect x={x + 24} y={y + 5} width={22} height={33} fill="none" stroke={C.red} />
        </g>
      ) : null}
      {k === 3 ? <path d={`M${x + 8} ${y + 32} H${x + 62} M${x + 14} ${y + 32} V${y + 22} H${x + 34} V${y + 32}`} fill="none" stroke={C.slate} /> : null}
    </g>
  );
  return (
    <Frame
      id={id}
      width={W}
      height={H}
      className={className}
      title="CCTV monitor with four-camera split screen"
      desc="A display monitor showing a four-way split of live camera views, connected to the recorder by HDMI."
    >
      <rect x={20} y={12} width={160} height={100} rx={6} fill="#0f172a" stroke={C.slate} strokeWidth={1.4} />
      {cell(28, 18, 0)}
      {cell(102, 18, 1)}
      {cell(28, 62, 2)}
      {cell(102, 62, 3)}
      <circle cx={34} cy={24} r={2.5} fill={C.red} filter={ref(id, 'glow')} />
      <path d="M90 112 L84 136 H116 L110 112 Z" fill="#334155" />
      <rect x={66} y={136} width={68} height={6} rx={3} fill="#475569" />
    </Frame>
  );
}

export function RemoteViewIllustration({ className, idPrefix = 'sec-remote-view' }: IllustrationProps) {
  const id = idPrefix;
  return (
    <Frame
      id={id}
      width={W}
      height={H}
      className={className}
      title="Router and remote viewing on a phone"
      desc="A router connects the recorder to the internet so the owner can view live and recorded cameras on a phone app."
    >
      <line x1={22} y1={92} x2={14} y2={60} stroke={C.slateLight} strokeWidth={3} strokeLinecap="round" />
      <line x1={58} y1={92} x2={66} y2={60} stroke={C.slateLight} strokeWidth={3} strokeLinecap="round" />
      <rect x={10} y={92} width={60} height={22} rx={5} fill={ref(id, 'panel')} stroke={C.slate} />
      {[0, 1, 2, 3].map((k) => (
        <circle key={k} cx={22 + k * 9} cy={103} r={2} fill={k === 3 ? C.cyan : C.emerald} />
      ))}
      <T x={40} y={132} size={11} anchor="middle" fill={C.slate}>
        Router
      </T>
      <path d="M86 46 a14 14 0 0 1 26 -6 a12 12 0 0 1 20 10 a10 10 0 0 1 -4 18 h-40 a11 11 0 0 1 -2 -22 Z" fill="#0f172a" stroke={C.cyan} />
      <path d="M70 98 C84 96, 90 84, 96 72" fill="none" stroke={C.cyan} strokeWidth={1.4} strokeDasharray="4 3" markerEnd={ref(id, 'a-cyan')} />
      <path d="M128 66 C138 72, 140 80, 142 88" fill="none" stroke={C.cyan} strokeWidth={1.4} strokeDasharray="4 3" markerEnd={ref(id, 'a-cyan')} />
      <rect x={140} y={56} width={48} height={96} rx={8} fill="#0f172a" stroke={C.slateLight} strokeWidth={1.4} />
      <rect x={145} y={66} width={38} height={76} rx={3} fill="#020617" />
      <rect x={147} y={74} width={34} height={26} fill="#0b1726" stroke={C.cyan} strokeOpacity={0.6} />
      <circle cx={164} cy={82} r={3} fill={C.slateLight} />
      <path d="M160 98 V88 H168 V98" fill={C.slateLight} />
      <rect x={147} y={104} width={34} height={8} rx={2} fill={C.cyan} opacity={0.5} />
      <circle cx={151} cy={78} r={1.8} fill={C.red} />
    </Frame>
  );
}
