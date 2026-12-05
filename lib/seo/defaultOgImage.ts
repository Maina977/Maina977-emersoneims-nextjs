/**
 * The site-wide Open Graph image, shared by the root layout and by every page
 * that declares its own `openGraph` object.
 *
 * WHY THIS EXISTS (2026-12-05, website audit section 1). Next.js does not
 * deep-merge `openGraph`: a page that sets its own `openGraph` replaces the
 * root one wholesale, so its `images` disappear. /contact, /about-us and
 * /kenya/[county] each set a page-level `openGraph` without images and shipped
 * with no og:image at all (only twitter:image). Spreading this constant into
 * those objects keeps the root image without duplicating its definition.
 */
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.emersoneims.com';

export const DEFAULT_OG_IMAGES = [
  {
    url: `${siteUrl}/og-image.jpg`,
    width: 1200,
    height: 630,
    alt: 'EmersonEIMS - Best Generator Company in Kenya',
    type: 'image/jpeg',
  },
];
