'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {solve} = require('../dist/expansion.js');

test('expands the photographed question separately from its printed identity', () => {
  const question = 'Problem: Expand (2x + 3y)².\n• Formula: (a + b)² = a² + 2ab + b²';
  const r = solve(question);
  assert.equal(r.answer, '4x² + 12xy + 9y²');
  assert.equal(r.equation, '(2x + 3y)²');
  assert.match(r.steps.join(' '), /2\(2x\)\(3y\) = 12xy/);
  assert.match(r.steps[0], /a = 2x and b = 3y/);
  const realOCR = 'Problem: Expand (2x + 3y)^2.\ne Formula: (a + b)^2 = a^2 + 2ab + b^2';
  assert.equal(solve(realOCR)?.answer, r.answer);
});

test('signs, constants, repeated variables, case and exact integer coefficients', () => {
  const cases = [
    ['Expand (2x - 3y)^3', '8x³ − 36x²y + 54xy² − 27y³'],
    ['Expand (-x - y)^2', 'x² + 2xy + y²'],
    ['Expand (x − 5)³', 'x³ − 15x² + 75x − 125'],
    ['(x + X)^2', 'x² + 2Xx + X²'],
    ['Expand (2x + 3x)^2', '25x²'],
    ['Expand (x - x)^3', '0'],
    ['Expand (0x + 4)^3', '64'],
    ['Expand (10000000001x + 1)^2', '100000000020000000001x² + 20000000002x + 1']
  ];
  for (const [q, answer] of cases) assert.equal(solve(q)?.answer, answer, q);
});

test('reads English instructions, plus/minus words and common OCR notation', () => {
  for (const input of [
    'Find the square of the sum of two x and three y.',
    'Expand the square of (2x plus 3y).',
    'What is the expansion of (2x + 3y) squared?',
    'Write (2x + 3y)^2 in expanded form.',
    'Question 2. Expand and simplify (2 × x + 3 · y)^{2}.',
    'Q. 8) Expand the binomial (2x + 3y) raised to the second power.'
  ]) assert.equal(solve(input)?.answer, '4x² + 12xy + 9y²', input);
  assert.equal(solve('Calculate the cube of the difference between x and two.')?.answer, 'x³ − 6x² + 12x − 8');
});

test('only a verified matching identity can recover a missing or flattened exponent', () => {
  for (const text of [
    'Expand (2x + 3y)2. Formula: (a+b)2 = a2 + 2ab + b2',
    'Expand (2x + 3y). Formula: (a+b) = a² + 2ab + b²',
    'Expand (2x + 3y)”. Formula: (a+b)^2 = a^2 + 2ab + b^2',
    'Expand (2x + 3y)?.\ne Formula: (a+b)^2 = a^2 + 2ab + b^2'
  ]) {
    const r = solve(text);
    assert.equal(r.answer, '4x² + 12xy + 9y²', text);
    assert.match(r.interpretation, /power.+unclear.+formula/i);
  }
  const minus = solve('Expand (x-2). Formula: (a-b)³ = a³ - 3a²b + 3ab² - b³');
  assert.equal(minus.answer, 'x³ − 6x² + 12x − 8');
  assert.match(minus.interpretation, /formula matches a cube/);
});

test('an intact bracket with unreadable superscripts offers both powers for confirmation', () => {
  for (const input of [
    'Problem: Expand (2x + 3y)?.\ne Formula: (a + b)* = a? + 2ab + b?',
    'Problem: Expand (2x + 3y)?.\ne\nFormula: (a + b)* = a? + 2ab + b?',
    'Expand (2x + 3y)', 'Expand (2x + 3y)2'
  ]) {
    const r = solve(input);
    assert.equal(r.ok, false, input);
    assert.deepEqual(r.powerChoices, ['Expand (2x + 3y)^2','Expand (2x + 3y)^3']);
    assert.equal(solve(r.powerChoices[0]).answer, '4x² + 12xy + 9y²');
  }
  for (const bad of ['Expand (2x + 3y)^5', 'Expand (2x + 3y)!', 'Expand (2x + ?y)']) {
    assert.equal(solve(bad)?.powerChoices, undefined);
  }
});

test('abstains on ambiguity, extra assignments or terms, and unverified formula powers', () => {
  for (const input of [
    'Expand (2x + 3y).', 'Expand (2x + 3y)2.',
    'Expand (2x + 3y)^4.', 'Expand (2x + 3y)!.',
    'Expand (2x + 3y)3. Formula: (a+b)² = a² + 2ab + b²',
    'Expand (2x + 3y)^3. Formula: (a+b)² = a² + 2ab + b²',
    'Expand (2x - 3y). Formula: (a+b)² = a² + 2ab + b²',
    'Expand (2x + 3y). Formula: (a+b)² = a² + ab + b²',
    'Expand (x + y + z)^2', 'Expand (x + y)^2, given x = 1',
    'Expand (2xy + 3x)^2', 'Expand (1 2x + 3y)^2', 'Expand (2.5x + y)^2'
  ]) {
    const r = solve(input);
    assert.equal(r?.ok, false, input);
    assert.equal(r?.wordProblem, true);
    assert.ok(!r.answer);
  }
  for (const input of ['Solve 2x + 5 = 9', 'Find the square root of 16', 'What is 4 plus 5?', '']) {
    assert.equal(solve(input), null);
  }
});
