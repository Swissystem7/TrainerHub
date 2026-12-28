// One visit at home, then the park: the server is shut down and workout mode must still run.
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

let chromium;
try {
  ({ chromium } = require('playwright'));
} catch (_) {
  chromium = null;
}
const skip = !chromium && 'playwright not installed';
const ROOT = path.join(__dirname, '..');
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.css': 'text/css',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json'
};
const READY = '✓ מוכן לשטח, עובד גם בלי אינטרנט';
const WORKOUT = {
  title: 'אימון בפארק',
  phases: [{ name: 'Main', exercises: [{ name: 'סקוואט', id: 'squat', sets: 2, reps: 12, rest_seconds: 30 }] }]
};

function serve() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      let file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/^\/TrainerHub\//, '/'));
      if (file.startsWith(ROOT) && fs.existsSync(file) && fs.statSync(file).isDirectory())
        file = path.join(file, 'index.html');
      if (!file.startsWith(ROOT) || !fs.existsSync(file)) {
        res.writeHead(404);
        res.end();
        return;
      }
      res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

test('prepared once at home, a workout runs with no network at 360px', { skip }, async (t) => {
  const server = await serve();
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  const base = `http://127.0.0.1:${server.address().port}/TrainerHub/`;
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const context = await browser.newContext({
    viewport: { width: 360, height: 740 },
    locale: 'he-IL',
    serviceWorkers: 'allow'
  });
  await context.route(
    (to) => to.hostname !== '127.0.0.1',
    (route) => route.abort()
  );
  const page = await context.newPage();
  const ready = () =>
    page.waitForFunction((text) => document.getElementById('offlineReady')?.textContent === text, READY);

  await page.goto(base);
  await ready();
  await page.evaluate((workout) => localStorage.setItem('trainerhub_active_workout', JSON.stringify(workout)), WORKOUT);

  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));

  await page.goto(base + 'frontend/workout-mode.html');
  await ready();
  assert.equal(await page.locator('.exercise-name').innerText(), 'סקוואט');
  await page.click('#btnStartPause');
  await page.click('#btnDone');
  await page.waitForSelector('.next-preview');
  assert.ok((await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, 'sideways scroll');
});
