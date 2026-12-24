'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const TH = require('../js/core.js');
const Engine = require('../js/session-builder.js');
const Flow = require('../js/natural-workout-flow.js');
const LiveMediaPanel = require('../js/live-media-panel.js');
const catalog = JSON.parse(fs.readFileSync(path.join(root, 'js', 'catalog.json'), 'utf8'));

function mainOf(workout) {
  return (workout.phases || []).find((p) => p.name === 'Main');
}

function createMockElement(tagName) {
  const children = [];
  const attrs = {};
  return {
    tagName: String(tagName).toUpperCase(),
    children,
    attributes: attrs,
    style: {},
    className: '',
    textContent: '',
    type: '',
    src: '',
    alt: '',
    disabled: false,
    setAttribute(k, v) {
      attrs[k] = String(v);
    },
    getAttribute(k) {
      return attrs[k] ?? null;
    },
    appendChild(child) {
      children.push(child);
      return child;
    },
    removeChild(child) {
      const idx = children.indexOf(child);
      if (idx !== -1) children.splice(idx, 1);
      return child;
    },
    get firstChild() {
      return children[0] || null;
    },
    addEventListener() {}
  };
}

test('session builder scales exercise count by duration and fills a 30-minute workout', () => {
  TH.setCatalog(catalog);
  const expected = [
    [10, 3],
    [20, 5],
    [30, 6],
    [45, 8],
    [60, 12]
  ];
  for (const [minutes, count] of expected) {
    const res = Engine.buildSession(`אימון ${minutes} דקות`, catalog);
    assert.ok(res.workout, `${minutes} min workout`);
    const main = mainOf(res.workout);
    assert.equal(main.exercises.length, count, `${minutes} min should have ${count} exercises`);
  }
});

test('natural workout flow fallback scales exercise count by duration instead of sticking to 3', () => {
  const emptyForNoJumps = { ex1: { id: 'j1', pattern: 'plyo', name: 'jump' } };
  const expected = [
    [10, 3],
    [20, 5],
    [30, 6],
    [45, 8],
    [60, 10]
  ];
  for (const [minutes, count] of expected) {
    const res = Flow.generateFromNaturalPrompt(`אימון ${minutes} דקות ללא קפיצות`, null, emptyForNoJumps);
    assert.equal(res.fallbackUsed, true);
    assert.equal(res.workout.duration_minutes, minutes);
    const main = mainOf(res.workout);
    assert.equal(main.exercises.length, count, `${minutes} min fallback should have ${count} exercises`);
  }
});

test('warm-up catalog poster exists on disk and is TrainerHub-owned', () => {
  assert.ok(catalog.warmup && catalog.warmup.poster, 'catalog.warmup has a poster path');
  assert.doesNotMatch(catalog.warmup.poster, /^https?:/i, 'warm-up poster must be a local asset');
  const absPath = path.join(root, catalog.warmup.poster);
  assert.ok(fs.existsSync(absPath), `warm-up poster file must exist at ${catalog.warmup.poster}`);
  assert.ok(fs.statSync(absPath).size > 0, 'warm-up poster file must not be empty');
});

test('warm-up image path resolves to an existing file from both root and frontend/workout-mode.html', () => {
  const prevLocation = global.location;
  const prevDoc = global.document;
  global.document = { createElement: createMockElement };
  try {
    // Root page (index.html)
    global.location = { pathname: '/index.html' };
    const rootHtml = TH.mediaMarkup(catalog.warmup, { className: 'ex-media' });
    const rootMatch = /src="([^"]+)"/.exec(rootHtml) || /poster="([^"]+)"/.exec(rootHtml);
    assert.ok(rootMatch, 'root warm-up markup includes an image or poster path');
    assert.ok(
      fs.existsSync(path.resolve(root, rootMatch[1])),
      `root warm-up asset must exist: ${rootMatch[1]}`
    );

    // Subdirectory page (frontend/workout-mode.html)
    global.location = { pathname: '/frontend/workout-mode.html' };
    const feHtml = TH.mediaMarkup(catalog.warmup, { className: 'ex-media' });
    const feMatch = /src="([^"]+)"/.exec(feHtml) || /poster="([^"]+)"/.exec(feHtml);
    assert.ok(feMatch, 'frontend warm-up markup includes an image or poster path');
    assert.ok(
      feMatch[1].startsWith('../'),
      `frontend warm-up asset path must traverse out of frontend/: ${feMatch[1]}`
    );
    assert.ok(
      fs.existsSync(path.resolve(root, 'frontend', feMatch[1])),
      `frontend warm-up asset must exist: ${feMatch[1]}`
    );

    // LiveMediaPanel in frontend/workout-mode.html (both matched warm-up and fallback)
    const matchedPanel = createMockElement('div');
    const matchedMedia = LiveMediaPanel.resolveExerciseMedia({ id: 'warmup', name: 'חימום' }, catalog);
    LiveMediaPanel.renderMediaPanel(matchedPanel, matchedMedia);
    const matchedSrc = matchedPanel.children[0].children[0].src;
    assert.ok(matchedSrc.startsWith('../assets/posters/'), `expected ../assets/posters/... got ${matchedSrc}`);
    assert.ok(
      fs.existsSync(path.resolve(root, 'frontend', matchedSrc)),
      `LiveMediaPanel warm-up poster must exist: ${matchedSrc}`
    );

    const fallbackPanel = createMockElement('div');
    const fallbackMedia = LiveMediaPanel.resolveExerciseMedia({ name: 'חימום מפרקים דינמי' }, []);
    LiveMediaPanel.renderMediaPanel(fallbackPanel, fallbackMedia);
    const fallbackSrc = fallbackPanel.children[0].children[0].src;
    assert.ok(fallbackSrc.startsWith('../assets/posters/'), `expected ../assets/posters/... got ${fallbackSrc}`);
    assert.ok(
      fs.existsSync(path.resolve(root, 'frontend', fallbackSrc)),
      `LiveMediaPanel fallback poster must exist: ${fallbackSrc}`
    );
  } finally {
    if (prevLocation === undefined) delete global.location;
    else global.location = prevLocation;
    if (prevDoc === undefined) delete global.document;
    else global.document = prevDoc;
  }
});
