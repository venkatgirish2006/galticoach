/* Saved original exam questions and the dates a learner chooses for revision. */
(function () {
  'use strict';

  const prefix = 'galticoach.revision.v1.';
  const exams = new Set(['GATE', 'NEET']);
  const cache = new Map(), pending = new Map(), mounts = new Map();
  const intervals = [3, 7, 14];
  const dayFormat = new Intl.DateTimeFormat(undefined,{year:'numeric', month:'short', day:'numeric'});

  function dayAfter(days, now = new Date()) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
    return [date.getFullYear(), String(date.getMonth() + 1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-');
  }
  function nextReview(streak, recall, now) {
    if (!recall) return {streak:0, due:dayAfter(1,now)};
    const next = Math.min(streak + 1, intervals.length);
    return {streak:next, due:dayAfter(intervals[next - 1],now)};
  }
  function validDay(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(value + 'T12:00:00');
    return Number.isFinite(date.getTime()) && dayAfter(0,date) === value;
  }
  function paperURL(value, base) {
    try {
      const url = new URL(value, base);
      if (url.username || url.password || !['http:', 'https:'].includes(url.protocol)) return null;
      const isLocal = url.origin === new URL(base).origin;
      const published = url.protocol === 'https:' && /^(?:(?:www\.)?nta\.ac\.in|cdnbbsr\.s3waas\.gov\.in|gate\d{0,4}\.(?:iitm|iisc|iitg|iitk|iitr|iitkgp|iitb|iitd)\.ac\.in)$/.test(url.hostname);
      if (!isLocal && !published) return null;
      if (!/\.pdf$/i.test(url.pathname) && !(isLocal && /\/exam-file\/\d{4}\/[\w-]+\/paper$/.test(url.pathname))) return null;
      if (url.hash && !/^#page=[1-9]\d*$/.test(url.hash)) return null;
      return url.href;
    } catch { return null; }
  }
  function validated(info, base) {
    if (!info || ['id', 'title', 'source', 'url', 'answer'].some(name => typeof info[name] !== 'string' || !info[name].trim())) return null;
    const url = paperURL(info.url, base);
    if (!url) return null;
    return {id:info.id, title:info.title, source:info.source, url, answer:info.answer};
  }

  function records(exam) {
    const start = prefix + exam + '.';
    const saved = new Map();
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key?.startsWith(start)) continue;
        let item;
        try { item = JSON.parse(localStorage.getItem(key)); } catch { continue; }
        if (!validated(item, document.baseURI) || !validDay(item.due) ||
            !Number.isInteger(item.streak) || item.streak < 0 || item.streak > intervals.length || key !== start + item.id) continue;
        saved.set(item.id, item);
      }
      cache.set(exam, saved);
    } catch { /* Restricted browser storage still permits in-tab revision. */ }
    const rows = new Map(cache.get(exam));
    for (const [key,value] of pending) {
      if (!key.startsWith(start)) continue;
      if (value) rows.set(value.id, value);
      else rows.delete(key.slice(start.length));
    }
    return rows;
  }

  function refresh(exam) {
    for (const [host, view] of mounts) {
      if (!host.isConnected) mounts.delete(host);
      else if (view.exam === exam) view.render();
    }
  }
  function store(exam, id, item) {
    const key = prefix + exam + '.' + id;
    let persisted = true;
    try {
      if (item) localStorage.setItem(key, JSON.stringify(item));
      else localStorage.removeItem(key);
      pending.delete(key);
    } catch { pending.set(key, item); persisted = false; }
    refresh(exam);
    return persisted;
  }
  function save(exam, value) {
    if (!exams.has(exam)) return 'invalid';
    const info = validated(value, document.baseURI);
    if (!info) return 'invalid';
    const current = records(exam);
    if (current.has(info.id)) return pending.has(prefix + exam + '.' + info.id) ? 'memory' : 'exists';
    return store(exam, info.id, {...info, due:dayAfter(0), streak:0}) ? 'saved' : 'memory';
  }

  function element(tag, text) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    return node;
  }
  function button(label, handler) {
    const node = element('button', label);
    node.type = 'button'; node.className = 'secondary-button';
    node.addEventListener('click', handler);
    return node;
  }
  function formatDay(day) {
    return dayFormat.format(new Date(day + 'T12:00:00'));
  }
  function mount(host, exam) {
    if (!host || !exams.has(exam)) return;
    const box = element('details'), summary = element('summary'), body = element('div');
    box.className = 'exam-notebook';
    const note = element('p', (exam === 'GATE' ? 'Save questions from daily sets or mock results.' : 'Save questions from your mock results.') +
      ' Reveal the official answer, then choose when to review each one.');
    const filter = element('select');
    filter.setAttribute('aria-label','Revision questions to show');
    filter.append(new Option('All saved questions','all'), new Option('Due now','due'));
    const notice = element('p'), list = element('ul');
    notice.setAttribute('role','status');
    let visibleLimit = 12;
    const more = button('Show more questions', () => {
      const nextIndex = visibleLimit;
      visibleLimit += 12; render(); list.children[nextIndex]?.focus();
    });
    body.append(note,filter,notice,list,more); box.append(summary,body); host.replaceChildren(box);

    function render() {
      const today = dayAfter(0);
      const all = [...records(exam).values()].sort((a,b) => a.due.localeCompare(b.due) || a.source.localeCompare(b.source) || a.title.localeCompare(b.title,undefined,{numeric:true}));
      const due = all.filter(item => item.due <= today);
      summary.textContent = 'Revision notebook · ' + all.length + ' saved · ' + due.length + ' due';
      filter.hidden = all.length === 0;
      list.replaceChildren();
      const shown = filter.value === 'due' ? due : all;
      more.hidden = shown.length <= visibleLimit;
      if (!shown.length) {
        if (all.length) list.append(element('li', 'You have reviewed all questions due today.'));
        return;
      }
      for (const item of shown.slice(0,visibleLimit)) {
        const entry = element('li'), name = element('strong',item.title);
        entry.dataset.notebookId = item.id; entry.tabIndex = -1;
        const source = element('p', item.source + ' · Due ' + formatDay(item.due));
        const link = element('a','Open original question'); link.href = item.url; link.target = '_blank'; link.rel = 'noopener noreferrer';
        const reveal = element('details'); reveal.append(element('summary','Reveal official answer'),element('p',item.answer));
        const actions = element('div'); actions.className = 'exam-notebook-actions';
        function change(recall) {
          const current = records(exam).get(item.id);
          if (!current) { render(); return; }
          const update = recall === null ? null : {...current,...nextReview(current.streak, recall)};
          const persisted = store(exam,item.id,update);
          notice.textContent = (update ? 'Review scheduled for ' + formatDay(update.due) + '.' : 'Question removed.') +
            (persisted ? '' : ' Browser storage is unavailable. This change lasts for this tab.');
          const focus = [...list.children].find(node => node.dataset.notebookId === item.id);
          (focus || (filter.hidden ? summary : filter)).focus();
        }
        actions.append(button('Review tomorrow',()=>change(false)),button('Got it',()=>change(true)),button('Remove',()=>change(null)));
        entry.append(name,source,link,reveal,actions); list.append(entry);
      }
    }
    filter.addEventListener('change',() => { visibleLimit = 12; render(); });
    for (const [el] of mounts) if (!el.isConnected) mounts.delete(el);
    mounts.set(host,{exam,render});
    render();
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = {dayAfter,nextReview,paperURL};
  if (typeof window === 'undefined') return;
  window.addEventListener('storage', event => {
    if (event.key === null || event.key?.startsWith(prefix)) for (const exam of exams) refresh(exam);
  });
  window.GaltiNotebook = {mount,save};
})();
