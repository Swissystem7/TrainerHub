'use strict';

// Every one of the 90 library items gets a video slot on its card: a real
// playable clip when an owned original covers it, otherwise an honestly
// marked empty slot carrying the item's real poster and its name — never
// an invented video link. data/video-missing.json is the exact list of
// items still waiting for a video, recomputed here from the live catalog
// resolution so the file cannot drift from the data.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const readJson = (p) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const exercises = readJson('data/exercises.json').exercises;
const missingFile = readJson('data/video-missing.json');

// Serve the repo's own JSON files to core.js, exactly what loadCatalog
// fetches in the browser.
function stubFetch() {
  globalThis.fetch = async (url) => {
    const rel = String(url).replace(/^https?:\/\/[^/]+/, '').replace(/^\.?\//, '');
    const p = path.join(root, rel);
    if (fs.existsSync(p)) {
      return { ok: true, json: async () => readJson(rel), text: async () => fs.readFileSync(p, 'utf8') };
    }
    return { ok: false, json: async () => null, text: async () => '' };
  };
}

let TH;
let Reels;
const hasVideo = new Map();

test.before(async () => {
  stubFetch();
  TH = require('../js/core.js');
  await TH.loadCatalog();
  globalThis.TH = TH;
  Reels = require('../js/reel-library.js');
  for (const ex of exercises) {
    let entry = null;
    let html = '';
    try { entry = TH.findExercise({ id: ex.id, name: ex.name_he }); } catch (e) { entry = null; }
    if (entry) {
      try { html = TH.mediaMarkup(entry, { className: 'ex-media' }); } catch (e) { html = ''; }
    }
    hasVideo.set(ex.id, !!(html && (html.includes('data-video="file"') || html.includes('data-th-mp4='))));
  }
});

const esc = (s) => String(s == null ? '' : s);

test('video-missing.json lists exactly the items the live resolution leaves without a video', () => {
  const computedMissing = exercises.filter((ex) => !hasVideo.get(ex.id)).map((ex) => ex.id).sort();
  const filedMissing = missingFile.missing.map((m) => m.id).sort();
  assert.deepEqual(filedMissing, computedMissing);
  assert.equal(missingFile.total_items, exercises.length);
  assert.equal(missingFile.missing_count, computedMissing.length);
  assert.equal(missingFile.with_video, exercises.length - computedMissing.length);
  for (const m of missingFile.missing) {
    const ex = exercises.find((e) => e.id === m.id);
    assert.equal(m.name_he, ex.name_he, m.id + ' name matches the catalog');
    assert.equal(m.poster, ex.poster || '', m.id + ' poster matches the catalog');
  }
});

test('every library card renders a video slot; covered items play, missing items show their real poster and name', () => {
  for (const ex of exercises) {
    const html = Reels.exerciseCardHtml(ex, esc);
    assert.ok(html.includes('poster-frame'), ex.id + ': card has a media slot');
    if (hasVideo.get(ex.id)) {
      assert.ok(html.includes('data-video="file"') || html.includes('data-th-mp4='), ex.id + ': covered item plays a real clip');
      assert.ok(!html.includes('אין עדיין הדגמה'), ex.id + ': covered item has no coming-soon face');
    } else {
      assert.ok(html.includes('data-video="coming-soon"'), ex.id + ': missing item slot is marked coming-soon');
      assert.ok(html.includes('אין עדיין הדגמה לתרגיל הזה'), ex.id + ': missing item slot says so honestly');
      assert.ok(!html.includes('data-video="file"') && !html.includes('data-th-mp4='), ex.id + ': no invented video');
      if (ex.poster) {
        assert.ok(html.includes('<img class="th-poster-img" src="' + ex.poster + '"'), ex.id + ': slot shows the item real poster');
        assert.ok(html.includes(ex.name_he), ex.id + ': slot is titled with the item name');
      }
    }
  }
});
