/**
 * Security materials guide: the 32 material drawings are served as static SVG files
 * (public/images/security/materials/<key>.svg) instead of inline SVG (2026-12-12).
 *
 * Why: /services/security-systems was 1.2 MB of HTML. Each inline drawing was sent twice, once
 * in the HTML and once in the React Server Components payload, and Bing Site Scan flagged the
 * page "HTML size is too long". As files they are fetched once, lazily, and cached.
 *
 * The files are rendered from the same React components (components/security/illustrations),
 * so this test is what keeps them identical: it renders every component and compares the bytes.
 * After changing a drawing, regenerate with:
 *   WRITE_SECURITY_SVG=1 npx vitest run tests/regression/security-material-svg-files.test.ts
 * lib/security/materialIllustrationMeta.json carries each drawing's title (the <img> alt text)
 * and its viewBox size (the <img> width/height, so the layout does not shift while it loads).
 */
import { describe, it, expect } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { MATERIAL_ILLUSTRATIONS, FENCE_MATERIAL_KEYS, CCTV_MATERIAL_KEYS } from '@/components/security/illustrations';
import { FENCE_MATERIALS, CCTV_MATERIALS } from '@/lib/security/guide';

const DIR = 'public/images/security/materials';
const META = 'lib/security/materialIllustrationMeta.json';
const WRITE = process.env.WRITE_SECURITY_SVG === '1';
const KEYS = [...FENCE_MATERIAL_KEYS, ...CCTV_MATERIAL_KEYS];

const unescape = (s: string) =>
  s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'");

function render(key: string) {
  const Art = MATERIAL_ILLUSTRATIONS[key]!;
  const markup = renderToStaticMarkup(createElement(Art));
  const svg = `<?xml version="1.0" encoding="UTF-8"?>\n${markup}\n`;
  const vb = markup.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
  const title = markup.match(/<title[^>]*>([^<]*)<\/title>/);
  if (!vb || !title) throw new Error(`${key}: no viewBox or title`);
  return { svg, meta: { title: unescape(title[1]), width: Number(vb[1]), height: Number(vb[2]) } };
}

describe('security material drawings as static SVG files', () => {
  const rendered = Object.fromEntries(KEYS.map((k) => [k, render(k)]));
  const meta = Object.fromEntries(KEYS.map((k) => [k, rendered[k].meta]));

  if (WRITE) {
    mkdirSync(DIR, { recursive: true });
    for (const k of KEYS) writeFileSync(`${DIR}/${k}.svg`, rendered[k].svg);
    writeFileSync(META, JSON.stringify(meta, null, 2) + '\n');
  }

  it('every material in the guide has a drawing', () => {
    for (const m of [...FENCE_MATERIALS, ...CCTV_MATERIALS]) expect(KEYS).toContain(m.key);
  });

  it.each(KEYS)('%s.svg is byte-identical to its component', (k) => {
    const f = `${DIR}/${k}.svg`;
    expect(existsSync(f)).toBe(true);
    // Line endings aside: a Windows checkout (core.autocrlf) may write CRLF.
    expect(readFileSync(f, 'utf8').replace(/\r\n/g, '\n')).toBe(rendered[k].svg);
    expect(rendered[k].svg).toMatch(/<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  });

  it('meta (alt text and size) matches the components', () => {
    expect(JSON.parse(readFileSync(META, 'utf8'))).toEqual(meta);
    for (const k of KEYS) expect(meta[k].title.length).toBeGreaterThan(3);
  });

  it('the page serves the files with alt text and size, not inline SVG', () => {
    const page = readFileSync('app/services/security-systems/page.tsx', 'utf8');
    expect(page).toMatch(/src=\{`\/images\/security\/materials\/\$\{m\.key\}\.svg`\}/);
    expect(page).toMatch(/alt=\{art\.title\}/);
    expect(page).toMatch(/width=\{art\.width\}/);
    expect(page).not.toMatch(/MATERIAL_ILLUSTRATIONS\[m\.key\]/);
  });
});
