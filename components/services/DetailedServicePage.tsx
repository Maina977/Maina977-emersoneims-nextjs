/**
 * DETAILED SERVICE PAGE: shared layout for the service pages added 2026-12-15
 * (owner: "well detailed, complete with illustrations, animations, frequently
 * asked questions, troubleshooting").
 *
 * Same structure and claim rules as /services/generator-synchronisation:
 *   - Server component: every word is in the server HTML.
 *   - No prices, client names, project counts, timelines or certifications.
 *   - Repair cost and turnaround are agreed before work starts; no days stated.
 *   - Warranty: 6 months workmanship; 2 years only on generator sets we sell.
 *   - Drawings are original SVG. Their animation is decorative, CSS only, and
 *     switched off for visitors who ask for reduced motion.
 */
import Link from 'next/link';
import type { ReactNode } from 'react';
import { CONTACT, getWhatsAppUrl } from '@/lib/constants/contact';

export const SITE = 'https://www.emersoneims.com';
const PHONE_DISPLAY = '+254 768 860 665';

export interface Figure {
  id: string;
  heading: string;
  drawing: ReactNode;
  caption: string;
}

export interface TroubleRow {
  symptom: string;
  causes: string;
  checks: string;
}

export interface DetailedService {
  slug: string;
  /** Absolute <title>, brand included, at most 60 characters. */
  title: string;
  description: string;
  breadcrumb: string;
  h1: string;
  lead: string;
  serviceName: string;
  serviceTypes: string[];
  /** Plain explanatory sections: heading, then paragraphs. */
  explain: ReadonlyArray<{ id: string; heading: string; paras: string[]; bullets?: string[] }>;
  figures: Figure[];
  /** What our work involves, in order. */
  steps: ReadonlyArray<readonly [string, string]>;
  troubleshootingIntro: string;
  troubleshooting: TroubleRow[];
  safety?: string;
  /** Makes we supply parts for or work on; no authorisation is implied. */
  makes?: string;
  faq: ReadonlyArray<readonly [string, string]>;
  related: ReadonlyArray<readonly [string, string]>;
  tellUs: string[];
  whatsappMessage: string;
}

/** Decorative animation for the drawings; nothing moves under prefers-reduced-motion. */
export const DRAWING_CSS = `
.eims-flow{stroke-dasharray:10 8;animation:eims-flow 1.6s linear infinite}
.eims-flow-slow{stroke-dasharray:6 10;animation:eims-flow 3s linear infinite}
.eims-spin{transform-box:fill-box;transform-origin:center;animation:eims-spin 2.4s linear infinite}
.eims-pulse{animation:eims-pulse 2s ease-in-out infinite}
.eims-rise{animation:eims-rise 3s ease-in-out infinite}
@keyframes eims-flow{to{stroke-dashoffset:-36}}
@keyframes eims-spin{to{transform:rotate(360deg)}}
@keyframes eims-pulse{0%,100%{opacity:.35}50%{opacity:1}}
@keyframes eims-rise{0%{transform:translateY(0);opacity:0}20%{opacity:1}100%{transform:translateY(-30px);opacity:0}}
@media (prefers-reduced-motion:reduce){.eims-flow,.eims-flow-slow,.eims-spin,.eims-pulse,.eims-rise{animation:none}}
`;

const h2 = 'mb-4 text-2xl font-bold text-white md:text-3xl';
const p = 'mb-4 leading-relaxed text-slate-300';
const a = 'text-amber-400 underline underline-offset-2 hover:text-amber-300';

export function serviceJsonLd(s: DetailedService) {
  const url = `${SITE}/services/${s.slug}`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Service',
        '@id': `${url}#service`,
        name: s.serviceName,
        serviceType: s.serviceTypes,
        description: s.description,
        url,
        provider: { '@id': `${SITE}/#organization` },
        areaServed: { '@type': 'Country', name: 'Kenya' },
      },
      {
        '@type': 'FAQPage',
        mainEntity: s.faq.map(([q, ans]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: ans } })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SITE },
          { '@type': 'ListItem', position: 2, name: 'Services', item: `${SITE}/services` },
          { '@type': 'ListItem', position: 3, name: s.breadcrumb, item: url },
        ],
      },
    ],
  };
}

export function serviceMetadata(s: DetailedService) {
  const url = `${SITE}/services/${s.slug}`;
  return {
    title: { absolute: s.title },
    description: s.description,
    alternates: { canonical: url },
    openGraph: { title: s.title, description: s.description, url, type: 'website' as const },
  };
}

function Buttons({ wa }: { wa: string }) {
  return (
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
  );
}

export default function DetailedServicePage({ s }: { s: DetailedService }) {
  const wa = getWhatsAppUrl(CONTACT.PRIMARY_WHATSAPP, s.whatsappMessage);
  const [first, ...more] = s.figures;
  return (
    <div className="min-h-screen bg-slate-950 text-white" data-service-page={s.slug}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceJsonLd(s)) }} />
      <style dangerouslySetInnerHTML={{ __html: DRAWING_CSS }} />

      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <nav aria-label="Breadcrumb" className="mb-6 text-sm text-slate-400">
          <ol className="flex flex-wrap items-center gap-2">
            <li><Link href="/" className="hover:text-amber-400">Home</Link></li>
            <li aria-hidden="true">/</li>
            <li><Link href="/services" className="hover:text-amber-400">Services</Link></li>
            <li aria-hidden="true">/</li>
            <li className="text-slate-300" aria-current="page">{s.breadcrumb}</li>
          </ol>
        </nav>

        <header className="grid items-center gap-8 md:grid-cols-[1.2fr_1fr]">
          <div>
            <h1 className="text-3xl font-bold leading-tight md:text-5xl">{s.h1}</h1>
            <p className="mt-5 text-lg leading-relaxed text-slate-300">{s.lead}</p>
            <Buttons wa={wa} />
          </div>
          {first && (
            <figure className="rounded-2xl border border-white/10 bg-slate-900/40 p-3" aria-labelledby={`${first.id}-cap`}>
              {first.drawing}
              <figcaption id={`${first.id}-cap`} className="mt-2 text-sm text-slate-400">{first.caption}</figcaption>
            </figure>
          )}
        </header>

        {s.explain.map((sec) => (
          <section key={sec.id} className="mt-14" aria-labelledby={sec.id}>
            <h2 id={sec.id} className={h2}>{sec.heading}</h2>
            {sec.paras.map((t) => <p key={t.slice(0, 40)} className={p}>{t}</p>)}
            {sec.bullets && (
              <ul className="space-y-2">
                {sec.bullets.map((b) => (
                  <li key={b} className="flex gap-3 text-slate-300">
                    <span className="mt-1.5 shrink-0 text-amber-400" aria-hidden="true">▪</span>
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}

        {more.map((f) => (
          <section key={f.id} className="mt-12" aria-labelledby={f.id}>
            <h2 id={f.id} className={h2}>{f.heading}</h2>
            <figure className="rounded-2xl border border-white/10 bg-slate-900/40 p-4">
              {f.drawing}
              <figcaption className="mt-3 text-sm text-slate-400">{f.caption}</figcaption>
            </figure>
          </section>
        ))}

        <section className="mt-12" aria-labelledby="work">
          <h2 id="work" className={h2}>What our work involves</h2>
          <ol className="space-y-4">
            {s.steps.map(([step, text], i) => (
              <li key={step} className="flex gap-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-500 font-bold text-black">{i + 1}</span>
                <p className="leading-relaxed text-slate-300"><strong className="text-white">{step}.</strong> {text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-12" aria-labelledby="troubleshooting">
          <h2 id="troubleshooting" className={h2}>Troubleshooting</h2>
          <p className={p}>{s.troubleshootingIntro}</p>
          <div className="overflow-x-auto rounded-xl border border-slate-700">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-slate-900 text-amber-300">
                <tr>
                  <th scope="col" className="p-3">Symptom</th>
                  <th scope="col" className="p-3">Likely causes</th>
                  <th scope="col" className="p-3">What to check</th>
                </tr>
              </thead>
              <tbody>
                {s.troubleshooting.map((r) => (
                  <tr key={r.symptom} className="border-t border-slate-800 align-top">
                    <th scope="row" className="p-3 font-semibold text-white">{r.symptom}</th>
                    <td className="p-3 text-slate-300">{r.causes}</td>
                    <td className="p-3 text-slate-300">{r.checks}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className={`${p} mt-4`}>
            For repair work we find the cause first, then explain it and the options. We confirm the repair cost and
            turnaround time with you before any work starts.
          </p>
          {s.safety && (
            <div className="mt-4 rounded-xl border border-red-500/40 bg-red-500/5 p-5">
              <h3 className="font-bold text-red-300">Safety</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">{s.safety}</p>
            </div>
          )}
        </section>

        {s.makes && (
          <section className="mt-12" aria-labelledby="makes">
            <h2 id="makes" className={h2}>Makes and parts</h2>
            <p className={p}>{s.makes}</p>
          </section>
        )}

        <section className="mt-12" aria-labelledby="warranty">
          <h2 id="warranty" className={h2}>Warranty</h2>
          <p className={p}>
            Our workmanship carries a 6-month warranty. Generator sets bought from us carry our 2-year warranty. See the{' '}
            <Link href="/warranty" className={a}>warranty terms</Link>.
          </p>
        </section>

        <section className="mt-12" aria-labelledby="faq">
          <h2 id="faq" className={h2}>Frequently asked questions</h2>
          <div className="space-y-4">
            {s.faq.map(([q, ans]) => (
              <details key={q} className="group rounded-xl border border-slate-700 bg-slate-900/50 p-5" open>
                <summary className="cursor-pointer font-bold text-white">{q}</summary>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">{ans}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="mt-12" aria-labelledby="related">
          <h2 id="related" className={h2}>Related services and guides</h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {s.related.map(([label, href]) => (
              <li key={href}><Link href={href} className={a}>{label}</Link></li>
            ))}
          </ul>
        </section>

        <section className="mt-12 rounded-2xl border border-amber-500/40 bg-amber-500/5 p-6 md:p-8" aria-labelledby="book">
          <h2 id="book" className="text-2xl font-bold text-white">Talk to an engineer</h2>
          <p className="mt-3 leading-relaxed text-slate-300">Send us what you have; a photograph on WhatsApp helps:</p>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-slate-300">
            {s.tellUs.map((t) => <li key={t}>{t}</li>)}
          </ul>
          <Buttons wa={wa} />
          <p className="mt-5 text-sm text-slate-400">
            EmersonEIMS, {CONTACT.ADDRESS.full}. Email {CONTACT.PRIMARY_EMAIL}.
          </p>
        </section>
      </div>
    </div>
  );
}
