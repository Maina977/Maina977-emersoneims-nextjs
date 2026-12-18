// SHAOAN solar pump inverter guide (2026-12-18, owner: "under inverters we need to add SHAOAN solar pump
// inverter, complete with images, illustrations and animation including trouble shooting, fault codes complete
// with a simulator screen showing how to erase the various codes ... including replacing IGBT").
// Server-rendered: every table, drawing, worked example and answer is in the HTML; only the simulator is a client
// island. Data: lib/solar/shaoanPumpInverter.ts (the maker's own user manual). Drawings are original.
import Link from 'next/link';
import {
  DeepDiveSection,
  DeepDiveBlock,
  SpecTable,
  Callout,
  FormulaBlock,
} from '@/components/content/EngineeringDeepDive';
import {
  SHAOAN_ALARMS,
  SHAOAN_FAULTS,
  SHAOAN_RECORD_ONLY,
  SHAOAN_CLEARS_LABEL,
  SHAOAN_ZONE_LABEL,
  SHAOAN_TOTAL_CODES,
  SHAOAN_KEYS,
  SHAOAN_LEDS,
  SHAOAN_SETTINGS,
  SHAOAN_MODELS_380,
  SHAOAN_LIMITS,
  checkArray,
  affinityHz,
  dcForAc,
  type ShaoanClears,
  type ShaoanCode,
} from '@/lib/solar/shaoanPumpInverter';
import ShaoanSimulator from './ShaoanSimulator';

const ANIM = `
@keyframes sg-blink { 0%, 49% { opacity: 1 } 50%, 100% { opacity: .15 } }
@keyframes sg-flow { to { stroke-dashoffset: -24 } }
@keyframes sg-day { 0% { transform: translateX(0) } 100% { transform: translateX(600px) } }
@keyframes sg-fall { 0% { transform: scaleY(1) } 80%, 100% { transform: scaleY(0.04) } }
@keyframes sg-step { 0%, 100% { opacity: .25 } 12%, 24% { opacity: 1 } }
.sg-blink { animation: sg-blink 1s steps(1) infinite }
.sg-flow { stroke-dasharray: 8 4; animation: sg-flow 1.2s linear infinite }
.sg-day { animation: sg-day 16s linear infinite }
.sg-fall { transform-box: fill-box; transform-origin: bottom; animation: sg-fall 10s ease-out infinite }
.sg-s1, .sg-s2, .sg-s3, .sg-s4 { animation: sg-step 8s linear infinite }
.sg-s2 { animation-delay: 2s } .sg-s3 { animation-delay: 4s } .sg-s4 { animation-delay: 6s }
@media (prefers-reduced-motion: reduce) { .sg-blink, .sg-flow, .sg-day, .sg-fall, .sg-s1, .sg-s2, .sg-s3, .sg-s4 { animation: none } }
`;

const tone: Record<ShaoanClears, string> = {
  auto: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  reset: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  workshop: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  dealer: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
};

function Figure({ id, caption, children }: { id: string; caption: string; children: React.ReactNode }) {
  return (
    <figure id={id} className="scroll-mt-24 rounded-2xl border border-amber-500/20 bg-slate-950/70 p-4 md:p-6">
      {children}
      <figcaption className="mt-3 text-sm text-white/65 leading-relaxed">{caption}</figcaption>
    </figure>
  );
}

function Num({ x, y, n }: { x: number; y: number; n: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r="11" fill="#facc15" />
      <text x={x} y={y + 4} textAnchor="middle" fontSize="12" fontWeight="700" fill="#0f172a">{n}</text>
    </g>
  );
}

// Figure 1 — keypad
function KeypadDrawing() {
  const keys: [string, number, number][] = [['PRG', 215, 205], ['ENTER', 365, 205], ['▲', 290, 182], ['▼', 290, 228], ['»', 440, 205], ['RUN', 215, 278], ['MF.K', 305, 278], ['STOP/RST', 410, 278]];
  return (
    <svg viewBox="0 0 660 330" role="img" aria-labelledby="sg-key-t" className="w-full h-auto">
      <title id="sg-key-t">SHAOAN keypad: five-digit display showing Err14, the RUN, DIR, LOCAL and TRIP lights, unit lights and eight keys</title>
      <rect x="160" y="10" width="340" height="310" rx="18" fill="#111827" stroke="#475569" strokeWidth="3" />
      {[['RUN', 190], ['DIR', 235], ['LOCAL', 285], ['TRIP', 335]].map(([l, x]) => (
        <g key={l as string}>
          <circle cx={x as number} cy="34" r="6" fill={l === 'TRIP' ? '#ef4444' : l === 'LOCAL' ? '#22c55e' : '#1f2937'} className={l === 'TRIP' ? 'sg-blink' : undefined} />
          <text x={x as number} y="54" textAnchor="middle" fontSize="10" fill="#cbd5e1">{l}</text>
        </g>
      ))}
      {['Hz', 'A', 'V'].map((u, i) => (
        <g key={u}><circle cx={400 + i * 30} cy="34" r="5" fill="#1f2937" /><text x={400 + i * 30} y="54" textAnchor="middle" fontSize="10" fill="#cbd5e1">{u}</text></g>
      ))}
      <rect x="185" y="64" width="290" height="80" rx="6" fill="#1a0505" stroke="#7f1d1d" strokeWidth="2" />
      <text x="330" y="122" textAnchor="middle" fontSize="50" fontFamily="ui-monospace, monospace" fill="#ff4d4d" letterSpacing="6">Err14</text>
      {keys.map(([k, x, y]) => (
        <g key={k}>
          <rect x={x - (k.length > 5 ? 40 : 28)} y={y - 15} width={k.length > 5 ? 80 : 56} height="30" rx="8" fill={k === 'STOP/RST' ? '#4c0519' : k === 'RUN' ? '#052e16' : '#1f2937'} stroke="#64748b" strokeWidth="1.5" />
          <text x={x} y={y + 4} textAnchor="middle" fontSize="12" fontWeight="600" fill="#e2e8f0">{k}</text>
        </g>
      ))}
      <path d="M335 34 L560 34" stroke="#facc15" strokeWidth="1.5" strokeDasharray="4 3" /><Num x={572} y={34} n={1} />
      <path d="M475 104 L560 104" stroke="#facc15" strokeWidth="1.5" strokeDasharray="4 3" /><Num x={572} y={104} n={2} />
      <path d="M186 205 L100 205" stroke="#facc15" strokeWidth="1.5" strokeDasharray="4 3" /><Num x={88} y={205} n={3} />
      <path d="M186 278 L100 278" stroke="#facc15" strokeWidth="1.5" strokeDasharray="4 3" /><Num x={88} y={278} n={4} />
      <path d="M451 278 L560 278" stroke="#facc15" strokeWidth="1.5" strokeDasharray="4 3" /><Num x={572} y={278} n={5} />
      <path d="M469 205 L560 205" stroke="#facc15" strokeWidth="1.5" strokeDasharray="4 3" /><Num x={572} y={205} n={6} />
    </svg>
  );
}

// Figure 2 — system wiring and where each code points
function SystemDrawing() {
  const box = (x: number, y: number, w: number, h: number, title: string, codes: string, hot = false) => (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="10" fill={hot ? '#3b0d0d' : '#0f172a'} stroke={hot ? '#f87171' : '#334155'} strokeWidth="2" />
      <text x={x + w / 2} y={y + 20} textAnchor="middle" fontSize="12" fontWeight="600" fill="#e2e8f0">{title}</text>
      <text x={x + w / 2} y={y + 38} textAnchor="middle" fontSize="10.5" fontFamily="ui-monospace, monospace" fill="#fbbf24">{codes}</text>
    </g>
  );
  return (
    <svg viewBox="0 0 780 420" role="img" aria-labelledby="sg-sys-t" className="w-full h-auto">
      <title id="sg-sys-t">Solar borehole pump system with a SHAOAN inverter: array, DC isolator, inverter terminals, borehole pump, float switch and dry-run probe, with the codes for each part and moving power and water flow</title>
      {Array.from({ length: 4 }).map((_, i) => (
        <g key={i}>
          <rect x={14 + i * 34} y="20" width="30" height="48" fill="#1e3a8a" stroke="#93c5fd" />
          <path d={`M${14 + i * 34} 36 H${44 + i * 34} M${14 + i * 34} 52 H${44 + i * 34} M${29 + i * 34} 20 V68`} stroke="#93c5fd" strokeWidth="0.8" />
        </g>
      ))}
      <text x="80" y="84" textAnchor="middle" fontSize="11" fill="#cbd5e1">PV array</text>
      <text x="80" y="12" textAnchor="middle" fontSize="10.5" fill="#fbbf24">A.SLP A.LFr A.LPr Err05-09</text>
      {box(170, 24, 110, 48, 'DC isolator + SPD', '')}
      <text x="225" y="62" textAnchor="middle" fontSize="10" fill="#94a3b8">open before any work</text>
      <rect x="320" y="14" width="230" height="250" rx="14" fill="#0b1220" stroke="#f59e0b" strokeWidth="2" />
      <text x="435" y="34" textAnchor="middle" fontSize="13" fontWeight="700" fill="#fcd34d">SHAOAN solar pump inverter</text>
      <text x="334" y="56" fontSize="10.5" fontFamily="ui-monospace, monospace" fill="#93c5fd">R  T  (or P+ N-)</text>
      {box(334, 66, 96, 50, 'DC bus', 'Err08 09 17')}
      {box(440, 66, 100, 50, 'IGBT bridge', 'Err01 13 22', true)}
      {box(334, 126, 96, 50, 'Fan / sink', 'Err14')}
      {box(440, 126, 100, 50, 'Control', 'Err16 18 21')}
      <text x="334" y="196" fontSize="10.5" fontFamily="ui-monospace, monospace" fill="#cbd5e1">DI1-COM run · DI3 reset</text>
      <text x="334" y="214" fontSize="10.5" fontFamily="ui-monospace, monospace" fill="#cbd5e1">DI4-COM float · DI5-GND probe</text>
      <text x="334" y="246" fontSize="10.5" fontFamily="ui-monospace, monospace" fill="#93c5fd">U  V  W  PE  → pump</text>
      <rect x="435" y="61" width="110" height="60" rx="13" fill="none" stroke="#f87171" strokeWidth="3" className="sg-blink" />
      {/* ground, borehole, tank */}
      <path d="M560 300 H770" stroke="#78716c" strokeWidth="3" />
      <rect x="640" y="300" width="40" height="112" fill="#1c1917" stroke="#78716c" />
      <rect x="642" y="340" width="36" height="70" fill="#0c4a6e" />
      <rect x="648" y="372" width="24" height="34" rx="4" fill="#475569" stroke="#e2e8f0" />
      <text x="632" y="392" textAnchor="end" fontSize="10.5" fill="#e2e8f0">pump</text>
      <text x="632" y="406" textAnchor="end" fontSize="10.5" fontFamily="ui-monospace, monospace" fill="#fbbf24">Err02-04 10 11 23 A.OLd</text>
      <circle cx="660" cy="350" r="4" fill="#fbbf24" />
      <text x="580" y="346" fontSize="10.5" fill="#e2e8f0">dry-run probe</text>
      <text x="580" y="360" fontSize="10.5" fontFamily="ui-monospace, monospace" fill="#fbbf24">A.LLd</text>
      <rect x="700" y="200" width="70" height="80" rx="6" fill="#0f172a" stroke="#93c5fd" strokeWidth="2" />
      <rect x="702" y="240" width="66" height="38" fill="#0c4a6e" />
      <text x="735" y="192" textAnchor="middle" fontSize="10.5" fill="#e2e8f0">tank</text>
      <circle cx="745" cy="236" r="6" fill="#fbbf24" />
      <text x="735" y="298" textAnchor="middle" fontSize="10.5" fontFamily="ui-monospace, monospace" fill="#fbbf24">A.FuL</text>
      {/* wiring */}
      <path d="M150 44 H170 M280 44 H300 V60 H320" stroke="#475569" strokeWidth="3" fill="none" />
      <path d="M550 246 H660 V372" stroke="#475569" strokeWidth="3" fill="none" />
      <path d="M660 300 V230 H700" stroke="#38bdf8" strokeWidth="3" fill="none" />
      <path d="M550 214 H600 V236 H739" stroke="#64748b" strokeWidth="1.5" fill="none" strokeDasharray="3 3" />
      <path d="M550 196 H580 V350 H656" stroke="#64748b" strokeWidth="1.5" fill="none" strokeDasharray="3 3" />
      <path className="sg-flow" d="M150 44 H170 M280 44 H300 V60 H320" stroke="#fde047" strokeWidth="2" fill="none" />
      <path className="sg-flow" d="M550 246 H660 V372" stroke="#fde047" strokeWidth="2" fill="none" />
      <path className="sg-flow" d="M660 372 V230 H700" stroke="#7dd3fc" strokeWidth="2" fill="none" />
      <text x="14" y="300" fontSize="11" fill="#cbd5e1">Yellow: solar power to the inverter and three-phase power to the pump.</text>
      <text x="14" y="318" fontSize="11" fill="#cbd5e1">Blue: water lifted to the tank. Dashed: float and probe signal wires.</text>
      <text x="14" y="336" fontSize="11" fill="#cbd5e1">Red ring: the IGBT bridge, the part behind Err01 and Err13 when the pump and cable test good.</text>
      <text x="14" y="366" fontSize="11" fill="#94a3b8">On AC supply: R S T (3-phase) or L N (1-phase). On solar: R and T, or P+ and N- (polarity!).</text>
    </svg>
  );
}

// Figure 3 — a day: DC voltage against the thresholds
function DayDrawing() {
  const x0 = 60, w = 600, y = (v: number) => 260 - (v / 800) * 230;
  const pts: [number, number][] = [[0, 0], [0.08, 150], [0.15, 300], [0.22, 520], [0.35, 600], [0.5, 610], [0.65, 600], [0.78, 520], [0.85, 300], [0.92, 150], [1, 0]];
  const d = pts.map(([t, v], i) => `${i ? 'L' : 'M'}${x0 + t * w} ${y(v)}`).join(' ');
  const L = SHAOAN_LIMITS.t4;
  const line = (v: number, label: string, c: string) => (
    <g>
      <path d={`M${x0} ${y(v)} H${x0 + w}`} stroke={c} strokeWidth="1.2" strokeDasharray="5 4" />
      <text x={x0 + w + 6} y={y(v) + 4} fontSize="11" fill={c}>{label}</text>
    </g>
  );
  return (
    <svg viewBox="0 0 780 300" role="img" aria-labelledby="sg-day-t" className="w-full h-auto">
      <title id="sg-day-t">Array voltage through a day on a 380 V SHAOAN, against the sleep, wake, MPPT and maximum voltages; a marker moves through the day</title>
      <path d={`M${x0} 30 V260 H${x0 + w}`} stroke="#475569" strokeWidth="2" fill="none" />
      {[0, 200, 400, 600, 800].map((v) => <text key={v} x={x0 - 8} y={y(v) + 4} textAnchor="end" fontSize="10" fill="#94a3b8">{v}</text>)}
      <text x="14" y="20" fontSize="11" fill="#cbd5e1">DC volts</text>
      {line(L.dcMax, `${L.dcMax} V max input`, '#f87171')}
      {line(L.mpptMax, `${L.mpptMax} V MPPT top`, '#6ee7b7')}
      {line(L.mpptMin, `${L.mpptMin} V MPPT bottom`, '#6ee7b7')}
      {line(L.wake, `${L.wake} V wake (PE-17)`, '#93c5fd')}
      {line(L.sleep, `${L.sleep} V sleep (PE-16)`, '#fbbf24')}
      <path d={d} stroke="#fde047" strokeWidth="3" fill="none" />
      <text x={x0 + 0.02 * w} y="282" fontSize="11" fill="#fbbf24">A.SLP</text>
      <text x={x0 + 0.18 * w} y="282" fontSize="11" fill="#93c5fd">wakes after 60 s</text>
      <text x={x0 + 0.42 * w} y="282" fontSize="11" fill="#6ee7b7">MPPT pumping</text>
      <text x={x0 + 0.86 * w} y="282" fontSize="11" fill="#fbbf24">A.SLP</text>
      <g className="sg-day"><path d={`M${x0} 30 V260`} stroke="#f8fafc" strokeWidth="1.5" opacity="0.7" /></g>
    </svg>
  );
}

// Figure 4 — erase flow
function EraseDrawing() {
  const steps: [string, string][] = [
    ['1. Read it', 'A.… is an alarm (pump protection). Err… is a trip: TRIP lights.'],
    ['2. Alarm?', 'Remove the cause (sun, water, tank, load). It restarts by itself after its delay.'],
    ['3. Trip: find the cause', 'Use the table. Test the cable and pump with the pump disconnected.'],
    ['4. Fix it', 'Wiring, settings, cooling, pump. Workshop for boards and the IGBT.'],
    ['5. STOP/RST', 'Or close DI3 to COM. The code clears and the unit goes to stand-by.'],
    ['6. RUN', 'Keypad control: press RUN. Terminal control: DI1 closed starts it.'],
    ['7. Back again?', 'The cause is still there or the fault is internal: do not keep resetting.'],
  ];
  return (
    <svg viewBox="0 0 760 300" role="img" aria-labelledby="sg-erase-t" className="w-full h-auto">
      <title id="sg-erase-t">Seven steps to erase a SHAOAN fault code</title>
      {steps.map(([h, t], i) => {
        const x = 10 + (i % 4) * 188, yy = i < 4 ? 20 : 160;
        return (
          <g key={h}>
            <rect x={x} y={yy} width="176" height="118" rx="12" fill={i === 6 ? '#3b0d0d' : '#0f172a'} stroke={i === 6 ? '#f87171' : '#f59e0b'} strokeWidth="2" className={i === 6 ? 'sg-blink' : undefined} />
            <text x={x + 12} y={yy + 26} fontSize="14" fontWeight="700" fill="#fcd34d">{h}</text>
            <foreignObject x={x + 10} y={yy + 34} width="158" height="80">
              <p style={{ fontSize: 12, lineHeight: 1.35, color: '#cbd5e1', margin: 0 }}>{t}</p>
            </foreignObject>
          </g>
        );
      })}
    </svg>
  );
}

// Figure 5 — power stage and IGBT module
function PowerStageDrawing() {
  const sw = (x: number, y: number, label: string) => (
    <g>
      <rect x={x - 22} y={y - 22} width="44" height="44" rx="6" fill="#1e293b" stroke="#f59e0b" strokeWidth="1.5" />
      <path d={`M${x - 8} ${y - 12} V${y + 12} M${x - 8} ${y} L${x + 8} ${y - 10} M${x - 8} ${y} L${x + 8} ${y + 10}`} stroke="#fcd34d" strokeWidth="1.5" fill="none" />
      <path d={`M${x + 14} ${y + 8} L${x + 14} ${y - 8} M${x + 9} ${y - 2} L${x + 14} ${y - 8} L${x + 19} ${y - 2}`} stroke="#93c5fd" strokeWidth="1.3" fill="none" />
      <text x={x - 28} y={y + 4} textAnchor="end" fontSize="10" fill="#cbd5e1">{label}</text>
    </g>
  );
  return (
    <svg viewBox="0 0 780 360" role="img" aria-labelledby="sg-pwr-t" className="w-full h-auto">
      <title id="sg-pwr-t">Power stage of a solar pump inverter: input terminals, rectifier, pre-charge, DC bus capacitors discharging, six-switch IGBT module with its free-wheel diodes, thermistor and gate drive, outputs U V W</title>
      <text x="20" y="24" fontSize="12" fill="#93c5fd">R / S / T</text>
      {[60, 110, 160].map((y, i) => <path key={i} d={`M20 ${y} H80`} stroke="#93c5fd" strokeWidth="2" />)}
      <rect x="80" y="40" width="80" height="140" rx="8" fill="#0f172a" stroke="#64748b" strokeWidth="2" />
      <text x="120" y="104" textAnchor="middle" fontSize="11" fill="#e2e8f0">rectifier</text>
      <text x="120" y="120" textAnchor="middle" fontSize="11" fill="#e2e8f0">bridge</text>
      <path d="M160 70 H220 M160 280 H220" stroke="#e2e8f0" strokeWidth="2" />
      <rect x="180" y="58" width="36" height="24" fill="#0f172a" stroke="#fbbf24" />
      <text x="198" y="100" textAnchor="middle" fontSize="10" fill="#fbbf24">pre-charge</text>
      <path d="M220 70 H700 M220 280 H700" stroke="#e2e8f0" strokeWidth="3" />
      <text x="230" y="60" fontSize="12" fontWeight="700" fill="#fca5a5">P+</text>
      <text x="230" y="300" fontSize="12" fontWeight="700" fill="#93c5fd">N-</text>
      {[270, 320].map((x) => (
        <g key={x}>
          <path d={`M${x} 70 V150 M${x} 200 V280`} stroke="#e2e8f0" strokeWidth="2" />
          <rect x={x - 18} y="150" width="36" height="50" rx="4" fill="#111827" stroke="#a78bfa" strokeWidth="2" />
          <rect x={x - 15} y="153" width="30" height="44" fill="#7c3aed" opacity="0.55" className="sg-fall" />
        </g>
      ))}
      <text x="295" y="226" textAnchor="middle" fontSize="10" fill="#c4b5fd">DC bus capacitors</text>
      <text x="295" y="240" textAnchor="middle" fontSize="10" fill="#c4b5fd">(discharging)</text>
      <rect x="352" y="90" width="342" height="170" rx="10" fill="none" stroke="#f59e0b" strokeWidth="2" strokeDasharray="6 4" />
      <text x="523" y="84" textAnchor="middle" fontSize="12" fontWeight="700" fill="#fcd34d">IGBT module (six switches + diodes)</text>
      {[450, 540, 630].map((x, i) => (
        <g key={x}>
          <path d={`M${x} 70 V98 M${x} 142 V208 M${x} 252 V280`} stroke="#e2e8f0" strokeWidth="2" />
          {sw(x, 120, `upper ${['U', 'V', 'W'][i]}`)}
          {sw(x, 230, `lower ${['U', 'V', 'W'][i]}`)}
          <path d={`M${x} 175 H${x + 40}`} stroke="#fde047" strokeWidth="2" />
          <text x={x + 44} y="179" fontSize="12" fontWeight="700" fill="#fde047">{['U', 'V', 'W'][i]}</text>
        </g>
      ))}
      <circle cx="680" cy="245" r="7" fill="#0f172a" stroke="#fb7185" strokeWidth="2" />
      <text x="700" y="249" fontSize="10" fill="#fb7185">NTC</text>
      <rect x="390" y="300" width="300" height="34" rx="6" fill="#0f172a" stroke="#22c55e" strokeWidth="1.5" />
      <text x="540" y="322" textAnchor="middle" fontSize="11" fill="#86efac">gate drive board: G-E pairs to all six switches</text>
      <path d="M450 300 V256 M540 300 V256 M630 300 V256" stroke="#22c55e" strokeWidth="1" strokeDasharray="3 3" />
      <text x="20" y="330" fontSize="11" fill="#cbd5e1">The capacitors keep the DC bus charged after switch-off:</text>
      <text x="20" y="346" fontSize="11" fill="#cbd5e1">measure P+ to N- before touching anything.</text>
    </svg>
  );
}

// Figure 6 — diode test on the output bridge
function DiodeTestDrawing() {
  return (
    <svg viewBox="0 0 780 360" role="img" aria-labelledby="sg-diode-t" className="w-full h-auto">
      <title id="sg-diode-t">Multimeter diode test of the IGBT bridge from the terminals with the supply isolated, the bus discharged and the pump disconnected</title>
      <rect x="20" y="30" width="170" height="220" rx="16" fill="#1f2937" stroke="#64748b" strokeWidth="2" />
      <rect x="40" y="50" width="130" height="56" rx="6" fill="#0b2a1f" stroke="#10b981" />
      <text x="105" y="88" textAnchor="middle" fontSize="28" fontFamily="ui-monospace, monospace" fill="#a7f3d0" className="sg-s1">0.42</text>
      <text x="105" y="130" textAnchor="middle" fontSize="11" fill="#cbd5e1">diode test ▶|</text>
      <circle cx="70" cy="220" r="10" fill="#ef4444" /><text x="70" y="244" textAnchor="middle" fontSize="10" fill="#fca5a5">red +</text>
      <circle cx="140" cy="220" r="10" fill="#111827" stroke="#e2e8f0" /><text x="140" y="244" textAnchor="middle" fontSize="10" fill="#e2e8f0">black −</text>
      {[['P+', 300], ['U', 400], ['V', 500], ['W', 600], ['N-', 700]].map(([t, x]) => (
        <g key={t as string}>
          <rect x={(x as number) - 26} y="120" width="52" height="40" rx="6" fill="#0f172a" stroke="#f59e0b" strokeWidth="2" />
          <text x={x as number} y="146" textAnchor="middle" fontSize="15" fontWeight="700" fill="#fcd34d">{t}</text>
        </g>
      ))}
      <g className="sg-s1"><path d="M70 210 C 200 40, 380 60, 400 118" stroke="#ef4444" strokeWidth="2.5" fill="none" /><path d="M140 210 C 230 60, 290 80, 300 118" stroke="#e2e8f0" strokeWidth="2.5" fill="none" /></g>
      <g className="sg-s2"><path d="M70 210 C 300 300, 680 260, 700 162" stroke="#ef4444" strokeWidth="2.5" fill="none" /><path d="M140 210 C 320 250, 390 240, 400 162" stroke="#e2e8f0" strokeWidth="2.5" fill="none" /></g>
      <text x="20" y="290" fontSize="12" fill="#cbd5e1" className="sg-s1">Red on U, black on P+: about 0.3–0.7 V (upper diode)</text>
      <text x="20" y="308" fontSize="12" fill="#cbd5e1" className="sg-s2">Red on N-, black on U: about 0.3–0.7 V (lower diode)</text>
      <text x="20" y="326" fontSize="12" fill="#cbd5e1" className="sg-s3">Probes reversed: OL (or a slowly rising reading as a capacitor charges)</text>
      <text x="20" y="344" fontSize="12" fill="#fca5a5" className="sg-s4">0.00 V both ways, or very different readings between U, V and W: module failed</text>
    </svg>
  );
}

// Figure 7 — fitting the new module
function FitDrawing() {
  return (
    <svg viewBox="0 0 780 260" role="img" aria-labelledby="sg-fit-t" className="w-full h-auto">
      <title id="sg-fit-t">Fitting a new IGBT module: clean heat sink, thin even thermal compound, screws tightened in a cross pattern in two passes</title>
      <rect x="30" y="150" width="300" height="60" rx="4" fill="#334155" />
      {Array.from({ length: 12 }).map((_, i) => <rect key={i} x={36 + i * 24} y="210" width="12" height="36" fill="#475569" />)}
      <text x="180" y="186" textAnchor="middle" fontSize="11" fill="#e2e8f0">heat sink: cleaned, flat, dry</text>
      <rect x="70" y="138" width="220" height="10" fill="#e5e7eb" opacity="0.85" />
      <text x="296" y="140" fontSize="10.5" fill="#e5e7eb">thermal</text><text x="296" y="154" fontSize="10.5" fill="#e5e7eb">compound</text>
      <rect x="70" y="60" width="220" height="70" rx="6" fill="#1e293b" stroke="#f59e0b" strokeWidth="2" />
      <text x="180" y="100" textAnchor="middle" fontSize="12" fill="#fcd34d">new module, same type</text>
      {[[90, 75, 1], [270, 115, 2], [270, 75, 3], [90, 115, 4]].map(([x, y, n]) => (
        <g key={n} className={`sg-s${n}`}>
          <circle cx={x} cy={y} r="9" fill="#0f172a" stroke="#facc15" strokeWidth="2" />
          <text x={x} y={y + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="#facc15">{n}</text>
        </g>
      ))}
      <foreignObject x="420" y="30" width="340" height="220">
        <ol style={{ fontSize: 12.5, lineHeight: 1.5, color: '#cbd5e1', margin: 0, paddingLeft: 18 }}>
          <li>Same module type and rating as the old one (read the part number on the module).</li>
          <li>Clean old compound off the heat sink; no grit, no scratches.</li>
          <li>Thin, even compound as the module maker specifies.</li>
          <li>Screws in a cross pattern 1-2-3-4: first all lightly, then to the module maker&apos;s torque.</li>
          <li>Keep the gate pins shorted (conductive foam) until the driver plug goes on; wear an earthed wrist strap.</li>
          <li>Bus bars and output terminals to their torque; refit the NTC.</li>
        </ol>
      </foreignObject>
    </svg>
  );
}

function CodeTable({ title, rows, id }: { title: string; rows: ShaoanCode[]; id: string }) {
  return (
    <section id={id} className="scroll-mt-24 rounded-2xl border border-white/10 bg-white/[0.02] p-5 md:p-6">
      <h3 className="text-xl md:text-2xl font-semibold text-amber-300">{title}</h3>
      <div className="mt-5 overflow-x-auto">
        <table className="w-full text-sm border-collapse">
          <caption className="sr-only">{title}: code, meaning, possible causes, what to do and how it clears</caption>
          <thead>
            <tr className="text-left text-white/60 border-b border-white/10">
              <th scope="col" className="py-2 pr-3">Code</th>
              <th scope="col" className="py-2 pr-3">Meaning</th>
              <th scope="col" className="py-2 pr-3">Possible causes</th>
              <th scope="col" className="py-2 pr-3">What to do</th>
              <th scope="col" className="py-2">Clears</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.code} className="border-b border-white/5 align-top">
                <th scope="row" className="py-2 pr-3 font-mono text-amber-200 whitespace-nowrap font-normal">{c.code}<span className="block text-[10px] text-white/45">index {c.index}</span></th>
                <td className="py-2 pr-3 text-white/85"><strong className="font-medium">{c.name}</strong><span className="block text-[11px] text-white/40">{SHAOAN_ZONE_LABEL[c.zone]}</span>{c.note && <span className="block text-[11px] text-white/50 mt-1">{c.note}</span>}</td>
                <td className="py-2 pr-3 text-white/70">{c.causes.join('; ')}</td>
                <td className="py-2 pr-3 text-white/70">{c.action}<span className="block text-[11px] text-white/50 mt-1">{c.clearHow}</span></td>
                <td className="py-2"><span className={`inline-block rounded border px-2 py-0.5 text-xs whitespace-nowrap ${tone[c.clears]}`}>{SHAOAN_CLEARS_LABEL[c.clears]}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

const PROBLEMS: [string, string, string][] = [
  ['Pump stops at midday and starts again a minute later, over and over', 'A.LLd', 'The pump is drawing down the well faster than it refills, so the current drops (dry run). Lengthen PE-24 so the well recovers, lower the pump or limit the speed. Do not set PE-22 to 0 to hide it: the pump then runs dry.'],
  ['Display shows A.SLP in full sun', 'A.SLP', 'The DC voltage is below PE-16. Check the DC isolator, string fuses and connectors, and the number of panels in series (Vmp about 1.41 × pump voltage: 540 V for a 380 V pump). Check PE-16 and PE-17.'],
  ['Pump runs, frequency is high, very little water', 'No code', 'Wrong rotation: swap any two of U, V, W (manual p12/p14). Also a worn pump or a hole in the riser.'],
  ['Pump hums at low frequency in the morning but no water comes out', 'Later A.LFr', 'The pump is too slow to reach the static head. Set PE-19 to the minimum useful frequency (worked example C).'],
  ['Err01 as soon as RUN is pressed', 'Err01', 'Disconnect the pump. If Err01 still appears with nothing connected, the IGBT module or drive board is faulty (section 8). If it runs without the pump, the cable or motor is shorted.'],
  ['Err14 every hot afternoon', 'Err14', 'The unit is in the sun or in a closed box. Shade it, give it the clearances in the manual, clean the fan and heat-sink fins.'],
  ['Err09 when clouds pass (fine on the AC supply)', 'Err09', 'The DC supply collapses while running. Check DC joints for heat damage; MPPT gains PE-04/PE-05; a bigger array.'],
  ['Err12 on a solar-only site', 'Err12', 'Input phase loss protection is on but only R and T carry DC. P9-12 should be 0 (the solar default).'],
  ['Tank is full but the pump keeps running', 'No A.FuL', 'Float wiring or setting: float on DI4 and COM with P4-03 = 51 and PE-31 set for a normally-open float (manual p11, p39).'],
  ['Tank is empty but the display shows A.FuL', 'A.FuL', 'Float stuck up or its cable shorted; or the float logic set the wrong way (normally open / normally closed in PE-31).'],
  ['Err.98 or Err.99 after months of good running', 'Err.98 / Err.99', 'A running-time lock set by the distributor or factory. A reset will not clear it: contact the supplier.'],
  ['Single-phase pump will not start', 'Err02 / Err10', 'P0-01 = 3 (2-wire, start capacitor removed) or 4 (3-wire, both capacitors removed) and an inverter a size bigger than the pump (manual appendix 1).'],
];

const FAQ: [string, string][] = [
  ['How do I erase (clear) a fault code on a SHAOAN solar pump inverter?', 'Codes starting "A." are alarms: the inverter stops the pump and restarts it by itself once the cause has gone and its delay (60 s by default) has passed — no reset is needed. Codes starting "Err" are trips: find and fix the cause, then press STOP/RST on the keypad, or close terminal DI3 to COM (P4-02 = 9). The code clears and the inverter goes to stand-by; press RUN, or with P0-02 = 1 and DI1 closed it starts on its own. A tripped inverter will not run until it is reset.'],
  ['Can the inverter reset faults by itself?', 'Yes: P9-09 sets the number of automatic resets (0–20) and P9-11 the interval (1.0 s default). The manual\'s solar notes say automatic reset is on in solar units and that 20 means unlimited, while its parameter table lists 0 as the default, so check P9-09 on your unit.'],
  ['How do I make the pump start every morning by itself?', 'Set P0-02 = 1 (terminal control) and close DI1 to COM with a switch or link (P4-00 = 1, forward run). The inverter then starts when the sun is strong enough and sleeps (A.SLP) in the evening.'],
  ['How do I reset a SHAOAN to factory settings?', 'PP-01 = 1 restores the factory settings except the motor parameters; PP-01 = 2 clears the record information (used for Err26 and Err29). Write down your PE and P1 settings first.'],
  ['What does A.SLP mean?', 'Sleep mode: the array voltage is below PE-16 (250 V on 380 V models). It wakes when the voltage is above PE-17 (350 V) for PE-18 (60 s). At dawn and dusk this is normal.'],
  ['What is the difference between A.LLd and Err30?', 'A.LLd is the solar dry-run protection (current below PE-22): it restarts itself after PE-24. Err30 is the general load-lost trip (current below P9-64): it needs a reset.'],
  ['Can it run from the grid or a generator at night?', 'Yes. It accepts AC on R, S, T (or L, N for 1-phase) as well as DC. With the AC supply, disable solar control with the switch on DI2 (function 53) or PE-00 = 0 so it runs as an ordinary variable-speed drive.'],
  ['How many panels do I need?', 'At least 1.3 times the pump rating (the manual recommends 1.3 to 1.5 times), with the string Vmp inside the MPPT range (486–750 V on 380 V models, about 540 V for a 380 V pump) and the cold-morning Voc below the maximum input. See worked example A.'],
  ['Does it work with permanent-magnet (PMSM) pumps?', 'Yes, but the manual says motor auto-tuning must be done for PMSM high-efficiency pumps; check the P1 group after tuning against the pump data.'],
  ['When is the IGBT module the problem?', 'When Err01, Err13 or Err22 return with the pump and cable disconnected, the diode test across U, V, W to P+ and N- reads short or uneven, or there is visible damage. Err14 alone usually means cooling. Replacing a module is a workshop job (section 8).'],
];

export default function ShaoanPumpInverterGuide() {
  const a = checkArray({ series: 19, strings: 2, panelW: 280, vmp: 31, voc: 38, beta: -0.003, tMin: 10, pumpKw: 7.5, cls: 't4' });
  const fNow = affinityHz(6, 7.5);
  const fMin = Math.round(50 * Math.sqrt(60 / 120) * 10) / 10;
  const dc380 = dcForAc(380);
  return (
    <DeepDiveSection
      id="shaoan-pump-inverter"
      eyebrow="SHAOAN solar pump inverters · read · erase · repair"
      title="SHAOAN Solar Pump Inverter: Fault Codes, Erasing Them and IGBT Replacement"
      accent="amber"
      intro={`All ${SHAOAN_TOTAL_CODES} alarm and fault codes of the SHAOAN SA500 solar pump inverter from the maker's own manual: what each one means, where it points, how to erase it from the keypad, the settings behind most trips, worked examples, drawings, a keypad simulator and how a workshop replaces the IGBT module.`}
      sources={[
        'SHAOAN MPPT solar pump inverter user manual (52 pages): keypad and fault reset, wiring, commissioning, P9 and PE parameter groups, troubleshooting table.',
        'IEC 62109-1 — safety of power converters for PV systems.',
      ]}
    >
      <style dangerouslySetInnerHTML={{ __html: ANIM }} />

      <nav aria-label="On this page" className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm">
        <p className="font-semibold text-white/80 mb-2">On this page</p>
        <ol className="grid sm:grid-cols-2 gap-x-6 gap-y-1 list-decimal pl-5 text-amber-300">
          <li><a href="#shaoan-keypad" className="hover:underline">The keypad and lights</a></li>
          <li><a href="#shaoan-sim" className="hover:underline">Code lookup and erase simulator</a></li>
          <li><a href="#shaoan-system" className="hover:underline">Where each code points</a></li>
          <li><a href="#shaoan-erase" className="hover:underline">Erasing a code</a></li>
          <li><a href="#shaoan-alarms" className="hover:underline">Pump alarm codes (A.…)</a></li>
          <li><a href="#shaoan-faults" className="hover:underline">Fault codes (Err…)</a></li>
          <li><a href="#shaoan-settings" className="hover:underline">Settings behind most trips</a></li>
          <li><a href="#shaoan-igbt" className="hover:underline">Replacing the IGBT module</a></li>
          <li><a href="#shaoan-examples" className="hover:underline">Worked examples</a></li>
          <li><a href="#shaoan-problems" className="hover:underline">Common problems</a></li>
          <li><a href="#shaoan-faq" className="hover:underline">Questions</a></li>
        </ol>
      </nav>

      <Callout title="Safety first" accent="amber">
        A solar array is live whenever there is daylight, and the inverter&apos;s DC bus stays charged after switch-off.
        Reading codes, changing settings and resetting from the keypad are operator jobs. Opening the case, testing
        inside and replacing parts are for a qualified technician. The manual says to cut off the supply and wait until
        the display goes out before working on the controller.
      </Callout>

      <div id="shaoan-keypad" className="scroll-mt-24 space-y-6">
        <DeepDiveBlock heading="1. The keypad and lights" accent="amber">
          <p className="text-white/75 leading-relaxed">
            The five-digit display shows the frequency and other running values, and the code when something stops the
            pump. Codes starting <strong>A.</strong> are pump protections (alarms); codes starting <strong>Err</strong> are
            trips, and the TRIP light comes on. The same keypad is used to read the last three faults (P9-14 to P9-44).
          </p>
        </DeepDiveBlock>
        <Figure id="shaoan-keypad-fig" caption="Figure 1 — SHAOAN keypad. 1: status lights RUN, DIR (terminal control), LOCAL (keypad control) and TRIP (flashing here), and the Hz / A / V unit lights. 2: five-digit display, here Err14 (IGBT module over temperature). 3: PRG (menu), ▲ ▼ and ENTER. 4: RUN. 5: STOP/RST — stops the pump, and erases a code after a trip. 6: » (shift) steps through the running values.">
          <KeypadDrawing />
        </Figure>
        <SpecTable caption="Keys (manual p6)" accent="amber" highlightCol={0} headers={['Key', 'Name', 'What it does']} rows={SHAOAN_KEYS.map((k) => [k.key, k.name, k.does])} />
        <SpecTable caption="Lights" accent="amber" highlightCol={0} headers={['Light', 'Meaning']} rows={SHAOAN_LEDS} />
      </div>

      <div id="shaoan-sim" className="scroll-mt-24">
        <ShaoanSimulator />
      </div>

      <div id="shaoan-system" className="scroll-mt-24 space-y-6">
        <DeepDiveBlock heading="2. Where each code points" accent="amber">
          <p className="text-white/75 leading-relaxed">
            Most SHAOAN stops are about the sun, the water or the pump, not a broken inverter. The drawing shows a solar
            borehole system and which codes belong to each part.
          </p>
        </DeepDiveBlock>
        <Figure id="shaoan-system-fig" caption="Figure 2 — Solar borehole pump with a SHAOAN inverter: array → DC isolator and surge protection → R and T (or P+ and N-) → inverter → U, V, W → submersible pump; float switch on DI4–COM, dry-run probe on DI5–GND, run switch on DI1–COM, remote reset on DI3–COM. Moving lines: power and water.">
          <SystemDrawing />
        </Figure>
        <Figure id="shaoan-day-fig" caption="Figure 3 — A clear day on a 380 V model. Below 250 V (PE-16) it sleeps with A.SLP; above 350 V (PE-17) for 60 s it wakes; between 486 and 750 V MPPT pumps at the best power; 800 V is the maximum input. The moving line runs through the day.">
          <DayDrawing />
        </Figure>
      </div>

      <div id="shaoan-erase" className="scroll-mt-24 space-y-6">
        <DeepDiveBlock heading="3. Erasing (clearing) a code" accent="amber">
          <p className="text-white/75 leading-relaxed">
            An <strong>alarm</strong> (A.SLP, A.LFr, A.LLd, A.OLd, A.LPr, A.FuL) needs no key: once the cause is gone the
            inverter waits its restart delay (60 s by default) and starts again. A <strong>trip</strong> (Err…) stays until it
            is reset: press <strong>STOP/RST</strong>, or close <strong>DI3 to COM</strong> (P4-02 = 9), and the inverter goes
            to stand-by. If the cause is still there the code comes straight back. Err.98 and Err.99 are running-time locks
            that only the distributor or the maker can clear.
          </p>
        </DeepDiveBlock>
        <Figure id="shaoan-erase-fig" caption="Figure 4 — Seven steps to erase a SHAOAN code. The last box flashes because a code that returns straight after a reset is a repair job, not a reset job.">
          <EraseDrawing />
        </Figure>
      </div>

      <CodeTable id="shaoan-alarms" title="4. Pump alarm codes (A.…) and running-time locks" rows={SHAOAN_ALARMS} />
      <CodeTable id="shaoan-faults" title="5. Fault (trip) codes Err01 to Err42" rows={SHAOAN_FAULTS} />
      <p className="text-xs text-white/50">Also in the fault record list (P9-14 to P9-16) with no troubleshooting entry in the manual: {SHAOAN_RECORD_ONLY.map((r) => `${r.index} ${r.name}`).join('; ')}. Codes 24 and 25 are reserved.</p>

      <div id="shaoan-settings" className="scroll-mt-24 space-y-4">
        <SpecTable caption="6. Settings behind most trips (defaults: 380 V model / 220 V model)" accent="amber" highlightCol={0}
          headers={['Parameter', 'Setting', 'Range', 'Default', 'Code link']}
          rows={SHAOAN_SETTINGS.map((s) => [s.code, s.name, s.range, s.def, s.link])}
        />
        <SpecTable caption="7. SHAOAN 380 V models: rated output current (manual p3)" accent="amber" highlightCol={0}
          headers={['Model (kW)', 'Rated current (A)']}
          rows={SHAOAN_MODELS_380.map((m) => [`${m.kw}`, `${m.amps}`])}
        />
      </div>

      <div id="shaoan-igbt" className="scroll-mt-24 space-y-6">
        <DeepDiveBlock heading="8. Replacing the IGBT module (workshop)" accent="amber">
          <p className="text-white/75 leading-relaxed">
            The IGBT module is the six-switch output bridge that makes the three-phase supply for the pump. When it fails
            the inverter shows Err01 (inverter unit protection), Err13 (output phase loss) or Err22 (hardware), often with a
            burnt smell or a blown input fuse. The manual lists an intelligent power module (IPM) for the main circuit; on small units it is
            usually soldered to the power board, so there the repair is at board level. The steps below are for a qualified technician.
          </p>
        </DeepDiveBlock>
        <ol className="space-y-3 list-decimal pl-6 text-white/75 leading-relaxed">
          <li><strong>Prove it is the module.</strong> Disconnect U, V, W. If Err01/Err13 still appear with nothing connected, the fault is inside. If it runs without the pump, test the cable and motor instead (insulation test only with the motor disconnected from the inverter; the manual forbids a megohmmeter on the control circuit).</li>
          <li><strong>Isolate.</strong> Open the PV DC isolator and the AC supply, lock them off and tag them. Remember the array is live in daylight up to the isolator.</li>
          <li><strong>Wait and measure.</strong> Wait until the display is out and then at least the time on the unit&apos;s warning label. Measure P+ to N- with a meter rated for the DC voltage (CAT III 1000 V): work only when it reads below 10 V DC.</li>
          <li><strong>Test the bridge.</strong> Diode test from the terminals (Figure 6): red on U, black on P+ and red on N-, black on U should each read about 0.3–0.7 V, reversed OL; the same for V and W. A short (0.00 V both ways) or one phase very different from the others confirms a failed module.</li>
          <li><strong>Look for the cause.</strong> A module rarely fails alone: check the fan and air duct (Err14 history), the cable length (the manual calls for an output reactor or filter on long cables), the motor insulation and the DC input voltage against the model maximum.</li>
          <li><strong>Remove.</strong> Photograph every wire and plug. Unplug the gate drive and NTC, remove the bus bars and output leads, then the module screws.</li>
          <li><strong>Check the drive side.</strong> A failed module often takes the gate resistors or the driver with it: check each gate-emitter circuit against an undamaged phase and replace what has failed before fitting the new module.</li>
          <li><strong>Fit the new module</strong> (Figure 7): same type and rating, clean heat sink, thin even compound, cross-pattern tightening in two passes to the module maker&apos;s torque, gate pins protected from static until the plug is on.</li>
          <li><strong>First power-up.</strong> Reconnect everything except the pump. Power from the DC or AC supply, run with RUN and check the output frequency rises to 50 Hz with balanced output voltage (manual commissioning step 5). Only then switch off, connect the pump and run it.</li>
          <li><strong>Record it.</strong> Note the fault history (P9-14 to P9-44), the readings and the new module&apos;s part number on the job card.</li>
        </ol>
        <Figure id="shaoan-power-fig" caption="Figure 5 — Power stage: rectifier and pre-charge feed the DC bus capacitors (shown discharging after switch-off), which feed the six-switch IGBT module that makes U, V, W. The NTC thermistor on the module gives Err14; the gate drive board switches each IGBT.">
          <PowerStageDrawing />
        </Figure>
        <Figure id="shaoan-diode-fig" caption="Figure 6 — Diode test of the output bridge from the terminals, supply isolated, DC bus below 10 V, pump disconnected. Each step lights in turn: upper diode, lower diode, reversed probes, and what a failed module reads.">
          <DiodeTestDrawing />
        </Figure>
        <Figure id="shaoan-fit-fig" caption="Figure 7 — Fitting the new module: thin even compound, screws tightened 1-2-3-4 (each lights in turn) first lightly, then to torque.">
          <FitDrawing />
        </Figure>
      </div>

      <div id="shaoan-examples" className="scroll-mt-24 space-y-6">
        <DeepDiveBlock heading="9. Worked examples" accent="amber">
          <p className="text-white/75 leading-relaxed">Four checks behind most call-outs, for a 7.5 kW 380 V borehole pump on a SHAOAN 7.5 kW (17 A) inverter. Panel figures are the manual&apos;s example panel (280 W, Voc 38 V, Vmp 31 V); use your own panel&apos;s datasheet.</p>
        </DeepDiveBlock>
        <FormulaBlock
          label="A. Is the array right? (MPPT range, cold Voc, power)"
          accent="amber"
          expression="Vmp = N × Vmp,panel ;  Voc,cold = N × Voc × [1 + β(Tmin − 25)] ;  ratio = kWp ÷ pump kW"
          where={[['N', '19 panels in series, 2 strings (the manual\'s 7.5 kW row)'], ['β', '−0.30 %/°C = −0.003 /°C'], ['Tmin', 'coldest morning, 10 °C'], ['Limits', 'MPPT 486–750 V, max 800 V, ratio ≥ 1.3']]}
          example={<>Vmp = 19 × 31 = <strong>{a.vmp} V</strong> (inside 486–750 V). Voc,cold = 19 × 38 × [1 + (−0.003)(10 − 25)] = 722 × 1.045 = <strong>{a.vocCold} V</strong> (below 800 V). Array = 38 × 280 W = <strong>{a.kwp} kWp</strong>; {a.kwp} ÷ 7.5 = <strong>{a.ratio}</strong> times the pump (at least 1.3).</>}
        />
        <FormulaBlock
          label="B. What DC voltage does a 380 V pump need?"
          accent="amber"
          expression="Vdc = 1.41 × Vac"
          where={[['Vac', 'pump rated voltage, 380 V']]}
          example={<>1.41 × 380 = <strong>{dc380} V</strong> (the manual rounds to 540 V). Below this the inverter cannot give the pump its full voltage: the output AC is at most the DC voltage ÷ 1.41.</>}
        />
        <FormulaBlock
          label="C. What should PE-19 (low-speed stop) be?"
          accent="amber"
          expression="f_min = 50 Hz × √(H_static ÷ H_shut-off)"
          where={[['Head', 'falls with the square of speed (pump affinity law)'], ['H_static', 'lift from water level to tank outlet, 60 m'], ['H_shut-off', 'pump head at zero flow at 50 Hz, 120 m (pump curve)']]}
          example={<>50 × √(60 ÷ 120) = 50 × 0.707 = <strong>{fMin} Hz</strong>. Below this the pump turns but delivers no water, so PE-19 = 10 Hz (default) lets it churn for nothing; set PE-19 a little above {fMin} Hz.</>}
        />
        <FormulaBlock
          label="D. How fast will it run on part sun?"
          accent="amber"
          expression="f = 50 Hz × (P_available ÷ P_rated)^(1/3)"
          where={[['Power', 'rises with the cube of speed (affinity law)'], ['Now', '6.0 kW from the array for a 7.5 kW pump']]}
          example={<>50 × (6.0 ÷ 7.5)^(1/3) = 50 × 0.928 = <strong>{fNow} Hz</strong>. 80 % of the power still gives 93 % of the speed, which is why a slightly larger array keeps the pump above f_min for more of the day.</>}
        />
      </div>

      <div id="shaoan-problems" className="scroll-mt-24">
        <SpecTable caption="10. Common SHAOAN problems — what you see, the code, the fix" accent="amber" highlightCol={0}
          headers={['What you see', 'Code', 'Cause and fix']}
          rows={PROBLEMS}
        />
      </div>

      <div id="shaoan-faq" className="scroll-mt-24 space-y-3">
        <h3 className="text-xl md:text-2xl font-semibold text-amber-300">11. Questions</h3>
        {FAQ.map(([q, ans]) => (
          <details key={q} className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <summary className="cursor-pointer font-medium text-white/90">{q}</summary>
            <p className="mt-2 text-white/70 leading-relaxed">{ans}</p>
          </details>
        ))}
      </div>

      <Callout title="SHAOAN fault you cannot clear?" accent="amber">
        Send us the model from the side label, the code and a photo of the display, and our engineers will diagnose it.
        See also our <Link href="/repair-centre/inverters" className="underline">inverter repair centre</Link>, <Link href="/services/borehole-pumps" className="underline">borehole pump service</Link> and the <Link href="/solar-genius-pro/fault-codes" className="underline">inverter and battery fault codes guide</Link>. Call or WhatsApp <strong>+254&nbsp;768&nbsp;860&nbsp;665</strong>.
      </Callout>
    </DeepDiveSection>
  );
}
