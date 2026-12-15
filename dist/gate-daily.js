/* A short paper-specific round, separate from mocks and the revision class. */
(() => {
  'use strict';
  const get = (id) => document.getElementById(id);
  const panel = get('gd-panel'),
    sheet = get('gd-sheet'),
    paper = get('gd-paper'),
    selector = get('gd-code');
  const selected = 'galticoach.gate.daily.paper';
  const names = {
    ...window.GaltiGateFamilies,
    GA: 'General Aptitude',
    TF: 'Textile Engineering (historic)',
  };
  // RA is new in the 2027 catalogue and has no past paper of its own.
  delete names.RA;
  const codes = Object.keys(names).sort();
  const shortNames = {
    CS: 'Computer Science',
    DA: 'Data Science & AI',
    EE: 'Electrical',
    EC: 'Electronics',
    CE: 'Civil Engineering',
    ME: 'Mechanical',
    GA: 'General Aptitude',
  };
  const mobile = window.matchMedia('(max-width:800px)');
  const dayFormat = new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  let code = 'CS',
    model = null,
    shown = null,
    reviewing = -1,
    focused = false;
  try {
    const last = localStorage.getItem(selected);
    if (codes.includes(last)) code = last;
  } catch {}
  function node(tag, css = '', text = '') {
    const n = document.createElement(tag);
    n.className = css;
    n.textContent = text;
    return n;
  }
  function button(text, css, action) {
    const b = node('button', css, text);
    b.type = 'button';
    b.addEventListener('click', action);
    return b;
  }
  function picker(select, available) {
    select.replaceChildren(
      ...available.map((item) => {
        const option = new Option(item + ' · ' + (shortNames[item] || names[item]), item);
        option.title = names[item];
        return option;
      }),
    );
    select.value = code;
  }
  picker(paper, codes);
  picker(selector, codes);
  function homeTile() {
    const state = model?.summary(code) || window.GaltiGateDailyModel.preview(code);
    const label = state.finished
      ? 'View results'
      : state.answered
        ? 'Resume set'
        : 'Start GATE set';
    get('gd-start').textContent = label;
    get('gd-description').textContent = state.finished
      ? 'Today’s ' + code + ' set is complete. Your next set unlocks tomorrow.'
      : state.answered
        ? code + ' · ' + state.answered + ' of 5 checked today. Continue from your last question.'
        : 'Five past-paper questions with official keys. A new set every day.';
    paper.title = names[code];
  }
  function remember(next) {
    if (!codes.includes(next)) return;
    code = next;
    paper.value = code;
    selector.value = code;
    try {
      localStorage.setItem(selected, code);
    } catch {}
    homeTile();
  }
  function openGate() {
    location.hash = 'gate-daily';
    window.scrollTo(0, 0);
  }
  paper.addEventListener('change', () => remember(paper.value));
  selector.addEventListener('change', () => {
    remember(selector.value);
    loadRound();
  });
  get('gd-start').addEventListener('click', openGate);
  get('gate-daily-activity').addEventListener('click', () => {
    const value = get('gate-paper').value;
    if (codes.includes(value)) remember(value);
    else remember('GA');
    openGate();
  });
  get('gd-exit').addEventListener('click', () => {
    get('gate-tab').click();
    window.scrollTo(0, 0);
  });
  const idFor = ({ row, q }) => row.year + '|' + row.code + '|' + q.section + '|' + q.n;
  const keyValue = (key) =>
    Array.isArray(key)
      ? key[0] === key[1]
        ? String(key[0])
        : key.join(' to ')
      : key.split('').join(', ');
  const answerFor = (q) => [q.answer, ...(q.alternates || [])].map(keyValue).join(' or ');
  const sourceFor = ({ row, q }) =>
    'GATE ' + row.year + ' · ' + row.code + ' · ' + q.section + ' Q' + q.n;
  const marks = (value) => window.GaltiGate.displayMarks(value);
  const dateString = (day) => dayFormat.format(new Date(day + 'T12:00:00'));
  function paperView(ref) {
    if (!ref || panel.hidden) return;
    const { row, q, page } = ref;
    get('gd-document').hidden = false;
    get('gd-source').textContent =
      row.year + ' ' + row.code + ' · ' + q.section + ' Q' + q.n + ' · Page ' + page;
    get('gd-original').href = window.GaltiGate.openPaperURL(row, page);
    if (window.GaltiGate.hasPaperService()) {
      window.GaltiDailyReader.show(window.GaltiGate.filePath(row, 'paper'), page);
    } else {
      get('gd-reader').textContent =
        'Open the original PDF on page ' + page + ' if the preview is unavailable.';
    }
  }
  function openQuestion(ref) {
    const target = get('gd-document');
    target.tabIndex = -1;
    paperView(ref);
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'start' });
  }
  function goAnswer() {
    const title = get('gd-question') || get('gd-score');
    title?.focus({ preventScroll: true });
    sheet.scrollIntoView({ block: 'start' });
  }
  get('gd-to-answer').addEventListener('click', goAnswer);
  function saveButton(ref) {
    const save = button('Save for revision', 'gc-link', () => {
      if (!window.GaltiNotebook) {
        save.textContent = 'Reload to use the notebook';
        return;
      }
      const status = window.GaltiNotebook.save('GATE', {
        id: idFor(ref),
        title: ref.q.section + ' · Question ' + ref.q.n,
        source: 'GATE ' + ref.row.year + ' ' + ref.row.code + ' · Daily practice',
        url: window.GaltiGate.openPaperURL(ref.row, ref.page),
        answer: answerFor(ref.q),
      });
      save.textContent = {
        saved: 'Saved for revision',
        memory: 'Saved in this tab',
        exists: 'Already saved',
        invalid: 'Could not save this question',
      }[status];
      save.disabled = status !== 'invalid';
    });
    return save;
  }
  function inlineFeedback(ref, response) {
    const { q } = ref;
    const grade = window.GaltiGate.grade(q, response);
    const box = node('div', 'gd-response ' + (grade.status === 'Correct' ? 'is-right' : ''));
    box.setAttribute('role', 'status');
    box.append(
      node('strong', '', grade.status + ' · ' + marks(grade.thirds) + ' marks'),
      node('p', '', 'Official answer · ' + answerFor(q)),
      saveButton(ref),
    );
    return box;
  }
  function refreshDay() {
    if (!model || !shown || shown.date === model.summary(code).date) return false;
    loadRound();
    get('gd-note').hidden = false;
    get('gd-note').textContent = 'A new day has started. This is today’s set for ' + code + '.';
    return true;
  }
  function check(response) {
    if (refreshDay()) return;
    shown = model.answer(response);
    render();
    get('gd-next')?.focus();
  }
  function inputForm(ref, locked, value) {
    const q = ref.q,
      form = node('form', 'gd-form');
    const error = node('p', 'gd-error');
    error.setAttribute('role', 'alert');
    error.hidden = true;
    const label =
      q.type === 'MCQ'
        ? 'Choose one option'
        : q.type === 'MSQ'
          ? 'Choose all that apply'
          : 'Enter a numerical answer';
    const fields = node('fieldset', 'gd-options');
    fields.append(node('legend', '', label));
    if (q.type === 'NAT') {
      const input = node('input', 'gd-number');
      input.type = 'text';
      input.inputMode = 'decimal';
      input.autocomplete = 'off';
      input.setAttribute('aria-label', 'Numerical answer');
      input.placeholder = 'Your answer';
      input.maxLength = 40;
      if (locked && value !== null) input.value = String(value);
      fields.append(input);
    } else {
      for (const letter of 'ABCD') {
        const choice = node('label', 'gd-choice');
        const input = node('input');
        input.type = q.type === 'MCQ' ? 'radio' : 'checkbox';
        input.name = 'daily-option';
        input.value = letter;
        input.checked = locked && typeof value === 'string' && value.includes(letter);
        choice.append(input, document.createTextNode('Option ' + letter));
        fields.append(choice);
      }
    }
    fields.disabled = locked;
    form.append(fields);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (locked || form.dataset.locked) return;
      let response;
      if (q.type === 'NAT') {
        const raw = fields.querySelector('input').value.trim().replace(/−/g, '-');
        if (/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(raw) && Number.isFinite(Number(raw)))
          response = Number(raw);
      } else
        response =
          Array.from(fields.querySelectorAll(':checked'), (n) => n.value).join('') || undefined;
      if (response === undefined) {
        error.hidden = false;
        error.textContent =
          q.type === 'NAT'
            ? 'Enter a finite number, such as −0.5.'
            : 'Select an option or skip the question.';
        fields.querySelector('input')?.focus();
        return;
      }
      form.dataset.locked = 'true';
      check(response);
    });
    if (!locked) {
      const actions = node('div', 'gc-controls');
      const submit = node('button', 'gc-action gc-solid', 'Check answer');
      submit.type = 'submit';
      actions.append(
        submit,
        button('Skip', 'gc-link', () => check(null)),
      );
      form.append(error, actions);
    }
    return form;
  }
  function question() {
    const { position, questions, responses } = shown;
    const ref = questions[position],
      q = ref.q,
      locked = position < responses.length;
    const meta = node('div', 'gc-between gc-question-meta');
    meta.append(
      node(
        'span',
        '',
        code + ' · ' + q.type + ' · ' + q.marks + (q.marks === 1 ? ' mark' : ' marks'),
      ),
      node('span', '', position + 1 + ' of ' + questions.length),
    );
    const track = node('div', 'gc-track');
    questions.forEach((r, i) =>
      track.append(
        node(
          'span',
          i < responses.length
            ? window.GaltiGate.grade(r.q, responses[i]).status === 'Correct'
              ? 'hit'
              : 'miss'
            : i === position
              ? 'current'
              : '',
        ),
      ),
    );
    const title = node('h2', '', q.section + ' · Question ' + q.n);
    title.id = 'gd-question';
    title.tabIndex = -1;
    const source = node(
      'p',
      'gc-copy',
      'GATE ' + ref.row.year + ' ' + ref.row.code + ' · PDF page ' + ref.page,
    );
    const link = button('View question paper', 'gc-link gd-jump', () => openQuestion(ref));
    sheet.append(meta, track, title, source, link, inputForm(ref, locked, responses[position]));
    if (locked) {
      const next = button(
        position === questions.length - 1 ? 'View results' : 'Next question',
        'gc-action gc-solid',
        () => {
          if (refreshDay()) return;
          shown = model.next();
          reviewing = -1;
          render();
          if (mobile.matches && !shown.finished) openQuestion(shown.questions[shown.position]);
          else goAnswer();
        },
      );
      next.id = 'gd-next';
      sheet.append(inlineFeedback(ref, responses[position]), next);
    } else {
      const tip =
        q.type === 'MCQ'
          ? 'A wrong answer loses one third of the available marks.'
          : q.type === 'MSQ'
            ? 'Mark every correct option. There is no partial credit or negative marking.'
            : 'Enter the number without units. The official answer range is accepted.';
      sheet.append(node('p', 'gc-small gd-tip', tip));
    }
    paperView(ref);
  }
  function results() {
    const title = node('h2', '', marks(shown.thirds) + ' / ' + shown.possible + ' marks');
    title.id = 'gd-score';
    title.tabIndex = -1;
    sheet.append(
      node('p', 'gc-small', code + ' · Daily set complete'),
      title,
      node(
        'p',
        'gc-copy',
        shown.correct + ' of ' + shown.questions.length + ' correct. A new set arrives tomorrow.',
      ),
    );
    const entries = node('div', 'gd-results');
    shown.questions.forEach((ref, i) => {
      const choice = shown.responses[i],
        result = window.GaltiGate.grade(ref.q, choice);
      const details = node('details', 'gd-entry');
      details.open = reviewing === i;
      const summary = node('summary', '', sourceFor(ref) + ' · ' + result.status);
      details.append(
        summary,
        node('p', 'gc-copy', 'Your answer · ' + (choice ?? 'Skipped')),
        inlineFeedback(ref, choice),
        button('View question', 'gc-link', () => {
          reviewing = i;
          openQuestion(ref);
        }),
      );
      entries.append(details);
    });
    sheet.append(
      entries,
      button('Back to dashboard', 'gc-action gc-soft', () => {
        get('home-tab').click();
        window.scrollTo(0, 0);
      }),
    );
    if (reviewing < 0)
      reviewing = shown.questions.findIndex(
        (ref, i) => window.GaltiGate.grade(ref.q, shown.responses[i]).status !== 'Correct',
      );
    if (reviewing < 0) reviewing = 0;
    paperView(shown.questions[reviewing]);
    get('gd-to-answer').textContent = 'Back to results';
  }
  function render() {
    if (!shown || panel.hidden) return;
    document.title = 'GaltiCoach · GATE daily practice';
    get('gd-date').textContent = dateString(shown.date);
    get('gd-streak').textContent = shown.streak + '-day streak';
    get('gd-note').hidden = shown.persistent;
    if (!shown.persistent)
      get('gd-note').textContent =
        'Progress can only be kept in this tab because browser storage is unavailable.';
    get('gd-grid').classList.toggle('gd-finished', shown.finished);
    get('gd-to-answer').textContent =
      shown.answered > shown.position ? 'See feedback' : 'Answer question';
    sheet.replaceChildren();
    if (shown.finished) results();
    else question();
    homeTile();
  }
  function loadRound() {
    if (panel.hidden || !model) return;
    if (!model.available().includes(code)) remember('CS');
    reviewing = -1;
    shown = model.open(code);
    render();
    if (!focused) {
      focused = true;
      window.scrollTo(0, 0);
    }
  }
  function ready() {
    if (model || !window.GaltiGate || !window.GaltiGateDailyModel) return;
    model = window.GaltiGateDailyModel.create({
      keys: window.GaltiOfficialKeys,
      pages: window.GaltiGatePages,
      mockPages: window.GaltiGateMockPages,
      papers: window.GaltiGateArchive.papers,
      grade: window.GaltiGate.grade,
    });
    const available = codes.filter((c) => model.available().includes(c));
    if (!available.includes(code)) code = 'CS';
    picker(selector, available);
    picker(paper, available);
    homeTile();
    loadRound();
  }
  window.addEventListener('galti-section', () => {
    if (panel.hidden) {
      focused = false;
      window.GaltiDailyReader.clear();
      homeTile();
    } else if (model) loadRound();
    else ready();
  });
  window.addEventListener('storage', (e) => {
    if (e.key !== null && e.key !== 'galticoach.gate-daily.v1.' + code) return;
    if (model) {
      model = null;
      ready();
    } else homeTile();
  });
  window.addEventListener('galti-gate-ready', ready);
  window.addEventListener('gate-paper-service-ready', () => {
    if (!panel.hidden && shown)
      paperView(shown.questions[shown.finished ? reviewing : shown.position]);
  });
  function refresh() {
    if (document.hidden) return;
    if (panel.hidden) homeTile();
    else refreshDay();
  }
  document.addEventListener('visibilitychange', refresh);
  window.setInterval(refresh, 60000);
  homeTile();
  ready();
})();
