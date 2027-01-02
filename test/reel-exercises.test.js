'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const root = path.join(__dirname, '..');
const THReels = require('../js/reel-library.js');
const data = JSON.parse(fs.readFileSync(path.join(root, 'data', 'exercises.json'), 'utf8'));
const page = fs.readFileSync(path.join(root, 'exercises.html'), 'utf8');
const weekly = fs.readFileSync(path.join(root, 'weekly.html'), 'utf8');
const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');

function memoryStore() {
  const mem = {};
  return {
    get: function (key, fallback) {
      return Object.prototype.hasOwnProperty.call(mem, key) ? mem[key] : fallback;
    },
    set: function (key, val) {
      mem[key] = val;
      return true;
    }
  };
}

test('the reel library validates and is the union of the reel list and the mapping', function () {
  const result = THReels.validateLibrary(data);
  assert.deepEqual(result.errors, []);
  assert.equal(data.exercises.length, 90);
  data.exercises.forEach(function (ex) { assert.equal(typeof ex.verified, 'boolean', ex.id); });
  data.exercises.filter(function (ex) { return ex.verified; }).forEach(function (ex) {
    assert.match(ex.source_notes, /אומת מול הסרטון/, ex.id);
  });
  assert.ok(data.exercises.some(function (ex) { return ex.id === 'ig-DeO8oVyADue'; }));
  assert.ok(data.exercises.some(function (ex) { return ex.id === 'ig-DdS9ue-knAM'; }));
});

test('reels missing from the mapping stay unclassified', function () {
  ['ig-DdHOFvtKk9z', 'ig-DdI_86lNFfY'].forEach(function (id) {
    const ex = data.exercises.find(function (row) { return row.id === id; });
    assert.ok(ex, id);
    assert.equal(ex.verified, false);
    assert.equal(ex.name_he, 'ריל לא ממוין');
    assert.equal(ex.muscle_group, 'לא ממוין');
    assert.equal(ex.sets_reps, 'לא ממוין');
    assert.equal(ex.sets, null);
    assert.equal(ex.reps, '');
    assert.equal(ex.equipment, '');
    assert.deepEqual(ex.steps_he, []);
    assert.equal(ex.source_title, '');
    assert.match(ex.source_url, /^https:\/\/www\.instagram\.com\/reel\/[^/]+\/$/);
    assert.ok(ex.creator);
  });
});

test('לא מצוין is stored as unknown reps, and a corrected reel replaces it', function () {
  const unknown = data.exercises.filter(function (ex) { return String(ex.source_sets_reps).indexOf('לא מצוין') !== -1; });
  unknown.forEach(function (ex) {
    assert.equal(ex.sets_reps, 'לא ממוין');
    assert.equal(ex.sets, null);
    assert.equal(ex.reps, '');
  });
  const fixed = data.exercises.find(function (ex) { return ex.id === 'ig-DfCxqpMDrS6'; });
  assert.match(fixed.sets_reps, /3x15/);
  assert.equal(String(fixed.source_sets_reps).indexOf('לא מצוין'), -1);
});

test('DfDEp8PRL3f is verified against the reel as a bench core routine', function () {
  const bench = data.exercises.find(function (ex) { return ex.id === 'ig-DfDEp8PRL3f'; });
  assert.ok(bench);
  assert.equal(bench.verified, true);
  assert.equal(bench.creator, 'coachgiress38');
  assert.equal(bench.muscle_group, 'ליבה');
  assert.equal(bench.sets, 3);
  assert.equal(bench.reps, '20');
  assert.match(bench.sets_reps, /3x20/);
  assert.match(bench.equipment, /ספסל/);
  assert.ok(bench.steps_he.length >= 3 && bench.steps_he.length <= 5);
  assert.ok(bench.equipment_tags.indexOf('bench') !== -1);
  assert.equal(bench.source_url, 'https://www.instagram.com/reel/DfDEp8PRL3f/');
});

test('filtering by muscle group and search uses the normalized groups', function () {
  assert.equal(THReels.filterExercises(data.exercises, {}).length, 90);
  const core = THReels.filterExercises(data.exercises, { muscle: 'ליבה' });
  assert.ok(core.some(function (ex) { return ex.id === 'ig-DfDEp8PRL3f'; }));
  assert.ok(core.length > 2);
  const hiit = THReels.filterExercises(data.exercises, { muscle: 'גוף מלא/HIIT' });
  assert.ok(hiit.some(function (ex) { return ex.id === 'ig-DfFxxAruQGT'; }));
  const mixed = data.exercises.find(function (ex) { return ex.id === 'ig-De4yvaCxfZT'; });
  assert.equal(mixed.muscle_group, 'חזה');
  assert.equal(mixed.secondary_group, 'רגליים/ישבן');
  assert.ok(THReels.filterExercises(data.exercises, { muscle: 'רגליים/ישבן' }).some(function (ex) { return ex.id === mixed.id; }));
  const unknown = THReels.filterExercises(data.exercises, { muscle: 'לא ממוין' });
  assert.deepEqual(unknown.map(function (ex) { return ex.id; }).sort(), ['ig-DdHOFvtKk9z', 'ig-DdI_86lNFfY']);
  const found = THReels.filterExercises(data.exercises, { query: 'ספסל', muscle: 'ליבה' });
  assert.ok(found.some(function (ex) { return ex.creator === 'coachgiress38'; }));
  assert.equal(THReels.filterExercises(data.exercises, { query: 'אין-כזה-תרגיל' }).length, 0);
});

test('a workout can be built, prescribed, saved, and placed on the weekly plan', function () {
  const bench = data.exercises.find(function (ex) { return ex.id === 'ig-DfDEp8PRL3f'; });
  const bear = data.exercises.find(function (ex) { return ex.id === 'ig-DfFxxAruQGT'; });
  let draft = THReels.addToDraft(THReels.emptyDraft('ליבה'), bench);
  draft = THReels.addToDraft(draft, bench);
  assert.equal(draft.items.length, 1);
  draft = THReels.addToDraft(draft, bear);
  draft = THReels.updateDraftItem(draft, bench.id, { sets: 5, reps: '20' });
  draft = THReels.moveDraftItem(draft, bear.id, -1);
  assert.equal(draft.items[0].exerciseId, bear.id);
  assert.equal(draft.items[1].sets, 5);
  assert.equal(draft.items[1].reps, '20');

  const store = memoryStore();
  const workout = THReels.draftToWorkout(draft, { title: 'אימון ספסל', id: 'rw_test' });
  THReels.upsertWorkout(workout, store);
  THReels.upsertWorkout(Object.assign({}, workout, { title: 'אימון ספסל מעודכן' }), store);
  const saved = THReels.loadWorkouts(store);
  assert.equal(saved.length, 1);
  assert.equal(saved[0].title, 'אימון ספסל מעודכן');

  const program = THReels.toDailyProgram(saved);
  assert.equal(program.dailyWorkouts.length, 1);
  assert.equal(program.dailyWorkouts[0].day, 1);
  assert.equal(program.dailyWorkouts[0].exercises[1].name, bench.name_he);
  assert.equal(program.dailyWorkouts[0].exercises[1].sets, 5);
  assert.equal(program.dailyWorkouts[0].exercises[1].reps, '20');

  const phases = THReels.toPhasesWorkout(saved[0]);
  assert.equal(phases.phases[1].name, 'Main');
  assert.equal(phases.phases[1].exercises.length, 2);
  assert.match(phases.phases[1].exercises[1].notes, /coachgiress38/);
  assert.match(phases.phases[1].exercises[1].notes, /DfDEp8PRL3f/);

  THReels.saveDraft(draft, store);
  assert.equal(THReels.loadDraft(store).items.length, 2);
  assert.equal(THReels.clearDraft(store).items.length, 0);
  assert.equal(THReels.removeWorkout('rw_test', store).length, 0);
});

test('posters use assets/posters/<reel_id> and exercises group by muscle', function () {
  const bench = data.exercises.find(function (ex) { return ex.id === 'ig-DfDEp8PRL3f'; });
  const src = THReels.posterSources(bench);
  assert.equal(src.primary, 'assets/posters/DfDEp8PRL3f.jpg');
  assert.equal(src.secondary, '');
  // No file is shipped for this reel. Guessing .png then .jpg was two 404s.
  assert.equal(THReels.posterSources({ id: 'ig-DdHOFvtKk9z', poster: '' }).primary, '');
  assert.equal(THReels.posterSources({ id: 'ig-DdHOFvtKk9z', poster: '' }).secondary, '');
  assert.equal(THReels.posterSources({ id: 'ig-X', poster: 'assets/posters/custom.jpg' }).primary, 'assets/posters/custom.jpg');
  const html = THReels.posterFrameHtml(Object.assign({}, bench, { _index: 2 }), function (s) { return String(s); });
  assert.match(html, /אין עדיין הדגמה לתרגיל הזה/);
  // Library video-slots change: an item with a real poster on file shows
  // that poster in its (still coming-soon) slot instead of the bare icon
  // face. Poster-less items keep the poster-fallback face (pinned in
  // library-poster-and-search.test.js).
  assert.ok(html.includes('<img class="th-poster-img" src="assets/posters/DfDEp8PRL3f.jpg"'), 'slot shows the real poster');
  assert.match(html, /muscle-badge/);
  assert.match(html, />02</);
  ['De_zG55tsgJ', 'DfCCPegA5tj', 'DfCmQ2uOLpM', 'DfCxqpMDrS6'].forEach(function (code) {
    const ex = data.exercises.find(function (row) { return row.id === 'ig-' + code; });
    assert.equal(ex.poster, 'assets/posters/' + code + '.jpg');
    assert.equal(ex.poster_uncertain, false);
  });
  const flagged = Object.assign({}, bench, { poster_uncertain: true });
  assert.match(THReels.exerciseCardHtml(flagged, function (s) { return String(s); }), /איור לא ודאי/);
  const groups = THReels.groupByMuscle([
    { id: 'a', muscle_group: 'חזה' },
    { id: 'b', muscle_group: 'ליבה' },
    { id: 'c', muscle_group: 'ליבה' }
  ]);
  assert.deepEqual(groups.map(function (section) { return section.muscle; }), ['ליבה', 'חזה']);
  assert.equal(groups[0].exercises.length, 2);
  const draft = THReels.addToDraft(THReels.addToDraft(THReels.emptyDraft(), bench), data.exercises.find(function (ex) { return ex.id === 'ig-DfFxxAruQGT'; }));
  const moved = THReels.moveDraftInSection(draft, bench.id, 1);
  assert.equal(moved.items[0].exerciseId, bench.id);
});

test('exercise cards keep the exercise and do not link to the reel', function () {
  const bench = data.exercises.find(function (ex) { return ex.id === 'ig-DfDEp8PRL3f'; });
  const html = THReels.exerciseCardHtml(bench, function (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  });
  assert.doesNotMatch(html, /instagram\.com|href=/);
  assert.match(html, /אין עדיין הדגמה לתרגיל הזה/);
  assert.match(html, /נוגעים ביד בכתף/);
  assert.doesNotMatch(html, /לא מאומת/);
  assert.match(html, /data-add="ig-DfDEp8PRL3f"/);
});

test('a reel with no source title cannot grow invented details', function () {
  const copy = JSON.parse(JSON.stringify(data));
  const bare = copy.exercises.find(function (ex) { return ex.id === 'ig-DdHOFvtKk9z'; });
  bare.muscle_group = 'חזה';
  bare.name_he = 'לחיצת חזה';
  const result = THReels.validateLibrary(copy);
  assert.equal(result.ok, false);
  assert.ok(result.errors.some(function (line) { return /muscle_group|name_he/.test(line); }));
});

test('the library page is a Hebrew RTL browser over the JSON file', function () {
  assert.match(page, /lang="he"/);
  assert.match(page, /dir="rtl"/);
  assert.match(page, /fetch\('\.\/data\/exercises\.json'/);
  assert.match(page, /id="q"/);
  assert.match(page, /for="q"/);
  assert.match(page, /id="muscle"/);
  assert.match(page, /for="muscle"/);
  assert.match(page, /id="workoutTitle"/);
  assert.match(page, /for="workoutTitle"/);
  assert.match(page, /id="saveWorkout"/);
  assert.match(page, /id="useInWeekly"/);
  assert.match(page, /weekly\.html#reel-plan/);
  assert.match(page, /THReels\.filterExercises/);
  assert.match(page, /data-add/);
  THReels.MUSCLE_GROUPS.forEach(function (group) {
    assert.ok(page.includes('value="' + group + '"'), group);
  });
});

test('the weekly builder can show a saved reel workout', function () {
  assert.match(weekly, /id="savedReelCard"/);
  assert.match(weekly, /id="useSavedReelBtn"/);
  assert.match(weekly, /js\/reel-library\.js/);
  assert.match(weekly, /reel-plan/);
  assert.match(weekly, /toDailyProgram/);
  assert.match(weekly, /exercises\.html/);
});

test('the README documents how to append an exercise', function () {
  assert.match(readme, /## איך מוסיפים תרגיל/);
  assert.match(readme, /data\/exercises\.json/);
  ['id', 'name_he', 'muscle_group', 'sets_reps', 'equipment', 'steps_he', 'source_url', 'creator', 'poster'].forEach(function (field) {
    assert.match(readme, new RegExp('`' + field + '`'));
  });
  assert.match(readme, /node scripts\/validate-exercises\.js/);
  assert.match(readme, /python scripts\/validate_exercises\.py/);
  assert.match(readme, /לא ממוין/);
});

// The command is python3 on Linux. On Windows python3 is often only a link to the
// Store (exit 9009), and the real interpreter is python or py.
function pythonCommand() {
  return ['python3', 'python', 'py'].find(function (command) {
    const probe = spawnSync(command, ['-c', 'import sys; print(sys.version_info[0])'], { encoding: 'utf8' });
    return probe.status === 0 && probe.stdout.trim() === '3';
  });
}

test('the node and python validators both accept the seed file', function () {
  const node = spawnSync(process.execPath, ['scripts/validate-exercises.js'], { cwd: root, encoding: 'utf8' });
  assert.equal(node.status, 0, node.stderr);
  assert.match(node.stdout, /90 exercises/);
  const python = pythonCommand();
  assert.ok(python, 'Python 3 is needed for scripts/validate_exercises.py');
  const py = spawnSync(python, ['scripts/validate_exercises.py'], { cwd: root, encoding: 'utf8' });
  assert.equal(py.status, 0, py.stderr || py.stdout);
  assert.match(py.stdout, /90 exercises/);
});

test('verified exercises carry steps, safety, difficulty and same-group alternatives', function () {
  const byId = {};
  data.exercises.forEach(function (ex) { byId[ex.id] = ex; });
  data.exercises.filter(function (ex) { return ex.verified; }).forEach(function (ex) {
    assert.ok(ex.steps_he.length >= 3 && ex.steps_he.length <= 5, ex.id);
    assert.ok(typeof ex.safety_he === 'string' && ex.safety_he.trim(), ex.id);
    assert.ok([1, 2, 3].indexOf(ex.difficulty) !== -1, ex.id);
    assert.ok(Array.isArray(ex.alternatives) && ex.alternatives.length <= 2, ex.id);
    ex.alternatives.forEach(function (alt) {
      assert.ok(byId[alt], alt);
      assert.equal(byId[alt].muscle_group, ex.muscle_group);
    });
  });
  const copy = JSON.parse(JSON.stringify(data));
  const one = copy.exercises.find(function (ex) { return ex.verified; });
  if (one) {
    one.difficulty = 7;
    one.alternatives = ['ig-nope'];
    const result = THReels.validateLibrary(copy);
    assert.ok(result.errors.some(function (line) { return /difficulty/.test(line); }));
    assert.ok(result.errors.some(function (line) { return /alternatives/.test(line); }));
  }
});

test('the exercise card shows steps, safety and difficulty', function () {
  const ex = { id: 'ig-X', name_he: 'תרגיל', muscle_group: 'חזה', sets_reps: '3x10', steps_he: ['שלב א', 'שלב ב', 'שלב ג'],
    safety_he: 'גב ישר', difficulty: 2, verified: true, source_url: 'https://www.instagram.com/reel/X/', creator: 'c', poster: '' };
  const html = THReels.exerciseCardHtml(ex, function (s) { return String(s); });
  assert.match(html, /<ol class="steps"><li>שלב א<\/li>/);
  assert.match(html, /בטיחות:<\/strong> גב ישר/);
  assert.match(html, /רמת קושי: בינוני/);
  assert.match(html, /מאומת/);
});
