'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const reader = require('../dist/operation-reader.js');
const model = require('../dist/word-operation-model.js');
const solver = require('../dist/solver.js');

const customerStory = 'A waiter served some customers. After 8 customers left he still had 13 customers. How many customers did he have at the start?';
const quantities = (a, b) => `There were ${a} tickets yesterday and ${b} tickets today. How many tickets were there altogether?`;

// Pick the class explicitly to test its decoding separately from model accuracy.
function fixedClass(label) {
  return {bias: reader.labels.map(name => name === label ? 12 : 0), weights: {}, threshold: 0.9};
}

test('the shipped model proposes an editable equation for a story outside the exact grammar', () => {
  const exact = solver.solve(customerStory, 'c9');
  assert.equal(exact.ok, false);
  assert.ok(!exact.wordProblem, 'this story should reach the ML fallback');
  const proposal = reader.suggest(customerStory, model);
  assert.deepEqual(proposal, {equation: 'x = 13 + 8'});
  assert.equal(solver.solve(proposal.equation, 'c9').answer, 'x = 21');
});

test('every operation and inverse order survives the model-to-equation conversion', () => {
  const operations = {
    add: '12 + 3', subtract: '12 − 3', 'subtract-reversed': '3 − 12',
    multiply: '12 × 3', divide: '12 ÷ 3', 'divide-reversed': '3 ÷ 12'
  };
  for (const [label, expression] of Object.entries(operations)) {
    for (const text of [quantities(12, 3), quantities(3, 12)]) {
      assert.equal(reader.suggest(text, fixedClass(label))?.equation, 'x = ' + expression, label);
    }
  }
  assert.equal(reader.suggest(quantities(4, 0), fixedClass('divide')), null);
  assert.equal(reader.suggest(quantities(4, 0), fixedClass('divide-reversed'))?.equation, 'x = 0 ÷ 4');
});

test('missing model, low confidence and competing predictions all abstain', () => {
  assert.equal(reader.suggest(customerStory, undefined), null);
  const neutral = {bias: reader.labels.map(() => 0), weights: {}, threshold: 0.9};
  assert.equal(reader.suggest(customerStory, neutral), null);
  const close = {...neutral, bias: [12,11.9,0,0,0,0], threshold: 0.5};
  assert.equal(reader.suggest(customerStory, close), null);
});

test('multi-quantity, explicit-symbol, missing-question and overlong prompts abstain', () => {
  const confident = fixedClass('add');
  for (const text of [
    customerStory.replace('8 customers', '8 of 9 customers'),
    customerStory.replace('8 customers', '8 or two customers'),
    customerStory.replace('8 customers', '8% of customers'),
    customerStory.replace('8 customers', '−8 customers'),
    customerStory.replace('8 customers', '1/8 of the customers'),
    customerStory.split('How many')[0],
    'The story is long. '.repeat(75) + customerStory
  ]) assert.equal(reader.suggest(text, confident), null, text);
});

test('a decimal point or an additional number written in words cannot be silently discarded', () => {
  const halfMinute = 'An industrial machine worked for .5 minutes. It can make 4 shirts a minute. How many shirts did machine make?';
  const proposal = reader.suggest(halfMinute, model);
  if (proposal) assert.equal(solver.solve(proposal.equation, 'c9').answer, 'x = 2');
  const crowded = 'A waiter had some customers. After 9 customers left and twenty arrived he still had 32 customers. How many customers did he have at the start?';
  assert.equal(reader.suggest(crowded, fixedClass('add')), null);
});
