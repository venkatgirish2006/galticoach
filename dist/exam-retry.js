/* Untimed practice from a submitted mock. Original exam responses stay in the exam controller. */
(() => {
  'use strict';

  function mount(host, config) {
    if (!host) return;
    const {key, items, onStart, onOpen, onRead, onClose, check} = config;
    const counts = {missed: 0, skipped: 0};
    for (const item of items) counts[item.category]++;
    host.classList.add('exam-retry');
    if (!items.length) {
      host.hidden = true;
      return;
    }

    const slot = 'galticoach.retries.v1.' + host.id;
    const empty = () => ({key, filter: 'all', cursor: 0, active: false, answers: {}, draft: null});
    let state = empty();
    try {
      const saved = JSON.parse(localStorage.getItem(slot));
      if (saved?.key === key && ['all', 'missed', 'skipped'].includes(saved.filter) &&
          Number.isInteger(saved.cursor) && saved.cursor >= 0 && saved.cursor <= items.length &&
          saved.answers && typeof saved.answers === 'object') state = saved;
    } catch { /* Practice also works when device storage is unavailable. */ }
    const save = () => { try { localStorage.setItem(slot, JSON.stringify(state)); } catch {} };
    const queue = () => items.filter(item => state.filter === 'all' || item.category === state.filter)
      .sort((a, b) => Number(a.category === 'skipped') - Number(b.category === 'skipped'));
    const tag = (name, text, className) => {
      const el = document.createElement(name);
      if (text) el.textContent = text;
      if (className) el.className = className;
      return el;
    };
    const action = (id, title, handle, primary = false) => {
      const button = tag('button', title, primary ? 'primary-button' : 'secondary-button');
      button.type = 'button';
      button.dataset.retry = id;
      button.addEventListener('click', handle);
      return button;
    };
    function heading(title) {
      const titleEl = tag('h3', title);
      titleEl.dataset.retry = 'heading';
      titleEl.tabIndex = -1;
      return titleEl;
    }
    function close() {
      state.active = false;
      save();
      intro();
      onClose?.();
      host.querySelector('[data-retry="start"]')?.focus();
    }
    function launch() {
      if (state.cursor >= queue().length) {
        state.cursor = 0;
        state.answers = {};
        state.draft = null;
      }
      state.active = true;
      save();
      onStart?.();
      practice(true);
    }

    function intro() {
      host.hidden = false;
      const note = tag('p', counts.missed + ' incorrect · ' + counts.skipped + ' unanswered', 'exam-retry-note');
      const tools = tag('div', '', 'exam-retry-actions');
      if (counts.missed && counts.skipped) {
        const field = tag('label', 'Practice set ');
        const choice = tag('select');
        choice.dataset.retry = 'filter';
        for (const [value, label] of [['all', 'All missed and skipped'], ['missed', 'Incorrect only'], ['skipped', 'Unanswered only']]) {
          choice.add(new Option(label, value));
        }
        choice.value = state.filter;
        choice.addEventListener('change', () => {
          state = {...empty(), filter: choice.value};
          save(); intro(); host.querySelector('select')?.focus();
        });
        field.append(choice); tools.append(field);
      }
      const remaining = state.cursor < queue().length;
      const resume = remaining && (state.cursor || state.draft || Object.keys(state.answers).length);
      tools.append(action('start', resume ? 'Resume practice' : 'Retry questions', launch, true));
      host.replaceChildren(heading('Review mistakes'), note, tools);
    }

    function practice(focus) {
      const set = queue(), item = set[state.cursor];
      if (!item) {
        const correct = set.filter(q => state.answers[q.id]?.correct).length;
        const summary = heading('Practice complete');
        host.replaceChildren(summary, tag('p', correct + ' of ' + set.length + ' correct on this retry.'),
          action('close', 'Back to mock results', close, true));
        if (focus) summary.focus();
        return;
      }

      const title = heading(item.label);
      const note = tag('p', 'Retry ' + (state.cursor + 1) + ' of ' + set.length + ' · ' +
        (item.category === 'missed' ? 'Previously incorrect' : 'Previously unanswered'), 'exam-retry-note');
      const controls = tag('div', '', 'exam-retry-actions');
      if (onRead) controls.append(action('read', item.sourceLabel ? 'Read question · ' + item.sourceLabel : 'Read question', () => onRead(item)));
      const field = tag('fieldset');
      const numeric = item.kind === 'NAT', multiple = item.kind === 'MSQ';
      field.append(tag('legend', numeric ? 'Enter your numerical answer' : multiple ? 'Select all correct options' : 'Choose one option'));
      const inputs = [], group = host.id + '-answer';
      const checked = state.answers[item.id];
      const value = checked?.value ?? state.draft;
      if (numeric) {
        const input = tag('input');
        input.type = 'text'; input.inputMode = 'decimal'; input.maxLength = 100; input.autocomplete = 'off';
        input.setAttribute('aria-label', 'Numerical answer');
        input.value = typeof value === 'string' ? value : '';
        field.append(input); inputs.push(input);
      } else {
        const choices = tag('div', '', 'exam-retry-choices');
        for (const option of item.choices) {
          const label = tag('label'), input = tag('input');
          input.type = multiple ? 'checkbox' : 'radio'; input.name = group; input.value = String(option.value);
          input.checked = multiple ? Array.isArray(value) && value.includes(input.value) : value === input.value;
          label.append(input, tag('span', option.label)); choices.append(label); inputs.push(input);
        }
        field.append(choices);
      }
      const getValue = () => numeric ? inputs[0].value.trim().replace(/−/g, '-') : multiple ?
        inputs.filter(input => input.checked).map(input => input.value) : inputs.find(input => input.checked)?.value;
      field.addEventListener('input', () => { state.draft = getValue(); save(); });
      const feedback = tag('p', '', 'exam-retry-feedback');
      feedback.dataset.retry = 'feedback'; feedback.setAttribute('role', 'status');
      feedback.hidden = true;
      const actions = tag('div', '', 'exam-retry-actions');
      const next = action('next', state.cursor === set.length - 1 ? 'Finish practice' : 'Next question', () => {
        state.cursor++; state.draft = null; save(); practice(true);
      }, true);
      function showMark(result) {
        field.disabled = true;
        feedback.textContent = (result.correct ? 'Correct. ' : 'Incorrect. ') + result.feedback;
        feedback.dataset.correct = String(result.correct);
        feedback.hidden = false;
        verify.hidden = true;
        next.hidden = false;
      }
      const verify = action('check', 'Check answer', () => {
        const response = getValue();
        if (!response || multiple && !response.length || numeric && (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(response) || !Number.isFinite(Number(response)))) {
          feedback.textContent = numeric ? 'Enter a number such as −2.5 or 3e2.' :
            'Choose ' + (multiple ? 'one or more options' : 'an option') + ' before checking.';
          feedback.hidden = false; inputs[0]?.focus(); return;
        }
        const result = check(item, response);
        state.answers[item.id] = {value: response, correct: result.correct};
        state.draft = null; save(); showMark(result); next.focus();
      }, true);
      next.hidden = true;
      actions.append(verify, next, action('close', 'Back to results', close));
      host.replaceChildren(note, title, controls, field, feedback, actions);
      if (checked) showMark(check(item, checked.value));
      onOpen?.(item);
      if (focus) title.focus();
    }
    if (state.active) { onStart?.(); practice(false); }
    else intro();
  }
  window.GaltiRetry = {mount};
})();
