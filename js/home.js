// The opening of index.html: the drawn trainee performs the workout, and the
// workout itself is a sentence whose words are changed by tapping them.
// The builder below it in the page stays the engine: every build, pasted
// workout, saved template and coach link reaches this screen as «th:built».
(() => {
  const $ = (id) => document.getElementById(`hv-${id}`);
  const Figure = window.THFigure;
  const Plan = window.THHomePlan;
  const esc = TH.esc;
  // The video library writes a few names with old spellings.
  const spelling = (text) =>
    String(text || '')
      .replace(/שמיכה/g, 'סמיכה')
      .replace(/קורדינאציה/g, 'קואורדינציה');
  const tidy = (text) => spelling(text).replace(/\s+-\s*|\s*-\s+/g, ' - ');
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const press = (el, fn) => el.addEventListener('click', fn);

  /* ---- the request, as a sentence ---- */
  const FOCUS = ['גוף מלא', 'רגליים', 'בטן', 'חזה', 'גב', 'כתפיים', 'ידיים'];
  const FOCUS_OF = {
    upper: 'פלג גוף עליון',
    lower: 'פלג גוף תחתון',
    legs: 'רגליים',
    glutes: 'ישבן',
    core: 'בטן',
    chest: 'חזה',
    back: 'גב',
    shoulders: 'כתפיים',
    arms: 'ידיים',
    biceps: 'ידיים',
    triceps: 'ידיים',
    forearms: 'ידיים'
  };
  const GOALS = {
    'בניית שריר': 'לבניית שריר',
    'כוח ותפקוד': 'לכוח ותפקוד',
    'שימור שריר בירידה בשומן': 'לשימור שריר בירידה בשומן'
  };
  const GEAR = {
    none: 'בלי ציוד',
    band: 'גומיות',
    cones: 'קונוסים',
    ball: 'כדור',
    'tennis-ball': 'כדור טניס',
    basketball: 'כדורסל',
    football: 'כדורגל',
    bar: 'מתח',
    stairs: 'מדרגות'
  };
  const MINUTES = [10, 15, 20, 30, 45, 60];
  const ask = { focus: 'גוף מלא', goal: 'בניית שריר', min: 20, gear: 'bar', people: 1, text: '' };
  const WORDS = {
    focus: () => ask.focus,
    goal: () => GOALS[ask.goal] || ask.goal,
    min: () => `${ask.min} דקות`,
    gear: () => (ask.gear === 'none' ? GEAR.none : ask.gear === 'auto' ? 'ציוד לפי הבקשה' : `עם ${GEAR[ask.gear]}`),
    people: () => (ask.people === 1 ? 'לבד' : `ל־${ask.people} חניכים`)
  };
  const LABELS = { focus: 'על מה עובדים', goal: 'המטרה', min: 'כמה זמן', gear: 'ציוד', people: 'כמה מתאמנים' };

  let open = null; // the word being changed
  let built = null; // what the builder made last
  let given = ''; // title of a workout that did not come from the sentence
  let plan = { steps: [], parts: [], total: 1 };
  let live = null; // the running session

  function build() {
    const req = THPrompt.parsePrompt(ask.text || `אימון ${ask.focus}`);
    Object.assign(req, {
      duration: ask.min,
      durationSpecified: true,
      participants: ask.people,
      participantsSpecified: true,
      goal: ask.goal
    });
    if (ask.gear !== 'auto') req.equipment = [ask.gear];
    window.THBuilder.build(req);
  }

  // The builder form can ask for things the sentence has no option for: say what it asked.
  function readRequest(req) {
    ask.min = req.duration;
    ask.people = req.participants || 1;
    ask.goal = req.goal || ask.goal;
    const gear = req.equipment || [];
    ask.gear = gear.length === 1 && Object.hasOwn(GEAR, gear[0]) ? gear[0] : 'auto';
    if (ask.text || req.raw !== `אימון ${ask.focus}`) ask.focus = FOCUS_OF[req.focus] || 'גוף מלא';
  }

  function say() {
    if (given) {
      $('say').innerHTML = `${esc(tidy(given))} <span><button type="button" data-new>לבנות אימון אחר</button></span>`;
      $('opts').hidden = true;
      return;
    }
    const word = (key, after = '') =>
      `<span><button type="button" data-w="${key}" aria-expanded="${open === key}" aria-label="${LABELS[key]}: ${WORDS[key]()}">${WORDS[key]()}</button>${after}</span>`;
    $('say').innerHTML =
      `אימון ${word('focus')} ${word('goal', ',')} ${word('min', ',')} ${word('gear', ',')} ${word('people', '.')}`;
    const box = $('opts');
    box.hidden = !open;
    if (!open) return;
    const lists = {
      focus: FOCUS.map((f) => [f, f]),
      goal: Object.keys(GOALS).map((g) => [g, g]),
      min: MINUTES.map((m) => [m, `${m} דק׳`]),
      gear: Object.entries(GEAR)
    };
    const option = ([value, label]) =>
      `<button type="button" data-v="${value}" aria-pressed="${String(ask[open]) === String(value)}">${label}</button>`;
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', LABELS[open]);
    box.innerHTML = lists[open]
      ? lists[open].map(option).join('')
      : `<div class="hv-num"><button type="button" data-d="-1" aria-label="פחות">−</button><output>${ask.people}</output><button type="button" data-d="1" aria-label="עוד">+</button>${[4, 8, 12, 20].map((n) => option([n, n])).join('')}</div>`;
  }

  press($('say'), (e) => {
    if (e.target.closest('[data-new]')) {
      build();
      return;
    }
    const word = e.target.closest('[data-w]');
    if (!word) return;
    const key = word.dataset.w;
    open = open === key ? null : key;
    say();
    $('say').querySelector(`[data-w=${key}]`).focus({ preventScroll: true });
  });
  press($('opts'), (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.d) ask.people = Math.max(1, Math.min(500, ask.people + Number(b.dataset.d)));
    else ask[open] = open === 'min' || open === 'people' ? Number(b.dataset.v) : b.dataset.v;
    ask.text = '';
    if (open !== 'people') open = null;
    build();
  });
  press($('freeBtn'), () => {
    $('free').hidden = !$('free').hidden;
    if (!$('free').hidden) $('ftext').focus();
  });
  $('free').addEventListener('submit', (e) => {
    e.preventDefault();
    const text = $('ftext').value.trim();
    if (!text) return;
    const parsed = THPrompt.parsePrompt(text);
    ask.text = text;
    if (parsed.durationSpecified) ask.min = Math.max(5, Math.min(180, parsed.duration));
    if (parsed.participantsSpecified) ask.people = Math.max(1, Math.min(500, parsed.participants));
    const gear = parsed.equipment || [];
    if (gear.length) ask.gear = gear.length === 1 && Object.hasOwn(GEAR, gear[0]) ? gear[0] : 'auto';
    if (parsed.goal === 'strength' || /כוח/.test(text)) ask.goal = 'כוח ותפקוד';
    else if (/שימור|שומן|חיטוב/.test(text)) ask.goal = 'שימור שריר בירידה בשומן';
    else if (/שריר|מסה/.test(text)) ask.goal = 'בניית שריר';
    open = null;
    build();
  });

  /* ---- the plan, and the clips that belong to it ---- */
  const MUSCLES = { arms: 'ידיים', biceps: 'יד קדמית', triceps: 'יד אחורית', glutes: 'ישבן', forearms: 'אמות' };
  const muscleName = (m) => MUSCLES[m] || TH.muscleLabel(m);
  const muscleNames = (list) =>
    (list || [])
      .slice(0, 3)
      .map((m) => muscleName(m))
      .join(', ');
  // The repo decides which clip may play (js/core.js); no clip, no button.
  const clip = (entry) => {
    const markup = entry ? TH.mediaMarkup(entry, { className: 'ex-media', eager: true }) : '';
    return /<video|<iframe|<button/.test(markup) ? markup : '';
  };
  const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';

  function show(next) {
    const box = $('notice');
    box.hidden = !next?.notice;
    box.textContent = next?.notice || '';
    if (live) return;
    if (!next?.workout) {
      say();
      return;
    }
    const timeline = Plan.timeline(next.workout, (ex) => TH.findExercise(ex));
    if (!timeline.steps.length) {
      box.hidden = false;
      box.textContent = next.notice || 'אין באימון הזה תרגילים להציג.';
      return;
    }
    built = next;
    plan = timeline;
    for (const step of plan.steps) {
      step.name = tidy(step.name);
      step.move = Figure.moveFor({ he: step.name, muscles: step.entry.muscles });
      step.why = next.explanation?.reasons?.find((r) => r.id === step.ex.id)?.why || '';
    }
    given = next.request ? '' : next.workout.title || 'אימון';
    if (next.request) readRequest(next.request);
    say();
    line();
    list();
    pinned = false;
    go(plan.steps[0].kind !== 'main' && plan.steps[1] ? 1 : 0);
  }

  function list() {
    const { workout, explanation, adaptationReport } = built;
    const count = plan.steps.filter((s) => s.kind === 'main').length;
    const minutes = TH.durationLabel(workout.duration_minutes, explanation?.durationMinutes || plan.total / 60);
    $('planT').textContent = `${count === 1 ? 'תרגיל אחד' : `${count} תרגילים`}, ${minutes}`;
    $('grp').hidden = !workout.group_plan?.he;
    $('grp').textContent = workout.group_plan?.he || '';
    $('plan').innerHTML = plan.steps
      .map((step, i) => {
        const why = step.why ? `<small>${esc(tidy(step.why.split(' · ')[0]))}</small>` : '';
        const video = clip(TH.findExercise(step.ex))
          ? `<button type="button" class="hv-vid" data-clip="${i}" aria-label="סרטון: ${esc(step.name)}">${PLAY}</button>`
          : '<span></span>';
        return `<li><button type="button" class="hv-row" data-i="${i}"><canvas></canvas><span><strong>${esc(step.name)}</strong><em>${esc(Plan.dose(step))}</em>${why}</span></button>${video}</li>`;
      })
      .join('');
    for (const [i, el] of $('plan').querySelectorAll('canvas').entries())
      still(el, plan.steps[i].move, plan.steps[i].muscles, 84);
    const stop = adaptationReport?.whenToStop;
    $('stop').hidden = !stop;
    $('stop').innerHTML = stop ? `<b>מתי לעצור.</b> ${esc(stop)}` : '';
  }
  press($('plan'), (e) => {
    const video = e.target.closest('[data-clip]');
    if (video) {
      const step = plan.steps[Number(video.dataset.clip)];
      sheet(step.name, clip(TH.findExercise(step.ex)));
      return;
    }
    const row = e.target.closest('[data-i]');
    if (!row) return;
    pinned = true;
    playing = !calm;
    setPlay();
    go(Number(row.dataset.i));
    if (innerWidth < 1000) window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
  });

  /* ---- the stage ---- */
  const canvas = $('stage');
  const ctx = canvas.getContext('2d');
  const PEEK = 6.6; // seconds each exercise is shown before the next one
  let width = 0;
  let height = 0;
  let dpr = 1;
  let current = 0;
  let marker = 0;
  let playing = !calm;
  let pinned = false;
  let fade = 1;
  let camera = null;
  let last = 0;
  let local = 0;
  let floorPicture = null;
  let floorKey = '';

  function go(i, keepMarker) {
    current = i;
    local = 0;
    fade = 0;
    if (!keepMarker) marker = plan.steps[i].from;
    paint();
  }

  function paint() {
    const step = plan.steps[current];
    if (!step) return;
    const eased = plan.steps.filter((s) => s.kind !== 'main').length;
    const before = plan.steps.slice(0, current).filter((s) => s.kind !== 'main').length;
    const where = {
      warm: 'מתחילים בחימום',
      cool: 'מסיימים בשחרור',
      main: `תרגיל ${current + 1 - before} מתוך ${plan.steps.length - eased}`
    };
    $('step').textContent = live ? '' : where[step.kind];
    $('exName').textContent = step.name;
    $('exRx').textContent = Plan.dose(step);
    const muscles = muscleNames(step.muscles);
    $('exMus').hidden = !muscles;
    $('exMus').textContent = muscles;
    const box = Figure.bounds(step.move);
    $('now').classList.toggle('hv-slim', box.x1 - box.x0 < 250);
    canvas.setAttribute('aria-label', `דמות מצוירת מבצעת: ${step.name}`);
    for (const [i, b] of $('line').querySelectorAll('button').entries()) {
      b.className = i === current ? 'hv-on' : i < current ? 'hv-done' : '';
      b.setAttribute('aria-current', i === current);
    }
    for (const [i, li] of $('plan').querySelectorAll('li').entries()) li.classList.toggle('hv-on', i === current);
  }

  function line() {
    $('line').innerHTML = plan.steps
      .map((step, i) => {
        const bars = plan.parts
          .filter((p) => p.step === i)
          .map((p) => `<i class="hv-${p.kind}" style="flex:${p.len} 1 0"></i>`);
        return `<button type="button" data-i="${i}" aria-label="${esc(step.name)}, ${esc(Plan.dose(step))}" style="flex:${step.to - step.from} 1 0">${bars.join('')}</button>`;
      })
      .join('');
  }
  press($('line'), (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const i = Number(b.dataset.i);
    if (live) {
      settle();
      live.i = plan.parts.findIndex((p) => p.step === i);
      live.t = 0;
      enter();
      return;
    }
    pinned = true;
    go(i);
  });

  const ICONS = { pause: 'M7 5h3.6v14H7zM13.4 5H17v14h-3.6z', play: 'M17 4.5v15L5 12z' };
  function setPlay() {
    $('play')
      .querySelector('path')
      .setAttribute('d', playing ? ICONS.pause : ICONS.play);
    $('play').setAttribute('aria-label', playing ? 'עצירת התנועה' : 'הפעלת התנועה');
  }
  press($('play'), () => {
    playing = !playing;
    if (playing) pinned = false;
    setPlay();
  });

  function resize() {
    const box = canvas.getBoundingClientRect();
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    if (box.width === width && box.height === height && ratio === dpr) return;
    dpr = ratio;
    width = box.width;
    height = box.height;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    camera = null;
  }

  function gym(c, w, h, y) {
    const wall = c.createRadialGradient(w * 0.5, y - h * 0.28, 10, w * 0.5, y - h * 0.2, Math.max(w, h) * 0.72);
    wall.addColorStop(0, '#4A2420');
    wall.addColorStop(0.45, '#2A1613');
    wall.addColorStop(1, '#150D0C');
    c.fillStyle = wall;
    c.fillRect(0, 0, w, h);
    const wood = c.createLinearGradient(0, y - 6, 0, h);
    wood.addColorStop(0, '#3A211C');
    wood.addColorStop(1, '#190F0D');
    c.fillStyle = wood;
    c.fillRect(0, y - 4, w, h - y + 4);
    c.strokeStyle = 'rgba(0,0,0,.32)';
    c.lineWidth = 1.2;
    c.beginPath();
    for (let i = -9; i <= 9; i++) {
      c.moveTo(w / 2 + i * w * 0.1, y - 4);
      c.lineTo(w / 2 + i * w * 0.34, h);
    }
    c.stroke();
    c.strokeStyle = 'rgba(230,183,49,.5)';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(0, y + (h - y) * 0.34);
    c.lineTo(w, y + (h - y) * 0.34);
    c.stroke();
    c.fillStyle = 'rgba(240,231,226,.14)';
    c.fillRect(0, y - 5, w, 1.4);
  }

  function drawFloor(y) {
    const key = [width, height, Math.round(y), dpr].join();
    if (key !== floorKey) {
      floorKey = key;
      floorPicture = document.createElement('canvas');
      floorPicture.width = width * dpr;
      floorPicture.height = height * dpr;
      const c = floorPicture.getContext('2d');
      c.scale(dpr, dpr);
      gym(c, width, height, y);
    }
    ctx.drawImage(floorPicture, 0, 0, width, height);
  }

  // Where the trainee stands and how large, so the name never covers the body.
  function framing(box, wide) {
    const w = box.x1 - box.x0;
    const floor = height - (live ? (wide ? 250 : height * 0.47) : wide ? 128 : 84);
    const top = live ? (wide ? 90 : 128) : wide ? (w < 290 ? 90 : 215) : w > 260 ? 150 : 88;
    let scale = Math.min((width - (wide ? 160 : 44)) / w, (floor - top) / box.y1, wide ? 2.25 : 1.36);
    const aside = w < 250 && !wide && !live;
    if (aside) scale = Math.min(scale, (width * 0.5) / w);
    let x = width * 0.5;
    if (wide) x = width * (live ? 0.42 : w < 290 ? 0.29 : 0.46);
    else if (aside) x = 14 + (w * scale) / 2 + width * 0.02;
    return { floor, scale, x };
  }

  function draw(dt) {
    resize();
    const step = plan.steps[current];
    if (!step || !width) return;
    const wide = width > 640;
    const resting = live && plan.parts[live.i].kind === 'rest';
    const move = resting ? 'rest' : step.move;
    const { floor, scale, x } = framing(Figure.bounds(move), wide);
    if (!camera) camera = { scale, x };
    const pull = 1 - Math.exp(-dt * 9);
    camera.scale += (scale - camera.scale) * pull;
    camera.x += (x - camera.x) * pull;
    fade = Math.min(1, fade + dt * 5);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawFloor(floor);
    const time = playing || live ? local : local || Figure.midTime(move);
    const people = given ? built.workout.participants || 1 : ask.people;
    const group = Math.min(6, people - 1);
    const shades = ['#4A2B25', '#3D231F', '#331D19'];
    for (let i = group - 1; i >= 0; i--) {
      const row = Math.floor(i / 2) + 1;
      const side = i % 2 ? 1 : -1;
      Figure.draw(ctx, move, {
        time: time + i * 0.37,
        scale: camera.scale * (0.72 - row * 0.08),
        x: width / 2 + side * row * width * (wide ? 0.19 : 0.2) + side * 20,
        y: floor - 8 - row * 7,
        silhouette: shades[row - 1]
      });
    }
    ctx.globalAlpha = fade;
    Figure.draw(ctx, move, {
      time,
      muscles: resting ? [] : step.muscles,
      scale: camera.scale,
      x: camera.x,
      y: floor + 10,
      ghost: !resting && step.kind === 'main' && group < 1
    });
    ctx.globalAlpha = 1;
    const at = live ? plan.parts[live.i].from + live.t : marker;
    $('line').style.setProperty('--p', `${(at / plan.total) * 100}%`);
    $('clock').textContent = Plan.clock(live ? plan.total - at : at);
  }

  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    const view = document.documentElement.getAttribute('data-view');
    if (view === 'train' && plan.steps.length) {
      if (live) advance(dt);
      else if (playing) preview(dt);
      draw(dt);
    }
    if (view === 'moves') drawChosen(dt);
    requestAnimationFrame(tick);
  }

  function preview(dt) {
    local += dt;
    const step = plan.steps[current];
    marker = step.from + (step.to - step.from) * ((local % PEEK) / PEEK);
    if (local >= PEEK && !pinned && !open) go((current + 1) % plan.steps.length);
  }

  /* ---- a live session ---- */
  let wake = null;
  function stayAwake(on) {
    if (!on) {
      wake?.then((lock) => lock?.release()).catch(() => {});
      wake = null;
    } else if (navigator.wakeLock) wake = navigator.wakeLock.request('screen').catch(() => null);
  }

  function advance(dt) {
    if (live.paused) return;
    local += dt;
    live.t += dt;
    live.seconds += dt;
    if (live.t >= plan.parts[live.i].len) next();
    if (live) paintLive();
  }

  function enter() {
    const part = plan.parts[live.i];
    current = part.step;
    local = 0;
    fade = part.kind === 'rest' ? 0.4 : 0;
    paint();
    paintLive();
  }

  function settle() {
    if (Plan.countsAsDone(plan.parts[live.i], live.t)) live.done.add(live.i);
  }

  function next() {
    settle();
    if (plan.parts[live.i].kind === 'rest') TH.restEndCue(window, { sound: TH.workoutPrefs().sound });
    live.t = 0;
    live.i += 1;
    if (live.i >= plan.parts.length) finish(true);
    else enter();
  }

  function paintLive() {
    const part = plan.parts[live.i];
    const step = plan.steps[part.step];
    const byReps = part.kind === 'set' && step.reps;
    const phase = {
      rest: 'מנוחה',
      ease: step.kind === 'warm' ? 'חימום' : 'שחרור',
      set: `סט ${part.set + 1} מתוך ${step.sets}`
    };
    $('phase').textContent = live.paused ? 'בהפסקה' : phase[part.kind];
    $('big').textContent = byReps
      ? Math.min(step.reps, Math.floor(live.t / 3) + 1)
      : Plan.clock(Math.ceil(part.len - live.t));
    const mark = (i) =>
      i < part.set || (i === part.set && part.kind === 'rest') ? 'hv-d' : i === part.set ? 'hv-c' : '';
    $('sets').innerHTML =
      step.kind === 'main' ? Array.from({ length: step.sets }, (_, i) => `<i class="${mark(i)}"></i>`).join('') : '';
    const after = plan.parts[live.i + 1];
    $('next').textContent = byReps
      ? `חזרות, היעד ${step.ex.reps}`
      : after
        ? `אחר כך: ${plan.steps[after.step].name}`
        : '';
    $('lvPause').textContent = live.paused ? 'המשך' : 'הפסקה';
  }

  function setLive(on) {
    document.documentElement.classList.toggle('hv-live', on);
    $('hud').hidden = !on;
    $('livebar').hidden = !on;
    $('play').hidden = on;
    stayAwake(on);
  }

  press($('go'), () => {
    if (!plan.steps.length) return;
    TH.primeAudio(window);
    live = { i: 0, t: 0, paused: false, seconds: 0, done: new Set() };
    open = null;
    say();
    setLive(true);
    window.scrollTo(0, 0);
    enter();
    $('lvSkip').focus({ preventScroll: true });
  });
  press($('lvPause'), () => {
    live.paused = !live.paused;
    paintLive();
  });
  press($('lvSkip'), next);
  press($('lvEnd'), () => {
    settle();
    finish(false);
  });
  document.addEventListener('keydown', (e) => {
    if (!live || e.key !== 'Escape') return;
    e.preventDefault(); // or the same key closes the summary that opens now
    settle();
    finish(false);
  });

  // The session goes to the same journal the full workout mode writes to.
  function save(result) {
    TH.recordFinishedWorkout({ ...result, plan: TH.compactPlan(built.workout) });
    const clients = TH.store.get(TH.KEYS.clients, []);
    return Array.isArray(clients) && clients.some((c) => (c?.logs || []).some((l) => l.at === result.doneAt));
  }

  function finish(whole) {
    const session = { done: live.done, reached: live.i, seconds: live.seconds };
    live = null;
    setLive(false);
    playing = !calm;
    setPlay();
    go(0);
    $('go').focus({ preventScroll: true });
    const result = Plan.sessionResult({ ...plan, title: built.workout.title }, session, new Date().toISOString());
    if (!result.sets) {
      // TH-04: reaching the end is not leaving early. A whole walk-through
      // whose sets all went by under the counting rule logged nothing, but
      // the message must say that - not that the user walked out.
      toast(whole ? 'הגעת לסוף, אבל אף סט לא נספר, לא נרשם ביומן' : 'יצאת לפני שנגמר סט, לא נרשם ביומן');
      return;
    }
    const saved = save(result);
    const sum = [
      result.minutes === 1 ? 'דקה אחת' : `${result.minutes} דקות`,
      result.exercises === 1 ? 'תרגיל אחד' : `${result.exercises} תרגילים`,
      result.sets === 1 ? 'סט אחד' : `${result.sets} סטים`
    ].join(', ');
    const effort = [1, 2, 3, 4, 5]
      .map(
        (n) => `<button type="button" data-rpe="${n}" aria-pressed="false" aria-label="קושי ${n} מתוך 5">${n}</button>`
      )
      .join('');
    sheet(
      whole ? 'סיימת את כל האימון' : 'עצרת באמצע',
      `<p class="hv-sum">${sum}</p>
      <p>${saved ? 'נרשם ביומן, במכשיר הזה.' : 'הדפדפן חוסם שמירה, ולכן האימון לא נרשם ביומן.'}</p>
      ${saved ? `<p>כמה קשה היה? 1 קל, 5 קשה מאוד</p><div class="hv-rpe" role="group" aria-label="כמה קשה היה">${effort}</div><p class="hv-small">חזרות ומשקל של כל סט נרשמים במצב אימון חי.</p><a class="hv-link" href="./journal.html">לפתוח את היומן</a>` : ''}`
    );
    press($('shB'), (e) => {
      const b = e.target.closest('[data-rpe]');
      if (!b) return;
      for (const other of $('shB').querySelectorAll('[data-rpe]')) other.setAttribute('aria-pressed', other === b);
      save({ ...result, rpe: Number(b.dataset.rpe) });
    });
  }

  /* ---- small drawings and the exercise list ---- */
  function backdrop(c, w, h, edge) {
    const g = c.createRadialGradient(w / 2, h * 0.42, 3, w / 2, h / 2, w * 0.75);
    g.addColorStop(0, '#46231F');
    g.addColorStop(1, '#170E0D');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#2B1A17';
    c.fillRect(0, h * edge, w, h);
  }

  function still(el, move, muscles, size) {
    const c = el.getContext('2d');
    const box = Figure.bounds(move);
    el.width = size * 2;
    el.height = size * 2;
    c.scale(2, 2);
    backdrop(c, size, size, 0.84);
    const scale = Math.min((size - 10) / (box.x1 - box.x0), (size * 0.74) / box.y1);
    Figure.draw(c, move, { time: Figure.midTime(move), muscles, scale, x: size / 2, y: size * 0.86, flat: true });
  }

  const CLEAR = /סקוואט|שכיבות סמיכה|פלאנק|מתח |לאנ|דיפס|סופרמן|מטפס|חתירה/;
  let all = null; // the exercises, the plainly named ones first
  let muscle = '';
  let shown = 30;
  let chosen = null;
  let chosenTime = 0;

  function matches(entry, words) {
    const muscles = entry.muscles || [];
    if (muscle && !muscles.includes(muscle) && !(muscle === 'arms' && /biceps|triceps/.test(muscles))) return false;
    const text = tidy(
      [entry.he, ...(entry.aliases || []), ...(entry.equipment || []).map((g) => GEAR[g] || '')].join(' ')
    );
    return words.every((w) => text.includes(w));
  }

  const facts = (entry) => {
    const gear = (entry.equipment || []).map((g) => GEAR[g]).filter(Boolean);
    return [muscleNames(entry.muscles), gear.join(', ')].filter(Boolean).join(' · ');
  };

  function moves() {
    if (!all) {
      all = TH.catalogList().filter((e) => e.he && e.id !== 'warmup');
      all.sort((a, b) => CLEAR.test(b.he) - CLEAR.test(a.he));
    }
    const picks = [
      ['', 'הכול'],
      ...['legs', 'core', 'chest', 'back', 'shoulders', 'arms'].map((m) => [m, muscleName(m)])
    ];
    $('musPick').innerHTML = picks
      .map(([v, l]) => `<button type="button" data-m="${v}" aria-pressed="${muscle === v}">${l}</button>`)
      .join('');
    const words = tidy($('q').value.trim()).split(/\s+/).filter(Boolean);
    const found = all.filter((e) => matches(e, words));
    const page = found.slice(0, shown);
    $('count').textContent = !found.length
      ? 'לא נמצא תרגיל כזה. אפשר לנסות שם אחר.'
      : found.length === 1
        ? 'תרגיל אחד במאגר'
        : `${found.length} תרגילים במאגר`;
    $('mMore').hidden = found.length <= shown;
    if (!found.includes(chosen)) chosen = found[0] || null;
    $('mshow').hidden = !chosen;
    $('mlist').innerHTML = page
      .map(
        (e) =>
          `<li><button type="button" data-id="${esc(e.id)}" aria-current="${e === chosen}"><canvas></canvas><span><strong>${esc(tidy(e.he))}</strong><small>${esc(facts(e))}</small></span></button></li>`
      )
      .join('');
    for (const [i, el] of $('mlist').querySelectorAll('canvas').entries())
      still(el, Figure.moveFor(page[i]), page[i].muscles, 72);
    showChosen();
  }

  function showChosen() {
    if (!chosen) return;
    chosenTime = 0;
    const name = tidy(chosen.he);
    $('mName').textContent = name;
    $('mInfo').textContent = facts(chosen);
    $('mVid').hidden = !clip(chosen);
    $('mcanvas').setAttribute('aria-label', `דמות מצוירת מבצעת: ${name}`);
  }

  function drawChosen(dt) {
    if (!chosen) return;
    const el = $('mcanvas');
    const box = el.getBoundingClientRect();
    const w = Math.round(box.width);
    const h = Math.round(box.height);
    if (!w) return;
    if (el.width !== w * 2 || el.height !== h * 2) {
      el.width = w * 2;
      el.height = h * 2;
    }
    chosenTime += calm ? 0 : dt;
    const c = el.getContext('2d');
    c.setTransform(2, 0, 0, 2, 0, 0);
    backdrop(c, w, h, 0.87);
    const move = Figure.moveFor(chosen);
    const b = Figure.bounds(move);
    const scale = Math.min((w - 24) / (b.x1 - b.x0), (h * 0.76) / b.y1);
    Figure.draw(c, move, {
      time: calm ? Figure.midTime(move) : chosenTime,
      muscles: chosen.muscles,
      scale,
      x: w / 2,
      y: h * 0.9,
      ghost: true
    });
  }

  $('q').addEventListener('input', () => {
    shown = 30;
    moves();
  });
  press($('musPick'), (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    muscle = b.dataset.m;
    shown = 30;
    moves();
  });
  press($('mMore'), () => {
    shown += 30;
    moves();
  });
  press($('mlist'), (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    chosen = all.find((x) => x.id === b.dataset.id);
    for (const other of $('mlist').querySelectorAll('button')) other.setAttribute('aria-current', other === b);
    showChosen();
  });
  press($('mVid'), () => sheet(tidy(chosen.he), clip(chosen)));

  /* ---- sending the workout ---- */
  press($('share'), () => {
    const shared = TH.shareToClient(built.workout, {});
    if (!shared.ok) {
      sheet(
        'שליחה למתאמן',
        `${TH.gateMarkup('share')}<p class="hv-small">בלי קוד אפשר לשלוח את האימון כטקסט, בכפתור וואטסאפ.</p>`
      );
      return;
    }
    sheet(
      'שליחה למתאמן',
      `${TH.shareQrMarkup(shared.url)}<button type="button" class="hv-link" id="hv-copy">להעתיק את הקישור</button>`
    );
    press($('copy'), () => TH.copyOrShow(shared.url, $('copy'), () => toast('הקישור הועתק')));
  });
  press($('wa'), () => {
    const text = spelling(THWhatsAppShare.formatWorkoutWhatsAppText(built.workout));
    let tab = null;
    try {
      tab = window.open(THWhatsAppShare.buildWhatsAppShareUrl(text), '_blank', 'noopener,noreferrer');
    } catch (_e) {
      tab = null;
    }
    // With noopener a tab that did open also returns null, so the text is copied too.
    if (!tab) TH.copyText(text).then((r) => r.ok && toast('הטקסט גם הועתק'));
  });

  /* ---- sheets, menu, screens ---- */
  function sheet(title, body) {
    // a fresh body, so nothing listens to the sheet before it
    const old = $('shB');
    const box = old.cloneNode(false);
    old.replaceWith(box);
    $('shT').textContent = title;
    box.innerHTML = body;
    $('sheet').showModal();
  }
  function shut(box) {
    press(box, (e) => {
      if (e.target === box || e.target.closest('[data-shut], a')) box.close();
    });
  }
  shut($('sheet'));
  shut($('menu'));
  $('sheet').addEventListener('close', () => {
    $('shB').innerHTML = ''; // stops a playing clip
  });
  press($('more'), () => $('menu').showModal());
  // The full workout mode opens with the workout that is on the stage.
  press($('menu'), (e) => {
    if (built && e.target.closest('a[href*="workout-mode"]')) TH.store.set(TH.KEYS.active, built.workout);
  });

  let toastTimer = 0;
  function toast(message) {
    const el = $('toast');
    el.textContent = message;
    el.classList.add('hv-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('hv-on'), 2600);
  }

  // Skip link: on this screen it leads to the sentence, in the builder to its field.
  press(document.querySelector('.skip-link'), (e) => {
    const view = document.documentElement.getAttribute('data-view');
    if (view !== 'train' && view !== 'moves') return;
    e.preventDefault();
    (view === 'train' ? $('say').querySelector('button') : $('q')).focus();
  });

  function route() {
    if (live) {
      settle();
      finish(false);
    }
    const view = THHomeView.apply(document, location.hash);
    const tab = THHomeView.tabFor(location.hash);
    if (tab) window.THBuilder.switchTab(tab);
    for (const a of $('nav').querySelectorAll('a')) {
      const on = a.getAttribute('href') === (view === 'moves' ? '#moves' : '#train');
      a.classList.toggle('hv-on', on);
      if (on) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    }
    window.scrollTo(0, 0);
    if (view === 'moves') moves();
    if (location.hash === '#templates') document.getElementById('customTemplatesPanel').scrollIntoView();
    if (location.hash === '#prompt') document.getElementById('prompt').focus();
  }

  document.addEventListener('th:built', (e) => show(e.detail));
  window.addEventListener('hashchange', route);
  say();
  setPlay();
  TH.ready(() => {
    route();
    if (!built) build(); // nothing came from a coach link or a restored form
    requestAnimationFrame(tick);
  });
})();
