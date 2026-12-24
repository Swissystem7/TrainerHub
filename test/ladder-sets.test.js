const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const LadderSets = require('../js/ladder-sets.js');
const SessionBuilder = require('../js/session-builder.js');

test('builds a 1-2-3-4-5 ascending rep ladder with short rests', () => {
  const scheme = LadderSets.buildRepLadderScheme(10, 5);
  assert.deepEqual(scheme.rungs, [1, 2, 3, 4, 5]);
  assert.equal(scheme.schemeLabel, '1-2-3-4-5');
  assert.equal(scheme.rungsCount, 5);
  assert.equal(scheme.submaximal, true);
  assert.equal(scheme.restBetweenRungs.length, 4);
  assert.ok(scheme.restSeconds >= 10 && scheme.restSeconds <= 45);
});

test('adapts ladder scheme safely for low max of 3 reps without failure', () => {
  const scheme = LadderSets.buildRepLadderScheme(3, 5);
  assert.deepEqual(scheme.rungs, [1, 2]);
  assert.equal(scheme.schemeLabel, '1-2');
  assert.ok(scheme.rungs[scheme.rungs.length - 1] < 3);
  assert.equal(scheme.submaximal, true);
  assert.equal(scheme.totalReps, 3);
});

test('calculates exact total reps across different ladder sizes', () => {
  const fiveRung = LadderSets.buildRepLadderScheme(12, 5);
  assert.equal(fiveRung.totalReps, 15);
  assert.equal(
    fiveRung.totalReps,
    fiveRung.rungs.reduce((sum, r) => sum + r, 0)
  );

  const fourRung = LadderSets.buildRepLadderScheme(12, 4);
  assert.deepEqual(fourRung.rungs, [1, 2, 3, 4]);
  assert.equal(fourRung.totalReps, 10);

  const threeRung = LadderSets.buildRepLadderScheme(12, 3);
  assert.deepEqual(threeRung.rungs, [1, 2, 3]);
  assert.equal(threeRung.totalReps, 6);
});

test('integrates with buildSession when useRepLadder is true and handles null input', () => {
  const nullScheme = LadderSets.buildRepLadderScheme(null, null);
  assert.ok(Array.isArray(nullScheme.rungs) && nullScheme.rungs.length > 0);
  assert.equal(nullScheme.totalReps, 15);

  const catalog = [
    { id: 'w1', he: 'חימום', source: 'local', file: 'w1.mp4' },
    { id: 'pullups', he: 'מתח', muscles: ['back'], equipment: ['bar'], source: 'local', file: 'pull.mp4' },
    { id: 'pushups', he: 'שכיבות סמיכה', muscles: ['chest'], equipment: ['none'], source: 'local', file: 'push.mp4' }
  ];
  const res = SessionBuilder.buildSession('אימון גוף מלא 20 דקות', catalog, {
    useRepLadder: true,
    ladderMaxReps: 10
  });
  assert.ok(res.repLadder);
  assert.deepEqual(res.repLadder.rungs, [1, 2, 3, 4, 5]);
  assert.equal(res.workout.repLadder.totalReps, 15);
  const mainExercises = res.workout.phases.find((p) => p.name === 'Main').exercises;
  assert.ok(mainExercises.length > 0);
  assert.equal(mainExercises[0].reps, '1-2-3-4-5');
  assert.equal(mainExercises[0].sets, 5);
  assert.equal(mainExercises[0].rest_seconds, res.repLadder.restSeconds);
});

test('reserves.html exposes repLadderPanel with ladderMaxRepsInput and explicit label', () => {
  const htmlPath = path.join(__dirname, '..', 'reserves.html');
  const html = fs.readFileSync(htmlPath, 'utf8');
  assert.match(html, /id="repLadderPanel"/);
  assert.match(html, /id="ladderMaxRepsInput"/);
  assert.match(html, /<label[^>]*for="ladderMaxRepsInput"/);
  assert.match(html, /js\/ladder-sets\.js/);
});
