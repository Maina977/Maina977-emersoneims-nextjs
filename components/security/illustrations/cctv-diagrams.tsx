/**
 * CCTV technical diagrams: system topology, camera mounting geometry and DORI pixel-density bands.
 */
import { C, Callout, Dim, Frame, MiniCam, Node, T, Wire, r1, ref, type IllustrationProps } from './_shared';

export function CctvTopologyDiagram({ className, idPrefix = 'sec-cctv-topology' }: IllustrationProps) {
  const id = idPrefix;
  const cams = [62, 104, 146];
  return (
    <Frame
      id={id}
      width={400}
      height={340}
      grid
      className={className}
      title="CCTV system topology: IP and analogue"
      desc="IP cameras connect by Cat6 cable to a PoE switch, which powers them and passes video to the NVR. The NVR records to its hard drive, shows live video on a monitor, and connects through a router to the internet so the owner can view cameras on a phone app. Inset: analogue cameras connect by coax to a DVR."
    >
      {cams.map((y) => (
        <MiniCam key={y} x={54} y={y} scale={1.1} />
      ))}
      <T x={30} y={176} size={11} anchor="middle" fill={C.slate}>
        IP cameras
      </T>
      {cams.map((y) => (
        <Wire key={y} id={id} d={`M58 ${y} C88 ${y}, 92 115, 118 115`} />
      ))}
      <T x={88} y={56} size={11} anchor="middle" fill={C.cyan}>
        Cat6 (PoE)
      </T>
      <Node id={id} x={120} y={95} w={74} h={40} label={['PoE', 'switch']} />
      <Wire id={id} d="M194 115 H224" />
      <Node id={id} x={226} y={92} w={70} h={46} label="NVR" sub="+ HDD" />
      <Wire id={id} d="M296 115 H322" />
      <Node id={id} x={324} y={95} w={68} h={40} label="Router" />
      {/* internet + phone */}
      <path d="M262 42 a12 12 0 0 1 22 -6 a11 11 0 0 1 19 8 a9 9 0 0 1 -3 17 h-36 a10 10 0 0 1 -2 -19 Z" fill="#0f172a" stroke={C.cyan} />
      <T x={282} y={78} size={11} anchor="middle" fill={C.cyan}>
        Internet
      </T>
      <Wire id={id} d="M350 95 C350 70, 330 52, 306 50" dashed />
      <Wire id={id} d="M300 30 C320 18, 340 18, 358 26" dashed />
      <rect x={360} y={14} width={22} height={40} rx={4} fill="#0f172a" stroke={C.slateLight} />
      <rect x={363} y={20} width={16} height={26} rx={1} fill={C.cyan} opacity={0.35} />
      <T x={371} y={68} size={11} anchor="middle" fill={C.slateLight}>
        App
      </T>
      {/* monitor */}
      <Wire id={id} d="M261 138 V170" color={C.slateLight} />
      <rect x={226} y={172} width={70} height={42} rx={4} fill="#0f172a" stroke={C.slateLight} />
      <path d="M231 177 h29 v15 h-29 Z M262 177 h29 v15 h-29 Z M231 194 h29 v15 h-29 Z M262 194 h29 v15 h-29 Z" fill="#0b1726" stroke="#1e293b" />
      <T x={261} y={230} size={11} anchor="middle" fill={C.slateLight}>
        Monitor (HDMI)
      </T>
      <T x={157} y={152} size={11} anchor="middle" fill={C.slate}>
        Data + power
      </T>

      {/* analogue inset */}
      <rect x={10} y={248} width={380} height={84} rx={8} fill="#0b1220" stroke={C.slateDark} strokeDasharray="5 4" />
      <T x={20} y={266} size={12} weight={700} fill="#e2e8f0">
        Analogue option
      </T>
      <MiniCam x={52} y={292} />
      <MiniCam x={52} y={318} />
      <Wire id={id} d="M56 292 C110 292, 120 305, 160 305" color={C.amber} />
      <Wire id={id} d="M56 318 C110 318, 120 305, 160 305" color={C.amber} />
      <T x={108} y={284} size={11} anchor="middle" fill={C.amber}>
        Coax + power
      </T>
      <Node id={id} x={162} y={286} w={64} h={38} label="DVR" sub="+ HDD" color={C.amber} />
      <Wire id={id} d="M226 305 H262" color={C.slateLight} />
      <T x={268} y={309} size={11} fill={C.slateLight}>
        Monitor / router
      </T>
    </Frame>
  );
}

export function CameraMountingDiagram({ className, idPrefix = 'sec-camera-mounting' }: IllustrationProps) {
  const id = idPrefix;
  const cx = 40;
  const cy = 80;
  const ground = 240;
  // Upper ray to (390,160); lower ray meets the ground at x = 150.
  const upper = Math.atan2(160 - cy, 390 - cx);
  const lower = Math.atan2(ground - cy, 150 - cx);
  const axis = (upper + lower) / 2;
  const pt = (a: number, rad: number) => `${r1(cx + rad * Math.cos(a))} ${r1(cy + rad * Math.sin(a))}`;
  const tAxis = (ground - cy) / Math.sin(axis);
  return (
    <Frame
      id={id}
      width={400}
      height={290}
      grid
      className={className}
      title="Camera mounting geometry: height, tilt, field of view and blind zone"
      desc="Side view of a camera mounted at height h, typically 2.5 to 4 m, tilted down. The vertical field of view covers a person about 1.7 m tall at distance d, while the area directly beneath the camera is a blind zone. Infrared night range depends on the camera data sheet."
    >
      <rect x={0} y={ground} width={400} height={50} fill={ref(id, 'soil')} />
      <line x1={0} y1={ground} x2={400} y2={ground} stroke={C.slateMid} strokeWidth={1.4} />
      <rect x={30} y={40} width={8} height={ground - 40} fill="#334155" stroke={C.slate} />
      {/* field of view */}
      <polygon points={`${cx},${cy} 390,160 390,${ground} 150,${ground}`} fill={C.cyan} fillOpacity={0.08} />
      <polygon points={`${cx},${cy} 150,${ground} ${cx},${ground}`} fill={C.red} fillOpacity={0.14} />
      <line x1={cx} y1={cy} x2={390} y2={160} stroke={C.cyan} strokeWidth={1.4} />
      <line x1={cx} y1={cy} x2={150} y2={ground} stroke={C.cyan} strokeWidth={1.4} />
      <line x1={cx} y1={cy} x2={r1(cx + tAxis * Math.cos(axis))} y2={ground} stroke={C.cyan} strokeWidth={1} strokeDasharray="5 4" opacity={0.7} />
      {/* tilt */}
      <line x1={cx} y1={cy} x2={150} y2={cy} stroke={C.slate} strokeDasharray="3 3" />
      <path d={`M${cx + 56} ${cy} A56 56 0 0 1 ${pt(axis, 56)}`} fill="none" stroke={C.amber} strokeWidth={1.4} />
      <T x={104} y={76} size={11} fill={C.amber} weight={700}>
        Tilt
      </T>
      <path d={`M${pt(upper, 92)} A92 92 0 0 1 ${pt(lower, 92)}`} fill="none" stroke={C.cyan} strokeWidth={1.4} />
      <T x={150} y={128} size={11} fill={C.cyan} weight={700}>
        Vertical FoV
      </T>
      <T x={46} y={232} size={11} fill={C.red} weight={700}>
        Blind zone
      </T>
      <MiniCam x={cx + 8} y={cy} rotate={r1((axis * 180) / Math.PI)} scale={1.2} />
      {/* person ~1.7 m (camera at 3 m = 160 units) */}
      <g fill={C.slateLight}>
        <circle cx={260} cy={158} r={8} />
        <path d="M250 170 h20 l4 34 h-6 l-2 36 h-12 l-2 -36 h-6 Z" />
      </g>
      <Dim id={id} x1={288} y1={150} x2={288} y2={ground} label="≈ 1.7 m" lx={294} ly={198} anchor="start" />
      <Dim id={id} x1={18} y1={cy} x2={18} y2={ground} label="h ≈ 2.5–4 m" lx={13} ly={160} rotate={-90} />
      <Dim id={id} x1={cx} y1={258} x2={260} y2={258} label="d" ly={253} />
      <T x={392} y={282} size={11} anchor="end" fill={C.slate}>
        IR night range: see data sheet
      </T>
    </Frame>
  );
}

export function DoriDiagram({ className, idPrefix = 'sec-dori' }: IllustrationProps) {
  const id = idPrefix;
  const cx = 26;
  const cy = 112;
  const tan = Math.tan((15 * Math.PI) / 180);
  const unit = 36; // distance d at which 250 px/m is reached
  const edges = [0, 1, 2, 4, 10].map((m) => cx + m * unit);
  const bands = [
    { name: 'Identify', px: '250 px/m', color: C.red },
    { name: 'Recognise', px: '125 px/m', color: C.amber },
    { name: 'Observe', px: '62.5 px/m', color: C.yellow },
    { name: 'Detect', px: '25 px/m', color: C.cyan },
  ];
  const half = (x: number) => (x - cx) * tan;
  return (
    <Frame
      id={id}
      width={400}
      height={320}
      grid
      className={className}
      title="DORI pixel-density zones (IEC 62676-4)"
      desc="Top view of a camera's field of view divided into four bands by pixel density: Identify 250 px/m nearest the camera, then Recognise 125 px/m, Observe 62.5 px/m and Detect 25 px/m, per IEC 62676-4. With a fixed lens pixel density falls in proportion to distance, so the band edges fall at d, 2d, 4d and 10d."
    >
      {bands.map((b, i) => {
        const a = edges[i];
        const z = edges[i + 1];
        const pts = `${r1(a)},${r1(cy - half(a))} ${r1(z)},${r1(cy - half(z))} ${r1(z)},${r1(cy + half(z))} ${r1(a)},${r1(cy + half(a))}`;
        return <polygon key={b.name} points={pts} fill={b.color} fillOpacity={0.18 + (3 - i) * 0.06} stroke={b.color} strokeWidth={1} />;
      })}
      <MiniCam x={cx + 2} y={cy} scale={1} />
      <T x={279} y={116} size={13} anchor="middle" weight={800} fill={C.cyan}>
        DETECT
      </T>
      <T x={138} y={116} size={11} anchor="middle" weight={700} fill={C.yellow}>
        OBSERVE
      </T>
      <Callout x={84} y={112} tx={84} ty={60} text="R" anchor="middle" color={C.amber} size={11} />
      <Callout x={50} y={112} tx={50} ty={72} text="I" anchor="middle" color={C.red} size={11} />
      {/* distance ticks */}
      <line x1={cx} y1={218} x2={edges[4]} y2={218} stroke={C.slate} />
      {edges.slice(1).map((x, i) => (
        <g key={x}>
          <line x1={x} y1={213} x2={x} y2={223} stroke={C.slate} />
          <T x={x} y={236} size={11} anchor="middle" fill={C.slateLight}>
            {['d', '2d', '4d', '10d'][i]}
          </T>
        </g>
      ))}
      <T x={cx} y={236} size={11} anchor="middle" fill={C.slate}>
        0
      </T>
      {bands.map((b, i) => {
        const x = i % 2 === 0 ? 20 : 210;
        const y = 262 + Math.floor(i / 2) * 20;
        return (
          <g key={b.name}>
            <rect x={x} y={y - 10} width={12} height={12} rx={2} fill={b.color} />
            <T x={x + 18} y={y} size={12} weight={600} fill="#e2e8f0">
              {`${b.name === 'Identify' ? 'I · ' : b.name === 'Recognise' ? 'R · ' : ''}${b.name} ${b.px}`}
            </T>
          </g>
        );
      })}
      <T x={200} y={310} size={11} anchor="middle" fill={C.slate}>
        Pixel density per IEC 62676-4 · fixed lens
      </T>
    </Frame>
  );
}
