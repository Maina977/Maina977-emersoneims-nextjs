/**
 * Vercel cost guard (owner, 2026-12-03: "we must ensure these issues of inflated bills don't recur").
 *
 * November 2026 cost $139.61 against the $20 Pro credit. The causes included:
 * - timed regeneration of ~4,900 prerendered pages (3.29 M ISR writes);
 * - HTML that the CDN re-fetched every 60 s / 1 h (3.9 M ISR reads, 47 GB origin transfer).
 * Pages are static until the next deploy. This test fails if a page or layout brings back a
 * timed revalidate, or if vercel.json shortens the CDN cache for HTML again.
 * A page that truly needs live data must be added to ALLOWED with the reason, and approved.
 */
import { describe, expect, it } from 'vitest';
import fs from 'fs';
import path from 'path';

const ROOT = path.resolve(__dirname, '../..');
/** route file (relative, forward slashes) -> reason */
const ALLOWED: Record<string, string> = {
  'app/robots.ts': 'tiny text file; dynamic on purpose (revalidate = 0)',
};

function walk(dir: string, out: string[] = []): string[] {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== 'api' && e.name !== 'node_modules') walk(p, out); }
    else if (/\.(tsx?|jsx?)$/.test(e.name)) out.push(p);
  }
  return out;
}

describe('Vercel cost guard', () => {
  it('no page or layout regenerates on a timer', () => {
    const bad: string[] = [];
    for (const f of walk(path.join(ROOT, 'app'))) {
      const rel = path.relative(ROOT, f).split(path.sep).join('/');
      if (ALLOWED[rel]) continue;
      const src = fs.readFileSync(f, 'utf8');
      const m = src.match(/export\s+const\s+revalidate\s*=\s*([^;\n]+)/);
      if (m && m[1].trim() !== 'false') bad.push(`${rel}: revalidate = ${m[1].trim()}`);
      // Review of 19aaf6ad (N7): a timed fetch or unstable_cache inside a page also makes the page regenerate.
      if (/next\s*:\s*\{[^}]*revalidate\s*:\s*\d/.test(src)) bad.push(`${rel}: fetch with a timed revalidate`);
      if (/unstable_cache\s*\(/.test(src)) bad.push(`${rel}: unstable_cache`);
    }
    expect(bad, 'timed regeneration is billed per page; use revalidate = false or get approval').toEqual([]);
  });

  it('vercel.json caches HTML at the CDN for at least a day', () => {
    const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
    const short: string[] = [];
    for (const h of cfg.headers ?? []) {
      for (const kv of h.headers ?? []) {
        if (!/^(cache-control|cdn-cache-control)$/i.test(kv.key)) continue;
        if (/must-revalidate/.test(kv.value)) continue; // small static files that must stay current
        const s = kv.value.match(/s-maxage=(\d+)/) ?? (kv.key.toLowerCase() === 'cdn-cache-control' ? kv.value.match(/max-age=(\d+)/) : null);
        if (s && Number(s[1]) < 86400 && !/sitemap|robots/.test(h.source)) short.push(`${h.source}: ${kv.key}: ${kv.value}`);
      }
    }
    expect(short).toEqual([]);
  });
});
