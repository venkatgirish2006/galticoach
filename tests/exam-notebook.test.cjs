const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const vm = require('node:vm');
const file = require.resolve('../dist/exam-notebook.js');
const {dayAfter, nextReview, paperURL} = require(file);
const base = 'https://student.github.io/galticoach/';
const q = {id:'2026/CS-1/Q12', title:'Question 12', source:'GATE 2026 CS-1', url:'papers/2026/CS-1/paper.pdf#page=7', answer:'Option C.'};

function notebook(localStorage) {
  const context = {URL, window:{addEventListener(){}}, document:{baseURI:base}, localStorage};
  vm.runInNewContext(readFileSync(file,'utf8'),context);
  return context.window.GaltiNotebook;
}
function storage() {
  const data = new Map();
  return {get length(){return data.size;}, key(i){return [...data.keys()][i];},getItem(k){return data.get(k)??null;},
    setItem(k,v){data.set(k,v);}, removeItem(k){data.delete(k);},data};
}
test('saved questions survive a new session and deduplicate by exam and question identity',()=>{
  const store = storage();
  assert.equal(notebook(store).save('GATE',q),'saved');
  assert.equal(notebook(store).save('GATE',{...q,answer:'Changed'}),'exists');
  assert.equal(store.length,1);
  const row = JSON.parse([...store.data.values()][0]);
  assert.equal(row.url,base+'papers/2026/CS-1/paper.pdf#page=7');
  assert.equal(row.answer,'Option C.');
  assert.equal(notebook(store).save('NEET',{...q,url:'https://nta.ac.in/Download/ExamPaper/year.pdf#page=3'}),'saved');
  assert.equal(store.length,2);
});
test('temporarily blocked writes retain entries for this browser tab',()=>{
  const blocked={get length(){throw Error('blocked');},setItem(){throw Error('blocked');}};
  const book=notebook(blocked);
  assert.equal(book.save('GATE',q),'memory'); assert.equal(book.save('GATE',q),'memory');
  assert.equal(book.save('unknown',q),'invalid');
});
test('official and local PDF URLs preserve the page, and invalid destinations are rejected',()=>{
  assert.ok(paperURL('https://gate2027.iitm.ac.in/data/previous.pdf#page=2',base));
  assert.ok(paperURL('https://cdnbbsr.s3waas.gov.in/old/booklet.pdf',base));
  assert.ok(paperURL('/exam-file/2026/CS-1/paper#page=12',base));
  for(const url of ['https://nta.ac.in.example.com/question.pdf','https://example.org/a.pdf','javascript:alert(1)','data:text/html,hi','https://name:pass@nta.ac.in/a.pdf','papers/read.html','https://nta.ac.in/q.pdf#bad']){
    assert.equal(paperURL(url,base),null,url);
  }
});
test('self-ratings schedule by local calendar date including month boundaries',()=>{
  const now=new Date(2024,1,28,22,35);
  assert.equal(dayAfter(0,now),'2024-02-28');
  assert.deepEqual(nextReview(0,true,now),{streak:1,due:'2024-03-02'});
  assert.deepEqual(nextReview(1,true,now),{streak:2,due:'2024-03-06'});
  assert.deepEqual(nextReview(3,true,now),{streak:3,due:'2024-03-13'});
  assert.deepEqual(nextReview(3,false,now),{streak:0,due:'2024-02-29'});
});
