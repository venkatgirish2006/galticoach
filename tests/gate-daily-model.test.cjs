const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const {readFileSync} = require('node:fs');
const file = require.resolve('../dist/gate-daily-model.js');
const {create, preview} = require(file);
const {grade, displayMarks} = require('../dist/gate.js');
const archive = {
  grade,
  keys: require('../dist/official-keys.js'),
  papers: require('../dist/gate-archive-data.js').papers,
  pages: require('../dist/gate-pages.js'),
  mockPages: require('../dist/gate-mock-pages.js')
};
const storage = () => {
  const data = new Map();
  return {
    data,
    getItem(key) { return data.get(key) ?? null; },
    setItem(key, value) { data.set(key, value); }
  };
};
const reference = ({row, q}) => [row.year, row.code, q.section, q.n].join('|');
const solution = q => q.type === 'NAT' ? q.answer[0] : q.answer;
const aptitude = item => item.q.section.split(' · ').at(-1) === 'GA';
function finish(model) {
  let round = model.current();
  while (!round.finished) {
    model.answer(solution(round.questions[round.position].q));
    round = model.next();
  }
  return round;
}

test('five distinct official, page-backed items rotate across every paper family and GA', () => {
  let date;
  const now = () => date;
  const model = create({...archive, now});
  const codes = new Set(archive.papers.map(row => row.code.split('-')[0]));
  codes.add('GA');
  assert.deepEqual(model.available(), [...codes].sort());
  assert.ok(codes.has('TF') && !codes.has('RA'));
  assert.equal(model.current(), null);
  assert.equal(model.open('RA'), null);
  assert.equal(model.summary('NO'), null);
  const again = create({...archive, now, papers: archive.papers.slice().reverse()});
  for (const code of model.available()) {
    let previous = new Set();
    for (let i = 0; i < 32; i++) {
      date = new Date(2026, 11, 15 + i, 23, 59);
      const round = model.open(code);
      const refs = round.questions.map(reference);
      assert.equal(refs.length, 5, code);
      assert.equal(new Set(refs).size, 5, code);
      assert.ok(refs.every(id => !previous.has(id)), code + ' repeated on ' + round.date);
      previous = new Set(refs);
      assert.deepEqual(again.open(code).questions.map(reference), refs);
      assert.ok(new Set(round.questions.map(q => q.row.year)).size >= 3);
      assert.equal(round.questions.filter(aptitude).length, code === 'GA' ? 5 : 1);
      for (const {row, q, page} of round.questions) {
        if (code !== 'GA') assert.equal(row.code.split('-')[0], code);
        const edition = row.year + '|' + row.code;
        assert.ok(archive.keys[edition].includes(q));
        const exact = archive.mockPages[edition]?.[q.section + '|' + q.n];
        assert.equal(page, exact || archive.pages[edition]?.[q.n]);
        assert.ok(Number.isInteger(page) && page > 0);
        assert.equal(grade(q, solution(q)).status, 'Correct');
      }
    }
  }
});

const fixture = {
  grade,
  papers: [{year: 2025, code: 'CE'}],
  keys: {'2025|CE': [
    {n: '1', section: 'CE-1 · CE', type: 'MCQ', answer: 'C', marks: 1},
    {n: '1', section: 'CE-2 · CE', type: 'MSQ', answer: 'AC', marks: 2},
    {n: '2', section: 'CE', type: 'NAT', answer: [-1, 1], alternates: [[7, 8]], marks: 2},
    {n: '3', section: 'CE', type: 'MCQ', answer: 'B', marks: 2},
    {n: '4', section: 'GA', type: 'MCQ', answer: 'A', marks: 1}
  ]},
  mockPages: {'2025|CE': {'CE-1 · CE|1': 5, 'CE-2 · CE|1': 55}},
  pages: {'2025|CE': {'1': 99, '2': 8, '3': 10, '4': 2}}
};

test('duplicate question numbers need matching section pages, and unverified rows are omitted', () => {
  const round = create(fixture).open('CE');
  const one = round.questions.filter(item => item.q.n === '1');
  assert.deepEqual(one.map(item => item.page).sort((a, b) => a - b), [5, 55]);
  assert.equal(create({...fixture, mockPages: {}}).open('CE'), null);
  assert.equal(create({...fixture, pages: {}}).open('CE'), null);
  for (const patch of [{unresolved: true}, {allCredit: true}, {answer: null}]) {
    const rows = fixture.keys['2025|CE'].map((q, i) => i ? q : {...q, ...patch});
    assert.equal(create({...fixture, keys: {'2025|CE': rows}}).open('CE'), null);
  }
});

test('responses, including skips, lock through reload and receive exact GATE penalties and credits', () => {
  const saved = storage();
  const open = () => create({...fixture, storage: saved});
  let model = open();
  let round = model.open('CE');
  for (let i = 0; i < 5; i++) {
    const {q} = round.questions[i];
    assert.equal(model.next().position, i);
    const invalid = q.type === 'NAT' ? ['0', NaN, Infinity] : q.type === 'MCQ' ? ['XY', 'AC', 1] : ['E', 3, ''];
    for (const value of invalid) assert.equal(model.answer(value).answered, i);
    const pick = q.type === 'NAT' ? 7 : q.type === 'MSQ' ? 'ca' : q.section === 'GA' ? null : 'D';
    round = model.answer(pick);
    assert.equal(round.responses[i], pick === 'ca' ? 'AC' : pick);
    assert.equal(round.answered, i + 1);
    model = open();
    assert.deepEqual(model.open('CE'), round);
    assert.deepEqual(model.answer(solution(q)), round);
    round = model.next();
  }
  assert.ok(round.finished);
  assert.deepEqual(model.next(), round);
  assert.equal(round.correct, 2);
  assert.equal(round.thirds, 9);
  assert.equal(displayMarks(round.thirds), '3');
  assert.equal(round.possible, 8);
  assert.deepEqual(open().open('CE'), round);
  assert.equal(preview('CE', saved).finished, true);
});

test('per-paper progress, constrained tile metadata, stale-day actions and blocked storage', () => {
  const saved = storage();
  const other = 'galticoach.gate.mock.v1';
  saved.setItem(other, 'existing mock');
  let date = new Date(2026, 11, 31, 23, 59);
  const now = () => date;
  const model = create({...archive, storage: saved, now});
  assert.deepEqual(preview('GA', saved, now),
    {date: '2026-12-31', answered: 0, finished: false, streak: 0});
  model.open('CS');
  model.answer(null);
  assert.equal(model.summary('GA').answered, 0);
  assert.equal(model.current().code, 'CS');
  model.open('GA');
  const done = finish(model);
  assert.equal(done.thirds, 3 * done.possible);
  assert.deepEqual(preview('GA', saved, now),
    {date: '2026-12-31', answered: 5, finished: true, streak: 1});
  assert.equal(model.open('CS').answered, 1);
  assert.equal(saved.getItem(other), 'existing mock');
  date = new Date(2027, 0, 1, 0, 1);
  assert.equal(model.answer(null).answered, 0);
  assert.equal(model.open('GA').streak, 1);
  assert.equal(finish(model).streak, 2);
  date = new Date(2027, 0, 3);
  assert.equal(model.summary('GA').streak, 0);

  const context = {window: {get localStorage() { throw Error('blocked'); }}};
  vm.runInNewContext(readFileSync(file, 'utf8'), context);
  const api = context.window.GaltiGateDailyModel;
  assert.equal(api.preview('CS').answered, 0);
  const blocked = api.create({...fixture, now});
  assert.equal(blocked.open('CE').persistent, false);
  assert.equal(finish(blocked).answered, 5);
  assert.equal(blocked.open('CE').streak, 1);
});

test('sixty local dates retained per code, with malformed progress and stale keys safely ignored', () => {
  const saved = storage();
  let day = 1;
  const now = () => new Date(2025, 9, day, 12);
  const model = create({...fixture, storage: saved, now});
  for (; day <= 63; day++) {
    model.open('CE');
    assert.equal(finish(model).streak, Math.min(day, 60));
  }
  day--;
  const [[key, raw]] = saved.data;
  const data = JSON.parse(raw);
  assert.equal(Object.keys(data).length, 60);
  assert.equal(preview('CE', saved, now).streak, 60);
  const date = model.current().date;
  data[date].ids[0] = 'different-edition';
  saved.setItem(key, JSON.stringify(data));
  assert.equal(create({...fixture, storage: saved, now}).open('CE').answered, 0);
  for (const value of ['{', 'false', 'null', JSON.stringify({[date]: {responses: [1], finished: true}})]) {
    saved.setItem(key, value);
    assert.equal(preview('CE', saved, now).answered, 0);
    assert.equal(create({...fixture, storage: saved, now}).open('CE').answered, 0);
  }
});
