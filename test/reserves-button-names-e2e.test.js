// WCAG 2.5.3: a button's accessible name holds the words written on it, so that voice
// control («לחץ על אימון א׳») finds it.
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
  '.json': 'application/json',
  '.css': 'text/css'
};

test('reserves.html: every button is named by the words on it', {
  skip: !chromium && 'playwright not installed'
}, async (t) => {
  const srv = http.createServer((req, res) => {
    const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory())
      return res.writeHead(404).end();
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise((resolve) => srv.listen(0, '127.0.0.1', resolve));
  t.after(() => srv.close());
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const context = await browser.newContext({ viewport: { width: 375, height: 780 }, serviceWorkers: 'block' });
  await context.route(
    (url) => url.hostname !== '127.0.0.1',
    (route) => route.abort()
  );
  const page = await context.newPage();
  await page.goto('http://127.0.0.1:' + srv.address().port + '/reserves.html');
  const chip = page.locator('button[data-week="1"][data-day="1"]');
  await chip.waitFor();

  const wrong = () =>
    page.evaluate(() => {
      const words = (text) =>
        text
          .replace(/[^\p{L}\p{N}\s]/gu, '')
          .replace(/\s+/g, ' ')
          .trim();
      return [...document.querySelectorAll('button[aria-label]')]
        .filter((button) => !words(button.getAttribute('aria-label')).includes(words(button.textContent)))
        .map((button) => button.textContent.trim() + ' | ' + button.getAttribute('aria-label'));
    });
  assert.deepEqual(await wrong(), []);
  assert.equal(await chip.getAttribute('aria-label'), 'שבוע 1 אימון א׳, סמן כהושלם');
  await chip.click();
  assert.equal(await chip.getAttribute('aria-label'), 'שבוע 1 אימון א׳, הושלם');
  assert.deepEqual(await wrong(), []);
});
