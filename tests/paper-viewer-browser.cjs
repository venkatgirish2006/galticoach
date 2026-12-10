// Optional browser regression. Install playwright-core and set BROWSER_EXECUTABLE to a Chromium binary.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright-core');
const dist = path.resolve(__dirname, '../dist');

// Two tiny PDF pages put a black rectangle on opposite sides. This lets the test
// distinguish the page actually painted from the number displayed in the toolbar.
function twoPages() {
  const streams = ['0 0 50 100 re f', '50 0 50 100 re f'];
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>',
    ...streams.map((_, i) => '<< /Type /Page /Parent 2 0 R /Resources << >> /MediaBox [0 0 100 100] /Contents ' + (5+i) + ' 0 R >>'),
    ...streams.map(s => '<< /Length ' + s.length + ' >>\nstream\n' + s + '\nendstream')
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [];
  objects.forEach((obj, i) => {
    offsets.push(pdf.length);
    pdf += (i+1) + ' 0 obj\n' + obj + '\nendobj\n';
  });
  const start = pdf.length;
  pdf += 'xref\n0 7\n0000000000 65535 f \n';
  for (const offset of offsets) pdf += String(offset).padStart(10,'0') + ' 00000 n \n';
  return pdf + 'trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n' + start + '\n%%EOF\n';
}

test('the phone paper pane repaints the new page after it was changed while hidden', {timeout:30000}, async t => {
  const index = (await fs.readFile(path.join(dist, 'index.html'), 'utf8'))
    .replace(/<script\b[^>]*>.*?<\/script>/gs, '').replace(/<link\b[^>]+>/g, '');
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/') return res.writeHead(200, {'Content-Type':'text/html'}).end(index);
    if (url.pathname === '/test.pdf') return res.writeHead(200, {'Content-Type':'application/pdf'}).end(twoPages());
    const file = path.resolve(dist, '.' + url.pathname);
    if (!file.startsWith(dist + path.sep)) return res.writeHead(403).end();
    const types = {'.js':'text/javascript', '.mjs':'text/javascript', '.wasm':'application/wasm'};
    try {
      const bytes = await fs.readFile(file);
      res.writeHead(200, {'Content-Type':types[path.extname(file)] || 'application/octet-stream'}).end(bytes);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => { server.closeAllConnections(); server.close(); });
  const browser = await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE});
  t.after(() => browser.close());
  const page = await browser.newPage({viewport:{width:320,height:740},hasTouch:true,isMobile:true});
  await page.goto('http://127.0.0.1:' + server.address().port);
  await page.evaluate(() => document.body.replaceChildren(document.getElementById('gate-pdf')));
  await page.addScriptTag({url:'/paper-viewer.js'});
  await page.evaluate(() => window.GaltiPaperViewer.show('/test.pdf', 1));
  const painted = n => page.waitForFunction(expected => document.getElementById('paper-canvas').dataset.page === String(expected), n, {timeout:5000});
  const leftPixel = () => page.locator('#paper-canvas').evaluate(c => c.getContext('2d').getImageData(c.width/4,c.height/2,1,1).data[0]);
  await painted(1);
  assert.ok(await leftPixel() < 32);
  await page.locator('#gate-pdf').evaluate(el => { el.hidden = true; });
  await page.evaluate(() => window.GaltiPaperViewer.show('/test.pdf', 2));
  assert.equal(await page.locator('#paper-page').inputValue(), '2');
  // The width after reopening is identical to its previous visible width.
  await page.locator('#gate-pdf').evaluate(el => { el.hidden = false; });
  await painted(2);
  assert.ok(await leftPixel() > 220);
});
