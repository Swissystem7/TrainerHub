// Photo workout (photo-workout.html): moves that depend on a real object: every pose is computed from the object's
// height (and size), so the hands or feet land on the object itself.
// Built on top of TrainerHub's figure.js, which stays unchanged.
((root) => {
  const D = Math.PI / 180,
    L = { th: 74, sh: 72, to: 92, ua: 54, fa: 50 };
  const CM = 1 / 0.58; // figure units per real centimetre (figure = 1.75 m)
  const P = (h, t, o = {}) => {
    const p = { h, t, c: 0, n: 0, a: [10, -98], b: [6, -99], ar: 1, br: 1, f: [4, 9], g: [-6, 11], fa: 0, ga: 0, ...o };
    const s = [h[0] + Math.sin(t * D) * L.to, h[1] + Math.cos(t * D) * L.to];
    const w = (v, r) => (r ? [s[0] + v[0], s[1] + v[1]] : v);
    return { ...p, a: w(p.a, p.ar), b: w(p.b, p.br), ar: 0, br: 0 };
  };
  const stand = (o) => P([0, 152], 3, o);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // straight body from ankle to shoulder: feet at floorY fy, hands on hy
  const press = (hy, fy, down, o = {}) => {
    const ay = fy + 22,
      len = 237.4,
      top = clamp(hy + 100 - ay, -len + 4, len - 6);
    const ax = 62 - Math.sqrt(len * len - top * top),
      sy = ay + top - (down ? 100 - (o.low ?? 36) : 0);
    const s = [ax + Math.sqrt(len * len - (sy - ay) ** 2), sy],
      k = L.to / Math.hypot(s[0] - ax, s[1] - ay);
    const h = [s[0] + (ax - s[0]) * k, s[1] + (ay - s[1]) * k];
    return P(h, Math.atan2(s[0] - h[0], s[1] - h[1]) / D, {
      n: -18,
      a: [62, hy + 6],
      b: [56, hy + 8],
      ar: 0,
      br: 0,
      f: [ax, ay],
      g: [ax + 5, ay + 3],
      fa: -78 + clamp(hy - fy, 0, 120) * 0.3,
      ga: -78 + clamp(hy - fy, 0, 120) * 0.3,
      ...o
    });
  };
  const lean = (deg, hand) => {
    const A = [-88, 13],
      u = [Math.sin(deg * D), Math.cos(deg * D)],
      h = [A[0] + 145 * u[0], A[1] + 145 * u[1]];
    return P(h, deg, {
      a: hand,
      b: [hand[0], hand[1] + 8],
      ar: 0,
      br: 0,
      f: [A[0], 12],
      g: [A[0] - 8, 14],
      fa: -12,
      ga: -14,
      n: -6
    });
  };
  // bend at the hip until the hands reach height y
  const reach = (y, x) => {
    let best;
    for (let s = 0; s <= 1; s += 0.02) {
      const h = [-34 * s, 152 - 44 * s],
        t = 3 + 62 * s,
        sh = [h[0] + Math.sin(t * D) * L.to, h[1] + Math.cos(t * D) * L.to];
      const d = Math.abs(sh[1] - y - 96);
      if (!best || d < best[0]) best = [d, h, t];
    }
    return P(best[1], best[2], { n: -20, a: [x, y], b: [x - 5, y + 2], ar: 0, br: 0 });
  };

  /* side: which side of the figure the object is on ('front' | 'back').
     edge: x of the object's near edge, in figure units.
     hold: the photographed object itself moves with the hands. */
  const BUILD = {
    stepup: (H) => ({
      side: 'front',
      edge: 38,
      loop: 2.8,
      m: ['legs', 'glutes'],
      k: [
        P([0, 146], 10, { a: [-30, -90], b: [34, -84], f: [58, H + 9], g: [-8, 11] }),
        P([52, H + 148], 4, { a: [30, -86], b: [-26, -90], f: [58, H + 9], g: [66, H + 64], ga: -16 })
      ]
    }),
    incline: (H) => ({ side: 'front', edge: 50, m: ['chest', 'triceps'], k: [press(H, 0, 0), press(H, 0, 1)] }),
    decline: (H) => {
      const a = press(0, H, 0),
        b = press(0, H, 1, { low: 46 });
      return { side: 'back', edge: a.f[0] + 16, m: ['chest', 'shoulders', 'core'], k: [a, b] };
    },
    split: (H) => ({
      side: 'back',
      edge: -58,
      m: ['legs', 'glutes'],
      k: [
        P([0, 144], 4, { a: [10, -96], f: [44, 9], g: [-76, H + 11], ga: -62 }),
        P([-8, 94], 12, { a: [10, -96], f: [44, 9], g: [-76, H + 11], ga: -62 })
      ]
    }),
    sit: (H) => ({
      side: 'back',
      edge: -22,
      m: ['legs', 'glutes'],
      k: [
        stand({ a: [60, 10], b: [56, 12] }),
        P([-48, H + 18], 30, { n: -16, a: [88, 6], b: [84, 8], f: [6, 9], g: [-2, 11] })
      ]
    }),
    dip: (H) => {
      const h0 = H + 17,
        fx = clamp(18 + Math.sqrt(Math.max(400, 141 ** 2 - (h0 - 9) ** 2)), 60, 150);
      return {
        side: 'back',
        edge: 2,
        m: ['triceps', 'chest'],
        k: [
          P([18, h0], 0, { a: [-10, H + 6], b: [-6, H + 8], ar: 0, br: 0, f: [fx, 9], g: [fx - 6, 11] }),
          P([22, Math.max(24, h0 - 40)], -4, {
            a: [-10, H + 6],
            b: [-6, H + 8],
            ar: 0,
            br: 0,
            f: [fx, 9],
            g: [fx - 6, 11]
          })
        ]
      };
    },
    bridge: (H) => ({
      side: 'front',
      edge: 66,
      m: ['glutes', 'legs'],
      k: [
        P([10, 18], -90, { a: [92, -9], b: [90, -7], f: [84, H + 10], g: [78, H + 12], ed: -1 }),
        P([4, 64], -116, { n: 26, a: [92, -17], b: [90, -15], f: [84, H + 10], g: [78, H + 12], ed: -1 })
      ]
    }),
    calf: (H) => ({
      side: 'front',
      edge: 26,
      m: ['legs'],
      k: [
        P([8, H + 140], 2, { a: [30, -80], b: [26, -82], f: [16, H + 2], g: [8, H + 4], fa: 22, ga: 22 }),
        P([10, H + 164], 2, { a: [30, -80], b: [26, -82], f: [16, H + 24], g: [8, H + 26], fa: -38, ga: -38 })
      ]
    }),
    wallsit: () => ({
      side: 'back',
      edge: -58,
      hold: 1,
      m: ['legs'],
      k: [
        P([-40, 84], 0, { a: [60, -58], b: [56, -56], f: [36, 9], g: [30, 11] }),
        P([-40, 82], 0, { a: [60, -60], b: [56, -58], f: [36, 9], g: [30, 11] })
      ]
    }),
    wallpush: () => ({
      side: 'front',
      edge: 78,
      m: ['chest', 'triceps'],
      k: [lean(11, [78, 216]), lean(25, [78, 214])]
    }),
    deadlift: (H) => {
      const y = clamp(H, 26, 128),
        x = 40;
      return {
        obj: 'under',
        gx: x,
        m: ['back', 'glutes', 'legs'],
        k: [reach(y, x), P([2, 152], 0, { a: [26, 244 - 100], b: [20, 146], ar: 0, br: 0 })]
      };
    },
    row: (H) => {
      const t = 56,
        h = [-30, 140],
        s = [h[0] + Math.sin(t * D) * 92, h[1] + Math.cos(t * D) * 92],
        lo = Math.max(s[1] - 98, H + 4);
      return {
        obj: 'under',
        gx: s[0] + 2,
        m: ['back', 'biceps'],
        k: [
          P(h, t, { n: -26, a: [s[0] + 2, lo], b: [s[0] - 2, lo + 2], ar: 0, br: 0 }),
          P(h, t - 3, {
            n: -26,
            a: [s[0] - 12, Math.max(lo + 18, s[1] - 36)],
            b: [s[0] - 16, Math.max(lo + 18, s[1] - 34)],
            ar: 0,
            br: 0
          })
        ]
      };
    },
    goblet: () => ({
      obj: 'under',
      center: 1,
      m: ['legs', 'core'],
      k: [stand({ a: [36, -34], b: [34, -30] }), P([-40, 78], 34, { n: -18, a: [44, -28], b: [42, -24] })]
    }),
    ohp: () => ({
      obj: 'over',
      center: 1,
      m: ['shoulders', 'triceps'],
      k: [
        stand({ a: [34, -4], b: [30, -2], g: [-26, 11], f: [18, 9] }),
        stand({ a: [14, 100], b: [10, 100], g: [-26, 11], f: [18, 9] })
      ]
    })
  };
  const F = root.THFigure || require('./figure.js');
  const own = {};
  // object moves are rebuilt when the height changes; the library's own moves are used as they are
  function get(name, Hcm, library) {
    if (library || !BUILD[name]) {
      const b = F.bounds(name);
      return { name, muscles: null, x0: b.x0, x1: b.x1 };
    }
    const H = Math.round(Hcm * CM),
      key = `photo_${name}`;
    if (own[key]?.H !== H) {
      const d = BUILD[name](H);
      own[key] = { ...d, H };
      F.moves[key] = { k: d.k, loop: d.loop, hold: d.hold, bb: { x0: -1, x1: 1, y1: 0 } };
    }
    return { name: key, muscles: own[key].m, ...own[key] };
  }
  /* Where the figure may stand. strip is the figure's lower-body band
     ({x0, x1, y0, y1}, photo pixels) at the candidate spot; blocks are the
     photo-size masks ({mask, w}) of the OTHER objects detected in the photo —
     never the training object itself. Returns the smallest sideways shift
     (signed px) that leaves the strip clear of every block, nearest first.
     Shifts are kept inside [minDx, maxDx] — the range the figure's centre can
     actually take — so a clear spot the figure cannot reach is never chosen.
     A few stray mask pixels are segmentation fringe, not a collision. When no
     shift clears the strip, the least-covered shift wins if it cuts the cover
     by at least a quarter; below that, 0 — a mask that is everywhere is the
     floor, and the figure does not move for the floor. */
  function clearShift(strip, blocks, maxShift, minDx = -Infinity, maxDx = Infinity) {
    if (!blocks?.length) return 0;
    const cover = (dx) => {
      let n = 0;
      for (const b of blocks) {
        const x0 = Math.max(0, Math.round(strip.x0 + dx)),
          x1 = Math.min(b.w - 1, Math.round(strip.x1 + dx)),
          y0 = Math.max(0, Math.round(strip.y0)),
          y1 = Math.min((b.mask.length / b.w - 1) | 0, Math.round(strip.y1));
        for (let y = y0; y <= y1; y += 3) for (let x = x0; x <= x1; x += 3) if (b.mask[y * b.w + x]) n++;
      }
      return n;
    };
    const base = cover(0);
    if (base <= 2) return 0;
    let best = 0,
      bestN = base;
    for (let d = 8; d <= maxShift; d += 8) {
      for (const dx of [d, -d]) {
        if (dx < minDx || dx > maxDx) continue; // the figure must stay in the photo
        const n = cover(dx);
        if (n <= 2) return dx;
        if (n < bestN) {
          bestN = n;
          best = dx;
        }
      }
    }
    return bestN <= base * 0.75 ? best : 0;
  }
  const api = { get, CM, has: (n) => !!BUILD[n], names: Object.keys(BUILD), clearShift };
  root.THPhotoMoves = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
