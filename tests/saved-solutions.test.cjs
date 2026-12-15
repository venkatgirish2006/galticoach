const test = require('node:test');
const assert = require('node:assert/strict');
const {createStore, cleanSolution, identity, key, limit, noteLimit} = require('../dist/saved-solutions.js');

const sample = {
  subject: 'maths',
  level: 'c9',
  question: '3x + 4 = 19',
  result: {ok: true, topic: 'Linear equations', steps: ['Subtract 4.', 'Divide by 3.'], answer: 'x = 5'},
};
const sampleID = identity(cleanSolution(sample));
function storage() {
  const data = new Map();
  return {
    data,
    getItem: k => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, v),
  };
}

test('only chosen solutions are persisted, without photo data, and duplicate saves keep notes', () => {
  const disk = storage();
  const book = createStore(disk, () => 1000);
  assert.equal(disk.data.size, 0);
  assert.equal(book.save({...sample, photo:'PHOTO', result:{...sample.result, image:'PHOTO'}}), 'saved');
  assert.ok(!disk.data.get(key).includes('PHOTO'));
  assert.equal(book.note(sampleID, 'Write the units next time'), true);
  assert.equal(book.save({...sample, question:'  3x + 4 = 19 '}), 'exists');
  const reopened = createStore(disk);
  assert.equal(reopened.count(), 1);
  assert.equal(reopened.list()[0].savedAt, 1000);
  assert.equal(reopened.list()[0].note, 'Write the units next time');
  assert.equal(reopened.remove(sampleID), true);
  assert.equal(createStore(disk).count(), 0);
});

test('filters, dates and confirmed word equations stay independent', () => {
  const book = createStore(storage(), (() => { let date = 0; return () => ++date; })());
  book.save(sample);
  book.save({...sample, result:{...sample.result, equation:'19 = 3x + 4'}});
  book.save({level:'c10', subject:'physics', question:'Find force.', result:{
    topic:'Dynamics', answer:'6 N', steps:['Multiply the mass by acceleration.'],
  }});
  book.note(sampleID, 'Always check signs.');
  assert.equal(book.count(), 3);
  assert.equal(book.list()[0].subject, 'physics');
  assert.equal(book.list('subtract EQUATIONS', 'maths').length, 2);
  assert.equal(book.list('SIGNS 3x').length, 1);
  assert.equal(book.list('acceleration', 'maths').length, 0);
  assert.equal(book.list('6 n', 'physics').length, 1);
});

test('malformed records are skipped and only supported reference links survive', () => {
  const disk = storage();
  disk.setItem(key, JSON.stringify([
    null, {}, {...sample, savedAt:'invalid'}, {...sample, savedAt:12, subject:['maths']},
    {...sample, savedAt:12, result:{...sample.result, steps:[{}]}},
    {...sample, savedAt:13, result:{...sample.result, source:{title:'Bad',url:'javascript:alert(1)'}}},
  ]));
  const book = createStore(disk);
  assert.equal(book.count(), 1);
  assert.equal(book.list()[0].result.source, undefined);
  assert.equal(book.save({...sample, subject:'constructor'}), 'invalid');
  assert.equal(book.save({...sample, question:'x'.repeat(1201)}), 'invalid');
  const source = {title:'OpenStax', url:'https://openstax.org/books/biology-2e/pages/5-2-passive-transport'};
  assert.deepEqual(cleanSolution({...sample, result:{...sample.result, source}}).result.source, source);
  assert.equal(book.note(sampleID, 'N'.repeat(noteLimit + 20)), true);
  assert.equal(createStore(disk).list()[0].note.length, noteLimit);
});

test('blocked storage keeps this tab usable and an interrupted write can recover', () => {
  for (const storage of [null, {getItem(){throw Error('blocked');}, setItem(){throw Error('blocked');}}]) {
    const book = createStore(storage);
    assert.equal(book.persistent, false);
    assert.equal(book.save(sample), 'saved');
    book.reload();
    assert.equal(book.count(), 1);
    assert.equal(book.remove(sampleID), true);
  }
  const disk = storage();
  const write = disk.setItem;
  disk.setItem = () => {throw Error('quota exceeded');};
  const book = createStore(disk);
  book.save(sample);
  assert.equal(book.persistent, false);
  disk.setItem = write;
  book.note(sampleID, 'Recovered');
  assert.equal(book.persistent, true);
  assert.equal(createStore(disk).list()[0].note, 'Recovered');
});

test('a full notebook refuses another save without erasing existing work', () => {
  const disk = storage();
  const rows = Array.from({length: limit}, (_, i) => ({...sample, question:'Example ' + i, savedAt:i}));
  disk.setItem(key, JSON.stringify(rows));
  const book = createStore(disk);
  assert.equal(book.save(sample), 'full');
  assert.equal(book.count(), limit);
  assert.equal(disk.data.get(key), JSON.stringify(rows));
});
