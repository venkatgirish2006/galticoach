const { test } = require('node:test');
const assert = require('node:assert/strict');
const { samples, coverage, solve } = require('../dist/biology.js');

test('each level offers sample questions with offline answers, explanations and chapter references', () => {
  assert.deepEqual(Object.keys(coverage), ['c9', 'c10', 'i1', 'i2']);
  for (const [level, questions] of Object.entries(samples)) {
    assert.ok(questions.length >= 2);
    for (const { topic, question } of questions) {
      const result = solve(question, level);
      assert.equal(result.ok, true, question);
      assert.equal(result.topic, topic);
      assert.ok(result.answer.length > 4);
      assert.ok(result.steps.length >= 2);
      assert.ok(result.steps.every(step => typeof step === 'string' && step.length));
      assert.match(result.source.url, /^https:\/\/openstax\.org\/books\/biology-2e\/pages\//);
    }
  }
});

test('accepts paraphrases and keeps similar mechanisms distinct', () => {
  const cases = [
    ['c9', 'Compare plant cells and animal cells.', /cellulose/i],
    ['c9', 'Define osmosis.', /water potential/i],
    ['c9', 'What happens to a plant cell in distilled water?', /turgid/i],
    ['c10', 'State the net equation of photosynthesis.', /6CO₂ \+ 6H₂O/],
    ['c10', 'Write a balanced equation for aerobic cellular respiration.', /C₆H₁₂O₆ \+ 6O₂/],
    ['c10', 'Where does the oxygen released in photosynthesis come from?', /Water/],
    ['i1', 'What vascular tissue conducts water and minerals from the roots to the leaves?', /Xylem/],
    ['i1', 'How does water rise in the xylem?', /tension/],
    ['i1', 'Name the main taxonomic categories in order.', /family → genus → species/]
  ];
  for (const [level, prompt, answer] of cases) {
    assert.match(solve(prompt, level).answer, answer, prompt);
  }
});

test('aggregates genotype probabilities for every parent combination and either parent order', () => {
  const crosses = [
    ['AA', 'AA', [100, 0, 0]], ['AA', 'Aa', [50, 50, 0]], ['AA', 'aa', [0, 100, 0]],
    ['Aa', 'Aa', [25, 50, 25]], ['Aa', 'aa', [0, 50, 50]], ['aa', 'aa', [0, 0, 100]]
  ];
  for (const [first, second, percentages] of crosses) {
    for (const [one, two] of [[first, second], [second, first]]) {
      const result = solve(one + ' × ' + two, 'i2');
      const summary = ['AA', 'Aa', 'aa'].map((g, i) => g + ' ' + percentages[i] + '%');
      assert.ok(result.ok, one + ' × ' + two);
      assert.ok(result.answer.includes(summary.join(', ')), result.answer);
    }
  }
  assert.match(solve('What is the genotype ratio for aA crossed with aA?', 'i2').answer, /1:2:1/);
  assert.match(solve('What is the phenotype ratio for Tt x Tt?', 'i2').answer, /3:1/);
  assert.deepEqual(solve('Find the genotypic ratio for Tt x tt', 'i2').optionAnswers, ['0:1:1']);
});

test('base calculations handle alternate wording, every base, fractional values and extremes', () => {
  const cases = [
    ['In double-stranded DNA, adenine is 30%. What percentage is cytosine?', '20%'],
    ['In dsDNA, 30% adenine. Find thymine.', '30%'],
    ['If double-stranded DNA has 22.5% guanine, find cytosine.', '22.5%'],
    ['In double-stranded DNA, T = 0%. What percentage is G?', '50%'],
    ['If cytosine is 50% in double-stranded DNA, find adenine.', '0%']
  ];
  for (const [question, expected] of cases) {
    const result = solve(question, 'i2');
    assert.ok(result.ok, question);
    assert.equal(result.optionAnswers[0], expected);
  }
});

test('only targeted questions produce short MCQ candidates', () => {
  assert.deepEqual(solve('Which tissue carries water from roots to leaves?', 'i1').optionAnswers, ['Xylem', 'Xylem tissue']);
  assert.deepEqual(solve('What is the genotype ratio for Aa × Aa?', 'i2').optionAnswers, ['1:2:1']);
  assert.equal(solve('In double-stranded DNA, adenine is 30%. Find the other percentages.', 'i2').optionAnswers, undefined);
  assert.equal(solve('Explain osmosis', 'c9').optionAnswers, undefined);
});

test('declines another level, unsuitable clinical requests, unsupported models and extraneous inputs', () => {
  const cases = [
    ['c9', 'How should I treat swelling caused by osmosis?'],
    ['c9', 'What is the effect of osmosis on my blood pressure?'],
    ['c10', 'What is the balanced equation for photosynthesis and for fermentation?'],
    ['i1', 'Which tissue carries water from roots to leaves, and what carries sugar?'],
    ['i2', 'Is my child at risk of a disorder if the parents are Aa x aa?'],
    ['i2', 'What is the phenotypic ratio of Aa × Aa under incomplete dominance?'],
    ['i2', 'AaBb × AaBb'], ['i2', 'Aa × Bb'], ['i2', 'Aa x Aa and AA x Aa'],
    ['i2', 'Single-stranded DNA has 30% adenine. Find cytosine.'],
    ['i2', 'In double-stranded DNA, adenine is 51%. Find guanine.'],
    ['i2', 'In double-stranded DNA, adenine is -5%. Find guanine.'],
    ['i2', 'In double-stranded DNA, adenine is 20% and thymine is 30%. Find guanine.'],
    ['c9', 'Aa × Aa'], ['bad', 'What is osmosis?'], ['i1', null]
  ];
  for (const [level, question] of cases) {
    assert.equal(solve(question, level).ok, false, String(question));
    assert.ok(solve(question, level).message);
  }
});
