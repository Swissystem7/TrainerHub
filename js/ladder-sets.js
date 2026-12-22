/**
 * Quality Rep Ladder Set Builder (1-2-3-4-5) for pull-ups & push-ups.
 * Submaximal volume ladders without training to failure.
 * UMD / CommonJS compatible. Namespace: window.THLadderSets
 */
((root) => {
  const DEFAULT_MAX_REPS = 6;
  const DEFAULT_RUNGS = 5;
  const MAX_ALLOWED_RUNGS = 10;

  function toPositiveInt(val, fallback) {
    if (val === null || val === undefined || val === '') return fallback;
    const num = Number(val);
    if (!Number.isFinite(num) || num <= 0) return fallback;
    return Math.floor(num);
  }

  function buildRepLadderScheme(maxReps, rungsCount) {
    const safeMax = toPositiveInt(maxReps, DEFAULT_MAX_REPS);
    const requestedRungs = Math.min(MAX_ALLOWED_RUNGS, Math.max(1, toPositiveInt(rungsCount, DEFAULT_RUNGS)));

    // Keep every rung strictly below maxReps (submaximal / non-failure) when maxReps > 1.
    const nonFailureCeiling = safeMax > 1 ? safeMax - 1 : 1;
    const effectiveRungs = Math.max(1, Math.min(requestedRungs, nonFailureCeiling));

    const rungs = [];
    const restBetweenRungs = [];
    let totalReps = 0;

    for (let i = 1; i <= effectiveRungs; i++) {
      rungs.push(i);
      totalReps += i;
      if (i < effectiveRungs) {
        // Short rest between rungs: 10s base + 5s per completed rep (capped at 45s)
        restBetweenRungs.push(Math.min(45, 10 + i * 5));
      }
    }

    const avgRest =
      restBetweenRungs.length > 0
        ? Math.round(restBetweenRungs.reduce((sum, s) => sum + s, 0) / restBetweenRungs.length)
        : 15;

    const schemeLabel = rungs.join('-');
    const summaryHe =
      'סולם ' +
      schemeLabel +
      ' · סה״כ ' +
      totalReps +
      ' חזרות · מנוחה קצרה ' +
      avgRest +
      ' שנ׳ בין שלבים (ללא הגעה לכשל)';

    return {
      maxReps: safeMax,
      rungsCount: effectiveRungs,
      rungs: rungs,
      schemeLabel: schemeLabel,
      totalReps: totalReps,
      restSeconds: avgRest,
      restBetweenRungs: restBetweenRungs,
      submaximal: safeMax > 1 ? rungs[rungs.length - 1] < safeMax : true,
      summaryHe: summaryHe
    };
  }

  const api = {
    buildRepLadderScheme: buildRepLadderScheme
  };

  root.THLadderSets = api;
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : this);
