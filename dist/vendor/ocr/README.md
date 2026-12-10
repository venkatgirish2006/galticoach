# Local scan engine

GaltiCoach loads these files on the device when a student scans a paper image. The model, worker, and WebAssembly core are all served from this directory. The non-SIMD, LSTM-only build supports WebAssembly browsers without a separate SIMD binary. Camera images stay in browser memory.

| Component | Version and source | Included files |
| --- | --- | --- |
| Tesseract.js | [6.0.1 npm release](https://registry.npmjs.org/tesseract.js/-/tesseract.js-6.0.1.tgz) | `tesseract.min.js`, `worker.min.js`, Apache 2.0 license and both upstream bundle notices |
| Tesseract.js-core | [6.1.2 npm release](https://registry.npmjs.org/tesseract.js-core/-/tesseract.js-core-6.1.2.tgz) | `tesseract-core-lstm.js`, `tesseract-core-lstm.wasm`, Apache 2.0 license |
| English LSTM model | [tesseract-ocr/tessdata_fast at 8741641](https://github.com/tesseract-ocr/tessdata_fast/blob/87416418657359cb625c412a48b6e1d6d41c29bd/eng.traineddata) | Original `eng.traineddata` compressed with gzip, Apache 2.0 license |

The native core includes Tesseract, Leptonica and image-processing libraries. Their notices are reproduced in `Native-library-notices.txt` and `Core-LICENSE.txt`. The Independent JPEG Group supplies JPEG support. [Upstream source revisions](https://github.com/naptha/tesseract.js-core/tree/v6.1.2/third_party)
