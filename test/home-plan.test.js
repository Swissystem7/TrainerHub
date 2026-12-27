'use strict';
// The opening's timeline and what a finished session leaves in the journal.
const test = require('node:test');
const assert = require('node:assert/strict');
const Plan = require('../js/home-plan.js');
const View = require('../js/home-view.js');

const WORKOUT = {
  title: 'כוח קצר',
  phases: [
    { name: 'Warm-up', exercises: [{ id: 'warmup', name: 'חימום', sets: 1, duration_seconds: 180 }] },
    { name: 'Main', exercises: [
      { id: 'a', name: 'סקוואט', sets: 2, reps: '8-12', rest_seconds: 60 },
      { id: 'b', name: 'פלאנק', sets: 3, duration_seconds: 40, notes: 'חסר סרטון · עד כשל' }
    ] },
    { name: 'Cool-down', exercises: [{ id: 'c', name: 'מתיחות', sets: 1, duration_seconds: 60 }] }
  ]
};
const plan = Plan.timeline(WORKOUT, (ex) => ({ muscles: ex.id === 'a' ? ['legs'] : ['core'] }));

test('sets and rests follow each other, at three seconds a rep', () => {
  assert.deepEqual(plan.parts.map((p) => [p.kind, p.from, p.len]), [
    ['ease', 0, 180], ['set', 180, 30], ['rest', 210, 60], ['set', 270, 30], ['rest', 300, 60],
    ['set', 360, 40], ['set', 400, 40], ['set', 440, 40], ['ease', 480, 60]
  ]);
  assert.equal(plan.total, 540);
  assert.deepEqual(plan.steps.map((s) => s.kind), ['warm', 'main', 'main', 'cool']);
  assert.deepEqual(plan.steps.map((s) => s.muscles), [[], ['legs'], ['core'], []]);
  assert.deepEqual(plan.steps.map((s) => [s.from, s.to]), [[0, 180], [180, 360], [360, 480], [480, 540]]);
});

test('a workout with holes still gives a timeline', () => {
  assert.deepEqual(Plan.timeline(null, () => null), { steps: [], parts: [], total: 0 });
  const bare = Plan.timeline({ phases: [null, { name: 'Main', exercises: [null, { name: 'מתח', sets: 'x', reps: 'מקס' }] }] }, () => null);
  assert.deepEqual([bare.steps.length, bare.steps[0].sets, bare.total], [1, 1, 30]);
});

test('the dose reads like a coach writes it', () => {
  assert.deepEqual(plan.steps.map(Plan.dose), ['3 דקות', '2 × 8-12 · מנוחה 60 שנ׳', '3 × 40 שנ׳ · עד כשל', '60 שנ׳']);
  const one = (ex) => Plan.dose(Plan.timeline({ phases: [{ name: 'Main', exercises: [ex] }] }, () => null).steps[0]);
  assert.equal(one({ name: 'ריצה', sets: 1, duration_seconds: 1200 }), '20 דקות');
  assert.equal(one({ name: 'מתח', sets: 3 }), '3 סטים');
  assert.equal(one({ name: 'מתח' }), 'סט אחד');
  assert.deepEqual([0, 65, 600.9, -3].map(Plan.clock), ['0:00', '1:05', '10:00', '0:00']);
});

test('a set counts after a third of its time, a rest never does', () => {
  const [warm, set, rest] = plan.parts;
  assert.equal(Plan.countsAsDone(set, 10), true);
  assert.equal(Plan.countsAsDone(set, 9), false);
  assert.equal(Plan.countsAsDone(rest, 60), false);
  assert.equal(Plan.countsAsDone(warm, 180), false);
});

test('the journal record holds what was done, and a set never reached is not a skip', () => {
  const at = '2026-12-27T20:00:00.000Z';
  const result = Plan.sessionResult({ ...plan, title: WORKOUT.title }, { done: new Set([1, 5]), reached: 6, seconds: 200 }, at);
  assert.deepEqual(result, { title: 'כוח קצר', doneAt: at, minutes: 3, exercises: 2, sets: 2, skipped: 1, rpe: null });
  assert.equal(Plan.sessionResult(plan, { done: new Set([1]), reached: 2, seconds: 12 }, at).minutes, 1);
  assert.equal(Plan.sessionResult(plan, { done: new Set(), reached: 1, seconds: 5 }, at).minutes, 0);
});

test('links into the page: the opening by default, the builder and its tabs by name', () => {
  assert.deepEqual(['', '#', '#train', '#nothing', '#constructor'].map(View.viewFor), Array(5).fill('train'));
  assert.deepEqual(['#moves', '#plan', '#build', '#prompt', '#paste', '#split', '#templates'].map(View.viewFor), ['moves', 'plan', 'build', 'build', 'build', 'build', 'build']);
  assert.deepEqual(['#paste', '#split', '#build', '#templates', '#plan', ''].map(View.tabFor), ['ingest', 'seg', 'prompt', 'prompt', null, null]);
  const attrs = {};
  assert.equal(View.apply({ documentElement: { setAttribute: (k, v) => { attrs[k] = v; } } }, '#moves'), 'moves');
  assert.deepEqual(attrs, { 'data-view': 'moves' });
});
