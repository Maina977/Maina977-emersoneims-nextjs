/**
 * Marine Oracle schematic and wiring diagrams (2026-12-13). Server-rendered SVG; moving dashes show
 * the direction of current, fuel, water or exhaust, and stop for visitors who prefer reduced motion.
 * Our own simplified schematics: the boat's own wiring diagram and the equipment manuals rule.
 */
import type { ReactNode } from 'react';

type Box = { x: number; y: number; w: number; h: number; t: string; t2?: string; c?: string };
type Flow = { d: string; c: string; dash?: boolean; w?: number };
type Label = { x: number; y: number; t: string; c?: string; a?: 'start' | 'middle' | 'end' };

const POS = '#ef4444', NEG = '#94a3b8', AC = '#f59e0b', EARTH = '#22c55e', SEA = '#38bdf8', COOL = '#60a5fa', HOT = '#f97316', FUEL = '#facc15', EXH = '#a3a3a3', DC = '#a3e635';

function Svg({ title, desc, children, h = 300 }: { title: string; desc: string; children: ReactNode; h?: number }) {
  return (
    <svg viewBox={`0 0 680 ${h}`} role="img" aria-label={`${title}. ${desc}`} className="w-full h-auto rounded bg-[#0b1220]">
      <title>{title}</title>
      {children}
    </svg>
  );
}

function Draw({ boxes, flows, labels }: { boxes: Box[]; flows: Flow[]; labels?: Label[] }) {
  return (
    <>
      {flows.map((f, i) => (
        <path key={`f${i}`} d={f.d} fill="none" stroke={f.c} strokeWidth={f.w ?? 3} strokeLinecap="round" strokeLinejoin="round"
          className={f.dash === false ? undefined : 'mo-flow'} strokeDasharray={f.dash === false ? undefined : '8 6'} />
      ))}
      {boxes.map((b, i) => (
        <g key={`b${i}`}>
          <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={6} fill="#111827" stroke={b.c ?? '#64748b'} strokeWidth={2} />
          <text x={b.x + b.w / 2} y={b.y + (b.t2 ? b.h / 2 - 3 : b.h / 2 + 4)} textAnchor="middle" fontSize={12} fill="#e5e7eb">{b.t}</text>
          {b.t2 && <text x={b.x + b.w / 2} y={b.y + b.h / 2 + 12} textAnchor="middle" fontSize={10.5} fill="#9ca3af">{b.t2}</text>}
        </g>
      ))}
      {(labels ?? []).map((l, i) => (
        <text key={`l${i}`} x={l.x} y={l.y} textAnchor={l.a ?? 'middle'} fontSize={11} fill={l.c ?? '#9ca3af'}>{l.t}</text>
      ))}
    </>
  );
}

function Batt({ x, y, v, ah }: { x: number; y: number; v: string; ah: string }) {
  return (
    <g>
      <rect x={x} y={y} width={90} height={56} rx={5} fill="#111827" stroke="#64748b" strokeWidth={2} />
      <rect x={x + 12} y={y - 7} width={14} height={7} fill={POS} />
      <rect x={x + 64} y={y - 7} width={14} height={7} fill={NEG} />
      <text x={x + 19} y={y + 16} textAnchor="middle" fontSize={13} fill={POS}>+</text>
      <text x={x + 71} y={y + 16} textAnchor="middle" fontSize={13} fill={NEG}>−</text>
      <text x={x + 45} y={y + 34} textAnchor="middle" fontSize={12} fill="#e5e7eb">{v}</text>
      <text x={x + 45} y={y + 49} textAnchor="middle" fontSize={10.5} fill="#9ca3af">{ah}</text>
    </g>
  );
}

export const DIAGRAMS: readonly { id: string; title: string; caption: string; render: () => ReactNode }[] = [
  {
    id: 'battery-arrangements', title: 'Battery arrangements: series, parallel and series-parallel',
    caption: 'Series adds voltage (two 12 V 100 Ah make 24 V 100 Ah). Parallel adds capacity (two 12 V 100 Ah make 12 V 200 Ah). Series-parallel does both: four 6 V 225 Ah batteries as two strings of two make 12 V 450 Ah. Take the main positive and negative from opposite corners of a parallel bank so every battery works equally. Use identical batteries of the same age.',
    render: () => (
      <Svg title="Battery arrangements" desc="Series, parallel and series-parallel battery wiring with the resulting voltage and capacity" h={330}>
        <text x={110} y={24} textAnchor="middle" fontSize={13} fill="#e5e7eb">Series: 24 V, 100 Ah</text>
        <Batt x={20} y={60} v="12 V" ah="100 Ah" />
        <Batt x={130} y={60} v="12 V" ah="100 Ah" />
        <Draw boxes={[]} flows={[
          { d: 'M 91 53 C 100 38, 140 38, 149 53', c: NEG, dash: false },
          { d: 'M 39 53 L 39 40 L 20 40', c: POS }, { d: 'M 201 53 L 201 40 L 220 40', c: NEG },
        ]} labels={[{ x: 14, y: 44, t: '+24 V', c: POS, a: 'end' }, { x: 226, y: 44, t: '−', c: NEG, a: 'start' }]} />
        <text x={340} y={24} textAnchor="middle" fontSize={13} fill="#e5e7eb">Parallel: 12 V, 200 Ah</text>
        <Batt x={250} y={60} v="12 V" ah="100 Ah" />
        <Batt x={360} y={60} v="12 V" ah="100 Ah" />
        <Draw boxes={[]} flows={[
          { d: 'M 269 53 L 269 42 L 379 42 L 379 53', c: POS, dash: false }, { d: 'M 321 53 L 321 36 L 431 36 L 431 53', c: NEG, dash: false },
          { d: 'M 269 42 L 250 42', c: POS }, { d: 'M 431 36 L 452 36', c: NEG },
        ]} labels={[{ x: 245, y: 46, t: '+', c: POS, a: 'end' }, { x: 458, y: 40, t: '−', c: NEG, a: 'start' }]} />
        <text x={340} y={150} textAnchor="middle" fontSize={11} fill="#9ca3af">Main + from one end, main − from the other</text>
        <text x={575} y={24} textAnchor="middle" fontSize={13} fill="#e5e7eb">Series-parallel</text>
        <Batt x={480} y={60} v="6 V" ah="225 Ah" />
        <Batt x={580} y={60} v="6 V" ah="225 Ah" />
        <Batt x={480} y={200} v="6 V" ah="225 Ah" />
        <Batt x={580} y={200} v="6 V" ah="225 Ah" />
        <Draw boxes={[]} flows={[
          { d: 'M 551 53 C 560 40, 585 40, 599 53', c: NEG, dash: false }, { d: 'M 551 193 C 560 180, 585 180, 599 193', c: NEG, dash: false },
          { d: 'M 499 53 L 499 34 L 470 34 L 470 176 L 499 176 L 499 193', c: POS, dash: false },
          { d: 'M 651 53 L 651 34 L 672 34 L 672 176 L 651 176 L 651 193', c: NEG, dash: false },
          { d: 'M 470 105 L 456 105', c: POS }, { d: 'M 672 290 L 672 176', c: NEG },
        ]} labels={[{ x: 452, y: 109, t: '+12 V', c: POS, a: 'end' }, { x: 576, y: 300, t: '12 V, 450 Ah, 5.4 kWh', c: '#e5e7eb' }]} />
      </Svg>
    ),
  },
  {
    id: 'charging', title: 'Start and house banks with every charging source',
    caption: 'The alternator charges the start battery; a voltage-sensitive relay (or a battery-to-battery charger for lithium) passes charge to the house bank once the start battery is up. Shore charger, solar controller and generator all charge the house bank. Each battery positive has a fuse and an isolator switch; the shunt on the house negative feeds the battery monitor.',
    render: () => (
      <Svg title="Charging system" desc="Alternator, relay, shore charger, solar controller and the start and house battery banks">
        <Draw boxes={[
          { x: 20, y: 30, w: 120, h: 46, t: 'Alternator', t2: 'on the engine', c: DC },
          { x: 20, y: 200, w: 120, h: 50, t: 'Start battery', t2: '12 V lead-acid', c: POS },
          { x: 230, y: 115, w: 130, h: 46, t: 'Relay or B2B', t2: 'charger', c: DC },
          { x: 440, y: 200, w: 150, h: 50, t: 'House bank', t2: 'lead-acid or lithium', c: POS },
          { x: 440, y: 20, w: 150, h: 40, t: 'Shore charger', t2: '230 V in', c: AC },
          { x: 440, y: 80, w: 150, h: 40, t: 'Solar controller', t2: 'MPPT', c: FUEL },
          { x: 230, y: 230, w: 130, h: 40, t: 'Shunt', t2: 'to battery monitor', c: NEG },
        ]} flows={[
          { d: 'M 80 76 L 80 200', c: DC }, { d: 'M 140 225 L 185 225 L 185 138 L 230 138', c: DC },
          { d: 'M 360 138 L 400 138 L 400 215 L 440 215', c: DC },
          { d: 'M 590 40 L 640 40 L 640 225 L 590 225', c: DC }, { d: 'M 590 100 L 620 100 L 620 212 L 590 212', c: DC },
          { d: 'M 440 240 L 360 250', c: NEG, dash: false },
        ]} labels={[{ x: 92, y: 140, t: 'charge', a: 'start' }, { x: 405, y: 180, t: 'house charge', a: 'start' }]} />
      </Svg>
    ),
  },
  {
    id: 'dc-distribution', title: 'DC distribution: fuses, isolator, busbars and panel',
    caption: 'From the battery positive: a main fuse close to the battery, the isolator switch, the positive busbar, then the breaker panel with one breaker or fuse per circuit. Every load returns to the negative busbar, and the negative busbar goes to the battery through the monitor shunt. Size each cable for its current and the allowed voltage drop.',
    render: () => (
      <Svg title="DC distribution" desc="Battery, main fuse, isolator, busbars, breaker panel and loads">
        <Draw boxes={[
          { x: 20, y: 120, w: 100, h: 60, t: 'Battery', t2: '12 or 24 V', c: POS },
          { x: 160, y: 60, w: 90, h: 36, t: 'Main fuse', c: POS },
          { x: 280, y: 60, w: 90, h: 36, t: 'Isolator', c: POS },
          { x: 400, y: 60, w: 110, h: 36, t: '+ busbar', c: POS },
          { x: 400, y: 120, w: 110, h: 60, t: 'Breaker panel', t2: 'one per circuit', c: '#64748b' },
          { x: 560, y: 30, w: 100, h: 30, t: 'Nav lights', c: '#64748b' },
          { x: 560, y: 75, w: 100, h: 30, t: 'Bilge pump', c: '#64748b' },
          { x: 560, y: 120, w: 100, h: 30, t: 'Fridge', c: '#64748b' },
          { x: 560, y: 165, w: 100, h: 30, t: 'Electronics', c: '#64748b' },
          { x: 300, y: 240, w: 110, h: 36, t: '− busbar', c: NEG },
          { x: 160, y: 240, w: 90, h: 36, t: 'Shunt', c: NEG },
        ]} flows={[
          { d: 'M 70 120 L 70 78 L 160 78', c: POS }, { d: 'M 250 78 L 280 78', c: POS }, { d: 'M 370 78 L 400 78', c: POS },
          { d: 'M 455 96 L 455 120', c: POS }, { d: 'M 510 140 L 535 140 L 535 45 L 560 45', c: POS }, { d: 'M 535 90 L 560 90', c: POS },
          { d: 'M 535 135 L 560 135', c: POS }, { d: 'M 535 140 L 535 180 L 560 180', c: POS },
          { d: 'M 660 180 L 670 180 L 670 258 L 410 258', c: NEG }, { d: 'M 300 258 L 250 258', c: NEG }, { d: 'M 160 258 L 70 258 L 70 180', c: NEG },
        ]} />
      </Svg>
    ),
  },
  {
    id: 'shore-ac', title: 'Shore power, generator and inverter-charger (230 V AC)',
    caption: 'The shore lead enters through the inlet, the galvanic isolator in the earth wire, a double-pole breaker and a 30 mA residual-current device. The inverter-charger passes shore or generator power through to the AC panel and charges the batteries; when both are off it inverts battery power. Only one AC source may feed the panel at a time.',
    render: () => (
      <Svg title="Shore power and AC system" desc="Shore inlet, galvanic isolator, breaker, RCD, generator, inverter-charger, battery bank and AC panel">
        <Draw boxes={[
          { x: 15, y: 40, w: 100, h: 40, t: 'Shore inlet', t2: '230 V 50 Hz', c: AC },
          { x: 140, y: 40, w: 110, h: 40, t: 'Breaker + RCD', t2: 'double-pole, 30 mA', c: AC },
          { x: 15, y: 120, w: 100, h: 36, t: 'Galvanic', t2: 'isolator (earth)', c: EARTH },
          { x: 15, y: 200, w: 100, h: 40, t: 'Generator', t2: 'AC set', c: AC },
          { x: 290, y: 100, w: 150, h: 70, t: 'Inverter-charger', t2: 'transfer relay inside', c: AC },
          { x: 290, y: 230, w: 150, h: 46, t: 'Battery bank', t2: 'DC', c: POS },
          { x: 500, y: 100, w: 150, h: 70, t: 'AC panel', t2: 'sockets, heater, A/C', c: AC },
        ]} flows={[
          { d: 'M 115 60 L 140 60', c: AC }, { d: 'M 250 60 L 270 60 L 270 120 L 290 120', c: AC },
          { d: 'M 65 80 L 65 120', c: EARTH, dash: false }, { d: 'M 115 220 L 270 220 L 270 150 L 290 150', c: AC },
          { d: 'M 440 135 L 500 135', c: AC }, { d: 'M 350 170 L 350 230', c: DC }, { d: 'M 380 230 L 380 170', c: DC },
        ]} labels={[{ x: 455, y: 128, t: 'AC out', a: 'start' }, { x: 340, y: 205, t: 'charge', a: 'end' }, { x: 390, y: 205, t: 'invert', a: 'start' }]} />
      </Svg>
    ),
  },
  {
    id: 'solar', title: 'Solar panels, MPPT controller and battery',
    caption: 'Panels in parallel (or one controller each) keep working when one is shaded; panels in series need an MPPT controller and lose more to shade. Connect the controller to the battery before the panels, and fuse the controller-to-battery cable near the battery.',
    render: () => (
      <Svg title="Solar charging" desc="Two panels, combiner, MPPT controller, fuse and battery">
        <Draw boxes={[
          { x: 30, y: 30, w: 130, h: 60, t: 'Panel 1', t2: 'e.g. 200 W', c: FUEL },
          { x: 30, y: 120, w: 130, h: 60, t: 'Panel 2', t2: 'e.g. 200 W', c: FUEL },
          { x: 220, y: 75, w: 110, h: 46, t: 'Isolator', t2: 'PV switch', c: FUEL },
          { x: 380, y: 70, w: 120, h: 56, t: 'MPPT', t2: 'charge controller', c: FUEL },
          { x: 540, y: 70, w: 70, h: 56, t: 'Fuse', c: POS },
          { x: 520, y: 200, w: 120, h: 56, t: 'Battery bank', c: POS },
        ]} flows={[
          { d: 'M 160 60 L 190 60 L 190 98 L 220 98', c: FUEL }, { d: 'M 160 150 L 190 150 L 190 98', c: FUEL },
          { d: 'M 330 98 L 380 98', c: FUEL }, { d: 'M 500 98 L 540 98', c: DC }, { d: 'M 575 126 L 575 200', c: DC },
        ]} labels={[{ x: 95, y: 215, t: 'Keep panels clear of boom and rigging shadow' }]} />
      </Svg>
    ),
  },
  {
    id: 'cooling', title: 'Inboard diesel cooling: raw-water and freshwater circuits',
    caption: 'Raw water: seacock, strainer, raw-water pump (impeller), heat exchanger (and gearbox or charge-air cooler), then into the exhaust mixing elbow and overboard with the exhaust. Freshwater: the engine\'s own pump circulates coolant through the block and head, the thermostat, and the heat exchanger, which hands the heat to the sea water.',
    render: () => (
      <Svg title="Marine diesel cooling" desc="Raw-water circuit from seacock to exhaust, and the closed freshwater coolant circuit">
        <Draw boxes={[
          { x: 15, y: 220, w: 90, h: 40, t: 'Seacock', t2: 'through-hull', c: SEA },
          { x: 130, y: 220, w: 90, h: 40, t: 'Strainer', c: SEA },
          { x: 245, y: 220, w: 110, h: 40, t: 'Raw-water pump', t2: 'impeller', c: SEA },
          { x: 245, y: 110, w: 130, h: 56, t: 'Heat exchanger', t2: 'with anode', c: SEA },
          { x: 430, y: 110, w: 110, h: 56, t: 'Engine block', t2: 'and head', c: HOT },
          { x: 430, y: 30, w: 110, h: 40, t: 'Thermostat', c: HOT },
          { x: 580, y: 160, w: 90, h: 46, t: 'Mixing elbow', t2: 'to exhaust', c: EXH },
        ]} flows={[
          { d: 'M 105 240 L 130 240', c: SEA }, { d: 'M 220 240 L 245 240', c: SEA }, { d: 'M 300 220 L 300 166', c: SEA },
          { d: 'M 375 125 L 400 125 L 400 92 L 625 92 L 625 160', c: SEA },
          { d: 'M 375 150 L 430 150', c: COOL }, { d: 'M 485 110 L 485 70', c: HOT }, { d: 'M 430 50 L 310 50 L 310 110', c: HOT },
        ]} labels={[{ x: 150, y: 140, t: 'sea water', c: SEA }, { x: 400, y: 172, t: 'coolant', c: COOL }]} />
      </Svg>
    ),
  },
  {
    id: 'exhaust', title: 'Wet exhaust with anti-siphon valve and water lock',
    caption: 'When the engine sits near or below the waterline, sea water can siphon through the raw-water circuit into the exhaust and the cylinders. An anti-siphon valve (vented loop) at the top of a loop above the waterline breaks the siphon. The water lock collects the exhaust water when the engine stops, and the exhaust hose rises in a high loop before the transom outlet so following seas cannot run back.',
    render: () => (
      <Svg title="Wet exhaust" desc="Raw-water anti-siphon loop, mixing elbow, water lock, exhaust loop and transom outlet">
        <line x1={0} y1={200} x2={680} y2={200} stroke={SEA} strokeDasharray="4 4" />
        <text x={672} y={194} textAnchor="end" fontSize={11} fill={SEA}>waterline</text>
        <Draw boxes={[
          { x: 30, y: 200, w: 120, h: 60, t: 'Engine', c: HOT },
          { x: 160, y: 40, w: 110, h: 36, t: 'Anti-siphon', t2: 'valve', c: SEA },
          { x: 170, y: 150, w: 100, h: 36, t: 'Mixing elbow', c: EXH },
          { x: 320, y: 220, w: 110, h: 50, t: 'Water lock', t2: 'muffler', c: EXH },
          { x: 600, y: 160, w: 70, h: 36, t: 'Transom', t2: 'outlet', c: EXH },
        ]} flows={[
          { d: 'M 90 200 L 90 58 L 160 58', c: SEA }, { d: 'M 270 58 L 290 58 L 290 120 L 220 120 L 220 150', c: SEA },
          { d: 'M 150 230 L 170 230 L 170 186', c: EXH, dash: false }, { d: 'M 220 186 L 220 210 L 320 245', c: EXH },
          { d: 'M 430 245 L 500 245 L 500 70 L 560 70 L 560 178 L 600 178', c: EXH },
        ]} labels={[{ x: 530, y: 60, t: 'high loop', a: 'middle' }]} />
      </Svg>
    ),
  },
  {
    id: 'generators', title: 'Fixed-speed AC generator and variable-speed DC generator',
    caption: 'A fixed-speed set holds 1,500 rpm (four-pole) for 50 Hz and feeds the AC panel directly. A variable-speed set drives a permanent-magnet generator (PMG) at the speed the load needs; its output is rectified to DC to charge the battery bank, and the inverter makes clean 230 V AC.',
    render: () => (
      <Svg title="Generator types" desc="Fixed-speed AC set feeding the panel, and variable-speed PMG set with rectifier, battery bank and inverter">
        <text x={20} y={26} fontSize={13} fill="#e5e7eb">Fixed speed</text>
        <Draw boxes={[
          { x: 20, y: 40, w: 120, h: 50, t: 'Diesel engine', t2: '1,500 rpm', c: HOT },
          { x: 180, y: 40, w: 130, h: 50, t: 'AC alternator', t2: 'AVR, 230 V 50 Hz', c: AC },
          { x: 360, y: 40, w: 120, h: 50, t: 'AC panel', c: AC },
        ]} flows={[{ d: 'M 140 65 L 180 65', c: HOT, dash: false }, { d: 'M 310 65 L 360 65', c: AC }]} />
        <text x={20} y={156} fontSize={13} fill="#e5e7eb">Variable speed (DC)</text>
        <Draw boxes={[
          { x: 20, y: 170, w: 110, h: 50, t: 'Diesel engine', t2: 'speed follows load', c: HOT },
          { x: 150, y: 170, w: 100, h: 50, t: 'PMG', t2: 'magnets on rotor', c: AC },
          { x: 270, y: 170, w: 100, h: 50, t: 'Rectifier', t2: 'and controller', c: DC },
          { x: 390, y: 170, w: 110, h: 50, t: 'Battery bank', c: POS },
          { x: 520, y: 170, w: 70, h: 50, t: 'Inverter', c: AC },
          { x: 600, y: 170, w: 70, h: 50, t: 'AC', t2: 'panel', c: AC },
        ]} flows={[
          { d: 'M 130 195 L 150 195', c: HOT, dash: false }, { d: 'M 250 195 L 270 195', c: AC }, { d: 'M 370 195 L 390 195', c: DC },
          { d: 'M 500 195 L 520 195', c: DC }, { d: 'M 590 195 L 600 195', c: AC },
        ]} />
      </Svg>
    ),
  },
  {
    id: 'fuel', title: 'Diesel fuel system on a boat',
    caption: 'Fill and vent on deck (the vent with a swan neck so sea water cannot enter), the tank with its shut-off valve, the water-separating pre-filter with a drain, the lift pump, the fine filter and the injection pump; surplus fuel returns to the tank. Water and microbial growth (diesel bug) are the enemies in the tropics.',
    render: () => (
      <Svg title="Boat diesel fuel system" desc="Deck fill and vent, tank, valve, water separator, lift pump, fine filter, injection pump, injectors and return line">
        <Draw boxes={[
          { x: 20, y: 20, w: 90, h: 36, t: 'Deck fill', c: FUEL },
          { x: 140, y: 20, w: 100, h: 36, t: 'Vent', t2: 'swan neck', c: FUEL },
          { x: 20, y: 110, w: 160, h: 70, t: 'Fuel tank', t2: 'drain water from the sump', c: FUEL },
          { x: 210, y: 200, w: 100, h: 46, t: 'Water', t2: 'separator', c: FUEL },
          { x: 330, y: 200, w: 90, h: 46, t: 'Lift pump', c: FUEL },
          { x: 440, y: 200, w: 90, h: 46, t: 'Fine filter', c: FUEL },
          { x: 440, y: 100, w: 110, h: 46, t: 'Injection', t2: 'pump', c: FUEL },
          { x: 580, y: 100, w: 90, h: 46, t: 'Injectors', c: FUEL },
        ]} flows={[
          { d: 'M 65 56 L 65 110', c: FUEL }, { d: 'M 190 56 L 190 80 L 150 80 L 150 110', c: FUEL, dash: false },
          { d: 'M 100 180 L 100 223 L 210 223', c: FUEL }, { d: 'M 310 223 L 330 223', c: FUEL }, { d: 'M 420 223 L 440 223', c: FUEL },
          { d: 'M 485 200 L 485 146', c: FUEL }, { d: 'M 550 123 L 580 123', c: FUEL, w: 4 },
          { d: 'M 625 100 L 625 80 L 120 80 L 120 110', c: HOT },
        ]} labels={[{ x: 380, y: 72, t: 'return to tank', c: HOT }]} />
      </Svg>
    ),
  },
];

const CSS = `
.mo-flow { animation: mo-dash 1.2s linear infinite; }
@keyframes mo-dash { to { stroke-dashoffset: -28; } }
@media (prefers-reduced-motion: reduce) { .mo-flow { animation: none; } }
`;

export default function MarineDiagrams() {
  return (
    <div>
      <style>{CSS}</style>
      <div className="grid gap-8 lg:grid-cols-2">
        {DIAGRAMS.map((d) => (
          <figure key={d.id} id={`diagram-${d.id}`} className="rounded-lg border border-white/10 p-3">
            <figcaption className="mb-2 font-semibold text-white">{d.title}</figcaption>
            {d.render()}
            <p className="mt-2 text-sm text-gray-300">{d.caption}</p>
          </figure>
        ))}
      </div>
      <p className="mt-4 text-xs text-gray-500">Our own simplified schematics. The boat&apos;s wiring diagram and each equipment manual show the exact connections, fuse ratings and cable sizes.</p>
    </div>
  );
}
