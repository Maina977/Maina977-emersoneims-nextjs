/**
 * Website audit 2026-12-05 (EmersonEIMS-proposals/website-audit-2026-12-05/AUDIT.md),
 * sections 1 (Visibility) and 3 (Accessibility). Source-level guards, one block
 * per fix:
 *   1. Form labels are programmatically tied to their controls.
 *   2. No <a><button> nesting on /contact.
 *   3. Targeted contrast fixes on the pages axe flagged.
 *   4. No false hreflang alternates.
 *   5. Page-level openGraph keeps the site og:image.
 *   6. /generators/rental: absolute title, short description, no car-hire schema.
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(__dirname, '..', '..');
const read = (rel: string) => fs.readFileSync(path.join(root, rel), 'utf8');

/** Every <label ...> opening tag in the source, with its attributes. */
const labelTags = (src: string) => src.match(/<label\b[^>]*>/g) ?? [];

/** Labels that neither point at a control nor wrap one. */
function orphanLabels(src: string): string[] {
  const out: string[] = [];
  const re = /<label\b([^>]*)>([\s\S]*?)<\/label>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) {
    const [, attrs, body] = m;
    if (/htmlFor=/.test(attrs)) continue;
    if (/<(input|select|textarea)\b/.test(body)) continue;
    out.push(m[0].slice(0, 120));
  }
  return out;
}

describe('1. form labels are tied to their controls', () => {
  it('/contact: every label has htmlFor, and each id exists on a control', () => {
    const src = read('app/contact/page.tsx');
    const form = src.slice(src.indexOf('function SciFiContactForm'));
    const labels = labelTags(form);
    expect(labels.length).toBeGreaterThanOrEqual(6);
    for (const tag of labels) expect(tag).toMatch(/htmlFor="contact-[a-z]+"/);
    for (const id of ['name', 'email', 'company', 'phone', 'service', 'message']) {
      expect(src).toContain(`htmlFor="contact-${id}"`);
      expect(src).toContain(`id="contact-${id}"`);
    }
  });

  it('/contact: the "What do you need?" select has an accessible name', () => {
    const src = read('app/contact/page.tsx');
    expect(src).toMatch(/<label htmlFor="contact-service"[^>]*>What do you need\?<\/label>\s*<select\s+id="contact-service"/);
  });

  it('/contact: the priority buttons are a labelled group, not an orphan label', () => {
    const src = read('app/contact/page.tsx');
    expect(src).toContain('role="group" aria-labelledby="contact-priority-label"');
    expect(src).toContain('id="contact-priority-label"');
    expect(src).not.toMatch(/<label className=\{labelClasses\}>Priority<\/label>/);
  });

  it('/generators fuel calculator: labels point at their controls via useId', () => {
    const src = read('components/generators/generatorscalculator.tsx');
    expect(src).toContain('useId()');
    expect(orphanLabels(src)).toEqual([]);
    for (const k of ['power', 'hours', 'fuel']) {
      expect(src).toContain(`htmlFor={\`\${uid}-${k}\`}`);
      expect(src).toContain(`id={\`\${uid}-${k}\`}`);
    }
  });

  it('/generators sizing widgets: unlabelled controls carry an aria-label', () => {
    const a = read('components/calculators/GeneratorSizingCalculator.tsx');
    expect(a).toContain('aria-label={`Quantity: ${load.name}`}');
    expect(a).toContain('aria-label={`Hours per day: ${load.name}`}');
    expect(a).toContain('aria-label="Average daily runtime (hours)"');
    expect(a).toContain('aria-label="Current diesel price (KES per litre)"');
    const b = read('components/generators/GeneratorSizingCalculator.tsx');
    for (const n of ['Additional load (watts)', 'Your name', 'Your phone number']) {
      expect(b).toContain(`aria-label="${n}"`);
    }
    expect(read('components/generators/GeneratorEducationPanel.tsx')).toContain('aria-label="Search generator problems"');
  });

  it('motor-rewinding calculator: all 15 labels point at a control with the same id', () => {
    const src = read('components/calculators/AdvancedMotorRewindingCalculator.tsx');
    expect(orphanLabels(src)).toEqual([]);
    const fors = [...src.matchAll(/htmlFor=\{`\$\{uid\}-([a-z0-9-]+)`\}/g)].map((m) => m[1]);
    expect(fors.length).toBe(15);
    expect(new Set(fors).size).toBe(15);
    for (const f of fors) expect(src).toContain(`id={\`\${uid}-${f}\`}`);
  });
});

describe('2. no nested interactive controls on /contact', () => {
  it('no <a> wraps a button; the three CTAs are single motion anchors', () => {
    const src = read('app/contact/page.tsx');
    expect(src).not.toMatch(/<a\b[^>]*>\s*<(m\.)?button\b/);
    expect(src).toMatch(/<m\.a\s+href="tel:\+254782914717"/);
    expect(src).toMatch(/<m\.a\s+href="#contact-form"/);
    expect(src).toMatch(/<m\.a\s+href="tel:\+254768860665"/);
  });
});

describe('3. contrast on the pages axe flagged', () => {
  it('county pages: no gray-500 text, and the green CTA is green-700', () => {
    for (const f of [
      'app/kenya/[county]/page.tsx',
      'components/seo/CountySiteConditions.tsx',
      'components/seo/LocationProof.tsx',
    ]) {
      expect(read(f)).not.toMatch(/\btext-gray-500\b/);
    }
    const county = read('app/kenya/[county]/page.tsx');
    expect(county).not.toMatch(/\bbg-green-600 text-white/);
    expect(county).toContain('bg-green-700 text-white');
  });

  it('service pages: no white text on cyan-500 / cyan-600 fills', () => {
    for (const f of [
      'app/services/[service]/ServiceDetailClient.tsx',
      'components/services/widgets/WidgetPrimitives.tsx',
    ]) {
      const src = read(f);
      expect(src).not.toMatch(/\bbg-cyan-500 text-white/);
      expect(src).not.toMatch(/\bbg-cyan-600 hover:bg-cyan-500 text-white/);
    }
  });

  it('/services and Oracle buttons: white text sits on green-700 / amber-700', () => {
    expect(read('app/services/page.tsx')).not.toMatch(/\bbg-green-600 text-white/);
    for (const f of [
      'components/generator-oracle/restored/CitedFaultLookupPanel.tsx',
      'components/generator-oracle/panels/GuidedDiagnosisPanel.tsx',
      'components/generator-oracle/panels/ServiceManagementPanel.tsx',
    ]) {
      expect(read(f)).toContain('bg-amber-700');
    }
  });

  it('/contact: small helper text is gray-400, not gray-500', () => {
    const src = read('app/contact/page.tsx');
    expect(src).toContain('<p className="text-center text-xs text-gray-400">');
    expect(src).toContain('<p className="text-gray-400 text-xs mt-3">Scan with your phone camera');
  });
});

describe('4. no false hreflang', () => {
  it('the root layout emits no hreflang links', () => {
    const src = read('app/layout.tsx');
    expect(src).not.toMatch(/hrefLang=/);
    for (const loc of ['sw', 'fr', 'de', 'es', 'pt', 'zh', 'nl', 'am', 'so', 'ar']) {
      expect(src).not.toContain(`\${siteUrl}/${loc}\``);
    }
  });

  it('no metadata anywhere declares language alternates beyond en / x-default', () => {
    const offenders: string[] = [];
    const walk = (dir: string) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) walk(p);
        else if (/\.(ts|tsx)$/.test(e.name)) {
          const s = fs.readFileSync(p, 'utf8');
          if (/hrefLang=/.test(s)) offenders.push(p);
          const m = s.match(/languages\s*:\s*\{([^}]*)\}/);
          if (m && /['"]?(sw|fr|de|es|pt|zh|nl|am|so|ar)['"]?\s*:/.test(m[1])) offenders.push(p);
        }
      }
    };
    walk(path.join(root, 'app'));
    expect(offenders).toEqual([]);
  });
});

describe('5. page-level openGraph keeps the site og:image', () => {
  it('the shared image is the root image', () => {
    const shared = read('lib/seo/defaultOgImage.ts');
    expect(shared).toContain('/og-image.jpg');
    expect(shared).toContain('width: 1200');
    expect(read('app/layout.tsx')).toContain('images: DEFAULT_OG_IMAGES');
  });

  it.each(['app/contact/layout.tsx', 'app/about-us/layout.tsx', 'app/kenya/[county]/page.tsx'])(
    '%s spreads DEFAULT_OG_IMAGES into its openGraph',
    (f) => {
      const src = read(f);
      expect(src).toContain("import { DEFAULT_OG_IMAGES } from '@/lib/seo/defaultOgImage'");
      const start = src.indexOf('openGraph: {');
      expect(start).toBeGreaterThan(-1);
      // The openGraph object: up to its first closing line at either indent.
      const end = src.slice(start).search(/\n {2,4}\},/);
      expect(end).toBeGreaterThan(0);
      const block = src.slice(start, start + end);
      expect(block).toContain('images: DEFAULT_OG_IMAGES');
    },
  );
});

describe('6. /generators/rental metadata and schema', () => {
  const src = read('app/generators/rental/layout.tsx');

  it('uses an absolute title with the brand exactly once', () => {
    const m = src.match(/title:\s*\{\s*absolute:\s*'([^']+)'\s*\}/);
    expect(m).not.toBeNull();
    const title = m![1];
    expect(title.match(/EmersonEIMS/g)?.length).toBe(1);
    expect(title.length).toBeLessThanOrEqual(60);
  });

  it('has a meta description of 155 characters or fewer', () => {
    const head = src.slice(0, src.indexOf('keywords:'));
    const m = head.match(/description:\s*'([^']+)'/);
    expect(m).not.toBeNull();
    expect(m![1].length).toBeLessThanOrEqual(155);
  });

  it('carries no RentalCarReservation, Review or AggregateRating markup', () => {
    expect(src).not.toMatch(/'@type':\s*'RentalCarReservation'/);
    expect(src).not.toMatch(/RentalCarReservation/);
    expect(src).not.toMatch(/'@type':\s*'(Review|AggregateRating)'/);
  });
});
