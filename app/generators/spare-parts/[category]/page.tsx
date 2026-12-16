/**
 * Spare-parts CATEGORY pages — /generators/spare-parts/<category>
 *
 * WHY (audit 2026-07-21, directive Phase Four "Build spare-parts categories").
 * /generators/spare-parts/filters and every sibling returned 404. The site held
 * 1,248 real parts across 27 categories in a single client-side module that
 * search engines cannot browse, so none of it could rank for the commercial
 * queries the directive targets ("generator spare parts in Kenya", "Cummins
 * generator parts Kenya", "generator controller suppliers Kenya").
 *
 * DATA PROVENANCE — this matters, and was checked rather than assumed:
 *   - Part numbers, brands, compatibility and specifications come from
 *     app/data/spare-parts-database-COMPLETE.json and are REAL manufacturer
 *     data (e.g. Fleetguard LF9009 genuinely fits Cummins 6BT5.9 / 6CT8.3).
 *   - Pricing in that file is hand-curated, not formula-generated (141 distinct
 *     bulk/retail ratios across 1,248 rows), and is ALREADY published on the
 *     existing parts module. It is shown here as INDICATIVE and always paired
 *     with "confirmed on enquiry", because landed cost moves with forex and
 *     duty. We never present it as a live quotation.
 *   - NOTHING is generated. The EmersonEIMS ERP's 15,453-SKU catalogue was
 *     examined and deliberately NOT used: assets/js/seed-catalog.js builds it
 *     from nested brand x rating loops with formula prices
 *     (8000 + watts * 20) and hardcoded quantities. Publishing that would have
 *     been fabricated stock and fabricated pricing.
 *
 * NO stock claims: availability is confirmed per enquiry (there is no live
 * inventory feed), matching the rest of the parts section.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import partsDb from '@/app/data/spare-parts-database-COMPLETE.json';
import verifiedAdditions from '@/app/data/spare-parts-verified-additions.json';
import PartsDeliveryNationwide from '@/components/parts/PartsDeliveryNationwide';
import { getCategoryGuide } from '@/lib/parts/categoryGuides';
import { cleanParts, fitmentLabel } from '@/lib/parts/partsQuality';
import { TITLE_LIMIT } from '@/lib/seo/pageTitle';
import SheetSection from '@/components/reference/SheetSection';
import PageVisuals from '@/components/repair-centre/reference/PageVisuals';
import { CATEGORY_SHEETS, CATEGORY_VISUALS } from '@/lib/parts/categoryDrawings';

type Part = {
  partNo: string;
  name: string;
  brand?: string;
  category?: string;
  compatibility?: string[];
  /*
   * ADDED 2026-09-21. Every one of the 1,248 rows in the database carries a
   * specifications object — thread size, micron rating, bore, height, grade,
   * material — and none of it was reaching the page, because this type did not
   * declare the field so the renderer could not see it.
   *
   * It is the most useful thing on the row. A buyer matching a part is
   * confirming fitment, and a thread size settles that where a photograph
   * cannot. It is also why this catalogue does not need product photography to
   * look like a serious supplier: an industrial buyer reads the spec.
   */
  specifications?: Record<string, string | number>;
  pricing?: { currency?: string; retailPrice?: number; bulkPrice?: number; minimumOrder?: number };
};

/**
 * Specs worth putting on the row, in the order a buyer checks them.
 *
 * Capped at four. The database has parts carrying a dozen keys, and a row that
 * wraps to six lines is harder to scan than one that omits something — the
 * full set belongs on a part page, which does not exist yet. Dimensional and
 * fitment keys come first because those are what decide whether a part fits.
 */
const SPEC_PRIORITY = [
  'threadSize',
  'micronRating',
  'bore',
  'stroke',
  'height',
  'length',
  'width',
  'diameter',
  'size',
  'voltage',
  'amperage',
  'capacity',
  'filterType',
  'type',
  'material',
  'grade',
  'finish',
  'specification',
  'application',
  'quality',
];

/** "threadSize" -> "Thread size". The keys are camelCase in the data. */
function specLabel(key: string): string {
  const spaced = key.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

function topSpecs(p: Part): Array<[string, string]> {
  const specs = p.specifications;
  if (!specs) return [];
  const entries = Object.entries(specs).filter(
    ([, v]) => v !== null && v !== undefined && String(v).trim() !== '',
  );
  entries.sort((a, b) => {
    const ia = SPEC_PRIORITY.indexOf(a[0]);
    const ib = SPEC_PRIORITY.indexOf(b[0]);
    return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
  });
  return entries.slice(0, 4).map(([k, v]) => [specLabel(k), String(v)]);
}
type Subcategory = { id: string; name: string; description?: string; parts?: Part[] };

const BASE = 'https://www.emersoneims.com';

function getSubcategories(): Subcategory[] {
  const root = partsDb as unknown as Record<string, unknown>;
  const cats = (Array.isArray(root) ? root : Object.values(root).find((v) => Array.isArray(v))) as
    | Array<{ subcategories?: Subcategory[] }>
    | undefined;
  return cats?.[0]?.subcategories ?? [];
}

/**
 * Real, publicly-documented manufacturer part numbers added 2026-07-21 to widen
 * coverage of high-intent part-number searches ("DSE7320 Kenya", "SX460 price
 * Kenya"). Merged at read time so the original dataset file is never mutated —
 * additions can be removed by deleting one import.
 *
 * These carry NO price and render as "On request" until real EmersonEIMS prices
 * are imported via scripts/import-parts-prices.mjs. That is deliberate: part
 * numbers are manufacturer facts I can verify, selling prices are commercial
 * data only the ERP holds.
 */
function withAdditions(sub: Subcategory): Subcategory {
  const add = (verifiedAdditions as { additions?: Array<{ subcategoryId: string; parts: Part[] }> })
    .additions?.find((a) => a.subcategoryId === sub.id);
  if (!add) return sub;
  return { ...sub, parts: [...(sub.parts ?? []), ...add.parts] };
}

function getCategory(slug: string): Subcategory | undefined {
  const sub = getSubcategories().find((s) => s.id === slug);
  if (!sub) return undefined;
  const merged = withAdditions(sub);
  // cleanParts enforces the owner's identification rule: drops auto-generated
  // filler rows, corrects brand-specific fitment wrongly marked "Universal",
  // and de-duplicates across numbering styles (SX460 vs SX460-AVR).
  return { ...merged, parts: cleanParts(merged.parts ?? []) };
}

/**
 * dynamicParams=false is deliberate. The sibling root catch-all
 * app/[country]/[city] shipped with `true` and answered HTTP 200 for every
 * nonsense URL, creating an unbounded soft-404 surface. Unknown categories
 * must 404 here, not render an empty shell.
 */
export const dynamicParams = false;
export const revalidate = false; // static until the next deploy (Vercel cost audit 2026-12-03)

export async function generateStaticParams() {
  return getSubcategories().map((s) => ({ category: s.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category } = await params;
  const cat = getCategory(category);
  if (!cat) return { title: 'Page Not Found', robots: { index: false, follow: false } };

  const count = cat.parts?.length ?? 0;
  const brands = [...new Set((cat.parts ?? []).map((p) => p.brand).filter(Boolean))].slice(0, 6);

  // Fit in a search result (TITLE_LIMIT, lib/seo/pageTitle.ts): Bing Site Scan flagged the 74-character
  // "Filters - Oil, Fuel, Air, Hydraulic, Coolant — Generator Spare Parts Kenya" (2026-12-12).
  const title =
    [`${cat.name} — Generator Spare Parts Kenya`, `${cat.name} — Generator Parts`].find((t) => t.length <= TITLE_LIMIT) ?? cat.name;
  return {
    title,
    description: `${count} ${cat.name.toLowerCase()} for diesel generators in Kenya${
      brands.length ? ` — ${brands.join(', ')}` : ''
    }. Part numbers, engine compatibility and quotations. Dispatched nationwide from Nairobi.`,
    alternates: { canonical: `${BASE}/generators/spare-parts/${cat.id}` },
    openGraph: {
      title: `${cat.name} — Generator Spare Parts Kenya`,
      description: `${count} parts with verified engine compatibility. Quotation on request, nationwide dispatch.`,
      type: 'website',
    },
  };
}

export default async function SparePartsCategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  const cat = getCategory(category);
  if (!cat) notFound();

  const parts = cat.parts ?? [];
  const brands = [...new Set(parts.map((p) => p.brand).filter(Boolean))] as string[];
  const others = getSubcategories().filter((s) => s.id !== cat.id && (s.parts?.length ?? 0) > 0);
  const guide = getCategoryGuide(cat.id);

  const waFor = (p: Part) =>
    'https://wa.me/254768860665?text=' +
    encodeURIComponent(
      `Hello EmersonEIMS, I would like a quotation for part ${p.partNo} (${p.name}). My generator make/model: , serial number: , deliver to: `
    );

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
      {/* Breadcrumbs + ItemList schema (directive §10) */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            {
              '@context': 'https://schema.org',
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Home', item: BASE },
                { '@type': 'ListItem', position: 2, name: 'Generators', item: `${BASE}/generators` },
                { '@type': 'ListItem', position: 3, name: 'Spare Parts', item: `${BASE}/generators/spare-parts` },
                { '@type': 'ListItem', position: 4, name: cat.name, item: `${BASE}/generators/spare-parts/${cat.id}` },
              ],
            },
            {
              '@context': 'https://schema.org',
              '@type': 'ItemList',
              name: `${cat.name} — EmersonEIMS Kenya`,
              numberOfItems: parts.length,
              itemListElement: parts.slice(0, 50).map((p, i) => ({
                '@type': 'ListItem',
                position: i + 1,
                name: `${p.partNo} — ${p.name}`,
              })),
            },
          ]),
        }}
      />

      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-8 text-sm">
          <ol className="flex flex-wrap items-center gap-2 text-slate-400">
            <li><Link href="/" className="hover:text-amber-400">Home</Link></li>
            <li aria-hidden="true">/</li>
            <li><Link href="/generators" className="hover:text-amber-400">Generators</Link></li>
            <li aria-hidden="true">/</li>
            <li><Link href="/generators/spare-parts" className="hover:text-amber-400">Spare Parts</Link></li>
            <li aria-hidden="true">/</li>
            <li className="text-white">{cat.name}</li>
          </ol>
        </nav>

        <h1 className="text-3xl font-bold text-white md:text-5xl">{cat.name}</h1>
        <p className="mt-4 max-w-3xl text-lg leading-relaxed text-slate-300">
          {cat.description
            ? `${cat.description}. `
            : ''}
          {parts.length} parts listed with manufacturer part numbers and engine compatibility.
          Send us your generator model and serial number and we will confirm the correct
          part before quoting.
        </p>

        {brands.length > 0 && (
          <p className="mt-4 text-sm text-slate-400">
            <span className="font-semibold text-amber-400">Brands in this category:</span>{' '}
            {brands.join(' · ')}
          </p>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          <a
            href="https://wa.me/254768860665?text=Hello%20EmersonEIMS%2C%20I%20need%20a%20generator%20spare%20part%20quotation."
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg bg-green-600 px-5 py-3 font-semibold text-white transition hover:bg-green-500"
          >
            Request a quotation on WhatsApp
          </a>
          <a
            href="tel:+254768860665"
            className="rounded-lg bg-amber-500 px-5 py-3 font-semibold text-slate-950 transition hover:bg-amber-400"
          >
            Call +254 768 860 665
          </a>
        </div>

        {/* WHAT THESE PARTS ARE (owner direction 2026-07-21: "we need enough
            description and names"). Component names are generic industry terms
            and the descriptions are engineering fact — function and failure
            symptoms — so this adds real depth without inventing part numbers,
            prices or stock. It also matches how buyers actually search
            ("generator AVR not charging" far outnumbers any part number). */}
        {guide && (
          <section aria-labelledby="guide-heading" className="mt-14">
            <h2 id="guide-heading" className="text-2xl font-bold text-white md:text-3xl">
              About {cat.name.split(' - ')[0].split(',')[0].toLowerCase()}
            </h2>
            <p className="mt-4 max-w-4xl leading-relaxed text-slate-300">{guide.overview}</p>

            <h3 className="mt-8 text-lg font-semibold text-white">What we supply in this category</h3>
            <div className="mt-4 grid gap-5 md:grid-cols-2">
              {guide.components.map((c) => (
                <div
                  key={c.name}
                  className="rounded-2xl border border-slate-700/70 bg-slate-900/40 p-5 transition-colors hover:border-amber-500/40"
                >
                  <h4 className="font-semibold text-amber-400">{c.name}</h4>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">{c.description}</p>
                </div>
              ))}
            </div>

            {guide.symptoms && guide.symptoms.length > 0 && (
              <>
                <h3 className="mt-10 text-lg font-semibold text-white">
                  Symptoms that usually point to this category
                </h3>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {guide.symptoms.map((sy) => (
                    <li
                      key={sy}
                      className="rounded-lg border border-slate-700 bg-slate-900/60 px-3 py-2 text-sm text-slate-300"
                    >
                      {sy}
                    </li>
                  ))}
                </ul>
                <p className="mt-4 max-w-3xl text-sm leading-relaxed text-slate-400">
                  Symptoms overlap between systems, so tell us what the set is doing rather
                  than which part you think has failed — we will help identify it before you
                  buy anything.
                </p>
              </>
            )}
          </section>
        )}

        {/* Parts table */}
        <div className="mt-12 overflow-x-auto rounded-2xl border border-slate-700">
          <table className="w-full min-w-[720px] text-left text-sm">
            <caption className="sr-only">{cat.name} — part numbers, compatibility and indicative pricing</caption>
            {/*
              Sticky header. The largest category runs to seventy-odd rows, and
              a buyer comparing part numbers a screen down should not have to
              scroll back to remember which column is fitment and which is
              price. It is part of what separates a catalogue from a table.
            */}
            <thead className="sticky top-0 z-10 bg-slate-900 text-slate-300 shadow-[0_1px_0_0_rgb(30_41_59)]">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">Part No.</th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Description &amp; specification
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">Brand</th>
                <th scope="col" className="px-4 py-3 font-semibold">Fits</th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">Indicative price</th>
                <th scope="col" className="px-4 py-3 font-semibold">Enquire</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {parts.map((p) => (
                <tr key={p.partNo} className="align-top hover:bg-slate-900/40">
                  <td className="whitespace-nowrap px-4 py-3 font-mono font-semibold text-amber-400">
                    {p.partNo}
                  </td>
                  <td className="px-4 py-3 text-slate-200">
                    {p.name}
                    {/*
                      The specification, which was in the data and never on the
                      page. This is what makes the catalogue useful without a
                      photograph: a thread size or a micron rating settles
                      fitment, and a picture of a filter does not.
                    */}
                    {topSpecs(p).length > 0 && (
                      <dl className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500">
                        {topSpecs(p).map(([k, v]) => (
                          <div key={k} className="flex gap-1">
                            <dt>{k}:</dt>
                            <dd className="font-mono text-slate-400">{v}</dd>
                          </div>
                        ))}
                      </dl>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-400">{p.brand ?? '—'}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-400">{fitmentLabel(p)}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right text-slate-300">
                    {p.pricing?.retailPrice
                      ? `KES ${p.pricing.retailPrice.toLocaleString('en-KE')}`
                      : 'On request'}
                    {/*
                      Bulk rate and minimum order. Present on every row in the
                      database and never shown. A trade buyer is ordering twelve
                      filters, not one, so the break price is the number that
                      decides where they buy — and publishing it is what a
                      supplier does rather than a brochure. The note beneath the
                      table already says bulk rates apply on qualifying
                      quantities; this says what they are.
                    */}
                    {p.pricing?.bulkPrice && p.pricing?.minimumOrder ? (
                      <span className="mt-1 block text-xs font-normal text-slate-500">
                        KES {p.pricing.bulkPrice.toLocaleString('en-KE')} from{' '}
                        {p.pricing.minimumOrder}
                      </span>
                    ) : null}
                  </td>
                  <td className="px-4 py-3">
                    <a
                      href={waFor(p)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-green-400 hover:underline"
                    >
                      Quote
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Honest pricing / availability note — mirrors the rest of the parts section */}
        <p className="mt-4 text-sm leading-relaxed text-slate-400">
          Prices are indicative and shown to give you a working budget figure. Landed cost
          moves with exchange rates and duty, so the current price is confirmed when we
          quote. Availability is also confirmed per enquiry — we do not ask for payment on
          a part we have not verified. Bulk rates apply on qualifying order quantities.
        </p>

        {CATEGORY_SHEETS[cat.id] && (
          <SheetSection id="parts-drawings" title={CATEGORY_SHEETS[cat.id].title}
            intro={CATEGORY_SHEETS[cat.id].intro} sheets={CATEGORY_SHEETS[cat.id].sheets} />
        )}
        {CATEGORY_VISUALS[cat.id] && <PageVisuals topic={CATEGORY_VISUALS[cat.id].topic} sheets={CATEGORY_VISUALS[cat.id].sheets} />}

        {/* Sibling categories — internal linking (directive §10) */}
        <h2 className="mt-14 text-2xl font-bold text-white">Other spare-parts categories</h2>
        <div className="mt-5 flex flex-wrap gap-3">
          {others.map((s) => (
            <Link
              key={s.id}
              href={`/generators/spare-parts/${s.id}`}
              className="rounded-lg border border-slate-700 bg-slate-900/50 px-4 py-2 text-sm text-slate-300 transition hover:border-amber-500 hover:text-amber-400"
            >
              {s.name.split(' - ')[0].split(',')[0]}{' '}
              <span className="text-slate-500">({s.parts?.length ?? 0})</span>
            </Link>
          ))}
        </div>
      </div>

      <PartsDeliveryNationwide />
    </div>
  );
}
