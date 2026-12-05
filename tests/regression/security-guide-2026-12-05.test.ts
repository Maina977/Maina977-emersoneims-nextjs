/**
 * 2026-12-05 owner brief 2: the security hub carries the complete illustrated guide. These tests keep
 * the guide inside the owner's rules (no prices, no licence claim, 6-month workmanship warranty only),
 * keep every material illustrated, and keep the page's sections and tools wired.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import * as G from '@/lib/security/guide';
import { MATERIAL_ILLUSTRATIONS } from '@/components/security/illustrations';

const root = process.cwd();
// Source without comments: the header comments name the rules (e.g. "no PSRA claim") on purpose.
const page = readFileSync(path.join(root, 'app/services/security-systems/page.tsx'), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/^\s*\/\/.*$/gm, '');
const guideText = JSON.stringify(G);

describe('security guide content rules', () => {
  it('states no price or currency', () => {
    expect(guideText).not.toMatch(/\bKES\b|\bKsh\b|USD|\$\d|per metre price/i);
  });
  it('makes no licence, registration or certification claim', () => {
    expect(guideText + page).not.toMatch(/PSRA|Private Security Regulatory|licensed|licenced|accredited|certified installer/i);
  });
  it('names no equipment brands', () => {
    expect(guideText).not.toMatch(/Hikvision|Dahua|Nemtek|JVA|Stafix|Gallagher|Axis|Uniview|Seagate|Western Digital/i);
  });
  it('states only the 6-month workmanship warranty and the manufacturer warranty', () => {
    expect(page).toMatch(/6 months/);
    expect(page).toMatch(/Manufacturer’s warranty/);
    expect(guideText + page).not.toMatch(/\b(1|2|3|5|12)[- ](year|month)s? (workmanship )?warranty/i);
  });
  it('never tells a user to touch the fence or open equipment', () => {
    for (const f of G.FENCE_FAULTS) expect(f.check).not.toMatch(/touch|open the energiser|test the wire/i);
    expect(page).toMatch(/Never touch the fence wire or open the energiser/);
  });
  it('every material has an illustration', () => {
    const missing = [...G.FENCE_MATERIALS, ...G.CCTV_MATERIALS].map((m) => m.key).filter((k) => !MATERIAL_ILLUSTRATIONS[k]);
    expect(missing).toEqual([]);
  });
  it('covers the whole brief', () => {
    expect(G.FENCE_MATERIALS.length).toBeGreaterThanOrEqual(15);
    expect(G.CCTV_MATERIALS.length).toBeGreaterThanOrEqual(12);
    expect(G.FENCE_FAULTS.length).toBeGreaterThanOrEqual(5);
    expect(G.CCTV_FAULTS.length).toBeGreaterThanOrEqual(5);
    expect(G.POWER_OPTIONS.map((p) => p.id).sort()).toEqual(['generator', 'grid', 'solar']);
    expect(G.WHO_NEEDS_IT.length).toBeGreaterThanOrEqual(6);
    expect(G.BENEFITS.length).toBeGreaterThanOrEqual(5);
  });
  it('hub FAQ does not repeat the service-page FAQ questions', () => {
    const services = readFileSync(path.join(root, 'lib/services/allServices.ts'), 'utf8');
    for (const f of G.HUB_FAQ) expect(services.includes(f.q), f.q).toBe(false);
  });
});

describe('security hub page wiring', () => {
  it('has one h1', () => {
    expect(page.match(/<h1[\s>]/g)?.length).toBe(1);
  });
  it('every table-of-contents entry has a section', () => {
    const ids = [...page.matchAll(/\['([a-z]+)', '[^']+'\],/g)].map((m) => m[1]);
    expect(ids.length).toBeGreaterThanOrEqual(15);
    for (const id of ids) expect(page.includes(`id="${id}"`) || page.includes(`id: '${id}'`) || new RegExp(`id="${id}"|Section id="${id}"`).test(page), id).toBe(true);
  });
  it('renders the planner, scientific calculator, positioning tool and calculators', () => {
    for (const c of ['<PropertyPlanner', '<ScientificCalculator', '<CameraPositioning', '<SecurityCalculators']) expect(page).toContain(c);
  });
  it('the worked example uses the tested calculators, not hand-typed numbers', () => {
    expect(page).toMatch(/fenceMaterials\(\{ perimeterM: exFenceLength/);
    expect(page).toMatch(/cctvStorage\(\{ cameras: exCams/);
  });
  it('service pages link to the guide instead of copying it', () => {
    const tpl = readFileSync(path.join(root, 'app/services/[service]/page.tsx'), 'utf8');
    expect(tpl).toContain('/services/security-systems#${id}');
    expect(tpl).not.toContain('FENCE_MATERIALS');
  });
});
