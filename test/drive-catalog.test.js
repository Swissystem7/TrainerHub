'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const TH = require('../js/core.js');

const drivePath = path.join(__dirname, '..', 'videos', 'drive-catalog.json');
const localPath = path.join(__dirname, '..', 'js', 'catalog.json');
const drive = JSON.parse(fs.readFileSync(drivePath, 'utf8'));
const local = JSON.parse(fs.readFileSync(localPath, 'utf8'));

const EXCLUDED = [
  '1v2Sn44fJARACuXrqHQD8urj1III1kcq8',
  '1etyFynwf45-Q1bBGcj9KFvq2xgsuo3M3',
  '1aQlzF1RF9QJQfuAnpKOrjsdgFVd69wc2',
  '1o7Bd3tVAKJxEzZ62tA3UsA54DlTiRU9f',
  '1A4DZ5UNFF4Ycusx6tGcFX_TvLIhBOK_G',
  '1ThrEgopvswrbWNM6n-Jrtu3jzP6Vx3MH'
];
const LEVELS = new Set(['beginner', 'intermediate', 'advanced']);
const MUSCLES = new Set(['chest', 'back', 'shoulders', 'biceps', 'triceps', 'legs', 'core']);
const PERSONAL = /aviran|swissa|אבירן|סוויסה|סויסה|avi[\s_-]?ran|^VID[_-]/i;
const REQUIRED = ['id', 'driveId', 'he', 'muscles', 'equipment', 'level', 'source', 'folder', 'available'];

const items = Array.isArray(drive.items) ? drive.items : [];
// Instagram reels hosted only on Drive: no release file, they play through the Drive player.
const DRIVE_REELS = items.filter(function (e) { return e.source === 'drive' && e.available && e.sourceUrl; });
const LEGACY = items.filter(function (e) { return DRIVE_REELS.indexOf(e) === -1; });

test('drive-catalog.json preserves 47 source rows and marks 43 verified OneDrive matches', function () {
  assert.ok(drive && typeof drive === 'object');
  assert.ok(Array.isArray(drive.items));
  assert.equal(LEGACY.length, 47);
  assert.equal(items.length, 47 + DRIVE_REELS.length);
  assert.equal(drive._meta && drive._meta.count, items.length);
  assert.equal(drive._meta && drive._meta.driveReelCount, DRIVE_REELS.length);
  assert.equal(drive._meta && drive._meta.matchedCount, 43);
});

test('every drive item has the published schema and valid enums', function () {
  const missing = [];
  const ids = new Set();
  const driveIds = new Set();
  for (const entry of items) {
    for (const field of REQUIRED) {
      const value = entry[field];
      if (value == null || value === '') missing.push((entry.id || '?') + '.' + field);
    }
    const reel = DRIVE_REELS.indexOf(entry) !== -1;
    if (entry.available && !reel && entry.source !== 'onedrive') missing.push((entry.id || '?') + '.source=' + entry.source);
    if (reel && entry.file) missing.push((entry.id || '?') + '.file must stay empty for a Drive-hosted reel');
    if (entry.available && !reel && !/^https:\/\/github\.com\/Swissystem7\/TrainerHub\/releases\/download\/trainerhub-media-v1\/thv-\d{3}\.mp4$/i.test(entry.file || '')) {
      missing.push((entry.id || '?') + '.file=' + entry.file);
    }
    if (!Array.isArray(entry.muscles) || !entry.muscles.length) missing.push(entry.id + '.muscles');
    if (!Array.isArray(entry.equipment) || !entry.equipment.length) missing.push(entry.id + '.equipment');
    if (!LEVELS.has(entry.level)) missing.push(entry.id + '.level=' + entry.level);
    for (const m of entry.muscles || []) {
      if (!MUSCLES.has(m)) missing.push(entry.id + ' unknown muscle ' + m);
    }
    if (ids.has(entry.id)) missing.push('duplicate id ' + entry.id);
    ids.add(entry.id);
    if (driveIds.has(entry.driveId)) missing.push('duplicate driveId ' + entry.driveId);
    driveIds.add(entry.driveId);
  }
  assert.deepEqual(missing, []);
  assert.equal(LEGACY.filter(function (entry) { return entry.available; }).length, 43);
});

test('anonymous VID_* clips and personal names stay out of the drive catalog', function () {
  const hits = [];
  for (const entry of items) {
    if (EXCLUDED.indexOf(entry.driveId) !== -1) hits.push('excluded id ' + entry.driveId);
    const blob = [entry.id, entry.he, entry.driveId, entry.folder].join(' ');
    if (PERSONAL.test(blob)) hits.push(blob);
  }
  assert.deepEqual(hits, []);
  assert.equal(LEGACY.length, 47);
});

test('mergeCatalogs unifies local + drive behind one lookup, each with source', function () {
  const merged = TH.mergeCatalogs(local, drive, []);
  const keys = Object.keys(merged);
  // Three Instagram reels (thv-069..071) and every Drive-hosted reel have no local twin and add their own rows.
  assert.equal(keys.length, Object.keys(local).length + 3 + DRIVE_REELS.length);
  keys.forEach(function (id) {
    const e = merged[id];
    assert.ok(e.source, id + ' missing source');
    assert.ok(e.he, id + ' missing he');
    assert.ok(Array.isArray(e.muscles) && e.muscles.length, id + ' muscles');
  });
  const drivePlank = items.find(function (e) {
    return e.source === 'onedrive' && e.he === 'פלאנק';
  });
  assert.ok(drivePlank);
  assert.ok(drivePlank.driveId);
  assert.match(drivePlank.file, /trainerhub-media-v1\/thv-\d{3}\.mp4$/);
  assert.equal(TH.drivePreviewUrl(drivePlank.driveId).indexOf('https://drive.google.com/file/d/'), 0);
  TH.setCatalog(merged);
  const found = TH.findExercise({ name: drivePlank.he });
  assert.ok(found);
  assert.equal(TH.hasClip({ name: drivePlank.he }), true);
  assert.equal(TH.playableKind(found), 'file');
});

test('mediaMarkup degrades to exercise text when offline and never embeds an excluded id', function () {
  const entry = {
    id: 'drive_פלאנק', he: 'פלאנק', muscles: ['core'], equipment: ['none'],
    level: 'beginner', source: 'drive', driveId: '1tLFxcQifJQgGYRZD20YQticZ0S4psv2r'
  };
  const online = TH.mediaMarkup(entry, { className: 'ex-media' });
  assert.doesNotMatch(online, /אין עדיין הדגמה לתרגיל הזה/);
  assert.ok(online.includes('href="https://drive.google.com/file/d/' + entry.driveId + '/view"'), 'the only Drive URL is the watch link to the entry\'s own file');
  assert.doesNotMatch(online, /<iframe|youtube\.com|instagram\.com/);
  assert.doesNotMatch(TH.mediaMarkup(entry, { className: 'ex-media', eager: true }), /אין עדיין הדגמה לתרגיל הזה/);
  assert.doesNotMatch(TH.mediaMarkup(entry, { className: 'ex-media', eager: true }), /<iframe/);
  const offline = TH.mediaMarkup(entry, { className: 'ex-media', offline: true });
  assert.doesNotMatch(offline, /<iframe/);
  assert.match(offline, /פלאנק/);
  EXCLUDED.forEach(function (id) {
    assert.equal(online.includes(id), false);
    assert.equal(JSON.stringify(drive).includes(id), false);
  });
});

test('verified OneDrive media plays from the hosted MP4, not a Drive player or the blocked release file', function () {
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'videos/media-manifest.json'), 'utf8'));
  TH.setMediaManifest(manifest);
  const entry = items.find(function (item) { return item.available && item.source === 'onedrive' && item.legacyDriveId; });
  const html = TH.mediaMarkup(entry, { className: 'ex-media' });
  assert.match(html, /<video/);
  assert.ok(html.includes('TrainerHub-media/' + manifest.files[entry.drivePlayId]), entry.id);
  assert.doesNotMatch(html, /trainerhub-media-v1|drive\.google\.com|<iframe/);
  assert.equal(html.includes(entry.legacyDriveId), false);
});
