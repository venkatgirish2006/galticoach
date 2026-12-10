(function () {
  'use strict';
  const papers = {
    AE:'Aerospace Engineering', AG:'Agricultural Engineering', AR:'Architecture and Planning',
    BM:'Biomedical Engineering', BT:'Biotechnology', CE:'Civil Engineering', CH:'Chemical Engineering',
    CS:'Computer Science and Information Technology', CY:'Chemistry', DA:'Data Science and Artificial Intelligence',
    EC:'Electronics and Communication Engineering', EE:'Electrical Engineering', ES:'Environmental Science and Engineering',
    EY:'Ecology and Evolution', GE:'Geomatics Engineering', GG:'Geology and Geophysics',
    IN:'Instrumentation Engineering', MA:'Mathematics', ME:'Mechanical Engineering', MN:'Mining Engineering',
    MT:'Metallurgical Engineering', NM:'Naval Architecture and Marine Engineering', PE:'Petroleum Engineering',
    PH:'Physics', PI:'Production and Industrial Engineering', RA:'Robotics and Automation',
    ST:'Statistics', XE:'Engineering Sciences', XH:'Humanities and Social Sciences', XL:'Life Sciences'
  };

  function grade(question, response) {
    if (response === null) return {status:'Skipped',thirds:0};
    const accepted = [question.answer,...(question.alternates || [])];
    const correct = accepted.some(key=>question.type==='NAT'
      ? Number.isFinite(response) && response>=key[0] && response<=key[1]
      : typeof response==='string' && response===key);
    return correct ? {status:'Correct',thirds:3*question.marks} :
      {status:'Incorrect',thirds:question.type==='MCQ' ? -question.marks : 0};
  }

  function displayMarks(thirds) {
    const n=Math.abs(thirds), remainder=n%3, whole=Math.floor(n/3);
    return (thirds<0?'−':'')+(whole||!remainder?String(whole):'')+['','⅓','⅔'][remainder];
  }

  const idOf = q=>q.section+'|'+q.n;
  const editionId = row=>row.year+'|'+row.code;
  function listCustom(value, questions) {
    if (!value.trim()) return {error:'Choose question numbers for your test.'};
    const wanted = [];
    for (const part of value.trim().replace(/\s*[-–]\s*/g,'-').split(/[,;\s]+/).filter(Boolean)) {
      const match = /^(\d+)(?:-(\d+))?$/.exec(part);
      if (!match) return {error:'Use question numbers or ranges, such as 2, 4, 12-15.'};
      const start=Number(match[1]), end=Number(match[2] || match[1]);
      if(start<1 || end<start || end>999) return {error:'Check the question range '+part+'.'};
      for(let n=start;n<=end;n++) if(!wanted.includes(n)) wanted.push(n);
    }
    const items=[];
    for (const n of wanted) {
      const qs=questions.filter(q=>Number(q.n)===n);
      if(qs.length!==1) return {error:qs.length ? 'Choose a single section to identify Q'+n+'.' : 'Q'+n+' has no verified key in this selection.'};
      items.push(qs[0]);
    }
    return {items};
  }

  function focusRows(questions, topics, edition, only='') {
    // One pass per round keeps the selection spread across the strongest recurring topics.
    // Stable year and question ordering makes every selection reproducible.
    const active=topics.filter(t=>!only||t.topic===only).map(t=>{
      const refs=t.refs.filter(r=>r.year===edition.year && r.code===edition.code);
      return {topic:t, questions:questions.filter(q=>refs.some(r=>
        String(r.n)===q.n && (!r.section || r.section===q.section)))};
    }).filter(t=>t.questions.length).sort((a,b)=>b.topic.years.length-a.topic.years.length || a.topic.topic.localeCompare(b.topic.topic));
    const picked=[], ids=new Set();
    const max=Math.max(0,...active.map(t=>t.questions.length));
    for(let i=0;i<max && picked.length<5;i++) {
      for(const t of active) {
        const q=t.questions[i];
        if(q && !ids.has(idOf(q))){picked.push(q);ids.add(idOf(q));}
        if(picked.length===5) break;
      }
    }
    return {active,items:picked};
  }

  const api={papers,grade,displayMarks,listCustom,focusRows};
  if(typeof module!=='undefined' && module.exports) module.exports=api;
  if(typeof window==='undefined') return;
  window.GaltiGate=api;
  const get=id=>document.getElementById(id);
  const option=(label,value)=>new Option(label,value);
  const papersData=window.GaltiGateArchive.papers;
  const keys=window.GaltiOfficialKeys || {};
  const pages=window.GaltiGatePages || {};
  const trends=window.GaltiGateRecurrence || {};
  const paper=get('gate-paper'), year=get('gate-year'), edition=get('gate-edition'), section=get('gate-section'), mode=get('gate-mode');
  const keyStore='galticoach.past-test.2027.v2';
  const classStore='galticoach.revision-class.2027.v1';
  const classBranchStore='galticoach.revision-class.2027.paper';
  const classRoute='#gate-2027-class';
  let session=null, localURL='', localEdition='', paperService='', checkingService=true, selectedTopic='';
  let classMode=false, classAttempt=null, regularAttempt=null, classroom=null, classRequest=0, classBranch='', switchingActivity=false;
  const mockModel = window.GaltiGateMockModel;
  const gatePanel = get('gate-panel');
  if (window.GaltiNotebook) {
    const notebook = document.createElement('div');
    notebook.id = 'gate-setup-notebook';
    get('gate-setup').append(notebook);
    window.GaltiNotebook.mount(notebook, 'GATE');
  }
  const smallScreen=window.matchMedia('(max-width:800px)');
  let mockMode = false, mockQuestion = null, mockRunner, choiceEdition = null, practiceSelection = null;
  const subjectNames={...papers,TF:'Textile Engineering and Fibre Science (historic paper)'};
  try {
    const remembered=sessionStorage.getItem(classBranchStore);
    if (Object.hasOwn(subjectNames,remembered)) classBranch=remembered;
  } catch { /* Keep the current branch in memory when browser storage is unavailable. */ }
  for(const code of Object.keys(subjectNames).sort()) paper.add(option(code+' · '+subjectNames[code],code));
  paper.value='CS';
  const sourceRow=()=>papersData.find(p=>editionId(p)===edition.value);
  const allQs=()=>keys[edition.value]||[];
  const filteredQs=()=>allQs().filter(q=>section.value==='*'||q.section===section.value);
  const topics=()=>trends[paper.value==='TF'?'XE':paper.value]||[];
  function filePath(row,kind,download=false) {
    const path=row.year+'/'+encodeURIComponent(row.code)+'/'+kind;
    if(paperService==='static') return new URL('papers/'+path+'.pdf',document.baseURI).href;
    if(paperService==='backend') return '/exam-file/'+path+(download?'?download=1':'');
    return kind==='paper' ? row.url : row.key;
  }
  function openPaperURL(row,page) {
    // The hosted service also offers the publisher's URL as an independent way to open a paper.
    const url=paperService==='static' ? filePath(row,'paper') : row.url;
    return url+(page?'#page='+page:'');
  }
  function pickOptions(el,items,preferred) {
    el.replaceChildren(...items.map(([value,label])=>option(label,value)));
    if(items.some(([value])=>value===preferred)) el.value=preferred;
    el.disabled=!items.length;
  }
  function sameFile(page,kind='paper',download=false,row=sourceRow()) {
    if(!row) return '';
    const base=filePath(row,kind,download);
    return base + (page && !download ? '#page='+page : '');
  }
  function pageOf(q,row=sourceRow()) {
    const map=row && pages[editionId(row)] || {};
    if (!q) return null;
    if (classMode && row && session?.classInfo?.pages) {
      const index = session.ids.findIndex((id,i)=>id===idOf(q) && sessionEdition(session,i)===editionId(row));
      const page = session.classInfo.pages[index];
      if (Number.isInteger(page) && page>0) return page;
    }
    const exact = window.GaltiGateMockPages?.[editionId(row)]?.[idOf(q)];
    return q.page || exact || map[idOf(q)] || map[q.n] || null;
  }
  function setDocument(q, chosenRow) {
    if (switchingActivity) return;
    if (classMode && !q) {
      get('gate-document').hidden=true;
      window.GaltiPaperViewer.clear();
      return;
    }
    const row=chosenRow || (q && session && !mockMode ? rowAt(session.position) : sourceRow());
    get('gate-open-key').hidden = (mockMode && !get('gate-mock-session').hidden && !mockRunner?.isFinished()) ||
      (classMode && session?.responses.length === session?.position);
    const pg=pageOf(q,row);
    get('gate-document').hidden=!row;
    if (!mockMode && !q && mode.value==='frequent' && !session) {
      window.GaltiPaperViewer.clear();
      return;
    }
    if(!row){window.GaltiPaperViewer.clear();return;}
    get('gate-open-pdf').href=openPaperURL(row,pg);
    const keyInPaper=row.year===2022 && ['CE','XH'].includes(row.code);
    get('gate-open-key').href=sameFile(null,keyInPaper?'paper':'key',false,row);
    get('gate-open-key').textContent=keyInPaper?'Open paper with section keys':'Open answer key';
    get('gate-download-pdf').href=sameFile(null,'paper',true,row);
    get('gate-download-pdf').target=paperService?'_self':'_blank';
    get('gate-download-pdf').download='GATE-'+row.year+'-'+row.code+'-paper.pdf';
    get('gate-download-pdf').textContent=paperService?'Download PDF':'Save from official PDF';
    if (gatePanel.hidden) return;
    if (mockMode && gatePanel.classList.contains('mock-setup') && !gatePanel.classList.contains('preview-open') && smallScreen.matches) {
      window.GaltiPaperViewer.clear();return;
    }
    const source = localURL && localEdition===editionId(row) ? localURL : (paperService ? filePath(row,'paper') : '');
    if (source) window.GaltiPaperViewer.show(source,pg || 1);
    else {
      window.GaltiPaperViewer.clear();
      get('paper-status').textContent=checkingService ? 'Loading paper…' : 'Open the official paper above, or choose a saved PDF below to read it here.';
    }
  }
  function clearLocal() {
    if(localURL) URL.revokeObjectURL(localURL);
    localURL='';localEdition='';get('gate-local-file').value='';
  }
  function changePaper(preferYear,preferEdition) {
    clearLocal();
    const rows=papersData.filter(r=>r.code.slice(0,2)===paper.value);
    const years=[...new Set(rows.map(r=>r.year))].sort((a,b)=>b-a).map(y=>[String(y),String(y)]);
    pickOptions(year,years,preferYear || year.value);
    changeYear(preferEdition);
  }
  function changeYear(preferred) {
    clearLocal();
    const rows=papersData.filter(r=>r.code.slice(0,2)===paper.value && String(r.year)===year.value);
    pickOptions(edition,rows.map(r=>{
      let label=r.code+' · '+r.title;
      if (mockMode) {
        const track=r.title.split(' - ').at(-1);
        label=track!==r.title ? track+' ('+r.code+')' : r.code;
      }
      return [editionId(r),label];
    }),preferred);
    changeEdition();
  }
  function changeEdition(preferSection) {
    clearLocal();
    selectedTopic='';
    const sections=[...new Set(allQs().map(q=>q.section))];
    pickOptions(section,[['*','All available sections'],...sections.map(s=>[s,s])],preferSection||'*');
    get('gate-custom').value='';
    updateSetup();
    setDocument(null);
  }
  function setView(view) {
    gatePanel.classList.toggle('browsing-topics',(classMode && view!=='session') || (!mockMode && view==='setup' && mode.value==='frequent'));
    if(!gatePanel.hidden) {
      get('page-title').textContent=classMode?'GATE 2027 revision class':mockMode?'GATE mock tests':'GATE practice';
      get('activity-intro').textContent=classMode?'Study recurring topics and practise original GATE questions from past papers.':
        'Choose a previous paper for a timed mock or practise individual questions.';
    }
    if(view!=='mock-session')get('gate-document-title').textContent='Official question paper';
    gatePanel.classList.toggle('mock-running',view==='mock-session');
    gatePanel.classList.toggle('mock-setup',mockMode && view==='setup');
    get('gate-mock-activity').setAttribute('aria-pressed',String(mockMode));
    get('gate-practice-activity').setAttribute('aria-pressed',String(!mockMode && !classMode));
    get('gate-class-activity').setAttribute('aria-pressed',String(classMode));
    get('gate-restart').textContent=classMode?'Back to revision class':'Choose another paper';
    const leaveSet = get('gate-leave-set');
    if (leaveSet) leaveSet.textContent=classMode?'Leave set and return to class':'Choose another test';
    for(const item of ['setup','session','results','mock-session','class']) get('gate-'+item).hidden=item!==view;
  }
  function save() {
    const store = classMode ? classStore : keyStore;
    try { if(session) sessionStorage.setItem(store,JSON.stringify(session));else sessionStorage.removeItem(store); } catch {}
  }
  function makeLink(text,href) {
    const a=document.createElement('a');a.textContent=text;a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a;
  }
  function focusEvidence(active,container) {
    if(!active.length) return;
    const label=document.createElement('label');label.textContent='Recurring topic';
    const chooser=document.createElement('select');chooser.id='gate-topic-select';
    chooser.add(option('All verified topics',''));
    for(const {topic:t} of active) chooser.add(option(t.topic+' · '+t.years.length+' years',t.topic));
    chooser.value=selectedTopic;
    chooser.addEventListener('change',()=>{selectedTopic=chooser.value;updateSetup();});
    label.append(chooser);container.append(label);
    for(const {topic:t} of active.filter(x=>!selectedTopic||x.topic.topic===selectedTopic).slice(0,4)){
      const details=document.createElement('details'), summary=document.createElement('summary');
      summary.textContent=t.topic+' · '+t.years.join(', ');
      details.append(summary);
      for(const y of t.years){
        const ref=t.refs.find(r=>r.year===y);
        const r=papersData.find(p=>p.year===y&&p.code===ref.code);
        if(r){ const line=document.createElement('p');line.append(makeLink(y+' '+ref.code+' · Q'+ref.n,sameFile(ref.page,'paper',false,r)));details.append(line); }
      }
      container.append(details);
    }
  }

  function customPicker(qs) {
    let details=get('gate-number-picker');
    if(!details) { details=document.createElement('details');details.id='gate-number-picker';get('gate-custom-wrap').append(details); }
    const summary=document.createElement('summary');summary.textContent='Choose numbers from this paper';
    details.replaceChildren(summary);
    const box=document.createElement('div');box.className='gate-number-grid';
    const used=new Set((listCustom(get('gate-custom').value,qs).items || []).map(q=>q.n));
    for(const n of [...new Set(qs.map(q=>q.n))]){
      const b=document.createElement('button');b.type='button';b.textContent=n;b.setAttribute('aria-label','Question '+n);
      b.setAttribute('aria-pressed',String(used.has(n)));
      b.addEventListener('click',()=>{
        const parsed=listCustom(get('gate-custom').value,qs).items || [];
        const nums=new Set(parsed.map(q=>q.n));
        if(nums.has(n)) nums.delete(n);else nums.add(n);
        get('gate-custom').value=[...nums].join(', ');
        updateSetup();
        get('gate-number-picker').open=true;
      });box.append(b);
    }
    details.append(box);
  }
  function selectedSet() {
    const qs=filteredQs(),row=sourceRow();
    if(!row || mode.value==='frequent') return [];
    if(mode.value==='custom') return listCustom(get('gate-custom').value,qs).items||[];
    if(mode.value==='beginner') return [...qs].sort((a,b)=>a.marks-b.marks||Number(b.type==='MCQ')-Number(a.type==='MCQ')||Number(a.n)-Number(b.n)).slice(0,5);
    if(mode.value==='focus') return focusRows(qs,topics(),row,selectedTopic).items;
    return qs;
  }
  function updateSetup() {
    if (classMode) return;
    const row=sourceRow(), qs=filteredQs(), info=get('gate-focus-info');
    info.replaceChildren();
    if (mockMode) { updateMockSetup(row); return; }
    get('gate-mock-format').hidden=true; get('gate-mock-choices').hidden=true;
    mode.parentElement.hidden=false;
    get('gate-setup-intro').textContent='Choose a paper and check your answers against its published key.';
    const frequent=mode.value==='frequent';
    get('gate-panel').classList.toggle('browsing-topics',frequent && !get('gate-setup').hidden);
    get('gate-setup-title').textContent=frequent?'Frequently asked GATE topics':'Practise a past paper';
    get('gate-setup-intro').hidden=frequent;
    for (const select of [year,edition,section]) select.parentElement.hidden=frequent;
    get('gate-frequent').hidden=!frequent;
    get('gate-start').hidden=frequent;
    get('gate-coverage').hidden=frequent;
    get('gate-custom-wrap').hidden=mode.value!=='custom';
    if (frequent) {
      window.GaltiFrequent.render(paper.value);
      return;
    }
    let message;
    if(!row){
      message=paper.value==='RA'?'Robotics and Automation starts in 2027. A previous GATE RA paper is not yet available.':'There is no previous exam for this paper in the indexed years.';
      if(paper.value==='RA')info.append(makeLink('Official GATE downloads','https://gate2027.iitm.ac.in/download'));
    } else if(!qs.length) {
      message='This original paper is available to read and download. Automatic marking is unavailable for this edition.';
    } else if(mode.value==='focus'){
      const result=focusRows(qs,topics(),row);
      focusEvidence(result.active,info);
      message=result.items.length?'This set uses topics found in actual questions from at least two exam years. Open a topic to check the source questions. Similar topics can have different wording and answers.':
        'No cross-year topic match has been verified for this selection. Choose Guided practice, another section, or another year.';
    } else if(mode.value==='custom'){
      customPicker(qs);
      message=get('gate-custom').value.trim()?(listCustom(get('gate-custom').value,qs).error||'Your test follows the question order you chose.'):'Pick question numbers from the official paper to write your own test.';
    } else if(mode.value==='beginner'){
      message='Start with up to five questions in a fixed order, beginning with one-mark questions and single-choice formats where available. You can use a tip before answering.';
    } else message=qs.length+' questions have verified official keys in this selection. Use the section selector for papers with optional sections.';
    if(row?.year===2021) message+=' Only individually checked entries from the scanned 2021 answer key can be graded.';
    get('gate-coverage').textContent=message;
    get('gate-start').disabled=!selectedSet().length;
    const count=selectedSet().length;
    get('gate-start').textContent=count?'Start test · '+count+(count===1?' question':' questions'):'Start test';
  }
  function sessionEdition(attempt,index) {
    return attempt.editions?.[index] || attempt.edition;
  }
  function rowAt(index) {
    const editionKey=sessionEdition(session,index);
    return papersData.find(row=>editionId(row)===editionKey);
  }
  function questionAt(attempt,index) {
    const rows=keys[sessionEdition(attempt,index)] || [];
    return rows.find(q=>idOf(q)===attempt.ids[index]);
  }
  function currentQ() { return questionAt(session,session.position); }
  function correctKey(q) {
    return [q.answer,...(q.alternates||[])].map(a=>Array.isArray(a)?(a[0]===a[1]?String(a[0]):a.join(' to ')):a.split('').join(', ')).join(' or ');
  }
  function renderQuestion(){
    setView('session');
    const q=currentQ(), saved=session.responses[session.position], locked=saved!==undefined, beginner=['beginner','frequent'].includes(session.mode);
    get('gate-progress').textContent=(session.position+1)+' of '+session.ids.length;
    get('gate-question').textContent='Question '+q.n+' · '+q.section;
    const row=rowAt(session.position);
    const topicName=session.topic || topics().find(t=>t.refs.some(r=>r.year===row.year && r.code===row.code && String(r.n)===q.n && (!r.section||r.section===q.section)))?.topic;
    const pg=pageOf(q,row);
    get('gate-topic').textContent='GATE '+row.year+' '+row.code+(pg?' · PDF page '+pg:' · Find Q'+q.n+' in the paper')+(topicName?' · '+topicName:'');
    get('gate-type').textContent=({MCQ:'Choose one',MSQ:'Choose all that apply',NAT:'Enter a number'})[q.type]+' · '+q.marks+(q.marks===1?' mark':' marks');
    get('gate-beginner-note').hidden=!beginner;
    get('gate-hint').hidden=locked||!beginner;
    const opts=get('gate-options');opts.replaceChildren();
    get('gate-numeric').hidden=q.type!=='NAT';get('gate-numeric').disabled=locked;
    get('gate-numeric').value=typeof saved==='number'?String(saved):'';
    if(q.type!=='NAT') for(const letter of 'ABCD'){
      const label=document.createElement('label');label.className='gate-option';
      const control=document.createElement('input');control.type=q.type==='MSQ'?'checkbox':'radio';control.name='gate-choice';control.value=letter;
      control.disabled=locked;control.checked=typeof saved==='string' && saved.includes(letter);
      label.append(control,document.createTextNode('Option '+letter));opts.append(label);
    }
    get('gate-check').hidden=locked;get('gate-skip').hidden=locked;get('gate-next').hidden=!locked;get('gate-feedback').hidden=!locked;
    if(locked){const v=grade(q,saved);get('gate-feedback-title').textContent=v.status+' · '+displayMarks(v.thirds)+' marks';
      get('gate-explanation').textContent='Official answer for '+q.section+' Q'+q.n+': '+correctKey(q)+'.';
      get('gate-next').textContent=session.position===session.ids.length-1?'See results':'Next question';}
    setDocument(q);
  }

  function finish(){
    setView('results');const list=get('gate-review');list.replaceChildren();
    let earned=0, possible=0, correct=0;
    for(const i of session.ids.keys()){
      const row=rowAt(i), q=questionAt(session,i), v=grade(q,session.responses[i]);
      earned+=v.thirds;possible+=q.marks;
      if(v.status==='Correct')correct++;
      const li=document.createElement('li');const details=document.createElement('details'), summary=document.createElement('summary');
      summary.textContent=(session.editions?row.year+' '+row.code+' · ':'')+q.section+' Q'+q.n+' · '+v.status+' ('+displayMarks(v.thirds)+')';
      const p=document.createElement('p');p.textContent='Your answer: '+(session.responses[i]??'Skipped')+'. Official key: '+correctKey(q)+'.';
      details.append(summary,p,makeLink('Read the original question',sameFile(pageOf(q,row),'paper',false,row)));li.append(details);list.append(li);
    }
    get('gate-score').textContent=displayMarks(earned)+' / '+possible+' marks';
    if (classMode && classroom && session.classInfo && session.classInfo.recordProgress!==false && !session.classInfo.completed &&
        session.position === session.ids.length && session.responses.length === session.ids.length) {
      const refs = session.ids.map((_,index) => {
        const question = questionAt(session,index), row = rowAt(index);
        return {year:row.year,code:row.code,n:question.n,section:question.section,page:pageOf(question,row)};
      });
      classroom.completed({paperCode:session.classInfo.paperCode,topic:session.topic,refs,
        sessionId:session.classInfo.id,correct,total:session.ids.length});
      session.classInfo.completed=true;
      save();
    }
  }
  function record(response){
    if(!session||session.responses.length!==session.position)return;
    session.responses.push(response);save();renderQuestion();get('gate-next').focus({preventScroll:true});
  }
  function mockConfig() {
    return {edition:edition.value, choices:[...get('gate-mock-choices').querySelectorAll('select')].map(el=>el.value)};
  }
  function resolveMock(config) {
    if (!config || !Array.isArray(config.choices)) return null;
    const row=papersData.find(r=>editionId(r)===config.edition);
    if (!row) return null;
    const plan=mockModel?.paper(config.edition,config.choices);
    if (!plan) return null;
    const opts=mockModel.options(config.edition).choices;
    const names=config.choices.map(id=>opts.find(opt=>opt.id===id)?.label).filter(Boolean);
    const title=['GATE '+row.year+' · '+row.code,...names].join(' · ');
    const combinedKey=row.year===2022 && ['CE','XH'].includes(row.code);
    const keyPages={'CE-1':44,'CE-2':87,'XH-C1':43,'XH-C2':89,'XH-C3':135,'XH-C4':178,'XH-C5':216,'XH-C6':259};
    const keyPage=combinedKey ? keyPages[config.choices[0]] : null;
    return {...plan,title,paperUrl:openPaperURL(row),keyUrl:sameFile(keyPage,combinedKey?'paper':'key',false,row)};
  }
  function mockChoices(row) {
    const box=get('gate-mock-choices'), id=row && editionId(row);
    if (choiceEdition!==id) {
      box.replaceChildren();choiceEdition=id;
      const opts=id && mockModel?.options(id);
      for(let i=0;i<(opts?.choose || 0);i++) {
        const label=document.createElement('label'), select=document.createElement('select');
        const name=opts.label || 'Section';
        label.textContent=opts.choose===1 ? name : 'Optional section '+(i+1);
        select.id='gate-mock-choice-'+(i+1);
        select.add(option('Choose…',''));
        for(const item of opts.choices)select.add(option(item.label,item.id));
        label.append(select);box.append(label);
      }
    }
    const controls=[...box.querySelectorAll('select')];
    box.hidden=!controls.length;
    for (const el of controls) for (const opt of el.options) {
      opt.disabled=!!opt.value && controls.some(other=>other!==el && other.value===opt.value);
    }
    return controls;
  }
  function updateMockSetup(row) {
    const controls=mockChoices(row);
    year.parentElement.hidden=false;
    edition.parentElement.hidden=edition.options.length<=1;
    for(const item of [section,mode])item.parentElement.hidden=true;
    get('gate-frequent').hidden=get('gate-custom-wrap').hidden=true;
    get('gate-start').hidden=false;get('gate-coverage').hidden=false;
    get('gate-setup-title').textContent='Set up your mock';
    get('gate-setup-intro').hidden=true;
    get('gate-mock-format').hidden=!row;
    const ready=row && controls.every(el=>el.value) && resolveMock(mockConfig());
    const start=get('gate-start');start.disabled=!ready;start.textContent='Start timed mock';
    const coverage=get('gate-coverage');
    if (!row) {
      coverage.textContent=paper.value==='RA'?'Robotics and Automation begins in 2027. Its first previous-year mock will be possible once a paper and final key are published.':'No past paper is available for this branch in the archive.';
      if (paper.value==='RA') get('gate-focus-info').append(makeLink('Official GATE downloads','https://gate2027.iitm.ac.in/download'));
    } else if (controls.some(el=>!el.value)) {
      coverage.textContent=controls.length===1?'Choose your section or session to start.':'Choose two different optional sections. The compulsory questions are included.';
    } else if (!ready) {
      coverage.textContent='This selection does not have a complete verified answer key.';
    } else {
      coverage.textContent='Your answers save on this device. The timer starts when you begin.';
    }
  }
  const mockPaneKey='galticoach.gate.mock.pane';
  function previousPane(q,row) {
    try {
      const saved=JSON.parse(sessionStorage.getItem(mockPaneKey));
      if (saved?.edition===editionId(row) && saved.question===idOf(q) && saved.pane==='answers') return 'answers';
    } catch { /* Storage is optional. */ }
    return 'paper';
  }
  function showMockPane(name,focus=false) {
    gatePanel.dataset.mockPane=name;
    if(mockQuestion) {
      try { sessionStorage.setItem(mockPaneKey,JSON.stringify({edition:editionId(mockQuestion.row),question:idOf(mockQuestion.q),pane:name})); } catch {}
    }
    get('gate-show-paper').setAttribute('aria-pressed',String(name==='paper'));
    get('gate-show-answers').setAttribute('aria-pressed',String(name==='answers'));
    if (focus && window.matchMedia('(max-width:800px)').matches) {
      const target=name==='paper'?get('gate-document'):get('gate-mock-question');
      target?.focus({preventScroll:true});
      gatePanel.scrollIntoView({block:'start'});
    }
  }
  function showMockQuestion(q,config,{focus=false}={}) {
    const row=papersData.find(r=>editionId(r)===config.edition);
    if (!row) return;
    const changed=!mockQuestion || idOf(mockQuestion.q)!==idOf(q) || mockQuestion.row!==row;
    mockQuestion={q,row};
    get('gate-document-title').textContent=q.section+' · Question '+q.n;
    const finished=mockRunner?.isFinished();
    if(finished) get('gate-mobile-time').textContent='Review';
    if(focus) showMockPane('paper',true);
    else if(changed && !finished) showMockPane(previousPane(q,row));
    if(finished && !focus) showMockPane('answers');
    setDocument(q,row);
  }
  function startMock() {
    const config=mockConfig();
    const replace=mockRunner.hasAttempt() && !mockRunner.isFinished();
    if (replace && !window.confirm('Starting this paper will replace your unfinished GATE mock and its saved answers. Start this paper?')) return;
    mockQuestion=null;
    try { sessionStorage.removeItem(mockPaneKey); } catch {}
    setView('mock-session');showMockPane('paper');
    if (!mockRunner.start(config,replace)) {setView('setup');updateSetup();return;}
    if (window.matchMedia('(max-width:800px)').matches) gatePanel.scrollIntoView({block:'start'});
    rememberGateRoute('#gate-mock');
  }
  function rememberGateRoute(hash) {
    try { history.replaceState(null,'',hash); } catch { /* The local file view stays usable. */ }
  }
  function selectRow(row) {
    if(!row)return;
    paper.value=row.code.slice(0,2);changePaper(String(row.year),editionId(row));
  }
  function enterMock(row=null) {
    if (classMode) leaveClass(false);
    if(!mockMode) practiceSelection={paper:paper.value,year:year.value,edition:edition.value,section:section.value};
    mockMode=true;
    const config=mockRunner.getConfig(), saved=config && papersData.find(r=>editionId(r)===config.edition);
    const resume=saved && (!row || editionId(row)===config.edition);
    selectRow(row || saved || sourceRow());
    setView(resume?'mock-session':'setup');
    if(resume){mockRunner.activate();}
    else {mockRunner.deactivate();mockQuestion=null;updateSetup();setDocument(null);}
  }
  function leaveMock(restoreView=true) {
    mockRunner.deactivate();mockMode=false;mockQuestion=null;
    if(practiceSelection) {
      paper.value=practiceSelection.paper;changePaper(practiceSelection.year,practiceSelection.edition);
      section.value=practiceSelection.section;
    }
    if (!restoreView) return;
    if(session && session.position<session.ids.length) renderQuestion();
    else if(session) finish();
    else {setView('setup');updateSetup();setDocument(null);}
  }
  function classSet({paperCode,topic,refs,recordProgress=true}) {
    if (!classMode || !Object.hasOwn(subjectNames,paperCode) || !Array.isArray(refs) || !refs.length || refs.length>5) return;
    if (!refs.every(ref => Number.isInteger(ref.page) && ref.page>0 && (keys[editionId(ref)] || []).some(question=>idOf(question)===idOf(ref)))) return;
    if (new Set(refs.map(ref=>editionId(ref)+'|'+idOf(ref))).size !== refs.length) return;
    classBranch=paperCode;
    session={edition:editionId(refs[0]),section:'*',mode:'frequent',topic,
      ids:refs.map(idOf),editions:refs.map(editionId),position:0,responses:[],
      classInfo:{paperCode,pages:refs.map(ref=>ref.page),id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),recordProgress,completed:false}};
    save();
    renderQuestion();
    (smallScreen.matches ? get('gate-document') : get('gate-question')).focus();
  }
  async function enterClass() {
    if (mockMode) {
      switchingActivity=true;
      try { leaveMock(false); } finally { switchingActivity=false; }
    }
    if (!classMode) {
      regularAttempt=session; session=classAttempt; classMode=true;
    }
    const request=++classRequest;
    setView('class');
    setDocument(null);
    const host=get('gate-class');
    if (!classroom) {
      host.textContent='Loading the 2027 revision class…';
      try {
        const module=await window.GaltiLoadGateClass();
        if (!classMode || request!==classRequest) return;
        host.replaceChildren();
        classroom=module.mount({container:host,paperNames:subjectNames,onPractice:classSet,
          onPaperChange(code) {
            classBranch=code;
            try {sessionStorage.setItem(classBranchStore,code);} catch { /* The current visit still keeps the selection. */ }
          }});
      } catch {
        if (!classMode || request!==classRequest) return;
        host.replaceChildren(document.createTextNode('The revision class could not load. '));
        const retry=document.createElement('button'); retry.type='button'; retry.className='text-button'; retry.textContent='Try again';
        retry.addEventListener('click',enterClass); host.append(retry); return;
      }
    }
    if (session) {
      classBranch=session.classInfo.paperCode;
      if (session.position===session.ids.length) finish(); else renderQuestion();
    } else classroom.show(classBranch || paper.value);
  }
  function leaveClass(restoreView=true) {
    classRequest++; classAttempt=session; session=regularAttempt; classMode=false;
    if (!restoreView) return;
    if (session) {
      if (session.position===session.ids.length) finish(); else renderQuestion();
    } else {setView('setup');updateSetup();setDocument(null);}
  }
  mockRunner=window.GaltiGateMock.mount({
    container:get('gate-mock-session'),resolveAttempt:resolveMock,showQuestion:showMockQuestion,
    onExit:()=>{mockQuestion=null;setView('setup');updateSetup();setDocument(null);},
    onTick:text=>{get('gate-mobile-time').textContent=text;}
  });
  get('gate-preview-toggle').addEventListener('click',()=>{
    const open=gatePanel.classList.toggle('preview-open'), toggle=get('gate-preview-toggle');
    toggle.setAttribute('aria-expanded',String(open));
    toggle.textContent=open?'Hide paper preview':'Preview question paper';
    refreshDocument();if(open)get('gate-document').focus();
  });
  smallScreen.addEventListener('change',()=>{if(mockMode && !gatePanel.hidden)refreshDocument();});
  get('gate-mock-choices').addEventListener('change',updateSetup);
  get('gate-show-paper').addEventListener('click',()=>showMockPane('paper',true));
  get('gate-show-answers').addEventListener('click',()=>showMockPane('answers',true));
  get('gate-mock-activity').addEventListener('click',()=>{if(!mockMode)enterMock();rememberGateRoute('#gate-mock');});
  get('gate-class-activity').addEventListener('click',()=>{rememberGateRoute(classRoute);if(!classMode)void enterClass();});
  get('gate-practice-activity').addEventListener('click',()=>{if(classMode)leaveClass();if(mockMode)leaveMock();rememberGateRoute('#gate');});

  get('gate-start').addEventListener('click',()=>{
    if(mockMode){ startMock(); return; }
    const selected=selectedSet();if(!selected.length)return;
    session={edition:edition.value,section:section.value,mode:mode.value,ids:selected.map(idOf),position:0,responses:[]};
    save();renderQuestion();get('gate-question').focus();
  });
  get('gate-check').form.addEventListener('submit',e=>{
    e.preventDefault();if(!session||session.responses.length!==session.position)return;
    const q=currentQ();
    if(q.type==='NAT'){const raw=get('gate-numeric').value.trim().replace(/−/g,'-');if(/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(raw)&&Number.isFinite(Number(raw)))return record(Number(raw));}
    else {const value=[...get('gate-options').querySelectorAll('input:checked')].map(n=>n.value).sort().join('');if(value)return record(value);}
    get('gate-feedback').hidden=false;get('gate-feedback-title').textContent='Enter an answer or select Skip question.';get('gate-explanation').textContent='';
  });
  get('gate-hint').addEventListener('click',()=>{
    const q=currentQ();get('gate-feedback').hidden=false;get('gate-feedback-title').textContent='Test-taking tip';
    get('gate-explanation').textContent=({MCQ:'Read all four choices. Eliminate any that contradict the information in the question. Select one letter.',MSQ:'Judge each option independently. Select every correct option. All selections must match the official key.',NAT:'Identify the units and rounding requested. Enter only the numerical value.'})[q.type];
  });
  get('gate-skip').addEventListener('click',()=>record(null));
  get('gate-next').addEventListener('click',()=>{
    if(!session||session.responses.length!==session.position+1)return;
    session.position++;save();if(session.position===session.ids.length){finish();get('gate-score').focus();}else{renderQuestion();get('gate-question').focus();}
  });
  function reset(){
    if (classMode) {
      session=null;classAttempt=null;save();void enterClass();get('gate-class-activity').focus();return;
    }
    session=null;save();setView('setup');updateSetup();setDocument(null);
  }
  get('gate-restart').addEventListener('click',()=>{reset();if(!classMode)paper.focus();});
  const leave=document.createElement('button');leave.id='gate-leave-set';leave.type='button';leave.className='text-button';leave.textContent='Choose another test';
  leave.addEventListener('click',reset);get('gate-session').append(leave);
  paper.addEventListener('change',()=>changePaper());
  year.addEventListener('change',()=>changeYear());
  edition.addEventListener('change',()=>changeEdition());
  section.addEventListener('change',()=>{selectedTopic='';updateSetup();});
  mode.addEventListener('change',()=>{updateSetup();setDocument(null);});
  get('gate-custom').addEventListener('input',updateSetup);
  get('gate-local-file').addEventListener('change',async e=>{
    const file=e.target.files[0];if(!file)return;
    if((await file.slice(0,5).text())!=='%PDF-') {e.target.setCustomValidity('Choose a PDF file.');e.target.reportValidity();e.target.setCustomValidity('');return;}
    if(localURL)URL.revokeObjectURL(localURL);
    localURL=URL.createObjectURL(file);
    localEdition=mockMode ? edition.value : session && session.position<session.ids.length ? sessionEdition(session,session.position) : edition.value;
    refreshDocument();
  });
  function refreshDocument() {
    if(mockMode) setDocument(mockQuestion?.q,mockQuestion?.row);
    else setDocument(session&&session.position<session.ids.length?currentQ():null);
  }
  new MutationObserver(()=>{
    if(gatePanel.hidden){mockRunner.deactivate();return;}
    if(mockMode && !get('gate-mock-session').hidden)mockRunner.activate();
    else refreshDocument();
  }).observe(gatePanel,{attributes:true,attributeFilter:['hidden']});
  function startTopic(refs,topicName) {
    if (!refs.length) return;
    clearLocal();
    session={
      edition:edition.value,section:section.value,mode:'frequent',topic:topicName,
      ids:refs.map(idOf),editions:refs.map(editionId),position:0,responses:[]
    };
    save();renderQuestion();
    if (window.matchMedia('(max-width:800px)').matches) get('gate-document').focus();
    else get('gate-question').focus();
  }
  api.practiceReference=(ref,topicName)=>startTopic([ref],topicName);
  api.practiceTopic=(topic,code,options)=>startTopic(window.GaltiFrequentSet.select(topic,code,keys,options),topic.topic);
  api.openMock=(y,code)=>{
    const row=papersData.find(r=>r.year===y && r.code===code);if(!row)return;
    get('gate-tab').click();rememberGateRoute('#gate-mock');enterMock(row);
    if(get('gate-mock-session').hidden)paper.focus();
  };
  api.openEdition=(y,code)=>{
    if(classMode)leaveClass();
    if(mockMode)leaveMock();
    rememberGateRoute('#gate');
    const row=papersData.find(r=>r.year===y&&r.code===code);if(!row)return;
    session=null;save();paper.value=code.slice(0,2);changePaper(String(y),editionId(row));
    if(!selectedSet().length && allQs().length)mode.value='beginner';
    get('gate-tab').click();setView('setup');updateSetup();setDocument(null);paper.focus({preventScroll:true});
  };
  api.filePath=filePath;
  api.openPaperURL=openPaperURL;
  api.hasPaperService=()=>Boolean(paperService);
  changePaper('2026','2026|CS-1');
  function readAttempt(store) {
    try {
      const prev=JSON.parse(sessionStorage.getItem(store));
      const rows=prev && keys[prev.edition];
      if (!rows || !Array.isArray(prev.ids) || !prev.ids.length) return null;
      if (prev.editions ? (prev.mode!=='frequent' || !Array.isArray(prev.editions) || prev.editions.length!==prev.ids.length || prev.ids.length>5)
                        : prev.ids.length>rows.length) return null;
      if (store===classStore && (!prev.classInfo || !Object.hasOwn(subjectNames,prev.classInfo.paperCode) ||
          typeof prev.classInfo.id!=='string' || typeof prev.topic!=='string' || !prev.editions)) return null;
      if (!prev.ids.every((id,i)=>questionAt(prev,i)) || new Set(prev.ids.map((id,i)=>sessionEdition(prev,i)+'|'+id)).size!==prev.ids.length) return null;
      if (!Number.isInteger(prev.position) || prev.position<0 || prev.position>prev.ids.length || !Array.isArray(prev.responses) ||
          prev.responses.length<prev.position || prev.responses.length>Math.min(prev.ids.length,prev.position+1)) return null;
      return prev;
    } catch {return null;}
  }
  classAttempt=readAttempt(classStore);
  try{
    const prev=readAttempt(keyStore);
    if(prev){
      const row=papersData.find(r=>editionId(r)===prev.edition);
      paper.value=row.code.slice(0,2);changePaper(String(row.year),prev.edition);
      mode.value=prev.mode;section.value=prev.section;session=prev;
      if(session.position===session.ids.length)finish();else renderQuestion();
    }
  }catch{session=null;setView('setup');}
  function openPracticeLink() {
    if(location.hash===classRoute) {if(!classMode)void enterClass();return;}
    if(location.hash==='#gate-mock') {enterMock();return;}
    if(classMode && ['#gate','#gate-beginner','#gate-frequent'].includes(location.hash)) leaveClass();
    if(mockMode && ['#gate','#gate-beginner','#gate-frequent'].includes(location.hash)) leaveMock();
    const target={'#gate-beginner':'beginner','#gate-frequent':'frequent'}[location.hash];
    if(target && !session) {
      mode.value=target;
      updateSetup();setDocument(null);
    }
  }
  openPracticeLink();
  window.addEventListener('hashchange',openPracticeLink);
  async function checkPaperService() {
    if (location.protocol.startsWith('http')) {
      const directory=new URL('.',document.baseURI);
      const localOrSites=location.hostname.endsWith('.chatgpt.site') || ['localhost','127.0.0.1','[::1]'].includes(location.hostname);
      const staticFiles={path:'paper-service.json',flag:'staticPapers',service:'static'};
      const backend={path:'api/paper-service',flag:'available',service:'backend'};
      const candidates=directory.pathname==='/' && localOrSites ? [backend,staticFiles] : [staticFiles,backend];
      for (const candidate of candidates) {
        try {
          const response=await fetch(new URL(candidate.path,directory));
          if (response.ok && (await response.json())[candidate.flag]===true) {
            paperService=candidate.service;
            break;
          }
        } catch { /* Static-only hosting or a missing marker may return an HTML page. */ }
      }
    }
    checkingService=false;
    if (mockMode) {
      if (get('gate-mock-session').hidden) updateSetup();
    } else if (!classMode && !session) updateSetup();
    else if (!classMode && session && session.position===session.ids.length) finish();
    refreshDocument();
    window.dispatchEvent(new Event('gate-paper-service-ready'));
  }
  checkPaperService();
})();
