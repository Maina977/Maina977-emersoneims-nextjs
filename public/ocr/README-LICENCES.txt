Self-hosted OCR files for the Building Suite Pro take-off (Stage 2, 2026-12-11).
They are served from this site, so a scanned drawing never leaves the user's browser
and no third-party host is contacted.

worker.min.js                      tesseract.js 7.0.0 (npm "tesseract.js"), Apache-2.0.
                                   Licence: LICENSE-tesseract.js.txt; bundled notices: worker.min.js.LICENSE.txt
tesseract-core-simd-lstm.wasm.js   tesseract.js-core 7.0.0 (npm "tesseract.js-core"), Apache-2.0,
tesseract-core-lstm.wasm.js        a WebAssembly build of Tesseract OCR (Apache-2.0).
                                   Licence: LICENSE-tesseract.js-core.txt
lang/eng.traineddata.gz            English LSTM model, tessdata_best "integer" (best_int) variant, from npm
                                   "@tesseract.js-data/eng" 1.0.0, folder 4.0.0_best_int. The npm package is
                                   MIT; the model itself comes from the Tesseract project's tessdata
                                   repositories, released under Apache-2.0.

Version changes: update package.json ("tesseract.js"), copy the files again from
node_modules/tesseract.js/dist and node_modules/tesseract.js-core, and run
tests/regression/qs-ocr-2026-12-11.test.ts.
