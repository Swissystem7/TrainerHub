// photo-workout.html in a real browser at phone size.
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

let chromium;
try {
  ({ chromium } = require('playwright'));
} catch (_e) {
  chromium = null;
}
const ROOT = path.join(__dirname, '..');
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.json': 'application/json',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.jpg': 'image/jpeg',
  '.png': 'image/png'
};
const skip = !chromium && 'playwright not installed';

function serve() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/^\/TrainerHub\//, '/'));
      if (!file.startsWith(ROOT) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
        res.writeHead(404);
        return res.end();
      }
      res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => resolve(srv));
  });
}

async function visit(run) {
  const srv = await serve();
  let browser;
  try {
    browser = await chromium.launch();
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      locale: 'he-IL',
      hasTouch: true,
      serviceWorkers: 'block'
    });
    await ctx.route(
      (to) => to.hostname !== '127.0.0.1',
      (route) => route.abort()
    );
    const page = await ctx.newPage();
    const errors = [];
    const sent = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => {
      if (m.type() === 'error' && /TypeError|RangeError/.test(m.text())) errors.push(m.text());
    });
    page.on('request', (r) => {
      if (r.method() !== 'GET') sent.push(r.url());
    });
    // The project address on GitHub Pages, so every path has to be relative.
    await page.goto(`http://127.0.0.1:${srv.address().port}/TrainerHub/photo-workout.html`);
    await page.waitForFunction(() => window.THPhotoWorkout?.state.plan);
    await run({ page, state: (f) => page.evaluate(f) });
    assert.deepEqual(errors, []);
    assert.deepEqual(sent, [], 'nothing is uploaded');
  } finally {
    await browser?.close();
    srv.close();
  }
}

test('a workout that leans on the object waits for the check, and a new object asks again', { skip }, () =>
  visit(async ({ page }) => {
    const running = () => page.locator('#run').isVisible();
    assert.equal(await page.textContent('#oname'), 'ספסל אבן');
    assert.match(await page.textContent('#oktext'), /יציב/);
    assert.equal(await page.isDisabled('#go'), true);
    assert.equal(await page.isDisabled('#live'), true);
    // Not only a greyed button: the start itself refuses.
    await page.evaluate(() => {
      const go = document.getElementById('go');
      go.disabled = false;
      go.click();
      document.getElementById('live').disabled = false;
      document.getElementById('live').click();
    });
    assert.equal(await running(), false);
    assert.match(page.url(), /photo-workout\.html$/);

    await page.check('#ok');
    assert.equal(await page.isDisabled('#go'), false);

    // A different use, a different name and a different object are each a new question.
    await page.click('#kinds >> text=אפשר להרים');
    assert.equal(await page.isChecked('#ok'), false);
    assert.equal(await page.isDisabled('#go'), true);
    await page.check('#ok');
    await page.fill('#oname2', 'שולחן סלון');
    await page.click('#other button');
    assert.equal(await page.isDisabled('#go'), true);
    await page.check('#ok');
    await page.evaluate(() => window.THPhotoWorkout.openSample(1));
    assert.equal(await page.textContent('#oname'), 'גדם עץ');
    assert.equal(await page.isChecked('#ok'), false);
    assert.equal(await page.isDisabled('#go'), true);

    await page.click('#kinds >> text=רק סימון');
    assert.equal(await page.isVisible('#safe'), false, 'nothing to check when it is not touched');
    assert.equal(await page.isDisabled('#go'), false);
  })
);

test('without the object the workout starts at once, and going back asks again', { skip }, () =>
  visit(async ({ page }) => {
    await page.click('#without');
    assert.deepEqual([...new Set(await page.locator('#list .t').allInnerTexts())], ['בלי חפץ']);
    assert.equal(await page.isDisabled('#go'), false);
    await page.click('#without');
    assert.equal(await page.isDisabled('#go'), true);
  })
);

test('finished sets are written to the journal, skipped ones are not', { skip }, () =>
  visit(async ({ page }) => {
    await page.clock.install();
    await page.check('#ok');
    await page.click('#go');
    await page.click('#skip'); // straight to work
    await page.clock.runFor(12_000);
    await page.evaluate(() => window.THPhotoWorkout.frame(0)); // a late frame must not run the drawing backwards
    await page.clock.runFor(19_000);
    assert.match(await page.textContent('#rname'), /שכיבות סמיכה בשיפוע/);
    await page.click('#skip');
    await page.click('#skip'); // work skipped
    await page.click('#stop');
    assert.match(await page.textContent('#savedt'), /סט אחד נרשם ביומן/);
    const log = await page.evaluate(() => TH.store.get(TH.KEYS.clients, [])[0].logs.at(-1));
    assert.equal(log.title, 'אימון מתמונה: ספסל אבן');
    assert.equal(log.sets, 1);
  })
);

test('live workout mode opens with the same exercises and the safety note', { skip }, () =>
  visit(async ({ page }) => {
    await page.check('#ok');
    await page.click('#live');
    await page.waitForURL(/workout-mode\.html/);
    const w = await page.evaluate(() => TH.store.get(TH.KEYS.active, null));
    assert.equal(w.title, 'אימון מתמונה: ספסל אבן');
    assert.match(w.phases[0].exercises[0].notes, /יציב/);
  })
);

test('an own photo works without the download: mark by hand, name it, choose the use', { skip }, () =>
  visit(async ({ page }) => {
    await page.setInputFiles('#file', path.join(ROOT, 'assets', 'photo-samples', 'room.jpg'));
    await page.waitForFunction(() => !window.THPhotoWorkout.state.obj);
    await page.evaluate(() => window.THPhotoWorkout.tapAt(560, 700));
    await page.click('#manual');
    await page.fill('#oname2', 'ארגז חול');
    await page.click('#other button');
    assert.equal(await page.textContent('#oname'), 'ארגז חול');
    // TH-02: an unidentified object is a marker only, so nothing is loaded
    // and the workout can start; the safety gate appears only once the user
    // explicitly calls it a stable surface.
    assert.equal(await page.isDisabled('#go'), false);
    await page.click('#kinds >> text=משטח יציב');
    assert.equal(await page.isDisabled('#go'), true);
    await page.check('#ok');
    assert.equal(await page.isDisabled('#go'), false);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
  })
);

// The recognition files live on their own branch and are pinned by commit. A missing file fails here. No network, or a
// host that turns this machine away for a while, only skips.
async function modelFiles() {
  const code = fs.readFileSync(path.join(ROOT, 'js', 'photo-worker.js'), 'utf8');
  const rev = code.match(/const REV = '([0-9a-f]{40})'/)[1];
  const hosts = [
    `https://cdn.jsdelivr.net/gh/Swissystem7/TrainerHub@${rev}/`,
    `https://raw.githubusercontent.com/Swissystem7/TrainerHub/${rev}/`
  ];
  const out = {};
  for (const name of code.match(/[\w-]+\.bin(?=', \d)/g)) {
    for (const host of hosts) {
      const r = await fetch(host + name).catch(() => null);
      assert.notEqual(r?.status, 404, `${host}${name} is missing`);
      if (r?.ok) out[name] = Buffer.from(await r.arrayBuffer());
      if (r?.ok) break;
    }
    if (!out[name]) return null;
  }
  return out;
}
const cors = { 'access-control-allow-origin': '*' };

test('the recognition runs in the browser: a tapped chair is outlined and sat on', { skip }, async (t) => {
  const files = await modelFiles();
  if (!files) return t.skip('the recognition files could not be reached from here');
  await visit(async ({ page }) => {
    // The first address stays closed, so this is also the way through the second one.
    await page
      .context()
      .route(/raw\.githubusercontent\.com/, (route) =>
        route.fulfill({ body: files[route.request().url().split('/').pop()], headers: cors })
      );
    await page.evaluate(() => window.THPhotoWorkout.openSample(3));
    await page.evaluate(() => window.THPhotoWorkout.tapAt(170, 700));
    await page.click('#auto');
    await page.waitForFunction(() => window.THPhotoWorkout.state.obj, null, { timeout: 180_000 });
    const names = [await page.textContent('#oname'), ...(await page.locator('#cands button').allInnerTexts())];
    assert.ok(
      names.some((n) => /כיסא|כורסה/.test(n)),
      names.join(', ')
    );
    assert.equal(await page.isDisabled('#go'), true);
    await page.fill('#oname2', 'כיסא');
    await page.click('#other button');
    const ids = await page.evaluate(() => window.THPhotoWorkout.state.plan.list.map((ex) => ex.id));
    assert.ok(!ids.includes('stepup'), ids.join(', '));
    assert.match(await page.textContent('#khint'), /לא לעמוד עליו/, 'nobody is told to stand on a chair');
    // A tap on the back of the sofa marks the whole sofa, so the feet are on the floor in front of it.
    await page.evaluate(() => window.THPhotoWorkout.tapAt(640, 515));
    await page.waitForFunction(() => window.THPhotoWorkout.state.obj?.he === 'ספה', null, { timeout: 60_000 });
    const [, top, , bottom] = await page.evaluate(() => window.THPhotoWorkout.state.obj.box);
    assert.ok(bottom - top > 380, `the marking is ${bottom - top} px high`);
    // The download happens once: after a reload the kept copy is used, with both addresses closed.
    await page.context().route(/raw\.githubusercontent\.com/, (route) => route.abort());
    await page.reload();
    await page.waitForFunction(() => window.THPhotoWorkout?.state.plan);
    await page.evaluate(() => window.THPhotoWorkout.openSample(3));
    await page.evaluate(() => window.THPhotoWorkout.tapAt(170, 700));
    await page.click('#auto');
    await page.waitForFunction(() => window.THPhotoWorkout.AI.state !== 'loading', null, { timeout: 180_000 });
    assert.equal(await page.evaluate(() => window.THPhotoWorkout.AI.state), 'ready');
  });
});

test('a changed or missing recognition file is refused, and marking by hand still works', { skip }, () =>
  visit(async ({ page }) => {
    const asked = new Set();
    await page.context().route(/jsdelivr\.net|raw\.githubusercontent\.com/, (route) => {
      asked.add(new URL(route.request().url()).hostname);
      return route.fulfill({ body: Buffer.alloc(1000, 7), headers: cors });
    });
    await page.setInputFiles('#file', path.join(ROOT, 'assets', 'photo-samples', 'room.jpg'));
    await page.waitForFunction(() => !window.THPhotoWorkout.state.obj);
    assert.equal(asked.size, 0, 'nothing is downloaded before the tap on the button');
    await page.evaluate(() => window.THPhotoWorkout.tapAt(560, 700));
    assert.equal(asked.size, 0);
    await page.click('#auto');
    await page.waitForFunction(() => window.THPhotoWorkout.AI.state === 'failed');
    assert.match(await page.evaluate(() => window.THPhotoWorkout.AI.why), /not the expected file/);
    assert.deepEqual([...asked].sort(), ['cdn.jsdelivr.net', 'raw.githubusercontent.com']);
    await page.click('#manual');
    assert.equal(await page.isVisible('#list'), true);
  })
);
