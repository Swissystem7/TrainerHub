const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const offline = require('../js/offline-ready.js');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const sw = read('sw.js');
const SITE = 'https://swissystem7.github.io/TrainerHub/';
const listIn = (name) => {
  const from = sw.indexOf(`const ${name} = [`);
  return [...sw.slice(from, sw.indexOf('];', from)).matchAll(/'([^']+)'/g)].map((m) => m[1]);
};
const SHELL = listIn('APP_SHELL_FILES');
const EXTRA = listIn('EXTRA_FILES');
const { CORE, CACHE_NAME, checkReady } = offline;

// ---- The lists ----

test('every file kept for offline is on disk, small, listed once and not a video', () => {
  const all = [...SHELL, ...EXTRA];
  assert.ok(SHELL.length > 50 && EXTRA.length > 30);
  assert.equal(new Set(all).size, all.length);
  for (const file of all) {
    assert.match(file, /^\.\//);
    assert.doesNotMatch(file, /\.(mp4|webm|mov|m4v)$/i);
    const onDisk = path.join(ROOT, file);
    assert.ok(fs.existsSync(onDisk), file);
    if (file.endsWith('/')) assert.ok(fs.existsSync(path.join(onDisk, 'index.html')), file);
    else assert.ok(fs.statSync(onDisk).size < 1024 * 1024, file);
  }
});

test('the badge checks the same cache and the same files as the service worker', () => {
  assert.deepEqual(CORE, SHELL);
  assert.ok(sw.includes(`const CACHE_NAME = '${CACHE_NAME}';`));
});

test('the opening and workout mode have all their scripts and styles offline', () => {
  for (const page of ['index.html', 'frontend/workout-mode.html']) {
    assert.ok(CORE.includes('./' + page), page);
    // Without the comments: what follows each one's end.
    const [start, ...rest] = read(page).split('<!--');
    const html = start + rest.map((part) => part.slice(part.indexOf('-->') + 3)).join('');
    const used = [...html.matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)="([^"]+\.(?:js|css))"/g)].map((m) => m[1]);
    assert.ok(used.length > 10);
    for (const ref of used) {
      const file = './' + path.posix.normalize(path.posix.join(path.posix.dirname(page), ref));
      assert.ok(CORE.includes(file), `${page} needs ${file}`);
    }
  }
  for (const file of ['./journal.html', './js/catalog.json', './js/live-workout.js', './manifest.webmanifest'])
    assert.ok(CORE.includes(file), file);
});

test('every page is kept for offline, with its scripts, styles and fonts', () => {
  const kept = new Set([...SHELL, ...EXTRA]);
  const pages = ['', 'frontend/'].flatMap((dir) =>
    fs
      .readdirSync(path.join(ROOT, dir))
      .filter((name) => name.endsWith('.html'))
      .map((name) => dir + name)
  );
  const from = (file, ref) => './' + path.posix.normalize(path.posix.join(path.posix.dirname(file), ref));
  for (const page of pages) {
    assert.ok(kept.has('./' + page), page);
    const html = read(page);
    for (const [, ref] of html.matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)="([^":?#]+\.(?:js|css))"/g))
      assert.ok(kept.has(from(page, ref)), `${page} needs ${ref}`);
  }
  for (const file of [...pages, ...[...kept].filter((name) => name.endsWith('.css'))])
    for (const [, ref] of read(file).matchAll(/url\(['"]?([^'":)]+\.woff2)['"]?\)/g))
      assert.ok(kept.has(from(file, ref)), `${file} needs ${ref}`);
  // Started with new Worker and fetch, so no tag names them.
  for (const file of ['./js/photo-worker.js', './data/photo-objects.json']) assert.ok(kept.has(file), file);
});

test('no script is downloaded for offline that nothing on the site uses', () => {
  const kept = [...SHELL, ...EXTRA].filter((file) => /\.(html|js)$/.test(file));
  for (const script of kept.filter((file) => file.endsWith('.js'))) {
    const name = path.posix.basename(script);
    const used = kept.some((file) => file !== script && file !== './js/offline-ready.js' && read(file).includes(name));
    assert.ok(used || script === './js/offline-ready.js', script);
  }
});

// ---- checkReady ----

test('ready only when every file is there', () => {
  assert.deepEqual(checkReady(CORE, SITE), { ready: true, missing: [] });
  const full = CORE.map((file) => new URL(file, SITE).href + '?v=2');
  assert.equal(checkReady([...full, 'https://example.com/other.js'], SITE).ready, true);
  assert.deepEqual(checkReady(full.slice(1), SITE), { ready: false, missing: [CORE[0]] });
  assert.deepEqual(checkReady([], SITE).missing, CORE);
  assert.equal(checkReady(null).ready, false);
  // Another page called index.html is not the opening.
  const swapped = full.map((url) => url.replace('TrainerHub/index.html', 'TrainerHub/frontend/index.html'));
  assert.deepEqual(checkReady(swapped, SITE).missing, ['./index.html']);
});

// ---- The service worker, run against a small site ----

function reply(body, headers = {}, status = 200) {
  const map = new Map(Object.entries({ 'content-type': 'text/html', date: new Date().toUTCString(), ...headers }));
  const response = { body, status, type: 'basic', headers: { get: (name) => map.get(name) ?? null } };
  response.clone = () => ({ ...response });
  return response;
}

function phone(site) {
  const stores = new Map();
  const on = {};
  const asked = [];
  const full = (req) => new URL(typeof req === 'string' ? req : req.url, SITE).href;
  const open = (name) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const files = stores.get(name);
    return {
      match: async (req) => files.get(full(req)),
      put: async (req, response) => void files.set(full(req), response)
    };
  };
  const match = async (req, { cacheName, ignoreSearch } = {}) => {
    for (const [name, files] of stores) {
      if (cacheName && name !== cacheName) continue;
      for (const [url, response] of files)
        if (url === full(req) || (ignoreSearch && url.split('?')[0] === full(req).split('?')[0])) return response;
    }
    return undefined;
  };
  const self = {
    location: new URL(SITE + 'sw.js'),
    addEventListener: (type, fn) => {
      on[type] = fn;
    },
    skipWaiting: () => {},
    clients: { claim: async () => {} }
  };
  const caches = {
    open: async (name) => open(name),
    keys: async () => [...stores.keys()],
    delete: async (name) => stores.delete(name),
    match
  };
  const fetch = async (req, init) => {
    const url = full(req);
    asked.push({ url, cache: init?.cache });
    if (!site.online) throw new TypeError('Failed to fetch');
    return site.answer(url);
  };
  class Response {
    constructor(body, init) {
      Object.assign(this, { body, status: init.status });
    }
  }
  vm.runInNewContext(sw, { self, caches, fetch, Response, console });
  const wait = async (type, event = {}) => {
    const work = [];
    on[type]({ ...event, waitUntil: (promise) => work.push(promise) });
    await Promise.all(work);
  };
  return {
    stores,
    asked,
    start: async () => {
      await wait('install');
      await wait('activate');
    },
    message: (data, ports) => wait('message', { data, ports }),
    get: async (file, mode = 'cors') => {
      let answer;
      const request = { method: 'GET', mode, url: SITE + file, headers: { get: () => null } };
      on.fetch({ request, respondWith: (promise) => (answer = promise) });
      const response = await answer;
      await new Promise((resolve) => setTimeout(resolve, 0));
      return response;
    }
  };
}

const siteOf = () => ({ online: true, answer: (url) => reply(`v${current} ${url}`) });
let current = 0;

test('a returning visitor who is online always gets the newest page, script and data', async () => {
  current = 1;
  const home = siteOf();
  const visitor = phone(home);
  // What the worker of an earlier version left on the phone.
  visitor.stores.set('trainerhub-v3', new Map([[SITE + 'index.html', reply('old page')]]));
  await visitor.start();
  assert.deepEqual([...visitor.stores.keys()], [CACHE_NAME]);

  const files = [
    ['index.html', 'navigate'],
    ['', 'navigate'],
    ['index.html?pilot=acharai', 'navigate'],
    ['frontend/workout-mode.html', 'navigate'],
    ['js/core.js', 'no-cors'],
    ['js/core.js?v=netanya-3', 'no-cors'],
    ['css/app.css', 'no-cors'],
    ['js/catalog.json', 'cors']
  ];
  // The site is deployed twice, the second time with the same sw.js.
  for (current of [2, 3]) {
    for (const [file, mode] of files) {
      visitor.asked.length = 0;
      assert.equal((await visitor.get(file, mode)).body, `v${current} ${SITE}${file}`);
      // Not from the browser's own cache either.
      assert.deepEqual(visitor.asked, [{ url: SITE + file, cache: 'no-cache' }]);
    }
  }
  // No signal: the page as it was last seen, not the one from the install.
  home.online = false;
  assert.equal((await visitor.get('index.html', 'navigate')).body, `v3 ${SITE}index.html`);
  assert.equal((await visitor.get('js/core.js?other=1')).status, 200);
});

test('after one visit to the opening, workout mode and the other pages open with no signal', async () => {
  current = 1;
  const home = siteOf();
  const visitor = phone(home);
  await visitor.start();
  assert.equal(checkReady([...visitor.stores.get(CACHE_NAME).keys()], SITE).ready, true);
  await visitor.message({ type: 'REFRESH_OFFLINE' });
  home.online = false;
  const link = 'frontend/workout-mode.html?exercise=plank';
  assert.equal((await visitor.get(link, 'navigate')).body, `v1 ${SITE}frontend/workout-mode.html`);
  for (const file of [...SHELL, ...EXTRA]) assert.equal((await visitor.get(file.slice(2))).status, 200, file);
  assert.equal((await visitor.get('no-such-file.json')).status, 503);
});

test('a new version drops only the old copies of this site', async () => {
  const visitor = phone(siteOf());
  // The cache storage is shared by every site under swissystem7.github.io, and
  // js/photo-worker.js keeps its 38 MB download in a cache of its own.
  const others = ['melodymath-offline-v118', 'shiramiram-cache-v32', 'photo-ai-a96575d'];
  for (const name of ['trainerhub-v1', 'trainerhub-v3', ...others]) visitor.stores.set(name, new Map());
  await visitor.start();
  assert.deepEqual([...visitor.stores.keys()].sort(), [...others, CACHE_NAME].sort());
});

test('a missing shell file stops the install; a missing extra file does not matter', async () => {
  const without = (gone) => ({
    online: true,
    answer: (url) => (url.endsWith(gone) ? reply('gone', {}, 404) : reply('ok'))
  });
  await assert.rejects(phone(without('js/live-workout.js')).start(), /live-workout/);
  const visitor = phone(without('library.html'));
  await visitor.start();
  await visitor.message({ type: 'REFRESH_OFFLINE' });
  assert.ok(visitor.stores.get(CACHE_NAME).has(SITE + 'weekly.html'));
  assert.ok(!visitor.stores.get(CACHE_NAME).has(SITE + 'library.html'));
});

test('an open page brings the offline copy up to date and gets an answer', async () => {
  current = 1;
  const visitor = phone(siteOf());
  await visitor.start();
  const files = visitor.stores.get(CACHE_NAME);
  const hourAgo = { date: new Date(Date.now() - 3600000).toUTCString() };
  files.set(SITE + 'js/core.js', reply('old', hourAgo));
  files.delete(SITE + 'js/home.js');
  current = 2;
  visitor.asked.length = 0;
  let answered = 0;
  await visitor.message({ type: 'REFRESH_OFFLINE' }, [{ postMessage: () => answered++ }]);
  assert.equal(answered, 1);
  assert.equal(files.get(SITE + 'js/core.js').body, `v2 ${SITE}js/core.js`);
  assert.ok(files.has(SITE + 'js/home.js'));
  // Files fetched a moment ago are not asked for again.
  const again = visitor.asked
    .map(({ url }) => url)
    .filter((url) => CORE.some((file) => new URL(file, SITE).href === url));
  assert.deepEqual(again.sort(), [SITE + 'js/core.js', SITE + 'js/home.js']);
});

test('videos and files over 1 MB are shown but never kept', async () => {
  const kinds = {
    'clip.mp4': { 'content-type': 'video/mp4' },
    'big.json': { 'content-type': 'application/json', 'content-length': String(1024 * 1024 + 1) },
    'poster.jpg': { 'content-type': 'image/jpeg', 'content-length': '60000' }
  };
  const visitor = phone({ online: true, answer: (url) => reply('file', kinds[url.split('/').pop()]) });
  for (const file of Object.keys(kinds)) assert.equal((await visitor.get(file)).body, 'file');
  assert.deepEqual([...visitor.stores.get(CACHE_NAME).keys()], [SITE + 'poster.jpg']);
});

// ---- The pictures of one workout ----

const picture = (name) => `<img src="../assets/posters/${name}.jpg" alt="">`;
const fakeTH = (markup, online = true) => ({
  isOnline: () => online,
  findExercise: (exercise) => (exercise.name === 'לא במאגר' ? null : { id: exercise.name, poster: exercise.name }),
  mediaMarkup: (clip) => markup(clip.id),
  posterUrl: (clip) => clip.poster || '',
  assetUrl: (rel) => '../' + rel,
  esc: (text) => String(text).replaceAll('"', '&quot;')
});
const workoutOf = (...names) => ({ phases: [{ exercises: names.map((name) => ({ name })) }, { name: 'Cool-down' }] });

test('only pictures of this site are saved, each once and 20 at most', () => {
  const { workoutPictures } = offline;
  const video = 'src="https://github.com/x/clip.mp4" poster="../assets/posters/a.jpg"';
  assert.deepEqual(
    workoutPictures(
      workoutOf('א', 'ב', 'לא במאגר'),
      fakeTH(() => `<video ${video}></video>`)
    ),
    ['../assets/posters/a.jpg']
  );
  for (const other of ['https://i.ytimg.com/vi/x/hqdefault.jpg', '//cdn.example/x.jpg', '../clip.mp4', ''])
    assert.deepEqual(
      workoutPictures(
        workoutOf('א'),
        fakeTH(() => `<img src="${other}">`)
      ),
      [],
      other
    );
  const many = Array.from({ length: 30 }, (_, i) => 'p' + i);
  assert.equal(workoutPictures(workoutOf(...many), fakeTH(picture)).length, 20);
  assert.deepEqual(workoutPictures(null, fakeTH(picture)), []);
});

test('saving counts only real pictures, and a full or blocked storage counts none', async (t) => {
  const kept = [];
  const answers = {
    'a.jpg': reply('a', { 'content-type': 'image/jpeg' }),
    'page.jpg': reply('a login page'),
    'gone.jpg': reply('', { 'content-type': 'image/jpeg' }, 404),
    'big.jpg': reply('', { 'content-type': 'image/jpeg', 'content-length': '9999999' })
  };
  t.after(() => {
    delete globalThis.caches;
  });
  t.mock.method(globalThis, 'fetch', async (url) => answers[url] || Promise.reject(new TypeError('offline')));
  globalThis.caches = { open: async (name) => ({ put: async (url) => kept.push([name, url]) }) };
  assert.equal(await offline.savePictures([...Object.keys(answers), 'nowhere.jpg']), 1);
  assert.deepEqual(kept, [[CACHE_NAME, 'a.jpg']]);
  globalThis.caches = { open: () => Promise.reject(new Error('blocked')) };
  assert.equal(await offline.savePictures(['a.jpg']), 0);
});

test('the coach is told what was saved, and that videos need internet', () => {
  const { savedHe } = offline;
  assert.equal(savedHe(5, 5), 'נשמרו 5 תמונות. הסרטונים עצמם צריכים אינטרנט.');
  assert.match(savedHe(1, 1), /^נשמרה תמונה אחת\./);
  assert.match(savedHe(2, 3), /^נשמרו 2 מתוך 3 תמונות\./);
  assert.match(savedHe(0, 3), /לא נשמרו תמונות/);
  assert.match(savedHe(0, 0), /אין תמונות/);
});

test('with no signal the saved picture comes above the exercise text; online nothing changes', () => {
  const { offlinePicture } = offline;
  const clip = { poster: 'assets/posters/ill-a.jpg' };
  assert.equal(offlinePicture(clip, fakeTH(picture)), '');
  assert.match(
    offlinePicture(clip, fakeTH(picture, false)),
    /^<img [^>]*src="\.\.\/assets\/posters\/ill-a\.jpg" alt=""/
  );
  assert.match(offlinePicture(clip, fakeTH(picture, false)), /onerror="this\.remove\(\)"/);
  for (const none of [null, {}]) assert.equal(offlinePicture(none, fakeTH(picture, false)), '');
});

// ---- The badge ----

// Node's own MessageChannel would keep the test run open.
class MessageChannel {
  constructor() {
    this.port1 = {};
    this.port2 = { postMessage: (data) => this.port1.onmessage({ data }) };
  }
}

async function badgeOn({ cached = [], online = true, supported = true, active = true } = {}) {
  const badge = { hidden: true, textContent: '' };
  const navigator = { onLine: online };
  if (supported) {
    const registration = { active: active ? { postMessage: (_, [port]) => port.postMessage('done') } : null };
    navigator.serviceWorker = {
      register: async () => registration,
      ready: active ? Promise.resolve(registration) : new Promise(() => {}),
      getRegistration: async () => registration,
      addEventListener: () => {}
    };
  }
  const caches = { has: async () => true, open: async () => ({ keys: async () => cached.map((url) => ({ url })) }) };
  const window = { location: { href: SITE + 'frontend/workout-mode.html#TH.x' }, addEventListener: () => {} };
  const document = { readyState: 'complete' };
  const sandbox = { window, document, navigator, caches, URL, MessageChannel, setTimeout: () => {} };
  vm.runInNewContext(read('js/offline-ready.js'), sandbox);
  window.THOfflineReady.mountBadge(badge);
  await new Promise((resolve) => setTimeout(resolve, 30));
  return badge;
}

test('the badge says ready only when it is true', async () => {
  const all = CORE.map((file) => new URL(file, SITE).href);
  const ready = { hidden: false, textContent: '✓ מוכן לשטח, עובד גם בלי אינטרנט' };
  const notReady = { hidden: false, textContent: 'פתחו פעם אחת עם אינטרנט כדי להכין לשטח' };
  const silent = { hidden: true, textContent: '' };
  assert.deepEqual(await badgeOn({ cached: all }), ready);
  assert.deepEqual(await badgeOn({ cached: all, online: false }), ready);
  assert.deepEqual(await badgeOn({ cached: all.slice(1), online: false }), notReady);
  assert.deepEqual(await badgeOn({ cached: all, active: false, online: false }), notReady);
  // Still arriving, or a browser that can never keep it.
  assert.deepEqual(await badgeOn({ cached: all.slice(1) }), silent);
  assert.deepEqual(await badgeOn({ cached: all, supported: false }), silent);
});

test('both pages have the badge, and workout mode has the button', () => {
  for (const page of ['index.html', 'frontend/workout-mode.html'])
    assert.match(
      read(page),
      /<p [^>]*id="offlineReady"[^>]*role="status"[^>]*hidden|<p id="offlineReady" role="status" hidden/
    );
  const html = read('frontend/workout-mode.html');
  assert.match(html, /<button type="button"[^>]*id="btnOffline" hidden>הכן את האימון לשטח<\/button>/);
  assert.match(html, /id="offlineSaved" role="status"/);
});
