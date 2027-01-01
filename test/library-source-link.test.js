'use strict';

// Owner-approved option 1 for the library's no-video cards: the face is the
// exercise's own illustration and name, and a third-party row whose clip lives
// at a source gets an honest outgoing watch link to that source - never an
// in-app player, never a "coming soon" promise. Owned rows keep the plain
// no-demonstration label; hosted rows (drivePlayId) never surface Drive.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const TH = require('../js/core.js');

const root = path.join(__dirname, '..');
const read = (p) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));

function load() {
  TH.setMediaManifest(read('videos/media-manifest.json'));
  let merged = TH.mergeCatalogs(
    TH.mergeCatalogs(read('js/catalog.json'), read('videos/drive-catalog.json'), []),
    read('videos/youtube-catalog.json'),
    []
  );
  merged = TH.mergeCatalogs(merged, read('videos/originals-catalog.json'), []);
  TH.setCatalog(merged);
}

function faceOf(e) {
  return TH.mediaMarkup(e, { className: 'ex-media', eager: true });
}

test('every third-party library row with a source id links out to its own source', () => {
  load();
  let linked = 0;
  for (const e of TH.catalogList()) {
    const html = faceOf(e);
    if (!html.includes('th-source-link')) continue;
    linked++;
    assert.doesNotMatch(html, /אין עדיין הדגמה לתרגיל הזה/, e.id);
    assert.doesNotMatch(html, /<iframe|<video|\/embed\/|\/preview/, e.id);
    if (e.youtubeId) {
      assert.ok(html.includes('href="https://www.youtube.com/watch?v=' + e.youtubeId + '"'), e.id);
    } else {
      assert.ok(e.driveId && !e.drivePlayId, e.id + ' links only via a bare driveId');
      assert.ok(html.includes('href="https://drive.google.com/file/d/' + e.driveId + '/view"'), e.id);
    }
    assert.match(html, /target="_blank" rel="noopener"/, e.id);
  }
  // 215 Drive rows + 85 YouTube rows. The 3 OneDrive rows carry a verified
  // hosted copy (drivePlayId) and the 1 local row has no source at all.
  assert.equal(linked, 300);
});

test('the local row with no source keeps an honest face: illustration, name, no link, no promise', () => {
  load();
  const e = TH.catalogList().find((x) => x.he === 'אתגר שתייה');
  assert.ok(e);
  const html = faceOf(e);
  assert.doesNotMatch(html, /th-source-link|יעלה בקרוב/);
  assert.match(html, /assets\/posters\/ill-/);
});

test('an owned row with no playable file keeps the plain label and never links out', () => {
  load();
  const html = TH.mediaMarkup(
    { he: 'בדיקה', source: 'metaai', available: true },
    { className: 'ex-media', eager: true }
  );
  assert.match(html, /אין עדיין הדגמה לתרגיל הזה/);
  assert.doesNotMatch(html, /th-source-link/);
});
