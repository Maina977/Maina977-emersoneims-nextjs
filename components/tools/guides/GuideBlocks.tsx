/*
 * Server-rendered building blocks for the free engineering tool guides (2026-12-06).
 *
 * The interactive tools (Building Suite, take-off, Solar Design Studio, SolarGenius Pro, the
 * UPS Live Lab, Solar & UPS) are client apps, so the HTML a crawler or an AI assistant receives
 * held 4-588 words. Each tool page now mounts the unchanged tool and, beside it, a guide built
 * from these blocks: what the tool computes and by which method, how to use it, its limits and
 * when to call an engineer. Server components only: every word is in the first HTML.
 */
import Link from 'next/link';
import type { ReactNode } from 'react';

export type GuideFaq = { q: string; a: string };

/** A guide section with an h2 and an anchor id. Never an h1: the page owns its one h1. */
export function GuideSection({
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
      className={`scroll-mt-24 border-t border-white/5 py-12 ${tone === 'raised' ? 'bg-white/[0.02]' : ''}`}
    >
      <div className="container mx-auto max-w-6xl px-4">
        {eyebrow ? (
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-amber-400">{eyebrow}</p>
        ) : null}
        <h2 id={`${id}-h`} className="mb-4 text-2xl font-bold text-white md:text-3xl">
          {title}
        </h2>
        {lead ? <div className="mb-8 max-w-3xl text-base leading-relaxed text-gray-300 md:text-lg">{lead}</div> : null}
        {children}
      </div>
    </section>
  );
}

/** Titled cards: one per calculator, module or idea. */
export function GuideCards({ items, cols = 3 }: { items: readonly { title: string; text: ReactNode; tag?: string }[]; cols?: 2 | 3 }) {
  return (
    <div className={`grid gap-4 ${cols === 2 ? 'md:grid-cols-2' : 'md:grid-cols-2 lg:grid-cols-3'}`}>
      {items.map((it) => (
        <div key={it.title} className="rounded-xl border border-white/10 bg-gray-950/70 p-5">
          {it.tag ? <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-cyan-400">{it.tag}</p> : null}
          <h3 className="mb-2 text-base font-semibold text-white">{it.title}</h3>
          <div className="text-sm leading-relaxed text-gray-300">{it.text}</div>
        </div>
      ))}
    </div>
  );
}

/** Numbered steps. */
export function GuideSteps({ steps }: { steps: readonly (readonly [string, ReactNode])[] }) {
  return (
    <ol className="grid gap-3 md:grid-cols-2">
      {steps.map(([t, d], i) => (
        <li key={t} className="rounded-xl border border-white/10 bg-gray-950/70 p-5">
          <span className="mr-2 font-bold text-amber-400">{i + 1}.</span>
          <strong className="text-white">{t}.</strong> <span className="text-gray-300">{d}</span>
        </li>
      ))}
    </ol>
  );
}

/** A plain bullet list. `warn` marks the "stop and call an engineer" lists. */
export function GuideList({ items, warn = false }: { items: readonly ReactNode[]; warn?: boolean }) {
  return (
    <ul className="grid gap-3 md:grid-cols-2">
      {items.map((s, i) => (
        <li
          key={i}
          className={`rounded-xl border p-4 text-sm leading-relaxed ${warn ? 'border-red-500/30 bg-red-950/20 text-gray-200' : 'border-white/10 bg-gray-950/70 text-gray-300'}`}
        >
          {s}
        </li>
      ))}
    </ul>
  );
}

/**
 * Visible questions and answers. withSchema adds FAQPage JSON-LD built from the SAME array, so the
 * markup cannot say what the page does not. Leave it off where the route already emits a FAQPage.
 */
export function GuideFaqs({ id, title, faqs, withSchema = false }: { id: string; title: string; faqs: readonly GuideFaq[]; withSchema?: boolean }) {
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
  return (
    <GuideSection id={id} eyebrow="Questions" title={title}>
      {withSchema ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} /> : null}
      <div className="grid gap-4 md:grid-cols-2">
        {faqs.map((f) => (
          <div key={f.q} className="rounded-xl border border-white/10 bg-gray-950/70 p-5">
            <h3 className="mb-2 text-base font-semibold text-amber-300">{f.q}</h3>
            <p className="text-sm leading-relaxed text-gray-300">{f.a}</p>
          </div>
        ))}
      </div>
    </GuideSection>
  );
}

/** Related services and sibling tools, as plain links a crawler can follow. */
export function GuideLinks({ items }: { items: readonly { href: string; label: string; text: string }[] }) {
  return (
    <ul className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
      {items.map((l) => (
        <li key={l.href} className="rounded-xl border border-white/10 bg-gray-950/70 p-4 text-sm text-gray-300">
          <Link href={l.href} className="font-semibold text-amber-300 underline">
            {l.label}
          </Link>
          <span className="block pt-1">{l.text}</span>
        </li>
      ))}
    </ul>
  );
}
