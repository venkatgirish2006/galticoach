/* Daily practice, performance insights and the shared revision queue. */
(() => {
  'use strict';
  const get = (id) => document.getElementById(id);
  const home = get('home-panel');
  const overview = get('gc-overview');
  const round = get('gc-round');
  const dialog = get('gc-dialog');
  const subjects = {
    mixed: 'Mixed subjects',
    maths: 'Maths',
    physics: 'Physics',
    chemistry: 'Chemistry',
    biology: 'Biology',
  };
  const icons = { maths: 'math', physics: 'atom', chemistry: 'flask', biology: 'leaf' };
  const colors = { maths: 'purple', physics: 'blue', chemistry: 'amber', biology: 'green' };
  const create = () => window.GaltiDailyModel.create(window.GaltiDailyBank);
  let model = create();
  let recommended = () => start('mixed');
  const dayName = new Intl.DateTimeFormat('en-IN', { weekday: 'short' });
  const fullDate = new Intl.DateTimeFormat('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const shortDate = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' });
  const accuracy = (record) =>
    record.total ? Math.round((100 * record.correct) / record.total) + '%' : '—';
  const plural = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');
  function el(tag, css, text) {
    const item = document.createElement(tag);
    if (css) item.className = css;
    if (text != null) item.textContent = text;
    return item;
  }
  function icon(name) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('class', 'icon');
    const use = document.createElementNS(svg.namespaceURI, 'use');
    use.setAttribute('href', '#i-' + name);
    svg.append(use);
    return svg;
  }
  function button(label, css, onClick, graphic) {
    const b = el('button', css);
    b.type = 'button';
    if (graphic) b.append(icon(graphic));
    b.append(document.createTextNode(label));
    b.addEventListener('click', onClick);
    return b;
  }
  function status() {
    const count = window.GaltiSaved?.count() || 0;
    get('saved-count').hidden = !count;
    get('saved-count').textContent = count;
  }
  get('open-saved').addEventListener('click', () => window.GaltiSaved.open());
  window.addEventListener('galti-saved-change', status);
  status();
  for (const exam of ['GATE', 'NEET'])
    window.GaltiNotebook?.mount(get('gc-' + exam.toLowerCase() + '-book'), exam);
  const setView = (id) => {
    get(id + '-tab').click();
    window.scrollTo(0, 0);
    const title = get('page-title');
    if (id !== 'home') title.focus({ preventScroll: true });
  };
  home
    .querySelectorAll('[data-section]')
    .forEach((b) => b.addEventListener('click', () => setView(b.dataset.section)));
  document.querySelector('.brand').addEventListener('click', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    setView('home');
  });
  function showModal(title, ...parts) {
    get('gc-dialog-title').textContent = title;
    get('gc-dialog-body').replaceChildren(...parts);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    get('gc-dialog-title').focus({ preventScroll: true });
  }
  dialog.querySelector('.gc-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      dialog.close();
  });
  function goDaily() {
    if (dialog.open) dialog.close();
    if (location.hash !== '#daily') {
      try {
        history.pushState(null, '', '#daily');
      } catch {}
    }
    renderRound();
  }
  function start(subject = 'mixed', mode = 'start', difficulty = 'adaptive') {
    function begin() {
      if (dialog.open) dialog.close();
      if (model[mode](subject, difficulty)) goDaily();
      else dashboard();
    }
    if (!model.summary().active) {
      begin();
      return;
    }
    const actions = el('div', 'gc-controls');
    actions.append(
      button('Resume quiz', 'gc-action gc-soft', goDaily),
      button('Start new quiz', 'gc-action gc-solid', begin),
    );
    showModal(
      'Replace your quiz?',
      el(
        'p',
        'gc-copy',
        'Answers you’ve already checked will still count. A new quiz replaces the remaining questions.',
      ),
      actions,
    );
  }
  function newQuiz() {
    const form = el('form', 'gc-settings');
    const label = el('label', '', 'Subject');
    const select = el('select', '');
    select.id = 'gc-subject';
    for (const [value, name] of Object.entries(subjects)) select.add(new Option(name, value));
    select.value = model.current()?.subject || 'mixed';
    label.append(select);
    const group = el('fieldset', '');
    group.append(el('legend', '', 'Difficulty'));
    const current = model.current()?.difficulty || 'adaptive';
    for (const [key, name, copy] of [
      ['adaptive', 'Adaptive', 'Mix levels and bring back questions due for review.'],
      ['core', 'Core', 'Build fluency with foundational questions.'],
      ['advanced', 'Advanced', 'Work through harder reasoning and multi-step problems.'],
    ]) {
      const choice = el('label', 'gc-level'),
        radio = el('input', '');
      radio.type = 'radio';
      radio.name = 'difficulty';
      radio.value = key;
      radio.checked = key === current;
      const words = el('span', '');
      words.append(el('strong', '', name), el('span', '', copy));
      choice.append(radio, words);
      group.append(choice);
    }
    const submit = el('button', 'gc-action gc-solid', 'Start five questions');
    submit.type = 'submit';
    form.append(label, group, submit);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      start(select.value, 'start', new FormData(form).get('difficulty'));
    });
    showModal('Customise your quiz', form);
  }
  get('gc-replace').addEventListener('click', newQuiz);
  get('gc-start').addEventListener('click', () => {
    if (model.summary().active) goDaily();
    else start('mixed');
  });
  get('gc-recommend').addEventListener('click', () => recommended());

  function dayCell(day, index) {
    const date = new Date(day.date + 'T12:00:00');
    const item = el('li', (index === 6 ? 'is-today ' : '') + (day.count ? 'is-active' : ''));
    const label = fullDate.format(date) + ', ' + plural(day.count, 'answer');
    item.title = label;
    item.setAttribute('aria-label', label);
    if (index === 6) item.setAttribute('aria-current', 'date');
    const mark = el('span', 'gc-date-mark');
    if (day.count) mark.append(icon('check'));
    else mark.textContent = String(date.getDate());
    item.append(el('span', '', dayName.format(date)), mark);
    return item;
  }

  function progressRow(row) {
    const card = button('', 'gc-meter', () => start(row.subject));
    const mark = el('span', 'gc-mini gc-' + colors[row.subject]);
    mark.append(icon(icons[row.subject]));
    const text = el('div', '');
    text.append(
      el('strong', '', subjects[row.subject]),
      el(
        'span',
        '',
        row.total ? row.correct + ' of ' + row.total + ' correct' : 'Not practised yet',
      ),
    );
    const top = el('div', 'gc-meter-label');
    top.append(mark, text);
    const meter = el('progress', '');
    meter.max = row.total || 1;
    meter.value = row.correct;
    meter.setAttribute('aria-label', subjects[row.subject] + ' accuracy');
    card.append(top, meter);
    card.setAttribute(
      'aria-label',
      'Start ' + subjects[row.subject] + ' quiz. ' + text.lastChild.textContent,
    );
    return card;
  }

  function updateRecommendation(summary, rows) {
    let title, copy, label;
    if (summary.active) {
      title = 'Continue where you left off';
      copy = 'Your answers are saved. Finish this round to see the full breakdown.';
      label = 'Resume quiz';
      recommended = goDaily;
    } else if (summary.due) {
      title = plural(summary.due, 'question') + ' due for review';
      copy = 'Recall what you learned before starting a fresh set.';
      label = 'Review now';
      recommended = () => start('mixed', 'reviewDue');
    } else if (summary.weak) {
      const area = rows.slice().sort((a, b) => b.weak - a.weak)[0];
      title = 'Revisit ' + subjects[area.subject].toLowerCase();
      copy =
        plural(area.weak, 'missed question') +
        ' in this subject. Try again now or come back tomorrow.';
      label = 'Retry mistakes';
      recommended = () => start(area.subject, 'retry');
    } else if (summary.total) {
      const area = rows
        .slice()
        .sort(
          (a, b) =>
            (a.total ? a.correct / a.total : -1) - (b.total ? b.correct / b.total : -1) ||
            a.total - b.total,
        )[0];
      title = area.total
        ? 'Keep practising ' + subjects[area.subject].toLowerCase()
        : 'Try ' + subjects[area.subject].toLowerCase() + ' next';
      copy = area.total
        ? 'You got ' +
          area.correct +
          ' of ' +
          area.total +
          ' answers right. Build confidence with another set.'
        : 'Answer five questions to start tracking this subject.';
      label = 'Start ' + subjects[area.subject].toLowerCase();
      recommended = () => start(area.subject);
    } else {
      title = 'Find your starting point';
      copy = 'Take a quiz to see which subject to work on next.';
      label = 'Start quiz';
      recommended = () => start('mixed');
    }
    get('gc-rec-title').textContent = title;
    get('gc-rec-copy').textContent = copy;
    get('gc-recommend').textContent = label;
  }

  function dashboard() {
    overview.hidden = false;
    round.hidden = true;
    document.title = 'GaltiCoach · Study dashboard';
    const stats = model.summary(),
      current = model.current(),
      rows = model.insights();
    get('gc-today').textContent = fullDate.format(new Date());
    get('gc-today').dateTime = stats.days.at(-1).date;
    get('gc-days').replaceChildren(...stats.days.map(dayCell));
    get('gc-streak').textContent = stats.streak + '-day streak';
    get('gc-total').textContent = stats.total;
    get('gc-accuracy').textContent = accuracy(stats);
    get('gc-count').textContent = stats.weak;
    get('gc-review-count').textContent = stats.weak ? '(' + stats.weak + ')' : '';
    get('gc-memory').hidden = stats.persistent;
    get('gc-challenge-title').textContent = stats.active
      ? 'Keep going'
      : stats.today >= 5
        ? 'Another round?'
        : 'Your daily five';
    get('gc-description').textContent = stats.active
      ? (current.review ? 'Review' : subjects[current.subject]) +
        ' · ' +
        current.picks.length +
        ' of ' +
        current.questions.length +
        ' answered. Pick up where you left off.'
      : stats.today >= 5
        ? plural(stats.today, 'question') +
          ' answered today. Try a fresh set or focus on one subject.'
        : 'Five questions picked for you, with a clear explanation after each answer.';
    get('gc-start').querySelector('span').textContent = stats.active ? 'Resume quiz' : 'Start quiz';
    get('gc-meters').replaceChildren(...rows.map(progressRow));
    updateRecommendation(stats, rows);
  }
  function answerDetails(q, pick) {
    const detail = el('details', 'gc-detail');
    const summary = el('summary', '', q.question);
    const correct = pick === q.answer;
    summary.prepend(icon(correct ? 'check' : 'reset'));
    detail.classList.toggle('is-right', correct);
    detail.append(summary);
    if (!correct)
      detail.append(el('p', 'gc-incorrect', 'Your answer was ' + q.choices[pick] + '.'));
    detail.append(
      el('strong', 'gc-right', 'Correct answer · ' + q.choices[q.answer]),
      el('p', 'gc-copy', q.explanation),
    );
    return detail;
  }
  function review() {
    const mistakes = model.mistakes();
    const queue = el('div', 'gc-queue');
    const controls = el('div', 'gc-controls');
    const message = el(
      'p',
      'gc-copy',
      mistakes.length
        ? 'Try missed questions again now. After a correction, review them after 3, 7 and 14 days.'
        : 'No outstanding mistakes. Questions you miss in a quiz will appear here for another try.',
    );
    if (mistakes.length)
      controls.append(
        button('Retry mistakes', 'gc-action gc-solid', () => start('mixed', 'retry'), 'reset'),
      );
    if (model.summary().due)
      controls.append(
        button(
          'Review due questions',
          'gc-action gc-soft',
          () => start('mixed', 'reviewDue'),
          'today',
        ),
      );
    if (!controls.childElementCount)
      controls.append(
        button(
          model.summary().active ? 'Resume quiz' : 'Start quiz',
          'gc-action gc-solid',
          () => (model.summary().active ? goDaily() : start()),
          'play',
        ),
      );
    for (const { question, pick, due, misses } of mistakes) {
      const entry = el('section', 'gc-entry');
      entry.append(
        el(
          'p',
          'gc-small',
          subjects[question.subject] +
            ' · ' +
            question.topic +
            ' · Missed ' +
            misses +
            '× · Due ' +
            shortDate.format(new Date(due + 'T12:00:00')),
        ),
        answerDetails(question, pick),
      );
      queue.append(entry);
    }
    showModal('Mistake review', message, controls, queue);
  }
  get('gc-open-review').addEventListener('click', review);

  function renderRound(focus = true) {
    const state = model.current();
    if (!state) {
      dashboard();
      return;
    }
    document.title = 'GaltiCoach · ' + (state.finished ? 'Quiz results' : 'Daily practice');
    overview.hidden = true;
    round.hidden = false;
    const { questions, position, picks, finished } = state;
    const total = questions.length;
    const score = picks.filter((pick, index) => pick === questions[index].answer).length;
    const top = el('div', 'gc-between gc-round-bar');
    const heading = el(
      'h1',
      '',
      finished ? 'Quiz results' : state.review ? 'Review session' : 'Daily practice',
    );
    const exit = button(
      finished ? 'Dashboard' : model.summary().persistent ? 'Save & exit' : 'Dashboard',
      'gc-link',
      () => setView('home'),
      'home',
    );
    top.append(heading, exit);
    const card = el('article', 'gc-box gc-paper');
    round.replaceChildren(top, card);
    if (finished) {
      const title = el('h2', 'gc-result-title', score + ' out of ' + total + ' correct');
      title.tabIndex = -1;
      const info = el(
        'p',
        'gc-copy',
        score === total
          ? 'Every answer was correct. Try a new set when you’re ready.'
          : 'Missed questions are saved for review. Open any question below to see the reasoning.',
      );
      const actions = el('div', 'gc-controls');
      if (score < total)
        actions.append(
          button(
            'Retry mistakes',
            'gc-action gc-solid',
            () => start(state.subject, 'retry'),
            'reset',
          ),
        );
      actions.append(
        button(
          'New quiz',
          score === total ? 'gc-action gc-solid' : 'gc-action gc-soft',
          newQuiz,
          'plus',
        ),
      );
      card.append(title, info, actions);
      const list = el('div', 'gc-breakdown');
      questions.forEach((q, i) => list.append(answerDetails(q, picks[i])));
      card.append(list);
      if (focus) title.focus({ preventScroll: true });
    } else {
      const q = questions[position],
        picked = picks[position],
        checked = Number.isInteger(picked);
      const meta = el('div', 'gc-between gc-question-meta');
      meta.append(
        el(
          'span',
          '',
          subjects[q.subject] +
            ' · ' +
            q.topic +
            (q.difficulty === 'advanced' ? ' · Advanced' : ''),
        ),
        el('span', '', 'Question ' + (position + 1) + ' of ' + total),
      );
      const track = el('div', 'gc-track');
      questions.forEach((item, i) =>
        track.append(
          el(
            'span',
            i < picks.length
              ? item.answer === picks[i]
                ? 'hit'
                : 'miss'
              : i === position
                ? 'current'
                : '',
          ),
        ),
      );
      const title = el('h2', 'gc-question', q.question);
      title.tabIndex = -1;
      const options = el('div', 'gc-choices');
      options.setAttribute('role', 'group');
      options.setAttribute('aria-label', 'Choose one answer');
      q.choices.forEach((choice, i) => {
        const b = button('', 'gc-option', () => {
          model.answer(i);
          renderRound(false);
          const feedback = get('gc-explanation');
          feedback.focus({ preventScroll: true });
          feedback.scrollIntoView({ block: 'nearest' });
        });
        b.append(el('span', 'gc-letter', 'ABCD'[i]), el('span', '', choice));
        if (checked) {
          b.disabled = true;
          if (i === q.answer) {
            b.classList.add('hit');
            b.append(icon('check'), el('span', 'sr-only', 'Correct answer'));
          }
          if (i === picked) {
            b.append(el('span', 'sr-only', 'Your choice'));
            if (i !== q.answer) {
              b.classList.add('miss');
              b.append(icon('close'));
            }
          }
        }
        options.append(b);
      });
      card.append(meta, track, title, options);
      if (checked) {
        const correct = picked === q.answer;
        const feedback = el('div', 'gc-feedback ' + (correct ? 'hit' : 'miss'));
        feedback.tabIndex = -1;
        feedback.id = 'gc-explanation';
        feedback.setAttribute('role', 'status');
        feedback.append(
          el('strong', '', correct ? 'Correct!' : 'Correct answer · ' + q.choices[q.answer]),
          el('p', '', q.explanation),
        );
        const next = button(
          position + 1 === total ? 'View results' : 'Next question',
          'gc-action gc-solid',
          () => {
            model.next();
            renderRound();
          },
        );
        next.id = 'gc-next';
        feedback.append(next);
        card.append(feedback);
      } else
        card.append(el('p', 'gc-hint', 'Choose an answer to check it. You can also use keys 1–4.'));
      if (focus) title.focus({ preventScroll: true });
    }
    if (!model.summary().persistent)
      round.append(el('p', 'gc-copy', 'Storage unavailable. Progress is kept for this tab only.'));
    if (focus) window.scrollTo(0, 0);
  }

  document.addEventListener('keydown', (e) => {
    if (
      home.hidden ||
      round.hidden ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      e.repeat ||
      document.querySelector('dialog[open]')
    )
      return;
    if (/^[1-4]$/.test(e.key)) round.querySelectorAll('.gc-option')[Number(e.key) - 1]?.click();
    if (e.key === 'Enter' && e.target === get('gc-explanation')) {
      e.preventDefault();
      get('gc-next')?.click();
    }
  });
  function showHome() {
    if (home.hidden) return;
    if (location.hash === '#daily' && model.current()) renderRound(false);
    else dashboard();
  }
  window.addEventListener('galti-section', showHome);
  window.addEventListener('storage', (e) => {
    if (e.key === 'galticoach.daily.v1' || e.key === null) {
      model = create();
      showHome();
      if (dialog.open) dialog.close();
    }
    status();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && round.hidden && !home.hidden) dashboard();
  });
  showHome();
})();
