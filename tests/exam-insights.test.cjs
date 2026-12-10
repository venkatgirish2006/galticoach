const test = require('node:test');
const assert = require('node:assert/strict');
const {summarize, accuracy, marks, recommendation, remember, changeOnEdition} = require('../dist/exam-insights.js');
const {insightRows} = require('../dist/gate-mock.js');

function storage() {
  const items = new Map();
  return {get length() { return items.size; }, key:i => [...items.keys()][i],
    getItem:k => items.get(k) ?? null, setItem:(k,v) => items.set(k,v), removeItem:k => items.delete(k)};
}
const record = (n, fields = {}) => ({id:String(n), edition:'2025 CS-1', completedAt:1000+n, earned:n, max:100, pending:0, correct:n, attempted:30, ...fields});

test('GATE section and type breakdowns retain thirds and exclude ungraded rows from accuracy', () => {
  const qs = [
    ['CS-1 · GA','MCQ'], ['CS-1 · GA','MCQ'], ['CS-1 · CS','MSQ'],
    ['CS-1 · CS','NAT'], ['CS-1 · CS','MCQ']
  ].map(([section,type], i) => ({section,type,n:String(i+1),marks:1}));
  const results = [['Correct',3],['Incorrect',-1],['Skipped',0],['Full credit',3],['Review required',-1]]
    .map(([status,thirds]) => ({status,thirds}));
  const rows = insightRows(qs, results);
  assert.equal(rows[4].earned, null);
  const {total, groups, formats} = summarize(rows);
  assert.deepEqual([...groups.keys()], ['General Aptitude','CS']);
  assert.deepEqual([...formats.keys()], ['MCQ','MSQ','NAT']);
  assert.equal(total.pending, 1); assert.equal(total.credit, 1); assert.equal(total.skipped, 1);
  assert.equal(accuracy(total), 50); assert.equal(accuracy(groups.get('CS')), null);
  assert.equal(marks('GATE',total.earned), '1⅔'); assert.equal(marks('GATE',-1/3),'−⅓');
  assert.match(recommendation(groups), /General Aptitude.*missed 1 question/);
});

test('unattempted and pending questions offer a concrete next step', () => {
  const rows = Array.from({length:3},()=>({group:'Physics',label:'MCQ',status:'skipped',earned:0,max:4}));
  assert.match(recommendation(summarize(rows).groups), /3 skipped questions in Physics/);
  assert.match(recommendation(summarize([{...rows[0],status:'pending',earned:null}]).groups), /official final key/);
  assert.equal(recommendation(summarize([{...rows[0],status:'credit',earned:4}]).groups),'');
});

test('history keeps five chronological results per exam, ignores damaged records and deduplicates reopens', () => {
  const saved = storage();
  saved.setItem('galticoach.insights.v1.GATE.damaged', '{broken');
  remember(saved,'NEET',record(7));
  for (let n = 1; n <= 7; n++) remember(saved,'GATE',record(n));
  assert.deepEqual(remember(saved,'GATE',record(2)).entries.map(v=>v.id), ['7','6','5','4','3']);
  assert.deepEqual(remember(saved,'GATE',record(4)).entries.map(v=>v.id), ['7','6','5','4','3']);
  assert.equal(remember(saved,'NEET',record(7)).entries.length,1);
  assert.equal(remember(null,'GATE',record(2)).saved,false);
});

test('score trend compares finished attempts on matching editions and scales only', () => {
  const current = record(6), entries = [current, record(5,{edition:'2025 CS-2'}),
    record(4,{max:720}),record(3,{pending:1}),record(2)];
  assert.equal(changeOnEdition(current, entries),4);
  assert.equal(changeOnEdition(record(6,{pending:1}),entries),null);
  assert.equal(changeOnEdition(current,entries.slice(0,-1)), null);
  assert.equal(changeOnEdition(record(1),entries),null);
});
