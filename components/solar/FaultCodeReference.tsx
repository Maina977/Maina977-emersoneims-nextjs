// ═══════════════════════════════════════════════════════════════════════════════
// FaultCodeReference — server-rendered teaching reference for /solar-genius-pro/fault-codes
// (owner 2026-12-16: the page must teach reading and erasing fault codes, their meaning and how to go
// about them, with troubleshooting, illustrations, animation and schematics).
// All drawings are original SVG. Animations are CSS only and stop under prefers-reduced-motion.
// Code data: lib/solar/faultCodeReference.ts (each make checked against its own manual).
// ═══════════════════════════════════════════════════════════════════════════════

import Image from 'next/image';
import Link from 'next/link';
import {
  DeepDiveSection,
  DeepDiveBlock,
  SpecTable,
  Callout,
  FormulaBlock,
} from '@/components/content/EngineeringDeepDive';
import {
  BRAND_REFERENCES,
  CLEARS_LABEL,
  FAMILY_LABEL,
  TOTAL_REFERENCE_CODES,
  type Clears,
} from '@/lib/solar/faultCodeReference';
import InverterSheet from '@/components/reference/InverterSheet';
import CombinerBoxSheet from '@/components/reference/CombinerBoxSheet';
import BatteryBankSheet from '@/components/reference/BatteryBankSheet';

const ANIM = `
@keyframes fcr-blink { 0%, 49% { opacity: 1 } 50%, 100% { opacity: .15 } }
@keyframes fcr-flow { to { stroke-dashoffset: -24 } }
@keyframes fcr-pulse { 0% { r: 9; opacity: .9 } 100% { r: 22; opacity: 0 } }
@keyframes fcr-step { 0%, 18% { opacity: 1 } 22%, 100% { opacity: .25 } }
.fcr-blink { animation: fcr-blink 1s steps(1) infinite }
.fcr-flow { stroke-dasharray: 8 4; animation: fcr-flow 1.2s linear infinite }
.fcr-pulse { animation: fcr-pulse 1.6s ease-out infinite }
.fcr-step { opacity: .25; animation: fcr-step 10s linear infinite }
@media (prefers-reduced-motion: reduce) {
  .fcr-blink, .fcr-flow, .fcr-pulse, .fcr-step { animation: none; opacity: 1 }
}
`;

function Figure({ caption, children }: { caption: string; children: React.ReactNode }) {
  return (
    <figure className="rounded-2xl border border-emerald-500/20 bg-slate-950/70 p-4 md:p-6">
      {children}
      <figcaption className="mt-3 text-sm text-white/65 leading-relaxed">{caption}</figcaption>
    </figure>
  );
}

const clearsTone: Record<Clears, string> = {
  auto: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  restart: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  fix: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
};

// 1 — Reading the front panel
function PanelDrawing() {
  return (
    <svg viewBox="0 0 640 300" role="img" aria-labelledby="fcr-panel-t" className="w-full h-auto">
      <title id="fcr-panel-t">Inverter front panel showing where a fault code appears: LCD code, fault LED, run LED and buzzer</title>
      <rect x="150" y="20" width="300" height="260" rx="18" fill="#0f172a" stroke="#64748b" strokeWidth="2" />
      <rect x="185" y="55" width="230" height="110" rx="6" fill="#052e16" stroke="#22c55e" strokeWidth="1.5" />
      <text x="200" y="82" fill="#86efac" fontSize="13" fontFamily="monospace">PV 0.0kW  BAT 48.6V</text>
      <text x="200" y="102" fill="#86efac" fontSize="13" fontFamily="monospace">GRID 251V  LOAD 1.2kW</text>
      <g className="fcr-blink">
        <rect x="238" y="112" width="124" height="42" rx="4" fill="#14532d" />
        <text x="300" y="142" fill="#fef08a" fontSize="28" fontWeight="700" fontFamily="monospace" textAnchor="middle">F24</text>
      </g>
      <text x="372" y="149" fill="#fca5a5" fontSize="18">⚠</text>
      <circle cx="215" cy="200" r="9" fill="#22c55e" />
      <text x="215" y="226" fill="#cbd5e1" fontSize="11" textAnchor="middle">RUN</text>
      <circle cx="265" cy="200" r="9" fill="#ef4444" className="fcr-blink" />
      <text x="265" y="226" fill="#cbd5e1" fontSize="11" textAnchor="middle">FAULT</text>
      <circle cx="315" cy="200" r="9" fill="#f59e0b" />
      <text x="315" y="226" fill="#cbd5e1" fontSize="11" textAnchor="middle">CHG</text>
      <circle cx="385" cy="200" r="16" fill="none" stroke="#94a3b8" strokeWidth="2" />
      <path d="M377 200 h6 l6 -6 v12 l-6 -6" fill="#94a3b8" />
      <text x="385" y="236" fill="#cbd5e1" fontSize="11" textAnchor="middle">BUZZER</text>
      {[
        { n: 1, x: 300, y: 112, lx: 520, ly: 70, t: 'Code on the LCD' },
        { n: 2, x: 372, y: 140, lx: 520, ly: 130, t: 'Fault / warning icon' },
        { n: 3, x: 265, y: 200, lx: 40, ly: 150, t: 'Red LED: steady = fault' },
        { n: 4, x: 265, y: 200, lx: 40, ly: 210, t: 'flashing = warning' },
        { n: 5, x: 385, y: 200, lx: 520, ly: 200, t: 'Beep pattern' },
      ].map((c) => (
        <g key={c.n}>
          <line x1={c.x} y1={c.y} x2={c.lx < 300 ? c.lx + 100 : c.lx - 8} y2={c.ly} stroke="#38bdf8" strokeWidth="1" strokeDasharray="3 3" />
          <circle cx={c.lx < 300 ? c.lx + 108 : c.lx} cy={c.ly} r="10" fill="#0369a1" />
          <text x={c.lx < 300 ? c.lx + 108 : c.lx} y={c.ly + 4} fill="#fff" fontSize="11" textAnchor="middle">{c.n}</text>
          <text x={c.lx < 300 ? c.lx - 30 : c.lx + 16} y={c.ly + 4} fill="#e2e8f0" fontSize="12">{c.t}</text>
        </g>
      ))}
    </svg>
  );
}

// 2 — System schematic with fault points and animated power flow
function SystemSchematic() {
  const pts = [
    { n: 1, x: 128, y: 36 },
    { n: 2, x: 236, y: 80 },
    { n: 3, x: 388, y: 220 },
    { n: 4, x: 396, y: 60 },
    { n: 5, x: 501, y: 80 },
    { n: 6, x: 590, y: 36 },
  ];
  return (
    <svg viewBox="0 0 660 340" role="img" aria-labelledby="fcr-sys-t" className="w-full h-auto">
      <title id="fcr-sys-t">Hybrid solar system schematic: PV array, DC isolator, inverter, battery with BMS cable, AC breaker, grid and loads, with six numbered fault points</title>
      {/* PV array */}
      {[0, 1, 2].map((i) => (
        <rect key={i} x={30 + i * 0} y={40 + i * 32} width="90" height="26" rx="3" fill="#1e3a8a" stroke="#60a5fa" />
      ))}
      <text x="75" y="155" fill="#cbd5e1" fontSize="12" textAnchor="middle">PV string</text>
      {/* DC isolator */}
      <rect x="180" y="85" width="50" height="40" rx="4" fill="#1f2937" stroke="#f59e0b" />
      <text x="205" y="110" fill="#fbbf24" fontSize="11" textAnchor="middle">DC ISO</text>
      {/* Inverter */}
      <rect x="280" y="65" width="110" height="100" rx="10" fill="#0f172a" stroke="#22c55e" strokeWidth="2" />
      <text x="335" y="110" fill="#86efac" fontSize="14" textAnchor="middle" fontWeight="700">INVERTER</text>
      <text x="335" y="128" fill="#94a3b8" fontSize="10" textAnchor="middle">MPPT · bus · bridge</text>
      {/* Battery */}
      <rect x="276" y="225" width="118" height="50" rx="6" fill="#1f2937" stroke="#a78bfa" />
      <text x="335" y="255" fill="#c4b5fd" fontSize="12" textAnchor="middle">BATTERY + BMS</text>
      {/* AC breaker */}
      <rect x="445" y="85" width="50" height="40" rx="4" fill="#1f2937" stroke="#f59e0b" />
      <text x="470" y="110" fill="#fbbf24" fontSize="11" textAnchor="middle">AC MCB</text>
      {/* Grid + loads */}
      <path d="M560 30 l-14 30 h28 z" fill="none" stroke="#e2e8f0" strokeWidth="2" />
      <text x="560" y="22" fill="#e2e8f0" fontSize="11" textAnchor="middle">GRID</text>
      <rect x="540" y="160" width="70" height="40" rx="6" fill="#1f2937" stroke="#94a3b8" />
      <text x="575" y="185" fill="#e2e8f0" fontSize="11" textAnchor="middle">LOADS</text>
      {/* Earth */}
      <path d="M335 165 v28 M322 193 h26 M326 199 h18 M330 205 h10" stroke="#4ade80" strokeWidth="2" fill="none" />
      <text x="356" y="200" fill="#4ade80" fontSize="10">PE</text>
      {/* Flows */}
      <path d="M120 105 H180" stroke="#60a5fa" strokeWidth="3" className="fcr-flow" fill="none" />
      <path d="M230 105 H280" stroke="#60a5fa" strokeWidth="3" className="fcr-flow" fill="none" />
      <path d="M390 105 H445" stroke="#fbbf24" strokeWidth="3" className="fcr-flow" fill="none" />
      <path d="M495 105 H560 V60" stroke="#fbbf24" strokeWidth="3" className="fcr-flow" fill="none" />
      <path d="M520 105 V160 H540" stroke="#fbbf24" strokeWidth="3" className="fcr-flow" fill="none" />
      <path d="M320 165 V225" stroke="#a78bfa" strokeWidth="3" className="fcr-flow" fill="none" />
      <path d="M352 225 V180" stroke="#f472b6" strokeWidth="1.5" strokeDasharray="2 3" fill="none" />
      <text x="358" y="215" fill="#f9a8d4" fontSize="9">BMS (CAN/RS485)</text>
      {/* Fault points (top-right corner of each part) */}
      {pts.map((p) => (
        <g key={p.n}>
          <circle cx={p.x} cy={p.y} r="9" fill="#ef4444" className="fcr-pulse" />
          <circle cx={p.x} cy={p.y} r="9" fill="#b91c1c" />
          <text x={p.x} y={p.y + 4} fill="#fff" fontSize="11" textAnchor="middle" fontWeight="700">{p.n}</text>
        </g>
      ))}
      <g fontSize="11" fill="#e2e8f0">
        <text x="20" y="298">1  PV string: over-voltage, reverse polarity, arc</text>
        <text x="20" y="314">2  DC isolator and connectors: arc, insulation</text>
        <text x="20" y="330">3  Battery and BMS: voltage, communication</text>
        <text x="350" y="298">4  Inverter: internal faults, temperature</text>
        <text x="350" y="314">5  AC breaker and cable: voltage rise, open circuit</text>
        <text x="350" y="330">6  Grid: voltage, frequency, outage</text>
      </g>
    </svg>
  );
}

// 3 — Safe restart sequence (animated step highlight)
function RestartSequence() {
  const steps = [
    'Write down the code, time and what was happening',
    'Switch the inverter OFF (button / app / LCD)',
    'Open the AC breaker',
    'Open the battery breaker',
    'Open the PV (DC) isolator',
    'Wait at least 5 minutes (capacitors discharge)',
    'Close battery → PV → AC (or the order your manual gives)',
    'Switch ON and watch: does the code return?',
  ];
  return (
    <svg viewBox="0 0 640 380" role="img" aria-labelledby="fcr-rs-t" className="w-full h-auto">
      <title id="fcr-rs-t">Eight-step safe restart sequence used to clear a latched inverter fault</title>
      {steps.map((s, i) => (
        <g key={i} className="fcr-step" style={{ animationDelay: `${i * 1.25}s` }}>
          <rect x="40" y={14 + i * 45} width="560" height="36" rx="8" fill={i === 5 ? '#78350f' : '#0f172a'} stroke={i === 5 ? '#f59e0b' : '#22c55e'} />
          <circle cx="66" cy={32 + i * 45} r="12" fill="#16a34a" />
          <text x="66" y={36 + i * 45} fill="#fff" fontSize="12" textAnchor="middle" fontWeight="700">{i + 1}</text>
          <text x="90" y={37 + i * 45} fill="#e2e8f0" fontSize="14">{s}</text>
        </g>
      ))}
    </svg>
  );
}

// 4 — Clear, restart or fix flow
function ClearFlow() {
  const box = (x: number, y: number, w: number, t: string[], c: string) => (
    <g>
      <rect x={x} y={y} width={w} height={22 + t.length * 16} rx="8" fill="#0f172a" stroke={c} strokeWidth="1.5" />
      {t.map((line, i) => <text key={i} x={x + w / 2} y={y + 20 + i * 16} fill="#e2e8f0" fontSize="12" textAnchor="middle">{line}</text>)}
    </g>
  );
  return (
    <svg viewBox="0 0 660 330" role="img" aria-labelledby="fcr-cf-t" className="w-full h-auto">
      <title id="fcr-cf-t">Decision flow: does the code clear itself, clear on restart, or need the cause fixed first</title>
      <defs><marker id="fcr-ar" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8 z" fill="#94a3b8" /></marker></defs>
      {box(230, 10, 200, ['Fault code on screen'], '#38bdf8')}
      {box(200, 70, 260, ['Grid, temperature or low-sun code?'], '#38bdf8')}
      {box(20, 150, 190, ['YES: wait — it clears', 'when the condition goes'], '#22c55e')}
      {box(235, 150, 190, ['NO: do the safe restart', '(8 steps)'], '#f59e0b')}
      {box(450, 150, 190, ['Insulation, polarity,', 'over-voltage, arc:', 'fix before restart'], '#ef4444')}
      {box(235, 240, 190, ['Code returns?', 'Diagnose the family'], '#ef4444')}
      {box(20, 240, 190, ['Repeats daily?', 'Measure grid / airflow'], '#22c55e')}
      <path d="M330 42 V70" stroke="#94a3b8" markerEnd="url(#fcr-ar)" />
      <path d="M260 108 L130 150" stroke="#94a3b8" markerEnd="url(#fcr-ar)" />
      <path d="M330 108 V150" stroke="#94a3b8" markerEnd="url(#fcr-ar)" />
      <path d="M400 108 L540 150" stroke="#94a3b8" markerEnd="url(#fcr-ar)" />
      <path d="M330 204 V240" stroke="#94a3b8" markerEnd="url(#fcr-ar)" />
      <path d="M115 188 V240" stroke="#94a3b8" markerEnd="url(#fcr-ar)" />
    </svg>
  );
}

// 5 — Insulation resistance test
function InsulationTest() {
  return (
    <svg viewBox="0 0 640 240" role="img" aria-labelledby="fcr-it-t" className="w-full h-auto">
      <title id="fcr-it-t">Insulation resistance test on an isolated PV string: tester between PV positive and earth, then PV negative and earth</title>
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={40 + i * 95} y="30" width="85" height="45" rx="4" fill="#1e3a8a" stroke="#60a5fa" />
      ))}
      <path d="M40 52 H30 V150 H180" stroke="#ef4444" strokeWidth="3" fill="none" />
      <path d="M420 52 H440 V170 H180" stroke="#0ea5e9" strokeWidth="3" fill="none" />
      <text x="190" y="146" fill="#fca5a5" fontSize="12">PV+ (isolator OPEN)</text>
      <text x="190" y="186" fill="#7dd3fc" fontSize="12">PV−</text>
      <path d="M40 90 H430" stroke="#4ade80" strokeWidth="2" strokeDasharray="6 4" fill="none" />
      <text x="330" y="106" fill="#4ade80" fontSize="11">Module frames / PE</text>
      <rect x="470" y="140" width="130" height="90" rx="10" fill="#111827" stroke="#facc15" strokeWidth="2" />
      <text x="535" y="168" fill="#facc15" fontSize="13" textAnchor="middle" fontWeight="700">INSULATION</text>
      <text x="535" y="185" fill="#facc15" fontSize="13" textAnchor="middle" fontWeight="700">TESTER</text>
      <text x="535" y="212" fill="#fef08a" fontSize="16" textAnchor="middle" fontFamily="monospace" className="fcr-blink">… MΩ</text>
      <path d="M180 150 C 300 150, 400 200, 470 180" stroke="#facc15" strokeWidth="1.5" fill="none" strokeDasharray="4 3" />
      <path d="M430 90 C 480 95, 520 115, 530 140" stroke="#facc15" strokeWidth="1.5" fill="none" strokeDasharray="4 3" />
    </svg>
  );
}

export default function FaultCodeReference() {
  const brandCount = BRAND_REFERENCES.length;
  return (
    <DeepDiveSection
      id="solar-fault-codes-content"
      eyebrow="Reference · read · clear · fix"
      title="Solar Inverter Fault Codes: How to Read, Clear and Fix Them"
      accent="emerald"
      intro={`A fault code is the inverter telling you which part of the system it does not trust. This guide shows where to read the code, what it means, whether it clears itself, clears on restart or needs a fix first, and how a technician tracks it down. It includes ${TOTAL_REFERENCE_CODES} codes from ${brandCount} makes common in Kenya, each checked against the maker's own manual.`}
      sources={[
        'Manufacturer manuals named under each table (Deye, Growatt, Victron Energy, Huawei, Sungrow, Solis, SMA, GoodWe, Fronius).',
        'IEC 62109-1/-2 — safety of power converters for PV systems (earth-fault alarm, insulation monitoring).',
        'IEC 62446-1 — PV system testing and documentation (string open-circuit voltage, insulation resistance tests).',
      ]}
    >
      <style dangerouslySetInnerHTML={{ __html: ANIM }} />

      <figure className="relative w-full overflow-hidden rounded-2xl border border-emerald-500/20" style={{ aspectRatio: '16 / 6' }}>
        <Image src="/images/solar power farms.png" alt="Solar PV array and inverters — fault-code diagnosis in the field" fill className="object-cover" sizes="(max-width:768px) 100vw, 960px" />
        <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-4 text-sm text-white/90">Solar PV array and inverters — fault-code diagnosis in the field</figcaption>
      </figure>

      <nav aria-label="On this page" className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm">
        <p className="font-semibold text-white/80 mb-2">On this page</p>
        <ol className="grid sm:grid-cols-2 gap-x-6 gap-y-1 list-decimal pl-5 text-emerald-300">
          <li><a href="#fc-read" className="hover:underline">Reading a fault code</a></li>
          <li><a href="#fc-clear" className="hover:underline">Clearing (erasing) a fault code</a></li>
          <li><a href="#fc-system" className="hover:underline">Where faults come from: system schematic</a></li>
          <li><a href="#fc-families" className="hover:underline">Troubleshooting by fault family</a></li>
          <li><a href="#fc-brands" className="hover:underline">Fault code tables by make</a></li>
          <li><a href="#fc-symptoms" className="hover:underline">Symptom guide</a></li>
          <li><a href="#fc-faq" className="hover:underline">Questions</a></li>
          <li><Link href="/solar-genius-pro/fault-codes/must-inverter" className="hover:underline">MUST inverters: every code, fixes and simulator</Link></li>
          <li><Link href="/solar-genius-pro/fault-codes/shaoan-pump-inverter" className="hover:underline">SHAOAN solar pump inverters: every code, erasing them, IGBT replacement</Link></li>
        </ol>
      </nav>

      <Callout title="Safety first" accent="emerald">
        A PV string is live whenever there is daylight — opening the DC isolator does not make the panel side safe, and a
        battery is always live. Reading codes and restarting from the switches is for owners; opening covers, testing
        terminals and insulation testing are for a qualified, licensed technician.
      </Callout>

      <div id="fc-read" className="scroll-mt-24 space-y-6">
        <DeepDiveBlock heading="1. Reading a fault code" accent="emerald">
          <p className="text-white/75 leading-relaxed">
            Every inverter reports a problem in three ways at once: a <strong>code</strong> on the LCD (or in the app for
            inverters with LEDs only), a <strong>light</strong>, and often a <strong>sound</strong>. Learn which one you are looking at before you do anything.
          </p>
        </DeepDiveBlock>
        <Figure caption="Figure 1 — Where the code appears. 1: the code itself (here F24, insulation fault on a Deye). 2: fault/warning icon. 3–4: red LED — steady usually means a fault (the inverter has stopped), flashing usually means a warning (it is still running). 5: the beep pattern, which on many off-grid inverters tells warning from fault.">
          <PanelDrawing />
        </Figure>
        <SpecTable caption="Fault, warning or limit — what the inverter is telling you" accent="emerald" highlightCol={0}
          headers={['Type', 'What you see', 'Inverter state', 'What to do']}
          rows={[
            ['Fault', 'Red LED steady, code on LCD/app, continuous beep (many off-grid units)', 'Stopped / disconnected', 'Note the code, then follow its table entry'],
            ['Warning', 'Red LED flashing, code shown, intermittent beep', 'Still running, protecting itself', 'Remove the cause (load, battery, heat) before it becomes a fault'],
            ['Limit / derating', '"LmtBy…", "derating", "power limited" messages', 'Running at reduced power', 'Normal protection; act only if it happens daily'],
            ['Information', 'Yellow / informational event', 'Normal', 'Nothing, unless it repeats'],
          ]}
        />
        <DeepDiveBlock heading="Five things to record before touching anything" accent="emerald">
          <ol className="list-decimal pl-6 space-y-2 text-white/75">
            <li><strong>The exact code and any sub-code</strong> (Huawei&apos;s cause ID, Solis &quot;1020 DATA:0001&quot;, SMA event number). The same code can have several causes.</li>
            <li><strong>Time and conditions</strong>: sunny noon, cold dawn, rain, a motor starting, the generator running — these point to the family.</li>
            <li><strong>The history log</strong> (Device Info / Event Log / app alarm history): a code that appears every afternoon is a different problem from one that appeared once.</li>
            <li><strong>Readings on the screen</strong>: PV voltage, battery voltage and SOC, grid voltage and frequency at the moment of the fault.</li>
            <li><strong>A photo</strong> of the screen and the nameplate (model and serial) — your technician needs both.</li>
          </ol>
        </DeepDiveBlock>
      </div>

      <div id="fc-clear" className="scroll-mt-24 space-y-6">
        <DeepDiveBlock heading="2. Clearing (erasing) a fault code" accent="emerald">
          <p className="text-white/75 leading-relaxed">
            There is no &quot;delete&quot; button that fixes a fault. A code goes away in one of three ways, and each table
            below marks which applies:
          </p>
          <ul className="mt-3 space-y-2 text-white/75">
            <li><span className={`inline-block rounded border px-2 py-0.5 text-xs mr-2 ${clearsTone.auto}`}>{CLEARS_LABEL.auto}</span>Grid, temperature and low-sun codes. The inverter reconnects on its own once conditions are back in range (often after a short countdown).</li>
            <li><span className={`inline-block rounded border px-2 py-0.5 text-xs mr-2 ${clearsTone.restart}`}>{CLEARS_LABEL.restart}</span>Latched internal or overload faults. A full power-down and restart clears them; if the same code comes back, the unit needs service.</li>
            <li><span className={`inline-block rounded border px-2 py-0.5 text-xs mr-2 ${clearsTone.fix}`}>{CLEARS_LABEL.fix}</span>Insulation, earth, polarity, over-voltage, arc and BMS faults. Restarting without fixing the cause brings the code straight back — and repeated restarts on an arc or earth fault risk fire or shock.</li>
          </ul>
        </DeepDiveBlock>
        <Figure caption="Figure 2 — Decide before you reset: wait, restart, or fix first.">
          <ClearFlow />
        </Figure>
        <Figure caption="Figure 3 — The safe restart sequence that clears a latched fault. The 5-minute wait lets the internal capacitors discharge (most manuals require it). Some makes give a specific order — Growatt SPF: after the screen goes dark, start on the battery only; Huawei with battery: battery, then AC, then DC.">
          <RestartSequence />
        </Figure>
        <DeepDiveBlock heading="Acknowledging and the event history" accent="emerald">
          <p className="text-white/75 leading-relaxed">
            Some codes must be <strong>acknowledged</strong> after the fix: Fronius GEN24 code 1173 (repeated arcs) is confirmed by
            holding the sensor for 3 seconds or confirming it in the Event Log; Deye F63 (arc) is cleared from the inverter after the
            DC connections are checked. The <strong>history log</strong> keeps past codes after they clear — leave it alone. It is the
            record a technician and a warranty claim rely on, and a pattern in it (same code every afternoon, every rainy morning) is
            often the fastest route to the cause.
          </p>
        </DeepDiveBlock>
      </div>

      <div id="fc-system" className="scroll-mt-24 space-y-6">
        <DeepDiveBlock heading="3. Where faults come from" accent="emerald">
          <p className="text-white/75 leading-relaxed">
            The inverter sits in the middle of the system and reports problems from both sides of it. Most codes are about the
            PV array, the battery or the grid — not the inverter. Find the point on the schematic first.
          </p>
        </DeepDiveBlock>
        <Figure caption="Figure 4 — Hybrid system schematic. Moving dashes show normal power flow (PV → inverter → loads and grid; battery charge/discharge). The red points are where each fault family starts.">
          <SystemSchematic />
        </Figure>
        {/* Equipment drawing sheets (owner 2026-12-16): where PV-side and battery-side codes start. */}
        <InverterSheet />
        <CombinerBoxSheet />
        <BatteryBankSheet />
      </div>

      <div id="fc-families" className="scroll-mt-24 space-y-6">
        <SpecTable caption="Fault families — what each points to and the first check" accent="emerald" highlightCol={0}
          headers={['Family', 'Typical codes', 'Usual cause', 'First check']}
          rows={[
            [FAMILY_LABEL.grid, 'Deye F35/F42/F47/F48 · Huawei 2032–2038 · Sungrow 2–17 · GoodWe VAC/FAC', 'Grid out of range; weak feeder; generator frequency', 'Measure voltage and frequency at the inverter terminals'],
            [FAMILY_LABEL.pv, 'Huawei 2001/2011 · Growatt 61 · Victron Err 33 · SMA 3401', 'Too many modules in series, reversed string, arcing joint', 'Open-circuit voltage at the coldest hour; polarity'],
            [FAMILY_LABEL.insulation, 'Deye F24/F23 · Huawei 2062/2051 · Solis PV ISO-PRO · SMA 3501', 'Water in a connector, damaged cable, damp morning', 'Insulation test of each string to earth'],
            [FAMILY_LABEL.battery, 'Deye F56/F58 · Growatt 03/04/56, W20 · Solis CAN Fail', 'Low/high voltage, BMS cable or protocol', 'Battery voltage at the inverter; BMS cable, port and protocol'],
            [FAMILY_LABEL.load, 'Growatt 05/07 · Deye F34 · Huawei 2077 · GoodWe Back-Up Over Load', 'Overload, motor starting current, short circuit', 'Disconnect loads; restart; add back one by one'],
            [FAMILY_LABEL.temperature, 'Growatt 01/02 · Huawei 2063 · Deye F64 · Victron Err 17', 'Blocked airflow, direct sun, failed fan', 'Clearances, fan, room temperature'],
            [FAMILY_LABEL.internal, 'Growatt 09/53/57 · Huawei 2064 · Solis OV-BUS', 'Hardware fault', 'Restart once; if it returns, service'],
            [FAMILY_LABEL.parallel, 'Deye F29/F41 · Growatt 80/81 · Victron VE.Bus 1/3/17', 'Parallel cable, settings, one unit off', 'Cables, addresses, every unit on'],
          ]}
        />
        <DeepDiveBlock heading="Grid faults — the most common code in Kenya" accent="emerald">
          <p className="text-white/75 leading-relaxed">
            Grid over-voltage trips at midday are typical on long rural and peri-urban feeders: when the inverter exports, the
            voltage at its terminals rises above the grid&apos;s by the drop along the service cable. Measure at the inverter
            terminals at the time of the trip, not at the meter in the morning. A thin or long AC cable adds to the rise. Protection
            limits are set by the grid-connection standard and may only be changed with the utility&apos;s agreement. Under-frequency
            codes while on a generator usually mean the generator&apos;s speed drops under load — check its governor.
          </p>
        </DeepDiveBlock>
        <DeepDiveBlock heading="PV over-voltage — check the coldest morning, not noon" accent="emerald">
          <p className="text-white/75 leading-relaxed">
            Module voltage rises as the cells get colder, so a string that is fine at noon can exceed the inverter&apos;s maximum on a
            clear, cold highland morning. Check the design against the lowest expected cell temperature.
          </p>
        </DeepDiveBlock>
        <FormulaBlock
          label="Maximum string open-circuit voltage"
          accent="emerald"
          expression="Voc,max = N × Voc,STC × [1 + β × (Tmin − 25 °C)]"
          where={[
            ['N', 'modules in series'],
            ['Voc,STC', 'module open-circuit voltage at 25 °C (datasheet)'],
            ['β', 'temperature coefficient of Voc, per °C (negative, e.g. −0.27 %/°C = −0.0027)'],
            ['Tmin', 'lowest expected cell temperature, °C (at dawn cells are close to air temperature)'],
          ]}
          example="10 modules, Voc,STC 49.5 V, β −0.27 %/°C, Tmin 5 °C: factor = 1 + (−0.0027)(5 − 25) = 1.054; Voc,max = 10 × 49.5 × 1.054 = 521.7 V. That string suits an inverter with a 550 V maximum, not one with 500 V."
        />
        <DeepDiveBlock heading="Insulation and earth-leakage faults" accent="emerald">
          <p className="text-white/75 leading-relaxed">
            The inverter measures the resistance between the PV conductors and earth before it connects (Fronius GEN24, for
            example, trips below 100 kΩ as delivered). A code that appears on wet mornings and clears by mid-day is moisture in a
            connector, junction box or cable damaged by rodents or UV. Do not keep resetting it — the leak gets worse.
          </p>
        </DeepDiveBlock>
        <Figure caption="Figure 5 — Finding the faulty string. With each string disconnected at the isolator, a technician measures PV+ to earth and PV− to earth with an insulation tester at the test voltage IEC 62446-1 gives for the system voltage. The string with the low reading holds the fault; Huawei's app also estimates its position as a percentage along the string.">
          <InsulationTest />
        </Figure>
        <DeepDiveBlock heading="Battery and BMS faults" accent="emerald">
          <p className="text-white/75 leading-relaxed">
            Lithium batteries talk to the inverter over CAN or RS485. Most &quot;BMS communication&quot; codes (Deye F58, Growatt W20,
            Solis CAN Fail, Victron Err 67) are a cable in the wrong port, a cable with the wrong pin-out for that battery, or the
            battery protocol not selected on the inverter. Check those three before suspecting the battery. Low-voltage codes on lead-acid
            banks usually mean an aged bank or loose lugs: measure the voltage at the inverter terminals while it is loaded.
          </p>
        </DeepDiveBlock>
      </div>

      <div id="fc-brands" className="scroll-mt-24 space-y-8">
        <DeepDiveBlock heading="5. Fault code tables by make" accent="emerald">
          <p className="text-white/75 leading-relaxed">
            Codes are not universal: F48 on one make is not F48 on another, and even one make changes codes between models and
            firmware. Each table names the manual it was checked against. If your model is different, use the table as a guide to the
            family and confirm in your own manual.
          </p>
        </DeepDiveBlock>
        <div id="fc-must" className="scroll-mt-24 rounded-2xl border border-amber-500/30 bg-amber-500/[0.06] p-5 md:p-6">
          <h3 className="text-xl md:text-2xl font-semibold text-amber-200">MUST inverter fault codes</h3>
          <p className="mt-2 text-white/75 leading-relaxed">
            MUST has its own full guide: every fault and warning code for the PV18, PV1800, PH1800, PV1900, EP2000, PV3300 and
            EP3000 series, what each one points at, how to clear it, the settings behind most problems, worked examples,
            drawings and a simulator that shows which code a given battery, load, solar or mains condition gives.
          </p>
          <p className="mt-3"><Link href="/solar-genius-pro/fault-codes/must-inverter" className="inline-block rounded-lg bg-amber-400 px-4 py-2 font-semibold text-slate-950 hover:bg-amber-300">Open the MUST inverter guide</Link></p>
        </div>
        <div id="fc-shaoan" className="scroll-mt-24 rounded-2xl border border-amber-500/30 bg-amber-500/[0.06] p-5 md:p-6">
          <h3 className="text-xl md:text-2xl font-semibold text-amber-200">SHAOAN solar pump inverter fault codes</h3>
          <p className="mt-2 text-white/75 leading-relaxed">
            SHAOAN solar pump inverters (borehole and irrigation pumps) have their own guide: every pump alarm (A.SLP, A.LLd, A.FuL and the
            others) and fault code Err01 to Err42 from the maker&apos;s manual, how to erase each one on the keypad, the settings behind
            them, how a workshop replaces the IGBT module, worked examples, drawings and a keypad simulator.
          </p>
          <p className="mt-3"><Link href="/solar-genius-pro/fault-codes/shaoan-pump-inverter" className="inline-block rounded-lg bg-amber-400 px-4 py-2 font-semibold text-slate-950 hover:bg-amber-300">Open the SHAOAN pump inverter guide</Link></p>
        </div>
        {BRAND_REFERENCES.map((b) => (
          <section key={b.id} id={`fc-${b.id}`} className="scroll-mt-24 rounded-2xl border border-white/10 bg-white/[0.02] p-5 md:p-6">
            <h3 className="text-xl md:text-2xl font-semibold text-emerald-300">{b.brand} fault codes</h3>
            <p className="text-sm text-white/60 mt-1">{b.models}</p>
            <div className="grid md:grid-cols-2 gap-6 mt-4">
              <div>
                <h4 className="text-sm font-semibold uppercase tracking-wider text-white/70 mb-2">How to read</h4>
                <ul className="list-disc pl-5 space-y-1 text-sm text-white/75">{b.howToRead.map((t, i) => <li key={i}>{t}</li>)}</ul>
              </div>
              <div>
                <h4 className="text-sm font-semibold uppercase tracking-wider text-white/70 mb-2">How to clear</h4>
                <ul className="list-disc pl-5 space-y-1 text-sm text-white/75">{b.howToClear.map((t, i) => <li key={i}>{t}</li>)}</ul>
              </div>
            </div>
            <div className="mt-5 overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <caption className="sr-only">{b.brand} fault codes, meaning, what to do and how the code clears</caption>
                <thead>
                  <tr className="text-left text-white/60 border-b border-white/10">
                    <th scope="col" className="py-2 pr-3">Code</th>
                    <th scope="col" className="py-2 pr-3">Name</th>
                    <th scope="col" className="py-2 pr-3">Meaning</th>
                    <th scope="col" className="py-2 pr-3">What to do</th>
                    <th scope="col" className="py-2">Clears</th>
                  </tr>
                </thead>
                <tbody>
                  {b.codes.map((c) => (
                    <tr key={c.code} className="border-b border-white/5 align-top">
                      <th scope="row" className="py-2 pr-3 font-mono text-amber-200 whitespace-nowrap font-normal">{c.code}</th>
                      <td className="py-2 pr-3 text-white/85">{c.name}</td>
                      <td className="py-2 pr-3 text-white/70">{c.meaning}</td>
                      <td className="py-2 pr-3 text-white/70">{c.action}</td>
                      <td className="py-2"><span className={`inline-block rounded border px-2 py-0.5 text-xs whitespace-nowrap ${clearsTone[c.clears]}`}>{CLEARS_LABEL[c.clears]}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs text-white/45">Checked against: {b.manual}.</p>
          </section>
        ))}
      </div>

      <div id="fc-symptoms" className="scroll-mt-24">
        <SpecTable caption="Symptom guide — when you see this, look here" accent="emerald" highlightCol={0}
          headers={['Symptom', 'Likely family', 'First check']}
          rows={[
            ['Trips every sunny afternoon, fine in the morning', 'Grid over-voltage', 'Voltage at inverter terminals during export; AC cable size'],
            ['Will not start on cold clear mornings, fine later', 'PV over-voltage', 'String Voc at dawn against the inverter maximum'],
            ['Fault after rain or at dawn, clears by noon', 'Insulation / leakage', 'Connectors, junction boxes, cable damage'],
            ['Trips when a pump, fridge or welder starts', 'Overload / surge', 'Starting current of the load; inverter surge rating'],
            ['Battery shows 0% or "BMS" code after a change', 'Battery comms', 'Cable port, pin-out, protocol setting'],
            ['Shuts down mid-afternoon in a hot room', 'Temperature', 'Airflow, fan, direct sun on the case'],
            ['Code returns immediately after every restart', 'Hardware or uncorrected cause', 'Do not keep resetting — call a technician'],
          ]}
        />
      </div>

      <div id="fc-faq" className="scroll-mt-24 space-y-3">
        <h3 className="text-xl md:text-2xl font-semibold text-emerald-300">Questions</h3>
        {[
          ['How do I clear a fault code on my solar inverter?', 'First check whether it clears itself (grid, temperature and low-sun codes do). For a latched fault, switch the inverter off, open the AC breaker, the battery breaker and the PV isolator, wait 5 minutes, then switch back on in the order your manual gives. If the same code returns, the cause is still there — insulation, polarity, over-voltage, arc and BMS faults must be fixed, not reset.'],
          ['Can I delete the fault history?', 'Leave it. The history log is what a technician and a warranty claim rely on; a pattern in it often shows the cause faster than any test.'],
          ['Why does my inverter show a grid fault when the power is on?', 'The grid is present but outside the inverter\'s limits — usually voltage too high at the inverter terminals while exporting, or frequency off while on a generator. Measure at the inverter at the time of the fault.'],
          ['Is a fault code always an inverter problem?', 'No. Most codes describe the PV array, the battery or the grid. The inverter is reporting what it measures on each side.'],
          ['What does an insulation (ISO / Riso) fault mean?', 'Current is finding a path from the PV conductors to earth — usually water in a connector or damaged cable insulation. It is a safety fault; have the strings insulation-tested.'],
          ['Do codes mean the same on every make?', 'No. The same number means different things on different makes and sometimes on different models of one make. Always read the code with the make, model and firmware.'],
        ].map(([q, a]) => (
          <details key={q} className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <summary className="cursor-pointer font-medium text-white/90">{q}</summary>
            <p className="mt-2 text-white/70 leading-relaxed">{a}</p>
          </details>
        ))}
      </div>

      <Callout title="Stuck on a fault code?" accent="emerald">
        Use the search tool above, or send us the inverter make, model, the exact code and a photo of the screen, and our
        engineers will diagnose it. Call or WhatsApp <strong>+254&nbsp;768&nbsp;860&nbsp;665</strong>.
      </Callout>
    </DeepDiveSection>
  );
}
