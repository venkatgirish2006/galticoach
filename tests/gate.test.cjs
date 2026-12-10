const test=require('node:test');
const assert=require('node:assert/strict');
const {papers,grade,displayMarks,listCustom,focusRows}=require('../dist/gate.js');
const catalog=require('../dist/gate-archive-data.js');
const keyed=require('../dist/official-keys.js');
const endpoints=require('../server/exam-files.json');

test('the official catalog indexes separate editions and every file has an explicit route',()=>{
  assert.equal(Object.keys(papers).length,30);
  assert.equal(catalog.papers.length,201);
  const ids=new Set();
  for(const row of catalog.papers){
    const id=row.year+'|'+row.code;
    assert.ok(!ids.has(id),id);ids.add(id);
    for(const [kind,field] of [['paper','url'],['key','key']]){
      assert.equal(endpoints['/exam-file/'+row.year+'/'+row.code+'/'+kind],row[field]);
      assert.equal(new URL(row[field]).hostname,'gate2027.iitm.ac.in');
    }
  }
  assert.ok(!catalog.papers.some(q=>q.code==='RA'));
  for(const id of Object.keys(keyed)) assert.ok(ids.has(id),id);
});

test('every retained official answer is in a supported marking format',()=>{
  for(const [id,qs] of Object.entries(keyed)){
    const seen=new Set();
    for(const q of qs){
      const k=q.section+'|'+q.n;assert.ok(!seen.has(k),id+'/'+k);seen.add(k);
      assert.ok(q.marks===1||q.marks===2,id);
      for(const answer of [q.answer,...(q.alternates||[])]){
        if(q.type==='NAT'){
          assert.equal(answer.length,2);
          assert.ok(answer.every(Number.isFinite)&&answer[0]<=answer[1],id);
          assert.equal(grade(q,answer[0]).status,'Correct',id);
        }else{
          assert.match(answer,q.type==='MCQ'?/^[ABCD]$/:/^[ABCD]{1,4}$/);
          assert.equal([...new Set(answer)].sort().join(''),answer);
          assert.equal(grade(q,answer).status,'Correct',id);
        }
      }
    }
  }
});

test('published first and last range boundaries and alternative keys are accepted',()=>{
  const nat={type:'NAT',answer:[.04,.05],alternates:[[.16,.18]],marks:2};
  for(const v of [.04,.05,.16,.18])assert.equal(grade(nat,v).thirds,6);
  assert.equal(grade(nat,.1).thirds,0);
  assert.equal(grade({type:'MSQ',answer:'AC',marks:2},'A').thirds,0);
  assert.equal(grade({type:'MCQ',answer:'D',marks:2},'A').thirds,-2);
  assert.equal(grade(nat,null).status,'Skipped');
  assert.equal(displayMarks(-2),'−⅔');assert.equal(displayMarks(8),'2⅔');
});

test('custom tests retain chosen question order and reject unavailable numbers',()=>{
  const qs=[{section:'CS',n:'1'},{section:'CS',n:'2'},{section:'CS',n:'3'}];
  assert.deepEqual(listCustom('3,1-2',qs).items.map(q=>q.n),['3','1','2']);
  assert.ok(listCustom('1,25',qs).error);
  assert.ok(listCustom('3-1',qs).error);
  assert.ok(listCustom('1',[...qs, {section:'E',n:'1'}]).error);
});

test('repeat-focused selection only draws corroborated questions in the selected edition',()=>{
  const row={year:2026,code:'CS-1'};
  const q={n:'17',section:'CS-1'},other={n:'18',section:'CS-1'};
  const t={topic:'Example',years:[2026,2025],refs:[{...row,...q},{year:2025,code:'CS-1',n:'12',section:'CS-1'}]};
  assert.deepEqual(focusRows([q,other],[t],row).items,[q]);
  assert.deepEqual(focusRows([q],[t],{year:2024,code:'CS-1'}).items,[]);
});

test('every recurring topic cites multiple years, scorable questions and the indexed PDF pages',()=>{
  const trends=require('../dist/gate-recurrence.js');
  const pages=require('../dist/gate-pages.js');
  for(const topics of Object.values(trends)) {
    for(const topic of topics) {
      const years=new Set(topic.refs.map(r=>r.year));
      assert.ok(years.size>=2,topic.topic);
      assert.deepEqual(new Set(topic.years),years);
      for(const ref of topic.refs) {
        const edition=ref.year+'|'+ref.code;
        const entry=keyed[edition].find(q=>q.n===ref.n && q.section===ref.section);
        assert.ok(entry,edition+' '+ref.section+' Q'+ref.n);
        const location=pages[edition];
        assert.equal(location[ref.section+'|'+ref.n]||location[ref.n],ref.page,edition+' Q'+ref.n);
      }
    }
  }
});
