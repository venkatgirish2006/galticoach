(function () {
  'use strict';
  const length = 180;
  const isOption = value => Number.isInteger(value) && value >= 1 && value <= 4;
  const arrayOf = (values, verify) => Array.isArray(values) && values.length === length &&
    Array.from(values).every(verify);

  function validPaper(ed) {
    const m = ed.mock;
    return !!m && Number.isInteger(m.minutes) && m.minutes > 0 &&
      arrayOf(m.pages, p => Number.isInteger(p) && p > 0) &&
      arrayOf(m.answers, k => isOption(k) || k === 'all' || k === 'attempt' ||
        (Array.isArray(k) && k.length > 0 && k.length <= 4 && Array.from(k).every(isOption)));
  }
  function createAttempt(ed, now) {
    return {id:ed.id, started:now, finished:null, index:0,
      responses:Array(length).fill(null), flags:Array(length).fill(false)};
  }
  function validAttempt(a, ed) {
    return a && ed && a.id === ed.id && Number.isSafeInteger(a.started) && a.started > 0 &&
      (a.finished === null || Number.isSafeInteger(a.finished) && a.finished >= a.started && a.finished <= deadline(a,ed)) &&
      Number.isInteger(a.index) && a.index >= 0 && a.index < length &&
      arrayOf(a.responses, v => v === null || isOption(v)) && arrayOf(a.flags, v => typeof v === 'boolean');
  }
  function deadline(a, ed) { return a.started + ed.mock.minutes * 60000; }
  function expire(a, ed, now) {
    if (a.finished !== null || now < deadline(a,ed)) return false;
    a.finished = deadline(a,ed);
    return true;
  }
  function formatTime(ms) {
    const seconds = Math.max(0, Math.ceil(ms / 1000));
    return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
      .map((v,i) => i ? String(v).padStart(2,'0') : String(v)).join(':');
  }
  function grade(key, value) {
    if (key === 'all' || key === 'attempt' && value !== null) return {label:'Special-key credit', points:4};
    if (value === null) return {label:'Unanswered', points:0};
    if (Array.isArray(key) ? key.includes(value) : key === value) return {label:'Correct', points:4};
    return {label:'Incorrect', points:-1};
  }
  function totals(keys, responses) {
    const result = {score:0, correct:0, incorrect:0, blank:0, bonus:0};
    keys.forEach((key,i) => {
      const mark = grade(key,responses[i]);
      result.score += mark.points;
      if (responses[i] === null) result.blank++;
      if (mark.label === 'Special-key credit') result.bonus++;
      if (mark.label === 'Correct') result.correct++;
      if (mark.label === 'Incorrect') result.incorrect++;
    });
    return result;
  }
  function answerText(key) {
    if (key === 'all') return 'All candidates receive 4 marks, including for a blank response.';
    if (key === 'attempt') return 'Any attempted option receives 4 marks. A blank response earns 0.';
    if (Array.isArray(key)) return 'Accepted options: ' + key.join(' or ') + '.';
    return 'Official answer: option ' + key + '.';
  }

  function retryItems(ed, responses) {
    const choices = [1,2,3,4].map(value => ({value:String(value), label:'Option ' + value}));
    const items = [];
    ed.mock.answers.forEach((key, index) => {
      if (key === 'all' || key === 'attempt' || (Array.isArray(key) && new Set(key).size === 4)) return;
      const status = grade(key, responses[index]).label;
      if (status !== 'Incorrect' && status !== 'Unanswered') return;
      const number = index + 1;
      const label = ['Question ' + number, ed.mock.subjects?.[index]].filter(Boolean).join(' · ');
      items.push({id:String(number), label, category:status === 'Incorrect' ? 'missed' : 'skipped', kind:'MCQ', choices});
    });
    return items;
  }

  function performanceRows(ed, responses) {
    const statuses = {Correct:'correct', Incorrect:'missed', Unanswered:'skipped', 'Special-key credit':'credit'};
    return ed.mock.answers.map((key,index) => {
      const mark = grade(key,responses[index]);
      return {group:ed.mock.subjects?.[index] || 'Whole paper', label:'', status:statuses[mark.label], earned:mark.points, max:4};
    });
  }

  const helpers = {validPaper, createAttempt, validAttempt, expire, grade, totals, formatTime, retryItems, performanceRows};
  if (typeof module !== 'undefined' && module.exports) module.exports = helpers;
  if (typeof window === 'undefined') return;
  window.GaltiNeetMock = {mount};

  function mount({container, editions, showDocument, hideDocument, onQuestion, onTick}) {
    const papers = editions.filter(validPaper);
    const byId = new Map(papers.map(ed => [ed.id,ed]));
    const storageKey = 'galticoach.neet.mock.v1';
    let active = false, attempt = null, interval = null, saved = true, confirming = false;
    let paletteOpen = false, readerAt = '', selectedId = (papers.find(ed => ed.paperPath || ed.previewRemote) || papers[0])?.id;
    const by = id => container.querySelector('#neet-mock-' + id);
    function readSaved() {
      try {
        const value = JSON.parse(localStorage.getItem(storageKey));
        return validAttempt(value, byId.get(value?.id)) ? value : null;
      } catch { return null; }
    }
    attempt = readSaved();
    function save() {
      try {
        if (attempt) localStorage.setItem(storageKey,JSON.stringify(attempt));
        else localStorage.removeItem(storageKey);
        saved = true;
      } catch { saved = false; }
    }
    function clearIntervalIfNeeded() {
      if (interval !== null) window.clearInterval(interval);
      interval = null;
    }
    function tick() {
      if (!attempt || attempt.finished !== null) return;
      const ed = byId.get(attempt.id);
      if (expire(attempt,ed,Date.now())) { confirming = false; save(); render(); return; }
      const timer = by('time');
      const remaining=formatTime(deadline(attempt,ed) - Date.now());
      if (timer) timer.textContent = remaining;
      onTick?.(remaining);
    }
    function writable() {
      tick();
      return !!attempt && attempt.finished === null;
    }
    function setReader(ed,page,focus) {
      const identity = ed.id + '/' + page;
      if (readerAt !== identity || focus) showDocument(ed,page,focus);
      readerAt = identity;
      if (focus) document.getElementById('neet-document-title')?.focus();
    }
    function stopReader() { readerAt = ''; hideDocument(); }
    function paperTitle(ed) { return ed.year + ' · Booklet ' + ed.code + ' · ' + ed.language; }
    function setup() {
      stopReader();
      container.innerHTML = `<h2>Full-length NEET-UG mock</h2>
        <p class="neet-intro">Sit an original 180-question paper under its exam time limit. Choose an option for each question, then check your score against the final key.</p>
        <div class="neet-filters"><label>Mock paper<select id="neet-mock-edition"></select></label></div>
        <p id="neet-mock-rules" class="neet-note"></p>
        <div class="neet-actions"><button id="neet-mock-start" type="button" class="primary-button">Start timed mock</button>
          <button id="neet-mock-prepare" type="button" class="text-button">Open the paper before starting</button></div>
          <div id="neet-mock-notebook"></div>`;
      window.GaltiNotebook?.mount(by('notebook'), 'NEET');
      const select = by('edition');
      select.replaceChildren(...papers.map(ed => new Option(paperTitle(ed),ed.id)));
      if (!papers.length) {
        select.disabled = by('start').disabled = by('prepare').disabled = true;
        by('rules').textContent = 'No full-length mock with a verified final key is available yet.';
        return;
      }
      if (byId.has(selectedId)) select.value = selectedId;
      function rules() {
        selectedId = select.value; stopReader();
        const ed = byId.get(selectedId);
        by('rules').textContent = ed.mock.minutes + ' minutes · 720 marks. Correct +4, incorrect −1, blank 0. Special items follow the final key. The timer keeps running when you leave.' +
          (ed.paperPath || ed.previewRemote ? '' : ' Before starting, open the source paper in another tab or load a saved copy into the reader.');
        by('prepare').textContent = ed.paperPath || ed.previewRemote ? 'Preview the question paper' : 'Open or load the paper first';
      }
      select.addEventListener('change',rules); rules();
      by('prepare').addEventListener('click',() => {
        const ed = byId.get(select.value); setReader(ed,ed.mock.pages[0],true);
      });
      by('start').addEventListener('click',() => {
        readerAt = ''; attempt = createAttempt(byId.get(select.value),Date.now()); save(); render(); by('question')?.focus();
      });
    }
    function summaryLine() {
      const answered = attempt.responses.filter(v => v !== null).length;
      const flagged = attempt.flags.filter(Boolean).length;
      return answered + ' answered · ' + (length-answered) + ' unanswered · ' + flagged + ' marked for review';
    }
    function saveNote() {
      const target = by('saved');
      if (target) target.textContent = saved ? 'Progress saved on this device.' : 'Browser storage is unavailable. Keep this tab open to retain your answers.';
    }
    function currentTitle(ed) {
      const i = attempt.index, subject = ed.mock.subjects?.[i];
      by('question').textContent = 'Question ' + (i+1) + ' of ' + length;
      by('meta').textContent = [ed.year + ' ' + ed.code,subject,'PDF page ' + ed.mock.pages[i]].filter(Boolean).join(' · ');
      by('read').addEventListener('click',()=>setReader(ed,ed.mock.pages[attempt.index],true));
    }
    function visit(i) {
      if (!Number.isInteger(i) || i < 0 || i >= length || !attempt) return;
      if (attempt.finished === null && !writable()) return;
      attempt.index = i; confirming = false; save(); render(); by('question')?.focus();
    }
    function nav(ed,review) {
      by('previous').disabled = attempt.index === 0;
      by('next').disabled = attempt.index === length-1;
      by('previous').addEventListener('click',()=>visit(attempt.index-1));
      by('next').addEventListener('click',()=>visit(attempt.index+1));
      const palette = by('palette'), details = by('jump');
      details.open = paletteOpen;
      details.addEventListener('toggle',()=>{ if (details.isConnected) paletteOpen = details.open; });
      for (let i = 0; i < length; i++) {
        const b = document.createElement('button');
        b.type = 'button'; b.textContent = String(i+1); b.dataset.n = String(i);
        palette.append(b);
      }
      palette.addEventListener('click',event => {
        const b = event.target.closest('button');
        if (b && palette.contains(b)) visit(Number(b.dataset.n));
      });
      if (review) refreshPalette(ed,true);
    }
    function refreshPalette(ed,review) {
      for (const el of by('palette').children) {
        const i = Number(el.dataset.n), value = attempt.responses[i];
        const status = review ? grade(ed.mock.answers[i],value).label : value === null ? 'Unanswered' : 'Answered';
        el.dataset.status = status;
        el.classList.toggle('is-flagged',attempt.flags[i]);
        el.title = 'Question ' + (i+1) + ', ' + status + (attempt.flags[i]?', marked for review':'');
        el.setAttribute('aria-label',el.title);
        if (i === attempt.index) el.setAttribute('aria-current','true'); else el.removeAttribute('aria-current');
      }
    }
    const questionBlock = `<h3 id="neet-mock-question" tabindex="-1"></h3><p id="neet-mock-meta" class="neet-note"></p>
      <button id="neet-mock-read" type="button" class="text-button">Read this question in the paper</button>`;
    const navigation = `<div class="neet-actions"><button id="neet-mock-previous" class="secondary-button" type="button">Previous</button>
      <button id="neet-mock-next" class="secondary-button" type="button">Next question</button></div>
      <details id="neet-mock-jump"><summary>Jump to a question</summary><div id="neet-mock-palette"></div></details>`;
    function updateResponse(ed) {
      by('count').textContent = summaryLine();
      by('clear').disabled = attempt.responses[attempt.index] === null;
      by('flag').setAttribute('aria-pressed',String(attempt.flags[attempt.index]));
      by('flag').textContent = attempt.flags[attempt.index] ? 'Remove review mark' : 'Mark for review';
      refreshPalette(ed,false); saveNote();
      if (confirming) by('confirm-count').textContent = summaryLine() + '. Your answers will be final.';
    }
    function taking(ed) {
      container.innerHTML = `<div class="neet-mock-head"><h2>Timed NEET mock</h2><div class="neet-mock-clock">Time left <strong id="neet-mock-time" role="timer"></strong></div></div>
        <p id="neet-mock-count" class="neet-progress"></p>${questionBlock}
        <fieldset class="neet-options" id="neet-mock-options"><legend>Choose the option printed in the booklet</legend></fieldset>
        <div class="neet-actions"><button id="neet-mock-clear" class="text-button" type="button">Clear answer</button><button id="neet-mock-flag" class="text-button" type="button"></button></div>
        ${navigation}<p id="neet-mock-saved" class="neet-note"></p>
        <button id="neet-mock-finish" class="primary-button" type="button">Finish mock</button>
        <div id="neet-mock-confirm" class="neet-feedback" hidden><strong>Submit this mock?</strong><p id="neet-mock-confirm-count"></p>
          <button id="neet-mock-submit" class="primary-button" type="button">Submit for scoring</button>
          <button id="neet-mock-cancel" class="text-button" type="button">Keep working</button></div>`;
      currentTitle(ed);
      const options = by('options');
      for (let value=1; value<=4; value++) {
        const label = document.createElement('label'), input = document.createElement('input');
        input.type='radio'; input.name='neet-mock-option'; input.value=String(value);
        input.checked = attempt.responses[attempt.index] === value;
        label.append(input,'Option ' + value); options.append(label);
      }
      options.addEventListener('change',event=>{
        if (!writable()) return;
        attempt.responses[attempt.index] = Number(event.target.value); save(); updateResponse(ed);
      });
      by('clear').addEventListener('click',()=>{
        if (!writable()) return;
        attempt.responses[attempt.index] = null; save(); options.querySelectorAll('input').forEach(input=>{input.checked=false;}); updateResponse(ed);
      });
      by('flag').addEventListener('click',()=>{
        if (!writable()) return;
        attempt.flags[attempt.index] = !attempt.flags[attempt.index]; save(); updateResponse(ed);
      });
      function displayConfirmation(on) {
        confirming=on; by('confirm').hidden=!on; by('finish').hidden=on;
        if (on) by('confirm-count').textContent=summaryLine() + '. Your answers will be final.';
      }
      displayConfirmation(confirming);
      by('finish').addEventListener('click',()=>{if (writable()) { displayConfirmation(true); by('cancel').focus(); }});
      by('cancel').addEventListener('click',()=>{ displayConfirmation(false); by('finish').focus(); });
      by('submit').addEventListener('click',()=>{
        if (!writable()) return;
        attempt.finished=Math.max(attempt.started,Math.min(Date.now(),deadline(attempt,ed))); save(); confirming=false; paletteOpen=false; render(); by('score')?.focus();
      });
      nav(ed,false); updateResponse(ed);
      setReader(ed,ed.mock.pages[attempt.index],false);
      tick();
      if (attempt.finished===null && !document.hidden) interval=window.setInterval(tick,1000);
    }
    function results(ed) {
      const marks = totals(ed.mock.answers,attempt.responses), i = attempt.index, key = ed.mock.answers[i];
      const overall = attempt.finished === deadline(attempt,ed) ? 'Time expired' : 'Mock submitted';
      container.innerHTML = `<h2>Mock results</h2><p id="neet-mock-score" class="neet-score" tabindex="-1"></p>
        <p id="neet-mock-result-meta" class="neet-note"></p><p id="neet-mock-breakdown"></p>
        <div id="neet-mock-retry" tabindex="-1"></div><div id="neet-mock-review"><div id="neet-mock-insights"></div><div id="neet-mock-notebook"></div>
        ${questionBlock}<div class="neet-feedback"><strong id="neet-mock-grade"></strong><p id="neet-mock-response"></p><p id="neet-mock-key"></p></div>
        <div class="neet-links" id="neet-mock-sources"></div>
        <button type="button" id="neet-mock-bookmark" class="secondary-button" hidden>Save for revision</button>
        <span id="neet-mock-bookmark-status" class="neet-note" role="status"></span>${navigation}
        <button id="neet-mock-another" type="button" class="primary-button">Choose another mock</button></div>`;
      by('score').textContent = marks.score + ' / ' + length*4 + ' marks';
      by('result-meta').textContent = overall + ' · ' + paperTitle(ed) + ' · Time used ' + formatTime(attempt.finished - attempt.started);
      by('breakdown').textContent = marks.correct + ' correct · ' + marks.incorrect + ' incorrect · ' + marks.blank + ' unanswered' +
        (marks.bonus ? ' · ' + marks.bonus + ' special-key credits (including any credited blank responses)' : '');
      currentTitle(ed);
      const value = attempt.responses[i], g = grade(key,value);
      by('grade').textContent = g.label + ' · ' + (g.points>0?'+':'') + g.points + (Math.abs(g.points)===1?' mark':' marks');
      by('response').textContent = value === null ? 'Your response: unanswered.' : 'Your response: option ' + value + '.';
      by('key').textContent = answerText(key);
      for (const [label,source,page] of [['Open original question',ed.paperSource || ed.paperPath,ed.mock.pages[i]],['Check the final answer key',ed.keySource || ed.keyPath,null]]) {
        if (!source) continue;
        const a = document.createElement('a'), url = new URL(source,document.baseURI);
        if (page) url.hash='page=' + page;
        a.textContent=label; a.href=url.href; a.target='_blank'; a.rel='noopener noreferrer'; by('sources').append(a);
      }
      nav(ed,true); stopReader();
      by('another').addEventListener('click',()=>{
        selectedId=ed.id; attempt=null; confirming=false; paletteOpen=false; save(); render(); by('edition')?.focus();
      });
      const retry = by('retry'), review = by('review');
      const attemptId = 'neet/' + ed.id + '/' + attempt.started;
      if (window.GaltiNotebook) {
        window.GaltiNotebook.mount(by('notebook'), 'NEET');
        const link = by('sources').querySelector('a');
        if ((ed.paperSource || ed.paperPath) && link) {
          by('bookmark').hidden = false;
          by('bookmark').addEventListener('click', () => {
            const status = window.GaltiNotebook.save('NEET', {
              id:ed.id + '/' + (i + 1), title:'Question ' + (i + 1), source:paperTitle(ed), url:link.href, answer:answerText(key)
            });
            const messages = {saved:'Saved to your revision notebook.', exists:'Already in your revision notebook.',
              memory:'Saved for this tab. Browser storage is unavailable.', invalid:'This paper link could not be saved.'};
            by('bookmark-status').textContent = messages[status];
          });
        }
      }
      window.GaltiInsights?.mount(by('insights'), {
        exam:'NEET', edition:paperTitle(ed), attemptId, completedAt:attempt.finished, rows:performanceRows(ed,attempt.responses)
      });
      window.GaltiRetry?.mount(retry, {
        key:attemptId,
        items:retryItems(ed, attempt.responses),
        onStart() { review.hidden = true; },
        onOpen(item) {
          const number = Number(item.id), page = ed.mock.pages[number - 1];
          onQuestion?.({id:ed.id + '/' + number + '/retry', edition:ed, page, number, review:true, showAnswers:true});
          setReader(ed,page,false);
        },
        onRead(item) { setReader(ed, ed.mock.pages[Number(item.id) - 1], true); },
        check(item, response) {
          const key = ed.mock.answers[Number(item.id) - 1];
          return {correct:grade(key, Number(response)).label === 'Correct', feedback:answerText(key)};
        },
        onClose() {
          review.hidden = false;
          onQuestion?.({id:ed.id + '/' + i + '/review', edition:ed, page:ed.mock.pages[i], number:i + 1, review:true, showAnswers:true});
          stopReader();
        }
      });
    }
    function render() {
      clearIntervalIfNeeded();
      if (!active) return;
      if (!attempt) { onQuestion?.(null); setup(); return; }
      const ed = byId.get(attempt.id);
      if (expire(attempt,ed,Date.now())) { confirming=false; save(); }
      const review=attempt.finished!==null;
      onQuestion?.({
        id:ed.id+'/'+attempt.index+'/'+(review?'review':'mock'),edition:ed,page:ed.mock.pages[attempt.index],
        number:attempt.index+1,review,showAnswers:review
      });
      if (review) results(ed); else taking(ed);
    }
    function activate() { active=true; render(); }
    function deactivate() { active=false; readerAt=''; clearIntervalIfNeeded(); }
    document.addEventListener('visibilitychange',()=>{ if (active && attempt?.finished===null && !document.hidden) render(); else clearIntervalIfNeeded(); });
    window.addEventListener('storage', e=>{
      if (e.key !== storageKey && e.key !== null) return;
      attempt = readSaved(); confirming=false; readerAt=''; render();
    });
    return {activate,deactivate};
  }
})();
