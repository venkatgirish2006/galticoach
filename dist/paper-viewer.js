(() => {
  'use strict';

  const assetRoot = new URL('vendor/pdfjs/', document.baseURI);
  let library;

  function loadLibrary() {
    if (!library) {
      library = import(new URL('pdf.min.mjs', assetRoot).href)
        .then(pdfjs => {
          pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdf.worker.min.mjs', assetRoot).href;
          return pdfjs;
        })
        .catch(error => {
          library = null;
          throw error;
        });
    }
    return library;
  }

  function createReader(get) {
    const canvas = get('paper-canvas');
    const surface = get('paper-surface');
    const pageInput = get('paper-page');
    const total = get('paper-count');
    const previous = get('paper-prev');
    const next = get('paper-next');
    const zoom = get('paper-zoom');
    const status = get('paper-status');
    const retry = get('paper-retry');
    const accessibleText = get('paper-text');
    const textView = get('paper-text-view');
    let current;

    function controls() {
      const last = current?.pdf?.numPages || 0;
      const page = current?.page || 1;
      get('paper-controls').hidden = !last;
      previous.disabled = !last || page <= 1;
      next.disabled = !last || page >= last;
      pageInput.disabled = zoom.disabled = !last;
      pageInput.value = last ? String(page) : '';
      pageInput.max = String(last || 1);
      total.textContent = last ? 'of ' + last : '';
    }

    function clearCanvas() {
      canvas.hidden = true;
      canvas.width = canvas.height = 1;
      delete canvas.dataset.page;
      delete canvas.dataset.source;
      accessibleText.textContent = '';
      textView.hidden = true;
    }

    function clear(message = '') {
      const old = current;
      current = null;
      old?.painting?.cancel();
      if (old?.loading) {
        // PDF.js can finish its worker handshake after a rapid paper change.
        // Release a starting document once that handshake settles.
        const dispose = () => old.loading.destroy();
        (old.pdf ? dispose() : old.loading.promise.then(dispose,dispose)).catch(() => {});
      }
      clearCanvas();
      status.textContent = message;
      retry.hidden = true;
      controls();
    }

    function pageWidth() {
      const style = getComputedStyle(surface);
      return Math.floor(surface.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight));
    }

    function failed() {
      clearCanvas();
      status.textContent = 'This page could not be displayed. Retry the preview, open the paper, or download the PDF.';
      retry.hidden = false;
    }

    async function readPageText(page, session, revision) {
      try {
        const content = await page.getTextContent();
        if (current !== session || revision !== session.revision) return;
        const text = content.items.map(item => item.str ? item.str + (item.hasEOL ? '\n' : ' ') : '').join('').trim();
        accessibleText.textContent = text;
        textView.hidden = !text;
      } catch {
        // Image-only pages and pages without a text layer remain available visually.
      }
    }

    async function draw(session) {
      if (current !== session || !session.pdf) return;
      const width = pageWidth();
      const revision = ++session.revision;
      session.painting?.cancel();
      session.painting = null;
      if (width <= 0) {
        // A phone's answer sheet hides the paper. Repaint the requested page when it opens again.
        session.layoutWidth = 0;
        if (Number(canvas.dataset.page) !== session.page) clearCanvas();
        return;
      }
      session.layoutWidth = width;
      const number = session.page;
      const scale = Number(zoom.value) || 1;
      const changedPage = canvas.dataset.source !== session.url || Number(canvas.dataset.page) !== number;
      if (changedPage) {
        clearCanvas();
        surface.scrollTop = 0;
        surface.scrollLeft = 0;
      }
      retry.hidden = true;
      status.textContent = 'Loading page ' + number + '…';
      try {
        const page = await session.pdf.getPage(number);
        if (current !== session || revision !== session.revision) return;
        const base = page.getViewport({scale: 1});
        const viewport = page.getViewport({scale: width * scale / base.width});
        // Limit backing-store memory on small devices and for unusually large pages.
        const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(6000000 / (viewport.width * viewport.height)));
        const buffer = document.createElement('canvas');
        buffer.width = Math.max(1, Math.round(viewport.width * ratio));
        buffer.height = Math.max(1, Math.round(viewport.height * ratio));
        const task = page.render({
          canvas: buffer, viewport, background: 'white',
          transform: [buffer.width / viewport.width, 0, 0, buffer.height / viewport.height, 0, 0]
        });
        session.painting = task;
        await task.promise;
        if (current !== session || revision !== session.revision) return;
        canvas.width = buffer.width;
        canvas.height = buffer.height;
        canvas.getContext('2d', {alpha:false}).drawImage(buffer, 0, 0);
        buffer.width = buffer.height = 1;
        canvas.style.width = Math.round(viewport.width) + 'px';
        canvas.style.height = Math.round(viewport.height) + 'px';
        canvas.dataset.source = session.url;
        canvas.dataset.page = String(number);
        canvas.setAttribute('aria-label', 'Question paper, page ' + number + ' of ' + session.pdf.numPages);
        canvas.hidden = false;
        status.textContent = '';
        void readPageText(page, session, revision);
      } catch {
        if (current === session && revision === session.revision) failed();
      } finally {
        if (current === session && revision === session.revision) session.painting = null;
      }
    }

    function navigate(page, force = false) {
      if (!current?.pdf) return;
      const selected = Math.min(current.pdf.numPages, Math.max(1, page));
      const changed = current.page !== selected;
      current.page = selected;
      controls();
      if (force || changed || (!current.painting && (canvas.hidden || Number(canvas.dataset.page) !== selected))) void draw(current);
    }

    async function open(session) {
      try {
        const pdfjs = await loadLibrary();
        if (current !== session) return;
        const loading = pdfjs.getDocument({
          url: session.url, isEvalSupported: false,
          cMapUrl: new URL('cmaps/', assetRoot).href, cMapPacked: true,
          standardFontDataUrl: new URL('standard_fonts/', assetRoot).href,
          wasmUrl: new URL('wasm/', assetRoot).href, iccUrl: new URL('iccs/', assetRoot).href
        });
        session.loading = loading;
        const pdf = await loading.promise;
        if (current !== session) return;
        session.pdf = pdf;
        navigate(session.page, true);
      } catch {
        if (current === session) failed();
      }
    }

    function show(url, page = 1) {
      if (!url) { clear(); return; }
      const number = Number.isInteger(Number(page)) && Number(page) > 0 ? Number(page) : 1;
      if (current?.url === url) {
        if (current.pdf) navigate(number);
        else current.page = number;
        return;
      }
      clear();
      current = {url, page: number, revision: 0, pdf: null, loading: null, painting: null, layoutWidth: 0};
      status.textContent = 'Loading question paper…';
      void open(current);
    }

    previous.addEventListener('click', () => navigate(current.page - 1));
    next.addEventListener('click', () => navigate(current.page + 1));
    function jump() {
      if (!current?.pdf) return;
      const page = pageInput.valueAsNumber;
      if (!Number.isInteger(page) || page < 1 || page > current.pdf.numPages) {
        controls();
        status.textContent = 'Enter a page from 1 to ' + current.pdf.numPages + '.';
        return;
      }
      navigate(page);
    }
    pageInput.addEventListener('change', jump);
    pageInput.addEventListener('keydown', event => {
      if (event.key === 'Enter') { event.preventDefault(); jump(); }
    });
    zoom.addEventListener('change', () => { if (current?.pdf) void draw(current); });
    retry.addEventListener('click', () => {
      if (!current) return;
      const {url, page} = current;
      clear();
      show(url, page);
    });
    function resize() {
      if (current?.pdf && pageWidth() !== current.layoutWidth) void draw(current);
    }
    if (typeof ResizeObserver === 'function') new ResizeObserver(resize).observe(surface);
    else window.addEventListener('resize', resize);
    controls();
    return {show, clear};
  }

  const template = document.getElementById('gate-pdf').cloneNode(true);
  window.GaltiPaperViewer = createReader(id => document.getElementById(id));

  // Each workspace has its own PDF task, zoom level and accessible controls.
  function extraReader(prefix, hostId) {
    let reader;
    return {
      show(url, page) {
        if (!reader) {
          const host = document.getElementById(hostId);
          if (!host) return;
          const panel = template.cloneNode(true);
          panel.id = prefix + 'pdf';
          for (const control of panel.querySelectorAll('[id]')) control.id = prefix + control.id;
          for (const label of panel.querySelectorAll('[for]')) label.htmlFor = prefix + label.htmlFor;
          host.replaceChildren(panel);
          reader = createReader(id => document.getElementById(prefix + id));
        }
        reader.show(url, page);
      },
      clear(message) { reader?.clear(message); }
    };
  }
  window.GaltiNeetReader = extraReader('neet-', 'neet-reader-host');
  window.GaltiDailyReader = extraReader('gd-', 'gd-reader');
})();
