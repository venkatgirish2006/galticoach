(() => {
  'use strict';
  const panels = ['gate-panel', 'past-panel', 'gd-panel'].map(id => document.getElementById(id));
  const loaded = new Map();
  let pending = false, ready = false;
  function script(name) {
    if (loaded.has(name)) return loaded.get(name);
    const item = document.createElement('script');
    const result = new Promise((resolve, reject) => {
      item.addEventListener('load', resolve, {once:true});
      item.addEventListener('error', () => {
        loaded.delete(name);
        item.remove();
        reject(new Error('Could not load ' + name));
      }, {once:true});
    });
    loaded.set(name, result);
    item.src = new URL(name + '.js', document.baseURI).href;
    document.head.append(item);
    return result;
  }
  window.GaltiLoadGateClass = async function () {
    // The class can still offer verified practice if a supplemental resource is unavailable.
    await Promise.allSettled(['gate-class-notes', 'gate-repeat-evidence'].map(script));
    await script('gate-class');
    return window.GaltiGateClass;
  };
  async function load() {
    if (ready || pending || panels.every(panel => panel.hidden)) return;
    pending = true;
    for (const panel of panels) {
      panel.setAttribute('aria-busy', 'true');
      panel.querySelector('.gate-load-status').textContent = 'Loading GATE papers…';
      panel.querySelector('.gate-load-retry').hidden = true;
    }
    try {
      await Promise.all([
        'gate-archive-data', 'official-keys', 'gate-pages', 'gate-recurrence', 'frequent-set',
        'gate-frequent', 'gate-mock-legacy', 'gate-mock-supplement', 'gate-mock-pages',
        'gate-mock-model', 'gate-mock'
      ].map(script));
      await script('gate');
      await script('gate-archive');
      ready = true;
      observer.disconnect();
      for (const panel of panels) {
        panel.classList.remove('gate-loading');
        panel.querySelector('.gate-load-message').remove();
      }
      window.dispatchEvent(new Event('galti-gate-ready'));
    } catch {
      for (const panel of panels) {
        panel.querySelector('.gate-load-status').textContent = 'The GATE papers could not load. Check your connection and try again.';
        panel.querySelector('.gate-load-retry').hidden = false;
      }
    } finally {
      pending = false;
      for (const panel of panels) panel.removeAttribute('aria-busy');
    }
  }
  const observer = new MutationObserver(load);
  for (const panel of panels) {
    panel.querySelector('.gate-load-retry').addEventListener('click', load);
    observer.observe(panel, {attributes:true, attributeFilter:['hidden']});
  }
  load();
})();
