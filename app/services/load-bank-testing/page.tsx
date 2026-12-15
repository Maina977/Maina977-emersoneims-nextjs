/**
 * GENERATOR LOAD BANK TESTING: service page, added 2026-12-15 (owner-approved).
 * Layout and claim rules: components/services/DetailedServicePage.tsx.
 *
 * Facts used:
 *   - Wet stacking: a diesel run at light load does not reach operating temperature; unburnt fuel and carbon
 *     collect in the exhaust. NFPA 110 asks for monthly exercise at not less than 30 % of nameplate kW (or the
 *     maker's minimum exhaust temperature) for this reason. No other NFPA durations are quoted.
 *   - Resistive banks load kW at unity power factor; resistive-reactive banks also load kVAr, typically at
 *     0.8 power factor, the rating basis of most generator sets.
 *   - No load-bank size, test price or duration is promised.
 */
import type { Metadata } from 'next';
import DetailedServicePage, { SITE, serviceMetadata, type DetailedService } from '@/components/services/DetailedServicePage';

function RigDrawing() {
  return (
    <svg viewBox="0 0 560 300" className="h-auto w-full" role="img" aria-labelledby="lb-rig-t lb-rig-d">
      <title id="lb-rig-t">{`Generator connected to a portable load bank`}</title>
      <desc id="lb-rig-d">
        A diesel generator feeds a load bank through temporary cables. The load bank turns the electrical power into
        heat in resistor elements, cooled by a fan; meters record voltage, frequency, current and kilowatts.
      </desc>
      <rect x="20" y="90" width="170" height="120" rx="10" fill="#0f172a" stroke="#f59e0b" strokeWidth="2.5" />
      <text x="105" y="135" textAnchor="middle" fontSize="16" fontWeight="bold" fill="#f59e0b">GENERATOR</text>
      <text x="105" y="158" textAnchor="middle" fontSize="12" fill="#cbd5e1">set under test</text>
      <circle cx="60" cy="188" r="10" fill="none" stroke="#94a3b8" />
      <circle cx="150" cy="188" r="10" fill="none" stroke="#94a3b8" />
      <path d="M150 90 v-30 h20" stroke="#64748b" strokeWidth="6" fill="none" />
      <text x="190" y="52" fontSize="11" fill="#94a3b8">exhaust</text>
      <line x1="190" y1="140" x2="350" y2="140" stroke="#334155" strokeWidth="8" />
      <line x1="190" y1="140" x2="350" y2="140" stroke="#22d3ee" strokeWidth="3" className="eims-flow" />
      <line x1="190" y1="160" x2="350" y2="160" stroke="#334155" strokeWidth="8" />
      <line x1="190" y1="160" x2="350" y2="160" stroke="#22d3ee" strokeWidth="3" className="eims-flow" />
      <text x="270" y="128" textAnchor="middle" fontSize="11" fill="#22d3ee">temporary load cables</text>
      <rect x="350" y="70" width="190" height="180" rx="10" fill="#0f172a" stroke="#e2e8f0" strokeWidth="2" />
      <text x="445" y="92" textAnchor="middle" fontSize="13" fontWeight="bold" fill="#e2e8f0">LOAD BANK</text>
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M372 ${112 + i * 22} q10 -8 20 0 t20 0 t20 0 t20 0 t20 0`} fill="none" stroke="#f87171" strokeWidth="3" className="eims-pulse" />
      ))}
      <g className="eims-spin"><circle cx="500" cy="150" r="26" fill="none" stroke="#94a3b8" strokeWidth="2" />
        <path d="M500 124 L506 150 L500 176 L494 150 Z M474 150 L500 144 L526 150 L500 156 Z" fill="#64748b" /></g>
      <text x="500" y="192" textAnchor="middle" fontSize="10" fill="#94a3b8">cooling fan</text>
      {[0, 1, 2].map((i) => (
        <path key={i} d={`M${400 + i * 20} 66 q-5 -8 0 -16 t0 -16`} fill="none" stroke="#fb923c" strokeWidth="2" className="eims-rise" style={{ animationDelay: `${i * 0.8}s` }} />
      ))}
      <text x="445" y="22" textAnchor="middle" fontSize="11" fill="#fb923c">heat out</text>
      <rect x="372" y="206" width="146" height="32" rx="4" fill="#020617" stroke="#22c55e" />
      <text x="445" y="226" textAnchor="middle" fontSize="11" fill="#22c55e">V · Hz · A · kW · kVAr</text>
      <text x="105" y="240" textAnchor="middle" fontSize="11" fill="#cbd5e1">engine readings logged:</text>
      <text x="105" y="256" textAnchor="middle" fontSize="11" fill="#cbd5e1">oil pressure, coolant and</text>
      <text x="105" y="272" textAnchor="middle" fontSize="11" fill="#cbd5e1">exhaust temperature</text>
    </svg>
  );
}

function StepTestDrawing() {
  const steps = [25, 50, 75, 100];
  return (
    <svg viewBox="0 0 640 300" className="h-auto w-full" role="img" aria-labelledby="lb-step-t lb-step-d">
      <title id="lb-step-t">{`Load applied in steps during a load bank test`}</title>
      <desc id="lb-step-d">
        Illustration, not measured data. Load is raised in steps of 25, 50, 75 and 100 per cent of the set&apos;s rating,
        each held until temperatures settle. Below, the frequency dips briefly as each step is applied and then recovers.
      </desc>
      <line x1="60" y1="20" x2="60" y2="180" stroke="#64748b" />
      <line x1="60" y1="180" x2="620" y2="180" stroke="#64748b" />
      <text x="20" y="100" fontSize="11" fill="#94a3b8" transform="rotate(-90 20 100)">load, % of rating</text>
      {steps.map((s) => (
        <g key={s}>
          <line x1="56" y1={180 - s * 1.5} x2="620" y2={180 - s * 1.5} stroke="#1e293b" />
          <text x="52" y={184 - s * 1.5} textAnchor="end" fontSize="10" fill="#94a3b8">{s}</text>
        </g>
      ))}
      <path
        d="M60 180 H100 V142.5 H220 V105 H340 V67.5 H460 V30 H600"
        fill="none" stroke="#f59e0b" strokeWidth="3" className="eims-flow-slow"
      />
      {steps.map((s, i) => (
        <text key={s} x={160 + i * 120} y={170 - s * 1.5} textAnchor="middle" fontSize="11" fill="#fbbf24">{s} %</text>
      ))}
      <text x="60" y="210" fontSize="11" fill="#94a3b8">frequency</text>
      <line x1="60" y1="250" x2="600" y2="250" stroke="#1e293b" strokeDasharray="4 4" />
      <text x="604" y="254" fontSize="10" fill="#94a3b8">50 Hz</text>
      <path
        d="M60 250 H100 q6 18 14 4 t12 -4 H220 q6 22 14 5 t12 -5 H340 q6 26 14 6 t12 -6 H460 q6 30 14 7 t12 -7 H600"
        fill="none" stroke="#22d3ee" strokeWidth="2.5"
      />
      <text x="330" y="292" textAnchor="middle" fontSize="11" fill="#94a3b8">time: each step held until temperatures settle (illustration)</text>
    </svg>
  );
}

function WetStackDrawing() {
  return (
    <svg viewBox="0 0 600 220" className="h-auto w-full" role="img" aria-labelledby="lb-ws-t lb-ws-d">
      <title id="lb-ws-t">{`Light-load running compared with proper loading`}</title>
      <desc id="lb-ws-d">
        Left: an engine run lightly loaded stays cool, so unburnt fuel and soot build up in the exhaust and leak at
        joints as black, oily residue. Right: the same engine properly loaded runs hot enough to burn the fuel cleanly.
      </desc>
      {[{ x: 30, ok: false }, { x: 320, ok: true }].map(({ x, ok }) => (
        <g key={x}>
          <rect x={x} y="80" width="150" height="90" rx="8" fill="#0f172a" stroke={ok ? '#22c55e' : '#f87171'} strokeWidth="2.5" />
          <text x={x + 75} y="118" textAnchor="middle" fontSize="13" fontWeight="bold" fill={ok ? '#22c55e' : '#f87171'}>{ok ? 'PROPER LOAD' : 'LIGHT LOAD'}</text>
          <text x={x + 75} y="138" textAnchor="middle" fontSize="11" fill="#cbd5e1">{ok ? 'hot exhaust, clean burn' : 'cool exhaust'}</text>
          <path d={`M${x + 120} 80 v-40 h60`} stroke="#64748b" strokeWidth="10" fill="none" />
          {ok
            ? [0, 1, 2].map((i) => <circle key={i} cx={x + 200} cy={40 - i * 4} r="5" fill="#cbd5e1" opacity="0.3" className="eims-rise" style={{ animationDelay: `${i * 0.9}s` }} />)
            : [0, 1, 2].map((i) => <circle key={i} cx={x + 200} cy={40 - i * 4} r="7" fill="#1f2937" stroke="#000" className="eims-rise" style={{ animationDelay: `${i * 0.7}s` }} />)}
          {!ok && <path d={`M${x + 125} 60 q2 10 0 18 M${x + 150} 44 q2 10 0 18`} stroke="#111827" strokeWidth="4" fill="none" />}
          {!ok && <text x={x + 75} y="200" textAnchor="middle" fontSize="11" fill="#fca5a5">wet stacking: oily soot at joints</text>}
          {ok && <text x={x + 75} y="200" textAnchor="middle" fontSize="11" fill="#86efac">deposits burnt off over time</text>}
        </g>
      ))}
    </svg>
  );
}

const S: DetailedService = {
  slug: 'load-bank-testing',
  title: 'Generator Load Bank Testing Kenya | EmersonEIMS',
  description:
    'Generator load bank testing in Kenya: stepped load tests, full-rating proof runs, wet-stacking burn-off, commissioning and acceptance tests, with a written test record. Call +254 768 860 665.',
  breadcrumb: 'Load Bank Testing',
  h1: 'Generator Load Bank Testing in Kenya',
  lead:
    'A standby generator that only ever runs on its weekly no-load exercise has never proved it can carry your site. We connect a load bank, take the set up to its rating in steps, record how the engine and alternator behave, and give you a written test record. Our engineers work in Nairobi and across Kenya.',
  serviceName: 'Generator load bank testing',
  serviceTypes: ['Load bank testing', 'Generator commissioning test', 'Generator acceptance test', 'Wet stacking burn-off'],
  explain: [
    {
      id: 'what',
      heading: 'What a load bank test is',
      paras: [
        'A load bank is a portable electrical load: banks of resistor elements, cooled by fans, that turn the generator’s output into heat. Because the load is controlled, it can be raised in measured steps to any point up to the set’s full rating, whatever the building happens to be drawing at the time.',
        'A resistive load bank loads the engine in kilowatts at unity power factor. A resistive-reactive bank also draws reactive power, so the alternator and voltage regulator are tested at a lagging power factor, typically 0.8, which is the basis on which most generator sets are rated in kVA.',
      ],
    },
    {
      id: 'why',
      heading: 'Why sites test with a load bank',
      paras: [
        'Most standby sets in Kenya spend their lives lightly loaded: a weekly run with nothing connected, and real load only during an outage. Problems that only show under load, such as fuel starvation, overheating, a weak injector, a slipping governor or an AVR that cannot hold voltage, are found on the day the mains fails.',
      ],
      bullets: [
        'Proof of capacity: the set carries its rated load for a sustained period, with the readings to show it.',
        'Wet stacking: diesel engines run below about 30 % of their rating do not reach operating temperature, so unburnt fuel and soot collect in the exhaust. A load run burns these deposits off; NFPA 110 asks for monthly exercise at not less than 30 % of nameplate kW for this reason.',
        'Commissioning and acceptance: a new or rebuilt set is proved before it is handed over, including after an engine overhaul or alternator rewind.',
        'Load acceptance: how far voltage and frequency dip when a block of load is applied, and how quickly they recover, which tells you whether the set will pick up your motors and lifts.',
        'Planning: insurers, hospitals, data rooms and banks often ask for a documented load test.',
      ],
    },
  ],
  figures: [
    { id: 'rig', heading: 'The test set-up', drawing: <RigDrawing />, caption: 'The load bank is connected at the generator output or at a test point in the changeover panel; the site stays on the mains throughout.' },
    { id: 'steps', heading: 'How the load is applied', drawing: <StepTestDrawing />, caption: 'Load is raised in steps and held while readings are logged. The brief frequency dip at each step shows how the governor responds. Illustration, not measured data.' },
    { id: 'wet-stacking', heading: 'Wet stacking, and why light-load running harms a diesel', drawing: <WetStackDrawing />, caption: 'Oily black residue at exhaust joints and turbocharger seals is the classic sign of a set that is run too lightly for too long.' },
  ],
  steps: [
    ['Survey and plan', 'We record the set’s rating, its age and service history, and agree where the load bank connects, whether the building must stay on the mains, and what the test must prove.'],
    ['Pre-test checks', 'Oil, coolant, fuel, belts, battery and exhaust are checked before any load is applied, so the test does not damage a set with an existing fault.'],
    ['Connection', 'The load bank is connected by our engineers with correctly rated temporary cables, at the generator output or a test point, with the site isolated from the test circuit.'],
    ['Stepped load test', 'Load is applied in steps, typically 25, 50, 75 and 100 % of the rating, each held until temperatures settle. Voltage, frequency, current on each phase, kW and, with a reactive bank, kVAr are logged with oil pressure, coolant and exhaust temperatures.'],
    ['Transient check', 'Where needed, blocks of load are switched on and off to record the voltage and frequency dip and recovery.'],
    ['Report', 'You receive the readings, what they show, and any faults found, with our recommendations. Any repair is quoted and agreed with you before it is done.'],
  ],
  troubleshootingIntro: 'Faults a load bank test commonly exposes, and what we look at when one appears:',
  troubleshooting: [
    { symptom: 'Frequency falls as load rises and does not recover', causes: 'Fuel restriction (filters, lift pump, air in the fuel), governor or actuator fault, turbocharger or air-intake restriction.', checks: 'Fuel pressure and filter condition, air filter restriction, governor settings and actuator response.' },
    { symptom: 'Voltage sags or swings on load', causes: 'AVR setting or fault, weak excitation, loose sensing wiring, alternator winding problem.', checks: 'AVR sensing and settings, exciter field voltage, winding insulation and resistance.' },
    { symptom: 'Coolant temperature climbs towards shutdown', causes: 'Radiator blocked or fins clogged, slipping fan belt, failed thermostat, low coolant, hot-air recirculation in the enclosure.', checks: 'Radiator air side and coolant side, belt tension, thermostat, air flow path in the room or canopy.' },
    { symptom: 'Black smoke under load', causes: 'Air restriction, turbocharger fault, worn or poor injectors, overfuelling.', checks: 'Air filter and intake, turbocharger boost and play, injector testing.' },
    { symptom: 'Oil pressure drops as the engine warms', causes: 'Worn bearings, diluted or wrong-grade oil, faulty sender.', checks: 'Mechanical gauge comparison, oil condition and level, bearing wear on overhaul.' },
    { symptom: 'Set trips on overload below its rating', causes: 'Protection settings wrong, current transformer ratio set incorrectly, the set derated for altitude or heat.', checks: 'Controller settings against the rating plate, CT ratio, derating for the site conditions.' },
  ],
  safety:
    'A load bank discharges a lot of heat and the cables carry full generator current. Only trained staff connect and operate it, the area is barricaded, the exhaust and hot-air outlets are kept clear, and the test circuit is isolated so the site and the mains are never back-fed.',
  faq: [
    ['How often should a standby generator be load tested?', 'It depends on how the set is used. A set that is regularly run on real load above about 30 % of its rating may need no more than its routine service. A set that only runs on no-load exercise benefits from a load bank run at least once a year, and after any major repair or overhaul. We recommend a schedule for your set after looking at its history.'],
    ['Do we lose power during the test?', 'No. The load bank is a separate load; the building normally stays on the mains for the whole test. If the test has to include the changeover itself, that is planned with you in advance.'],
    ['What is the difference between a resistive and a reactive load bank?', 'A resistive bank loads the engine in kW at unity power factor. A resistive-reactive bank also draws kVAr, so the alternator and AVR are tested at a lagging power factor such as 0.8, closer to how real motor loads behave.'],
    ['Can a load bank test damage my generator?', 'A healthy set is designed to carry its rating. A test can expose a fault that is already there, such as a blocked radiator, which is the point of testing. We do the pre-test checks first and stop the test if a reading goes out of limits.'],
    ['Will the test clear wet stacking?', 'Running at a good load for a sustained period usually burns off the deposits. Heavy, long-standing wet stacking can need more than one run, and an engine that has been glazed by years of light running may need further work.'],
    ['Do you test generators of any make?', 'Yes. Load testing does not depend on the make: we test diesel sets of all common makes, including VOLTKA sets we supply and used sets of other makes.'],
    ['Do you give a written report?', 'Yes. You receive the logged readings, our findings and any recommendations.'],
  ],
  related: [
    ['Generator maintenance and overhaul', '/generators/maintenance'],
    ['Generator repairs', '/services/generator-repairs'],
    ['Generator synchronisation and paralleling', '/services/generator-synchronisation'],
    ['Automatic transfer switches', '/services/ats-changeover'],
    ['Generator overheating: diagnosis guide', '/repair-centre/generators/generator-overheating'],
    ['Excessive smoke: diagnosis guide', '/repair-centre/fuel-systems/generator-excessive-smoke'],
  ],
  tellUs: [
    'Generator make, model and kVA rating (from the rating plate)',
    'Where it is and how it is connected (canopy or room, changeover panel)',
    'What the test must prove: commissioning, annual test, after a repair, wet stacking',
    'Any faults you have seen when it runs on load',
  ],
  whatsappMessage: 'Hello, I would like a generator load bank test.',
};

// The canonical is spelled out here (not only inside serviceMetadata) so check-canonical-inheritance can see
// the page declares its own and does not inherit app/services/layout.tsx's.
export const metadata: Metadata = { ...serviceMetadata(S), alternates: { canonical: `${SITE}/services/load-bank-testing` } };

export default function LoadBankTestingPage() {
  return <DetailedServicePage s={S} />;
}
