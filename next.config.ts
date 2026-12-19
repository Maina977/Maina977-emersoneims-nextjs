/**
 * Next.js Configuration
 *
 * COPYRIGHT NOTICE:
 * Copyright (c) 2024-2026 Generator Oracle. All Rights Reserved.
 * This software is protected by copyright law and international treaties.
 * Unauthorized reproduction, distribution, or use is strictly prohibited.
 */

import type { NextConfig } from 'next';
import withBundleAnalyzer from '@next/bundle-analyzer';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./i18n.ts');

const bundleAnalyzer = withBundleAnalyzer({
  enabled: process.env.ANALYZE === 'true',
});

const nextConfig: NextConfig = {
  reactStrictMode: true,

  // ═══════════════════════════════════════════════════════════════════
  // 🚀 WORLD'S #1 FASTEST WEBSITE - ULTRA PERFORMANCE
  // Target: Sub-500ms First Contentful Paint (FCP)
  // Target: Sub-100ms Time to First Byte (TTFB)
  // Target: 100/100 Lighthouse Score
  // ═══════════════════════════════════════════════════════════════════
  compress: true,
  poweredByHeader: false,
  generateEtags: true,

  // Strip console.* from production bundles (keep error/warn for ops triage).
  // Smaller, faster JS in prod; no effect on dev. SWC-level, zero runtime cost.
  compiler: {
    removeConsole:
      process.env.NODE_ENV === 'production'
        ? { exclude: ['error', 'warn'] }
        : false,
  },

  // ═══════════════════════════════════════════════════════════════════
  // PRODUCTION BUNDLE OPTIMIZATION
  // ═══════════════════════════════════════════════════════════════════
  productionBrowserSourceMaps: false, // Disable source maps in production for smaller bundles

  // Output standalone for optimal serverless deployment
  output: 'standalone',

  // Image optimization - MAXIMUM COMPRESSION + QUALITY - 96% Target
  images: {
    formats: ['image/avif', 'image/webp'],
    // Next 16 only honours quality values whitelisted here — without this,
    // every quality prop silently falls back to 75 (soft hero/showcase art).
    qualities: [75, 84, 85, 88, 90],
    // 3840 added (from perf variant) so 4K / high-DPI displays get a sized
    // candidate instead of upscaling the 2048 source.
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 31536000, // 1 year cache
    dangerouslyAllowSVG: true,
    // FIX (audit 2026-05-09): was 'attachment' which forced every image
    // served by next/image to arrive with Content-Disposition: attachment,
    // i.e. as a download. That broke inline display and rich social
    // previews. 'inline' is the correct value for site imagery.
    contentDispositionType: 'inline',
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'www.emersoneims.com',
        pathname: '/wp-content/**',
      },
      {
        protocol: 'https',
        hostname: 'emersoneims.com',
        pathname: '/wp-content/**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        pathname: '/**',
      },
    ],
    unoptimized: false,
  },

  // AquaScan soil lookup reads the versioned Kenya extract from disk (P1-C, 2026-11-14).
  outputFileTracingIncludes: {
    '/api/aquascan/soil': ['./data/aquascan/soil/**'],
    '/api/building/soil': ['./data/aquascan/soil/**'],
    // Offline Kenya OpenStreetMap extracts (2026-12-13: points v2; the public Overpass servers are unusable).
    '/api/borehole/nearby-boreholes': ['./data/osm/kenya-points-v2/**'],
    '/api/building/flood': ['./data/osm/kenya-water-v1/**', './data/flood/glofas-kenya-v1/**'],
    '/api/building/site-analysis': ['./data/osm/kenya-points-v2/**', './data/osm/kenya-roads-v1/**'],
    // Marketplace orders are priced server-side from the stock file (2026-11-26).
    '/api/orders/create': ['./lib/parts/inventory-2026-07-22.csv'],
  },

  // ═══════════════════════════════════════════════════════════════════
  // 🔥 EXPERIMENTAL - BLEEDING EDGE PERFORMANCE
  // Every millisecond counts! Target: 96% Lighthouse Score
  // ═══════════════════════════════════════════════════════════════════
  experimental: {
    // Tree-shake these packages for MUCH smaller bundles
    optimizePackageImports: [
      'framer-motion',
      'gsap',
      '@react-three/fiber',
      '@react-three/drei',
      'three',
      'chart.js',
      'echarts',
      'echarts-for-react',
      'lodash',
      'date-fns',
      'lucide-react',
      '@heroicons/react',
      'react-hook-form',
      'mapbox-gl',
      'web-vitals',
      'recharts',
      'zod',
      '@radix-ui/react-icons',
      'react-icons',
      'clsx',
      'tailwind-merge',
      '@anthropic-ai/sdk',
      'lru-cache',
      '@radix-ui/react-dropdown-menu',
      '@radix-ui/react-dialog',
      '@radix-ui/react-tabs',
      '@radix-ui/react-tooltip',
      'class-variance-authority',
    ],
    // Partial Pre-Rendering for instant page loads
    ppr: false, // Enable when stable
    // Server Actions optimization
    serverActions: {
      bodySizeLimit: '2mb',
    },
    // CSS optimization
    optimizeCss: true,
    // Scroll restoration
    scrollRestoration: true,
  },

  // ═══════════════════════════════════════════════════════════════════
  // TURBOPACK CONFIGURATION
  // ═══════════════════════════════════════════════════════════════════
  turbopack: {
    rules: {
      // Optimize SVG imports
      '*.svg': {
        loaders: ['@svgr/webpack'],
        as: '*.js',
      },
    },
  },

  // ═══════════════════════════════════════════════════════════════════
  // WEBPACK — use Next.js's default chunking (perf audit 2026-06/07).
  // The previous custom splitChunks (maxSize 244k, maxInitialRequests 30)
  // over-fragmented the bundle: phones on 3G/4G paid ~30 request round-trips
  // before first render. Next's built-in strategy (framework chunk + shared
  // lib chunks, tuned request budget) is measurably better on mobile — do not
  // reintroduce a blanket splitChunks override without lab data proving it.
  // ═══════════════════════════════════════════════════════════════════

  // ═══════════════════════════════════════════════════════════════════
  // BUNDLE OPTIMIZATION - Smaller JS = Faster Load
  // ═══════════════════════════════════════════════════════════════════
  modularizeImports: {
    'lodash': {
      transform: 'lodash/{{member}}',
    },
    '@heroicons/react/24/outline': {
      transform: '@heroicons/react/24/outline/{{member}}',
    },
    '@heroicons/react/24/solid': {
      transform: '@heroicons/react/24/solid/{{member}}',
    },
  },
  
  // TypeScript
  //
  // ENFORCED FROM 2026-10-02. This was `ignoreBuildErrors: true`, on the
  // grounds that "the integrated SolarGeniusPro and AquaScan Pro modules (from
  // external sources) use looser typing than the host project’s strict mode".
  // That reason has been removed rather than worked around: the project went
  // from 42 type errors to 0 on 2026-10-01, and the vendored modules were part
  // of that - a react-router `to` prop passed to next/link, a useState(null)
  // that narrowed to never, framer-motion variants widening ease to string.
  //
  // The flag was not harmless while it was set. It is why a build could report
  // success with 42 type errors outstanding, including three dead navigation
  // buttons and a verification fingerprint computed from fields that did not
  // exist. tsc was the only thing reporting them, and tsc is not what gates a
  // deploy. Now a type error fails the build, which is the only way zero stays
  // zero.
  typescript: {
    ignoreBuildErrors: false,
  },
  
  // Headers for security and performance
  async headers() {
    // Content Security Policy - Comprehensive protection
    // Privacy correction 2026-11-28: fonts.googleapis.com (style-src) and
    // fonts.gstatic.com (font-src) removed. Every font is self-hosted now
    // (app/fonts via next/font/local), so the policy also stops any future
    // code from loading Google Fonts in a visitor's browser.
    // Google tag fix 2026-12-10: Google Tag Assistant reported "Content security
    // policy blocking Google scripts" and found 0 tags, so Google Ads could never
    // verify the conversion tag. Only www.googletagmanager.com and
    // www.google-analytics.com were allowed; gtag also uses regional GA4
    // endpoints (region1.google-analytics.com, *.analytics.google.com) and the
    // Ads endpoints below. GOOGLE_TAG_HOSTS follows Google's CSP guide for GA4 +
    // Google Ads (developers.google.com/tag-platform/security/guides/csp). The
    // tag itself still loads only after cookie consent (GoogleTags.tsx).
    const GOOGLE_TAG_HOSTS = 'https://*.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com https://www.googleadservices.com https://googleads.g.doubleclick.net https://*.g.doubleclick.net https://pagead2.googlesyndication.com https://www.google.com https://www.google.co.ke';
    // Google tag fix 2026-12-19: the r52 production check (R12PAGES, 19 pages) caught the tag sending to
    // https://analytics.google.com/g/collect (bare host: *.analytics.google.com does not match it) and
    // https://ad.doubleclick.net/ccm/s/collect, both refused by the connect list; r51's check at 01:52 had none.
    // Google's CSP guide lists https://*.google.com and https://*.google.<TLD> under GA4 connect and
    // https://ad.doubleclick.net under Google Ads connect. connect list only: script-src stays as it was.
    const GOOGLE_CONNECT_EXTRA = 'https://*.google.com https://*.google.co.ke https://ad.doubleclick.net';
    const ContentSecurityPolicy = `
      default-src 'self';
      script-src 'self' 'unsafe-eval' 'unsafe-inline' https://www.googletagmanager.com https://www.google-analytics.com ${GOOGLE_TAG_HOSTS} https://vercel.live https://*.vercel.app https://cdnjs.cloudflare.com https://cdn.jsdelivr.net https://unpkg.com;
      style-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com https://cdn.jsdelivr.net;
      img-src 'self' blob: data: https: http:;
      font-src 'self' data: https://cdnjs.cloudflare.com;
      connect-src 'self' https://www.google-analytics.com ${GOOGLE_TAG_HOSTS} ${GOOGLE_CONNECT_EXTRA} https://vitals.vercel-insights.com https://*.vercel.app wss://*.vercel.app https://image.pollinations.ai https://tfhub.dev https://www.kaggle.com https://storage.googleapis.com https://nominatim.openstreetmap.org https://overpass-api.de https://overpass.private.coffee https://overpass.kumi.systems https://api.bigdatacloud.net https://api.open-meteo.com https://archive-api.open-meteo.com https://climate-api.open-meteo.com https://flood-api.open-meteo.com https://power.larc.nasa.gov https://rest.isric.org https://graphql.isric.org https://maps.isric.org https://modis.ornl.gov https://waterservices.usgs.gov https://data.waterpointdata.org https://api.mwater.co https://macrostrat.org https://gibs.earthdata.nasa.gov https://tile.openstreetmap.org https://tile.opentopomap.org https://global-surface-water.appspot.com https://ggis.un-igrac.org https://gws-access.jasmin.ac.uk https://api.daac.asf.alaska.edu https://mrdata.usgs.gov https://map.bgs.ac.uk https://ogc.bgs.ac.uk https://gemstat.bafg.de https://egms.land.copernicus.eu https://onegeology-geonetwork.brgm.fr https://www.dws.gov.za;
      media-src 'self' blob: https:;
      object-src 'none';
      base-uri 'self';
      form-action 'self';
      frame-ancestors 'self';
      frame-src 'self' https://www.googletagmanager.com https://td.doubleclick.net https://bid.g.doubleclick.net https://www.google.com https://maps.google.com https://*.google.com https://www.openstreetmap.org https://*.openstreetmap.org https://www.youtube.com https://player.vimeo.com https://emersoneims.com https://www.emersoneims.com https://*.emersoneims.com;
    `.replace(/\s{2,}/g, ' ').trim();

    return [
      // Preview deployments are never indexed (management decision
      // 2026-11-13). Evaluated at build time: a production build (VERCEL_ENV
      // 'production') gets no extra header, so production indexing is unchanged.
      ...(process.env.VERCEL_ENV === 'preview'
        ? [{ source: '/(.*)', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }]
        : []),
      {
        source: '/(.*)',
        headers: [
          // ═══════════════════════════════════════════════════════════
          // SECURITY HEADERS - Enterprise Grade Protection
          // ═══════════════════════════════════════════════════════════
          {
            key: 'Content-Security-Policy',
            value: ContentSecurityPolicy
          },
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on'
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload'
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN'
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff'
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin'
          },
          {
            key: 'Permissions-Policy',
            // geolocation=(self): AquaScan Pro's "Use my location" button
            // needs the Geolocation API on our own origin -- geolocation=()
            // silently denied it for every real user (audit 2026-07-10).
            // Third-party iframes remain blocked (self only).
            value: 'camera=(), microphone=(), geolocation=(self), interest-cohort=(), browsing-topics=()'
          },
          // FIX (audit 2026-05-09): X-XSS-Protection is deprecated and was
          // removed from modern browsers; OWASP recommends sending `0` or
          // omitting it entirely because some legacy versions had bugs that
          // could *introduce* XSS via this header. Real XSS protection is
          // delivered by the Content-Security-Policy above.
          {
            key: 'X-XSS-Protection',
            value: '0'
          },
          // Cross-Origin policies
          {
            key: 'Cross-Origin-Opener-Policy',
            value: 'same-origin'
          },
          // FIX (audit 2026-05-09): was 'same-origin' which blocked
          // LinkedIn / Slack / WhatsApp / Twitter / Facebook from fetching
          // og-image.jpg for link previews — a direct B2B conversion hit.
          // 'cross-origin' lets social previewers and search-engine image
          // crawlers read public assets while the rest of the security
          // stack (CSP, X-Frame-Options, frame-ancestors) keeps the page
          // itself protected.
          {
            key: 'Cross-Origin-Resource-Policy',
            value: 'cross-origin'
          },
          // FIX (audit 2026-05-09): was 'credentialless'. COEP is only
          // useful when the app needs SharedArrayBuffer (we don't); the
          // strict value silently broke every embedded YouTube / Google
          // Maps / Vimeo on every page that wasn't /pro-building-suite or
          // /eims-pro (which already had per-route overrides). Setting
          // 'unsafe-none' restores third-party embeds without weakening
          // anything we actually rely on.
          {
            key: 'Cross-Origin-Embedder-Policy',
            value: 'unsafe-none'
          },
          // Cache Control
          // Previously s-maxage=86400 cached every page at the edge for 24h, so
          // fresh/updated content (and Google's re-crawl of it) lagged a full day.
          // Now: serve instantly from cache but revalidate every ~10 min, with a
          // long stale-while-revalidate window so there is no latency penalty —
          // new content surfaces within minutes, not a day. (Per-asset immutable
          // caching for /_next static files is unaffected — set elsewhere.)
          {
            key: 'Cache-Control',
            value: 'public, max-age=0, s-maxage=600, stale-while-revalidate=86400'
          },
          // ═══════════════════════════════════════════════════════════
          // COPYRIGHT & ANTI-COPY PROTECTION
          // ═══════════════════════════════════════════════════════════
          {
            key: 'X-Copyright',
            value: 'Generator Oracle 2024-2026. All Rights Reserved.'
          },
          {
            key: 'X-Content-Protected',
            value: 'true'
          },
          // ═══════════════════════════════════════════════════════════
          // DEPLOYMENT IDENTITY — emitted on every response so any HTTP
          // probe can directly tie a live response to a specific commit
          // SHA. Closes the previous "strongly-indicated-but-not-directly-
          // proven" deployment-identity audit gap. Vercel injects
          // VERCEL_GIT_COMMIT_SHA at build time; falls back to 'dev' for
          // local builds where the env var is absent.
          // ═══════════════════════════════════════════════════════════
          {
            key: 'X-App-Commit',
            value: process.env.VERCEL_GIT_COMMIT_SHA || 'dev'
          },
          // NOTE: previously emitted `X-Robots-Tag: noarchive, noimageindex,
          // notranslate` here. That header was being applied site-wide
          // (including /sitemap.xml, /robots.txt, county redirect targets)
          // and was contributing to Search Console's "Crawled — currently
          // not indexed" bucket. The middleware now sets `index, follow`
          // explicitly for verified search-engine crawlers; do NOT add a
          // conflicting global X-Robots-Tag here.
          {
            key: 'X-Download-Options',
            value: 'noopen'
          },
          {
            key: 'X-Permitted-Cross-Domain-Policies',
            value: 'none'
          }
        ],
      },
      {
        source: '/fonts/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/_next/static/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      // Video files - Long cache for fast loading
      {
        source: '/videos/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
          {
            key: 'Accept-Ranges',
            value: 'bytes',
          },
        ],
      },
      // Images - Long cache, but revalidate weekly so in-place replacements
      // (e.g. re-running the compress-heavy-images script) reach users without
      // needing a filename change. SWR=604800 = serve stale up to 7 days while
      // refetching in background.
      {
        source: '/images/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=2592000, stale-while-revalidate=604800',
          },
        ],
      },
      // Sitemap & Robots - Short cache for quick updates
      {
        source: '/sitemap.xml',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=0, s-maxage=3600, stale-while-revalidate=60',
          },
        ],
      },
      {
        source: '/robots.txt',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=0, s-maxage=3600, stale-while-revalidate=60',
          },
        ],
      },
      // Client accounts (r48): never cached anywhere. The '/(.*)' rule above gives every path
      // s-maxage=600; `next start` lets that config header win over the route's own no-store
      // (r47 gate R47LOCAL, 2026-12-18). A later rule with the same key wins, and the CDN
      // headers stop Vercel's edge storing a signed-in answer whatever Cache-Control says.
      ...['/api/accounts', '/api/accounts/:path*', '/accounts', '/accounts/:path*'].map((source) => ({
        source,
        headers: [
          { key: 'Cache-Control', value: 'no-store' },
          { key: 'CDN-Cache-Control', value: 'no-store' },
          { key: 'Vercel-CDN-Cache-Control', value: 'no-store' },
        ],
      })),
      // Embed pages: relax cross-origin isolation so a cross-port Flask iframe can load.
      {
        source: '/pro-building-suite',
        headers: [
          {
            key: 'Cross-Origin-Embedder-Policy',
            value: 'unsafe-none',
          },
          {
            key: 'Cross-Origin-Opener-Policy',
            value: 'same-origin-allow-popups',
          },
          {
            key: 'Cross-Origin-Resource-Policy',
            value: 'cross-origin',
          },
        ],
      },
      // Versioned wizard HTML files in /public are immutable: filename includes a date stamp
      // that bumps every time the file is replaced, so we can cache aggressively at the edge.
      // First load is fast; repeat loads are instant. Cache-busting is automatic via the URL.
      // NOTE: bump the date suffix here whenever a new wizard version is deployed
      // (see memory: project_building_suite_pro_wizard_sync.md).
      {
        source: '/eims-building-suite-v20261105.html',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      // Building Suite Pro Console (mounted at /console via rewrites). It is
      // iframed by the wizard, so it MUST be allowed in same-origin frames.
      {
        source: '/eims-pro-console.html',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=60',
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN',
          },
        ],
      },
      {
        source: '/eims-pro',
        headers: [
          {
            key: 'Cross-Origin-Embedder-Policy',
            value: 'unsafe-none',
          },
          {
            key: 'Cross-Origin-Opener-Policy',
            value: 'same-origin-allow-popups',
          },
          {
            key: 'Cross-Origin-Resource-Policy',
            value: 'cross-origin',
          },
        ],
      },
    ];
  },

  // ═══════════════════════════════════════════════════════════════════
  // REWRITES - Mount static Building Suite Pro Console under /console.
  // The Building Suite Pro wizard iframes /console (with #moduleId hashes
  // for MEP Clash, High-Rise, Healthcare, Collab, All Tools, etc.) and
  // previously 404'd because no Next.js route owned that path.
  // ═══════════════════════════════════════════════════════════════════
  async rewrites() {
    // NOTE: vercel.json sets `cleanUrls: true`, so Vercel strips `.html` from
    // every public asset (e.g. /eims-pro-console.html → 308 → /eims-pro-console).
    // Rewriting `/console` directly to the cleanUrl form is required — using
    // the `.html` form here causes the rewrite to resolve against the redirect
    // and the request ends up as a 404. See verified live probe 2026-05-02.
    return [
      { source: '/console', destination: '/eims-pro-console' },
    ];
  },

  // ═══════════════════════════════════════════════════════════════════
  // REDIRECTS - Fix duplicate routes for SEO
  // ═══════════════════════════════════════════════════════════════════
  async redirects() {
    return [
      /*
       * FAULT-CODE PAGES CORRECTED (2026-10-18 tool audit). See the header of
       * lib/data/faultCodes.ts.
       *  - spn-111 / spn-115 taught the wrong meaning: SPN 111 is coolant level
       *    and SPN 115 is alternator current. Their content is Cummins FAULT
       *    CODE 111 / 115 (SPN 629 FMI 12, SPN 612 FMI 2), now at its own URL.
       *  - DSE and ComAp show text alarms; the E0xx / A0xx numbers in the old
       *    URLs were invented. Same content, plain-name URLs.
       *  - spn-1514, spn-3556 and perkins-111/115/2387 were removed (meaning
       *    wrong or unverifiable); they go to the fault-code hub.
       */
      ...([
        ['spn-111', 'cummins-111'],
        ['spn-115', 'cummins-115'],
        ['dse-e020', 'dse-fail-to-start'],
        ['dse-e040', 'dse-underspeed'],
        ['dse-e070', 'dse-low-oil-pressure'],
        ['dse-e090', 'dse-low-fuel-level'],
        ['dse-e100', 'dse-high-coolant-temperature'],
        ['dse-e110', 'dse-emergency-stop'],
        ['dse-e120', 'dse-generator-over-voltage'],
        ['dse-e125', 'dse-generator-under-voltage'],
        ['dse-e130', 'dse-reverse-power'],
        ['dse-e140', 'dse-earth-fault'],
        ['comap-a001', 'comap-low-oil-pressure'],
        ['comap-a015', 'comap-overspeed'],
        ['comap-a020', 'comap-high-coolant-temperature'],
        ['comap-a030', 'comap-start-fail'],
        ['comap-a040', 'comap-generator-over-frequency'],
        ['comap-a050', 'comap-low-battery-voltage'],
        ['comap-a060', 'comap-speed-signal-lost'],
      ] as const).map(([from, to]) => ({ source: `/faults/${from}`, destination: `/faults/${to}`, permanent: true })),
      ...['spn-1514', 'spn-3556', 'perkins-111', 'perkins-115', 'perkins-2387'].map((from) => ({
        source: `/faults/${from}`,
        destination: '/faults',
        permanent: true,
      })),
      /*
       * TOOL DUPLICATES -> THE REAL TOOL (2026-10-18 tool audit).
       * /tools/* were thin marketing copies of each tool with claims the tools
       * do not make good (sample outputs for calculators that do not exist,
       * "400K+ codes", "AI-powered"), and each "Launch" button linked back to
       * itself. /generator-oracle/tools was a client-side "Redirecting..." page
       * that Google could index. One URL per tool now.
       */
      { source: '/tools/generator-oracle', destination: '/generator-oracle', permanent: true },
      { source: '/tools/aquascan-pro', destination: '/aquascan-pro-v3', permanent: true },
      { source: '/tools/solar-genius-pro', destination: '/solar-genius-pro', permanent: true },
      { source: '/tools/pro-building-suite', destination: '/solutions/building', permanent: true },
      { source: '/generator-oracle/tools', destination: '/generator-oracle', permanent: true },
      // AquaScan mock screens (2026-10-19): /compare compared five hard-coded
      // demo sites, /reports "sent" reports by email with a fake alert. Both were
      // noindex. The real tool already compares scenarios and downloads the PDF.
      { source: '/aquascan-pro-v3/compare', destination: '/aquascan-pro-v3', permanent: true },
      { source: '/aquascan-pro-v3/reports', destination: '/aquascan-pro-v3', permanent: true },
      // Engine-brand fault tables unpublished (corrupted CSV parse; app/sitemap.ts).
      { source: '/faults/engine/:brand', destination: '/faults', permanent: true },
      // Building Suite file renamed 2026-10-19 and again 2026-10-20: each old name was served
      // "immutable" for a year, so the fixed suite needed a new URL.
      // ... and on 2026-10-30 (audit fixes: print, labels, inputs).
      // ... and on 2026-11-05 (bolt single-lap default, phone layout, labels).
      { source: '/eims-building-suite-v20261031.html', destination: '/eims-building-suite-v20261105.html', permanent: true },
      { source: '/eims-building-suite-v20261031', destination: '/eims-building-suite-v20261105', permanent: true },
      { source: '/eims-building-suite-v20260503.html', destination: '/eims-building-suite-v20261105.html', permanent: true },
      { source: '/eims-building-suite-v20261019.html', destination: '/eims-building-suite-v20261105.html', permanent: true },
      { source: '/eims-building-suite-v20261030.html', destination: '/eims-building-suite-v20261105.html', permanent: true },
      { source: '/eims-building-suite-v20261030', destination: '/eims-building-suite-v20261105', permanent: true },
      { source: '/eims-building-suite-v20261020.html', destination: '/eims-building-suite-v20261105.html', permanent: true },
      // Vercel serves public .html files at their clean path too (.html -> 308 -> no
      // extension), so the old clean address needs its own redirect.
      { source: '/eims-building-suite-v20260503', destination: '/eims-building-suite-v20261105', permanent: true },
      { source: '/eims-building-suite-v20261019', destination: '/eims-building-suite-v20261105', permanent: true },
      { source: '/eims-building-suite-v20261020', destination: '/eims-building-suite-v20261105', permanent: true },
      // Solar duplicates: -tools crashed on every real coordinate (float index
      // into an array) and invented roof analysis from a coordinate hash;
      // -futuristic was a static mock with fixed "28% ROI / 3.5 years".
      { source: '/solar-genius-pro-tools', destination: '/solar-genius-pro', permanent: true },
      { source: '/solar-genius-pro-futuristic', destination: '/solar-genius-pro', permanent: true },
      /*
       * ═══════════════════════════════════════════════════════════════
       * BLOG DUPLICATES -> THE DEEPER ARTICLE ON THE SAME QUESTION
       * ═══════════════════════════════════════════════════════════════
       *
       * The blog was written twice. Thirteen articles live as their own
       * app/blog/<slug>/page.tsx and were wired into the index and sitemap on
       * 2026-09-20. Four more did the same, but each answered a question an
       * article already in BLOG_ARTICLES answered at greater length — and that
       * one was already listed, linked and indexed.
       *
       * Publishing both would have set the site against itself on one query.
       * Google's guidance on consolidation is to send the weaker URL to the
       * stronger with a 301 so the signals already earned move across rather
       * than being split or discarded, which is what these four do.
       *
       * Measured on production before choosing a direction, in words of
       * rendered body text:
       *     generator-roi                           609  ->  generator-roi-analysis-kenya            1095
       *     hvac-sizing-kenya-climate              1070  ->  hvac-cooling-load-sizing-kenya          1287
       *     generator-fuel-efficiency-reduce-costs  966  ->  generator-cost-saving-strategies        1786
       *     solar-roi-kenya-real-numbers            906  ->  true-cost-per-kwh-kenya                 1298
       *
       * The destination won every pairing on depth as well as on standing, so
       * no judgement call was needed beyond reading the numbers.
       *
       * A redirect is matched before the filesystem route, so these fire even
       * though the source directories still exist. They are kept on disk
       * rather than deleted: the shorter versions contain passages the longer
       * ones do not, and folding the best of each into the destination is
       * editing work for a person who knows the subject, not something to
       * settle with rm. Nothing links to them and they are in no sitemap, so
       * they cost only disk until someone does that merge.
       */
      {
        source: '/blog/generator-roi',
        destination: '/blog/generator-roi-analysis-kenya',
        permanent: true,
      },
      {
        source: '/blog/hvac-sizing-kenya-climate',
        destination: '/blog/hvac-cooling-load-sizing-kenya',
        permanent: true,
      },
      {
        source: '/blog/generator-fuel-efficiency-reduce-costs',
        destination: '/blog/generator-cost-saving-strategies',
        permanent: true,
      },
      {
        source: '/blog/solar-roi-kenya-real-numbers',
        destination: '/blog/true-cost-per-kwh-kenya',
        permanent: true,
      },

      /*
       * ═══════════════════════════════════════════════════════════════
       * BUILDING SUITE PRO FEATURE SLUGS -> /solutions/building
       * ═══════════════════════════════════════════════════════════════
       *
       * Every slug in lib/buildingSuitePro/featureRoutes.ts (BSP_FEATURES,
       * canonical slugs AND aliases) is listed here. Two separate defects,
       * one cause, one fix.
       *
       * DEFECT 1 — twelve URLs told Google two opposite things at once.
       * /pro-building-suite, /all-tools, /alltools, /qs, /safety, /curation,
       * /interior, /mep-clash, /high-rise, /healthcare, /collab and
       * /pro-console each served HTTP 200 carrying BOTH
       *     <meta name="robots" content="noindex, follow">
       *     <link rel="canonical" href=".../solutions/building">
       * The canonical says "fold me into that page"; the noindex says "drop
       * me". Google resolves conflicting directives toward the most
       * restrictive one and can carry a noindex across a canonical to the
       * target — so twelve pages were quietly voting to de-index
       * /solutions/building, the page we actually want ranking. Search
       * Console flagged one of these as "Excluded by 'noindex' tag" with
       * user-declared canonical /solutions/building, which is this exact
       * fingerprint.
       *
       * These pages were ALWAYS meant to be redirects — their own source
       * comments say "kept as a permanent redirect". They called redirect()
       * from the page component and it never produced a 3xx in production:
       * identical to the /generators/case-studies bug documented below.
       *
       * DEFECT 2 — ten slugs the registry promises did not exist at all:
       * /boq, /quantity-surveying, /mep, /clash, /highrise, /collaboration,
       * /proconsole, /engineering-pro, /engineering, /structural, /reports
       * all returned 404. featureRoutes.ts claims "the matching /slug page
       * will exist automatically because app/(building)/(bsp-feature-routes)/
       * builds them dynamically" — that directory does not exist. /boq and
       * /quantity-surveying are the highest commercial-intent terms this
       * tool has, and both were dead.
       *
       * A config redirect runs before routing and cannot be defeated by
       * static optimisation, so it fixes both at once: no page is served,
       * so there is no meta tag left to contradict anything, and the dead
       * slugs resolve instead of 404ing.
       *
       * The ?mode= query is real, not decorative: ProBuildingSuiteClient
       * reads it on iframe load and calls the wizard's setMode() to open
       * the right tab (verified in the client, not assumed).
       *
       * NOTHING IS DELETED. Every app/<slug>/page.tsx stays on disk; the
       * redirect simply takes precedence. scripts/check-bsp-routes.mjs
       * fails the build if a registry slug ever loses its redirect again —
       * this list has drifted from the registry twice already.
       *
       * /console is deliberately NOT in this list. It canonicalises to
       * /eims-pro-console.html, not to /solutions/building, so it is not
       * part of this conflict, and the wizard iframes it with hash
       * fragments at runtime.
       */
      { source: '/pro-building-suite', destination: '/solutions/building', permanent: true },
      // 2026-12-06 audit F4: the QS slugs open the working measured take-off and
      // BOQ workbench (its noindex is unchanged), not the QS+ mode notice.
      { source: '/qs', destination: '/solutions/building/takeoff', permanent: true },
      { source: '/quantity-surveying', destination: '/solutions/building/takeoff', permanent: true },
      { source: '/boq', destination: '/solutions/building/takeoff', permanent: true },
      { source: '/safety', destination: '/solutions/building?mode=safety', permanent: true },
      { source: '/curation', destination: '/solutions/building?mode=curation', permanent: true },
      { source: '/interior', destination: '/solutions/building?mode=interior', permanent: true },
      { source: '/mep-clash', destination: '/solutions/building?mode=mepClash', permanent: true },
      { source: '/mep', destination: '/solutions/building?mode=mepClash', permanent: true },
      { source: '/clash', destination: '/solutions/building?mode=mepClash', permanent: true },
      { source: '/high-rise', destination: '/solutions/building?mode=highrise', permanent: true },
      { source: '/highrise', destination: '/solutions/building?mode=highrise', permanent: true },
      { source: '/healthcare', destination: '/solutions/building?mode=healthcare', permanent: true },
      { source: '/collab', destination: '/solutions/building?mode=collab', permanent: true },
      { source: '/collaboration', destination: '/solutions/building?mode=collab', permanent: true },
      { source: '/alltools', destination: '/solutions/building?mode=proConsole', permanent: true },
      { source: '/all-tools', destination: '/solutions/building?mode=proConsole', permanent: true },
      { source: '/pro-console', destination: '/solutions/building?mode=proConsole', permanent: true },
      { source: '/proconsole', destination: '/solutions/building?mode=proConsole', permanent: true },
      { source: '/engineering-pro', destination: '/solutions/building?mode=engineeringPro', permanent: true },
      { source: '/engineering', destination: '/solutions/building?mode=engineeringPro', permanent: true },
      { source: '/structural', destination: '/solutions/building?mode=engineeringPro', permanent: true },
      { source: '/reports', destination: '/solutions/building?mode=reports', permanent: true },
      /*
       * COUNTY COMMERCIAL CENTRES  /kenya/<town> -> /kenya/<county>
       *
       * Sixteen of the 47 counties are known commercially by their principal
       * town rather than by the county. Nobody types "Uasin Gishu generator
       * repair"; they type "Eldoret". Verified live 2026-09-03: all sixteen of
       * these town names returned 404 under /kenya/, and /kenya/eldoret was
       * linked from two pages on this site — broken internal links pointing at
       * Kenya's fifth-largest city, one of the eight commercial centres the
       * owner named as priorities.
       *
       * A redirect rather than a page: the county page is the canonical target
       * and now carries the town in its title (see app/kenya/[county]/page.tsx).
       * Serving both would be two pages competing on one intent.
       *
       * Derived from the `capital` field in lib/seo/kenyaLocations.ts —
       * commercialCentreAliases() in lib/seo/countyCentres.ts returns exactly
       * this set, so regenerate from there rather than editing by hand.
       */
      { source: '/kenya/voi', destination: '/kenya/taita-taveta', permanent: true },
      { source: '/kenya/hola', destination: '/kenya/tana-river', permanent: true },
      { source: '/kenya/kutus', destination: '/kenya/kirinyaga', permanent: true },
      { source: '/kenya/ol-kalou', destination: '/kenya/nyandarua', permanent: true },
      { source: '/kenya/eldoret', destination: '/kenya/uasin-gishu', permanent: true },
      { source: '/kenya/kabarnet', destination: '/kenya/baringo', permanent: true },
      { source: '/kenya/nanyuki', destination: '/kenya/laikipia', permanent: true },
      { source: '/kenya/kitale', destination: '/kenya/trans-nzoia', permanent: true },
      { source: '/kenya/kapsabet', destination: '/kenya/nandi', permanent: true },
      { source: '/kenya/iten', destination: '/kenya/elgeyo-marakwet', permanent: true },
      { source: '/kenya/kapenguria', destination: '/kenya/west-pokot', permanent: true },
      { source: '/kenya/lodwar', destination: '/kenya/turkana', permanent: true },
      { source: '/kenya/maralal', destination: '/kenya/samburu', permanent: true },
      { source: '/kenya/mbale', destination: '/kenya/vihiga', permanent: true },
      { source: '/kenya/wote', destination: '/kenya/makueni', permanent: true },
      { source: '/kenya/chuka', destination: '/kenya/tharaka-nithi', permanent: true },
      /*
       * RETIRED SECTOR SLUGS  /solutions/<sector> -> /industries/<hub>
       *
       * The same defect as /generators/case-studies below, found the same
       * way. app/solutions/[slug]/page.tsx was written to permanentRedirect()
       * these six retired slugs to the /industries hub that replaced them.
       * It never did: the file ends at a const declaration and exports no
       * default component at all, so Next rendered the section layout around
       * nothing. Verified live as Googlebot on 2026-09-02 —
       * /solutions/hospitals, /solutions/schools and /solutions/hotels each
       * answered HTTP 200 with no H1, 431 words of pure navigation chrome,
       * and a canonical pointing at /solutions. That is a soft 404 that
       * Google is free to index as a thin duplicate.
       *
       * A config redirect runs before routing, so it fires whatever the page
       * file does or fails to do. The page file is left in place; it is now
       * unreachable.
       *
       * 'real-estate' maps to real-estate-construction, not real-estate:
       * /industries/real-estate is a 404. The map in the page file had it
       * wrong, which would have turned a working redirect into a broken one.
       */
      { source: '/solutions/hospitals', destination: '/industries/hospitals-healthcare', permanent: true },
      { source: '/solutions/schools', destination: '/industries/schools-universities', permanent: true },
      { source: '/solutions/hotels', destination: '/industries/hotels-hospitality', permanent: true },
      { source: '/solutions/factories', destination: '/industries/manufacturing', permanent: true },
      { source: '/solutions/farms', destination: '/industries/flower-farms', permanent: true },
      { source: '/solutions/real-estate', destination: '/industries/real-estate-construction', permanent: true },
      /*
       * /generators/case-studies -> /case-studies
       *
       * app/generators/case-studies/page.tsx called permanentRedirect() but
       * also declared `export const dynamic = 'force-static'`. Next baked the
       * route at build time and Vercel served it as HTTP 200, not a 308 — so
       * the URL sat in the sitemap answering 200 with the /generators title and
       * a canonical pointing at the HOMEPAGE. Verified live on 2026-07-31.
       *
       * A config-level redirect runs before routing and cannot be defeated by
       * static optimisation, so the stub page was deleted.
       */
      {
        source: '/generators/case-studies',
        destination: '/case-studies',
        permanent: true,
      },
      /*
       * /case-study/:path* -> /case-studies
       *
       * The navbar linked /case-study/hospital-blackout (singular) under
       * RESOURCES as "Featured case". No such route has ever existed, so it fell
       * through to the catch-all and answered HTTP 200 with the title "Page Not
       * Found" — a soft-404 the site pointed at from its own navigation.
       * Audited live 2026-08-03. The nav now points at /case-studies; this
       * redirect catches any inbound or already-indexed /case-study/* URL rather
       * than 404ing it.
       */
      {
        source: '/case-study/:path*',
        destination: '/case-studies',
        permanent: true,
      },
      /*
       * /resources/solar-ups-hub -> /hub
       *
       * app/resources/solar-ups-hub/page.tsx calls redirect('/hub') and declares
       * canonical '/hub' — it was always meant to be an alias. But like
       * /generators/case-studies before it, the redirect never fired: it served
       * HTTP 200 with 428 words of its own and no <h1>. A config redirect runs
       * before routing and cannot be defeated by static optimisation.
       */
      {
        source: '/resources/solar-ups-hub',
        destination: '/hub',
        permanent: true,
      },
      // Fix solution/solutions duplicate
      {
        source: '/solution',
        destination: '/solutions',
        permanent: true,
      },
      // One hop, not two: these /solutions/<slug> pages themselves redirect
      // (rules further down), so the generic rule below sent Google through
      // a 308 > 308 chain — /solution/solar > /solutions/solar > /solar, seen
      // in the Search Console "Page with redirect" export of 2026-10-16. Keep
      // in step with the /solutions/* redirects below.
      ...([
        ['hospitals', '/industries/hospitals-healthcare'],
        ['schools', '/industries/schools-universities'],
        ['hotels', '/industries/hotels-hospitality'],
        ['factories', '/industries/manufacturing'],
        ['farms', '/industries/flower-farms'],
        ['real-estate', '/industries/real-estate-construction'],
        ['generators', '/generators'],
        ['solar', '/solar'],
        ['motors', '/services/motor-rewinding'],
        ['motor-rewinding', '/services/motor-rewinding'],
        ['controls', '/services/ats-changeover'],
        ['ups', '/services/ups-systems'],
        ['ac', '/services/ac-installation'],
        ['borehole-pumps', '/services/borehole-pumps'],
        ['contact', '/contact'],
      ] as const).map(([slug, destination]) => ({
        source: `/solution/${slug}`,
        destination,
        permanent: true,
      })),
      /*
       * /solution/generators/<city> is EXCLUDED here (negative lookahead,
       * 2026-12-04) so middleware guard 0-T can answer it 410 Gone directly:
       * passing it on to /solutions/generators/<city>, which is itself 410,
       * would be a chain. Bare /solution keeps its own redirect above.
       */
      {
        source: '/solution/:path((?!generators/).*)',
        destination: '/solutions/:path',
        permanent: true,
      },
      // Legacy URL redirects
      {
        source: '/diagnostic-cockpit',
        destination: '/diagnostics',
        permanent: true,
      },
      // GSC-discovered 404 slugs that were emitted historically in sitemap and
      // structured data. They map to real pages — redirect rather than 404 so
      // existing inbound discovery preserves SEO equity.
      {
        source: '/diagnostic-suite',
        destination: '/diagnostics',
        permanent: true,
      },
      {
        source: '/fault-code-lookup',
        destination: '/faults',
        permanent: true,
      },
      {
        source: '/generators-kenya',
        destination: '/generators',
        permanent: true,
      },
      {
        source: '/solar-kenya',
        destination: '/solar',
        permanent: true,
      },
      {
        source: '/aquascan-pro',
        destination: '/aquascan-pro-v3',
        permanent: true,
      },
      {
        source: '/products',
        destination: '/generators',
        permanent: true,
      },
      // SEO-friendly redirects
      {
        source: '/generator',
        destination: '/generators',
        permanent: true,
      },
      {
        source: '/services-page',
        destination: '/services',
        permanent: true,
      },
      // ═══════════════════════════════════════════════════════════════════
      // FIX KEYWORD CANNIBALIZATION - Consolidate competing pages
      // ═══════════════════════════════════════════════════════════════════
      // Generator pages - all redirect to /generators (main page)
      {
        source: '/service/generators',
        destination: '/generators',
        permanent: true,
      },
      {
        source: '/solutions/generators',
        destination: '/generators',
        permanent: true,
      },
      // Solar pages - consolidate to /solar
      {
        source: '/solutions/solar',
        destination: '/solar',
        permanent: true,
      },
      // Motor pages
      {
        source: '/solutions/motors',
        destination: '/services/motor-rewinding',
        permanent: true,
      },
      {
        source: '/solutions/motor-rewinding',
        destination: '/services/motor-rewinding',
        permanent: true,
      },
      // ATS pages
      {
        source: '/solutions/controls',
        destination: '/services/ats-changeover',
        permanent: true,
      },
      // UPS pages
      {
        source: '/solutions/ups',
        destination: '/services/ups-systems',
        permanent: true,
      },
      // HVAC/AC pages
      {
        source: '/solutions/ac',
        destination: '/services/ac-installation',
        permanent: true,
      },
      // Borehole pages
      {
        source: '/solutions/borehole-pumps',
        destination: '/services/borehole-pumps',
        permanent: true,
      },
      // Duplicate contact page
      {
        source: '/solutions/contact',
        destination: '/contact',
        permanent: true,
      },
      /*
       * ═══════════════════════════════════════════════════════════════
       * /solutions/generators/<city> -> /kenya/<county>/generators
       * ═══════════════════════════════════════════════════════════════
       *
       * Eighteen city pages sat under /solutions/generators, which itself
       * already 308s to /generators. Measured on the build of 2026-09-21 they
       * run to 171-240 words each, carry "index, follow" and a self-referential
       * canonical, appear in no sitemap, and are linked from nowhere on the
       * site — findable only by guessing the URL.
       *
       * The /kenya county tier answers the same question far better: 1,189
       * words for Nairobi against 240, with sourced altitude, temperature and
       * derating figures. The two share only 5% of their phrasing, so this is
       * not a duplicate being folded away — it is a thin page being replaced by
       * a substantial one, and any link value it holds going with it.
       *
       * Two of the source slugs were truncated and had always been wrong:
       * 'kirinyag' for Kirinyaga and 'murang' for Murang'a. Both are listed
       * here exactly as they were published, so the old URLs still resolve.
       *
       * Thika maps to Kiambu because Thika is in Kiambu county.
       */
      /*
       * 2026-12-04 (SEO recovery, middleware guard 0-T): the 18 entries that
       * stood here redirected /solutions/generators/<city> to
       * /kenya/<county>/generators. That tier now answers 410 Gone, so each
       * redirect had become a chain ending in a 410. Removed (git keeps them);
       * guard 0-T answers 410 for these exact URLs in a single response.
       * next.config redirects run BEFORE middleware, which is why the entries
       * had to go rather than be overridden.
       */
      // ═══════════════════════════════════════════════════════════════════
      // CONSOLIDATE DUPLICATE PAGES
      // ═══════════════════════════════════════════════════════════════════
      // About page consolidation
      {
        source: '/about',
        destination: '/about-us',
        permanent: true,
      },
      // Named staff and certificates on /about-us/team were not real (owner,
      // 2026-10-16); /team is the real team page. A config redirect gives a
      // true 308 — permanentRedirect() in a statically built page served 200.
      {
        source: '/about-us/team',
        destination: '/team',
        permanent: true,
      },
      // Counties → Kenya (consolidate location pages)
      {
        source: '/counties',
        destination: '/kenya',
        permanent: true,
      },
      // Re-audit 7 Nov 2026: the six /specs/used/<brand> pages published
      // invented running-hour and price ranges with customers' installed sets
      // as the photos. Used stock is now listed unit by unit on /generators/used.
      {
        source: '/specs/used/:brand*',
        destination: '/generators/used',
        permanent: true,
      },
      // Re-audit 7 Nov 2026: three partner profiles for companies that are not
      // partners, with invented ratings, testimonials and response guarantees.
      {
        source: '/marketplace/partners/:slug*',
        destination: '/marketplace',
        permanent: true,
      },
      // Thika is a town in Kiambu County, not a county — the generic rule
      // below would send it to /kenya/thika, which is a 404.
      {
        source: '/counties/thika',
        destination: '/kenya/kiambu',
        permanent: true,
      },
      {
        source: '/counties/:county',
        destination: '/kenya/:county',
        permanent: true,
      },
      // Service singular → Services plural
      {
        source: '/service',
        destination: '/services',
        permanent: true,
      },
      // Generator parts consolidation
      {
        source: '/generator-parts',
        destination: '/generators/spare-parts',
        permanent: true,
      },
      {
        source: '/generator-services',
        destination: '/generators',
        permanent: true,
      },
    ];
  },
};

export default withNextIntl(bundleAnalyzer(nextConfig));

