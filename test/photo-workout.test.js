// Photo workout (photo-workout.html): which exercises fit an object, the safety question
// before anything that loads it, and the poses that must land on the object itself.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Figure = require('../js/figure.js');
const Moves = require('../js/photo-moves.js');
const Plan = require('../js/photo-plan.js');
const TH = require('../js/core.js');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'photo-workout.html'), 'utf8');
const data = JSON.parse(fs.readFileSync(path.join(root, 'data', 'photo-objects.json'), 'utf8'));
const ASKED = ['S', 'V', 'O', 'L'];
const HEIGHTS = [8, 17, 24, 25, 45, 58, 59, 75, 110];
const every = (run) => {
  for (const kind of Object.keys(Plan.KIND))
    for (const h of HEIGHTS)
      for (const adv of [false, true]) for (const noStep of [false, true]) run({ kind, h, adv, noStep });
};

test('no workout that touches an object starts before the object was checked', () => {
  every((o) => {
    const { list } = Plan.build(o);
    const where = JSON.stringify(o);
    if (ASKED.includes(o.kind)) {
      assert.ok(
        list.some((ex) => Plan.touches(o.kind, ex)),
        `${where} uses the object`
      );
      assert.ok(Plan.ASK[o.kind], `${where} has a question to ask`);
      for (const checked of [false, undefined, null, 'yes', 1])
        assert.equal(Plan.canStart({ kind: o.kind, list, checked }), false, where);
      assert.equal(Plan.canStart({ kind: o.kind, list, checked: true }), true, where);
    } else {
      assert.equal(Plan.canStart({ kind: o.kind, list, checked: false }), true, 'a marker is not touched');
    }
  });
  assert.equal(Plan.canStart({ kind: 'S', list: [], checked: true }), false);
});

test('the same workout always exists without the object, and then nothing is asked', () => {
  every((o) => {
    const { list } = Plan.build({ ...o, without: true });
    assert.equal(list.length, 5);
    assert.ok(
      list.every((ex) => ex.free),
      JSON.stringify(o)
    );
    assert.equal(new Set(list.map((ex) => ex.id)).size, 5, 'five different exercises');
    assert.equal(Plan.canStart({ kind: o.kind, list, checked: false }), true);
  });
  for (const [id, ex] of Object.entries(Plan.EX))
    assert.ok(ex.free || Plan.EX[ex.alt]?.free, `${id} has an alternative without the object`);
});

test('nobody is told to stand on a chair, a sofa or a bed', () => {
  for (const he of ['כיסא', 'כיסא פלסטיק', 'כורסה', 'ספה', 'מיטה', 'הדום', 'שרפרף', 'צמיג'])
    assert.equal(Plan.noStep(he), true, he);
  for (const he of ['ספסל אבן', 'גדם עץ', 'מדרגות', '', null]) assert.equal(Plan.noStep(he), false, String(he));
  every((o) => {
    if (!o.noStep || o.kind !== 'S') return;
    for (const ex of Plan.build(o).list) assert.ok(!['stepup', 'calf', 'decline'].includes(ex.id), ex.id);
  });
});

test('beginners and advanced get different workouts, with a cue on every exercise', () => {
  every((o) => {
    const a = Plan.build({ ...o, adv: false });
    const b = Plan.build({ ...o, adv: true });
    assert.notDeepEqual(
      a.list.map((ex) => ex.id),
      b.list.map((ex) => ex.id)
    );
    assert.equal(a.minutes, 10);
    assert.equal(b.minutes, 15);
    for (const ex of [...a.list, ...b.list]) {
      assert.ok(ex.he && ex.cue, ex.id);
      assert.ok(ex.move ? Figure.moves[ex.move] : Moves.has(ex.id), `${ex.id} can be drawn`);
    }
  });
});

test('the hands or feet land on the object, whatever its height', () => {
  const at = (id, cm) => {
    const move = Moves.get(id, cm);
    const loop = Figure.moves[move.name].loop || 3;
    return Array.from({ length: 24 }, (_, i) => Figure.skeletonAt(move.name, (i * loop) / 24));
  };
  const near = (got, want, slack, what) =>
    assert.ok(Math.abs(got - want) <= slack, `${what}: ${got.toFixed(1)}, wanted ${want.toFixed(1)}`);
  for (const cm of [17, 30, 45, 58]) {
    const top = Math.round(cm * Moves.CM);
    for (const q of at('incline', cm)) near(q.eh[1], top + 6, 4, `incline hand, ${cm} cm`);
    for (const q of at('split', cm)) near(q.ra[1], top + 11, 6, `split back foot, ${cm} cm`);
    for (const q of at('stepup', cm)) near(q.na[1], top + 9, 6, `step-up foot, ${cm} cm`);
    for (const id of Moves.names)
      for (const q of at(id, cm))
        for (const joint of ['h', 's', 'ek', 'eh', 'nk', 'na', 'rk', 'ra'])
          assert.ok(q[joint][1] > -2, `${id} ${cm} cm: ${joint} is under the floor`);
  }
});

test('the wall-push hands land on the wall, not short of it', () => {
  const spec = Moves.get('wallpush', 30);
  assert.equal(spec.edge, 78);
  for (const f of spec.k) assert.equal(f.a[0], spec.edge, 'the hand reaches the wall face');
});

test('the workout is the phases workout live mode and the journal already read', () => {
  const plan = Plan.build({ kind: 'S', h: 45, adv: false });
  const w = Plan.toWorkout(plan, { name: 'ספסל אבן', kind: 'S' });
  assert.equal(w.title, 'אימון מתמונה: ספסל אבן');
  assert.equal(w.phases[0].exercises.length, 5);
  const [first] = w.phases[0].exercises;
  assert.deepEqual([first.sets, first.duration_seconds, first.rest_seconds], [2, 30, 30]);
  for (const [i, ex] of w.phases[0].exercises.entries())
    assert.equal(/יציב/.test(ex.notes), !plan.list[i].free, `${ex.name} carries the warning into live mode`);
  const back = TH.expandPlan(TH.compactPlan(w));
  assert.equal(back.title, w.title);
  assert.deepEqual(
    back.phases[0].exercises.map((ex) => ex.name),
    plan.list.map((ex) => ex.he)
  );
  const r = Plan.result(plan, 'ספסל אבן', ['stepup', 'incline', 'stepup'], 95, '2026-12-28T10:00:00.000Z');
  assert.deepEqual([r.sets, r.exercises, r.minutes], [3, 2, 2]);
  assert.equal(Plan.result(plan, '', [], 40, 'x').minutes, 0);
});

test('names and the recognition file stay in step, and people are never equipment', () => {
  const vectors = fs.statSync(path.join(root, 'assets', 'photo-ai', 'names.bin')).size / 4 / 512;
  assert.equal(data.objects.length, vectors, 'one text vector per name, in the same order');
  for (const [he, kind, h] of data.objects) {
    assert.match(he, /[א-ת]/);
    assert.ok('SLVONFP'.includes(kind), he);
    assert.ok(Number.isFinite(h), he);
  }
  assert.ok(data.objects.filter((o) => o[1] === 'P').length > 0);
  const app = fs.readFileSync(path.join(root, 'js', 'photo-workout.js'), 'utf8');
  assert.match(app, /k\.hidden = !!obj\.alive/, 'the use buttons are gone for a person or an animal');
  for (const s of data.samples) {
    assert.ok(fs.existsSync(path.join(root, 'assets', 'photo-samples', `${s.id}.jpg`)), s.id);
    assert.match(s.credit, /CC0/);
    for (const o of s.objects) assert.ok(fs.existsSync(path.join(root, o.mask)), o.mask);
  }
});

test('the page says what is a guess, and nothing on it sends the photo anywhere', () => {
  assert.match(html, /lang="he" dir="rtl"/);
  assert.match(html, /<a class="skip-link" href="#file">/);
  assert.match(html, /הזיהוי הוא ניחוש/);
  assert.match(html, /עוד לא נבדקו על ידי איש מקצוע/);
  for (const file of ['photo-workout.js', 'photo-worker.js', 'photo-plan.js', 'photo-moves.js']) {
    const code = fs.readFileSync(path.join(root, 'js', file), 'utf8');
    assert.doesNotMatch(code, /sendBeacon|XMLHttpRequest|method:\s*['"]|body:/, file);
    if (file !== 'photo-worker.js') assert.doesNotMatch(code, /https?:\/\//, file);
  }
});

test('the large recognition files stay out of the app and are pinned to one commit and one hash', () => {
  const code = fs.readFileSync(path.join(root, 'js', 'photo-worker.js'), 'utf8');
  assert.deepEqual(code.match(/https?:\/\/[^$]+/g), [
    'https://cdn.jsdelivr.net/gh/Swissystem7/TrainerHub@',
    'https://raw.githubusercontent.com/Swissystem7/TrainerHub/'
  ]);
  assert.match(code, /const REV = '[0-9a-f]{40}';/);
  const files = [...code.matchAll(/\['([\w-]+\.bin)', (\d+), '([0-9a-f]{64})'\]/g)];
  assert.equal(files.length, 5);
  for (const [, name, size] of files) assert.ok(size < 20e6, `${name} is over the CDN's limit for one file`);
  const mb = Math.round(files.reduce((a, f) => a + Number(f[2]), 0) / 1e6);
  const app = fs.readFileSync(path.join(root, 'js', 'photo-workout.js'), 'utf8');
  assert.match(app, new RegExp(`הורדה חד־פעמית של ${mb} מ״ב`), 'the size shown is the size downloaded');
  const dir = path.join(root, 'assets', 'photo-ai');
  for (const f of fs.readdirSync(dir)) assert.ok(fs.statSync(path.join(dir, f)).size < 500e3, f);
});

test('the page is reached from the environment scan, which keeps everything it had', () => {
  const scan = fs.readFileSync(path.join(root, 'scan.html'), 'utf8');
  assert.match(scan, /href="\.\/photo-workout\.html"/);
  for (const id of ['photo', 'openCam', 'equipChips', 'plan', 'loadPlan']) assert.match(scan, new RegExp(`id="${id}"`));
});

test('the figure is not placed on another detected object', () => {
  const W = 200,
    H = 120;
  const mask = (x0, y0, x1, y1) => {
    const m = new Uint8Array(W * H);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) m[y * W + x] = 1;
    return { mask: m, w: W };
  };
  // the figure's ground strip at the spot beside the training object
  const strip = { x0: 80, x1: 120, y0: 90, y1: 115 };
  // nothing else detected -> the figure stays where it was put
  assert.equal(Moves.clearShift(strip, [], 90), 0);
  assert.equal(Moves.clearShift(strip, null, 90), 0);
  // an obstacle away from the strip, or only above it (a picture on the wall)
  assert.equal(Moves.clearShift(strip, [mask(150, 60, 190, 115)], 90), 0);
  assert.equal(Moves.clearShift(strip, [mask(80, 0, 120, 60)], 90), 0);
  // a coffee table exactly where the figure would stand -> shift clear of it,
  // and the shifted strip really is clear
  const table = mask(70, 80, 135, 115);
  const dx = Moves.clearShift(strip, [table], 90);
  assert.notEqual(dx, 0);
  assert.equal(Moves.clearShift({ ...strip, x0: strip.x0 + dx, x1: strip.x1 + dx }, [table], 90), 0);
  // a mask covering the whole strip band is the floor: no shift for the floor
  assert.equal(Moves.clearShift(strip, [mask(0, 85, 199, 115)], 90), 0);
  // the clear spot on the left is out of reach (the figure would leave the
  // photo), so the figure goes the other way instead
  const left = Moves.clearShift(strip, [table], 90, -10, 90);
  assert.ok(left > 0, 'shifted right, not left');
  assert.equal(Moves.clearShift({ ...strip, x0: strip.x0 + left, x1: strip.x1 + left }, [table], 90), 0);
  // squeezed between two objects, no spot is fully clear: the figure still
  // takes the least-covered spot when it cuts the cover by a quarter or more
  const cover = (s, blocks) => {
    let n = 0;
    for (const b of blocks)
      for (let y = Math.round(s.y0); y <= s.y1; y += 3)
        for (let x = Math.round(s.x0); x <= s.x1; x += 3) if (b.mask[y * b.w + x]) n++;
    return n;
  };
  const wide = { x0: 55, x1: 145, y0: 90, y1: 115 },
    pair = [mask(20, 80, 140, 115), mask(185, 80, 199, 115)],
    dxq = Moves.clearShift(wide, pair, 60);
  assert.notEqual(dxq, 0);
  assert.ok(cover({ ...wide, x0: wide.x0 + dxq, x1: wide.x1 + dxq }, pair) <= cover(wide, pair) * 0.75);
});

test('an object the user marks by hand starts as a marker, never as a stable surface (TH-02)', () => {
  const src = fs.readFileSync(path.join(root, 'js', 'photo-workout.js'), 'utf8');
  const mark = src.slice(src.indexOf('function markByHand()'), src.indexOf('function markByHand()') + 700);
  assert.match(mark, /kind: 'N'/, 'the unidentified object defaults to marker-only');
  assert.doesNotMatch(mark, /kind: 'S'/, 'never default to a stable, steppable surface');
  // and a marker plan never puts the user on the object: no step-up, nothing touches it
  for (const h of HEIGHTS)
    for (const adv of [false, true]) {
      const { list } = Plan.build({ kind: 'N', h, adv });
      assert.ok(!list.some((ex) => ex.id === 'stepup'), `no step-up for a marker (h=${h}, adv=${adv})`);
      assert.ok(!list.some((ex) => Plan.touches('N', ex)), 'a marker plan touches nothing');
    }
});
