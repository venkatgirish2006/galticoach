/* Local photo capture, reviewed transcription, and worked solutions. */
(function () {
  'use strict';

  const byId = id => document.getElementById(id);
  const question = byId('question-text');
  const photo = byId('photo-preview');
  const readButton = byId('read-photo');
  const levelNames = {c9: 'Class 9', c10: 'Class 10', i1: 'Inter 1', i2: 'Inter 2'};
  const subjectNames = {maths: 'Maths', physics: 'Physics', chemistry: 'Chemistry', biology: 'Biology'};
  const reviewNotes = {
    maths: 'Check the signs, powers and brackets before solving.',
    physics: 'Check the given values, units and quantity you need to find.',
    chemistry: 'Check the chemical names, subscripts, values and units.',
    biology: 'Check the biological terms and include all parts of the question.'
  };
  const notation = {
    c9: 'For equations use x, / for fractions and ( ) for brackets.',
    c10: 'Write powers with ^, as in x^2. Follow a sample for worded questions.',
    i1: 'Write angles in degrees and powers as x^2. Follow the sample wording.',
    i2: 'Use x^2 for powers. Follow the sample wording for integrals and their bounds.'
  };
  const tabStorageKey = 'galticoach.study-tab';
  const tabs = [byId('scan-tab'), byId('practice-tab'), byId('gate-tab'), byId('past-tab'), byId('neet-tab')];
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
    for (const candidate of tabs) {
      const selected = candidate === tab;
      candidate.setAttribute('aria-selected', String(selected));
      candidate.tabIndex = selected ? 0 : -1;
      byId(candidate.getAttribute('aria-controls')).hidden = !selected;
    }
    const practice = tab === tabs[1];
    byId('practice-language').hidden = !practice;
    const neet = tab.id === 'neet-tab';
    const past = tab === tabs[3];
    const gate = tab === tabs[2] || past;
    byId('page-title').textContent = neet ? 'NEET-UG practice' : past ? 'Past papers' : gate ? (byId('gate-mock-activity')?.getAttribute('aria-pressed')==='true'?'GATE mock tests':'GATE practice') : 'Study workspace';
    byId('study-band').textContent = neet ? 'Medical entrance practice' : gate ? 'Engineering entrance practice' : 'Class 9 to Inter 2';
    byId('activity-intro').textContent = neet ? 'Choose a past paper, or practise a topic that appeared in more than one exam year.' : past ? 'Find previous GATE papers and answer keys for your chosen subject.' : gate ? 'Choose a previous paper for a timed mock or practise individual questions.' :
      'Scan a maths or science question from your paper. Explore school topics, Inter BiPC and NEET-style practice.';
    drawSketch(neet ? 'biology' : gate ? 'gate' : practice ? 'maths' : subject);
    if (tab !== tabs[0]) {
      if (stream || byId('take-photo').disabled) scanStatus('');
      stopCamera();
    }
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => switchTab(tab));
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
      switchTab(target);
      target.focus();
    });
  });

  function clearSolution() {
    byId('solve-error').hidden = true;
    byId('worked-solution').hidden = true;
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
    const items = [...(samples?.[level] || []), ...entrance];
    const coverage = coverageBank?.[level];
    const topics = [...new Set(items.map(item => item.topic))];
    byId('level-coverage').textContent = typeof coverage === 'string' ? coverage :
      (topics.length ? levelNames[level] + ' topics include ' + topics.join(', ') + '.' :
        'The worked-question library could not load. Reload this page to try again.');
    const subjectTip = subject === 'biology' ? 'Ask about one of the topics above or select a sample question.' :
      'Include the given values and their units, as shown in the samples.';
    byId('level-notation').textContent = subject === 'maths' ? notation[level] :
      subjectTip + (entrance.length ? ' Includes original NEET-style practice.' : '');
    byId('scan-panel').dataset.subject = subject;
    byId('scan-intro').textContent = 'Use a clear photo of one printed ' + subjectNames[subject].toLowerCase() + ' question, or type it below.';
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
    switchTab(tabs[1]);
    byId('custom-form').requestSubmit();
  });

  function solveError(message) {
    const region = byId('solve-error');
    region.textContent = message;
    region.hidden = false;
    question.setAttribute('aria-invalid', 'true');
    question.focus();
  }

  byId('solve-form').addEventListener('submit', event => {
    event.preventDefault();
    clearSolution();
    const text = question.value.trim();
    if (!text) return solveError('Enter a question, read a photo, or choose a sample first.');
    const solver = subjectSolver();
    if (!solver) return solveError('The ' + subjectNames[subject].toLowerCase() + ' question library could not load. Reload the page and try again.');
    let result;
    try {
      if (subject !== 'maths' && window.GaltiEntrance) result = window.GaltiEntrance.solve(text, level, subject);
      if (!result) result = solver.solve(text, level, subject);
    } catch {
      return solveError('This question could not be read. Check the wording and try the format shown in a sample.');
    }
    if (!result.ok) return solveError(result.message || 'Choose a supported question or use the format in a sample.');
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
    resultArea.hidden = false;
    resultArea.focus({preventScroll: true});
    resultArea.scrollIntoView({block: 'nearest'});
  });

  byId('choose-photo').addEventListener('click', () => byId('upload-file').click());

  function clearPhoto() {
    fileRevision++;
    busy = false;
    file = null;
    if (previewURL) URL.revokeObjectURL(previewURL);
    previewURL = '';
    photo.removeAttribute('src');
    byId('photo-name').textContent = '';
    byId('preview-container').hidden = true;
    byId('read-controls').hidden = true;
    readButton.disabled = false;
    byId('camera-file').value = '';
    byId('upload-file').value = '';
    scanStatus('');
  }

  function selectFile(chosen) {
    if (!chosen) return;
    stopCamera();
    clearPhoto();
    if (chosen.size > 20 * 1024 * 1024) return scanStatus('Choose a photo under 20 MB or crop it to one question.', true);
    if (chosen.type && !chosen.type.startsWith('image/')) return scanStatus('Select an image file, such as a JPG or PNG.', true);
    setQuestion('');
    file = chosen;
    previewURL = URL.createObjectURL(chosen);
    photo.src = previewURL;
    byId('photo-name').textContent = chosen.name;
    byId('preview-container').hidden = false;
    byId('read-controls').hidden = false;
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

  readButton.addEventListener('click', async () => {
    if (busy || !file) return;
    if (!window.GaltiOCR?.read) return scanStatus('The scan reader could not load. Reload the page or type your question below.', true);
    const revision = fileRevision;
    const initialEditor = editorRevision;
    busy = true;
    readButton.disabled = true;
    scanStatus('Reading your photo…');
    try {
      const text = (await window.GaltiOCR.read(file, progress => {
        if (revision !== fileRevision) return;
        const percent = Math.round(Math.max(0, Math.min(1, progress)) * 100);
        scanStatus('Reading your photo… ' + percent + '%');
      })).trim();
      if (revision !== fileRevision) return;
      if (!text) {
        scanStatus('No readable text found. Try a clearer crop or type the question below.', true);
      } else if (initialEditor !== editorRevision) {
        scanStatus('Your edited question was kept. Select Read text from photo again to replace it.');
      } else {
        setQuestion(text);
        scanStatus('Text ready. Review the question below before submitting it.');
        question.focus();
      }
    } catch (err) {
      if (revision === fileRevision) scanStatus(err?.message || 'The photo could not be read. Try a clearer crop or type the question.', true);
    } finally {
      if (revision === fileRevision) {
        busy = false;
        readButton.disabled = false;
      }
    }
  });

  window.addEventListener('pagehide', stopCamera);
  byId('worked-solution').tabIndex = -1;
  showSamples();
  let initialTab = tabs[0];
  try {
    const savedTab = sessionStorage.getItem(tabStorageKey);
    initialTab = tabs.find(tab => tab.id === savedTab) || tabs[0];
  } catch { /* The first visit opens the scan workspace. */ }
  const routes = {'#neet': 'neet-tab', '#neet-papers': 'neet-tab', '#neet-beginner': 'neet-tab', '#neet-mock': 'neet-tab', '#gate': 'gate-tab', '#gate-mock': 'gate-tab', '#gate-beginner': 'gate-tab', '#gate-frequent': 'gate-tab', '#past-papers': 'past-tab', '#scan': 'scan-tab', '#algebra': 'practice-tab'};
  switchTab(byId(routes[location.hash]) || initialTab);
  window.addEventListener('hashchange', () => {
    const destination = byId(routes[location.hash]);
    if (destination) switchTab(destination);
  });
})();
