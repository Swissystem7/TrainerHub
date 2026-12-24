/**
 * Beginner Walk-Run 3K progression planner (THCouchTo3K).
 * Client/Node compatible UMD/CommonJS module.
 */
((root) => {
  var WEEKLY_PLANS = [
    {
      week: 1,
      title: 'שבוע 1 — היכרות והסתגלות',
      sessionsPerWeek: 3,
      warmupMinutes: 5,
      cooldownMinutes: 5,
      runSeconds: 60,
      walkSeconds: 120,
      rounds: 6,
      totalRunMinutes: 6,
      totalWalkMinutes: 12,
      totalMinutes: 28,
      cue: 'ריצה קלה בקצב דיבור, נשימה רגועה.'
    },
    {
      week: 2,
      title: 'שבוע 2 — הארכת מקטעי ריצה',
      sessionsPerWeek: 3,
      warmupMinutes: 5,
      cooldownMinutes: 5,
      runSeconds: 90,
      walkSeconds: 105,
      rounds: 6,
      totalRunMinutes: 9,
      totalWalkMinutes: 10.5,
      totalMinutes: 30,
      cue: 'שמרו על צעדים קצרים וקלילים, בלי להאיץ בסוף המקטע.'
    },
    {
      week: 3,
      title: 'שבוע 3 — איזון ריצה והליכה',
      sessionsPerWeek: 3,
      warmupMinutes: 5,
      cooldownMinutes: 5,
      runSeconds: 120,
      walkSeconds: 90,
      rounds: 6,
      totalRunMinutes: 12,
      totalWalkMinutes: 9,
      totalMinutes: 31,
      cue: 'התמקדו ביציבה זקופה ובקצב אחיד בכל סבב.'
    },
    {
      week: 4,
      title: 'שבוע 4 — בניית רצף אירובי',
      sessionsPerWeek: 3,
      warmupMinutes: 5,
      cooldownMinutes: 5,
      runSeconds: 180,
      walkSeconds: 75,
      rounds: 5,
      totalRunMinutes: 15,
      totalWalkMinutes: 6.25,
      totalMinutes: 31,
      cue: 'מנוחת ההליכה קצרה יותר — התחילו כל מקטע ריצה ברגוע.'
    },
    {
      week: 5,
      title: 'שבוע 5 — מעבר לרצפים ארוכים',
      sessionsPerWeek: 3,
      warmupMinutes: 5,
      cooldownMinutes: 5,
      runSeconds: 240,
      walkSeconds: 60,
      rounds: 4,
      totalRunMinutes: 16,
      totalWalkMinutes: 4,
      totalMinutes: 30,
      cue: 'נשמו עמוק במקטע ההליכה והימנעו מספרינטים.'
    },
    {
      week: 6,
      title: 'שבוע 6 — רצף 3 ק״מ מלא',
      sessionsPerWeek: 3,
      warmupMinutes: 5,
      cooldownMinutes: 5,
      runSeconds: 300,
      walkSeconds: 30,
      rounds: 4,
      totalRunMinutes: 20,
      totalWalkMinutes: 2,
      totalMinutes: 32,
      cue: 'שמרו על קצב שווה לאורך 3 ק״מ, עם התאוששות קצרה במידת הצורך.'
    }
  ];

  function clampWeek(weekNumber) {
    if (weekNumber === null || weekNumber === undefined || weekNumber === '' || typeof weekNumber === 'boolean') {
      return 1;
    }
    var n = Number(weekNumber);
    if (!Number.isFinite(n)) {
      return 1;
    }
    var rounded = Math.round(n);
    if (rounded < 1) return 1;
    if (rounded > 6) return 6;
    return rounded;
  }

  function formatInterval(seconds) {
    var sec = Math.max(0, Math.round(Number(seconds) || 0));
    if (sec < 60) {
      return `${sec} שנ׳`;
    }
    var mins = Math.floor(sec / 60);
    var rem = sec % 60;
    if (rem === 0) {
      return `${mins} דק׳`;
    }
    var remStr = rem < 10 ? `0${rem}` : String(rem);
    return `${mins}:${remStr} דק׳`;
  }

  function getWalkRunWeekPlan(weekNumber) {
    var week = clampWeek(weekNumber);
    var plan = WEEKLY_PLANS[week - 1];
    return Object.assign({}, plan);
  }

  function formatWalkRunSession(plan) {
    var p = plan && typeof plan === 'object' && typeof plan.week === 'number' ? plan : getWalkRunWeekPlan(plan?.week);
    var title = p.title || `שבוע ${clampWeek(p.week)}`;
    var warmup = p.warmupMinutes || 5;
    var cooldown = p.cooldownMinutes || 5;
    var rounds = p.rounds || 1;
    var runText = formatInterval(p.runSeconds);
    var walkText = formatInterval(p.walkSeconds);
    var totalRun = p.totalRunMinutes != null ? p.totalRunMinutes : Math.round(((p.runSeconds || 0) * rounds) / 60);
    var sessions = p.sessionsPerWeek || 3;

    return `${title}: חימום ${warmup} דק׳ · ${rounds} סבבים של ${runText} ריצה / ${walkText} הליכה · קירור ${cooldown} דק׳ (סה״כ ${totalRun} דק׳ ריצה · ${sessions} אימונים בשבוע).`;
  }

  var api = {
    getWalkRunWeekPlan: getWalkRunWeekPlan,
    formatWalkRunSession: formatWalkRunSession
  };

  root.THCouchTo3K = api;
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : this);
