// MUST inverter guide (2026-12-16, owner: include the MUST inverter with all fault codes, illustrations,
// animations, a simulator and how to remove the codes; "it has so many issues ... address the entire issues").
// Server-rendered: every code table, drawing, worked example and answer is in the HTML; only the simulator is a
// client island. Data: lib/solar/mustInverter.ts (MUST's own manuals). Drawings are original.
import Link from 'next/link';
import {
  DeepDiveSection,
  DeepDiveBlock,
  SpecTable,
  Callout,
  FormulaBlock,
} from '@/components/content/EngineeringDeepDive';
import {
  MUST_FAMILIES,
  MUST_SETTINGS,
  MUST_CLEARS_LABEL,
  MUST_TOTAL_CODES,
  ZONE_LABEL,
  PV_VOC_MAX,
  VHM48,
  stringVoc,
  type MustClears,
  type MustFamily,
} from '@/lib/solar/mustInverter';
import MustSimulator from './MustSimulator';

const ANIM = `
@keyframes mg-blink { 0%, 49% { opacity: 1 } 50%, 100% { opacity: .15 } }
@keyframes mg-flow { to { stroke-dashoffset: -24 } }
@keyframes mg-drop { 0% { transform: translateY(0) } 100% { transform: translateY(167px) } }
.mg-blink { animation: mg-blink 1s steps(1) infinite }
.mg-flow { stroke-dasharray: 8 4; animation: mg-flow 1.2s linear infinite }
.mg-drop { animation: mg-drop 12s linear infinite alternate }
@media (prefers-reduced-motion: reduce) { .mg-blink, .mg-flow, .mg-drop { animation: none } }
`;

const tone: Record<MustClears, string> = {
  auto: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  restart: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  fix: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
};

function Figure({ id, caption, children }: { id: string; caption: string; children: React.ReactNode }) {
  return (
    <figure id={id} className="scroll-mt-24 rounded-2xl border border-emerald-500/20 bg-slate-950/70 p-4 md:p-6">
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

// Figure 1 — front panel
function PanelDrawing() {
  return (
    <svg viewBox="0 0 660 330" role="img" aria-labelledby="mg-panel-t" className="w-full h-auto">
      <title id="mg-panel-t">MUST front panel: LCD with fault code 56, three indicator lights and four keys</title>
      <rect x="150" y="10" width="360" height="310" rx="22" fill="#111827" stroke="#475569" strokeWidth="3" />
      <rect x="190" y="40" width="280" height="140" rx="6" fill="#0b2a1f" stroke="#10b981" strokeWidth="2" />
      <text x="205" y="60" fontSize="11" fill="#6ee7b7">INPUT</text>
      <text x="205" y="100" fontSize="30" fontFamily="ui-monospace, monospace" fill="#a7f3d0">229</text>
      <text x="262" y="100" fontSize="12" fill="#6ee7b7">V</text>
      <text x="300" y="118" fontSize="44" fontFamily="ui-monospace, monospace" fill="#a7f3d0">56</text>
      <path d="M362 110 L376 86 L390 110 Z" fill="none" stroke="#fbbf24" strokeWidth="3" />
      <text x="376" y="106" textAnchor="middle" fontSize="14" fill="#fbbf24">!</text>
      <rect x="356" y="114" width="40" height="12" fill="#fbbf24" />
      <text x="376" y="124" textAnchor="middle" fontSize="9" fill="#0b2a1f">ERROR</text>
      <text x="405" y="60" fontSize="11" fill="#6ee7b7">OUTPUT</text>
      <text x="405" y="100" fontSize="30" fontFamily="ui-monospace, monospace" fill="#a7f3d0">0</text>
      <text x="430" y="100" fontSize="12" fill="#6ee7b7">V</text>
      <rect x="205" y="140" width="30" height="30" fill="none" stroke="#6ee7b7" strokeWidth="2" />
      <rect x="211" y="160" width="18" height="6" fill="#6ee7b7" />
      <text x="245" y="160" fontSize="11" fill="#6ee7b7">BATT</text>
      <circle cx="240" cy="210" r="8" fill="#14532d" /><text x="240" y="232" textAnchor="middle" fontSize="11" fill="#cbd5e1">AC/INV</text>
      <circle cx="330" cy="210" r="8" fill="#713f12" /><text x="330" y="232" textAnchor="middle" fontSize="11" fill="#cbd5e1">CHG</text>
      <circle cx="420" cy="210" r="8" fill="#ef4444" /><text x="420" y="232" textAnchor="middle" fontSize="11" fill="#cbd5e1">FAULT</text>
      {['MENU', 'UP', 'DOWN', 'ENTER'].map((k, i) => (
        <g key={k}>
          <circle cx={225 + i * 70} cy="275" r="20" fill="#1f2937" stroke="#64748b" strokeWidth="2" />
          <text x={225 + i * 70} y="279" textAnchor="middle" fontSize="10" fill="#e2e8f0">{k}</text>
        </g>
      ))}
      <path d="M325 74 V26 H120" stroke="#facc15" strokeWidth="1.5" fill="none" strokeDasharray="4 3" /><Num x={108} y={26} n={1} />
      <path d="M392 120 L540 70" stroke="#facc15" strokeWidth="1.5" fill="none" strokeDasharray="4 3" /><Num x={552} y={66} n={2} />
      <path d="M220 155 L120 150" stroke="#facc15" strokeWidth="1.5" fill="none" strokeDasharray="4 3" /><Num x={108} y={150} n={3} />
      <path d="M240 210 L120 220" stroke="#facc15" strokeWidth="1.5" fill="none" strokeDasharray="4 3" /><Num x={108} y={222} n={4} />
      <path d="M428 210 L540 190" stroke="#facc15" strokeWidth="1.5" fill="none" strokeDasharray="4 3" /><Num x={552} y={188} n={5} />
      <path d="M456 282 L540 292" stroke="#facc15" strokeWidth="1.5" fill="none" strokeDasharray="4 3" /><Num x={552} y={292} n={6} />
    </svg>
  );
}

// Figure 2 — where each code points
function SystemDrawing() {
  const box = (x: number, y: number, w: number, h: number, title: string, codes: string, hot = false) => (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="10" fill={hot ? '#3b0d0d' : '#0f172a'} stroke={hot ? '#f87171' : '#334155'} strokeWidth="2" />
      <text x={x + w / 2} y={y + 22} textAnchor="middle" fontSize="13" fontWeight="600" fill="#e2e8f0">{title}</text>
      <text x={x + w / 2} y={y + 42} textAnchor="middle" fontSize="11" fontFamily="ui-monospace, monospace" fill="#fbbf24">{codes}</text>
    </g>
  );
  return (
    <svg viewBox="0 0 760 360" role="img" aria-labelledby="mg-sys-t" className="w-full h-auto">
      <title id="mg-sys-t">Block diagram of a MUST hybrid inverter showing which part of the system each fault code points at, with power flow</title>
      {Array.from({ length: 3 }).map((_, i) => (
        <g key={i}>
          <rect x={20 + i * 34} y="30" width="30" height="48" fill="#1e3a8a" stroke="#93c5fd" />
          <path d={`M${20 + i * 34} 46 H${50 + i * 34} M${20 + i * 34} 62 H${50 + i * 34} M${35 + i * 34} 30 V78`} stroke="#93c5fd" strokeWidth="0.8" />
        </g>
      ))}
      <text x="70" y="98" textAnchor="middle" fontSize="11" fill="#cbd5e1">PV string</text>
      <text x="70" y="22" textAnchor="middle" fontSize="11" fill="#fbbf24">73 if Voc too high</text>
      {box(170, 30, 170, 60, 'Solar charger (MPPT)', '31 32 33 72-76')}
      {box(20, 150, 140, 60, 'Mains / generator', '41-44 22 24 26')}
      {box(200, 150, 140, 60, 'Transfer relay', '11 70')}
      {box(380, 100, 160, 60, 'DC bus', '08 09 52 53 57')}
      {box(380, 250, 160, 60, 'Battery + fuse', '03 04 56 63 64 72', true)}
      {box(580, 100, 160, 60, 'Inverter bridge', '05 06 07 51 55 58')}
      {box(580, 250, 160, 60, 'Fans / heat sink', '01 02 27 61 62 75')}
      <rect x="610" y="190" width="100" height="36" rx="8" fill="#0f172a" stroke="#334155" strokeWidth="2" />
      <text x="660" y="213" textAnchor="middle" fontSize="12" fill="#e2e8f0">Loads (67)</text>
      <path d="M120 54 H170" stroke="#475569" strokeWidth="3" />
      <path d="M340 60 H460 V100" stroke="#475569" strokeWidth="3" fill="none" />
      <path d="M460 160 V250" stroke="#475569" strokeWidth="3" />
      <path d="M540 130 H580" stroke="#475569" strokeWidth="3" />
      <path d="M660 160 V190" stroke="#475569" strokeWidth="3" />
      <path d="M160 180 H200" stroke="#475569" strokeWidth="3" />
      <path d="M340 180 H360 V208 H610" stroke="#475569" strokeWidth="3" fill="none" />
      <path className="mg-flow" d="M120 54 H170 M340 60 H460 V100" stroke="#fde047" strokeWidth="2" fill="none" />
      <path className="mg-flow" d="M460 160 V250" stroke="#fde047" strokeWidth="2" fill="none" />
      <path className="mg-flow" d="M540 130 H580 M660 160 V190" stroke="#fde047" strokeWidth="2" fill="none" />
      <path className="mg-flow" d="M160 180 H200 M340 180 H360 V208 H610" stroke="#93c5fd" strokeWidth="2" fill="none" />
      <circle cx="460" cy="230" r="9" fill="none" stroke="#f87171" strokeWidth="3" className="mg-blink" />
      <text x="474" y="234" fontSize="11" fill="#fca5a5">56: battery path open</text>
      <text x="20" y="340" fontSize="11" fill="#cbd5e1">Yellow: solar and battery power. Blue: mains (line mode). Red ring: the fault point for code 56.</text>
    </svg>
  );
}

// Figure 3 — clearing flow
function ClearDrawing() {
  const steps: [string, string][] = [
    ['1. Read it', 'Write down the code and whether it flashes (warning) or shows ERROR (fault).'],
    ['2. Warning?', 'Remove the cause (load, sun, battery, heat). It clears by itself.'],
    ['3. Fault: fix the cause', 'Use the table: load, wiring, battery, settings, ventilation.'],
    ['4. Switch off', 'On/Off switch off; open PV isolator, mains breaker, battery breaker.'],
    ['5. Wait', 'A few minutes for the internal capacitors to discharge.'],
    ['6. Switch on', 'Battery breaker, On/Off switch, then mains and PV.'],
    ['7. Back again?', 'The cause is still there or it is internal: call a technician.'],
  ];
  return (
    <svg viewBox="0 0 760 300" role="img" aria-labelledby="mg-clear-t" className="w-full h-auto">
      <title id="mg-clear-t">Seven steps to clear a MUST fault code</title>
      {steps.map(([h, t], i) => {
        const x = 10 + (i % 4) * 188, y = i < 4 ? 20 : 160;
        return (
          <g key={h}>
            <rect x={x} y={y} width="176" height="118" rx="12" fill={i === 6 ? '#3b0d0d' : '#0f172a'} stroke={i === 6 ? '#f87171' : '#10b981'} strokeWidth="2" className={i === 6 ? 'mg-blink' : undefined} />
            <text x={x + 12} y={y + 26} fontSize="14" fontWeight="700" fill="#6ee7b7">{h}</text>
            <foreignObject x={x + 10} y={y + 34} width="158" height="80">
              <p style={{ fontSize: 12, lineHeight: 1.35, color: '#cbd5e1', margin: 0 }}>{t}</p>
            </foreignObject>
          </g>
        );
      })}
    </svg>
  );
}

// Figure 4 — 48 V voltage ladder (PV1800 VHM)
function LadderDrawing() {
  const vMin = 33, vMax = 61, top = 20, h = 260;
  const y = (v: number) => top + ((vMax - v) / (vMax - vMin)) * h;
  const marks: [number, string, string][] = [
    [60.0, 'High DC cut-off: fault 03', '#f87171'],
    [58.0, 'High DC recovery', '#94a3b8'],
    [57.6, 'Bulk charge, AGM / gel (spec table)', '#6ee7b7'],
    [54.8, 'Float charge, AGM / gel', '#6ee7b7'],
    [46.0, 'Program 20 default: back to mains', '#93c5fd'],
    [44.0, 'Warning 64, load under 20 %', '#fbbf24'],
    [42.0, 'Cut-off 04, load under 20 %', '#f87171'],
    [40.4, 'Warning 64, load 50 % or more', '#fbbf24'],
    [38.4, 'Cut-off 04, load 50 % or more', '#f87171'],
    [34.0, 'Below this the sun cannot restart charging (72)', '#f87171'],
  ];
  return (
    <svg viewBox="0 0 760 300" role="img" aria-labelledby="mg-ladder-t" className="w-full h-auto">
      <title id="mg-ladder-t">48 V battery voltage ladder for the PV1800 VHM with the voltages where each warning and fault appears</title>
      <rect x="60" y={top} width="40" height={h} rx="6" fill="#0f172a" stroke="#475569" strokeWidth="2" />
      <g className="mg-drop">
        <path d={`M40 ${y(58)} L56 ${y(58) - 7} L56 ${y(58) + 7} Z`} fill="#fde047" />
      </g>
      {(() => {
        let last = -99;
        return marks.map(([v, label, c]) => {
          const ly = Math.max(y(v), last + 17);
          last = ly;
          return (
            <g key={label}>
              <path d={`M100 ${y(v)} H130 L150 ${ly} H170`} stroke={c} strokeWidth="1.5" fill="none" />
              <text x="178" y={ly + 4} fontSize="12" fill={c}>{v.toFixed(1)} V — {label}</text>
            </g>
          );
        });
      })()}
      <text x="10" y="295" fontSize="11" fill="#cbd5e1">Moving marker: battery voltage falling through the night and recovering with charge.</text>
    </svg>
  );
}

// Figure 5 — cold-morning string voltage
function StringDrawing({ v5, v4 }: { v5: number; v4: number }) {
  const panel = (x: number, y: number) => (
    <g>
      <rect x={x} y={y} width="54" height="80" fill="#1e3a8a" stroke="#93c5fd" />
      <path d={`M${x} ${y + 27} H${x + 54} M${x} ${y + 53} H${x + 54} M${x + 27} ${y} V${y + 80}`} stroke="#93c5fd" strokeWidth="0.8" />
    </g>
  );
  return (
    <svg viewBox="0 0 760 300" role="img" aria-labelledby="mg-string-t" className="w-full h-auto">
      <title id="mg-string-t">Five panels in series exceed the 250 V PV1800 VHM limit on a cold morning; four panels stay under it</title>
      {Array.from({ length: 5 }).map((_, i) => <g key={i}>{panel(20 + i * 64, 30)}</g>)}
      <path d="M20 125 H340" stroke="#f87171" strokeWidth="2" />
      <text x="20" y="145" fontSize="13" fill="#fca5a5">5 in series at 10 °C: {v5.toFixed(1)} V — above 250 V, warning 73, charging stops</text>
      <rect x="560" y="40" width="160" height="70" rx="10" fill="#3b0d0d" stroke="#f87171" strokeWidth="2" className="mg-blink" />
      <text x="640" y="72" textAnchor="middle" fontSize="24" fontFamily="ui-monospace, monospace" fill="#fecaca">{v5.toFixed(1)} V</text>
      <text x="640" y="96" textAnchor="middle" fontSize="12" fill="#fecaca">limit 250 V</text>
      <path d="M340 70 H560" stroke="#f87171" strokeWidth="2" className="mg-flow" />
      {Array.from({ length: 4 }).map((_, i) => <g key={i}>{panel(20 + i * 64, 170)}</g>)}
      <path d="M20 265 H276" stroke="#6ee7b7" strokeWidth="2" />
      <text x="20" y="285" fontSize="13" fill="#6ee7b7">4 in series at 10 °C: {v4.toFixed(1)} V — under 250 V, charging normally</text>
      <rect x="560" y="180" width="160" height="70" rx="10" fill="#052e1b" stroke="#10b981" strokeWidth="2" />
      <text x="640" y="212" textAnchor="middle" fontSize="24" fontFamily="ui-monospace, monospace" fill="#a7f3d0">{v4.toFixed(1)} V</text>
      <text x="640" y="236" textAnchor="middle" fontSize="12" fill="#a7f3d0">limit 250 V</text>
      <path d="M276 210 H560" stroke="#10b981" strokeWidth="2" className="mg-flow" />
    </svg>
  );
}

const [FAM_A, FAM_B, FAM_C] = MUST_FAMILIES as [MustFamily, MustFamily, MustFamily];

function FamilyTable({ f, n }: { f: MustFamily; n: number }) {
  return (
    <>
      <h3 className="text-xl md:text-2xl font-semibold text-emerald-300">{n}. MUST {f.title} fault and warning codes</h3>
      <p className="text-sm text-white/60 mt-1">{f.models}</p>
      <div className="mt-5 overflow-x-auto">
        <table className="w-full text-sm border-collapse">
          <caption className="sr-only">MUST {f.title}: code, type, meaning, usual causes, what to do and how it clears</caption>
          <thead>
            <tr className="text-left text-white/60 border-b border-white/10">
              <th scope="col" className="py-2 pr-3">Code</th>
              <th scope="col" className="py-2 pr-3">Meaning</th>
              <th scope="col" className="py-2 pr-3">Usual causes</th>
              <th scope="col" className="py-2 pr-3">What to do</th>
              <th scope="col" className="py-2">Clears</th>
            </tr>
          </thead>
          <tbody>
            {f.codes.map((c) => (
              <tr key={c.code} className="border-b border-white/5 align-top">
                <th scope="row" className="py-2 pr-3 font-mono text-amber-200 whitespace-nowrap font-normal">{c.code}<span className="block text-[10px] text-white/45">{c.kind}</span></th>
                <td className="py-2 pr-3 text-white/85"><strong className="font-medium">{c.name}</strong><span className="block text-white/65">{c.meaning}</span><span className="block text-[11px] text-white/40">{ZONE_LABEL[c.zone]}</span></td>
                <td className="py-2 pr-3 text-white/70">{c.causes.join('; ')}</td>
                <td className="py-2 pr-3 text-white/70">{c.action}</td>
                <td className="py-2"><span className={`inline-block rounded border px-2 py-0.5 text-xs whitespace-nowrap ${tone[c.clears]}`}>{MUST_CLEARS_LABEL[c.clears]}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-white/45">From MUST&apos;s manuals: {f.manuals}.</p>
    </>
  );
}

const PROBLEMS: [string, string, string][] = [
  ['Beeps and shuts off every night before morning', '04 (after 64 warnings)', 'Battery reaches the low DC cut-off. Check program 01 (SUb / SbU / SOL / UtI), the battery state, cable size and tightness. Too high a program 19 makes it cut off early; worn batteries collapse under load.'],
  ['Panels connected but battery not charging', '72 or 73', '73: string voltage above the maximum (250 V on VHM) — fewer panels in series. 72: battery below 34 V (48 V) — charge it from mains or a generator first; the sun alone will not restart it.'],
  ['Mains is on but the unit stays on battery, green LED flashing', 'No code', 'The input is rejected: breaker tripped, wiring, or poor-quality mains/generator. Set program 02 to APL (90–280 V) or GEN on a generator; use thicker, shorter AC cables.'],
  ['Relay clicks on and off at switch-on, LCD flashing', 'No code', 'Battery disconnected or poorly connected: check the battery breaker, fuse and terminals.'],
  ['Output switched off after a pump or fridge started and did not come back', '07', 'Overload timer ran out. By default (program 07 = disable) it stays off until you restart. Reduce load; enable program 07 only if the load is known to be within rating.'],
  ['Fault 56 with a lithium battery', '56', 'Battery breaker off, the battery asleep, or the fuse blown. Turn the battery on with its own button, check the fuse; set program 14 = LI and program 41 to the battery protocol (0 for MUST lithium), then restart.'],
  ['Battery icon flashing with a lithium battery', 'No code', 'Lithium selected but no communication with the BMS: check the cable (battery end and inverter BMS port) and program 41.'],
  ['Loud fan or code 61 / 01', '61, 62, 01', 'Fan blocked or worn. Clean vents and fan (isolated), keep the unit off dusty floors; replace a worn fan before it causes 02.'],
  ['Fault 02 in the afternoon', '02 or 27', 'Internal component above 90 °C: unit in a cupboard, against a hot wall, in direct sun, or a blocked fan. Program 08 decides whether it restarts by itself (default: no).'],
  ['Code 77 after changing settings', '77', 'A setting conflict: bulk (17) must be above float (18), program 21 above program 20. Correct them or reset (hold MENU 6 s, choose rSt).'],
  ['Fault 08, 09, 53 or 57', '08 09 53 57', 'The manual groups these as internal component failure: return to the repair centre. Do not keep resetting it.'],
  ['Air conditioner trips the inverter after a short power cut', '07', 'MUST warns that an air conditioner needs 2–3 minutes to restart; restarting it at once can trip the overload and can damage the air conditioner. Use one with a restart delay.'],
];

const FAQ: [string, string][] = [
  ['How do I clear (remove) a fault code on a MUST inverter?', 'Warnings (61–77 and 90 on PV18/PV1800/PV1900) flash and clear themselves when the cause goes. A fault (ERROR shown, red light steady) stops the output: fix the cause from the table, then switch off with the On/Off switch, open the PV isolator, mains breaker and battery breaker, wait a few minutes, switch the battery on, then the On/Off switch, then mains and PV. On the PV3300 and EP3000 the manual says a fault must be cleared by restarting even after the cause has gone.'],
  ['How do I reset a MUST inverter to factory settings?', 'PV18, PV1800, PH1800 and PV1900: hold MENU for 6 seconds to enter reset mode, choose "rSt" (reset setting enable) with UP/DOWN and press ENTER. EP2000 PRO: in the operation menu hold SEL for 2 seconds, choose "dEF", then hold ESC for 2 seconds. A reset does not repair hardware faults.'],
  ['How do I enter the settings?', 'Hold ENTER for 2 seconds (PV18/PV1800/PH1800/PV1900). UP and DOWN choose the program number, ENTER or MENU confirms and exits. Program 00 (ESC) leaves setting mode.'],
  ['Why does fault 56 mean different things on different MUST models?', 'On the PV18/PV1800/PV1900 family 56 is "battery connection is open". On the PV3300 TLV and EP3000 PLUS it is "BMS communication failure". Read the series on the side label before using a code table.'],
  ['Which battery settings should I use?', 'Choose the battery type in program 14 (AGM, flooded, gel, lead, lithium or user-defined). For lithium choose LI and set program 41 to the battery\'s protocol; for user-defined set 17 (bulk), 18 (float) and 19 (cut-off) from the battery datasheet. Set program 11 (maximum charging current) to what the battery maker allows.'],
  ['My MUST runs without a battery — is that normal?', 'Some models (for example the PV1800 PRO) are built to run from solar without a battery. Check your model\'s manual before running without one; without a battery, cloud cover drops the output.'],
  ['Can I silence the beeping?', 'Program 24 turns the alarm off, but the fault is still there. Fix the cause; silence the buzzer only once you know what it is.'],
  ['Does a MUST keep a fault history?', 'Program 27 (record fault code) is enabled by default. Keep it on: the history is what a technician and a warranty claim rely on.'],
  ['Why does it switch to battery when the generator starts?', 'The generator voltage or frequency is outside the window set in program 02, or it is unstable. Set program 02 to GEN, check the generator governor and AVR, and keep the generator size well above the inverter charging plus load power.'],
  ['When should I call a technician?', 'For 06, 08, 09, 11, 21–25, 32, 33, 53, 57 and any code that returns at once after a restart. Do not open the case: the DC bus and battery stay dangerous after switch-off.'],
];

export default function MustInverterGuide() {
  const v5 = stringVoc(5, 49.6, -0.0027, 10);
  const v4 = stringVoc(4, 49.6, -0.0027, 10);
  return (
    <DeepDiveSection
      id="must-inverter"
      eyebrow="MUST inverters · read · clear · fix"
      title="MUST Inverter Fault Codes: Meaning, Fix and How to Clear Them"
      accent="emerald"
      intro={`Most MUST inverters share one set of LCD codes across the range, but a few series use their own. This guide has all ${MUST_TOTAL_CODES} fault and warning codes from MUST's own manuals for three series, what each one points at, how to clear it, the settings behind most problems, worked examples, drawings and a simulator.`}
      sources={[
        'MUST user manuals: PV18 1012 VPK (VPM) T1.1, PV1800 2–5.5 kW VHM T1.2, PH1800 3–5.2 kW PRO T1.7, PV1900 8–11 kW EXP T1.0, EP18-5048, EP2000 PRO T1.4, PV3300 TLV 1–6 kW T1.4, EP3000 PLUS LV2 1–6 kW T1.3.',
        'IEC 62109-1 — safety of power converters for PV systems.',
      ]}
    >
      <style dangerouslySetInnerHTML={{ __html: ANIM }} />

      <nav aria-label="On this page" className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm">
        <p className="font-semibold text-white/80 mb-2">On this page</p>
        <ol className="grid sm:grid-cols-2 gap-x-6 gap-y-1 list-decimal pl-5 text-emerald-300">
          <li><a href="#must-read" className="hover:underline">Reading the screen and lights</a></li>
          <li><a href="#must-sim" className="hover:underline">Code lookup and simulator</a></li>
          <li><a href="#must-system" className="hover:underline">Where each code points</a></li>
          <li><a href="#must-clear" className="hover:underline">Clearing a fault code</a></li>
          <li><a href="#must-codes-a" className="hover:underline">PV18 / PV1800 / PH1800 / PV1900 codes</a></li>
          <li><a href="#must-codes-b" className="hover:underline">EP2000 PRO codes</a></li>
          <li><a href="#must-codes-c" className="hover:underline">PV3300 TLV / EP3000 PLUS codes</a></li>
          <li><a href="#must-settings" className="hover:underline">Settings behind most faults</a></li>
          <li><a href="#must-examples" className="hover:underline">Worked examples</a></li>
          <li><a href="#must-problems" className="hover:underline">Common MUST problems</a></li>
          <li><a href="#must-faq" className="hover:underline">Questions</a></li>
        </ol>
      </nav>

      <Callout title="Safety first" accent="emerald">
        The battery is always live and a PV string is live in daylight even with the isolator open. Reading codes,
        changing settings and restarting from the switches are owner jobs; opening the case, replacing fans and testing
        inside are for a qualified technician.
      </Callout>

      <div id="must-read" className="scroll-mt-24 space-y-6">
        <DeepDiveBlock heading="1. Reading the screen and lights" accent="emerald">
          <p className="text-white/75 leading-relaxed">
            The two-digit number in the middle of the LCD is the code. A <strong>warning</strong> flashes with the warning
            icon and the red FAULT light flashes: the inverter keeps running. A <strong>fault</strong> shows with the
            ERROR mark and the red light steady: the output has stopped. First read the series on the side label — the same
            number can mean different things on different MUST series.
          </p>
        </DeepDiveBlock>
        <Figure id="must-panel" caption="Figure 1 — MUST front panel (PV18 / PV1800 style). 1: the code (here 56, battery connection open). 2: warning triangle and ERROR mark (ERROR = fault, flashing triangle only = warning). 3: battery bars. 4: AC/INV light — green steady = mains feeding the load, green flashing = battery or solar feeding it. 5: FAULT light — red steady = fault, red flashing = warning; the yellow CHG light flashes while the battery charges or discharges. 6: MENU, UP, DOWN, ENTER keys (hold ENTER 2 s for settings, MENU 6 s for reset).">
          <PanelDrawing />
        </Figure>
      </div>

      <div id="must-sim" className="scroll-mt-24">
        <MustSimulator />
      </div>

      <div id="must-system" className="scroll-mt-24 space-y-6">
        <DeepDiveBlock heading="2. Where each code points" accent="emerald">
          <p className="text-white/75 leading-relaxed">
            Most MUST codes describe the battery, the panels, the mains or the load — not a broken inverter. The drawing
            groups the PV18/PV1800/PV1900 codes by the part of the system they point at.
          </p>
        </DeepDiveBlock>
        <Figure id="must-system-fig" caption="Figure 2 — Where each code points (PV18 / PV1800 / PH1800 / PV1900). Moving yellow lines: solar and battery power; moving blue line: mains in line mode. The flashing ring marks the fault point for 56 — an open battery breaker, fuse or terminal.">
          <SystemDrawing />
        </Figure>
      </div>

      <div id="must-clear" className="scroll-mt-24 space-y-6">
        <DeepDiveBlock heading="3. Clearing (removing) a fault code" accent="emerald">
          <p className="text-white/75 leading-relaxed">
            A warning goes away by itself once the cause is gone. A fault stays until the cause is fixed and the inverter is
            restarted. Two settings decide whether it restarts on its own: program 07 (after overload) and program 08 (after
            over temperature) — both are <strong>off by default</strong> on the PV1800, so the output stays off until you
            restart it.
          </p>
        </DeepDiveBlock>
        <Figure id="must-clear-fig" caption="Figure 3 — Seven steps to clear a MUST fault. The last box flashes because a code that returns straight after a restart is not a reset job.">
          <ClearDrawing />
        </Figure>
      </div>

      <section id="must-codes-a" className="scroll-mt-24 rounded-2xl border border-white/10 bg-white/[0.02] p-5 md:p-6"><FamilyTable f={FAM_A} n={4} /></section>
      <section id="must-codes-b" className="scroll-mt-24 rounded-2xl border border-white/10 bg-white/[0.02] p-5 md:p-6"><FamilyTable f={FAM_B} n={5} /></section>
      <section id="must-codes-c" className="scroll-mt-24 rounded-2xl border border-white/10 bg-white/[0.02] p-5 md:p-6"><FamilyTable f={FAM_C} n={6} /></section>

      <div id="must-settings" className="scroll-mt-24 space-y-4">
        <SpecTable caption="7. Settings behind most MUST faults (PV1800 VHM numbering; PV18, PH1800 and PV1900 are the same or very close)" accent="emerald" highlightCol={0}
          headers={['Program', 'Setting', 'Options (default)', 'Fault link']}
          rows={MUST_SETTINGS.map((s) => [s.program, s.name, s.options, s.faults || '—'])}
        />
      </div>

      <div id="must-examples" className="scroll-mt-24 space-y-6">
        <DeepDiveBlock heading="8. Worked examples" accent="emerald">
          <p className="text-white/75 leading-relaxed">Four checks that explain most MUST call-outs. Panel figures are a typical 550 W panel; use your own panel&apos;s datasheet.</p>
        </DeepDiveBlock>
        <FormulaBlock
          label="A. Will my string trip warning 73?"
          accent="emerald"
          expression="Voc,cold = N × Voc,STC × [1 + β × (Tmin − 25 °C)]"
          where={[['N', 'panels in series'], ['Voc,STC', 'panel open-circuit voltage, 49.6 V'], ['β', 'Voc temperature coefficient, −0.27 %/°C = −0.0027 /°C'], ['Tmin', 'coldest morning cell temperature, 10 °C']]}
          example={<>5 × 49.6 × [1 + (−0.0027)(10 − 25)] = 248.0 × 1.0405 = <strong>{v5.toFixed(1)} V</strong> — above the {VHM48.pvVocMax} V PV1800 VHM maximum: warning 73. With 4 panels: 198.4 × 1.0405 = <strong>{v4.toFixed(1)} V</strong> — safe. (PV1800 PRO allows 450 V, PV1900 EXP 500 V.)</>}
        />
        <Figure id="must-string" caption="Figure 4 — The same panels on a cold morning: five in series go over the 250 V limit of the PV1800 VHM (flashing), four stay under it.">
          <StringDrawing v5={v5} v4={v4} />
        </Figure>
        <FormulaBlock
          label="B. When does it trip on overload (07)?"
          accent="emerald"
          expression="Load % = connected load ÷ rated power × 100"
          where={[['Rated power', '5,500 W (PV1800 VHM 5.5 kW)'], ['Limits', '10 s at 110–150 %, 5 s at 150 % or more; surge 2 × rated for 5 s']]}
          example={<>6,600 W ÷ 5,500 W × 100 = <strong>120 %</strong> → on battery it trips on 07 after 10 s. With mains present, overload bypass (program 06, on by default) carries the load on mains instead.</>}
        />
        <FormulaBlock
          label="C. At what voltage does a 48 V lead-acid bank cut off (04)?"
          accent="emerald"
          expression="Volts per cell = cut-off voltage ÷ cells (24 cells in a 48 V bank)"
          where={[['Cut-off', '42.0 V below 20 % load, 40.8 V at 20–50 %, 38.4 V at 50 % or more (PV1800 VHM)']]}
          example={<>38.4 V ÷ 24 = <strong>1.60 V per cell</strong> at heavy load; 42.0 V ÷ 24 = <strong>1.75 V per cell</strong> at light load. Lowering the cut-off gives more hours but shortens lead-acid life.</>}
        />
        <Figure id="must-ladder" caption="Figure 5 — 48 V voltage ladder for the PV1800 VHM: where the charge voltages, warning 64, cut-off 04, high-voltage fault 03 and the 34 V solar-restart limit (72) sit.">
          <LadderDrawing />
        </Figure>
        <FormulaBlock
          label="D. Is the charging current right for my battery?"
          accent="emerald"
          expression="C-rate = charging current ÷ battery capacity (Ah)"
          where={[['Program 11', 'maximum charging current, default 80 A on 48 V 3–5.5 kW VHM models']]}
          example={<>80 A ÷ 100 Ah = <strong>0.8 C</strong>. If the battery datasheet allows 0.5 C, set program 11 to 0.5 × 100 = <strong>50 A</strong>.</>}
        />
      </div>

      <div id="must-problems" className="scroll-mt-24">
        <SpecTable caption="9. Common MUST problems — what you see, the code, the fix" accent="emerald" highlightCol={0}
          headers={['What you see', 'Code', 'Cause and fix']}
          rows={PROBLEMS}
        />
      </div>

      <div id="must-faq" className="scroll-mt-24 space-y-3">
        <h3 className="text-xl md:text-2xl font-semibold text-emerald-300">10. Questions</h3>
        {FAQ.map(([q, a]) => (
          <details key={q} className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <summary className="cursor-pointer font-medium text-white/90">{q}</summary>
            <p className="mt-2 text-white/70 leading-relaxed">{a}</p>
          </details>
        ))}
      </div>

      <SpecTable caption="Maximum PV string open-circuit voltage by MUST series (from the manuals)" accent="emerald" highlightCol={1}
        headers={['Series', 'Max PV Voc']}
        rows={PV_VOC_MAX.map((m) => [m.model, `${m.voc} V`])}
      />

      <Callout title="MUST fault you cannot clear?" accent="emerald">
        Send us the model from the side label, the code and a photo of the screen, and our engineers will diagnose it.
        See also our <Link href="/repair-centre/inverters" className="underline">inverter repair centre</Link>. Call or WhatsApp <strong>+254&nbsp;768&nbsp;860&nbsp;665</strong>.
      </Callout>
    </DeepDiveSection>
  );
}
