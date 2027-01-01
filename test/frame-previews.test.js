'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const FramePreviews = require('../js/frame-previews.js');
globalThis.THFramePreviews = FramePreviews;
const THReels = require('../js/reel-library.js');

const exercises = require('../data/exercises.json').exercises;
const originals = require('../videos/originals-catalog.json').items;
const gaps = require('../data/original-gaps.json');

function esc(s) {
  return String(s == null ? '' : s);
}

const byId = {};
exercises.forEach((ex) => { byId[ex.id] = ex; });
const originalById = {};
originals.forEach((c) => { originalById[c.id] = c; });
const withheld = new Set((gaps.withheld || []).map((w) => w.clipId));
const coveredByOwnedClip = new Set();
originals.forEach((c) => { (c.covers || []).forEach((id) => coveredByOwnedClip.add(id)); });

// The 36 compilations, classified by content (sets / variation lists /
// combos of several movements), minus the two non-exercise content items
// and the lifestyle montage that the coverage analysis counts as no-match.
function isCompilation(ex) {
  const n = ex.name_he || '';
  if (/\d+\s*(תרגילי|תרגילים|וריאציות)/.test(n)) return true;
  if (n.includes('וריאציות') || n.includes('סירקיט') || n.includes('+')) return true;
  if ((n.match(/,/g) || []).length >= 2) return true;
  if (n.includes(':') && (n.match(/,/g) || []).length >= 1) return true;
  return false;
}
const NOT_COMPILATIONS = new Set(['ig-DeO8oVyADue', 'ig-DdS9ue-knAM', 'ig-Dd3jpQ3t-7Y']);
const EXTRA_COMPILATIONS = new Set(['ig-De4yvaCxfZT', 'ig-DceCjqNtz9d']);
const compilations = exercises.filter((ex) =>
  !coveredByOwnedClip.has(ex.id) &&
  ((isCompilation(ex) && !NOT_COMPILATIONS.has(ex.id)) || EXTRA_COMPILATIONS.has(ex.id)));

test('the compilation set under discussion is exactly 36', () => {
  assert.equal(compilations.length, 36);
});

test('every preview entry is a compilation with a real frame file', () => {
  const ids = Object.keys(FramePreviews.PREVIEWS);
  assert.equal(ids.length, 43);
  // Since the exact-covers wiring, 10 previewed items also have an owned
  // clip; the frame stays their card face until the card renderer plays
  // video, so membership is checked against all compilations, covered or
  // not. The uncovered set above stays the prototype's remaining queue.
  const allCompilations = exercises.filter((ex) =>
    (isCompilation(ex) && !NOT_COMPILATIONS.has(ex.id)) || EXTRA_COMPILATIONS.has(ex.id));
  const compIds = new Set(allCompilations.map((ex) => ex.id));
  ids.forEach((id) => {
    assert.ok(compIds.has(id), id + ' is one of the 47 compilations');
    const p = FramePreviews.PREVIEWS[id];
    const file = path.join(root, p.frame);
    assert.ok(fs.existsSync(file), p.frame + ' exists');
    const buf = fs.readFileSync(file);
    assert.ok(buf.length > 5000, p.frame + ' is a real image, not a stub');
    assert.equal(buf[0], 0xff, p.frame + ' is a JPEG');
    assert.equal(buf[1], 0xd8, p.frame + ' is a JPEG');
  });
});

test('every preview source clip is owned, available and not withheld', () => {
  Object.entries(FramePreviews.PREVIEWS).forEach(([id, p]) => {
    const clip = originalById[p.clipId];
    assert.ok(clip, id + ': source clip ' + p.clipId + ' is in the originals catalog');
    assert.equal(clip.original, true, id + ': source is an owned original');
    assert.equal(clip.available, true, id + ': source clip is available');
    assert.ok(!withheld.has(p.clipId), id + ': source clip is not withheld');
    assert.equal(clip.he, p.clipName, id + ': clip name matches the catalog');
  });
});

test('the only compilations without a frame are the three documented ones', () => {
  const missing = compilations
    .map((ex) => ex.id)
    .filter((id) => !FramePreviews.framePreviewFor(id))
    .sort();
  assert.deepEqual(missing, [
    'ig-DclaHnEtQtJ',
    'ig-Dcv4lAKitq9',
    'ig-DeQzQzyNg8P'
  ]);
});

test('a compilation card with a preview shows the frame and the honest label, and no video player', () => {
  const ex = byId['ig-DfDF7NHBZsM'];
  const html = THReels.exerciseCardHtml(ex, esc);
  assert.match(html, /<img class="th-frame-img" src="assets\/frames\/ig-DfDF7NHBZsM\.jpg"/);
  assert.match(html, /data-frame-preview="metaai-e04-03"/);
  assert.match(html, /הדגמה בתמונה: פריים מתוך «כפיפות בטן בבית»/);
  assert.match(html, /תנועה אחת מהסט\. אין סרטון לפריט המלא\./);
  assert.doesNotMatch(html, /<video/);
  assert.doesNotMatch(html, /צפייה בסרטון/);
  assert.doesNotMatch(html, /data-video="original"/);
});

test('a compilation without a preview keeps the plain coming-soon face', () => {
  const ex = byId['ig-DeQzQzyNg8P'];
  const html = THReels.exerciseCardHtml(ex, esc);
  assert.doesNotMatch(html, /th-frame-img/);
  assert.match(html, /אין עדיין הדגמה לתרגיל הזה/);
});

test('the label never claims the frame is the exercise itself', () => {
  Object.values(FramePreviews.PREVIEWS).forEach((p) => {
    const label = FramePreviews.frameLabel(p);
    assert.match(label, /פריים מתוך/);
    assert.match(label, /תנועה אחת מהסט/);
    assert.match(label, /אין סרטון לפריט המלא/);
  });
});
