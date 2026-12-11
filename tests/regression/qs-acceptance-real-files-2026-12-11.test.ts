// @vitest-environment node
/**
 * Stage 8 acceptance with REAL files (2026-12-11). Sources and licences: tests/fixtures/ifc/README.txt and
 * tests/fixtures/dxf/README.txt. Expected values were read by hand from the raw file text (IFCQUANTITY… lines),
 * not from the reader under test.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { groupIfc, readIfc } from '@/lib/qs/ifc';
import { decodeDxf, parseDxf } from '@/lib/qs/dxf';

const fx = (...p: string[]) => readFileSync(join(process.cwd(), 'tests', 'fixtures', ...p), 'utf8');

describe('D: a real IFC model (buildingSMART sample, IFC4, SketchUp IFC manager export)', () => {
  const m = readIfc(fx('ifc', 'buildingSMART-Building-Architecture-IFC4.ifc'));
  const rows = groupIfc(m.elements);
  it('reads schema, units and the element classes', () => {
    expect(m.schema).toBe('IFC4');
    expect(m.units.length).toBe('millimetre');
    expect(m.elements.filter((e) => e.ifcClass === 'IfcWall')).toHaveLength(4); // four IFCWALL( lines in the file
  });
  it('sand-lime walls: lengths 1800 + 4200 + 6000 mm = 12.0 m, volumes 1.26926 + 1.78562 + 4.23088 = 7.28577 m³, each 200 mm wide', () => {
    const w = rows.find((r) => r.ifcClass === 'IfcWall' && r.material === 'stone_sand-lime')!;
    const t = (n: string) => w.totals.find((x) => x.name === n)!;
    expect(t('Length').mode).toBe('sum'); expect(t('Length').value).toBeCloseTo(12, 9);
    expect(t('NetVolume').value).toBeCloseTo(1.2692649352635803 + 1.7856181822821589 + 4.230883117545889, 9);
    expect(t('Width')).toMatchObject({ mode: 'each', min: 0.2, max: 0.2 }); // never "0.6 m"
  });
  it('ground slab: NetArea 25.75 m² × Depth 0.25 m = NetVolume 6.4375 m³ (the file agrees with itself)', () => {
    const s = rows.find((r) => r.ifcClass === 'IfcSlab' && r.material === 'concrete_reinforced_in-situ')!;
    const t = (n: string) => s.totals.find((x) => x.name === n)!;
    expect(t('NetArea').value).toBeCloseTo(25.75, 6);
    expect(t('NetVolume').value).toBeCloseTo(25.75 * 0.25, 6);
    expect(t('Depth')).toMatchObject({ mode: 'each', min: 0.25, max: 0.25 });
  });
  it('roof slabs: 22.40114 + 31.21169 = 53.61284 m², each 300 mm deep', () => {
    const s = rows.find((r) => r.ifcClass === 'IfcSlab' && r.material === 'composite_element_roof')!;
    expect(s.totals.find((x) => x.name === 'NetArea')!.value).toBeCloseTo(22.40114282797721 + 31.21169332156894, 9);
    expect(s.totals.find((x) => x.name === 'Depth')).toMatchObject({ mode: 'each', min: 0.3, max: 0.3 });
  });
  it('elements exported without quantities are flagged, not guessed', () => {
    expect(m.withoutQuantities).toBe(5);
    expect(m.warnings.join(' ')).toMatch(/carry no exported quantities/);
  });
});

describe('C: a real DXF (Leica DISTO S910 laser-measurer export, AutoCAD R12)', () => {
  const d = parseDxf(decodeDxf(new Uint8Array(readFileSync(join(process.cwd(), 'tests', 'fixtures', 'dxf', 'ezdxf-Leica_Disto_S910.dxf')))));
  it('reads all 10 lines and 11 point labels; the plan length matches a hand sum of the 10 lines (2.2001)', () => {
    expect(d.segments).toHaveLength(10);
    expect(d.texts).toHaveLength(11);
    // Plan lengths from the raw 10/20/11/21 values: 0.0289 + 0.0242 + 0.0852 + 0.5756 + 0.5933 + 0.0838 + 0.0156 + 0.3934 + 0.0062 + 0.3939.
    const plan = d.segments.reduce((s, x) => s + Math.hypot(x.b.x - x.a.x, x.b.y - x.a.y), 0);
    expect(plan).toBeCloseTo(2.2001, 3);
  });
  it('R12 declares no units: calibration is asked for, never assumed', () => {
    expect(d.units.metresPerUnit).toBeNull();
    expect(d.warnings.join(' ')).toMatch(/does not declare its drawing units/);
  });
  it('3D geometry is reported: Z runs from -1.078 to 0.286, and lengths are in plan only (real-file finding 2026-12-11)', () => {
    expect(d.warnings.join(' ')).toMatch(/3D geometry: heights \(Z\) run from -1\.078 to 0\.286/);
  });
});

describe('O: privacy — drawings stay in the browser', () => {
  const files = [
    ...readdirSync(join(process.cwd(), 'lib', 'qs')).filter((f) => /\.tsx?$/.test(f)).map((f) => join('lib', 'qs', f)),
    ...readdirSync(join(process.cwd(), 'components', 'qs')).filter((f) => /\.tsx?$/.test(f)).map((f) => join('components', 'qs', f)),
  ];
  it('no take-off module calls the network (fetch, XHR, beacon, sockets)', () => {
    const hits = files.filter((f) => /\bfetch\(|XMLHttpRequest|sendBeacon|new WebSocket|new EventSource/.test(readFileSync(join(process.cwd(), f), 'utf8')));
    expect(hits).toEqual([]);
  });
  it('OCR loads only same-origin files under /ocr (no third-party host)', () => {
    const src = readFileSync(join(process.cwd(), 'lib', 'qs', 'ocr.ts'), 'utf8');
    expect(src.match(/https?:\/\/[^\s'"`)]+/g) ?? []).toEqual([]);
    expect(src).toMatch(/workerPath: '\/ocr\/worker\.min\.js'/);
    expect(src).toMatch(/langPath: '\/ocr\/lang'/);
  });
});
