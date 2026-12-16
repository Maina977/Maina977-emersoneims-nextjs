/*
 * /generators/maintenance-companion — 2026-12-06.
 *
 * The route was a 'use client' shell inside a route-level loading boundary (loading.tsx, now in
 * components/loading/retired-route-loaders/maintenance-companion-loading.tsx), so the HTML a crawler got
 * held 0 words. The page is now a server component: the tool renders first, unchanged and with its own h1,
 * followed by a server-rendered guide to what each part of it does and when to stop and call an engineer.
 * Two modules are honestly described as limited: the predictive analyser is withdrawn (safety review
 * 2026-11-25) and the repair guides show overviews only.
 */
import Link from 'next/link';
import MainCompanionModule from '@/components/maintenance-companion/MainCompanionModule';
import PageVisuals from '@/components/repair-centre/reference/PageVisuals';
import { CardGrid, FaqBlock, SalesCta, SalesSection, type Faq } from '@/components/generators/sales/SalesShared';

const MODULES = [
  { tag: 'Available', title: 'Efficiency calculator', text: 'Enter the load and the fuel your set uses to see litres per hour, cost per kWh and how far your set is from its efficient load range.' },
  { tag: 'Overviews', title: 'Repair guide library', text: 'Overviews of common jobs: a set that will not start, low output and AVR checks, black smoke, overheating, oil leaks, sensor and turbocharger problems. Step-by-step instructions are being re-checked and are not shown.' },
  { tag: 'Available', title: 'Parts catalogue', text: 'Look up the parts a job needs. For ordering, the full catalogue with part numbers and engine fitment is on the spare parts page.' },
  { tag: 'Available', title: 'Interactive schematics', text: 'Exploded diagrams of the main assemblies, so you can see where a part sits and what comes off to reach it.' },
  { tag: 'Available', title: 'Financial dashboard', text: 'Repair or replace: compare the cost of keeping an ageing set running with the cost of a replacement over the years ahead.' },
  { tag: 'Withdrawn', title: 'Predictive analyser', text: 'Withdrawn while its warning limits are reviewed. For live alarms, use the engine maker’s limits and your controller, and call us.' },
];

const STOP_NOW = [
  'A low oil pressure or high coolant temperature alarm, or the gauge heading that way.',
  'Knocking, a new metallic noise, or heavy smoke that does not clear after start-up.',
  'A fuel or oil leak onto a hot surface, or any smell of burning insulation.',
  'Voltage or frequency that will not settle, with equipment on the load misbehaving.',
];

const FAQS: Faq[] = [
  {
    q: 'Who is the Maintenance Companion for?',
    a: 'Facility managers, technicians and owners who look after a diesel generator and want to plan maintenance, understand a fault before calling, and decide whether an old set is worth repairing.',
  },
  {
    q: 'Can I repair my generator using these guides?',
    a: 'The guides explain what a job involves so you can plan and talk to a technician with confidence. Work on fuel injection, electrical systems and anything under pressure or high voltage should be done by a qualified engineer.',
  },
  {
    q: 'Why is the predictive analyser unavailable?',
    a: 'An independent review found that some of its warning limits were not safe to rely on, so it was withdrawn on 25 November 2026 until they are corrected.',
  },
  {
    q: 'Does it work for any make of generator?',
    a: 'The guides and calculators are written for diesel generator sets in general. The engine maker’s manual for your set always takes priority on intervals and limits.',
  },
];

export default function MaintenanceCompanionPage() {
  return (
    <div className="min-h-screen bg-black">
      <MainCompanionModule />

      <SalesSection
        id="guide"
        eyebrow="About this tool"
        title="What the Maintenance Companion does"
        lead="A set of planning and reference tools for diesel generators, written by EmersonEIMS engineers in Kenya. Use them to plan servicing, understand a fault and weigh repair against replacement, then bring the numbers to us or to your own technician."
      >
        <CardGrid items={MODULES} />
      </SalesSection>

      <SalesSection id="how" eyebrow="Getting the most from it" title="How to use it" tone="raised">
        <ol className="grid gap-4 md:grid-cols-2">
          {[
            ['Start with your set’s details', 'Have the engine model, kVA rating, running hours and recent fuel use to hand. Every module is more useful with real numbers.'],
            ['Check efficiency first', 'A set that runs most of the time at very light load burns fuel for little power and wears faster. The calculator shows where yours sits.'],
            ['Read the guide before calling', 'If you have a fault, the overview helps you describe the symptom clearly, which speeds up diagnosis.'],
            ['Decide on repair or replace with evidence', 'Use the financial dashboard with a real repair quotation, not a guess. We can provide one after an inspection.'],
          ].map(([t, d], i) => (
            <li key={t} className="rounded-xl border border-white/10 bg-gray-950/70 p-5">
              <span className="mr-2 font-bold text-amber-400">{i + 1}.</span>
              <strong className="text-white">{t}.</strong> <span className="text-gray-300">{d}</span>
            </li>
          ))}
        </ol>
      </SalesSection>

      <SalesSection id="stop" eyebrow="Safety" title="Stop the set and call an engineer if you see this">
        <ul className="grid gap-3 md:grid-cols-2">
          {STOP_NOW.map((s) => (
            <li key={s} className="rounded-xl border border-red-500/30 bg-red-950/20 p-4 text-gray-200">{s}</li>
          ))}
        </ul>
        <p className="mt-6 text-gray-300">
          Our 24-hour line is +254 768 860 665. For guided diagnosis see{' '}
          <Link href="/generator-problems" className="text-amber-300 underline">generator problems</Link>, the{' '}
          <Link href="/repair-centre/generators" className="text-amber-300 underline">repair centre</Link> and the{' '}
          <Link href="/faults" className="text-amber-300 underline">fault code reference</Link>.
        </p>
      </SalesSection>

      <SalesSection id="next" eyebrow="When you need us" title="Maintenance done for you" tone="raised">
        <CardGrid
          items={[
            { title: 'Maintenance contracts', text: <>Scheduled servicing on running hours and on the calendar: <Link className="text-amber-300 underline" href="/maintenance-hub/generators">generator maintenance contracts</Link>.</> },
            { title: 'Repairs and overhauls', text: <>All makes, six-month warranty on the work: <Link className="text-amber-300 underline" href="/services/generator-repairs">generator repair</Link> and <Link className="text-amber-300 underline" href="/generators/maintenance">overhaul</Link>.</> },
            { title: 'Parts', text: <>Part numbers and engine fitment: <Link className="text-amber-300 underline" href="/generators/spare-parts">spare parts catalogue</Link>.</> },
            { title: 'How a set works', text: <>Every system explained: <Link className="text-amber-300 underline" href="/generators/systems">generator systems guide</Link>.</> },
          ]}
          cols={4}
        />
      </SalesSection>

      {/* What a service checks (2026-12-16 thin-page upgrade) */}
      <PageVisuals topic="maintenance" />

      <FaqBlock id="faq" title="Questions about the Maintenance Companion" faqs={FAQS} withSchema />

      <SalesCta
        title="Prefer an engineer to look at it?"
        text="Book a service or an inspection and get a written report and quotation."
        message="Hello EmersonEIMS, I would like my generator serviced or inspected. Make, kVA and location: "
        quoteHref="/contact?type=generator-service"
      />
    </div>
  );
}
