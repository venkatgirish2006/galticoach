// Independent typed examples authored before the model was fitted.
const { checkStep } = require('../dist/math.js');
const { suggest } = require('../dist/hints.js');
const cases = require('./authored-cases.json');
const counts = {};
const missed = [];

for (const { previous, next, expected } of cases) {
  const verdict = checkStep(previous, next);
  const actual = suggest(previous, next, verdict)?.label || 'abstain';
  const group = counts[expected] ||= { matched: 0, total: 0 };
  group.total += 1;
  if (actual === expected) {
    group.matched += 1;
  } else {
    missed.push({ previous, next, expected, actual });
  }
}
console.log(JSON.stringify({ cases: cases.length, counts, missed }, null, 2));
