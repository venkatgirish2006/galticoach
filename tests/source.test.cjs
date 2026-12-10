const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { checkStep } = require('../dist/math.js');

test('every frozen DeepMind equation accepts its published answer', () => {
  const file = path.join(__dirname, '../training/equations.jsonl');
  const rows = fs.readFileSync(file, 'utf8').trim().split('\n').map(JSON.parse);
  assert.equal(rows.length, 480);
  assert.equal(new Set(rows.map(row => row.equation)).size, rows.length);
  for (const row of rows) {
    assert.equal(checkStep(row.equation, 'x = ' + row.answer).status, 'solved', row.id);
  }
});
