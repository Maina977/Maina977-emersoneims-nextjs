/*
 * Server-rendered guides for the Solar & UPS hub (2026-12-06): /hub, /hub/ups-lab and /hub/solar-ups.
 *
 * Facts from components/hub/UpsLabClient.tsx (compute(), UPS_LIMITS_NOTE), lib/hub/upsMath.ts,
 * components/hub/SolarUpsClient.tsx and, for the /hub tool list, a reading of every
 * components/hub/*Client.tsx. The /hub list names only the sub-tools that take your inputs and
 * compute from them (or, for Learning Mode, the Documentation Pack, the Library and the Abuse guide,
 * do what they say). Updated 2026-12-06 after the hub fix (audit C1-C7, M1-M12): the Verifier,
 * Quotation Audit, Installation, Diagnostics, Maintenance, Library and Abuse pages now work from the
 * user's inputs or published content and are listed; the new calculators on /hub/solar-ups are
 * described. Product Intelligence stays out of this list (separately rewritten, not re-reviewed here).
 */
import { SalesCta } from '@/components/generators/sales/SalesShared';
import { UPS_RUNTIME_DOD } from '@/lib/hub/upsMath';
import { GRID_CO2_KG_PER_KWH } from '@/lib/solar/sizing';
import { GuideCards, GuideFaqs, GuideLinks, GuideList, GuideSection, GuideSteps, type GuideFaq } from './GuideBlocks';

const pct = (x: number) => `${Math.round(x * 100)} %`;

/** Owner-confirmed repair policy (2026-12-06). No number of days is promised. */
const REPAIR_POLICY = 'We confirm the repair cost and turnaround time with you before work starts.';

const UPS_SERVICE_LINKS = [
  { href: '/services/ups-systems', label: 'UPS systems', text: 'Sizing, supply, installation and maintenance of UPS and battery backup.' },
  { href: '/repair-centre/ups', label: 'UPS repair', text: `Battery, bypass and inverter faults diagnosed in our repair centre. ${REPAIR_POLICY}` },
  { href: '/services/solar-energy', label: 'Solar installation', text: 'Solar and battery systems that keep critical loads running through long outages.' },
  { href: '/services/solar-inverters', label: 'Solar inverters', text: 'Inverter selection, installation and repair.' },
] as const;

/* ───────────────────────────── /hub ───────────────────────────── */

const HUB_FAQS: GuideFaq[] = [
  {
    q: 'What size UPS or inverter do I need?',
    a: 'Add up the watts of everything it must run, allow for the start-up surge of fridges, pumps and motors, and keep the load well under the rating. The Smart Sizing simulator and the UPS Lab do this with your own loads and show how long the battery lasts.',
  },
  {
    q: 'Are the hub tools free?',
    a: 'Yes. They run in your browser with no sign-up. Some pages show sample data to explain what a reading means; those pages are labelled “Demo data” or “sample”.',
  },
  {
    q: 'Can the tools replace a site survey?',
    a: 'No. They help you ask the right questions and check a proposal. Earthing, cable routes, ventilation and the actual loads are confirmed on site.',
  },
  {
    q: 'Do you repair UPS units and inverters?',
    a: `Yes, in our repair centre and on site. ${REPAIR_POLICY}`,
  },
];

export function HubLandingGuide() {
  return (
    <div className="mt-10 text-gray-300">
      <GuideSection
        id="about-hub"
        eyebrow="About the hub"
        title="Free tools for sizing a UPS, inverter, battery and generator"
        lead={
          <>
            <p>
              The Solar &amp; UPS Intelligence Hub is a set of free engineering tools from EmersonEIMS for anyone choosing,
              checking or looking after backup power: homeowners, facility managers, procurement teams and installers. It
              covers UPS and inverter sizing, battery bank and cable sizing, battery runtime, generator sizing with
              derating, checks on a quotation you have been given, lifecycle cost, power quality and battery-room safety.
            </p>
            <p className="mt-3">
              The tools work from the numbers you enter. Where a page uses sample data to show how a reading looks, it is
              labelled. Results are guidance for planning and checking quotations, not a design signed off for your site.
            </p>
          </>
        }
      >
        <GuideLinks
          items={[
            { href: '/hub/simulator', label: 'Smart Sizing simulator', text: 'Enter altitude, temperature, loads and backup time to size a generator (with site derating from the ISO 3046-1 reference conditions of 25 °C and 100 kPa; the derating rates are stated assumptions), its fuel use, the UPS and the battery. The diagram is computed from your inputs, and the charge controller, inverter and battery checks feed the verdict.' },
            { href: '/hub/verifier', label: 'Combination Verifier', text: 'Enter your appliances and the lines of the quote you were given. It checks inverter kW and surge (kVA ratings × the power factor you set), battery voltage against the inverter, the BMS on lithium batteries, night-time energy and solar output, then shows the sizes your loads need and the cost over time from your own prices.' },
            { href: '/hub/quote-audit', label: 'Quotation Audit', text: 'Paste or type a supplier’s quotation. Each line is checked: generator kVA and kW against your load, cable rating against the current it carries, breaker and changeover ratings, battery and inverter voltages, missing items and vague wording. Export the audit to PDF or Excel.' },
            { href: '/hub/ups-lab', label: 'UPS Lab', text: 'Pick one of eight example UPS classes, or enter your own unit’s VA and W from its data sheet, add loads, then see the kW, kVA and surge checks, headroom, battery runtime and alarms calculated from your inputs.' },
            { href: '/hub/solar-ups', label: 'Solar and UPS calculators', text: 'Battery bank size and series/parallel layout, inverter size with motor starting, battery-to-inverter cable and fuse, battery or UPS runtime with the Peukert correction, and diesel saved by adding solar to a generator.' },
            { href: '/hub/installation', label: 'Installation Visualizer', text: 'Example single-line diagrams for a home, an SME and a small data centre, with the battery cable and fuse calculated for each, and what to ask about earthing and surge protection.' },
            { href: '/hub/lifecycle', label: 'Lifecycle cost calculator', text: 'Compares the discounted cost (NPV) of grid-only, grid-plus-diesel and solar-battery supply from your own tariff, fuel, capital cost and discount rate, with battery and inverter replacements, PV degradation, payback and IRR.' },
            { href: '/hub/power-quality', label: 'Power quality check', text: 'Enter meter readings of voltage, frequency and harmonic distortion for a spot check against EN 50160 and IEEE 519-2022: at low voltage 5 % for one harmonic and 8 % in total; current distortion (TDD) needs the short-circuit and maximum-demand currents.' },
            { href: '/hub/safety', label: 'Battery-room safety', text: 'Enter the battery chemistry, size, room volume and protections for a fire-safety screening score, ventilation estimate and list of risks.' },
            { href: '/hub/doc-pack', label: 'Documentation pack', text: 'Fill in project details to print an installation and commissioning pack: diagram notes, checklist, test record and sign-off.' },
            { href: '/hub/authenticity', label: 'Authenticity checklist', text: 'A pass/fail checklist for checking that a battery, inverter, panel or UPS matches its paperwork: serials, documents, labels and seals. No score and no brand ratings.' },
            { href: '/hub/maintenance', label: 'Maintenance planner', text: 'An editable task list with intervals for each battery chemistry and the inverter; generator service intervals are taken from the maker’s manual.' },
            { href: '/hub/diagnostics', label: 'Service tracker and fault guides', text: 'Enter your last service dates to see what is due, and follow step-by-step guides for common solar, UPS and inverter faults.' },
            { href: '/hub/library', label: 'Repair guide library', text: 'Our published repair guides for solar, UPS and inverter faults, in one searchable list.' },
            { href: '/hub/abuse', label: 'Misuse guide', text: 'What deep discharge, bypassed protection and running on low voltage do to batteries and equipment, in plain terms.' },
            { href: '/hub/learn', label: 'Learning mode', text: 'Short key-point lessons for buyers and engineers, each linked to the matching tool, with progress saved in your browser.' },
          ]}
        />
      </GuideSection>

      <GuideSection id="order" eyebrow="Where to start" title="Using the tools in order" tone="raised">
        <GuideSteps
          steps={[
            ['Size first', 'List the loads that must keep running and for how long. Start with the simulator for a whole site, or the UPS Lab for an IT room or office.'],
            ['Test the edge cases', 'Add the fridge, pump or air-conditioner that starts with a surge, and see whether the UPS or inverter still copes.'],
            ['Compare the options over time', 'Use the lifecycle calculator with your real tariff and diesel price. The cheapest to buy is rarely the cheapest to own.'],
            ['Check what you are offered', 'Put the quote through the Combination Verifier and the Quotation Audit before you pay. Run the authenticity checklist on delivered equipment, and use the safety screen before batteries go into a small room.'],
            ['Keep a record', 'Print the documentation pack at commissioning so the next technician knows what was installed and how it tested.'],
          ]}
        />
      </GuideSection>

      <GuideSection id="method-hub" eyebrow="Method" title="What the sizing tools assume">
        <GuideList
          items={[
            'Generator derating in the simulator: 3 % for every 300 m above 1,000 m and 2 % for every 5 °C above 25 °C, capped at 35 % (typical maker rates, used as stated assumptions; ISO 3046-1 sets the 25 °C, 100 kPa reference conditions). A set in Nairobi (about 1,700 m) loses capacity before any load is connected.',
            `UPS runtime: battery watt-hours × ${pct(UPS_RUNTIME_DOD)} usable depth × UPS efficiency ÷ load watts. This ignores the faster drain at high load, so real runtime near full load is shorter.`,
            'Lifecycle cost: each year’s cash flow discounted at the rate you enter, with tariff and fuel prices escalated each year, maintenance as a percentage of capital cost, battery and inverter replacements at the life and cost you enter, and PV output falling 0.5 % a year (editable). Payback and IRR are against grid only.',
            'Quote checks: a generator’s kW is its kVA × 0.8; its full-load current at 400 V is kVA × 1000 ÷ (√3 × 400), so a 250 kVA set gives 361 A. Cable ratings come from the IEC 60364-5-52 tables with a temperature correction, or from the cable maker’s figure you enter. A breaker must sit between the design current and the cable rating.',
            'Battery cable: current = inverter kW ÷ (battery voltage × efficiency). A 5 kW inverter on 48 V draws about 116 A, so it needs a 160 A fuse and, over a 3 m run, 70 mm² copper, not 10 mm².',
            'Prices: the tools never invent a price. Where a quoted panel, lithium battery or hybrid inverter matches a sourced, dated market reference, its indicative range is shown with the source.',
            'Battery rooms: lead-acid air flow uses the IEC 62485-2 formula, Q = 0.05 × cells × Igas × capacity × 10⁻³ m³/h, with the float-charge gas current (1 mA/Ah sealed, 5 mA/Ah vented) unless you enter the maker’s boost figure; natural-vent openings are 28 × Q cm² each. The room’s own air changes are an assumption.',
          ]}
        />
      </GuideSection>

      <GuideSection id="limits-hub" eyebrow="Limits" title="When to call an engineer" tone="raised">
        <GuideList
          warn
          items={[
            'A UPS or inverter that alarms, beeps continuously, runs on battery with mains present, or smells hot.',
            'Swollen, leaking or hot batteries: switch off and keep clear.',
            'Data rooms, hospitals and other loads where a few seconds without power costs money or puts people at risk.',
            'Any connection to the KPLC supply, changeover switches or generator interlocks.',
          ]}
        />
      </GuideSection>

      <GuideSection id="services-hub" eyebrow="Where EmersonEIMS comes in" title="Installation, maintenance and repair">
        <GuideLinks items={[...UPS_SERVICE_LINKS, { href: '/solar', label: 'Solar power', text: 'Grid-tied, hybrid and off-grid systems across Kenya.' }]} />
      </GuideSection>

      <GuideFaqs id="faq-hub" title="Questions about UPS and inverter sizing" faqs={HUB_FAQS} withSchema />
    </div>
  );
}

/* ───────────────────────────── /hub/ups-lab ───────────────────────────── */

const LAB_FAQS: GuideFaq[] = [
  {
    q: 'How long will my UPS last on battery?',
    a: `Roughly the battery watt-hours × ${pct(UPS_RUNTIME_DOD)} × the UPS efficiency, divided by the load in watts, times 60 for minutes. The Lab works it out for the units and loads you add. At high load the battery drains faster than this simple rule suggests.`,
  },
  {
    q: 'Can I put a fridge or a pump on a UPS?',
    a: 'A fridge can run on a suitably sized UPS, but its start-up surge is several times its running power. Pumps, air-conditioners, heaters, cookers and washing machines are better left off a UPS; the Lab flags them.',
  },
  {
    q: 'Why does the Lab not say “all systems OK”?',
    a: 'It checks the kW rating, the kVA rating and the starting surge only. The manufacturer’s overload curve and derating for heat and altitude are not in its catalogue, so a clear result reads “within the checked limits”.',
  },
  {
    q: 'Are the UPS models real products?',
    a: 'No. They are generic examples; enter your own unit’s data-sheet VA and W as “Your UPS” for a purchase decision.',
  },
];

export function UpsLabGuide() {
  return (
    <div className="mt-10 text-gray-300">
      <GuideSection
        id="about-lab"
        eyebrow="About the UPS Lab"
        title="What the UPS Lab simulates"
        lead={
          <>
            <p>
              The UPS Lab is a free, hands-on way to see whether a UPS can carry a set of loads, and for how long.
              Pick one or more UPS units, add the equipment you want to protect, and switch the mains off and on. Input,
              output, headroom, battery runtime and alarms update as you change anything.
            </p>
            <p className="mt-3">
              It suits IT managers sizing a server cabinet, offices protecting computers and network gear, and anyone
              wondering why their UPS trips when the fridge starts. Switch between a simple view and an engineering view.
            </p>
          </>
        }
      >
        <GuideCards
          items={[
            { title: 'UPS units', text: 'Eight generic example classes, not products, across three types (line-interactive, online double-conversion and modular online) from 1.5 to 20 kVA, plus “Your UPS (data sheet)”, where you enter your own unit’s VA and W ratings separately. Each has a kVA rating, output power factor, efficiency, battery energy and transfer time.' },
            { title: 'Loads', text: 'Twelve common loads: desktop computers, rack servers, network switches, monitors, LED lighting, TVs, fridges, cookers, washing machines, heaters, air-conditioners and borehole pumps. Each has its running watts, start-up surge and power factor.' },
            { title: 'Alarms', text: 'Overload, high load above 85 %, an all-at-once start that would exceed the surge allowance, motor or heating loads on the UPS, runtime under 5 minutes, and mains down with no battery.' },
          ]}
        />
      </GuideSection>

      <GuideSection id="method-lab" eyebrow="Method" title="How the checks are worked out" tone="raised">
        <GuideList
          items={[
            <><strong className="text-white">Capacity.</strong> Real-power rating = kVA × output power factor, summed over the units. Apparent-power rating = kVA summed.</>,
            <><strong className="text-white">Load.</strong> Continuous watts summed. Apparent power = watts ÷ each load’s power factor, so motors with a poor power factor use up kVA faster than kW.</>,
            <><strong className="text-white">Surge.</strong> Everything running, plus the extra inrush of the one load group with the largest surge as it starts.</>,
            <><strong className="text-white">Overload.</strong> Faults if the continuous load is above the kW rating, the apparent power is above the kVA rating, or the surge is above 105 % of the kW rating. The 105 % is an assumed short-term allowance. Exactly 100 % passes.</>,
            <><strong className="text-white">Runtime.</strong> Battery Wh × {pct(UPS_RUNTIME_DOD)} usable × average efficiency ÷ load W × 60 minutes. It is a first-order estimate that ignores the rate effect, so runtime near full load is shorter in practice.</>,
            <><strong className="text-white">Input power.</strong> Output ÷ efficiency, so you can see the losses the UPS turns into heat. Every readout is calculated from your inputs; nothing is a live measurement.</>,
          ]}
        />
      </GuideSection>

      <GuideSection id="how-lab" eyebrow="Step by step" title="How to use it">
        <GuideSteps
          steps={[
            ['Start from what must stay on', 'Add only the equipment that must ride through an outage, with real quantities.'],
            ['Add the awkward loads', 'If a fridge or pump really must be backed up, add it and watch the surge and kVA checks.'],
            ['Pick or combine units', 'Try a larger unit or two in parallel until the overload clears and headroom is comfortable.'],
            ['Pull the mains', 'Switch the mains off to see the runtime. If it is under the time you need, add capacity or an external battery.'],
          ]}
        />
      </GuideSection>

      <GuideSection id="limits-lab" eyebrow="Limits" title="When to call an engineer" tone="raised">
        <GuideList
          warn
          items={[
            'Before buying: check the overload-versus-time curve, temperature and altitude derating on the model’s datasheet. The Lab does not.',
            'Server rooms and medical equipment: redundancy, bypass and generator compatibility need a proper design.',
            'A UPS that beeps, runs on battery with mains present, or will not hold its rated runtime: usually ageing batteries.',
            'Swollen, hot or leaking batteries: switch off and keep clear.',
          ]}
        />
        <p className="mt-6 max-w-3xl text-sm text-gray-300">
          UPS installation workmanship carries a one-year warranty, and repairs carry six months. {REPAIR_POLICY}
        </p>
      </GuideSection>

      <GuideSection id="services-lab" eyebrow="Where EmersonEIMS comes in" title="UPS supply, installation and repair">
        <GuideLinks items={[...UPS_SERVICE_LINKS, { href: '/hub/simulator', label: 'Smart Sizing simulator', text: 'Size the generator and battery behind the UPS for a whole site.' }, { href: '/hub', label: 'All hub tools', text: 'Sizing, lifecycle cost, power quality and battery-room safety.' }]} />
      </GuideSection>

      <GuideFaqs id="faq-lab" title="Questions about UPS runtime and loads" faqs={LAB_FAQS} withSchema />

      <SalesCta
        title="Need a UPS sized for your site?"
        text="Tell us what must stay on and for how long. We will size it, quote it in writing and install it."
        message="Hello EmersonEIMS, I need a UPS sized. Loads and backup time needed: "
        quoteHref="/contact?type=ups"
      />
    </div>
  );
}

/* ───────────────────────────── /hub/solar-ups ───────────────────────────── */

const SOLAR_UPS_FAQS: GuideFaq[] = [
  {
    q: 'Are these readings from a real site?',
    a: 'No. The two example tabs show one example site so the numbers can be explained, and every card is labelled. The Calculators tab, the Smart Sizing simulator and the UPS Lab work from your own figures.',
  },
  {
    q: 'Which type of UPS do I need?',
    a: 'Standby units suit single computers. Line-interactive units add voltage correction and suit offices. Online double-conversion units supply the load from the inverter all the time, with no transfer gap, and suit servers and medical equipment.',
  },
  {
    q: 'What does a low insulation reading on a solar string mean?',
    a: 'Damaged cable, water in a connector or a faulty panel is letting current leak to earth. Many inverters refuse to start until it is found. It needs a technician with an insulation tester.',
  },
];

export function SolarUpsGuide() {
  return (
    <div className="mt-10 text-gray-300">
      <GuideSection
        id="about-solar-ups"
        eyebrow="About this page"
        title="Solar and UPS calculators, and one example site"
        lead={
          <>
            <p>
              This page has three tabs. Calculators works from your figures: battery bank size and layout, inverter size
              with motor starting, the battery-to-inverter cable and fuse, battery or UPS runtime, and the diesel saved by
              adding solar to a generator. Solar PV example and UPS example are each set up as the monitoring screen of one
              example site; every value on them is example data and labelled as such. Nothing here is measured from your
              equipment.
            </p>
            <p className="mt-3">
              Use it to learn what a healthy reading looks like before you look at your own inverter or UPS display, or
              before you compare two proposals.
            </p>
          </>
        }
      >
        <GuideCards
          cols={2}
          items={[
            { tag: 'Calculators tab', title: 'Battery bank and inverter', text: 'The bank size is the energy needed ÷ (usable depth of discharge × efficiency), raised for ageing and cold, then laid out as whole series strings at the system voltage. The inverter must carry the running load with a margin and the largest motor’s start within its surge rating.' },
            { tag: 'Calculators tab', title: 'Cable, runtime and fuel', text: 'Battery cable current = inverter kW ÷ (voltage × efficiency), with a fuse at 1.25 times that and copper sized to the IEC 60364-5-52 tables and a voltage-drop limit. Runtime applies the Peukert exponent from the battery data sheet. Fuel saved = generator hours replaced by solar × your measured litres per hour.' },
            { tag: 'Solar PV example tab', title: 'What the solar figures mean', text: `A 120 kWp example array, its day’s generation against site demand, and the performance ratio: the share of the sun’s energy on the panels that reaches the load after losses; compare it with the figure in your system’s design. Avoided CO₂ uses the Kenya grid factor of ${GRID_CO2_KG_PER_KWH} kg per kWh.` },
            { tag: 'Solar PV example tab', title: 'Insulation and DC bus', text: 'Two string insulation gauges, one healthy and one at 0.62 MΩ (below 1 MΩ, the minimum in IEC 62446-1, is shown as a fault), and the inverter’s DC bus voltage. A low reading means current is leaking to earth somewhere on the string.' },
            { tag: 'UPS example tab', title: 'Load, efficiency and runtime', text: `A 10 kVA online UPS carrying 4.1 kVA. Battery runtime uses the same rule as the UPS Lab: battery Wh × ${pct(UPS_RUNTIME_DOD)} usable × efficiency ÷ load W. A one-line schematic shows mains, rectifier, battery, inverter, bypass and load.` },
            { tag: 'UPS example tab', title: 'Choosing a UPS type', text: 'Standby (switches to battery with a short break), line-interactive (adds automatic voltage boost and buck, still a short break) and online double-conversion (the inverter feeds the load all the time, no transfer gap) compared side by side.' },
          ]}
        />
      </GuideSection>

      <GuideSection id="read-solar-ups" eyebrow="Reading your own system" title="Four numbers worth checking" tone="raised">
        <GuideList
          items={[
            'Load percentage on a UPS: keep it below about 80 % so there is room for start-up surges and the battery lasts longer.',
            'Inverter loading ratio (array kWp ÷ inverter kW): around 1.1 to 1.25 is usual for grid-tied solar. Much higher and the inverter clips the midday peak.',
            'Self-consumption: the share of solar used on site. Without a battery or export, energy you cannot use is lost, which lengthens the payback.',
            'Battery autonomy: minutes or hours at the present load. It falls as batteries age, so test it once a year.',
          ]}
        />
      </GuideSection>

      <GuideSection
        id="together-solar-ups"
        eyebrow="Solar or UPS?"
        title="How solar and a UPS fit together"
        lead="They solve different problems, and many sites end up with both."
      >
        <GuideCards
          items={[
            { title: 'A UPS bridges the gap', text: 'A UPS keeps sensitive equipment running without a break while the mains fails and a generator starts, and cleans up the supply in between. Its battery is usually sized in minutes, not hours.' },
            { title: 'Solar cuts the bill', text: 'A grid-tied solar system lowers what you buy from the grid during the day. Without a battery it switches off in a power cut, so on its own it is not backup.' },
            { title: 'A hybrid does some of both', text: 'A hybrid solar system with a battery can carry chosen circuits through an outage. Whether its changeover is fast enough for computers or medical equipment depends on the inverter, so servers usually keep a UPS as well.' },
          ]}
        />
      </GuideSection>

      <GuideSection id="limits-solar-ups" eyebrow="Limits" title="When to call an engineer">
        <GuideList
          warn
          items={[
            'An insulation or earth-fault alarm on a solar inverter.',
            'A UPS that has been running near 100 % load, or switches to bypass on its own.',
            'Battery autonomy well below what was installed.',
          ]}
        />
      </GuideSection>

      <GuideSection id="services-solar-ups" eyebrow="Where EmersonEIMS comes in" title="Solar and UPS services" tone="raised">
        <GuideLinks
          items={[
            { href: '/solar', label: 'Solar power', text: 'Grid-tied, hybrid and off-grid systems across Kenya.' },
            ...UPS_SERVICE_LINKS,
            { href: '/hub/ups-lab', label: 'UPS Lab', text: 'Try your own loads on a UPS and see the runtime.' },
            { href: '/solar-genius-pro', label: 'SolarGenius Pro', text: 'Size a solar system from your monthly kWh.' },
          ]}
        />
      </GuideSection>

      <GuideFaqs id="faq-solar-ups" title="Questions about solar and UPS readings" faqs={SOLAR_UPS_FAQS} withSchema />
    </div>
  );
}
