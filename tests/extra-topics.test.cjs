const test = require('node:test');
const assert = require('node:assert/strict');
const { byLevel, solve } = require('../dist/extra-topics.js');

test('every geometry and progression example has a worked answer', () => {
  for (const [level, group] of Object.entries(byLevel)) {
    for (const {question} of group.items) {
      const result = solve(question, level);
      assert.equal(result?.ok, true, question);
      assert.ok(result.steps.length >= 2);
    }
  }
});

test('Heron classification and units', () => {
  const area = text => solve('Find the area of a triangle with sides ' + text, 'c9');
  assert.equal(area('13 cm, 14 cm and 15 cm').answer, 'Area = 84 cm²');
  assert.equal(area('1, 2 and 3').ok, false);
  assert.equal(area('3 ft, 4 ft and 5 ft').ok, false);
  assert.equal(area('3 cm, 4 m and 5 cm').ok, false);
  assert.equal(area('0, 3 and 3').ok, false);
});

test('AP term, finite sum, and nonconstant differences', () => {
  assert.equal(solve('Find the 6th term of the A.P. 9, 6, 3, …', 'c10').answer, 'Term 6 = -6');
  assert.equal(solve('Find the sum of the first 3 terms of the AP -1, -3, -5.', 'c10').answer, 'Sum = -9');
  assert.equal(solve('Find the 5th term of the AP 2, 4, 7', 'c10').ok, false);
  assert.equal(solve('Find the 0th term of the AP 1, 3, 5', 'c10').ok, false);
});

test('slopes, distance, midpoint and coincident points', () => {
  assert.equal(solve('Slope of (2, 3) and (2, 8)', 'i1').answer, 'Undefined slope (vertical line)');
  assert.equal(solve('Slope of (2, 3) and (2, 3)', 'i1').ok, false);
  assert.equal(solve('Slope of (5, 2) and (1, 4)', 'i1').answer, 'Slope = -1/2');
  assert.equal(solve('Distance between A(0, -1) and B(3, 3)', 'i1').answer, 'Distance = 5 units');
  assert.equal(solve('Midpoint of (0, 3) and (5, 3)', 'i1').answer, 'Midpoint = (2.5, 3)');
  assert.equal(solve('Find the distance between (1, 2) and (3, 4) plus 7', 'i1').ok, false);
  assert.equal(solve('x+1=5', 'c9'), null);
});
