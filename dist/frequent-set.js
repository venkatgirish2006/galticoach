(function () {
  'use strict';

  function select(topic, paperCode, keys, {oneMarkOnly = false} = {}) {
    const candidates = [];
    const seen = new Set();
    for (const ref of topic?.refs || []) {
      const {year, code, section, n, page} = ref;
      const family = code.split('-')[0];
      if (family !== paperCode && !(paperCode === 'XE' && family === 'TF')) continue;
      if (!Number.isInteger(page) || page < 1) continue;

      const edition = year + '|' + code;
      const id = edition + '|' + section + '|' + n;
      if (seen.has(id)) continue;
      const question = keys[edition]?.find(q => q.section === section && q.n === String(n));
      if (!question || (oneMarkOnly && question.marks !== 1)) continue;
      seen.add(id);
      candidates.push({ref: {year, code, section, n: question.n, page}, marks: question.marks});
    }

    candidates.sort((a, b) =>
      b.ref.year - a.ref.year || a.marks - b.marks ||
      a.ref.code.localeCompare(b.ref.code, 'en') ||
      a.ref.section.localeCompare(b.ref.section, 'en') ||
      Number(a.ref.n) - Number(b.ref.n)
    );
    const byYear = new Map();
    for (const {ref} of candidates) {
      if (!byYear.has(ref.year)) byYear.set(ref.year, []);
      byYear.get(ref.year).push(ref);
    }

    const result = [];
    const count = Math.min(5, candidates.length);
    for (let round = 0; result.length < count; round++) {
      for (const refs of byYear.values()) {
        if (refs[round]) result.push(refs[round]);
        if (result.length === count) break;
      }
    }
    return result;
  }

  const api = {select};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.GaltiFrequentSet = api;
})();
