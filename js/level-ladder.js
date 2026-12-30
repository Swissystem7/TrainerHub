// One workout, three levels: finds the movement behind an exercise and gives the
// beginner / intermediate / advanced version of it, with one dose each. Pure: the
// data (content/group-levels/level-ladder.json) is handed in through load().
((root) => {
  const LEVELS = ['beginner', 'intermediate', 'advanced'];
  const UNITS = { reps: 'חזרות', sec: 'שניות', m: 'מטר' };
  const LETTER = 'a-z0-9א-ת';
  // Words that name the movement only in one place: «עליות בטן» are sit-ups, «עלייה
  // על כיסא» is a step-up and «לחיצת חזה בכריעה» is done kneeling.
  const STRICT = { עליות: /^עליות$/, כיסא: /^כיסא$/, כריעה: /^כריעה/ };
  // Other movements that share a keyword with a pattern.
  const NOT_THIS = {
    push: /push (press|down)|דיפס/,
    lunge: /עמידת מכרע/,
    // «הרמות ברכיים על מוט מתח»: the bar, not the pull-up.
    pull: /face pull|pull (apart|over|through|down)|^(?!עליות|מתח).*מוט מתח/,
    row: /אנכית|upright/,
    sprint: /דלגית/
  };
  const STRETCH = /^(מתיחת|מתיחות|שחרור) /;
  const JUMP = /קפיצ|גאמפינג|ברפי|ספרינט/;

  let patterns = [];

  function normalize(text) {
    return String(text == null ? '' : text)
      .toLowerCase()
      .replace(/['"`׳״‘’“”]/g, '')
      .replace(new RegExp('[^' + LETTER + ']+', 'g'), ' ')
      .trim();
  }

  // A keyword counts at the start of a word (after ו/ה/ב/ל), so «מתח» is not found
  // inside «מתחת» and «row» is not found inside «throw».
  function keywordRegex(keyword) {
    const key = normalize(keyword);
    if (/[a-z]/.test(key)) return new RegExp('(^| )' + key + '(s|ups?)?( |$)');
    const ending = key.length > 3 ? '' : '( |$)';
    return new RegExp('(^| )[והבל]?' + key + ending);
  }

  function isJump(nameHe) {
    // «בלי קפיצה» says there is no jump.
    return JUMP.test(normalize(nameHe).replace(/בלי קפיצ[א-ת]*/g, ''));
  }

  function levelErrors(level, where) {
    const errors = [];
    if (!level || typeof level !== 'object') return [where + ': missing'];
    if (typeof level.name_he !== 'string' || !level.name_he.trim()) errors.push(where + ': name_he');
    if (!(Number.isFinite(level.amount) && level.amount > 0)) errors.push(where + ': amount');
    if (!Object.hasOwn(UNITS, level.unit)) errors.push(where + ': unit');
    return errors;
  }

  function patternErrors(pattern, index) {
    const id = pattern?.id || '#' + index;
    if (!pattern?.id || !Array.isArray(pattern.match) || !pattern.match.some(normalize)) return [id + ': id or match'];
    const errors = LEVELS.flatMap((level) => levelErrors(pattern.levels?.[level], id + '.' + level));
    if (pattern.low_impact) errors.push(...levelErrors(pattern.low_impact, id + '.low_impact'));
    else if (LEVELS.some((level) => isJump(pattern.levels?.[level]?.name_he)))
      errors.push(id + ': jump, no low_impact');
    return errors;
  }

  // Keeps the ladders only when all of them are valid. Returns {ok, errors}.
  function load(data) {
    const list = data && Array.isArray(data.patterns) ? data.patterns : [];
    const errors = list.length ? list.flatMap(patternErrors) : ['no patterns'];
    if (errors.length === 0) {
      patterns = list.map((pattern) => ({
        ...pattern,
        keys: pattern.match.map((word) => STRICT[normalize(word)] || keywordRegex(word))
      }));
    }
    return { ok: errors.length === 0, errors };
  }

  function findPattern(text) {
    const name = normalize(text);
    if (!name || STRETCH.test(name)) return null;
    const bare = name.replace(/\d+/g, ' ').replace(/\s+/g, ' ').trim();
    return patterns.find((p) => !NOT_THIS[p.id]?.test(name) && p.keys.some((key) => key.test(bare))) || null;
  }

  function aliasOf(name) {
    return typeof root.TH?.aliasId === 'function' ? root.TH.aliasId(name) : null;
  }

  function matchPattern(exerciseName) {
    const found = findPattern(exerciseName) || findPattern(aliasOf(exerciseName));
    return found ? found.id : null;
  }

  function matchExercise(exercise) {
    if (!exercise || typeof exercise !== 'object') return matchPattern(exercise);
    return matchPattern(exercise.name) || matchPattern(exercise.id);
  }

  function doseHe(level) {
    return level.amount + ' ' + UNITS[level.unit] + (level.per_side ? ' לכל רגל' : '');
  }

  // exercise: a phases exercise ({name, id}) or a name. null when no ladder fits.
  function levelsFor(exercise, opts) {
    const id = matchExercise(exercise);
    const pattern = patterns.find((p) => p.id === id);
    if (!pattern) return null;
    const out = {};
    for (const level of LEVELS) {
      const own = pattern.levels[level];
      const pick = opts?.lowImpact && pattern.low_impact && isJump(own.name_he) ? pattern.low_impact : own;
      out[level] = { name_he: pick.name_he, dose_he: doseHe(pick) };
    }
    return out;
  }

  // The same workout with levels on every exercise (null when no ladder fits) and
  // the names without a ladder in unmatched. The given workout is not changed.
  function ladderWorkout(workout, opts) {
    const unmatched = [];
    const phases = (workout?.phases || []).map((phase) => ({
      ...phase,
      exercises: (phase.exercises || []).map((exercise) => {
        const levels = levelsFor(exercise, opts);
        if (!levels) unmatched.push(exercise.name);
        return { ...exercise, levels };
      })
    }));
    return { ...workout, phases, unmatched };
  }

  const api = { LEVELS, load, matchPattern, levelsFor, ladderWorkout };
  root.THLevelLadder = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
