/**
 * Building Suite Pro: reading text on scanned drawings (OCR) (Stage 2, 2026-12-11).
 *
 * tesseract.js 7 (Apache-2.0) runs in the browser. The worker, the WASM core
 * and the English LSTM model (tessdata best_int, Apache-2.0) are self-hosted
 * under /ocr. No image leaves the device, and no third-party host is
 * contacted. The model is cached in the browser after the first use.
 *
 * Each word gets a STATUS LABEL, never a percentage (directive Stage 3).
 * The bands map tesseract's own word confidence:
 *   'read clearly' at 90 or more; 'check' from 70 to under 90; 'unclear' below 70.
 * The words feed the sheet register's proposals (title, drawing number,
 * scale), which the user then confirms or corrects. OCR text is never used
 * as a measurement.
 */
export const OCR_VERSION = 'qs-ocr 1.0.0 (2026-12-11; tesseract.js 7.0.0, eng best_int)';

export type WordStatus = 'read clearly' | 'check' | 'unclear';
export interface OcrWord { text: string; status: WordStatus; bbox: { x0: number; y0: number; x1: number; y1: number } }
export interface OcrResult { words: OcrWord[]; lines: string[]; text: string; version: string }
export interface OcrPaths { workerPath?: string; corePath?: string; langPath: string }

export function wordStatus(confidence: number): WordStatus {
  return confidence >= 90 ? 'read clearly' : confidence >= 70 ? 'check' : 'unclear';
}

/** Browser paths: the SIMD core where the browser supports WebAssembly SIMD, the plain core otherwise. */
export async function browserPaths(): Promise<OcrPaths> {
  const { simd } = await import('wasm-feature-detect');
  const fast = await simd().catch(() => false);
  return { workerPath: '/ocr/worker.min.js', corePath: fast ? '/ocr/tesseract-core-simd-lstm.wasm.js' : '/ocr/tesseract-core-lstm.wasm.js', langPath: '/ocr/lang' };
}

type Image = HTMLCanvasElement | ImageBitmap | Blob | string | Uint8Array | ArrayBuffer;
interface TWord { text: string; confidence: number; bbox: { x0: number; y0: number; x1: number; y1: number } }
interface TLine { text: string; words: TWord[] }
interface TBlock { paragraphs: Array<{ lines: TLine[] }> }

/** Reads the text of one image. `paths` defaults to the self-hosted browser files. */
export async function ocrImage(image: Image, opts: { paths?: OcrPaths; onProgress?: (fraction: number, stage: string) => void } = {}): Promise<OcrResult> {
  const T = await import('tesseract.js');
  const paths = opts.paths ?? (await browserPaths());
  const worker = await T.createWorker('eng', 1 /* LSTM only */, {
    ...(paths.workerPath ? { workerPath: paths.workerPath } : {}),
    ...(paths.corePath ? { corePath: paths.corePath } : {}),
    langPath: paths.langPath,
    gzip: true,
    // The browser caches the model in IndexedDB; under Node (tests) the cache would write a file into the working folder.
    ...(typeof window === 'undefined' ? { cacheMethod: 'none' } : {}),
    workerBlobURL: false, // the site's CSP has no blob: in script-src
    logger: (m: { status: string; progress: number }) => opts.onProgress?.(m.progress, m.status),
  });
  try {
    // Raw bytes: a Buffer in Node, a Blob in the browser (tesseract.js accepts either there).
    const bytes = image instanceof Uint8Array ? image : image instanceof ArrayBuffer ? new Uint8Array(image) : null;
    const img = bytes ? (typeof Buffer !== 'undefined' ? Buffer.from(bytes) : new Blob([bytes as BlobPart])) : image;
    const { data } = await worker.recognize(img as Parameters<typeof worker.recognize>[0], {}, { blocks: true, text: true });
    const blocks = (data as unknown as { blocks: TBlock[] | null }).blocks ?? [];
    const lines = blocks.flatMap((b) => b.paragraphs.flatMap((p) => p.lines));
    const words: OcrWord[] = lines.flatMap((l) => l.words).filter((w) => w.text.trim()).map((w) => ({ text: w.text, status: wordStatus(w.confidence), bbox: { ...w.bbox } }));
    return { words, lines: lines.map((l) => l.text.trim()).filter(Boolean), text: data.text, version: OCR_VERSION };
  } finally {
    await worker.terminate();
  }
}
