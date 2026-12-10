const test = require('node:test');
const assert = require('node:assert/strict');
const {newAttempt, validAttempt, expire, responseValue, timeLeft, keyLabel} = require('../dist/gate-mock.js');

const paper = {minutes:180, questions:[
  {section:'GA', n:'1', type:'MCQ', marks:1, answer:'A'},
  {section:'EE', n:'1', type:'MSQ', marks:2, answer:'AB', alternates:['BC']},
  {section:'EE', n:'2', type:'NAT', marks:2, answer:[-0.25,-0.15], alternates:[[1,1]]}
]};
const config = {edition:'2021|EE', sections:[]};
const now = Date.UTC(2026,8,1,9);

test('a restored answer belongs to the same section and printed number',()=>{
  const attempt = newAttempt(config,paper,now);
  attempt.entries = ['C','AC','−.201e0']; attempt.flags[2]=true; attempt.index=2;
  const restored = JSON.parse(JSON.stringify(attempt));
  assert.ok(validAttempt(restored,paper));
  assert.deepEqual(restored.ids,['GA|1','EE|1','EE|2']);
  assert.deepEqual(restored.entries,['C','AC','−.201e0']);
  assert.equal(validAttempt(restored,{...paper,questions:[...paper.questions].reverse()}),false);
  for (const entries of [['AB','A','1'],['A','CA','1'],['A','AA','1'],['A','A',false],['A','A']]) {
    assert.equal(validAttempt({...restored,entries},paper),false);
  }
  assert.equal(validAttempt({...restored,flags:[true,false]},paper),false);
  assert.equal(validAttempt({...restored,index:3},paper),false);
});

test('numerical drafts retain scientific notation and incomplete values count as unanswered',()=>{
  const q = paper.questions[2];
  for (const [raw,value] of [['−.17',-.17],['-1.7e-1',-.17],['0',0],['+3.',3],['-0.25',-.25]]) {
    assert.equal(responseValue(q,raw),value);
  }
  for (const raw of ['','-','0.1e','Infinity','1e999','0x10','12abc',null]) assert.equal(responseValue(q,raw),null);
  assert.equal(responseValue(paper.questions[1],'AB'),'AB');
  assert.equal(responseValue(paper.questions[0],null),null);
});

test('three-hour expiry is exact on reload and never overwrites a submitted mock',()=>{
  const attempt = newAttempt(config,paper,now);
  attempt.entries[0] = 'A';
  const end = now + 180*60000;
  assert.equal(expire(attempt,paper,end-1),false);
  assert.equal(expire(attempt,paper,end+100000),true);
  assert.equal(attempt.finished,end);
  assert.equal(attempt.entries[0],'A');
  assert.ok(validAttempt(attempt,paper));
  assert.equal(expire(attempt,paper,end+200000),false);
  assert.equal(validAttempt({...attempt,finished:end+1},paper),false);
  assert.equal(validAttempt({...attempt,finished:now-1},paper),false);
  assert.equal(timeLeft(end - now),'3:00:00');
  assert.equal(timeLeft(1),'0:00:01');
  assert.equal(timeLeft(-1),'0:00:00');
});

test('review preserves numerical endpoints, alternatives and exceptional published keys',()=>{
  assert.equal(keyLabel(paper.questions[0]),'Accepted answer · A');
  assert.equal(keyLabel(paper.questions[1]),'Accepted answers · A, B or B, C');
  assert.equal(keyLabel(paper.questions[2]),'Accepted answers · -0.25 to -0.15 or 1');
  assert.match(keyLabel({allCredit:true}),/marks to all/);
  assert.match(keyLabel({unresolved:true}),/official final key/);
  assert.equal(keyLabel({keyText:'6 or greater than 6'}),'Published key · 6 or greater than 6');
});
