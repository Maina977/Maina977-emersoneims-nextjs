/**
 * 2026-12-05: the three new security pages built and rendered, but the preview answered 404 because
 * middleware guard 0h keeps a hand-written allow-list of /services/* slugs. This test keeps that list
 * in step with the real routes: every registry slug and every static folder under app/services.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import path from 'node:path';
import { getAllServiceSlugs } from '@/lib/services/allServices';

const root = process.cwd();
const mw = readFileSync(path.join(root, 'middleware.ts'), 'utf8');
const block = mw.match(/const OK_SERVICES = new Set\(\[([\s\S]*?)\]\);/);
const allowed = new Set([...(block?.[1] ?? '').matchAll(/'([a-z0-9-]+)'/g)].map((m) => m[1]));
const staticFolders = readdirSync(path.join(root, 'app/services')).filter((d) => {
  const p = path.join(root, 'app/services', d);
  return statSync(p).isDirectory() && !d.startsWith('[') && existsSync(path.join(p, 'page.tsx'));
});

describe('middleware /services allow-list matches the real routes', () => {
  it('the list was found', () => {
    expect(allowed.size).toBeGreaterThan(10);
  });
  it('every service in the registry is allowed', () => {
    expect(getAllServiceSlugs().filter((s) => !allowed.has(s))).toEqual([]);
  });
  it('every static page folder under app/services is allowed', () => {
    expect(staticFolders.filter((s) => !allowed.has(s))).toEqual([]);
  });
  it('the security pages are allowed', () => {
    for (const s of ['security-systems', 'electric-fencing', 'cctv-installation']) expect(allowed.has(s), s).toBe(true);
  });
  it('nothing is allowed that has no page', () => {
    const real = new Set([...getAllServiceSlugs(), ...staticFolders]);
    expect([...allowed].filter((s) => !real.has(s))).toEqual([]);
  });
});
