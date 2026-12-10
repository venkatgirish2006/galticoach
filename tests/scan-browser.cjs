// Optional real-browser test: install playwright-core and set BROWSER_EXECUTABLE to a Chromium binary.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const http = require("node:http");
const path = require("node:path");
const { chromium } = require("playwright-core");
const dist = path.resolve(__dirname, "../dist");
const headers = {
  ".js": "text/javascript", ".wasm": "application/wasm", ".gz": "application/octet-stream"
};

test("reads printed maths from a file input using same-origin assets only", { timeout: 90000 }, async (t) => {
  const requests = [];
  const server = http.createServer(async (req, res) => {
    requests.push({ method: req.method, url: req.url });
    if (req.url === "/") {
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.setHeader("Content-Security-Policy",
        "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; img-src 'self' blob: data:; connect-src 'self'");
      res.end('<!doctype html><input type="file" id="paper"><script src="ocr.js"></script>');
      return;
    }
    const target = path.resolve(dist, "." + new URL(req.url, "http://localhost").pathname);
    if (!target.startsWith(dist + path.sep)) { res.writeHead(403).end(); return; }
    try {
      res.setHeader("Content-Type", headers[path.extname(target)] || "application/octet-stream");
      res.end(await fs.readFile(target));
    } catch { res.writeHead(404).end(); }
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const origin = "http://127.0.0.1:" + server.address().port;
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE, headless: true });
  t.after(() => browser.close());
  const page = await browser.newPage();
  const thirdParty = [];
  page.context().on("request", (req) => {
    if (/^https?:/.test(req.url()) && new URL(req.url()).origin !== origin) thirdParty.push(req.url());
  });
  await page.goto(origin);
  // Generate a known printed question on a high-contrast paper image without an image dependency.
  const base64 = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 850; canvas.height = 180;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, 850, 180);
    ctx.fillStyle = "#121212"; ctx.font = "52px Arial"; ctx.fillText("3(x + 4) = 21", 55, 110);
    return canvas.toDataURL("image/png").split(",")[1];
  });
  await page.locator("#paper").setInputFiles({name: "question.png", mimeType: "image/png", buffer: Buffer.from(base64, "base64")});
  const text = await page.evaluate(() => GaltiOCR.read(document.querySelector("#paper").files[0]));
  assert.equal(text.replace(/\s/g, ""), "3(x+4)=21");
  console.log("Recognized printed input:", text);
  const photographedQuestions = {
    linear: "solve2x+8=20",
    quadratic: "solvex^2-5x+6=0",
    derivative: "differentiate2x^3+4x",
    integral: "integrate4x+2from0to3"
  };
  for (const [name, expected] of Object.entries(photographedQuestions)) {
    await page.locator("#paper").setInputFiles(path.join(__dirname, "ocr-fixtures", name + ".jpg"));
    const read = await page.evaluate(() => GaltiOCR.read(document.querySelector("#paper").files[0]));
    const normalized = read.toLowerCase().replace(/\s/g, "").replace(/[−–—]/g, "-");
    assert.equal(normalized, expected, name);
    console.log(name, "=>", read);
  }
  assert.deepEqual(thirdParty, []);
  assert.ok(requests.every((req) => req.method === "GET"));
  for (const asset of ["tesseract.min.js", "worker.min.js", "tesseract-core-lstm.wasm", "eng.traineddata.gz"]) {
    assert.ok(requests.some((req) => req.url.endsWith("/" + asset)), "Expected a local request for " + asset);
  }
});
