/**
 * Labelled workshop drawings (2026-12-14): every drawing exists, is a well-formed original EmersonEIMS
 * drawing with its number in the title block, carries no third-party marks or visible standard names,
 * and every drawing referenced by any procedure exists on disk.
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { WORKSHOP_DRAWINGS, drawingsFor, WD } from '@/lib/workshop-manual/drawings';
import { ALL_PROCEDURES } from '@/lib/workshop-manual';

const PUB = path.join(process.cwd(), 'public');
const read = (src: string) => fs.readFileSync(path.join(PUB, src.replace(/^\//, '')), 'utf8');
/** Visible text of an SVG: the <text>/<tspan> contents and the <title>. */
const visible = (svg: string) => [...svg.matchAll(/<(?:text|tspan|title)[^>]*>([^<]*)</g)].map((m) => m[1]).join(' ');

describe('workshop drawings register', () => {
  it('has 25 drawings with unique ids, numbers and files', () => {
    expect(WORKSHOP_DRAWINGS).toHaveLength(25);
    expect(new Set(WORKSHOP_DRAWINGS.map((d) => d.id)).size).toBe(25);
    expect(new Set(WORKSHOP_DRAWINGS.map((d) => d.no)).size).toBe(25);
    expect(new Set(WORKSHOP_DRAWINGS.map((d) => d.src)).size).toBe(25);
  });

  it.each(WORKSHOP_DRAWINGS.map((d) => [d.id, d] as const))('%s is a well-formed original drawing', (_id, d) => {
    const svg = read(d.src);
    expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg" viewBox=')).toBe(true);
    expect(svg.trimEnd().endsWith('</svg>')).toBe(true);
    expect(svg).toMatch(/<title>[^<]{20,}<\/title>/);
    expect(svg.charCodeAt(0)).not.toBe(0xfeff);
    expect(svg).toContain(`EmersonEIMS workshop drawing  ${d.no}`);
    // balanced groups (a cheap structure check that catches a truncated edit)
    expect((svg.match(/<g[\s>]/g) || []).length).toBe((svg.match(/<\/g>/g) || []).length);
    expect(d.alt.length).toBeGreaterThan(40);
  });

  it('no third-party marks, web addresses or visible standard names in any drawing', () => {
    for (const d of WORKSHOP_DRAWINGS) {
      const text = visible(read(d.src));
      expect(text, d.id).not.toMatch(/www\.|https?:|\.com\b|©|\(c\)|watermark/i);
      expect(text, d.id).not.toMatch(/\b(ISO|SAE|DIN|IEC|ABYC|ASTM|BS EN|KS)\s*\d/);
      expect(text, d.id).not.toMatch(/\bISO\b/);
    }
  });

  it('each Oracle gets its drawings; makes-neutral families', () => {
    const plant = drawingsFor('plant').map((d) => d.id);
    const gen = drawingsFor('generator').map((d) => d.id);
    const marine = drawingsFor('marine').map((d) => d.id);
    expect(plant).toEqual(expect.arrayContaining(['excavator-general-arrangement', 'wheel-loader-arrangement', 'backhoe-loader-views', 'forklift-arrangement', 'tractor-arrangement', 'combine-harvester-section', 'undercarriage-exploded', 'torque-converter-powershift', 'hydraulic-cylinder-section', 'hydraulic-circuit', 'axial-piston-pump', 'diesel-engine-exploded', 'diesel-fuel-system']));
    expect(gen).toEqual(['diesel-engine-exploded', 'diesel-fuel-system', 'generator-set-arrangement', 'alternator-exploded']);
    expect(marine).toEqual(expect.arrayContaining(['marine-inboard-installation', 'outboard-motor-cutaway', 'saildrive-section', 'boat-electrical-system', 'diesel-engine-exploded']));
    expect(plant).toHaveLength(13);
    expect(marine).toHaveLength(14);
  });

  it('WD gives the procedure entry, and an unknown id throws', () => {
    expect(WD('saildrive-section')).toEqual({ src: '/images/drawings/saildrive-section.svg', alt: 'Saildrive installation: section (MAR-03)' });
    expect(() => WD('no-such-drawing')).toThrow();
  });
});

describe('procedure drawings', () => {
  it('every drawing referenced by any procedure exists on disk', () => {
    const missing: string[] = [];
    for (const p of ALL_PROCEDURES) for (const d of p.drawings ?? []) if (!fs.existsSync(path.join(PUB, d.src.replace(/^\//, '')))) missing.push(`${p.id} -> ${d.src}`);
    expect(missing).toEqual([]);
  });

  it('the labelled drawings are attached to the procedures they belong to', () => {
    const by = (id: string) => (ALL_PROCEDURES.find((p) => p.id === id)?.drawings ?? []).map((d) => d.src);
    expect(by('hydraulic-cylinder')).toContain('/images/drawings/hydraulic-cylinder-section.svg');
    expect(by('hydraulic-pump-relief')).toContain('/images/drawings/axial-piston-pump.svg');
    expect(by('torque-converter')).toContain('/images/drawings/torque-converter-powershift.svg');
    expect(by('fuel-injectors-pump')).toContain('/images/drawings/diesel-fuel-system.svg');
    expect(by('engine-strip-down')).toContain('/images/drawings/diesel-engine-exploded.svg');
    expect(by('alternator-overhaul')).toContain('/images/drawings/alternator-exploded.svg');
    expect(by('marine-outboard-lower-unit')).toContain('/images/drawings/outboard-motor-cutaway.svg');
    expect(by('marine-dc-system')).toContain('/images/drawings/boat-electrical-system.svg');
    expect(by('combine-grain-loss')).toContain('/images/drawings/combine-harvester-section.svg');
    // earlier drawings are kept, not replaced
    expect(by('engine-strip-down')).toContain('/images/workshop-manual/engine-measuring-points.svg');
    expect(by('marine-dc-system')).toContain('/images/workshop-manual/marine-dc-shaft.svg');
  });
});
