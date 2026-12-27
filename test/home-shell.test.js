'use strict';
// What the opening needs on disk, and that nothing the site has is out of its reach.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const html = read('index.html');
const sw = read('sw.js');
const between = (from, to) => html.slice(html.indexOf(from), html.indexOf(to, html.indexOf(from)));
const hrefs = (markup) => [...markup.matchAll(/href="([^"]+)"/g)].map((m) => m[1].replace(/^\.\//, ''));

test('every page of the old menu, and the legal pages, are under «עוד»', () => {
  const menu = new Set(hrefs(between('<dialog id="hv-menu"', '</dialog>')));
  for (const page of hrefs(between('<nav class="th-nav"', '</nav>'))) assert.ok(menu.has(page), page);
  for (const page of ['site-scan.html', 'pitch.html', 'privacy.html', 'terms.html', '#build', '#paste', '#split', '#templates', '#plan']) assert.ok(menu.has(page), page);
});

test('the service worker keeps every script and style the opening loads, and only files that exist', () => {
  const shell = [...sw.slice(0, sw.indexOf('];')).matchAll(/'\.\/([^']*)'/g)].map((m) => m[1]);
  for (const file of shell) assert.ok(fs.existsSync(path.join(ROOT, file)), file);
  const used = [...html.matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)="(?:\.\/)?((?:js|css)\/[^"]+)"/g)].map((m) => m[1]);
  assert.ok(used.includes('js/home.js') && used.includes('css/home.css'));
  for (const file of used) assert.ok(shell.includes(file), `${file} is not in the offline shell`);
  for (const [, font] of read('css/home.css').matchAll(/url\('\.\.\/([^']+)'\)/g)) assert.ok(shell.includes(font), font);
});

test('the opening loads no font from another server', () => {
  assert.doesNotMatch(html, /fonts\.(googleapis|gstatic)\.com/);
  assert.match(read('assets/fonts/OFL.txt'), /Heebo[\s\S]*Rubik[\s\S]*Secular One/);
});
