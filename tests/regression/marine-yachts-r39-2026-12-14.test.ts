/**
 * r39 (2026-12-14, yachts directive): six more labelled marine drawings (MAR-05..MAR-10), the boat
 * AC power procedure (inverter-charger, variable-speed DC generator, PMG), and their links from the
 * procedures and the Marine Oracle page.
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { WORKSHOP_DRAWINGS, drawingById, drawingsFor } from '@/lib/workshop-manual/drawings';
import { ALL_PROCEDURES, proceduresFor } from '@/lib/workshop-manual';
import { MARINE_MODELS } from '@/lib/marine-oracle/three/all';
import { MARINE_ENTRIES } from '@/lib/marine-oracle/three/loaders';
import { ENGINE_FAMILIES } from '@/lib/marine-oracle/knowledge';

const PUB = path.join(process.cwd(), 'public');
const svg = (id: string) => fs.readFileSync(path.join(PUB, 'images', 'drawings', `${id}.svg`), 'utf8');
const visible = (s: string) => [...s.matchAll(/<(?:text|tspan|title)[^>]*>([^<]*)</g)].map((m) => m[1]).join(' ');
const NEW = {
  'sterndrive-section': 'MAR-05',
  'variable-speed-dc-generator': 'MAR-06',
  'pmg-section': 'MAR-07',
  'inverter-charger-internals': 'MAR-08',
  'outboard-gearcase-exploded': 'MAR-09',
  'raw-water-pump-exploded': 'MAR-10',
} as const;
const by = (id: string) => (ALL_PROCEDURES.find((p) => p.id === id)?.drawings ?? []).map((d) => d.src);

describe('r39 marine drawings', () => {
  it.each(Object.entries(NEW))('%s is registered as %s, marine only, with SVG and palette PNG', (id, no) => {
    const d = drawingById(id);
    expect(d.no).toBe(no);
    expect(d.families).toEqual(['marine']);
    const s = svg(id);
    expect(s).toContain(`EmersonEIMS workshop drawing  ${no}`);
    const png = fs.readFileSync(path.join(PUB, 'images', 'drawings', `${id}.png`));
    expect(png.subarray(1, 4).toString()).toBe('PNG');
    expect(png.readUInt32BE(16)).toBe(1500);
    expect(png.readUInt32BE(20)).toBe(900);
    expect(png[25]).toBe(3); // colour type 3 = palette, like the r35 drawings
    expect(png.length).toBeLessThan(150_000);
  });

  it('every balloon number in each new drawing has a parts-list row, and the reverse', () => {
    for (const id of Object.keys(NEW)) {
      const s = svg(id);
      const balloons = [...s.matchAll(/<circle cx="[\d.]+" cy="[\d.]+" r="14"[^>]*\/><text x="[\d.]+" y="[\d.]+">(\d+)<\/text>/g)].map((m) => Number(m[1]));
      const rows = [...s.matchAll(/<tspan font-weight="bold">(\d+)\.<\/tspan>/g)].map((m) => Number(m[1]));
      const n = rows.length;
      expect(balloons.sort((a, b) => a - b), id).toEqual(Array.from({ length: n }, (_, i) => i + 1));
      expect(rows, id).toEqual(Array.from({ length: n }, (_, i) => i + 1));
    }
  });

  it('PMG drawing states the frequency rule with correct worked numbers', () => {
    const t = visible(svg('pmg-section'));
    expect(t).toContain('number of poles × speed (rpm) ÷ 120');
    // 8 poles: 8 x 3000 / 120 = 200 Hz, 8 x 1500 / 120 = 100 Hz
    expect((8 * 3000) / 120).toBe(200);
    expect((8 * 1500) / 120).toBe(100);
    expect(t).toContain('8 poles at 3,000 rpm = 200 Hz');
    expect(t).toMatch(/1,500 rpm\s+= 100 Hz/);
    // 8 magnets, alternating N/S
    const poles = [...svg('pmg-section').matchAll(/text-anchor="middle">([NS])<\/text>/g)].map((m) => m[1]).join('');
    expect(poles).toBe('NSNSNSNS');
  });

  it('raw-water pump end view: counter-clockwise rotation, so inlet (vanes opening) is left and outlet (cam squeeze) right', () => {
    const s = svg('raw-water-pump-exploded');
    // arc from bottom-left to bottom-right through the bottom = counter-clockwise on screen (sweep flag 0)
    expect(s).toContain('<path d="M-60 80 A 100 100 0 0 0 60 80"');
    expect(s).toMatch(/<text x="-170" y="-50"[^>]*>inlet: vanes open/);
    expect(s).toMatch(/<text x="170" y="-50"[^>]*>outlet: cam squeezes/);
  });

  it('no third-party names, marks or standards on any new drawing', () => {
    for (const id of Object.keys(NEW)) {
      const t = visible(svg(id));
      expect(t, id).not.toMatch(/www\.|https?:|\.com\b|©|\(c\)|\b(ISO|SAE|DIN|IEC|ABYC|ASTM|KS)\b/i);
      expect(t, id).not.toMatch(/genverter|victron|mastervolt|fischer|panda|whisper|mercruiser|bravo|alpha one|jabsco|johnson|sherwood|volvo|yanmar|mercury|yamaha|suzuki|honda|tohatsu|cummins|caterpillar/i);
    }
  });

  it('marine gallery now carries 14 drawings; generator and plant galleries unchanged', () => {
    expect(drawingsFor('marine')).toHaveLength(14);
    expect(drawingsFor('generator')).toHaveLength(4);
    expect(drawingsFor('plant')).toHaveLength(13);
    expect(WORKSHOP_DRAWINGS).toHaveLength(25);
  });
});

describe('r39 procedures', () => {
  it('boat AC power procedure is marine only and carries the three new drawings', () => {
    const p = ALL_PROCEDURES.find((x) => x.id === 'marine-ac-power')!;
    expect(p).toBeTruthy();
    expect(p.families).toEqual(['marine']);
    expect(proceduresFor('generator').some((x) => x.id === 'marine-ac-power')).toBe(false);
    expect(proceduresFor('plant').some((x) => x.id === 'marine-ac-power')).toBe(false);
    expect(by('marine-ac-power')).toEqual(expect.arrayContaining([
      '/images/drawings/inverter-charger-internals.svg', '/images/drawings/variable-speed-dc-generator.svg', '/images/drawings/pmg-section.svg',
    ]));
    expect(p.stages.map((s) => s.name)).toEqual(['Diagnose first', 'Inspect and measure', 'Repair', 'Test and commission']);
    const all = p.stages.flatMap((s) => s.steps).join(' ');
    expect(all).toMatch(/Insulation test .* only with the rectifier, controller and inverter disconnected/);
    expect(all).toMatch(/RCD test button .* must trip both times/);
  });

  it('new drawings are attached to the procedures they belong to', () => {
    expect(by('marine-sterndrive-bellows-gimbal')).toContain('/images/drawings/sterndrive-section.svg');
    expect(by('marine-gearcase-shimming')).toContain('/images/drawings/outboard-gearcase-exploded.svg');
    expect(by('marine-outboard-lower-unit')).toContain('/images/drawings/outboard-gearcase-exploded.svg');
    expect(by('marine-raw-water')).toContain('/images/drawings/raw-water-pump-exploded.svg');
  });
});

describe('r39 Marine Oracle page links', () => {
  const page = fs.readFileSync(path.join(process.cwd(), 'app', 'marine-oracle', 'page.tsx'), 'utf8');
  it('engine families and electrical topics link the labelled drawings, and every id resolves', () => {
    const block = page.slice(page.indexOf('const ENGINE_SHEETS'), page.indexOf('function Sheets'));
    const ids = [...block.matchAll(/'([a-z0-9-]+-(?:section|exploded|generator|internals|installation|cutaway|system))'/g)].map((m) => m[1]);
    expect(ids.length).toBeGreaterThanOrEqual(10);
    for (const id of ids) expect(() => drawingById(id)).not.toThrow();
    for (const id of Object.keys(NEW)) expect(ids).toContain(id);
    expect(page).toContain('<Sheets ids={ENGINE_SHEETS[e.id]} />');
    expect(page).toContain('<Sheets ids={TOPIC_SHEETS[t.id]} />');
  });
});

describe('r39 sterndrive 3D model', () => {
  const m = MARINE_MODELS.find((x) => x.id === 'sterndrive')!;
  it('exists, loads, and is linked from the engine family and the sterndrive procedure', async () => {
    expect(m).toBeTruthy();
    expect(m.kind).toBe('system');
    const e = MARINE_ENTRIES.find((x) => x.id === 'sterndrive')!;
    expect((await e.load()).id).toBe('sterndrive');
    expect(ENGINE_FAMILIES.find((f) => f.id === 'sterndrive')?.drawing).toBe('sterndrive');
    expect(ALL_PROCEDURES.find((p) => p.id === 'marine-sterndrive-bellows-gimbal')?.model3d).toBe('sterndrive');
  });
  it('names the parts of the type, with the shift clutch in the upper housing, not the lower gearcase', () => {
    const ids = m.parts.map((p) => p.id);
    for (const id of ['coupler', 'gimbal-bearing', 'gimbal', 'bellows-uj', 'bellows-exh', 'upper', 'vshaft', 'lower', 'trim', 'intake', 'prop']) expect(ids).toContain(id);
    expect(m.parts.find((p) => p.id === 'upper')!.does).toMatch(/clutch here selects forward, neutral or reverse/);
    expect(m.parts.find((p) => p.id === 'lower')!.name).toBe('Lower gears: pinion and propeller-shaft gear');
    // drive train turns together
    const spins = m.parts.filter((p) => p.anim?.k === 'spin').map((p) => p.id);
    expect(spins).toEqual(expect.arrayContaining(['coupler', 'input', 'upper', 'vshaft', 'lower', 'prop']));
  });
});

describe('Marine Oracle text: no trade names for equipment types (r39 preview, 14 Dec)', () => {
  it('the variable-speed DC generator is described generically, never by a maker trade name', () => {
    // The r39 preview check found "genverter" (a maker trade name) on /marine-oracle; it came from
    // knowledge.ts (live since r29). Owner rule: no third-party names; describe the type generically.
    for (const f of ['lib/marine-oracle/knowledge.ts', 'lib/marine-oracle/three/models/marine-generator.ts', 'app/marine-oracle/page.tsx']) {
      expect(fs.readFileSync(path.join(process.cwd(), f), 'utf8'), f).not.toMatch(/genverter|victron|mastervolt|mercruiser|jabsco/i);
    }
  });
});
