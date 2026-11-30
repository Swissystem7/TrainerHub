/**
 * Personal Records (PR) Tracker for TrainerHub workout journal.
 * CommonJS / UMD compatible. Supports both browser and Node.js environments.
 *
 * Exports:
 *   extractPersonalRecords(journalSessions) -> { [exerciseId]: { maxWeightKg, maxReps, maxSetVolume, maxVolume, doneAt } }
 *   detectNewRecords(currentSession, existingRecords) -> { newRecords: [...], brokenExerciseIds: [...] }
 */

((root, factory) => {
  const exportsObj = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = exportsObj;
  } else {
    root.THPersonalRecords = exportsObj;
    root.THPrTracker = exportsObj;
  }
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this, () => {
  function getSets(session) {
    if (!session || typeof session !== 'object') return [];
    if (Array.isArray(session.sets)) return session.sets;
    if (Array.isArray(session.ex)) return session.ex;
    if (Array.isArray(session.exercises)) return session.exercises;
    return [];
  }

  function normalizeSet(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var exerciseId = String(raw.exerciseId || raw.id || raw.exerciseName || raw.name || '').trim();
    if (!exerciseId) return null;
    var reps = Number(raw.reps);
    var weightKg = Number(raw.weightKg != null ? raw.weightKg : raw.weight);
    return {
      exerciseId: exerciseId,
      reps: Number.isFinite(reps) && reps > 0 ? reps : 0,
      weightKg: Number.isFinite(weightKg) && weightKg > 0 ? weightKg : 0
    };
  }

  /**
   * Scans stored workout sessions and computes personal records per exercise:
   * peak weight (maxWeightKg), peak reps (maxReps), and peak set volume (maxSetVolume).
   *
   * @param {Array} journalSessions - Array of journal workout session objects
   * @returns {Object} Map of exerciseId -> { maxWeightKg, maxWeight, maxReps, maxSetVolume, maxVolume, doneAt }
   */
  function extractPersonalRecords(journalSessions) {
    var records = {};
    if (!Array.isArray(journalSessions)) return records;

    journalSessions.forEach((session) => {
      if (!session || typeof session !== 'object') return;
      var sessionDate = String(session.doneAt || session.at || '').trim();
      var sets = getSets(session);

      sets.forEach((rawSet) => {
        var s = normalizeSet(rawSet);
        if (!s?.exerciseId) return;
        if (s.reps <= 0 && s.weightKg <= 0) return;

        var eid = s.exerciseId;
        var setVol = Math.round(s.reps * s.weightKg * 100) / 100;
        var rec = records[eid];

        if (!rec) {
          records[eid] = {
            exerciseId: eid,
            maxWeightKg: s.weightKg,
            maxWeight: s.weightKg,
            maxReps: s.reps,
            maxSetVolume: setVol,
            maxVolume: setVol,
            doneAt: sessionDate
          };
        } else {
          if (s.weightKg > rec.maxWeightKg) {
            rec.maxWeightKg = s.weightKg;
            rec.maxWeight = s.weightKg;
            rec.doneAt = sessionDate || rec.doneAt;
          }
          if (s.reps > rec.maxReps) {
            rec.maxReps = s.reps;
          }
          if (setVol > rec.maxSetVolume) {
            rec.maxSetVolume = setVol;
            rec.maxVolume = setVol;
          }
        }
      });
    });

    return records;
  }

  /**
   * Identifies which records were broken in currentSession compared to existingRecords.
   *
   * @param {Object} currentSession - Session object containing sets
   * @param {Object} existingRecords - Map of existing PRs per exercise
   * @returns {Object} { newRecords: Array, brokenExerciseIds: Array<string> }
   */
  function detectNewRecords(currentSession, existingRecords) {
    var result = {
      newRecords: [],
      brokenExerciseIds: []
    };

    if (!currentSession || typeof currentSession !== 'object') return result;
    var existing = existingRecords && typeof existingRecords === 'object' ? existingRecords : {};
    var rawSets = getSets(currentSession);
    if (!rawSets.length) return result;

    var byExercise = {};
    rawSets.forEach((raw) => {
      var s = normalizeSet(raw);
      if (!s?.exerciseId) return;
      if (s.reps <= 0 && s.weightKg <= 0) return;
      if (!byExercise[s.exerciseId]) byExercise[s.exerciseId] = [];
      byExercise[s.exerciseId].push(s);
    });

    var sessionDate = String(currentSession.doneAt || currentSession.at || new Date().toISOString());

    Object.keys(byExercise).forEach((eid) => {
      var sets = byExercise[eid];
      var prior = existing[eid];

      var sessionMaxWeight = 0;
      var sessionMaxReps = 0;
      var sessionMaxVol = 0;
      var bestSet = sets[0];

      sets.forEach((s) => {
        var vol = Math.round(s.reps * s.weightKg * 100) / 100;
        if (s.weightKg > sessionMaxWeight) sessionMaxWeight = s.weightKg;
        if (s.reps > sessionMaxReps) sessionMaxReps = s.reps;
        if (vol > sessionMaxVol) sessionMaxVol = vol;

        if (
          s.weightKg > bestSet.weightKg ||
          (s.weightKg === bestSet.weightKg && s.reps > bestSet.reps) ||
          (s.weightKg === bestSet.weightKg && s.reps === bestSet.reps && vol > bestSet.reps * bestSet.weightKg)
        ) {
          bestSet = s;
        }
      });

      var bestVol = Math.round(bestSet.reps * bestSet.weightKg * 100) / 100;

      if (!prior) {
        result.brokenExerciseIds.push(eid);
        result.newRecords.push({
          exerciseId: eid,
          isWeightBroken: bestSet.weightKg > 0,
          isRepsBroken: bestSet.reps > 0,
          isVolumeBroken: bestVol > 0,
          oldRecord: null,
          newRecord: {
            weightKg: bestSet.weightKg,
            maxWeightKg: sessionMaxWeight,
            reps: bestSet.reps,
            maxReps: sessionMaxReps,
            volume: bestVol,
            maxVolume: sessionMaxVol,
            maxSetVolume: sessionMaxVol,
            doneAt: sessionDate
          }
        });
        return;
      }

      var oldWeight = Number(prior.maxWeightKg != null ? prior.maxWeightKg : prior.weightKg) || 0;
      var oldReps = Number(prior.maxReps != null ? prior.maxReps : prior.reps) || 0;
      var oldVol =
        Number(
          prior.maxSetVolume != null ? prior.maxSetVolume : prior.maxVolume != null ? prior.maxVolume : prior.volume
        ) || 0;

      var isWeightBroken = sessionMaxWeight > oldWeight;
      var isRepsBroken =
        (sessionMaxWeight === oldWeight && sessionMaxReps > oldReps) || (oldWeight === 0 && sessionMaxReps > oldReps);
      var isVolumeBroken = sessionMaxVol > oldVol;

      if (isWeightBroken || isRepsBroken || isVolumeBroken) {
        result.brokenExerciseIds.push(eid);
        result.newRecords.push({
          exerciseId: eid,
          isWeightBroken: isWeightBroken,
          isRepsBroken: isRepsBroken,
          isVolumeBroken: isVolumeBroken,
          oldRecord: {
            weightKg: oldWeight,
            maxWeightKg: oldWeight,
            reps: oldReps,
            maxReps: oldReps,
            volume: oldVol,
            maxVolume: oldVol,
            maxSetVolume: oldVol,
            doneAt: prior.doneAt || ''
          },
          newRecord: {
            weightKg: bestSet.weightKg,
            maxWeightKg: sessionMaxWeight,
            reps: bestSet.reps,
            maxReps: sessionMaxReps,
            volume: bestVol,
            maxVolume: sessionMaxVol,
            maxSetVolume: sessionMaxVol,
            doneAt: sessionDate
          }
        });
      }
    });

    return result;
  }

  return {
    extractPersonalRecords: extractPersonalRecords,
    detectNewRecords: detectNewRecords
  };
});
