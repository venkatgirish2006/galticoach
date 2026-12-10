const test = require('node:test');
const assert = require('node:assert/strict');
const {lessonsFor, selectSet, mergeProgress, recordsFor, sharedExample} = require('../dist/gate-class.js');
const topics = require('../dist/gate-recurrence.js');
const keys = require('../dist/official-keys.js');
const pages = require('../dist/gate-pages.js');
const selector = require('../dist/frequent-set.js');
const ids = ref => [ref.year, ref.code, ref.section, ref.n].join('|');

test('each indexed branch has lessons supported by at least two distinct years of keyed questions', () => {
  for (const code of Object.keys(topics)) {
    const lessons = lessonsFor(code,topics,keys,pages);
    assert.ok(lessons.some(l=>l.kind==='concept'),code);
    for (const lesson of lessons.filter(l=>l.kind==='concept')) {
      assert.ok(lesson.years.length>=2);
      assert.equal(new Set(lesson.refs.map(ids)).size,lesson.refs.length);
      for (const ref of lesson.refs) {
        assert.ok(ref.page>0);
        assert.ok(ref.code.split('-')[0]===code || code==='XE' && ref.code==='TF');
        assert.ok(keys[ref.year+'|'+ref.code].some(q=>q.n===ref.n&&q.section===ref.section));
      }
      const set = selectSet(lesson,code,keys,selector,3);
      assert.equal(set.length,Math.min(3,lesson.refs.length));
      assert.ok(new Set(set.map(ref=>ref.year)).size>=2);
      assert.deepEqual(set,selectSet(lesson,code,keys,selector,3));
    }
  }
});
test('RA opens genuine common GA questions explicitly from other papers', () => {
  const lessons = lessonsFor('RA',topics,keys,pages);
  assert.equal(lessons.length,1);
  assert.equal(lessons[0].kind,'aptitude');
  assert.ok(lessons[0].years.length>=2);
  const refs=selectSet(lessons[0],'RA',keys,selector,3);
  assert.equal(refs.length,3);
  assert.ok(refs.every(ref=>ref.code.startsWith('CS') && ref.section.endsWith('GA')));
});
test('audited repeat examples remain scoped to the selected branch', () => {
  const sample = {refs:[{branch:'AE'},{branch:'CE'}]};
  assert.deepEqual(recordsFor('IN',[sample]),[]);
  assert.deepEqual(recordsFor('CE',[sample]),[sample]);
});
test('shared same-year examples prefer a keyed occurrence from the selected paper', () => {
  const evidence = require('../dist/gate-repeat-evidence.js');
  const group = evidence.sameYear.find(group => group.refs.some(ref=>ref.branch==='CS'));
  const preferred = sharedExample(group,'CS',keys), common = sharedExample(group,'RA',keys);
  assert.match(preferred.code,/^CS/);
  for (const ref of [common,preferred]) {
    assert.equal(ref.section,'GA');
    assert.ok(ref.page > 0);
    assert.ok(keys[ref.year+'|'+ref.code].some(q=>q.section===ref.section && q.n===ref.n));
  }
  assert.equal(sharedExample(group,'CS',{}),undefined);
});
test('progress counts submitted references once across repeated sets', () => {
  const lesson=lessonsFor('CS',topics,keys,pages)[0],refs=selectSet(lesson,'CS',keys,selector,3);
  const p=mergeProgress(null,{sessionId:'1',correct:2,total:3},refs);
  assert.equal(p.correct,2);
  assert.equal(p.refs.length,3);
  const retry=mergeProgress(p,{sessionId:'2',total:3,correct:3},refs);
  assert.equal(retry.refs.length,3);
  assert.equal(retry.correct,3);
  assert.equal(mergeProgress(p,{correct:6,total:3},refs),p);
  assert.equal(mergeProgress(p,{correct:1,total:1},[]),p);
});
