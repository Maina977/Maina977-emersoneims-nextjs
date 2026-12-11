/**
 * TIFF decoder for scanned drawings (Building Suite Pro directive v2, stage 2, 2026-12-11). Browsers cannot show TIFF,
 * and scanned plans are usually TIFF, often bilevel with CCITT Group 4 (fax) compression. This reads them in the
 * browser, page by page, to RGBA pixels plus the scan resolution (DPI), which the workbench uses for the stated-scale
 * cross-check and the resolution limit. Verified pixel-for-pixel against libtiff-written files in the tests.
 *
 * Supported: little/big endian; strips and tiles; compression none, CCITT modified Huffman (2), CCITT T.4 / Group 3
 * 1D and 2D (3), CCITT T.6 / Group 4 (4), LZW (5), Deflate (8, 32946), PackBits (32773); horizontal predictor (2);
 * bilevel, greyscale (1, 4, 8, 16 bit), palette, RGB and RGBA (8 bit, chunky); FillOrder 2. Refused with a message:
 * JPEG-compressed TIFF, planar (separate) RGB, CMYK.
 */

export const TIFF_READER_VERSION = 'qs-tiff 1.0.0 (2026-12-11)';

export class TiffError extends Error {}

export interface TiffPage { width: number; height: number; rgba: Uint8ClampedArray; dpi: number | null; compression: number; bitsPerSample: number; photometric: number }

type Tags = Map<number, number[]>;

const T = { Width: 256, Height: 257, Bits: 258, Compression: 259, Photometric: 262, FillOrder: 266, StripOffsets: 273, Samples: 277, RowsPerStrip: 278, StripByteCounts: 279, XRes: 282, PlanarConfig: 284, ResUnit: 296, T4Options: 292, T6Options: 293, Predictor: 317, ColorMap: 320, TileWidth: 322, TileLength: 323, TileOffsets: 324, TileByteCounts: 325, ExtraSamples: 338, SampleFormat: 339 } as const;
const TYPE_SIZE: Record<number, number> = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 6: 1, 7: 1, 8: 2, 9: 4, 10: 8, 11: 4, 12: 8, 16: 8 };

function readIfds(bytes: Uint8Array): { le: boolean; ifds: Tags[] } {
  if (bytes.length < 8) throw new TiffError('The file is too short to be a TIFF.');
  const le = bytes[0] === 0x49 && bytes[1] === 0x49;
  if (!le && !(bytes[0] === 0x4d && bytes[1] === 0x4d)) throw new TiffError('The file is not a TIFF (no II/MM byte-order mark).');
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const magic = dv.getUint16(2, le);
  if (magic === 43) throw new TiffError('BigTIFF is not read: save the scan as an ordinary TIFF, PNG or PDF.');
  if (magic !== 42) throw new TiffError('The file is not a TIFF (bad magic number).');
  const ifds: Tags[] = [];
  let off = dv.getUint32(4, le);
  const seen = new Set<number>();
  while (off && off + 2 <= bytes.length && !seen.has(off) && ifds.length < 200) {
    seen.add(off);
    const n = dv.getUint16(off, le);
    const tags: Tags = new Map();
    for (let i = 0; i < n; i++) {
      const e = off + 2 + i * 12;
      if (e + 12 > bytes.length) break;
      const tag = dv.getUint16(e, le), type = dv.getUint16(e + 2, le), count = dv.getUint32(e + 4, le);
      const size = (TYPE_SIZE[type] ?? 1) * count;
      const at = size <= 4 ? e + 8 : dv.getUint32(e + 8, le);
      if (at + size > bytes.length) continue;
      const vals: number[] = [];
      for (let k = 0; k < Math.min(count, 1 << 20); k++) {
        switch (type) {
          case 1: case 2: case 6: case 7: vals.push(bytes[at + k]); break;
          case 3: case 8: vals.push(dv.getUint16(at + 2 * k, le)); break;
          case 4: case 9: case 13: vals.push(dv.getUint32(at + 4 * k, le)); break;
          case 5: case 10: { const a = dv.getUint32(at + 8 * k, le), b = dv.getUint32(at + 8 * k + 4, le); vals.push(b ? a / b : 0); break; }
          case 11: vals.push(dv.getFloat32(at + 4 * k, le)); break;
          case 12: vals.push(dv.getFloat64(at + 8 * k, le)); break;
          default: break;
        }
      }
      tags.set(tag, vals);
    }
    ifds.push(tags);
    off = off + 2 + n * 12 + 4 <= bytes.length ? dv.getUint32(off + 2 + n * 12, le) : 0;
  }
  if (!ifds.length) throw new TiffError('The TIFF has no image directory.');
  return { le, ifds };
}

// ------------------------------------------------------------------ decompressors

function packBits(src: Uint8Array, expected: number): Uint8Array {
  const out = new Uint8Array(expected);
  let i = 0, o = 0;
  while (i < src.length && o < expected) {
    const n = (src[i++] << 24) >> 24;
    if (n >= 0) { for (let k = 0; k <= n && o < expected; k++) out[o++] = src[i++]; }
    else if (n !== -128) { const v = src[i++]; for (let k = 0; k < 1 - n && o < expected; k++) out[o++] = v; }
  }
  return out;
}

/** TIFF LZW (MSB-first, early change). Also used by lib/data-sources/geotiffPoint for GeoTIFF rows. */
export function lzw(src: Uint8Array, expected: number): Uint8Array {
  const out = new Uint8Array(expected);
  let o = 0, bitPos = 0, bits = 9;
  const prefix = new Int32Array(4096), suffix = new Uint8Array(4096), lens = new Uint16Array(4096), first = new Uint8Array(4096);
  for (let i = 0; i < 256; i++) { prefix[i] = -1; suffix[i] = i; lens[i] = 1; first[i] = i; }
  let next = 258, old = -1;
  const read = (): number => {
    let v = 0;
    for (let k = 0; k < bits; k++) {
      const byte = src[(bitPos + k) >> 3];
      if (byte === undefined) return 257;
      v = (v << 1) | ((byte >> (7 - ((bitPos + k) & 7))) & 1);
    }
    bitPos += bits;
    return v;
  };
  const emit = (code: number) => {
    const len = lens[code];
    let p = o + len - 1, c = code;
    while (c >= 0 && p >= o) { if (p < expected) out[p] = suffix[c]; p--; c = prefix[c]; }
    o += len;
  };
  for (;;) {
    const code = read();
    if (code === 257 || o >= expected) break;
    if (code === 256) { next = 258; bits = 9; old = -1; continue; }
    if (old === -1) { emit(code); old = code; continue; }
    if (code < next) {
      emit(code);
      if (next < 4096) { prefix[next] = old; suffix[next] = first[code]; lens[next] = lens[old] + 1; first[next] = first[old]; next++; }
    } else {
      if (next < 4096) { prefix[next] = old; suffix[next] = first[old]; lens[next] = lens[old] + 1; first[next] = first[old]; next++; }
      emit(next - 1);
    }
    old = code;
    // TIFF LZW "early change": the code width grows one code before the table fills.
    if (next + 1 >= 1 << bits && bits < 12) bits++;
  }
  return out;
}

async function inflate(src: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === 'undefined') throw new TiffError('This browser cannot unpack Deflate-compressed TIFF; save the scan as PNG.');
  const body = new Response(src as BodyInit).body;
  if (!body) throw new TiffError('The TIFF could not be unpacked in this browser.');
  return new Uint8Array(await new Response(body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
}

// ------------------------------------------------------------------ CCITT (T.4 / T.6), ITU-T code tables

type Code = [string, number];
const WHITE: Code[] = [
  ['00110101', 0], ['000111', 1], ['0111', 2], ['1000', 3], ['1011', 4], ['1100', 5], ['1110', 6], ['1111', 7], ['10011', 8], ['10100', 9], ['00111', 10], ['01000', 11], ['001000', 12], ['000011', 13], ['110100', 14], ['110101', 15],
  ['101010', 16], ['101011', 17], ['0100111', 18], ['0001100', 19], ['0001000', 20], ['0010111', 21], ['0000011', 22], ['0000100', 23], ['0101000', 24], ['0101011', 25], ['0010011', 26], ['0100100', 27], ['0011000', 28], ['00000010', 29], ['00000011', 30], ['00011010', 31],
  ['00011011', 32], ['00010010', 33], ['00010011', 34], ['00010100', 35], ['00010101', 36], ['00010110', 37], ['00010111', 38], ['00101000', 39], ['00101001', 40], ['00101010', 41], ['00101011', 42], ['00101100', 43], ['00101101', 44], ['00000100', 45], ['00000101', 46], ['00001010', 47],
  ['00001011', 48], ['01010010', 49], ['01010011', 50], ['01010100', 51], ['01010101', 52], ['00100100', 53], ['00100101', 54], ['01011000', 55], ['01011001', 56], ['01011010', 57], ['01011011', 58], ['01001010', 59], ['01001011', 60], ['00110010', 61], ['00110011', 62], ['00110100', 63],
  ['11011', 64], ['10010', 128], ['010111', 192], ['0110111', 256], ['00110110', 320], ['00110111', 384], ['01100100', 448], ['01100101', 512], ['01101000', 576], ['01100111', 640], ['011001100', 704], ['011001101', 768], ['011010010', 832], ['011010011', 896],
  ['011010100', 960], ['011010101', 1024], ['011010110', 1088], ['011010111', 1152], ['011011000', 1216], ['011011001', 1280], ['011011010', 1344], ['011011011', 1408], ['010011000', 1472], ['010011001', 1536], ['010011010', 1600], ['011000', 1664], ['010011011', 1728],
];
const BLACK: Code[] = [
  ['0000110111', 0], ['010', 1], ['11', 2], ['10', 3], ['011', 4], ['0011', 5], ['0010', 6], ['00011', 7], ['000101', 8], ['000100', 9], ['0000100', 10], ['0000101', 11], ['0000111', 12], ['00000100', 13], ['00000111', 14], ['000011000', 15],
  ['0000010111', 16], ['0000011000', 17], ['0000001000', 18], ['00001100111', 19], ['00001101000', 20], ['00001101100', 21], ['00000110111', 22], ['00000101000', 23], ['00000010111', 24], ['00000011000', 25], ['000011001010', 26], ['000011001011', 27], ['000011001100', 28], ['000011001101', 29], ['000001101000', 30], ['000001101001', 31],
  ['000001101010', 32], ['000001101011', 33], ['000011010010', 34], ['000011010011', 35], ['000011010100', 36], ['000011010101', 37], ['000011010110', 38], ['000011010111', 39], ['000001101100', 40], ['000001101101', 41], ['000011011010', 42], ['000011011011', 43], ['000001010100', 44], ['000001010101', 45], ['000001010110', 46], ['000001010111', 47],
  ['000001100100', 48], ['000001100101', 49], ['000001010010', 50], ['000001010011', 51], ['000000100100', 52], ['000000110111', 53], ['000000111000', 54], ['000000100111', 55], ['000000101000', 56], ['000001011000', 57], ['000001011001', 58], ['000000101011', 59], ['000000101100', 60], ['000001011010', 61], ['000001100110', 62], ['000001100111', 63],
  ['0000001111', 64], ['000011001000', 128], ['000011001001', 192], ['000001011011', 256], ['000000110011', 320], ['000000110100', 384], ['000000110101', 448], ['0000001101100', 512], ['0000001101101', 576], ['0000001001010', 640], ['0000001001011', 704], ['0000001001100', 768], ['0000001001101', 832], ['0000001110010', 896],
  ['0000001110011', 960], ['0000001110100', 1024], ['0000001110101', 1088], ['0000001110110', 1152], ['0000001110111', 1216], ['0000001010010', 1280], ['0000001010011', 1344], ['0000001010100', 1408], ['0000001010101', 1472], ['0000001011010', 1536], ['0000001011011', 1600], ['0000001100100', 1664], ['0000001100101', 1728],
];
const EXT_MAKEUP: Code[] = [
  ['00000001000', 1792], ['00000001100', 1856], ['00000001101', 1920], ['000000010010', 1984], ['000000010011', 2048], ['000000010100', 2112], ['000000010101', 2176], ['000000010110', 2240], ['000000010111', 2304], ['000000011100', 2368], ['000000011101', 2432], ['000000011110', 2496], ['000000011111', 2560],
];
type Lut = Map<string, number>;
const lut = (codes: Code[]): Lut => new Map(codes.map(([c, v]) => [c, v]));
let WL: Lut | null = null, BL: Lut | null = null;

class Bits {
  pos = 0;
  constructor(private b: Uint8Array, private reverse: boolean) {}
  bit(): number {
    const byte = this.b[this.pos >> 3];
    if (byte === undefined) { this.pos++; return -1; }
    const k = this.pos & 7; this.pos++;
    return this.reverse ? (byte >> k) & 1 : (byte >> (7 - k)) & 1;
  }
  peekZeros(): number { let n = 0; const p = this.pos; while (this.bit() === 0 && n < 40) n++; this.pos = p; return n; }
  align() { this.pos = (this.pos + 7) & ~7; }
  get done() { return this.pos >= this.b.length * 8; }
}

function readRun(bs: Bits, black: boolean): number {
  const table = black ? BL! : WL!;
  let total = 0;
  for (;;) {
    let code = '', v: number | undefined;
    for (let n = 0; n < 13; n++) {
      const bit = bs.bit();
      if (bit < 0) throw new TiffError('The fax-compressed image ends early.');
      code += bit;
      v = table.get(code);
      if (v !== undefined) break;
    }
    if (v === undefined) throw new TiffError(`Invalid ${black ? 'black' : 'white'} run code in the fax-compressed image.`);
    total += v;
    if (v < 64) return total;
  }
}

/** Decode CCITT data to rows of 0 (white) / 1 (black). mode: 'mh' (TIFF compression 2), 'g3' (T.4, 1D or 2D), 'g4' (T.6). */
function ccitt(src: Uint8Array, w: number, h: number, mode: 'mh' | 'g3' | 'g4', twoD: boolean, reverse: boolean): Uint8Array {
  if (!WL) { WL = lut([...WHITE, ...EXT_MAKEUP]); BL = lut([...BLACK, ...EXT_MAKEUP]); }
  const out = new Uint8Array(w * h);
  const bs = new Bits(src, reverse);
  let ref = new Uint8Array(w); // all white before the first line
  const changes = (line: Uint8Array, from: number, colour: number): [number, number] => {
    // b1: first changing element right of `from` whose colour is opposite to `colour`; b2: the next changing element.
    let i = from < 0 ? 0 : from + 1;
    for (; i < w; i++) { const prev = i === 0 ? 0 : line[i - 1]; if (line[i] !== prev && line[i] !== colour) break; }
    let j = i + 1;
    for (; j < w; j++) if (line[j] !== line[j - 1]) break;
    return [Math.min(i, w), Math.min(j, w)];
  };
  for (let y = 0; y < h; y++) {
    const cur = out.subarray(y * w, (y + 1) * w);
    let row2D = mode === 'g4';
    if (mode === 'mh') bs.align();
    if (mode === 'g3') {
      // Optional fill bits and an EOL (000000000001) before each line; in 2D mode a tag bit follows: 1 = 1D, 0 = 2D.
      const z = bs.peekZeros();
      if (z >= 11) { for (let k = 0; k < z; k++) bs.bit(); bs.bit(); }
      if (twoD) row2D = bs.bit() === 0;
    }
    if (bs.done) break;
    if (!row2D) {
      let pos = 0, black = false;
      while (pos < w) {
        const run = readRun(bs, black);
        if (black) cur.fill(1, pos, Math.min(w, pos + run));
        pos += run; black = !black;
      }
    } else {
      let a0 = -1, colour = 0;
      while (a0 < w) {
        const [b1, b2] = changes(ref, a0, colour);
        let code = '';
        let m = '';
        for (let n = 0; n < 7 && !m; n++) {
          const bit = bs.bit();
          if (bit < 0) { m = 'end'; break; }
          code += bit;
          m = ({ '1': 'V0', '011': 'VR1', '000011': 'VR2', '0000011': 'VR3', '010': 'VL1', '000010': 'VL2', '0000010': 'VL3', '001': 'H', '0001': 'P' } as Record<string, string>)[code] ?? '';
        }
        if (m === 'end') break;
        if (!m) {
          // EOFB (two EOLs) ends a T.6 image early; anything else is corrupt.
          if (/^0{7}$/.test(code) && mode === 'g4') { y = h; break; }
          throw new TiffError('Invalid mode code in the fax-compressed image.');
        }
        const start = Math.max(a0, 0);
        if (m === 'P') { if (colour) cur.fill(1, start, b2); a0 = b2; }
        else if (m === 'H') {
          const r1 = readRun(bs, colour === 1), r2 = readRun(bs, colour === 0);
          const e1 = Math.min(w, start + r1), e2 = Math.min(w, e1 + r2);
          if (colour) cur.fill(1, start, e1); else cur.fill(1, e1, e2);
          a0 = start + r1 + r2;
        } else {
          const d = m === 'V0' ? 0 : (m[1] === 'R' ? 1 : -1) * Number(m[2]);
          const a1 = Math.max(0, Math.min(w, b1 + d));
          if (colour) cur.fill(1, start, a1);
          a0 = a1; colour ^= 1;
        }
      }
    }
    ref = cur.slice();
  }
  return out;
}

// ------------------------------------------------------------------ page assembly

async function decompress(c: number, data: Uint8Array, expected: number, ccittArgs: () => Uint8Array): Promise<Uint8Array> {
  switch (c) {
    case 1: return data;
    case 2: case 3: case 4: return ccittArgs();
    case 5: return lzw(data, expected);
    case 8: case 32946: return inflate(data);
    case 32773: return packBits(data, expected);
    case 6: case 7: throw new TiffError('JPEG-compressed TIFF is not read: save the scan as JPG, PNG or PDF.');
    default: throw new TiffError(`TIFF compression ${c} is not supported: save the scan as PNG, JPG or PDF.`);
  }
}

export async function decodeTiff(bytes: Uint8Array, maxPages = 50): Promise<TiffPage[]> {
  const { ifds } = readIfds(bytes);
  const pages: TiffPage[] = [];
  for (const tags of ifds.slice(0, maxPages)) {
    const g = (t: number, d = 0) => tags.get(t)?.[0] ?? d;
    const w = g(T.Width), h = g(T.Height);
    if (!(w > 0 && h > 0)) continue;
    if (w * h > 120_000_000) throw new TiffError(`The scan is ${w} × ${h} pixels, too large to open in a browser; scan at a lower resolution or split it.`);
    const bits = g(T.Bits, 1), spp = g(T.Samples, 1), comp = g(T.Compression, 1), photo = g(T.Photometric, comp >= 2 && comp <= 4 ? 0 : 1);
    if (g(T.PlanarConfig, 1) !== 1 && spp > 1) throw new TiffError('Planar (separate) colour TIFF is not read: save the scan as PNG or JPG.');
    if (photo === 5) throw new TiffError('CMYK TIFF is not read: save the scan as RGB, PNG or JPG.');
    const tiled = tags.has(T.TileOffsets);
    const tw = tiled ? g(T.TileWidth) : w, th = tiled ? g(T.TileLength) : Math.min(g(T.RowsPerStrip, h), h);
    const offs = tags.get(tiled ? T.TileOffsets : T.StripOffsets) ?? [], cnts = tags.get(tiled ? T.TileByteCounts : T.StripByteCounts) ?? [];
    const rowBytes = Math.ceil((tw * bits * spp) / 8);
    const isCcitt = comp >= 2 && comp <= 4;
    const reverse = g(T.FillOrder, 1) === 2;
    // Pixels as samples (bilevel CCITT as 0/1 black flags).
    const plane = new Uint16Array(w * h * spp);
    const across = Math.ceil(w / tw);
    for (let k = 0; k < offs.length; k++) {
      const data = bytes.subarray(offs[k], offs[k] + (cnts[k] ?? 0));
      const x0 = tiled ? (k % across) * tw : 0, y0 = tiled ? Math.floor(k / across) * th : k * th;
      const rows = tiled ? th : Math.min(th, h - y0);
      if (rows <= 0) continue;
      const raw = await decompress(comp, data, rowBytes * rows, () => {
        const t4 = g(T.T4Options, 0);
        return ccitt(data, tw, rows, comp === 2 ? 'mh' : comp === 3 ? 'g3' : 'g4', (t4 & 1) === 1, reverse);
      });
      for (let y = 0; y < rows && y0 + y < h; y++) {
        if (isCcitt) {
          for (let x = 0; x < tw && x0 + x < w; x++) plane[(y0 + y) * w + x0 + x] = raw[y * tw + x];
          continue;
        }
        const row = raw.subarray(y * rowBytes, (y + 1) * rowBytes);
        if (g(T.Predictor, 1) === 2 && bits === 8) for (let i = spp; i < tw * spp; i++) row[i] = (row[i] + row[i - spp]) & 255;
        for (let x = 0; x < tw && x0 + x < w; x++) for (let s = 0; s < spp; s++) {
          const idx = x * spp + s;
          let v: number;
          if (bits === 8) v = row[idx];
          else if (bits === 16) { const hi = row[2 * idx], lo = row[2 * idx + 1]; v = (hi << 8) | lo; }
          else { const bit = idx * bits; v = (row[bit >> 3] >> (8 - bits - (bit & 7))) & ((1 << bits) - 1); }
          plane[((y0 + y) * w + x0 + x) * spp + s] = v;
        }
      }
    }
    const rgba = new Uint8ClampedArray(w * h * 4);
    const max = (1 << bits) - 1;
    const cmap = tags.get(T.ColorMap);
    for (let i = 0; i < w * h; i++) {
      let r: number, gg: number, b: number, a = 255;
      // Fax runs decode to bits (white run = 0, black run = 1); as libtiff does, the photometric tag says which value is black.
      if (isCcitt) { const black = photo === 1 ? plane[i] === 0 : plane[i] === 1; r = gg = b = black ? 0 : 255; }
      else if (photo === 3 && cmap) { const v = plane[i]; const n = 1 << bits; r = cmap[v] >> 8; gg = cmap[n + v] >> 8; b = cmap[2 * n + v] >> 8; }
      else if (photo === 2) {
        const p = i * spp, sc = bits === 16 ? 257 : 1;
        r = plane[p] / sc; gg = plane[p + 1] / sc; b = plane[p + 2] / sc; if (spp >= 4) a = plane[p + 3] / sc;
      } else {
        const v = Math.round((plane[i * spp] / max) * 255);
        r = gg = b = photo === 0 ? 255 - v : v;
      }
      rgba[4 * i] = r; rgba[4 * i + 1] = gg; rgba[4 * i + 2] = b; rgba[4 * i + 3] = a;
    }
    const xr = g(T.XRes, 0), unit = g(T.ResUnit, 2);
    const dpi = xr > 0 ? (unit === 3 ? xr * 2.54 : unit === 2 ? xr : null) : null;
    pages.push({ width: w, height: h, rgba, dpi, compression: comp, bitsPerSample: bits, photometric: photo });
  }
  if (!pages.length) throw new TiffError('The TIFF contains no readable image.');
  return pages;
}

export const isTiff = (b: Uint8Array) => b.length > 4 && ((b[0] === 0x49 && b[1] === 0x49 && b[2] === 42 && b[3] === 0) || (b[0] === 0x4d && b[1] === 0x4d && b[2] === 0 && b[3] === 42));
