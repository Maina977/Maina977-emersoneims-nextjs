/*
 * Shared server-rendered building blocks for the generator sales pages
 * (/voltka, /generators/used and the four used-brand pages), 2026-12-06.
 *
 * Server components only: every word renders into the HTML a crawler or an AI
 * assistant receives without running JavaScript. Contact details come from
 * lib/constants/contact.ts so the number can never drift from the rest of the site.
 */
import Link from 'next/link';
import type { ReactNode } from 'react';
import { CONTACT, getWhatsAppUrl } from '@/lib/constants/contact';

export type Faq = { q: string; a: string };

/** Section wrapper with a consistent rhythm and an anchor id. */
export function SalesSection({
  id,
  eyebrow,
  title,
  lead,
  children,
  tone = 'plain',
}: {
  id: string;
  eyebrow?: string;
  title: string;
  lead?: ReactNode;
  children?: ReactNode;
  tone?: 'plain' | 'raised';
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-h`}
      className={`scroll-mt-24 border-t border-white/5 py-16 ${tone === 'raised' ? 'bg-white/[0.02]' : ''}`}
    >
      <div className="container mx-auto max-w-6xl px-4">
        {eyebrow ? (
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-amber-400">{eyebrow}</p>
        ) : null}
        <h2 id={`${id}-h`} className="mb-4 text-3xl font-bold text-white md:text-4xl">
          {title}
        </h2>
        {lead ? <div className="mb-10 max-w-3xl text-lg leading-relaxed text-gray-300">{lead}</div> : null}
        {children}
      </div>
    </section>
  );
}

/** Call, WhatsApp and written-quotation buttons, with a pre-filled WhatsApp message. */
export function SalesCta({ message, quoteHref, title, text }: { message: string; quoteHref: string; title: string; text: string }) {
  return (
    <section aria-labelledby="sales-cta-h" className="border-t border-white/5 bg-gradient-to-r from-amber-950/40 via-black to-cyan-950/40 py-16">
      <div className="container mx-auto max-w-4xl px-4 text-center">
        <h2 id="sales-cta-h" className="mb-4 text-3xl font-bold text-white md:text-4xl">
          {title}
        </h2>
        <p className="mx-auto mb-8 max-w-2xl text-lg text-gray-300">{text}</p>
        <div className="flex flex-col justify-center gap-3 sm:flex-row">
          <a
            href={`tel:${CONTACT.PRIMARY_PHONE_INTL}`}
            className="rounded-lg bg-amber-500 px-8 py-3 font-bold text-black transition hover:bg-amber-400"
          >
            Call +254 768 860 665
          </a>
          <a
            href={getWhatsAppUrl(CONTACT.PRIMARY_WHATSAPP, message)}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg bg-green-600 px-8 py-3 font-bold text-white transition hover:bg-green-500"
          >
            WhatsApp us
          </a>
          <Link
            href={quoteHref}
            className="rounded-lg border border-white/30 px-8 py-3 font-bold text-white transition hover:bg-white/10"
          >
            Ask for a written quotation
          </Link>
        </div>
        <p className="mt-6 text-sm text-gray-400">
          The line is answered 24 hours. Workshop and warehouse: {CONTACT.ADDRESS.full}.
        </p>
      </div>
    </section>
  );
}

/**
 * Visible questions and answers. When withSchema is set, the FAQPage JSON-LD is
 * built from the SAME array, so the markup can never say something the page does not.
 */
export function FaqBlock({ id, title, faqs, withSchema = false }: { id: string; title: string; faqs: readonly Faq[]; withSchema?: boolean }) {
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
  return (
    <SalesSection id={id} eyebrow="Questions buyers ask" title={title}>
      {withSchema ? (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      ) : null}
      <div className="grid gap-4 md:grid-cols-2">
        {faqs.map((f) => (
          <div key={f.q} className="rounded-xl border border-white/10 bg-gray-950/70 p-6">
            <h3 className="mb-2 text-lg font-semibold text-amber-300">{f.q}</h3>
            <p className="leading-relaxed text-gray-300">{f.a}</p>
          </div>
        ))}
      </div>
    </SalesSection>
  );
}

/** A titled card list: used for "who it is for", process steps and similar. */
export function CardGrid({ items, cols = 3 }: { items: readonly { title: string; text: ReactNode; tag?: string }[]; cols?: 2 | 3 | 4 }) {
  const grid = cols === 4 ? 'lg:grid-cols-4 md:grid-cols-2' : cols === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3';
  return (
    <div className={`grid gap-5 ${grid}`}>
      {items.map((it) => (
        <div key={it.title} className="rounded-2xl border border-white/10 bg-gradient-to-br from-gray-900 to-gray-950 p-6">
          {it.tag ? <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-cyan-400">{it.tag}</p> : null}
          <h3 className="mb-2 text-lg font-semibold text-white">{it.title}</h3>
          <div className="leading-relaxed text-gray-400">{it.text}</div>
        </div>
      ))}
    </div>
  );
}

/** "After you buy" facts that are owner-confirmed (warranty, service network, response). */
export const AFTER_SALES_FACTS = {
  warranty: 'Two years on every generator we sell, new or used',
  firstService: 'A free first service on new VOLTKA sets',
  repairs: 'Six months on repairs and services we carry out afterwards',
  network: 'Eight mobile workshops, each crewed by an electrician and a mechanical engineer, covering all 47 counties',
  response: 'Emergency response under 4 hours in the Nairobi metro; 3 to 12 hours elsewhere in Kenya, depending on distance',
  founded: 'In business since 2011',
} as const;
