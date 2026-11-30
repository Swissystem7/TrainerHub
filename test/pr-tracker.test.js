const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const PR = require('../js/pr-tracker.js');

function makeEntry(sets, doneAt) {
  return {
    sets: sets || [],
    doneAt: doneAt || new Date().toISOString()
  };
}

test('extractPersonalRecords - חישוב שיאי משקל ונפח מהיסטוריה', () => {
  const sessions = [
    makeEntry([
      { exerciseId: 'squat', reps: 5, weightKg: 100 },
      { exerciseId: 'bench', reps: 8, weightKg: 60 }
    ]),
    makeEntry([
      { exerciseId: 'squat', reps: 3, weightKg: 110 },
      { exerciseId: 'squat', reps: 6, weightKg: 105 }
    ]),
    makeEntry([{ exerciseId: 'bench', reps: 5, weightKg: 70 }])
  ];

  const prs = PR.extractPersonalRecords(sessions);

  assert.strictEqual(prs.squat.maxWeightKg, 110);
  assert.strictEqual(prs.squat.maxReps, 6);
  assert.strictEqual(prs.squat.maxSetVolume, 630);
  assert.strictEqual(prs.squat.maxVolume, 630);

  assert.strictEqual(prs.bench.maxWeightKg, 70);
  assert.strictEqual(prs.bench.maxReps, 8);
  assert.strictEqual(prs.bench.maxSetVolume, 480);
  assert.strictEqual(prs.bench.maxVolume, 480);
});

test('detectNewRecords - זיהוי שיא חדש שנשבר', () => {
  const existing = {
    squat: { maxWeightKg: 100, maxReps: 5, maxVolume: 500, doneAt: '2026-10-01T10:00:00.000Z' }
  };

  const currentSession = {
    sets: [{ exerciseId: 'squat', reps: 5, weightKg: 110 }],
    doneAt: '2026-10-15T10:00:00.000Z'
  };

  const result = PR.detectNewRecords(currentSession, existing);

  assert.strictEqual(result.brokenExerciseIds.length, 1);
  assert.strictEqual(result.brokenExerciseIds[0], 'squat');
  assert.strictEqual(result.newRecords.length, 1);
  assert.strictEqual(result.newRecords[0].oldRecord.weightKg, 100);
  assert.strictEqual(result.newRecords[0].newRecord.weightKg, 110);
});

test('detectNewRecords - התנהגות כשאין שיא חדש', () => {
  const existing = {
    squat: { maxWeightKg: 120, maxReps: 5, maxVolume: 600, doneAt: '2026-10-01T10:00:00.000Z' }
  };

  const currentSession = {
    sets: [{ exerciseId: 'squat', reps: 5, weightKg: 100 }],
    doneAt: '2026-10-15T10:00:00.000Z'
  };

  const result = PR.detectNewRecords(currentSession, existing);

  assert.strictEqual(result.brokenExerciseIds.length, 0);
  assert.strictEqual(result.newRecords.length, 0);
});

test('extractPersonalRecords & detectNewRecords - טיפול בהיסטוריה ריקה/null', () => {
  assert.deepStrictEqual(PR.extractPersonalRecords([]), {});
  assert.deepStrictEqual(PR.extractPersonalRecords(null), {});
  assert.deepStrictEqual(PR.extractPersonalRecords(undefined), {});

  const res1 = PR.detectNewRecords(null, {});
  assert.deepStrictEqual(res1.newRecords, []);
  assert.deepStrictEqual(res1.brokenExerciseIds, []);

  const res2 = PR.detectNewRecords({}, null);
  assert.deepStrictEqual(res2.newRecords, []);
  assert.deepStrictEqual(res2.brokenExerciseIds, []);
});

test('קיום הרכיבים ב-journal.html וב-index.html', () => {
  const journalHtml = fs.readFileSync(path.join(__dirname, '..', 'journal.html'), 'utf8');
  const indexHtml = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

  assert.ok(journalHtml.includes('id="personalRecordsCard"'), 'journal.html must contain personalRecordsCard');
  assert.ok(indexHtml.includes('id="latestPrBadge"'), 'index.html must contain latestPrBadge');
  assert.ok(journalHtml.includes('js/pr-tracker.js'), 'journal.html must include js/pr-tracker.js');
  assert.ok(indexHtml.includes('js/pr-tracker.js'), 'index.html must include js/pr-tracker.js');
});
