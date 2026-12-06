import * as React from 'react';
import Link from 'next/link';
import QuickInquiryForm from '@/components/forms/QuickInquiryForm';
import {
  HubShell,
  SectionHeading,
  Card,

  SampleBadge,
} from '@/components/hub/HubShell';
import { HUB_TOOLS } from '@/components/hub/hub-tools';
import HubPhoto from '@/components/hub/HubPhoto';
import { hubPhotoExists } from '@/components/hub/hub-photo-availability';
import { HUB_HERO_PHOTO, HUB_TOOL_PHOTOS } from '@/components/hub/hub-photos';
import { StatusBar } from '@/components/charts/dataviz';
import LazyLockedChart from '@/components/charts/LazyLockedChart';
import { HubLandingGuide } from '@/components/tools/guides/HubGuides';

/*
 * This title, NOT the one in app/hub/layout.tsx, is what /hub actually serves.
 * The layout title was retitled on 2026-08-06 and the live page kept showing
 * "Solar & UPS Intelligence Hub" anyway — page metadata overrides layout
 * metadata for the page itself, so the layout edit only ever reached the
 * sub-pages. Both now say the same thing; edit them together.
 *
 * "Intelligence Hub" is not a search anyone performs. Position 34.7 — page
 * four — with 7 impressions and zero clicks. The words people type are "UPS
 * sizing", "inverter battery calculator", "how long will my UPS last". The
 * "Hub" branding is untouched everywhere it is visible on the page itself.
 */
export const metadata = {
  // Self-referential canonical. Declared here so this route does not depend
  // on the root layout reading headers() — that call forced the whole site
  // to render dynamically and disabled browser caching everywhere.
  alternates: { canonical: 'https://www.emersoneims.com/hub' },
  // 2026-12-06: title and h1 now name the same thing. The page is a hub of tools, not one
  // calculator; "UPS" and "inverter" stay because that is what it ranks for. Since the 2026-12-06
  // hub fix the Quotation Audit takes the customer's own quote, so the description names it again.
  // Tool captions below were rewritten the same day to say what each tool now does (audit M1-M12).
  title: 'Solar, UPS & Inverter Sizing Tools — Free',
  description:
    'Free UPS, inverter and battery sizing tools for Kenya: UPS runtime, battery bank, inverter and cable sizing, quote checks, lifecycle cost and power quality, by EmersonEIMS engineers.',
};

/* ---------- Local content ---------- */

const FLAGSHIP_TOOL = {
  href: '/hub/simulator',
  title: 'Smart Sizing Cockpit',
  caption:
    'Get the kVA, derate and battery picture right before you quote or audit. Sizing is the upstream decision; everything downstream improves when sizing is correct.',
  meta: 'Cockpit · sample dataset · units shown on every value',
} as const;

const TOOL_CAPTIONS: Record<string, string> = {
  '/hub/verifier':             'Enter your appliances and the quote you were given: inverter kW and surge, battery voltage and BMS, night-time energy and solar output are checked, with the sizes your loads need and the cost over time from your own prices.',
  '/hub/ups-lab':              'UPS Live Lab — interactive cockpit. Pick an example UPS class or enter your own unit’s VA and W, add loads, and see load, headroom, runtime and alarms calculated from your inputs (not a live feed).',
  '/hub/quote-audit':          'Paste or type a supplier quote: generator, cable and breaker ratings, battery and inverter voltages, missing items and vague wording are checked line by line. Export the audit to PDF or Excel.',
  '/hub/product-intelligence': 'Browse the catalogue: gensets, UPS, batteries and PV strings, with traceable specs.',
  '/hub/installation':         'Installation Visualizer — example single-line diagrams for home, SME and data-centre systems, with the battery cable and fuse calculated, and earthing and surge-protection guidance.',
  '/hub/authenticity':         'Authenticity Check — a pass/fail checklist of what to ask for and inspect (serials, documents, labels, seals) before you accept equipment.',
  '/hub/maintenance':          'Maintenance Planner — an editable task list with intervals per battery chemistry and inverter; generator intervals come from the maker’s manual.',
  '/hub/safety':               'Safety & Fire Prevention — thermal-runaway, ventilation, clearance, PPE and fire-class extinguisher matrix.',
  '/hub/abuse':                'Abuse / Misuse guide — what over-discharge, bypassed protection or under-voltage running does to batteries and equipment, in plain terms.',
  '/hub/power-quality':        'Power Quality spot check — enter your measured voltage, frequency and harmonics and compare them with EN 50160 and IEEE 519-2022 limits.',
  '/hub/lifecycle':            'Lifecycle Cost Calculator — discounted cost of grid-only, grid + diesel and solar hybrid from your own tariff and quotes, with battery and inverter replacements, PV degradation, payback and IRR.',
  '/hub/doc-pack':             'Documentation Pack — printable installer & commissioning bundle with SLD reference, checklist, acceptance test record and sign-off.',
  '/hub/learn':                'Learning Mode — short structured lessons. Client basics on the Client side; engineering depth on the Pro side.',
  '/hub/diagnostics':          'Service-due tracker from your own service dates, plus step-by-step fault guides for solar, UPS and inverter problems.',
  '/hub/solar-ups':            'Calculators: battery bank, inverter with motor starting, battery cable and fuse, UPS runtime with Peukert, and fuel saved by adding solar to a generator. Plus example solar and UPS dashboards.',
  '/hub/library':              'Published repair guides for solar, UPS and inverter faults, searchable by topic.',
};

const TOOL_CARDS = HUB_TOOLS.filter(
  (t) => t.href !== '/hub' && t.href !== '/hub/simulator',
).map((t) => ({
  href: t.href,
  title: t.label,
  caption: TOOL_CAPTIONS[t.href] ?? '',
  meta: t.short,
}));

const HOURS = Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2, '0')}:00`);
const SAMPLE_MAINS = [
  120, 110, 105, 100, 98, 102, 130, 180, 220, 240, 250, 245,
  240, 235, 230, 225, 220, 215, 210, 200, 180, 160, 140, 125,
];
const SAMPLE_PV = [
  0, 0, 0, 0, 0, 5, 25, 60, 110, 160, 195, 215,
  220, 215, 195, 160, 110, 60, 25, 5, 0, 0, 0, 0,
];

export default function HubLandingPage() {
  return (
    <HubShell
      active="/hub"
      title="Solar, UPS & Inverter Sizing Tools"
      caption="All engineering tools in one workspace. Sizing, audit, product intelligence, diagnostics, solar/UPS and the case library."
    >      {/* Hero photo strip — anchors the page in real installations.
          Image is sourced from components/hub/hub-photos.ts so the file
          lives at /public/images/hub/hub-hero.webp; until that file is
          uploaded the gradient placeholder shows automatically. */}
      <section aria-labelledby="hub-hero-photo" className="mb-8">
        <h2 id="hub-hero-photo" className="sr-only">
          Real installations
        </h2>
        <HubPhoto
          photo={HUB_HERO_PHOTO}
          available={hubPhotoExists(HUB_HERO_PHOTO.src)}
          aspect="aspect-[16/6]"
          rounded="rounded-2xl"
          priority
          sizes="100vw"
        />
      </section>
      {/* Flagship tool ─────────────────────────────────────── */}
      <section aria-labelledby="hub-flagship" className="mb-8">
        <SectionHeading
          eyebrow="Flagship tool"
          title="Start here"
          caption="Sizing is the upstream decision. Get the kVA, derate and battery picture right before quoting or auditing."
        />
        <Link
          href={FLAGSHIP_TOOL.href}
          className="group relative block overflow-hidden rounded-xl border bg-surface-base p-6 shadow-sm transition-shadow hover:shadow-md focus:outline-none focus:ring-2 md:p-8"
          style={{
            borderColor: 'var(--color-border-subtle)',
            // @ts-expect-error custom prop fallback
            '--tw-ring-color': 'var(--color-brand-blue)',
          }}
        >
          <span
            aria-hidden
            className="absolute inset-y-0 left-0 w-1"
            style={{
              background:
                'linear-gradient(180deg, var(--color-brand-blue) 0%, var(--color-brand-gold-deep) 100%)',
            }}
          />
          <div className="grid items-stretch gap-6 md:grid-cols-[1fr_280px]">
            <div className="flex min-w-0 flex-col">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-ink-muted">
                Step 1 · Sizing
                <span className="status-chip status-chip--info">Recommended start</span>
                <span
                  className="status-chip"
                  style={{
                    background: 'rgba(11,18,32,0.92)',
                    color: 'var(--lamp-info)',
                    borderColor: 'transparent',
                  }}
                >
                  Cockpit edition
                </span>
              </div>
              <h3 className="mt-2 text-2xl font-semibold tracking-tight md:text-3xl">
                {FLAGSHIP_TOOL.title}
              </h3>
              <p className="mt-2 max-w-2xl text-sm text-ink-muted md:text-[15px]">
                {FLAGSHIP_TOOL.caption}
              </p>
              <div className="mt-3 text-xs text-ink-muted">{FLAGSHIP_TOOL.meta}</div>
              <div className="mt-auto pt-4">
                <span
                  className="inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-semibold text-white shadow-sm transition-transform group-hover:translate-x-0.5"
                  style={{ background: 'var(--color-brand-blue)' }}
                >
                  Open Cockpit <span aria-hidden>→</span>
                </span>
              </div>
            </div>
            <CockpitTeaser />
          </div>
        </Link>
      </section>

      {/* Tools grid ───────────────────────────────────────── */}
      <section aria-labelledby="hub-tools" className="mb-12">
        <SectionHeading
          eyebrow="Workspace"
          title="Other tools"
          caption="Build order: sizing → audit → intelligence → diagnostics → solar/UPS → library."
        />
        <ol className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {TOOL_CARDS.map((t, i) => {
            const photo = HUB_TOOL_PHOTOS[t.href];
            return (
            <li key={t.href}>
              <Link
                href={t.href}
                className="group relative block h-full overflow-hidden rounded-xl bg-surface-base p-5 transition-all hover:-translate-y-[2px] focus:outline-none"
                style={{
                  boxShadow:
                    '0 1px 0 0 rgba(255,255,255,0.6) inset,' +
                    ' 0 0 0 1px rgba(15,30,60,0.08),' +
                    ' 0 22px 45px -28px rgba(8,15,35,0.55)',
                }}
              >
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-x-0 top-0 h-[2px] opacity-70 transition-opacity group-hover:opacity-100"
                  style={{ background: 'linear-gradient(90deg, #0071e3 0%, #4cd2ee 40%, #c9a64a 80%, transparent 100%)' }}
                />
                {photo && (
                  <HubPhoto
                    photo={photo}
                    available={hubPhotoExists(photo.src)}
                    aspect="aspect-[16/9]"
                    rounded="rounded-md"
                    hideCaption
                    className="mb-3"
                    sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
                  />
                )}
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-muted">
                    Step {i + 2}
                  </span>
                  <span className="rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em]" style={{ background: 'rgba(0,113,227,0.08)', color: '#0071e3' }}>{t.meta}</span>
                </div>
                <h3 className="mt-2 text-base font-semibold tracking-tight">{t.title}</h3>
                <p className="mt-1 text-sm text-ink-muted">{t.caption}</p>
                <span className="mt-3 inline-flex items-center gap-1 text-sm font-bold" style={{ color: '#0071e3' }}>
                  Open <span aria-hidden className="transition-transform group-hover:translate-x-0.5">→</span>
                </span>
              </Link>
            </li>
            );
          })}
        </ol>
      </section>

      {/* Sample dashboards ────────────────────────────────── */}
      <section aria-labelledby="hub-overview" className="mb-12 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <SectionHeading
              eyebrow="Example"
              title="Site load profile"
              caption="Mains vs. solar over an example day"
            />
            <SampleBadge />
          </div>
          <LazyLockedChart
            type="line"
            title="Mains vs. PV generation"
            caption="Example dataset · hourly"
            unit="kW"
            decimals={0}
            labels={HOURS}
            series={[
              { label: 'Mains demand', data: SAMPLE_MAINS },
              { label: 'PV generation', data: SAMPLE_PV },
            ]}
          />
        </Card>

        <Card>
          <div className="mb-3 flex items-center justify-between">
            <SectionHeading eyebrow="Status" title="Plant health" />
            <SampleBadge />
          </div>
          <div className="space-y-4">
            <StatusBar
              label="Generator load"
              value={68}
              max={100}
              unit="%"
              thresholds={{ warning: 80, danger: 95, invert: true }}
            />
            <StatusBar
              label="Battery state of charge"
              value={42}
              max={100}
              unit="%"
              thresholds={{ danger: 20, warning: 40, success: 80 }}
            />
            <StatusBar
              label="Fuel level"
              value={310}
              max={500}
              unit="L"
              thresholds={{ danger: 75, warning: 150, success: 250 }}
            />
            <StatusBar
              label="Coolant temperature"
              value={86}
              max={110}
              unit="°C"
              thresholds={{ warning: 95, danger: 105, invert: true }}
            />
          </div>
          <div
            className="mt-5 border-t pt-4"
            style={{ borderColor: 'var(--color-border-subtle)' }}
          >
            <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-ink-muted">
              Example findings
            </div>
            <ul className="space-y-1.5 text-xs text-ink-secondary">
              <li className="flex items-center gap-2">
                <span className="status-chip status-chip--warning">warn</span>
                Coolant temp trending up &mdash; check radiator airflow
              </li>
              <li className="flex items-center gap-2">
                <span className="status-chip status-chip--info">info</span>
                Battery SoC 42% &mdash; recharge cycle scheduled 18:00
              </li>
              <li className="flex items-center gap-2">
                <span className="status-chip status-chip--success">ok</span>
                Generator load within nominal envelope
              </li>
            </ul>
          </div>
        </Card>
      </section>

      {/*
        Enquiry, added 2026-08-25.
        The hub demonstrated the tooling and then stopped — no form and no
        number anywhere on the page. Someone who has just read a sample load
        profile and recognised their own site is ready to talk; sending them
        away to find /contact loses most of them.
      */}
      <section aria-labelledby="hub-enquiry" className="mb-12">
        <Card>
          <SectionHeading
            eyebrow="Talk to an engineer"
            title="Want this running on your own site?"
            caption="Tell us the load and the location — we reply with what it would take"
          />
          <div className="mt-6 max-w-xl">
            <QuickInquiryForm
              service="Power Systems Consultation"
              ctaLabel="Request a consultation"
              source="hub"
            />
          </div>
          <p className="mt-5 text-xs text-ink-secondary">
            Or call{' '}
            <a href="tel:+254768860665" className="font-semibold underline">
              +254 768 860 665
            </a>
            . Embakasi workshop · engineers across all 47 counties.
          </p>
        </Card>
      </section>
      {/* Server-rendered guide (2026-12-06): what each working tool does, its method and limits. */}
      <HubLandingGuide />
    </HubShell>
  );
}

function CockpitTeaser() {
  return (
    <div
      className="relative overflow-hidden rounded-lg border p-3"
      style={{
        background:
          'radial-gradient(120% 120% at 0% 0%, rgba(60,90,160,0.18) 0%, transparent 55%), #0b1220',
        borderColor: '#2b3a5c',
        color: '#e6edf7',
        minHeight: 160,
      }}
      aria-hidden
    >
      <div
        className="flex items-center justify-between text-[9px] font-semibold uppercase tracking-[0.16em]"
        style={{ color: '#8a99b8' }}
      >
        <span>Cockpit · preview</span>
        <span style={{ color: '#c9a64a' }}>SU</span>
      </div>
      <div
        className="mt-2 rounded-md border px-3 py-2"
        style={{
          borderColor: '#1f2a44',
          background:
            'linear-gradient(180deg, rgba(0,0,0,0.18) 0%, rgba(0,0,0,0.02) 100%), #16203a',
        }}
      >
        <div
          className="text-[9px] font-semibold uppercase tracking-[0.18em]"
          style={{ color: '#8a99b8' }}
        >
          Recommended
        </div>
        <div className="flex items-baseline gap-1.5">
          <span
            style={{
              color: '#e6edf7',
              fontFamily: 'ui-monospace, "JetBrains Mono", monospace',
              fontWeight: 600,
              fontSize: 32,
              lineHeight: 1.1,
              textShadow: '0 0 10px rgba(76,210,238,0.35)',
              letterSpacing: '-0.01em',
            }}
          >
            250
          </span>
          <span style={{ color: '#6b7a99', fontSize: 11 }}>kVA</span>
        </div>
      </div>
      <div className="mt-2.5 grid grid-cols-3 gap-1.5">
        {(
          [
            { c: '#2cd07a', label: 'OK' },
            { c: '#ffb547', label: 'WARN' },
            { c: '#57a8ff', label: 'AC' },
          ] as const
        ).map((l) => (
          <div
            key={l.label}
            className="flex items-center gap-1.5 rounded-sm border px-1.5 py-1 text-[9px] font-semibold"
            style={{ borderColor: '#1f2a44', background: '#16203a', color: '#e6edf7' }}
          >
            <span
              className="inline-block h-1.5 w-1.5 rounded-full"
              style={{ background: l.c, boxShadow: `0 0 4px ${l.c}` }}
            />
            {l.label}
          </div>
        ))}
      </div>
      <div className="mt-2.5">
        <div
          className="mb-1 flex justify-between text-[9px] font-semibold uppercase tracking-[0.16em]"
          style={{ color: '#8a99b8' }}
        >
          <span>Load</span>
          <span style={{ color: '#e6edf7', fontFamily: 'ui-monospace, monospace' }}>
            72<span style={{ color: '#6b7a99' }}>%</span>
          </span>
        </div>
        <div className="flex gap-[2px]">
          {Array.from({ length: 16 }).map((_, i) => (
            <span
              key={i}
              className="h-1.5 flex-1 rounded-[1px]"
              style={{
                background: i < 11 ? '#2cd07a' : '#1f2a44',
                boxShadow: i < 11 ? '0 0 3px #2cd07a80' : undefined,
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
