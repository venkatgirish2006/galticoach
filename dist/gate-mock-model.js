(function () {
  'use strict';

  const commonJS = typeof module !== 'undefined' && !!module.exports;
  function data(browserName, filename) {
    return commonJS ? require(filename) : window[browserName];
  }

  const names = {
    'AR-B1':'Architecture', 'AR-B2':'Planning',
    'GE-B-SI':'Surveying and Mapping', 'GE-B-SII':'Image Processing and Analysis',
    'GG-1':'Geology', 'GG-2':'Geophysics',
    'XE-B':'Fluid Mechanics', 'XE-C':'Materials Science', 'XE-D':'Solid Mechanics',
    'XE-E':'Thermodynamics', 'XE-F':'Polymer Science and Engineering', 'XE-G':'Food Technology',
    'XE-H':'Atmospheric and Oceanic Sciences', 'XE-I':'Energy Science',
    'XL-Q':'Biochemistry', 'XL-R':'Botany', 'XL-S':'Microbiology', 'XL-T':'Zoology', 'XL-U':'Food Technology',
    'XH-C1':'Economics', 'XH-C2':'English', 'XH-C3':'Linguistics',
    'XH-C4':'Philosophy', 'XH-C5':'Psychology', 'XH-C6':'Sociology'
  };

  function rows(edition) {
    if (edition.startsWith('2021|')) {
      return data('GaltiGateMockLegacy', './gate-mock-legacy.js')?.[edition] || [];
    }
    const existing = data('GaltiOfficialKeys', './official-keys.js')?.[edition] || [];
    const extra = data('GaltiGateMockSupplement', './gate-mock-supplement.js')?.[edition] || [];
    const full = existing.concat(extra);
    if (edition !== '2026|XE') return full;
    return full.map(q => q.section === 'XE-H' && q.n === '162' ? {...q, marks:1,
      markNote:'The booklet on page 102 assigns one mark to Q154–162. The final key lists two for Q162. This mock follows the booklet and its 35-mark section total.'} : q);
  }

  function elective(edition, q) {
    const [year, code] = edition.split('|');
    // AR and GE in 2022 print a single section code in the key. The booklet
    // identifies each optional part by its first and last question numbers.
    if (year === '2022' && code === 'AR') {
      if (Number(q.n) >= 66) return 'AR-B2';
      if (Number(q.n) >= 50) return 'AR-B1';
      return '';
    }
    if (year === '2022' && code === 'GE') {
      if (Number(q.n) >= 66) return 'GE-B-SII';
      if (Number(q.n) >= 47) return 'GE-B-SI';
      return '';
    }
    const group = q.section.split(' · ')[0];
    if (/^(?:CE|CS|ME|GG)-[12]$/.test(group) && ['CE','CS','ME','GG'].includes(code)) return group;
    if (code === 'XH' && /^XH-C[1-6]$/.test(group)) return group;
    if (['AR','GE','XE','XL'].includes(code) && names[group]) return group;
    return '';
  }

  function options(edition) {
    const ids = [...new Set(rows(edition).map(q => elective(edition,q)).filter(Boolean))].sort();
    const code = edition.split('|')[1];
    let choose = 0, label = '';
    if (ids.length) {
      choose = code === 'XL' || code === 'XE' ? 2 : 1;
      label = ['CE','CS','ME'].includes(code) ? 'Exam session' : choose === 2 ? 'Choose two sections' : 'Choose a section';
    }
    const choices = ids.map(id => {
      const title = names[id] || 'Session ' + id.split('-')[1];
      return {id, label:id + ' · ' + title};
    });
    return {choose, choices, label};
  }

  const numberingNotes = {
    '2022|AR':{'57':'On page 38, use the arch-types question labelled Q47.'},
    '2022|ST':{'48':'On page 34, use the second question, labelled Q38, on the singular value decomposition of a 3 × 2 matrix.'},
    '2023|BT':{'30':'On page 17, use the last question, labelled Q20, about Fabry disease.'},
    '2023|GG-2':{'31':'Page 19 labels both questions Q32. Use the first, about divergence and curl.',
                 '32':'Page 19 labels both questions Q32. Use the second, about an equipotential surface.'}
  };

  function paper(edition, chosenIds = []) {
    const config = options(edition);
    if (!Array.isArray(chosenIds) || chosenIds.length !== config.choose ||
        new Set(chosenIds).size !== config.choose ||
        !chosenIds.every(id => config.choices.some(c => c.id === id))) return null;
    const selected = rows(edition).filter(q => {
      const group = elective(edition,q);
      return !group || chosenIds.includes(group);
    });
    const identities = new Set(selected.map(q => q.section + '|' + q.n));
    if (selected.length !== 65 || identities.size !== 65 ||
        selected.reduce((total,q) => total + q.marks, 0) !== 100) return null;

    const legacy = edition.startsWith('2021|');
    if (!legacy) selected.sort((a,b) => Number(a.n) - Number(b.n));
    const pages = data('GaltiGatePages', './gate-pages.js')?.[edition] || {};
    const combined = selected.some(q => q.section.includes(' · '));
    const detailed = data('GaltiGateMockPages', './gate-mock-pages.js')?.[edition];
    const questions = selected.map(q => ({
      ...q, pageNote:numberingNotes[edition]?.[q.n], page:q.page || detailed?.[q.section + '|' + q.n] ||
        (!legacy && !combined && pages[q.n]) || null
    }));
    return {questions, minutes:180, maxMarks:100};
  }

  function score(q, response) {
    if (q.allCredit) return {status:'Full credit', thirds:3*q.marks};
    if (response === null || response === undefined) return {status:'Skipped', thirds:0};
    if (q.unresolved) return {status:'Review required', thirds:q.type === 'MCQ' ? -q.marks : 0};
    if (q.type === 'NAT' && q.answer[1] === null) {
      const correct = Number.isFinite(response) && response >= q.answer[0];
      return {status:correct ? 'Correct' : 'Incorrect', thirds:correct ? 3*q.marks : 0};
    }
    return data('GaltiGate', './gate.js').grade(q,response);
  }

  function scorePaper(questions, responses) {
    const results = questions.map((q,i) => score(q,responses[i]));
    let thirds = 0, upperThirds = 0, maxThirds = 0, pending = 0;
    results.forEach((result,i) => {
      maxThirds += 3*questions[i].marks;
      thirds += result.thirds;
      if (result.status === 'Review required') {
        pending++;
        upperThirds += 3*questions[i].marks;
      } else {
        upperThirds += result.thirds;
      }
    });
    return {thirds, upperThirds, maxThirds, pending, results};
  }

  const api = {options, paper, score, scorePaper};
  if (commonJS) module.exports = api;
  if (typeof window !== 'undefined') window.GaltiGateMockModel = api;
})();
