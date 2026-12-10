/* Performance review for submitted entrance mocks. */
(function () {
  'use strict';

  const states = ['correct', 'missed', 'skipped', 'credit', 'pending'];
  const empty = () => ({correct:0, missed:0, skipped:0, credit:0, pending:0, earned:0, max:0});
  const attempted = counts => counts.correct + counts.missed;
  const accuracy = counts => attempted(counts) ? Math.round(100 * counts.correct / attempted(counts)) : null;

  function summarize(rows) {
    const total = empty(), groups = new Map(), formats = new Map();
    for (const row of rows) {
      if (!states.includes(row.status)) continue;
      const group = row.group || 'Paper', format = row.label || 'Other questions';
      if (!groups.has(group)) groups.set(group, empty());
      if (!formats.has(format)) formats.set(format, empty());
      for (const counts of [total, groups.get(group), formats.get(format)]) {
        counts[row.status]++;
        if (Number.isFinite(row.earned)) counts.earned += row.earned;
        if (Number.isFinite(row.max)) counts.max += row.max;
      }
    }
    return {total, groups, formats};
  }

  function recommendation(groups) {
    const ordered = [...groups].sort((a, b) => b[1].missed - a[1].missed || b[1].skipped - a[1].skipped);
    const first = ordered[0];
    if (!first) return '';
    const [group, counts] = first;
    if (counts.missed) return 'Start with ' + group + '. You missed ' + counts.missed +
      (counts.missed === 1 ? ' question' : ' questions') + ' there. Retry ' +
      (counts.missed === 1 ? 'it' : 'them') + ' and check each answer against the final key.';
    if (counts.skipped) return 'Try the ' + counts.skipped + (counts.skipped === 1 ? ' skipped question' : ' skipped questions') +
      ' in ' + group + ' without the clock.';
    if (ordered.some(([, value]) => value.pending)) return 'Check the questions awaiting review against the official final key.';
    if (!ordered.some(([, value]) => value.correct)) return '';
    return 'You answered every scorable practice question correctly. Try another paper in this exam.';
  }

  function marks(exam, value) {
    if (exam === 'GATE') {
      const thirds = Math.round(Math.abs(value) * 3);
      const fraction = ['', '⅓', '⅔'][thirds % 3];
      const whole = Math.floor(thirds / 3);
      if (Math.abs(Math.abs(value) * 3 - thirds) < .00001) {
        return (value < 0 ? '−' : '') + (whole || !fraction ? String(whole) : '') + fraction;
      }
    }
    return String(Math.round(value * 100) / 100);
  }

  function validRecord(record) {
    return record && typeof record.id === 'string' && typeof record.edition === 'string' &&
      Number.isFinite(record.completedAt) && Number.isFinite(record.max) && Number.isFinite(record.earned) &&
      Number.isInteger(record.pending) && Number.isInteger(record.correct) && Number.isInteger(record.attempted);
  }

  function changeOnEdition(current, entries) {
    if (current.pending) return null;
    const previous = entries.find(entry => entry.id !== current.id && entry.edition === current.edition &&
      entry.max === current.max && !entry.pending && entry.completedAt < current.completedAt);
    return previous ? current.earned - previous.earned : null;
  }

  function remember(storage, exam, record) {
    if (!storage) return {entries:[record], saved:false};
    const prefix = 'galticoach.insights.v1.' + exam + '.';
    // Each attempt has an independent key so two open result tabs can save different scores.
    const records = new Map([[prefix + record.id, record]]);
    try {
      for (let i = 0; i < storage.length; i++) {
        const key = storage.key(i);
        if (!key?.startsWith(prefix) || records.has(key)) continue;
        try {
          const old = JSON.parse(storage.getItem(key));
          if (validRecord(old) && key === prefix + old.id) records.set(key, old);
        } catch { /* Only ignore the damaged attempt. */ }
      }
      const ordered = [...records].sort((a, b) => b[1].completedAt - a[1].completedAt || a[0].localeCompare(b[0]));
      const serialized = JSON.stringify(record);
      const currentKey = prefix + record.id;
      if (storage.getItem(currentKey) !== serialized) storage.setItem(currentKey, serialized);
      for (const [key] of ordered.slice(5)) storage.removeItem(key);
      return {entries:ordered.slice(0, 5).map(([, value]) => value), saved:true};
    } catch { return {entries:[record], saved:false}; }
  }

  function element(tag, value, className) {
    const node = document.createElement(tag);
    if (value !== undefined) node.textContent = value;
    if (className) node.className = className;
    return node;
  }
  function renderBreakdown(title, groups) {
    const section = element('section');
    section.append(element('h4', title));
    const list = element('ul', undefined, 'exam-insights-lines');
    for (const [group, counts] of groups) {
      const line = element('li'), stats = [];
      const rate = accuracy(counts);
      stats.push(rate === null ? 'No graded attempts' : rate + '% accuracy (' + counts.correct + '/' + attempted(counts) + ')');
      stats.push(counts.missed + ' missed', counts.skipped + ' skipped');
      if (counts.credit) stats.push(counts.credit + ' special credit');
      if (counts.pending) stats.push(counts.pending + ' pending');
      line.append(element('strong', group), element('span', stats.join(' · ')));
      list.append(line);
    }
    section.append(list);
    return section;
  }

  function mount(host, {exam, edition, attemptId, completedAt, rows}) {
    if (!host || !attemptId || !['GATE', 'NEET', 'NEET-UG'].includes(exam) || !Array.isArray(rows) || !rows.length) return;
    const {total, groups, formats} = summarize(rows);
    const time = String(attemptId).match(/\b\d{13}\b/)?.[0];
    const record = {id:String(attemptId), edition, completedAt:Number.isFinite(completedAt) ? completedAt : Number(time) || Date.now(),
      earned:total.earned, max:total.max, pending:total.pending, correct:total.correct, attempted:attempted(total)};
    let storage;
    try { storage = window.localStorage; } catch { /* Stored history is optional. */ }
    const history = remember(storage, exam, record);
    const details = element('details', undefined, 'exam-insights');
    details.append(element('summary', 'Performance breakdown'));
    const content = element('div', undefined, 'exam-insights-body');
    const next = recommendation(groups);
    if (next) content.append(element('p', next, 'exam-insights-focus'));
    content.append(renderBreakdown(exam === 'GATE' ? 'By section' : 'By subject', groups));
    if (formats.size > 1) content.append(renderBreakdown('By question type', formats));
    content.append(element('p', 'Accuracy is the share of graded attempts you answered correctly. Special credits and questions awaiting review are excluded.', 'exam-insights-note'));

    const recent = element('section');
    recent.append(element('h4', history.saved ? 'Recent mocks on this device' : 'This mock'));
    const delta = changeOnEdition(record, history.entries);
    if (delta !== null) {
      const difference = Math.abs(delta) < .00001 ? 'You matched your previous score on this paper.' :
        'You scored ' + marks(exam, Math.abs(delta)) + (Math.abs(Math.abs(delta) - 1) < .00001 ? ' mark ' : ' marks ') +
        (delta > 0 ? 'higher' : 'lower') + ' than on your previous attempt at this paper.';
      recent.append(element('p', difference, 'exam-insights-note'));
    }
    const list = element('ol', undefined, 'exam-insights-lines');
    for (const item of history.entries) {
      const line = element('li');
      const score = item.pending ? 'Score pending review' : marks(exam, item.earned) + ' / ' + marks(exam, item.max) + ' marks';
      const date = new Date(item.completedAt).toLocaleDateString('en-IN', {day:'numeric', month:'short', year:'numeric'});
      const rate = item.attempted ? Math.round(100 * item.correct / item.attempted) + '% accuracy' : 'No graded attempts';
      line.append(element('strong', item.edition), element('span', [item.id === record.id ? 'This attempt' : '', date, score, rate].filter(Boolean).join(' · ')));
      list.append(line);
    }
    recent.append(list);
    if (history.entries.length > 1) recent.append(element('p', 'Each score uses the marking scheme of its own paper.', 'exam-insights-note'));
    content.append(recent);
    details.append(content);
    host.replaceChildren(details);
  }

  const api = {mount, summarize, accuracy, marks, recommendation, remember, changeOnEdition};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.GaltiInsights = api;
})();
