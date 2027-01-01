'use strict';

// TH-03: an exercise with no playable video must not be promised one.
// The fallback shows the exercise's own illustration; a third-party row whose
// clip lives at a source gets an honest outgoing link to that source instead
// of a label (owner-approved option 1), and owned rows keep the plain label.
// The future promise ("יעלה בקרוב") stays banned in every markup path.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const TH = require('../js/core.js');

const root = path.join(__dirname, '..');
const read = function (p) { return JSON.parse(fs.readFileSync(path.join(root, p), 'utf8')); };
const merged = TH.mergeCatalogs(
  TH.mergeCatalogs(read('js/catalog.json'), read('videos/drive-catalog.json'), []),
  read('videos/youtube-catalog.json'),
  []
);
const entries = Object.values(merged);

// The four exercises the QA report caught in the full-body workout's live mode.
const TH03 = ['הרמת רגליים בתלייה עם הטיית אגן', 'דיפס על מוט ישר', 'פיסטול סקוואט באחיזה במוט', 'דיפס בסיוע גומייה על מקבילים'];

test('the four TH-03 exercises show their illustration and an honest label, not a promise', () => {
  for (const name of TH03) {
    const entry = entries.find((e) => e.he === name);
    assert.ok(entry, name + ' is in the catalog');
    const html = TH.mediaMarkup(entry, { className: 'ex-media', eager: true });
    assert.doesNotMatch(html, /יעלה בקרוב/, name);
    assert.doesNotMatch(html, /אין עדיין הדגמה לתרגיל הזה/, name);
    assert.ok(html.includes('href="https://drive.google.com/file/d/' + entry.driveId + '/view"'), name + ' links out to its Drive source');
    assert.doesNotMatch(html, /<iframe|<video/, name);
    // The visual is the entry's own poster: its illustration, or — for the
    // one of the four that PR #787 wired to a code-drawn animation — that
    // animation's poster (its illustration is kept in originalPoster).
    assert.ok(
      html.includes('th-facade-thumb') && html.includes(entry.poster),
      name + ' keeps its own poster as the visual'
    );
  }
});

test('no catalog entry renders the coming-soon promise anywhere', () => {
  for (const entry of entries) {
    const html = TH.mediaMarkup(entry, { className: 'ex-media', eager: true });
    assert.doesNotMatch(html, /יעלה בקרוב/, entry.he || entry.id);
  }
  const panel = fs.readFileSync(path.join(root, 'js', 'live-media-panel.js'), 'utf8');
  assert.doesNotMatch(panel, /יעלה בקרוב/);
  assert.match(panel, /אין עדיין הדגמה לתרגיל הזה/);
});
