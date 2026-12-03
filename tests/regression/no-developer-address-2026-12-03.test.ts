/**
 * Building Suite audit 2026-12-03: public suite pages told visitors' browsers to preconnect to
 * http://127.0.0.1:5000 (their own computer) and the CSP allowed localhost:5000 developer hosts.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'fs';

describe('no developer-only addresses on public pages', () => {
  it('the CSP allows no localhost or 127.0.0.1 origin', () => {
    const cfg = readFileSync('next.config.ts', 'utf8');
    const csp = cfg.slice(cfg.indexOf('connect-src'), cfg.indexOf('frame-ancestors') > 0 ? cfg.indexOf('frame-ancestors') : undefined);
    expect(csp).not.toMatch(/(127\.0\.0\.1|localhost|0\.0\.0\.0)(:\d+)?/);
  });
  it('the middleware adds a suite preconnect only for a configured, non-local host', () => {
    const mw = readFileSync('middleware.ts', 'utf8');
    expect(mw).not.toMatch(/\|\|\s*'http:\/\/127\.0\.0\.1:5000'/);
    expect(mw).not.toMatch(/let origin = 'http:\/\/127\.0\.0\.1/);
    expect(mw).toMatch(/if \(suiteBase\) \{/);
  });
});
