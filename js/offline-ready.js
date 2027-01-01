// «מוכן לשטח»: is everything a workout needs already on this phone? The service
// worker (sw.js) keeps the files; this module only reads its cache, shows the
// badge, and saves the pictures of one workout. Nothing here reads a video.
((root) => {
  // The same name and list as APP_SHELL_FILES in sw.js, checked by test/offline-ready.test.js.
  const CACHE_NAME = 'trainerhub-v4';
  const CORE = [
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
  const MAX_PICTURES = 20;
  const MAX_BYTES = 1024 * 1024;
  const READY_HE = '✓ מוכן לשטח, עובד גם בלי אינטרנט';
  const NOT_READY_HE = 'פתחו פעם אחת עם אינטרנט כדי להכין לשטח';

  // The site root, also when the page is in /frontend/.
  function siteRoot() {
    const here = root.location ? String(root.location.href).split(/[?#]/)[0] : 'https://trainerhub.invalid/';
    return new URL(/\/frontend\/[^/]*$/.test(here) ? '../' : './', here).href;
  }

  // cachedUrls: what the cache holds, full or relative to the site root.
  function checkReady(cachedUrls, base) {
    const from = base || siteRoot();
    const plain = (url) => new URL(url, from).href.split(/[?#]/)[0];
    const cached = new Set((cachedUrls || []).map(plain));
    const missing = CORE.filter((file) => !cached.has(plain(file)));
    return { ready: missing.length === 0, missing };
  }

  // The pictures workout mode itself shows for these exercises: each once, 20 at
  // most, only files of this site.
  function workoutPictures(workout, TH) {
    const found = new Set();
    for (const phase of workout?.phases || []) {
      for (const exercise of phase.exercises || []) {
        const clip = exercise && TH.findExercise(exercise);
        const markup = clip ? TH.mediaMarkup(clip, { className: 'ex-media' }) : '';
        const picture = / (?:poster|src)="([^":?#]+\.(?:jpe?g|png|webp))"/i.exec(markup);
        if (picture && !picture[1].startsWith('//')) found.add(picture[1]);
      }
    }
    return [...found].slice(0, MAX_PICTURES);
  }

  async function savePicture(cache, url) {
    const response = await fetch(url);
    const isPicture = /^image\//i.test(response.headers.get('content-type') || '');
    if (response.status !== 200 || !isPicture || Number(response.headers.get('content-length')) > MAX_BYTES) {
      throw new Error('Not saved: ' + url);
    }
    await cache.put(url, response);
  }

  // How many of the pictures are now on the phone.
  async function savePictures(urls) {
    try {
      const cache = await caches.open(CACHE_NAME);
      const results = await Promise.allSettled(urls.slice(0, MAX_PICTURES).map((url) => savePicture(cache, url)));
      return results.filter((result) => result.status === 'fulfilled').length;
    } catch (_) {
      return 0;
    }
  }

  function savedHe(saved, total) {
    const videos = ' הסרטונים עצמם צריכים אינטרנט.';
    if (total === 0) return 'אין תמונות לתרגילים באימון הזה. פרטי התרגילים מוצגים גם בלי אינטרנט.';
    if (saved === 0) return 'לא נשמרו תמונות. בדקו את החיבור ונסו שוב.';
    if (saved < total) return 'נשמרו ' + saved + ' מתוך ' + total + ' תמונות.' + videos;
    return (saved === 1 ? 'נשמרה תמונה אחת.' : 'נשמרו ' + saved + ' תמונות.') + videos;
  }

  // The saved picture above the exercise text when there is no internet. A picture
  // that was not saved removes itself and the text stays.
  function offlinePicture(clip, TH) {
    const poster = clip && !TH.isOnline() ? TH.posterUrl(clip) : '';
    if (!poster) return '';
    return '<img class="ex-media" src="' + TH.esc(TH.assetUrl(poster)) + '" alt="" onerror="this.remove()">';
  }

  async function isReady() {
    try {
      const registration = await navigator.serviceWorker.getRegistration(siteRoot());
      if (!registration?.active || !(await caches.has(CACHE_NAME))) return false;
      const saved = await (await caches.open(CACHE_NAME)).keys();
      return checkReady(saved.map((request) => request.url)).ready;
    } catch (_) {
      return false;
    }
  }

  // Registers the worker, has it bring the offline copy up to date, and waits for that.
  async function refresh() {
    await navigator.serviceWorker.register(siteRoot() + 'sw.js');
    const { active } = await navigator.serviceWorker.ready;
    if (navigator.onLine === false) return;
    await new Promise((resolve) => {
      const channel = new MessageChannel();
      channel.port1.onmessage = resolve;
      active.postMessage({ type: 'REFRESH_OFFLINE' }, [channel.port2]);
    });
  }

  // A browser without a service worker can never be ready, so there the badge stays hidden.
  function mountBadge(badge) {
    if (!badge || !('serviceWorker' in navigator) || typeof caches === 'undefined') return;
    let waited = false;
    const draw = async () => {
      const ready = await isReady();
      // While the files are still coming in there is nothing true to say yet.
      if (!ready && !waited && navigator.onLine !== false) return;
      const text = ready ? READY_HE : NOT_READY_HE;
      if (badge.textContent !== text) badge.textContent = text;
      badge.hidden = false;
    };
    const start = () => {
      setTimeout(() => {
        waited = true;
        draw();
      }, 20000);
      refresh().then(draw, draw);
    };
    draw();
    navigator.serviceWorker.addEventListener('controllerchange', () => refresh().then(draw, draw));
    root.addEventListener('offline', draw);
    root.addEventListener('online', () => refresh().then(draw, draw));
    if (document.readyState === 'complete') start();
    else root.addEventListener('load', start);
  }

  function mountPrepare(button, status, workout, TH) {
    if (!button || !status || typeof caches === 'undefined') return;
    const draw = () => {
      button.hidden = !TH.isOnline();
    };
    draw();
    root.addEventListener('online', draw);
    root.addEventListener('offline', draw);
    button.addEventListener('click', async () => {
      button.disabled = true;
      status.textContent = 'שומרים את תמונות האימון…';
      const pictures = workoutPictures(workout, TH);
      status.textContent = savedHe(await savePictures(pictures), pictures.length);
      button.disabled = false;
    });
  }

  const api = {
    CACHE_NAME,
    CORE,
    MAX_PICTURES,
    READY_HE,
    NOT_READY_HE,
    checkReady,
    workoutPictures,
    savePictures,
    savedHe,
    offlinePicture,
    mountBadge,
    mountPrepare
  };
  root.THOfflineReady = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
