/* A dated, five-question GATE round, independent of timed mocks and school practice. */
(function () {
  'use strict';

  const size = 5;
  const prefix = 'galticoach.gate-daily.v1.';
  const validCode = code => typeof code === 'string' && /^[A-Z]{2}$/.test(code) && code !== 'RA';
  const keyOf = ({row, q}) => [row.year, row.code, q.section, q.n].join('|');
  const isGA = q => q.section.split(' · ').at(-1) === 'GA';
  const clock = () => new Date();
  const localDay = d => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
  const dateOf = day => new Date(day * 86400000).toISOString().slice(0, 10);

  function browserStorage() {
    try { return window.localStorage; } catch { return null; }
  }

  function validRecord(r) {
    return Array.isArray(r?.ids) && r.ids.length === size && new Set(r.ids).size === size &&
      r.ids.every(id => typeof id === 'string' && id.length > 0 && id.length <= 90) &&
      Array.isArray(r.responses) && r.responses.every(value =>
        value === null || Number.isFinite(value) || (typeof value === 'string' && /^[ABCD]{1,4}$/.test(value))) &&
      Number.isInteger(r.position) && r.position >= 0 && r.position < size &&
      [r.position, r.position + 1].includes(r.responses.length) &&
      typeof r.finished === 'boolean' && (!r.finished || r.responses.length === size);
  }

  // Only the most recent sixty local dates can contribute to progress.
  function read(code, storage, day) {
    const records = Object.create(null);
    let raw, persistent = false;
    try {
      raw = storage.getItem(prefix + code);
      persistent = typeof storage.setItem === 'function';
    } catch { /* Restricted storage falls back to in-memory rounds. */ }
    if (raw) {
      try {
        const data = JSON.parse(raw);
        for (let offset = 0; offset < 60; offset++) {
          const date = dateOf(day - offset);
          if (validRecord(data?.[date])) records[date] = data[date];
        }
      } catch { /* A malformed save never prevents a new round. */ }
    }
    return {records, persistent};
  }

  function activity(records, day) {
    const date = dateOf(day), record = records[date];
    const last = record?.finished ? day : day - 1;
    let streak = 0;
    while (streak < 60 && records[dateOf(last - streak)]?.finished) streak++;
    return {date, answered: record?.responses.length || 0, finished: !!record?.finished, streak};
  }

  // The home page can display progress before the archive, page maps and keys load.
  function preview(code, storage = browserStorage(), now = clock) {
    const day = localDay(now());
    return activity(validCode(code) ? read(code, storage, day).records : {}, day);
  }

  // These printed labels disagree with the final key or booklet. Full mocks
  // carry a special note, so leave them out of short standalone rounds.
  const ambiguous = new Set([
    '2022|AR|57', '2022|ST|48', '2023|BT|30', '2023|GG-2|31',
    '2023|GG-2|32', '2026|XE|162'
  ]);

  function pageOf(q, edition, repeated, pages, mockPages) {
    const sectionKey = q.section + '|' + q.n;
    const exact = q.page || mockPages[edition]?.[sectionKey] || pages[edition]?.[sectionKey];
    if (exact) return exact;
    if (repeated.has(q.n) || q.section.includes(' · ') || edition.startsWith('2021|')) return null;
    return pages[edition]?.[q.n];
  }

  function normalize(q, value) {
    if (value === null) return null;
    if (q.type === 'NAT') return Number.isFinite(value) ? value : undefined;
    if (typeof value !== 'string') return undefined;
    const letters = value.trim().toUpperCase();
    if (!/^[ABCD]{1,4}$/.test(letters)) return undefined;
    if (q.type === 'MCQ') return letters.length === 1 ? letters : undefined;
    return [...new Set(letters)].sort().join('');
  }

  function supported(q) {
    if (q.allCredit || q.unresolved || ![1, 2].includes(q.marks) ||
        !['MCQ', 'MSQ', 'NAT'].includes(q.type) || !q.section || !q.n) return false;
    if (q.type === 'NAT') {
      return Array.isArray(q.answer) && q.answer.length === 2 &&
        q.answer.every(Number.isFinite) && q.answer[0] <= q.answer[1];
    }
    return typeof q.answer === 'string' && normalize(q, q.answer) === q.answer;
  }

  function hash(value) {
    let h = 2166136261;
    for (const char of value) h = Math.imul(h ^ char.charCodeAt(0), 16777619);
    return h >>> 0;
  }

  // Rotate over years first and over a stable, shuffled sequence within each
  // year second. Adjacent dates take successive blocks of the same sequence.
  function ring(items) {
    const byYear = new Map();
    for (const item of items) {
      if (!byYear.has(item.row.year)) byYear.set(item.row.year, []);
      byYear.get(item.row.year).push(item);
    }
    const years = [...byYear.keys()].sort((a, b) => b - a);
    const slots = years.map(year => byYear.get(year).sort((a, b) => a.order - b.order));
    return (day, count) => {
      const chosen = new Set();
      // The fallback below handles small, uneven fixtures without duplicates.
      for (let i = 0; i < count * slots.length && chosen.size < count; i++) {
        const cursor = day * count + i;
        const group = slots[cursor % slots.length];
        chosen.add(group[Math.floor(cursor / slots.length) % group.length]);
      }
      return [...chosen];
    };
  }

  function create({keys = {}, pages = {}, mockPages = {}, papers = [], grade,
    storage = browserStorage(), now = clock}) {
    const groups = new Map(), common = [], indexed = new Map();
    for (const row of papers) {
      const code = row.code.split('-')[0], edition = row.year + '|' + row.code;
      if (!validCode(code) || code === 'GA') continue;
      const rows = keys[edition] || [], repeated = new Set(), numbers = new Set();
      for (const q of rows) {
        if (numbers.has(q.n)) repeated.add(q.n);
        numbers.add(q.n);
      }
      if (!groups.has(code)) groups.set(code, {core: [], aptitude: []});
      const {core, aptitude} = groups.get(code);
      for (const q of rows) {
        if (!supported(q) || ambiguous.has(edition + '|' + q.n)) continue;
        const page = pageOf(q, edition, repeated, pages, mockPages);
        if (!Number.isInteger(page) || page < 1) continue;
        const id = keyOf({row, q});
        if (indexed.has(id)) continue;
        const item = {row, q, page, id, order: hash(id)};
        indexed.set(id, item);
        if (isGA(q)) {
          aptitude.push(item);
          common.push(item);
        } else core.push(item);
      }
    }
    const selectors = new Map(), allGA = ring(common);
    if (common.length >= size) selectors.set('GA', day => allGA(day, size));
    for (const [code, {core, aptitude}] of groups) {
      const count = common.length ? size - 1 : size;
      if (core.length < count) continue;
      const branch = ring(core), general = aptitude.length ? ring(aptitude) : allGA;
      selectors.set(code, day => branch(day, count).concat(general(day, size - count)));
    }

    const saved = new Map();
    let active = null;
    function session(code) {
      if (!selectors.has(code)) return null;
      const day = localDay(now()), date = dateOf(day);
      let state = saved.get(code);
      if (state?.date === date) return state;
      const {records, persistent} = read(code, storage, day);
      if (state && !state.persistent) {
        for (const [old, value] of Object.entries(state.records)) {
          if (old >= dateOf(day - 59) && old <= date) records[old] = value;
        }
      }
      const items = selectors.get(code)(day);
      const loaded = records[date];
      if (!loaded || items.some((item, i) => item.id !== loaded.ids[i]) ||
          loaded.responses.some((value, i) => normalize(items[i].q, value) !== value)) {
        records[date] = {ids: items.map(item => item.id), responses: [], position: 0, finished: false};
      }
      state = {code, date, day, items, records, persistent, round: records[date]};
      saved.set(code, state);
      return state;
    }

    function summary(code) {
      const state = session(code);
      if (!state) return null;
      const {records, day, round, items, persistent} = state;
      let correct = 0, thirds = 0;
      round.responses.forEach((response, i) => {
        const result = grade(items[i].q, response);
        if (result.status === 'Correct') correct++;
        thirds += result.thirds;
      });
      const possible = items.reduce((sum, item) => sum + item.q.marks, 0);
      return {...activity(records, day), correct, thirds, possible, persistent};
    }

    function current() {
      if (!active) return null;
      const state = session(active.code);
      active = state;
      return {...summary(state.code), code: state.code,
        questions: state.items.map(({row, q, page}) => ({row, q, page})),
        responses: state.round.responses.slice(), position: state.round.position};
    }

    function save() {
      try {
        storage.setItem(prefix + active.code, JSON.stringify(active.records));
        active.persistent = true;
      } catch { active.persistent = false; }
      return current();
    }

    function answer(value) {
      if (!active || active !== session(active.code)) return current();
      const {round, items} = active;
      if (round.finished || round.responses.length !== round.position) return current();
      const response = normalize(items[round.position].q, value);
      if (response === undefined) return current();
      round.responses.push(response);
      return save();
    }

    function next() {
      if (!active || active !== session(active.code)) return current();
      const {round} = active;
      if (round.finished || round.responses.length <= round.position) return current();
      if (round.position + 1 === size) round.finished = true;
      else round.position++;
      return save();
    }

    return {
      available: () => [...selectors.keys()].sort(),
      open(code) { active = session(code); return current(); },
      answer, next, current, summary
    };
  }

  const api = {create, preview};
  if (typeof window !== 'undefined') window.GaltiGateDailyModel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
