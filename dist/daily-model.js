/* Browser-local daily practice. Only IDs, choices and progress go into storage. */
(function () {
  'use strict';

  const key = 'galticoach.daily.v1';
  const roundSize = 5;
  const subjects = ['maths', 'physics', 'chemistry', 'biology'];
  const intervals = [3, 7, 14];
  const levels = ['adaptive', 'core', 'advanced'];
  const levelOf = question => question.difficulty || 'core';
  const validCount = n => Number.isSafeInteger(n) && n >= 0;
  const isChoice = n => Number.isInteger(n) && n >= 0 && n < 4;
  const pad = n => String(n).padStart(2, '0');

  // Calendar arithmetic keeps the streak intact across 23- and 25-hour days.
  function dateKey(now, offset = 0) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, 12);
    return [day.getFullYear(), pad(day.getMonth() + 1), pad(day.getDate())].join('-');
  }

  function validDay(date) {
    return typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) &&
      dateKey(new Date(date + 'T12:00:00')) === date;
  }

  const ready = (row, today) => Boolean(row?.due && row.due <= today);
  const missed = row => Boolean(row && row.pick !== null);

  function restoreRound(value, questions) {
    if (!value || !Array.isArray(value.ids) || !Array.isArray(value.picks)) return null;
    const {ids, subject, picks, position, finished, review, difficulty = 'adaptive'} = value;
    if (!levels.includes(difficulty) || (review && difficulty !== 'adaptive')) return null;
    if (!ids.length || ids.length > roundSize || new Set(ids).size !== ids.length ||
        typeof finished !== 'boolean' || typeof review !== 'boolean' ||
        !validCount(position) || position >= ids.length ||
        picks.length < position || picks.length > position + 1 ||
        !picks.every(isChoice) || (finished && picks.length !== ids.length)) return null;
    if (ids.some(id => !questions.has(id) ||
        (difficulty !== 'adaptive' && levelOf(questions.get(id)) !== difficulty) ||
        (subject !== 'mixed' && questions.get(id).subject !== subject))) return null;
    return {ids, subject, difficulty, picks, position, finished, review};
  }

  function create(bank, storage, now = () => new Date()) {
    const questions = new Map(bank.map(q => [q.id, q]));
    const days = Object.create(null), seen = Object.create(null);
    let total = 0, correct = 0, round = null;
    let persistent = false, raw;
    try {
      if (storage === undefined) storage = window.localStorage;
      raw = storage.getItem(key);
      persistent = typeof storage.setItem === 'function';
    } catch { /* Private browsing can disable storage, including its getter. */ }

    let data;
    try { data = JSON.parse(raw || 'null'); } catch { /* Ignore a damaged save. */ }
    if (data && typeof data === 'object') {
      for (const [date, count] of Object.entries(data.days || {})) {
        if (!validDay(date) ||
            !validCount(count) || !count || !validCount(total + count)) continue;
        days[date] = count;
        total += count;
      }
      if (validCount(data.correct) && data.correct <= total) correct = data.correct;
      for (const [id, row] of Object.entries(data.seen || {})) {
        if (!questions.has(id) || !row) continue;
        const {last, attempts, misses, pick, due, stage} = row;
        if (!validCount(last) || last > total || !validCount(attempts) || !attempts ||
            attempts > last || !validCount(misses) || misses > attempts ||
            !validCount(stage) || stage > intervals.length ||
            (pick !== null && (!isChoice(pick) || pick === questions.get(id).answer || stage)) ||
            (due !== null && !validDay(due)) ||
            Boolean(due) !== Boolean(stage || pick !== null) || (due && !misses)) continue;
        seen[id] = {last, attempts, misses, pick, due, stage};
      }
      round = restoreRound(data.round, questions);
    }

    function current() {
      if (!round) return null;
      const {subject, difficulty, ids, picks, position, finished, review} = round;
      return {
        subject, difficulty, questions: ids.map(id => questions.get(id)), picks: picks.slice(),
        position, finished, review
      };
    }

    function save() {
      try {
        storage.setItem(key, JSON.stringify({days, correct, seen, round}));
        persistent = true;
      } catch { persistent = false; }
      return current();
    }

    function summary() {
      const today = now();
      const week = Array.from({length: 7}, (_, i) => {
        const date = dateKey(today, i - 6);
        return {date, count: days[date] || 0};
      });
      let streak = 0;
      const start = week[6].count ? 0 : -1;
      while (days[dateKey(today, start - streak)]) streak++;
      return {
        today: week[6].count, streak, total, correct,
        weak: Object.values(seen).filter(missed).length,
        due: Object.values(seen).filter(row => ready(row, week[6].date)).length,
        days: week, persistent, active: Boolean(round && !round.finished)
      };
    }

    function insights() {
      const today = dateKey(now());
      const rows = new Map(subjects.map(subject =>
        [subject, {subject, total: 0, correct: 0, weak: 0, due: 0}]));
      for (const [id, entry] of Object.entries(seen)) {
        const row = rows.get(questions.get(id).subject);
        if (!row) continue;
        row.total += entry.attempts;
        row.correct += entry.attempts - entry.misses;
        if (missed(entry)) row.weak++;
        if (ready(entry, today)) row.due++;
      }
      return [...rows.values()];
    }

    function mistakes() {
      return Object.keys(seen).filter(id => missed(seen[id]))
        .sort((a, b) => seen[a].due.localeCompare(seen[b].due) || seen[a].last - seen[b].last)
        .map(id => {
          const {pick, misses, due} = seen[id];
          return {question: questions.get(id), pick, misses, due};
        });
    }

    function begin(subject, mode, difficulty = 'adaptive') {
      if (!levels.includes(difficulty)) return null;
      const today = dateKey(now());
      const pool = [...questions.values()].filter(q => {
        if (subject !== 'mixed' && q.subject !== subject) return false;
        if (mode === 'due') return ready(seen[q.id], today);
        if (mode === 'retry') return missed(seen[q.id]);
        return difficulty === 'adaptive' || levelOf(q) === difficulty;
      });
      if (!pool.length) return null;

      // Reserve the first two slots for scheduled review. Fill the rest with
      // unseen material, then older practice, leaving future reviews until last.
      const ids = [], counts = new Map(), selected = {core: 0, advanced: 0};
      const adaptive = mode === 'new' && difficulty === 'adaptive';
      // Balance levels across a round, even if the bank is grouped by level.
      // Once both are represented, prefer unseen questions within each level.
      const balance = q => adaptive ? selected[levelOf(q)] : 0;
      const rank = q => {
        const row = seen[q.id];
        if (!row) return 1;
        if (ready(row, today)) return ids.length < 2 ? 0 : 2;
        return row.due ? 4 : 3;
      };
      // The first two due slots and future reviews take precedence over
      // balancing. Retry sessions follow only the review queue.
      const priority = q => {
        const group = rank(q);
        return adaptive && group > 0 && group < 4 ? 1 : group;
      };
      while (ids.length < roundSize && pool.length) {
        pool.sort((a, b) => priority(a) - priority(b) ||
          balance(a) - balance(b) || rank(a) - rank(b) ||
          (seen[a.id]?.due || '').localeCompare(seen[b.id]?.due || '') ||
          (counts.get(a.subject) || 0) - (counts.get(b.subject) || 0) ||
          (seen[a.id]?.last || 0) - (seen[b.id]?.last || 0));
        const q = pool.shift();
        ids.push(q.id);
        selected[levelOf(q)]++;
        counts.set(q.subject, (counts.get(q.subject) || 0) + 1);
      }
      round = {subject, difficulty, ids, picks: [], position: 0, finished: false, review: mode !== 'new'};
      return save();
    }

    function answer(index) {
      if (!round || round.finished || !isChoice(index) ||
          round.picks.length !== round.position) return current();
      const id = round.ids[round.position];
      const right = questions.get(id).answer === index;
      round.picks.push(index);
      const date = now(), today = dateKey(date);
      days[today] = (days[today] || 0) + 1;
      total++;
      if (right) correct++;

      // Early correct practice does not skip a scheduled interval. A mistake
      // always resets the sequence, even if the learner was reinforcing it.
      const row = seen[id] || {attempts: 0, misses: 0, pick: null, due: null, stage: 0};
      if (!right) {
        row.misses++;
        row.due = dateKey(date, 1);
        row.stage = 0;
      } else if (missed(row) || ready(row, today)) {
        const wait = intervals[row.stage];
        row.due = wait ? dateKey(date, wait) : null;
        row.stage = wait ? row.stage + 1 : 0;
      }
      row.attempts++;
      row.last = total;
      row.pick = right ? null : index;
      seen[id] = row;
      return save();
    }

    function next() {
      if (!round || round.finished || round.picks.length <= round.position) return current();
      if (round.position + 1 === round.ids.length) round.finished = true;
      else round.position++;
      return save();
    }

    return {
      summary, current, answer, next, insights, mistakes,
      start: (subject = 'mixed', difficulty = 'adaptive') => begin(subject, 'new', difficulty),
      retry: (subject = 'mixed') => begin(subject, 'retry'),
      reviewDue: (subject = 'mixed') => begin(subject, 'due')
    };
  }

  if (typeof window !== 'undefined') window.GaltiDailyModel = {create};
  if (typeof module !== 'undefined' && module.exports) module.exports = {create};
})();
