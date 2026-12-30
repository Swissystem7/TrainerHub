// Meta AI originals replace third-party players. Existing exercise ids stay.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const TH = require('../js/core.js');

const root = path.join(__dirname, '..');
const read = (p) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const originals = read('videos/originals-catalog.json');
const manifest = read('videos/media-manifest.json');
const THIRD =
  /youtube\.com|youtu\.be|instagram\.com|facebook\.com|tiktok\.com|drive\.google\.com|i\.ytimg\.com|<iframe/;

function load() {
  TH.setMediaManifest(manifest);
  let merged = TH.mergeCatalogs(
    TH.mergeCatalogs(read('js/catalog.json'), read('videos/drive-catalog.json'), []),
    read('videos/youtube-catalog.json'),
    []
  );
  merged = TH.mergeCatalogs(merged, originals, []);
  TH.setCatalog(merged);
}

test('published originals are catalog exercises with a hosted mp4', () => {
  load();
  const withheld = originals.items.filter((clip) => clip.available === false);
  // each shows a different movement from its name (docs/ORIGINAL_COVERAGE.md), so it must not play anywhere
  assert.deepEqual(
    withheld.map((clip) => clip.code).sort(),
    ['04-07', '05-06', '05-G01', '06-03', '07-09', 'E01-03', 'E01-05', 'E02-01', 'E02-03', 'E03-04', 'E03-11']
  );
  withheld.forEach((clip) => {
    assert.deepEqual(clip.covers, [], clip.code);
    assert.ok(!TH.catalogList().some((row) => row.id === clip.id), clip.code + ' is still listed');
  });
  const restored = {
    'E01-06': 'פתיחת חזה וכתפיים בעמידה',
    '05-08': 'אימון בטן 3 דקות',
    'E04-09': 'ליבה של מתאבק',
    'E04-10': 'אלכסונים עם משקולת',
    '07-06': 'תחנות עם קונוסים',
    '07-HIIT-10': 'ריצת שאטל'
  };
  Object.keys(restored).forEach((code) => {
    const clip = originals.items.find((item) => item.code === code);
    assert.equal(clip.he, restored[code], code);
    assert.deepEqual(clip.covers, [], code);
    assert.ok(TH.catalog[clip.id], code);
    assert.equal(manifest.files[clip.id] != null, true, code);
  });
  const published = originals.items.filter((clip) => clip.available !== false);
  assert.equal(published.length, 96);
  published.forEach((clip) => {
    assert.equal(manifest.files[clip.id], clip.folder && manifest.files[clip.id]);
    assert.match(manifest.files[clip.mediaId], new RegExp('/' + clip.mediaId + '\\.mp4$'));
    const row = TH.catalog[clip.id];
    assert.equal(row.he, clip.he, clip.id);
    assert.equal(row.original, true, clip.id);
    assert.deepEqual(row.muscles, clip.muscles);
    const html = TH.mediaMarkup(row, { className: 'ex-media', eager: true });
    assert.ok(
      html.includes('src="https://swissystem7.github.io/TrainerHub-media/' + manifest.files[clip.mediaId] + '"')
    );
    assert.doesNotMatch(html, THIRD);
  });
});

test('every match id plays an original and keeps its id', () => {
  load();
  const ids = new Set();
  originals.items.forEach((clip) => {
    clip.covers.forEach((id) => {
      ids.add(id);
    });
  });
  assert.equal(ids.size, 53);
  ids.forEach((id) => {
    const found = TH.findExercise({ id: id, name: id });
    assert.equal(found.id, id, id);
    const html = TH.mediaMarkup(found, { className: 'ex-media', eager: true });
    assert.match(html, /metaai-[a-z0-9-]+\.mp4/, id);
    assert.match(html, /<video/, id);
    assert.doesNotMatch(html, THIRD, id);
  });
});

test('unmapped ids return to the coming-soon placeholder', () => {
  load();
  ['front_raise', 'yt_military_press', 'glute_bridge', 'yt_cable_face_pull', 'dumbbell_bench'].forEach((id) => {
    const found = TH.findExercise({ id: id });
    const html = TH.mediaMarkup(
      found || { id: id, he: id, source: 'youtube', youtubeId: 'xxxxxxxxxxx', thirdParty: true },
      { className: 'ex-media', eager: true }
    );
    assert.match(html, /אין עדיין הדגמה לתרגיל הזה/, id);
    assert.doesNotMatch(html, /metaai-/, id);
    assert.doesNotMatch(html, THIRD, id);
  });
  // 'superman' used to pass this test only because the hidden error fallback
  // inside <video> markup carried the old promise text; it is in fact mapped
  // to an owned hosted mp4, so it plays - and promises nothing.
  const superman = TH.mediaMarkup(TH.findExercise({ id: 'superman' }), { className: 'ex-media', eager: true });
  assert.match(superman, /<video/);
  assert.doesNotMatch(superman, /יעלה בקרוב/);
  assert.doesNotMatch(superman, THIRD);
  const db = TH.mediaMarkup(TH.findExercise({ id: 'yt_db_shoulder_press' }), { className: 'ex-media', eager: true });
  assert.match(db, /metaai-e01-01\.mp4/);
});

test('an exercise with no original shows a placeholder and no third-party URL', () => {
  load();
  const row = TH.catalog.yt_hamstring_lunge || TH.catalogList().find((e) => e.source === 'youtube' && e.thirdParty);
  assert.ok(row);
  const html = TH.mediaMarkup(row, { className: 'ex-media', eager: true });
  assert.match(html, /אין עדיין הדגמה לתרגיל הזה/);
  assert.doesNotMatch(html, THIRD);
  assert.equal(TH.isPlayable(row), true);
});

test('the seven library reels matched from stock play their owned clip', () => {
  load();
  const matched = {
    'ig-DecQ9KKC296': 'metaai-e02-06',
    'ig-Ddt-A9oS8lU': 'metaai-e04-07',
    'ig-DdthU1EtHnN': 'metaai-e04-08',
    'ig-DdmPI6hoXNT': 'metaai-e02-11',
    'ig-DcsZNbkoKlJ': 'metaai-07-hiit-09',
    'ig-De7tDGlN9a9': 'metaai-04-04',
    'ig-DdHOFvtKk9z': 'metaai-05-07'
  };
  Object.entries(matched).forEach(([reelId, clipId]) => {
    const clip = originals.items.find((item) => item.id === clipId);
    assert.ok(clip.covers.includes(reelId), clipId + ' covers ' + reelId);
    const found = TH.findExercise({ id: reelId, name: reelId });
    assert.equal(found.id, reelId, reelId);
    const html = TH.mediaMarkup(found, { className: 'ex-media', eager: true });
    assert.match(html, new RegExp(clipId + '\\.mp4'), reelId);
    assert.match(html, /<video/, reelId);
    assert.doesNotMatch(html, THIRD, reelId);
  });
});
