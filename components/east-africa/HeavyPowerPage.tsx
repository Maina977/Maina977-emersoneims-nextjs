/**
 * Heavy generator services across East Africa, English and French (2026-12-14). Server-rendered from
 * lib/east-africa/heavyPower.ts so both languages carry the same facts.
 */
import Link from 'next/link';
import type { Metadata } from 'next';
import { seoTitle } from '@/lib/seo/pageTitle';
import { DEFAULT_OG_IMAGES } from '@/lib/seo/defaultOgImage';
import { COPY, PATHS, SIZES_KVA, fullLoadAmps, frameFor, type Lang } from '@/lib/east-africa/heavyPower';

const BASE = 'https://www.emersoneims.com';
const H2 = 'text-2xl md:text-3xl font-bold mb-4 text-white';
const A = 'text-cyan-300 underline';

export function heavyPowerMetadata(lang: Lang): Metadata {
  const c = COPY[lang];
  return {
    // seoTitle: the site template adds " | EmersonEIMS Kenya" only when the result stays within 60 characters.
    title: seoTitle(c.metaTitle),
    description: c.metaDescription,
    alternates: {
      canonical: `${BASE}${PATHS[lang]}`,
      languages: { en: `${BASE}${PATHS.en}`, fr: `${BASE}${PATHS.fr}`, 'x-default': `${BASE}${PATHS.en}` },
    },
    openGraph: { title: c.metaTitle, description: c.metaDescription, url: `${BASE}${PATHS[lang]}`, locale: lang === 'fr' ? 'fr_FR' : 'en_GB', images: DEFAULT_OG_IMAGES },
  };
}

export default function HeavyPowerPage({ lang }: { lang: Lang }) {
  const c = COPY[lang];
  const other: Lang = lang === 'en' ? 'fr' : 'en';
  const num = (n: number) => Math.round(n).toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-GB');
  return (
    <div className="min-h-screen bg-black text-white" lang={lang} data-heavy-power={lang}>
      <section className="py-16 px-4 bg-gradient-to-b from-slate-900 to-black">
        <div className="max-w-5xl mx-auto">
          <p className="text-sm mb-4"><Link href={PATHS[other]} hrefLang={other} className={A}>{c.otherLang}</Link></p>
          <h1 className="text-3xl md:text-5xl font-bold mb-4">{c.h1}</h1>
          <p className="text-cyan-300 font-semibold mb-6">{c.kicker}</p>
          {c.lead.map((p) => <p key={p} className="text-lg text-gray-200 mb-4 max-w-4xl">{p}</p>)}
          <p className="text-sm text-amber-200 max-w-4xl" data-basis>{c.basis}</p>
          <div className="mt-6 flex flex-wrap gap-4">
            <a href="tel:+254768860665" className="px-5 py-3 rounded bg-cyan-600 hover:bg-cyan-500 font-semibold">{c.call}</a>
            <Link href="/contact" className="px-5 py-3 rounded border border-cyan-500 hover:bg-cyan-900/40 font-semibold">{c.contact}</Link>
          </div>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-4 py-12 space-y-14">
        {c.services.map((s) => (
          <section key={s.title} aria-label={s.title}>
            <h2 className={H2}>{s.title}</h2>
            {s.intro && <p className="text-gray-300 mb-4 max-w-4xl">{s.intro}</p>}
            <dl className="grid gap-4 md:grid-cols-2">
              {s.items.map(([t, d]) => (
                <div key={t} className="rounded-lg border border-white/10 p-4">
                  <dt className="font-semibold text-white">{t}</dt>
                  <dd className="mt-1 text-sm text-gray-300">{d}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}

        <section aria-label={c.sizingTitle}>
          <h2 className={H2}>{c.sizingTitle}</h2>
          <p className="text-gray-300 mb-4">{c.sizingIntro}</p>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm border border-white/10" data-sizing>
              <thead className="bg-slate-800"><tr>{c.sizingHead.map((h) => <th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr></thead>
              <tbody>
                {SIZES_KVA.map((k) => {
                  const a = fullLoadAmps(k);
                  return (
                    <tr key={k} className="border-t border-white/10" data-kva={k}>
                      <td className="px-3 py-2">{num(k)}</td>
                      <td className="px-3 py-2">{num(a)}</td>
                      <td className="px-3 py-2">{num(frameFor(a) ?? 0)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-sm text-gray-400 mt-3">{c.sizingNote}</p>
        </section>

        <section aria-label={c.sitesTitle}>
          <h2 className={H2}>{c.sitesTitle}</h2>
          <dl className="grid gap-4 md:grid-cols-2">
            {c.sites.map(([t, d]) => (
              <div key={t} className="rounded-lg border border-white/10 p-4">
                <dt className="font-semibold text-white">{t}</dt>
                <dd className="mt-1 text-sm text-gray-300">{d}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-label={c.countriesTitle}>
          <h2 className={H2}>{c.countriesTitle}</h2>
          <p className="text-gray-300 mb-4">{c.countriesIntro}</p>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm border border-white/10" data-countries>
              <thead className="bg-slate-800"><tr>{c.countriesHead.map((h) => <th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr></thead>
              <tbody>
                {c.countries.map((r) => (
                  <tr key={r.name} className="border-t border-white/10"><td className="px-3 py-2 font-semibold">{r.name}</td><td className="px-3 py-2">{r.docs}</td><td className="px-3 py-2">{r.sites}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section aria-label={c.stepsTitle}>
          <h2 className={H2}>{c.stepsTitle}</h2>
          <ol className="grid gap-4 md:grid-cols-2">
            {c.steps.map(([t, d]) => (
              <li key={t} className="rounded-lg border border-white/10 p-4"><p className="font-semibold text-white">{t}</p><p className="mt-1 text-sm text-gray-300">{d}</p></li>
            ))}
          </ol>
        </section>

        <section className="grid gap-8 md:grid-cols-2">
          <div aria-label={c.sendTitle}>
            <h2 className={H2}>{c.sendTitle}</h2>
            <ul className="list-disc pl-5 space-y-1 text-gray-300">{c.send.map((s) => <li key={s}>{s}</li>)}</ul>
          </div>
          <div aria-label={c.termsTitle}>
            <h2 className={H2}>{c.termsTitle}</h2>
            <ul className="list-disc pl-5 space-y-1 text-gray-300">{c.terms.map((s) => <li key={s}>{s}</li>)}</ul>
          </div>
        </section>

        <section className="rounded-lg border border-cyan-500/30 bg-cyan-900/10 p-6">
          <h2 className={H2}>{c.ctaTitle}</h2>
          <p className="text-gray-200 mb-4">{c.ctaText}</p>
          <div className="flex flex-wrap gap-4">
            <a href="tel:+254768860665" className="px-5 py-3 rounded bg-cyan-600 hover:bg-cyan-500 font-semibold">{c.call}</a>
            <Link href="/contact" className="px-5 py-3 rounded border border-cyan-500 hover:bg-cyan-900/40 font-semibold">{c.contact}</Link>
          </div>
          <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            {c.related.map(([h, t]) => <li key={h}><Link href={h} className={A}>{t}</Link></li>)}
          </ul>
        </section>
      </div>
    </div>
  );
}
