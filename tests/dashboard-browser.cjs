// Optional integration checks. Install playwright-core and set BROWSER_EXECUTABLE to Chromium.
const assert = require('node:assert/strict');
const { before, after, test } = require('node:test');
const { readFile } = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright-core');
const bank = require('../dist/daily-bank.js');

const dist = path.resolve(__dirname, '../dist');
const types = {
  '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8',
  '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml',
};

// Mount at the same subpath as GitHub Pages. A root-relative asset path should fail here.
const prefix = '/galticoach/';
const server = http.createServer(async (request, response) => {
  const { pathname } = new URL(request.url, 'http://localhost');
  if (!pathname.startsWith(prefix)) return response.writeHead(404).end();
  const name = pathname.slice(prefix.length) || 'index.html';
  if (name === 'paper-service.json') {
    return response.writeHead(200, { 'Content-Type': 'application/json' })
      .end('{"staticPapers":true}');
  }
  const file = path.resolve(dist, name);
  if (!file.startsWith(dist + path.sep)) return response.writeHead(403).end();
  try {
    const contents = await readFile(file);
    response.writeHead(200, { 'Content-Type': types[path.extname(name)] || 'application/octet-stream' });
    response.end(contents);
  } catch {
    response.writeHead(404).end();
  }
});

let browser, base;
before(async () => {
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  base = 'http://127.0.0.1:' + server.address().port + prefix;
  browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE, headless: true });
});
after(async () => {
  await browser?.close();
  server.closeAllConnections();
  server.close();
});

async function open(t, mobile = false) {
  const page = await browser.newPage({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1366, height: 900 },
    isMobile: mobile, hasTouch: mobile,
  });
  page.setDefaultTimeout(8000);
  const errors = new Set();
  page.on('pageerror', error => errors.add(error.message));
  page.on('response', response => {
    if (response.status() >= 400) errors.add(response.status() + ' ' + response.url());
  });
  t.after(async () => {
    await page.close();
    assert.deepEqual([...errors], [], 'the page should not raise script or resource errors');
  });
  await page.goto(base);
  await page.locator('#gc-start').waitFor();
  return page;
}

async function panel(page, section, hash) {
  await page.locator('#' + section + '-panel').waitFor();
  assert.equal(new URL(page.url()).hash, hash);
  assert.equal(await page.locator('[role="tab"][aria-selected="true"]').getAttribute('id'), section + '-tab');
}

async function question(page) {
  const prompt = await page.locator('#gc-round .gc-question').textContent();
  const item = bank.find(row => row.question === prompt);
  assert.ok(item, 'the displayed question comes from the practice bank');
  assert.equal(await page.locator('.gc-option').count(), 4);
  return item;
}

async function answer(page, item, pick) {
  await page.locator('.gc-option').nth(pick).click();
  assert.equal(await page.locator('.gc-option:disabled').count(), 4);
  assert.equal(await page.locator('#gc-explanation p').textContent(), item.explanation);
  assert.equal(await page.locator('.gc-option.hit span:nth-child(2)').textContent(), item.choices[item.answer]);
}

test('daily quiz resumes after reload and exit, then retries only the missed question', {
  timeout: 45000,
}, async t => {
  const page = await open(t);
  const round = page.locator('#gc-round');
  await page.locator('#gc-start').click();
  await panel(page, 'home', '#daily');
  const missed = await question(page);
  const wrong = (missed.answer + 1) % 4;
  await answer(page, missed, wrong);
  await page.reload();
  assert.equal((await question(page)).id, missed.id);
  assert.equal(await page.locator('.gc-option.miss span:nth-child(2)').textContent(), missed.choices[wrong]);
  assert.equal(await page.locator('.gc-option:disabled').count(), 4);
  await page.locator('#gc-next').click();

  const second = await question(page);
  await round.getByRole('button', { name: 'Save & exit' }).click();
  assert.equal(await page.locator('#gc-total').textContent(), '1');
  assert.equal(await page.locator('#gc-count').textContent(), '1');
  await page.reload();
  assert.match(await page.locator('#gc-start').textContent(), /Resume quiz/);
  await page.locator('#gc-start').click();
  assert.equal((await question(page)).id, second.id);

  const seen = new Set([missed.id]);
  for (let i = 1; i < 5; i++) {
    const item = await question(page);
    assert.ok(!seen.has(item.id), 'a round should not repeat questions');
    seen.add(item.id);
    await answer(page, item, item.answer);
    await page.locator('#gc-next').click();
  }
  assert.match(await round.locator('.gc-result-title').textContent(), /4 out of 5/);
  await round.getByRole('button', { name: 'Dashboard' }).click();
  assert.equal(await page.locator('#gc-accuracy').textContent(), '80%');
  await page.locator('#gc-open-review').click();
  const review = page.locator('#gc-dialog');
  assert.equal(await review.locator('.gc-entry').count(), 1);
  await review.locator('summary').click();
  assert.ok((await review.locator('.gc-incorrect').textContent()).includes(missed.choices[wrong]));
  assert.ok((await review.locator('.gc-right').textContent()).includes(missed.choices[missed.answer]));
  await review.getByRole('button', { name: 'Retry mistakes' }).click();
  assert.equal((await question(page)).id, missed.id);
  await answer(page, missed, missed.answer);
  await page.locator('#gc-next').click();
  assert.match(await round.locator('.gc-result-title').textContent(), /1 out of 1/);
  await round.getByRole('button', { name: 'Dashboard' }).click();
  await page.reload();
  assert.equal(await page.locator('#gc-count').textContent(), '0');
  assert.equal(await page.locator('#gc-total').textContent(), '6');
  await page.locator('#gc-open-review').click();
  assert.equal(await review.locator('.gc-entry').count(), 0);
  assert.match(await review.innerText(), /No outstanding mistakes/);
});

test('a saved worked answer and note survive reload on mobile and can be filtered and removed', {
  timeout: 30000,
}, async t => {
  const page = await open(t, true);
  const note = 'Divide both sides by two.';
  await page.locator('[data-section="scan"]').click();
  await panel(page, 'scan', '#scan');
  await page.locator('#question-text').fill('2x + 5 = 17');
  await page.locator('#solve-submit').click();
  await page.getByRole('button', { name: 'Save solution', exact: true }).click();
  assert.equal(await page.locator('#saved-count').textContent(), '1');
  await page.locator('#open-saved').click();
  const dialog = page.getByRole('dialog', { name: 'Saved solutions' });
  await dialog.locator('summary').click();
  assert.match(await dialog.locator('.sn-answer').textContent(), /x\s*=\s*6/);
  await dialog.getByRole('textbox', { name: 'Personal note' }).fill(note);
  await page.reload();
  await page.locator('#open-saved').click();
  await dialog.getByRole('searchbox').fill('divide 17');
  await dialog.getByRole('combobox').selectOption('biology');
  assert.equal(await dialog.locator('summary').count(), 0);
  await dialog.getByRole('combobox').selectOption('maths');
  await dialog.locator('summary').click();
  assert.equal(await dialog.getByRole('textbox', { name: 'Personal note' }).inputValue(), note);
  assert.equal(await dialog.locator('.sn-list').evaluate(el => el.scrollWidth - el.clientWidth), 0);
  page.once('dialog', confirmation => confirmation.accept());
  await dialog.getByRole('button', { name: 'Remove' }).click();
  assert.equal(await dialog.locator('summary').count(), 0);
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#saved-count').isVisible(), false);
});

test('the algebra handoff, exam tools and refresh all open the selected activity', {
  timeout: 30000,
}, async t => {
  const page = await open(t, true);
  await page.locator('#scan-tab').click();
  await page.locator('#question-text').fill('2x + 5 = 17');
  await page.locator('#practise-question').click();
  await panel(page, 'practice', '#algebra');
  await page.reload();
  await panel(page, 'practice', '#algebra');
  assert.equal(await page.locator('#current-equation').textContent(), '2x + 5 = 17');
  await page.locator('#gate-tab').click();
  await page.locator('#gate-panel:not(.gate-loading)').waitFor();
  await panel(page, 'gate', '#gate');
  await page.locator('#gate-class-activity').click();
  await page.locator('#gate-class select').first().waitFor();
  await panel(page, 'gate', '#gate-2027-class');
  await page.locator('#past-tab').click();
  await panel(page, 'past', '#past-papers');
  await page.locator('#neet-tab').click();
  await page.locator('#neet-practice-tab').click();
  await panel(page, 'neet', '#neet-beginner');
  await page.locator('#scan-tab').click();
  await page.reload();
  await panel(page, 'scan', '#scan');
  await page.goBack();
  await panel(page, 'neet', '#neet-beginner');
  await page.locator('#home-tab').click();
  await panel(page, 'home', '#home');
  await page.locator('#gc-start').waitFor();
});

test('customising a quiz honours the subject and difficulty throughout keyboard practice', {
  timeout: 30000,
}, async t => {
  const page = await open(t);
  await page.locator('#gc-replace').click();
  const form = page.getByRole('dialog', { name: 'Customise your quiz' });
  await form.getByRole('combobox').selectOption('chemistry');
  await form.getByRole('radio', { name: /Advanced/ }).check();
  await form.getByRole('button', { name: 'Start five questions' }).click();

  for (let i = 0; i < 5; i++) {
    const item = await question(page);
    assert.equal(item.subject, 'chemistry');
    assert.equal(item.difficulty, 'advanced');
    await page.keyboard.press(String(item.answer + 1));
    await page.locator('#gc-explanation.hit').waitFor();
    await page.keyboard.press('Enter');
  }
  assert.match(await page.locator('.gc-result-title').textContent(), /5 out of 5/);
});
