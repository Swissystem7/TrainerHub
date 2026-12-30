// Photo workout (photo-workout.html): a photo, a tap on any object, and the drawn figure
// training on that object inside the photo. Everything runs on the phone.
(() => {
  const $ = (i) => document.getElementById(i);
  const Plan = THPhotoPlan,
    { EX, KIND, build } = Plan,
    { CM } = THPhotoMoves;
  const cv = $('cv'),
    g = cv.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mk = (w, h) => {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let NAMES = [],
    SAMPLES = [],
    photo = null,
    obj = null,
    plan = null,
    cur = 0,
    adv = false,
    without = false,
    okd = false;
  let picking = false,
    fixing = false,
    view = null,
    run = null,
    tap0 = null,
    saved = null;

  /* ---------- photo ---------- */
  function setPhoto(img, w, h, meta) {
    const k = Math.min(1, 1280 / Math.max(w, h)),
      c = mk(w * k, h * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const b = mk(28, (28 * c.height) / c.width);
    b.getContext('2d').drawImage(c, 0, 0, b.width, b.height);
    photo = { c, blur: b, w: c.width, h: c.height, meta, id: Math.random(), ready: false };
    obj = null;
    view = null;
    tap0 = null;
    picking = false;
    stopRun();
    $('load').hidden = true;
    $('credit').textContent = meta?.credit ? `צילום: ${meta.credit}, מתוך Wikimedia Commons` : '';
    render();
  }
  async function openSample(i, k = 0) {
    const s = SAMPLES[i],
      im = new Image();
    im.src = `assets/photo-samples/${s.id}.jpg`;
    await im.decode();
    setPhoto(im, s.w, s.h, s);
    photo.sample = i;
    document.querySelectorAll('.ph').forEach((b, j) => {
      press(b, j === i);
    });
    if (s.objects.length) await usePreset(s.objects[k]);
    else say('נוגעים בכל חפץ בתמונה');
  }
  async function usePreset(o) {
    const im = new Image();
    im.src = o.mask;
    await im.decode();
    const c = mk(photo.w, photo.h),
      x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(im, 0, 0, c.width, c.height);
    const d = x.getImageData(0, 0, c.width, c.height).data,
      m = new Uint8Array(c.width * c.height);
    for (let i = 0; i < m.length; i++) m[i] = d[i * 4] > 127 ? 1 : 0;
    const [he, kind, h] = NAMES[o.name];
    setObject(m, { he, kind, h: o.frame?.h || h, how: 'הוכן מראש', frame: o.frame });
  }
  async function openFile(f) {
    if (!f || !/^image\//.test(f.type)) return say('אפשר להעלות רק תמונה');
    try {
      const u = URL.createObjectURL(f),
        im = new Image();
      im.src = u;
      await im.decode();
      setPhoto(im, im.naturalWidth, im.naturalHeight, null);
      URL.revokeObjectURL(u);
      document.querySelectorAll('.ph').forEach((b) => {
        press(b, false);
      });
      say('נוגעים בחפץ שרוצים להתאמן איתו');
    } catch {
      say('התמונה לא נפתחה. נסו JPEG או PNG');
    }
  }

  /* ---------- object ---------- */
  const norm = (k) => (k === 'F' || k === 'P' ? 'N' : k);
  function setObject(mask, o) {
    const { w, h } = photo;
    let x0 = w,
      x1 = 0,
      y0 = h,
      y1 = 0,
      n = 0;
    for (let y = 0, i = 0; y < h; y++)
      for (let x = 0; x < w; x++, i++)
        if (mask[i]) {
          n++;
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
    if (!n) return say('לא מצאתי שם חפץ. נסו נקודה אחרת');
    obj = { mask, box: [x0, y0, x1, y1], alive: o.kind === 'P', ...o, kind: norm(o.kind), mul: 1, dx: 0, side: 0 };
    obj.cut = cutout(mask, obj.box);
    obj.line = outline(mask, w, h, obj.box);
    obj.fill = null;
    obj.frame = o.frame ? { ...o.frame } : autoFrame();
    okd = false;
    without = false;
    picking = false;
    $('ok').checked = false;
    cur = 0;
    remake();
    say('');
  }
  // where the object's top and the floor are. Only a first guess: both lines can be dragged.
  const BACK = { כיסא: 0.54, 'כיסא פלסטיק': 0.52, כורסה: 0.54, ספה: 0.54, מיטה: 0.45 }; // seats with a backrest: the figure uses the seat, never the backrest
  function autoFrame() {
    const [x0, y0, x1, y1] = obj.box,
      H = y1 - y0,
      W = x1 - x0;
    if (obj.stairs) return { l: x0, r: x1, top: y1 - H / 3, bot: y1 };
    if (obj.kind === 'S' && BACK[obj.he])
      return { l: x0 + W * 0.08, r: x1 - W * 0.08, top: y0 + H * BACK[obj.he], bot: y1 - H * 0.05 };
    if (obj.kind === 'S') return { l: x0 + W * 0.03, r: x1 - W * 0.03, top: y0 + H * 0.22, bot: y1 - H * 0.1 };
    if (obj.kind === 'L') return { l: x0, r: x1, top: y0 + H * 0.06, bot: y1 - H * 0.03 };
    return { l: x0, r: x1, top: y0, bot: y1 };
  }
  function cutout(m, [x0, y0, x1, y1]) {
    const w = x1 - x0 + 1,
      h = y1 - y0 + 1,
      c = mk(w, h),
      x = c.getContext('2d');
    x.drawImage(photo.c, -x0, -y0);
    const d = x.getImageData(0, 0, w, h);
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) if (!m[(j + y0) * photo.w + i + x0]) d.data[(j * w + i) * 4 + 3] = 0;
    x.putImageData(d, 0, 0);
    return c;
  }
  function outline(m, w, h, [x0, y0, x1, y1]) {
    const c = mk(w, h),
      x = c.getContext('2d'),
      d = x.createImageData(w, h),
      r = Math.max(2, Math.round(w / 320));
    for (let y = y0; y <= y1; y++)
      for (let q = x0; q <= x1; q++) {
        const i = y * w + q;
        if (!m[i]) continue;
        if (q < r || y < r || q >= w - r || y >= h - r || !m[i - r] || !m[i + r] || !m[i - r * w] || !m[i + r * w])
          d.data.set([230, 183, 49, 255], i * 4);
      }
    x.putImageData(d, 0, 0);
    return c;
  }
  // what was behind the object: copy the best matching patch from elsewhere in the same photo
  function fillBehind() {
    const { w, h } = photo,
      [x0, y0, x1, y1] = obj.box,
      pad = Math.round(w / 90);
    const src = photo.c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h),
      a = src.data;
    const X0 = Math.max(0, x0 - pad),
      X1 = Math.min(w - 1, x1 + pad),
      Y0 = Math.max(0, y0 - pad),
      Y1 = Math.min(h - 1, y1 + pad * 2);
    const big = new Uint8Array(w * h),
      row = new Uint8Array(w * h);
    for (let y = Y0; y <= Y1; y++) {
      let last = -1e9;
      for (let x = X0; x <= X1; x++) {
        if (obj.mask[y * w + x]) last = x;
        if (x - last <= pad) row[y * w + x] = 1;
      }
      last = 1e9;
      for (let x = X1; x >= X0; x--) {
        if (obj.mask[y * w + x]) last = x;
        if (last - x <= pad) row[y * w + x] = 1;
      }
    }
    for (let x = X0; x <= X1; x++) {
      let last = -1e9;
      for (let y = Y0; y <= Y1; y++) {
        if (row[y * w + x]) last = y;
        if (y - last <= pad * 2) big[y * w + x] = 1;
      }
      last = 1e9;
      for (let y = Y1; y >= Y0; y--) {
        if (row[y * w + x]) last = y;
        if (last - y <= pad) big[y * w + x] = 1;
      }
    }
    const ring = [];
    for (let y = Y0; y <= Y1; y += 3)
      for (let x = X0; x <= X1; x += 3)
        if (!big[y * w + x]) {
          let near = 0;
          for (const [i, j] of [
            [8, 0],
            [-8, 0],
            [0, 8],
            [0, -8]
          ]) {
            const u = x + i,
              v = y + j;
            if (u >= 0 && v >= 0 && u < w && v < h && big[v * w + u]) near = 1;
          }
          if (near) ring.push([x, y]);
        }
    const bw = X1 - X0,
      bh = Y1 - Y0,
      cand = [];
    for (let i = -10; i <= 10; i++)
      for (let j = -2; j <= 2; j++) {
        const dx = Math.round((i / 5) * bw),
          dy = Math.round((j / 6) * bh);
        if (Math.abs(dx) < bw * 0.3 && Math.abs(dy) < bh * 0.3) continue;
        let e = 0,
          c = 0;
        for (const [x, y] of ring) {
          const u = x + dx,
            v = y + dy;
          if (u < 0 || v < 0 || u >= w || v >= h || big[v * w + u]) continue;
          const p = (y * w + x) * 4,
            q = (v * w + u) * 4;
          e += Math.abs(a[p] - a[q]) + Math.abs(a[p + 1] - a[q + 1]) + Math.abs(a[p + 2] - a[q + 2]);
          c++;
        }
        if (c > ring.length * 0.15) cand.push([e / c + Math.abs(dy) * 0.08 + (1 - c / ring.length) * 40, dx, dy]);
      }
    cand.sort((p, q) => p[0] - q[0]);
    const out = new ImageData(new Uint8ClampedArray(a), w, h),
      o = out.data,
      st = cand.slice(0, 12);
    for (let y = Y0; y <= Y1; y++)
      for (let x = X0; x <= X1; x++) {
        if (!big[y * w + x]) continue;
        const p = (y * w + x) * 4;
        let sum = 0,
          r = 0,
          gg = 0,
          b = 0;
        for (const [, dx, dy] of st) {
          const u = x + dx,
            v = y + dy;
          if (u < 0 || v < 0 || u >= w || v >= h || big[v * w + u]) continue;
          const q = (v * w + u) * 4,
            k = sum ? 0.12 : 1;
          r += a[q] * k;
          gg += a[q + 1] * k;
          b += a[q + 2] * k;
          sum += k;
          if (sum > 1.1) break;
        }
        if (sum) {
          o[p] = r / sum;
          o[p + 1] = gg / sum;
          o[p + 2] = b / sum;
        } else {
          const q = (y * w + (x - X0 < X1 - x ? Math.max(0, X0 - 1) : Math.min(w - 1, X1 + 1))) * 4;
          o[p] = a[q];
          o[p + 1] = a[q + 1];
          o[p + 2] = a[q + 2];
        }
      }
    const c = mk(w, h);
    c.getContext('2d').putImageData(out, 0, 0);
    return c;
  }

  /* ---------- where the figure stands ---------- */
  function place(ex) {
    const f = obj.frame,
      name = EX[ex.id].move || ex.id,
      mv = THPhotoMoves.get(name, obj.h, !!EX[ex.id].move),
      H = obj.h * CM;
    const ground = Math.max(photo.h * 0.22, (f.bot - photo.h * 0.2) * 1.0) / 300; // rough size by where the floor is
    let s = f.s
      ? f.s
      : obj.kind === 'S' || obj.kind === 'L'
        ? (f.bot - f.top) / H
        : obj.kind === 'O'
          ? (f.bot - f.top) / 344
          : ground;
    s = clamp(s * obj.mul, 0.12, 12);
    const wide = Math.abs(f.r - f.l),
      side = obj.side || (f.l >= photo.w - f.r ? 1 : -1); // 1: the figure is left of the object
    const e = side === 1 ? f.l : f.r;
    let dir = side,
      X,
      Y = f.bot;
    if (mv.side) {
      dir = mv.side === 'front' ? side : -side;
      X = e - dir * mv.edge * s;
    } else if (mv.obj) {
      X = (f.l + f.r) / 2 - dir * mv.gx * s;
      if (mv.center) X = (f.l + f.r) / 2 - dir * 40 * s;
    } else if (obj.kind === 'O') {
      X = (f.l + f.r) / 2;
    } else {
      X = e - side * ((mv.x1 - mv.x0) / 2 + 14) * s;
    }
    if (EX[ex.id].free) X = e - side * ((mv.x1 - mv.x0) / 2 + 30) * s;
    const standing = (!mv.side && !mv.obj && obj.kind !== 'O') || EX[ex.id].free;
    let half = 0;
    if (standing) {
      // beside the object, a little closer to the camera
      s = Math.min(s, (photo.w * 0.92) / (mv.x1 - mv.x0));
      half = ((mv.x1 - mv.x0) / 2) * s;
      X = clamp(X, half, photo.w - half);
      Y = Math.min(Math.max(Y, photo.h * 0.97), Y + 42 * s);
    }
    const p = { mv, s, dir, X: X + obj.dx, Y, H, w: wide, pin: obj.kind === 'O' && !EX[ex.id].free };
    if (standing && obj.blocks?.length) {
      // Something else stands where the figure was about to (a coffee table in
      // front of the sofa, say): shift sideways until the figure's ground
      // strip is clear of every obstacle the recognizer found there.
      const e = extent(p),
        strip = { x0: e[0] - 10, x1: e[1] + 10, y0: p.Y - (p.Y - e[2]) * 0.38, y1: p.Y },
        dx = THPhotoMoves.clearShift(strip, obj.blocks, photo.w * 0.45, half - p.X, photo.w - half - p.X);
      if (dx) {
        p.X = clamp(p.X + dx, half, photo.w - half);
        p.ext = null;
      }
    }
    return p;
  }
  function extent(p) {
    if (p.ext) return p.ext;
    let x0 = 1e9,
      x1 = -1e9,
      y1 = 0;
    const m = THFigure.moves[p.mv.name],
      T = m.loop || 3;
    for (let i = 0; i < 12; i++) {
      const q = THFigure.skeletonAt(p.mv.name, (i * T) / 12);
      for (const k of ['h', 's', 'ek', 'eh', 'nk', 'na', 'ra', 'fhn']) {
        x0 = Math.min(x0, q[k][0]);
        x1 = Math.max(x1, q[k][0]);
        y1 = Math.max(y1, q[k][1]);
      }
      y1 = Math.max(y1, q.s[1] + 56);
      x0 = Math.min(x0, q.s[0] - 40);
      x1 = Math.max(x1, q.s[0] + 40);
    }
    const b = THFigure.bounds(p.mv.name),
      mid = (b.x0 + b.x1) / 2;
    x0 -= mid + 25;
    x1 += 25 - mid;
    p.ext =
      p.dir === 1 ? [p.X + x0 * p.s, p.X + x1 * p.s, p.Y - y1 * p.s] : [p.X - x1 * p.s, p.X - x0 * p.s, p.Y - y1 * p.s];
    return p.ext;
  }
  let placed = null;
  const spot = () => (placed ||= plan && obj ? place(plan.list[cur]) : null);

  /* ---------- drawing ---------- */
  let CW = 0,
    CH = 0,
    dpr = 1;
  const ro = new ResizeObserver(() => {
    dpr = Math.min(2, devicePixelRatio || 1);
    CW = cv.clientWidth;
    CH = cv.clientHeight;
    cv.width = CW * dpr;
    cv.height = CH * dpr;
    view = null;
    paint(performance.now());
  });
  ro.observe(cv);
  function goal() {
    const top = 34,
      bot = run ? 150 : 64,
      H = CH - top - bot,
      p = !fixing && !picking && spot(),
      fit = Math.min(CW / photo.w, (CH - (fixing ? 100 : 0)) / photo.h);
    if (!p)
      return {
        k: Math.min(fit, H / photo.h),
        x: (CW - Math.min(fit, H / photo.h) * photo.w) / 2,
        y: top + (H - Math.min(fit, H / photo.h) * photo.h) * 0.5
      };
    // keep the figure and the object in view, and crop the rest of the photo a little
    let [x0, x1, y0] = extent(p);
    const o = p.mv.k && !EX[plan.list[cur].id].free ? obj.box : [x0, y0, x1, p.Y];
    const w = photo.w * 0.04;
    if (p.mv.name === 'photo_ohp') y0 -= p.H * p.s;
    const near = o[2] - o[0] > photo.w * 0.5;
    x0 = Math.min(x0, near ? Math.min(o[2], Math.max(o[0], x0)) : o[0]) - w;
    x1 = Math.max(x1, near ? Math.max(o[0], Math.min(o[2], x1)) : o[2]) + w;
    y0 = Math.min(y0, o[1]) - w;
    const y1 = Math.max(p.Y, o[3]) + w;
    const k = Math.min(
      CW / (x1 - x0),
      H / (y1 - y0),
      Math.max(CW / photo.w, CH / photo.h, (0.5 * H) / (300 * p.s)),
      Math.max(fit * 1.7, Math.min(fit * 5, (0.5 * H) / (300 * p.s)))
    );
    const ax = (c, size, len, lo, hi) => {
      const v = size / 2 - k * c;
      const a = lo,
        z = hi - k * len;
      return z <= a ? clamp(v, z, a) : null;
    };
    let x = ax((x0 + x1) / 2, CW, photo.w, 0, CW),
      y = ax((y0 + y1) / 2, CH, photo.h, 0, CH);
    if (x === null) x = (CW - k * photo.w) / 2;
    if (y === null) y = CH - bot * 0.55 - k * photo.h;
    x = -k * x0 > CW - k * x1 ? (CW - k * (x0 + x1)) / 2 : clamp(x, -k * x0, CW - k * x1);
    y = Math.max(y, top - k * y0);
    y = Math.min(y, CH - bot + 10 - k * p.Y > top - k * y0 ? CH - bot + 10 - k * p.Y : y);
    return { k, x, y };
  }
  let clock = 0,
    prev = 0;
  function paint(now) {
    if (!photo || !CW) return;
    const dt = clamp((now - prev) / 1000 || 0, 0, 0.05);
    prev = now;
    if (!still && !run?.paused) clock += dt;
    const q = goal();
    if (!view || still) view = q;
    else for (const i of ['k', 'x', 'y']) view[i] += (q[i] - view[i]) * Math.min(1, dt * 7);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    const z = Math.max(CW / photo.w, CH / photo.h) * 1.15;
    g.drawImage(photo.blur, (CW - photo.w * z) / 2, (CH - photo.h * z) / 2, photo.w * z, photo.h * z);
    g.fillStyle = 'rgba(21,13,12,.5)';
    g.fillRect(0, 0, CW, CH);
    g.setTransform(dpr * view.k, 0, 0, dpr * view.k, dpr * view.x, dpr * view.y);
    const p = spot(),
      ex = plan?.list[cur],
      lift = p?.mv.obj && !fixing && !picking;
    if (lift && !obj.fill) obj.fill = fillBehind();
    g.drawImage(lift ? obj.fill : photo.c, 0, 0);
    if (obj && !lift && !run) {
      g.globalAlpha = 0.55 + 0.35 * Math.sin(clock * 3);
      g.drawImage(obj.line, 0, 0);
      g.globalAlpha = 1;
    }
    if (p && !fixing && !picking) figure(p, ex);
    if (fixing && obj) frameLines();
    if (tap0) {
      g.strokeStyle = '#E6B731';
      g.lineWidth = 3 / view.k;
      g.beginPath();
      g.arc(tap0[0], tap0[1], (14 + 5 * Math.sin(clock * 5)) / view.k, 0, 7);
      g.stroke();
    }
  }
  function figure(p, ex) {
    const mv = p.mv,
      time = still ? THFigure.midTime(mv.name) : clock,
      b = THFigure.bounds(mv.name),
      mid = mv.k ? 0 : (b.x0 + b.x1) / 2;
    const opt = {
      time,
      muscles: mv.muscles || EX[ex.id].m,
      x: p.X,
      y: p.Y,
      scale: p.s,
      flip: p.dir !== 1
    };
    const drawObj = () => {
      const q = THFigure.skeletonAt(mv.name, time),
        z = THFigure.skeletonAt(mv.name, mv.name.endsWith('row') ? 0 : 0),
        [x0, y0, x1, y1] = obj.box;
      if (mv.center) {
        const hx = p.X + p.dir * ((q.eh[0] + q.fhn[0]) / 2 - mid + (mv.obj === 'over' ? 0 : 14)) * p.s,
          hy = p.Y - ((q.eh[1] + q.fhn[1]) / 2) * p.s;
        g.drawImage(obj.cut, hx - (x1 - x0) / 2, hy - (y1 - y0) / 2);
      } else {
        const ox = p.dir * (q.eh[0] - z.eh[0]) * p.s,
          base = mv.name.endsWith('row') ? z.eh[1] - p.H : 0;
        g.drawImage(obj.cut, x0 + obj.dx + ox, y0 - (q.eh[1] - z.eh[1] + Math.max(0, base)) * p.s);
      }
    };
    if (mv.obj === 'under') {
      shadow(p);
      drawObj();
    }
    THFigure.draw(g, mv.name, opt);
    if (mv.obj === 'over') drawObj();
  }
  function shadow(_p) {
    const [x0, , x1, y1] = obj.box;
    g.save();
    g.translate((x0 + x1) / 2 + obj.dx, y1);
    g.scale((x1 - x0) * 0.55, (x1 - x0) * 0.07);
    const r = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    r.addColorStop(0, 'rgba(0,0,0,.4)');
    r.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = r;
    g.beginPath();
    g.arc(0, 0, 1, 0, 7);
    g.fill();
    g.restore();
  }
  function frameLines() {
    const f = obj.frame,
      k = view.k,
      t = (x0, y0, x1, y1, c, s, lx, ly) => {
        g.strokeStyle = c;
        g.lineWidth = 4 / k;
        g.beginPath();
        g.moveTo(x0, y0);
        g.lineTo(x1, y1);
        g.stroke();
        g.fillStyle = c;
        g.beginPath();
        g.arc((x0 + x1) / 2, (y0 + y1) / 2, 11 / k, 0, 7);
        g.fill();
        if (s) {
          g.font = `700 ${15 / k}px Heebo,sans-serif`;
          g.direction = 'rtl';
          g.textAlign = 'center';
          const w = g.measureText(s).width;
          g.fillStyle = '#150D0Cd9';
          g.fillRect(lx - w / 2 - 8 / k, ly - 13 / k, w + 16 / k, 24 / k);
          g.fillStyle = '#FFF7EC';
          g.fillText(s, lx, ly + 4 / k);
        }
      };
    const m = (f.l + f.r) / 2;
    t(f.l, f.top, f.l, f.bot, '#FFF7EC');
    t(f.r, f.top, f.r, f.bot, '#FFF7EC');
    t(f.l, f.top, f.r, f.top, '#E6B731', obj.kind === 'O' ? 'המוט' : 'המשטח', m, f.top - 28 / k);
    t(f.l, f.bot, f.r, f.bot, '#FF6A5C', 'הרצפה', m, f.bot + 28 / k);
  }
  let hold = false; // tests draw single frames
  (function loop(t) {
    if (!hold) paint(t);
    requestAnimationFrame(loop);
  })(0);

  /* ---------- touch ---------- */
  const at = (e) => {
    const r = cv.getBoundingClientRect();
    return [(e.clientX - r.left - view.x) / view.k, (e.clientY - r.top - view.y) / view.k];
  };
  let drag = null;
  cv.addEventListener('pointerdown', (e) => {
    if (!photo || !view) return;
    const [x, y] = at(e);
    cv.setPointerCapture(e.pointerId);
    drag = { x, y, sx: e.clientX, sy: e.clientY, what: null };
    if (fixing && obj) {
      const f = obj.frame,
        m = 30 / view.k,
        d = [
          ['top', Math.abs(y - f.top)],
          ['bot', Math.abs(y - f.bot)],
          ['l', Math.abs(x - f.l)],
          ['r', Math.abs(x - f.r)]
        ]
          .filter(([k]) => (k === 'l' || k === 'r' ? y > f.top - m && y < f.bot + m : x > f.l - m && x < f.r + m))
          .sort((a, b) => a[1] - b[1])[0];
      if (d && d[1] < m) drag.what = d[0];
    } else {
      const p = !picking && spot();
      if (p) {
        const [a, b, t] = extent(p);
        if (x > a && x < b && y > t && y < p.Y) drag.what = 'fig';
        drag.dx = obj.dx;
      }
    }
  });
  cv.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const [x, y] = at(e);
    if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 7) drag.moved = true;
    if (!drag.moved) return;
    if (drag.what === 'fig') {
      obj.dx = drag.dx + x - drag.x;
      placed = null;
    } else if (drag.what) {
      const f = obj.frame,
        z = 12;
      f.s = 0;
      if (drag.what === 'top') f.top = Math.min(y, f.bot - z);
      if (drag.what === 'bot') f.bot = Math.max(y, f.top + z);
      if (drag.what === 'l') f.l = Math.min(x, f.r - z);
      if (drag.what === 'r') f.r = Math.max(x, f.l + z);
      placed = null;
    }
  });
  cv.addEventListener('pointerup', (e) => {
    const d = drag;
    drag = null;
    if (d && !d.moved && !fixing && !run) tapAt(...at(e));
  });
  cv.addEventListener('pointercancel', () => {
    drag = null;
  });
  async function tapAt(x, y) {
    if (x < 0 || y < 0 || x >= photo.w || y >= photo.h) return;
    if (photo.sample != null && AI.state !== 'ready') {
      for (const o of SAMPLES[photo.sample].objects) {
        const im = new Image();
        im.src = o.mask;
        await im.decode();
        const c = mk(1, 1),
          q = c.getContext('2d');
        q.drawImage(im, -Math.round(x), -Math.round(y));
        if (q.getImageData(0, 0, 1, 1).data[0] > 127) return usePreset(o);
      }
    }
    tap0 = [x, y];
    if (AI.state === 'ready') return AI.find(x, y);
    if (AI.state === 'loading') return say('הזיהוי עוד יורד. הנקודה נשמרה');
    $('loadt').textContent =
      AI.state === 'failed'
        ? 'הזיהוי האוטומטי לא עלה כאן. אפשר לסמן לבד, והאימון נבנה אותו דבר.'
        : 'לזהות לבד מה נגעתם? זו הורדה חד־פעמית של 38 מ״ב, ואחריה הכול רץ בתוך הטלפון.';
    $('auto').hidden = AI.state === 'failed';
    $('loadb').hidden = false;
    $('load').hidden = false;
    $('load').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  function markByHand() {
    const [x, y] = tap0 || [photo.w / 2, photo.h / 2],
      w = photo.w * 0.16,
      h = photo.h * 0.12,
      m = new Uint8Array(photo.w * photo.h);
    for (let j = Math.max(0, y - h) | 0; j < Math.min(photo.h, y + h); j++)
      for (let i = Math.max(0, x - w) | 0; i < Math.min(photo.w, x + w); i++) m[j * photo.w + i] = 1;
    tap0 = null;
    $('load').hidden = true;
    setObject(m, { he: 'החפץ שלי', kind: 'N', h: 45, how: 'אתם סימנתם', byHand: true });
    setFix(true);
    $('oname2').focus({ preventScroll: true });
  }

  /* ---------- on-device recognition ---------- */
  const AI = {
    state: 'off',
    n: 0,
    wait: {},
    start() {
      if (this.state !== 'off') return;
      this.state = 'loading';
      $('loadb').hidden = true;
      $('loadp').hidden = false;
      $('loadt').textContent = 'מוריד את הזיהוי…';
      this.run('js/photo-worker.js', () => this.fail());
    },
    run(url, bad) {
      let alive = false;
      const no = () => {
        if (!alive) {
          alive = true;
          bad();
        } else this.fail();
      };
      try {
        this.w = new Worker(url, { type: 'module' });
      } catch {
        return no();
      }
      this.w.onerror = no;
      this.w.onmessage = ({ data: m }) => {
        alive = true;
        if (m.type === 'progress') {
          $('loadp').value = (m.got / m.total) * 100;
          $('loadt').textContent =
            m.phase === 'init' ? 'כמעט מוכן…' : `מוריד את הזיהוי: ${Math.round(m.got)} מתוך ${Math.round(m.total)} מ״ב`;
        } else if (m.type === 'ready') {
          this.state = 'ready';
          $('load').hidden = true;
          if (tap0) this.find(...tap0);
          else say('נוגעים בכל חפץ בתמונה');
        } else if (m.type === 'error') {
          this.why = `${m.at}: ${m.message}`;
          if (this.state === 'loading') this.fail();
          else {
            this.wait[m.id]?.(null);
            say('משהו נתקע. נסו שוב');
          }
        } else {
          this.wait[m.id]?.(m);
          delete this.wait[m.id];
        }
      };
      this.w.postMessage({ type: 'load', base: new URL('.', document.baseURI).href });
    },
    fail() {
      this.state = 'failed';
      $('loadp').hidden = true;
      $('auto').hidden = true;
      $('loadb').hidden = false;
      $('load').hidden = false;
      $('loadt').textContent = 'הזיהוי האוטומטי לא עלה כאן. אפשר לסמן לבד, והאימון נבנה אותו דבר.';
    },
    ask(m, tr) {
      const id = ++this.n;
      return new Promise((r) => {
        this.wait[id] = r;
        this.w.postMessage({ ...m, id }, tr || []);
      });
    },
    async find(x, y) {
      const ph = photo;
      if (this.busy) return;
      this.busy = true;
      try {
        const k = 1024 / Math.max(ph.w, ph.h);
        if (!ph.ready) {
          say('מסתכל על התמונה… (כמה שניות בפעם הראשונה)');
          await new Promise((r) => setTimeout(r, 40));
          const c = mk(1024, 1024),
            q = c.getContext('2d', { willReadFrequently: true });
          q.imageSmoothingQuality = 'high';
          q.drawImage(ph.c, 0, 0, ph.w * k, ph.h * k);
          const d = q.getImageData(0, 0, 1024, 1024).data,
            t = new Float32Array(3 * 1024 * 1024),
            M = [123.675, 116.28, 103.53],
            S = [58.395, 57.12, 57.375],
            N = 1024 * 1024;
          for (let i = 0; i < N; i++)
            if (d[i * 4 + 3]) for (let j = 0; j < 3; j++) t[j * N + i] = (d[i * 4 + j] - M[j]) / S[j];
          const r = await this.ask({ type: 'photo', x: t }, [t.buffer]);
          if (!r) return;
          ph.ready = true;
          this.last = { photo: r.ms };
        }
        say('מסמן את החפץ…');
        const r = await this.ask({ type: 'tap', px: x * k, py: y * k });
        if (!r || ph !== photo) return;
        this.last = { ...this.last, tap: r.ms };
        const all = [1, 2, 3]
          .map((i) => ({ m: up(r.masks.subarray(i * 65536, (i + 1) * 65536), ph, k), iou: r.iou[i] }))
          .map((q) => ({ ...q, n: q.m.reduce((a, b) => a + b, 0) }))
          .filter((q) => q.n > 60);
        if (!all.length) return say('לא מצאתי שם חפץ. נסו נקודה אחרת');
        const best = Math.max(...all.map((q) => q.iou)),
          pick =
            all.filter((q) => q.iou > best - 0.05 && q.n < ph.w * ph.h * 0.6).sort((a, b) => b.n - a.n)[0] ||
            all.sort((a, b) => b.iou - a.iou)[0];
        tap0 = null;
        say('נותן לו שם…');
        await this.use(
          pick.m,
          all.sort((a, b) => a.n - b.n),
          pick
        );
      } finally {
        this.busy = false;
      }
    },
    async use(m, all, pick) {
      const r = await this.ask({
        type: 'name',
        x: crops(m),
        skip: NAMES.flatMap((n, i) => (n[0] === 'ארגז תחמושת' ? [i] : []))
      });
      if (!r) return;
      this.last.name = r.ms;
      const [i] = r.top[0],
        [he, kind, h] = NAMES[i],
        seen = new Set([he]),
        c = [];
      for (const [j] of r.top.slice(1))
        if (!seen.has(NAMES[j][0]) && c.length < 3) {
          seen.add(NAMES[j][0]);
          c.push(j);
        }
      // Named a seat, but only its back or a cushion is marked: take the marking of the whole seat, or the feet land on it.
      const whole =
        Plan.noStep(he) &&
        all
          .filter((q) => q.n > pick.n * 1.15 && q.n < photo.w * photo.h * 0.6 && inside(m, q.m) > 0.9 * pick.n)
          .sort((a, b) => b.iou - a.iou)[0];
      if (whole) pick = whole;
      setObject(pick.m, { he, kind, h, how: 'ניחוש אוטומטי', cands: [i, ...c], all, pick, stairs: /^מדרגות/.test(he) });
      this.probe(photo, obj);
    },
    // What else stands where the figure is about to be put? The photo's
    // embedding is already computed, so segmenting a row of points along the
    // floor line in front of the object is cheap. A sizeable mask there that
    // is not the object itself (and not the floor, which spans the photo)
    // becomes an obstacle: place() then moves the figure clear of it.
    async probe(ph, o) {
      try {
        const k = 1024 / Math.max(ph.w, ph.h),
          f = o.frame,
          W = f.r - f.l,
          y = Math.min(ph.h - 2, f.bot + Math.max(10, (f.bot - f.top) * 0.16)),
          blocks = [];
        for (let i = 0; i <= 8 && blocks.length < 4; i++) {
          const x = Math.min(ph.w - 2, Math.max(2, f.l - W * 0.3 + (W * 1.6 * i) / 8));
          const r = await this.ask({ type: 'tap', px: x * k, py: y * k });
          if (!r || ph !== photo || obj !== o) return;
          const top = [1, 2, 3]
            .map((j) => up(r.masks.subarray(j * 65536, (j + 1) * 65536), ph, k))
            .map((m) => ({ m, n: m.reduce((a, b) => a + b, 0) }))
            .filter((q) => q.n > ph.w * ph.h * 0.004)
            .sort((a, b) => b.n - a.n)[0];
          if (!top) continue;
          // The obstacle is what the mask adds beyond the training object:
          // a mask of the object merged with the floor in front of it leaves
          // only that floor, which is wide and flat and is not an obstacle.
          const rest = top.m.map((v, i) => (v && !o.mask[i] ? 1 : 0)),
            rn = top.n - inside(top.m, o.mask);
          if (rn < ph.w * ph.h * 0.004) continue; // basically the object itself
          const box = maskBox(rest, ph.w, ph.h);
          if (!box) continue;
          if (box[2] - box[0] > ph.w * 0.4) continue; // spans the room: floor or wall
          if (box[3] - box[1] < ph.h * 0.04) continue; // flat on the ground
          if (box[1] > f.bot - ph.h * 0.08) continue; // does not rise above the floor line
          if (blocks.some((b) => inside(rest, b.mask) > rn * 0.6)) continue; // already found
          blocks.push({ mask: rest, w: ph.w, box });
        }
        if (blocks.length && obj === o) {
          o.blocks = blocks;
          placed = null;
        }
      } catch {
        // Obstacles are a bonus: placement works as before without them.
      }
    }
  };
  const inside = (a, b) => a.reduce((n, v, i) => n + (v & b[i]), 0);
  function maskBox(m, w, h) {
    let x0 = w,
      x1 = -1,
      y0 = h,
      y1 = -1;
    for (let y = 0, i = 0; y < h; y++)
      for (let x = 0; x < w; x++, i++)
        if (m[i]) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
    return x1 < 0 ? null : [x0, y0, x1, y1];
  }
  function up(lo, ph, k) {
    // 256x256 scores -> photo-size mask
    const { w, h } = ph,
      m = new Uint8Array(w * h),
      z = k / 4;
    for (let y = 0; y < h; y++) {
      const v = Math.min(254.99, Math.max(0, (y + 0.5) * z - 0.5)),
        j = v | 0,
        b = v - j;
      for (let x = 0; x < w; x++) {
        const u = Math.min(254.99, Math.max(0, (x + 0.5) * z - 0.5)),
          i = u | 0,
          a = u - i,
          o = j * 256 + i;
        if ((lo[o] * (1 - a) + lo[o + 1] * a) * (1 - b) + (lo[o + 256] * (1 - a) + lo[o + 257] * a) * b > 0)
          m[y * w + x] = 1;
      }
    }
    return m;
  }
  function crops(m) {
    // the object close, with surroundings, and alone
    const { w, h } = photo;
    let x0 = w,
      x1 = 0,
      y0 = h,
      y1 = 0;
    for (let y = 0, i = 0; y < h; y++)
      for (let x = 0; x < w; x++, i++)
        if (m[i]) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
    const solo = mk(w, h),
      q = solo.getContext('2d');
    q.drawImage(photo.c, 0, 0);
    const d = q.getImageData(0, 0, w, h);
    for (let i = 0; i < m.length; i++)
      if (!m[i]) for (let j = 0; j < 3; j++) d.data[i * 4 + j] = d.data[i * 4 + j] * 0.25 + 96;
    q.putImageData(d, 0, 0);
    const out = new Float32Array(3 * 3 * 224 * 224),
      N = 224 * 224,
      M = [0.48145466, 0.4578275, 0.40821073],
      S = [0.26862954, 0.26130258, 0.27577711];
    [
      [photo.c, 0.08],
      [photo.c, 0.35],
      [solo, 0.08]
    ].forEach(([src, pad], n) => {
      const s = Math.max(x1 - x0, y1 - y0) * (1 + 2 * pad),
        cx = (x0 + x1) / 2,
        cy = (y0 + y1) / 2;
      const c = mk(224, 224);
      const big = mk(Math.max(224, s), Math.max(224, s)),
        t = big.getContext('2d'),
        z = big.width / s;
      t.fillStyle = '#000';
      t.fillRect(0, 0, big.width, big.height);
      t.imageSmoothingQuality = 'high';
      t.setTransform(z, 0, 0, z, -(cx - s / 2) * z, -(cy - s / 2) * z);
      t.drawImage(src, 0, 0);
      let cur = big;
      while (cur.width > 448) {
        const half = mk(cur.width / 2, cur.width / 2);
        half.getContext('2d').drawImage(cur, 0, 0, half.width, half.height);
        cur = half;
      }
      const f = c.getContext('2d', { willReadFrequently: true });
      f.imageSmoothingQuality = 'high';
      f.drawImage(cur, 0, 0, 224, 224);
      const e = f.getImageData(0, 0, 224, 224).data;
      for (let i = 0; i < N; i++)
        for (let j = 0; j < 3; j++) out[(n * 3 + j) * N + i] = (e[i * 4 + j] / 255 - M[j]) / S[j];
    });
    return out;
  }

  /* ---------- panel ---------- */
  const say = (t) => {
    $('hint').textContent = t;
  };
  const press = (b, on) => b.setAttribute('aria-pressed', !!on);
  function chip(t, on, f) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.textContent = t;
    press(b, on);
    b.onclick = f;
    return b;
  }
  function remake() {
    if (!obj) return render();
    plan = build({ kind: obj.kind, h: obj.h, adv, without, noStep: Plan.noStep(obj.he) });
    cur = Math.min(cur, plan.list.length - 1);
    placed = null;
    render();
  }
  function rename(he, kind, h, how) {
    const re = kind && norm(kind) !== obj.kind;
    obj.he = he;
    if (how) obj.how = how;
    if (kind) {
      obj.alive = kind === 'P';
      obj.kind = norm(kind);
      obj.h = h || obj.h;
      obj.stairs = /^מדרגות/.test(he);
      if ((re || obj.stairs || BACK[he]) && !obj.byHand) obj.frame = autoFrame();
    }
    okd = false;
    $('ok').checked = false;
    remake();
  }
  function render() {
    const has = !!obj;
    press($('pick'), picking);
    $('what').hidden = !has;
    $('tools').hidden = !has || !!run;
    $('level').parentElement.hidden = !has;
    if (!has) {
      plan = null;
      placed = null;
      return;
    }
    $('oname').textContent = obj.he;
    $('ohow').textContent = obj.how;
    const c = $('cands');
    c.replaceChildren();
    if (obj.cands) {
      const q = document.createElement('span');
      q.className = 'mut';
      q.textContent = 'לא זה?';
      c.append(q);
    }
    if (obj.cands)
      for (const i of obj.cands)
        if (NAMES[i][0] !== obj.he)
          c.append(chip(NAMES[i][0], false, () => rename(NAMES[i][0], NAMES[i][1], NAMES[i][2], 'אתם בחרתם')));
    if (obj.all && obj.all.length > 1) {
      const i = obj.all.indexOf(obj.pick);
      if (i > 0) c.append(chip('סימון קטן יותר', false, () => resize(i - 1)));
      if (i < obj.all.length - 1) c.append(chip('סימון גדול יותר', false, () => resize(i + 1)));
    }
    c.hidden = !c.childElementCount;
    const k = $('kinds');
    k.hidden = !!obj.alive;
    k.replaceChildren(
      ...Object.entries(KIND).map(([id, v]) =>
        chip(v.he, id === obj.kind, () => {
          obj.kind = id;
          if (!obj.byHand) obj.frame = autoFrame();
          okd = false;
          $('ok').checked = false;
          remake();
        })
      )
    );
    $('khint').textContent = obj.alive
      ? 'לא בונים תרגיל על אדם או על חיה. מתאמנים לידם, בלי לגעת.'
      : `${obj.kind === 'S' && Plan.noStep(obj.he) ? 'אפשר לשבת או להישען עליו, לא לעמוד עליו' : KIND[obj.kind].hint}.`;
    $('hl').hidden = !'SL'.includes(obj.kind);
    $('h').value = obj.h;
    $('hv').textContent = `${obj.h} ס״מ${obj.stairs ? ' למדרגה' : ''}`;
    press($('lv0'), !adv);
    press($('lv1'), adv);
    $('ptitle').textContent = `אימון של ${plan.minutes} דקות`;
    $('psum').textContent =
      `${plan.list.length} תרגילים, ${plan.rounds} סבבים. ${plan.work} שניות עבודה ו-${plan.rest} שניות מנוחה.`;
    $('list').replaceChildren(
      ...plan.list.map((e, i) => {
        const li = document.createElement('li'),
          b = document.createElement('button');
        b.type = 'button';
        press(b, i === cur);
        const n = document.createElement('span'),
          t = document.createElement('b'),
          w = document.createElement('span');
        n.className = 'n';
        n.textContent = i + 1;
        t.textContent = e.he;
        w.className = 't';
        w.textContent = e.free ? 'בלי חפץ' : { N: 'לידו', L: 'עם החפץ' }[obj.kind] || 'על החפץ';
        b.append(n, t, w);
        if (i === cur) {
          const p = document.createElement('p');
          p.textContent = e.cue;
          b.append(p);
        }
        b.onclick = () => {
          cur = i;
          placed = null;
          picking = false;
          setFix(false);
          render();
          $('stage').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        };
        li.append(b);
        return li;
      })
    );
    // Nothing that carries, holds or loads the trainee starts before the object was checked by hand.
    const need = obj.kind !== 'N';
    $('safe').hidden = !need;
    $('oktext').textContent = Plan.ASK[obj.kind] || '';
    press($('without'), without);
    $('without').textContent = without ? 'לחזור לאימון עם החפץ' : 'אימון בלי החפץ';
    $('ok').closest('label').hidden = without;
    const open = allowed();
    $('go').disabled = $('live').disabled = !open;
    $('gohint').textContent = open ? '' : 'קודם מסמנים שבדקתם את החפץ, או בוחרים אימון בלעדיו.';
  }
  const allowed = () => !!(obj && plan) && Plan.canStart({ kind: obj.kind, list: plan.list, checked: okd });
  async function resize(i) {
    const a = obj.all,
      q = a[i];
    if (AI.busy) return;
    AI.busy = true;
    say('מסמן מחדש…');
    try {
      await AI.use(q.m, a, q);
    } finally {
      AI.busy = false;
    }
  }
  function setFix(v) {
    fixing = v && !!obj;
    if (fixing) picking = false;
    $('pick').hidden = fixing;
    press($('fix'), fixing);
    $('fix').textContent = fixing ? 'סיימתי' : 'לתקן מיקום';
    $('side').hidden = $('minus').hidden = $('plus').hidden = fixing;
    say(fixing ? 'גוררים את הקו הזהב למשטח ואת האדום לרצפה' : '');
  }

  $('side').onclick = () => {
    const p = spot();
    obj.side = p.mv.side === 'back' ? p.dir : -p.dir;
    if (!p.mv.side && !p.mv.obj) obj.side = -(obj.side0 || (obj.frame.l >= photo.w - obj.frame.r ? 1 : -1));
    obj.side0 = obj.side;
    obj.dx = 0;
    placed = null;
  };
  $('pick').onclick = () => {
    picking = !picking;
    tap0 = null;
    press($('pick'), picking);
    say(picking ? 'נוגעים בחפץ אחר בתמונה' : '');
  };
  $('minus').onclick = () => {
    obj.mul /= 1.1;
    placed = null;
  };
  $('plus').onclick = () => {
    obj.mul *= 1.1;
    placed = null;
  };
  $('fix').onclick = () => setFix(!fixing);
  $('auto').onclick = () => AI.start();
  $('manual').onclick = markByHand;
  $('other').onsubmit = (e) => {
    e.preventDefault();
    const v = $('oname2').value.trim();
    if (!v || !obj) return;
    const f =
      NAMES.find((n) => n[0] === v) ||
      NAMES.filter((n) => v.startsWith(`${n[0]} `)).sort((p, q) => q[0].length - p[0].length)[0];
    if (f) rename(v, f[1], f[2], 'אתם כתבתם');
    else {
      rename(v, null, null, 'אתם כתבתם');
      $('khint').textContent = 'אין לי את זה ברשימה. בחרו מה אפשר לעשות איתו ומה הגובה, והאימון יתאים.';
    }
    $('oname2').value = '';
    $('oname2').blur();
  };
  $('h').oninput = (e) => {
    obj.h = +e.target.value;
    $('hv').textContent = `${obj.h} ס״מ${obj.stairs ? ' למדרגה' : ''}`;
    placed = null;
  };
  $('h').onchange = () => remake();
  $('lv0').onclick = () => {
    adv = false;
    cur = 0;
    remake();
  };
  $('lv1').onclick = () => {
    adv = true;
    cur = 0;
    remake();
  };
  $('ok').onchange = (e) => {
    okd = e.target.checked;
    render();
  };
  $('without').onclick = () => {
    without = !without;
    cur = 0;
    remake();
  };
  $('file').onchange = (e) => {
    openFile(e.target.files[0]);
    e.target.value = '';
  };

  /* ---------- workout ---------- */
  function startRun() {
    if (run || !allowed()) return;
    picking = false;
    setFix(false);
    saved = null;
    $('saved').hidden = true;
    run = {
      i: 0,
      r: 1,
      on: false,
      left: 5,
      paused: false,
      last: performance.now(),
      done: [],
      seconds: 0,
      t: setInterval(tick, 200)
    };
    cur = 0;
    placed = null;
    $('run').hidden = false;
    $('tools').hidden = true;
    say('');
    $('stage').scrollIntoView({ block: 'start', behavior: 'smooth' });
    show();
  }
  // Finished sets go to the same journal on this phone that the other workouts use.
  function stopRun(whole) {
    if (!run) return;
    const { done, seconds } = run;
    clearInterval(run.t);
    run = null;
    $('run').hidden = true;
    if (obj) $('tools').hidden = false;
    if (whole) say('סיימתם את כל האימון. כל הכבוד');
    if (!done.length || !obj) return;
    const at = new Date().toISOString(),
      name = without ? `${obj.he} (בלי החפץ)` : obj.he;
    const result = Plan.result(plan, name, done, seconds, at),
      workout = Plan.toWorkout(plan, { name, kind: obj.kind });
    TH.recordFinishedWorkout({ ...result, plan: TH.compactPlan(workout) });
    const clients = TH.store.get(TH.KEYS.clients, []);
    saved = Array.isArray(clients) && clients.some((c) => (c?.logs || []).some((l) => l.at === at));
    $('saved').hidden = false;
    $('savedt').textContent =
      (result.sets === 1 ? 'סט אחד' : `${result.sets} סטים`) +
      (saved ? ` ${result.sets === 1 ? 'נרשם' : 'נרשמו'} ביומן שבטלפון.` : '. היומן לא נשמר, כי האחסון בדפדפן חסום.');
  }
  // done: the set was worked to its end. Skipping moves on without counting it.
  function step(done) {
    if (run.on) {
      if (done === true) run.done.push(plan.list[run.i].id);
      run.i++;
      if (run.i >= plan.list.length) {
        run.i = 0;
        run.r++;
        if (run.r > plan.rounds) return stopRun(true);
      }
      run.on = false;
      run.left = plan.rest;
      cur = run.i;
      placed = null;
    } else {
      run.on = true;
      run.left = plan.work;
    }
    show();
  }
  function openLive() {
    if (!allowed()) return;
    TH.store.set(
      TH.KEYS.active,
      Plan.toWorkout(plan, { name: without ? `${obj.he} (בלי החפץ)` : obj.he, kind: without ? 'N' : obj.kind })
    );
    location.href = './frontend/workout-mode.html';
  }
  function tick() {
    const n = performance.now(),
      d = (n - run.last) / 1000;
    run.last = n;
    if (run.paused) return;
    run.left -= d;
    run.seconds += d;
    if (run.left <= 0) step(true);
    else show();
  }
  function show() {
    const e = plan.list[run.i],
      tot = run.on ? plan.work : run.r === 1 && run.i === 0 ? 5 : plan.rest;
    $('phase').textContent = run.on ? `עבודה, סבב ${run.r} מתוך ${plan.rounds}` : 'מתכוננים';
    $('rname').textContent = e.he;
    const nx = plan.list[run.i + 1];
    $('rnext').textContent = run.on && nx ? `אחר כך: ${nx.he}` : '';
    $('sec').textContent = Math.ceil(run.left);
    $('bar').firstElementChild.style.width = `${clamp(100 - (run.left / tot) * 100, 0, 100)}%`;
    $('pause').textContent = run.paused ? 'להמשיך' : 'השהיה';
  }
  $('go').onclick = startRun;
  $('stop').onclick = () => {
    stopRun();
    render();
  };
  $('skip').onclick = () => step(false);
  $('live').onclick = openLive;
  $('pause').onclick = () => {
    run.paused = !run.paused;
    show();
  };

  /* ---------- boot ---------- */
  (async () => {
    ({ objects: NAMES, samples: SAMPLES } = await fetch('data/photo-objects.json').then((r) => r.json()));
    $('all').replaceChildren(
      ...[...new Set(NAMES.map((n) => n[0]))].map((n) => {
        const o = document.createElement('option');
        o.value = n;
        return o;
      })
    );
    SAMPLES.forEach((s, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ph';
      b.setAttribute('aria-label', s.alt);
      b.style.backgroundImage = `url(assets/photo-samples/${s.id}.jpg)`;
      b.onclick = () => openSample(i);
      $('strip').append(b);
    });
    await openSample(0);
  })().catch(() => say('הדף לא נטען עד הסוף. נסו לרענן'));
  window.THPhotoWorkout = {
    AI,
    openSample,
    get state() {
      return { obj, plan, cur, photo };
    },
    tapAt,
    frame(t) {
      hold = true;
      clock = t;
      prev = performance.now();
      view = null;
      paint(prev);
      return cv.toDataURL('image/jpeg', 0.85);
    }
  };
})();
