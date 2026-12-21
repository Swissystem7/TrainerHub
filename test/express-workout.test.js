const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { buildExpressWorkout } = require('../js/express-workout.js');

const catalog = [
  {
    id: 'squat',
    name: 'סקוואט',
    muscles: ['legs', 'core'],
    equipment: ['none'],
    compound: true,
    contraindications: []
  },
  {
    id: 'pushup',
    name: 'שכיבות סמיכה',
    muscles: ['chest', 'core'],
    equipment: ['none'],
    compound: true,
    contraindications: ['wrist_pain']
  },
  { id: 'row', name: 'חתירה', muscles: ['back', 'biceps'], equipment: ['band'], compound: true, contraindications: [] },
  { id: 'curl', name: 'כפיפת מרפקים', muscles: ['biceps'], equipment: ['band'], compound: false, contraindications: [] }
];

test('express workout builds 15 minute workout with 2-3 exercises', () => {
  const w = buildExpressWorkout({ durationMinutes: 15 }, catalog);
  assert.ok(w);
  assert.equal(w.durationMinutes, 15);
  assert.ok(w.exercises.length >= 2 && w.exercises.length <= 3);
  assert.ok(w.restSeconds >= 30 && w.restSeconds <= 45);
  assert.ok(w.format === 'superset' || w.format === 'circuit');
});

test('express workout respects available equipment', () => {
  const w = buildExpressWorkout({ durationMinutes: 15, equipment: ['none'] }, catalog);
  assert.ok(w.exercises.length >= 2);
  for (const ex of w.exercises) {
    const eq = ex.equipment || [];
    assert.ok(eq.includes('none') || eq.length === 0);
  }
  assert.ok(!w.exercises.some((e) => e.id === 'row'));
});

test('express workout filters exercises by limitation', () => {
  const w = buildExpressWorkout({ durationMinutes: 12, limitations: ['wrist_pain'] }, catalog);
  assert.ok(!w.exercises.some((e) => e.id === 'pushup'));
  assert.ok(w.exercises.length >= 2);
  assert.ok(w.durationMinutes >= 10 && w.durationMinutes <= 15);
});

test('express workout returns safe fallback for null or empty catalog', () => {
  const a = buildExpressWorkout(null, null);
  assert.ok(a && Array.isArray(a.exercises));
  assert.ok(a.exercises.length >= 2 && a.exercises.length <= 3);
  assert.ok(a.durationMinutes >= 10 && a.durationMinutes <= 15);
  assert.ok(a.restSeconds >= 30 && a.restSeconds <= 45);
  const b = buildExpressWorkout({}, []);
  assert.ok(b.exercises.length >= 2 && b.exercises.length <= 3);
  assert.equal(b.isFallback, true);
});

test('express buttons exist in index.html and reserves.html', () => {
  const indexHtml = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const reservesHtml = fs.readFileSync(path.join(__dirname, '..', 'reserves.html'), 'utf8');
  assert.ok(indexHtml.includes('id="expressModeBtn"'));
  assert.ok(indexHtml.includes('id="expressWorkoutOut"'));
  assert.ok(indexHtml.includes('אימון בזק (15 דקות)'));
  assert.ok(reservesHtml.includes('id="reservesExpressBtn"'));
});
