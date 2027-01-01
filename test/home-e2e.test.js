'use strict';
// The opening of index.html in a real browser, at both addresses the site has:
// https://trainerhub-eta.vercel.app/ and https://swissystem7.github.io/TrainerHub/.
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

let chromium;
try { ({ chromium } = require('playwright')); } catch (_e) { chromium = null; }
const ROOT = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const skip = !chromium && 'playwright not installed';

function serve() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      let file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/^\/TrainerHub\//, '/'));
      if (file.startsWith(ROOT) && fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
      if (!file.startsWith(ROOT) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => resolve(srv));
  });
}

async function visit({ url = '/', wide = false, serviceWorkers = 'block', init } = {}, run) {
  const srv = await serve();
  const base = `http://127.0.0.1:${srv.address().port}`;
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ viewport: wide ? { width: 1280, height: 800 } : { width: 390, height: 844 }, locale: 'he-IL', serviceWorkers });
    await ctx.route((to) => to.hostname !== '127.0.0.1', (route) => route.abort());
    if (init) await ctx.addInitScript(init);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(base + url);
    await page.waitForSelector('#hv-plan li', { state: 'attached' });
    const text = (id) => page.locator(`#hv-${id}`).innerText();
    await run({ page, base, text, ctx, srv });
    assert.deepEqual(errors, []);
    const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(extra <= 0, `sideways overflow ${extra}`);
  } finally {
    await browser.close();
    srv.close();
  }
}
const words = (page) => page.locator('#hv-say button').allInnerTexts();

test('the first screen already runs a workout, and tapping a word changes it', { skip }, () =>
  visit({}, async ({ page, text }) => {
    assert.deepEqual(await words(page), ['גוף מלא', 'לבניית שריר', '20 דקות', 'עם מתח', 'לבד']);
    assert.equal(await page.locator('main.wrap').isVisible(), false);
    assert.equal(await page.locator('h1:visible').count(), 1);

    await page.click('[data-w="focus"]');
    await page.click('#hv-opts [data-v="רגליים"]');
    await page.click('[data-w="min"]');
    await page.click('#hv-opts [data-v="30"]');
    await page.click('[data-w="gear"]');
    await page.click('#hv-opts [data-v="none"]');
    await page.click('[data-w="people"]');
    await page.click('#hv-opts [data-v="8"]');
    await page.click('#hv-opts [data-d="-1"]');
    assert.deepEqual(await words(page), ['רגליים', 'לבניית שריר', '30 דקות', 'בלי ציוד', 'ל־7 חניכים']);
    assert.match(await text('planT'), /תרגילים, 30 דקות$/);
    assert.match(await text('grp'), /7 חניכים/);
    // the builder made it, so its card says the same
    const card = await page.locator('#result').textContent();
    assert.match(card, /חניכים: 7/);
    assert.match(card, /זמן: 30 דקות/);
  }));

test('a request in your own words fills the sentence', { skip }, () =>
  visit({}, async ({ page }) => {
    await page.click('#hv-freeBtn');
    await page.fill('#hv-ftext', 'כוח גב 45 דקות ל-12 חניכים בלי ציוד');
    await page.press('#hv-ftext', 'Enter');
    assert.deepEqual(await words(page), ['גב', 'לכוח ותפקוד', '45 דקות', 'בלי ציוד', 'ל־12 חניכים']);
  }));

test('a live session is written to the journal, with how hard it was', { skip }, () =>
  visit({ url: '/TrainerHub/' }, async ({ page, text }) => {
    await page.click('#hv-go');
    assert.equal(await text('phase'), 'חימום');
    assert.equal(await page.locator('#hv-nav').isVisible(), false);
    await page.click('#hv-lvSkip');
    assert.match(await text('phase'), /^סט 1 מתוך/);
    await page.click('#hv-lvPause');
    assert.equal(await text('phase'), 'בהפסקה');
    await page.click('#hv-lvPause');
    // a third of a 30 second set
    await page.waitForFunction(() => Number(document.getElementById('hv-big').textContent) >= 5, null, { timeout: 30000 });
    await page.click('#hv-lvSkip');
    assert.equal(await text('phase'), 'מנוחה');
    await page.keyboard.press('Escape');
    assert.match(await text('shB'), /דקה אחת, תרגיל אחד, סט אחד/);
    assert.match(await text('shB'), /נרשם ביומן, במכשיר הזה/);
    await page.click('[data-rpe="4"]');
    const clients = await page.evaluate(() => TH.store.get(TH.KEYS.clients, []));
    assert.equal(clients.length, 1);
    assert.equal(clients[0].logs.length, 1);
    const { sets, exercises, skipped, rpe } = clients[0].logs[0];
    assert.deepEqual({ sets, exercises, skipped, rpe }, { sets: 1, exercises: 1, skipped: 0, rpe: 4 });
    await page.click('#hv-sheet a');
    await page.waitForURL(/\/TrainerHub\/journal\.html$/);
    await page.waitForFunction(() => /אימון גוף מלא/.test(document.querySelector('main').innerText));
  }));

test('leaving before a set is done writes nothing, and a blocked storage is said out loud', { skip }, () =>
  visit({ init: () => { Storage.prototype.setItem = () => { throw new Error('blocked'); }; } }, async ({ page, text }) => {
    await page.click('#hv-go');
    await page.click('#hv-lvEnd');
    assert.match(await page.locator('#hv-toast').textContent(), /לא נרשם ביומן/);
    assert.equal(await page.locator('#hv-sheet').isVisible(), false);
    await page.click('#hv-go');
    await page.click('#hv-lvSkip');
    await page.waitForFunction(() => Number(document.getElementById('hv-big').textContent) >= 5, null, { timeout: 30000 });
    await page.click('#hv-lvEnd');
    assert.match(await text('shB'), /הדפדפן חוסם שמירה/);
    assert.equal(await page.locator('[data-rpe]').count(), 0);
  }));

test('pasted, saved and coach-sent workouts reach the stage', { skip }, () =>
  visit({ url: '/#paste' }, async ({ page, text }) => {
    assert.equal(await page.locator('.hv-train').isVisible(), false);
    await page.fill('#ingestText', '3 סבבים: 40 שניות פלאנק, 15 שכיבות סמיכה <b>, דקה מנוחה');
    await page.click('#ingestForm button[type="submit"]');
    await page.click('#tab-prompt'); // the templates sit beside the request form
    await page.click('#saveTemplateBtn');
    await page.click('.hv-back a');
    assert.match(await text('say'), /אימון שנקלט/);
    const names = await page.locator('#hv-plan strong').allInnerTexts();
    assert.ok(names.some((n) => n.includes('פלאנק')) && names.length === 2, names.join());
    assert.equal(await page.locator('#hv-plan strong b').count(), 0);

    await page.click('[data-new]'); // back to a workout from the sentence
    assert.equal((await words(page)).length, 5);
    await page.click('#hv-more');
    await page.click('#hv-menu a[href="#templates"]');
    await page.click('#customTemplatesList button >> nth=0');
    await page.click('.hv-back a');
    assert.match(await text('notice'), /נטענה תבנית אישית/);

    const query = await page.evaluate(() => THPlanLinkCodec.encodePlanToQuery({ title: 'תוכנית של דנה', phases: [{ name: 'Main', exercises: [{ id: 'push_up', name: 'שכיבות סמיכה', sets: 3, reps: '10', rest_seconds: 45 }] }] }));
    await page.goto(`${page.url().split('#')[0]}?${query}`);
    await page.waitForSelector('[data-new]');
    assert.match(await text('say'), /תוכנית של דנה/);
    assert.equal(await text('notice'), 'נטענה תוכנית ממאמן');
    assert.match(await text('exRx'), /3 × 10 · מנוחה 45 שנ׳/);
  }));

test('the builder options change the workout on the stage', { skip }, () =>
  visit({ url: '/#build' }, async ({ page }) => {
    const gear = () => page.evaluate(() => window.lastBuilt.workout.phases.flatMap((p) => p.exercises)
      .flatMap((e) => TH.findExercise(e)?.equipment || []).filter((g) => g !== 'none'));
    await page.evaluate(() => document.addEventListener('th:built', (e) => { window.lastBuilt = e.detail; }));
    await page.click('#convertToBodyweightBtn');
    assert.equal(await page.locator('#bodyweightStatus').textContent(), 'מצב גוף בלבד מופעל');
    assert.equal(await page.evaluate(() => window.lastBuilt.workout.bodyweightOnly), true);
    assert.equal(await page.locator('#startBtn').count(), 1);
    await page.click('#convertToBodyweightBtn');
    assert.equal(await page.evaluate(() => window.lastBuilt.workout.bodyweightOnly), undefined);
    assert.ok((await gear()).includes('bar'));
    await page.locator('#tempGearOverridePanel input[value="bar"]').check();
    assert.ok(!(await gear()).includes('bar'));
    await page.click('.hv-back a');
    const shown = await page.locator('#hv-plan strong').allInnerTexts();
    assert.equal(shown.length, await page.evaluate(() => window.lastBuilt.workout.phases.flatMap((p) => p.exercises).length));
    // a pasted workout is converted as it is, and comes back whole
    await page.goto(`${page.url().split('#')[0]}#paste`);
    await page.fill('#ingestText', '3x10 לחיצת חזה עם מוט');
    await page.click('#ingestForm button[type="submit"]');
    const names = () => page.evaluate(() => window.lastBuilt.workout.phases.flatMap((p) => p.exercises).map((e) => e.name).join());
    const before = await names();
    await page.click('#tab-prompt');
    await page.click('#convertToBodyweightBtn');
    assert.equal(await page.evaluate(() => window.lastBuilt.workout.bodyweightOnly), true);
    await page.click('#convertToBodyweightBtn');
    assert.equal(await names(), before);
  }));

test('sending: the gate without a code, a link and a QR with one', { skip }, () =>
  visit({ wide: true }, async ({ page, text }) => {
    await page.click('#hv-share');
    assert.match(await text('shB'), /קוד גישה/);
    await page.click('#hv-sheet [data-shut]');
    await page.goto(`${page.url().split('#')[0]}?pilot=acharai`);
    await page.waitForSelector('#hv-plan li');
    await page.click('#hv-share');
    assert.equal(await page.locator('#hv-shB svg').count(), 1);
    await page.evaluate(() => { navigator.clipboard.writeText = (t) => { window.copied = t; return Promise.resolve(); }; });
    await page.click('#hv-copy');
    assert.match(await page.evaluate(() => window.copied), /\/frontend\/workout-mode\.html#TH\./);
  }));

test('the exercise list: search, muscle, more, and a clip in the page', { skip }, () =>
  visit({ url: '/#moves', wide: true }, async ({ page, text }) => {
    const rows = page.locator('#hv-mlist li');
    assert.equal(await rows.count(), 30);
    await page.click('#hv-mMore');
    assert.equal(await rows.count(), 60);
    await page.click('#hv-musPick [data-m="arms"]');
    assert.equal(await page.locator('#hv-musPick [aria-pressed="true"]').innerText(), 'ידיים');
    await page.click('#hv-musPick [data-m=""]');
    await page.fill('#hv-q', 'שכיבות סמיכה');
    assert.match(await rows.first().innerText(), /שכיבות סמיכה/);
    await rows.nth(1).locator('button').click();
    assert.equal(await text('mName'), await rows.nth(1).locator('strong').innerText());
    await page.fill('#hv-q', 'אין תרגיל כזה בכלל');
    assert.match(await text('count'), /לא נמצא/);
    assert.equal(await page.locator('#hv-mshow').isVisible(), false);
    await page.fill('#hv-q', 'מטפס הרים');
    await page.click('#hv-mVid');
    assert.equal(await page.locator('#hv-shB video, #hv-shB iframe, #hv-shB button').count() > 0, true);
    await page.click('#hv-sheet [data-shut]');
    await page.waitForFunction(() => !document.getElementById('hv-shB').innerHTML);
  }));

test('the four doors and «עוד» lead to pages that exist, from the site under /TrainerHub/ too', { skip }, () =>
  visit({ url: '/TrainerHub/' }, async ({ page, base }) => {
    const links = await page.locator('#hv a').evaluateAll((all) => all.map((a) => a.href.split('#')[0]));
    for (const link of new Set(links)) {
      assert.ok(link.startsWith(`${base}/TrainerHub/`), link);
      assert.equal((await fetch(link)).status, 200, link);
    }
    // the full workout mode opens with the workout that is on the stage
    const title = await page.evaluate(() => document.querySelector('#result h2').textContent);
    await page.click('#hv-more');
    await page.click('#hv-menu a[href*="workout-mode"]');
    await page.waitForURL(/workout-mode/);
    assert.equal(await page.evaluate(() => TH.store.get(TH.KEYS.active).title), title);
    await page.goto(`${base}/TrainerHub/frontend/`);
    assert.deepEqual(await page.locator('.th-tabs a').evaluateAll((all) => all.map((a) => a.href.replace(/^.*\/TrainerHub\//, ''))), ['', '#moves', 'weekly.html', 'journal.html']);
    await page.goto(`${base}/TrainerHub/weekly.html`);
    assert.equal(await page.locator('.th-tabs [aria-current]').innerText(), 'שבוע');
    await page.click('.th-tabs a >> nth=1');
    await page.waitForSelector('#hv-mlist li');
  }));

test('after one visit the opening builds and draws a workout with no network', { skip }, () =>
  visit({ url: '/TrainerHub/', serviceWorkers: 'allow' }, async ({ page, srv, text }) => {
    await page.evaluate(async () => { await navigator.serviceWorker.ready; });
    await page.waitForFunction(async () => Boolean(await caches.match('./js/home.js')));
    srv.closeAllConnections();
    await new Promise((resolve) => srv.close(resolve));
    await page.reload();
    await page.waitForSelector('#hv-plan li');
    await page.click('[data-w="focus"]');
    await page.click('#hv-opts [data-v="בטן"]');
    assert.match(await text('planT'), /תרגיל/);
    assert.equal(await page.evaluate(() => document.fonts.check('27px "Secular One"', 'אימון')), true);
  }));

test('walking every stage to the end is not called leaving early (TH-04)', { skip }, () =>
  visit({}, async ({ page }) => {
    await page.click('#hv-go');
    // press «לשלב הבא» straight through every stage without waiting a set out
    for (let n = 0; n < 80; n++) {
      const said = (await page.locator('#hv-toast').textContent().catch(() => '')) || '';
      if (said.trim()) break;
      if (await page.locator('#hv-sheet').isVisible().catch(() => false)) break;
      await page.click('#hv-lvSkip');
    }
    const toastText = await page.locator('#hv-toast').textContent();
    assert.doesNotMatch(toastText, /יצאת לפני שנגמר סט/);
    assert.match(toastText, /אף סט לא נספר/);
    assert.match(toastText, /לא נרשם ביומן/);
    const clients = await page.evaluate(() => TH.store.get(TH.KEYS.clients, []));
    assert.equal((clients[0] && clients[0].logs || []).length, 0);
  }));
