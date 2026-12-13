/**
 * Owner audit 2026-12-13: "I don't see the drawings, the animations, the 3D, the tractors" on the Plant & Equipment
 * Oracle and the Marine Oracle. They existed, but the 3D viewers were only on sub-pages, linked from a section half
 * way down, and the plant engine/hydraulic drawings were still. Now the live 3D viewer sits at the top of both main
 * pages, and the circuit drawings animate (moving dashes in the direction of flow, still with reduced motion).
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import HydraulicIllustrations from '@/components/plant-oracle/HydraulicIllustrations';

const read = (...p: string[]) => fs.readFileSync(path.join(process.cwd(), ...p), 'utf8');

describe('3D viewers on the main Oracle pages', () => {
  it('Plant: the live viewer is in the 3D section, above the code search, plate reader and everything else', () => {
    const src = read('app', 'plant-equipment-oracle', 'page.tsx');
    const sec = src.indexOf('id="drawings-3d"');
    expect(sec).toBeGreaterThan(0);
    expect(src.indexOf('<Machine3D />')).toBeGreaterThan(sec);
    for (const later of ['id="code-search"', 'id="plate-reader"', 'id="common-problems"', 'id="diagnostic-console"', 'id="fleet"', '<PlantEngineeringLibrary />']) {
      expect(src.indexOf(later), later).toBeGreaterThan(src.indexOf('<Machine3D />'));
    }
    expect(src.match(/id="drawings-3d"/g)).toHaveLength(1);
    expect(src).toMatch(/Forklifts,\s+tractors and combine harvesters too/);
    expect(src).toContain('/plant-equipment-oracle/3d-drawings');
  });
  it('Marine: the live viewer is in the 3D section, before the boat types', () => {
    const src = read('app', 'marine-oracle', 'page.tsx');
    const sec = src.indexOf('id="drawings-3d"');
    expect(sec).toBeGreaterThan(0);
    expect(src.indexOf('<Marine3D />')).toBeGreaterThan(sec);
    expect(src.indexOf('id="boats"')).toBeGreaterThan(src.indexOf('<Marine3D />'));
    expect(src).toContain('/marine-oracle/3d-drawings');
  });
});

describe('animated plant drawings', () => {
  const FILES = ['engine-systems', 'common-rail-fuel', 'turbo-air-path', 'cooling-circuit', 'lubrication-circuit',
    'aftertreatment-dpf-scr', 'fuel-bleed-after-running-dry', 'loader-transmission-pressure-test', 'boom-drift-cylinder-or-valve'];
  it.each(FILES)('%s: every flow arrow moves, still with reduced motion, loop without a jump', (f) => {
    const s = read('public', 'images', 'plant-oracle', `${f}.svg`);
    const arrows = s.match(/<(line|path)\b[^>]*marker-end="url\(#ah\)"/g) ?? [];
    expect(arrows.length).toBeGreaterThan(0);
    for (const a of arrows) expect(a).toContain('class="flow"');
    expect(s).toContain('@keyframes flow{to{stroke-dashoffset:-495}}');
    expect(s).toContain('@media (prefers-reduced-motion:reduce){.flow{animation:none}');
    // 495 must be a whole number of every dash period used on a flow line (default 9 6 = 15).
    for (const d of s.match(/class="flow"[^>]*stroke-dasharray="([^"]+)"/g) ?? []) {
      const period = d.match(/stroke-dasharray="([^"]+)"/)![1].split(/[\s,]+/).map(Number).reduce((x, y) => x + y, 0);
      expect(495 % period, `${f} ${d}`).toBe(0);
    }
    expect(495 % 15).toBe(0);
  });
  it('flow charts and repair stages are not animated (their arrows are not flows)', () => {
    for (const f of ['troubleshooting-flow', 'stages-bucket-removal', 'stages-track-separation']) {
      expect(read('public', 'images', 'plant-oracle', `${f}.svg`)).not.toContain('@keyframes flow');
    }
  });
  it('hydraulic illustrations: oil, air and fuel lines move, the vane rotor turns, reduced motion respected', () => {
    const html = renderToStaticMarkup(<HydraulicIllustrations />);
    expect((html.match(/class="po-flow/g) ?? []).length).toBe(13);
    expect(html).toContain('animateTransform');
    expect(html).toContain('prefers-reduced-motion:reduce');
    expect(html).toContain('which way the oil, air and fuel flow');
  });
});
