/**
 * Builds an in-memory Copernicus-DEM-style Cloud-Optimised GeoTIFF for tests:
 * little-endian classic TIFF, Float32, tiled, DEFLATE, floating-point
 * predictor (3), north-west corner tie point. No network, no fixture files.
 */
import { deflateSync } from 'node:zlib';

export interface SyntheticCogOptions {
  /** South-west corner of the 1° tile. */
  latFloor: number;
  lonFloor: number;
  width?: number;
  height?: number;
  tileSize?: number;
  /** Height in metres at pixel (row, col). */
  value: (row: number, col: number) => number;
  /** Write GTRasterTypeGeoKey = PixelIsPoint (as the real Copernicus files do): the tie point is then a pixel centre. */
  pixelIsPoint?: boolean;
}

function encodeTile(vals: Float32Array, w: number, h: number): Buffer {
  const out = new Uint8Array(w * h * 4);
  const dv = new DataView(new ArrayBuffer(4));
  for (let r = 0; r < h; r++) {
    const base = r * w * 4;
    for (let c = 0; c < w; c++) {
      dv.setFloat32(0, vals[r * w + c], false); // big-endian byte planes
      for (let b = 0; b < 4; b++) out[base + b * w + c] = dv.getUint8(b);
    }
    for (let i = w * 4 - 1; i > 0; i--) out[base + i] = (out[base + i] - out[base + i - 1]) & 0xff;
  }
  return deflateSync(out);
}

export function buildSyntheticCog(o: SyntheticCogOptions): Uint8Array {
  const W = o.width ?? 64, H = o.height ?? 64, T = o.tileSize ?? 32;
  const across = Math.ceil(W / T), down = Math.ceil(H / T);
  const tiles: Buffer[] = [];
  for (let ty = 0; ty < down; ty++) for (let tx = 0; tx < across; tx++) {
    const v = new Float32Array(T * T);
    for (let r = 0; r < T; r++) for (let c = 0; c < T; c++) {
      const R = ty * T + r, C = tx * T + c;
      v[r * T + c] = R < H && C < W ? o.value(R, C) : 0;
    }
    tiles.push(encodeTile(v, T, T));
  }
  const n = tiles.length;
  const entries: Array<[number, number, number, number | number[]]> = [
    [256, 3, 1, W], [257, 3, 1, H], [258, 3, 1, 32], [259, 3, 1, 8], [262, 3, 1, 1], [277, 3, 1, 1],
    [317, 3, 1, 3], [322, 3, 1, T], [323, 3, 1, T], [324, 4, n, []], [325, 4, n, []], [339, 3, 1, 3],
    [33550, 12, 3, []], [33922, 12, 6, []],
    ...(o.pixelIsPoint ? [[34735, 3, 8, []] as [number, number, number, number[]]] : []),
  ];
  const ifdAt = 8;
  const ifdSize = 2 + entries.length * 12 + 4;
  let extra = ifdAt + ifdSize;
  const offsetsPos = extra; extra += n * 4;
  const countsPos = extra; extra += n * 4;
  const scalePos = extra; extra += 24;
  const tiePos = extra; extra += 48;
  const geoKeyPos = extra; if (o.pixelIsPoint) extra += 16;
  const dataStart = extra;
  const total = dataStart + tiles.reduce((s, t) => s + t.length, 0);
  const buf = new Uint8Array(total);
  const dv = new DataView(buf.buffer);
  buf[0] = 0x49; buf[1] = 0x49; dv.setUint16(2, 42, true); dv.setUint32(4, ifdAt, true);
  dv.setUint16(ifdAt, entries.length, true);
  entries.forEach(([tag, type, count, val], i) => {
    const e = ifdAt + 2 + i * 12;
    dv.setUint16(e, tag, true); dv.setUint16(e + 2, type, true); dv.setUint32(e + 4, count, true);
    if (tag === 324) dv.setUint32(e + 8, offsetsPos, true);
    else if (tag === 325) dv.setUint32(e + 8, countsPos, true);
    else if (tag === 33550) dv.setUint32(e + 8, scalePos, true);
    else if (tag === 33922) dv.setUint32(e + 8, tiePos, true);
    else if (tag === 34735) dv.setUint32(e + 8, geoKeyPos, true);
    else if (type === 3) dv.setUint16(e + 8, val as number, true);
    else dv.setUint32(e + 8, val as number, true);
  });
  dv.setUint32(ifdAt + 2 + entries.length * 12, 0, true);
  let at = dataStart;
  tiles.forEach((t, k) => {
    dv.setUint32(offsetsPos + 4 * k, at, true);
    dv.setUint32(countsPos + 4 * k, t.length, true);
    buf.set(t, at); at += t.length;
  });
  dv.setFloat64(scalePos, 1 / W, true); dv.setFloat64(scalePos + 8, 1 / H, true); dv.setFloat64(scalePos + 16, 0, true);
  // PixelIsPoint: the tie point (pixel 0,0) is the centre of the NW pixel, at the whole degree.
  [0, 0, 0, o.lonFloor, o.latFloor + 1, 0].forEach((x, k) => dv.setFloat64(tiePos + 8 * k, x, true));
  if (o.pixelIsPoint) [1, 1, 0, 1, 1025, 0, 1, 2].forEach((x, k) => dv.setUint16(geoKeyPos + 2 * k, x, true));
  return buf;
}

/**
 * A fetch stub that serves synthetic COGs by tile name with HTTP range
 * semantics (206), and 404 for any file not supplied (open sea).
 */
export function cogFetch(files: Record<string, Uint8Array>, calls: string[] = []) {
  return (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input instanceof Request ? input.url : input);
    calls.push(url);
    const name = Object.keys(files).find((k) => url.includes(`/${k}/${k}.tif`));
    if (!name) return new Response('<Error><Code>NoSuchKey</Code></Error>', { status: 404 });
    const h = new Headers(init?.headers);
    const m = /bytes=(\d+)-(\d+)/.exec(h.get('Range') ?? '');
    if (!m) return new Response(files[name].slice(), { status: 200 });
    const a = Number(m[1]), b = Math.min(Number(m[2]), files[name].length - 1);
    return new Response(files[name].slice(a, b + 1), { status: 206 });
  }) as typeof fetch;
}
