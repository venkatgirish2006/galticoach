/* Rebuild the browser operation model from the pinned SVAMP.json. Run from any directory. */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const reader = require('../dist/operation-reader.js');

const source = 'https://github.com/arkilpatel/SVAMP/blob/78e727689e1c1bebfc4be39c446898e8e10b0518/SVAMP.json';
const sha256 = value => crypto.createHash('sha256').update(value).digest('hex');
if (!process.argv[2]) throw Error('Pass the path to SVAMP.json as the first argument.');
const raw = fs.readFileSync(process.argv[2]);
if (sha256(raw) !== '5be77703a6d891ae476d7c082787ad361392aa02453b132516cdd5f4e7934e3e') {
  throw Error('Use the pinned SVAMP.json linked in the project README to reproduce this model.');
}

const examples = [];
for (const item of JSON.parse(raw)) {
  const description = reader.describe(item.Body + ' ' + item.Question);
  const equation = /^\( ([\d.]+) ([-+*/]) ([\d.]+) \)$/.exec(item.Equation);
  if (!description || !equation) continue;
  const [a, b] = description.values.map(Number);
  const left = Number(equation[1]), right = Number(equation[3]);
  if (a === b || !((a === left && b === right) || (a === right && b === left))) continue;
  const label = ({'+': 0, '-': left >= right ? 1 : 2, '*': 3, '/': left >= right ? 4 : 5})[equation[2]];
  const opening = item.Body.split(/[.!?](?:\s|$)/)[0].toLowerCase()
    .replace(/\d+(?:\.\d+)?/g, '#').replace(/[^a-z# ]/g, '').replace(/\s+/g, ' ').trim();
  const bucket = parseInt(sha256(opening).slice(0, 8), 16) % 10;
  const split = bucket < 2 ? 'test' : bucket < 4 ? 'validation' : 'train';
  examples.push({features: description.features, label, split});
}

const training = examples.filter(row => row.split === 'train');
const counts = new Map();
for (const row of training) {
  for (const feature of row.features) counts.set(feature, (counts.get(feature) || 0) + 1);
}
const weights = Object.fromEntries([...counts].filter(([, count]) => count >= 2)
  .map(([feature]) => [feature, Array(reader.labels.length).fill(0)]));
const bias = Array(reader.labels.length).fill(0);

for (let epoch = 0; epoch < 120; epoch++) {
  const rate = .055 / (1 + epoch * .025);
  const shuffled = training.map(row => ({row, sortKey: sha256(epoch + row.features.join())}))
    .sort((a, b) => a.sortKey.localeCompare(b.sortKey));
  for (const {row} of shuffled) {
    const logits = [...bias];
    const active = row.features.map(feature => weights[feature]).filter(Boolean);
    for (const values of active) values.forEach((weight, i) => { logits[i] += weight; });
    const peak = Math.max(...logits);
    const exponents = logits.map(value => Math.exp(value - peak));
    const sum = exponents.reduce((total, value) => total + value, 0);
    const gradient = exponents.map((value, i) => (Number(i === row.label) - value / sum) * rate);
    gradient.forEach((delta, i) => { bias[i] += delta; });
    for (const values of active) {
      gradient.forEach((delta, i) => { values[i] += delta - .025 * rate * values[i]; });
    }
  }
}

const round = value => Math.round(value * 1000) / 1000;
const model = {bias: bias.map(round), weights: Object.fromEntries(Object.entries(weights)
  .map(([feature, values]) => [feature, values.map(round)])), threshold: .96};

function measure(split, threshold) {
  const rows = examples.filter(row => row.split === split);
  let accepted = 0, correct = 0;
  for (const row of rows) {
    const [first, second] = reader.scores(row.features, model);
    if (first.probability < threshold || first.probability - second.probability < .26) continue;
    accepted++;
    if (first.id === row.label) correct++;
  }
  return {total: rows.length, accepted, correct};
}

const thresholds = [.62, .67, .72, .77, .82, .87, .92, .96];
model.threshold = thresholds.find(threshold => {
  const run = measure('validation', threshold);
  return run.accepted >= 8 && run.correct / run.accepted >= .85;
}) ?? .96;
const moduleText = '// Trained on a subset of SVAMP (MIT), see training/SVAMP-LICENSE.txt and training/word-operation-metrics.json.\n' +
  '(function () {\n  const model = ' + JSON.stringify(model) + ';\n  if (typeof module !== "undefined" && module.exports) module.exports = model;\n  if (typeof window !== "undefined") window.GaltiWordOperationModel = model;\n})();\n';
fs.writeFileSync(path.join(__dirname, '../dist/word-operation-model.js'), moduleText);
const metrics = {
  source, sha256: sha256(raw),
  task: 'Suggest the ordered operation for an eligible two-quantity, one-step story. Student confirmation required.',
  split: 'Partitioned by hashed opening sentence with numbers masked; other parts of story families may overlap.',
  training: training.length, features: Object.keys(weights).length, threshold: model.threshold,
  validation: measure('validation', model.threshold), heldOut: measure('test', model.threshold)
};
fs.writeFileSync(path.join(__dirname, 'word-operation-metrics.json'), JSON.stringify(metrics, null, 2) + '\n');
console.log(metrics);
