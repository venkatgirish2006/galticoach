const test = require('node:test');
const assert = require('node:assert/strict');
const notes = require('../dist/gate-class-notes.js');
const index = require('../dist/gate-recurrence.js');
const baseTopic = name => name.split(' · ').at(-1);

test('each historical branch has a recall exercise in a supported lesson', () => {
  for (const [branch, topics] of Object.entries(index)) {
    assert.ok(topics.some(item => notes[baseTopic(item.topic)]?.answer), branch);
  }
});

test('original question comparisons point to distinct years in the corresponding lesson', () => {
  for (const [topic, lesson] of Object.entries(notes)) {
    if (!lesson.comparisons) continue;
    const refs = Object.values(index).flat().filter(item => baseTopic(item.topic) === topic).flatMap(item => item.refs);
    assert.ok(new Set(lesson.comparisons.map(row => row.year)).size >= 2, topic);
    for (const {year, code, n} of lesson.comparisons) {
      assert.ok(refs.some(ref => ref.year === year && ref.code === code && ref.n === n), [topic, year, code, n].join(' '));
    }
  }
  const soil = index.CE.find(item => item.topic === 'Effective stress in soil');
  assert.ok(!soil.refs.some(ref => ref.year === 2026 && ref.code === 'CE-2' && ref.n === '48'));
});
