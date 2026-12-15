// Run against an actual Pages build. Does not require a remote account or saved user data.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { create } = require('../dist/gate-daily-model.js');
const base = process.env.GALTICOACH_URL;
const options = {
  skip: base ? false : 'Set GALTICOACH_URL to a served Pages build with the PDF archive.',
  timeout: 120000,
};
test(
  'complete, restore and save a daily GATE set using the original PDF pages',
  options,
  async (t) => {
    const browser = await chromium.launch({
      headless: true,
      executablePath: process.env.BROWSER_EXECUTABLE,
    });
    t.after(() => browser.close());
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(new URL('#home', base).href);
    const date = await page.evaluate(() => new Date().toLocaleDateString('sv-SE'));
    const model = create({
      grade: require('../dist/gate.js').grade,
      keys: require('../dist/official-keys.js'),
      pages: require('../dist/gate-pages.js'),
      mockPages: require('../dist/gate-mock-pages.js'),
      papers: require('../dist/gate-archive-data.js').papers,
      storage: null,
      now: () => new Date(date + 'T12:00:00'),
    });
    const expected = model.open('CS');
    const choose = page.locator('#gd-paper');
    await choose.selectOption('CS');
    await page.locator('#gd-start').click();
    await page.locator('#gd-question').waitFor();
    const code = page.locator('#gd-code');
    assert.equal(await code.locator('option').count(), model.available().length);
    const check = page.getByRole('button', { name: 'Check answer', exact: true });
    await check.click();
    await page.locator('.gd-error').waitFor();
    for (const [i, { row, q, page: pageNumber }] of expected.questions.entries()) {
      if (i === 2) {
        await code.selectOption('DA');
        await page.getByRole('button', { name: 'Skip', exact: true }).click();
        await code.selectOption('CS');
      }
      assert.equal(
        await page.locator('#gd-question').innerText(),
        q.section + ' · Question ' + q.n,
      );
      const pdf = page.locator('#gd-paper-canvas[data-page="' + pageNumber + '"]');
      await pdf.waitFor();
      const source = await pdf.getAttribute('data-source');
      assert.ok(source.includes('/' + row.year + '/' + row.code + '/paper'));
      if (q.type === 'NAT') await page.locator('.gd-number').fill(String(q.answer[0]));
      else
        for (const v of q.answer)
          await page.locator('input[name="daily-option"][value="' + v + '"]').check();
      await check.click();
      assert.match(await page.locator('.gd-response strong').first().innerText(), /^Correct/);
      if (!i) {
        await page.getByRole('button', { name: 'Save for revision', exact: true }).first().click();
        await page.getByText('Saved for revision', { exact: true }).first().waitFor();
        await page.reload();
        await page.locator('#gd-next').waitFor();
        assert.equal(await code.inputValue(), 'CS');
      }
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      await page.locator('#gd-next').click();
    }
    assert.equal(
      await page.locator('#gd-score').innerText(),
      expected.possible + ' / ' + expected.possible + ' marks',
    );
    await page.locator('#home-tab').click();
    assert.equal(await page.locator('#gd-start').innerText(), 'View results');
    assert.match(await page.locator('#gc-gate-book summary').first().innerText(), /1 saved/);
    await page.locator('#gd-start').click();
    await page.locator('#gd-score').waitFor();
    await page.locator('#gd-exit').click();
    await page.locator('#gate-daily-activity').click();
    await page.locator('#gd-score').waitFor();
    assert.deepEqual(errors, []);
  },
);
