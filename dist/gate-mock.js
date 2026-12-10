(function () {
  'use strict';

  const storageKey = 'galticoach.gate.mock.v1';
  const letters = ['A', 'B', 'C', 'D'];
  const questionId = q => q.section + '|' + q.n;
  const deadline = (attempt, paper) => attempt.started + (paper.minutes || 180) * 60000;

  function timeLeft(ms) {
    const seconds = Math.max(0, Math.ceil(ms / 1000));
    return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
      .map((part, i) => i ? String(part).padStart(2,'0') : part).join(':');
  }

  function responseValue(question, raw) {
    if (raw === null || raw === '') return null;
    if (question.type !== 'NAT') return raw;
    const numeric = String(raw).trim().replace(/−/g,'-');
    return /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(numeric) && Number.isFinite(Number(numeric))
      ? Number(numeric) : null;
  }

  function newAttempt(config, paper, now) {
    return {
      config, started:now, finished:null, index:0,
      ids:paper.questions.map(questionId), entries:paper.questions.map(() => null),
      flags:paper.questions.map(() => false)
    };
  }

  function validEntry(question, entry) {
    if (entry === null) return true;
    if (typeof entry !== 'string') return false;
    if (question.type === 'NAT') return entry.length <= 100;
    if (question.type === 'MCQ') return letters.includes(entry);
    return question.type === 'MSQ' && /^[ABCD]{1,4}$/.test(entry) &&
      [...new Set(entry)].sort().join('') === entry;
  }

  function validAttempt(attempt, paper) {
    if (!attempt || !paper || !Number.isSafeInteger(attempt.started) || attempt.started < 1 ||
        !(attempt.finished === null || Number.isSafeInteger(attempt.finished) &&
          attempt.finished >= attempt.started && attempt.finished <= deadline(attempt,paper))) return false;
    const qs = paper.questions, count = qs.length;
    return count > 0 && Number.isInteger(attempt.index) && attempt.index >= 0 && attempt.index < count &&
      [attempt.ids,attempt.entries,attempt.flags].every(list => Array.isArray(list) && list.length === count) &&
      qs.every((q,i) => attempt.ids[i] === questionId(q) && validEntry(q,attempt.entries[i]) && typeof attempt.flags[i] === 'boolean');
  }

  function expire(attempt, paper, now) {
    if (attempt.finished !== null || now < deadline(attempt,paper)) return false;
    attempt.finished = deadline(attempt,paper);
    return true;
  }

  function keyLabel(q) {
    if (q.allCredit) return 'The official key awards the marks to all candidates.';
    if (q.keyText) return 'Published key · ' + q.keyText;
    if (q.unresolved) return 'Check this entry in the official final key.';
    const printed = [q.answer,...(q.alternates || [])].map(key => {
      if (Array.isArray(key)) return key[0] === key[1] ? String(key[0]) : key[0] + ' to ' + key[1];
      return q.type === 'MSQ' ? Array.from(key).join(', ') : String(key);
    });
    return 'Accepted answer' + (printed.length > 1 ? 's' : '') + ' · ' + printed.join(' or ');
  }

  function insightRows(questions, results) {
    const statuses = {Correct:'correct', Incorrect:'missed', Skipped:'skipped', 'Full credit':'credit', 'Review required':'pending'};
    return questions.map((q, index) => {
      const result = results[index], section = q.section.split(' · ').at(-1);
      return {id:questionId(q), group:section === 'GA' ? 'General Aptitude' : section, label:q.type,
        status:statuses[result.status] || 'missed', earned:result.status === 'Review required' ? null : result.thirds / 3,
        max:q.marks};
    });
  }

  const api = {mount, newAttempt, validAttempt, expire, responseValue, timeLeft, keyLabel, insightRows};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.GaltiGateMock = api;

  function mount({container, resolveAttempt, showQuestion, onExit, onTick}) {
    let attempt = null, paper = null, visible = false, interval = null;
    let paletteOpen = false, confirming = false, saved = true;

    function readSaved() {
      try {
        const candidate = JSON.parse(localStorage.getItem(storageKey));
        const resolved = candidate && resolveAttempt(candidate.config);
        if (validAttempt(candidate,resolved)) return {attempt:candidate, paper:resolved};
      } catch { return undefined; }
      return null;
    }
    function syncStorage() {
      if (!saved) return;
      const snapshot = readSaved();
      if (snapshot === undefined) return;
      attempt = snapshot?.attempt || null;
      paper = snapshot?.paper || null;
    }
    syncStorage();

    function save() {
      try {
        if (attempt) localStorage.setItem(storageKey,JSON.stringify(attempt));
        else localStorage.removeItem(storageKey);
        saved = true;
      } catch { saved = false; }
    }
    const by = name => container.querySelector('#gate-mock-' + name);
    const marks = value => window.GaltiGate.displayMarks(value);
    function stopTimer() {
      if (interval !== null) window.clearInterval(interval);
      interval = null;
    }
    function syncClock() {
      if (!attempt || attempt.finished !== null) return false;
      const now = Date.now();
      if (expire(attempt,paper,now)) {
        confirming = false; save(); render(); by('score')?.focus();
        return false;
      }
      const timer = by('time'), formatted = timeLeft(deadline(attempt,paper) - now);
      if (timer) timer.textContent = formatted;
      onTick?.(formatted);
      return true;
    }
    const values = () => paper.questions.map((q,i) => responseValue(q,attempt.entries[i]));
    function countLine() {
      const answers = values(), done = answers.filter(v => v !== null).length;
      return done + ' answered · ' + (answers.length - done) + ' unanswered · ' +
        attempt.flags.filter(Boolean).length + ' marked for review';
    }

    const questionBlock = '<h3 id="gate-mock-question" tabindex="-1"></h3><p id="gate-mock-meta" class="gate-mock-note"></p>' +
      '<button id="gate-mock-read" class="text-button" type="button">Read this question in the paper</button>';
    const navigation = '<div class="gate-mock-actions"><button id="gate-mock-previous" class="secondary-button" type="button">Previous</button>' +
      '<button id="gate-mock-next" class="secondary-button" type="button">Next question</button></div>' +
      '<details id="gate-mock-jump"><summary>Jump to a question</summary><div id="gate-mock-palette"></div></details>';

    function setQuestion() {
      const q = paper.questions[attempt.index];
      by('question').textContent = q.section + ' · Question ' + q.n;
      by('meta').textContent = 'Item ' + (attempt.index + 1) + ' of ' + paper.questions.length +
        ' · ' + q.type + ' · ' + q.marks + (q.marks === 1 ? ' mark' : ' marks') + (q.pageNote ? '. ' + q.pageNote : '');
      by('read').addEventListener('click',() => {
        showQuestion(q,attempt.config,{focus:true});
        document.getElementById('gate-document')?.focus();
      });
      showQuestion(q,attempt.config,{focus:false});
    }
    function visit(index) {
      if (!attempt || !Number.isInteger(index) || !paper.questions[index]) return;
      if (attempt.finished === null && !syncClock()) return;
      attempt.index = index; confirming = false;
      save(); render(); by('question')?.focus();
    }
    function bindNavigation() {
      by('previous').disabled = attempt.index === 0;
      by('next').disabled = attempt.index === paper.questions.length - 1;
      by('previous').addEventListener('click',() => visit(attempt.index - 1));
      by('next').addEventListener('click',() => visit(attempt.index + 1));
      const details = by('jump'), palette = by('palette'), sections = new Map();
      details.open = paletteOpen;
      details.addEventListener('toggle',() => { if (details.isConnected) paletteOpen = details.open; });
      for (const [i,q] of paper.questions.entries()) {
        if (!sections.has(q.section)) {
          const group = document.createElement('div'), title = document.createElement('p'), buttons = document.createElement('div');
          title.textContent = q.section; buttons.className = 'gate-mock-palette-grid';
          group.append(title,buttons); palette.append(group); sections.set(q.section,buttons);
        }
        const b = document.createElement('button');
        b.type = 'button'; b.dataset.index = String(i); b.textContent = q.n;
        sections.get(q.section).append(b);
      }
      palette.addEventListener('click',event => {
        const b = event.target.closest('button[data-index]');
        if (b) visit(Number(b.dataset.index));
      });
    }

    function paintPalette(results) {
      const responses = values();
      for (const b of by('palette').querySelectorAll('button')) {
        const i = Number(b.dataset.index), q = paper.questions[i];
        const status = results ? results[i].status : responses[i] === null ? 'Unanswered' : 'Answered';
        b.dataset.status = status;
        b.classList.toggle('is-flagged',attempt.flags[i]);
        b.setAttribute('aria-label',q.section + ' question ' + q.n + ', ' + status + (attempt.flags[i] ? ', marked for review' : ''));
        if (i === attempt.index) b.setAttribute('aria-current','true'); else b.removeAttribute('aria-current');
      }
    }

    function syncAnswerUI() {
      const i = attempt.index, q = paper.questions[i], raw = attempt.entries[i], value = responseValue(q,raw);
      by('count').textContent = countLine();
      by('clear').disabled = raw === null;
      by('flag').textContent = attempt.flags[i] ? 'Remove review mark' : 'Mark for review';
      by('flag').setAttribute('aria-pressed',String(attempt.flags[i]));
      if (q.type === 'NAT') {
        const invalid = raw !== null && value === null;
        by('invalid').hidden = !invalid; by('nat').setAttribute('aria-invalid',String(invalid));
      }
      by('next').textContent = value === null && i < paper.questions.length - 1 ? 'Skip and continue' : 'Next question';
      by('saved').textContent = saved ? 'Answers saved on this device.' : 'Browser storage is unavailable. Keep this tab open to retain your answers.';
      paintPalette();
      if (confirming) {
        let incomplete = 0;
        paper.questions.forEach((item,k) => {
          if (attempt.entries[k] !== null && responseValue(item,attempt.entries[k]) === null) incomplete++;
        });
        by('confirm-count').textContent = countLine() + '.' + (incomplete ? ' Incomplete numerical entries count as unanswered.' : '');
      }
    }

    function writeEntry(value) {
      if (!syncClock()) return;
      attempt.entries[attempt.index] = value; save(); syncAnswerUI();
    }

    function answerControl() {
      const q = paper.questions[attempt.index], raw = attempt.entries[attempt.index], area = by('options');
      if (q.type === 'NAT') {
        area.innerHTML = '<label for="gate-mock-nat">Numerical answer</label><input type="text" id="gate-mock-nat" maxlength="100" autocomplete="off" spellcheck="false" aria-describedby="gate-mock-invalid">' +
          '<p id="gate-mock-invalid" class="gate-mock-note" hidden>Enter a number to record an answer. An incomplete entry counts as unanswered.</p>';
        by('nat').value = raw || '';
        by('nat').addEventListener('input',e => writeEntry(e.target.value || null));
        return;
      }
      const field = document.createElement('fieldset'), legend = document.createElement('legend');
      legend.textContent = q.type === 'MCQ' ? 'Choose one option' : 'Choose all correct options';
      const choices = document.createElement('div');
      choices.className = 'gate-mock-choice-grid';
      field.append(legend,choices);
      for (const letter of letters) {
        const label = document.createElement('label'), input = document.createElement('input');
        input.type = q.type === 'MCQ' ? 'radio' : 'checkbox'; input.name = 'gate-mock-choice';
        input.value = letter; input.checked = !!raw && raw.includes(letter);
        label.append(input,'Option ' + letter); choices.append(label);
      }
      field.addEventListener('change',() => {
        const selected = Array.from(field.querySelectorAll('input:checked'),input => input.value).join('');
        writeEntry(selected || null);
      });
      area.append(field);
    }

    function taking() {
      container.innerHTML = '<div class="gate-mock-head"><h2>Timed GATE mock</h2><div class="gate-mock-clock">Time left <strong id="gate-mock-time" role="timer"></strong></div></div>' +
        '<p id="gate-mock-title"></p><p id="gate-mock-count" class="gate-mock-note"></p>' + questionBlock +
        '<div id="gate-mock-options"></div><div class="gate-mock-actions"><button id="gate-mock-clear" type="button" class="text-button">Clear answer</button>' +
        '<button id="gate-mock-flag" type="button" class="text-button">Mark for review</button></div>' + navigation +
        '<p id="gate-mock-saved" class="gate-mock-note"></p><button id="gate-mock-finish" class="primary-button" type="button">Finish mock</button>' +
        '<div id="gate-mock-confirm" hidden><strong>Submit this mock for scoring?</strong><p id="gate-mock-confirm-count"></p>' +
        '<button id="gate-mock-submit" class="primary-button" type="button">Submit mock</button><button id="gate-mock-cancel" class="text-button" type="button">Keep working</button></div>';
      by('title').textContent = paper.title;
      setQuestion(); answerControl(); bindNavigation();
      by('clear').addEventListener('click',() => {
        writeEntry(null);
        by('options')?.querySelectorAll('input').forEach(input => {
          if (input.type === 'text') input.value = ''; else input.checked = false;
        });
      });
      by('flag').addEventListener('click',() => {
        if (!syncClock()) return;
        attempt.flags[attempt.index] = !attempt.flags[attempt.index]; save(); syncAnswerUI();
      });
      function confirm(on) {
        confirming = on; by('finish').hidden = on; by('confirm').hidden = !on; syncAnswerUI();
      }
      by('finish').addEventListener('click',() => { if (syncClock()) { confirm(true); by('cancel').focus(); } });
      by('cancel').addEventListener('click',() => { confirm(false); by('finish').focus(); });
      by('submit').addEventListener('click',() => {
        if (!syncClock()) return;
        attempt.finished = Math.max(attempt.started, Math.min(deadline(attempt,paper),Date.now()));
        confirming = false; paletteOpen = false; save(); render(); by('score').focus();
      });
      confirm(confirming);
      if (syncClock() && !document.hidden) interval = window.setInterval(syncClock,1000);
    }

    function results() {
      const responses = values(), score = window.GaltiGateMockModel.scorePaper(paper.questions,responses);
      container.innerHTML = '<h2>GATE mock results</h2><p id="gate-mock-score" tabindex="-1"></p><p id="gate-mock-title"></p>' +
        '<p id="gate-mock-breakdown" class="gate-mock-note"></p><div id="gate-mock-retry"></div>' +
        '<div id="gate-mock-original-review"><div id="gate-mock-insights"></div><div id="gate-mock-notebook"></div>' + questionBlock +
        '<div class="gate-mock-feedback"><strong id="gate-mock-grade"></strong><p id="gate-mock-response"></p><p id="gate-mock-key"></p></div>' +
        '<div id="gate-mock-sources" class="gate-mock-actions"></div>' + navigation +
        '<button id="gate-mock-another" type="button" class="primary-button">Choose another mock</button></div>';
      const range = score.pending ? marks(score.thirds) + ' to ' + marks(score.upperThirds) : marks(score.thirds);
      by('score').textContent = range + ' / ' + marks(score.maxThirds) + ' marks';
      const reason = attempt.finished === deadline(attempt,paper) ? 'Time expired' : 'Submitted';
      by('title').textContent = paper.title + ' · ' + reason + ' · Time used ' + timeLeft(attempt.finished - attempt.started);
      const counts = new Map();
      for (const result of score.results) counts.set(result.status,(counts.get(result.status) || 0) + 1);
      by('breakdown').textContent = Array.from(counts,([status,n]) => n + ' ' + status.toLowerCase()).join(' · ') +
        (score.pending ? '. The score range covers answers that need checking against the official key.' : '');
      setQuestion();
      const i = attempt.index, q = paper.questions[i], result = score.results[i];
      const credit = result.thirds > 0 ? '+' + marks(result.thirds) : marks(result.thirds);
      by('grade').textContent = result.status + (result.status === 'Review required' ? '' : ' · ' + credit + ' marks');
      const raw = attempt.entries[i];
      by('response').textContent = 'Your answer · ' + (responses[i] === null ?
        raw === null ? 'Unanswered' : 'Unanswered (incomplete numerical entry)' : raw);
      by('key').textContent = keyLabel(q) + (q.markNote ? ' ' + q.markNote : '');
      for (const [url,label] of [[paper.paperUrl,'Open question paper'],[paper.keyUrl,'Open official final key']]) {
        if (!url) continue;
        const a = document.createElement('a');
        a.href = url; a.textContent = label; a.target = '_blank'; a.rel = 'noopener noreferrer'; by('sources').append(a);
      }
      if (window.GaltiNotebook && paper.paperUrl) {
        window.GaltiNotebook.mount(by('notebook'), 'GATE');
        const bookmark = document.createElement('button'), notice = document.createElement('p');
        bookmark.type = 'button';
        bookmark.className = 'secondary-button';
        bookmark.textContent = 'Save for revision';
        notice.setAttribute('role', 'status');
        by('sources').append(bookmark, notice);
        bookmark.addEventListener('click', () => {
          const url = new URL(paper.paperUrl, document.baseURI);
          if (q.page) url.hash = 'page=' + q.page;
          const status = window.GaltiNotebook.save('GATE', {id:attempt.config.edition + '|' + questionId(q),
            title:q.section + ' · Question ' + q.n, source:paper.title, url:url.href, answer:keyLabel(q)});
          notice.textContent = ({saved:'Saved to your revision notebook.', exists:'Already in your revision notebook.',
            memory:'Saved for this tab. Device storage is unavailable.', invalid:'The question could not be saved.'})[status];
        });
      }
      bindNavigation(); paintPalette(score.results);
      const attemptId = JSON.stringify(['gate',attempt.config.edition,attempt.config.sections,attempt.started]);
      window.GaltiInsights?.mount(by('insights'), {exam:'GATE', edition:paper.title, attemptId,
        completedAt:attempt.finished, rows:insightRows(paper.questions, score.results)});
      if (window.GaltiRetry) {
        const questions = new Map();
        const choices = letters.map(value => ({value, label:'Option ' + value}));
        const items = [];
        paper.questions.forEach((question, index) => {
          const outcome = score.results[index];
          if (question.allCredit || question.unresolved || outcome.status === 'Review required' ||
              outcome.thirds >= 3 * question.marks) return;
          const id = questionId(question);
          questions.set(id, question);
          items.push({
            id, label:question.section + ' · Question ' + question.n, kind:question.type,
            category:outcome.status === 'Skipped' ? 'skipped' : 'missed',
            choices:question.type === 'NAT' ? [] : choices,
            sourceLabel:question.page ? 'Paper page ' + question.page : 'Question ' + question.n + ' in the original paper'
          });
        });
        const retryQuestion = (item, focus) => {
          showQuestion(questions.get(item.id), attempt.config, {focus});
          if (focus) document.getElementById('gate-document')?.focus();
        };
        window.GaltiRetry.mount(by('retry'), {
          key:attemptId,
          items,
          onStart() { by('original-review').hidden = true; },
          onOpen(item) { retryQuestion(item, false); },
          onRead(item) { retryQuestion(item, true); },
          check(item, response) {
            const question = questions.get(item.id);
            const raw = question.type === 'MSQ' ? [...response].sort().join('') : response;
            const grade = window.GaltiGateMockModel.score(question, responseValue(question, raw));
            return {correct:grade.status === 'Correct', feedback:keyLabel(question)};
          },
          onClose() {
            by('original-review').hidden = false;
            showQuestion(paper.questions[attempt.index], attempt.config, {focus:false});
          }
        });
      }
      by('another').addEventListener('click',() => {
        attempt = null; paper = null; paletteOpen = false; confirming = false; deactivate(); save();
        container.replaceChildren(); onExit();
      });
    }

    function render() {
      stopTimer();
      if (!visible || !attempt) return;
      if (expire(attempt,paper,Date.now())) { confirming = false; save(); }
      if (attempt.finished === null) taking(); else results();
    }
    function start(config, replace = false) {
      const selected = resolveAttempt(config);
      if (!selected?.questions?.length) return false;
      syncStorage();
      if (attempt && attempt.finished === null && !expire(attempt,paper,Date.now()) && !replace) return false;
      paper = selected; attempt = newAttempt(config,paper,Date.now());
      paletteOpen = false; confirming = false; visible = true;
      save(); render(); by('question')?.focus(); return true;
    }
    function activate() {
      syncStorage(); visible = true;
      if (!attempt) return false;
      render(); return true;
    }
    function deactivate() { visible = false; confirming = false; stopTimer(); }
    document.addEventListener('visibilitychange',() => {
      if (!visible || document.hidden) { stopTimer(); return; }
      refreshFromStorage();
    });
    function refreshFromStorage() {
      const previouslyActive = !!attempt;
      syncStorage(); confirming = false;
      if (visible && previouslyActive && !attempt) { deactivate(); container.replaceChildren(); onExit(); }
      else render();
    }
    window.addEventListener('storage',event => {
      if (event.key === storageKey || event.key === null) refreshFromStorage();
    });
    return {start,activate,deactivate,hasAttempt:() => !!attempt,getConfig:() => attempt?.config || null,
      getTimeRemaining:() => attempt && attempt.finished === null ? Math.max(0,deadline(attempt,paper) - Date.now()) : null,
      isFinished:() => !!attempt && (attempt.finished !== null || Date.now() >= deadline(attempt,paper))};
  }
})();
