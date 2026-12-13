/**
 * Offline Kenya extract of the GloFAS global river flood hazard maps v2.1.2 (2026-12-13; server only).
 *
 * Built by scripts/data/build_glofas_kenya.py from the JRC source GeoTIFFs (CC BY 4.0). The JRC
 * server was unreachable twice on 13 Dec 2026, and every flood rating was UNKNOWN while it was down;
 * inside Kenya the same cells are now read from this extract, with no service call.
 *
 * Cells are addressed with pixelOf() from geotiffPoint.ts and the source rasters' own origin and
 * scale (kept in the manifest), so the answer is the very cell the live reader would read. Depth is
 * kept in whole centimetres (max(1, floor(source * 100 + 0.5)): the same digits toFixed(2) shows, never
 * rounded to dry); permanent water and spurious flags are kept exactly. Only cells inside Kenya's
 * outline (plus a 0.005-degree buffer) are kept, which covers every cell the reader can be asked for.
 * Returns null (caller reads the live server) outside Kenya, for return periods not in the extract,
 * or when the extract is missing or damaged; an absent block inside the extract means all dry.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { pixelOf } from './geotiffPoint';
import { insideKenyaExtract } from '@/lib/osm/kenyaCoverage';
import type { GlofasPoint } from './glofasHazard';

interface TileHeader { id: number; originX: number; originY: number; scaleX: number; scaleY: number; width: number; height: number }
interface Manifest { dataset: string; builtOn: string; block: number; layers: string[]; depthUnit?: string; tiles: Record<string, TileHeader> }

export const GLOFAS_KENYA_SET = 'glofas-kenya-v1';
const RP_LAYER: Record<number, string> = { 20: 'rp20', 100: 'rp100', 500: 'rp500' };

let manifest: Manifest | null | undefined;
const blocks = new Map<string, Map<string, { idx: Uint16Array; val: Float32Array | null }> | null>();
export function _resetGlofasKenya() { manifest = undefined; blocks.clear(); }

function dir(d?: string) { return d ?? path.join(process.cwd(), 'data', 'flood', GLOFAS_KENYA_SET); }

function loadManifest(d: string): Manifest | null {
  if (manifest !== undefined) return manifest;
  try {
    const m = JSON.parse(fs.readFileSync(path.join(d, 'manifest.json'), 'utf8')) as Manifest;
    manifest = m && m.block > 0 && Array.isArray(m.layers) && m.tiles && m.depthUnit === 'cm' ? m : null;
  } catch { manifest = null; }
  return manifest;
}

/** Parses one block file; null when it cannot be read. A missing file is an all-dry block (empty map). */
function loadBlock(d: string, m: Manifest, name: string) {
  const key = `${d}|${name}`;
  if (blocks.has(key)) return blocks.get(key)!;
  const file = path.join(d, 'blocks', name);
  const layers = new Map<string, { idx: Uint16Array; val: Float32Array | null }>();
  if (fs.existsSync(file)) {
    try {
      const buf = zlib.gunzipSync(fs.readFileSync(file));
      const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
      let p = 0;
      for (const layer of m.layers) {
        const n = dv.getUint32(p, true); p += 4;
        const idx = new Uint16Array(n);
        for (let k = 0; k < n; k++) { idx[k] = dv.getUint16(p, true); p += 2; }
        let val: Float32Array | null = null;
        if (layer.startsWith('rp')) {
          val = new Float32Array(n);
          for (let k = 0; k < n; k++) { val[k] = dv.getUint16(p, true) / 100; p += 2; }
        }
        layers.set(layer, { idx, val });
      }
      if (p !== buf.byteLength) throw new Error('block length mismatch');
    } catch {
      blocks.set(key, null);
      return null;
    }
  }
  if (blocks.size >= 256) blocks.delete(blocks.keys().next().value as string);
  blocks.set(key, layers);
  return layers;
}

function find(idx: Uint16Array, cell: number): number {
  let lo = 0, hi = idx.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (idx[mid] === cell) return mid;
    if (idx[mid] < cell) lo = mid + 1; else hi = mid - 1;
  }
  return -1;
}

export function glofasKenyaAt(lon: number, lat: number, tile: { name: string; id: number }, rps: readonly number[], d?: string): GlofasPoint | null {
  if (!insideKenyaExtract(lat, lon)) return null;
  if (!rps.every((rp) => RP_LAYER[rp])) return null;
  const base = dir(d);
  const m = loadManifest(base);
  const h = m?.tiles[tile.name];
  if (!m || !h || h.id !== tile.id) return null;
  const px = pixelOf(h, lon, lat);
  if (!px) return null;
  const B = m.block;
  const layers = loadBlock(base, m, `${h.id}_${Math.floor(px.row / B)}_${Math.floor(px.col / B)}.bin.gz`);
  if (!layers) return null;
  const cell = (px.row % B) * B + (px.col % B);
  const value = (layer: string): number | null => {
    const l = layers.get(layer);
    if (!l) return null;
    const i = find(l.idx, cell);
    return i < 0 ? null : l.val ? Math.round(l.val[i] * 100) / 100 : 1;
  };
  const depthM: Record<number, number | null> = {};
  for (const rp of rps) depthM[rp] = value(RP_LAYER[rp]);
  return { status: 'ok', tile: tile.name, depthM, permanentWater: value('perm') === 1, spurious: value('spur') === 1 };
}
