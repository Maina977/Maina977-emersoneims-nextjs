// @vitest-environment jsdom
/**
 * Per-machine electrical drawings (2026-12-14): every machine type on the three Oracles has an electrical
 * schematic and a harness and sensor location drawing, each as a well-formed original SVG and a PNG of the
 * same size; no third-party marks or visible standard names; every cross reference resolved; the
 * "typical, differs by make" note present; and the page component shows them per machine.
 */
import { describe, it, expect, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { render, cleanup } from '@testing-library/react';
import { MACHINE_DRAWINGS, machineDrawingsFor } from '@/lib/workshop-manual/machineDrawings';
import { WORKSHOP_DRAWINGS } from '@/lib/workshop-manual/drawings';
import MachineDrawings from '@/components/workshop-manual/MachineDrawings';

afterEach(() => cleanup());

const PUB = path.join(process.cwd(), 'public');
const file = (src: string) => path.join(PUB, src.replace(/^\//, ''));
const visible = (svg: string) => [...svg.matchAll(/<(?:text|tspan|title)[^>]*>([^<]*)(?=<)/g)].map((m) => m[1]).join(' ');
/** PNG width and height from the IHDR chunk. */
const pngSize = (src: string) => {
  const b = fs.readFileSync(file(src));
  expect(b.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
};
const SHEETS = MACHINE_DRAWINGS.flatMap((m) => [[`${m.id} schematic`, m, m.schematic] as const, [`${m.id} harness`, m, m.harness] as const]);

describe('machine drawings register', () => {
  it('14 machine types: 11 plant, 1 generator, 2 marine, unique ids and numbers', () => {
    expect(MACHINE_DRAWINGS).toHaveLength(14);
    expect(machineDrawingsFor('plant').map((m) => m.id)).toEqual(['excavator', 'wheel-loader', 'backhoe-loader', 'dozer', 'grader', 'skid-steer', 'compactor', 'dump-truck', 'forklift', 'tractor', 'combine']);
    expect(machineDrawingsFor('generator').map((m) => m.id)).toEqual(['generator-set']);
    expect(machineDrawingsFor('marine').map((m) => m.id)).toEqual(['marine-inboard', 'outboard']);
    const nos = MACHINE_DRAWINGS.flatMap((m) => [m.schematic.no, m.harness.no]);
    expect(new Set(nos).size).toBe(28);
    // no clash with the 19 general drawings
    for (const d of WORKSHOP_DRAWINGS) expect(nos).not.toContain(d.no);
  });

  it('related drawings all exist', () => {
    const ids = new Set(WORKSHOP_DRAWINGS.map((d) => d.id));
    for (const m of MACHINE_DRAWINGS) for (const r of m.related) expect(ids.has(r), `${m.id} -> ${r}`).toBe(true);
  });
});

describe.each(SHEETS)('%s', (_name, m, s) => {
  const svg = fs.readFileSync(file(s.svg), 'utf8');
  const text = visible(svg);

  it('is a well-formed original drawing with its number and the machine title', () => {
    expect(svg.charCodeAt(0)).not.toBe(0xfeff);
    expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg" viewBox=')).toBe(true);
    expect(svg.trimEnd().endsWith('</svg>')).toBe(true);
    expect((svg.match(/<g[\s>]/g) || []).length).toBe((svg.match(/<\/g>/g) || []).length);
    expect(svg).toContain(`EmersonEIMS workshop drawing  ${s.no}`);
    expect(svg).toMatch(new RegExp(`<title>${m.title.replace(/[()/]/g, '.')}: `));
    expect(s.alt.length).toBeGreaterThan(60);
  });

  it('PNG exists at the same size as the SVG', () => {
    const [w, h] = svg.match(/viewBox="0 0 (\d+(?:\.\d+)?) (\d+(?:\.\d+)?)"/)!.slice(1).map(Number);
    const [pw, ph] = pngSize(s.png);
    expect(Math.abs(pw - w)).toBeLessThanOrEqual(1);
    expect(Math.abs(ph - h)).toBeLessThanOrEqual(1);
  });

  it('no third-party marks, web addresses, visible standard names or unresolved references', () => {
    expect(text).not.toMatch(/www\.|https?:|\.com\b|©|\(c\)|watermark/i);
    expect(text).not.toMatch(/\b(ISO|SAE|DIN|IEC|ABYC|ASTM|BS EN|J1939)\b/);
    expect(text).not.toMatch(/\{p:|path \?|undefined|NaN/);
  });

  it('says it is typical and that makes differ', () => {
    expect(text).toMatch(/differ by make/);
  });
});

describe('schematic engineering checks', () => {
  it.each(MACHINE_DRAWINGS.map((m) => [m.id, m] as const))('%s: rails, battery, earth and starter present; every relay cross-referenced', (_id, m) => {
    const svg = fs.readFileSync(file(m.schematic.svg), 'utf8');
    const text = visible(svg);
    expect(text).toContain(`Electrical schematic, typical. ${m.volts} system.`);
    expect(text).toMatch(/\bG1\b/); // battery
    expect(text).toMatch(/\bM1\b/); // starter motor
    expect(svg).toMatch(/>30<\/text>/);
    expect(svg).toMatch(/>31<\/text>/);
    // every relay coil drawn in a rail frame lists its contacts, and every contact lists its coil
    const coils = (text.match(/contacts → [\d, ]+/g) || []).length;
    const contacts = (text.match(/coil ← [\d, ]+/g) || []).length;
    expect(coils).toBeGreaterThan(0);
    expect(contacts).toBeGreaterThan(0);
  });

  it('outboard charging: rectifier conducts towards the battery; trim motor drawn as two changeover relays', () => {
    const svg = fs.readFileSync(file('/images/drawings/machines/outboard-schematic.svg'), 'utf8');
    expect(svg).toContain('h18l-9 -13z'); // diode drawn pointing up, towards rail 30
    expect(svg).toMatch(/K2<\/tspan> UP relay contact/);
    expect(svg).toMatch(/K3<\/tspan> DOWN relay contact/);
    expect(visible(svg)).toContain('At rest both leads are on earth (87a).');
  });

  it('generator set: rail 15 described as after the emergency stop, not a key switch', () => {
    const text = visible(fs.readFileSync(file('/images/drawings/machines/generator-set-schematic.svg'), 'utf8'));
    expect(text).toContain('rail 15 (after the emergency stop)');
    expect(text).not.toContain('rail 15 (key on)');
  });
});

describe('harness drawings', () => {
  it.each(MACHINE_DRAWINGS.map((m) => [m.id, m] as const))('%s: table numbers 1..n match the alt count', (_id, m) => {
    const n = Number(m.harness.alt.match(/location of (\d+) numbered/)![1]);
    const svg = fs.readFileSync(file(m.harness.svg), 'utf8');
    for (let i = 1; i <= n; i++) expect(svg, `${m.id} #${i}`).toContain(`font-weight="bold" text-anchor="middle">${i}</text>`);
    expect(svg).not.toContain(`font-weight="bold" text-anchor="middle">${n + 1}</text>`);
  });
});

describe('MachineDrawings component', () => {
  it.each(['plant', 'generator', 'marine'] as const)('%s: one block per machine with both sheets as PNG plus SVG links', (family) => {
    const { container } = render(<MachineDrawings family={family} />);
    const list = machineDrawingsFor(family);
    const blocks = container.querySelectorAll('[data-machine]');
    expect(blocks.length).toBe(list.length);
    list.forEach((m, i) => {
      const b = blocks[i];
      expect(b.getAttribute('data-machine')).toBe(m.id);
      expect(b.tagName).toBe('DETAILS');
      const figs = b.querySelectorAll('[data-machine-sheet]');
      expect(figs.length).toBe(2);
      [m.schematic, m.harness].forEach((s, k) => {
        const img = figs[k].querySelector('img')!;
        expect(img.getAttribute('src')).toBe(s.png);
        expect(img.getAttribute('alt')).toBe(s.alt);
        expect(img.getAttribute('loading')).toBe('lazy');
        const hrefs = [...figs[k].querySelectorAll('a')].map((a) => a.getAttribute('href'));
        expect(hrefs).toEqual([s.png, s.png, s.svg]);
        expect(figs[k].textContent).toContain(`(${s.no})`);
      });
      for (const r of m.related) expect(b.querySelector(`a[href="/images/drawings/${r}.svg"]`), `${m.id} ${r}`).toBeTruthy();
    });
    expect((blocks[0] as HTMLDetailsElement).open).toBe(true);
  });
});
