const assert = require('node:assert/strict');
const test = require('node:test');
const {select} = require('../dist/frequent-set.js');
const trends = require('../dist/gate-recurrence.js');
const keys = require('../dist/official-keys.js');
const pages = require('../dist/gate-pages.js');

function keyFor(ref) {
  return keys[ref.year+'|'+ref.code].find(q => q.section === ref.section && q.n === ref.n);
}

test('each published concept can build a cross-year set of official, scorable references', () => {
  for (const [family, topics] of Object.entries(trends)) {
    for (const topic of topics) {
      const selected = select(topic, family, keys);
      const years = new Set(topic.refs.map(r => r.year));
      const allIds = new Set(topic.refs.map(r => [r.year,r.code,r.section,r.n].join('|')));
      const selectedIds = selected.map(r => [r.year,r.code,r.section,r.n].join('|'));
      assert.equal(selected.length, Math.min(5, allIds.size), topic.topic);
      assert.equal(new Set(selectedIds).size, selected.length, topic.topic);
      assert.equal(new Set(selected.slice(0, years.size).map(r => r.year)).size, Math.min(5,years.size));
      assert.deepEqual(selected, select({refs: topic.refs.toReversed()}, family, keys));
      for (const ref of topic.refs) {
        assert.deepEqual(select({refs:[ref]}, family, keys), [ref]);
        assert.ok(keyFor(ref));
        const locations = pages[ref.year+'|'+ref.code];
        assert.equal(locations[ref.section+'|'+ref.n] || locations[ref.n], ref.page);
      }
      for (const ref of selected) assert.ok(allIds.has([ref.year,ref.code,ref.section,ref.n].join('|')));
      const beginner = select(topic, family, keys, {oneMarkOnly:true});
      assert.ok(beginner.every(ref => keyFor(ref).marks === 1));
    }
  }
});

test('within a year, lower-mark questions come first, and an extra question retains its edition', () => {
  const topic = trends.CS.find(t => t.topic === 'Virtual memory and paging');
  const selected = select(topic, 'CS', keys);
  for (const ref of selected) {
    const marks = topic.refs.filter(r => r.year === ref.year).map(r => keyFor(r).marks);
    assert.equal(keyFor(ref).marks, Math.min(...marks));
  }
  const refs = topic.refs.filter(r => r.year === 2025 || r.year === 2024);
  const twoYears = select({refs}, 'CS', keys);
  assert.deepEqual(twoYears.map(r => r.year), [2025,2024,2025,2024,2025]);
});

test('the selected family, section key and page must match, with historic TF included in XE', () => {
  const textiles = trends.XE.find(t => t.refs[0].code === 'TF');
  const engineering = trends.XE.find(t => t.refs[0].code === 'XE');
  const cs = trends.CS[0].refs[0];
  const original = textiles.refs[0];
  const refs = [original,original,{...original,section:'missing'},
    {...original,n:'999'},{...original,page:0},engineering.refs[0],cs];
  assert.deepEqual(select({refs}, 'TF', keys), [original]);
  assert.deepEqual(select(textiles, 'XE', keys), select(textiles, 'TF', keys));
  assert.deepEqual(select(textiles, 'CS', keys), []);
  assert.deepEqual(select({refs}, 'RA', keys), []);
});
