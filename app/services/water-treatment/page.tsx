/**
 * WATER TREATMENT SYSTEMS: service page, added 2026-12-15 (owner-approved).
 * Layout and claim rules: components/services/DetailedServicePage.tsx.
 *
 * Limits quoted are the TREATED potable water column of EAS 12:2014 (Potable water - Specification), which
 * Kenya applies as KS EAS 12:2014: pH 6.5-8.5; turbidity 5 NTU; colour 15 TCU; TDS 700 mg/L; total hardness
 * 300 mg/L as CaCO3; iron 0.3 mg/L; manganese 0.1 mg/L; fluoride 1.5 mg/L; nitrate 45 mg/L as NO3;
 * E. coli and coliforms absent; residual free chlorine 0.2-0.5 mg/L. Hand-checked against the standard text
 * on 2026-12-15 (tests/regression/new-service-pages-2026-12-15.test.tsx pins them).
 * The standard is described, never cited by publisher name on screen beyond its own number.
 */
import type { Metadata } from 'next';
import DetailedServicePage, { SITE, serviceMetadata, type DetailedService } from '@/components/services/DetailedServicePage';
import { EAS12_TREATED } from '@/lib/services/eas12';

function LimitsTable() {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-700">
      <table className="w-full min-w-[560px] text-left text-sm">
        <caption className="p-3 text-left text-slate-400">Selected limits for treated drinking water, KS EAS 12:2014</caption>
        <thead className="bg-slate-900 text-amber-300">
          <tr><th scope="col" className="p-3">Parameter</th><th scope="col" className="p-3">Limit</th><th scope="col" className="p-3">Why it matters</th></tr>
        </thead>
        <tbody>
          {EAS12_TREATED.map(([k, v, why]) => (
            <tr key={k} className="border-t border-slate-800 align-top">
              <th scope="row" className="p-3 font-semibold text-white">{k}</th>
              <td className="p-3 text-emerald-300">{v}</td>
              <td className="p-3 text-slate-300">{why}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TrainDrawing() {
  const stages: ReadonlyArray<readonly [string, string, string]> = [
    ['Borehole', 'pump', '#94a3b8'],
    ['Sediment', 'filter', '#f59e0b'],
    ['Iron', 'removal', '#fb923c'],
    ['Carbon', 'filter', '#a3a3a3'],
    ['Softener', 'or RO', '#a78bfa'],
    ['UV', 'disinfection', '#38bdf8'],
    ['Storage', 'tank', '#22c55e'],
  ];
  return (
    <svg viewBox="0 0 700 230" className="h-auto w-full" role="img" aria-labelledby="wt-train-t wt-train-d">
      <title id="wt-train-t">{`A typical borehole water treatment train`}</title>
      <desc id="wt-train-d">
        Water flows from the borehole pump through a sediment filter, iron removal, an activated carbon filter, a
        softener or reverse osmosis unit, and ultraviolet disinfection into a storage tank. Only the stages the water
        test shows are needed are fitted.
      </desc>
      <line x1="40" y1="110" x2="660" y2="110" stroke="#1e3a5f" strokeWidth="10" />
      <line x1="40" y1="110" x2="660" y2="110" stroke="#38bdf8" strokeWidth="4" className="eims-flow" />
      {stages.map(([a, b, c], i) => {
        const x = 40 + i * 103;
        return (
          <g key={a}>
            <rect x={x - 32} y="60" width="64" height="100" rx={i === 6 ? 4 : 30} fill="#0f172a" stroke={c} strokeWidth="2.5" />
            {i === 5 && <rect x={x - 8} y="72" width="16" height="76" rx="6" fill="#38bdf8" opacity="0.6" className="eims-pulse" />}
            <text x={x} y="186" textAnchor="middle" fontSize="12" fill="#e2e8f0">{a}</text>
            <text x={x} y="202" textAnchor="middle" fontSize="11" fill="#94a3b8">{b}</text>
          </g>
        );
      })}
      <text x="350" y="34" textAnchor="middle" fontSize="12" fill="#94a3b8">only the stages your water test calls for are fitted</text>
    </svg>
  );
}

function RoDrawing() {
  return (
    <svg viewBox="0 0 600 240" className="h-auto w-full" role="img" aria-labelledby="wt-ro-t wt-ro-d">
      <title id="wt-ro-t">{`How reverse osmosis works`}</title>
      <desc id="wt-ro-d">
        A high-pressure pump pushes feed water along a membrane. Water passes through the membrane as clean permeate;
        most dissolved salts, fluoride and hardness stay behind and leave as a concentrated reject stream, which must be
        disposed of properly.
      </desc>
      <rect x="40" y="90" width="80" height="60" rx="8" fill="#0f172a" stroke="#f59e0b" strokeWidth="2.5" />
      <text x="80" y="125" textAnchor="middle" fontSize="11" fill="#fbbf24">HP pump</text>
      <line x1="0" y1="120" x2="40" y2="120" stroke="#94a3b8" strokeWidth="4" />
      <rect x="160" y="70" width="300" height="100" rx="50" fill="#0b1220" stroke="#a78bfa" strokeWidth="2.5" />
      <line x1="180" y1="120" x2="440" y2="120" stroke="#a78bfa" strokeWidth="2" strokeDasharray="2 4" />
      <text x="310" y="62" textAnchor="middle" fontSize="11" fill="#c4b5fd">membrane</text>
      <line x1="120" y1="100" x2="460" y2="100" stroke="#94a3b8" strokeWidth="3" className="eims-flow" />
      {[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={200 + i * 55} cy="100" r="3" fill="#fb923c" />)}
      {[0, 1, 2, 3].map((i) => <path key={i} d={`M${220 + i * 60} 104 v26`} stroke="#38bdf8" strokeWidth="2" className="eims-flow" />)}
      <line x1="180" y1="140" x2="560" y2="140" stroke="#38bdf8" strokeWidth="4" className="eims-flow" />
      <text x="560" y="164" textAnchor="end" fontSize="11" fill="#38bdf8">permeate: clean water</text>
      <path d="M460 100 H540 V60" stroke="#fb923c" strokeWidth="4" fill="none" className="eims-flow-slow" />
      <text x="470" y="50" fontSize="11" fill="#fdba74">reject: concentrated salts</text>
      <text x="300" y="210" textAnchor="middle" fontSize="11" fill="#94a3b8">removes most dissolved salts, fluoride and hardness; not a substitute for disinfection</text>
    </svg>
  );
}

const S: DetailedService = {
  slug: 'water-treatment',
  title: 'Water Treatment Systems Kenya | EmersonEIMS',
  description:
    'Water treatment in Kenya: borehole water tested and treated for iron, hardness, fluoride, salinity and bacteria with filters, softeners, RO and UV. Call +254 768 860 665.',
  breadcrumb: 'Water Treatment',
  h1: 'Water Treatment Systems in Kenya',
  lead:
    'Borehole and municipal water in Kenya often needs treatment before it is safe to drink or kind to your pipes, boilers and equipment. We start from a laboratory analysis of your water, design the treatment that the results call for, and supply, install, commission and maintain it, with the pumps and pressure systems that feed it.',
  serviceName: 'Water treatment systems',
  serviceTypes: ['Water treatment', 'Borehole water treatment', 'Reverse osmosis', 'Water softener', 'Iron removal filter', 'UV disinfection', 'Defluoridation'],
  explain: [
    {
      id: 'problems',
      heading: 'Common water problems in Kenya',
      paras: [
        'What your water needs depends on where it comes from. A borehole in the Rift Valley may be high in fluoride; one near the coast or in the north may be salty; many boreholes carry iron and manganese that stain and clog; surface and shallow-well water often carries bacteria; and hard water scales pipes, boilers and solar water heaters everywhere.',
        'Guessing is expensive: a softener does nothing for fluoride, and reverse osmosis on water that only needs iron removal wastes water and money. So every design starts with a laboratory test of your water.',
      ],
    },
    {
      id: 'standard',
      heading: 'The drinking water standard',
      paras: [
        'Kenya’s drinking water specification, KS EAS 12:2014, sets the limits for treated potable water. The parameters that most often decide the treatment are listed below. Your test results are compared with these limits, and the treatment is designed to bring each one inside them.',
      ],
    },
    {
      id: 'methods',
      heading: 'Treatment methods we use',
      paras: [],
      bullets: [
        'Sediment and multimedia filtration: removes sand, silt and turbidity, and protects everything downstream.',
        'Iron and manganese removal: oxidation followed by filtration through a catalytic media bed, with automatic backwashing.',
        'Activated carbon: removes chlorine, taste, odour and many organic compounds.',
        'Water softening: ion exchange removes hardness to stop scale; it does not make salty water fresh.',
        'Reverse osmosis: removes most dissolved salts, fluoride, nitrate and hardness; used for brackish boreholes and high-fluoride water. Its reject water must be disposed of properly.',
        'Defluoridation: reverse osmosis, or adsorption media such as activated alumina or bone char, chosen by the fluoride level and the volume needed.',
        'Disinfection: ultraviolet lamps for point-of-use and small systems, and chlorine dosing where water is stored and piped and a residual is needed.',
      ],
    },
    {
      id: 'sizing',
      heading: 'How a system is sized',
      paras: [
        'The plant is sized from your daily water use and the peak flow, the water analysis, and how the water is stored and distributed. Reverse osmosis systems are sized for the clean water you need, allowing for the share of the feed that leaves as reject. The borehole pump and any booster pump are checked so the treatment receives the pressure and flow it was designed for.',
      ],
    },
  ],
  figures: [
    { id: 'train', heading: 'A borehole treatment train', drawing: <TrainDrawing />, caption: 'Stages are added in the order that protects each one: sediment first, then iron, then the stages that need clean water to last.' },
    { id: 'ro', heading: 'How reverse osmosis works', drawing: <RoDrawing />, caption: 'Pressure forces water through the membrane, leaving most dissolved salts behind in the reject stream.' },
    { id: 'limits', heading: 'Limits your treated water must meet', drawing: <LimitsTable />, caption: 'From the treated potable water column of KS EAS 12:2014. The full standard covers many more parameters; your laboratory report is checked against all that apply.' },
  ],
  steps: [
    ['Water test', 'A sample is taken correctly, in clean bottles, and analysed by a laboratory for the parameters that matter for your source and use.'],
    ['Design', 'The results are compared with the standard, and the treatment, flow, storage and pumps are designed to bring every parameter inside its limit.'],
    ['Supply and installation', 'Vessels, membranes, lamps, dosing pumps, pipework and controls are installed with bypass and sampling points for maintenance.'],
    ['Commissioning', 'Media are conditioned, membranes flushed, dosing set, and the treated water re-tested to prove it meets the standard.'],
    ['Maintenance', 'Filter backwash checks, salt and chemical refills, cartridge and UV lamp replacement, membrane cleaning, and periodic re-testing.'],
  ],
  troubleshootingIntro: 'Faults we find on existing treatment systems:',
  troubleshooting: [
    { symptom: 'Orange or brown water returns after treatment', causes: 'Iron filter not backwashing, media exhausted, oxidation stage failed, flow beyond the filter rating.', checks: 'Backwash valve and timer, media condition, oxidiser dose, flow rate.' },
    { symptom: 'Hard water again (scale, soap will not lather)', causes: 'Softener out of salt, regeneration not happening, resin fouled by iron, bypass left open.', checks: 'Salt level, brine draw, regeneration settings, resin condition, bypass valve.' },
    { symptom: 'Reverse osmosis output falling', causes: 'Membrane fouled or scaled, pre-filters blocked, low feed pressure, cold water.', checks: 'Pressure before and after the pre-filters and membranes, cartridge condition, membrane cleaning or replacement.' },
    { symptom: 'Reverse osmosis water tastes salty', causes: 'Membrane damaged or worn, O-ring bypass, recovery set too high.', checks: 'Conductivity of feed and permeate, membrane and seals, recovery setting.' },
    { symptom: 'Bacteria found after treatment', causes: 'UV lamp expired or sleeve dirty, chlorine dose too low, contamination after treatment in tanks or pipes.', checks: 'UV lamp hours and sleeve, chlorine residual, tank hygiene, sampling point.' },
    { symptom: 'Low pressure at taps', causes: 'Blocked filter or cartridge, undersized treatment for the flow, booster pump fault.', checks: 'Pressure drop across each stage, flow against design, booster pump and pressure vessel.' },
  ],
  safety:
    'Chlorine and cleaning chemicals are handled with protective equipment and stored apart. Water is only declared fit to drink after the treated water has been tested; a treatment system is not a reason to stop testing.',
  faq: [
    ['How do I know what my water needs?', 'From a laboratory test. We take the sample correctly and design from the results; we do not sell equipment before the water has been tested.'],
    ['Will a softener make salty borehole water drinkable?', 'No. A softener removes hardness, not salt. Salty (brackish) water needs reverse osmosis.'],
    ['Our borehole water is high in fluoride. What works?', 'Reverse osmosis removes fluoride well; adsorption media such as activated alumina or bone char also work for smaller volumes. The choice depends on the fluoride level, the volume you need and the other parameters in the test.'],
    ['How much water does reverse osmosis waste?', 'Part of the feed always leaves as reject carrying the salts. How much depends on the water and the design; we design to keep the reject reasonable and plan for its disposal.'],
    ['Do I still need to boil or chlorinate treated water?', 'A properly designed system with disinfection produces safe water, but only regular testing proves it. Water stored in tanks can be re-contaminated, which is why piped systems keep a chlorine residual.'],
    ['Can you maintain a system someone else installed?', 'Yes. We service and repair existing systems, and re-test the water to check what they are actually achieving.'],
  ],
  related: [
    ['Borehole pump installation and repair', '/services/borehole-pumps'],
    ['Borehole drilling: technical guide', '/services/borehole-drilling'],
    ['AquaScan Pro groundwater screening', '/aquascan-pro-v3'],
    ['Plumbing and water systems', '/services/plumbing'],
    ['Solar installation', '/services/solar-energy'],
    ['Borehole pump selection guide', '/blog/borehole-pump-selection-kenya'],
  ],
  tellUs: [
    'Where the water comes from: borehole, well, municipal supply, rainwater',
    'Any recent water test results',
    'What you see: colour, staining, taste, scale, illness',
    'How much water you use a day, and what for',
    'How the water is stored and pumped now',
  ],
  whatsappMessage: 'Hello, I need help with water treatment.',
};

// The canonical is spelled out here (not only inside serviceMetadata) so check-canonical-inheritance can see
// the page declares its own and does not inherit app/services/layout.tsx's.
export const metadata: Metadata = { ...serviceMetadata(S), alternates: { canonical: `${SITE}/services/water-treatment` } };

export default function WaterTreatmentPage() {
  return <DetailedServicePage s={S} />;
}
