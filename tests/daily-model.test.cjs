const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const vm = require('node:vm');
const file = require.resolve('../dist/daily-model.js');
const {create} = require(file);

const subjects = ['maths', 'physics', 'chemistry', 'biology'];
const bank = subjects.flatMap(subject => Array.from({length: 10}, (_, i) => ({
  id: subject + i, subject, question: 'Question ' + i, topic: subject,
  choices: ['A', 'B', 'C', 'D'], answer: i % 4, explanation: 'Explanation ' + i
})));
const store = () => {
  const data = new Map();
  return {
    getItem(key) { return data.get(key) ?? null; },
    setItem(key, value) { data.set(key, value); },
    data
  };
};
function respond(model, correct) {
  const {questions, position} = model.current();
  const answer = questions[position].answer;
  model.answer(correct ? answer : (answer + 1) % 4);
  return model.next();
}

test('mixed rounds balance subjects and subject rounds avoid repeats until the bank is exhausted', () => {
  const model = create(bank, store());
  assert.equal(model.current(), null);
  assert.equal(model.summary().active, false);
  const first = model.start();
  assert.equal(first.questions.length, 5);
  assert.deepEqual(new Set(first.questions.map(q => q.subject)), new Set(subjects));
  const round = model.start('physics');
  const visited = new Set(round.questions.map(q => q.id));
  assert.equal(visited.size, 5);
  assert.ok(round.questions.every(q => q.subject === 'physics'));
  for (let i = 0; i < 5; i++) respond(model, true);
  assert.equal(model.summary().active, false);
  const other = model.start('physics');
  assert.ok(other.questions.every(q => !visited.has(q.id)));
  for (let i = 0; i < 5; i++) respond(model, true);
  assert.deepEqual(model.start('physics').questions, round.questions);
  assert.equal(model.summary().correct, 10);
});

test('one pick locks an answer across reloads and results remain available after the last step', () => {
  const storage = store();
  const first = create(bank, storage);
  assert.equal(first.answer(0), null);
  const start = first.start('biology');
  assert.deepEqual(first.next(), start);
  for (const value of [-1, 4, 1.5, null, '2', NaN]) assert.deepEqual(first.answer(value), start);
  const snapshot = first.answer(0);
  snapshot.picks.push(2);
  snapshot.questions.pop();
  const second = create(bank, storage);
  assert.equal(second.summary().active, true);
  assert.equal(second.current().questions.length, 5);
  assert.deepEqual(second.answer(1).picks, [0]);
  assert.equal(second.summary().total, 1);
  assert.equal(second.next().position, 1);
  for (let i = 1; i < 5; i++) respond(second, true);
  const result = create(bank, storage);
  assert.equal(result.current().finished, true);
  assert.equal(result.current().position, 4);
  assert.equal(result.summary().active, false);
  result.next();
  result.answer(1);
  assert.equal(result.summary().total, 5);
  assert.equal(result.summary().correct, 5);
  assert.equal(result.retry(), null);
  assert.equal(result.current().finished, true);
});

test('missed questions return before new material and leave review on a correct response', () => {
  const storage = store();
  let date = new Date(2026, 7, 10);
  const model = create(bank, storage, () => date);
  const first = model.start('maths');
  for (let i = 0; i < 5; i++) respond(model, i >= 3);
  assert.equal(model.summary().weak, 3);
  assert.equal(model.summary().due, 0);
  assert.equal(model.reviewDue(), null);
  date = new Date(2026, 7, 11);
  assert.equal(model.summary().due, 3);
  const followUp = model.start('maths');
  assert.deepEqual(followUp.questions.slice(0, 2), first.questions.slice(0, 2));
  assert.ok(followUp.questions.slice(2).every(q => !first.questions.includes(q)));
  respond(model, true);
  const review = model.retry();
  assert.equal(review.review, true);
  assert.deepEqual(review.questions, first.questions.slice(1, 3));
  respond(model, false);
  respond(model, true);
  const again = create(bank, storage, () => date);
  assert.equal(again.summary().weak, 1);
  assert.deepEqual(again.retry().questions, [first.questions[1]]);
  assert.ok(respond(again, true).finished);
  assert.equal(again.summary().weak, 0);
  assert.equal(again.summary().total, 9);
  assert.equal(again.summary().correct, 5);
});

test('reviews contain at most five questions and rotate older mistakes first', () => {
  const model = create(bank, store());
  for (const subject of ['maths', 'physics']) {
    model.start(subject);
    for (let i = 0; i < 5; i++) respond(model, false);
  }
  assert.equal(model.summary().weak, 10);
  const first = model.retry();
  assert.equal(first.questions.length, 5);
  for (let i = 0; i < 5; i++) respond(model, false);
  assert.ok(model.retry().questions.every(q => !first.questions.includes(q)));
});

test('daily history follows local calendar days and streaks survive one morning and a year boundary', () => {
  let now = new Date(2025, 11, 31, 23, 59);
  const storage = store();
  const model = create(bank, storage, () => now);
  model.start();
  respond(model, true);
  now = new Date(2026, 0, 1, 0, 1);
  assert.equal(model.summary().today, 0);
  assert.equal(model.summary().streak, 1);
  respond(model, false);
  respond(model, true);
  assert.equal(model.summary().today, 2);
  now = new Date(2026, 0, 2, 11, 0);
  const {days, streak} = create(bank, storage, () => now).summary();
  assert.equal(streak, 2);
  assert.equal(days.length, 7);
  assert.deepEqual(days.slice(-3), [
    {date: '2025-12-31', count: 1}, {date: '2026-01-01', count: 2}, {date: '2026-01-02', count: 0}
  ]);
  now = new Date(2026, 0, 3);
  assert.equal(model.summary().streak, 0);
  assert.equal(model.summary().total, 3);
});

test('storage failures keep practice usable in this tab, including a blocked browser getter', () => {
  const context = {window: {get localStorage() { throw Error('disabled'); }}};
  vm.runInNewContext(readFileSync(file, 'utf8'), context);
  const blocked = {getItem() { throw Error('read'); }, setItem() { throw Error('write'); }};
  for (const model of [context.window.GaltiDailyModel.create(bank), create(bank, blocked), create(bank, null)]) {
    assert.equal(model.summary().persistent, false);
    model.start('maths');
    respond(model, false);
    assert.equal(model.summary().weak, 1);
    assert.equal(model.summary().persistent, false);
    assert.equal(model.current().position, 1);
  }
  const full = create(bank, {getItem() { return null; }, setItem() { throw Error('quota'); }});
  full.start();
  assert.equal(full.summary().persistent, false);
});

test('ignores corrupt storage and retires invalid rounds without losing valid history', () => {
  const storage = store();
  const model = create(bank, storage);
  model.start();
  respond(model, true);
  const [[key, value]] = storage.data;
  for (const invalid of ['{', 'null', 'false', '{"seen":{"maths0":null},"round":{}}']) {
    storage.setItem(key, invalid);
    const fresh = create(bank, storage);
    assert.equal(fresh.current(), null);
    assert.equal(fresh.summary().total, 0);
  }
  for (const change of [
    {picks: [4]}, {ids: ['removed']}, {position: -1}, {ids: ['maths0', 'maths0']},
    {finished: true}, {picks: []}, {subject: 'unknown'}
  ]) {
    const data = JSON.parse(value);
    Object.assign(data.round, change);
    data.days['2025-02-30'] = 3;
    data.days['1999-04-11'] = -1;
    storage.setItem(key, JSON.stringify(data));
    const restored = create(bank, storage);
    assert.equal(restored.current(), null);
    assert.equal(restored.summary().total, 1);
  }
  assert.equal(create([], storage).start(), null);
});

test('a wrong answer returns tomorrow, then graduates after 3-, 7- and 14-day checks', () => {
  const storage = store();
  let date = new Date(2024, 1, 28, 23, 59);
  const open = () => create(bank, storage, () => date);
  let model = open();
  const first = model.start('biology').questions[0];
  respond(model, false);
  assert.equal(model.mistakes()[0].due, '2024-02-29');
  assert.equal(model.summary().due, 0);

  for (const [month, day] of [[1, 29], [2, 3], [2, 10], [2, 24]]) {
    date = new Date(2024, month, day, 0, 1);
    model = open();
    assert.equal(model.summary().due, 1);
    assert.equal(model.insights()[3].due, 1);
    assert.equal(model.reviewDue('maths'), null);
    const due = model.reviewDue();
    assert.equal(due.review, true);
    assert.deepEqual(due.questions, [first]);
    assert.equal(respond(model, true).finished, true);
    assert.equal(model.summary().weak, 0);
    assert.equal(model.summary().due, 0);
    assert.equal(model.retry(), null);
    assert.deepEqual(model.mistakes(), []);
    assert.equal(model.reviewDue(), null);
  }
  date = new Date(2025, 0, 1);
  assert.equal(open().summary().due, 0);
  assert.deepEqual(open().insights()[3], {subject: 'biology', total: 5, correct: 4, weak: 0, due: 0});
});

test('immediate correction schedules reinforcement and missing it resets the interval', () => {
  let day = 1;
  const model = create(bank, store(), () => new Date(2026, 10, day));
  const q = model.start('physics').questions[0];
  respond(model, false);
  assert.equal(model.retry('maths'), null);
  const review = model.retry('physics');
  assert.equal(review.subject, 'physics');
  assert.deepEqual(review.questions, [q]);
  respond(model, true);
  day = 3;
  assert.equal(model.summary().due, 0);
  day = 4;
  assert.deepEqual(model.reviewDue('physics').questions, [q]);
  const pick = (q.answer + 2) % 4;
  model.answer(pick);
  assert.deepEqual(model.mistakes(), [{question: q, pick, misses: 2, due: '2026-11-05'}]);
  assert.equal(model.summary().due, 0);
  day = 5;
  assert.equal(model.summary().due, 1);
  assert.deepEqual(model.insights()[1], {subject: 'physics', total: 3, correct: 1, weak: 1, due: 1});
});

test('the mistake list, subject summaries and review rounds track outstanding and overdue items', () => {
  let day = 1;
  const storage = store();
  const now = () => new Date(2026, 11, day);
  const model = create(bank, storage, now);
  const a = model.start('chemistry').questions[0];
  respond(model, false);
  day = 2;
  model.start('maths');
  for (let i = 0; i < 5; i++) respond(model, false);
  assert.equal(model.summary().due, 1);
  assert.equal(model.summary().weak, 6);
  const again = create(bank, storage, now);
  assert.deepEqual(again.insights(), [
    {subject: 'maths', total: 5, correct: 0, weak: 5, due: 0},
    {subject: 'physics', total: 0, correct: 0, weak: 0, due: 0},
    {subject: 'chemistry', total: 1, correct: 0, weak: 1, due: 1},
    {subject: 'biology', total: 0, correct: 0, weak: 0, due: 0}
  ]);
  assert.equal(again.mistakes().length, 6);
  assert.equal(again.mistakes()[0].question, a);
  day = 6;
  const round = again.reviewDue();
  assert.equal(round.questions.length, 5);
  assert.equal(round.questions[0], a);
  for (let i = 0; i < 5; i++) respond(again, true);
  assert.equal(again.summary().due, 1);
  assert.equal(again.summary().weak, 1);
  assert.equal(again.reviewDue().questions.length, 1);
});

test('answering early in a small bank leaves the scheduled review in place', () => {
  let day = 1;
  const model = create(bank.slice(0, 1), store(), () => new Date(2026, 9, day));
  model.start();
  respond(model, false);
  model.retry();
  respond(model, true);
  day = 2;
  model.start();
  respond(model, true);
  day = 4;
  assert.equal(model.summary().due, 1);
});

const mixedLevels = [
  ...bank, // Untagged questions in older banks default to core.
  ...bank.map(q => ({...q, id: q.id + '-advanced', difficulty: 'advanced'}))
];

test('adaptive sessions alternate levels from a bank grouped by difficulty', () => {
  const model = create(mixedLevels, store());
  for (const subject of ['mixed', ...subjects]) {
    const round = model.start(subject);
    assert.equal(round.difficulty, 'adaptive');
    const advanced = round.questions.filter(q => q.difficulty === 'advanced');
    assert.ok(advanced.length === 2 || advanced.length === 3);
    if (subject === 'mixed') assert.equal(new Set(round.questions.map(q => q.subject)).size, 4);
    else assert.ok(round.questions.every(q => q.subject === subject));
  }
});

test('explicit levels persist, constrain the selected subject and leave older saves compatible', () => {
  const storage = store();
  const model = create(mixedLevels, storage);
  for (const difficulty of ['core', 'advanced']) {
    const round = model.start('chemistry', difficulty);
    assert.equal(round.difficulty, difficulty);
    assert.equal(round.questions.length, 5);
    assert.ok(round.questions.every(q => q.subject === 'chemistry' && (q.difficulty || 'core') === difficulty));
    assert.deepEqual(create(mixedLevels, storage).current(), round);
  }
  const [[key, value]] = storage.data;
  const data = JSON.parse(value);
  delete data.round.difficulty;
  storage.setItem(key, JSON.stringify(data));
  assert.equal(create(mixedLevels, storage).current().difficulty, 'adaptive');
  assert.equal(model.start('maths', 'other'), null);
  assert.equal(model.current().difficulty, 'advanced');
  assert.equal(create(bank, store()).start('mixed', 'advanced'), null);
});

test('due work takes priority in adaptive practice, and dedicated review can mix difficulties', () => {
  let day = 1;
  const model = create(mixedLevels, store(), () => new Date(2026, 5, day));
  const core = model.start('maths', 'core').questions[0];
  respond(model, false);
  const advanced = model.start('maths', 'advanced').questions[0];
  respond(model, false);
  const immediate = model.retry('maths');
  assert.equal(immediate.difficulty, 'adaptive');
  assert.deepEqual(immediate.questions, [core, advanced]);
  day++;
  const round = model.start('mixed');
  assert.deepEqual(round.questions.slice(0, 2), [core, advanced]);
  assert.equal(model.start('maths', 'advanced').questions[0], advanced);
  const review = model.reviewDue();
  assert.equal(review.difficulty, 'adaptive');
  assert.deepEqual(review.questions, [core, advanced]);
});
