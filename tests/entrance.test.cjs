const test = require('node:test');
const assert = require('node:assert/strict');
const entrance = require('../dist/entrance.js');

const key = {
  physics:{i1:'C',i2:'B'},
  chemistry:{i1:'D',i2:'B'},
  biology:{i1:'C',i2:'A'}
};

test('all six original single-correct questions identify a unique option', () => {
  for (const [subject, levels] of Object.entries(entrance.samples)) {
    for (const [level, examples] of Object.entries(levels)) {
      for (const {question} of examples) {
        const result = entrance.solve(question,level,subject);
        assert.equal(result?.selectedOption,key[subject][level],subject + ' ' + level + ' ' + JSON.stringify(result));
        assert.ok(result.steps.length >= 2);
      }
    }
  }
});

test('matching uses the actual options and supports another unit', () => {
  const stem = entrance.samples.physics.i2[0].question.split('\n')[0];
  const reordered = 'Q. 12. ' + stem + ' (1) 3 C  (2) 12 C  (3) 3 µC  (4) 0.012 mC';
  assert.equal(entrance.solve(reordered,'i2','physics').selectedOption,'4');
});

test('ambiguous, missing and unsupported choices do not yield a letter', () => {
  const stem = entrance.samples.chemistry.i2[0].question.split('\n')[0];
  for (const options of [' (A) 0.4 M (B) 0.40 mol/L (C) 4 M (D) 0.04 M',
    ' (A) 2 M (B) 20 M (C) 4 M (D) 0.04 M',' (A) 0.4 M (C) 4 M',
    ' (A) 0.4 m (B) 40 m (C) 4 m (D) 0.04 m']) {
    assert.equal(entrance.solve(stem+options,'i2','chemistry').selectedOption,undefined);
  }
  assert.equal(entrance.solve(stem,'i2','chemistry'),null);
});
