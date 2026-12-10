(function () {
  'use strict';

  const subjects = ['Biology', 'Physics', 'Chemistry'];
  const questionId = ref => ref.edition.id + ':' + ref.question.n;

  function questionFor(ref, mode) {
    return mode === 'guided' ? ref.question.drill : ref.question;
  }
  function hasDrill(q) {
    return q.drill?.prompt && Array.isArray(q.drill.choices) && q.drill.choices.length===4 &&
      Number.isInteger(q.drill.answer) && q.drill.answer>=1 && q.drill.answer<=4;
  }

  function recurringTopics(editions, subject, mode='original') {
    const groups = new Map();
    const seen = new Set();
    for (const edition of editions) {
      for (const question of edition.questions || []) {
        if (question.subject !== subject || !question.topic ||
            !Number.isInteger(question.answer) || question.answer < 1 || question.answer > 4) continue;
        if (mode==='guided' && !hasDrill(question)) continue;
        const ref = {edition, question};
        const id = questionId(ref);
        if (seen.has(id)) continue;
        seen.add(id);
        if (!groups.has(question.topic)) groups.set(question.topic, []);
        groups.get(question.topic).push(ref);
      }
    }
    const topics = [];
    for (const [name, refs] of groups) {
      refs.sort((a,b) => b.edition.year - a.edition.year ||
        a.edition.code.localeCompare(b.edition.code, 'en', {numeric:true}) || a.question.n - b.question.n);
      const years = [...new Set(refs.map(ref => ref.edition.year))];
      if (years.length >= 2) topics.push({name, years, refs});
    }
    return topics.sort((a,b) => b.years.length - a.years.length || a.name.localeCompare(b.name));
  }

  function selectTest(topic, mode='original') {
    if (!topic || topic.years.length < 2) return [];
    const groups = topic.years.map(year => topic.refs.filter(ref => ref.edition.year === year));
    const chosen = new Set(), selected = [];
    for (let round=0; round<5 && selected.length<5; round++) {
      for (const group of groups) {
        const ref=group.find(item=>{
          const key=mode==='guided'?item.question.drill?.prompt:questionId(item);
          return key && !chosen.has(key);
        });
        if (ref) {
          chosen.add(mode==='guided'?ref.question.drill.prompt:questionId(ref));
          selected.push(ref);
        }
        if (selected.length===5) break;
      }
    }
    return selected;
  }

  function mark(correct, response) {
    if (response === null) return {label:'Skipped', score:0};
    return correct === response ? {label:'Correct', score:4} : {label:'Incorrect', score:-1};
  }

  const api = {recurringTopics, selectTest, mark, questionFor};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window === 'undefined') return;
  window.GaltiNeet = api;

  function mount() {
    const panel = document.getElementById('neet-panel');
    if (!panel || panel.querySelector('#neet-library')) return;
    const editions = [...(window.GaltiNeetData || [])].sort((a,b) => b.year - a.year ||
      a.code.localeCompare(b.code, 'en', {numeric:true}));
    panel.innerHTML = `
      <div class="neet-toolbar" role="group" aria-label="NEET preparation">
        <button type="button" id="neet-library-tab" aria-pressed="true">Past papers</button>
        <button type="button" id="neet-practice-tab" aria-pressed="false">Beginner tests</button>
        <button type="button" id="neet-mock-tab" aria-pressed="false">Mock test</button>
      </div>
      <div class="gate-mobile-switch neet-mobile-switch" role="group" aria-label="NEET test view">
        <button id="neet-show-paper" type="button" aria-controls="neet-document" aria-pressed="false">Question paper</button>
        <button id="neet-show-answers" type="button" aria-pressed="true">Answer sheet</button>
        <span id="neet-mobile-time" aria-label="Time remaining"></span>
      </div>
      <div class="neet-grid">
        <section id="neet-library" class="panel neet-card">
          <h2>Previous NEET-UG papers</h2>
          <p id="neet-library-coverage" class="neet-intro"></p>
          <div class="neet-filters">
            <label>Exam year<select id="neet-library-year"></select></label>
            <label>Paper booklet<select id="neet-library-edition"></select></label>
          </div>
          <div id="neet-library-info"></div>
        </section>
        <section id="neet-practice" class="panel neet-card" hidden>
          <div id="neet-setup">
            <h2>Beginner tests by topic</h2>
            <p class="neet-intro">Choose a topic found in at least two exam years. Each short test uses checked questions from the papers listed here.</p>
            <div class="neet-filters">
              <label>Question type<select id="neet-test-mode"><option value="original">Original exam questions</option><option value="guided">Guided questions</option></select></label>
              <label>Subject<select id="neet-subject"></select></label>
              <label>Recurring topic<select id="neet-topic"></select></label>
            </div>
            <p id="neet-topic-coverage" class="neet-note" aria-live="polite"></p>
            <button id="neet-start" type="button" class="primary-button">Start test</button>
            <details id="neet-evidence"><summary>Questions by year and booklet</summary><ul id="neet-evidence-list" class="neet-source-list"></ul></details>
          </div>
          <div id="neet-attempt" hidden></div>
          <div id="neet-result" hidden></div>
        </section>
        <section id="neet-mock" class="panel neet-card" hidden></section>
        <section id="neet-document" class="panel neet-card neet-document" hidden>
          <h2 id="neet-document-title" tabindex="-1">Question paper</h2>
          <p id="neet-document-label" class="neet-note"></p>
          <div id="neet-document-links" class="neet-links"></div>
          <p id="neet-source-note" class="neet-note" hidden></p>
          <div id="neet-reader-host"></div>
          <details class="neet-local"><summary>Use a saved PDF</summary>
            <label id="neet-file-label" for="neet-file">Choose this booklet from your device</label>
            <input type="file" id="neet-file" accept="application/pdf,.pdf">
            <p id="neet-file-status" class="neet-note" role="status"></p>
          </details>
          <button id="neet-back-to-answer" class="text-button" type="button" hidden>Return to answer</button>
        </section>
      </div>`;

    const get = id => document.getElementById(id);
    const node = (tag, text, className) => {
      const el = document.createElement(tag);
      if (text !== undefined) el.textContent = text;
      if (className) el.className = className;
      return el;
    };
    const button = (text, action, className='secondary-button') => {
      const b = node('button', text, className);
      b.type = 'button'; b.addEventListener('click', action);
      return b;
    };
    const link = (text, href, filename) => {
      const a = node('a', text);
      a.href = href;
      if (filename) a.download = filename;
      else { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
      return a;
    };
    const asset = (path, hashPage) => {
      const url = new URL(path, document.baseURI);
      if (hashPage) url.hash = 'page=' + hashPage;
      return url.href;
    };
    const shortRef = ({edition,question}) => edition.year + ' · ' + edition.code + ' · Q' + question.n;
    const years = [...new Set(editions.map(ed => ed.year))];
    const refs = new Map();
    for (const edition of editions) for (const question of edition.questions || []) {
      const ref = {edition, question}; refs.set(questionId(ref), ref);
    }
    const storageKey = 'galticoach.neet.practice.v1';
    let view = 'library', test = null, libraryPreview = false, subjectTopics = [];
    let doc = null, displayPage = 1, localId = '', localUrl = '';
    let phoneQuestion = null;
    const smallScreen = window.matchMedia('(max-width:800px)');
    function answerTarget() {
      if (view !== 'mock') return get('neet-question-title');
      return get('neet-mock-review')?.hidden ? get('neet-mock-retry') : get('neet-mock-question');
    }
    function phonePane(name, focus=false) {
      if (!phoneQuestion) return;
      panel.dataset.neetPane = name;
      get('neet-show-paper').setAttribute('aria-pressed',String(name==='paper'));
      get('neet-show-answers').setAttribute('aria-pressed',String(name==='answers'));
      if (focus && smallScreen.matches) {
        const target = name === 'paper' ? get('neet-document-title') : answerTarget();
        target?.focus({preventScroll:true});
        panel.querySelector('.neet-mobile-switch').scrollIntoView({block:'start'});
      }
    }
    function documentLabel(ed,page) {
      const active = phoneQuestion?.edition.id===ed.id && phoneQuestion.page===page;
      get('neet-document-label').textContent = ed.year + ' · Booklet ' + ed.code +
        (active ? ' · Q' + phoneQuestion.number : '') + ' · PDF page ' + page;
    }
    function phoneTest(next) {
      const previous = phoneQuestion;
      const changed = next?.id !== previous?.id;
      phoneQuestion = next;
      panel.classList.toggle('neet-phone-test',!!next);
      get('neet-show-answers').setAttribute('aria-controls',view==='mock'?'neet-mock':'neet-practice');
      if (!next) {
        delete panel.dataset.neetPane;
        get('neet-mobile-time').textContent='';
      } else if (changed) {
        phonePane(next.showAnswers?'answers':'paper');
        documentLabel(next.edition,next.page);
        get('neet-mobile-time').textContent=next.review?'Review':'';
        if (previous && smallScreen.matches && !panel.hidden) panel.querySelector('.neet-mobile-switch').scrollIntoView({block:'start'});
      }
    }
    get('neet-show-paper').addEventListener('click',() => {
      if (!phoneQuestion) return;
      phonePane('paper');
      showDocument(phoneQuestion.edition,phoneQuestion.page);
      phonePane('paper',true);
    });
    get('neet-show-answers').addEventListener('click',() => phonePane('answers',true));
    const year = get('neet-library-year'), editionSelect = get('neet-library-edition');
    const subject = get('neet-subject'), topicSelect = get('neet-topic'), mode = get('neet-test-mode');
    get('neet-library-coverage').textContent = editions.length ?
      editions.length + ' booklet' + (editions.length===1?'':'s') + ' from ' + years.length + ' exam year' + (years.length===1?'':'s') + '. Choose a booklet to read the paper or get its final answer key.' :
      'The paper library is currently unavailable.';
    year.replaceChildren(...years.map(y => new Option(String(y), String(y))));
    const availableSubjects = subjects.filter(s => [...refs.values()].some(ref => ref.question.subject === s));
    subject.replaceChildren(...availableSubjects.map(s => new Option(s,s)));

    function selectedEdition() { return editions.find(ed => ed.id === editionSelect.value); }
    function selectedTopic() { return subjectTopics.find(t => t.name === topicSelect.value); }
    function sourceLink(ed, kind) {
      const isPaper=kind==='paper', path=isPaper?ed.paperPath:ed.keyPath, source=isPaper?ed.paperSource:ed.keySource;
      const filename='NEET-UG-' + ed.year + '-' + ed.code + '-' + kind + '.pdf';
      const label=isPaper?'Download paper PDF':'Download final key PDF';
      if (path) return link(label,asset(path),filename);
      if (!source) return null;
      if (!(isPaper?ed.previewRemote:ed.keyRemote)) {
        return link(isPaper?'Open paper PDF to download':'Open final key to download',source);
      }
      const download=button(label,async ()=>{
        download.disabled=true; download.textContent='Preparing PDF…';
        try {
          const response=await fetch(source,{credentials:'omit'});
          if (!response.ok) throw new Error();
          const file=await response.blob();
          if ((await file.slice(0,5).text())!=='%PDF-') throw new Error();
          const url=URL.createObjectURL(file);
          const a=link(label,url,filename);
          a.hidden=true;document.body.append(a);a.click();a.remove();
          setTimeout(()=>URL.revokeObjectURL(url),60000);
          download.textContent=label;
        } catch {
          const a=link(isPaper?'Open paper at source to download':'Open final key at source to download',source);
          download.replaceWith(a);
          a.focus();
        } finally { download.disabled=false; }
      },'text-button');
      return download;
    }
    function appendLinks(container, ...items) {
      container.replaceChildren(...items.filter(Boolean));
    }
    function changeYear() {
      const matches = editions.filter(ed => String(ed.year) === year.value);
      editionSelect.replaceChildren(...matches.map(ed => new Option(ed.code + ' · ' + ed.language, ed.id)));
      updateLibrary();
    }
    function updateLibrary() {
      const ed = selectedEdition(), info = get('neet-library-info');
      info.replaceChildren();
      if (!ed) return;
      const date = new Date(ed.examDate + 'T12:00:00Z');
      const dateText = Number.isNaN(date.getTime()) ? ed.examDate : date.toLocaleDateString('en-IN',{day:'numeric', month:'long',year:'numeric',timeZone:'UTC'});
      info.append(node('h3','NEET-UG ' + ed.year + ' · ' + ed.code));
      const links = node('div', undefined, 'neet-links');
      appendLinks(links, sourceLink(ed,'paper'), sourceLink(ed,'key'));
      info.append(node('p',dateText + ' · ' + ed.language,'neet-note'),links);
      const provenance = node('p', undefined, 'neet-sources');
      if (ed.paperSource) provenance.append(link(ed.sourceLabel || 'Paper source', ed.paperSource));
      if (ed.keySource) provenance.append(link('NTA final key source', ed.keySource));
      info.append(provenance,button('Read this booklet', () => {
        libraryPreview = true; showDocument(ed,1); get('neet-document-title').focus();
      }));
      if (view === 'library' && libraryPreview) showDocument(ed,1);
    }
    function changeSubject(preferredTopic) {
      subjectTopics = recurringTopics(editions, subject.value, mode.value);
      topicSelect.replaceChildren(...subjectTopics.map(t => new Option(t.name + ' · ' + t.years.length + ' years',t.name)));
      if (subjectTopics.some(t=>t.name===preferredTopic)) topicSelect.value = preferredTopic;
      updateTopic();
    }
    function updateTopic() {
      const t = selectedTopic(), items = selectTest(t,mode.value);
      get('neet-start').disabled = !items.length;
      get('neet-start').textContent = items.length ? 'Start test · ' + items.length + (items.length===1?' question':' questions') : 'Start test';
      get('neet-evidence').hidden = !t;
      const list = get('neet-evidence-list'); list.replaceChildren();
      get('neet-topic-coverage').textContent = t ? (mode.value==='guided' ? 'GaltiCoach practice questions on a topic verified in ' : 'Original topic questions verified in ') + t.years.join(', ') + '. Different booklets in the same exam year count once.' :
        'This subject has no topic verified in two distinct years in the current practice set.';
      if (!t) return;
      for (const ref of t.refs) {
        const li = node('li');
        li.append(node('span',shortRef(ref) + ' · PDF page ' + ref.question.page),
          button(mode.value==='guided'?'Try guided question':'Try Q' + ref.question.n,()=>startTest([ref],t.name),'text-button'));
        list.append(li);
      }
    }

    function releaseLocal() {
      if (localUrl) URL.revokeObjectURL(localUrl);
      localUrl = ''; localId = ''; get('neet-file').value = '';
      get('neet-file-status').textContent = '';
    }
    function hideDocument() {
      get('neet-document').hidden = true;
      panel.classList.remove('neet-with-document');
      window.GaltiNeetReader?.clear();
      doc = null;
    }
    function showDocument(ed, page, focus=false) {
      if (!ed || panel.hidden) return;
      if (focus && phoneQuestion) phonePane('paper');
      if (localId && localId !== ed.id) releaseLocal();
      doc = ed; displayPage = page;
      documentLabel(ed,page);
      get('neet-document').hidden = false; panel.classList.add('neet-with-document');
      get('neet-file-label').textContent = 'Choose the ' + ed.year + ' ' + ed.code + ' booklet from your device';
      get('neet-back-to-answer').hidden = view === 'mock' ? !get('neet-mock-question') :
        view !== 'practice' || !test || test.position >= test.ids.length;
      const original = ed.paperSource ? link('Open original paper',asset(ed.paperSource,page)) : null;
      appendLinks(get('neet-document-links'), original, sourceLink(ed,'paper'));
      const url = localUrl || (ed.paperPath && asset(ed.paperPath)) || (ed.previewRemote && ed.paperSource);
      const note = get('neet-source-note'); note.hidden = !!url;
      if (url) window.GaltiNeetReader?.show(url,page);
      else {
        window.GaltiNeetReader?.clear();
        note.textContent = 'Open the original paper on page ' + page + ', or choose a saved copy below to read it here.';
      }
    }
    get('neet-file').addEventListener('change',async event => {
      const ed = doc, file = event.target.files[0];
      if (!file || !ed) return;
      if ((await file.slice(0,5).text()) !== '%PDF-') {
        get('neet-file-status').textContent='Choose a PDF file.';return;
      }
      if (doc?.id !== ed.id) return;
      releaseLocal();
      localUrl = URL.createObjectURL(file); localId = ed.id;
      get('neet-file-status').textContent=file.name;
      showDocument(ed,displayPage);
    });
    function save() {
      try {
        if (test) sessionStorage.setItem(storageKey,JSON.stringify(test));
        else sessionStorage.removeItem(storageKey);
      } catch { /* A private session can still use the test without saving it. */ }
    }
    function restore() {
      try {
        const saved = JSON.parse(sessionStorage.getItem(storageKey));
        if (!saved || !Array.isArray(saved.ids) || !saved.ids.length || saved.ids.length>5 ||
          !saved.ids.every(id=>refs.has(id)) || new Set(saved.ids).size!==saved.ids.length ||
          !Array.isArray(saved.responses) || !saved.responses.every(v=>v===null || Number.isInteger(v)&&v>=1&&v<=4) ||
          !Number.isInteger(saved.position) || saved.position<0 || saved.position>saved.ids.length ||
          saved.responses.length < saved.position || saved.responses.length>Math.min(saved.ids.length,saved.position+1)) return;
        if (saved.mode==='guided' && !saved.ids.every(id=>hasDrill(refs.get(id).question))) return;
        test = saved; view = 'practice'; mode.value=saved.mode==='guided'?'guided':'original';
        const q = refs.get(saved.ids[0]).question;
        subject.value = q.subject; changeSubject(q.topic);
      } catch { /* Ignore old or incomplete browser storage. */ }
    }
    function startTest(selected, topicName) {
      if (!selected.length) return;
      test = {ids:selected.map(questionId), position:0, responses:[], topic:topicName, mode:mode.value};
      save(); setView('practice'); get('neet-question-title').focus();
    }
    function leaveTest() {
      test = null; save(); setView('practice'); topicSelect.focus();
    }
    function showFeedback(container, ref, response) {
      const content=questionFor(ref,test.mode), guided=test.mode==='guided';
      const grade = mark(content.answer,response);
      container.append(node('strong',grade.label + ' · ' + (grade.score>0?'+':'') + grade.score + (Math.abs(grade.score)===1?' mark':' marks')));
      container.append(node('p',(guided?'GaltiCoach answer: option ':'Official answer: option ') + content.answer + '.'));
      if (content.explanation) container.append(node('p',content.explanation));
      if (!guided && (ref.edition.keySource || ref.edition.keyPath)) container.append(link('Check the final key',ref.edition.keyPath?asset(ref.edition.keyPath):ref.edition.keySource));
    }
    function record(value) {
      if (!test || test.responses.length !== test.position) return;
      test.responses.push(value); save(); renderTest(); get('neet-next').focus();
    }
    function renderTest() {
      const isResult = test && test.position === test.ids.length;
      get('neet-setup').hidden = !!test;
      get('neet-attempt').hidden = !test || isResult;
      get('neet-result').hidden = !isResult;
      if (!test) { phoneTest(null); hideDocument(); return; }
      if (isResult) { phoneTest(null); renderResults(); return; }
      const container = get('neet-attempt'); container.replaceChildren();
      const ref = refs.get(test.ids[test.position]), q = ref.question;
      container.append(node('p',(test.position+1) + ' of ' + test.ids.length + ' · ' + q.subject + ' · ' + q.topic,'neet-progress'));
      const title=node('h2','Question ' + q.n + ' · ' + ref.edition.year + ' ' + ref.edition.code);
      title.tabIndex=-1; title.id='neet-question-title'; container.append(title);
      const guided=test.mode==='guided', content=questionFor(ref,test.mode);
      const answered=test.responses.length>test.position;
      phoneTest(guided ? null : {id:'practice/'+questionId(ref),edition:ref.edition,page:q.page,number:q.n,showAnswers:answered});
      if (guided) {
        title.textContent='GaltiCoach practice';
        container.append(node('p','Topic reference: ' + shortRef(ref),'neet-note'));
      }
      if (content.prompt) container.append(node('p',content.prompt,'neet-intro'));
      const jump=button((guided?'Read topic reference on PDF page ':'Read question on PDF page ') + q.page,()=>{
        showDocument(ref.edition,q.page,true);get('neet-document-title').focus();
      },'text-button');
      if (!guided) jump.classList.add('neet-question-link');
      container.append(jump);
      const locked = test.responses.length > test.position;
      const field = node('fieldset',undefined,'neet-options');
      field.append(node('legend',guided?'Choose one answer':'Choose the option printed in this booklet'));
      for (let value=1;value<=4;value++) {
        const label=node('label');
        const input=node('input');input.type='radio';input.name='neet-option';input.value=String(value);
        input.checked=locked && test.responses[test.position]===value;input.disabled=locked;
        const wording=Array.isArray(content.choices) && content.choices.length===4 ? value + '. ' + content.choices[value-1] : 'Option ' + value;
        label.append(input,node('span',wording));field.append(label);
      }
      container.append(field);
      if (locked) {
        const feedback=node('div',undefined,'neet-feedback');feedback.setAttribute('role','status');
        showFeedback(feedback,ref,test.responses[test.position]);container.append(feedback);
        const next=button(test.position+1===test.ids.length?'See results':'Next question',()=>{
          test.position++;save();renderTest();
          get(test.position===test.ids.length?'neet-score':'neet-question-title').focus();
        },'primary-button');
        next.id='neet-next';container.append(next);
      } else {
        const actions=node('div',undefined,'neet-actions');
        const answer=button('Check answer',()=>{
          const selected=field.querySelector('input:checked');
          if (selected) record(Number(selected.value));
        },'primary-button');
        answer.id='neet-answer'; answer.disabled=true;
        field.addEventListener('change',()=>{answer.disabled=false;});
        const skip=button('Skip question',()=>record(null),'text-button');skip.id='neet-skip';
        actions.append(answer,skip);container.append(actions);
        if (content.hint) {
          const hint=node('details',undefined,'neet-hint');
          hint.append(node('summary','Show a hint'),node('p',content.hint));container.append(hint);
        }
      }
      container.append(button('Choose another test',leaveTest,'text-button neet-exit'));
      if (guided) hideDocument(); else showDocument(ref.edition,q.page);
    }
    function renderResults() {
      const box=get('neet-result');box.replaceChildren();hideDocument();
      box.append(node('h2','Test review'));
      const score=test.ids.reduce((sum,id,i)=>sum+mark(questionFor(refs.get(id),test.mode).answer,test.responses[i]).score,0);
      const total=node('p',score + ' / ' + test.ids.length*4 + ' marks','neet-score');
      total.id='neet-score';total.tabIndex=-1;box.append(total);
      box.append(node('p','Correct +4 · Incorrect −1 · Skipped 0','neet-note'));
      const list=node('ol',undefined,'neet-review');
      test.ids.forEach((id,i)=>{
        const ref=refs.get(id),value=test.responses[i],grade=mark(questionFor(ref,test.mode).answer,value);
        const details=node('details');
        details.append(node('summary',(test.mode==='guided'?'Guided item ' + (i+1) + ' · ' + ref.question.topic:shortRef(ref)) + ' · ' + grade.label));
        if (test.mode==='guided') details.append(node('p','Topic reference: ' + shortRef(ref)));
        details.append(node('p',value===null?'Your response: skipped.':'Your response: option ' + value + '.'));
        const feedback=node('div');showFeedback(feedback,ref,value);details.append(feedback);
        details.append(button('Read original question',()=>{showDocument(ref.edition,ref.question.page);get('neet-document-title').focus();},'text-button'));
        const li=node('li');li.append(details);list.append(li);
      });
      box.append(list,button('Choose another test',leaveTest,'primary-button'));
    }
    const mock = window.GaltiNeetMock?.mount({
      container:get('neet-mock'), editions, showDocument, hideDocument,
      onQuestion:phoneTest, onTick:time=>{ get('neet-mobile-time').textContent=time; }
    });
    function setView(nextView) {
      if (view!==nextView) phoneTest(null);
      view=nextView;
      get('neet-library-tab').setAttribute('aria-pressed',String(view==='library'));
      get('neet-practice-tab').setAttribute('aria-pressed',String(view==='practice'));
      get('neet-mock-tab').setAttribute('aria-pressed',String(view==='mock'));
      get('neet-library').hidden=view!=='library';get('neet-practice').hidden=view!=='practice';get('neet-mock').hidden=view!=='mock';
      if (view!=='mock' || panel.hidden) mock?.deactivate();
      if (view==='mock') {
        if (!panel.hidden && mock) mock.activate();
        else if (!mock) { hideDocument(); get('neet-mock').textContent='The mock test could not load. Reload the page to try again.'; }
      }
      else if (view==='practice') renderTest();
      else if (libraryPreview) showDocument(selectedEdition(),1);
      else hideDocument();
    }
    year.addEventListener('change',changeYear);
    editionSelect.addEventListener('change',updateLibrary);
    mode.addEventListener('change',()=>changeSubject(topicSelect.value));
    subject.addEventListener('change',()=>changeSubject());
    topicSelect.addEventListener('change',updateTopic);
    get('neet-start').addEventListener('click',()=>startTest(selectTest(selectedTopic(),mode.value),selectedTopic()?.name));
    function chooseView(next) {
      setView(next);
      const hash=next==='mock'?'#neet-mock':next==='practice'?'#neet-beginner':'#neet-papers';
      if (location.hash!==hash) history.replaceState(history.state,'',hash);
    }
    get('neet-library-tab').addEventListener('click',()=>chooseView('library'));
    get('neet-practice-tab').addEventListener('click',()=>chooseView('practice'));
    get('neet-mock-tab').addEventListener('click',()=>chooseView('mock'));
    get('neet-back-to-answer').addEventListener('click',()=>{ phonePane('answers'); answerTarget()?.focus(); });
    new MutationObserver(()=>{
      if (panel.hidden) { mock?.deactivate(); window.GaltiNeetReader?.clear(); }
      else setView(view);
    }).observe(panel,{attributes:true,attributeFilter:['hidden']});
    function followHash() {
      if (location.hash==='#neet-mock') setView('mock');
      else if (location.hash==='#neet-beginner') setView('practice');
      else if (location.hash==='#neet-papers' || location.hash==='#neet') setView('library');
      else setView(view);
    }
    window.addEventListener('hashchange',()=>{
      if (['#neet','#neet-papers','#neet-beginner','#neet-mock'].includes(location.hash)) followHash();
    });
    changeYear();changeSubject();restore();followHash();
  }
  if (document.readyState==='loading') document.addEventListener('DOMContentLoaded',mount,{once:true});
  else mount();
})();
