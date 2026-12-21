/**
 * Express Workout (10-15 min) for TrainerHub.
 * Builds a short dense workout: 2-3 compound exercises in a
 * superset / short-circuit format with 30-45s rest, adapted to
 * available equipment and user limitations.
 * CommonJS / UMD compatible. Namespace: window.THExpressWorkout
 */
((root, factory) => {
  const api = factory();
  if (root) {
    root.THExpressWorkout = api;
    root.buildExpressWorkout = api.buildExpressWorkout;
  }
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : this, () => {
  const FALLBACK_EXERCISES = [
    {
      id: 'bodyweight_squat',
      name: 'סקוואט משקל גוף',
      he: 'סקוואט משקל גוף',
      muscles: ['legs', 'core'],
      equipment: ['none'],
      compound: true,
      contraindications: []
    },
    {
      id: 'push_up',
      name: 'שכיבות סמיכה',
      he: 'שכיבות סמיכה',
      muscles: ['chest', 'triceps', 'core'],
      equipment: ['none'],
      compound: true,
      contraindications: ['wrist_pain', 'shoulder_pain']
    },
    {
      id: 'glute_bridge',
      name: 'גשר עכוז',
      he: 'גשר עכוז',
      muscles: ['legs', 'core'],
      equipment: ['none'],
      compound: true,
      contraindications: []
    }
  ];

  function normalizeList(value) {
    if (!value) return [];
    if (Array.isArray(value)) return value.map((v) => String(v).toLowerCase().trim()).filter(Boolean);
    return String(value)
      .toLowerCase()
      .split(/[,\s]+/)
      .map((v) => v.trim())
      .filter(Boolean);
  }

  function catalogList(catalog) {
    if (!catalog) return [];
    if (Array.isArray(catalog)) return catalog.filter(Boolean);
    if (typeof catalog === 'object') {
      return Object.keys(catalog)
        .filter((k) => k.charAt(0) !== '_')
        .map((id) => {
          const e = catalog[id] || {};
          return Object.assign({ id: e.id || id }, e);
        });
    }
    return [];
  }

  function exerciseName(ex) {
    return String((ex && (ex.name || ex.he || ex.title || ex.id)) || 'תרגיל');
  }

  function exerciseEquipment(ex) {
    const raw = ex ? ex.equipment : null;
    if (!raw) return ['none'];
    if (Array.isArray(raw)) return raw.map((v) => String(v).toLowerCase().trim()).filter(Boolean);
    return [String(raw).toLowerCase().trim()];
  }

  function isCompound(ex) {
    if (!ex) return false;
    if (ex.compound === true || ex.isCompound === true) return true;
    if (String(ex.type || ex.category || '').toLowerCase() === 'compound') return true;
    if (Array.isArray(ex.muscles) && ex.muscles.length >= 2) return true;
    const name = exerciseName(ex).toLowerCase();
    return /סקוואט|squat|שכיבות|push|מתח|pull|דדליפט|deadlift|מכרעים|lunge|חתירה|row|גשר|bridge|בורפי|burpee/.test(
      name
    );
  }

  function isSafe(ex, limitations) {
    if (!limitations.length) return true;
    const blocked = []
      .concat(Array.isArray(ex.contraindications) ? ex.contraindications : [])
      .concat(Array.isArray(ex.limitations) ? ex.limitations : [])
      .map((v) => String(v).toLowerCase().trim());
    const name = exerciseName(ex).toLowerCase();
    const muscles = (Array.isArray(ex.muscles) ? ex.muscles : []).map((m) => String(m).toLowerCase());
    for (const lim of limitations) {
      if (blocked.includes(lim)) return false;
      if (blocked.some((b) => b && (b.includes(lim) || lim.includes(b)))) return false;
      if (name.includes(lim)) return false;
      if (muscles.includes(lim)) return false;
    }
    return true;
  }

  function matchesEquipment(ex, available) {
    if (!available.length) return true;
    const eq = exerciseEquipment(ex);
    if (eq.length === 0) return true;
    if (eq.includes('none') || eq.includes('bodyweight') || eq.includes('')) return true;
    return eq.some((e) => available.includes(e));
  }

  function clampDuration(options) {
    let raw = null;
    if (options && typeof options === 'object') {
      raw = options.durationMinutes ?? options.duration_minutes ?? options.minutes ?? options.duration ?? null;
    }
    const n = Number(raw);
    if (!Number.isFinite(n) || n <= 0) return 15;
    return Math.min(15, Math.max(10, Math.round(n)));
  }

  function buildExpressWorkout(options, catalog) {
    const opts = options && typeof options === 'object' ? options : {};
    const durationMinutes = clampDuration(opts);
    const restSeconds = 40;
    const available = normalizeList(opts.equipment || opts.availableEquipment || opts.equipmentList || opts.gear);
    const limitations = normalizeList(
      opts.limitations || opts.limitation || opts.contraindications || opts.restrictions
    );
    const list = catalogList(catalog);
    const isFallbackCatalog = list.length === 0;

    const pool = list.filter((ex) => isSafe(ex, limitations) && matchesEquipment(ex, available));
    // Prefer compound exercises, then fill with other safe exercises.
    const compound = pool.filter(isCompound);
    const restPool = pool.filter((ex) => !isCompound(ex));
    let selected = compound.slice(0, 3);
    if (selected.length < 2) {
      for (const ex of restPool) {
        if (selected.length >= 3) break;
        if (!selected.includes(ex)) selected.push(ex);
      }
    }
    selected = selected.slice(0, 3);

    let isFallback = false;
    if (selected.length < 2) {
      isFallback = true;
      const fb = FALLBACK_EXERCISES.filter((ex) => isSafe(ex, limitations) && matchesEquipment(ex, available));
      selected = (fb.length >= 2 ? fb : FALLBACK_EXERCISES.filter((ex) => isSafe(ex, limitations))).slice(0, 3);
      if (selected.length < 2) selected = FALLBACK_EXERCISES.slice(0, 2);
    }
    if (isFallbackCatalog) isFallback = true;

    const rounds = durationMinutes <= 10 ? 3 : 4;
    const exercises = selected.slice(0, 3).map((ex) => ({
      id: ex.id || exerciseName(ex),
      name: exerciseName(ex),
      he: exerciseName(ex),
      muscles: Array.isArray(ex.muscles) ? [...ex.muscles] : [],
      equipment: exerciseEquipment(ex),
      compound: isCompound(ex),
      sets: rounds,
      reps: '10-12',
      restSeconds,
      rest_seconds: restSeconds
    }));

    const format = exercises.length === 2 ? 'superset' : 'circuit';
    return {
      title: 'אימון בזק',
      durationMinutes,
      duration_minutes: durationMinutes,
      totalMinutes: durationMinutes,
      format,
      structure: format,
      mode: 'express',
      restSeconds,
      rest_seconds: restSeconds,
      rounds,
      sets: rounds,
      exercises,
      blocks: [{ type: format, name: format === 'superset' ? 'סופר-סט' : 'מחזור קצר', rounds, restSeconds, exercises }],
      equipment: available,
      limitations,
      isFallback,
      fallback: isFallback
    };
  }

  return { buildExpressWorkout, FALLBACK_EXERCISES };
});
