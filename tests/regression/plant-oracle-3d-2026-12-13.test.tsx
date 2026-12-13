/**
 * Plant Oracle 3D drawings (2026-12-13): every machine and system drawn in 3D with
 * every part named, a parts list, and moving parts. Also checks the owner's rule
 * that no outside company, institution or standards body is named in what a
 * visitor sees (makes of machine stay: they identify the machine).
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { ALL_MODELS } from '@/lib/plant-oracle/three/all';
import { MODEL_ENTRIES } from '@/lib/plant-oracle/three/loaders';
import { SYSTEM_LABEL, type Model3D } from '@/lib/plant-oracle/three/types';
import Plant3DPage, { metadata } from '@/app/plant-equipment-oracle/3d-drawings/page';
import PlantEngineeringLibrary from '@/components/plant-oracle/PlantEngineeringLibrary';

/** Words a visitor must not see: standards bodies, institutions, a trademark. */
const THIRD_PARTY = /\bSAE\b|\bISO\s?\d|\bISO\b|AdBlue|\bDIN\b|\bACEA\b|\bAPI \(|\bAEM\b|\bSource:|sources below|serdia|kato-works|lectura|equipmentworld|machinerylubrication|powermotiontech|tirereview/;

function modelText(m: Model3D): string {
  return [m.title, m.intro, ...m.parts.flatMap((p) => [p.name, p.does]), ...(m.flows ?? []).map((f) => f.label)].join('\n');
}

/** Visible text only: strip tags, keep words. */
function visible(html: string): string {
  return html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&');
}

describe('3D model set', () => {
  // r34 (2026-12-13): + wet clutch pack and brushless alternator drawings for the workshop manual strip-downs.
  it('26 models: 16 machines and 10 engine/system drawings', () => {
    expect(ALL_MODELS).toHaveLength(26);
    expect(ALL_MODELS.filter((m) => m.kind === 'machine')).toHaveLength(16);
    expect(ALL_MODELS.filter((m) => m.kind === 'system')).toHaveLength(10);
  });

  it('the browser loaders list the same models, in the same order (titles there are short menu labels)', () => {
    expect(MODEL_ENTRIES.map((e) => [e.id, e.kind])).toEqual(ALL_MODELS.map((m) => [m.id, m.kind]));
    for (const e of MODEL_ENTRIES) expect(e.title.length, e.id).toBeGreaterThan(4);
  });

  it('each loader returns its own model', async () => {
    for (const e of MODEL_ENTRIES) {
      const m = await e.load();
      expect(m.id, e.id).toBe(e.id);
    }
  });

  it('the forklift, tractor and combine harvester asked for are drawn', () => {
    const ids = ALL_MODELS.map((m) => m.id);
    for (const id of ['forklift', 'forklift-electric', 'tractor', 'combine-harvester']) expect(ids).toContain(id);
  });

  it('engine, hydraulic, cooling, electrical, fuel, lubrication, air, powertrain, clutch and alternator drawings exist', () => {
    const ids = ALL_MODELS.filter((m) => m.kind === 'system').map((m) => m.id).sort();
    expect(ids).toHaveLength(10);
    const all = ALL_MODELS.map((m) => m.id).join(' ');
    for (const w of ['engine', 'hydraulic', 'cooling', 'electrical', 'fuel', 'lubrication', 'air', 'powertrain', 'clutch-pack', 'alternator']) expect(all).toContain(w);
  });

  it('ids are unique, and part ids are unique within each model', () => {
    expect(new Set(ALL_MODELS.map((m) => m.id)).size).toBe(ALL_MODELS.length);
    for (const m of ALL_MODELS) expect(new Set(m.parts.map((p) => p.id)).size, m.id).toBe(m.parts.length);
  });

  it('every part has a name, a plain description, a known system and at least one shape', () => {
    for (const m of ALL_MODELS) {
      expect(m.parts.length, m.id).toBeGreaterThanOrEqual(8);
      expect(m.intro.length, m.id).toBeGreaterThan(80);
      for (const p of m.parts) {
        const at = `${m.id}/${p.id}`;
        expect(p.name.trim().length, at).toBeGreaterThan(2);
        expect(p.does.trim().length, at).toBeGreaterThan(20);
        expect(SYSTEM_LABEL[p.sys], at).toBeTruthy();
        expect(p.shapes.length, at).toBeGreaterThan(0);
      }
    }
  });

  it('a part follows only a parent listed before it (so the motion chain can be built in order)', () => {
    for (const m of ALL_MODELS) {
      const seen = new Set<string>();
      for (const p of m.parts) {
        if (p.parent) expect(seen.has(p.parent), `${m.id}/${p.id} -> ${p.parent}`).toBe(true);
        seen.add(p.id);
      }
    }
  });

  it('every drawing animates: at least one moving part, and every flow has two or more points', () => {
    for (const m of ALL_MODELS) {
      expect(m.parts.some((p) => p.anim) || (m.flows ?? []).length > 0, m.id).toBe(true);
      for (const f of m.flows ?? []) {
        expect(f.pts.length, `${m.id}/${f.id}`).toBeGreaterThanOrEqual(2);
        expect(SYSTEM_LABEL[f.sys], `${m.id}/${f.id}`).toBeTruthy();
      }
    }
  });

  it('every number in the geometry is finite', () => {
    const bad: string[] = [];
    const walk = (v: unknown, at: string) => {
      if (typeof v === 'number') { if (!Number.isFinite(v)) bad.push(at); }
      else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${at}[${i}]`));
      else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, `${at}.${k}`);
    };
    for (const m of ALL_MODELS) walk(m, m.id);
    expect(bad).toEqual([]);
  });

  it('no model names a standards body, institution or outside source', () => {
    for (const m of ALL_MODELS) expect(modelText(m), m.id).not.toMatch(THIRD_PARTY);
  });

  it('temperatures are written with the degree sign', () => {
    for (const m of ALL_MODELS) expect(modelText(m), m.id).not.toMatch(/degC|\bdegrees C\b/);
  });
});

describe('3D drawings page', () => {
  const html = renderToStaticMarkup(Plant3DPage());
  const text = visible(html);

  it('has its own canonical and title', () => {
    const alt = metadata.alternates as { canonical?: string } | undefined;
    expect(alt?.canonical).toBe('https://www.emersoneims.com/plant-equipment-oracle/3d-drawings');
    expect(String(metadata.title)).toMatch(/3D/);
  });

  it('server-renders a full parts list for every model, with a link into the 3D view', () => {
    expect(text).toContain('Plant machines and systems in 3D');
    for (const m of ALL_MODELS) {
      expect(html, m.id).toContain(`id="${m.id}"`);
      expect(html, m.id).toContain(`#view-${m.id}`);
      for (const p of m.parts) expect(text, `${m.id}/${p.id}`).toContain(p.name);
    }
    expect((html.match(/<details/g) ?? []).length).toBeGreaterThanOrEqual(24);
  });

  it('says the drawings are our own simplified layouts', () => {
    expect(text).toMatch(/simplified/i);
  });

  it('shows no outside source, standards body or institution', () => {
    expect(text).not.toMatch(THIRD_PARTY);
  });

  it('is in the sitemap', async () => {
    const sitemap = (await import('@/app/sitemap')).default;
    const urls = (await sitemap()).map((e) => e.url);
    expect(urls).toContain('https://www.emersoneims.com/plant-equipment-oracle/3d-drawings');
  }, 120000);
});

describe('no outside sources or standards bodies in the Plant Oracle text', () => {
  it('engineering library shows none', () => {
    const text = visible(renderToStaticMarkup(<PlantEngineeringLibrary />));
    expect(text).not.toMatch(THIRD_PARTY);
  });

  it('the drawings and their SVG labels name none', () => {
    const dir = path.join(process.cwd(), 'public', 'images', 'plant-oracle');
    const svgs = fs.readdirSync(dir).filter((f) => f.endsWith('.svg'));
    expect(svgs.length).toBeGreaterThan(20);
    for (const f of svgs) {
      const t = fs.readFileSync(path.join(dir, f), 'utf8').replace(/<[^>]+>/g, ' ');
      expect(t, f).not.toMatch(THIRD_PARTY);
    }
  });

  it('the main Oracle page links to the 3D drawings', () => {
    const src = fs.readFileSync(path.join(process.cwd(), 'app', 'plant-equipment-oracle', 'page.tsx'), 'utf8');
    expect(src).toContain('id="drawings-3d"');
    expect(src).toContain('/plant-equipment-oracle/3d-drawings');
  });
});
