/**
 * POWER FACTOR CORRECTION: service page, added 2026-12-15 (owner-approved).
 * Layout and claim rules: components/services/DetailedServicePage.tsx.
 *
 * Facts used (hand-checked in tests/regression/new-service-pages-2026-12-15.test.tsx):
 *   - PF = kW / kVA; kVAr needed = kW x (tan(acos PF1) - tan(acos PF2)).
 *     200 kW, 0.75 -> 0.95: tan 0.8819 -> 0.3287, 110.6 kVAr; kVA 266.7 -> 210.5 (21 % less);
 *     current at 415 V 371 A -> 293 A.
 *   - Detuned reactor tuning frequency = 50 / sqrt(p): 7 % -> 189 Hz, 14 % -> 134 Hz.
 *   - Kenya Power: power factor surcharge below 0.9 for customers billed for demand, the same wording as the
 *     live /blog/power-factor-correction-kenya. No penalty formula is quoted.
 */
import type { Metadata } from 'next';
import DetailedServicePage, { SITE, serviceMetadata, type DetailedService } from '@/components/services/DetailedServicePage';

function TriangleDrawing() {
  // True to scale, 1.5 px per kW and per kVAr: 200 kW = 300 px (x 80 -> 380); 176.4 kVAr = 265 px (y 330 -> 65);
  // 65.7 kVAr after correction = 99 px (y 330 -> 231); capacitors 110.6 kVAr = 166 px (y 65 -> 231).
  // Hypotenuse angles: atan(176.4/200) = 41.4 deg, atan(65.7/200) = 18.2 deg.
  return (
    <svg viewBox="0 0 560 380" className="h-auto w-full" role="img" aria-labelledby="pf-tri-t pf-tri-d">
      <title id="pf-tri-t">{`Power triangle before and after correction`}</title>
      <desc id="pf-tri-d">
        200 kW of real power. At power factor 0.75 the site also draws about 176 kVAr of reactive power and 267 kVA
        in total. A capacitor bank supplying 111 kVAr leaves about 66 kVAr, raising the power factor to 0.95 and
        cutting the total to about 211 kVA.
      </desc>
      <line x1="80" y1="330" x2="380" y2="330" stroke="#22c55e" strokeWidth="4" />
      <text x="230" y="356" textAnchor="middle" fontSize="13" fill="#22c55e">real power 200 kW (does the work)</text>
      <line x1="380" y1="330" x2="380" y2="65" stroke="#f87171" strokeWidth="4" />
      <text x="392" y="110" fontSize="12" fill="#f87171">176 kVAr before</text>
      <line x1="80" y1="330" x2="380" y2="65" stroke="#f87171" strokeWidth="2.5" strokeDasharray="6 5" />
      <text x="190" y="196" fontSize="12" fill="#f87171" transform="rotate(-41.4 190 196)">267 kVA at PF 0.75</text>
      <line x1="380" y1="65" x2="380" y2="231" stroke="#38bdf8" strokeWidth="7" className="eims-flow" />
      <text x="392" y="160" fontSize="12" fill="#38bdf8">−111 kVAr from</text>
      <text x="392" y="176" fontSize="12" fill="#38bdf8">the capacitors</text>
      <text x="392" y="290" fontSize="12" fill="#22d3ee">66 kVAr left</text>
      <line x1="80" y1="330" x2="380" y2="231" stroke="#22d3ee" strokeWidth="3.5" />
      <text x="220" y="300" fontSize="12" fill="#22d3ee" transform="rotate(-18.2 220 300)">211 kVA at PF 0.95</text>
      <text x="80" y="30" fontSize="12" fill="#94a3b8">Same work, about 21 % less kVA and current (drawn to scale)</text>
    </svg>
  );
}

function PanelDrawing() {
  const steps = [0, 1, 2, 3, 4, 5];
  return (
    <svg viewBox="0 0 620 300" className="h-auto w-full" role="img" aria-labelledby="pf-pan-t pf-pan-d">
      <title id="pf-pan-t">{`Automatic power factor correction panel`}</title>
      <desc id="pf-pan-d">
        A current transformer on the incoming supply feeds a power factor controller. The controller switches capacitor
        steps in and out through capacitor-duty contactors, each step protected by fuses and, where harmonics are
        present, fitted with a detuning reactor.
      </desc>
      <line x1="20" y1="50" x2="600" y2="50" stroke="#22d3ee" strokeWidth="6" />
      <text x="24" y="38" fontSize="12" fill="#22d3ee">main busbar from the transformer or Kenya Power intake</text>
      <circle cx="80" cy="50" r="12" fill="none" stroke="#f59e0b" strokeWidth="2.5" />
      <text x="80" y="82" textAnchor="middle" fontSize="11" fill="#f59e0b">CT</text>
      <rect x="40" y="110" width="90" height="70" rx="6" fill="#0f172a" stroke="#f59e0b" />
      <text x="85" y="138" textAnchor="middle" fontSize="11" fill="#e2e8f0">PF controller</text>
      <text x="85" y="160" textAnchor="middle" fontSize="16" fontWeight="bold" fill="#22c55e" className="eims-pulse">0.96</text>
      <line x1="80" y1="62" x2="80" y2="110" stroke="#f59e0b" strokeDasharray="3 3" />
      {steps.map((i) => {
        const x = 180 + i * 70;
        const on = i < 4;
        return (
          <g key={i}>
            <line x1={x} y1="50" x2={x} y2="90" stroke="#94a3b8" strokeWidth="2" />
            <rect x={x - 8} y="90" width="16" height="22" fill="none" stroke="#e2e8f0" />
            <text x={x + 12} y="105" fontSize="9" fill="#94a3b8">fuse</text>
            <line x1={x} y1="112" x2={x} y2="130" stroke="#94a3b8" strokeWidth="2" />
            <line x1={x - 10} y1="130" x2={x + 10} y2={on ? 130 : 122} stroke={on ? '#22c55e' : '#64748b'} strokeWidth="3" />
            <line x1={x} y1="134" x2={x} y2="150" stroke="#94a3b8" strokeWidth="2" />
            <path d={`M${x} 150 q8 5 0 10 q8 5 0 10 q8 5 0 10`} fill="none" stroke="#a78bfa" strokeWidth="2" />
            <line x1={x} y1="180" x2={x} y2="196" stroke="#94a3b8" strokeWidth="2" />
            <line x1={x - 14} y1="196" x2={x + 14} y2="196" stroke="#38bdf8" strokeWidth="3" />
            <line x1={x - 14} y1="204" x2={x + 14} y2="204" stroke="#38bdf8" strokeWidth="3" />
            <text x={x} y="226" textAnchor="middle" fontSize="10" fill={on ? '#22c55e' : '#64748b'}>{on ? 'in' : 'out'}</text>
            {on && <line x1={x} y1="50" x2={x} y2="90" stroke="#22d3ee" strokeWidth="2" className="eims-flow" />}
          </g>
        );
      })}
      <line x1="130" y1="145" x2="166" y2="128" stroke="#f59e0b" strokeDasharray="3 3" />
      <text x="180" y="250" fontSize="11" fill="#a78bfa">detuning reactor (where harmonics are present)</text>
      <text x="180" y="268" fontSize="11" fill="#38bdf8">capacitor step</text>
      <text x="180" y="286" fontSize="11" fill="#94a3b8">steps switched in as the load demands, out as it falls</text>
    </svg>
  );
}

const S: DetailedService = {
  slug: 'power-factor-correction',
  title: 'Power Factor Correction Kenya | EmersonEIMS',
  description:
    'Power factor correction in Kenya: site measurement, capacitor bank sizing, automatic PFC panels, detuned banks for harmonics, repair of failed banks, and removal of the low power factor surcharge. Call +254 768 860 665.',
  breadcrumb: 'Power Factor Correction',
  h1: 'Power Factor Correction in Kenya',
  lead:
    'If your Kenya Power bill carries a power factor surcharge, or your transformer, cables or generator are running hotter than the load seems to justify, low power factor is a likely cause. We measure it, size the correction, and supply, install and maintain automatic capacitor banks, including detuned banks for sites with drives and UPS systems.',
  serviceName: 'Power factor correction',
  serviceTypes: ['Power factor correction', 'Capacitor bank installation', 'Automatic PFC panel', 'Detuned capacitor bank', 'Capacitor bank repair'],
  explain: [
    {
      id: 'what',
      heading: 'What power factor is',
      paras: [
        'Motors, transformers and fluorescent ballasts draw two kinds of current: the part that does work, measured in kilowatts (kW), and a reactive part, measured in kVAr, that only builds their magnetic fields. Together they make up the apparent power in kVA. Power factor is kW divided by kVA: 1.0 means all of the current does work; 0.75 means a quarter more current flows than the work requires.',
        'That extra current heats every cable, switch and transformer between the meter and the motor, and it counts against the kVA capacity of your supply and your generator.',
      ],
    },
    {
      id: 'kenya',
      heading: 'Power factor and your Kenya Power bill',
      paras: [
        'For customers billed for demand, Kenya Power applies a power factor surcharge when the average power factor falls below 0.9, under the tariff approved by EPRA. Maximum demand is also billed in kVA, so a poor power factor raises the demand charge for the same work.',
        'A correctly sized capacitor bank supplies the reactive power on site, so it no longer comes through the meter. The payback is simply the installed cost of the bank divided by the surcharge and demand charges it removes in a year; we work it out from your own bills. The background is in our guide to power factor correction.',
      ],
    },
    {
      id: 'sizing',
      heading: 'How a capacitor bank is sized: a worked example',
      paras: [
        'The reactive power needed is kW × (tan φ before − tan φ after), where φ is the angle whose cosine is the power factor.',
        'A site drawing 200 kW at power factor 0.75 takes 266.7 kVA. Raising it to 0.95 needs 200 × (0.8819 − 0.3287) = 110.6 kVAr of capacitors. The site then takes 210.5 kVA, about 21 % less, and at 415 V the current falls from about 371 A to about 293 A for the same work.',
        'On a real site the sizing comes from logged measurements over a working week, not a single reading, because the load and power factor change through the day. The bank is then split into steps so it can follow the load.',
      ],
    },
    {
      id: 'harmonics',
      heading: 'Harmonics, drives and detuned banks',
      paras: [
        'Variable speed drives, UPS systems, LED lighting and computers distort the current waveform with harmonics. Plain capacitors on such a site can resonate with the supply transformer at one of those harmonics: the capacitors overheat, fuses blow, and voltage distortion gets worse. A detuned bank puts a reactor in series with each step, tuning it below the harmonics present: a 7 % reactor tunes a step to 189 Hz on a 50 Hz supply, a 14 % reactor to about 134 Hz.',
        'We measure harmonic distortion before choosing a plain or detuned design. Where harmonics are severe, an active harmonic filter may be the better answer, and we will say so.',
      ],
    },
    {
      id: 'generator',
      heading: 'Capacitor banks and generators',
      paras: [
        'A capacitor bank that suits the mains can harm a generator. When the site load is light, the bank can push the generator into a leading power factor, which an alternator handles poorly: the AVR loses control and the voltage can rise. Automatic banks should be switched out, or held to a safe number of steps, while the generator supplies the site. We wire that interlock from the changeover panel.',
      ],
    },
  ],
  figures: [
    { id: 'triangle', heading: 'The power triangle', drawing: <TriangleDrawing />, caption: 'The worked example above, drawn to scale: the capacitors cancel most of the reactive power, so the kVA the supply must carry falls for the same kW of work.' },
    { id: 'panel', heading: 'Inside an automatic power factor correction panel', drawing: <PanelDrawing />, caption: 'The controller reads the power factor through a current transformer and switches capacitor steps in and out to hold its target, typically about 0.95.' },
  ],
  steps: [
    ['Bills and survey', 'We read your recent Kenya Power bills for power factor, surcharge and demand, and record the main loads, the transformer and any generator.'],
    ['Measurement', 'A power quality analyser logs kW, kVAr, power factor and harmonic distortion at the intake, ideally over a working week.'],
    ['Design', 'Bank size, number of steps, plain or detuned, and the connection point are chosen from the measurements, with the generator interlock where a generator supplies the site.'],
    ['Supply and installation', 'The panel is installed with correctly rated cable and protection, and connected to a current transformer on the incoming supply.'],
    ['Commissioning', 'The controller is set up, each step is proved in and out, and the power factor, currents and temperatures are checked on load.'],
    ['Maintenance', 'Capacitors lose capacitance with age and heat. We check step currents, capacitance, contactors, fuses, fans and connections, usually yearly, and replace failing steps.'],
  ],
  troubleshootingIntro: 'Faults we find on existing power factor correction panels:',
  troubleshooting: [
    { symptom: 'Surcharge still on the bill after a bank was fitted', causes: 'Bank undersized, steps failed or fuses blown, controller set to the wrong target, CT in the wrong place or wrong polarity.', checks: 'Step currents against nameplate, controller settings, CT position on the incoming supply and its polarity.' },
    { symptom: 'Capacitors bulging, leaking or hot', causes: 'Harmonic overload or resonance, high ambient temperature, end of life, overvoltage.', checks: 'Harmonic distortion measurement, panel ventilation and fans, supply voltage, capacitor capacitance.' },
    { symptom: 'Fuses on a step blow repeatedly', causes: 'Failed capacitor, harmonic resonance, contactor without inrush limiting, loose connection.', checks: 'Capacitance of each can, contactor type (capacitor duty), torque on terminals, harmonic levels.' },
    { symptom: 'Controller hunting: steps switching in and out constantly', causes: 'Step too large for the load, switching delay set too short, CT signal unstable.', checks: 'Step sizes against the load profile, controller delay and target settings, CT wiring.' },
    { symptom: 'Power factor reads leading (capacitive) at night or weekends', causes: 'Fixed capacitors left on with little load, controller not switching steps out.', checks: 'Fixed compensation on motors or transformer, controller operation at light load.' },
    { symptom: 'Generator voltage rises or trips when it takes the load', causes: 'Capacitor bank left connected on generator supply.', checks: 'Interlock from the changeover panel, steps allowed on generator.' },
  ],
  safety:
    'Capacitors hold their charge after they are switched off. Before any work, the bank is isolated, left for the discharge time marked on the panel, and each capacitor is proved dead and shorted to earth with a discharge tool.',
  makes:
    'We supply and fit capacitor banks, power factor controllers and capacitor-duty contactors from established makes, including ABB equipment, chosen for the voltage, harmonics and ambient temperature of the site.',
  faq: [
    ['What power factor should we aim for?', 'For most sites about 0.95 is the right target: comfortably above the 0.9 threshold in the tariff, without the risk of over-correcting into a leading power factor at light load.'],
    ['How much will we save?', 'It depends on your bills. The saving is the power factor surcharge plus the reduction in kVA demand charge. We calculate it from your own recent bills before you decide.'],
    ['Do we need an automatic bank, or will fixed capacitors do?', 'Fixed capacitors suit a single large motor that runs whenever the site runs. Most sites have a changing load and need an automatic bank that switches steps in and out to follow it.'],
    ['Does power factor correction reduce our kWh?', 'Not directly: the kWh of work stays the same. It removes the surcharge, lowers the kVA demand charge and reduces losses in your own cables and transformer, which saves a little energy as well.'],
    ['Why did our old capacitor bank fail?', 'The most common causes are harmonics from drives and UPS systems, heat in a poorly ventilated panel, and age. We measure harmonics before replacing a bank, so the new one does not fail the same way.'],
    ['Can capacitors damage our generator?', 'They can if they stay connected when the generator supplies a lightly loaded site. We interlock the bank with the changeover panel so that does not happen.'],
  ],
  related: [
    ['Power factor correction: the guide', '/blog/power-factor-correction-kenya'],
    ['Distribution boards and panels', '/services/distribution-boards'],
    ['High voltage, transformers and RMU', '/solutions/high-voltage'],
    ['Motor rewinding and repair', '/services/motor-rewinding'],
    ['Power quality analyser: how it is used', '/repair-centre/measurements/power-quality-analyser'],
    ['VFD and drive fault diagnosis', '/repair-centre/industrial-electronics/vfd-drive-fault-diagnosis'],
  ],
  tellUs: [
    'Your last three to six Kenya Power bills (a photograph of each is enough)',
    'Transformer size, or supply size if you are on a Kenya Power transformer',
    'Main loads: motors, drives, chillers, UPS systems',
    'Any existing capacitor bank and what it is doing',
    'Whether a generator supplies the site during outages',
  ],
  whatsappMessage: 'Hello, I need help with power factor correction.',
};

// The canonical is spelled out here (not only inside serviceMetadata) so check-canonical-inheritance can see
// the page declares its own and does not inherit app/services/layout.tsx's.
export const metadata: Metadata = { ...serviceMetadata(S), alternates: { canonical: `${SITE}/services/power-factor-correction` } };

export default function PowerFactorCorrectionPage() {
  return <DetailedServicePage s={S} />;
}
