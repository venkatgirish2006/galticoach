(() => {
  'use strict';

  const byId = id => document.getElementById(id);
  const problems = window.GaltiPractice;
  const checker = window.GaltiMath;
  const storageKey = 'galticoach.workbook.v1';
  let activeId = problems[0].id;
  let language = 'en';
  let customEquation = '';
  const notebooks = new Map();
  let customError = null;

  function book() {
    if (!notebooks.has(activeId)) {
      notebooks.set(activeId, {steps: [], draft: '', feedback: null, solved: false});
    }
    return notebooks.get(activeId);
  }

  function problem() {
    return activeId === 'custom'
      ? {id: 'custom', title: 'Your equation', topic: 'Custom practice', equation: customEquation}
      : problems.find(item => item.id === activeId);
  }

  function save() {
    try {
      const pages = Object.fromEntries([...notebooks].map(([key, page]) =>
        [key, {steps: page.steps, draft: page.draft}]));
      localStorage.setItem(storageKey, JSON.stringify({activeId, language, customEquation, pages}));
    } catch { /* Practice still works when browser storage is unavailable. */ }
  }

  function restore() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      if (!saved || typeof saved !== 'object') return;
      language = saved.language === 'hi' ? 'hi' : 'en';
      if (typeof saved.customEquation === 'string' && checker.validateStart(saved.customEquation).ok) {
        customEquation = saved.customEquation;
      }

      const supported = customEquation
        ? [...problems, {id: 'custom', equation: customEquation}]
        : problems;
      for (const item of supported) {
        const page = saved.pages?.[item.id];
        if (!page || !Array.isArray(page.steps)) continue;
        let previous = item.equation;
        const steps = [];
        let result = null;
        for (const step of page.steps) {
          if (typeof step !== 'string') break;
          const attempt = checker.checkStep(previous, step);
          if (!['correct', 'solved'].includes(attempt.status)) break;
          result = attempt;
          steps.push(step);
          previous = step;
          if (attempt.status === 'solved') break;
        }
        notebooks.set(item.id, {
          steps, solved: result?.status === 'solved',
          feedback: result?.status === 'solved' ? result : null,
          draft: typeof page.draft === 'string' ? page.draft.slice(0, 180) : ''
        });
      }
      if (supported.some(item => item.id === saved.activeId)) activeId = saved.activeId;
    } catch { /* Ignore incomplete or incompatible stored sessions. */ }
  }

  function element(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = text;
    return node;
  }

  function renderPicker() {
    const picker = byId('problem-picker');
    picker.replaceChildren(...problems.map((item, index) => {
      const button = element('button', 'problem-choice', '');
      button.type = 'button';
      button.dataset.id = item.id;
      const completed = notebooks.get(item.id)?.solved;
      if (activeId === item.id) button.setAttribute('aria-current', 'true');
      const copy = element('span', 'choice-copy', '');
      copy.append(element('span', 'choice-name', item.title), element('span', 'choice-topic', item.topic));
      const mark = element('span', 'choice-tick', completed ? '✓' : '');
      if (completed) mark.setAttribute('aria-label', 'Solved');
      button.append(element('span', 'choice-number', String(index + 1).padStart(2, '0')), copy, mark);
      return button;
    }));
  }

  const feedbackTitles = {
    correct: {en: 'Step accepted', hi: 'Yeh step sahi hai'},
    retry: {en: 'Try this hint', hi: 'Ek hint dekho'},
    invalid: {en: 'Check the notation', hi: 'Equation likhne ka tareeka dekho'},
    solved: {en: 'Equation solved', hi: 'Equation solve ho gayi'}
  };

  function renderFeedback() {
    const response = book().feedback;
    const panel = byId('feedback');
    panel.hidden = !response;
    if (response) {
      panel.dataset.status = response.status;
      byId('feedback-title').textContent = feedbackTitles[response.status][language];
      byId('feedback-message').textContent = response[language];
      panel.lang = language === 'hi' ? 'hi-Latn' : 'en';
    }
    const error = byId('custom-error');
    error.hidden = !customError;
    error.textContent = customError?.[language] || '';
    byId('custom-input').setAttribute('aria-invalid', String(Boolean(customError)));
    byId('step-input').setAttribute('aria-invalid', String(response?.status === 'invalid'));
  }

  function render() {
    const item = problem();
    const page = book();
    const number = problems.findIndex(entry => entry.id === activeId) + 1;
    byId('problem-title').textContent = item.title;
    byId('problem-topic').textContent = item.topic;
    byId('problem-count').textContent = number ? number + ' of ' + problems.length : 'Custom';
    byId('current-equation').textContent = item.equation;
    byId('steps-list').replaceChildren(...page.steps.map(step => element('li', 'accepted-step', step)));
    byId('history-section').hidden = !page.steps.length;
    byId('step-input').value = page.draft;
    byId('step-form').hidden = page.solved;
    byId('restart-problem').hidden = !page.steps.length;
    byId('solved-actions').hidden = !page.solved;
    byId('language-en').setAttribute('aria-pressed', String(language === 'en'));
    byId('language-hi').setAttribute('aria-pressed', String(language === 'hi'));
    renderFeedback();
    renderPicker();
  }

  function openProblem(id) {
    activeId = id;
    customError = null;
    render();
    save();
    const focusTarget = book().solved ? byId('next-problem') : byId('step-input');
    focusTarget.focus({preventScroll: true});
    if (window.matchMedia('(max-width: 760px)').matches) {
      byId('problem-title').scrollIntoView({block: 'start'});
    }
  }

  byId('step-form').addEventListener('submit', event => {
    event.preventDefault();
    const page = book();
    if (page.solved) return;
    const typed = byId('step-input').value.trim();
    const previous = page.steps.at(-1) || problem().equation;
    const result = checker.checkStep(previous, typed);
    if (result.status === 'retry' && window.GaltiHints) {
      const hint = window.GaltiHints.suggest(previous, typed, result);
      if (hint) Object.assign(result, {en: hint.en, hi: hint.hi});
    }
    page.feedback = result;
    if (['correct', 'solved'].includes(result.status)) {
      page.steps.push(typed);
      page.draft = '';
      page.solved = result.status === 'solved';
    } else {
      page.draft = typed;
    }
    render();
    save();
    (page.solved ? byId('next-problem') : byId('step-input')).focus({preventScroll: true});
  });
  byId('step-input').addEventListener('input', event => {
    book().draft = event.target.value;
    save();
  });
  byId('problem-picker').addEventListener('click', event => {
    const option = event.target.closest('button[data-id]');
    if (option) openProblem(option.dataset.id);
  });
  byId('custom-form').addEventListener('submit', event => {
    event.preventDefault();
    const input = byId('custom-input');
    const equation = input.value.trim();
    const result = checker.validateStart(equation);
    if (!result.ok) {
      customError = result;
      renderFeedback();
      input.focus();
      return;
    }
    if (checker.checkStep(equation, equation).status === 'solved') {
      customError = {
        en: 'You already have x on its own. Try an equation with a step to solve, such as 2x = 6.',
        hi: 'x pehle se akela hai. Aisi equation try karo jisme ek step baaki ho, jaise 2x = 6.'
      };
      renderFeedback();
      input.focus();
      return;
    }
    if (customEquation !== equation) notebooks.delete('custom');
    customEquation = equation;
    openProblem('custom');
  });
  byId('custom-input').addEventListener('input', () => {
    if (customError) {
      customError = null;
      renderFeedback();
    }
  });
  for (const lang of ['en', 'hi']) {
    byId('language-' + lang).addEventListener('click', () => {
      language = lang;
      render();
      save();
    });
  }
  byId('restart-problem').addEventListener('click', () => {
    notebooks.delete(activeId);
    openProblem(activeId);
  });
  byId('next-problem').addEventListener('click', () => {
    const index = problems.findIndex(item => item.id === activeId);
    const ordered = problems.slice(index + 1).concat(problems.slice(0, index + 1));
    const target = ordered.find(item => !notebooks.get(item.id)?.solved) || ordered[0];
    openProblem(target.id);
  });

  restore();
  byId('custom-input').value = customEquation;
  render();
})();
