const test = require('node:test');
const assert = require('node:assert/strict');
const editions = require('../dist/neet-data.js');
const {recurringTopics, selectTest} = require('../dist/neet.js');

test('every selectable NEET booklet links to its paper and the matching page of a final key', () => {
  assert.equal(new Set(editions.map(ed => ed.id)).size, editions.length);
  for (const ed of editions) {
    assert.match(ed.examDate, new RegExp('^' + ed.year + '-\\d{2}-\\d{2}$'));
    assert.ok(ed.code && ed.language && ed.sourceLabel);
    assert.match(ed.paperSource, /^https:\/\/.+\.pdf$/i);
    assert.equal(new URL(ed.keySource).hash, '#page=' + ed.keyPage);
    const numbers = ed.questions.map(q => q.n);
    assert.equal(new Set(numbers).size, numbers.length);
    for (const q of ed.questions) {
      assert.ok(q.n >= 1 && q.page >= 1 && [1,2,3,4].includes(q.answer));
      assert.ok(q.hint && q.explanation);
      const d = q.drill;
      assert.equal(new Set(d.choices).size, 4);
      assert.ok(d.prompt && d.hint && d.explanation && [1,2,3,4].includes(d.answer));
    }
  }
});

test('all three subjects offer distinct-year topic tests and unique guided exercises', () => {
  for (const subject of ['Physics', 'Chemistry', 'Biology']) {
    const topics = recurringTopics(editions, subject);
    assert.ok(topics.length);
    for (const topic of topics) {
      const n = new Set(topic.refs.map(ref => ref.edition.year)).size;
      assert.equal(n, topic.years.length);
      assert.ok(n >= 2);
      assert.ok(new Set(selectTest(topic).map(ref => ref.edition.year)).size >= 2);
      const prompts = selectTest(topic, 'guided').map(ref => ref.question.drill.prompt);
      assert.equal(new Set(prompts).size, prompts.length);
    }
  }
});

test('complete mocks map all 180 positions to the printed PDF and their booklet-specific key', () => {
  const mocks = editions.filter(ed => ed.mock);
  assert.ok(mocks.some(ed => ed.previewRemote));
  for (const ed of mocks) {
    const {answers, pages, subjects, minutes} = ed.mock;
    assert.equal(minutes, 180);
    for (const field of [answers, pages, subjects]) assert.equal(field.length, 180);
    for (const [i, entry] of answers.entries()) {
      const valid = Array.isArray(entry) ? entry : [entry];
      assert.ok(entry === 'all' || (valid.length && valid.every(a => [1,2,3,4].includes(a))));
      assert.ok(Number.isInteger(pages[i]) && pages[i] > 0 && (!i || pages[i] >= pages[i - 1]));
    }
    for (const [subject, expected] of [['Biology',90], ['Chemistry',45], ['Physics',45]]) {
      assert.equal(subjects.filter(s => s === subject).length, expected);
    }
    for (const q of ed.questions) {
      assert.equal(subjects[q.n - 1], q.subject);
      assert.equal(pages[q.n - 1], q.page);
      assert.equal(answers[q.n - 1], q.answer);
    }
  }
  const current = mocks.find(ed => ed.year === 2026 && ed.code === '50').mock;
  assert.equal(current.answers[25], 'all');
  assert.deepEqual(current.answers[37], [2,3]);
});
