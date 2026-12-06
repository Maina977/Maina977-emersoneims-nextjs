/**
 * Every measurement page renders on the server, with one h1, its illustrations,
 * SVG titles as single text nodes, canonical metadata and JSON-LD that mirrors
 * the visible text.
 */
import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ReactElement } from 'react';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import IndexPage, { metadata as indexMeta } from '@/app/repair-centre/measurements/page';
import InstrumentPage, { generateMetadata, generateStaticParams } from '@/app/repair-centre/measurements/[instrument]/page';
import { INSTRUMENTS, MEASUREMENTS_URL } from '@/lib/measurements';
import RepairArticleView from '@/components/repair-centre/RepairArticleView';
import { REPAIR_ARTICLES } from '@/lib/repair-centre';

const textOf = (html: string) =>
  html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const words = (t: string) => t.split(' ').filter((w) => /[A-Za-z0-9]/.test(w)).length;
const decode = (s: string) => s.replace(/&amp;/g, '&').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');

function svgChecks(html: string, label: string) {
  const titles = [...html.matchAll(/<title[^>]*>([\s\S]*?)<\/title>/g)].map((m) => m[1]);
  for (const t of titles) {
    expect(t, `${label}: <title> has React text separators`).not.toContain('<!--');
    expect(t.trim().length, label).toBeGreaterThan(5);
  }
  const svgs = html.match(/<svg[\s\S]*?<\/svg>/g) ?? [];
  for (const s of svgs) {
    expect(s, label).toMatch(/role="img"/);
    expect(s, label).toMatch(/<desc[^>]*>[^<]{20,}<\/desc>/);
  }
  return svgs.length;
}

async function render(slug: string) {
  const el = (await InstrumentPage({ params: Promise.resolve({ instrument: slug }) })) as ReactElement;
  return renderToStaticMarkup(el);
}

describe('/repair-centre/measurements (index)', () => {
  const html = renderToStaticMarkup(<IndexPage />);
  const text = textOf(html);
  it('renders with one h1 and canonical metadata', () => {
    expect(html.match(/<h1[\s>]/g)?.length).toBe(1);
    expect(indexMeta.alternates?.canonical).toBe(MEASUREMENTS_URL);
  });
  it('covers safety, categories, Kenyan licensing, picker and job table', () => {
    for (const s of ['prove, test, prove', 'CAT IV', 'CAT III', 'CAT II', 'Electric Power (Electrical Installation Work) Rules, 2006', 'EPRA', 'Instrument picker', 'Which meter for which job', 'KENAS', 'ILAC-G24']) {
      expect(text, s).toContain(s);
    }
  });
  it('links every instrument page', () => {
    for (const g of INSTRUMENTS) expect(html, g.slug).toContain(`href="/repair-centre/measurements/${g.slug}"`);
  });
  it('SVG titles are single text nodes', () => expect(svgChecks(html, 'index')).toBeGreaterThanOrEqual(1));
  it('is not a client component', () => {
    expect(readFileSync(path.join(process.cwd(), 'app/repair-centre/measurements/page.tsx'), 'utf8')).not.toMatch(/^['"]use client['"]/m);
    expect(existsSync(path.join(process.cwd(), 'app/repair-centre/measurements/loading.tsx'))).toBe(false);
  });
});

describe('instrument pages', () => {
  it('generateStaticParams lists every instrument', async () => {
    expect((await generateStaticParams()).map((p) => p.instrument).sort()).toEqual(INSTRUMENTS.map((g) => g.slug).sort());
  });
  for (const g of INSTRUMENTS) {
    it(`${g.slug}: renders, ≥ 3 illustrations, sections, metadata, JSON-LD mirrors the page`, async () => {
      const html = await render(g.slug);
      const text = textOf(html);
      expect(html.match(/<h1[\s>]/g)?.length).toBe(1);
      expect(svgChecks(html, g.slug)).toBeGreaterThanOrEqual(3);
      for (const id of ['procedures', 'readings', 'meter-check', 'mistakes', 'sources']) expect(html, id).toContain(`id="${id}"`);
      expect(words(text)).toBeGreaterThan(1200);
      expect(html).toContain('href="/repair-centre/measurements"');
      const meta = await generateMetadata({ params: Promise.resolve({ instrument: g.slug }) });
      expect(meta.alternates?.canonical).toBe(`${MEASUREMENTS_URL}/${g.slug}`);
      expect(meta.description).toBe(g.metaDescription);
      const ld = JSON.parse(decode(html.match(/<script id="measurement-ld"[^>]*>([\s\S]*?)<\/script>/)![1]));
      const art = ld['@graph'][0];
      expect(art.headline).toBe(g.name);
      expect(text).toContain(g.name);
      expect(text).toContain(art.description);
    });
  }
  it('the 11 pages are substantively different (no two share more than 25 % of sentences)', async () => {
    const sets = await Promise.all(INSTRUMENTS.map(async (g) => new Set(textOf(await render(g.slug)).split(/(?<=[.!?])\s+/).filter((s) => s.length > 40))));
    for (let i = 0; i < sets.length; i++) {
      for (let j = i + 1; j < sets.length; j++) {
        const shared = [...sets[i]].filter((s) => sets[j].has(s)).length;
        expect(shared / Math.min(sets[i].size, sets[j].size), `${INSTRUMENTS[i].slug} vs ${INSTRUMENTS[j].slug}`).toBeLessThan(0.25);
      }
    }
  });
});

describe('repair guide steps link to measurement pages', () => {
  it('a guide with a multimeter step renders a "How to measure" link; the instrument text is unchanged', () => {
    const a = REPAIR_ARTICLES.find((x) => x.diagnosis.some((s) => /multimeter/i.test(s.instrument)))!;
    const html = renderToStaticMarkup(<RepairArticleView article={a} />);
    expect(html).toContain('href="/repair-centre/measurements/digital-multimeter"');
    const step = a.diagnosis.find((s) => /multimeter/i.test(s.instrument))!;
    expect(decode(html)).toContain(step.instrument);
  });
});
