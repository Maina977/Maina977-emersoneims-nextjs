// @vitest-environment jsdom
/**
 * Security section illustration library (2026-12-05): every exported illustration renders
 * server-side to one accessible, responsive <svg> with a real title, no broken values,
 * legible text (font-size >= 11 viewBox units), unique ids per prefix, and the materials
 * catalogue covers every agreed key.
 */
import { describe, it, expect } from 'vitest';
import { createElement, type ComponentType } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as lib from '@/components/security/illustrations';

const EXPECTED_KEYS = [
  'energiser', 'ht-wire', 'wall-top-bracket', 'angled-bracket', 'intermediate-post', 'strain-post',
  'insulators', 'tensioner', 'earth-spike', 'lightning-diverter', 'ht-cable', 'warning-sign',
  'gate-contact', 'siren', 'keypad', 'gsm-module', 'fence-tester',
  'bullet-camera', 'dome-camera', 'turret-camera', 'ptz-camera', 'nvr', 'dvr', 'hdd', 'poe-switch',
  'cat6', 'coax', 'junction-box', 'psu', 'ups', 'monitor', 'remote-view',
];

const DIAGRAMS = [
  'WallTopFenceSection', 'FreeStandingFenceElevation', 'EarthingDiagram', 'GateUnderRunDiagram',
  'FenceZonesDiagram', 'CctvTopologyDiagram', 'CameraMountingDiagram', 'DoriDiagram',
  'PowerGridUpsDiagram', 'PowerSolarDiagram', 'PowerGeneratorDiagram', 'ProtectionLayersDiagram',
];

type Comp = ComponentType<{ className?: string; idPrefix?: string }>;

const components = Object.entries(lib).filter(([, v]) => typeof v === 'function') as [string, Comp][];

describe('security illustrations', () => {
  it('exports every diagram and all material components', () => {
    const names = components.map(([n]) => n);
    for (const d of DIAGRAMS) expect(names).toContain(d);
    expect(components.length).toBe(DIAGRAMS.length + EXPECTED_KEYS.length);
  });

  it('MATERIAL_ILLUSTRATIONS covers every agreed key with a component', () => {
    const keys = Object.keys(lib.MATERIAL_ILLUSTRATIONS).sort();
    expect(keys).toEqual([...EXPECTED_KEYS].sort());
    for (const k of EXPECTED_KEYS) {
      expect(typeof (lib.MATERIAL_ILLUSTRATIONS as Record<string, unknown>)[k]).toBe('function');
    }
  });

  it.each(components)('%s renders an accessible, responsive svg', (_name, Comp) => {
    const html = renderToStaticMarkup(createElement(Comp, { className: 'w-full test-cls' }));
    expect(html.startsWith('<svg')).toBe(true);
    expect(html.match(/<svg[\s>]/g)?.length).toBe(1);
    expect(html).toContain('role="img"');
    expect(html).toContain('viewBox="0 0 ');
    expect(html).toContain('class="w-full test-cls"');
    expect(html).toMatch(/^<svg[^>]*\swidth="100%"/);
    expect(html).not.toMatch(/^<svg[^>]*\sheight="\d/);
    const title = html.match(/<title id="([^"]+)">([^<]*)<\/title>/);
    expect(title).not.toBeNull();
    expect(title![2].trim().length).toBeGreaterThan(5);
    const desc = html.match(/<desc id="([^"]+)">([^<]*)<\/desc>/);
    expect(desc![2].trim().length).toBeGreaterThan(20);
    expect(html).toContain(`aria-labelledby="${title![1]} ${desc![1]}"`);
    expect(html).not.toMatch(/NaN|undefined|Infinity/);
    for (const m of html.matchAll(/font-size="([\d.]+)"/g)) {
      expect(Number(m[1])).toBeGreaterThanOrEqual(11);
    }
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(ids).size).toBe(ids.length);
    for (const m of html.matchAll(/url\(#([^)]+)\)|href="#([^"]+)"/g)) {
      expect(ids).toContain(m[1] ?? m[2]);
    }
    expect(html).not.toMatch(/<image|https?:\/\/(?!www\.w3\.org)/);
  });

  it('idPrefix changes every internal id', () => {
    const [, Comp] = components[0];
    const html = renderToStaticMarkup(createElement(Comp, { idPrefix: 'zz-test' }));
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    expect(ids.length).toBeGreaterThan(0);
    for (const id of ids) expect(id.startsWith('zz-test-')).toBe(true);
  });
});
