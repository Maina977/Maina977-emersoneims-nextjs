'use client';
// Client component (2026-12-14): still rendered into the page HTML on the server, but its content is no longer sent a second time in the page's React data, which took the plant page past 1 MB.
/**
 * Plant Oracle — teaching illustrations (2026-12-11), server-rendered SVG.
 * Simplified drawings, not to scale; flow lines animate (moving dashes, 2026-12-13) and the vane rotor turns; each caption says what the drawing teaches and which test
 * on this page uses it. Numbers in the intensification drawing are worked from the formulas in
 * lib/plant-oracle/hydraulics.ts (100 mm bore, 70 mm rod: ratio 10 000 / 5 100 = 1.96).
 */
const S = { stroke: '#94a3b8', strokeWidth: 2, fill: 'none' } as const;
const T = { fill: '#cbd5e1', fontSize: 11 } as const;

function Fig({ id, title, desc, caption, children, vb = '0 0 360 200' }: { id: string; title: string; desc: string; caption: React.ReactNode; children: React.ReactNode; vb?: string }) {
  return (
    <figure className="rounded-lg border border-slate-700 bg-slate-950 p-3">
      <svg viewBox={vb} className="w-full" role="img" aria-labelledby={`${id}-t ${id}-d`}>
        <title id={`${id}-t`}>{title}</title>
        <desc id={`${id}-d`}>{desc}</desc>
        {children}
      </svg>
      <figcaption className="mt-2 text-xs text-slate-300"><strong className="text-slate-100">{title}.</strong> {caption}</figcaption>
    </figure>
  );
}

export default function HydraulicIllustrations() {
  return (
    <section aria-labelledby="illus-heading" className="text-slate-100">
      <h2 id="illus-heading" className="text-2xl md:text-3xl font-bold mb-2">Illustrated: how plant hydraulics and engines fail</h2>
      <p className="mb-4 text-sm text-slate-300">The drawings behind the tests in the console. They are simplified and not to scale. The moving dashes show which way the oil, air and fuel flow.</p>
      {/* Flow animation (2026-12-13): dashes move in the direction of flow; still for visitors who ask for reduced motion. */}
      <style>{`.po-flow{stroke-dasharray:7 5;animation:po-flow 1s linear infinite}.po-slow{animation-duration:2.5s}@keyframes po-flow{to{stroke-dashoffset:-24}}@media (prefers-reduced-motion:reduce){.po-flow{animation:none}}`}</style>
      <div className="grid gap-4 md:grid-cols-2">
        <Fig id="il-oc" title="Open-centre and closed-centre (load-sensing) circuits"
          desc="Left: a fixed pump whose flow passes through the open centre of the valve back to tank when no lever is moved. Right: a variable pump whose compensator holds a set margin above the highest load pressure, with the valve centre closed."
          caption={<>Open centre: a fixed pump flows all the time and the oil returns through the valve centre, so a stuck spool or a relief that never closes shows up as heat. Closed centre with load sensing (most modern excavators): the pump only makes the flow the levers ask for. Low &ldquo;margin&rdquo; pressure makes every function slow; the margin value is in the manual.</>}>
          <g {...S}>
            <circle cx="40" cy="130" r="16" /><path d="M40 114 V60 H90" className="po-flow" /><rect x="90" y="45" width="60" height="30" /><path d="M110 75 V160 H40 V146" className="po-flow" />
            <path d="M150 60 H170 V40" className="po-flow" /><text x="20" y="185" {...T} stroke="none">Fixed pump</text><text x="80" y="38" {...T} stroke="none">Open-centre valve</text>
            <circle cx="230" cy="130" r="16" /><path d="M222 138 L238 122" /><path d="M230 114 V60 H270" className="po-flow" /><rect x="270" y="45" width="60" height="30" /><path d="M300 75 V95 H250 V118" className="po-flow po-slow" />
            <text x="200" y="185" {...T} stroke="none">Variable pump</text><text x="252" y="38" {...T} stroke="none">Closed centre</text><text x="252" y="108" {...T} fontSize={9} stroke="none">load-sense line</text>
          </g>
        </Fig>

        <Fig id="il-pumps" title="Gear, vane and axial-piston pumps"
          desc="Three pump types side by side: two meshing gears; a rotor with sliding vanes inside an offset ring; a cylinder block with pistons riding on an angled swashplate."
          caption={<>Gear pumps (fixed flow) wear at the gear tips and side plates; vane pumps at the vanes and cam ring; piston pumps at the pistons, port plate and swashplate. A worn piston pump shows as high <strong>case drain</strong> flow (test 4) and low <strong>volumetric efficiency</strong> (test 2) before it loses pressure.</>}>
          <g {...S}>
            <circle cx="50" cy="85" r="28" /><circle cx="50" cy="135" r="28" /><text x="20" y="185" {...T} stroke="none">Gear</text>
            <circle cx="170" cy="110" r="44" /><circle cx="164" cy="110" r="28" />
            <g>{[0, 60, 120, 180, 240, 300].map((a) => { const r = (a * Math.PI) / 180; return <line key={a} x1={164 + 28 * Math.cos(r)} y1={110 + 28 * Math.sin(r)} x2={164 + 38 * Math.cos(r)} y2={110 + 38 * Math.sin(r)} />; })}<animateTransform attributeName="transform" type="rotate" from="0 164 110" to="360 164 110" dur="4s" repeatCount="indefinite" /></g>
            <text x="150" y="185" {...T} stroke="none">Vane</text>
            <rect x="250" y="70" width="70" height="80" /><path d="M330 60 L345 160" strokeWidth={4} />
            {[85, 110, 135].map((y) => <line key={y} x1="320" y1={y} x2={333 + (y - 60) * 0.15} y2={y} strokeWidth={6} />)}
            <text x="250" y="185" {...T} stroke="none">Piston + swashplate</text>
          </g>
        </Fig>

        <Fig id="il-bypass" title="Cylinder bypass (piston-seal) test"
          desc="A cylinder driven to the end of its stroke. The hose from the rod-end port is disconnected and capped; the open rod-end port drains into a container while the cap end is pressurised."
          caption={<>Drive the cylinder to the end of its stroke and relieve pressure. Disconnect the hose on the side that is not pressurised and <strong>cap the hose, never the cylinder port</strong>, or the trapped oil can be intensified and burst it. Pressurise the other side: a steady flow from the open port means the piston seal passes oil. Used by the guided procedure &ldquo;One function slow, weak or drifting&rdquo;.</>}>
          <g {...S}>
            <rect x="40" y="70" width="220" height="50" /><rect x="236" y="70" width="10" height="50" fill="#e2e8f0" /><rect x="246" y="86" width="90" height="18" fill="#cbd5e1" />
            <path d="M20 40 H60 V70" stroke="#f59e0b" strokeWidth={3} className="po-flow" /><text x="10" y="32" {...T} stroke="none">pressure in</text>
            <path d="M225 70 V50" /><path d="M225 50 V30 H260" strokeDasharray="0" /><rect x="260" y="24" width="10" height="12" fill="#94a3b8" /><text x="275" y="34" {...T} stroke="none">hose capped</text>
            <path d="M225 120 V150" stroke="#38bdf8" className="po-flow" /><path d="M205 150 H245 V185 H205 Z" /><text x="250" y="175" {...T} stroke="none">open port → container</text>
          </g>
        </Fig>

        <Fig id="il-int" title="Pressure intensification on the rod side"
          desc="A cylinder with 200 bar on the cap end and the rod-end port blocked. The rod-end pressure rises to the area ratio times 200 bar, about 392 bar for a 100 mm bore and 70 mm rod."
          caption={<>Force balance: p<sub>rod</sub> = p<sub>cap</sub> × A<sub>cap</sub> ÷ A<sub>annulus</sub>. With a 100 mm bore and 70 mm rod the ratio is 10 000 ÷ (10 000 − 4 900) = 1.96, so 200 bar on the cap end makes about 392 bar in a blocked rod end. This is why a closed meter-out valve, a blocked return or a capped cylinder port can burst a hose or a seal even with a correct relief setting. Try it in the simulator.</>}>
          <g {...S}>
            <rect x="40" y="70" width="220" height="50" /><rect x="140" y="70" width="10" height="50" fill="#e2e8f0" /><rect x="150" y="86" width="150" height="18" fill="#cbd5e1" />
            <rect x="42" y="72" width="98" height="46" fill="#1d4ed8" opacity={0.5} stroke="none" /><rect x="150" y="72" width="108" height="46" fill="#dc2626" opacity={0.45} stroke="none" />
            <text x="55" y="100" {...T} stroke="none">200 bar</text><text x="160" y="66" {...T} stroke="none">≈ 392 bar</text>
            <path d="M230 70 V40" /><line x1="220" y1="40" x2="240" y2="40" strokeWidth={4} /><text x="245" y="44" {...T} stroke="none">blocked</text>
          </g>
        </Fig>

        <Fig id="il-engine" title="Where the engine tests are taken" vb="0 0 360 210"
          desc="Air filter, turbocharger, charge-air cooler and intake manifold on the air side; tank, filters, lift pump and high-pressure pump on the fuel side; crankcase breather for blow-by; injector holes for compression."
          caption={<>Air side: filter → turbo → charge-air cooler → manifold, where <strong>boost</strong> is read under full load. Fuel side: tank → water separator → filters → lift pump → high-pressure pump, with <strong>supply pressure</strong> read after the filters. <strong>Blow-by</strong> is measured at the crankcase breather and <strong>compression</strong> through the injector or glow-plug holes. Black smoke and low power usually start on the air side.</>}>
          <g {...S}>
            <rect x="20" y="30" width="50" height="30" /><text x="22" y="25" {...T} stroke="none">Air filter</text>
            <circle cx="120" cy="45" r="18" /><text x="104" y="20" {...T} stroke="none">Turbo</text><path d="M70 45 H102" className="po-flow" /><path d="M138 45 H170" className="po-flow" />
            <rect x="170" y="30" width="50" height="30" /><text x="168" y="25" {...T} stroke="none">Cooler</text><path d="M220 45 H260 V70" className="po-flow" />
            <rect x="200" y="70" width="140" height="70" /><text x="240" y="110" {...T} stroke="none">Engine</text>
            <circle cx="260" cy="65" r="9" fill="#f59e0b" stroke="#f59e0b" /><text x="275" y="62" {...T} fill="#fbbf24" stroke="none">boost</text>
            <rect x="20" y="160" width="50" height="30" /><text x="22" y="205" {...T} stroke="none">Tank</text><path d="M70 175 H100" className="po-flow" /><rect x="100" y="165" width="30" height="20" /><path d="M130 175 H160" className="po-flow" /><rect x="160" y="165" width="30" height="20" /><text x="98" y="160" {...T} fontSize={9} stroke="none">separator / filters</text>
            <path d="M190 175 H230 V140" className="po-flow" /><circle cx="210" cy="175" r="9" fill="#f59e0b" stroke="#f59e0b" /><text x="200" y="200" {...T} fill="#fbbf24" stroke="none">supply pressure</text>
            <path d="M340 90 H355 V70" /><circle cx="355" cy="62" r="7" fill="#f59e0b" stroke="#f59e0b" /><text x="300" y="58" {...T} fill="#fbbf24" fontSize={9} stroke="none">blow-by</text>
            <circle cx="300" cy="140" r="7" fill="#f59e0b" stroke="#f59e0b" /><text x="270" y="158" {...T} fill="#fbbf24" fontSize={9} stroke="none">compression</text>
          </g>
        </Fig>
      </div>
    </section>
  );
}
