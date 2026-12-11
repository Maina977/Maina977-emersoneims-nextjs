/**
 * Electronic Security & Perimeter Protection: division hub and complete guide (2026-12-05).
 *
 * Owner 2026-12-05 (first brief): new venture offering electric fencing and CCTV.
 * Owner 2026-12-05 (second brief): the page must be "very inclusive and well detailed": smart
 * calculators, a scientific calculator for material estimates, a planner that draws the customer's
 * property from its measurements, an illustrated materials guide, how to calculate materials, how to
 * operate and troubleshoot, positioning, generator/solar integration, benefits, who needs it, warranty;
 * modern and sophisticated, "screaming security".
 *
 * Rules applied here:
 *   - No prices (quote after a site survey). No brand names.
 *   - Warranty: 6 months workmanship + manufacturer's equipment warranty, nothing else.
 *   - PSRA registration is being applied for: no licence or registration claim on this page.
 *   - Only the two services actually offered are sold.
 *   - The guide lives on this page only; the two service pages link here instead of copying it.
 * Server component: all guide text and illustrations are in the HTML; only the tools and the form
 * run in the browser.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import SecurityCalculators from '@/components/security/SecurityCalculators';
import PropertyPlanner from '@/components/security/PropertyPlanner';
import ScientificCalculator from '@/components/security/ScientificCalculator';
import CameraPositioning from '@/components/security/CameraPositioning';
import {
  WallTopFenceSection,
  FreeStandingFenceElevation,
  EarthingDiagram,
  GateUnderRunDiagram,
  FenceZonesDiagram,
  CctvTopologyDiagram,
  CameraMountingDiagram,
  DoriDiagram,
  PowerGridUpsDiagram,
  PowerSolarDiagram,
  PowerGeneratorDiagram,
  ProtectionLayersDiagram,
} from '@/components/security/illustrations';
import QuickInquiryForm from '@/components/forms/QuickInquiryForm';
import { BUSINESS_CONTACT } from '@/lib/services/allServices';
import { fenceMaterials, cctvStorage, TYPICAL_BITRATE_MBPS, WARNING_SIGN_INTERVAL_M } from '@/lib/security/calculators';
import materialArt from '@/lib/security/materialIllustrationMeta.json';
import {
  FENCE_MATERIALS, CCTV_MATERIALS, WHO_NEEDS_IT, BENEFITS, FENCE_POSITIONING, CAMERA_POSITIONING,
  POWER_OPTIONS, OPERATE_FENCE, OPERATE_CCTV, FENCE_FAULTS, CCTV_FAULTS, MAINTENANCE, HUB_FAQ,
  type MaterialItem, type Fault,
} from '@/lib/security/guide';

const URL = 'https://www.emersoneims.com/services/security-systems';

export const metadata: Metadata = {
  title: 'Electric Fencing & CCTV Installation Kenya | EmersonEIMS',
  description:
    'Electric fencing and CCTV in Kenya: installation, materials guide, property planner, calculators, positioning, solar and generator backup, operation and troubleshooting, by electrical engineers.',
  alternates: { canonical: URL },
  openGraph: {
    title: 'Electronic Security & Perimeter Protection | EmersonEIMS',
    description: 'Electric fencing and CCTV, installed with the power behind them: battery, solar and generator backup, earthing and surge protection.',
    type: 'website',
    url: URL,
    images: [{ url: 'https://www.emersoneims.com/og-image.jpg', width: 1200, height: 630, alt: 'EmersonEIMS electronic security' }],
  },
};

const SERVICES = [
  {
    href: '/services/electric-fencing',
    title: 'Electric fencing',
    text: 'Wall-top and free-standing security fences, solar fences, farm fencing, multi-zone alarm monitoring, repairs and maintenance.',
  },
  {
    href: '/services/cctv-installation',
    title: 'CCTV installation',
    text: 'IP and HD analogue systems, 4K and night-vision cameras, PTZ, solar CCTV, recorder storage, remote viewing, repairs and maintenance.',
  },
];

const STEPS = [
  ['Site survey', 'We walk the perimeter and buildings, measure, note gates, lighting, vegetation, power and earth conditions, and agree what each part of the system must do.'],
  ['Design', 'Fence strands, zones and energiser; camera positions, lenses and recording; the network, cabling and the backup power for all of it.'],
  ['Written quotation', 'An itemised scope and price for your site, not a per-metre or per-camera guess.'],
  ['Installation', 'Installed by our own technicians, with surge protection, earthing and tidy, labelled cabling.'],
  ['Commissioning and handover', 'Fence voltage and earth readings, camera views and recording checked and recorded; users shown how to operate the system and view footage.'],
  ['Maintenance', 'Scheduled inspections, battery and drive checks, cleaning, firmware updates and priority call-outs.'],
] as const;

const TOC: Array<[string, string]> = [
  ['protection', 'Total protection'],
  ['who', 'Who needs it'],
  ['fencing', 'How fencing works'],
  ['cctv', 'How CCTV works'],
  ['materials', 'Materials guide'],
  ['calculate', 'Calculating materials'],
  ['planner', 'Property planner'],
  ['calculators', 'Calculators'],
  ['positioning', 'Positioning'],
  ['power', 'Generator & solar'],
  ['operate', 'Operating'],
  ['troubleshooting', 'Troubleshooting'],
  ['warranty', 'Warranty'],
  ['faq', 'FAQ'],
  ['quote', 'Site survey'],
];

// Worked example: computed with the same tested functions the calculators use, so the page and
// the tools can never disagree.
const EX = { length: 40, width: 30, gateWidth: 4, strands: 6 };
const exPerimeter = 2 * (EX.length + EX.width);
const exFenceLength = exPerimeter - EX.gateWidth;
const exFence = fenceMaterials({ perimeterM: exFenceLength, strands: EX.strands, type: 'wall-top', corners: 4, gates: 1, zones: 1 });
const exCams = 6;
const exBitrate = TYPICAL_BITRATE_MBPS['4MP'].h265;
const exCctv = cctvStorage({ cameras: exCams, bitrateMbps: exBitrate, hoursPerDay: 24, retentionDays: 30, allowancePct: 20, poeWattsPerCamera: 7 });
const n = (v: number, d = 0) => v.toLocaleString('en-KE', { maximumFractionDigits: d, minimumFractionDigits: d });

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Service',
      '@id': `${URL}#service`,
      name: 'Electronic security and perimeter protection',
      serviceType: ['Electric fence installation', 'CCTV installation'],
      description: 'Electric fencing and CCTV installation, repairs and maintenance, with backup power, earthing and surge protection.',
      provider: { '@id': 'https://www.emersoneims.com/#organization' },
      areaServed: { '@type': 'Country', name: 'Kenya' },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.emersoneims.com' },
        { '@type': 'ListItem', position: 2, name: 'Services', item: 'https://www.emersoneims.com/services' },
        { '@type': 'ListItem', position: 3, name: 'Security Systems', item: URL },
      ],
    },
  ],
};

// ─── Presentation helpers ───────────────────────────────────────────────────────────────────
const card = 'rounded-2xl border border-cyan-500/15 bg-slate-950/70 shadow-[0_0_0_1px_rgba(34,211,238,0.03),0_20px_40px_-20px_rgba(0,0,0,0.8)] backdrop-blur';
const figureBox = 'rounded-2xl border border-cyan-500/15 bg-[#070c14] p-3 md:p-4';

function Section({ id, index, kicker, title, intro, children }: { id: string; index: string; kicker: string; title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-32">
      <p className="mb-2 font-mono text-xs uppercase tracking-[0.25em] text-cyan-400">
        <span className="text-amber-400">{index}</span> {'// '}{kicker}
      </p>
      <h2 className="mb-4 text-3xl font-bold tracking-tight text-white md:text-4xl">{title}</h2>
      {intro ? <div className="mb-8 max-w-3xl text-lg text-slate-300">{intro}</div> : null}
      {children}
    </section>
  );
}

function Figure({ children, caption }: { children: ReactNode; caption: string }) {
  return (
    <figure className={figureBox}>
      {children}
      <figcaption className="mt-3 text-sm text-slate-300">{caption}</figcaption>
    </figure>
  );
}

function HazardRule() {
  return <div aria-hidden="true" className="h-1.5 w-full rounded-full bg-[repeating-linear-gradient(135deg,#f59e0b_0_12px,#0b0f17_12px_24px)] opacity-70" />;
}

// The 32 material drawings are static files rendered from components/security/illustrations
// (tests/regression/security-material-svg-files.test.ts keeps them identical). Inline, each was sent
// twice (HTML + RSC payload) and the page passed 1 MB (Bing Site Scan, 2026-12-12). The inline SVG
// was sized width 100% / height auto by its own style; h-auto + width/height keep that, with no shift.
const MATERIAL_ART: Partial<Record<string, { title: string; width: number; height: number }>> = materialArt;

function MaterialCard({ m }: { m: MaterialItem }) {
  const art = MATERIAL_ART[m.key];
  return (
    <article className={`${card} flex flex-col overflow-hidden`}>
      <div className="border-b border-cyan-500/10 bg-[#070c14] p-3">
        {art ? (
          <img
            src={`/images/security/materials/${m.key}.svg`}
            alt={art.title}
            width={art.width}
            height={art.height}
            loading="lazy"
            decoding="async"
            className="mx-auto block h-auto w-full"
          />
        ) : null}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h4 className="mb-2 text-lg font-bold text-white">{m.name}</h4>
        <p className="mb-3 text-sm text-slate-300">{m.what}</p>
        <p className="mb-3 text-sm text-slate-300"><span className="font-semibold text-cyan-300">Choosing: </span>{m.choose}</p>
        <p className="mt-auto rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2 font-mono text-xs text-amber-200">QTY: {m.qty}</p>
      </div>
    </article>
  );
}

function FaultTable({ title, faults }: { title: string; faults: Fault[] }) {
  return (
    <div className={`${card} p-5`}>
      <h3 className="mb-4 text-xl font-bold text-white">{title}</h3>
      <div className="space-y-4">
        {faults.map((f) => (
          <div key={f.symptom} className="rounded-xl border border-slate-800 bg-black/40 p-4">
            <p className="mb-2 flex items-start gap-2 font-semibold text-red-300"><span aria-hidden="true" className="mt-1.5 inline-block h-2 w-2 shrink-0 rounded-full bg-red-500" />{f.symptom}</p>
            <p className="text-sm text-slate-300"><span className="font-semibold text-slate-200">Likely causes: </span>{f.causes}</p>
            <p className="mt-1 text-sm text-slate-300"><span className="font-semibold text-emerald-300">What you can safely check: </span>{f.check}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function Formula({ label, expr, result }: { label: string; expr: string; result: string }) {
  return (
    <div className="grid gap-1 border-b border-slate-800 py-3 md:grid-cols-[1.1fr_1.6fr_0.8fr] md:items-center md:gap-4">
      <p className="text-sm font-semibold text-slate-200">{label}</p>
      <p className="break-words font-mono text-sm text-cyan-300">{expr}</p>
      <p className="font-mono text-sm font-bold text-amber-300 md:text-right">{result}</p>
    </div>
  );
}

export default function SecuritySystemsPage() {
  return (
    <div className="min-h-screen bg-[#05080d] text-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* ── Hero ── */}
      <section className="relative overflow-hidden border-b border-cyan-500/20 px-6 pb-16 pt-20">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(34,211,238,0.07)_1px,transparent_1px),linear-gradient(90deg,rgba(34,211,238,0.07)_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_at_top,black_40%,transparent_75%)]" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-cyan-500/10 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 -left-24 h-96 w-96 rounded-full bg-amber-500/10 blur-3xl" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 font-mono text-xs uppercase tracking-[0.2em] text-emerald-300">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-emerald-400 motion-safe:animate-pulse" /> New division · perimeter armed
            </p>
            <h1 className="mb-6 text-4xl font-black tracking-tight md:text-6xl">
              Electronic Security <span className="bg-gradient-to-r from-cyan-300 to-amber-300 bg-clip-text text-transparent">&amp; Perimeter Protection</span>
            </h1>
            <p className="max-w-2xl text-xl text-slate-200">
              Electric fencing and CCTV, designed and installed by an electrical engineering company, with the battery,
              solar or generator backup, earthing and surge protection that keep them working when the power fails.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#quote" className="rounded-xl bg-gradient-to-r from-amber-600 to-amber-700 px-5 py-3 font-semibold text-white shadow-lg shadow-amber-900/40 hover:from-amber-700 hover:to-amber-800">Book a site survey</a>
              <a href="#planner" className="rounded-xl border border-cyan-400/40 bg-cyan-400/5 px-5 py-3 font-semibold text-cyan-200 hover:bg-cyan-400/10">Plan my property</a>
              <a href={`tel:${BUSINESS_CONTACT.phoneIntl}`} className="rounded-xl border border-slate-600 px-5 py-3 font-semibold text-slate-200 hover:bg-white/5">
                Call {BUSINESS_CONTACT.phoneDisplay}
              </a>
            </div>
            <dl className="mt-10 grid max-w-xl grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                ['Detect', 'fence alarms'],
                ['Record', 'every camera'],
                ['Alert', 'to your phone'],
                ['Backup', 'power built in'],
              ].map(([a, b]) => (
                <div key={a} className="rounded-xl border border-cyan-500/15 bg-black/40 p-3">
                  <dt className="font-mono text-sm font-bold uppercase text-cyan-300">{a}</dt>
                  <dd className="text-xs text-slate-300">{b}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className={figureBox}>
            <ProtectionLayersDiagram className="h-auto w-full" />
          </div>
        </div>
      </section>

      {/* ── In-page navigation ── */}
      <nav aria-label="On this page" className="sticky top-16 z-20 border-b border-cyan-500/10 bg-[#05080d]/90 backdrop-blur">
        <ul className="mx-auto flex max-w-6xl gap-2 overflow-x-auto px-6 py-3 text-sm [scrollbar-width:none]">
          {TOC.map(([id, label]) => (
            <li key={id} className="shrink-0">
              <a href={`#${id}`} className="block rounded-full border border-slate-700 px-3 py-1 text-slate-300 hover:border-cyan-400/60 hover:text-cyan-200">{label}</a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mx-auto max-w-6xl space-y-24 px-6 py-16">
        <section>
          <h2 className="mb-6 text-3xl font-bold text-white">What we install and maintain</h2>
          <div className="grid gap-6 md:grid-cols-2">
            {SERVICES.map((s) => (
              <Link key={s.href} href={s.href} className={`${card} group block p-6 transition hover:border-cyan-400/50`}>
                <h3 className="mb-2 text-2xl font-bold text-white">{s.title}</h3>
                <p className="text-slate-300">{s.text}</p>
                <span className="mt-4 inline-block font-mono text-sm text-cyan-300 group-hover:translate-x-1 motion-safe:transition">Scope, FAQs and calculator →</span>
              </Link>
            ))}
          </div>
        </section>

        <Section id="protection" index="01" kicker="Total protection" title="Why total protection works"
          intro="Security works in layers. A fence on its own can be crossed while nobody watches; cameras on their own only record a break-in. Together, with alarms and backup power, each layer covers the others' gaps.">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {BENEFITS.map((b, i) => (
              <div key={b.title} className={`${card} p-5`}>
                <p className="font-mono text-xs text-amber-400">L{i + 1}</p>
                <h3 className="mb-2 text-xl font-bold text-white">{b.title}</h3>
                <p className="text-sm text-slate-300">{b.text}</p>
              </div>
            ))}
          </div>
          <div className="mt-10 grid gap-6 text-slate-300 md:grid-cols-2">
            <p>
              Most security systems that fail do so for electrical reasons: a fence energiser or CCTV recorder on an
              unprotected supply that dies in a storm, a corroded fence earth, cameras lost to a surge on a long cable, or a
              system that simply stops at the first power cut. The cameras and wire are rarely the weak point.
            </p>
            <p>
              We design the power behind the security system as part of the job: a dedicated protected circuit, surge and
              lightning protection, a measured earth, and backup from batteries, a{' '}
              <Link href="/services/ups-systems" className="text-cyan-300 hover:underline">UPS</Link>,{' '}
              <Link href="/services/solar-energy" className="text-cyan-300 hover:underline">solar</Link> or the site{' '}
              <Link href="/generators" className="text-cyan-300 hover:underline">generator</Link>. One contractor is then
              responsible for the security system and the power it runs on, under one maintenance contract.
            </p>
          </div>
        </Section>

        <Section id="who" index="02" kicker="Who needs it" title="Who needs electric fencing and CCTV">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {WHO_NEEDS_IT.map((w) => (
              <div key={w.who} className={`${card} p-5`}>
                <h3 className="mb-2 text-lg font-bold text-cyan-200">{w.who}</h3>
                <p className="text-sm text-slate-300">{w.why}</p>
              </div>
            ))}
          </div>
          <p className="mt-6 max-w-3xl text-slate-300">
            Customers who already use our generator, solar or electrical services can have their security systems checked on
            the same maintenance visit.
          </p>
        </Section>

        <HazardRule />

        <Section id="fencing" index="03" kicker="Electric fencing" title="How an electric fence works"
          intro={<p>The energiser sends a short high-voltage pulse, typically thousands of volts, along the live strands about once a second. Anyone who touches a live strand and an earth strand (or the ground) completes the circuit and feels a sharp but brief shock. The energiser watches every pulse: a cut wire, a short or an earthing attempt sets off the alarm.</p>}>
          <div className="grid gap-6 lg:grid-cols-2">
            <Figure caption="Wall-top fence: straight and angled brackets, live (amber) and earth (green) strands evenly spaced on insulators.">
              <WallTopFenceSection className="h-auto w-full" />
            </Figure>
            <Figure caption="Free-standing fence: strain posts with stays take the tension; intermediate posts hold the strand spacing.">
              <FreeStandingFenceElevation className="h-auto w-full" />
            </Figure>
            <Figure caption="The earth system: at least three spikes, spaced apart and joined, well away from the building and power earth.">
              <EarthingDiagram className="h-auto w-full" />
            </Figure>
            <Figure caption="Gates: the pulse runs under the driveway in double-insulated cable in conduit, so the gate can open freely.">
              <GateUnderRunDiagram className="h-auto w-full" />
            </Figure>
          </div>
          <div className="mt-6 grid items-center gap-6 lg:grid-cols-[1fr_1fr]">
            <Figure caption="Zones: a multi-zone energiser tells you which side was attacked; the keypad and siren raise the alarm.">
              <FenceZonesDiagram className="h-auto w-full" />
            </Figure>
            <ul className="space-y-3 text-slate-300">
              <li><span className="font-semibold text-white">Safe by design.</span> The pulse lasts a tiny fraction of a second and its energy is limited by the energiser safety standard (IEC 60335-2-76), so a person can let go.</li>
              <li><span className="font-semibold text-white">Monitored.</span> Fence voltage and earth are measured on every pulse; alarms go to the siren, keypad and phones.</li>
              <li><span className="font-semibold text-white">Signed.</span> Yellow warning signs at least every {WARNING_SIGN_INTERVAL_M} m and at every gate.</li>
              <li><span className="font-semibold text-white">Backed up.</span> A battery in or beside the energiser keeps the fence live during power cuts.</li>
            </ul>
          </div>
        </Section>

        <Section id="cctv" index="04" kicker="CCTV" title="How a CCTV system works"
          intro="Cameras send video over cable to a recorder that stores it on surveillance drives and serves live and recorded views to monitors and phones. IP systems use one network cable per camera for picture and power (PoE); HD analogue systems use coaxial cable and suit upgrades of older installations.">
          <Figure caption="IP system: cameras → PoE switch → NVR with drives → router → phone app; inset, HD analogue cameras on coax to a DVR.">
            <CctvTopologyDiagram className="h-auto w-full" />
          </Figure>
          <div className="mt-6 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <caption className="sr-only">IP and HD analogue CCTV compared</caption>
              <thead className="border-b border-cyan-500/30 font-mono text-xs uppercase text-cyan-300">
                <tr><th className="py-2 pr-4">Feature</th><th className="py-2 pr-4">IP (network) cameras</th><th className="py-2">HD analogue cameras</th></tr>
              </thead>
              <tbody className="text-slate-300">
                {[
                  ['Cable', 'Cat6, power and data on one cable (PoE)', 'Coax plus a power pair'],
                  ['Distance per run', 'Up to 100 m (Ethernet), more with extenders or fibre', 'Longer runs on good coax'],
                  ['Picture', 'Up to 4K and beyond, smart analytics in the camera', 'Up to about 4K on newer formats'],
                  ['Recorder', 'NVR', 'DVR'],
                  ['Best for', 'New installations and growth', 'Upgrading sites with existing coax'],
                ].map(([a, b, c]) => (
                  <tr key={a} className="border-b border-slate-800"><th scope="row" className="py-2 pr-4 font-semibold text-slate-200">{a}</th><td className="py-2 pr-4">{b}</td><td className="py-2">{c}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        <HazardRule />

        <Section id="materials" index="05" kicker="Materials guide" title="Materials guide: what goes into the work"
          intro="Every part of a professional installation, what it does, how to choose it and how its quantity is worked out. Use it to read a quotation line by line.">
          <h3 className="mb-5 text-2xl font-bold text-amber-300">Electric fence materials</h3>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FENCE_MATERIALS.map((m) => <MaterialCard key={m.key} m={m} />)}
          </div>
          <h3 className="mb-5 mt-14 text-2xl font-bold text-cyan-300">CCTV materials</h3>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {CCTV_MATERIALS.map((m) => <MaterialCard key={m.key} m={m} />)}
          </div>
        </Section>

        <Section id="calculate" index="06" kicker="How to calculate" title="How to calculate the materials you need"
          intro={<p>A worked example for a {EX.length} m × {EX.width} m plot with a perimeter wall, one {EX.gateWidth} m gate and a {EX.strands}-strand wall-top fence, plus {exCams} cameras. The numbers below come from the same calculators you can use further down.</p>}>
          <div className="grid gap-6 lg:grid-cols-2">
            <div className={`${card} p-5`}>
              <h3 className="mb-2 text-xl font-bold text-amber-300">Electric fence</h3>
              <Formula label="1. Perimeter" expr={`2 × (${EX.length} + ${EX.width})`} result={`${n(exPerimeter)} m`} />
              <Formula label="2. Fence length" expr={`${exPerimeter} − ${EX.gateWidth} m gate`} result={`${n(exFenceLength)} m`} />
              <Formula label="3. Wire" expr={`${exFenceLength} × ${EX.strands} strands × 1.10`} result={`${n(exFence.wireM)} m`} />
              <Formula label="4. All supports" expr={`⌈${exFenceLength} ÷ 3 m⌉ + 1`} result={`${n(exFence.intermediateSupports + exFence.strainSupports)}`} />
              <Formula label="5. Strain supports" expr="sections + 1 + 4 corners + 2 per gate" result={`${n(exFence.strainSupports)}`} />
              <Formula label="6. Intermediate brackets" expr="all supports − strain supports" result={`${n(exFence.intermediateSupports)}`} />
              <Formula label="7. Insulators" expr={`supports × ${EX.strands} strands`} result={`${n(exFence.insulators)}`} />
              <Formula label="8. Tensioners" expr={`(sections + corners) × ${EX.strands}`} result={`${n(exFence.tensioners)}`} />
              <Formula label="9. Warning signs" expr={`⌈${exFenceLength} ÷ ${WARNING_SIGN_INTERVAL_M} m⌉`} result={`${n(exFence.warningSigns)}`} />
              <Formula label="10. Earth spikes" expr="at least 3 per zone" result={`${n(exFence.earthSpikes)}`} />
              <Formula label="11. HT cable" expr={`2 m × ${EX.strands} strands × 1 gate + 10 m leads`} result={`${n(exFence.htCableM)} m`} />
            </div>
            <div className={`${card} p-5`}>
              <h3 className="mb-2 text-xl font-bold text-cyan-300">CCTV</h3>
              <Formula label="1. Cameras" expr="4 corners + gate + front door" result={`${exCams}`} />
              <Formula label="2. Bitrate" expr={`4 MP H.265, typical ${exBitrate} Mbps × ${exCams}`} result={`${n(exCctv.combinedMbps)} Mbps`} />
              <Formula label="3. Per day" expr={`${n(exCctv.combinedMbps)} ÷ 8 × 3600 × 24 ÷ 1000`} result={`${n(exCctv.dailyGB, 1)} GB`} />
              <Formula label="4. 30 days" expr={`${n(exCctv.dailyGB, 1)} × 30 ÷ 1000`} result={`${n(exCctv.rawTB, 2)} TB`} />
              <Formula label="5. Storage to fit" expr="+ 20 % allowance" result={`${n(exCctv.withAllowanceTB, 2)} TB`} />
              <Formula label="6. Drives" expr="smallest common drive set" result={`${exCctv.suggestedDrives.count} × ${exCctv.suggestedDrives.sizeTB} TB`} />
              <Formula label="7. Recorder" expr={`${exCams} cameras → next size up`} result="8-channel" />
              <Formula label="8. PoE budget" expr={`${exCams} × 7 W × 1.25`} result={`${n(exCctv.poeBudgetW ?? 0)} W`} />
              <Formula label="9. Remote viewing" expr="all cameras at recording bitrate" result={`${n(exCctv.remoteViewAllMbps)} Mbps up`} />
              <p className="mt-4 text-sm text-slate-300">
                Cable is measured route by route on site: the path from each camera to the switch, plus about 20 % and 5 m
                per camera for drops and service loops. The property planner below estimates it from your plot.
              </p>
            </div>
          </div>
          <p className="mt-6 max-w-3xl text-sm text-slate-300">
            Estimates for planning only. The energiser rating, drive sizes and cable routes are confirmed at the site survey
            from the equipment data sheets and your site.
          </p>
        </Section>

        <Section id="planner" index="07" kicker="Smart planner" title="Draw your property, get the plan and the materials"
          intro="Enter your plot's measurements. The planner draws the fence, posts, warning signs, energiser, earth and suggested camera positions, and lists the materials. Nothing you enter leaves your browser.">
          <PropertyPlanner />
        </Section>

        <Section id="calculators" index="08" kicker="Calculators" title="Planning calculators and scientific calculator"
          intro="CCTV storage and network, electric fence materials and backup power, plus a full scientific calculator with ready-made material-estimate formulas.">
          <SecurityCalculators />
          <div className="mt-10">
            <h3 className="mb-4 text-2xl font-bold text-white">Scientific calculator for material estimates</h3>
            <ScientificCalculator />
          </div>
        </Section>

        <HazardRule />

        <Section id="positioning" index="09" kicker="Positioning" title="How to position fences and cameras for the result you need">
          <div className="grid gap-6 lg:grid-cols-2">
            <div className={`${card} p-5`}>
              <h3 className="mb-4 text-xl font-bold text-amber-300">Electric fence positioning</h3>
              <ul className="space-y-3 text-sm text-slate-300">
                {FENCE_POSITIONING.map((t) => <li key={t} className="flex gap-3"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rotate-45 bg-amber-400" />{t}</li>)}
              </ul>
            </div>
            <div className={`${card} p-5`}>
              <h3 className="mb-4 text-xl font-bold text-cyan-300">Camera positioning</h3>
              <ul className="space-y-3 text-sm text-slate-300">
                {CAMERA_POSITIONING.map((t) => <li key={t} className="flex gap-3"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-cyan-400" />{t}</li>)}
              </ul>
            </div>
          </div>
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <Figure caption="Mounting height and tilt: the steeper the tilt, the bigger the blind zone under the camera and the shorter the view.">
              <CameraMountingDiagram className="h-auto w-full" />
            </Figure>
            <Figure caption="Detect, observe, recognise, identify: the pixels on a person set what a camera can do at each distance (IEC 62676-4).">
              <DoriDiagram className="h-auto w-full" />
            </Figure>
          </div>
          <div className="mt-10">
            <h3 className="mb-4 text-2xl font-bold text-white">Camera positioning tool</h3>
            <CameraPositioning />
          </div>
        </Section>

        <Section id="power" index="10" kicker="Power" title="Running the system on mains, solar or a generator"
          intro="A security system is only as good as its power. These are the three ways we supply it; many sites combine them.">
          <div className="space-y-8">
            {POWER_OPTIONS.map((p) => {
              const Diagram = p.id === 'grid' ? PowerGridUpsDiagram : p.id === 'solar' ? PowerSolarDiagram : PowerGeneratorDiagram;
              return (
                <div key={p.id} className="grid items-center gap-6 lg:grid-cols-[1.1fr_0.9fr]">
                  <div className={figureBox}><Diagram className="h-auto w-full" /></div>
                  <div>
                    <h3 className="mb-2 text-2xl font-bold text-white">{p.title}</h3>
                    <p className="mb-3 text-slate-300">{p.intro}</p>
                    <ul className="space-y-2 text-sm text-slate-300">
                      {p.points.map((t) => <li key={t} className="flex gap-3"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />{t}</li>)}
                    </ul>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-8 text-slate-300">
            Size the battery and solar supply with the <a href="#calculators" className="text-cyan-300 hover:underline">backup power calculator</a>.
            Related services: <Link href="/services/ups-systems" className="text-cyan-300 hover:underline">UPS systems</Link>,{' '}
            <Link href="/services/solar-energy" className="text-cyan-300 hover:underline">solar energy</Link> and{' '}
            <Link href="/generators" className="text-cyan-300 hover:underline">generators</Link>.
          </p>
        </Section>

        <Section id="operate" index="11" kicker="Operating" title="How to operate your system">
          <div className="grid gap-6 lg:grid-cols-2">
            {[
              { t: 'Electric fence', steps: OPERATE_FENCE, c: 'text-amber-300' },
              { t: 'CCTV', steps: OPERATE_CCTV, c: 'text-cyan-300' },
            ].map((g) => (
              <div key={g.t} className={`${card} p-5`}>
                <h3 className={`mb-4 text-xl font-bold ${g.c}`}>{g.t}</h3>
                <ol className="space-y-4">
                  {g.steps.map((s, i) => (
                    <li key={s.title} className="flex gap-4">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-700 font-mono text-sm text-slate-200">{i + 1}</span>
                      <div><p className="font-semibold text-white">{s.title}</p><p className="text-sm text-slate-300">{s.text}</p></div>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
          <div className={`${card} mt-6 overflow-x-auto p-5`}>
            <h3 className="mb-4 text-xl font-bold text-white">Maintenance schedule</h3>
            <table className="w-full min-w-[520px] text-left text-sm">
              <caption className="sr-only">Recommended maintenance schedule</caption>
              <tbody className="text-slate-300">
                {MAINTENANCE.map((m) => (
                  <tr key={m.when} className="border-b border-slate-800"><th scope="row" className="w-36 py-3 pr-4 font-mono text-cyan-300">{m.when}</th><td className="py-3">{m.tasks}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        <Section id="troubleshooting" index="12" kicker="Troubleshooting" title="Troubleshooting"
          intro={<p><span className="font-semibold text-red-300">Never touch the fence wire or open the energiser.</span> The checks below are the ones you can safely do yourself; for anything else, call us and tell us what the keypad or recorder shows.</p>}>
          <div className="grid gap-6 lg:grid-cols-2">
            <FaultTable title="Electric fence" faults={FENCE_FAULTS} />
            <FaultTable title="CCTV" faults={CCTV_FAULTS} />
          </div>
        </Section>

        <Section id="process" index="13" kicker="Process" title="How a project runs">
          <ol className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {STEPS.map(([title, text], i) => (
              <li key={title} className={`${card} p-5`}>
                <p className="font-mono text-sm font-semibold text-amber-400">STEP {String(i + 1).padStart(2, '0')}</p>
                <h3 className="mb-2 text-lg font-bold text-white">{title}</h3>
                <p className="text-sm text-slate-300">{text}</p>
              </li>
            ))}
          </ol>
        </Section>

        <Section id="warranty" index="14" kicker="Warranty & safety" title="Warranty, safety and data protection">
          <div className="grid gap-6 lg:grid-cols-3">
            <div className={`${card} border-emerald-400/30 p-6`}>
              <p className="font-mono text-xs uppercase tracking-widest text-emerald-300">Workmanship</p>
              <p className="my-2 text-4xl font-black text-white">6 months</p>
              <p className="text-sm text-slate-300">Workmanship warranty of six months on installations and repairs.</p>
            </div>
            <div className={`${card} p-6`}>
              <p className="font-mono text-xs uppercase tracking-widest text-cyan-300">Equipment</p>
              <p className="my-2 text-2xl font-bold text-white">Manufacturer’s warranty</p>
              <p className="text-sm text-slate-300">Energisers, cameras, recorders, drives and batteries carry their manufacturer’s warranty, stated on your quotation.</p>
            </div>
            <div className={`${card} p-6`}>
              <p className="font-mono text-xs uppercase tracking-widest text-amber-300">Aftercare</p>
              <p className="my-2 text-2xl font-bold text-white">Maintenance contracts</p>
              <p className="text-sm text-slate-300">Scheduled visits for the security system and the power behind it, with priority call-outs.</p>
            </div>
          </div>
          <ul className="mt-8 max-w-3xl list-disc space-y-2 pl-6 text-slate-300">
            <li>
              Electric fence energisers are installed to the manufacturer’s instructions and the IEC 60335-2-76 safety
              standard, with warning signs along the fence, and tested at commissioning.
            </li>
            <li>
              CCTV footage of people is personal data under Kenya’s Data Protection Act, 2019. We set retention to your
              policy, fit CCTV notices, secure remote access and avoid covering neighbouring property. The system owner is
              the data controller and may need to register with the Office of the Data Protection Commissioner.
            </li>
          </ul>
        </Section>

        <Section id="faq" index="15" kicker="FAQ" title="Questions about security systems">
          <div className="space-y-3">
            {HUB_FAQ.map((f) => (
              <details key={f.q} className={`${card} group p-5`}>
                <summary className="cursor-pointer list-none font-semibold text-white marker:hidden">
                  <span className="mr-2 font-mono text-cyan-400 group-open:text-amber-400">{'>'}</span>{f.q}
                </summary>
                <p className="mt-3 text-slate-300">{f.a}</p>
              </details>
            ))}
          </div>
        </Section>

        <section id="quote" className="scroll-mt-32">
          <div className="grid items-start gap-10 lg:grid-cols-2">
            <div>
              <p className="mb-2 font-mono text-xs uppercase tracking-[0.25em] text-cyan-400"><span className="text-amber-400">16</span> {'// '}Site survey</p>
              <h2 className="mb-4 text-3xl font-bold text-white md:text-4xl">Book a site survey</h2>
              <p className="mb-4 text-slate-300">
                Tell us where the site is and what you want to protect. We come back to arrange a survey and then send a
                written scope and quotation.
              </p>
              <p className="text-slate-300">
                Prefer to talk?{' '}
                <a href={`tel:${BUSINESS_CONTACT.phoneIntl}`} className="text-cyan-300 hover:underline">{BUSINESS_CONTACT.phoneDisplay}</a>
                {' · '}
                <a
                  href={`https://wa.me/${BUSINESS_CONTACT.whatsapp}?text=${encodeURIComponent('Hello EmersonEIMS, I would like a site survey for electric fencing / CCTV.')}`}
                  className="text-cyan-300 hover:underline"
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  WhatsApp
                </a>
              </p>
            </div>
            <div className="rounded-2xl border border-amber-500/30 bg-black/60 p-6 md:p-8">
              <QuickInquiryForm service="Electric fencing / CCTV" ctaLabel="Request a Site Survey" source="service-security-systems" />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
