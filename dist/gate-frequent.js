(() => {
  'use strict';

  const firstYear = 2022;
  const lastYear = 2026;
  const byName = new Intl.Collator('en', {numeric:true, sensitivity:'base'});
  let activePaper = '';
  let activeContainer;

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function branchMatches(code, branch) {
    return code.slice(0, 2) === branch || (branch === 'XE' && code === 'TF');
  }

  function isOneMark(ref) {
    const rows = window.GaltiOfficialKeys?.[ref.year + '|' + ref.code] || [];
    return rows.some(question => question.marks === 1 && question.section === ref.section && question.n === ref.n);
  }

  function questionsFor(paperCode, oneMarkOnly = false) {
    const years = new Set((window.GaltiGateArchive?.papers || [])
      .filter(paper => branchMatches(paper.code, paperCode) && paper.year >= firstYear && paper.year <= lastYear)
      .map(paper => paper.year));
    const branch = paperCode === 'TF' ? 'XE' : paperCode;
    const topics = [];
    for (const original of window.GaltiGateRecurrence?.[branch] || []) {
      const refs = original.refs.filter(ref => branchMatches(ref.code, paperCode) && years.has(ref.year) &&
        (!oneMarkOnly || isOneMark(ref)));
      refs.sort((a, b) => b.year - a.year || byName.compare(a.code, b.code) ||
        Number(a.n) - Number(b.n) || byName.compare(a.section || '', b.section || ''));
      const covered = [...new Set(refs.map(ref => ref.year))];
      if (covered.length >= 2) topics.push({...original, years:covered, refs});
    }
    topics.sort((a, b) => b.years.length - a.years.length || byName.compare(a.topic, b.topic));
    return {topics, years:[...years].sort((a, b) => a - b)};
  }

  function button(label, action, className) {
    const result = element('button', label, className);
    result.type = 'button';
    result.addEventListener('click', action);
    return result;
  }

  function topicCard(topic, paperCode, oneMarkOnly) {
    const details = element('details', '', 'frequent-card');
    const summary = element('summary');
    summary.append(element('strong', topic.topic), element('span', topic.years.length + ' years · ' + topic.years.join(', '), 'frequent-years'));
    details.append(summary);
    // Build the full list only when the student opens this topic.
    details.addEventListener('toggle', () => {
      if (!details.open || details.children.length > 1) return;
      const body = element('div', '', 'frequent-card-body');
      const start = button('Practise this topic', () => window.GaltiGate.practiceTopic(topic, paperCode, {oneMarkOnly}), 'secondary-button');
      start.setAttribute('aria-label', 'Practise this topic: ' + topic.topic);
      body.append(start);
      const list = element('ul', '', 'frequent-questions');
      for (const ref of topic.refs) {
        const row = element('li');
        const label = [String(ref.year), ref.code];
        if (ref.section && ref.section !== ref.code && ref.section !== ref.code.slice(0, 2)) label.push(ref.section);
        label.push('Q' + ref.n);
        const name = label.join(' · ');
        const source = element('div');
        source.append(element('strong', name));
        if (ref.page) source.append(element('span', 'PDF page ' + ref.page, 'frequent-page'));
        const tryQuestion = button('Read and try', () => window.GaltiGate.practiceReference(ref, topic.topic), 'frequent-try');
        tryQuestion.setAttribute('aria-label', 'Read and try ' + name);
        row.append(source, tryQuestion);
        list.append(row);
      }
      body.append(list);
      details.append(body);
    });
    return details;
  }

  function render(paperCode) {
    const host = document.getElementById('gate-frequent');
    if (!host || (activePaper === paperCode && activeContainer === host && host.hasChildNodes())) return;
    activePaper = paperCode;
    activeContainer = host;
    const {topics, years} = questionsFor(paperCode);
    const title = element('h3', 'Frequently asked topics', 'sr-only');
    title.id = 'gate-frequent-title';
    host.setAttribute('aria-labelledby', title.id);
    host.replaceChildren(title);

    if (!topics.length) {
      const description = paperCode === 'RA'
        ? 'Robotics and Automation starts in 2027. Past RA questions will be needed to compare topics across years.'
        : 'No topic currently has verified question references in two different years for this paper.';
      host.append(element('p', description, 'frequent-explainer'));
      return;
    }

    const span = years[0] + '–' + years[years.length - 1];
    host.append(element('p', 'These topics appear in at least two years of indexed ' + paperCode +
      ' subject papers from ' + span + '. Open a topic to see the original questions.', 'frequent-explainer'));

    const filters = element('div', '', 'frequent-filters');
    const searchLabel = element('label', 'Search topics');
    const search = element('input');
    search.id = 'gate-frequent-search';
    search.type = 'search';
    searchLabel.append(search);
    const yearLabel = element('label', 'Years with a match');
    const threshold = element('select');
    threshold.id = 'gate-frequent-min-years';
    for (const count of [2, 3, 4]) {
      const option = new Option(count + ' or more years', String(count));
      option.disabled = count > years.length;
      threshold.add(option);
    }
    threshold.add(new Option('All ' + years.length + ' indexed years', 'all'));
    yearLabel.append(threshold);
    filters.append(searchLabel, yearLabel);
    const count = element('p', '', 'frequent-count');
    count.setAttribute('role', 'status');
    const list = element('div', '', 'frequent-topic-list');
    const shorterLabel = element('label', '', 'frequent-one-mark');
    const shorter = element('input');
    shorter.type = 'checkbox';
    shorter.id = 'gate-frequent-one-mark';
    shorterLabel.append(shorter, document.createTextNode('One-mark questions only'));
    host.append(filters, shorterLabel, count, list);
    const oneMarkTopics = questionsFor(paperCode, true).topics;

    function update() {
      const query = search.value.toLocaleLowerCase('en').trim();
      const available = shorter.checked ? oneMarkTopics : topics;
      const matching = available.filter(item => item.topic.toLocaleLowerCase('en').includes(query) &&
        (threshold.value === 'all' ? years.every(year => item.years.includes(year)) : item.years.length >= Number(threshold.value)));
      count.textContent = matching.length
        ? matching.length + (matching.length === 1 ? ' matching topic' : ' matching topics')
        : 'No topics match. Try fewer years or change the filters.';
      list.replaceChildren(...matching.map(topic => topicCard(topic, paperCode, shorter.checked)));
    }
    search.addEventListener('input', update);
    threshold.addEventListener('change', update);
    shorter.addEventListener('change', update);
    update();
  }

  window.GaltiFrequent = {render};
})();
