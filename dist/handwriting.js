/* Local, opt-in transcription of a single cropped line with PaddleOCR. */
(() => {
  'use strict';
  const inWorker = typeof document === 'undefined';
  const scriptURL = inWorker ? self.location.href : document.currentScript.src;
  const assets = new URL('vendor/handwriting/', scriptURL).href;
  const lineHeight = 48;
  const cropMessage = 'Crop closely around one horizontal line of handwriting, then read it again.';
  const loadMessage = 'The handwriting model could not load. Check your connection and try again, or edit the question by hand.';

  async function loadEngine() {
    const [ort, dictionary] = await Promise.all([
      import(assets + 'ort.wasm.min.mjs'),
      fetch(assets + 'characters.json').then(response => {
        if (!response.ok) throw new Error(loadMessage);
        return response.json();
      })
    ]);
    ort.env.wasm.numThreads = 1;
    ort.env.wasm.wasmPaths = assets;
    const session = await ort.InferenceSession.create(assets + 'en-ppocrv5-mobile.onnx', {
      executionProviders: ['wasm'], logSeverityLevel: 3
    });
    return { ort, dictionary, session };
  }

  async function transcribe({ ort, dictionary, session }, pixels, width) {
    const tensor = new ort.Tensor('float32', pixels, [1, 3, lineHeight, width]);
    let output;
    try {
      output = (await session.run({ [session.inputNames[0]]: tensor }))[session.outputNames[0]];
      const [, steps, classes] = output.dims;
      if (classes !== dictionary.length) throw new Error(loadMessage);
      let text = '', previous = 0, total = 0, count = 0;
      for (let t = 0; t < steps; t++) {
        const offset = t * classes;
        let best = 0;
        for (let c = 1; c < classes; c++) {
          if (output.data[offset + c] > output.data[offset + best]) best = c;
        }
        if (best !== 0 && best !== previous) {
          text += dictionary[best];
          total += output.data[offset + best];
          count++;
        }
        previous = best;
      }
      text = text.trim();
      if (!text) throw new Error('No handwriting was readable. Try a sharper crop, or type the question.');
      return { text, confidence: Math.round(100 * total / count), needsReview: true };
    } finally {
      tensor.dispose();
      output?.dispose();
    }
  }

  if (inWorker) {
    let engine, queue = Promise.resolve();
    self.onmessage = ({ data: { id, pixels, width } }) => {
      queue = queue.then(async () => {
        try {
          if (!engine) {
            self.postMessage({ id, status: 'Loading the handwriting model…' });
            engine = await loadEngine();
          }
          self.postMessage({ id, status: 'Reading this line on your device…' });
          const result = await transcribe(engine, pixels, width);
          self.postMessage({ id, result });
        } catch (error) {
          self.postMessage({ id, error: engine ? error.message : loadMessage, reset: !engine });
        }
      });
    };
    return;
  }

  function canvas(width, height) {
    const element = document.createElement('canvas');
    element.width = width;
    element.height = height;
    const context = element.getContext('2d', { willReadFrequently: true });
    context.fillStyle = 'white';
    context.fillRect(0, 0, width, height);
    return context;
  }

  // Check ink bands before downloading the model. A substantial blank band
  // between two rows of ink suggests separate lines or a stacked fraction.
  function checkInk(context) {
    const { width, height } = context.canvas;
    const { data } = context.getImageData(0, 0, width, height);
    const histogram = new Uint32Array(256);
    const gray = new Uint8Array(width * height);
    for (let i = 0; i < gray.length; i++) {
      const j = i * 4;
      gray[i] = (data[j] + 2 * data[j + 1] + data[j + 2]) >> 2;
      histogram[gray[i]]++;
    }
    function percentile(fraction) {
      let sum = 0;
      for (let value = 0; value < 256; value++) {
        sum += histogram[value];
        if (sum >= gray.length * fraction) return value;
      }
      return 255;
    }
    const light = percentile(.85), dark = percentile(.005);
    const clearMessage = 'The writing is too faint to read. Crop closer or use a clearer photo.';
    if (light - dark < 22) throw new Error(clearMessage);
    const threshold = light - (light - dark) * .45;
    const rows = new Uint32Array(height);
    let first = height, last = -1;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (gray[y * width + x] < threshold) rows[y]++;
      }
      if (rows[y] >= Math.max(2, width * .002)) {
        first = Math.min(y, first);
        last = y;
      } else {
        rows[y] = 0;
      }
    }
    const span = last - first + 1;
    if (span < 5) throw new Error(clearMessage);
    let blankRows = 0;
    for (let y = first; y <= last; y++) {
      if (!rows[y]) {
        blankRows++;
      } else {
        if (blankRows >= Math.max(3, span * .09) &&
            y - blankRows - first >= span * .18 && last - y >= span * .18) {
          throw new Error('This crop appears to contain separate lines. ' + cropMessage);
        }
        blankRows = 0;
      }
    }
    const margin = Math.max(2, Math.round(span * .16));
    return [Math.max(0, first - margin), Math.min(height, last + margin + 1)];
  }

  async function prepareLine(file) {
    if (!(file instanceof Blob) || !file.size) throw new Error('Choose a photo of a handwritten line first.');
    if (file.size > 20 * 1024 * 1024) throw new Error('Choose a photo smaller than 20 MB.');
    const image = new Image();
    const url = URL.createObjectURL(file);
    try {
      image.src = url;
      try { await image.decode(); }
      catch { throw new Error('This photo could not be opened. Try a JPEG or PNG.'); }
      const ratio = image.naturalWidth / image.naturalHeight;
      if (ratio < 1.25 || ratio > 65 || image.naturalHeight < 12) throw new Error(cropMessage);
      const scale = Math.min(1, 1440 / image.naturalWidth, 240 / image.naturalHeight);
      const width = Math.round(image.naturalWidth * scale), height = Math.round(image.naturalHeight * scale);
      const check = canvas(width, height);
      check.drawImage(image, 0, 0, width, height);
      const [top, bottom] = checkInk(check);
      const cropTop = top / scale, cropHeight = (bottom - top) / scale;
      const contentWidth = Math.ceil(lineHeight * image.naturalWidth / cropHeight);
      if (contentWidth > 3200) throw new Error('The line is too long. Crop to a shorter expression and read it again.');
      const context = canvas(contentWidth, lineHeight);
      context.drawImage(image, 0, cropTop, image.naturalWidth, cropHeight, 0, 0, contentWidth, lineHeight);
      const rgba = context.getImageData(0, 0, contentWidth, lineHeight).data;
      const paddedWidth = Math.max(320, contentWidth), plane = paddedWidth * lineHeight;
      const pixels = new Float32Array(3 * plane);
      for (let y = 0; y < lineHeight; y++) {
        for (let x = 0; x < contentWidth; x++) {
          const src = (y * contentWidth + x) * 4, dest = y * paddedWidth + x;
          pixels[dest] = rgba[src + 2] / 127.5 - 1;
          pixels[plane + dest] = rgba[src + 1] / 127.5 - 1;
          pixels[2 * plane + dest] = rgba[src] / 127.5 - 1;
        }
      }
      return { pixels, width: paddedWidth };
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  let worker, nextID = 0;
  const pending = new Map();
  function stopWorker(message) {
    worker?.terminate();
    worker = null;
    for (const job of pending.values()) job.reject(new Error(message));
    pending.clear();
  }
  function getWorker() {
    if (worker) return worker;
    worker = new Worker(scriptURL, { type: 'module', name: 'GaltiCoach handwriting' });
    worker.onerror = () => stopWorker(loadMessage);
    worker.onmessage = ({ data }) => {
      if (data.reset) return stopWorker(data.error);
      const job = pending.get(data.id);
      if (!job) return;
      if (data.status) return job.progress(data.status);
      pending.delete(data.id);
      if (data.error) job.reject(new Error(data.error));
      else job.resolve(data.result);
    };
    return worker;
  }
  async function read(file, progress = () => {}) {
    progress('Checking the handwritten line…');
    const { pixels, width } = await prepareLine(file);
    let target;
    try { target = getWorker(); }
    catch { throw new Error('Your browser could not start the handwriting reader. Try the regular photo reader or type the line.'); }
    const id = ++nextID;
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject, progress });
      try { target.postMessage({ id, pixels, width }, [pixels.buffer]); }
      catch { stopWorker('The handwriting reader was interrupted. Try reading the line again.'); }
    });
  }
  window.GaltiHandwriting = { read };
})();
