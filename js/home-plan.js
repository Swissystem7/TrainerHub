// A workout as a timeline: what the drawn trainee does, second by second, and
// what a live session leaves in the journal. No DOM here.
// Browser: window.THHomePlan. Node: module.exports.
((root) => {
  const SECONDS_PER_REP = 3; // the same pace js/session-builder.js plans with

  function repRange(reps) {
    const m = String(reps || '').match(/(\d+)(?:\s*[-–]\s*(\d+))?/);
    return m ? Math.round((Number(m[1]) + Number(m[2] || m[1])) / 2) : 0;
  }

  function phaseKind(name) {
    if (/^warm|חימום/i.test(name || '')) return 'warm';
    return /^cool|שחרור/i.test(name || '') ? 'cool' : 'main';
  }

  // lookup(ex) gives the catalog entry of an exercise, or null.
  // steps: one per exercise. parts: every set and every rest, in order.
  function timeline(workout, lookup) {
    const steps = [];
    const parts = [];
    let at = 0;
    const add = (part) => {
      parts.push({ ...part, from: at });
      at += part.len;
    };
    for (const phase of workout?.phases || []) {
      const kind = phaseKind(phase?.name);
      for (const ex of phase?.exercises || []) {
        if (!ex) continue;
        const entry = lookup(ex) || {};
        const reps = repRange(ex.reps);
        const work = Number(ex.duration_seconds) || reps * SECONDS_PER_REP || 30;
        const rest = Number(ex.rest_seconds) || 0;
        const sets = Math.max(1, Math.floor(Number(ex.sets)) || 1);
        const step = { ex, entry, kind, name: ex.name || ex.id || '', reps, work, rest, sets, from: at };
        step.muscles = kind === 'main' ? entry.muscles || [] : [];
        for (let set = 0; set < sets; set++) {
          add({ step: steps.length, set, kind: kind === 'main' ? 'set' : 'ease', len: work });
          if (rest) add({ step: steps.length, set, kind: 'rest', len: rest });
        }
        step.to = at;
        steps.push(step);
      }
    }
    return { steps, parts, total: at };
  }

  function clock(seconds) {
    const s = Math.max(0, Math.floor(seconds));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  function spell(seconds) {
    if (seconds < 90) return `${Math.round(seconds)} שנ׳`;
    const minutes = Math.round(seconds / 60);
    return `${minutes} דקות`;
  }

  // «2 × 8-12 · מנוחה 60 שנ׳», «3 דקות». A pasted row also keeps its notes.
  function dose(step) {
    const bits = [];
    const { ex } = step;
    if (step.kind !== 'main') bits.push(spell(step.work * step.sets));
    else if (ex.reps) bits.push(`${step.sets} × ${ex.reps}`);
    else if (step.sets === 1) bits.push(ex.duration_seconds ? spell(step.work) : 'סט אחד');
    else bits.push(ex.duration_seconds ? `${step.sets} × ${spell(step.work)}` : `${step.sets} סטים`);
    if (step.kind === 'main' && step.rest) bits.push(`מנוחה ${step.rest} שנ׳`);
    for (const note of String(ex.notes || '').split(' · ')) {
      if (note.trim() && note.trim() !== 'חסר סרטון') bits.push(note.trim());
    }
    return bits.join(' · ');
  }

  // A set counts when it ran to its end, or when «לשלב הבא» was pressed after a
  // third of its time: people finish their reps faster than the plan's pace.
  function countsAsDone(part, seconds) {
    return part.kind === 'set' && seconds >= part.len / 3;
  }

  // The record TH.recordFinishedWorkout writes to the journal. Reps and weights
  // are not measured here, so none are written.
  // A set that was passed without being done is a skip; one never reached is not.
  function sessionResult(plan, session, doneAt) {
    const { done, reached, seconds } = session;
    const sets = plan.parts.filter((p, i) => p.kind === 'set' && done.has(i));
    const skipped = plan.parts.filter((p, i) => p.kind === 'set' && i < reached && !done.has(i));
    return {
      title: plan.title || 'אימון',
      doneAt,
      minutes: sets.length ? Math.max(1, Math.round(seconds / 60)) : 0,
      exercises: new Set(sets.map((p) => p.step)).size,
      sets: sets.length,
      skipped: skipped.length,
      rpe: null
    };
  }

  const api = { timeline, clock, dose, countsAsDone, sessionResult };
  root.THHomePlan = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
