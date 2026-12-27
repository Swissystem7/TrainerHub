/**
 * Automated Bodyweight Workout Converter (Travel / Reserves Bodyweight Mode).
 * UMD / CommonJS compatible.
 */
((root, factory) => {
  var fn;
  var api = factory();
  if (typeof module === 'object' && module.exports) {
    fn = api.convertWorkoutToBodyweight;
    for (var k in api) {
      if (Object.prototype.hasOwnProperty.call(api, k)) {
        fn[k] = api[k];
      }
    }
    module.exports = fn;
  } else {
    root.THBodyweightConverter = api;
  }
})(typeof window !== 'undefined' ? window : this, () => {
  'use strict';

  var ProfileFilter =
    globalThis.THLibraryProfileFilter || (typeof require === 'function' ? require('./library-profile-filter.js') : null);

  var BODYWEIGHT_ALTERNATIVES = {
    chest: { id: 'push_up', name: 'שכיבות סמיכה', muscles: ['chest'], equipment: ['none'] },
    legs: { id: 'bodyweight_squat', name: 'סקוואט משקל גוף', muscles: ['legs'], equipment: ['none'] },
    back: { id: 'superman', name: 'סופרמן', muscles: ['back'], equipment: ['none'] },
    shoulders: { id: 'pike_push_up', name: 'שכיבות פייק', muscles: ['shoulders'], equipment: ['none'] },
    biceps: { id: 'bodyweight_curl', name: 'כפיפת מרפקים משקל גוף', muscles: ['biceps'], equipment: ['none'] },
    triceps: { id: 'bench_dips', name: 'מקבילים על ספסל', muscles: ['triceps'], equipment: ['none'] },
    core: { id: 'plank', name: 'פלאנק', muscles: ['core'], equipment: ['none'] }
  };

  function getPrimaryMuscle(ex) {
    if (!ex) return 'core';
    if (Array.isArray(ex.muscles) && ex.muscles.length > 0) {
      return ex.muscles[0];
    }
    var name = String(ex.name || ex.id || '').toLowerCase();
    if (/חזה|שכיב/.test(name)) return 'chest';
    if (/גב|מתח|חתירה/.test(name)) return 'back';
    if (/יד קדמית|דו-ראשי/.test(name)) return 'biceps';
    if (/יד תחתית|תלת-ראשי|מקבילים/.test(name)) return 'triceps';
    if (/רגל|סקוואט|מכרעים|לאנג'|שוק/.test(name)) return 'legs';
    if (/כתף|כתפיים/.test(name)) return 'shoulders';
    if (/בטן|ליבה|פלאנק/.test(name)) return 'core';
    return 'core';
  }

  function requiresEquipment(ex) {
    if (!ex) return false;
    var eq = ex.equipment;
    if (Array.isArray(eq)) {
      if (eq.length === 0 || (eq.length === 1 && (eq[0] === 'none' || eq[0] === 'bodyweight' || !eq[0]))) {
        return false;
      }
      return true;
    }
    if (typeof eq === 'string' && eq.trim()) {
      var lower = eq.trim().toLowerCase();
      if (lower === 'none' || lower === 'bodyweight' || lower === 'משקל גוף') return false;
      return true;
    }
    var name = String(ex.name || ex.id || '').toLowerCase();
    if (/משקול|מוט|מכונה|קרוס|dumbbell|barbell|machine|cable|kettlebell/.test(name)) {
      return true;
    }
    return false;
  }

  function hasLimitationConflict(ex, profile) {
    if (!profile) return false;
    if (ProfileFilter && typeof ProfileFilter.exerciseMatchesProfile === 'function') {
      return !ProfileFilter.exerciseMatchesProfile(ex, profile);
    }
    var normalizedProfile =
      ProfileFilter && typeof ProfileFilter.normalizeProfile === 'function'
        ? ProfileFilter.normalizeProfile(profile)
        : { limitations: Array.isArray(profile.limitations) ? profile.limitations : [] };
    var limitations = normalizedProfile.limitations || [];
    if (!limitations.length) return false;

    var name = String(ex.name || ex.id || '').toLowerCase();
    var hasKnee = limitations.some(function (l) {
      return /knee|ברך|ברכיים/.test(String(l).toLowerCase());
    });
    var hasJump = limitations.some(function (l) {
      return /jump|קפיצ|ניתור|no_jumps/.test(String(l).toLowerCase());
    });

    if (hasKnee && /סקוואט|מכרע|lunge|squat|jump|בורפי|burpee/.test(name)) return true;
    if (hasJump && /jump|קפיצ|ניתור|בורפי|burpee|ג׳אמפ/.test(name)) return true;
    return false;
  }

  function findBodyweightSubstitute(ex, catalog, profile) {
    var muscle = getPrimaryMuscle(ex);
    var catalogList = [];
    if (Array.isArray(catalog)) catalogList = catalog;
    else if (catalog && typeof catalog === 'object') {
      catalogList = Object.keys(catalog).map(function (k) {
        return catalog[k];
      });
    }

    for (var i = 0; i < catalogList.length; i++) {
      var item = catalogList[i];
      if (!item) continue;
      var itemMuscles = item.muscles || [];
      if (itemMuscles.indexOf(muscle) !== -1 || getPrimaryMuscle(item) === muscle) {
        if (!requiresEquipment(item) && !hasLimitationConflict(item, profile)) {
          return item;
        }
      }
    }

    var alt = BODYWEIGHT_ALTERNATIVES[muscle] || BODYWEIGHT_ALTERNATIVES.core;
    var hasKnee =
      profile &&
      ((Array.isArray(profile.limitations) &&
        profile.limitations.some(function (l) {
          return /knee|ברך|ברכיים/.test(String(l).toLowerCase());
        })) ||
        (Array.isArray(profile.injuries) &&
          profile.injuries.some(function (l) {
            return /knee|ברך|ברכיים/.test(String(l).toLowerCase());
          })));
    if (muscle === 'legs' && hasKnee) {
      return { id: 'glute_bridge', name: 'גשר ישבן', muscles: ['legs'], equipment: ['none'] };
    }
    return alt;
  }

  function convertWorkoutToBodyweight(workout, catalog, profile) {
    if (!workout || !Array.isArray(workout.phases)) {
      return workout;
    }
    var cloned = JSON.parse(JSON.stringify(workout));
    cloned.phases.forEach(function (phase) {
      if (!phase || !Array.isArray(phase.exercises)) return;
      phase.exercises = phase.exercises.map(function (ex) {
        var needsEq = requiresEquipment(ex);
        var conflict = hasLimitationConflict(ex, profile);
        if (!needsEq && !conflict) {
          return ex;
        }
        var sub = findBodyweightSubstitute(ex, catalog, profile);
        return {
          id: sub.id || ex.id,
          name: sub.he || sub.name || ex.name,
          sets: ex.sets,
          reps: ex.reps,
          duration_seconds: ex.duration_seconds,
          rest_seconds: ex.rest_seconds,
          notes: ex.notes ? `${ex.notes} (הומר למשקל גוף)` : 'הומר למשקל גוף'
        };
      });
    });

    if (Array.isArray(cloned.equipment)) {
      if (cloned.equipment.indexOf('משקל גוף') === -1 && cloned.equipment.indexOf('none') === -1) {
        cloned.equipment.push('משקל גוף');
      }
    } else {
      cloned.equipment = ['משקל גוף'];
    }
    cloned.bodyweightOnly = true;
    return cloned;
  }

  var api = {
    convertWorkoutToBodyweight: convertWorkoutToBodyweight,
    requiresEquipment: requiresEquipment,
    findBodyweightSubstitute: findBodyweightSubstitute,
    hasLimitationConflict: hasLimitationConflict
  };

  return api;
});
