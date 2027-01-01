const test = require('node:test');
const assert = require('node:assert/strict');
const TH = require('../js/core.js');
const ladder = require('../js/level-ladder.js');
const data = require('../content/group-levels/level-ladder.json');
const catalog = require('../js/catalog.json');
const reels = require('../data/exercises.json').exercises;

const { LEVELS, load, matchPattern, levelsFor, ladderWorkout } = ladder;
const copy = (value) => JSON.parse(JSON.stringify(value));
const JUMP_WORDS = /קפיצ|ג׳אמפינג|ברפי מלא|ספרינט/;
const hasJump = (level) => JUMP_WORDS.test(level.name_he.replace('בלי קפיצה', ''));

test.beforeEach(() => assert.deepEqual(load(data), { ok: true, errors: [] }));

test('the 16 ladders are valid and each has a beginner and an advanced version', () => {
  assert.equal(data.patterns.length, 16);
  assert.equal(new Set(data.patterns.map((p) => p.id)).size, 16);
  for (const pattern of data.patterns) {
    const levels = levelsFor(pattern.name_he);
    assert.ok(levels, pattern.name_he);
    for (const level of LEVELS) assert.ok(levels[level].name_he && levels[level].dose_he, pattern.id + ' ' + level);
    assert.notDeepEqual(levels.beginner, levels.advanced, pattern.id);
  }
});

test('broken data is refused and the ladders already loaded stay', () => {
  const broken = [
    (d) => delete d.patterns[0].levels.advanced,
    (d) => (d.patterns[0].levels.beginner.amount = 0),
    (d) => (d.patterns[0].levels.beginner.unit = 'minutes'),
    (d) => (d.patterns[0].levels.beginner.name_he = ' '),
    (d) => (d.patterns[0].match = []),
    (d) => (d.patterns.find((p) => p.id === 'squat').low_impact = null)
  ];
  for (const damage of broken) {
    const bad = copy(data);
    damage(bad);
    const result = load(bad);
    assert.equal(result.ok, false);
    assert.equal(result.errors.length, 1, result.errors.join());
  }
  for (const nothing of [null, {}, { patterns: [] }, { patterns: [null] }]) assert.equal(load(nothing).ok, false);
  assert.equal(matchPattern('פלאנק'), 'plank');
});

test('real exercise names find their movement', () => {
  const real = [catalog, reels].flatMap((rows) => Object.values(rows).map((row) => row.he || row.name_he));
  const expected = {
    פלאנק: 'plank',
    'פלאנק צידי': 'plank',
    'מתח אוסטרלי': 'row',
    'מטפס הרים': 'climber',
    'גב תחתון': 'superman',
    מדרגות: 'stepup',
    'אתגר שכיבות שמיכה': 'push',
    'זחילת דוב עם כדור רפואי': 'bear',
    'סקוואט עמוק עם ידיים מאחורי הראש + הרמת ברך גבוהה': 'squat',
    'חתירה עם גומייה ומגבת': 'row',
    'שכיבות סמיכה על הברכיים – אתגר 100 ביום': 'push'
  };
  for (const [name, id] of Object.entries(expected)) {
    assert.ok(real.includes(name), 'not a real name: ' + name);
    assert.equal(matchPattern(name), id, name);
  }
  const built = {
    'שכיבות סמיכה': 'push',
    סקוואט: 'squat',
    ברפי: 'burpee',
    "לאנג'ים": 'lunge',
    'ג׳אמפינג ג׳קס': 'jacks'
  };
  for (const [name, id] of Object.entries(built)) assert.equal(matchPattern(name), id, name);
});

test('quotes, spaces and case do not matter, and the alias map and the catalog id help', () => {
  for (const name of ["לאנג'", 'לאנג׳', 'לאנג’', '  לאנג׳   הליכה ']) assert.equal(matchPattern(name), 'lunge', name);
  assert.equal(matchPattern('PUSH-UPS'), 'push');
  assert.equal(TH.aliasId('מאונטיין קליימבר'), 'mountain_climber');
  assert.equal(matchPattern('מאונטיין קליימבר'), 'climber');
  assert.equal(levelsFor({ name: 'עליית מדרגה', id: 'step_up' }).beginner.name_he, 'עלייה לספסל');
});

test('another movement that shares a word gets no ladder', () => {
  const others = ['כפיפות בטן', 'עליות בטן', 'עליות שוק', 'מתיחת ירך', 'העברת כדור מתחת לרגליים', 'לחיצת חזה בכריעה'];
  others.push(
    'הרמות ברכיים בתלייה על מוט מתח',
    'ריצה עם דלגית',
    'חתירה אנכית',
    'tricep_pushdown',
    'ball throw',
    '',
    null
  );
  for (const name of others) assert.equal(matchPattern(name), null, String(name));
  assert.equal(matchPattern('שכיבות סמיכה לאחור על ספסל (דיפס)'), 'dip');
});

test('doses read as Hebrew', () => {
  assert.equal(levelsFor('שכיבות סמיכה').beginner.dose_he, '10 חזרות');
  assert.equal(levelsFor('פלאנק').intermediate.dose_he, '30 שניות');
  assert.equal(levelsFor('ספרינט').advanced.dose_he, '30 מטר');
  assert.equal(levelsFor('לאנג׳').advanced.dose_he, '12 חזרות לכל רגל');
});

test('without jumps no level of any movement jumps', () => {
  const jumping = data.patterns.filter((p) => LEVELS.some((level) => hasJump(p.levels[level])));
  assert.deepEqual(
    jumping.map((p) => p.id),
    ['squat', 'burpee', 'sprint', 'jacks']
  );
  for (const pattern of data.patterns) {
    const levels = levelsFor(pattern.name_he, { lowImpact: true });
    for (const level of LEVELS) assert.ok(!hasJump(levels[level]), pattern.id + ' ' + level);
  }
  // A burpee without the push-up still ends in a jump; its beginner version never did.
  const burpee = levelsFor('ברפי', { lowImpact: true });
  assert.ok(!burpee.intermediate.name_he.includes('ברפי'));
  assert.equal(burpee.beginner.dose_he, '6 חזרות');
});

test('a workout gets levels and is otherwise the same', () => {
  const workout = {
    title: 'אימון בפארק',
    participants: 12,
    phases: [
      { name: 'Warm-up', duration_minutes: 5, exercises: [{ name: 'חימום', id: 'warmup', sets: 1 }] },
      {
        name: 'Main',
        duration_minutes: 20,
        exercises: [
          { name: 'סקוואט', id: 'squat', sets: 3, reps: 12, notes: null },
          { name: 'כפיפות בטן', id: 'crunches', sets: 3, duration_seconds: 40 }
        ]
      },
      { name: 'Cool-down' }
    ]
  };
  const before = copy(workout);
  const result = ladderWorkout(workout, { lowImpact: true });
  assert.deepEqual(workout, before);
  assert.deepEqual(result.unmatched, ['חימום', 'כפיפות בטן']);
  assert.equal(result.phases[1].exercises[0].levels.advanced.name_he, 'סקוואט עם עצירה 3 שניות למטה');
  assert.equal(result.phases[1].exercises[1].levels, null);

  const { unmatched, ...plain } = copy(result);
  for (const phase of plain.phases) for (const exercise of phase.exercises) delete exercise.levels;
  before.phases[2].exercises = [];
  assert.deepEqual(plain, before);
  assert.deepEqual(ladderWorkout(null), { phases: [], unmatched: [] });
});
