/**
 * Read one pixel of a remote GeoTIFF with HTTP range requests (Building Suite Pro stage 6, 2026-12-11).
 *
 * Used for the JRC GloFAS flood hazard tiles (classic TIFF, 256 x 256 tiles, Deflate, float32) and the
 * JRC Global Surface Water granules (BigTIFF, one row per strip, LZW, uint8). Only the header, the
 * directory, one offset/byte-count entry and one tile or strip are fetched: a few kilobytes per point.
 *
 * Supported: little- and big-endian, classic and BigTIFF, tiled and stripped, one sample per pixel,
 * compression none (1), LZW (5) and Deflate (8, 32946), predictor 1 and 2 (horizontal differencing, integer
 * samples only, TIFF 6.0 section 14), sample formats uint, int and float
 * of 8/16/32/64 bits, GDAL_NODATA, GeoTIFF ModelPixelScale + ModelTiepoint (north-up only), PixelIsArea
 * and PixelIsPoint. Anything else is refused with GeoTiffError, never guessed.
 */
import { inflateSync } from 'node:zlib';
import { lzw } from '@/lib/qs/tiff';

export class GeoTiffError extends Error {}

export interface GeoTiffHeader {
  url: string;
  little: boolean;
  big: boolean;
  width: number;
  height: number;
  bits: number;
  sampleFormat: number;
  predictor: number;
  compression: number;
  tiled: boolean;
  blockW: number;
  blockH: number;
  offsetsAt: number; offsetsType: number;
  countsAt: number; countsType: number;
  /** Values of the offset/count arrays when they sit inside the directory entry itself. */
  inlineOffsets?: number[];
  inlineCounts?: number[];
  originX: number; originY: number; scaleX: number; scaleY: number;
  nodata: number | null;
}

export type Fetcher = (url: string, init: { headers: Record<string, string>; signal?: AbortSignal }) => Promise<Response>;

export interface ReadOptions { timeoutMs?: number; fetchImpl?: Fetcher }

const HEAD_BYTES = 65536;
const headerCache = new Map<string, GeoTiffHeader>();
export function _clearGeoTiffCacheForTests() { headerCache.clear(); }

async function range(url: string, start: number, endIncl: number, o: ReadOptions): Promise<Uint8Array> {
  const f = o.fetchImpl ?? (fetch as unknown as Fetcher);
  const r = await f(url, { headers: { Range: `bytes=${start}-${endIncl}`, 'User-Agent': 'EmersonEIMS-website/1.0 (+https://www.emersoneims.com)' }, signal: AbortSignal.timeout(o.timeoutMs ?? 12000) });
  if (r.status === 404) throw new GeoTiffError('NOT_FOUND');
  if (r.status !== 206) throw new GeoTiffError(`range request not honoured (HTTP ${r.status})`);
  const b = new Uint8Array(await r.arrayBuffer());
  if (b.length === 0) throw new GeoTiffError('empty range response');
  return b;
}

const TYPE_SIZE: Record<number, number> = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 6: 1, 7: 1, 8: 2, 9: 4, 10: 8, 11: 4, 12: 8, 16: 8, 17: 8, 18: 8 };

class Reader {
  constructor(public buf: Uint8Array, public base: number, public little: boolean) {}
  private dv = () => new DataView(this.buf.buffer, this.buf.byteOffset, this.buf.byteLength);
  has(abs: number, n: number) { return abs >= this.base && abs + n <= this.base + this.buf.length; }
  u16(abs: number) { return this.dv().getUint16(abs - this.base, this.little); }
  u32(abs: number) { return this.dv().getUint32(abs - this.base, this.little); }
  u64(abs: number) { const v = this.dv().getBigUint64(abs - this.base, this.little); if (v > BigInt(Number.MAX_SAFE_INTEGER)) throw new GeoTiffError('offset too large'); return Number(v); }
  f64(abs: number) { return this.dv().getFloat64(abs - this.base, this.little); }
  int(abs: number, type: number) { return type === 3 ? this.u16(abs) : type === 4 ? this.u32(abs) : type === 16 ? this.u64(abs) : (() => { throw new GeoTiffError(`unsupported integer type ${type}`); })(); }
}

interface Entry { tag: number; type: number; count: number; valueAt: number; inline: boolean }

/** Parse the first directory of a remote GeoTIFF (cached per URL). */
export async function readHeader(url: string, o: ReadOptions = {}): Promise<GeoTiffHeader> {
  const hit = headerCache.get(url);
  if (hit) return hit;
  const head = await range(url, 0, HEAD_BYTES - 1, o);
  const little = head[0] === 0x49 && head[1] === 0x49;
  if (!little && !(head[0] === 0x4d && head[1] === 0x4d)) throw new GeoTiffError('not a TIFF');
  let r = new Reader(head, 0, little);
  const magic = r.u16(2);
  if (magic !== 42 && magic !== 43) throw new GeoTiffError('not a TIFF');
  const big = magic === 43;
  const ifd = big ? r.u64(8) : r.u32(4);
  const entSize = big ? 20 : 12, countSize = big ? 8 : 2, inlineSize = big ? 8 : 4;
  if (!r.has(ifd, countSize)) r = new Reader(await range(url, ifd, ifd + countSize + entSize * 64 - 1, o), ifd, little);
  const n = big ? r.u64(ifd) : r.u16(ifd);
  if (n < 1 || n > 512) throw new GeoTiffError('bad directory');
  if (!r.has(ifd + countSize, n * entSize)) r = new Reader(await range(url, ifd, ifd + countSize + entSize * n - 1, o), ifd, little);
  const entries = new Map<number, Entry>();
  for (let i = 0; i < n; i++) {
    const p = ifd + countSize + i * entSize;
    const tag = r.u16(p), type = r.u16(p + 2);
    const count = big ? r.u64(p + 4) : r.u32(p + 4);
    const size = (TYPE_SIZE[type] ?? 1) * count;
    const vp = p + (big ? 12 : 8);
    entries.set(tag, size <= inlineSize ? { tag, type, count, valueAt: vp, inline: true } : { tag, type, count, valueAt: big ? r.u64(vp) : r.u32(vp), inline: false });
  }
  const dirReader = r;
  // Small out-of-line values (scale, tiepoint, nodata, geokeys) are fetched together when not in the head.
  const fetchBytes = async (e: Entry): Promise<Reader> => {
    const len = (TYPE_SIZE[e.type] ?? 1) * e.count;
    if (e.inline) return dirReader;
    if (new Reader(head, 0, little).has(e.valueAt, len)) return new Reader(head, 0, little);
    return new Reader(await range(url, e.valueAt, e.valueAt + len - 1, o), e.valueAt, little);
  };
  const scalar = (tag: number, dflt?: number) => {
    const e = entries.get(tag);
    if (!e) { if (dflt === undefined) throw new GeoTiffError(`missing tag ${tag}`); return dflt; }
    if (!e.inline) throw new GeoTiffError(`tag ${tag} is not a scalar`);
    return dirReader.int(e.valueAt, e.type);
  };
  const spp = scalar(277, 1);
  if (spp !== 1) throw new GeoTiffError('only single-band rasters are read');
  const predictor = scalar(317, 1);
  if (predictor !== 1 && predictor !== 2) throw new GeoTiffError(`predictor ${predictor} is not supported`);
  if (predictor === 2 && scalar(339, 1) === 3) throw new GeoTiffError('predictor 2 on floating-point samples is not supported');
  const tiled = entries.has(322);
  const width = scalar(256), height = scalar(257);
  const offE = entries.get(tiled ? 324 : 273), cntE = entries.get(tiled ? 325 : 279);
  if (!offE || !cntE) throw new GeoTiffError('no block offsets');
  const scaleE = entries.get(33550), tieE = entries.get(33922);
  if (!scaleE || !tieE) throw new GeoTiffError('not georeferenced (no pixel scale / tiepoint)');
  if (entries.has(34264)) throw new GeoTiffError('transformation matrix rasters are not supported');
  const sr = await fetchBytes(scaleE), tr = await fetchBytes(tieE);
  const scaleX = sr.f64(scaleE.valueAt), scaleY = sr.f64(scaleE.valueAt + 8);
  const tie = [0, 1, 2, 3, 4].map((k) => tr.f64(tieE.valueAt + 8 * k));
  let originX = tie[3] - tie[0] * scaleX, originY = tie[4] + tie[1] * scaleY;
  // GTRasterTypeGeoKey (1025): 2 = PixelIsPoint, the tiepoint is a pixel centre.
  const gk = entries.get(34735);
  if (gk) {
    const g = await fetchBytes(gk);
    const keys = g.u16(gk.valueAt + 6);
    for (let k = 0; k < keys; k++) {
      const p = gk.valueAt + 8 + k * 8;
      if (g.u16(p) === 1025 && g.u16(p + 2) === 0 && g.u16(p + 6) === 2) { originX -= scaleX / 2; originY += scaleY / 2; }
    }
  }
  let nodata: number | null = null;
  const nd = entries.get(42113);
  if (nd) {
    const g = await fetchBytes(nd);
    let s = '';
    for (let k = 0; k < nd.count; k++) { const c = g.buf[nd.valueAt - g.base + k]; if (c) s += String.fromCharCode(c); }
    const v = Number(s.trim());
    nodata = Number.isFinite(v) ? v : null;
  }
  const readInline = (e: Entry) => e.inline ? Array.from({ length: e.count }, (_, k) => dirReader.int(e.valueAt + k * (TYPE_SIZE[e.type] ?? 4), e.type)) : undefined;
  const h: GeoTiffHeader = {
    url, little, big, width, height,
    bits: scalar(258, 1), sampleFormat: scalar(339, 1), predictor, compression: scalar(259, 1), tiled,
    blockW: tiled ? scalar(322) : width, blockH: tiled ? scalar(323) : scalar(278, height),
    offsetsAt: offE.valueAt, offsetsType: offE.type, countsAt: cntE.valueAt, countsType: cntE.type,
    inlineOffsets: readInline(offE), inlineCounts: readInline(cntE),
    originX, originY, scaleX, scaleY, nodata,
  };
  if (![1, 5, 8, 32946].includes(h.compression)) throw new GeoTiffError(`compression ${h.compression} is not supported`);
  if (headerCache.size > 64) headerCache.clear();
  headerCache.set(url, h);
  return h;
}

/** Pixel (column, row) containing a longitude/latitude, or null when outside the raster. */
export function pixelOf(h: Pick<GeoTiffHeader, 'originX' | 'originY' | 'scaleX' | 'scaleY' | 'width' | 'height'>, lon: number, lat: number): { col: number; row: number } | null {
  const col = Math.floor((lon - h.originX) / h.scaleX), row = Math.floor((h.originY - lat) / h.scaleY);
  if (col < 0 || row < 0 || col >= h.width || row >= h.height) return null;
  return { col, row };
}

function sample(raw: Uint8Array, index: number, bits: number, fmt: number, little: boolean): number {
  const dv = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
  const at = index * (bits / 8);
  if (fmt === 3 && bits === 32) return dv.getFloat32(at, little);
  if (fmt === 3 && bits === 64) return dv.getFloat64(at, little);
  if (fmt === 2) return bits === 8 ? dv.getInt8(at) : bits === 16 ? dv.getInt16(at, little) : bits === 32 ? dv.getInt32(at, little) : NaN;
  if (fmt === 1) return bits === 8 ? dv.getUint8(at) : bits === 16 ? dv.getUint16(at, little) : bits === 32 ? dv.getUint32(at, little) : NaN;
  throw new GeoTiffError(`sample format ${fmt}/${bits} bits is not supported`);
}

/** TIFF predictor 2: each sample after the first in a row is stored as the difference from its left neighbour (modulo 2^bits). */
export function undoHorizontalDifferencing(raw: Uint8Array, width: number, rows: number, bits: number, little: boolean) {
  const dv = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
  const bytes = bits / 8;
  for (let r = 0; r < rows; r++) {
    const row = r * width * bytes;
    for (let c = 1; c < width; c++) {
      const at = row + c * bytes, prev = at - bytes;
      if (bits === 8) raw[at] = (raw[at] + raw[prev]) & 0xff;
      else if (bits === 16) dv.setUint16(at, (dv.getUint16(at, little) + dv.getUint16(prev, little)) & 0xffff, little);
      else if (bits === 32) dv.setUint32(at, (dv.getUint32(at, little) + dv.getUint32(prev, little)) >>> 0, little);
      else throw new GeoTiffError(`predictor 2 with ${bits}-bit samples is not supported`);
    }
  }
}

export type PointValue = { status: 'value'; value: number } | { status: 'nodata' } | { status: 'outside' };

/** The raster value at a point; 'nodata' when the cell holds GDAL_NODATA (or an empty block). */
export async function readPoint(url: string, lon: number, lat: number, o: ReadOptions = {}): Promise<PointValue> {
  const h = await readHeader(url, o);
  const px = pixelOf(h, lon, lat);
  if (!px) return { status: 'outside' };
  const perRow = Math.ceil(h.width / h.blockW);
  const block = h.tiled ? Math.floor(px.row / h.blockH) * perRow + Math.floor(px.col / h.blockW) : Math.floor(px.row / h.blockH);
  const entry = async (at: number, type: number, inline?: number[]) => {
    if (inline) return inline[block];
    const size = TYPE_SIZE[type];
    const b = await range(url, at + block * size, at + block * size + size - 1, o);
    return new Reader(b, at + block * size, h.little).int(at + block * size, type);
  };
  const [off, cnt] = await Promise.all([entry(h.offsetsAt, h.offsetsType, h.inlineOffsets), entry(h.countsAt, h.countsType, h.inlineCounts)]);
  if (!cnt) return { status: 'nodata' };
  const comp = await range(url, off, off + cnt - 1, o);
  const rows = h.tiled ? h.blockH : Math.min(h.blockH, h.height - Math.floor(px.row / h.blockH) * h.blockH);
  const expected = h.blockW * rows * (h.bits / 8);
  let raw: Uint8Array;
  if (h.compression === 1) raw = comp;
  else if (h.compression === 5) raw = lzw(comp, expected);
  else raw = new Uint8Array(inflateSync(comp));
  if (raw.length < expected) throw new GeoTiffError('block shorter than expected');
  if (h.predictor === 2) undoHorizontalDifferencing(raw, h.blockW, rows, h.bits, h.little);
  const r = h.tiled ? px.row % h.blockH : px.row - Math.floor(px.row / h.blockH) * h.blockH;
  const c = h.tiled ? px.col % h.blockW : px.col;
  const v = sample(raw, r * h.blockW + c, h.bits, h.sampleFormat, h.little);
  if (Number.isNaN(v) || (h.nodata !== null && v === h.nodata)) return { status: 'nodata' };
  return { status: 'value', value: v };
}
