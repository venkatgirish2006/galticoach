/* Local photo capture, reviewed transcription, and worked solutions. */
(function () {
  'use strict';

  const byId = id => document.getElementById(id);
  const question = byId('question-text');
  const photo = byId('photo-preview');
  const readButton = byId('read-photo');
  const solvePhotoButton = byId('read-and-solve');
  const modelURL = new URL('word-operation-model.js', document.currentScript.src).href;
  let modelLoading, previewLoading=false, proposalRevision=0;
  const review = window.GaltiPhotoReview?.mount(byId('photo-review'), {onChange() {
    fileRevision++;
    byId('reading-options').hidden=true;
    clearSolution();
    scanStatus('Photo selection changed. Read it again to update your question.');
  }});
  const levelNames = {c9: 'Class 9', c10: 'Class 10', i1: 'Inter 1', i2: 'Inter 2'};
  const subjectNames = {maths: 'Maths', physics: 'Physics', chemistry: 'Chemistry', biology: 'Biology'};
  const reviewNotes = {
    maths: 'Type an equation or an English word problem. After scanning, check the numbers and signs.',
    physics: 'Check the given values, units and quantity you need to find.',
    chemistry: 'Check the chemical names, subscripts, values and units.',
    biology: 'Check the biological terms and include all parts of the question.'
  };
  const notation = {
    c9: 'For equations use x, / for fractions and ( ) for brackets.',
    c10: 'Write powers with ^, as in x^2.',
    i1: 'Write angles in degrees and powers as x^2.',
    i2: 'Use x^2 for powers. Follow the sample wording for integrals and their bounds.'
  };
  const tabStorageKey = 'galticoach.study-tab';
  const tabs = [...document.querySelectorAll('.mode-tabs [role=tab]')];
  let level = 'c9';
  let subject = 'maths';
  let sampleLoaded = false;
  let file = null;
  let previewURL = '';
  let fileRevision = 0;
  let cameraRevision = 0;
  let stream = null;
  let busy = false;
  let editorRevision = 0;

  function scanStatus(message, isError = false) {
    const region = byId('scan-status');
    region.textContent = message;
    region.dataset.kind = isError ? 'error' : 'info';
    region.hidden = !message;
  }

  function stopCamera() {
    cameraRevision++;
    if (stream) stream.getTracks().forEach(track => track.stop());
    stream = null;
    byId('camera-view').srcObject = null;
    byId('capture-frame').disabled = true;
    byId('live-camera').hidden = true;
    byId('file-actions').hidden = false;
    byId('take-photo').disabled = false;
  }

  function drawSketch(illustration) {
    const sketch = byId('notebook-formula');
    sketch.toggleAttribute('hidden', illustration === 'biology');
    byId('notebook-leaf').toggleAttribute('hidden', illustration !== 'biology');
    const formulas = {gate: ['O(n)', 'O(log n)'], maths: ['a(b + c)', '= ab + ac'], physics: ['F = ma', 'F in N'], chemistry: ['H₂O', 'water']};
    if (formulas[illustration]) {
      sketch.querySelectorAll('text').forEach((line, index) => { line.textContent = formulas[illustration][index]; });
    }
  }

  function switchTab(tab) {
    try { sessionStorage.setItem(tabStorageKey, tab.id); } catch { /* Optional when storage is disabled. */ }
    const daily = tab.id === 'gate-tab' && location.hash === '#gate-daily';
    byId('gate-tab').setAttribute('aria-controls',daily ? 'gd-panel' : 'gate-panel');
    byId('gd-panel').hidden = !daily;
    if (daily) byId('gate-panel').hidden = true;
    for (const candidate of tabs) {
      const selected = candidate === tab;
      candidate.setAttribute('aria-selected', String(selected));
      candidate.tabIndex = selected ? 0 : -1;
      byId(candidate.getAttribute('aria-controls')).hidden = !selected;
    }
    const home = tab.id === 'home-tab';
    document.querySelector('main > .hero').hidden = home || daily;
    const practice = tab.id === 'practice-tab';
    byId('practice-language').hidden = !practice;
    const neet = tab.id === 'neet-tab';
    const past = tab.id === 'past-tab';
    const gate = tab.id === 'gate-tab' || past;
    const inClass = gate && !past && (location.hash === '#gate-2027-class' || byId('gate-class-activity')?.getAttribute('aria-pressed') === 'true');
    byId('page-title').textContent = inClass ? 'GATE 2027 revision class' : neet ? 'NEET-UG practice' : past ? 'Past papers' : gate ? (byId('gate-mock-activity')?.getAttribute('aria-pressed')==='true'?'GATE mock tests':'GATE practice') : practice ? 'Algebra tutor' : 'Scan & solve';
    byId('study-band').textContent = neet ? 'Medical entrance practice' : gate ? 'Engineering entrance practice' : 'Class 9 to Inter 2';
    byId('activity-intro').textContent = inClass ? 'Study recurring topics and practise original GATE questions from past papers.' : neet ? 'Choose a past paper, or practise a topic that appeared in more than one exam year.' : past ? 'Find previous GATE papers and answer keys for your chosen subject.' : gate ? 'Choose a previous paper for a timed mock or practise individual questions.' :
      practice ? 'Work through an equation one step at a time. Choose English or Hinglish hints.' : 'Choose a subject and level, then upload a photo or type a question.';
    drawSketch(neet ? 'biology' : gate ? 'gate' : practice ? 'maths' : subject);
    document.title = 'GaltiCoach · ' + (home ? 'Study dashboard' : byId('page-title').textContent);
    window.dispatchEvent(new CustomEvent('galti-section', {detail:tab.id}));
    if (tab.id !== 'scan-tab') {
      if (stream || byId('take-photo').disabled) scanStatus('');
      stopCamera();
    }
  }

  function chooseTab(tab) {
    const pressed = id => byId(id)?.getAttribute('aria-pressed') === 'true';
    const destinations = {
      'home-tab': '#home', 'scan-tab': '#scan', 'practice-tab': '#algebra', 'past-tab': '#past-papers',
      'gate-tab': pressed('gate-class-activity') ? '#gate-2027-class' : pressed('gate-mock-activity') ? '#gate-mock' : '#gate',
      'neet-tab': pressed('neet-mock-tab') ? '#neet-mock' : pressed('neet-practice-tab') ? '#neet-beginner' : '#neet'
    };
    const destination = destinations[tab.id];
    if (destination !== location.hash) {
      try { history.pushState(null,'',destination); } catch { /* Tabs still work in a local file. */ }
    }
    switchTab(tab);
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => chooseTab(tab));
    tab.addEventListener('keydown', event => {
      let target;
      switch (event.key) {
        case 'ArrowRight': target = tabs[(index + 1) % tabs.length]; break;
        case 'ArrowLeft': target = tabs[(index + tabs.length - 1) % tabs.length]; break;
        case 'Home': target = tabs[0]; break;
        case 'End': target = tabs[tabs.length - 1]; break;
        default: return;
      }
      event.preventDefault();
      chooseTab(target);
      target.focus();
    });
  });

  function clearSolution() {
    byId('solve-error').hidden = true;
    byId('worked-solution').hidden = true;
    byId('equation-proposal').hidden = true;
    byId('power-options').hidden = true;
    byId('proposal-error').hidden = true;
    byId('math-translation').hidden = true;
    proposalRevision++;
    question.removeAttribute('aria-invalid');
  }

  function practiceEquation() {
    return question.value.trim().replace(/^solve\s*[:;,]?\s+/i, '').replace(/\s+for\s+x[?.]?$/i, '').trim();
  }

  function updatePracticeAction() {
    const math = window.GaltiMath;
    const equation = practiceEquation();
    byId('practise-question').hidden = !(subject === 'maths' && equation && equation.length <= 180 && math &&
      math.validateStart(equation).ok && math.checkStep(equation, equation).status !== 'solved');
  }
  function updateEditor() {
    editorRevision++;
    byId('reading-options').hidden=true;
    clearSolution();
    updatePracticeAction();
    for (const sample of byId('sample-list').querySelectorAll('button')) {
      sample.setAttribute('aria-pressed', String(sampleLoaded && sample.dataset.question === question.value));
    }
  }
  question.addEventListener('input', () => {
    sampleLoaded = false;
    updateEditor();
  });

  function setQuestion(text, fromSample = false) {
    question.value = text;
    sampleLoaded = fromSample;
    updateEditor();
  }

  function subjectSolver() {
    if (subject === 'maths') return window.GaltiSolver;
    if (subject === 'biology') return window.GaltiBiology;
    return window.GaltiScienceNumericals;
  }

  function showSamples() {
    const solver = subjectSolver();
    const numericalScience = subject === 'physics' || subject === 'chemistry';
    const samples = numericalScience ? solver?.samples?.[subject] : solver?.samples;
    const coverageBank = numericalScience ? solver?.coverage?.[subject] : solver?.coverage;
    const entrance = subject === 'maths' ? [] : window.GaltiEntrance?.samples?.[subject]?.[level] || [];
    const wordSamples={
      c9:{topic:'English to maths',question:'Twice a number plus five is nineteen. Find the number.'},
      c10:{topic:'Shopping in rupees',question:'Riya buys 3 notebooks at ₹40 each and 2 pens at ₹10 each. How much does she pay?'},
      i1:{topic:'Average speed',question:'A car travels 90 km in 2 hours. What is its average speed?'},
      i2:{topic:'Binomial expansion',question:'Expand (2x + 3y)².'}
    };
    const items = [...(samples?.[level] || []), ...entrance];
    if (subject === 'maths') {
      items.splice(1, 0, wordSamples[level]);
      if (level === 'c9' || level === 'c10') items.splice(2, 0, {topic: 'Binomial expansion', question: 'Expand (2x + 3y)².'});
    }
    const coverage = coverageBank?.[level];
    const topics = [...new Set(items.map(item => item.topic))];
    byId('level-coverage').textContent = typeof coverage === 'string' ? coverage :
      (topics.length ? levelNames[level] + ' topics include ' + topics.join(', ') + '.' :
        'The worked-question library could not load. Reload this page to try again.');
    const subjectTip = subject === 'biology' ? 'Ask about one of the topics above or select a sample question.' :
      'Include the given values and their units, as shown in the samples.';
    byId('level-notation').textContent = subject === 'maths' ? 'English questions can cover numbers, ages, shopping, ratios and motion. ' + notation[level] :
      subjectTip + (entrance.length ? ' Includes original NEET-style practice.' : '');
    byId('scan-panel').dataset.subject = subject;
    byId('scan-intro').textContent = subject==='maths' ? 'Photograph an equation or word problem, or type your question below.' : 'Use a clear photo of one printed ' + subjectNames[subject].toLowerCase() + ' question, or type it below.';
    byId('question-help').textContent = reviewNotes[subject];
    byId('solution-title').textContent = subject === 'biology' ? 'Answer explained' : 'Worked solution';
    byId('solve-submit').textContent = subject === 'biology' ? 'Answer question' : 'Solve question';
    drawSketch(subject);
    const list = byId('sample-list');
    list.replaceChildren();
    for (const item of items) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'sample-question';
      button.dataset.question = item.question;
      const name = document.createElement('span');
      name.className = 'sample-topic';
      name.textContent = item.topic;
      const expression = document.createElement('span');
      expression.className = 'sample-expression';
      expression.textContent = item.question.split('\n')[0];
      button.append(name, expression);
      button.setAttribute('aria-pressed', String(sampleLoaded && item.question === question.value));
      list.append(button);
    }
    question.placeholder = items.length ? 'e.g. ' + items[0].question : 'Enter one ' + subjectNames[subject].toLowerCase() + ' question';
  }

  byId('sample-list').addEventListener('click', event => {
    const button = event.target.closest('button[data-question]');
    if (!button) return;
    stopCamera();
    clearPhoto();
    setQuestion(button.dataset.question, true);
    question.focus();
  });

  function refreshSelection() {
    if (sampleLoaded) setQuestion('');
    clearSolution();
    updatePracticeAction();
    showSamples();
  }
  byId('level-selector').addEventListener('change', event => {
    if (!Object.hasOwn(levelNames, event.target.value)) return;
    level = event.target.value;
    refreshSelection();
  });
  byId('subject-selector').addEventListener('change', event => {
    if (!Object.hasOwn(subjectNames, event.target.value)) return;
    subject = event.target.value;
    refreshSelection();
  });

  byId('practise-question').addEventListener('click', () => {
    const custom = byId('custom-input');
    custom.value = practiceEquation();
    custom.dispatchEvent(new Event('input', {bubbles: true}));
    chooseTab(byId('practice-tab'));
    byId('custom-form').requestSubmit();
  });

  function solveError(message) {
    const region = byId('solve-error');
    region.textContent = message;
    region.hidden = false;
    question.setAttribute('aria-invalid', 'true');
    question.focus();
  }

  function loadOperationModel() {
    if(window.GaltiWordOperationModel)return Promise.resolve(window.GaltiWordOperationModel);
    if(!modelLoading)modelLoading=new Promise((resolve,reject)=>{
      const tag=document.createElement('script');tag.src=modelURL;
      tag.onload=()=>resolve(window.GaltiWordOperationModel);
      tag.onerror=()=>{tag.remove();modelLoading=null;reject(new Error('Model unavailable'));};
      document.head.append(tag);
    });
    return modelLoading;
  }
  async function solveCurrent() {
    clearSolution();
    const text=question.value.trim(), attempt=proposalRevision;
    if (!text) return solveError('Enter a question, read a photo, or choose a sample first.');
    const solver=subjectSolver();
    if (!solver) return solveError('Reload the page to load the question solver.');
    let result;
    try {
      if (subject !== 'maths' && window.GaltiEntrance) result = window.GaltiEntrance.solve(text, level, subject);
      if (!result) result = solver.solve(text, level, subject);
    } catch {
      return solveError('Check the wording, numbers and symbols, then try again.');
    }
    if (!result.ok) {
      if (subject === 'maths' && result.powerChoices?.length) {
        solveError(result.message);
        const choices = byId('power-options');
        choices.replaceChildren(...result.powerChoices.map(expression => {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'secondary-button';
          button.textContent = expression.endsWith('2') ? 'Use square (²)' : 'Use cube (³)';
          button.addEventListener('click', () => { setQuestion(expression); void solveCurrent(); });
          return button;
        }));
        choices.hidden = false;
        return;
      }
      if (subject==='maths' && !result.wordProblem && window.GaltiOperationReader?.describe(text)) {
        let proposal;
        try { proposal=window.GaltiOperationReader.suggest(text,await loadOperationModel()); } catch { /* Other maths tools remain available offline. */ }
        if(attempt!==proposalRevision)return;
        if(proposal) {
          byId('proposed-equation').value=proposal.equation;
          byId('equation-proposal').hidden=false;
          byId('proposed-equation').focus();
          return;
        }
      }
      if (subject === 'maths' && !result.wordProblem && result.message?.startsWith('For this level') && /\b(?:how|what|find|calculate)\b/i.test(text)) {
        return solveError('I could not translate this question. Include who or what the numbers refer to, and ask for one quantity. You can also enter the equation directly.');
      }
      return solveError(result.message || 'Check what the question asks for and include the given values.');
    }
    showSolution(result);
  }
  byId('solve-form').addEventListener('submit', event => {event.preventDefault();void solveCurrent();});
  byId('equation-proposal').addEventListener('submit',event=>{
    event.preventDefault();
    const eq=byId('proposed-equation').value.trim();
    const result=window.GaltiSolver.solve(eq,'c10');
    if (!eq.includes('=') || !/x/i.test(eq) || !result?.ok) {
      const error=byId('proposal-error');error.hidden=false;
      error.textContent='Use an equation in x, such as x = 36 ÷ 4.';byId('proposed-equation').focus();return;
    }
    byId('equation-proposal').hidden=true;
    showSolution({...result,equation:eq,interpretation:'You selected this equation for the word problem.'});
  });
  function showSolution(result) {
    if(result.equation){
      byId('math-translation').hidden=false;
      byId('math-meaning').textContent=result.interpretation || '';
      byId('math-equation').textContent=result.equation;
    }
    byId('solution-topic').textContent = result.topic || '';
    byId('solution-steps').replaceChildren(...result.steps.map(step => {
      const li = document.createElement('li');
      li.textContent = step;
      return li;
    }));
    byId('solution-answer').textContent = result.answer;
    const source = byId('solution-source');
    source.hidden = true;
    if (result.source?.title && result.source?.url) {
      try {
        const url = new URL(result.source.url);
        if (url.protocol === 'https:') {
          const link = source.querySelector('a');
          link.href = url.href;
          link.textContent = result.source.title;
          source.hidden = false;
        }
      } catch { /* Source links are optional. */ }
    }
    const resultArea = byId('worked-solution');
    window.GaltiSaved?.offer({subject, level, question: question.value.trim(), result});
    resultArea.hidden = false;
    resultArea.focus({preventScroll: true});
    resultArea.scrollIntoView({block: 'nearest'});
  }

  byId('choose-photo').addEventListener('click', () => byId('upload-file').click());

  function clearPhoto() {
    fileRevision++;
    file = null;previewLoading=false;
    review?.clear();
    byId('reading-options').hidden=true;
    if (previewURL) URL.revokeObjectURL(previewURL);
    previewURL = '';
    photo.removeAttribute('src');
    byId('handwriting-options').open = false;
    byId('photo-name').textContent = '';
    byId('preview-container').hidden = true;
    byId('read-controls').hidden = true;
    syncReadButtons();
    byId('camera-file').value = '';
    byId('upload-file').value = '';
    scanStatus('');
  }

  function syncReadButtons() {
    const disabled = !file || previewLoading || busy;
    readButton.disabled = solvePhotoButton.disabled = byId('read-handwriting').disabled = disabled;
    review?.setBusy(busy || previewLoading);
  }
  async function selectFile(chosen) {
    if (!chosen) return;
    stopCamera();
    clearPhoto();
    if (chosen.size > 20 * 1024 * 1024) return scanStatus('Choose a photo under 20 MB or crop it to one question.', true);
    if (chosen.type && !chosen.type.startsWith('image/')) return scanStatus('Select an image file, such as a JPG or PNG.', true);
    setQuestion('');
    file = chosen;
    const revision=fileRevision;
    previewLoading=true;syncReadButtons();
    if (!review) {
      previewURL = URL.createObjectURL(chosen);
      photo.hidden=false;photo.src=previewURL;
    }
    byId('photo-name').textContent = chosen.name;
    byId('preview-container').hidden = false;
    byId('read-controls').hidden = false;
    try { if(review)await review.preview(chosen); }
    catch(err){if(revision===fileRevision){clearPhoto();scanStatus(err.message || 'Choose a JPG, PNG or WebP photo.',true);}return;}
    finally { if(revision===fileRevision){previewLoading=false;syncReadButtons();} }
  }

  for (const id of ['upload-file', 'camera-file']) {
    byId(id).addEventListener('change', event => selectFile(event.target.files[0]));
  }
  byId('remove-photo').addEventListener('click', clearPhoto);

  byId('take-photo').addEventListener('click', async () => {
    scanStatus('');
    if (navigator.maxTouchPoints > 0 || !navigator.mediaDevices?.getUserMedia) {
      byId('camera-file').click();
      return;
    }
    stopCamera();
    const revision = cameraRevision;
    byId('take-photo').disabled = true;
    scanStatus('Opening the camera…');
    try {
      const newStream = await navigator.mediaDevices.getUserMedia({video: {facingMode: {ideal: 'environment'}}, audio: false});
      if (cameraRevision !== revision) {
        newStream.getTracks().forEach(track => track.stop());
        return;
      }
      stream = newStream;
      byId('camera-view').srcObject = stream;
      byId('live-camera').hidden = false;
      byId('file-actions').hidden = true;
      scanStatus('');
    } catch {
      if (cameraRevision !== revision) return;
      stopCamera();
      scanStatus('The camera could not open. Allow camera access or use Upload image to choose a photo.', true);
    }
  });
  byId('camera-view').addEventListener('loadeddata', () => { byId('capture-frame').disabled = !stream; });
  byId('cancel-camera').addEventListener('click', () => { stopCamera(); scanStatus(''); byId('take-photo').focus(); });
  byId('capture-frame').addEventListener('click', () => {
    const view = byId('camera-view');
    if (!stream || !view.videoWidth) return;
    const revision = cameraRevision;
    const canvas = document.createElement('canvas');
    canvas.width = view.videoWidth;
    canvas.height = view.videoHeight;
    canvas.getContext('2d').drawImage(view, 0, 0);
    byId('capture-frame').disabled = true;
    canvas.toBlob(blob => {
      if (cameraRevision !== revision) return;
      if (!blob) {
        byId('capture-frame').disabled = false;
        return scanStatus('The photo could not be captured. Try again or upload an image.', true);
      }
      selectFile(new File([blob], 'Camera photo.jpg', {type: 'image/jpeg'}));
    }, 'image/jpeg', .95);
  });

  function offerReadings(result, text) {
    const region=byId('reading-options');region.replaceChildren();
    const options=new Set((result.alternatives || []).filter(t=>typeof t==='string' && t.trim() && t!==text));
    if(subject==='maths' && text.includes('=') && !window.GaltiSolver?.solve(text,level).ok) {
      // Offer a visible correction only when a letter borders a digit in an otherwise valid equation.
      const repaired=text.replace(/(?<=\d)[oO]\b|\b[oO](?=\d)/g,'0').replace(/(?<=\d)[Il]\b|\b[Il](?=\d)/g,'1');
      if(repaired!==text && window.GaltiSolver?.solve(repaired,level).ok)options.add(repaired);
    }
    if(!result.needsReview && !options.size){region.hidden=true;return false;}
    const reason=document.createElement('p');
    reason.textContent=result.uncertainWords?.length?'Compare these words or symbols with your photo — '+result.uncertainWords.join(', ')+'.':
      'Check the transcription against your photo before solving.';
    region.append(reason);
    for(const reading of [...options].slice(0,3)){
      const b=document.createElement('button');b.type='button';b.className='reading-choice';
      b.textContent='Use this reading · '+reading;b.addEventListener('click',()=>{
        setQuestion(reading);scanStatus('Alternative reading selected. You can edit it before solving.');question.focus();
      });region.append(b);
    }
    region.hidden=false;return true;
  }
  async function readPhoto(andSolve, handwriting = false) {
    if(busy || previewLoading || !file)return;
    const ocr = handwriting ? window.GaltiHandwriting : window.GaltiOCR;
    if(!ocr?.read)return scanStatus('The scan reader could not load. Reload or type the question below.',true);
    const revision=fileRevision, editor=editorRevision, subjectAtStart=subject, levelAtStart=level;
    busy=true;syncReadButtons();scanStatus('Reading your photo…');
    try {
      const image=review ? await review.fileForOCR() : file;
      if(revision!==fileRevision)return;
      const progress = value => {
        if (revision !== fileRevision) return;
        scanStatus(typeof value === 'string' ? value : 'Reading your photo… ' + Math.round(Math.max(0, Math.min(1, value)) * 100) + '%');
      };
      const result = handwriting ? await ocr.read(image, progress) :
        ocr.readDetailed ? await ocr.readDetailed(image, progress) : {text: await ocr.read(image, progress)};
      if(revision!==fileRevision)return;
      const text=result.text.trim();
      if(!text){scanStatus('No readable text found. Crop closer, rotate the photo, or type the question below.',true);return;}
      if(editor!==editorRevision){
        scanStatus('Your edited question was kept. Read the photo again to replace it.');return;
      }
      if (text.length > question.maxLength) {
        scanStatus('This photo contains more than one question can fit. Crop to a single question and read it again.', true);
        return;
      }
      setQuestion(text);
      const check=offerReadings(result,text);
      if(check){scanStatus('Review the reading, then select Solve question.');question.focus();return;}
      scanStatus('Text ready. You can edit the reading below.');
      if(andSolve && subject===subjectAtStart && level===levelAtStart) await solveCurrent();
      else question.focus();
    } catch(err){ if(revision===fileRevision)scanStatus(err.message || 'Try a clearer crop or type the question.',true); }
    finally{busy=false;syncReadButtons();}
  }
  byId('read-handwriting').addEventListener('click', () => void readPhoto(false, true));
  readButton.addEventListener('click',()=>void readPhoto(false));
  solvePhotoButton.addEventListener('click',()=>void readPhoto(true));

  window.addEventListener('pagehide', stopCamera);
  byId('worked-solution').tabIndex = -1;
  showSamples();
  let initialTab = tabs[0];
  try {
    const savedTab = sessionStorage.getItem(tabStorageKey);
    initialTab = tabs.find(tab => tab.id === savedTab) || tabs[0];
  } catch { /* The first visit opens the dashboard. */ }
  const routes = {'#home':'home-tab','#gate-daily':'gate-tab','#daily':'home-tab','#neet': 'neet-tab', '#neet-papers': 'neet-tab', '#neet-beginner': 'neet-tab', '#neet-mock': 'neet-tab', '#gate': 'gate-tab', '#gate-2027-class': 'gate-tab', '#gate-mock': 'gate-tab', '#gate-beginner': 'gate-tab', '#gate-frequent': 'gate-tab', '#past-papers': 'past-tab', '#scan': 'scan-tab', '#algebra': 'practice-tab'};
  switchTab(byId(routes[location.hash]) || initialTab);
  window.addEventListener('hashchange', () => {
    const destination = byId(routes[location.hash || '#home']);
    if (destination) switchTab(destination);
  });
})();
