const test = require('node:test');
const assert = require('node:assert/strict');
const model = require('../dist/gate-mock-model.js');
const archive = require('../dist/gate-archive-data.js');

function configurations({choose, choices}) {
  const ids = choices.map(choice => choice.id);
  if (!choose) return [[]];
  if (choose === 1) return ids.map(id => [id]);
  return ids.flatMap((a,i) => ids.slice(i+1).map(b => [a,b]));
}

test('every archived paper and valid section choice forms a complete 100-mark exam', () => {
  let seen = 0;
  for (const {year,code} of archive.papers) {
    const edition = year + '|' + code;
    const choices = configurations(model.options(edition));
    assert.ok(choices.length, edition);
    for (const choice of choices) {
      const label = edition + ' ' + choice.join(',');
      const paper = model.paper(edition,choice);
      assert.ok(paper,label);
      assert.equal(paper.minutes,180,label);
      assert.equal(paper.questions.length,65,label);
      assert.equal(paper.questions.reduce((sum,q) => sum + q.marks,0),100,label);
      assert.equal(new Set(paper.questions.map(q => q.section + '|' + q.n)).size,65,label);
      assert.ok(paper.questions.every(q => Number.isInteger(q.page) && q.page > 0),label);
      for (const q of paper.questions) {
        if (q.unresolved || q.allCredit) continue;
        assert.equal(model.score(q,q.type === 'NAT' ? q.answer[0] : q.answer).thirds,3*q.marks,label);
      }
      seen++;
    }
  }
  assert.equal(seen,413);
});

test('candidate sections follow booklet boundaries, including papers combining different sessions', () => {
  const numbers = (id,selection) => model.paper(id,selection).questions.map(q => Number(q.n));
  const ar = numbers('2022|AR',['AR-B2']);
  assert.ok(ar.includes(49) && !ar.includes(50) && ar.includes(66) && ar.includes(81));
  const ge = numbers('2022|GE',['GE-B-SI']);
  assert.ok(ge.includes(46) && ge.includes(47) && ge.includes(65) && !ge.includes(66));
  const ce = model.paper('2022|CE',['CE-2']).questions;
  assert.ok(ce.every(q => q.section.startsWith('CE-2')));
  assert.equal(model.paper('2025|XE',['XE-B']),null);
  assert.equal(model.paper('2025|XE',['XE-C','XE-C']),null);
  assert.equal(model.paper('2025|XL',['XL-Q','XE-B']),null);
  assert.equal(model.paper('2026|CS-1',['CS-1']),null);
  assert.ok(model.paper('2026|XE',['XE-H','XE-I']).questions.find(q => q.n === '162').markNote);
});

test('final-key grants, multiple accepted responses and open-ended NAT ranges use official marks', () => {
  const ae = model.paper('2022|AE').questions;
  const find = (items,n) => items.find(q => q.n === String(n));
  const open = find(ae,65);
  for (const value of [6,100,1e15]) assert.equal(model.score(open,value).thirds,6);
  assert.equal(model.score(open,5.999).thirds,0);
  const alternatives = find(ae,55);
  for (const value of [-50,50]) assert.equal(model.score(alternatives,value).thirds,6);
  const mcq = find(ae,5);
  for (const letter of ['B','C']) assert.equal(model.score(mcq,letter).thirds,3);
  assert.equal(model.score(mcq,'A').thirds,-1);
  const cs = model.paper('2023|CS').questions;
  const multi = find(cs,27);
  for (const letters of ['ACD','CD']) assert.equal(model.score(multi,letters).thirds,3);
  assert.equal(model.score(multi,'A').thirds,0);
  const grant = find(cs,2);
  for (const response of [null,'A','D']) assert.deepEqual(model.score(grant,response),{status:'Full credit',thirds:3});
});

test('an ambiguous final key only adds an uncertainty range when the candidate answered that item', () => {
  const paper = model.paper('2026|XH-C2');
  const index = paper.questions.findIndex(q => q.n === '39');
  assert.equal(paper.questions[index].keyText,'A;B:D');
  const answers = Array(65).fill(null);
  const blank = model.scorePaper(paper.questions,answers);
  assert.deepEqual([blank.thirds,blank.upperThirds,blank.pending,blank.maxThirds],[0,0,0,300]);
  answers[index] = 'ABD';
  const pending = model.scorePaper(paper.questions,answers);
  assert.deepEqual([pending.thirds,pending.upperThirds,pending.pending],[0,3,1]);
  assert.equal(pending.results[index].status,'Review required');
});
