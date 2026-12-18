/*
 * SolarGenius Pro guide, /solar-genius-pro (2026-12-06). Server-rendered.
 *
 * Every figure is the sizing core's own (lib/solar/sizing.ts: sizeSolar, publicSizing, constants)
 * as used by the calculator screen (components/solar-modules/crc/src/pages/CalculatorPage.tsx).
 * Constants are imported, not retyped, so the text cannot drift from the calculator. No prices:
 * the calculator shows "Request a quotation" for the installed cost. No FAQPage here: the layout's
 * ToolSeoContent already emits one for this route.
 */
import {
  BATTERY_DOD,
  DISCHARGE_PATH_EFFICIENCY,
  GRID_CO2_KG_PER_KWH,
  GRID_CO2_NOTE,
  GRID_DC_AC,
  MIN_PANELS,
  PANEL_WATT,
  PERFORMANCE_RATIO,
} from '@/lib/solar/sizing';
import { GuideCards, GuideLinks, GuideList, GuideSection, GuideSteps } from './GuideBlocks';

const pct = (x: number) => `${Math.round(x * 100)} %`;

export default function SolarGeniusGuide() {
  return (
    <div className="bg-black text-gray-300">
      <GuideSection
        id="inputs"
        eyebrow="Before you start"
        title="What SolarGenius Pro needs from you"
        lead="The calculator sizes a system from what you actually use, not from a list of guesses. Have your electricity bills to hand; everything else is optional and makes the answer firmer."
      >
        <GuideCards
          items={[
            { title: 'Monthly consumption (kWh)', text: 'The “units” on your KPLC bill for a typical month. This is the one figure the calculator cannot do without.' },
            { title: 'Town', text: 'Twenty Kenyan towns, from Mombasa and Malindi to Lodwar, Garissa, Eldoret and Kisumu. The sun-hours are fetched from NASA POWER for that location.' },
            { title: 'System type', text: 'Grid-tied (solar and grid, no battery, no power during KPLC cuts), hybrid (solar, battery and grid) or off-grid (no grid, usually replacing a generator).' },
            { title: 'When you use power', text: 'Grid-tied: the share used in daylight (offices and shops are often 70–90 %, homes 40–50 %). Hybrid: the share used after dark. Off-grid: days the battery must run without sun.' },
            { title: 'Your tariff or diesel price', text: 'Tariff = your bill total divided by the units on it. Off-grid compares solar with the diesel it replaces, at the pump price you enter.' },
            { title: 'Largest load and mounting', text: 'Pumps, welders and air-conditioners need a bigger inverter, so enter the largest load in kW if you have one. Choose a pitched roof, flat roof or ground mount.' },
          ]}
        />
      </GuideSection>

      <GuideSection id="method" eyebrow="Method" title="How the system is sized" tone="raised">
        <GuideList
          items={[
            <><strong className="text-white">Array.</strong> kWp = daily kWh to cover ÷ (sun-hours × {pct(PERFORMANCE_RATIO)} performance ratio × mounting factor). The ratio covers wiring, inverter, heat and dust losses. Panels are {PANEL_WATT} W, with at least {MIN_PANELS} so the string reaches a typical inverter’s MPPT voltage.</>,
            <><strong className="text-white">Which sun-hours.</strong> Grid-tied and hybrid use the yearly average. Off-grid is sized on the cloudiest month and carries the battery’s losses, because there is no grid to fall back on.</>,
            <><strong className="text-white">Grid-tied.</strong> The array covers the share of your use that falls in daylight, and the inverter is matched to it at a DC/AC ratio of about {GRID_DC_AC}. Without a battery it switches off during power cuts (anti-islanding protection), even in full sun.</>,
            <><strong className="text-white">Battery.</strong> Usable energy is your after-dark share (hybrid) or the full load for the days without sun (off-grid). Nominal LiFePO4 capacity = usable ÷ ({pct(BATTERY_DOD)} depth of discharge × {pct(DISCHARGE_PATH_EFFICIENCY)} discharge-path efficiency), rounded up to modules of about 5 kWh.</>,
            <><strong className="text-white">Inverter.</strong> For hybrid and off-grid, 1.25 × your largest load, or 4 × your average load (never under 2.4 kW) if you leave it blank, then the next standard size.</>,
            <><strong className="text-white">Saving and payback.</strong> Only solar used on site is counted, valued at your tariff, or at your diesel price off-grid. Payback appears once you enter a quoted installed cost. Over 25 years, the panels’ life, it is flagged as not worthwhile. Battery replacement after 10–12 years is not included.</>,
            <><strong className="text-white">Carbon.</strong> Grid electricity avoided is counted at {GRID_CO2_KG_PER_KWH} kg CO₂ per kWh ({GRID_CO2_NOTE}). The margin figure is used because solar displaces the generation at the margin of the grid (often thermal plant), not the average mix, which is mostly geothermal and hydro.</>,
          ]}
        />
        <p className="mt-6 max-w-3xl text-sm leading-relaxed text-gray-400">
          Every assumption used in your result is listed under “How we worked it out” beside the numbers. The calculator
          does not show an installed price: a design becomes a price after a site survey.
        </p>
      </GuideSection>

      <GuideSection id="how" eyebrow="Step by step" title="Getting a useful estimate">
        <GuideSteps
          steps={[
            ['Use a typical month', 'Pick a bill that is neither the highest nor the lowest month, or average three.'],
            ['Be honest about timing', 'A home that uses most power in the evening needs a battery to benefit, so the daylight and night shares matter.'],
            ['Enter the big loads', 'A borehole pump or air-conditioner changes the inverter size more than anything else.'],
            ['Read the warnings first', 'Notes such as “battery too small for the load” or “not worthwhile” appear above the results for a reason.'],
            ['Check a quotation you already have', 'Enter its total as the quoted cost to see the payback, and use the workspace’s Quote Checker to compare its lines.'],
            ['Send it to us', 'The “Get this quoted” button sends the design summary to our engineers on WhatsApp.'],
          ]}
        />
      </GuideSection>

      <GuideSection id="limits" eyebrow="Limits" title="When an estimate is not enough" tone="raised">
        <GuideList
          warn
          items={[
            'Before buying anything: a site survey checks shading, roof strength, cable routes and the existing wiring.',
            'Three-phase supplies, large motors, or loads that start together.',
            'Solar water pumping: the pump is sized from your borehole’s test-pumping results, not from this estimate.',
            'Connecting to the KPLC supply or exporting to it: this needs a qualified installer and the utility’s requirements.',
            'An existing system that underperforms or trips: see the fault code reference, then call us.',
            'Prices: the Equipment BOQ lists only panels, hybrid inverters up to 10 kW and LiFePO4 batteries, each as a sourced market range. Mounting, cabling, labour and the installed total are by quotation after a survey.',
            'Withdrawn while they are rebuilt: Global 3D Map, Voice Commands, Quote Parser and the GA optimiser. Their pages say why and point to the working tool.',
          ]}
        />
      </GuideSection>

      <GuideSection
        id="services"
        eyebrow="Where EmersonEIMS comes in"
        title="Solar design, installation and repair"
        lead="EmersonEIMS designs, installs and maintains solar systems across Kenya. Installation workmanship carries a one-year warranty; equipment carries the manufacturer’s warranty."
      >
        <GuideLinks
          items={[
            { href: '/solar', label: 'Solar power systems', text: 'Grid-tied, hybrid and off-grid systems, and solar water pumping.' },
            { href: '/services/solar-energy', label: 'Solar installation', text: 'Survey, design, installation and commissioning.' },
            { href: '/services/solar-inverters', label: 'Solar inverters', text: 'Selection, installation and repair.' },
            { href: '/solar-design-studio', label: 'Solar Design Studio', text: 'Draw your roof, place the panels and get a wiring schedule.' },
            { href: '/solutions/solar-sizing', label: 'Solar sizing guide', text: 'The same sizing steps explained with worked examples.' },
            { href: '/solar-genius-pro/fault-codes', label: 'Inverter and battery fault codes', text: 'What the codes on your inverter mean, how to read and clear them and what to fix; each make is checked against its own manual.' },
            { href: '/solar-genius-pro/fault-codes/must-inverter', label: 'MUST inverter fault codes', text: 'Every MUST code with its meaning, how to clear it, settings, worked examples and a simulator.' },
            { href: '/solar-genius-pro/fault-codes/shaoan-pump-inverter', label: 'SHAOAN solar pump inverter fault codes', text: 'Every SHAOAN pump alarm and fault code, how to erase it on the keypad, the settings behind it, IGBT replacement and a simulator.' },
          ]}
        />
      </GuideSection>
    </div>
  );
}
