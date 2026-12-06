/*
 * Server-rendered SVG explainers for the generator guide pages rebuilt on 2026-12-06:
 * /generators/spare-parts, /generators/rental, /generators/leasing, /generators/systems and
 * /service-network. Pure SVG with a <title> and <desc>, so each one is readable without
 * JavaScript and announced by screen readers. No figures in them are prices or promises.
 */

const box = 'fill-[#0f172a] stroke-amber-500/60';
const label = { fill: '#e5e7eb', fontSize: 13, fontWeight: 600 } as const;
const small = { fill: '#9ca3af', fontSize: 11 } as const;

function Arrow({ x1, y1, x2, y2 }: { x1: number; y1: number; x2: number; y2: number }) {
  return <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#f59e0b" strokeWidth={2} markerEnd="url(#gd-arrow)" />;
}

function Defs() {
  return (
    <defs>
      <marker id="gd-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="#f59e0b" />
      </marker>
    </defs>
  );
}

/** Four steps from the engine nameplate to the right part. */
export function PartIdentificationDiagram() {
  const steps = [
    ['1. Engine nameplate', 'Model and serial (ESN)'],
    ['2. Old part', 'Number stamped or printed on it'],
    ['3. Cross-reference', 'Maker number to equivalents'],
    ['4. Confirm and quote', 'Fitment checked before dispatch'],
  ];
  return (
    <svg role="img" viewBox="0 0 760 150" className="h-auto w-full" aria-labelledby="pid-t pid-d">
      <title id="pid-t">How a generator part is identified</title>
      <desc id="pid-d">Four steps: read the engine nameplate, read the number on the old part, cross-reference it, then confirm fitment before the part is quoted and dispatched.</desc>
      <Defs />
      {steps.map(([t, s], i) => (
        <g key={t} transform={`translate(${10 + i * 190},30)`}>
          <rect width="160" height="80" rx="12" className={box} strokeWidth={1.5} />
          <text x="80" y="34" textAnchor="middle" style={label}>{t}</text>
          <text x="80" y="56" textAnchor="middle" style={small}>{s}</text>
          {i < steps.length - 1 ? <Arrow x1={162} y1={40} x2={188} y2={40} /> : null}
        </g>
      ))}
    </svg>
  );
}

/** Rental from enquiry to collection. */
export function RentalFlowDiagram() {
  const steps = [
    ['Your load', 'What must run, for how long'],
    ['Sizing', 'kVA, phase, fuel use'],
    ['Agreement', 'Period, delivery, fuel terms'],
    ['Delivery and hook-up', 'Cabling and changeover'],
    ['Collection', 'Hours and fuel recorded'],
  ];
  return (
    <svg role="img" viewBox="0 0 800 150" className="h-auto w-full" aria-labelledby="rf-t rf-d">
      <title id="rf-t">How a generator rental works</title>
      <desc id="rf-d">Five steps: describe the load, size the set, agree the terms, delivery and connection, then collection at the end of the period.</desc>
      <Defs />
      {steps.map(([t, s], i) => (
        <g key={t} transform={`translate(${6 + i * 160},30)`}>
          <rect width="136" height="80" rx="12" className={box} strokeWidth={1.5} />
          <text x="68" y="34" textAnchor="middle" style={label}>{t}</text>
          <text x="68" y="56" textAnchor="middle" style={small}>{s}</text>
          {i < steps.length - 1 ? <Arrow x1={138} y1={40} x2={158} y2={40} /> : null}
        </g>
      ))}
    </svg>
  );
}

/** The systems of a diesel generator set and how power flows to the load. */
export function GeneratorSystemsDiagram() {
  return (
    <svg role="img" viewBox="0 0 820 300" className="h-auto w-full" aria-labelledby="gs-t gs-d">
      <title id="gs-t">The systems inside a diesel generator set</title>
      <desc id="gs-d">Fuel feeds the engine. The engine is supported by the air, cooling, lubrication, exhaust and starting systems, and turns the alternator. The AVR holds the alternator voltage, the controller supervises the set, and the transfer switch connects it to the load.</desc>
      <Defs />
      {[
        [20, 120, 'Fuel system', 'Tank, filters, pump, injectors'],
        [230, 120, 'Engine', 'Converts fuel to rotation'],
        [440, 120, 'Alternator', 'Rotation to AC power'],
        [650, 120, 'Transfer switch', 'Mains or generator to load'],
      ].map(([x, y, t, s]) => (
        <g key={String(t)} transform={`translate(${x},${y})`}>
          <rect width="150" height="70" rx="12" className={box} strokeWidth={1.5} />
          <text x="75" y="30" textAnchor="middle" style={label}>{t}</text>
          <text x="75" y="50" textAnchor="middle" style={small}>{s}</text>
        </g>
      ))}
      <Arrow x1={172} y1={155} x2={228} y2={155} />
      <Arrow x1={382} y1={155} x2={438} y2={155} />
      <Arrow x1={592} y1={155} x2={648} y2={155} />
      {[
        [130, 20, 'Air intake'],
        [230, 20, 'Cooling'],
        [330, 20, 'Lubrication'],
        [180, 240, 'Exhaust'],
        [280, 240, 'Starting and battery'],
      ].map(([x, y, t]) => (
        <g key={String(t)}>
          <rect x={Number(x)} y={Number(y)} width="92" height="36" rx="8" className="fill-[#0b1220] stroke-cyan-500/50" strokeWidth={1.2} />
          <text x={Number(x) + 46} y={Number(y) + 22} textAnchor="middle" style={{ ...small, fill: '#a5f3fc' }}>{t}</text>
          <line x1={Number(x) + 46} y1={Number(y) < 100 ? Number(y) + 36 : Number(y)} x2={305} y2={Number(y) < 100 ? 120 : 190} stroke="#22d3ee" strokeWidth={1} strokeDasharray="4 3" />
        </g>
      ))}
      {[
        [470, 30, 'AVR', 'Holds voltage'],
        [570, 30, 'Controller', 'Starts, protects, alarms'],
      ].map(([x, y, t, s]) => (
        <g key={String(t)}>
          <rect x={Number(x)} y={Number(y)} width="92" height="46" rx="8" className="fill-[#0b1220] stroke-cyan-500/50" strokeWidth={1.2} />
          <text x={Number(x) + 46} y={Number(y) + 20} textAnchor="middle" style={{ ...small, fill: '#a5f3fc', fontWeight: 600 }}>{t}</text>
          <text x={Number(x) + 46} y={Number(y) + 35} textAnchor="middle" style={{ ...small, fontSize: 9.5 }}>{s}</text>
          <line x1={Number(x) + 46} y1={Number(y) + 46} x2={515} y2={120} stroke="#22d3ee" strokeWidth={1} strokeDasharray="4 3" />
        </g>
      ))}
    </svg>
  );
}

/** From your call to an engineer on site. */
export function DispatchFlowDiagram() {
  const steps = [
    ['Call or WhatsApp', '0768 860 665, any hour'],
    ['Command centre', 'Fault, equipment, location'],
    ['Partner workshop', 'Nearest, for first help'],
    ['Mobile workshop', 'Electrician + mechanical eng.'],
    ['Working again', 'Report and follow-up'],
  ];
  return (
    <svg role="img" viewBox="0 0 800 150" className="h-auto w-full" aria-labelledby="df-t df-d">
      <title id="df-t">From your call to an engineer on site</title>
      <desc id="df-d">You call or WhatsApp the 24-hour command centre, which records the fault and location, alerts the nearest partner workshop and dispatches the regional mobile workshop until the equipment is working again.</desc>
      <Defs />
      {steps.map(([t, s], i) => (
        <g key={t} transform={`translate(${6 + i * 160},30)`}>
          <rect width="136" height="80" rx="12" className={box} strokeWidth={1.5} />
          <text x="68" y="34" textAnchor="middle" style={label}>{t}</text>
          <text x="68" y="56" textAnchor="middle" style={small}>{s}</text>
          {i < steps.length - 1 ? <Arrow x1={138} y1={40} x2={158} y2={40} /> : null}
        </g>
      ))}
    </svg>
  );
}

/** Buy, lease or rent: what you pay and what you own, side by side. */
export function RentLeaseBuyDiagram() {
  const cols = [
    ['Rent', 'Days to months', 'Use only', 'Event, site, breakdown cover'],
    ['Lease', 'From 3 months', 'Use; own at end on lease-to-own', 'Standing power, no capital outlay'],
    ['Buy', 'Yours from day one', 'Full ownership', 'Long life, lowest cost per hour'],
  ];
  return (
    <svg role="img" viewBox="0 0 780 200" className="h-auto w-full" aria-labelledby="rlb-t rlb-d">
      <title id="rlb-t">Rent, lease or buy a generator</title>
      <desc id="rlb-d">Renting suits short needs and gives use only. Leasing runs from three months and can end in ownership on a lease-to-own plan. Buying gives full ownership from the start and the lowest cost per running hour over a long life.</desc>
      {cols.map(([t, term, own, fit], i) => (
        <g key={t} transform={`translate(${10 + i * 258},10)`}>
          <rect width="240" height="180" rx="14" className={box} strokeWidth={1.5} />
          <text x="120" y="36" textAnchor="middle" style={{ ...label, fontSize: 18, fill: '#fbbf24' }}>{t}</text>
          <text x="120" y="72" textAnchor="middle" style={label}>{term}</text>
          <text x="120" y="104" textAnchor="middle" style={small}>{own}</text>
          <text x="120" y="140" textAnchor="middle" style={{ ...small, fill: '#a5f3fc' }}>{fit}</text>
        </g>
      ))}
    </svg>
  );
}
