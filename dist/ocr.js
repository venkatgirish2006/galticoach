/* Read a paper image in the browser. Only static engine and language files are fetched. */
(() => {
  "use strict";
  const assetRoot = new URL("vendor/ocr/", document.currentScript?.src || document.baseURI);
  const maxBytes = 20 * 1024 * 1024;
  let loadingEngine;

  function loadEngine() {
    if (window.Tesseract) return Promise.resolve(window.Tesseract);
    if (!loadingEngine) {
      loadingEngine = new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = new URL("tesseract.min.js", assetRoot).href;
        script.onload = () => resolve(window.Tesseract);
        script.onerror = () => {
          script.remove();
          loadingEngine = null;
          reject(new Error("The scan engine could not load. Reload the page and try again."));
        };
        document.head.append(script);
      });
    }
    return loadingEngine;
  }

  async function prepareImage(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      // Browser image decoding honours EXIF orientation before drawing.
      await img.decode().catch(() => {
        throw new Error("This browser could not open the photo. Choose a JPG, PNG, or WebP image.");
      });
      const longest = Math.max(img.naturalWidth, img.naturalHeight);
      if (!longest) throw new Error("The image has no readable pixels. Choose another photo.");
      const scale = Math.min(2, Math.max(1100 / longest, Math.min(1, 2600 / longest)));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const ctx = canvas.getContext("2d", { alpha: false });
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      return canvas;
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  function inkBounds(ctx, box) {
    const {x0, y0, x1, y1} = box;
    const width = x1 - x0, height = y1 - y0;
    if (width < 1 || height < 1) return null;
    const {data} = ctx.getImageData(x0, y0, width, height);
    let top = height, bottom = -1;
    for (let y = 0; y < height; y++) {
      let dark = 0;
      for (let x = 0; x < width; x++) {
        const i = 4 * (width * y + x);
        if ((data[i] + data[i + 1] + data[i + 2]) / 3 < 120) dark++;
      }
      if (dark >= Math.max(2, width * 0.09)) {
        top = Math.min(top, y);
        bottom = y;
      }
    }
    return bottom >= top ? {top: y0 + top, bottom: y0 + bottom, height: bottom - top + 1} : null;
  }

  // Preserve a recognized, visibly raised digit. A separate character pass can also read
  // a tiny glyph misclassified as punctuation. Never substitute a digit based on context.
  async function formatPowers(data, canvas, worker, engine) {
    const text = data.text.trim();
    const words = (data.blocks || []).flatMap(block => block.paragraphs.flatMap(
      paragraph => paragraph.lines.flatMap(line => line.words)
    ));
    const ctx = canvas.getContext("2d");
    let output = "", cursor = 0, extraReads = 0;
    for (const word of words) {
      const at = text.indexOf(word.text, cursor);
      if (at < 0) continue;
      let symbols = word.symbols || [];
      if (symbols.map(s => s.text).join("") !== word.text) symbols = [];
      let formatted = "";
      for (let i = 0; i < symbols.length; i++) {
        const symbol = symbols[i], previous = symbols[i - 1];
        let value = symbol.text;
        if (previous && /^[xX)]$/.test(previous.text) && /^[0-9*?]$/.test(value)) {
          const base = inkBounds(ctx, previous.bbox), exponent = inkBounds(ctx, symbol.bbox);
          if (base && exponent && exponent.bottom < base.bottom - 0.35 * base.height &&
              exponent.top < base.top - 0.12 * base.height && exponent.height <= base.height * 1.15) {
            if (/^\d$/.test(value)) value = "^" + value;
            else if (extraReads < 4) {
              extraReads++;
              const crop = document.createElement("canvas");
              const width = symbol.bbox.x1 - symbol.bbox.x0;
              crop.height = 90;
              crop.width = Math.ceil(64 * width / exponent.height) + 32;
              const glyph = crop.getContext("2d");
              glyph.fillStyle = "#fff"; glyph.fillRect(0, 0, crop.width, crop.height);
              glyph.drawImage(canvas, symbol.bbox.x0, exponent.top, width, exponent.height,
                16, 13, crop.width - 32, 64);
              const read = await worker.recognize(crop, { tessedit_pageseg_mode: engine.PSM.SINGLE_CHAR });
              const digit = read.data.text.trim();
              if (/^\d$/.test(digit) && read.data.confidence >= 80) value = "^" + digit;
            }
          }
        }
        formatted += value;
      }
      output += text.slice(cursor, at) + (formatted || word.text);
      cursor = at + word.text.length;
    }
    return output + text.slice(cursor);
  }

  async function read(file, onProgress = () => {}) {
    if (location.protocol === "file:") throw new Error("Open the hosted app or serve it on localhost to scan a photo.");
    if (!(file instanceof Blob) || !file.size) throw new Error("Choose a photo of your equation first.");
    if (file.size > maxBytes) throw new Error("Choose a photo smaller than 20 MB.");
    onProgress(0);
    const [canvas, engine] = await Promise.all([prepareImage(file), loadEngine()]);
    let worker;
    let timeout;
    let readingDetails = false;
    try {
      const initialization = new Promise((resolve, reject) => {
        let expired = false;
        timeout = setTimeout(() => {
          expired = true;
          reject(new Error("The scan engine took too long to load. Reload the page and try again."));
        }, 60000);
        const fail = () => {
          expired = true;
          reject(new Error("The scan engine could not start. Reload the page and try again."));
        };
        engine.createWorker("eng", engine.OEM.LSTM_ONLY, {
          workerPath: new URL("worker.min.js", assetRoot).href,
          corePath: new URL("tesseract-core-lstm.js", assetRoot).href,
          langPath: assetRoot.href,
          workerBlobURL: false,
          cacheMethod: "none",
          errorHandler: fail,
          logger: ({ status, progress }) => {
            if (status === "loading language traineddata") onProgress(0.1 + 0.15 * progress);
            if (status === "recognizing text" && !readingDetails) onProgress(0.3 + 0.65 * progress);
          }
        }).then((ready) => { if (expired) ready.terminate(); else resolve(ready); }, fail);
      });
      worker = await initialization;
      clearTimeout(timeout);
      onProgress(0.3);
      await worker.setParameters({
        tessedit_pageseg_mode: engine.PSM.SINGLE_BLOCK,
        preserve_interword_spaces: "1",
        user_defined_dpi: "300"
      });
      const result = await worker.recognize(canvas, {}, {text: true, blocks: true});
      readingDetails = true;
      const text = await formatPowers(result.data, canvas, worker, engine);
      if (!text) throw new Error("No text was found. Try a closer photo in even light, or type the equation.");
      onProgress(1);
      return text;
    } finally {
      clearTimeout(timeout);
      if (worker) await worker.terminate();
      canvas.width = canvas.height = 1;
    }
  }

  window.GaltiOCR = { read };
})();
