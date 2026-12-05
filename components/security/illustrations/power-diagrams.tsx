/**
 * Power-supply diagrams for security systems (grid + UPS, solar, generator) and the
 * layered-protection overview.
 */
import { Bolt, C, EarthSymbol, Frame, Lines, Node, T, Wire, r1, ref, type IllustrationProps } from './_shared';

function BatteryGlyph({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x} y={y} width={26} height={13} rx={2} fill="none" stroke={C.emerald} strokeWidth={1.4} />
      <rect x={x + 26} y={y + 4} width={3} height={5} fill={C.emerald} />
      <rect x={x + 3} y={y + 3} width={16} height={7} fill={C.emerald} opacity={0.8} />
    </g>
  );
}

export function PowerGridUpsDiagram({ className, idPrefix = 'sec-power-grid-ups' }: IllustrationProps) {
  const id = idPrefix;
  return (
    <Frame
      id={id}
      width={400}
      height={250}
      grid
      className={className}
      title="Grid power with UPS backup for fence and CCTV"
      desc="Mains supply feeds a dedicated protected circuit with a miniature circuit breaker (MCB) and surge protector (SPD, earthed). The circuit feeds a UPS with battery, which powers the fence energiser and the NVR and PoE switch, keeping them running during a power cut."
    >
      <Node id={id} x={8} y={70} w={60} h={46} label="Mains" color={C.slateLight} />
      <Wire id={id} d="M68 93 H92" color={C.slateLight} />
      <rect x={94} y={50} width={112} height={86} rx={8} fill="#0b1220" stroke={C.slate} strokeDasharray="5 4" />
      <T x={150} y={44} size={11} anchor="middle" fill={C.slate}>
        Protected circuit
      </T>
      <Node id={id} x={102} y={72} w={44} h={42} label="MCB" color={C.amber} />
      <Wire id={id} d="M146 93 H156" color={C.slateLight} arrow={false} />
      <Node id={id} x={156} y={72} w={44} h={42} label="SPD" color={C.red} />
      <path d="M178 114 V150" stroke={C.emerald} strokeWidth={1.6} />
      <EarthSymbol x={178} y={150} />
      <Wire id={id} d="M206 93 H226" color={C.slateLight} />
      <Node id={id} x={228} y={66} w={70} h={54} label="UPS" sub="+ battery" color={C.emerald} />
      <BatteryGlyph x={250} y={124} />
      <Wire id={id} d="M298 86 C310 86, 310 54, 320 54" color={C.amber} />
      <Wire id={id} d="M298 100 C310 100, 310 146, 320 146" color={C.cyan} />
      <Node id={id} x={322} y={32} w={72} h={44} label="Energiser" color={C.amber} size={11} />
      <Node id={id} x={322} y={122} w={72} h={48} label={['NVR +', 'PoE switch']} color={C.cyan} size={11} />
      <rect x={20} y={196} width={360} height={40} rx={6} fill={C.emerald} fillOpacity={0.1} stroke={C.emerald} strokeOpacity={0.5} />
      <Lines x={200} y={212} lines={['Dedicated circuit · the UPS keeps the fence and', 'recording running through a power cut']} size={11} anchor="middle" fill={C.emerald} />
    </Frame>
  );
}

export function PowerSolarDiagram({ className, idPrefix = 'sec-power-solar' }: IllustrationProps) {
  const id = idPrefix;
  return (
    <Frame
      id={id}
      width={400}
      height={300}
      grid
      className={className}
      title="Solar power for fence and CCTV"
      desc="A solar panel feeds a charge controller through DC surge protection; the controller charges a battery. The battery supplies 12 V DC loads such as a 12 V energiser directly, and an inverter supplies the NVR and PoE switch. Panel frame, surge protection and inverter are earthed for lightning and surge protection."
    >
      {/* panel */}
      <path d="M14 96 L40 34 H118 L92 96 Z" fill="#0c1a33" stroke={C.cyan} strokeWidth={1.4} />
      {[1, 2, 3].map((k) => (
        <line key={`v${k}`} x1={r1(14 + k * 19.5)} y1={96} x2={r1(40 + k * 19.5)} y2={34} stroke={C.cyan} strokeOpacity={0.4} />
      ))}
      {[1, 2].map((k) => (
        <line key={`h${k}`} x1={r1(14 + (26 * k) / 3)} y1={r1(96 - (62 * k) / 3)} x2={r1(92 + (26 * k) / 3)} y2={r1(96 - (62 * k) / 3)} stroke={C.cyan} strokeOpacity={0.4} />
      ))}
      <path d="M52 96 V112" stroke={C.slate} strokeWidth={2} />
      <T x={66} y={24} size={11} anchor="middle" fill={C.cyan}>
        Solar panel
      </T>
      <Bolt x={136} y={30} s={1.2} fill={C.yellow} />
      <EarthSymbol x={30} y={112} />
      <path d="M30 96 V112" stroke={C.emerald} strokeWidth={1.4} />
      {/* SPD */}
      <Wire id={id} d="M104 66 H118" color={C.slateLight} arrow={false} />
      <Node id={id} x={118} y={52} w={36} h={28} label="SPD" color={C.red} size={11} />
      <path d="M136 80 V96" stroke={C.emerald} strokeWidth={1.4} />
      <EarthSymbol x={136} y={96} />
      <Wire id={id} d="M154 66 H172" color={C.slateLight} />
      <Node id={id} x={174} y={44} w={86} h={44} label={['Charge', 'controller']} color={C.cyan} size={11} />
      <Wire id={id} d="M217 88 V132" color={C.emerald} />
      <Node id={id} x={174} y={134} w={86} h={42} label="Battery" color={C.emerald} />
      <Wire id={id} d="M260 155 H290" color={C.amber} />
      <Node id={id} x={292} y={130} w={100} h={50} label="Energiser" sub="12 V DC" color={C.amber} size={11} />
      <Wire id={id} d="M217 176 V214" color={C.emerald} />
      <Node id={id} x={174} y={216} w={86} h={40} label="Inverter" color={C.slateLight} />
      <path d="M174 236 H150 V246" stroke={C.emerald} strokeWidth={1.4} fill="none" />
      <EarthSymbol x={150} y={246} />
      <Wire id={id} d="M260 236 H290" color={C.cyan} />
      <Node id={id} x={292} y={212} w={100} h={48} label={['NVR +', 'PoE switch']} color={C.cyan} size={11} />
      <T x={200} y={290} size={11} anchor="middle" fill={C.slate}>
        Size panel and battery for the night-time load
      </T>
    </Frame>
  );
}

export function PowerGeneratorDiagram({ className, idPrefix = 'sec-power-generator' }: IllustrationProps) {
  const id = idPrefix;
  return (
    <Frame
      id={id}
      width={400}
      height={330}
      grid
      className={className}
      title="Grid and generator backup with UPS ride-through"
      desc="Grid and standby generator feed an automatic transfer switch (ATS) or changeover, then the distribution board. A dedicated security circuit feeds a UPS that powers the energiser and CCTV. The UPS rides through the seconds before the generator takes over, so the fence and cameras never drop out."
    >
      <Node id={id} x={8} y={30} w={76} h={40} label="Grid" color={C.slateLight} />
      <Node id={id} x={8} y={104} w={76} h={40} label="Generator" color={C.amber} size={11} />
      <Wire id={id} d="M84 50 C100 50, 100 80, 114 80" color={C.slateLight} />
      <Wire id={id} d="M84 124 C100 124, 100 96, 114 96" color={C.amber} />
      <Node id={id} x={116} y={64} w={84} h={48} label="ATS /" sub="changeover" color={C.cyan} />
      <Wire id={id} d="M200 88 H222" color={C.slateLight} />
      <Node id={id} x={224} y={64} w={84} h={48} label={['Distribution', 'board']} color={C.slateLight} size={11} />
      <Wire id={id} d="M266 112 V150" color={C.emerald} />
      <T x={272} y={136} size={11} fill={C.emerald}>
        Security circuit
      </T>
      <Node id={id} x={224} y={152} w={84} h={46} label="UPS" sub="+ battery" color={C.emerald} />
      <Wire id={id} d="M308 165 C318 165, 318 150, 326 150" color={C.amber} />
      <Wire id={id} d="M308 186 C318 186, 318 200, 326 200" color={C.cyan} />
      <Node id={id} x={328} y={132} w={66} h={34} label="Energiser" color={C.amber} size={11} />
      <Node id={id} x={328} y={184} w={66} h={34} label="CCTV" color={C.cyan} size={11} />

      {/* timeline */}
      <T x={14} y={248} size={12} weight={700} fill="#e2e8f0">
        Power cut timeline
      </T>
      <rect x={14} y={258} width={130} height={12} rx={2} fill={C.slateLight} opacity={0.8} />
      <rect x={144} y={258} width={56} height={12} fill={C.red} opacity={0.25} stroke={C.red} strokeDasharray="3 2" />
      <rect x={200} y={258} width={186} height={12} rx={2} fill={C.amber} opacity={0.85} />
      <rect x={144} y={276} width={56} height={10} rx={2} fill={C.emerald} />
      <T x={79} y={300} size={11} anchor="middle" fill={C.slateLight}>
        Grid
      </T>
      <T x={172} y={300} size={11} anchor="middle" fill={C.emerald}>
        UPS
      </T>
      <T x={293} y={300} size={11} anchor="middle" fill={C.amber}>
        Generator
      </T>
      <T x={200} y={322} size={11} anchor="middle" fill={C.emerald} weight={700}>
        UPS rides through the seconds before the generator takes over
      </T>
    </Frame>
  );
}

export function ProtectionLayersDiagram({ className, idPrefix = 'sec-protection-layers' }: IllustrationProps) {
  const id = idPrefix;
  const cx = 200;
  const cy = 205;
  const rings = [
    { edge: 196, mid: 176, top: 'PERIMETER · ELECTRIC FENCE', bottom: 'DETER AND DELAY', color: C.amber },
    { edge: 156, mid: 136, top: 'DETECTION · CCTV + ANALYTICS', bottom: 'SEE AND VERIFY', color: C.cyan },
    { edge: 116, mid: 96, top: 'ALARM & RESPONSE', bottom: 'SIREN · GSM ALERT · GUARD', color: C.red },
    { edge: 76, mid: 56, top: 'POWER RESILIENCE', bottom: 'UPS · SOLAR · GENERATOR', color: C.emerald },
  ];
  const topArc = (rad: number) => `M${cx - rad} ${cy} A${rad} ${rad} 0 0 1 ${cx + rad} ${cy}`;
  const bottomArc = (rad: number) => `M${cx - rad} ${cy} A${rad} ${rad} 0 0 0 ${cx + rad} ${cy}`;
  const diag = [0, 180].map((deg) => (deg * Math.PI) / 180);
  return (
    <Frame
      id={id}
      width={400}
      height={430}
      className={className}
      title="Layers of protection around a home"
      desc="Concentric rings of protection around a house: the electric fence perimeter deters and delays, CCTV with analytics detects and verifies, the alarm and response layer (siren, GSM alert, guard) acts, and power resilience (UPS, solar, generator) keeps every layer running. Together they give total protection."
      extraDefs={
        <>
          {rings.map((rg, i) => (
            <g key={rg.top}>
              <path id={`${id}-t${i}`} d={topArc(rg.mid - 4)} />
              <path id={`${id}-b${i}`} d={bottomArc(rg.mid + 4)} />
            </g>
          ))}
        </>
      }
    >
      {rings.map((rg, i) => (
        <circle
          key={rg.top}
          cx={cx}
          cy={cy}
          r={rg.edge}
          fill={rg.color}
          fillOpacity={0.05 + i * 0.015}
          stroke={rg.color}
          strokeWidth={i === 0 ? 3 : 1.6}
          strokeDasharray={i === 0 ? '14 5' : i === 1 ? '6 4' : undefined}
          filter={i === 0 ? ref(id, 'glow') : undefined}
        />
      ))}
      {rings.map((rg, i) => (
        <g key={`l${rg.top}`}>
          <text fontSize={i < 2 ? 12 : 11} fontWeight={800} fill={rg.color} letterSpacing={1}>
            <textPath href={`#${id}-t${i}`} startOffset="50%" textAnchor="middle">
              {rg.top}
            </textPath>
          </text>
          <text fontSize={11} fontWeight={600} fill={C.slateLight} letterSpacing={0.5}>
            <textPath href={`#${id}-b${i}`} startOffset="50%" textAnchor="middle">
              {rg.bottom}
            </textPath>
          </text>
        </g>
      ))}
      {/* detection-ring cameras */}
      {diag.map((a) => (
        <circle key={a} cx={r1(cx + 136 * Math.cos(a))} cy={r1(cy + 136 * Math.sin(a))} r={6} fill="#020617" stroke={C.cyan} strokeWidth={1.6} />
      ))}
      {/* alarm-ring siren dots */}
      {diag.map((a) => (
        <circle key={a} cx={r1(cx + 96 * Math.cos(a))} cy={r1(cy + 96 * Math.sin(a))} r={4} fill={C.red} filter={ref(id, 'glow')} />
      ))}
      {/* house */}
      <path d={`M${cx - 22} ${cy + 18} V${cy - 4} L${cx} ${cy - 24} L${cx + 22} ${cy - 4} V${cy + 18} Z`} fill="#0f172a" stroke="#e2e8f0" strokeWidth={1.6} />
      <rect x={cx - 5} y={cy + 4} width={10} height={14} fill={C.cyan} opacity={0.6} />
      <T x={200} y={420} size={14} anchor="middle" weight={800} fill={C.cyan} spacing={1}>
        TOTAL PROTECTION
      </T>
    </Frame>
  );
}
