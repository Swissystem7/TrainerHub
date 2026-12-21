const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const GymAvailability = require('../js/gym-availability.js');

const root = path.join(__dirname, '..');
const workoutHtml = fs.readFileSync(path.join(root, 'frontend', 'workout-mode.html'), 'utf8');
const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

const sampleCatalog = {
  bodyweight_row: {
    id: 'bodyweight_row',
    he: 'מתח אוסטרלי',
    muscles: ['back'],
    equipment: ['bar'],
    available: true
  },
  superman_back: {
    id: 'superman_back',
    he: 'סופרמן גב',
    muscles: ['back'],
    equipment: ['none'],
    available: true
  },
  pushups: {
    id: 'pushups',
    he: 'שכיבות שמיכה',
    muscles: ['chest', 'triceps'],
    equipment: ['none'],
    available: true
  },
  band_row: {
    id: 'band_row',
    he: 'חתירה בגומייה',
    muscles: ['back'],
    equipment: ['band'],
    available: true
  }
};

test('overrideUnavailableEquipment replaces pull-up bar exercise with same-muscle available alternative without mutating original', () => {
  const workout = {
    title: 'אימון גב וחזה',
    phases: [
      {
        name: 'Main',
        exercises: [
          { id: 'bodyweight_row', name: 'מתח אוסטרלי', sets: 3, reps: 10 },
          { id: 'pushups', name: 'שכיבות שמיכה', sets: 3, reps: 12 }
        ]
      }
    ]
  };

  const result = GymAvailability.overrideUnavailableEquipment(workout, ['bar'], sampleCatalog);

  assert.ok(result);
  assert.equal(result.phases[0].exercises[0].id, 'superman_back');
  assert.equal(result.phases[0].exercises[0].name, 'סופרמן גב');
  assert.equal(result.phases[0].exercises[0].sets, 3);
  assert.equal(result.phases[0].exercises[0].reps, 10);
  assert.equal(result.phases[0].exercises[0].temporaryOverride, true);
  assert.equal(result.phases[0].exercises[0].replacedFrom, 'מתח אוסטרלי');
  // Original workout must stay untouched (session-only override)
  assert.equal(workout.phases[0].exercises[0].id, 'bodyweight_row');
  assert.equal(workout.phases[0].exercises[0].name, 'מתח אוסטרלי');
});

test('overrideUnavailableEquipment preserves exercises that do not depend on missing gear', () => {
  const workout = {
    title: 'אימון פול בודי',
    phases: [
      {
        name: 'Main',
        exercises: [
          { id: 'pushups', name: 'שכיבות שמיכה', sets: 4, reps: 15 },
          { id: 'band_row', name: 'חתירה בגומייה', sets: 3, reps: 12 },
          { id: 'bodyweight_row', name: 'מתח אוסטרלי', sets: 3, reps: 8 }
        ]
      }
    ]
  };

  const result = GymAvailability.overrideUnavailableEquipment(workout, ['bar'], sampleCatalog);

  assert.equal(result.phases[0].exercises[0].id, 'pushups');
  assert.equal(result.phases[0].exercises[0].temporaryOverride, undefined);
  assert.equal(result.phases[0].exercises[1].id, 'band_row');
  assert.equal(result.phases[0].exercises[1].temporaryOverride, undefined);
  assert.notEqual(result.phases[0].exercises[2].id, 'bodyweight_row');
  assert.equal(result.phases[0].exercises[2].id, 'superman_back');
});

test('overrideUnavailableEquipment keeps all exercises intact when unavailable gear list is empty', () => {
  const workout = {
    title: 'אימון מתח',
    phases: [
      {
        name: 'Main',
        exercises: [
          { id: 'bodyweight_row', name: 'מתח אוסטרלי', sets: 3, reps: 10 },
          { id: 'pushups', name: 'שכיבות שמיכה', sets: 3, reps: 15 }
        ]
      }
    ]
  };

  const result = GymAvailability.overrideUnavailableEquipment(workout, [], sampleCatalog);

  assert.ok(result);
  assert.equal(result.phases[0].exercises.length, 2);
  assert.equal(result.phases[0].exercises[0].id, 'bodyweight_row');
  assert.equal(result.phases[0].exercises[1].id, 'pushups');
});

test('overrideUnavailableEquipment handles null workout and empty catalog safely', () => {
  assert.equal(GymAvailability.overrideUnavailableEquipment(null, ['bar'], sampleCatalog), null);
  assert.equal(GymAvailability.overrideUnavailableEquipment(undefined, ['bar'], sampleCatalog), null);

  const workout = {
    title: 'אימון ללא קטלוג',
    phases: [
      {
        name: 'Main',
        exercises: [
          { id: 'bodyweight_row', name: 'מתח אוסטרלי', equipment: ['bar'], muscles: ['back'], sets: 3, reps: 8 }
        ]
      }
    ]
  };

  const withEmptyArray = GymAvailability.overrideUnavailableEquipment(workout, ['bar'], []);
  assert.ok(withEmptyArray);
  assert.equal(withEmptyArray.phases[0].exercises[0].id, 'bodyweight_row');

  const withNullCatalog = GymAvailability.overrideUnavailableEquipment(workout, ['bar'], null);
  assert.ok(withNullCatalog);
  assert.equal(withNullCatalog.phases[0].exercises[0].id, 'bodyweight_row');
});

test('tempGearOverridePanel with explicit checkbox labels exists in workout-mode.html and index.html', () => {
  assert.match(workoutHtml, /gym-availability\.js/);
  assert.match(workoutHtml, /id="tempGearOverridePanel"/);
  assert.match(workoutHtml, /<input\s+type="checkbox"\s+id="liveTempGear-bar"/);
  assert.match(workoutHtml, /<label\s+for="liveTempGear-bar"/);

  assert.match(indexHtml, /gym-availability\.js/);
  assert.match(indexHtml, /id="tempGearOverridePanel"/);
  assert.match(indexHtml, /<input\s+type="checkbox"\s+id="builderTempGear-bar"/);
  assert.match(indexHtml, /<label\s+for="builderTempGear-bar"/);
});
