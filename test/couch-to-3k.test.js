const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const CouchTo3K = require('../js/couch-to-3k.js');

const root = path.join(__dirname, '..');

test('week 1 plan starts with beginner-friendly run/walk intervals and formats clearly', () => {
  const plan = CouchTo3K.getWalkRunWeekPlan(1);
  assert.equal(plan.week, 1);
  assert.equal(plan.runSeconds, 60);
  assert.equal(plan.walkSeconds, 120);
  assert.ok(plan.walkSeconds > plan.runSeconds);
  assert.ok(plan.rounds >= 4);

  const summary = CouchTo3K.formatWalkRunSession(plan);
  assert.equal(typeof summary, 'string');
  assert.ok(summary.includes('שבוע 1'));
  assert.ok(summary.includes('ריצה'));
  assert.ok(summary.includes('הליכה'));
});

test('progression from week 1 to week 4 increases run intervals and shortens walk intervals smoothly', () => {
  const weeks = [1, 2, 3, 4].map((w) => CouchTo3K.getWalkRunWeekPlan(w));
  for (let i = 1; i < weeks.length; i++) {
    assert.ok(weeks[i].runSeconds > weeks[i - 1].runSeconds, 'runSeconds should increase each week');
    assert.ok(weeks[i].walkSeconds < weeks[i - 1].walkSeconds, 'walkSeconds should decrease each week');
    assert.ok(weeks[i].runSeconds - weeks[i - 1].runSeconds <= 60, 'no sharp jump in runSeconds');
    assert.ok(weeks[i - 1].walkSeconds - weeks[i].walkSeconds <= 30, 'no sharp drop in walkSeconds');
  }
  assert.equal(weeks[3].week, 4);
  assert.ok(weeks[3].runSeconds > weeks[3].walkSeconds);
});

test('week 6 plan builds to sustained 3K endurance intervals with short recovery', () => {
  const w4 = CouchTo3K.getWalkRunWeekPlan(4);
  const w5 = CouchTo3K.getWalkRunWeekPlan(5);
  const w6 = CouchTo3K.getWalkRunWeekPlan(6);

  assert.equal(w6.week, 6);
  assert.ok(w5.runSeconds > w4.runSeconds);
  assert.ok(w6.runSeconds > w5.runSeconds);
  assert.ok(w6.walkSeconds < w5.walkSeconds);
  assert.ok(w6.totalRunMinutes >= 18);

  const summary = CouchTo3K.formatWalkRunSession(w6);
  assert.ok(summary.includes('שבוע 6'));
  assert.ok(summary.includes('3 ק״מ'));
});

test('out-of-range and null week numbers clamp safely to weeks 1 through 6', () => {
  assert.equal(CouchTo3K.getWalkRunWeekPlan(null).week, 1);
  assert.equal(CouchTo3K.getWalkRunWeekPlan(undefined).week, 1);
  assert.equal(CouchTo3K.getWalkRunWeekPlan(0).week, 1);
  assert.equal(CouchTo3K.getWalkRunWeekPlan(-4).week, 1);
  assert.equal(CouchTo3K.getWalkRunWeekPlan(Number.NaN).week, 1);
  assert.equal(CouchTo3K.getWalkRunWeekPlan(7).week, 6);
  assert.equal(CouchTo3K.getWalkRunWeekPlan(99).week, 6);
});

test('reserves.html and weekly.html wire accessible walkRunWeekSelect, label, and walkRunPlanOut', () => {
  const files = ['reserves.html', 'weekly.html'];
  for (const file of files) {
    const html = fs.readFileSync(path.join(root, file), 'utf8');
    assert.ok(html.includes('js/couch-to-3k.js'), `${file} should load js/couch-to-3k.js`);
    assert.ok(html.includes('id="walkRunWeekSelect"'), `${file} should include select#walkRunWeekSelect`);
    assert.ok(html.includes('for="walkRunWeekSelect"'), `${file} should include label for walkRunWeekSelect`);
    assert.ok(html.includes('id="walkRunPlanOut"'), `${file} should include walkRunPlanOut`);
  }
});
