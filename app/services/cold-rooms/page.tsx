/**
 * COLD ROOM INSTALLATION & REPAIR: service page, added 2026-12-15 (owner-approved).
 * Layout and claim rules: components/services/DetailedServicePage.tsx.
 *
 * Facts used: the vapour-compression cycle; chill rooms held at about 0 to +5 C and frozen storage at -18 C or
 * colder (the long-standing frozen-food storage temperature); freezer rooms need door-frame heaters, a heated drain
 * and a pressure-relief port; R404A is being phased down as a high-GWP HFC. No room sizes, prices or capacities.
 */
import type { Metadata } from 'next';
import DetailedServicePage, { SITE, serviceMetadata, type DetailedService } from '@/components/services/DetailedServicePage';

function CycleDrawing() {
  return (
    <svg viewBox="0 0 600 320" className="h-auto w-full" role="img" aria-labelledby="cr-cyc-t cr-cyc-d">
      <title id="cr-cyc-t">{`How a cold room is cooled`}</title>
      <desc id="cr-cyc-d">
        Inside the insulated room an evaporator coil and fan absorb heat as the refrigerant boils. The compressor
        outside raises the vapour&apos;s pressure; the condenser coil and fan reject the heat outdoors; the expansion
        valve drops the pressure again before the refrigerant returns to the evaporator.
      </desc>
      <rect x="20" y="40" width="250" height="250" rx="8" fill="#0b1220" stroke="#38bdf8" strokeWidth="6" />
      <text x="145" y="70" textAnchor="middle" fontSize="13" fontWeight="bold" fill="#38bdf8">INSULATED ROOM</text>
      <text x="145" y="270" textAnchor="middle" fontSize="12" fill="#bae6fd">0 to +5 °C chill, −18 °C or colder frozen</text>
      <rect x="60" y="90" width="170" height="44" rx="6" fill="#0f172a" stroke="#38bdf8" />
      <text x="110" y="117" textAnchor="middle" fontSize="11" fill="#e2e8f0">evaporator</text>
      <g className="eims-spin"><circle cx="200" cy="112" r="16" fill="none" stroke="#94a3b8" /><path d="M200 96 L204 112 L200 128 L196 112 Z" fill="#64748b" /></g>
      {[0, 1, 2].map((i) => <path key={i} d={`M${90 + i * 40} 150 q6 10 0 20 t0 20`} stroke="#7dd3fc" strokeWidth="2" fill="none" className="eims-pulse" style={{ animationDelay: `${i * 0.5}s` }} />)}
      <text x="145" y="215" textAnchor="middle" fontSize="11" fill="#7dd3fc">cold air over the stored product</text>
      <rect x="380" y="200" width="110" height="60" rx="8" fill="#0f172a" stroke="#f59e0b" strokeWidth="2.5" />
      <text x="435" y="235" textAnchor="middle" fontSize="12" fill="#f59e0b">compressor</text>
      <rect x="380" y="60" width="190" height="60" rx="8" fill="#0f172a" stroke="#f87171" strokeWidth="2.5" />
      <text x="450" y="95" textAnchor="middle" fontSize="12" fill="#f87171">condenser</text>
      <g className="eims-spin"><circle cx="540" cy="90" r="18" fill="none" stroke="#94a3b8" /><path d="M540 72 L545 90 L540 108 L535 90 Z" fill="#64748b" /></g>
      {[0, 1, 2].map((i) => <path key={i} d={`M${420 + i * 40} 56 q-5 -8 0 -16 t0 -16`} stroke="#fb923c" strokeWidth="2" fill="none" className="eims-rise" style={{ animationDelay: `${i * 0.7}s` }} />)}
      <text x="470" y="18" textAnchor="middle" fontSize="11" fill="#fb923c">heat rejected outdoors</text>
      <path d="M230 120 H330 V230 H380" fill="none" stroke="#38bdf8" strokeWidth="3" className="eims-flow" />
      <text x="335" y="180" fontSize="10" fill="#7dd3fc">suction: cool vapour</text>
      <path d="M435 200 V120" fill="none" stroke="#f87171" strokeWidth="3" className="eims-flow" />
      <text x="442" y="165" fontSize="10" fill="#fca5a5">hot gas</text>
      <path d="M380 90 H300 V100 H230" fill="none" stroke="#fbbf24" strokeWidth="3" className="eims-flow" />
      <rect x="282" y="88" width="20" height="24" fill="#0f172a" stroke="#e2e8f0" />
      <text x="292" y="80" textAnchor="middle" fontSize="10" fill="#e2e8f0">expansion valve</text>
      <text x="340" y="84" fontSize="10" fill="#fde68a">liquid</text>
    </svg>
  );
}

function RoomDrawing() {
  return (
    <svg viewBox="0 0 600 260" className="h-auto w-full" role="img" aria-labelledby="cr-room-t cr-room-d">
      <title id="cr-room-t">{`Parts of a freezer room`}</title>
      <desc id="cr-room-d">
        Insulated sandwich panels on an insulated floor, a door with a heated frame and seal, a pressure-relief port,
        an evaporator with defrost heaters and a heated drain line, a controller with a temperature probe and an
        alarm, and a strip curtain at the door.
      </desc>
      <rect x="40" y="40" width="380" height="180" fill="#0b1220" stroke="#38bdf8" strokeWidth="8" />
      <rect x="40" y="220" width="380" height="14" fill="#1e3a5f" />
      <text x="230" y="252" textAnchor="middle" fontSize="11" fill="#93c5fd">insulated floor, heated where needed to stop the ground freezing</text>
      <rect x="300" y="100" width="70" height="120" fill="#0f172a" stroke="#f87171" strokeWidth="2.5" className="eims-pulse" />
      <text x="335" y="160" textAnchor="middle" fontSize="10" fill="#fca5a5">heated</text>
      <text x="335" y="174" textAnchor="middle" fontSize="10" fill="#fca5a5">door frame</text>
      {[0, 1, 2, 3, 4].map((i) => <line key={i} x1={304 + i * 14} y1="104" x2={304 + i * 14} y2="216" stroke="#64748b" strokeDasharray="4 3" />)}
      <rect x="70" y="56" width="160" height="34" rx="5" fill="#0f172a" stroke="#38bdf8" />
      <text x="150" y="78" textAnchor="middle" fontSize="11" fill="#e2e8f0">evaporator + defrost heaters</text>
      <path d="M90 90 q0 40 -30 60 v60" stroke="#f87171" strokeWidth="2.5" fill="none" />
      <text x="70" y="200" fontSize="10" fill="#fca5a5">heated drain</text>
      <circle cx="260" cy="60" r="10" fill="none" stroke="#a78bfa" strokeWidth="2" />
      <text x="275" y="64" fontSize="10" fill="#c4b5fd">pressure relief port</text>
      <circle cx="180" cy="150" r="6" fill="#22c55e" />
      <text x="192" y="154" fontSize="10" fill="#86efac">temperature probe</text>
      <rect x="450" y="60" width="130" height="70" rx="6" fill="#0f172a" stroke="#22c55e" />
      <text x="515" y="84" textAnchor="middle" fontSize="11" fill="#e2e8f0">controller</text>
      <text x="515" y="110" textAnchor="middle" fontSize="18" fontWeight="bold" fill="#22c55e">−20 °C</text>
      <line x1="186" y1="150" x2="450" y2="110" stroke="#22c55e" strokeDasharray="3 3" />
      <rect x="450" y="150" width="130" height="40" rx="6" fill="#0f172a" stroke="#f59e0b" />
      <text x="515" y="175" textAnchor="middle" fontSize="11" fill="#fbbf24" className="eims-pulse">high-temp alarm</text>
    </svg>
  );
}

const S: DetailedService = {
  slug: 'cold-rooms',
  title: 'Cold Room Installation & Repair Kenya | EmersonEIMS',
  description:
    'Cold room installation, repair and maintenance in Kenya: chill and freezer rooms for farms, hotels, hospitals and food processors, alarms and backup power. Call +254 768 860 665.',
  breadcrumb: 'Cold Rooms',
  h1: 'Cold Room Installation & Repair in Kenya',
  lead:
    'We design, install, repair and maintain walk-in chill rooms and freezer rooms for flower and fresh-produce farms, hotels, hospitals, pharmacies, butcheries and food processors, together with the refrigeration plant, controls and alarms, and the backup power that keeps them cold through an outage.',
  serviceName: 'Cold room installation and repair',
  serviceTypes: ['Cold room installation', 'Cold room repair', 'Freezer room installation', 'Refrigeration repair', 'Refrigeration maintenance'],
  explain: [
    {
      id: 'types',
      heading: 'Chill rooms and freezer rooms',
      paras: [
        'A chill room holds produce just above freezing, typically between 0 and +5 °C, for fresh produce, flowers, dairy and drinks. A freezer room holds frozen food at −18 °C or colder. Some produce, such as bananas and some tropical fruit, is damaged by cold and is stored warmer; the room is designed for what it will actually hold.',
        'Freezer rooms need more than a colder setting: thicker insulation, a heated door frame so the seal does not freeze, a heated drain line, defrost heaters on the evaporator, a pressure-relief port so the door can be opened after the air inside cools, and often a heated or ventilated floor so the ground beneath does not freeze and heave.',
      ],
    },
    {
      id: 'parts',
      heading: 'What a cold room is made of',
      paras: [],
      bullets: [
        'Insulated sandwich panels for walls and ceiling, with sealed joints and a vapour barrier on the warm side.',
        'Door: hinged or sliding, with a heated frame on freezers, a strip curtain, and an inside release so nobody can be trapped.',
        'Refrigeration plant: a condensing unit outside (compressor, condenser and fans) and an evaporator with fans inside, matched to the heat load.',
        'Controls: a controller with temperature probes, defrost control, a high and low temperature alarm, and, where required, a data logger for food-safety or pharmaceutical records.',
        'Power: correctly rated supply and protection, and a plan for outages: a generator, or solar with batteries for smaller rooms.',
      ],
    },
    {
      id: 'sizing',
      heading: 'How the refrigeration is sized',
      paras: [
        'The plant is sized from the heat it must remove: heat leaking through the panels, warm air entering each time the door opens, the field heat of produce brought in warm, heat from people, lights and fan motors, and, for some produce, the heat it gives off as it respires. Nairobi’s altitude and the high daytime temperatures at the coast and in the north affect the condensing unit, and both are allowed for.',
        'Produce from the field must be cooled down, which is a much bigger load than holding produce that is already cold. Where fast cooling is needed, for example for flowers or vegetables for export, that is designed in from the start.',
      ],
    },
    {
      id: 'refrigerants',
      heading: 'Refrigerants',
      paras: [
        'Many existing rooms in Kenya run on R404A, a high-global-warming refrigerant now being phased down internationally. For new plant we recommend lower-impact alternatives suited to the room temperature and the size of the system, and we advise on the options when an older plant needs major repair.',
      ],
    },
  ],
  figures: [
    { id: 'cycle', heading: 'How a cold room is cooled', drawing: <CycleDrawing />, caption: 'The refrigerant carries heat out of the room: it boils in the evaporator inside, is compressed, gives the heat up in the condenser outside, and is expanded to start again.' },
    { id: 'room', heading: 'The parts of a freezer room', drawing: <RoomDrawing />, caption: 'The features that make a freezer room different from a chill room are the heated door frame, heated drain, defrost, pressure relief and the floor.' },
  ],
  steps: [
    ['Survey', 'What will be stored, how much, how often the door opens, how warm produce arrives, the site’s power supply and where the condensing unit can go.'],
    ['Design', 'Room size and panel thickness, door type, heat load, refrigeration plant, controls and alarms, and backup power.'],
    ['Installation', 'Floor preparation, panels, door, refrigeration pipework, brazing and pressure testing, evacuation, charging, and electrical work.'],
    ['Commissioning', 'Pull-down to temperature, defrost cycles proved, alarms tested, and the controller set up and explained to your staff.'],
    ['Maintenance', 'Planned visits to clean condensers and evaporators, check refrigerant charge, pressures, door seals, heaters, drains and alarms, before a fault spoils stock.'],
    ['Breakdown repair', 'On call for rooms that are warming up, with stock protection first: we advise on moving stock while the fault is found.'],
  ],
  troubleshootingIntro: 'The faults we are called to most often, and what we look at:',
  troubleshooting: [
    { symptom: 'Room not reaching temperature', causes: 'Door left open or seals damaged, evaporator iced up, low refrigerant charge (a leak), dirty condenser, warm produce loaded beyond the design.', checks: 'Door seals and closing, evaporator coil, suction and discharge pressures, superheat, condenser air flow.' },
    { symptom: 'Evaporator coil blocked with ice', causes: 'Defrost not working: heater failed, defrost timer or controller setting, termination probe, or a fan fault.', checks: 'Defrost heater resistance, controller defrost settings, termination probe, evaporator fans.' },
    { symptom: 'Compressor starting and stopping every few minutes', causes: 'Low charge tripping the low-pressure switch, high head pressure on the high-pressure switch, thermostat differential too small, electrical fault.', checks: 'Pressure switch settings and readings, charge, condenser, contactor and overload.' },
    { symptom: 'Compressor runs but no cooling', causes: 'Refrigerant leak, failed compressor valves, blocked expansion valve or filter drier.', checks: 'Pressures, temperature drop across the filter drier, leak search.' },
    { symptom: 'Water or ice on the floor', causes: 'Drain line frozen (drain heater failed) or blocked, drain pan cracked, condensation from a failed panel joint.', checks: 'Drain heater, drain trap and fall, panel joints and door.' },
    { symptom: 'Freezer door hard to open or frozen shut', causes: 'Door-frame heater failed, pressure-relief port blocked or missing, seal damaged.', checks: 'Frame heater circuit, relief port, seal and hinge alignment.' },
    { symptom: 'High-temperature alarm after a power cut', causes: 'Plant did not restart, a tripped breaker or overload, phase failure on three-phase plant.', checks: 'Supply and phase sequence, protection, controller restart settings; plan backup power.' },
  ],
  safety:
    'Refrigeration work needs certified handling of refrigerants, which must be recovered, never vented. Every walk-in room must have an inside door release, and freezer rooms an alarm that a person shut inside can operate.',
  faq: [
    ['How cold should our cold room be?', 'It depends on what is stored: most fresh produce, flowers and dairy are held between 0 and +5 °C, frozen food at −18 °C or colder. Some tropical fruit, such as bananas, is damaged at ordinary chill-room temperatures and is stored warmer. Tell us what you store and we set the room for it.'],
    ['Can a cold room run on solar?', 'Smaller rooms can, with batteries for the night and good insulation; larger rooms are usually on the mains with a generator for outages. We size both, and the generator or solar system, as one design.'],
    ['What happens during a power cut?', 'A well-insulated room with the door kept shut holds temperature for some time, but not indefinitely. Most commercial rooms need a generator with an automatic changeover; we supply and install both.'],
    ['How often should a cold room be serviced?', 'Condensers in dusty or coastal sites need cleaning more often; most rooms benefit from a planned service every three to six months, and alarm tests in between.'],
    ['Can you repair a cold room someone else installed?', 'Yes. We repair and maintain rooms and refrigeration plant regardless of who installed them, and we give you a written report of what we find.'],
    ['Can you move or extend an existing room?', 'Sandwich-panel rooms can usually be dismantled, moved and re-erected or extended, with the refrigeration plant re-sized if the room gets bigger.'],
  ],
  related: [
    ['Air conditioning installation and repair', '/services/ac-installation'],
    ['Air conditioning: technical guide', '/services/air-conditioning'],
    ['Generators for sale', '/generators'],
    ['Automatic transfer switches', '/services/ats-changeover'],
    ['Solar installation', '/services/solar-energy'],
    ['Cooling load sizing guide', '/blog/hvac-cooling-load-sizing-kenya'],
  ],
  tellUs: [
    'What you store, and how much of it',
    'Room size, or the space available',
    'Chill or freezer, and the temperature you need',
    'For a fault: what the controller shows, and how long it has been warming',
    'Your power supply and any generator or solar system on site',
  ],
  whatsappMessage: 'Hello, I need help with a cold room.',
};

// The canonical is spelled out here (not only inside serviceMetadata) so check-canonical-inheritance can see
// the page declares its own and does not inherit app/services/layout.tsx's.
export const metadata: Metadata = { ...serviceMetadata(S), alternates: { canonical: `${SITE}/services/cold-rooms` } };

export default function ColdRoomsPage() {
  return <DetailedServicePage s={S} />;
}
