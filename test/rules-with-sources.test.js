'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const THRules = require('../js/rules-with-sources.js');
const THEngine = require('../js/session-builder.js');
const THInfer = require('../js/infer.js');
const THPrompt = require('../js/prompt-parser.js');
const THAnalyzer = require('../js/analyzer.js');
const TH = require('../js/core.js');

const root = path.join(__dirname, '..');
const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const rulesSourceCode = fs.readFileSync(path.join(root, 'js/rules-with-sources.js'), 'utf8');

const FULL = 'אימון בטן למתחילים של 45 דקות בלי ציוד ל-12 חניכים למטרת כוח';

function byId(result, id) {
  return result.rules.filter(function (r) { return r.id === id; })[0];
}

test('rulesWithSources returns every workout rule with a named source', function () {
  const result = THRules.rulesWithSources(FULL);

  assert.equal(result.description, FULL);
  assert.ok(Array.isArray(result.rules));
  assert.equal(result.rules.length, THRules.RULE_IDS.length);
  assert.ok(result.rules.length >= 8, 'a plan is built from at least 8 assumptions');
  assert.deepEqual(result.rules.map(function (r) { return r.id; }), THRules.RULE_IDS);

  for (const rule of result.rules) {
    assert.equal(typeof rule.id, 'string', 'rule id');
    assert.ok(rule.he.length > 0, rule.id + ' has a Hebrew description');
    assert.ok(rule.detail.length > 0, rule.id + ' explains itself');
    assert.ok(String(rule.value).length > 0, rule.id + ' has a value');
    assert.ok(rule.source && typeof rule.source === 'object', rule.id + ' has a source');
    assert.ok(THRules.SOURCES[rule.source.id], rule.id + ' points at a known source');
    assert.ok(rule.source.he.length > 0, rule.id + ' source is named in Hebrew');
    assert.ok(rule.source.kind.length > 0, rule.id + ' source has a kind');
  }

  const ids = result.rules.map(function (r) { return r.id; });
  assert.equal(new Set(ids).size, ids.length, 'rule ids are unique');
  for (const expected of ['duration', 'exercise_count', 'focus', 'goal', 'prescription',
    'equipment', 'level', 'participants', 'no_outcome_claims']) {
    assert.ok(ids.includes(expected), 'missing rule: ' + expected);
  }

  const listed = result.sources.map(function (s) { return s.id; });
  assert.equal(new Set(listed).size, listed.length, 'the source list has no duplicates');
  for (const rule of result.rules) {
    assert.ok(listed.includes(rule.source.id), rule.id + ' source is listed in result.sources');
  }
});

test('a rule taken from the request is credited to the request, a filled-in one to the default', function () {
  const asked = THRules.rulesWithSources(FULL);
  const bare = THRules.rulesWithSources('אימון');

  assert.equal(byId(asked, 'duration').source.id, 'prompt');
  assert.match(byId(asked, 'duration').value, /45 דקות/);
  assert.equal(byId(bare, 'duration').source.id, 'default');
  assert.match(byId(bare, 'duration').value, /20 דקות/);

  assert.equal(byId(asked, 'level').source.id, 'prompt');
  assert.match(byId(asked, 'level').value, /מתחיל/);
  assert.equal(byId(bare, 'level').source.id, 'default');

  assert.equal(byId(asked, 'equipment').source.id, 'prompt');
  assert.match(byId(asked, 'equipment').value, /משקל גוף/);
  assert.equal(byId(bare, 'equipment').source.id, 'catalog');

  assert.equal(byId(asked, 'focus').source.id, 'prompt');
  assert.match(byId(asked, 'focus').value, /ליבה/);
  assert.equal(byId(bare, 'focus').source.id, 'default');
  assert.match(byId(bare, 'focus').value, /גוף מלא/);

  assert.equal(byId(asked, 'goal').source.id, 'prompt');
  assert.match(byId(asked, 'goal').value, /כוח/);
  assert.equal(byId(bare, 'goal').source.id, 'default');

  assert.equal(byId(asked, 'participants').source.id, 'prompt');
  assert.match(byId(asked, 'participants').value, /12/);
  assert.match(byId(asked, 'participants').value, /תחנות/);
  assert.equal(byId(bare, 'participants').source.id, 'default');
  assert.match(byId(bare, 'participants').value, /1/);
});

test('engine rules quote the numbers the engine actually runs', function () {
  const asked = THRules.rulesWithSources(FULL);

  const prescription = byId(asked, 'prescription');
  const rx = THEngine.prescription({ goal: 'strength', focus: 'core' });
  assert.equal(prescription.source.id, 'engine');
  assert.match(prescription.value, new RegExp(String(rx.sets) + ' סטים'));
  assert.match(prescription.value, new RegExp(rx.reps));
  assert.match(prescription.value, new RegExp(String(rx.rest)));

  const count = byId(asked, 'exercise_count');
  assert.equal(count.source.id, 'engine');
  assert.match(count.value, new RegExp('^' + THEngine.wantedCount(45, rx) + ' תרגילים'));

  // A core-only request has no explicit goal, so the engine derives the prescription from the focus.
  const core = THRules.rulesWithSources('אימון בטן');
  assert.equal(byId(core, 'goal').source.id, 'engine');
  assert.match(byId(core, 'prescription').value, new RegExp(String(THEngine.prescription({ focus: 'core' }).rest)));
});

test('the honesty rule is always shown and names the outcome promise it blocks', function () {
  const clean = byId(THRules.rulesWithSources('אימון גב'), 'no_outcome_claims');
  assert.equal(clean.source.id, 'policy');
  assert.match(clean.value, /לא מבטיח/);

  const claim = byId(THRules.rulesWithSources('אימון שורף שומן מהר'), 'no_outcome_claims');
  assert.equal(claim.source.id, 'policy');
  assert.match(claim.value, /הבטחת תוצאה/);
  assert.notEqual(claim.value, clean.value, 'a request that promises an outcome is called out');
});

test('every source that cites a file cites a file that exists', function () {
  const refs = Object.keys(THRules.SOURCES).map(function (id) { return THRules.SOURCES[id].ref; });
  assert.ok(refs.filter(Boolean).length >= 3, 'at least three sources cite a file');
  for (const ref of refs) {
    if (!ref) continue;
    assert.equal(fs.existsSync(path.join(root, ref)), true, ref + ' should exist');
  }
});

test('findRule looks a single rule up by id or by words from its description', function () {
  const byKey = THRules.findRule(FULL, 'prescription');
  assert.ok(byKey);
  assert.equal(byKey.id, 'prescription');
  assert.ok(byKey.source.he.length > 0, 'a single rule still carries its source');

  assert.equal(THRules.findRule(FULL, 'מנוחה').id, 'prescription');
  assert.equal(THRules.findRule(FULL, 'משך האימון').id, 'duration');
  assert.equal(THRules.findRule(FULL, 'ציוד').id, 'equipment');
  assert.equal(THRules.findRule(FULL, 'כלל שלא קיים בכלל'), null);
  assert.equal(THRules.findRule(FULL, ''), null);
  assert.equal(THRules.findRule(FULL), null);
});

test('rulesWithSources accepts a parsed request or a built session, not only text', function () {
  const built = THEngine.buildSession('אימון בטן של 45 דקות');
  const fromSession = THRules.rulesWithSources(built);
  const fromRequest = THRules.rulesWithSources(built.request);

  assert.equal(byId(fromSession, 'duration').value, byId(fromRequest, 'duration').value);
  assert.equal(byId(fromSession, 'duration').source.id, 'prompt');
  assert.equal(fromSession.rules.length, THRules.RULE_IDS.length);

  const empty = THRules.rulesWithSources();
  assert.equal(empty.rules.length, THRules.RULE_IDS.length);
  assert.equal(byId(empty, 'duration').source.id, 'default');
});

test('rulesMarkup renders every rule with its source and escapes the description', function () {
  const result = THRules.rulesWithSources(FULL);
  const html = THRules.rulesMarkup(FULL);

  assert.match(html, /הנחות האימון/);
  for (const rule of result.rules) {
    assert.ok(html.includes('data-rule-id="' + rule.id + '"'), 'markup is missing rule ' + rule.id);
    assert.ok(html.includes(TH.esc(rule.he)), 'markup is missing the name of ' + rule.id);
    assert.ok(html.includes(TH.esc(rule.value)), 'markup is missing the value of ' + rule.id);
    assert.ok(html.includes(TH.esc(rule.source.he)), 'markup is missing the source of ' + rule.id);
  }

  const attack = THRules.rulesMarkup('<img src=x onerror=alert(1)> אימון גב');
  assert.doesNotMatch(attack, /<img/);
  assert.match(attack, /&lt;img/);
});

test('core exposes the rules API so every page can show them', function () {
  assert.equal(typeof TH.rulesWithSources, 'function');
  assert.equal(typeof TH.findRule, 'function');
  assert.equal(typeof TH.rulesMarkup, 'function');
  assert.equal(TH.rulesWithSources(FULL).rules.length, THRules.RULE_IDS.length);
  assert.equal(TH.findRule(FULL, 'duration').id, 'duration');
  assert.match(TH.rulesMarkup(FULL), /data-rule-id="duration"/);
});

test('the main page loads the rules module and renders the panel', function () {
  assert.match(indexHtml, /js\/rules-with-sources\.js/);
  assert.match(indexHtml, /TH\.rulesMarkup/);
  assert.match(indexHtml, /הנחות האימון/);
  assert.match(indexHtml, /\.rule-source/, 'the panel is styled on the page');
  // The panel must sit above the actions, so the rules can be read before the plan is started.
  assert.ok(indexHtml.indexOf('rulesMarkup') < indexHtml.indexOf('id="startBtn"'));
});

test('SOURCES defines complete metadata for every rule source and result.sources lists only used sources', () => {
  assert.deepEqual(THRules.SOURCES, {
    prompt: {
      id: 'prompt',
      kind: 'user',
      he: 'מה שביקשת',
      detail: 'נקרא מתוך התיאור והשדות שמילאת.',
      ref: null
    },
    engine: {
      id: 'engine',
      kind: 'engine',
      he: 'טבלה קבועה במנוע',
      detail: 'מספרים שכתובים בקוד ורצים אותו דבר בכל אימון.',
      ref: 'js/session-builder.js'
    },
    default: {
      id: 'default',
      kind: 'default',
      he: 'ברירת מחדל של TrainerHub',
      detail: 'לא ביקשת — השלמנו, ואפשר לשנות בשדות שמעל.',
      ref: 'js/rules-with-sources.js'
    },
    catalog: {
      id: 'catalog',
      kind: 'catalog',
      he: 'המאגר שלך',
      detail: 'נקבע לפי הסרטונים שקיימים אצלך במאגר.',
      ref: 'js/catalog.json'
    },
    policy: {
      id: 'policy',
      kind: 'policy',
      he: 'כלל היושרה של TrainerHub',
      detail: 'חוסם הבטחת תוצאה גופנית בכל תוכנית.',
      ref: 'js/analyzer.js'
    }
  });

  const result = THRules.rulesWithSources(FULL);
  const expectedSourceIds = [...new Set(result.rules.map((r) => r.source.id))];
  assert.deepEqual(result.sources.map((s) => s.id), expectedSourceIds);
});

test('goal, focus, equipment, level, and duration formatting cover every branch', () => {
  assert.equal(byId(THRules.rulesWithSources({ goal: 'hypertrophy' }), 'goal').value, 'מסת שריר');
  assert.equal(byId(THRules.rulesWithSources({ goal: 'endurance' }), 'goal').value, 'סיבולת');
  assert.equal(byId(THRules.rulesWithSources({ goal: 'core' }), 'goal').value, 'ליבה וייצוב');
  assert.equal(byId(THRules.rulesWithSources({}), 'goal').value, 'מסת שריר');
  assert.equal(byId(THRules.rulesWithSources({ focus: 'core', muscles: ['core'] }), 'goal').value, 'ליבה וייצוב — נגזר מהמיקוד שביקשת');

  // Multiple muscles and equipment are comma-separated.
  const multi = THRules.rulesWithSources({
    muscles: ['chest', 'back'],
    equipment: ['dumbbells', 'kettlebell']
  });
  assert.equal(byId(multi, 'focus').value, `${THInfer.MUSCLE_LABELS.chest}, ${THInfer.MUSCLE_LABELS.back}`);
  assert.equal(byId(multi, 'equipment').value, `${THInfer.EQ_LABELS.dumbbells}, ${THInfer.EQ_LABELS.kettlebell}`);

  // Excluded muscles and explicit full-body keywords are credited to the prompt.
  const excluded = THRules.rulesWithSources('אימון בלי רגליים');
  assert.equal(byId(excluded, 'focus').value, `גוף מלא בלי ${THInfer.MUSCLE_LABELS.legs}`);
  assert.equal(byId(excluded, 'focus').source.id, 'prompt');

  for (const phrase of ['אימון פולבודי', 'אימון fullbody', 'אימון גוף מלא']) {
    const fullBody = THRules.rulesWithSources(phrase);
    assert.equal(byId(fullBody, 'focus').value, 'גוף מלא');
    assert.equal(byId(fullBody, 'focus').source.id, 'prompt');
  }

  // Defaults for equipment, level, and single-participant stations text.
  const bare = THRules.rulesWithSources({});
  assert.equal(byId(bare, 'equipment').value, 'לפי מה שיש במאגר');
  assert.equal(byId(bare, 'level').value, 'לא צוינה — בלי סינון לפי רמה');
  assert.equal(byId(bare, 'participants').value, '1 חניך — בלי חלוקה לתחנות');

  // Singular minute text (1 minute -> "דקה").
  const oneMin = THRules.rulesWithSources({ duration: 1, durationSpecified: true });
  assert.equal(byId(oneMin, 'duration').value, 'דקה');
  assert.equal(byId(oneMin, 'exercise_count').value, '3 תרגילים לאימון של דקה');
});

test('toRequest normalizes missing, null, and malformed fields safely', () => {
  const fromEmptyObj = THRules.rulesWithSources({});
  assert.equal(fromEmptyObj.description, '');
  assert.deepEqual(fromEmptyObj.request.muscles, []);
  assert.deepEqual(fromEmptyObj.request.excludedMuscles, []);
  assert.deepEqual(fromEmptyObj.request.equipment, []);
  assert.equal(fromEmptyObj.request.focus, 'full');

  assert.equal(THRules.rulesWithSources({ raw: null }).description, '');
  assert.equal(THRules.rulesWithSources(null).description, '');
  assert.equal(THRules.rulesWithSources(undefined).description, '');

  const withNullRequest = THRules.rulesWithSources({ request: null, duration: 30, durationSpecified: true });
  assert.equal(byId(withNullRequest, 'duration').value, '30 דקות');
  assert.equal(byId(withNullRequest, 'duration').source.id, 'prompt');

  const withStringRequest = THRules.rulesWithSources({ request: 'ignored', duration: 30, durationSpecified: true });
  assert.equal(byId(withStringRequest, 'duration').value, '30 דקות');
  assert.equal(byId(withStringRequest, 'duration').source.id, 'prompt');
});

test('rxText and workout inspection report exact sets, shortfalls, trimmed sets, and group plans', () => {
  // Exact reps and timed prescription strings.
  const strength = THRules.rulesWithSources({ goal: 'strength', duration: 20 });
  assert.equal(byId(strength, 'prescription').value, '4 סטים × 4-6 חזרות · 120 שנ׳ מנוחה בין סטים');
  assert.equal(byId(strength, 'exercise_count').value, '2 תרגילים לאימון של 20 דקות');

  const core = THRules.rulesWithSources({ focus: 'core', muscles: ['core'] });
  assert.equal(byId(core, 'prescription').value, '3 סטים × 40 שנ׳ עבודה · 30 שנ׳ מנוחה בין סטים');

  // Main phase with Warmup and null phase before it, plus catalog shortfall (2 < 5).
  const shortfall = THRules.rulesWithSources({
    request: { duration: 20, participants: 6, participantsSpecified: true },
    workout: {
      group_plan: { he: 'תוכנית תחנות מותאמת' },
      phases: [
        null,
        { name: 'Warmup', exercises: [{ sets: 1 }] },
        { name: 'Main', exercises: [{ sets: 3 }, { sets: 3 }] }
      ]
    }
  });
  assert.equal(byId(shortfall, 'exercise_count').value, '5 תרגילים לאימון של 20 דקות — במאגר נמצאו רק 2');
  assert.equal(byId(shortfall, 'prescription').value, '3 סטים × 8-12 חזרות · 60 שנ׳ מנוחה בין סטים');
  assert.equal(byId(shortfall, 'participants').value, 'תוכנית תחנות מותאמת');

  // Exact match between main exercises count and wantedCount has no shortfall suffix.
  const exactCount = THRules.rulesWithSources({
    request: { duration: 20 },
    workout: {
      phases: [{ name: 'Main', exercises: [{ sets: 3 }, { sets: 3 }, { sets: 3 }, { sets: 3 }, { sets: 3 }] }]
    }
  });
  assert.equal(byId(exactCount, 'exercise_count').value, '5 תרגילים לאימון של 20 דקות');

  // Partial set reduction (fitSetsEach): 3 sets -> 2 sets in 2 of 3 exercises.
  const fewerPlural = THRules.rulesWithSources({
    request: { duration: 20 },
    workout: {
      phases: [{ name: 'Main', exercises: [{ sets: 3 }, { sets: 2 }, { sets: 2 }] }]
    }
  });
  assert.equal(
    byId(fewerPlural, 'prescription').value,
    '3 סטים × 8-12 חזרות · 60 שנ׳ מנוחה בין סטים — ב-2 מתוך 3 התרגילים 2 סטים, כדי שייכנס בזמן'
  );

  // Partial set reduction where sets - 1 === 1 ("סט אחד").
  const fewerSingle = THRules.rulesWithSources({
    request: { duration: 20 },
    workout: {
      phases: [{ name: 'Main', exercises: [{ sets: 2 }, { sets: 1 }] }]
    }
  });
  assert.equal(
    byId(fewerSingle, 'prescription').value,
    '2 סטים × 8-12 חזרות · 60 שנ׳ מנוחה בין סטים — ב-1 מתוך 2 התרגילים סט אחד, כדי שייכנס בזמן'
  );

  // Uniform set reduction (fitSets): all exercises trimmed to 2 sets.
  const trimmedPlural = THRules.rulesWithSources({
    request: { duration: 20 },
    workout: {
      phases: [{ name: 'Main', exercises: [{ sets: 2 }, { sets: 2 }] }]
    }
  });
  assert.equal(
    byId(trimmedPlural, 'prescription').value,
    '2 סטים × 8-12 חזרות · 60 שנ׳ מנוחה בין סטים — קוצר מ-3 סטים כדי שייכנס בזמן'
  );

  // Uniform set reduction to a single set ("סט אחד ... מנוחה אחרי הסט").
  const trimmedSingle = THRules.rulesWithSources({
    request: { duration: 20 },
    workout: {
      phases: [{ name: 'Main', exercises: [{ sets: 1 }, { sets: 1 }] }]
    }
  });
  assert.equal(
    byId(trimmedSingle, 'prescription').value,
    'סט אחד × 8-12 חזרות · 60 שנ׳ מנוחה אחרי הסט — קוצר מ-3 סטים כדי שייכנס בזמן'
  );

  // Zero sets / missing phases / non-object workout fall back cleanly to the table prescription.
  const zeroSets = THRules.rulesWithSources({
    request: { duration: 20 },
    workout: { phases: [{ name: 'Main', exercises: [{ sets: 0 }, {}] }] }
  });
  assert.equal(byId(zeroSets, 'prescription').value, '3 סטים × 8-12 חזרות · 60 שנ׳ מנוחה בין סטים');

  const noPhases = THRules.rulesWithSources({ request: { duration: 20 }, workout: {} });
  assert.equal(byId(noPhases, 'exercise_count').value, '5 תרגילים לאימון של 20 דקות');

  const fnWorkout = () => {};
  fnWorkout.group_plan = { he: 'should-not-be-used' };
  const badWorkout = THRules.rulesWithSources({ request: { duration: 20, participants: 6 }, workout: fnWorkout });
  assert.notEqual(byId(badWorkout, 'participants').value, 'should-not-be-used');

  const fnInput = () => {};
  fnInput.workout = { group_plan: { he: 'should-not-be-used' } };
  const fromFnInput = THRules.rulesWithSources(fnInput);
  assert.equal(byId(fromFnInput, 'duration').source.id, 'default');
});

test('findRule trims queries and searches across detail and value separated by a space', () => {
  assert.equal(THRules.findRule(FULL, '   '), null);
  assert.equal(THRules.findRule(FULL, '  duration  ').id, 'duration');
  assert.equal(THRules.findRule(FULL, 'לתוכנית. 45').id, 'duration');
});

test('rulesMarkup renders exact HTML structure, optional ref, precomputed results, and fallbacks', () => {
  const html = THRules.rulesMarkup(FULL);
  assert.ok(html.startsWith('<section class="card rules" aria-labelledby="rulesTitle"><h2 id="rulesTitle">הנחות האימון ומקורותיהן</h2><p class="honest">כל כלל שהמנוע הפעיל על הבקשה הזו, ומאיפה הוא בא. עברו על הרשימה לפני שמתחילים.</p>'));
  assert.ok(html.includes(`<p class="rules-for">נבנה לפי הבקשה: «${FULL}»</p><ul class="rules-list">`));
  assert.ok(html.includes(
    '<li class="rule" data-rule-id="duration"><b>משך האימון</b>' +
    '<span class="rule-value">45 דקות</span>' +
    '<span class="pill rule-source">מקור: מה שביקשת</span>' +
    '<small class="rule-detail">קובע כמה תרגילים נכנסים לתוכנית. נקרא מתוך התיאור והשדות שמילאת.</small></li>'
  ));
  assert.ok(html.includes(' · js/session-builder.js</small></li><li class="rule"'));
  assert.ok(html.endsWith('</li></ul></section>'));

  // Empty description omits the request paragraph with no extra text.
  const emptyHtml = THRules.rulesMarkup('');
  assert.ok(emptyHtml.includes('עברו על הרשימה לפני שמתחילים.</p><ul class="rules-list">'));
  assert.doesNotMatch(emptyHtml, /rules-for/);

  // Custom title and className.
  const custom = THRules.rulesMarkup(FULL, { title: 'כותרת מותאמת', className: 'custom-class' });
  assert.ok(custom.startsWith('<section class="custom-class" aria-labelledby="rulesTitle"><h2 id="rulesTitle">כותרת מותאמת</h2>'));

  // Precomputed rules object is rendered directly without recomputing.
  const precomputed = THRules.rulesMarkup({
    description: 'בדיקה',
    rules: [{ id: 'custom_rule', he: 'כלל', detail: 'פירוט', value: 'ערך', source: THRules.SOURCES.prompt }]
  });
  assert.ok(precomputed.includes('<li class="rule" data-rule-id="custom_rule"><b>כלל</b><span class="rule-value">ערך</span>'));

  // Non-array rules and null/undefined inputs fall back to rulesWithSources.
  const nonArrayRules = THRules.rulesMarkup({ rules: 'not-an-array' });
  assert.ok(nonArrayRules.includes('data-rule-id="duration"'));
  const fromNull = THRules.rulesMarkup(null);
  assert.ok(fromNull.includes('data-rule-id="duration"'));
});

test('browser classic-script mode attaches window.THRules and exercises fallback escaping and engine fallbacks', () => {
  // 1. Classic browser script without Core.esc, with mock engine returning duration: 0 and groupPlan: null.
  const win = {
    THInfer,
    THPrompt,
    THAnalyzer,
    THEngine: {
      coreOnly: THEngine.coreOnly,
      wantedCount: THEngine.wantedCount,
      prescription: () => ({ sets: 3, reps: null, rest: 30, duration: 0 }),
      groupPlan: () => null
    },
    TH: {}
  };
  vm.runInNewContext(rulesSourceCode, { window: win, process });

  assert.ok(win.THRules && typeof win.THRules.rulesMarkup === 'function');

  // Exercises fallback rx.duration || 40 and stationsText fallback when groupPlan returns null.
  const res = win.THRules.rulesWithSources({ participants: 5, participantsSpecified: true });
  assert.equal(byId(res, 'prescription').value, '3 סטים × 40 שנ׳ עבודה · 30 שנ׳ מנוחה בין סטים');
  assert.equal(byId(res, 'participants').value, '5 חניכים');

  // Exercises fallback HTML escaper for &, <, >, ", ' and null.
  const escaped = win.THRules.rulesMarkup({
    description: `& < > " '`,
    rules: [{ id: null, he: 'א', detail: 'ב', value: 'ג', source: win.THRules.SOURCES.prompt }]
  });
  assert.ok(escaped.includes('«&amp; &lt; &gt; &quot; &#39;»'));
  assert.ok(escaped.includes('data-rule-id=""'));

  // 2. When Core.esc is provided, rulesMarkup delegates to Core.esc.
  let escCalls = 0;
  const spyWin = {
    THInfer,
    THPrompt,
    THAnalyzer,
    THEngine,
    TH: {
      esc: (s) => {
        escCalls += 1;
        return `ESC(${String(s)})`;
      }
    }
  };
  vm.runInNewContext(rulesSourceCode, { window: spyWin, process });
  const spyHtml = spyWin.THRules.rulesMarkup('אימון');
  assert.ok(escCalls > 0);
  assert.ok(spyHtml.includes('ESC(card rules)'));
});
