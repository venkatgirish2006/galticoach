/* Only a deliberate save persists a question. Photos and OCR data stay out of this store. */
(function () {
  'use strict';
  const key = 'galticoach.saved-solutions.v1';
  const subjects = { maths: 'Maths', physics: 'Physics', chemistry: 'Chemistry', biology: 'Biology' };
  const levels = { c9: 'Class 9', c10: 'Class 10', i1: 'Inter 1', i2: 'Inter 2' };
  const limit = 200;
  const noteLimit = 1500;

  const text = (value, max) =>
    typeof value === 'string' && value.length <= max ? value.trim() : '';

  function cleanSolution(input) {
    if (!input || typeof input.subject !== 'string' || typeof input.level !== 'string' ||
        !Object.hasOwn(subjects, input.subject) || !Object.hasOwn(levels, input.level)) return null;
    const question = text(input.question, 1200);
    const raw = input.result;
    if (!question || !raw || raw.ok === false || !Array.isArray(raw.steps) || raw.steps.length > 80) return null;
    const steps = raw.steps.map(step => text(step, 2400));
    const answer = text(raw.answer, 3600);
    if (!answer || !steps.length || steps.some(step => !step)) return null;
    const result = {
      topic: text(raw.topic, 240), steps, answer,
      equation: text(raw.equation, 1200), interpretation: text(raw.interpretation, 2400),
    };
    const title = text(raw.source?.title, 240);
    const url = text(raw.source?.url, 500);
    if (title && /^https:\/\/openstax\.org\/books\/biology-2e\/pages\/[a-z0-9-]+$/i.test(url)) {
      result.source = {title, url};
    }
    return {subject: input.subject, level: input.level, question, result};
  }

  function identity(item) {
    // One word problem can have multiple equations confirmed by the learner.
    return JSON.stringify([item.subject, item.level, item.question, item.result.equation, item.result.answer]);
  }

  function restoreRow(row) {
    const item = cleanSolution(row);
    if (!item || !Number.isSafeInteger(row.savedAt) || row.savedAt < 0 || row.savedAt > 8.64e15) return null;
    const note = typeof row.note === 'string' ? row.note.slice(0, noteLimit) : '';
    return {...item, savedAt: row.savedAt, note};
  }

  function matches(row, query, subject) {
    if (subject && row.subject !== subject) return false;
    const result = row.result;
    const fields = [row.question, row.note, subjects[row.subject], levels[row.level],
      result.topic, result.equation, result.interpretation, result.answer, ...result.steps];
    const terms = query.trim().toLowerCase().split(/\s+/);
    const content = fields.join(' ').toLowerCase();
    return terms.every(term => content.includes(term));
  }

  function createStore(storage, now = Date.now) {
    const items = new Map();
    let persistent = Boolean(storage);
    let dirty = false;
    function reload() {
      if (dirty || !storage) return;
      try {
        const value = JSON.parse(storage.getItem(key) || '[]');
        if (!Array.isArray(value)) return;
        items.clear();
        for (const candidate of value) {
          const row = restoreRow(candidate);
          if (row) items.set(identity(row), row);
          if (items.size === limit) break;
        }
        persistent = true;
      } catch { persistent = false; }
    }
    function commit() {
      try {
        storage.setItem(key, JSON.stringify([...items.values()]));
        persistent = true;
        dirty = false;
      } catch {
        persistent = false;
        dirty = true;
      }
    }
    reload();
    return {
      get persistent() { return persistent; },
      reload,
      count: () => items.size,
      has: id => items.has(id),
      list(query = '', subject = '') {
        return [...items.values()].filter(row => matches(row, query, subject))
          .sort((a, b) => b.savedAt - a.savedAt);
      },
      save(input) {
        const item = cleanSolution(input);
        if (!item) return 'invalid';
        reload();
        const id = identity(item);
        if (items.has(id)) return 'exists';
        if (items.size >= limit) return 'full';
        items.set(id, {...item, savedAt: now(), note: ''});
        commit();
        return 'saved';
      },
      note(id, value) {
        if (typeof value !== 'string') return false;
        reload();
        const row = items.get(id);
        if (!row) return false;
        row.note = value.slice(0, noteLimit);
        commit();
        return true;
      },
      remove(id) {
        reload();
        if (!items.delete(id)) return false;
        commit();
        return true;
      },
    };
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {createStore, cleanSolution, identity, key, limit, noteLimit};
  }
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  let storage;
  try { storage = window.localStorage; } catch { /* In-memory notebook for restricted contexts. */ }
  const book = createStore(storage);
  const dateFormat = new Intl.DateTimeFormat(undefined, {day:'numeric', month:'short', year:'numeric'});
  const paths = {
    bookmark: 'M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1Z',
    close: 'm6 6 12 12M6 18 18 6',
    search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Zm-2 5.5 5 5',
    down: 'm6 9 6 6 6-6',
    delete: 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
    note: 'M4 3h16v13l-5 5H4zM15 21v-5h5M8 8h8M8 12h5',
  };
  function icon(name) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('class', 'sn-icon sn-' + name);
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', paths[name]);
    svg.append(path);
    return svg;
  }
  function el(tag, cls, copy) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (copy != null) node.textContent = copy;
    return node;
  }
  function button(cls, label, handler, glyph) {
    const node = el('button', cls, label);
    node.type = 'button';
    if (glyph) node.prepend(icon(glyph));
    node.addEventListener('click', handler);
    return node;
  }
  function live(cls) {
    const node = el('p', cls);
    node.setAttribute('role', 'status');
    return node;
  }

  let offered = null;
  const controls = el('div', 'sn-controls');
  controls.hidden = true;
  const toggle = button('sn-toggle', '', toggleSaved, 'bookmark');
  const toggleText = el('span');
  toggle.append(toggleText);
  const browse = button('sn-text', 'View saved', open);
  const feedback = live('sn-feedback');
  controls.append(toggle, browse, feedback);
  document.getElementById('worked-solution')?.append(controls);

  const dialog = el('dialog', 'sn-dialog');
  dialog.setAttribute('aria-labelledby', 'sn-heading');
  const shell = el('div', 'sn-shell');
  const head = el('header', 'sn-head');
  const headIcon = el('span', 'sn-symbol');
  headIcon.append(icon('bookmark'));
  const title = el('h2', '', 'Saved solutions');
  title.id = 'sn-heading';
  const close = button('sn-close-button', '', () => dialog.close(), 'close');
  close.setAttribute('aria-label', 'Close saved solutions');
  close.autofocus = true;
  head.append(headIcon, title, close);
  const filters = el('div', 'sn-filters');
  const field = el('label', 'sn-search-field');
  const search = el('input');
  search.type = 'search';
  search.placeholder = 'Search questions or notes';
  search.setAttribute('aria-label', 'Search saved solutions');
  search.maxLength = 180;
  field.append(icon('search'), search);
  const filter = el('label', 'sn-select-field');
  const select = el('select');
  select.setAttribute('aria-label', 'Filter saved solutions by subject');
  select.append(new Option('All subjects', ''));
  for (const [slug, name] of Object.entries(subjects)) select.append(new Option(name, slug));
  filter.append(select, icon('down'));
  filters.append(field, filter);
  const summary = live('sn-summary');
  const list = el('div', 'sn-list');
  const footer = el('p', 'sn-privacy');
  shell.append(head, filters, summary, list, footer);
  dialog.append(shell);
  document.body.append(dialog);

  function updateControls() {
    if (offered) {
      const saved = book.has(identity(offered));
      toggle.setAttribute('aria-pressed', String(saved));
      toggleText.textContent = saved ? 'Saved' : 'Save solution';
      toggle.title = saved ? 'Remove this solution from your notebook' : 'Save this solution for later';
      browse.hidden = book.count() === 0;
    }
    footer.textContent = book.persistent
      ? 'Saved in this browser. Photos are never included.'
      : 'Storage unavailable. Changes will only last in this tab.';
  }
  function changed() {
    updateControls();
    window.dispatchEvent(new Event('galti-saved-change'));
  }
  function offer(input) {
    offered = cleanSolution(input);
    controls.hidden = !offered;
    feedback.textContent = '';
    book.reload();
    updateControls();
  }
  function toggleSaved() {
    if (!offered) return;
    const id = identity(offered);
    if (book.has(id)) {
      if (!remove(id)) return;
      feedback.textContent = book.persistent ? 'Removed from saved solutions.' : 'Removed in this tab only.';
    } else {
      const status = book.save(offered);
      if (status === 'full') {
        feedback.textContent = 'Your notebook holds ' + limit + ' solutions. Remove one before saving another.';
        return;
      }
      feedback.textContent = book.persistent ? 'Saved in this browser.' : 'Saved for this tab only. Browser storage is unavailable.';
      changed();
    }
  }
  function remove(id) {
    if (!window.confirm('Remove this saved solution and its personal note?')) return false;
    book.remove(id);
    feedback.textContent = '';
    changed();
    return true;
  }

  function entry(row) {
    const id = identity(row);
    const card = el('details', 'sn-entry');
    const heading = el('summary', 'sn-row');
    const meta = el('span', 'sn-meta');
    const subject = el('span', 'sn-subject', subjects[row.subject]);
    subject.dataset.subject = row.subject;
    const date = el('time', '', dateFormat.format(row.savedAt));
    date.dateTime = new Date(row.savedAt).toISOString();
    meta.append(subject, el('span', '', levels[row.level]), date);
    const prompt = el('strong', 'sn-prompt', row.question);
    const topic = el('span', 'sn-topic', row.result.topic);
    const hasNote = el('span', 'sn-has-note', 'Note');
    hasNote.prepend(icon('note'));
    hasNote.hidden = !row.note.trim();
    topic.append(hasNote);
    heading.append(meta, prompt, topic, icon('down'));
    card.append(heading);

    card.addEventListener('toggle', () => {
      if (!card.open || card.childElementCount > 1) return;
      const body = el('div', 'sn-detail');
      const result = row.result;
      if (result.equation) {
        if (result.interpretation) body.append(el('p', 'sn-meaning', result.interpretation));
        body.append(el('p', 'sn-equation', result.equation));
      }
      const steps = el('ol', 'sn-steps');
      for (const step of result.steps) steps.append(el('li', '', step));
      const answer = el('div', 'sn-answer');
      answer.append(el('span', '', 'Answer'), el('strong', '', result.answer));
      body.append(steps, answer);
      if (result.source) {
        const link = el('a', 'sn-source', result.source.title);
        link.href = result.source.url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        body.append(link);
      }
      const label = el('label', 'sn-label', 'Personal note');
      const notes = el('textarea', 'sn-notes');
      notes.rows = 2;
      notes.maxLength = noteLimit;
      notes.placeholder = 'What would help you remember this next time?';
      notes.value = row.note;
      label.append(notes);
      const bottom = el('div', 'sn-actions');
      const status = live('sn-note-status');
      status.textContent = book.persistent ? 'Notes save automatically' : 'This tab only';
      notes.addEventListener('input', () => {
        const ok = book.note(id, notes.value);
        if (!ok) {
          status.textContent = 'This solution was removed in another tab.';
          return;
        }
        hasNote.hidden = !notes.value.trim();
        status.textContent = book.persistent ? 'Note saved' : 'Note saved in this tab only';
        updateControls();
      });
      const discard = button('sn-remove', 'Remove', () => {
        if (!remove(id)) return;
        const index = [...list.children].indexOf(card);
        render(false);
        const next = list.children[index] || list.lastElementChild;
        (next?.querySelector('summary') || search).focus();
      }, 'delete');
      bottom.append(status, discard);
      body.append(label, bottom);
      card.append(body);
    });
    return card;
  }
  function render(scroll = true) {
    const rows = book.list(search.value, select.value);
    const count = book.count();
    summary.textContent = rows.length === count
      ? count + (count === 1 ? ' solution' : ' solutions')
      : rows.length + ' of ' + count + ' solutions';
    if (!rows.length) {
      const empty = el('div', 'sn-empty');
      empty.append(icon(count ? 'search' : 'bookmark'),
        el('h3', '', count ? 'No matching solutions' : 'No saved solutions yet'),
        el('p', '', count ? 'Try another subject or a shorter search.' : 'Choose “Save solution” below a worked answer in Scan & solve to keep it here.'));
      if (count) empty.append(button('sn-text', 'Clear filters', () => {
        select.value = search.value = '';
        render();
        search.focus();
      }));
      list.replaceChildren(empty);
    } else list.replaceChildren(...rows.map(entry));
    if (scroll) list.scrollTop = 0;
    updateControls();
  }
  function open() {
    book.reload();
    select.value = search.value = '';
    render();
    if (!dialog.open) dialog.showModal();
  }
  search.addEventListener('input', () => render());
  select.addEventListener('change', () => render());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  window.addEventListener('storage', event => {
    if (event.key !== key && event.key !== null) return;
    book.reload();
    changed();
    if (dialog.open && !document.activeElement?.matches('.sn-notes')) render(false);
  });
  window.GaltiSaved = {offer, open, count: () => book.count()};
})();
