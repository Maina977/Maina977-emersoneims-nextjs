import { describe, it, expect } from 'vitest';
import nextConfig from '../../next.config';

// Google Tag Assistant (2026-12-10): "Content security policy blocking Google scripts", 0 tags found.
// The policy must allow the hosts Google's tag CSP guide lists for GA4 + Google Ads.
describe('CSP allows the Google tag (GA4 + Google Ads conversion)', () => {
  it('script-src, connect-src and frame-src carry the Google tag hosts', async () => {
    const rules = await nextConfig.headers!();
    const csp = rules.flatMap((r) => r.headers).find((h) => h.key === 'Content-Security-Policy')!.value;
    const dir = (name: string) => (csp.split(';').map((s) => s.trim()).find((s) => s.startsWith(name + ' ')) || '').split(' ');
    for (const host of ['https://*.googletagmanager.com', 'https://*.google-analytics.com', 'https://*.analytics.google.com', 'https://www.googleadservices.com', 'https://googleads.g.doubleclick.net', 'https://www.google.com']) {
      expect(dir('script-src')).toContain(host);
      expect(dir('connect-src')).toContain(host);
    }
    // 2026-12-19: GA4 collect on the bare analytics.google.com and Google Ads /ccm/ on ad.doubleclick.net
    for (const host of ['https://*.google.com', 'https://*.google.co.ke', 'https://ad.doubleclick.net']) {
      expect(dir('connect-src')).toContain(host);
      expect(dir('script-src')).not.toContain(host);
    }
    expect(dir('frame-src')).toContain('https://td.doubleclick.net');
    expect(dir('frame-src')).toContain('https://www.googletagmanager.com');
    // the rest of the policy is unchanged
    expect(dir('object-src')).toEqual(['object-src', "'none'"]);
    expect(dir('default-src')).toEqual(['default-src', "'self'"]);
  });
});
