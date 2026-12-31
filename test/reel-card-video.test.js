// Exercises an owned original covers play that clip on their library card
// (exercises.html), through the same TH resolution the workout player
// uses. Uncovered exercises keep the frame-preview / coming-soon face.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (p) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const TH = require('../js/core.js');
const Reels = require('../js/reel-library.js');
const exercises = read('data/exercises.json').exercises;

function loadCatalog() {
  TH.setMediaManifest(read('videos/media-manifest.json'));
  let merged = TH.mergeCatalogs(
    TH.mergeCatalogs(read('js/catalog.json'), read('videos/drive-catalog.json'), []),
    read('videos/youtube-catalog.json'),
    []
  );
  merged = TH.mergeCatalogs(merged, read('videos/originals-catalog.json'), []);
  TH.setCatalog(merged);
  globalThis.TH = TH;
}

const esc = (s) => String(s == null ? '' : s);
const covered = exercises.find((ex) => ex.id === 'ig-DetoBxqRI6O'); // ליבה בעזרת קיר — metaai-05-g66
const uncovered = exercises.find((ex) => ex.id === 'ig-DZnFFSvscK_'); // no original covers it

test('a covered exercise card renders the owned clip, not the coming-soon face', () => {
  loadCatalog();
  const html = Reels.exerciseCardHtml(covered, esc);
  assert.ok(html.includes('data-video="file"') || html.includes('data-th-mp4='), 'card carries a real video');
  assert.ok(html.includes('metaai-'), 'the covering original is the one playing');
  assert.ok(!html.includes('אין עדיין הדגמה'), 'no coming-soon face');
  delete globalThis.TH;
});

test('an uncovered exercise card keeps the coming-soon face', () => {
  loadCatalog();
  const html = Reels.exerciseCardHtml(uncovered, esc);
  assert.ok(html.includes('אין עדיין הדגמה לתרגיל הזה'), 'soon face stays');
  assert.ok(!html.includes('data-video="file"'), 'no video');
  delete globalThis.TH;
});

test('without TH (catalog not loaded yet) the card keeps the coming-soon face', () => {
  delete globalThis.TH;
  const html = Reels.exerciseCardHtml(covered, esc);
  assert.ok(html.includes('אין עדיין הדגמה לתרגיל הזה'), 'first paint is unchanged');
  assert.ok(!html.includes('data-video="file"'), 'no video before the catalog lands');
});

test('draft thumbnails never become videos', () => {
  loadCatalog();
  const html = Reels.posterFrameHtml(covered, esc, true);
  assert.ok(!html.includes('data-video="file"'), 'thumb stays a still');
  delete globalThis.TH;
});
