import { assert } from 'node:assert/strict';
import {
  applyExamTaper,
  applyExamTaperToWorkout,
  cnsFatigueAlert,
  strengthMaintenanceTarget,
  DEFAULT_EXAM_TAPER,
  isExamModeEnabled,
} from '../src/logic/examTaper.ts';

function testReducesSetsByThirtyPercent() {
  const entry = {
    id: 'squat',
    name: 'Squat',
    sets: 10,
    reps: 5,
    weightKg: 100,
    durationMinutes: 40,
  };
  const tapered = applyExamTaper(entry, DEFAULT_EXAM_TAPER);
  assert.strictEqual(tapered.sets, 7);
  assert.strictEqual(tapered.weightKg, 100);
  assert.strictEqual(tapered.durationMinutes, 25);
}

function testMaintainsIntensity() {
  const entry = {
    id: 'bench',
    name: 'Bench',
    sets: 5,
    reps: 5,
    weightKg: 80,
    durationMinutes: 20,
  };
  const tapered = applyExamTaper(entry, DEFAULT_EXAM_TAPER);
  assert.strictEqual(tapered.weightKg, 80);
}

function testCnsFatigueAlert() {
  const highVolume = {
    id: 'dl',
    name: 'Deadlift',
    sets: 6,
    reps: 5,
    weightKg: 120,
    durationMinutes: 25,
  };
  assert.ok(cnsFatigueAlert(highVolume));

  const lowVolume = {
    id: 'press',
    name: 'Press',
    sets: 3,
    reps: 5,
    weightKg: 50,
    durationMinutes: 10,
  };
  assert.strictEqual(cnsFatigueAlert(lowVolume), null);
}

function testStrengthMaintenanceTarget() {
  assert.strictEqual(strengthMaintenanceTarget(100), 90);
  assert.strictEqual(strengthMaintenanceTarget(70), 63);
}

function testApplyToWorkout() {
  const workout = [
    { id: 'a', name: 'A', sets: 10, reps: 5, weightKg: 100, durationMinutes: 30 },
    { id: 'b', name: 'B', sets: 8, reps: 5, weightKg: 80, durationMinutes: 20 },
  ];
  const tapered = applyExamTaperToWorkout(workout, DEFAULT_EXAM_TAPER);
  assert.strictEqual(tapered.length, 2);
  assert.strictEqual(tapered[0].sets, 7);
  assert.strictEqual(tapered[1].sets, 6);
}

function testIsExamModeEnabled() {
  assert.strictEqual(isExamModeEnabled('exam'), true);
  assert.strictEqual(isExamModeEnabled('normal'), false);
  assert.strictEqual(isExamModeEnabled(null), false);
}

testReducesSetsByThirtyPercent();
testMaintainsIntensity();
testCnsFatigueAlert();
testStrengthMaintenanceTarget();
testApplyToWorkout();
testIsExamModeEnabled();

console.log('examTaper tests passed');
