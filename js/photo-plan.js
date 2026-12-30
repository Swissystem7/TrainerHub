// Photo workout (photo-workout.html): which exercises fit an object. The choice goes by what the object can do
// (carry weight, be lifted, be leaned on), so it also works for things nobody listed.
((root) => {
  /* move = drawing. alt = the same work without the object. cue = two short lines. */
  const EX = {
    stepup: {
      he: 'עלייה על החפץ ברגל אחת',
      alt: 'lunge',
      cue: 'כל כף הרגל על המשטח. דוחפים מהעקב, יורדים לאט ומחליפים רגל.'
    },
    incline: {
      he: 'שכיבות סמיכה בשיפוע',
      alt: 'pushup',
      cue: 'ידיים על קצה המשטח, גוף ישר מהראש לעקב. מורידים חזה אל הקצה.'
    },
    decline: {
      he: 'שכיבות סמיכה, רגליים למעלה',
      alt: 'pushup',
      cue: 'כפות הרגליים על המשטח, בטן אסופה. לא נותנים לגב לשקוע.'
    },
    split: {
      he: 'סקוואט מפוצל, רגל אחורית על החפץ',
      alt: 'lunge',
      cue: 'רוב המשקל על הרגל הקדמית. יורדים ישר למטה, ואז מחליפים רגל.'
    },
    sit: { he: 'סקוואט עד נגיעה', alt: 'squat', cue: 'אגן אחורה עד נגיעה קלה במשטח, ועולים. לא נופלים לישיבה.' },
    dip: {
      he: 'מקבילים על הקצה',
      alt: 'pushup',
      cue: 'כתפיים רחוקות מהאוזניים, יורדים עד שהמרפק ב-90 מעלות. כואב בכתף? עוצרים.'
    },
    bridge: { he: 'גשר, רגליים על החפץ', alt: 'bridge0', cue: 'עקבים על המשטח, מרימים אגן ומכווצים ישבן שנייה למעלה.' },
    calf: {
      he: 'עליות עקב על המדרגה',
      alt: 'squat',
      cue: 'חצי כף רגל על הקצה, עולים גבוה ויורדים לאט. אפשר להחזיק במשהו.'
    },
    wallsit: { he: 'ישיבת קיר', alt: 'squat', cue: 'גב צמוד, ברכיים ב-90 מעלות, נושמים.' },
    wallpush: {
      he: 'שכיבות סמיכה בעמידה',
      alt: 'pushup',
      cue: 'ידיים בגובה החזה, גוף ישר. ככל שהרגליים רחוקות יותר, קשה יותר.'
    },
    deadlift: { he: 'הרמה מהרצפה', alt: 'hinge', cue: 'גב ישר, החפץ קרוב לרגליים. דוחפים את הרצפה ונעמדים.' },
    row: { he: 'חתירה בהטיה', alt: 'superman', cue: 'גו נטוי וגב ישר. מושכים את המרפק לאחור, לא את הכתף למעלה.' },
    goblet: { he: 'סקוואט עם החפץ על החזה', alt: 'squat', cue: 'מחבקים את החפץ צמוד לחזה. ברכיים בכיוון האצבעות.' },
    ohp: { he: 'לחיצה מעל הראש', alt: 'pike', cue: 'רק עם חפץ קל שנוח לאחוז. בטן אסופה, לא מקשיתים את הגב.' },
    hang: {
      he: 'תלייה',
      alt: 'plank',
      cue: 'אחיזה מלאה, כתפיים פעילות. יורדים בשליטה, לא קופצים.',
      move: 'hangHold',
      m: ['back', 'forearms']
    },
    pullup: {
      he: 'מתח',
      alt: 'superman',
      cue: 'מתחילים מתלייה, מושכים חזה אל המוט ויורדים לאט.',
      move: 'pullup',
      m: ['back', 'biceps']
    },
    legraise: {
      he: 'הרמות רגליים בתלייה',
      alt: 'climb',
      cue: 'מרימים בלי תנופה. קשה? ברכיים כפופות.',
      move: 'legraise',
      m: ['core']
    },
    // no object needed
    squat: {
      he: 'סקוואט',
      cue: 'אגן אחורה ולמטה, חזה פתוח, עקבים על הרצפה.',
      move: 'squat',
      m: ['legs', 'glutes'],
      free: 1
    },
    lunge: {
      he: 'מכרעים',
      cue: 'צעד ארוך, ברך אחורית כמעט לרצפה. מחליפים רגל.',
      move: 'lunge',
      m: ['legs', 'glutes'],
      free: 1
    },
    pushup: {
      he: 'שכיבות סמיכה',
      cue: 'גוף ישר. מתחילים יכולים על הברכיים.',
      move: 'pushup',
      m: ['chest', 'triceps'],
      free: 1
    },
    pike: { he: 'שכיבות סמיכה בפייק', cue: 'אגן גבוה, הראש יורד בין הידיים.', move: 'pike', m: ['shoulders'], free: 1 },
    plank: { he: 'פלאנק', cue: 'מרפקים מתחת לכתפיים, בטן וישבן אסופים.', move: 'plank', m: ['core'], free: 1 },
    reachplank: {
      he: 'פלאנק עם שליחת יד אל החפץ',
      alt: 'plank',
      cue: 'שולחים יד לסירוגין לכיוון החפץ, בלי לסובב את האגן.',
      move: 'plankTap',
      m: ['core', 'shoulders']
    },
    climb: { he: 'מטפס הרים', cue: 'ידיים מתחת לכתפיים, ברך לחזה בקצב.', move: 'climb', m: ['core', 'legs'], free: 1 },
    bridge0: {
      he: 'גשר על הרצפה',
      cue: 'עקבים קרובים לישבן, מרימים אגן ומכווצים.',
      move: 'bridge',
      m: ['glutes', 'legs'],
      free: 1
    },
    superman: {
      he: 'סופרמן',
      cue: 'שוכבים על הבטן, מרימים ידיים ורגליים מעט ומחזיקים שנייה.',
      move: 'superman',
      m: ['back'],
      free: 1
    },
    hinge: {
      he: 'הטיה על רגל אחת',
      cue: 'גב ישר, האגן הולך אחורה. ליד משהו יציב אם צריך.',
      move: 'single',
      m: ['legs', 'glutes'],
      free: 1
    },
    run: {
      he: 'ריצה הלוך וחזור עד החפץ',
      alt: 'climb',
      cue: 'רצים עד החפץ, מאטים לפניו וחוזרים. לא נוגעים.',
      move: 'run',
      m: ['legs']
    }
  };
  const KIND = {
    S: { he: 'משטח יציב', hint: 'אפשר לעמוד או להישען עליו' },
    L: { he: 'אפשר להרים', hint: 'חפץ נייד שנוח לאחוז' },
    V: { he: 'קיר או עמוד', hint: 'קבוע, אפשר להישען עליו' },
    O: { he: 'מוט מעל הראש', hint: 'קבוע, אפשר להיתלות עליו' },
    N: { he: 'רק סימון', hint: 'לא נוגעים, מתאמנים לידו' }
  };
  function pick(kind, h, adv, noStep) {
    // soft or tippable seats: sit and lean, never stand on them
    if (kind === 'S' && noStep)
      return adv ? ['sit', 'split', 'dip', 'incline', 'climb'] : ['sit', 'incline', 'bridge', 'lunge', 'plank'];
    if (kind === 'S') {
      if (h < 25)
        return adv ? ['stepup', 'decline', 'calf', 'climb', 'lunge'] : ['stepup', 'calf', 'bridge', 'incline', 'plank'];
      if (h <= 58)
        return adv ? ['stepup', 'decline', 'split', 'dip', 'climb'] : ['stepup', 'incline', 'sit', 'bridge', 'plank'];
      return adv ? ['incline', 'lunge', 'pushup', 'hinge', 'climb'] : ['incline', 'squat', 'bridge0', 'lunge', 'plank'];
    }
    if (kind === 'V')
      return adv
        ? ['wallsit', 'pushup', 'lunge', 'wallpush', 'climb']
        : ['wallpush', 'wallsit', 'squat', 'bridge0', 'plank'];
    if (kind === 'L') {
      const up = h <= 40 ? 'ohp' : 'pushup';
      return adv
        ? ['deadlift', 'goblet', h <= 52 ? 'row' : 'superman', up, 'climb']
        : ['deadlift', 'goblet', h <= 52 ? 'row' : 'superman', 'bridge0', 'plank'];
    }
    if (kind === 'O')
      return adv ? ['pullup', 'legraise', 'lunge', 'pushup', 'climb'] : ['hang', 'squat', 'pushup', 'bridge0', 'plank'];
    return adv ? ['run', 'reachplank', 'lunge', 'pushup', 'climb'] : ['run', 'reachplank', 'squat', 'bridge0', 'plank'];
  }
  function build({ kind, h, adv, without, noStep }) {
    const seen = new Set();
    const list = pick(kind, h, adv, noStep).map((id) => {
      let x = without && !EX[id].free ? EX[id].alt : id;
      if (seen.has(x))
        x = ['squat', 'bridge0', 'superman', 'pushup', 'plank', 'climb', 'lunge'].find((q) => !seen.has(q));
      seen.add(x);
      return { id: x, ...EX[x] };
    });
    const work = adv ? 40 : 30,
      rest = adv ? 20 : 30,
      rounds = adv ? 3 : 2;
    return { list, work, rest, rounds, minutes: Math.round((list.length * (work + rest) * rounds) / 60) };
  }
  // Soft or tippable seats: sit and lean, never stand on them.
  const noStep = (he) => /^(כיסא|כורסה|ספה|מיטה|הדום|שרפרף|צמיג)/.test(String(he || ''));
  // An exercise that touches the object: it carries the trainee, is leaned on, or is lifted.
  const touches = (kind, ex) => kind !== 'N' && !ex.free;
  // The question asked before the workout. It is about the object in the photo, so a
  // different object (or a different use of it) asks again.
  const ASK = {
    S: 'בדקתי ביד: החפץ יציב, לא זז ולא מחליק, ויכול לשאת אותי.',
    V: 'בדקתי ביד: זה קבוע במקום ויכול לשאת הישענות.',
    O: 'בדקתי: המוט קבוע ויכול לשאת את כל המשקל שלי.',
    L: 'בדקתי: נוח לאחוז בו, הוא סגור ולא כבד מדי בשבילי.'
  };
  function canStart({ kind, list, checked }) {
    return !!list?.length && (checked === true || !list.some((ex) => touches(kind, ex)));
  }
  // The same phases workout every other screen builds, for live workout mode and the journal.
  function toWorkout(plan, { name, kind }) {
    return {
      title: `אימון מתמונה: ${name || 'החפץ שלי'}`,
      duration_minutes: plan.minutes,
      participants: 1,
      equipment: ['none'],
      intensity: plan.rounds > 2 ? 'high' : 'medium',
      source: 'photo-workout',
      phases: [
        {
          name: 'Main',
          duration_minutes: plan.minutes,
          exercises: plan.list.map((ex) => ({
            name: ex.he,
            id: null,
            sets: plan.rounds,
            reps: null,
            duration_seconds: plan.work,
            rest_seconds: plan.rest,
            notes: touches(kind, ex) ? `${ex.cue} רק על חפץ שבדקתם שהוא יציב.` : ex.cue
          }))
        }
      ]
    };
  }
  // What the journal gets: only sets that were finished count.
  function result(_plan, name, done, seconds, doneAt) {
    return {
      title: `אימון מתמונה: ${name || 'החפץ שלי'}`,
      doneAt,
      minutes: done.length ? Math.max(1, Math.round(seconds / 60)) : 0,
      exercises: new Set(done).size,
      sets: done.length,
      skipped: 0,
      rpe: null
    };
  }
  const api = { EX, KIND, ASK, build, noStep, touches, canStart, toWorkout, result };
  root.THPhotoPlan = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
