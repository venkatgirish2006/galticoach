const test=require('node:test');
const assert=require('node:assert/strict');
const {recurringTopics,selectTest,mark,questionFor}=require('../dist/neet.js');

function paper(year,code,questions) {
  return {id:year+'-'+code,year,code,questions:questions.map(([n,topic,extra])=>({
    n,page:n,subject:'Biology',topic,answer:1,...extra
  }))};
}

test('topic frequency counts different exam years, ranks them, and excludes non-scorable questions',()=>{
  const papers=[
    paper(2020,'E1',[[1,'Ecology'],[2,'Cell'],[3,'Cell'],[4,'Inheritance'],[5,'Histology',{answer:null}]]),
    paper(2020,'F1',[[7,'Cell']]),
    paper(2023,'H1',[[4,'Ecology'],[6,'Inheritance'],[7,'Histology']]),
    paper(2024,'Q1',[[7,'Ecology']])
  ];
  const hits=recurringTopics(papers,'Biology');
  assert.deepEqual(hits.map(t=>t.name),['Ecology','Inheritance']);
  assert.deepEqual(hits[0].years,[2024,2023,2020]);
  assert.deepEqual(recurringTopics(papers,'Physics'),[]);
});

test('a deterministic short test spans all available years before adding more questions',()=>{
  const papers=[
    paper(2020,'F2',[[5,'Ecology'],[3,'Ecology']]),
    paper(2024,'E1',[[7,'Ecology'],[1,'Ecology'],[3,'Ecology']]),
    paper(2023,'Q1',[[5,'Ecology'],[5,'Ecology'],[8,'Ecology']])
  ];
  const t=recurringTopics(papers,'Biology')[0];
  assert.deepEqual(selectTest(t).map(x=>[x.edition.year,x.question.n]),[[2024,1],[2023,5],[2020,3],[2024,3],[2023,8]]);
  assert.deepEqual(selectTest(t),selectTest(recurringTopics([...papers].reverse(),'Biology')[0]));
  assert.deepEqual(selectTest(null),[]);
});

test('guided item choices and scoring stay separate from the original booklet answer',()=>{
  const guided={prompt:'An original example',choices:['a','b','c','d'],answer:4};
  const papers=[paper(2024,'A',[[1,'Ecology',{drill:guided}],[2,'Ecology']]),
    paper(2020,'B',[[1,'Ecology',{drill:guided}],[5,'Ecology',{drill:{...guided,prompt:'A second original example'}}]])];
  const t=recurringTopics(papers,'Biology','guided')[0];
  const chosen=selectTest(t,'guided');
  assert.equal(chosen.length,2);
  assert.deepEqual(chosen.map(ref=>ref.edition.year),[2024,2020]);
  assert.equal(questionFor(chosen[0],'original').answer,1);
  assert.equal(questionFor(chosen[0],'guided').answer,4);
  assert.equal(t.refs.length,3);
});

test('NEET practice marks retain a distinct skipped result and can produce negative totals',()=>{
  assert.deepEqual(mark(3,3),{label:'Correct',score:4});
  assert.deepEqual(mark(3,1),{label:'Incorrect',score:-1});
  assert.deepEqual(mark(3,null),{label:'Skipped',score:0});
});
