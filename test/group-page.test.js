'use strict';
// "הקבוצה שלי" (group.html) and the three levels in workout mode: what is wired, in the page itself.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const html = read('group.html');
const script = read('js/group-page.js');

test('group page: every id the script uses is in the page, and every field has a label', () => {
  const ids = new Set([...script.matchAll(/\$\('([\w-]+)'\)/g)].map((m) => m[1]));
  assert.ok(ids.size > 20);
  for (const id of ids) assert.ok(html.includes('id="' + id + '"'), id);
  for (const id of ['sessionDate', 'nickname', 'amount', 'challengePick'])
    assert.ok(html.includes('<label for="' + id + '"'), id);
});

test('group page: names never leave the device, and nicknames are written as text', () => {
  assert.match(html, /נשמר רק במכשיר הזה/);
  assert.doesNotMatch(script, /innerHTML|insertAdjacentHTML/);
  assert.equal([...script.matchAll(/fetch\(/g)].length, 1);
  assert.match(script, /fetch\('content\/group\/challenges\.json'\)/);
  assert.match(script, /wa\.me\/\?text=' \+ encodeURIComponent\(\$\('summary'\)\.textContent\)/);
});

test('group page: linked from the opening and kept for offline use', () => {
  assert.match(read('index.html'), /<li><a href="\.\/group\.html"><b>הקבוצה שלי<\/b>/);
  const sw = read('sw.js');
  for (const file of ['./group.html', './js/group-page.js', './js/group-attendance.js', './content/group/challenges.json'])
    assert.ok(sw.includes("'" + file + "'"), file);
});

test('workout mode: the three levels are a closed card, drawn without restarting the exercise', () => {
  const page = read('frontend/workout-mode.html');
  assert.match(page, /<script src="\.\.\/js\/level-ladder\.js"><\/script>/);
  const start = page.indexOf('function initLevels(');
  const init = page.slice(start, page.indexOf('function renderRest(', start));
  assert.doesNotMatch(init, /renderStep\(/);
  assert.match(page, /open: false, lowImpact: false/);
  for (const list of ['sw.js', 'js/offline-ready.js'])
    for (const file of ['./js/level-ladder.js', './content/group-levels/level-ladder.json'])
      assert.ok(read(list).includes("'" + file + "'"), list + ' ' + file);
});

test('offline panel and group page: every TH function they call is really offered by js/core.js', () => {
  const exported = read('js/core.js').slice(read('js/core.js').lastIndexOf('assetUrl: assetUrl'));
  const used = [read('js/offline-ready.js'), script].flatMap((text) => [...text.matchAll(/\bTH\.(\w+)\(/g)].map((m) => m[1]));
  assert.ok(used.includes('isOnline') && used.includes('copyOrShow'));
  const all = read('js/core.js');
  for (const name of new Set(used)) assert.match(exported + all.slice(all.lastIndexOf('store: { get')), new RegExp('\\b' + name + ': '), name);
});
