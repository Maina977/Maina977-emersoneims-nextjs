# Retired route loaders (2026-12-06)

These seven files were `loading.tsx` route files:

| File here | Was at | Added in |
|---|---|---|
| `root-loading.tsx` | `app/loading.tsx` | cfacbd54 (2026-02-01); slim bar since 438ce5e3 (2026-05-01) |
| `pages-group-loading.tsx` | `app/(pages)/loading.tsx` | cfacbd54 (2026-02-01) |
| `generators-loading.tsx` | `app/generators/loading.tsx` | cfacbd54 (2026-02-01) |
| `contact-loading.tsx` | `app/contact/loading.tsx` | cfacbd54 (2026-02-01) |
| `services-loading.tsx` | `app/services/loading.tsx` | cfacbd54 (2026-02-01) |
| `service-detail-loading.tsx` | `app/services/[service]/loading.tsx` | 051df850 (2026-03-17) |
| `solar-loading.tsx` | `app/solar/loading.tsx` | cfacbd54 (2026-02-01) |

**Why they were moved (measured on production, 6 Dec 2026).** A `loading.tsx` file wraps its routes
in a Suspense boundary. Every page, even the pre-built ones served from cache (`x-vercel-cache: HIT`,
`x-nextjs-prerender: 1`), was sent with an empty `<main>` holding only the loading bar. The real page
text came later in the same response, inside hidden `<div hidden id="S:n">` blocks that JavaScript moves
into place. For /services/motor-rewinding, `<main>` held 87 characters of text before JavaScript and the
page content sat in hidden blocks.

Google runs JavaScript, so it saw the page. Crawlers that do not run JavaScript, which includes most AI
assistant crawlers (GPTBot, ClaudeBot, PerplexityBot) and many link-preview and directory bots, saw an
empty page that said "Loading". Without these files the server sends each page with its content already
in `<main>`.

The interactive tools (Generator Oracle, AquaScan, diagnostics, Building Suite, EIMS Pro) keep their own
loaders. They are apps, and their loading screens are part of the app.

The components are kept here unchanged so they can be reused, for example as an explicit `<Suspense>`
fallback around a slow client-only widget. They are no longer route files.

## Added 6 December 2026: maintenance-companion-loading.tsx

This file was `app/generators/maintenance-companion/loading.tsx`. The r8 preview measured 0 words in
`<main>` for /generators/maintenance-companion, because the route-level boundary sent only the skeleton.
The page now opens with a server-rendered guide to the tool, which crawlers can read, and the tool itself
follows.

## Added 6 December 2026: four tool loaders

| File here | Was at | Added in |
|---|---|---|
| `aquascan-pro-v3-loading.tsx` | `app/aquascan-pro-v3/loading.tsx` | 9d10c6db (2026-05-01) |
| `diagnostics-loading.tsx` | `app/diagnostics/loading.tsx` | cfacbd54 (2026-02-01) |
| `generator-oracle-loading.tsx` | `app/generator-oracle/loading.tsx` | cfacbd54 (2026-02-01) |
| `solar-genius-pro-loading.tsx` | `app/solar-genius-pro/loading.tsx` | 9d10c6db (2026-05-01) |

This reverses the earlier note above that the tools keep their loaders. The r8 preview measured words
in `<main>` before JavaScript: /aquascan-pro-v3 had 7, /diagnostics 196, /generator-oracle 271 and
/solar-genius-pro 294. The flagship groundwater tool told crawlers and AI assistants nothing about
itself. All four are listed in the sitemap. Building Suite and EIMS Pro are not in the sitemap and keep
their loaders. The tools themselves are unchanged. Only the route-level Suspense boundary is gone, so
the server sends each page's own content in `<main>`.
