/**
 * 2026-12-18: the r47 gate's local check (next start) saw GET /api/accounts/me answer
 * "public, max-age=0, s-maxage=600, stale-while-revalidate=86400": the global '/(.*)' rule in
 * next.config.ts won over the route's own no-store. With accounts on (r48) a cached
 * /api/accounts/me could hand one client's answer to another, so next.config itself must say
 * no-store for every accounts path, in a rule that comes AFTER the global one (the last rule
 * with the same key wins).
 */
import { describe, it, expect } from 'vitest';

type Rule = { source: string; headers: Array<{ key: string; value: string }> };

async function rules(): Promise<Rule[]> {
  const cfg = (await import('@/next.config')).default as { headers: () => Promise<Rule[]> };
  return cfg.headers();
}

/** The same matching next uses for these simple sources: '/(.*)' and ':path*'. */
function matches(source: string, path: string): boolean {
  if (source === '/(.*)') return true;
  if (source.endsWith('/:path*')) {
    const base = source.slice(0, -'/:path*'.length);
    return path === base || path.startsWith(base + '/');
  }
  return source === path;
}

function lastValue(all: Rule[], path: string, key: string): string | undefined {
  let v: string | undefined;
  for (const r of all) if (matches(r.source, path)) for (const h of r.headers) if (h.key.toLowerCase() === key.toLowerCase()) v = h.value;
  return v;
}

describe('accounts paths are never cached (next.config)', () => {
  const paths = ['/api/accounts', '/api/accounts/me', '/api/accounts/orgs', '/api/accounts/session', '/accounts', '/accounts/projects', '/accounts/projects/abc'];
  for (const p of paths) {
    it(`${p}: Cache-Control, CDN-Cache-Control and Vercel-CDN-Cache-Control are no-store`, async () => {
      const all = await rules();
      expect(lastValue(all, p, 'Cache-Control')).toBe('no-store');
      expect(lastValue(all, p, 'CDN-Cache-Control')).toBe('no-store');
      expect(lastValue(all, p, 'Vercel-CDN-Cache-Control')).toBe('no-store');
    });
  }
  it('other pages keep the site-wide edge cache', async () => {
    const all = await rules();
    for (const p of ['/', '/contact', '/api/contact/health', '/accountsx']) {
      expect(lastValue(all, p, 'Cache-Control')).toBe('public, max-age=0, s-maxage=600, stale-while-revalidate=86400');
    }
  });
  it('the accounts rules come after the global rule', async () => {
    const all = await rules();
    const g = all.findIndex((r) => r.source === '/(.*)' && r.headers.some((h) => h.key === 'Cache-Control'));
    const a = all.findIndex((r) => r.source === '/api/accounts/:path*');
    expect(g).toBeGreaterThanOrEqual(0);
    expect(a).toBeGreaterThan(g);
  });
});
