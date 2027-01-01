// v2: the v1 worker served every cached file first and never refreshed it, so a
// phone that opened the app once kept that day's code and video catalog
// (old Drive ids, missing clips). Bumping the name makes activate drop v1.
// v3: the opening screen (js/home.js) and everything it needs to build a workout
// offline is in the shell, not only what the last visit happened to fetch.
// v4: workout mode is in the shell too, and every other page follows after it, so
// a workout prepared at home runs in a park with no signal.
const CACHE_NAME = 'trainerhub-v4';
// All of these must arrive or the install fails. js/offline-ready.js keeps the
// same name and list for the «מוכן לשטח» badge (test/offline-ready.test.js compares).
const APP_SHELL_FILES = [
  './',
  './index.html',
  './reserves.html',
  './journal.html',
  './exercises.html',
  './js/core.js',
  './js/analytics.js',
  './js/session-builder.js',
  './js/journal-storage.js',
  './js/session-tracker.js',
  './css/app.css',
  './css/home.css',
  './assets/fonts/secular-one-hebrew-400-normal.woff2',
  './assets/fonts/secular-one-latin-400-normal.woff2',
  './assets/fonts/heebo-hebrew.woff2',
  './assets/fonts/heebo-latin.woff2',
  './assets/fonts/rubik-hebrew.woff2',
  './assets/fonts/rubik-latin.woff2',
  './assets/fonts/rubik-digits-wght-normal.woff2',
  './js/home-view.js',
  './js/figure.js',
  './js/home-plan.js',
  './js/home.js',
  './js/th-nav.js',
  './js/sentry-init.js',
  './js/pilot.js',
  './js/infer.js',
  './js/analyzer.js',
  './js/prompt-parser.js',
  './js/adaptation-engine.js',
  './js/warmup-generator.js',
  './js/library-profile-filter.js',
  './js/bodyweight-converter.js',
  './js/pr-tracker.js',
  './js/muscle-balance.js',
  './js/rules-with-sources.js',
  './js/ingest.js',
  './js/superset-builder.js',
  './js/whatsapp-share.js',
  './js/plan-link-codec.js',
  './js/live-tempo-cue.js',
  './js/custom-templates.js',
  './js/gym-availability.js',
  './js/express-workout.js',
  './js/catalog.json',
  './videos/drive-catalog.json',
  './videos/youtube-catalog.json',
  './videos/originals-catalog.json',
  './data/drive_videos.json',
  './videos/media-manifest.json',
  './frontend/workout-mode.html',
  './js/tempo-volume.js',
  './js/live-workout.js',
  './js/joint-prep.js',
  './js/frame-previews.js',
  './js/reel-library.js',
  './js/live-media-panel.js',
  './js/interval-clock.js',
  './js/session-rpe.js',
  './js/breath-pacer.js',
  './js/offline-ready.js',
  './js/level-ladder.js',
  './content/group-levels/level-ladder.json',
  './manifest.webmanifest'
];
// Best effort, after the shell: the other pages and their data. No videos.
const EXTRA_FILES = [
  './booklet.html',
  './group.html',
  './library.html',
  './manage.html',
  './offer.html',
  './photo-workout.html',
  './pitch.html',
  './privacy.html',
  './scan.html',
  './site-scan.html',
  './terms.html',
  './weekly.html',
  './workout-print.html',
  './frontend/',
  './frontend/index.html',
  './frontend/netanya-opening.js',
  './frontend/parse-workout.js',
  './frontend/saved-workouts.js',
  './js/balance-mobility.js',
  './js/benchmark-checkin.js',
  './js/booklet.js',
  './js/coach-profiles.js',
  './js/contact.js',
  './js/couch-to-3k.js',
  './js/group-attendance.js',
  './js/group-page.js',
  './js/group-scoreboard.js',
  './js/journal-search.js',
  './js/ladder-sets.js',
  './js/mesocycle-advisor.js',
  './js/natural-workout-flow.js',
  './js/photo-moves.js',
  './js/photo-plan.js',
  './js/photo-worker.js',
  './js/photo-workout.js',
  './js/profile.js',
  './js/progression-engine.js',
  './js/ready-workouts.js',
  './js/reserves-planner.js',
  './js/reserves-track.js',
  './js/scan-match.js',
  './js/site-plan.js',
  './js/site-profile.js',
  './js/site-scan.js',
  './js/ready-workouts.json',
  './data/exercises.json',
  './data/photo-objects.json',
  './content/adaptation-templates.json',
  './content/booklet/team-safety-file.json',
  './content/group/challenges.json',
  './content/reserves/miluim-track.json'
];
// Every site under swissystem7.github.io shares one cache storage, and js/photo-worker.js
// keeps its download in a cache of its own: only this worker's old versions are dropped.
const OLD_CACHES = /^trainerhub-/;
const MAX_BYTES = 1024 * 1024;
const MINUTE = 60 * 1000;

function header(response, name) {
  return response?.headers && typeof response.headers.get === 'function' ? response.headers.get(name) : null;
}

// Videos and anything over 1 MB never take up the phone's storage.
function isSmall(response) {
  return (
    !/^(video|audio)\//i.test(header(response, 'content-type') || '') &&
    !(Number(header(response, 'content-length')) > MAX_BYTES)
  );
}

// 'no-cache' asks the server whether the browser's copy is still the newest one, so
// neither the shell nor a page is ever taken from the browser's own cache unasked.
async function store(cache, file) {
  const response = await fetch(file, { cache: 'no-cache' });
  if (!response || response.status !== 200 || !isSmall(response)) throw new Error('Not cached: ' + file);
  await cache.put(file, response);
}

async function storeOld(cache, file, maxAge) {
  const saved = Date.parse(header(await cache.match(file), 'date') || '');
  if (!(Date.now() - saved < maxAge)) await store(cache, file);
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => Promise.all(APP_SHELL_FILES.map((file) => store(cache, file))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) =>
        Promise.all(
          cacheNames.map((name) => {
            if (name !== CACHE_NAME && OLD_CACHES.test(name)) {
              return caches.delete(name);
            }
            return null;
          })
        )
      )
      .then(() => self.clients.claim())
  );
});

// Network first: online, every request goes to the network and the fresh copy
// replaces the cached one, so a deploy (new clips, fixed video ids) reaches the
// phone on the next load. The cache only answers when the network fails
// (offline), which keeps the offline workout loop working.
// The site's own pages, scripts, styles and data also skip the browser's HTTP cache
// (GitHub Pages lets it keep a page for 10 minutes), so new pages never run old code.
function fromNetwork(req) {
  const own = self.location && req.url.startsWith(self.location.origin + '/');
  if (own && req.mode === 'navigate') {
    return fetch(req.url, { cache: 'no-cache', credentials: 'same-origin', redirect: 'manual' });
  }
  if (own && /\.(html|js|css|json|webmanifest)$/.test(req.url.split(/[?#]/)[0])) {
    return fetch(req, { cache: 'no-cache' });
  }
  return fetch(req);
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') {
    return;
  }
  // Byte-range requests (video seeking) go straight to the network.
  if (req.headers && typeof req.headers.get === 'function' && req.headers.get('range')) {
    return;
  }

  event.respondWith(
    fromNetwork(req)
      .then((networkResponse) => {
        if (
          networkResponse &&
          networkResponse.status === 200 &&
          (networkResponse.type === 'basic' || networkResponse.type === 'cors') &&
          isSmall(networkResponse)
        ) {
          const responseToCache = networkResponse.clone();
          // A full disk must not turn into an error: the page already has its answer.
          caches
            .open(CACHE_NAME)
            .then((cache) => cache.put(req, responseToCache))
            .catch(() => {});
        }
        return networkResponse;
      })
      .catch(async () => {
        const only = { cacheName: CACHE_NAME };
        const cached = (await caches.match(req, only)) || (await caches.match(req, { ...only, ignoreSearch: true }));
        if (cached) return cached;
        if (req.mode === 'navigate') {
          const fallbackNav = (await caches.match('./index.html', only)) || (await caches.match('index.html', only));
          if (fallbackNav) return fallbackNav;
        }
        return new Response('Offline fallback', {
          status: 503,
          statusText: 'Service Unavailable',
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      })
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  // An open page asks for this when it is online: the offline copy then matches the
  // site as it is now, and a file the phone dropped comes back. It is answered once
  // the shell is in; the other pages follow.
  if (event.data && event.data.type === 'REFRESH_OFFLINE') {
    event.waitUntil(
      caches.open(CACHE_NAME).then(async (cache) => {
        await Promise.allSettled(APP_SHELL_FILES.map((file) => storeOld(cache, file, 10 * MINUTE)));
        event.ports?.[0]?.postMessage('done');
        await Promise.allSettled(EXTRA_FILES.map((file) => storeOld(cache, file, 24 * 60 * MINUTE)));
      })
    );
  }
});
