/**
 * 2026-12-06 owner: "every tool in the world must be able to load our website". Measured that day:
 * AhrefsBot, SemrushBot, curl and python-requests got 403 from the middleware block list. Search
 * engines, SEO tools, the Internet Archive and generic HTTP clients must not be on it; copiers and
 * attack scanners stay blocked.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const mw = readFileSync(path.join(process.cwd(), 'middleware.ts'), 'utf8');
const block = mw.match(/const BLOCKED_USER_AGENTS = \[([\s\S]*?)\];/)?.[1] ?? '';
const blocked = new Set([...block.replace(/\/\/.*$/gm, '').matchAll(/'([^']+)'/g)].map((m) => m[1]));
const allowBlock = mw.match(/const ALLOWED_BOTS = \[([\s\S]*?)\];/)?.[1] ?? '';
const allowed = new Set([...allowBlock.replace(/\/\/.*$/gm, '').matchAll(/'([^']+)'/g)].map((m) => m[1]));

describe('crawler access', () => {
  it('the block list was found', () => expect(blocked.size).toBeGreaterThan(20));
  for (const ua of ['semrushbot', 'ahrefsbot', 'mj12bot', 'dotbot', 'rogerbot', 'seznambot', 'yandexbot', 'baiduspider', 'sogou', 'exabot',
    'archive.org_bot', 'ia_archiver', 'curl', 'wget', 'python-requests', 'python-urllib', 'go-http-client', 'java/', 'libwww']) {
    it(`${ua} is not blocked`, () => expect(blocked.has(ua)).toBe(false));
  }
  for (const ua of ['httrack', 'sqlmap', 'nikto', 'masscan', 'scraperapi']) {
    it(`${ua} stays blocked`, () => expect(blocked.has(ua)).toBe(true));
  }
  for (const ua of ['googlebot', 'bingbot', 'gptbot', 'oai-searchbot', 'claudebot', 'perplexitybot', 'seznambot', 'petalbot', 'archive.org_bot', 'facebookexternalhit', 'whatsapp']) {
    it(`${ua} is on the allow list`, () => expect(allowed.has(ua)).toBe(true));
  }
});
