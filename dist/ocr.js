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

  function makeCanvas(width, height) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width));
    canvas.height = Math.max(1, Math.round(height));
    return canvas;
  }

  function release(canvas) {
    if (canvas) canvas.width = canvas.height = 1;
  }

  async function prepareImage(file, {region, rotation = 0}) {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      // Browser image decoding honours EXIF orientation before drawing.
      await img.decode().catch(() => {
        throw new Error("This browser could not open the photo. Choose a JPG, PNG, or WebP image.");
      });
      const box = region || {x:0, y:0, width:1, height:1};
      if (![box.x, box.y, box.width, box.height].every(Number.isFinite) ||
          box.x < 0 || box.y < 0 || box.width <= 0 || box.height <= 0 ||
          box.x + box.width > 1.000001 || box.y + box.height > 1.000001) {
        throw new Error("Select a region inside the photo.");
      }
      if (![0, 90, 180, 270].includes(rotation)) throw new Error("Turn the photo a quarter turn at a time.");
      const sw = box.width * img.naturalWidth, sh = box.height * img.naturalHeight;
      const longest = Math.max(sw, sh);
      if (!longest) throw new Error("The image has no readable pixels. Choose another photo.");
      const scale = Math.min(2, Math.max(1100 / longest, Math.min(1, 2600 / longest)),
        Math.sqrt(3500000 / (sw * sh)));
      const width = Math.max(1, Math.round(sw * scale)), height = Math.max(1, Math.round(sh * scale));
      const sideways = rotation === 90 || rotation === 270;
      const canvas = makeCanvas(sideways ? height : width, sideways ? width : height);
      const ctx = canvas.getContext("2d", {alpha:false, willReadFrequently:true});
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate(rotation * Math.PI / 180);
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, box.x * img.naturalWidth, box.y * img.naturalHeight, sw, sh,
        -width / 2, -height / 2, width, height);
      ctx.resetTransform();
      normalizeDarkBackground(ctx, canvas.width, canvas.height);
      return canvas;
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  // A dark-mode capture usually has a nearly uniform dark background. Check for
  // that signature before inverting, so a shadow on a paper photo stays a shadow.
  function normalizeDarkBackground(ctx, width, height) {
    const image = ctx.getImageData(0, 0, width, height), px = image.data;
    const hist = new Uint32Array(64), stride = Math.max(1, Math.floor(width*height/16000));
    let samples = 0;
    for (let i = 0; i < px.length; i += stride*4) {
      hist[Math.min(px[i],px[i+1],px[i+2]) >> 2]++; samples++;
    }
    let mode = 0;
    for (let i = 1; i < hist.length; i++) if (hist[i] > hist[mode]) mode = i;
    const flat = (hist[mode-1]||0) + hist[mode] + (hist[mode+1]||0);
    if (mode > 27 || flat < samples*.48) return;
    let high = 63, count = 0;
    while (high > mode && count + hist[high] < samples*.012) count += hist[high--];
    if (high - mode < 15) return;
    const floor = (mode+1)*4, span = (high+1)*4 - floor;
    for (let i = 0; i < px.length; i += 4) {
      // The weakest colour channel separates light lettering from blue or purple selection fills.
      const light = Math.min(px[i],px[i+1],px[i+2]);
      px[i] = px[i+1] = px[i+2] = 255 - Math.max(0, Math.min(255, (light-floor)*255/span));
    }
    ctx.putImageData(image, 0, 0);
  }

  // Estimate the paper colour locally from the bright end of each tile. Interpolating
  // between tiles removes slow illumination changes without a visible grid in the ink.
  function flattenLighting(canvas, enhance) {
    const ctx = canvas.getContext("2d", {willReadFrequently:true});
    const {width, height} = canvas;
    const image = ctx.getImageData(0, 0, width, height), px = image.data;
    const tile = Math.max(16, Math.round(Math.max(width, height) / 22));
    const cols = Math.ceil(width / tile), rows = Math.ceil(height / tile);
    const background = new Uint8Array(cols * rows);
    const light = i => (px[i] * 77 + px[i+1] * 150 + px[i+2] * 29) >>> 8;
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const hist = new Uint32Array(64);
        let n = 0;
        for (let y = row * tile; y < Math.min(height, (row + 1) * tile); y += 2) {
          for (let x = col * tile; x < Math.min(width, (col + 1) * tile); x += 2) {
            hist[light((width * y + x) * 4) >> 2]++; n++;
          }
        }
        let bin = 63, count = 0;
        while (bin > 0 && count + hist[bin] < n * .15) count += hist[bin--];
        background[row * cols + col] = bin * 4 + 2;
      }
    }
    const sorted = Uint8Array.from(background).sort();
    const spread = sorted[Math.floor((sorted.length - 1) * .9)] - sorted[Math.floor(sorted.length * .1)];
    const xLeft = new Uint16Array(width), xRight = new Uint16Array(width), xFrac = new Float32Array(width);
    for (let x = 0; x < width; x++) {
      const f = Math.max(0, Math.min(cols-1, x/tile-.5));
      xLeft[x] = Math.floor(f); xRight[x] = Math.min(cols-1,xLeft[x]+1); xFrac[x] = f-xLeft[x];
    }
    const ink = enhance ? null : new Uint8Array(width * height);
    for (let y = 0; y < height; y++) {
      const f = Math.max(0, Math.min(rows-1, y/tile-.5)), row = Math.floor(f);
      const top = row*cols, bottom = Math.min(rows-1,row+1)*cols, frac = f-row;
      for (let x = 0; x < width; x++) {
        const left = xLeft[x], right = xRight[x], dx = xFrac[x];
        const a = background[top+left]*(1-dx) + background[top+right]*dx;
        const b = background[bottom+left]*(1-dx) + background[bottom+right]*dx;
        const paper = a + (b-a)*frac, index = y*width + x, i = index*4;
        const depth = Math.max(0, paper - light(i) - 4);
        if (ink) ink[index] = depth > Math.max(12, paper*.12) ? 1 : 0;
        else {
          const gray = Math.max(0, 255 - depth * 700 / Math.max(55, paper));
          px[i] = px[i+1] = px[i+2] = gray;
        }
      }
    }
    if (enhance) ctx.putImageData(image, 0, 0);
    return {ink, spread};
  }

  function measurePage(canvas) {
    const factor = Math.min(1, 670 / Math.max(canvas.width, canvas.height));
    const thumb = makeCanvas(canvas.width * factor, canvas.height * factor);
    const w = thumb.width, h = thumb.height;
    thumb.getContext("2d", {willReadFrequently:true}).drawImage(canvas, 0, 0, w, h);
    const {ink, spread} = flattenLighting(thumb, false);
    release(thumb);
    // The horizontal projection is most concentrated when the printed baselines
    // line up. Exclude the outer frame so a dark desk edge does not set the angle.
    const points = [];
    for (let y = 2; y < h-2; y++) for (let x = 2; x < w-2; x++) {
      if (ink[y*w+x]) points.push(y*w+x);
    }
    if (points.length < 32 || points.length > w*h*.45) return {angle:0, spread};
    const stride = Math.max(1, Math.ceil(points.length/16000));
    function power(degrees) {
      const slope = Math.tan(degrees * Math.PI/180), pad = Math.ceil(w*.22);
      const bins = new Uint32Array(h + 2*pad + 3);
      for (let i = 0; i < points.length; i += stride) {
        const pos = points[i], x = pos % w, y = Math.floor(pos / w);
        bins[Math.round(y + (x-w/2)*slope) + pad]++;
      }
      let sum = 0;
      for (const amount of bins) sum += amount*amount;
      return sum;
    }
    const flat = power(0);
    let best = flat, angle = 0;
    for (let d = -12; d <= 12; d++) {
      const score = power(d);
      if (score > best) {best = score; angle = d;}
    }
    const coarse = angle;
    for (const delta of [-.5,-.25,.25,.5]) {
      const score = power(coarse+delta);
      if (score > best) {best = score; angle = coarse+delta;}
    }
    return {angle:best > flat*1.13 && Math.abs(angle)>=.75 ? angle : 0, spread};
  }

  function enhancedPage(original, angle) {
    // Flatten before rotating so the white canvas around a tilted page does not
    // turn a shadow at the old page edge into a dark triangular artefact.
    flattenLighting(original, true);
    if (!angle) return original;
    const rad = angle*Math.PI/180, c = Math.abs(Math.cos(rad)), s = Math.abs(Math.sin(rad));
    const w = original.width*c + original.height*s, h = original.height*c + original.width*s;
    const scale = Math.min(1, Math.sqrt(3500000/(w*h)));
    const result = makeCanvas(w*scale,h*scale);
    const ctx = result.getContext("2d", {alpha:false,willReadFrequently:true});
    ctx.fillStyle = "white"; ctx.fillRect(0,0,result.width,result.height);
    ctx.translate(result.width/2,result.height/2); ctx.scale(scale,scale); ctx.rotate(rad);
    ctx.drawImage(original,-original.width/2,-original.height/2);
    ctx.resetTransform();
    return result;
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

  // OCR boxes sometimes overlap an italic bracket, its power and the full stop.
  // Separate them at blank pixel columns before asking the digit reader.
  function inkBands(ctx, box) {
    const width = box.x1-box.x0, height = box.y1-box.y0;
    if (width < 1 || height < 1 || width*height > 160000) return [];
    const {data} = ctx.getImageData(box.x0,box.y0,width,height), bands = [];
    let band = null;
    for (let x = 0; x < width; x++) {
      let top = height, bottom = -1;
      for (let y = 0; y < height; y++) {
        const i = (y*width+x)*4;
        if (data[i]+data[i+1]+data[i+2] < 3*140) {top = Math.min(top,y); bottom=y;}
      }
      if (bottom < 0) {band=null; continue;}
      if (!band) {
        band = {x0:box.x0+x,x1:box.x0+x+1,top:box.y0+top,bottom:box.y0+bottom};
        bands.push(band);
      }
      band.x1=box.x0+x+1; band.top=Math.min(band.top,box.y0+top); band.bottom=Math.max(band.bottom,box.y0+bottom);
      band.height=band.bottom-band.top+1;
    }
    return bands;
  }

  function raisedBand(bands, previous, symbol) {
    const center = box => (box.x0+box.x1)/2;
    let best, distance = Infinity;
    for (let i=1; i<bands.length; i++) {
      const base=bands[i-1], digit=bands[i];
      if (digit.height < 5 || digit.height < base.height*.34 || digit.height > base.height*1.15 ||
          digit.top > base.top+.07*base.height || digit.bottom >= base.bottom-.32*base.height ||
          digit.x0-base.x1 > base.height*.45) continue;
      const shift = Math.abs(center(base)-center(previous))+Math.abs(center(digit)-center(symbol));
      if (shift < distance && shift < base.height*.85) {best=digit; distance=shift;}
    }
    return best;
  }

  function printedBullet(ctx, word, next) {
    if (!next || !/^[¢eoO0.·●•]$/.test(word.text)) return false;
    const {x0,x1,y0,y1} = word.bbox, w=x1-x0, h=y1-y0;
    const followingHeight = next.bbox.y1-next.bbox.y0;
    if (w < 4 || h < 4 || Math.abs(w-h) > .18*h || h > .57*followingHeight ||
        next.bbox.x0-x1 < w || y0 < next.bbox.y0 || y1 > next.bbox.y1) return false;
    const {data} = ctx.getImageData(x0,y0,w,h);
    let dark = 0;
    for (let i=0; i<data.length; i+=4) if (data[i]+data[i+1]+data[i+2] < 420) dark++;
    const coverage = dark/(w*h);
    return coverage>.65 && coverage<.89;
  }

  // Preserve a recognized, visibly raised digit. A separate character pass can also read
  // a tiny glyph misclassified as punctuation. Never substitute a digit based on context.
  async function formatPowers(data, canvas, worker, engine) {
    const text = data.text.trim();
    const lines = (data.blocks || []).flatMap(block => block.paragraphs.flatMap(para => para.lines));
    const words = lines.flatMap(line => line.words), formattedWords = [];
    const ctx = canvas.getContext("2d");
    const bullets = new Set(lines.filter(line => line.words.length>1 &&
      printedBullet(ctx, line.words[0], line.words[1])).map(line => line.words[0]));
    let output = "", cursor = 0, extraReads = 0;
    for (const word of words) {
      const at = text.indexOf(word.text, cursor);
      if (at < 0) continue;
      let symbols = word.symbols || [];
      if (symbols.map(s => s.text).join("") !== word.text) symbols = [];
      let formatted = "", bands;
      for (let i = 0; i < symbols.length; i++) {
        const symbol = symbols[i], previous = symbols[i - 1];
        let value = symbol.text;
        if (previous && /^[a-z)]$/i.test(previous.text) && /^[0-9*?'’"”]$/.test(value)) {
          bands ||= inkBands(ctx, word.bbox);
          let exponent = raisedBand(bands, previous.bbox, symbol.bbox);
          if (!exponent) {
            const base = inkBounds(ctx, previous.bbox), mark = inkBounds(ctx, symbol.bbox);
            if (base && mark && mark.bottom < base.bottom-.35*base.height &&
                mark.top < base.top-.12*base.height && mark.height <= base.height*1.15) {
              exponent = {...mark, x0:symbol.bbox.x0, x1:symbol.bbox.x1};
            }
          }
          if (exponent) {
            if (/^\d$/.test(value)) value = "^" + value;
            else if (extraReads < 5) {
              extraReads++;
              const width = exponent.x1-exponent.x0;
              const crop = makeCanvas(Math.ceil(64*width/exponent.height)+32, 90);
              const glyph = crop.getContext("2d");
              glyph.fillStyle = "#fff"; glyph.fillRect(0, 0, crop.width, crop.height);
              glyph.drawImage(canvas, exponent.x0, exponent.top, width, exponent.height,
                16, 13, crop.width-32, 64);
              const read = await worker.recognize(crop, {tessedit_pageseg_mode:engine.PSM.SINGLE_CHAR});
              release(crop);
              const digit = read.data.text.trim();
              if (/^\d$/.test(digit) && read.data.confidence >= 80) value = "^" + digit;
            }
          }
        }
        formatted += value;
      }
      const spelling = bullets.has(word) ? "•" : (formatted || word.text);
      formattedWords.push({text:spelling, confidence:word.confidence});
      output += text.slice(cursor, at) + spelling;
      cursor = at + word.text.length;
    }
    return {text:output + text.slice(cursor), words:formattedWords};
  }

  function characterize(data, {text, words}) {
    const uncertainWords = [...new Set(words.filter(w => w.confidence < 62 && w.text.trim() && w.text!=="•").map(w => w.text))].slice(0,8);
    const evidence = (text.match(/[a-z0-9]/gi) || []).length;
    return {text, confidence:data.confidence, uncertainWords, evidence};
  }

  async function recognizePhoto(file, onProgress, options) {
    if (location.protocol === "file:") throw new Error("Open the hosted app or serve it on localhost to scan a photo.");
    if (!(file instanceof Blob) || !file.size) throw new Error("Choose a photo of your equation first.");
    if (file.size > maxBytes) throw new Error("Choose a photo smaller than 20 MB.");
    onProgress(0);
    const [canvas, engine] = await Promise.all([prepareImage(file, options), loadEngine()]);
    let worker;
    let timeout;
    let readingDetails = false, passStart = .3, passSpan = .36, retryCanvas;
    try {
      const page = measurePage(canvas);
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
            if (status === "recognizing text" && !readingDetails) onProgress(passStart + passSpan * progress);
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
      async function recognize(image, segmentation) {
        readingDetails = false;
        const result = await worker.recognize(image, {tessedit_pageseg_mode:segmentation}, {text:true, blocks:true});
        readingDetails = true;
        return characterize(result.data, await formatPowers(result.data, image, worker, engine));
      }
      const standard = await recognize(canvas, engine.PSM.SINGLE_BLOCK);
      const candidates = [standard];
      if (!standard.evidence || standard.confidence < 88 || standard.uncertainWords.length || page.angle || page.spread > 34) {
        passStart = .68; passSpan = .28;
        try {
          retryCanvas = enhancedPage(canvas, page.angle);
          const improved = await recognize(retryCanvas, engine.PSM.SINGLE_BLOCK);
          candidates.push(improved);
          // Isolated printed lines can escape the block detector altogether.
          if (!standard.evidence && !improved.evidence) {
            passStart = .965; passSpan = .025;
            candidates.push(await recognize(retryCanvas, engine.PSM.SPARSE_TEXT));
          }
        } catch (error) {
          if (!standard.evidence) throw error;
          // A phone can run out of canvas memory during the optional retry.
          // Keep the first reading available for manual review.
          standard.incompleteRetry = true;
        }
      }
      const readable = candidates.filter(c => c.evidence > 0);
      if (!readable.length) throw new Error("No readable words or numbers were found. Crop to one question, turn the photo upright, or type the question.");
      function score(candidate) {
        return candidate.confidence + Math.min(6,Math.log2(candidate.evidence)) -
          2 * Math.min(4,candidate.uncertainWords.length) - (candidate.evidence<3 ? 10 : 0);
      }
      readable.sort((a,b) => score(b)-score(a));
      const best = readable[0];
      const comparable = str => str.toLowerCase().replace(/\s+/g, "").replace(/[−–—]/g,"-");
      const alternatives = [...new Set(readable.slice(1).filter(c => c.confidence >= 35 &&
        c.evidence >= Math.max(2, best.evidence*.5) && comparable(c.text)!==comparable(best.text)).map(c => c.text))];
      onProgress(1);
      return {text:best.text, confidence:best.confidence, uncertainWords:best.uncertainWords, alternatives,
        needsReview:!!best.incompleteRetry || best.confidence < 80 || !!best.uncertainWords.length || !!alternatives.length};
    } finally {
      clearTimeout(timeout);
      if (worker) await worker.terminate();
      release(canvas); release(retryCanvas);
    }
  }

  // A user can replace a photo while its worker is still reading. Keep at most
  // one WASM engine resident, even when callers request overlapping reads.
  let pending = Promise.resolve();
  function readDetailed(file, onProgress = () => {}, options = {}) {
    const result = pending.then(() => recognizePhoto(file, onProgress, options));
    pending = result.catch(() => {});
    return result;
  }

  async function read(file, onProgress, options) {
    return (await readDetailed(file, onProgress, options)).text;
  }

  window.GaltiOCR = {read, readDetailed};
})();
