import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { seoTitle } from '@/lib/seo/pageTitle';
import { INSTRUMENTS, getInstrument, MEASUREMENTS_URL } from '@/lib/measurements';
import InstrumentView from '@/components/measurements/InstrumentView';

interface Props { params: Promise<{ instrument: string }> }

// A fixed registry (lib/measurements): every valid path is enumerable. Unknown
// slugs are 404'd authoritatively by middleware guard 0f, which carries the
// same list inline; this static segment takes precedence over [hub].
export const dynamicParams = false;

export async function generateStaticParams() {
  return INSTRUMENTS.map((i) => ({ instrument: i.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { instrument } = await params;
  const g = getInstrument(instrument);
  if (!g) notFound();
  const url = `${MEASUREMENTS_URL}/${g.slug}`;
  return {
    title: seoTitle(g.metaTitle),
    description: g.metaDescription,
    alternates: { canonical: url },
    openGraph: { title: g.metaTitle, description: g.metaDescription, url, type: 'article' },
  };
}

export default async function InstrumentPage({ params }: Props) {
  const { instrument } = await params;
  const g = getInstrument(instrument);
  if (!g) notFound();
  const url = `${MEASUREMENTS_URL}/${g.slug}`;

  // Mirrors the visible page: the h1 is the headline, the summary paragraph is
  // the description. Nothing here that the reader cannot see.
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'TechArticle',
        '@id': `${url}#article`,
        headline: g.name,
        description: g.summary,
        url,
        inLanguage: 'en',
        isPartOf: { '@type': 'WebPage', '@id': `${MEASUREMENTS_URL}#page` },
        publisher: { '@type': 'Organization', name: 'EmersonEIMS', url: 'https://www.emersoneims.com' },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Repair Centre', item: 'https://www.emersoneims.com/repair-centre' },
          { '@type': 'ListItem', position: 2, name: 'Measurements', item: MEASUREMENTS_URL },
          { '@type': 'ListItem', position: 3, name: g.name, item: url },
        ],
      },
    ],
  };

  return (
    <>
      <script id="measurement-ld" type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <InstrumentView g={g} />
    </>
  );
}
