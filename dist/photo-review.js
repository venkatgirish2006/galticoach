(function () {
  'use strict';

  const fullArea = () => ({left:0, top:0, right:1, bottom:1});
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  function isFull(area) {
    return area.left === 0 && area.top === 0 && area.right === 1 && area.bottom === 1;
  }
  function rotateArea(area) {
    return {left:1 - area.bottom, top:area.left, right:1 - area.top, bottom:area.right};
  }
  function selectionFromPoints(a, b) {
    return {
      left:clamp(Math.min(a.x, b.x), 0, 1), top:clamp(Math.min(a.y, b.y), 0, 1),
      right:clamp(Math.max(a.x, b.x), 0, 1), bottom:clamp(Math.max(a.y, b.y), 0, 1)
    };
  }
  function pixelArea(area, width, height) {
    const x = clamp(Math.floor(area.left * width + 1e-8), 0, width - 1);
    const y = clamp(Math.floor(area.top * height + 1e-8), 0, height - 1);
    return {x, y, width:clamp(Math.ceil(area.right * width - 1e-8) - x, 1, width - x),
      height:clamp(Math.ceil(area.bottom * height - 1e-8) - y, 1, height - y)};
  }
  // Draw directly from the decoded original, including when exporting a rotated region.
  function drawImage(ctx, img, turns) {
    if (turns === 1) ctx.translate(img.naturalHeight, 0);
    if (turns === 2) ctx.translate(img.naturalWidth, img.naturalHeight);
    if (turns === 3) ctx.translate(0, img.naturalWidth);
    ctx.rotate(turns * Math.PI / 2);
    ctx.drawImage(img, 0, 0);
  }
  function mount(host, {onRescan, onChange} = {}) {
    host.classList.add('photo-review');
    host.innerHTML = `
      <div class="photo-review-stage">
        <canvas role="img" aria-label="Uploaded question with its current crop"></canvas>
        <div class="photo-review-box" aria-hidden="true" hidden></div>
      </div>
      <div class="photo-review-tools" role="group" aria-label="Edit question photo">
        <button class="secondary-button" type="button" data-action="crop" aria-pressed="false">Crop question</button>
        <button class="secondary-button" type="button" data-action="rotate">Rotate 90°</button>
        <button class="text-button" type="button" data-action="reset" hidden>Reset photo</button>
      </div>
      <div class="photo-review-crop-tools" hidden>
        <p>Drag a box around one question. Include any diagram and answer choices.</p>
        <details><summary>Adjust crop edges</summary><div class="photo-review-sliders"></div></details>
      </div>
      <button type="button" class="primary-button photo-review-read" hidden>Read selected area</button>
      <span class="sr-only" role="status" aria-live="polite"></span>`;
    const stage = host.querySelector('.photo-review-stage');
    const canvas = stage.querySelector('canvas');
    const box = stage.querySelector('.photo-review-box');
    const crop = host.querySelector('[data-action="crop"]');
    const rotate = host.querySelector('[data-action="rotate"]');
    const reset = host.querySelector('[data-action="reset"]');
    const cropTools = host.querySelector('.photo-review-crop-tools');
    const sliders = host.querySelector('.photo-review-sliders');
    const details = cropTools.querySelector('details');
    const read = host.querySelector('.photo-review-read');
    const status = host.querySelector('[role="status"]');
    let source = null, area = fullArea(), turns = 0, editing = false, drag = null;

    const edges = [
      ['left','Left edge'], ['right','Right edge'], ['top','Top edge'], ['bottom','Bottom edge']
    ];
    const ranges = new Map();
    for (const [side, text] of edges) {
      const label = document.createElement('label');
      const output = document.createElement('span');
      output.className = 'photo-review-percent'; output.setAttribute('aria-hidden','true');
      const input = document.createElement('input');
      input.type = 'range'; input.dataset.edge = side; input.min = 0; input.max = 100; input.step = 1;
      label.append(document.createTextNode(text), output, input);
      sliders.append(label); ranges.set(side,{input,output});
      input.addEventListener('input', () => {
        area = {...area, [side]:Number(input.value) / 100};
        sync(); onChange?.();
      });
    }
    function sync() {
      box.hidden = !editing && isFull(area);
      for (const [side] of edges) {
        const inset = side === 'right' || side === 'bottom' ? 1 - area[side] : area[side];
        box.style[side] = (inset * 100) + '%';
        const {input,output} = ranges.get(side);
        const min = side === 'right' ? area.left : side === 'bottom' ? area.top : null;
        const max = side === 'left' ? area.right : side === 'top' ? area.bottom : null;
        input.min = min === null ? '0' : String(Math.floor(min * 100 + 0.00001) + 1);
        input.max = max === null ? '100' : String(Math.ceil(max * 100 - 0.00001) - 1);
        const percent = Math.round(area[side] * 100) + '%';
        input.value = String(Math.round(area[side] * 100));
        input.setAttribute('aria-valuetext', percent); output.textContent = percent;
      }
      stage.classList.toggle('is-editing', editing);
      crop.setAttribute('aria-pressed', String(editing));
      crop.textContent = editing ? 'Done cropping' : 'Crop question';
      cropTools.hidden = !editing;
      reset.hidden = !turns && isFull(area);
      read.textContent = isFull(area) ? 'Read photo' : 'Read selected area';
    }
    function dimensions() {
      const {naturalWidth:w, naturalHeight:h} = source.image;
      return turns % 2 ? {width:h,height:w} : {width:w,height:h};
    }
    function render() {
      const {width,height} = dimensions();
      // The preview bitmap and the OCR export have independent resolutions.
      const scale = Math.min(1, 1000 / Math.max(width, height));
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      const ctx = canvas.getContext('2d', {alpha:false});
      ctx.fillStyle = '#fff'; ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.scale(canvas.width / width, canvas.height / height);
      drawImage(ctx, source.image, turns);
      stage.style.width = Math.min(880, 300 * width / height) + 'px';
      sync();
    }
    function cancelDrag() {
      if (!drag) return;
      const {pointerId, previous} = drag;
      drag = null; area = previous;
      if (stage.hasPointerCapture(pointerId)) stage.releasePointerCapture(pointerId);
    }
    function point(event) {
      const bounds = stage.getBoundingClientRect();
      return {x:clamp((event.clientX - bounds.left) / bounds.width,0,1),
        y:clamp((event.clientY - bounds.top) / bounds.height,0,1)};
    }
    stage.addEventListener('pointerdown', event => {
      if (!editing || !source || drag || !event.isPrimary || event.button !== 0) return;
      drag = {pointerId:event.pointerId, start:point(event), previous:area};
      stage.setPointerCapture(event.pointerId);
      event.preventDefault();
    });
    stage.addEventListener('pointermove', event => {
      if (!drag || drag.pointerId !== event.pointerId) return;
      area = selectionFromPoints(drag.start, point(event)); sync();
    });
    stage.addEventListener('pointerup', event => {
      if (!drag || drag.pointerId !== event.pointerId) return;
      const candidate = selectionFromPoints(drag.start, point(event));
      const bounds = stage.getBoundingClientRect();
      const largeEnough = (candidate.right - candidate.left) * bounds.width >= 6 &&
        (candidate.bottom - candidate.top) * bounds.height >= 6;
      cancelDrag();
      if (largeEnough) {
        area = candidate; onChange?.(); status.textContent = 'Question area selected.';
      }
      sync();
    });
    stage.addEventListener('pointercancel', () => {cancelDrag();sync();});
    stage.addEventListener('lostpointercapture', event => {
      if (drag?.pointerId === event.pointerId) {cancelDrag();sync();}
    });
    crop.addEventListener('click', () => {cancelDrag();editing = !editing;sync();});
    rotate.addEventListener('click', () => {
      if (!source) return;
      cancelDrag(); turns = (turns + 1) % 4; area = rotateArea(area);
      render(); onChange?.(); status.textContent = 'Photo rotated a quarter turn clockwise.';
    });
    reset.addEventListener('click', () => {
      if (!source) return;
      cancelDrag(); turns = 0; area = fullArea(); editing = false; details.open = false;
      render(); onChange?.(); status.textContent = 'Original photo restored.';
      crop.focus();
    });
    if (onRescan) {
      read.hidden = false;
      read.addEventListener('click', onRescan);
    }
    function clear() {
      cancelDrag();
      if (source) {
        URL.revokeObjectURL(source.url);
        source.image.removeAttribute('src');
      }
      source = null; turns = 0; area = fullArea(); editing = false;
      canvas.width = canvas.height = 1;
      host.hidden = true; read.disabled = false; details.open = false; status.textContent = '';
    }
    async function preview(file) {
      clear();
      if (!file) return false;
      if (file.size > 20 * 1024 * 1024) throw new Error('Choose a photo under 20 MB.');
      const current = {file, url:URL.createObjectURL(file), image:new Image()};
      source = current;
      try {
        current.image.src = current.url;
        await current.image.decode();
        if (source !== current) return false;
        if (!current.image.naturalWidth || !current.image.naturalHeight) throw new Error('Empty image');
        render(); host.hidden = false; return true;
      } catch {
        if (source !== current) return false;
        clear();
        throw new Error('This photo could not open. Try a JPG, PNG or WebP image.');
      }
    }
    async function fileForOCR() {
      if (!source || host.hidden) throw new Error('Choose a photo to read.');
      if (isFull(area) && !turns) return source.file;
      const current = source, selection = area, rotation = turns, {width,height} = dimensions();
      const region = pixelArea(area,width,height);
      const scale = Math.min(1, 3000 / Math.max(region.width,region.height),
        Math.sqrt(5000000 / (region.width * region.height)));
      const out = document.createElement('canvas');
      out.width = Math.max(1, Math.round(region.width * scale));
      out.height = Math.max(1, Math.round(region.height * scale));
      try {
        const ctx = out.getContext('2d',{alpha:false});
        ctx.fillStyle = '#fff'; ctx.fillRect(0,0,out.width,out.height);
        ctx.imageSmoothingQuality = 'high';
        ctx.scale(out.width / region.width, out.height / region.height);
        ctx.translate(-region.x, -region.y);
        drawImage(ctx,current.image,turns);
        const blob = await new Promise(resolve => out.toBlob(resolve,'image/png'));
        if (source !== current || selection !== area || rotation !== turns) throw new Error('The photo selection changed. Read the selected area again.');
        if (!blob) throw new Error('The selected area could not be read. Try cropping the photo again.');
        const name = current.file.name?.replace(/\.[^.]*$/, '') || 'question';
        return new File([blob], name + '-selection.png', {type:'image/png'});
      } finally { out.width = out.height = 1; }
    }
    clear();
    return {preview,fileForOCR,clear,setBusy(value){read.disabled = !!value;}};
  }
  const api = {mount,rotateArea,selectionFromPoints,pixelArea};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.GaltiPhotoReview = api;
})();
