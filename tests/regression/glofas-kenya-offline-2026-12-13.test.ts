/**
 * Offline Kenya extract of the GloFAS flood hazard maps (2026-12-13): the JRC server was down twice
 * that day and every flood rating was UNKNOWN meanwhile. The fixture is a hand-made grid with the
 * real N0_E30 tile geometry, so the cell arithmetic is the live reader's (pixelOf).
 */
import { describe, it, expect, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { glofasKenyaAt, _resetGlofasKenya } from '@/lib/data-sources/glofasKenya';
import { pixelOf } from '@/lib/data-sources/geotiffPoint';
import type { GlofasPoint } from '@/lib/data-sources/glofasHazard';

const H = { id: 151, originX: 29.982085, originY: 0.0079, scaleX: 1 / 1200, scaleY: 1 / 1200, width: 12000, height: 12000 };
const B = 240;
const NAIROBI = { lat: -1.2921, lon: 36.8219 };

function blockFile(cells: { rp20?: [number, number][]; rp100?: [number, number][]; rp500?: [number, number][]; perm?: number[]; spur?: number[] }) {
  const parts: Buffer[] = [];
  for (const layer of ['rp20', 'rp100', 'rp500', 'perm', 'spur'] as const) {
    const depth = layer.startsWith('rp');
    const list = depth ? ((cells[layer as 'rp20'] ?? []) as [number, number][]).slice().sort((a, b) => a[0] - b[0]) : ((cells[layer as 'perm'] ?? []) as number[]).slice().sort((a, b) => a - b).map((i) => [i, 1] as [number, number]);
    const n = Buffer.alloc(4); n.writeUInt32LE(list.length); parts.push(n);
    const idx = Buffer.alloc(2 * list.length); list.forEach(([i], k) => idx.writeUInt16LE(i, 2 * k)); parts.push(idx);
    if (depth) { const v = Buffer.alloc(2 * list.length); list.forEach(([, cm], k) => v.writeUInt16LE(cm, 2 * k)); parts.push(v); } // depth in whole cm
  }
  return zlib.gzipSync(Buffer.concat(parts));
}

function fixture(blocks: Record<string, Buffer>, extra: Record<string, unknown> = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gk-'));
  fs.mkdirSync(path.join(dir, 'blocks'));
  fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify({ dataset: 'test', builtOn: '2026-12-13', block: B, layers: ['rp20', 'rp100', 'rp500', 'perm', 'spur'], depthUnit: 'cm', tiles: { N0_E30: H }, ...extra }));
  for (const [name, buf] of Object.entries(blocks)) fs.writeFileSync(path.join(dir, 'blocks', name), buf);
  return dir;
}

const px = pixelOf(H, NAIROBI.lon, NAIROBI.lat)!;
const blockName = `151_${Math.floor(px.row / B)}_${Math.floor(px.col / B)}.bin.gz`;
const cell = (px.row % B) * B + (px.col % B);
const tile = { name: 'N0_E30', id: 151 };

describe('offline GloFAS Kenya extract', () => {
  afterEach(() => _resetGlofasKenya());
  it('reads the same cell the live reader would: Nairobi is row 1,560, col 8,207 of N0_E30', () => {
    // (0.0079 - (-1.2921)) x 1200 = 1,560.0; (36.8219 - 29.982085) x 1200 = 8,207.8 -> floor
    expect(px).toEqual({ row: 1560, col: 8207 });
  });
  it('wet only in the 1-in-500 → depths 20/100 null, 500 = stored centimetres in metres', () => {
    const dir = fixture({ [blockName]: blockFile({ rp500: [[cell, 75]] }) });
    const r = glofasKenyaAt(NAIROBI.lon, NAIROBI.lat, tile, [20, 100, 500], dir);
    expect(r).toEqual({ status: 'ok', tile: 'N0_E30', depthM: { 20: null, 100: null, 500: 0.75 }, permanentWater: false, spurious: false });
  });
  it('1 cm (the smallest stored wet depth) reads back as exactly 0.01 m; 65,535 cm as 655.35 m', () => {
    const dir = fixture({ [blockName]: blockFile({ rp20: [[cell, 1]], rp100: [[cell, 113]], rp500: [[cell, 65535]] }) });
    const r = glofasKenyaAt(NAIROBI.lon, NAIROBI.lat, tile, [20, 100, 500], dir) as Extract<GlofasPoint, { status: 'ok' }>;
    expect(r.depthM).toEqual({ 20: 0.01, 100: 1.13, 500: 655.35 });
    expect(r.depthM[100]!.toFixed(2)).toBe('1.13');
  });
  it('a manifest without depthUnit "cm" (older float format) is refused → live server', () => {
    const dir = fixture({ [blockName]: blockFile({ rp500: [[cell, 75]] }) }, { depthUnit: undefined });
    expect(glofasKenyaAt(NAIROBI.lon, NAIROBI.lat, tile, [20, 100, 500], dir)).toBeNull();
  });
  it('a neighbouring wet cell does not leak into this one; flags are read the same way', () => {
    const dir = fixture({ [blockName]: blockFile({ rp20: [[cell + 1, 250]], perm: [cell], spur: [cell - 1] }) });
    const r = glofasKenyaAt(NAIROBI.lon, NAIROBI.lat, tile, [20, 100, 500], dir);
    expect(r).toMatchObject({ depthM: { 20: null, 100: null, 500: null }, permanentWater: true, spurious: false });
  });
  it('no block file = all dry (the extract writes only blocks with something in them)', () => {
    expect(glofasKenyaAt(NAIROBI.lon, NAIROBI.lat, tile, [20, 100, 500], fixture({}))).toMatchObject({ status: 'ok', depthM: { 20: null, 100: null, 500: null } });
  });
  it('null (caller reads the live server) outside Kenya, for other return periods, or with a damaged block or no extract', () => {
    const dir = fixture({ [blockName]: Buffer.from('not gzip') });
    expect(glofasKenyaAt(NAIROBI.lon, NAIROBI.lat, tile, [20, 100, 500], dir)).toBeNull();
    _resetGlofasKenya();
    expect(glofasKenyaAt(36.683, -3.3869, tile, [20, 100, 500], fixture({}))).toBeNull(); // Arusha
    _resetGlofasKenya();
    expect(glofasKenyaAt(NAIROBI.lon, NAIROBI.lat, tile, [10, 100], fixture({}))).toBeNull();
    _resetGlofasKenya();
    expect(glofasKenyaAt(NAIROBI.lon, NAIROBI.lat, tile, [20], path.join(os.tmpdir(), 'no-such-gk'))).toBeNull();
  });
});
