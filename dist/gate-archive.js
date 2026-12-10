(function () {
  'use strict';
  const { papers, bundles, catalog, folder } = window.GaltiGateArchive;
  const library = document.getElementById('past-paper-library');
  library.innerHTML = `
    <section class="panel archive-index" aria-labelledby="archive-heading">
      <div class="archive-top"><div><h2 id="archive-heading">Previous GATE papers</h2>
      <p>Choose a paper and year to get the original exam and its official answer key.</p></div></div>
      <div class="archive-filters">
        <label>Exam paper<select id="archive-paper"></select></label>
        <label>Exam year<select id="archive-year"></select></label>
      </div>
      <p id="archive-count" role="status"></p>
      <div id="archive-list"></div>
      <button type="button" class="secondary-button" id="archive-more" hidden>Show more papers</button>
      <p class="archive-note">Open the official PDF, save a copy, or practise from its verified question numbers.</p>
    </section>
    <aside class="panel archive-side" aria-labelledby="archive-bulk-title">
      <h2 id="archive-bulk-title">More years</h2>
      <p>The official archive covers 2007–2026. Choose a subject bundle to download its available years together.</p>
      <label for="archive-bundle">Subject bundle</label><select id="archive-bundle"></select>
      <a id="archive-bulk" class="secondary-button" target="_blank" rel="noopener noreferrer">Download subject ZIP</a>
      <p class="archive-sources"><a id="archive-collection" target="_blank" rel="noopener noreferrer">Browse all bundles</a><br>
      <a id="archive-source" target="_blank" rel="noopener noreferrer">IIT Madras downloads</a></p>
    </aside>`;
  const get = id=>document.getElementById(id);
  const subject = get('archive-paper'), year = get('archive-year'), bundle = get('archive-bundle');
  const names = { ...window.GaltiGate?.papers, TF:'Textile Engineering and Fibre Science' };
  for (const row of papers) {
    const code = row.code.slice(0,2);
    if (!names[code]) names[code] = row.title;
  }
  subject.add(new Option('All exam papers','all'));
  for (const code of Object.keys(names).sort()) subject.add(new Option(code + ' · ' + names[code],code));
  year.add(new Option('All indexed years','all'));
  for (const y of [...new Set(papers.map(p=>p.year))].sort((a,b)=>b-a)) year.add(new Option(String(y),String(y)));
  for (const code of Object.keys(bundles).sort()) {
    const sub = papers.find(p=>p.code===code);
    bundle.add(new Option(code + ' · ' + (sub?.title || names[code] || code),code));
  }
  subject.value = 'CS';
  year.value = '2026';
  bundle.value = 'CS';
  get('archive-collection').href = folder;
  get('archive-source').href = catalog;
  let limit = 10;
  function link(text,href,cls) {
    const a = document.createElement('a');
    a.textContent = text;
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.className = cls;
    return a;
  }
  function setBundle() {
    const id = bundles[bundle.value];
    get('archive-bulk').href = 'https://drive.google.com/uc?export=download&id=' + encodeURIComponent(id);
  }
  function render() {
    const {value:sel} = subject;
    const matching = papers.filter(p=>
      (year.value==='all' || String(p.year)===year.value) && (sel==='all' || p.code.slice(0,2)===sel)
    ).sort((a,b)=>b.year-a.year || a.code.localeCompare(b.code,'en',{numeric:true}));
    get('archive-count').textContent = matching.length + (matching.length===1 ? ' paper available' : ' papers available');
    const list = get('archive-list');
    list.replaceChildren();
    for (const row of matching.slice(0,limit)) {
      const item = document.createElement('article');
      item.className='archive-row';
      const heading = document.createElement('h3');
      heading.textContent=row.title;
      const code=document.createElement('p');
      code.className='archive-edition';
      code.textContent='GATE ' + row.year + ' · ' + row.code;
      const info=document.createElement('div');
      info.append(code,heading);
      const links=document.createElement('div');
      links.className='archive-links';
      const paperLink=link('Question paper PDF',window.GaltiGate.openPaperURL(row),'archive-file');
      paperLink.setAttribute('aria-label','Question paper PDF, ' + row.code + ', ' + row.year);
      const combinedKey=row.year===2022 && ['CE','XH'].includes(row.code);
      const keyLabel=combinedKey ? 'Paper with section keys' : 'Answer key PDF';
      const keyURL=window.GaltiGate?.hasPaperService?.() ? window.GaltiGate.filePath(row,combinedKey?'paper':'key') : (combinedKey ? row.url : row.key);
      const keyLink=link(keyLabel,keyURL,'archive-key');
      keyLink.setAttribute('aria-label',keyLabel + ', ' + row.code + ', ' + row.year);
      links.append(paperLink,keyLink);
      if (window.GaltiGate?.hasPaperService?.()) {
        const save=link('Download PDF',window.GaltiGate.filePath(row,'paper',true),'archive-file');
        save.download='GATE-'+row.year+'-'+row.code+'.pdf';
        save.target='_self';save.setAttribute('aria-label','Download PDF, '+row.code+', '+row.year);
        links.prepend(save);
      }
      const go=document.createElement('button');
      go.type='button';go.className='archive-practise';go.textContent=window.GaltiOfficialKeys?.[row.year+'|'+row.code]?.length?'Practise this paper':'Study this paper';
      go.addEventListener('click',()=>window.GaltiGate.openEdition(row.year,row.code));
      const mock = document.createElement('button');
      mock.type='button';mock.className='archive-practise';mock.textContent='Timed mock';
      mock.setAttribute('aria-label','Timed mock, ' + row.code + ', ' + row.year);
      mock.addEventListener('click',()=>window.GaltiGate.openMock(row.year,row.code));
      links.append(go,mock);
      item.append(info,links);list.append(item);
    }
    get('archive-more').hidden=matching.length<=limit;
    if (!matching.length) {
      const p=document.createElement('p');
      p.className='archive-empty';
      if(sel==='RA') {
        p.append('Robotics and Automation is new for GATE 2027. IIT Madras provides an official sample paper. ',
          link('GATE downloads','https://gate2027.iitm.ac.in/download',''));
      } else {
        p.textContent='The official index has no paper for this combination. Try another year or check the subject bundle.';
      }
      list.append(p);
    }
  }
  subject.addEventListener('change',()=>{
    limit=10;
    const match=Object.keys(bundles).find(code=>code===subject.value || code.startsWith(subject.value+'-'));
    if(match){bundle.value=match;setBundle();}
    render();
  });
  year.addEventListener('change',()=>{limit=10;render();});
  bundle.addEventListener('change',setBundle);
  get('archive-more').addEventListener('click',()=>{limit+=10;render();});
  window.addEventListener('gate-paper-service-ready',render);
  render();setBundle();
})();
