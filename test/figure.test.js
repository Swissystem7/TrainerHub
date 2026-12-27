'use strict';
// The drawn trainee: every exercise gets a movement, and the body in it holds
// together: hands on the bar, forearms on the floor, nothing through the floor.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Figure = require('../js/figure.js');

const catalog = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'js', 'catalog.json'), 'utf8'));
const frames = (name) => {
  const length = Figure.moves[name].loop || 3;
  return Array.from({ length: 30 }, (_, i) => Figure.skeletonAt(name, (i * length) / 30));
};
const near = (got, want, slack, what) => assert.ok(Math.abs(got - want) <= slack, `${what}: ${got.toFixed(1)}, wanted ${want}`);

test('every catalog exercise is drawn with a known movement', () => {
  for (const entry of Object.values(catalog)) assert.ok(Figure.moves[Figure.moveFor(entry)], entry.he);
  assert.equal(Figure.moveFor({ he: 'דיפס על מוט ישר' }), 'dip');
  assert.equal(Figure.moveFor({ he: 'דיפס על ספסל' }), 'dipBench');
  assert.equal(Figure.moveFor({ he: 'שכיבות שמיכה' }), 'pushup');
  assert.equal(Figure.moveFor({ he: 'תרגיל בלי שם מוכר', muscles: ['back'] }), 'superman');
  assert.equal(Figure.moveFor({ he: 'תרגיל בלי שם מוכר' }), 'squat');
});

test('no joint goes under the floor, in any movement', () => {
  for (const name of Object.keys(Figure.moves)) {
    for (const q of frames(name)) {
      for (const joint of ['h', 's', 'ek', 'eh', 'fk', 'fhn', 'nk', 'na', 'rk', 'ra']) assert.ok(q[joint][1] > -2, `${name} ${joint} ${q[joint][1]}`);
    }
  }
});

test('dips: both hands stay on their bars, the elbows go back, the legs hang under the hips', () => {
  for (const q of frames('dip')) {
    near(q.eh[1], 155, 3, 'near hand on the bar');
    near(q.fhn[1], 163, 3, 'far hand on its bar');
    assert.ok(q.ek[0] < q.eh[0], 'the elbow is behind the hand');
    assert.ok(q.s[1] > q.ek[1] - 2, 'the shoulder is not under the elbow');
    assert.ok(q.nk[1] < q.h[1] - 60, 'the knee hangs under the hip');
    assert.ok(q.na[1] > 15, 'the feet are off the floor');
    assert.ok(q.na[0] < q.nk[0], 'the shins fold back');
  }
});

test('pull-up and row: the hands never leave the bar, and at the top the elbow is under it', () => {
  for (const [name, bar] of [['pullup', 344], ['hangHold', 344], ['legraise', 344], ['row', 150]]) {
    for (const q of frames(name)) near(q.eh[1], bar, 3, `${name} hand`);
  }
  for (const name of ['pullup', 'row']) {
    const top = Figure.skeletonAt(name, 1.5);
    assert.ok(top.ek[1] < top.eh[1] - 30, `${name}: elbow under the bar`);
  }
});

test('forearm plank: the elbow is on the floor under the shoulder', () => {
  for (const q of frames('plank')) {
    assert.ok(q.ek[1] < 20, `elbow height ${q.ek[1]}`);
    near(q.ek[0], q.s[0], 20, 'elbow under the shoulder');
  }
});

test('the picture is drawn in every movement, with and without lit muscles', () => {
  const calls = [];
  const gradient = { addColorStop() {} };
  const context = new Proxy({}, {
    get: (target, key) => target[key] ?? (String(key).startsWith('create') ? () => gradient : (...args) => calls.push([key, args])),
    set: (target, key, value) => { target[key] = value; return true; }
  });
  for (const name of Object.keys(Figure.moves)) {
    calls.length = 0;
    Figure.draw(context, name, { time: Figure.midTime(name), muscles: ['legs', 'chest', 'back', 'core', 'shoulders', 'arms', 'forearms'], scale: 1, x: 0, y: 0, ghost: true });
    assert.ok(calls.length > 200, name);
    for (const [key, args] of calls) for (const n of args) assert.ok(typeof n !== 'number' || Number.isFinite(n), `${name} ${String(key)}`);
    assert.equal(calls.filter(([k]) => k === 'save').length, calls.filter(([k]) => k === 'restore').length, `${name} leaves the canvas as it was`);
    const box = Figure.bounds(name);
    assert.ok(box.x1 > box.x0 && box.y1 > 60, name);
  }
  calls.length = 0;
  Figure.draw(context, 'squat', { time: 0, scale: 1, x: 0, y: 0, silhouette: '#333' });
  assert.ok(calls.length > 20);
});
