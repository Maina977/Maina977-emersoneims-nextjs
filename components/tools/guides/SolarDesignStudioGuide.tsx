/*
 * Solar Design Studio guide, /solar-design-studio (2026-12-06). Server-rendered.
 *
 * Facts from components/solar/SolarDesignStudioPro.tsx, components/solar/acCableSizing.ts and
 * lib/solar/sizing.ts (gridSaving, price policy), lib/solar/studioDesign.ts (sun position, string
 * window, Auto-Fill plan; checks by lib/solar/design/validate.ts). Shading: the studio models the sun's angle only;
 * trees, walls and neighbouring buildings are not modelled, and the page says so.
 */
import { SalesCta } from '@/components/generators/sales/SalesShared';
import { GuideCards, GuideFaqs, GuideLinks, GuideList, GuideSection, GuideSteps, type GuideFaq } from './GuideBlocks';

const FAQS: GuideFaq[] = [
  {
    q: 'Does the studio model shade from trees and buildings?',
    a: 'No. The sun-angle view shows the loss when the sun is low in the sky, for the hour and date you pick. Trees, walls, water tanks and neighbouring buildings are not modelled, so check them on site.',
  },
  {
    q: 'Where do the sun-hours come from?',
    a: 'From NASA POWER long-term irradiance for the latitude and longitude you enter, turned onto the plane of your roof using its tilt and direction. If NASA cannot be reached, the studio says so and shows no energy figure until it can (it no longer substitutes a typical value).',
  },
  {
    q: 'Does it give me a price?',
    a: 'No. The studio does not show an installed price. Enter a quotation you have received to see the payback, or ask us for a quotation after a site survey.',
  },
  {
    q: 'Can an electrician install from the wire schedule?',
    a: 'Use it to check a design or brief an installer. The string checks use the datasheet values of the module and inverter you choose (a Jinko JKM590N-72HL4-V and a Deye SUN-8K-SG01LP1-EU are built in, or enter your own) and the cable sizes assume the conditions stated, so the installer confirms everything against the actual equipment and cable routes.',
  },
];

export default function SolarDesignStudioGuide() {
  return (
    <div className="bg-black text-gray-300">
      <GuideSection
        id="about"
        eyebrow="About the studio"
        title="What the Solar Design Studio does"
        lead={
          <>
            <p>
              The Solar Design Studio is a free browser tool for laying out a rooftop solar array and wiring it. Draw the
              roof to scale, place panels, see the sun move across it, and get a single-line diagram and a wire schedule
              for the system you drew.
            </p>
            <p className="mt-3">
              It is meant for homeowners checking what fits, installers preparing a proposal, and students learning how
              a PV system is put together. It gives a design to check, not an installation drawing.
            </p>
          </>
        }
      >
        <GuideCards
          items={[
            { tag: 'Roof Design tab', title: 'Roof layout to scale', text: 'Click the roof corners on a 1 m grid and complete the outline. Set tilt and direction. Panels are drawn at the datasheet size of the module you choose (the built-in 590 W module is 2.278 × 1.134 m). Place panels one by one or use Auto-Fill, which keeps a 0.3 m clear strip at the roof edge and then picks the string plan (series × parallel) that uses the most panels without failing any voltage or current check.' },
            { tag: 'Sun Angle tab', title: 'Sun position through the day', text: 'Pick a date and clock time (East Africa Time by default), or play the day. The sun position is the NOAA solar-position method, so solar noon in Nairobi falls between about 12:16 and 12:47 EAT depending on the date (about 12:40 on 21 March). The loss shown is the angle between the sun and the panels at that moment (incidence only). It does not change the yearly energy figure.' },
            { tag: 'Electrical (SLD) tab', title: 'Strings, protection and cables', text: 'Set panels in series and strings in parallel, the inverter size and the battery. The studio checks the string against the inverter datasheet: cold open-circuit voltage at your record-low temperature, hot and cold MPP voltage against the MPPT window, and current against the MPPT input limits. A String Sizing panel shows the allowed range of panels in series. It then sizes cables and breakers and draws the single-line diagram.' },
            { tag: 'Report tab', title: 'Printable summary', text: 'System size, daily, monthly and yearly production, battery backup and a financial summary (payback only from your own quoted cost and tariff), ready to print. The wire schedule, with cable sizes and colours for each run, is on the Electrical tab.' },
          ]}
        />
      </GuideSection>

      <GuideSection id="method" eyebrow="Method" title="What it calculates and how" tone="raised">
        <GuideList
          items={[
            <><strong className="text-white">Energy.</strong> Yearly output = array kWp × NASA POWER sun-hours on the roof plane × a 78 % performance ratio, which covers heat, dust, wiring and inverter losses.</>,
            <><strong className="text-white">Saving.</strong> Only the solar your site can use is counted, from your monthly consumption, the share used in daylight and the battery, valued at your own tariff. With no tariff entered, no saving is shown.</>,
            <><strong className="text-white">String voltage and current.</strong> Cold open-circuit voltage = Voc × [1 + βVoc × (record low − 25 °C)] must stay at or below the lower of the inverter’s maximum DC voltage and the module’s maximum system voltage (IEC 62548 / NEC 690.7 method). The record low defaults to 0 °C, a cautious value for the Kenyan highlands; enter your site’s. Hot MPP voltage, at a cell temperature from the PVsyst thermal model for your mounting at your hottest air temperature, must stay above the MPPT minimum. Each MPPT’s current and short-circuit current must stay within the inverter’s limits. A string that fails is refused, and Auto-Fill never proposes one.</>,
            <><strong className="text-white">DC cables.</strong> String design current is 1.25 × the panel short-circuit current, with PV cable ratings derated for a hot roof. The battery cable for a 48 V bank gets a breaker at 1.25 × the design current, then a derated copper cable.</>,
            <><strong className="text-white">AC side.</strong> A breaker at 1.25 × the inverter’s AC current, single phase up to 10 kW and three phase above. The cable is chosen from IEC 60364-5-52 method B1 so that its derated rating at the site temperature (40 °C if not entered) is at least the breaker rating. The earth conductor follows IEC 60364-5-54.</>,
            <><strong className="text-white">Oversize warnings.</strong> When a current is beyond the cable tables, the studio says “engineer to size” instead of picking the largest cable.</>,
          ]}
        />
      </GuideSection>

      <GuideSection id="how" eyebrow="Step by step" title="How to use it">
        <GuideSteps
          steps={[
            ['Set the location', 'Enter the site’s latitude and longitude, or keep the Nairobi default. The sun-hours update for that point.'],
            ['Draw the roof', 'Click the corners on the grid, where each square is 1 m, then complete the roof. Enter its tilt and the direction it faces.'],
            ['Choose the equipment', 'Keep the built-in module and inverter or enter your own from their datasheets. Enter the site’s record-low and hottest temperatures and how the panels are mounted.'],
            ['Place the panels', 'Use Auto-Fill or place panels by hand. Remove any that land on vents, skylights or shaded corners.'],
            ['Enter your use and tariff', 'Monthly kWh and the daylight share from your bills, and your tariff: bill total divided by units. Add a quoted cost if you have one.'],
            ['Wire it', 'On the Electrical tab, set series and parallel so the planned panels match the roof, pick the inverter and battery, and clear any voltage warnings.'],
            ['Print the report', 'Take the report to your installer, or send it to us with photos of the roof.'],
          ]}
        />
      </GuideSection>

      <GuideSection id="limits" eyebrow="Limits" title="When to call a solar engineer" tone="raised">
        <GuideList
          warn
          items={[
            'Shade from trees, parapets, tanks or neighbouring buildings: it is not modelled and can cut output far more than the sun angle does.',
            'Old, rusted or asbestos roofs, and any doubt about whether the roof can carry the panels.',
            'Three-phase sites, systems above 10 kW, or anywhere the studio says “engineer to size”.',
            'Connection to the KPLC supply or export: that needs a qualified installer and the utility’s requirements.',
            'Equipment other than the two built-in datasheets: enter the values from your own datasheets, and have the installer confirm them before ordering.',
          ]}
        />
      </GuideSection>

      <GuideSection
        id="services"
        eyebrow="Where EmersonEIMS comes in"
        title="From layout to a working system"
        lead="EmersonEIMS designs, installs and maintains solar systems across Kenya. Installation workmanship carries a one-year warranty, and equipment carries the manufacturer’s warranty."
      >
        <GuideLinks
          items={[
            { href: '/solar', label: 'Solar power systems', text: 'Grid-tied, hybrid and off-grid systems, and solar water pumping.' },
            { href: '/services/solar-energy', label: 'Solar installation', text: 'Site survey, design, installation and commissioning.' },
            { href: '/services/solar-inverters', label: 'Solar inverters', text: 'Inverter selection, installation and repair.' },
            { href: '/solar-genius-pro', label: 'SolarGenius Pro', text: 'Size the panels, inverter and battery from your monthly kWh first.' },
            { href: '/solutions/solar-sizing', label: 'Solar sizing guide', text: 'Load analysis, panel, battery and inverter sizing explained step by step.' },
            { href: '/hub/ups-lab', label: 'UPS Live Lab', text: 'For backup power to computers and servers rather than solar.' },
          ]}
        />
      </GuideSection>

      <GuideFaqs id="faq" title="Questions about the Solar Design Studio" faqs={FAQS} withSchema />

      <SalesCta
        title="Want us to check your layout?"
        text="Send the report and a few photos of the roof. We will arrange a site survey and a written quotation."
        message="Hello EmersonEIMS, I have drawn a solar layout in the Solar Design Studio and would like a site survey and quotation. Location: "
        quoteHref="/contact?type=solar"
      />
    </div>
  );
}
