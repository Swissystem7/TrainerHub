// Which screen index.html shows. Loaded in <head>, so the first paint is
// already the right one. The opening (train, moves) and the builder with all
// its options (build, plan) are one page: the builder is the engine, the
// opening is what a visitor meets. Browser: window.THHomeView.
((root) => {
  const BUILD = { build: 'prompt', prompt: 'prompt', paste: 'ingest', split: 'seg', templates: 'prompt' };

  function hashKey(hash) {
    return String(hash || '').replace(/^#/, '');
  }

  function viewFor(hash) {
    const key = hashKey(hash);
    if (key === 'moves' || key === 'plan') return key;
    return Object.hasOwn(BUILD, key) ? 'build' : 'train';
  }

  // The builder tab a link such as #paste opens. null: leave the tabs alone.
  function tabFor(hash) {
    const key = hashKey(hash);
    return Object.hasOwn(BUILD, key) ? BUILD[key] : null;
  }

  function apply(doc, hash) {
    const view = viewFor(hash);
    doc.documentElement.setAttribute('data-view', view);
    return view;
  }

  const api = { viewFor, tabFor, apply };
  root.THHomeView = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
  else if (root.document) apply(root.document, root.location?.hash);
})(typeof window !== 'undefined' ? window : globalThis);
