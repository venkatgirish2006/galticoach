const test = require('node:test');
const assert = require('node:assert/strict');
const {validPaper,createAttempt,validAttempt,expire,grade,totals,formatTime,retryItems,performanceRows} = require('../dist/neet-mock.js');
const start = Date.UTC(2026,10,10,9);
const paper = () => ({id:'verified',mock:{minutes:180,answers:Array(180).fill(3),pages:Array(180).fill(2)}});

test('only complete papers with all 180 accepted keys and PDF locations can be offered',()=>{
  const ed = paper();
  ed.mock.answers.splice(0,3,[1,4],'all','attempt');
  assert.ok(validPaper(ed));
  for (const bad of [0,5,null,[],[3,5],'unknown']) {
    ed.mock.answers[0] = bad; assert.equal(validPaper(ed), false);
  }
  ed.mock.answers[0] = 3; delete ed.mock.pages[166];
  assert.equal(validPaper(ed),false);
  ed.mock.pages[166] = 0; assert.equal(validPaper(ed),false);
  ed.mock.pages[166] = 1; ed.mock.answers.pop(); assert.equal(validPaper(ed),false);
});

test('multiple options, credited blanks and attempts use their distinct key rules',()=>{
  assert.deepEqual(grade([1,4],4),{label:'Correct',points:4});
  assert.deepEqual(grade([1,4],3),{label:'Incorrect',points:-1});
  assert.deepEqual(grade('all',null),{label:'Special-key credit',points:4});
  assert.deepEqual(grade('all',2),{label:'Special-key credit',points:4});
  assert.deepEqual(grade('attempt',null),{label:'Unanswered',points:0});
  assert.deepEqual(grade('attempt',2),{label:'Special-key credit',points:4});
  const ed = paper(), a = createAttempt(ed,start);
  ed.mock.answers.splice(0,5,[2,3],4,'all','attempt',3);
  a.responses.splice(0,5,3,1,null,2,3);
  assert.deepEqual(totals(ed.mock.answers,a.responses),{score:15,correct:2,incorrect:1,blank:176,bonus:2});
  assert.equal(totals(Array(180).fill(4),Array(180).fill(3)).score,-180);
  assert.equal(totals(Array(180).fill(4),Array(180).fill(4)).score,720);
});

test('retry practice uses original question numbers and excludes correct and special-key entries',()=>{
  const ed = paper();
  ed.mock.answers.splice(0,7,[1,4],3,'all','attempt',2,[1,3],[1,2,3,4]);
  ed.mock.subjects = ['Physics','Physics','Physics','Physics','Chemistry','Chemistry','Chemistry'];
  const responses = Array(180).fill(3);
  responses.splice(0,7,4,1,null,null,null,2,null);
  const before = totals(ed.mock.answers,responses);
  const items = retryItems(ed,responses);
  assert.deepEqual(items.map(({id,category,label})=>[id,category,label]), [
    ['2','missed','Question 2 · Physics'],
    ['5','skipped','Question 5 · Chemistry'],
    ['6','missed','Question 6 · Chemistry']
  ]);
  assert.deepEqual(items[0].choices.map(choice=>choice.value),['1','2','3','4']);
  assert.equal(grade(ed.mock.answers[Number(items[2].id)-1],3).label,'Correct');
  assert.deepEqual(totals(ed.mock.answers,responses),before);
});

test('performance follows each booklet subject order and reconciles to its official mock score',()=>{
  const editions = require('../dist/neet-data.js').filter(validPaper);
  assert.ok(editions.length);
  for (const ed of editions) {
    const responses = Array.from({length:180},(_,i)=>i % 5 || null);
    const rows = performanceRows(ed,responses);
    assert.equal(rows.reduce((sum,r)=>sum+r.earned,0),totals(ed.mock.answers,responses).score);
    assert.equal(rows.reduce((sum,r)=>sum+r.max,0),720);
    assert.deepEqual(rows.map(row=>row.group),ed.mock.subjects);
  }
  const ed=paper();
  ed.mock.answers.splice(0,4,'all','attempt',1,[2,4]);
  const rows=performanceRows(ed,[null,null,3,2,...Array(176).fill(null)]);
  assert.deepEqual(rows.slice(0,4).map(row=>[row.status,row.earned]),[['credit',4],['skipped',0],['missed',-1],['correct',4]]);
  assert.equal(rows[0].group,'Whole paper');
});

test('expiration uses wall-clock time across restores and preserves a submitted timestamp',()=>{
  const ed = paper(), deadline = start + ed.mock.minutes*60000;
  const a = createAttempt(ed,start); a.responses[7] = 2; a.flags[7] = true; a.index=7;
  const restored = JSON.parse(JSON.stringify(a));
  assert.ok(validAttempt(restored,ed)); assert.equal(expire(restored,ed,deadline-1),false);
  assert.equal(expire(restored,ed,deadline+600000),true); assert.equal(restored.finished,deadline);
  assert.equal(restored.responses[7],2); assert.equal(restored.flags[7],true); assert.equal(restored.index,7);
  assert.equal(expire(restored,ed,deadline+700000),false);
  a.finished=start+2000; assert.equal(expire(a,ed,deadline+1),false); assert.equal(a.finished,start+2000);
  assert.equal(formatTime(10800000),'3:00:00'); assert.equal(formatTime(1),'0:00:01'); assert.equal(formatTime(-10),'0:00:00');
});

test('saved attempts must match the paper and retain 180 valid options and flags',()=>{
  const ed = paper(), a = createAttempt(ed,start);
  assert.ok(validAttempt(a,ed));
  assert.ok(!validAttempt({...a,id:'another book'},ed));
  assert.ok(!validAttempt({...a,index:180},ed));
  assert.ok(!validAttempt({...a,finished:start+181*60000},ed));
  assert.ok(!validAttempt({...a,responses:Array(179).fill(null)},ed));
  a.flags[0]=2; assert.ok(!validAttempt(a,ed));
  a.flags[0]=false; a.responses[0]='3'; assert.ok(!validAttempt(a,ed));
});
