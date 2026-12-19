# ProofAd poster reader

The first image opens the bundled `vendor.js` (about 9.2 MiB). The browser decodes the image, rasterizes it onto a white canvas, then runs Tesseract in a temporary Web Worker. The code uses no remote OCR service or external model downloads. The worker closes after each scan. Use a recent browser with WebAssembly, Blob workers, createImageBitmap and DecompressionStream support.

Load `ocr/client.js` as a classic script. Call `await PosterOCR.read(file, progressCallback, language)` with a PNG, JPEG or WebP up to 12 MiB. The callback receives fractions from 0 to 1. Use `hi` to prioritize Hindi. English and Hinglish default to English-first recognition. Both models are active for all scans. The return value is extracted text. Check figures and qualifiers carefully before analysis, especially on stylized artwork or small print.

## Rebuild

The generated file is included. To rebuild after editing `worker.js`, run the following from the `ocr` directory in a development checkout.

```sh
npm install --prefix . --no-save --package-lock=false --no-audit --no-fund --ignore-scripts tesseract.js-core@7.0.0 @tesseract.js-data/eng@1.0.0 @tesseract.js-data/hin@1.0.0
node build.cjs
```

Alternatively pass an existing node_modules directory with the same packages as the first argument to `node build.cjs`. For the offline smoke test, make Playwright available to Node, install Chrome and a Devanagari font, then run `node --test ../tests/ocr.test.cjs`.

## Bundled software

- [Tesseract.js-core](https://github.com/naptha/tesseract.js-core) 7.0.0 by antimatter15, jeromewu and contributors. Includes the Tesseract engine. Distributed under [Apache 2.0](Apache-2.0.txt). The unmodified LSTM build is embedded in a worker string with ProofAd's code.
- English and Hindi Tesseract trained data from the `4.0.0_best_int` directories of [@tesseract.js-data/eng and @tesseract.js-data/hin](https://github.com/naptha/tessdata) 1.0.0. The compressed model bytes are base64 encoded for local use. Tesseract's [language data](https://github.com/tesseract-ocr/tessdata_best) is distributed under [Apache 2.0](Apache-2.0.txt). The npm packages list the MIT license.

### MIT License

Copyright (c) Balearica, jeromewu and contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
