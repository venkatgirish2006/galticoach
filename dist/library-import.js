(() => {
  'use strict';
  const input = document.getElementById('pdf-files');
  const status = document.getElementById('import-status');
  const errors = document.getElementById('import-errors');
  const needed = document.getElementById('needed-files');
  let pending;
  async function refreshLibrary() {
    try {
      const response = await fetch('/api/library-import',{cache:'no-store'});
      if (!response.ok) throw new Error();
      const manifest = await response.json();
      if (!manifest.available || !Array.isArray(manifest.files)) throw new Error();
      pending = new Set(manifest.files.map(item=>item.path.slice('/exam-file/'.length).split('/').join('--')+'.pdf'));
      needed.textContent = [...pending].sort().join('\n') || 'All official PDFs are stored.';
    } catch {
      needed.textContent = 'The hosted file index is unavailable.';
    }
  }
  refreshLibrary();
  input.addEventListener('change', async () => {
    const files = Array.from(input.files).filter(file=>!pending || pending.has(file.name));
    if (!files.length) return;
    input.disabled = true;
    errors.replaceChildren();
    let next = 0, saved = 0, failed = 0;
    function update() {
      status.textContent = saved + ' of ' + files.length + ' files saved. ' + failed + ' failed.';
    }
    async function upload(file) {
      const match = /^(20\d\d)--([A-Z0-9-]+)--(paper|key)\.pdf$/.exec(file.name);
      if (!match) throw new Error('Unknown filename.');
      const path = '/library-import/' + match.slice(1).join('/');
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const response = await fetch(path, {method:'PUT',body:file,headers:{'Content-Type':'application/pdf'}});
          if (response.ok) {
            const receipt=await response.json();
            if (receipt.path===path.replace('/library-import/','/exam-file/') && typeof receipt.stored==='boolean') return;
            throw new Error('Missing storage receipt.');
          }
          if (response.status>=400 && response.status<500 && response.status!==429) {
            throw Object.assign(new Error('HTTP ' + response.status), {permanent:true});
          }
          throw new Error('HTTP ' + response.status);
        } catch (error) {
          if (attempt===2 || error.permanent) throw error;
          await new Promise(resolve=>setTimeout(resolve,1000*(attempt+1)));
        }
      }
    }
    async function run() {
      while (next < files.length) {
        const file=files[next++];
        try { await upload(file); saved++; }
        catch(error) {
          failed++;
          const item=document.createElement('li');
          item.textContent=file.name + ' · ' + error.message;
          errors.append(item);
        }
        update();
      }
    }
    update();
    try { await Promise.all(Array.from({length:4},run)); }
    finally { input.disabled=false; input.value=''; await refreshLibrary(); }
  });
})();
