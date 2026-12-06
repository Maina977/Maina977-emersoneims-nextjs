/*
 * /generators/systems — how a diesel generator set works, system by system. Server-rendered 2026-12-06.
 * The former client page (components/generators/retired-client-pages/GeneratorSystemsExplorer.tsx)
 * rendered only the system a visitor clicked, so the HTML a crawler received held 105 words. Every
 * system is now in the HTML; the data is unchanged and lives in lib/generators/generatorSystems.ts.
 * Metadata stays in layout.tsx (title and canonical are pinned by the content-safety snapshot).
 */
import Image from 'next/image';
import Link from 'next/link';
import { GENERATOR_SYSTEMS, type GeneratorSystem } from '@/lib/generators/generatorSystems';
import { CardGrid, FaqBlock, SalesCta, SalesSection, type Faq } from '@/components/generators/sales/SalesShared';
import { GeneratorSystemsDiagram } from '@/components/generators/guides/GuideDiagrams';

const SEVERITY_STYLE: Record<string, string> = {
  critical: 'bg-red-500/15 text-red-300 border-red-500/40',
  high: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  medium: 'bg-cyan-500/10 text-cyan-300 border-cyan-500/30',
  low: 'bg-gray-500/10 text-gray-300 border-gray-500/30',
};

const FAQS: Faq[] = [
  {
    q: 'Which system causes most generator failures?',
    a: 'Fuel and batteries. Dirty or wet diesel blocks filters and wears injectors, and a weak battery or a failed charger stops a standby set from starting at the moment it is needed. Both are cheap to check and expensive to ignore.',
  },
  {
    q: 'How often should a standby generator be serviced?',
    a: 'By running hours or by time, whichever comes first. A standby set may run few hours but still needs its oil, filters, coolant and batteries checked on a calendar, because they age while it stands. The intervals on this page are typical; your engine maker’s manual governs.',
  },
  {
    q: 'Why does the AVR matter if the engine is healthy?',
    a: 'The engine sets the speed, and the AVR sets the voltage. A failing AVR gives low, high or hunting voltage that damages electronics on the load even though the engine sounds normal.',
  },
  {
    q: 'What does the transfer switch actually do?',
    a: 'It decides which source feeds your building, mains or generator, and makes sure the two can never be connected together. An interlock failure that lets both connect is a serious hazard to the set, the grid and anyone working on the line.',
  },
  {
    q: 'Can you service every system on a set, whatever the make?',
    a: 'Yes. Our engineers work on the engine, fuel, cooling, electrical, control and transfer systems of all makes, on site or in the Embakasi workshop. Work on repairs and services carries a six-month warranty.',
  },
];

function SystemBlock({ s }: { s: GeneratorSystem }) {
  return (
    <article id={s.id} aria-labelledby={`${s.id}-h`} className="scroll-mt-28 rounded-2xl border border-white/10 bg-gradient-to-br from-gray-900 to-gray-950 p-6 md:p-8">
      <h3 id={`${s.id}-h`} className="mb-2 text-2xl font-bold text-white">
        <span aria-hidden="true" className="mr-2">{s.icon}</span>
        {s.name}
      </h3>
      <p className="mb-2 text-amber-300">{s.description}</p>
      <p className="mb-6 leading-relaxed text-gray-300">{s.overview}</p>
      <div className="grid gap-6 lg:grid-cols-3">
        <div>
          <h4 className="mb-3 text-sm font-semibold uppercase tracking-wider text-cyan-400">Components</h4>
          <ul className="space-y-2 text-sm">
            {s.components.map((c) => (
              <li key={c.name}>
                <strong className="text-white">{c.name}:</strong> <span className="text-gray-400">{c.desc}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold uppercase tracking-wider text-cyan-400">Common faults and causes</h4>
          <ul className="space-y-2 text-sm">
            {s.commonIssues.map((i) => (
              <li key={i.issue} className="flex flex-wrap items-baseline gap-2">
                <span className={`rounded border px-1.5 py-0.5 text-[11px] uppercase ${SEVERITY_STYLE[i.severity] ?? SEVERITY_STYLE.low}`}>{i.severity}</span>
                <strong className="text-white">{i.issue}:</strong> <span className="text-gray-400">{i.causes}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold uppercase tracking-wider text-cyan-400">Typical maintenance</h4>
          <table className="w-full text-left text-sm">
            <tbody>
              {s.maintenanceSchedule.map((m) => (
                <tr key={m.interval} className="border-b border-white/5 align-top">
                  <th scope="row" className="whitespace-nowrap py-2 pr-3 font-semibold text-white">{m.interval}</th>
                  <td className="py-2 text-gray-400">{m.tasks}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </article>
  );
}

export default function GeneratorSystemsPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-black via-slate-950 to-black">
      <section className="relative overflow-hidden py-20">
        <div className="container mx-auto grid max-w-6xl items-center gap-10 px-4 lg:grid-cols-2">
          <div>
            <p className="mb-4 inline-flex rounded-full border border-cyan-500/30 bg-cyan-500/10 px-4 py-1.5 text-sm text-cyan-300">
              Engineering guide
            </p>
            <h1 className="mb-6 text-4xl font-bold text-white md:text-6xl">
              Generator <span className="text-cyan-400">Systems Guide</span>
            </h1>
            <p className="mb-4 text-lg leading-relaxed text-gray-300">
              A diesel generator set is eight systems working together: the engine and its fuel, air, cooling and
              lubrication supply; the alternator and its voltage regulator; the controller that starts and protects
              it; the transfer switch that connects it to your building; and the enclosure and fuel automation
              around them. When one of them is neglected, the whole set fails.
            </p>
            <p className="text-gray-400">
              This guide covers each system: what its components do, the faults our engineers find most often and
              their causes, and typical maintenance intervals. It is written for facility managers, technicians and
              owners who want to understand the machine they depend on.
            </p>
          </div>
          <figure>
            <Image
              src="/images/desktop/overhaul/engine-bay-service.jpg"
              alt="Inside the canopy of a Cummins-engined generator during a service: the engine block with a Fleetguard FS1280 fuel filter, air cleaner, radiator hoses and coolant tank"
              width={960}
              height={1280}
              className="mx-auto max-h-[520px] w-auto rounded-2xl border border-white/10 object-cover"
              priority
              sizes="(min-width: 1024px) 40vw, 90vw"
            />
            <figcaption className="mt-2 text-center text-xs text-gray-500">An engine bay opened for service: fuel, air and cooling systems in one view.</figcaption>
          </figure>
        </div>
      </section>

      <nav aria-label="Systems on this page" className="sticky top-16 z-20 border-y border-white/5 bg-black/85 backdrop-blur">
        <ul className="container mx-auto flex max-w-6xl gap-4 overflow-x-auto px-4 py-3 text-sm">
          {GENERATOR_SYSTEMS.map((s) => (
            <li key={s.id} className="shrink-0">
              <a href={`#${s.id}`} className="text-gray-300 hover:text-white">{s.name}</a>
            </li>
          ))}
        </ul>
      </nav>

      <SalesSection
        id="how-it-fits"
        eyebrow="The big picture"
        title="How the systems fit together"
        lead="Fuel becomes rotation in the engine, the alternator turns rotation into electricity, the AVR holds its voltage, and the transfer switch hands it to your load. Everything else exists to keep that chain running."
      >
        <div className="rounded-2xl border border-white/10 bg-gray-950/70 p-4 md:p-6">
          <GeneratorSystemsDiagram />
        </div>
      </SalesSection>

      <SalesSection id="systems" eyebrow="System by system" title="Components, common faults and maintenance" tone="raised">
        <div className="space-y-8">
          {GENERATOR_SYSTEMS.map((s) => (
            <SystemBlock key={s.id} s={s} />
          ))}
        </div>
        <p className="mt-6 text-sm text-gray-500">
          Maintenance intervals are typical guidance for diesel sets. The engine and alternator makers’ manuals for your set govern.
        </p>
      </SalesSection>

      <SalesSection id="field" eyebrow="From our workshop and sites" title="What these systems look like in the field">
        <div className="grid gap-6 md:grid-cols-2">
          <figure>
            <Image
              src="/images/desktop/generators/cummins-speed-controller.jpg"
              alt="Electronic speed controller (Cummins Power Technology S6700H) in a generator control panel, wired to the actuator, speed input and battery terminals, below a DC battery charger"
              width={963}
              height={1280}
              className="h-80 w-full rounded-xl border border-white/10 object-cover"
              sizes="(min-width: 768px) 45vw, 90vw"
            />
            <figcaption className="mt-2 text-sm text-gray-400">Control: the speed controller holds engine speed, and so frequency, as the load changes.</figcaption>
          </figure>
          <figure>
            <Image
              src="/images/workshop/starters-alternators/starters-alternators-1.webp"
              alt="Starter motor and its red-capped battery cables mounted on a green Cummins diesel engine"
              width={1400}
              height={700}
              className="h-80 w-full rounded-xl border border-white/10 object-cover"
              sizes="(min-width: 768px) 45vw, 90vw"
            />
            <figcaption className="mt-2 text-sm text-gray-400">Starting: the starter motor, cables and battery are the first thing a standby set needs to work.</figcaption>
          </figure>
        </div>
      </SalesSection>

      <SalesSection id="help" eyebrow="When something is wrong" title="Where to go next" tone="raised">
        <CardGrid
          items={[
            { title: 'Diagnose a fault', text: <>Symptom-by-symptom guides in the <Link className="text-amber-300 underline" href="/repair-centre/generators">repair centre</Link> and the five faults that stop a set on <Link className="text-amber-300 underline" href="/generator-problems">generator problems</Link>.</> },
            { title: 'Read a fault code', text: <>Controller and engine codes with causes and checks in the <Link className="text-amber-300 underline" href="/faults">fault code reference</Link>.</> },
            { title: 'Book a repair or service', text: <>All makes, 24-hour line, six-month warranty on the work: <Link className="text-amber-300 underline" href="/services/generator-repairs">generator repair</Link> and <Link className="text-amber-300 underline" href="/generators/maintenance">maintenance and overhaul</Link>.</> },
            { title: 'Find the part', text: <>Parts by engine model and part number in the <Link className="text-amber-300 underline" href="/generators/spare-parts">spare parts catalogue</Link>.</> },
          ]}
          cols={4}
        />
      </SalesSection>

      <FaqBlock id="faq" title="Questions about generator systems" faqs={FAQS} withSchema />

      <SalesCta
        title="Want an engineer to check every system on your set?"
        text="We inspect the engine, fuel, cooling, electrical, control and transfer systems and give you a written report and quotation."
        message="Hello EmersonEIMS, I would like a full inspection of my generator. Make and kVA: "
        quoteHref="/contact?type=generator-service"
      />
    </div>
  );
}
