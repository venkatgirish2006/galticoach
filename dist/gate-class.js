/* Lessons anchored to the original GATE papers and their audited answer keys. */
(function () {
  'use strict';

  const aptTitle = 'Common General Aptitude';
  const syllabus = 'https://gate2027.iitm.ac.in/exam_papers_and_syllabus';
  const idOf = ref => [ref.year, ref.code, ref.section, ref.n].join('|');
  const editionOf = ref => ref.year + '|' + ref.code;
  const yearsOf = refs => [...new Set(refs.map(ref => ref.year))].sort((a,b) => b-a);
  const bySource = (a,b) => b.year-a.year || a.code.localeCompare(b.code) || Number(a.n)-Number(b.n) || a.section.localeCompare(b.section);
  const shortTopic = name => name.split(' · ').at(-1);
  const keyFor = (ref, keys) => keys[editionOf(ref)]?.find(q => q.section === ref.section && q.n === String(ref.n));

  function verified(refs, keys) {
    const seen = new Set();
    return refs.filter(ref => {
      if (!ref || !Number.isInteger(ref.page) || ref.page < 1 || !Number.isInteger(ref.year) || seen.has(idOf(ref))) return false;
      const key = keyFor(ref, keys);
      if (!key || key.unresolved || key.allCredit || key.answer == null) return false;
      seen.add(idOf(ref));
      return true;
    }).sort(bySource);
  }

  function commonAptitude(keys, pageMap) {
    const refs = [];
    for (const year of [2026,2025,2024,2023,2022]) {
      const edition = [year + '|CS-1', year + '|CS'].find(id => keys[id]?.length);
      if (!edition) continue;
      const code = edition.split('|')[1];
      // Prefer the first explicitly mapped GA item in each edition. The pages are source locations.
      for (const q of keys[edition]) {
        if (q.section.split(' · ').at(-1) !== 'GA' || q.allCredit || q.unresolved || q.answer == null) continue;
        const page = q.page || pageMap?.[edition]?.[q.section+'|'+q.n] || pageMap?.[edition]?.[q.n];
        if (!Number.isInteger(page) || page < 1) continue;
        refs.push({year, code, section:q.section, n:q.n, page}); break;
      }
    }
    return {topic:aptTitle, kind:'aptitude', refs, years:yearsOf(refs)};
  }

  function lessonsFor(branch, topics, keys, pageMap) {
    const family = branch === 'TF' ? 'XE' : branch;
    const lessons = [];
    for (const item of topics[family] || []) {
      const eligible = item.refs.filter(ref => ref.code.split('-')[0] === branch || (branch === 'XE' && ref.code === 'TF'));
      const refs = verified(eligible, keys), years = yearsOf(refs);
      if (years.length >= 2) lessons.push({topic:item.topic, kind:'concept', refs, years});
    }
    lessons.sort((a,b) => b.years.length-a.years.length || b.refs.length-a.refs.length || a.topic.localeCompare(b.topic));
    const aptitude = commonAptitude(keys, pageMap);
    if (aptitude.refs.length) lessons.push(aptitude);
    return lessons;
  }

  function selectSet(lesson, branch, keys, selector, length) {
    const family = lesson.kind === 'aptitude' ? 'CS' : branch === 'TF' ? 'XE' : branch;
    return selector.select(lesson, family, keys).slice(0, length);
  }

  function recordsFor(branch, groups) {
    return (groups || []).filter(group => group.refs?.some(ref => ref.branch === branch || (branch === 'XE' && ref.branch === 'TF')));
  }

  function evidenceRef(r) {
    return {year:r.year,code:String(r.edition).split('|')[1] || r.branch,section:r.section,n:String(r.number),page:r.page};
  }

  function sharedExample(group, branch, keys) {
    const available = verified((group.refs || []).map(evidenceRef),keys);
    return available.find(ref => ref.code.split('-')[0] === branch || branch === 'XE' && ref.code === 'TF') || available[0];
  }

  function mergeProgress(previous, session, refs) {
    if (!Number.isInteger(session.total) || session.total < 1 || session.total !== refs.length ||
        !Number.isInteger(session.correct) || session.correct < 0 || session.correct > session.total) return previous;
    const seen = new Set([...(Array.isArray(previous?.refs) ? previous.refs : []), ...refs.map(idOf)]);
    return {refs:[...seen], total:session.total, correct:session.correct, sessionId:String(session.sessionId || '')};
  }

  function node(tag, text, className) {
    const el = document.createElement(tag);
    if (text !== undefined) el.textContent = text;
    if (className) el.className = className;
    return el;
  }
  function link(label, url) {
    const el = node('a',label);
    el.href = url; el.target = '_blank'; el.rel = 'noopener noreferrer';
    return el;
  }
  function disclosure(label) {
    const details = node('details');
    details.append(node('summary',label)); return details;
  }
  function select(labelText, options, current, id) {
    const label = node('label', labelText), input = node('select');
    input.id = id;
    for (const [value, text] of options) input.add(new Option(text,value));
    if (options.some(([value]) => value === current)) input.value = current;
    label.append(input); return {label,input};
  }
  function sourceLabel(ref) {
    const section = ref.section && ref.section !== ref.code ? ' · ' + ref.section : '';
    return ref.year + ' ' + ref.code + section + ' · Q' + ref.n + ' · p. ' + ref.page;
  }

  function mount({container, onPractice, paperNames, onPaperChange}) {
    const topics = window.GaltiGateRecurrence || {}, keys = window.GaltiOfficialKeys || {};
    const archive = new Map((window.GaltiGateArchive?.papers || []).map(row => [editionOf(row), row]));
    const names = paperNames || window.GaltiGate?.papers || {};
    const codes = [...new Set([...Object.keys(names).filter(code => code !== 'TF'), ...Object.keys(topics), 'RA'])].sort();
    const byBranch = new Map(), selected = new Map(), memory = new Map();
    let branch, currentLesson, returnEvidence;
    const getLessons = code => {
      if (!byBranch.has(code)) byBranch.set(code,lessonsFor(code, topics, keys, window.GaltiGatePages));
      return byBranch.get(code);
    };
    const progressKey = (code, name) => 'galticoach.classroom.v1.' + code + '.' + name;
    function read(key) {
      try { return JSON.parse(localStorage.getItem(key)) ?? memory.get(key); }
      catch { return memory.get(key); }
    }
    function write(key,value) {
      memory.set(key,value);
      try { localStorage.setItem(key,JSON.stringify(value)); } catch { /* The lesson remains usable in this tab. */ }
    }
    function source(ref) {
      const row = archive.get(editionOf(ref));
      const url = row && (window.GaltiGate?.hasPaperService?.() ? window.GaltiGate.filePath(row,'paper') : row.url);
      return url ? link(sourceLabel(ref), url.split('#')[0] + '#page=' + ref.page) : node('span',sourceLabel(ref));
    }

    function evidenceBlock() {
      const panel = disclosure('Identical questions across papers');
      const evidence = window.GaltiRepeatEvidence;
      if (!evidence) {
        panel.append(node('p','The identical-question comparison is unavailable for this paper. Each lesson above has references for its topic.'));
        return panel;
      }
      const cross = recordsFor(branch, evidence.crossYear), same = recordsFor(branch, evidence.sameYear);
      const years = [...(evidence.coverage?.years || [])].sort();
      const extent = years.length ? ' from ' + years[0] + ' to ' + years.at(-1) : '';
      if (evidence.coverage?.questions && evidence.coverage?.editions) {
        panel.append(node('p','The comparison screened ' + evidence.coverage.questions.toLocaleString('en-IN') +
          ' complete questions across ' + evidence.coverage.editions + ' eligible paper editions. The question text, values and four ordered options had to match.'));
      }
      panel.append(node('p', branch === 'RA' ? 'RA first appears in 2027, so the historical comparison has no RA papers.' :
        cross.length ? cross.length + ' verified cross-year matches for ' + branch + '.' :
        'No identical cross-year question was verified for ' + branch + ' in the screened questions' + extent + '.'));
      function listMatches(title, groups, sameYear = false) {
        if (!groups.length) return;
        const part = disclosure(title + ' (' + groups.length + ')');
        part.addEventListener('toggle', () => {
          if (!part.open || part.children.length > 1) return;
          for (const group of groups) {
            const list = node('ul');
            for (const r of group.refs) {
              const li = node('li');
              li.append(source(evidenceRef(r))); list.append(li);
            }
            part.append(node('h4',group.label || 'Matching question'),list);
            const ref = sameYear && sharedExample(group,branch,keys);
            if (ref) {
              const tryIt = node('button','Try this question','secondary-button');
              tryIt.type = 'button';
              tryIt.setAttribute('aria-label','Try this question · ' + group.label + ' · ' + sourceLabel(ref));
              tryIt.addEventListener('click', () => {
                returnEvidence = {branch,title};
                onPractice({paperCode:branch,topic:'Shared General Aptitude · ' + group.label,refs:[ref],recordProgress:false});
              });
              part.append(tryIt);
            }
          }
        });
        if (returnEvidence?.branch === branch && returnEvidence.title === title) {
          panel.open = true; part.open = true;
        }
        panel.append(part);
      }
      listMatches('Matching questions in different years', cross);
      listMatches('Matching questions in the same year', same, true);
      if (!same.length) listMatches('Common Aptitude examples from other papers in the same year', (evidence.sameYear || []).slice(0,2), true);
      returnEvidence = null;
      return panel;
    }

    function lessonCard(lesson) {
      const box = node('article', undefined, 'gate-class-lesson');
      const aptitude = lesson.kind === 'aptitude', name = shortTopic(lesson.topic);
      box.append(node('h3',lesson.topic));
      if (aptitude) {
        box.append(node('p','General Aptitude is common to all GATE papers. These questions come from CS booklets in ' +
          lesson.years.join(', ') + '.'));
      } else {
        box.append(node('p',name + ' appears in ' + lesson.years.length + ' indexed exam years: ' + lesson.years.join(', ') + '.'));
      }
      const notes = window.GaltiClassNotes?.[name] || (aptitude ? {
        ask:'A notebook marked ₹200 is sold at a 15% discount. What does the student pay?',
        answer:'₹170. The discount is 0.15 × ₹200 = ₹30, so the student pays ₹200 − ₹30.'
      } : null);
      if (notes?.ask && notes?.answer) {
        box.append(node('h4','Quick recall'),node('p',notes.ask));
        const reveal = disclosure('Check your answer');
        reveal.append(node('p',notes.answer)); box.append(reveal);
      }
      const refs = lesson.refs;
      const otherYear = refs.find(ref => ref.year !== refs[0].year);
      const comparisons = (notes?.comparisons || []).map(item => ({
        ref:refs.find(ref=>ref.year===item.year && ref.code===item.code && String(ref.n)===String(item.n) &&
          (!item.section || item.section===ref.section)), detail:item.detail
      })).filter(item=>item.ref && item.detail);
      const useComparisons = new Set(comparisons.map(item=>item.ref.year)).size >= 2;
      const task = node('p');
      if (aptitude) {
        task.append('Try ',source(refs[0]),'. Write down what the question asks and why your option fits.');
      } else if (otherYear) {
        task.append('Compare ',source(refs[0]),' with ',source(otherYear),'. Identify how each question uses ' + name +
          ' and write the first step for each before checking the key.');
      }
      if (useComparisons) {
        const list = node('ul');
        for (const item of comparisons) {
          const li = node('li');
          li.append(source(item.ref), ' — ' + item.detail);
          list.append(li);
        }
        box.append(node('h4','Compare the original questions'),list);
      } else box.append(node('h4','Work with the original papers'),task);
      const list = disclosure('View all ' + refs.length + ' question references');
      list.addEventListener('toggle', () => {
        if (!list.open || list.children.length > 1) return;
        const sources = node('ul');
        for (const ref of refs) { const li = node('li'); li.append(source(ref)); sources.append(li); }
        list.append(sources);
      });
      box.append(list);
      const max = Math.min(5,refs.length);
      const amounts = [...new Set([1,Math.min(3,max),max])].sort((a,b)=>a-b);
      const control = select('Practice set',amounts.map(n=>[String(n),n + (n===1?' question':' questions')]),String(Math.min(3,max)),'gate-class-count');
      const start = node('button','Start official questions','primary-button');
      start.type = 'button'; start.id = 'gate-class-start';
      start.addEventListener('click', () => {
        const set = selectSet(lesson, branch, keys, window.GaltiFrequentSet, Number(control.input.value));
        if (set.length) onPractice({paperCode:branch,topic:lesson.topic,refs:set});
      });
      const actions = node('div',undefined,'gate-class-actions'); actions.append(control.label,start);
      box.append(actions);
      const progress = read(progressKey(branch,lesson.topic));
      if (progress?.refs?.length) {
        box.append(node('p','Last completed set: ' + progress.correct + ' of ' + progress.total + ' correct. ' +
          progress.refs.length + ' distinct ' + (progress.refs.length===1?'question':'questions') + ' in completed sets.', 'gate-class-progress'));
      }
      return box;
    }

    function show(paperCode = branch || 'CS') {
      branch = codes.includes(paperCode) ? paperCode : 'CS';
      const lessons = getLessons(branch);
      const last = selected.get(branch) || read(progressKey(branch,'selected'));
      currentLesson = lessons.find(lesson=>lesson.topic===last) || lessons[0];
      const top = node('div', undefined, 'gate-class-intro');
      top.append(node('h2','GATE 2027 classroom'), node('p','Topics are ranked by the number of different years they appeared in the indexed papers. Choose a lesson, then practise with the official keys.'));
      const note = node('p',undefined,'gate-class-syllabus');
      note.append('The 2027 syllabi have been revised. ',link('Check your paper’s syllabus',syllabus)); top.append(note);
      const controls = node('div',undefined,'gate-class-selects');
      const picker = select('GATE paper',codes.map(code=>[code,code + (names[code]?' · '+names[code]:'')]),branch,'gate-class-paper');
      controls.append(picker.label);
      picker.input.addEventListener('change',()=>{
        const code=picker.input.value; show(code); onPaperChange?.(code);
        container.querySelector('#gate-class-paper').focus();
      });
      let content = node('div');
      if (currentLesson) {
        const choice = select('Lesson',lessons.map(lesson => [lesson.topic,lesson.topic +
          (lesson.kind==='concept' ? ' · ' + lesson.years.length + ' years' : '')]),currentLesson.topic,'gate-class-topic');
        controls.append(choice.label);
        choice.input.addEventListener('change', () => {
          currentLesson=lessons.find(lesson=>lesson.topic===choice.input.value);
          selected.set(branch,currentLesson.topic); write(progressKey(branch,'selected'),currentLesson.topic);
          content.replaceChildren(lessonCard(currentLesson));
        });
        content.append(lessonCard(currentLesson));
      }
      const elements = [top,controls];
      if (!lessons.some(lesson=>lesson.kind==='concept')) elements.push(node('p',branch==='RA' ?
        'Robotics and Automation starts in 2027. Begin with General Aptitude while preparing the technical topics from the new RA syllabus.' :
        'This paper has no verified cross-year technical topic in the index.'));
      elements.push(content,evidenceBlock());
      container.classList.add('gate-class'); container.replaceChildren(...elements);
    }
    function completed(session) {
      if (!session || !Array.isArray(session.refs) || !codes.includes(session.paperCode)) return;
      const lesson = getLessons(session.paperCode).find(item=>item.topic===session.topic);
      if (!lesson) return;
      const ids = new Set(lesson.refs.map(idOf));
      if (session.refs.some(ref=>!ids.has(idOf(ref)))) return;
      const key = progressKey(session.paperCode,lesson.topic);
      const old = read(key), next = mergeProgress(old,session,session.refs);
      if (!next) return;
      write(key,next); selected.set(session.paperCode, lesson.topic); write(progressKey(session.paperCode,'selected'),lesson.topic);
    }
    return {show,completed};
  }

  const api={mount, lessonsFor, selectSet, recordsFor, sharedExample, mergeProgress};
  if (typeof window !== 'undefined') window.GaltiGateClass=api;
  if (typeof module !== 'undefined' && module.exports) module.exports=api;
})();
