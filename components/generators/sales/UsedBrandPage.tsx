/*
 * Server-rendered used-generator brand page (2026-12-06). Content per brand lives in
 * lib/generators/usedBrandPages.ts; stock units in lib/inventory/usedGeneratorStock.ts; parts counts
 * from lib/parts/engineIndex.ts. See the head of usedBrandPages.ts for why these pages were rewritten.
 */
import Image from 'next/image';
import Link from 'next/link';
import { getEngineIndex } from '@/lib/parts/engineIndex';
import { publishableStock, USED_WARRANTY_TERM } from '@/lib/inventory/usedGeneratorStock';
import type { UsedBrandPage as Data } from '@/lib/generators/usedBrandPages';
import { CardGrid, FaqBlock, SalesCta, SalesSection } from './SalesShared';
import PageVisuals from '@/components/repair-centre/reference/PageVisuals';

export default function UsedBrandPage({ data }: { data: Data }) {
  const engines = data.engineMake
    ? getEngineIndex()
        .filter((e) => e.make === data.engineMake && !e.duplicateOf)
        .sort((a, b) => b.parts.length - a.parts.length)
    : [];
  const partCount = engines.reduce((n, e) => n + e.parts.length, 0);
  const units = publishableStock().filter((u) => u.make && data.stockMakes.includes(u.make));
  const [hero, ...more] = data.photos;

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-950 via-black to-gray-950 text-white">
      <section className="relative overflow-hidden py-16 lg:py-24">
        <div className="absolute inset-0 bg-gradient-to-br from-amber-500/10 via-transparent to-cyan-500/10" />
        <div className="container relative z-10 mx-auto grid max-w-6xl items-center gap-10 px-4 lg:grid-cols-2">
          <div>
            <p className="mb-4 inline-block rounded-full border border-amber-500/30 bg-amber-500/10 px-4 py-1.5 text-sm font-medium text-amber-400">
              Sold used · inspected · {USED_WARRANTY_TERM} warranty
            </p>
            <h1 className="mb-6 text-4xl font-bold leading-tight md:text-6xl">{data.h1}</h1>
            {data.intro.map((p) => (
              <p key={p} className="mb-4 text-lg leading-relaxed text-gray-300">{p}</p>
            ))}
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/contact?type=used-stock-list" className="rounded-lg bg-amber-500 px-6 py-3 font-bold text-black transition hover:bg-amber-400">
                Ask for the used stock list
              </Link>
              <Link href="/voltka" className="rounded-lg border border-cyan-400/40 px-6 py-3 font-semibold text-cyan-300 transition hover:bg-cyan-400/10">
                New: VOLTKA range
              </Link>
            </div>
          </div>
          {hero ? (
            <figure className="overflow-hidden rounded-2xl border border-white/10 bg-gray-950">
              <div className="relative aspect-[4/3]">
                <Image src={hero.src} alt={hero.alt} fill priority sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
              </div>
              <figcaption className="px-5 py-3 text-sm text-gray-400">{hero.caption}</figcaption>
            </figure>
          ) : null}
        </div>
      </section>

      <SalesSection id="maker" eyebrow={`About ${data.name}`} title={data.maker.title}>
        <div className="grid gap-6 text-gray-300 md:grid-cols-2">
          {data.maker.paras.map((p) => (
            <p key={p} className="leading-relaxed">{p}</p>
          ))}
        </div>
      </SalesSection>

      <SalesSection
        id="families"
        eyebrow="Engine families"
        title={`${data.name} engines you will meet in Kenya`}
        tone="raised"
        lead={data.familiesLead}
      >
        <CardGrid items={data.families.map((f) => ({ title: f.name, text: f.text }))} cols={2} />
      </SalesSection>

      <SalesSection
        id="stock"
        eyebrow="On the stock list"
        title={units.length ? `Used ${data.name} sets we have listed` : `Used ${data.name} sets: ask for this week's list`}
        lead={
          units.length
            ? `${units.length} ${data.name} unit${units.length > 1 ? 's' : ''} on the list, each with its own stock number.`
            : `No ${data.name} unit is on the list this week; ask and we will tell you what fits your size.`
        }
      >
        {units.length ? (
          <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {units.map((u) => (
              <li key={u.stockId} className="overflow-hidden rounded-2xl border border-white/10 bg-gray-950/70">
                <div className="relative aspect-[4/3]">
                  <Image src={u.photos[0]} alt={`${u.title}, stock ${u.stockId}`} fill sizes="(max-width: 768px) 100vw, 33vw" className="object-cover" />
                </div>
                <div className="p-5">
                  <p className="text-xs font-mono text-gray-500">{u.stockId}</p>
                  <h3 className="text-lg font-semibold">{u.title}</h3>
                  <p className="text-sm text-amber-300">{u.rating ?? 'Rating on request'}</p>
                  <p className="mt-1 text-sm capitalize text-gray-400">{u.enclosure}</p>
                  <a href={`/contact?type=used-generator&unit=${encodeURIComponent(u.stockId)}`} className="mt-4 inline-block font-semibold text-amber-400 hover:underline">
                    Ask about {u.stockId}
                  </a>
                </div>
              </li>
            ))}
          </ul>
        ) : null}
        <p className="mt-6 text-gray-400">
          All used units, with how we inspect them: <Link href="/generators/used" className="text-amber-400 underline">used generators</Link>.
        </p>
      </SalesSection>

      <SalesSection id="look-for" eyebrow="Before you buy" title={`What to look for on a used ${data.name} set`} tone="raised">
        <CardGrid items={data.lookFor} cols={2} />
        <div className="mt-8">
          <h3 className="mb-3 text-lg font-semibold">Fault codes and repair guides</h3>
          <ul className="flex flex-wrap gap-3">
            {data.faultLinks.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="inline-block rounded-full border border-white/15 px-4 py-2 text-sm text-gray-200 hover:border-amber-400">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </SalesSection>

      <SalesSection
        id="parts"
        eyebrow="Parts and service"
        title={`Keeping a ${data.name} set running`}
        lead={
          engines.length
            ? `${partCount.toLocaleString('en-KE')} catalogued parts across ${engines.length} ${data.name} engine models, each with its manufacturer part number and fitment.`
            : `Parts for ${data.name} engines are identified from the engine serial number; send us a photo of the engine plate.`
        }
      >
        {engines.length ? (
          <ul className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {engines.slice(0, 6).map((e) => (
              <li key={e.slug}>
                <Link
                  href={`/generators/spare-parts/engine/${e.slug}`}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-gray-950/70 px-5 py-4 hover:border-amber-400/40"
                >
                  <span className="font-semibold">{e.model}</span>
                  <span className="text-sm text-gray-500">{e.parts.length} parts</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
        <p className="text-gray-300">{data.afterSales}</p>
        <p className="mt-6 text-gray-400">
          Servicing and repairs for {data.name}: <Link href={data.serviceHref} className="text-amber-400 underline">{data.name} service</Link> ·{' '}
          <Link href="/generators/spare-parts" className="text-amber-400 underline">spare parts</Link> ·{' '}
          <Link href="/services/generator-repairs" className="text-amber-400 underline">generator repair</Link>
        </p>
      </SalesSection>

      {more.length ? (
        <section aria-label={`${data.name} photographs`} className="border-t border-white/5 py-16">
          <div className="container mx-auto grid max-w-6xl gap-6 px-4 sm:grid-cols-2">
            {more.map((p) => (
              <figure key={p.src} className="overflow-hidden rounded-2xl border border-white/10 bg-gray-950">
                <div className="relative aspect-[4/3]">
                  <Image src={p.src} alt={p.alt} fill sizes="(max-width: 640px) 100vw, 50vw" className="object-cover" />
                </div>
                <figcaption className="px-5 py-3 text-sm text-gray-400">{p.caption}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      ) : null}

      {/* How the set works, for judging a used one (2026-12-16 thin-page upgrade) */}
      <PageVisuals topic="generators" />

      <FaqBlock id="faq" title={`${data.name} questions, answered`} faqs={data.faqs} withSchema />

      <SalesCta
        title={`Looking for a used ${data.name} set?`}
        text={data.ctaText}
        message={`Hello EmersonEIMS, I am looking for a used ${data.name} generator.`}
        quoteHref="/contact?type=used-stock-list"
      />
    </div>
  );
}
