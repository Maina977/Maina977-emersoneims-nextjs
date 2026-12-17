/**
 * Engine drawing sheets for the spare-parts category pages, plus the drawing sections added to the /solutions pages
 * and five blog articles (owner 2026-12-16: thin pages must teach, with drawings, formulas and worked examples).
 * Every number printed is recomputed here by hand.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import * as C from '@/lib/reference/equipmentCalcs';
import { stdPressureKPa } from '@/lib/blog/workedExamples';
import EngineCoreSheet from '@/components/reference/EngineCoreSheet';
import EngineLubeSheet from '@/components/reference/EngineLubeSheet';
import EngineCoolingSheet from '@/components/reference/EngineCoolingSheet';
import SheetSection from '@/components/reference/SheetSection';
import ArticleWorked, { BLOG_TOPIC } from '@/components/blog/ArticleWorked';
import { CATEGORY_SHEETS, CATEGORY_VISUALS } from '@/lib/parts/categoryDrawings';
import partsDb from '@/app/data/spare-parts-database-COMPLETE.json';

const html = (c: () => JSX.Element) => renderToStaticMarkup(createElement(c));
const text = (h: string) => h.replace(/<[^>]+>/g, ' ').replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ');

describe('engine calculations, hand-checked', () => {
  it('105 x 127 mm, 4 cylinders: 1,099.7 cm3 each, 4.40 L; 6.35 m/s at 1500 rpm; CR 19.0 with 61.1 cm3; bmep 14.5 bar at 80 kW', () => {
    expect(C.displacementL(105, 127, 1)).toBeCloseTo(0.7853982 * 1.05 * 1.05 * 1.27, 5); // 1.09969 L
    expect(C.displacementL(105, 127, 4)).toBeCloseTo(4.3988, 3);
    expect(C.meanPistonSpeed(127, 1500)).toBeCloseTo(6.35, 6);
    expect(C.compressionRatio(1.09969, 0.0611)).toBeCloseTo(1.16079 / 0.0611, 3); // 19.0
    expect(C.bmepBar(80, 4.3988, 1500)).toBeCloseTo(96000 / 6598.2, 2); // 14.55 bar
  });
  it('belt: 400 mm span deflects 6.25 mm (1/64)', () => {
    expect(C.beltDeflectionMm(400)).toBe(6.25);
  });
  it('turbo: 150 kPa boost is 251.3 kPa abs, ratio 2.48 at sea level and 3.08 at Nairobi (81.5 kPa), 24 % more', () => {
    const pn = stdPressureKPa(1795);
    expect(pn).toBeCloseTo(81.54, 1);
    expect(C.pressureRatio(150, 101.325)).toBeCloseTo(251.325 / 101.325, 6);
    expect(251.325 / pn).toBeCloseTo(3.08, 2);
    expect((251.325 / pn) / (251.325 / 101.325) - 1).toBeCloseTo(0.2427, 3);
  });
  it('boiling point of water: 100 at 101.3 kPa; steam-table checks at 175 and 200 kPa; Nairobi 94.0 open, 117.3 with a 100 kPa cap', () => {
    expect(C.waterBoilC(101.325)).toBeCloseTo(100, 1);
    expect(Math.abs(C.waterBoilC(200) - 120.21)).toBeLessThan(0.2); // steam tables 120.21 degC
    expect(Math.abs(C.waterBoilC(175) - 116.04)).toBeLessThan(0.2); // steam tables 116.04 degC
    const pn = stdPressureKPa(1795);
    expect(C.waterBoilC(pn)).toBeCloseTo(94.0, 1);
    expect(C.waterBoilC(pn + 100)).toBeCloseTo(117.3, 1);
    expect(C.waterBoilC(201.325)).toBeCloseTo(120.5, 1);
  });
  it('SAE J300: 15W 7,000 mPa.s at -20 degC (pump -25 degC); SAE 40 is 12.5 to under 16.3 mm2/s; 3.5 bar = 50.8 psi', () => {
    const w = C.SAE_J300_WINTER.find((g) => g.grade === '15W')!;
    expect([w.cranking, w.crankC, w.pumpC]).toEqual([7000, -20, -25]);
    for (const g of C.SAE_J300_WINTER) expect(g.pumpC).toBe(g.crankC - 5);
    expect(C.SAE_J300_HOT.find((g) => g.grade === '40')).toMatchObject({ min: 12.5, max: 16.3 });
    expect(3.5 * C.PSI_PER_BAR).toBeCloseTo(50.76, 2);
  });
});

describe('engine sheets print the hand-checked numbers', () => {
  it('cylinder sheet', () => {
    const t = text(html(EngineCoreSheet));
    for (const s of ['1,100 cm³ per cylinder', '4.40 L', '6.35 m/s', '19.0 : 1', '14.5 bar', 'workshop manual']) expect(t).toContain(s);
  });
  it('lubrication sheet', () => {
    const t = text(html(EngineLubeSheet));
    for (const s of ['7,000 mPa·s at -20 °C', '12.5 to under 16.3', '3.7 mPa·s', '50.8 psi', 'Relief']) expect(t).toContain(s);
  });
  it('cooling sheet', () => {
    const t = text(html(EngineCoolingSheet));
    for (const s of ['6.3 mm', '251.3 kPa', '2.48', '3.08', '24 %', '117.3 °C', '94.0 °C', '81.5 kPa']) expect(t).toContain(s);
  });
  it('every svg has a title and a figcaption; no outside images or names', () => {
    for (const c of [EngineCoreSheet, EngineLubeSheet, EngineCoolingSheet]) {
      const h = html(c);
      const svgs = h.match(/<svg/g)?.length ?? 0;
      expect(svgs).toBe(2);
      expect(h.match(/<title/g)?.length).toBe(svgs);
      expect(h.match(/<figcaption/g)?.length).toBe(svgs);
      expect(h).not.toMatch(/<img|<image|www\.|\.com/i);
    }
  });
});

describe('spare-parts category pages get their own drawing', () => {
  const root = partsDb as unknown as Record<string, unknown>;
  const cats = (Array.isArray(root) ? root : Object.values(root).find((v) => Array.isArray(v))) as Array<{ subcategories?: { id: string }[] }>;
  const ids = (cats[0].subcategories ?? []).map((s) => s.id);
  it('every mapped id is a real category, mapped once', () => {
    for (const k of [...Object.keys(CATEGORY_SHEETS), ...Object.keys(CATEGORY_VISUALS)]) expect(ids, k).toContain(k);
    for (const k of Object.keys(CATEGORY_SHEETS)) expect(CATEGORY_VISUALS[k], k).toBeUndefined();
  });
  it('engine-part categories show the cylinder sheet, oil categories the lubrication sheet, cooling and turbo the cooling sheet', () => {
    for (const k of ['pistons-rings', 'cylinder-liners', 'valves-train', 'crankshafts-rods', 'engine-block', 'timing-gears']) expect(CATEGORY_SHEETS[k].sheets).toEqual(['engine']);
    for (const k of ['oil-pumps', 'lubricants', 'filters']) expect(CATEGORY_SHEETS[k].sheets).toEqual(['lube']);
    for (const k of ['cooling-system', 'belts-pulleys', 'hoses-clamps', 'turbochargers']) expect(CATEGORY_SHEETS[k].sheets).toEqual(['cooling']);
    expect(CATEGORY_SHEETS['fuel-tanks'].sheets).toEqual(['daytank']);
    expect(CATEGORY_SHEETS['exhaust-system'].sheets).toEqual(['canopy']);
  });
  it('a section renders each sheet once with unique ids', () => {
    const h = renderToStaticMarkup(createElement(SheetSection, { id: 'parts-drawings', title: 'T', intro: 'I', sheets: ['engine', 'lube'] }));
    for (const id of ['parts-drawings', 'engine-core', 'engine-lube', 'eq-eng', 'eq-lube']) expect(h.match(new RegExp(`id="${id}"`, 'g'))?.length, id).toBe(1);
  });
  it('the category page renders the maps', () => {
    const src = readFileSync('app/generators/spare-parts/[category]/page.tsx', 'utf8');
    expect(src).toContain('CATEGORY_SHEETS[cat.id]');
    expect(src).toContain('CATEGORY_VISUALS[cat.id]');
  });
});

describe('/solutions pages and blog articles', () => {
  it('each /solutions layout carries its drawing section', () => {
    for (const [p, id, sheets] of [['diesel-automation', 'automation-drawings', "['ats', 'daytank', 'fueltransfer']"], ['solar-sizing', 'sizing-drawings', "['pvplant', 'combiner', 'battery']"], ['power-interruptions', 'backup-drawings', "['ats', 'battery', 'spd']"]]) {
      const src = readFileSync(`app/solutions/${p}/layout.tsx`, 'utf8');
      expect(src).toContain(`id="${id}"`);
      expect(src).toContain(`sheets={${sheets}}`);
    }
  });
  it('high-voltage, incinerators, design studio, Solar & UPS hub and heavy generators carry their drawings', () => {
    const has = (f: string, ...xs: string[]) => { const src = readFileSync(f, 'utf8'); for (const x of xs) expect(src, f).toContain(x); };
    has('app/solutions/high-voltage/layout.tsx', 'id="hv-drawings"', "sheets={['transformer', 'bil', 'spd']}");
    has('app/solutions/incinerators/layout.tsx', '<PageVisuals topic="incinerators" />');
    has('app/solar-design-studio/layout.tsx', '<PageVisuals topic="solar" />');
    has('app/hub/solar-ups/page.tsx', '<PageVisuals topic="ups" panel />');
    has('app/east-africa/heavy-generators/page.tsx', 'id="overhaul-drawings"', "sheets={['engine', 'cooling']}");
    expect(readFileSync('app/east-africa/groupes-electrogenes/page.tsx', 'utf8')).not.toContain('SheetSection');
  });
  it('the overhaul sheets for East Africa state no supply voltage', () => {
    const h = text(renderToStaticMarkup(createElement(SheetSection, { id: 'o', title: 'T', intro: 'I', sheets: ['engine', 'cooling'] })));
    expect(h).not.toMatch(/\b\d+ ?(V|kV)\b/);
  });
  it('six more articles get the matching drawings', () => {
    for (const [s, t] of [['generator-buying-guide-kenya', 'generators'], ['solar-energy-solutions-kenya', 'solar'], ['generator-maintenance-tips-kenya', 'maintenance'], ['generator-cost-saving-strategies', 'maintenance'], ['generator-safety-tips-kenya', 'safety'], ['generator-fire-safety-prevention', 'generators']]) {
      expect(BLOG_TOPIC[s], s).toBe(t);
      expect(renderToStaticMarkup(createElement(ArticleWorked, { slug: s })), s).toContain(`id="visuals-${t}"`);
    }
  });
});

describe('cable sizing sheet (/repair-centre/cable-sizing)', () => {
  it('prints the page worked examples: 144.3 A <= 160 A <= 180.1 A (95 mm2, 207 A x 0.87); drops 2.13 % and 0.75 %', async () => {
    const { default: CableSheet } = await import('@/components/reference/CableSheet');
    const { CABLE_WORKED } = await import('@/lib/engineering/cableExamples');
    expect(CABLE_WORKED.gen.pick.mm2).toBe(95);
    expect(CABLE_WORKED.gen.pick.iz).toBeCloseTo(207 * 0.87, 6);
    expect(CABLE_WORKED.gen.ib).toBeCloseTo(100000 / (Math.sqrt(3) * 400), 6);
    expect(CABLE_WORKED.inv.vd.pct).toBeCloseTo(100 * 2 * (0.0225 * 20 / 4) * (5000 / 230) / 230, 6);
    const h = html(CableSheet);
    const t = text(h);
    for (const s of ['144.3 A', '160.0 A', '180.1 A', '207.0 A', '2.13 %', '0.75 %', '87 %', 'Method A1', 'Method E']) expect(t, s).toContain(s);
    expect(h.match(/<svg/g)?.length).toBe(2);
    expect(h.match(/<figcaption/g)?.length).toBe(2);
    expect(readFileSync('app/repair-centre/cable-sizing/page.tsx', 'utf8')).toContain('<CableSheet />');
  });
});
