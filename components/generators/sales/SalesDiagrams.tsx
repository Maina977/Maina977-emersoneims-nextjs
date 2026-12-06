/*
 * Explanatory SVG illustrations for the generator sales pages (2026-12-06).
 * Drawn, not photographed: each one explains a decision a buyer has to make.
 * Server-rendered, with a <title> and an aria-label so the meaning is readable
 * without the picture. No figures in here that are not stated in the page text.
 */
import { VOLTKA_PRICE_EXCLUSIONS } from '@/lib/pricing/voltkaConfirmedPrices';

const frame = 'w-full h-auto rounded-2xl border border-white/10 bg-gray-950';
const T = { fill: '#e5e7eb', fontFamily: 'inherit' } as const;
const M = { fill: '#9ca3af', fontFamily: 'inherit' } as const;

/** How a set is sized: running load, the starting surge of the largest motor, then headroom. */
export function SizingDiagram() {
  return (
    <svg viewBox="0 0 760 330" role="img" aria-labelledby="sz-t" className={frame}>
      <title id="sz-t">
        Sizing a generator: add the running load, add the starting surge of the largest motor, keep headroom so the set normally runs
        at about three quarters of its rating, then pick the next standard size up.
      </title>
      <text x="30" y="40" fontSize="20" fontWeight="700" {...T}>Sizing in four steps</text>
      {[
        ['1', 'Running load', 'Add the kW of everything that runs at once'],
        ['2', 'Starting surge', 'Largest motor starting direct-on-line'],
        ['3', 'Headroom', 'Normal running near 3/4 of the rating'],
        ['4', 'Next size up', 'kVA = kW ÷ 0.8 power factor'],
      ].map(([n, h, s], i) => (
        <g key={n} transform={`translate(${30 + i * 180},70)`}>
          <circle cx="18" cy="18" r="18" fill="#f59e0b" />
          <text x="18" y="24" textAnchor="middle" fontSize="16" fontWeight="700" fill="#000">{n}</text>
          <text x="0" y="62" fontSize="15" fontWeight="600" {...T}>{h}</text>
          <text x="0" y="82" fontSize="11.5" {...M}>{s}</text>
        </g>
      ))}
      <g transform="translate(30,190)">
        <text x="0" y="0" fontSize="13" {...M}>Example of how the rating is built up</text>
        <rect x="0" y="14" width="330" height="40" rx="6" fill="#0e7490" />
        <text x="12" y="39" fontSize="13" {...T}>Running load</text>
        <rect x="330" y="14" width="150" height="40" rx="6" fill="#b45309" />
        <text x="342" y="39" fontSize="13" {...T}>Motor start</text>
        <rect x="480" y="14" width="140" height="40" rx="6" fill="#374151" stroke="#6b7280" strokeDasharray="5 4" />
        <text x="492" y="39" fontSize="13" {...T}>Headroom</text>
        <line x1="0" y1="72" x2="620" y2="72" stroke="#f59e0b" strokeWidth="2" />
        <text x="620" y="94" textAnchor="end" fontSize="13" fill="#fbbf24">Set rating (prime kVA)</text>
        <text x="0" y="118" fontSize="11.5" {...M}>At altitude (Nairobi stands near 1,700 m) and in hot plant rooms an engine gives less power: apply its data-sheet derating.</text>
      </g>
    </svg>
  );
}

/** What the published VOLTKA price covers and what is quoted separately. */
export function PriceScopeDiagram() {
  const ex = VOLTKA_PRICE_EXCLUSIONS;
  return (
    <svg viewBox="0 0 760 300" role="img" aria-labelledby="ps-t" className={frame}>
      <title id="ps-t">
        {`The published price covers the generator set itself, prime rated, collected from our Nairobi warehouse. Quoted separately: ${ex.join(', ')}.`}
      </title>
      <rect x="250" y="95" width="260" height="110" rx="14" fill="#78350f" stroke="#f59e0b" strokeWidth="2" />
      <text x="380" y="135" textAnchor="middle" fontSize="17" fontWeight="700" {...T}>In the published price</text>
      <text x="380" y="160" textAnchor="middle" fontSize="13" {...T}>The VOLTKA generator set</text>
      <text x="380" y="180" textAnchor="middle" fontSize="12" {...M}>prime rated · ex-warehouse Nairobi</text>
      {ex.map((label, i) => {
        const pos = [
          [20, 20], [540, 20], [20, 210], [540, 210], [280, 245],
        ][i] ?? [20 + i * 10, 20];
        const [x, y] = pos;
        return (
          <g key={label}>
            <rect x={x} y={y} width="200" height="44" rx="10" fill="#111827" stroke="#6b7280" strokeDasharray="6 4" />
            <text x={x + 100} y={y + 27} textAnchor="middle" fontSize="12.5" {...T}>{label}</text>
          </g>
        );
      })}
      <text x="380" y="78" textAnchor="middle" fontSize="12" {...M}>Dashed boxes: quoted separately, on the same written quotation</text>
    </svg>
  );
}

/** Open frame versus canopy: where each one belongs. */
export function OpenVsCanopyDiagram() {
  return (
    <svg viewBox="0 0 760 300" role="img" aria-labelledby="oc-t" className={frame}>
      <title id="oc-t">
        An open-frame set belongs in a plant room that already provides ventilation, an exhaust run and sound treatment. A canopied set
        carries its own weatherproof, sound-attenuated enclosure and stands outdoors.
      </title>
      <g transform="translate(30,30)">
        <text x="0" y="0" fontSize="17" fontWeight="700" {...T}>Open frame</text>
        <rect x="0" y="20" width="320" height="200" rx="8" fill="none" stroke="#4b5563" strokeWidth="3" />
        <text x="8" y="40" fontSize="11" {...M}>Plant room</text>
        <rect x="60" y="120" width="200" height="70" rx="6" fill="#1f2937" stroke="#9ca3af" />
        <rect x="70" y="95" width="110" height="25" rx="4" fill="#0e7490" />
        <rect x="180" y="100" width="70" height="20" rx="4" fill="#b45309" />
        <text x="125" y="112" textAnchor="middle" fontSize="10" {...T}>engine</text>
        <text x="215" y="114" textAnchor="middle" fontSize="10" {...T}>alternator</text>
        <path d="M10 160 h40" stroke="#22d3ee" strokeWidth="3" markerEnd="url(#arr)" />
        <path d="M270 150 h40" stroke="#22d3ee" strokeWidth="3" markerEnd="url(#arr)" />
        <path d="M120 95 v-60" stroke="#9ca3af" strokeWidth="4" />
        <text x="130" y="55" fontSize="11" {...M}>exhaust run</text>
        <text x="0" y="245" fontSize="12" {...M}>Cool air in, hot air out, exhaust and acoustic</text>
        <text x="0" y="261" fontSize="12" {...M}>treatment are provided by the room.</text>
      </g>
      <g transform="translate(410,30)">
        <text x="0" y="0" fontSize="17" fontWeight="700" {...T}>Canopy (silent)</text>
        <path d="M0 220 h320" stroke="#4b5563" strokeWidth="3" />
        <text x="8" y="40" fontSize="11" {...M}>Outdoors, on a plinth</text>
        <rect x="40" y="90" width="240" height="120" rx="10" fill="#164e63" stroke="#22d3ee" strokeWidth="2" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <line key={i} x1={60 + i * 12} y1="110" x2={60 + i * 12} y2="150" stroke="#67e8f9" strokeWidth="2" />
        ))}
        <rect x="250" y="70" width="14" height="20" fill="#9ca3af" />
        <text x="160" y="185" textAnchor="middle" fontSize="12" {...T}>weatherproof, sound-attenuated</text>
        <text x="0" y="245" fontSize="12" {...M}>The enclosure carries its own louvres and</text>
        <text x="0" y="261" fontSize="12" {...M}>silencer, so no plant room is needed.</text>
      </g>
      <defs>
        <marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" fill="#22d3ee" />
        </marker>
      </defs>
    </svg>
  );
}

/** How a used set moves from intake to handover. */
export function UsedProcessDiagram() {
  const steps: [string, string[]][] = [
    ['Intake', ['Make, model and', 'rating plate', 'recorded']],
    ['Inspection', ['Engine, alternator,', 'controls, cooling', 'and fuel system']],
    ['Reconditioning', ['Servicing and', 'repairs the', 'inspection calls for']],
    ['Load test', ['Report for the unit', 'where a test', 'has been run']],
    ['Quotation', ['Rating, hours, price', 'and warranty cover', 'in writing']],
  ];
  return (
    <svg viewBox="0 0 760 200" role="img" aria-labelledby="up-t" className={frame}>
      <title id="up-t">
        How we sell a used generator: intake, inspection, reconditioning, a load test where one has been run, then a written quotation stating
        the rating, hours, price and warranty cover of that unit.
      </title>
      {steps.map(([h, s], i) => (
        <g key={h} transform={`translate(${20 + i * 148},50)`}>
          <rect x="0" y="0" width="132" height="96" rx="12" fill="#111827" stroke={i === 4 ? '#f59e0b' : '#374151'} strokeWidth="2" />
          <text x="66" y="30" textAnchor="middle" fontSize="14" fontWeight="700" fill="#fbbf24">{i + 1}. {h}</text>
          {s.map((line, j) => (
            <text key={j} x="66" y={54 + j * 15} textAnchor="middle" fontSize="10.5" {...M}>{line}</text>
          ))}
          {i < steps.length - 1 ? <path d="M134 48 h12" stroke="#f59e0b" strokeWidth="2" /> : null}
        </g>
      ))}
      <text x="20" y="180" fontSize="12" {...M}>Every step is about one identifiable machine, with its own stock number.</text>
    </svg>
  );
}
