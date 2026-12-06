/**
 * GENERATOR SYNCHRONISATION & PARALLELING — service page, added 2026-12-06.
 *
 * Search Console shows the site appearing for "generator synchronization panel
 * kenya" (position 47) with no page that actually sells the work: the theory
 * lives in the teaching guide on /generators/maintenance and the photographs in
 * RepairSyncShowcase on /generators. This page is the service itself.
 *
 * Claim rules:
 *   - Photographs and captions are CONTROL_SHOTS from RepairSyncShowcase, the
 *     same objects, so they cannot drift. Captions say only what each photograph
 *     shows; no client is named and no rating or outcome is claimed.
 *   - No prices, project counts, client names, timelines or certifications.
 *   - Mains paralleling: Kenya Power approval and utility protection required.
 *     No Kenyan regulation number is cited; none is recorded in this codebase.
 *   - Warranty: 6 months workmanship; 2 years only on generator sets we sell.
 *
 * Server component, no route loading.tsx: every word is in the server HTML.
 */
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { CONTROL_SHOTS, ShotGrid } from '@/components/generators/RepairSyncShowcase';
import { CONTACT, getWhatsAppUrl } from '@/lib/constants/contact';

const SITE = 'https://www.emersoneims.com';
const URL = `${SITE}/services/generator-synchronisation`;
const TITLE = 'Generator Synchronisation & Paralleling Kenya | EmersonEIMS';
const DESCRIPTION =
  'Generator synchronisation and paralleling in Kenya: sync controllers, motorised breakers, load sharing, protection, commissioning, retrofits and sync fault repair. Call +254 768 860 665.';
const PHONE_DISPLAY = '+254 768 860 665';
const HERO = CONTROL_SHOTS.find((s) => s.file === 'controls-dse8610-on-load.webp')!;
const HERO_SRC = `/images/repairs-sync/${HERO.file}`;

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: URL },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: URL,
    type: 'website',
    images: [{ url: `${SITE}${HERO_SRC}`, width: HERO.width, height: HERO.height, alt: HERO.alt }],
  },
};

const CONDITIONS: ReadonlyArray<readonly [string, string]> = [
  ['Voltage', 'The incoming set must produce the same voltage as the live busbar, within a few per cent, or reactive current flows between them the moment the breaker closes.'],
  ['Frequency', 'The incoming set runs very slightly fast, so it takes load gently as it closes rather than being motored by the bus.'],
  ['Phase angle', 'The two waveforms must be nearly in step at the instant of closing. The synchroscope or check-sync relay shows the angle closing up; the breaker is closed only inside a narrow window around zero.'],
  ['Phase sequence', 'L1, L2 and L3 must rotate in the same order on both sides. This is proved once, at commissioning, before any breaker is closed onto a live bus.'],
];

const WHEN: string[] = [
  'Two or more generators must supply one load together, sharing kW and kVAr in proportion to their size.',
  'N+1 redundancy: the site can lose one set and still carry the essential load.',
  'Capacity is being added: a second set alongside an existing one instead of replacing it with a bigger one.',
  'Light-load running: one set carries the night load and the others start only when demand rises, rather than one large set running lightly loaded.',
  'Closed-transition (no-break) return to mains, where the generator and the utility are briefly in parallel during transfer.',
  'Peak lopping or mains paralleling, only where the utility allows it.',
];

const WORK: ReadonlyArray<readonly [string, string]> = [
  ['Survey', 'We record each set: engine governor (electronic or mechanical), AVR type, alternator rating and winding pitch, the existing control panel and switchgear, cable routes and the site load. That decides what can be reused and what has to change.'],
  ['Controller selection', 'Synchronising and load-sharing controllers of the Deep Sea DSE8610 MKII class on each set, or equivalent, matched to the governor and AVR so the controller can actually trim speed and excitation.'],
  ['Breakers and switchgear', 'A motorised breaker per set (moulded-case or air circuit breaker, ACB, depending on rating) that the controller can close and trip, onto a common busbar sized for the combined output.'],
  ['Load-share lines and control wiring', 'The communication link between controllers that lets them share kW and kVAr, plus the sensing, breaker control and interlocking wiring, terminated and labelled.'],
  ['Protection', 'Reverse power on each set, over-current and short-circuit, earth fault, over and under voltage and frequency, and loss-of-excitation where the controller provides it.'],
  ['Commissioning', 'Phase-sequence and dead-bus closing checks, synchronising with the breakers open, then on load: load steps or a load bank where one is needed, kW and kVAr sharing balance, and protection trips proved before handover.'],
];

const FAULTS: ReadonlyArray<readonly [string, string]> = [
  ['Will not synchronise', 'The incoming set never reaches the closing window: governor or AVR not responding to the controller, wrong sensing wiring, or slip and window settings that cannot be met.'],
  ['Hunting', 'Speed or voltage swinging up and down once paralleled: governor gain and stability settings, a worn actuator, or two controllers fighting over the same correction.'],
  ['Unequal kW sharing', 'One set carries more than its share: governor droop or isochronous settings mismatched, load-share link fault, or one engine short of fuel or air.'],
  ['Reverse power trips', 'A set is being driven as a motor by the others: fuel starvation, a governor fault, or a reverse-power setting too tight for the duty.'],
  ['Circulating kVAr current', 'Sets trading reactive current between themselves with high amps but little useful load: AVR droop or reactive-sharing settings mismatched, or a faulty voltage sensing input.'],
];

const FAQ: ReadonlyArray<readonly [string, string]> = [
  ['Can generators of different sizes or makes run in parallel?', 'Often, yes. Each set needs a governor and AVR that a load-sharing controller can trim, compatible controllers on all sets, and alternators that will not circulate harmonic current in the neutral when paralleled (winding pitch matters here). We check all of this at the survey before recommending it.'],
  ['Is one large generator better than two smaller ones in parallel?', 'It depends on the site. One set is simpler and needs less switchgear. Two or more in parallel give redundancy and let a small set carry light load efficiently, at the cost of more controls and breakers. We set out both options for your load.'],
  ['Can my existing generators be upgraded to run in parallel?', 'Usually, if the engines have, or can be fitted with, governors that accept a speed-trim signal, and the AVRs accept an excitation-trim input. The work is a new controller on each set, a motorised breaker per set, a common busbar and the load-share wiring.'],
  ['Can I run my generator in parallel with Kenya Power?', 'Only with Kenya Power’s approval, and with the interconnection protection the utility requires, such as loss-of-mains, reverse power and voltage and frequency limits, comparable to the G59/G99 requirements used in the UK. We do not connect a generator in parallel with the grid without that approval. A normal changeover, where the generator and the mains are never connected together, does not involve paralleling.'],
  ['What is the difference between synchronising and an ATS changeover?', 'An automatic transfer switch disconnects the load from one source before connecting it to the other, so there is a short break. Synchronising matches two live sources so they can be connected together without a break, either generator to generator or, where approved, generator to mains.'],
  ['What happens if a generator is closed out of phase?', 'A very large current and a sudden torque shock: it can damage couplings, alternator windings, the engine and the breaker, and will usually trip the set. That is why closing is left to a check-sync relay or controller rather than done by eye.'],
  ['What warranty do you give?', 'Our workmanship on synchronisation, retrofit and repair work carries a 6-month warranty. Generator sets bought from us carry our 2-year warranty.'],
];

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Service',
      '@id': `${URL}#service`,
      name: 'Generator synchronisation and paralleling',
      serviceType: ['Generator synchronisation', 'Generator paralleling', 'Synchronising panel installation', 'Load sharing commissioning'],
      description: DESCRIPTION,
      url: URL,
      image: `${SITE}${HERO_SRC}`,
      provider: { '@id': `${SITE}/#organization` },
      areaServed: { '@type': 'Country', name: 'Kenya' },
    },
    {
      '@type': 'FAQPage',
      mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: SITE },
        { '@type': 'ListItem', position: 2, name: 'Services', item: `${SITE}/services` },
        { '@type': 'ListItem', position: 3, name: 'Generator Synchronisation', item: URL },
      ],
    },
  ],
};

/** Two sets, each with its own sync breaker, onto one busbar; mains on its own breaker. */
function ParallelingDiagram() {
  const set = (x: number, n: number) => (
    <g key={n}>
      <circle cx={x} cy="60" r="28" fill="#0a0a0a" stroke="#f59e0b" strokeWidth="2.5" />
      <text x={x} y="66" textAnchor="middle" fontSize="16" fontWeight="bold" fill="#f59e0b">G{n}</text>
      <rect x={x + 44} y="38" width="96" height="44" rx="6" fill="#0f172a" stroke="#64748b" />
      <text x={x + 92} y="56" textAnchor="middle" fontSize="11" fill="#e2e8f0">Sync and</text>
      <text x={x + 92} y="71" textAnchor="middle" fontSize="11" fill="#e2e8f0">load-share controller</text>
      <line x1={x} y1="88" x2={x} y2="140" stroke="#94a3b8" strokeWidth="2.5" />
      <rect x={x - 20} y="140" width="40" height="30" rx="4" fill="none" stroke="#22c55e" strokeWidth="2.5" />
      <text x={x} y="160" textAnchor="middle" fontSize="12" fill="#22c55e">CB{n}</text>
      <text x={x + 28} y="152" fontSize="10" fill="#94a3b8">check-sync,</text>
      <text x={x + 28} y="165" fontSize="10" fill="#94a3b8">motorised</text>
      <line x1={x} y1="170" x2={x} y2="220" stroke="#94a3b8" strokeWidth="2.5" />
    </g>
  );
  return (
    <svg viewBox="0 0 760 340" className="h-auto w-full" role="img" aria-labelledby="sync-diagram-title sync-diagram-desc">
      <title id="sync-diagram-title">Two generators synchronised onto a common busbar</title>
      <desc id="sync-diagram-desc">
        Generator 1 and generator 2 each have a synchronising and load-sharing controller and a motorised breaker with
        check-sync. Both breakers close onto a common busbar that feeds the load. The controllers are linked by a
        load-share line. The mains supply connects to the busbar through its own breaker; paralleling with the mains
        needs Kenya Power approval and utility protection.
      </desc>
      {set(110, 1)}
      {set(350, 2)}
      <line x1="250" y1="60" x2="394" y2="60" stroke="#38bdf8" strokeWidth="2" strokeDasharray="6 5" />
      <text x="322" y="30" textAnchor="middle" fontSize="11" fill="#38bdf8">load-share line</text>
      <line x1="322" y1="34" x2="322" y2="56" stroke="#38bdf8" strokeWidth="1" />
      <rect x="560" y="32" width="150" height="56" rx="6" fill="#0f172a" stroke="#64748b" />
      <text x="635" y="56" textAnchor="middle" fontSize="12" fill="#e2e8f0">Kenya Power</text>
      <text x="635" y="73" textAnchor="middle" fontSize="12" fill="#e2e8f0">mains supply</text>
      <line x1="635" y1="88" x2="635" y2="140" stroke="#94a3b8" strokeWidth="2.5" />
      <rect x="615" y="140" width="40" height="30" rx="4" fill="none" stroke="#f87171" strokeWidth="2.5" />
      <text x="635" y="160" textAnchor="middle" fontSize="12" fill="#f87171">MB</text>
      <line x1="635" y1="170" x2="635" y2="220" stroke="#94a3b8" strokeWidth="2.5" />
      <line x1="60" y1="220" x2="710" y2="220" stroke="#22d3ee" strokeWidth="6" />
      <text x="230" y="212" textAnchor="middle" fontSize="12" fill="#22d3ee">common busbar</text>
      <line x1="470" y1="220" x2="470" y2="270" stroke="#94a3b8" strokeWidth="2.5" />
      <rect x="420" y="270" width="100" height="40" rx="6" fill="none" stroke="#e2e8f0" strokeWidth="2" />
      <text x="470" y="295" textAnchor="middle" fontSize="14" fill="#e2e8f0">LOAD</text>
      <text x="560" y="250" fontSize="10" fill="#fca5a5">Mains paralleling only with</text>
      <text x="560" y="264" fontSize="10" fill="#fca5a5">Kenya Power approval and</text>
      <text x="560" y="278" fontSize="10" fill="#fca5a5">utility protection</text>
    </svg>
  );
}

const h2 = 'mb-4 text-2xl font-bold text-white md:text-3xl';
const p = 'mb-4 leading-relaxed text-slate-300';

export default function GeneratorSynchronisationPage() {
  const wa = getWhatsAppUrl(CONTACT.PRIMARY_WHATSAPP, 'Hello, I need help with generator synchronisation.');
  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <nav aria-label="Breadcrumb" className="mb-6 text-sm text-slate-400">
          <ol className="flex flex-wrap items-center gap-2">
            <li><Link href="/" className="hover:text-amber-400">Home</Link></li>
            <li aria-hidden="true">/</li>
            <li><Link href="/services" className="hover:text-amber-400">Services</Link></li>
            <li aria-hidden="true">/</li>
            <li className="text-slate-300" aria-current="page">Generator Synchronisation</li>
          </ol>
        </nav>

        <header className="grid items-center gap-8 md:grid-cols-[1.4fr_1fr]">
          <div>
            <h1 className="text-3xl font-bold leading-tight md:text-5xl">Generator Synchronisation &amp; Paralleling in Kenya</h1>
            <p className="mt-5 text-lg leading-relaxed text-slate-300">
              We design, fit, commission and repair synchronising systems that let two or more generators run in parallel
              and share the load: controllers, motorised breakers, busbars, load-share wiring and protection, on new
              installations and on sets already in service. Our engineers work in Nairobi and across Kenya.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={`tel:${CONTACT.PRIMARY_PHONE_INTL}`} className="rounded-lg bg-amber-500 px-5 py-3 font-semibold text-black hover:bg-amber-400">
                Call {PHONE_DISPLAY}
              </a>
              <a href={wa} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-emerald-500/60 px-5 py-3 font-semibold text-emerald-300 hover:bg-emerald-500/10">
                WhatsApp us
              </a>
              <Link href="/contact" className="rounded-lg border border-slate-600 px-5 py-3 font-semibold text-slate-200 hover:border-amber-500">
                Send a message
              </Link>
            </div>
          </div>
          <figure className="overflow-hidden rounded-2xl border border-white/10 bg-gray-950">
            <Image
              src={HERO_SRC}
              alt={HERO.alt}
              width={HERO.width}
              height={HERO.height}
              priority
              sizes="(max-width: 768px) 100vw, 40vw"
              className="h-auto w-full"
            />
            <figcaption className="px-4 py-3 text-sm text-slate-300">{HERO.caption}</figcaption>
          </figure>
        </header>

        <section className="mt-14" aria-labelledby="what">
          <h2 id="what" className={h2}>What synchronisation is</h2>
          <p className={p}>
            A generator can only be connected to a busbar that is already live, whether that bus is fed by another
            generator or by the mains, when the two match at the instant the breaker closes. Four things have to agree:
          </p>
          <dl className="grid gap-4 sm:grid-cols-2">
            {CONDITIONS.map(([term, text]) => (
              <div key={term} className="rounded-xl border border-slate-700 bg-slate-900/50 p-4">
                <dt className="font-bold text-amber-300">{term}</dt>
                <dd className="mt-1 text-sm leading-relaxed text-slate-300">{text}</dd>
              </div>
            ))}
          </dl>
          <p className={`${p} mt-4`}>
            On a modern panel the controller does this automatically: it trims the engine speed and the excitation until
            the incoming set is inside the closing window, then closes the breaker, with a check-sync function that
            refuses the close if the window is missed. Once on the bus, the controllers share the load in kW and kVAr in
            proportion to each set&apos;s rating. The full theory, with diagrams, is in our{' '}
            <Link href="/generators/maintenance#generator-synchronization" className="text-amber-400 underline underline-offset-2 hover:text-amber-300">
              generator synchronisation guide
            </Link>.
          </p>
        </section>

        <section className="mt-12" aria-labelledby="when">
          <h2 id="when" className={h2}>When a site needs it</h2>
          <ul className="space-y-2">
            {WHEN.map((w) => (
              <li key={w} className="flex gap-3 text-slate-300">
                <span className="mt-1.5 shrink-0 text-amber-400" aria-hidden="true">▪</span>
                <span>{w}</span>
              </li>
            ))}
          </ul>
          <div className="mt-6 rounded-xl border border-red-500/40 bg-red-500/5 p-5">
            <h3 className="font-bold text-red-300">Paralleling with the Kenya Power grid</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Running a generator in parallel with the mains, even briefly for a no-break transfer, needs Kenya Power&apos;s
              approval and the interconnection protection the utility requires: loss-of-mains detection, reverse power,
              and voltage and frequency limits, comparable to the G59/G99 requirements used in the UK. We do not
              parallel a set with the grid without that approval. If you only need the generator to take over when the
              mains fails, an{' '}
              <Link href="/services/ats-changeover" className="text-amber-400 underline underline-offset-2 hover:text-amber-300">automatic changeover</Link>{' '}
              never connects the two together and needs no paralleling at all.
            </p>
          </div>
        </section>

        <section className="mt-12" aria-labelledby="diagram">
          <h2 id="diagram" className={h2}>How a paralleled system is arranged</h2>
          <figure className="rounded-2xl border border-white/10 bg-slate-900/40 p-4">
            <ParallelingDiagram />
            <figcaption className="mt-3 text-sm text-slate-400">
              Each set closes onto the common busbar through its own motorised breaker once its controller has matched
              it to the bus. The mains breaker (MB) is interlocked so the sets never parallel with the grid unless that
              has been approved and protected.
            </figcaption>
          </figure>
        </section>

        <section className="mt-12" aria-labelledby="work">
          <h2 id="work" className={h2}>What our work involves</h2>
          <ol className="space-y-4">
            {WORK.map(([step, text], i) => (
              <li key={step} className="flex gap-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-500 font-bold text-black">{i + 1}</span>
                <p className="leading-relaxed text-slate-300"><strong className="text-white">{step}.</strong> {text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-12" aria-labelledby="retrofit">
          <h2 id="retrofit" className={h2}>Retrofitting older generators</h2>
          <p className={p}>
            Many sites that need synchronisation already own their generators. Older sets can usually be brought
            into a paralleled system: a mechanical governor may need an electronic actuator or a governor that accepts a
            speed-trim signal, the AVR must accept an excitation-trim input, and the old panel is replaced or rebuilt
            around a synchronising controller with a motorised breaker. Where a set cannot be made to share load
            reliably, the survey says so before any money is spent on it.
          </p>
          <p className={p}>
            The same controllers also handle automatic mains failure starting, so synchronising and{' '}
            <Link href="/solutions/diesel-automation" className="text-amber-400 underline underline-offset-2 hover:text-amber-300">AMF automation</Link>{' '}
            are usually designed together.
          </p>
        </section>

        <section className="mt-12" aria-labelledby="faults">
          <h2 id="faults" className={h2}>Synchronising faults we fix</h2>
          <div className="space-y-3">
            {FAULTS.map(([fault, cause]) => (
              <div key={fault} className="rounded-xl border border-slate-700 bg-slate-900/50 p-4">
                <h3 className="font-bold text-white">{fault}</h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-300">{cause}</p>
              </div>
            ))}
          </div>
          <p className={`${p} mt-4`}>
            For fault and repair work we find the cause first, then explain it and the options. We confirm the repair
            cost and turnaround time with you before any work starts.
          </p>
          <p className={p}>
            Controller alarms and settings are covered in the{' '}
            <Link href="/repair-centre/controllers" className="text-amber-400 underline underline-offset-2 hover:text-amber-300">controller repair guides</Link>,
            and engine or alternator faults behind a set that will not share load go to our{' '}
            <Link href="/services/generator-repairs" className="text-amber-400 underline underline-offset-2 hover:text-amber-300">generator repair service</Link>.
          </p>
        </section>

        <section className="mt-12" aria-labelledby="photos">
          <h2 id="photos" className={h2}>Controls and synchronisation work, in our own photographs</h2>
          <p className={p}>
            Deep Sea DSE8610 MKII synchronising and load-sharing controllers fitted to a CAT set and a second canopy set,
            with the AVR and control wiring re-terminated by our own team. Tap any picture to open it at full size.
          </p>
          <ShotGrid shots={CONTROL_SHOTS} />
        </section>

        <section className="mt-12" aria-labelledby="warranty">
          <h2 id="warranty" className={h2}>Warranty</h2>
          <p className={p}>
            Our workmanship on synchronisation, retrofit and repair work carries a 6-month warranty. Generator sets bought
            from us carry our 2-year warranty. See the{' '}
            <Link href="/warranty" className="text-amber-400 underline underline-offset-2 hover:text-amber-300">warranty terms</Link>.
          </p>
        </section>

        <section className="mt-12" aria-labelledby="faq">
          <h2 id="faq" className={h2}>Questions about synchronisation</h2>
          <div className="space-y-4">
            {FAQ.map(([q, a]) => (
              <div key={q} className="rounded-xl border border-slate-700 bg-slate-900/50 p-5">
                <h3 className="font-bold text-white">{q}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">{a}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-12 rounded-2xl border border-amber-500/40 bg-amber-500/5 p-6 md:p-8" aria-labelledby="book">
          <h2 id="book" className="text-2xl font-bold text-white">Talk to an engineer about your generators</h2>
          <p className="mt-3 leading-relaxed text-slate-300">
            Tell us how many sets you have, their make and kVA rating, the controllers fitted now, and what you need the
            system to do. A photograph of each rating plate and control panel on WhatsApp helps.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <a href={`tel:${CONTACT.PRIMARY_PHONE_INTL}`} className="rounded-lg bg-amber-500 px-5 py-3 font-semibold text-black hover:bg-amber-400">
              Call {PHONE_DISPLAY}
            </a>
            <a href={wa} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-emerald-500/60 px-5 py-3 font-semibold text-emerald-300 hover:bg-emerald-500/10">
              WhatsApp us
            </a>
            <Link href="/contact" className="rounded-lg border border-slate-600 px-5 py-3 font-semibold text-slate-200 hover:border-amber-500">
              Contact page
            </Link>
          </div>
          <p className="mt-5 text-sm text-slate-400">
            EmersonEIMS, {CONTACT.ADDRESS.full}. Email {CONTACT.PRIMARY_EMAIL}.
          </p>
        </section>
      </div>
    </div>
  );
}
