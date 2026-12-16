/**
 * Engineering blog articles: worked examples and drawings (2026-12-16 thin-page upgrade). Every number shown is
 * checked here against a hand calculation (done independently, values below), so a formula slip fails the build.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { renderToStaticMarkup } from 'react-dom/server';
import * as W from '@/lib/blog/workedExamples';
import ArticleWorked, { WORKED_SLUGS, BLOG_TOPIC } from '@/components/blog/ArticleWorked';
import { BLOG_ARTICLES } from '@/lib/data/blog-articles';

const close = (a: number, b: number, tol: number) => expect(Math.abs(a - b)).toBeLessThanOrEqual(tol);

describe('blog worked examples: hand-checked numbers', () => {
  it('altitude: standard atmosphere matches the article table; derate rule', () => {
    close(W.stdPressureKPa(1795), 81.5, 0.05); // Nairobi, article table
    close(W.stdPressureKPa(2100), 78.5, 0.05); // Eldoret
    close(W.stdPressureKPa(1130), 88.5, 0.05); // Kisumu
    close(W.altitudeRuleDerate(2100), 0.1283, 0.0001); // (1100/300)*3.5 %
    close(90 / (1 - W.altitudeRuleDerate(2100)), 103.25, 0.01);
    expect(W.altitudeRuleDerate(15)).toBe(0);
  });

  it('Peukert: 100 Ah at 20 h, k = 1.2', () => {
    close(W.peukertHours(100, 20, 1.2, 5), 20, 1e-9);
    close(W.peukertHours(100, 20, 1.2, 25), 2.899, 0.001); // 20 * 0.2^1.2 = 20 * 0.14496
    close(W.peukertHours(100, 20, 1.2, 50), 1.262, 0.001); // 20 * 0.1^1.2 = 20 * 0.063096
  });

  it('power factor correction: 200 kW, 0.75 to 0.95, 415 V', () => {
    const e = W.pfcExample(200, 0.75, 0.95, 415);
    close(e.S1, 266.67, 0.01);
    close(e.S2, 210.53, 0.01);
    close(e.Qc, 110.6, 0.1); // article: about 111 kVAr
    close(e.I1, 371.0, 0.1); // 266,667 / (1.732 * 415)
    close(e.I2, 292.9, 0.1);
    close(e.lossRatio, 0.6233, 0.0005); // (0.75/0.95)^2
  });

  it('borehole: Hazen-Williams and specific energy', () => {
    const hf = W.hazenWilliamsHead(180, 5, 0.05, 140);
    close(hf, 2.25, 0.01);
    close(W.specificEnergyKWhPerM3(60 + 20 + 10 + hf, 0.45), 0.5587, 0.0005); // 0.0027250 * 92.25 / 0.45
    close(W.hazenWilliamsHead(180, 5, 0.025, 140) / hf, Math.pow(2, 4.87), 1e-6);
  });

  it('transformer: currents, best load, losses', () => {
    close(W.lineCurrent(1000, 415), 1391.2, 0.1);
    close(W.lineCurrent(1000, 11000), 52.49, 0.01);
    close(W.transformerBestLoad(0.693, 7.6), 0.302, 0.001);
    close(W.transformerAt(1000, 0.5, 0.9, 0.693, 7.6).loss, 2.593, 1e-9);
    close(W.transformerAt(1000, 0.5, 0.9, 1.4, 12).loss, 4.4, 1e-9);
    close(W.transformerAt(1000, 0.5, 0.9, 0.693, 7.6).eff, 450 / 452.593, 1e-12);
  });

  it('diesel fuel curve: matches the cost-per-kWh article table and examples', () => {
    close(W.fuelLPerKWh(1, 80), 0.306, 0.0005); // article table 0.31
    close(W.fuelLPerKWh(0.8, 80), 0.31425, 0.0005); // 0.31
    close(W.fuelLPerKWh(0.25, 80), 0.405, 0.0005); // 0.41
    close(W.fuelLph(60, 80), 19.02, 1e-9); // article: 19.0 L/h
    close((W.fuelLph(60, 80) * W.DIESEL_KES_PER_L) / 60, 72.2, 0.05); // article: about KES 72 per kWh
    close(W.fuelLph(12, 16), 3.804, 1e-9); // ROI article: 3.8 L/h
    close(W.fuelLph(12, 16) * 100 * W.DIESEL_KES_PER_L, 86640, 1); // ROI article: about KES 86,600 a year
    close(W.fuelLPerKWh(0.2, 80) / W.fuelLPerKWh(0.75, 80), 1.381, 0.001);
  });

  it('batteries, earthing, cooling', () => {
    expect(W.lifetimeKWh(10, 0.5, 900)).toBe(4500);
    expect(W.lifetimeKWh(10, 0.9, 4000)).toBe(36000);
    close(W.wennerResistivity(3, 5.3), 99.9, 0.05);
    close(W.rodResistance(100, 2.4, 0.016), 40.39, 0.01); // 6.6315 * (ln 1200 - 1 = 6.0901)
    expect(W.ttMaxEarthOhms(0.03)).toBeCloseTo(1666.67, 1);
    close(2820 / 1000 / W.KW_PER_TR, 0.8018, 0.0005);
    close(2.82 * W.BTUH_PER_KW, 9622, 1);
  });
});

describe('blog worked examples: pages', () => {
  it('each worked slug is a real article and renders a drawing and its steps', () => {
    expect(WORKED_SLUGS).toHaveLength(11);
    for (const s of WORKED_SLUGS) {
      expect(BLOG_ARTICLES.some((a) => a.slug === s), s).toBe(true);
      const html = renderToStaticMarkup(<ArticleWorked slug={s} />);
      expect(html, s).toContain('id="worked-example"');
      expect((html.match(/role="img"/g) ?? []).length, s).toBe(1);
      expect(html, s).toMatch(/<th scope="row"/);
    }
    expect(renderToStaticMarkup(<ArticleWorked slug="not-an-article" />)).toBe('');
    for (const s of Object.keys(BLOG_TOPIC)) {
      expect(BLOG_ARTICLES.some((a) => a.slug === s), s).toBe(true);
      expect(WORKED_SLUGS).not.toContain(s);
      expect((renderToStaticMarkup(<ArticleWorked slug={s} />).match(/role="img"/g) ?? []).length, s).toBeGreaterThanOrEqual(1);
    }
    for (const [slug, topic] of [['generator-wont-start-5-fixes', 'diagnosis'], ['incinerator-systems-waste-management', 'incinerators'], ['solar-generator-hybrid-integration', 'solar'], ['borehole-drilling-avoid-dry-holes', 'borehole']]) {
      expect(readFileSync(`app/blog/${slug}/page.tsx`, 'utf8')).toContain(`<PageVisuals topic="${topic}" />`);
    }
  });

  it('the blog template renders it after the article', () => {
    const page = readFileSync('app/blog/[slug]/page.tsx', 'utf8');
    expect(page).toMatch(/<ArticleWorked slug=\{article\.slug\} \/>/);
  });

  it('shows the figures the articles themselves state', () => {
    const pfc = renderToStaticMarkup(<ArticleWorked slug="power-factor-correction-kenya" />);
    expect(pfc).toContain('110.6 kVAr');
    expect(pfc).toContain('0.882 − 0.329');
    const ups = renderToStaticMarkup(<ArticleWorked slug="ups-sizing-runtime-kenya" />);
    expect(ups).toContain('2.90 h');
    expect(ups).toContain('1.26 h');
    const alt = renderToStaticMarkup(<ArticleWorked slug="generator-altitude-derating-kenya" />);
    expect(alt).toContain('12.8 %');
    expect(alt).toContain('81.5 kPa');
    const roi = renderToStaticMarkup(<ArticleWorked slug="generator-roi-analysis-kenya" />);
    expect(roi).toContain('KES 2,134');
    expect(roi).toContain('KES 213,360');
    const cost = renderToStaticMarkup(<ArticleWorked slug="true-cost-per-kwh-kenya" />);
    expect(cost).toContain('KES 72 per kWh');
  });
});
