/**
 * Copernicus DEM GLO-30, read straight from the public AWS Open Data copy
 * (bucket `copernicus-dem-30m`, eu-central-1) with HTTPS range requests.
 *
 * Why (2026-11-29, FREE-DATA-SOURCES-2026-11-29.md §6 item 5): the public
 * Open-Elevation and Open Topo Data APIs carry no terms that allow production
 * commercial use ("A public API is available for testing"; 1,000 calls a day or
 * a month). The Copernicus DEM licence does allow it, free and worldwide, with
 * the credit below. Nothing is bundled: each lookup reads the 64 KiB header and
 * one 1024 x 1024 tile (about 1-3 MB compressed) of one 1° x 1° file.
 *
 * Licence (read 3 Dec 2026; the AWS registry entry registry.opendata.aws/
 * copernicus-dem links to the Copernicus Data Space licence PDF
 * copernicus_contributing_mission_data_access_v2_cop_dem_licenses.pdf, section
 * "Licence for Copernicus DEM instance COP-DEM-GLO-30-F Global 30m Full, Free &
 * Open"): Art. 3 rights "worldwide and without limitation in time"; Art. 4
 * reproduction, distribution, communication to the public, adaptation and
 * combination; Art. 5 "free of charge". There is no non-commercial clause.
 * Obligations: Art. 6(b) the "produced using Copernicus WorldDEM-30 ..." notice
 * for adapted data (COPDEM_ATTRIBUTION; we sample and derive slope), 6(c) the
 * no-liability sentence (COPDEM_LIABILITY), 6(d) no implied endorsement;
 * Art. 7 "as is", and the user holds the licensor harmless.
 *
 * File format (read from the files themselves, 29 Nov 2026): classic
 * little-endian TIFF, 3600 x 3600 pixels per 1° tile at the equator (fewer
 * columns above 50° latitude), Float32 heights in metres (EGM2008 geoid),
 * 1024 x 1024 tiles, DEFLATE compression, floating-point predictor (3).
 * The model tie point is the north-west corner of the tile.
 *
 * Failure is reported as null, never as a guessed height. A missing file
 * (HTTP 403/404) means the point is in open sea or outside coverage.
 */
import { inflateSync } from 'node:zlib';

export const COPDEM_BASE_URL = 'https://copernicus-dem-30m.s3.amazonaws.com';
export const COPDEM_SOURCE = 'Copernicus DEM GLO-30 (30-metre grid), AWS Open Data copy';
// Credit text lives in a zlib-free module so browser code (reports) can import it.
import { COPDEM_ATTRIBUTION, COPDEM_LIABILITY } from './copernicusDemCredit';
export { COPDEM_ATTRIBUTION, COPDEM_LIABILITY };

const HEADER_BYTES = 65536;

export interface DemTileRef { name: string; url: string }

const pad = (n: number, w: number) => String(Math.abs(n)).padStart(w, '0');

/** File that holds (lat, lon). Tiles are named after their south-west corner. */
export function tileFor(lat: number, lon: number): DemTileRef {
  // A point exactly on the eastern/northern edge belongs to the next tile.
  const la = Math.floor(lat);
  const lo = Math.floor(lon >= 180 ? 179.999999 : lon);
  const name = `Copernicus_DSM_COG_10_${la >= 0 ? 'N' : 'S'}${pad(la, 2)}_00_${lo >= 0 ? 'E' : 'W'}${pad(lo, 3)}_00_DEM`;
  return { name, url: `${COPDEM_BASE_URL}/${name}/${name}.tif` };
}

export interface DemHeader {
  width: number;
  height: number;
  tileWidth: number;
  tileHeight: number;
  compression: number;
  predictor: number;
  littleEndian: boolean;
  tileOffsets: number[];
  tileByteCounts: number[];
  originLon: number;
  originLat: number;
  scaleX: number;
  scaleY: number;
}

type Fetch = typeof fetch;
export interface DemOptions {
  fetchImpl?: Fetch;
  /** One deadline for every read of a request (review S2, 2026-12-03). */
  signal?: AbortSignal;
  /** Used to make that deadline when no signal is given. */
  deadlineMs?: number;
}

/** Whole-request deadline: header + tile reads must finish well inside the 30 s function limit. */
export const DEM_DEADLINE_MS = 13000;
/** At most this many distinct internal tiles (1024 x 1024 px, ~1-3 MB each) per request (review S1). */
export const MAX_SUBTILES_PER_REQUEST = 4;
/** A compressed tile larger than this is refused (real ones are ~1-3 MB). */
export const MAX_TILE_BYTES = 8 * 1024 * 1024;
/** Widest batch accepted on either axis, degrees (callers ask for a few km). */
export const MAX_BATCH_SPAN_DEG = 0.25;
/** Most distinct 1° DEM files one batch may touch. */
export const MAX_FILES_PER_REQUEST = 4;

/** Why a batch is too spread out to serve, or null when it is fine. */
export function batchTooWide(points: { lat: number; lon: number }[]): string | null {
  if (points.length === 0) return null;
  const lats = points.map((p) => p.lat), lons = points.map((p) => p.lon);
  if (Math.max(...lats) - Math.min(...lats) > MAX_BATCH_SPAN_DEG || Math.max(...lons) - Math.min(...lons) > MAX_BATCH_SPAN_DEG) {
    return `points must lie within ${MAX_BATCH_SPAN_DEG}° of each other in latitude and longitude`;
  }
  const files = new Set(points.map((p) => tileFor(p.lat, p.lon).name));
  if (files.size > MAX_FILES_PER_REQUEST) return `points touch ${files.size} DEM tiles; at most ${MAX_FILES_PER_REQUEST} per request`;
  return null;
}

async function rangeGet(url: string, start: number, length: number, o: DemOptions): Promise<Uint8Array | 'missing' | null> {
  const f = o.fetchImpl ?? fetch;
  try {
    const r = await f(url, {
      headers: { Range: `bytes=${start}-${start + length - 1}` },
      // One deadline for the whole request, body included (review S2).
      signal: o.signal ?? AbortSignal.timeout(o.deadlineMs ?? DEM_DEADLINE_MS),
    });
    if (r.status === 404 || r.status === 403) return 'missing';
    // 200 would mean the range was ignored and the whole file (~40 MB) is coming.
    if (r.status !== 206) { try { await r.body?.cancel(); } catch { /* ignore */ } return null; }
    return new Uint8Array(await r.arrayBuffer());
  } catch {
    return null;
  }
}

/** Parses the first IFD of a classic TIFF. Throws on anything this reader does not support. */
export function parseHeader(buf: Uint8Array): Omit<DemHeader, 'tileOffsets' | 'tileByteCounts'> & {
  offsetsAt: { pos: number; count: number; type: number };
  countsAt: { pos: number; count: number; type: number };
} {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const le = buf[0] === 0x49 && buf[1] === 0x49;
  if (!le && !(buf[0] === 0x4d && buf[1] === 0x4d)) throw new Error('not a TIFF');
  const u16 = (o: number) => dv.getUint16(o, le);
  const u32 = (o: number) => dv.getUint32(o, le);
  if (u16(2) !== 42) throw new Error('BigTIFF or unknown TIFF variant');
  const ifd = u32(4);
  const n = u16(ifd);
  const typeSize: Record<number, number> = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 11: 4, 12: 8, 16: 8 };
  const tags = new Map<number, { type: number; count: number; pos: number }>();
  for (let i = 0; i < n; i++) {
    const e = ifd + 2 + i * 12;
    const tag = u16(e), type = u16(e + 2), count = u32(e + 4);
    const bytes = (typeSize[type] ?? 1) * count;
    tags.set(tag, { type, count, pos: bytes <= 4 ? e + 8 : u32(e + 8) });
  }
  const scalar = (tag: number, dflt?: number) => {
    const t = tags.get(tag);
    if (!t) { if (dflt === undefined) throw new Error(`TIFF tag ${tag} missing`); return dflt; }
    return t.type === 3 ? u16(t.pos) : u32(t.pos);
  };
  const doubles = (tag: number) => {
    const t = tags.get(tag);
    if (!t || t.type !== 12) throw new Error(`TIFF tag ${tag} missing`);
    return Array.from({ length: t.count }, (_, k) => dv.getFloat64(t.pos + 8 * k, le));
  };
  if (scalar(258) !== 32 || scalar(339, 1) !== 3) throw new Error('not Float32 samples');
  if (scalar(277, 1) !== 1) throw new Error('more than one sample per pixel');
  const off = tags.get(324), cnt = tags.get(325);
  if (!off || !cnt) throw new Error('not a tiled TIFF');
  const scale = doubles(33550);
  const tie = doubles(33922);
  // GTRasterTypeGeoKey (1025): 2 = PixelIsPoint, as in the Copernicus DEM files
  // (read 3 Dec 2026). The tie point is then a pixel CENTRE, so the grid corner
  // is half a pixel further out (review N1).
  let pixelIsPoint = false;
  const gk = tags.get(34735);
  if (gk && gk.type === 3 && gk.count >= 4) {
    const k = (i: number) => dv.getUint16(gk.pos + 2 * i, le);
    for (let i = 1; i <= k(3) && 4 * i + 3 < gk.count; i++) {
      if (k(4 * i) === 1025 && k(4 * i + 1) === 0) pixelIsPoint = k(4 * i + 3) === 2;
    }
  }
  const half = pixelIsPoint ? 0.5 : 0;
  return {
    width: scalar(256), height: scalar(257),
    tileWidth: scalar(322), tileHeight: scalar(323),
    compression: scalar(259, 1), predictor: scalar(317, 1), littleEndian: le,
    originLon: tie[3] - (tie[0] + half) * scale[0], originLat: tie[4] + (tie[1] + half) * scale[1],
    scaleX: scale[0], scaleY: scale[1],
    offsetsAt: { pos: off.pos, count: off.count, type: off.type },
    countsAt: { pos: cnt.pos, count: cnt.count, type: cnt.type },
  };
}

function readArray(buf: Uint8Array, at: { pos: number; count: number; type: number }, le: boolean): number[] | null {
  const size = at.type === 3 ? 2 : 4;
  if (at.pos + at.count * size > buf.byteLength) return null;
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  return Array.from({ length: at.count }, (_, k) => (size === 2 ? dv.getUint16(at.pos + 2 * k, le) : dv.getUint32(at.pos + 4 * k, le)));
}

/** Decompresses one tile and undoes the predictor. Returns heights row by row. */
export function decodeTile(raw: Uint8Array, h: Pick<DemHeader, 'tileWidth' | 'tileHeight' | 'compression' | 'predictor' | 'littleEndian'>): Float32Array {
  let bytes: Uint8Array;
  // Output capped at the tile's own size: a hostile or corrupt stream cannot inflate further (review S1).
  if (h.compression === 8 || h.compression === 32946) bytes = new Uint8Array(inflateSync(raw, { maxOutputLength: h.tileWidth * h.tileHeight * 4 }));
  else if (h.compression === 1) bytes = raw;
  else throw new Error(`TIFF compression ${h.compression} not supported`);
  const w = h.tileWidth, rows = h.tileHeight, rowBytes = w * 4;
  if (bytes.byteLength < rowBytes * rows) throw new Error('tile shorter than expected');
  const out = new Float32Array(w * rows);
  const dv = new DataView(out.buffer);
  if (h.predictor === 3) {
    // TIFF Technical Note 3: byte-wise horizontal differencing, then the bytes
    // of each row stored as planes, most significant byte first (big-endian).
    for (let r = 0; r < rows; r++) {
      const base = r * rowBytes;
      for (let i = 1; i < rowBytes; i++) bytes[base + i] = (bytes[base + i] + bytes[base + i - 1]) & 0xff;
      for (let c = 0; c < w; c++) {
        const b0 = bytes[base + c], b1 = bytes[base + w + c], b2 = bytes[base + 2 * w + c], b3 = bytes[base + 3 * w + c];
        dv.setUint8((r * w + c) * 4, b0); dv.setUint8((r * w + c) * 4 + 1, b1);
        dv.setUint8((r * w + c) * 4 + 2, b2); dv.setUint8((r * w + c) * 4 + 3, b3);
        out[r * w + c] = dv.getFloat32((r * w + c) * 4, false);
      }
    }
  } else if (h.predictor === 1) {
    const src = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    for (let k = 0; k < w * rows; k++) out[k] = src.getFloat32(k * 4, h.littleEndian);
  } else {
    throw new Error(`TIFF predictor ${h.predictor} not supported`);
  }
  return out;
}

// Small caches: headers are tiny; a decoded tile is 4 MiB, so keep only a few.
const headerCache = new Map<string, Promise<DemHeader | 'missing' | null>>();
const tileCache = new Map<string, Promise<Float32Array | null>>();
const MAX_HEADERS = 64;
const MAX_TILES = 8; // above MAX_SUBTILES_PER_REQUEST, so one request's tiles are not evicted while in flight
export function _resetCopernicusDemForTests() { headerCache.clear(); tileCache.clear(); }

function remember<T>(m: Map<string, Promise<T>>, key: string, max: number, make: () => Promise<T>, keep: (v: T) => boolean): Promise<T> {
  const hit = m.get(key);
  if (hit) { m.delete(key); m.set(key, hit); return hit; }
  const p = make();
  m.set(key, p);
  if (m.size > max) m.delete(m.keys().next().value as string);
  // Failures are not cached, so the next request tries again.
  p.then((v) => { if (!keep(v)) m.delete(key); }, () => m.delete(key));
  return p;
}

async function loadHeader(url: string, o: DemOptions): Promise<DemHeader | 'missing' | null> {
  const buf = await rangeGet(url, 0, HEADER_BYTES, o);
  if (buf === 'missing' || buf === null) return buf;
  try {
    const p = parseHeader(buf);
    let offs = readArray(buf, p.offsetsAt, p.littleEndian);
    let cnts = readArray(buf, p.countsAt, p.littleEndian);
    if (!offs || !cnts) {
      // Tile index beyond the first 64 KiB (very large files): read it directly.
      const size = p.offsetsAt.type === 3 ? 2 : 4;
      const a = await rangeGet(url, p.offsetsAt.pos, p.offsetsAt.count * size, o);
      const b = await rangeGet(url, p.countsAt.pos, p.countsAt.count * size, o);
      if (!(a instanceof Uint8Array) || !(b instanceof Uint8Array)) return null;
      offs = readArray(a, { ...p.offsetsAt, pos: 0 }, p.littleEndian);
      cnts = readArray(b, { ...p.countsAt, pos: 0 }, p.littleEndian);
      if (!offs || !cnts) return null;
    }
    const { offsetsAt: _a, countsAt: _b, ...rest } = p;
    return { ...rest, tileOffsets: offs, tileByteCounts: cnts };
  } catch {
    return null;
  }
}

/** Plausible terrain height; anything else is treated as no data. */
const plausible = (v: number) => Number.isFinite(v) && v > -500 && v < 9000;

export interface DemLookup {
  /** One entry per input point; null where no height could be read. */
  elevations: (number | null)[];
  source: string;
  attribution: string;
  resolution: string;
}

/** Heights (m above the EGM2008 geoid) for up to `maxPoints` points. */
export async function copernicusElevations(points: { lat: number; lon: number }[], opts: DemOptions = {}): Promise<DemLookup> {
  const o: DemOptions = { ...opts, signal: opts.signal ?? AbortSignal.timeout(opts.deadlineMs ?? DEM_DEADLINE_MS) };
  const subtiles = new Set<string>();
  const elevations = await Promise.all(points.map(async ({ lat, lon }) => {
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) return null;
    const ref = tileFor(lat, lon);
    const header = await remember(headerCache, ref.url, MAX_HEADERS, () => loadHeader(ref.url, o), (v) => v !== null);
    if (header === 'missing' || header === null) return null;
    const col = Math.min(header.width - 1, Math.max(0, Math.floor((lon - header.originLon) / header.scaleX)));
    const row = Math.min(header.height - 1, Math.max(0, Math.floor((header.originLat - lat) / header.scaleY)));
    const across = Math.ceil(header.width / header.tileWidth);
    const t = Math.floor(row / header.tileHeight) * across + Math.floor(col / header.tileWidth);
    const offset = header.tileOffsets[t], length = header.tileByteCounts[t];
    if (offset === undefined || !length || length > MAX_TILE_BYTES) return null;
    const key = `${ref.url}#${t}`;
    if (!subtiles.has(key) && subtiles.size >= MAX_SUBTILES_PER_REQUEST) return null;
    subtiles.add(key);
    const tile = await remember(tileCache, key, MAX_TILES, async () => {
      const raw = await rangeGet(ref.url, offset, length, o);
      if (!(raw instanceof Uint8Array)) return null;
      try { return decodeTile(raw, header); } catch { return null; }
    }, (v) => v !== null);
    if (!tile) return null;
    const v = tile[(row % header.tileHeight) * header.tileWidth + (col % header.tileWidth)];
    return plausible(v) ? Math.round(v * 10) / 10 : null;
  }));
  return { elevations, source: COPDEM_SOURCE, attribution: COPDEM_ATTRIBUTION, resolution: '30-metre grid (1 arc-second)' };
}

/** One point. Null when the DEM could not be read for it. */
export async function copernicusElevation(lat: number, lon: number, o: DemOptions = {}): Promise<number | null> {
  return (await copernicusElevations([{ lat, lon }], o)).elevations[0];
}
