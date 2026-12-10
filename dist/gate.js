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
  let session=null, localURL='', localEdition='', paperService='', checkingService=true, selectedTopic='';
  const subjectNames={...papers,TF:'Textile Engineering and Fibre Science (historic paper)'};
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
    return q ? map[idOf(q)]||map[q.n]||null : null;
  }
  function setDocument(q) {
    const row=q && session ? rowAt(session.position) : sourceRow();
    const pg=pageOf(q,row);
    get('gate-document').hidden=!row;
    if (!q && mode.value==='frequent' && !session) {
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
    if(get('gate-panel').hidden) return;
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
    pickOptions(edition,rows.map(r=>[editionId(r),r.code+' · '+r.title]),preferred);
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
    get('gate-panel').classList.toggle('browsing-topics',view==='setup' && mode.value==='frequent');
    for(const item of ['setup','session','results']) get('gate-'+item).hidden=item!==view;
  }
  function save() {
    try { if(session) sessionStorage.setItem(keyStore,JSON.stringify(session));else sessionStorage.removeItem(keyStore); } catch {}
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
    const row=sourceRow(), qs=filteredQs(), info=get('gate-focus-info');
    info.replaceChildren();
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
      if(paper.value==='RA')info.append(makeLink('Open the official RA sample paper','https://gate2027.iitm.ac.in/static/doc/sample-question-paper/RoboticsAutomation-SampleQP.pdf'));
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
    let earned=0, possible=0;
    for(const i of session.ids.keys()){
      const row=rowAt(i), q=questionAt(session,i), v=grade(q,session.responses[i]);
      earned+=v.thirds;possible+=q.marks;
      const li=document.createElement('li');const details=document.createElement('details'), summary=document.createElement('summary');
      summary.textContent=(session.editions?row.year+' '+row.code+' · ':'')+q.section+' Q'+q.n+' · '+v.status+' ('+displayMarks(v.thirds)+')';
      const p=document.createElement('p');p.textContent='Your answer: '+(session.responses[i]??'Skipped')+'. Official key: '+correctKey(q)+'.';
      details.append(summary,p,makeLink('Read the original question',sameFile(pageOf(q,row),'paper',false,row)));li.append(details);list.append(li);
    }
    get('gate-score').textContent=displayMarks(earned)+' / '+possible+' marks';
  }
  function record(response){
    if(!session||session.responses.length!==session.position)return;
    session.responses.push(response);save();renderQuestion();get('gate-next').focus({preventScroll:true});
  }
  get('gate-start').addEventListener('click',()=>{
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
    session=null;save();setView('setup');updateSetup();setDocument(null);
  }
  get('gate-restart').addEventListener('click',()=>{reset();paper.focus();});
  const leave=document.createElement('button');leave.type='button';leave.className='text-button';leave.textContent='Choose another test';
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
    localEdition=session && session.position<session.ids.length ? sessionEdition(session,session.position) : edition.value;
    setDocument(session&&session.position<session.ids.length?currentQ():null);
  });
  new MutationObserver(()=>{if(!get('gate-panel').hidden)setDocument(session&&session.position<session.ids.length?currentQ():null);}).observe(get('gate-panel'),{attributes:true,attributeFilter:['hidden']});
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
  api.openEdition=(y,code)=>{
    const row=papersData.find(r=>r.year===y&&r.code===code);if(!row)return;
    session=null;save();paper.value=code.slice(0,2);changePaper(String(y),editionId(row));
    if(!selectedSet().length && allQs().length)mode.value='beginner';
    get('gate-tab').click();setView('setup');updateSetup();setDocument(null);paper.focus({preventScroll:true});
  };
  api.filePath=filePath;
  api.openPaperURL=openPaperURL;
  api.hasPaperService=()=>Boolean(paperService);
  changePaper('2026','2026|CS-1');
  try{
    const prev=JSON.parse(sessionStorage.getItem(keyStore));
    const rows=prev&&keys[prev.edition];
    if(rows && Array.isArray(prev.ids) && prev.ids.length>0 &&
      (prev.editions ? prev.mode==='frequent' && Array.isArray(prev.editions) && prev.editions.length===prev.ids.length && prev.ids.length<=5 : prev.ids.length<=rows.length) &&
      prev.ids.every((id,i)=>questionAt(prev,i)) &&
      new Set(prev.ids.map((id,i)=>sessionEdition(prev,i)+'|'+id)).size===prev.ids.length &&
      Number.isInteger(prev.position) && prev.position>=0 && prev.position<=prev.ids.length && Array.isArray(prev.responses) &&
      prev.responses.length>=prev.position && prev.responses.length<=Math.min(prev.ids.length,prev.position+1)){
      const row=papersData.find(r=>editionId(r)===prev.edition);
      paper.value=row.code.slice(0,2);changePaper(String(row.year),prev.edition);
      mode.value=prev.mode;section.value=prev.section;session=prev;
      if(session.position===session.ids.length)finish();else renderQuestion();
    }
  }catch{session=null;setView('setup');}
  function openPracticeLink() {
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
    if (!session) updateSetup();
    else if (session.position===session.ids.length) finish();
    setDocument(session&&session.position<session.ids.length?currentQ():null);
    window.dispatchEvent(new Event('gate-paper-service-ready'));
  }
  checkPaperService();
})();
