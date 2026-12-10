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
  // These two fixtures are generated printed pages with a sloping baseline,
  // broad shadow and JPEG compression. The first has two lines of prose.
  for (const [name, expected] of [
    ["shadowed-words", "Three notebooks cost 90 rupees. What is the cost of five notebooks?"],
    ["shadowed-equation", "Solve 5x - 12 = 38"]
  ]) {
    await page.locator("#paper").setInputFiles(path.join(__dirname, "ocr-fixtures", name + ".jpg"));
    const result = await page.evaluate(() => GaltiOCR.readDetailed(document.querySelector("#paper").files[0]));
    assert.equal(result.text.replace(/\s+/g, " "), expected, name);
    assert.ok(result.confidence >= 0 && result.confidence <= 100);
    assert.ok(Array.isArray(result.uncertainWords) && Array.isArray(result.alternatives));
    assert.equal(typeof result.needsReview, "boolean");
  }

  const darkScreen = await page.evaluate(async () => {
    // Authored dark-theme screenshot with a blue selection and a separately typeset exponent.
    const canvas = document.createElement("canvas");
    canvas.width = 910; canvas.height = 170;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#24262b"; ctx.fillRect(0, 0, 910, 170);
    ctx.font = "32px Arial";
    const label = "Exercise: Expand";
    const labelWidth = ctx.measureText(label).width;
    ctx.fillStyle = "#2245b1"; ctx.fillRect(22, 34, labelWidth+8, 39);
    ctx.fillStyle = "#f0f1f4"; ctx.fillText(label, 26, 65);
    ctx.font = "italic 36px Times New Roman";
    const expression = "(4x + 3y)", x = labelWidth+43;
    ctx.fillText(expression, x, 65);
    const powerX = x+ctx.measureText(expression).width+2;
    ctx.font = "22px Times New Roman"; ctx.fillText("2", powerX, 48);
    ctx.font = "32px Times New Roman"; ctx.fillText(".", powerX+13, 65);
    ctx.font = "28px Arial"; ctx.fillText("Use the square identity.", 54, 135);
    const blob = await new Promise(resolve => canvas.toBlob(resolve));
    return Promise.all([GaltiOCR.read(blob), GaltiOCR.read(blob, undefined, {region:{x:.015,y:.1,width:.61,height:.4}})]);
  });
  for (const reading of darkScreen) {
    assert.match(reading.replace(/\s+/g,""), /^Exercise:Expand\(4x\+3y\)\^2/);
  }

  const cropped = await page.evaluate(async () => {
    const canvas = document.createElement("canvas");
    canvas.width = 400; canvas.height = 900;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "white"; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.translate(400, 0); ctx.rotate(Math.PI / 2); // photo held sideways
    ctx.fillStyle = "#101010"; ctx.font = "32px Arial";
    ctx.fillText("Solve 1 + 1.", 32, 80);
    ctx.fillText("A bus travels 120 km in 3 hours.", 32, 270);
    ctx.fillText("What is its average speed?", 32, 320);
    const blob = await new Promise(resolve => canvas.toBlob(resolve));
    return GaltiOCR.readDetailed(blob, undefined, {region:{x:0,y:0,width:.5,height:1}, rotation:270});
  });
  assert.equal(cropped.text.replace(/\s+/g," "), "A bus travels 120 km in 3 hours. What is its average speed?");
  assert.deepEqual(thirdParty, []);
  assert.ok(requests.every((req) => req.method === "GET"));
  for (const asset of ["tesseract.min.js", "worker.min.js", "tesseract-core-lstm.wasm", "eng.traineddata.gz"]) {
    assert.ok(requests.some((req) => req.url.endsWith("/" + asset)), "Expected a local request for " + asset);
  }
});
