// The drawn trainee: a 2D skeleton moved by inverse kinematics, with the
// working muscles lit. It draws the movement pattern of an exercise, not the
// exact clip. Browser: window.THFigure. Node: module.exports.
((root) => {
  const D = Math.PI / 180;
  const L = { th: 74, sh: 72, to: 92, ua: 54, fa: 50 };
  const lerp = (a, b, k) => a + (b - a) * k;
  const ease = (k) => k * k * (3 - 2 * k);

  /* ---- תנוחות ----  y כלפי מעלה, הרצפה 0, הפנים ימינה.
     h: ירך, t: זווית גו מהאנך, c: קימור גב, n: זווית ראש, a/b: יד קרובה/רחוקה (r = יחסית לכתף), f/g: קרסול קרוב/רחוק, fa/ga: זווית כף רגל */
  const P = (h, t, o = {}) => ({
    h,
    t,
    c: 0,
    n: 0,
    a: [10, -98],
    b: [6, -99],
    ar: 1,
    br: 1,
    f: [4, 9],
    g: [-6, 11],
    fa: 0,
    ga: 0,
    ...o
  });
  const push = (hy, fy, down, o = {}) => {
    const ay = fy + 22,
      len = 237.4,
      ax = 62 - Math.sqrt(len * len - (hy + 100 - ay) ** 2),
      sy = hy + (down ? (o.low ?? 34) : 100);
    const s = [ax + Math.sqrt(len * len - (sy - ay) ** 2), sy];
    const k = L.to / Math.hypot(s[0] - ax, s[1] - ay);
    const h = [s[0] + (ax - s[0]) * k, s[1] + (ay - s[1]) * k + (o.pike || 0)];
    return P(h, Math.atan2(s[0] - h[0], s[1] - h[1]) / D, {
      n: -18,
      a: [62, hy + 6],
      b: [56, hy + 8],
      ar: 0,
      br: 0,
      f: [ax, ay],
      g: [ax + 5, ay + 3],
      fa: -78,
      ga: -78,
      flat: 1,
      ...o
    });
  };
  const stand = (o) => P([0, 152], 3, o);
  const hang = (sy, o = {}) =>
    P([-6, sy - 92], 3, {
      a: [0, 344],
      b: [7, 346],
      ar: 0,
      br: 0,
      f: [-46, sy - 222],
      g: [-40, sy - 218],
      fa: -40,
      ga: -40,
      n: sy > 260 ? -14 : 0,
      ...o
    });

  const M = {
    rest: {
      hold: 1,
      k: [
        stand({ a: [-6, -74], b: [2, -76], f: [12, 9], g: [-14, 11] }),
        P([0, 152], 5, { a: [-6, -73], b: [2, -75], f: [12, 9], g: [-14, 11] })
      ]
    },
    warm: {
      he: 'חימום',
      loop: 2.6,
      k: [
        stand({ a: [16, 100], b: [-14, -98], f: [6, 9], g: [22, 62], ga: -20 }),
        stand({ a: [96, 6], b: [-90, 4], f: [4, 26], g: [-4, 26] }),
        stand({ a: [-14, -98], b: [16, 100], f: [26, 62], g: [-6, 11], fa: -20 }),
        stand({ a: [-90, 4], b: [96, 6], f: [4, 26], g: [-4, 26] })
      ]
    },
    pushup: { k: [push(0, 0, 0), push(0, 0, 1)], path: 's' },
    pushIncl: { k: [push(52, 0, 0), push(52, 0, 1)], prop: 'box', path: 's' },
    pushDecl: { k: [push(0, 52, 0), push(0, 52, 1, { low: 46 })], prop: 'boxB', path: 's' },
    pushBall: { k: [push(26, 0, 0), push(26, 0, 1)], prop: 'ballHand', path: 's' },
    pike: {
      k: [
        P([-22, 150], 128, {
          a: [72, 6],
          b: [66, 8],
          ar: 0,
          br: 0,
          f: [-98, 24],
          g: [-92, 27],
          fa: -60,
          ga: -60,
          n: -10
        }),
        P([-14, 138], 136, {
          a: [72, 6],
          b: [66, 8],
          ar: 0,
          br: 0,
          f: [-98, 24],
          g: [-92, 27],
          fa: -60,
          ga: -60,
          n: -30
        })
      ],
      path: 's'
    },
    plank: {
      hold: 1,
      k: [
        P([-26, 50], 84, {
          n: -14,
          a: [112, 7],
          b: [106, 9],
          ar: 0,
          br: 0,
          f: [-168, 24],
          g: [-162, 27],
          fa: -78,
          ga: -78
        }),
        P([-26, 53], 86, {
          n: -10,
          a: [112, 7],
          b: [106, 9],
          ar: 0,
          br: 0,
          f: [-168, 24],
          g: [-162, 27],
          fa: -78,
          ga: -78
        })
      ]
    },
    plankTap: {
      loop: 1.7,
      k: [push(0, 0, 0), push(0, 0, 0, { a: [92, 60], ar: 0 }), push(0, 0, 0), push(0, 0, 0, { b: [92, 60], br: 0 })],
      path: 'a'
    },
    climb: {
      loop: 1.1,
      k: [
        push(0, 0, 0, { f: [-22, 24], fa: -70 }),
        push(0, 0, 0, { f: [-84, 54], g: [-84, 54], pike: 16 }),
        push(0, 0, 0, { g: [-22, 24], ga: -70 }),
        push(0, 0, 0, { f: [-84, 54], g: [-84, 54], pike: 16 })
      ],
      path: 'f'
    },
    bear: {
      loop: 1.5,
      k: [
        P([-34, 92], 82, {
          n: -24,
          a: [86, 6],
          b: [40, 8],
          ar: 0,
          br: 0,
          f: [-76, 22],
          g: [-30, 24],
          fa: -60,
          ga: -60
        }),
        P([-34, 96], 82, {
          n: -24,
          a: [64, 26],
          b: [62, 8],
          ar: 0,
          br: 0,
          f: [-54, 40],
          g: [-54, 24],
          fa: -60,
          ga: -60
        }),
        P([-34, 92], 82, {
          n: -24,
          a: [40, 6],
          b: [86, 8],
          ar: 0,
          br: 0,
          f: [-30, 22],
          g: [-76, 24],
          fa: -60,
          ga: -60
        }),
        P([-34, 96], 82, {
          n: -24,
          a: [62, 6],
          b: [64, 28],
          ar: 0,
          br: 0,
          f: [-54, 22],
          g: [-54, 42],
          fa: -60,
          ga: -60
        })
      ]
    },
    squat: {
      k: [stand({ a: [60, 22], b: [56, 24] }), P([-40, 74], 40, { n: -22, a: [92, 20], b: [88, 22] })],
      path: 'h'
    },
    squatBall: {
      k: [stand({ a: [44, -30], b: [42, -26] }), P([-40, 74], 38, { n: -20, a: [56, -26], b: [54, -22] })],
      prop: 'ball',
      path: 'h'
    },
    jump: {
      loop: 1.9,
      air: 1,
      k: [
        P([-34, 82], 40, { n: -18, a: [-40, -70], b: [-46, -68] }),
        P([4, 214], 2, { a: [30, 92], b: [24, 94], f: [0, 68], g: [-6, 70], fa: -50, ga: -50 }),
        P([-10, 140], 14, { a: [30, -80], b: [26, -80] })
      ],
      path: 'h'
    },
    lunge: {
      k: [
        P([-4, 143], 2, { a: [10, -96], f: [54, 9], g: [-62, 22], ga: -50 }),
        P([-6, 92], 4, { a: [10, -96], f: [54, 9], g: [-66, 24], ga: -60 })
      ],
      path: 'h'
    },
    single: {
      k: [
        stand({ a: [54, 10], b: [50, 12], g: [42, 40] }),
        P([-36, 82], 38, { n: -20, a: [92, 14], b: [88, 16], g: [88, 46], ga: 10 })
      ],
      path: 'h'
    },
    hinge: {
      k: [
        stand({ g: [-8, 14], a: [8, -98] }),
        P([-10, 146], 86, { n: -20, a: [2, -98], b: [-2, -96], g: [-146, 136], ga: -80 })
      ],
      prop: 'cone',
      path: 's'
    },
    stepup: {
      loop: 2.8,
      k: [
        P([2, 146], 10, { a: [-30, -90], b: [34, -84], f: [54, 57], g: [-6, 11] }),
        P([50, 196], 4, { a: [30, -86], b: [-26, -90], f: [54, 57], g: [64, 112], ga: -16 })
      ],
      prop: 'stairs',
      path: 'h'
    },
    wallsit: {
      hold: 1,
      k: [
        P([-40, 84], 0, { a: [60, -58], b: [56, -56], f: [36, 9], g: [30, 11] }),
        P([-40, 82], 0, { a: [60, -60], b: [56, -58], f: [36, 9], g: [30, 11] })
      ],
      prop: 'wallB'
    },
    crunch: {
      k: [
        P([10, 17], -90, { a: [-30, 6], b: [-28, 4], f: [82, 9], g: [76, 11], n: 0 }),
        P([10, 17], -58, { c: 14, n: 24, a: [-22, 24], b: [-20, 22], f: [82, 9], g: [76, 11] })
      ],
      path: 'd'
    },
    legreach: {
      loop: 2.2,
      k: [
        P([0, 17], -62, { c: 14, n: 20, a: [96, 34], b: [-26, 20], f: [62, 78], g: [138, 30], ga: 48 }),
        P([0, 17], -62, { c: 14, n: 20, a: [80, 40], b: [80, 40], f: [100, 58], g: [100, 58] }),
        P([0, 17], -62, { c: 14, n: 20, a: [-26, 20], b: [96, 34], f: [138, 30], g: [62, 78], fa: 48 }),
        P([0, 17], -62, { c: 14, n: 20, a: [80, 40], b: [80, 40], f: [100, 58], g: [100, 58] })
      ],
      path: 'f'
    },
    vup: {
      k: [
        P([0, 16], -90, { a: [-100, 8], b: [-98, 10], f: [144, 14], g: [140, 17], fa: 62, ga: 62 }),
        P([0, 20], -42, { c: 8, n: 10, a: [92, 34], b: [90, 36], f: [104, 112], g: [100, 114], fa: 78, ga: 78 })
      ],
      path: 'f'
    },
    twist: {
      loop: 1.8,
      k: [
        P([0, 18], -34, { a: [46, -56], b: [44, -54], f: [92, 40], g: [86, 42] }),
        P([0, 18], -30, { a: [84, -30], b: [82, -28], f: [92, 42], g: [86, 44] })
      ],
      prop: 'ball',
      path: 'a'
    },
    deadbug: {
      loop: 2.6,
      k: [
        P([0, 17], -90, { a: [4, 100], b: [-86, 46], f: [128, 44], g: [62, 84], fa: 52, ga: 8 }),
        P([0, 17], -90, { a: [-86, 46], b: [4, 100], f: [62, 84], g: [128, 44], ga: 52, fa: 8 })
      ],
      path: 'f'
    },
    superman: {
      k: [
        P([0, 17], 90, { n: -8, a: [98, 2], b: [100, 4], f: [-144, 16], g: [-140, 18], fa: -88, ga: -88 }),
        P([0, 18], 72, { c: -14, n: -18, a: [92, 34], b: [90, 36], f: [-136, 52], g: [-132, 55], fa: -96, ga: -96 })
      ],
      path: 'a'
    },
    bridge: {
      k: [
        P([0, 18], -90, { a: [92, -9], b: [90, -7], f: [70, 9], g: [64, 11], ed: -1 }),
        P([10, 66], -112, { n: 22, a: [92, -22], b: [90, -20], f: [74, 9], g: [68, 11], ed: -1 })
      ],
      path: 'h'
    },
    pullup: {
      k: [hang(243), hang(316, { h: [-32, 224], t: -2, n: -12, f: [-78, 98], g: [-72, 102] })],
      prop: 'bar',
      path: 's'
    },
    hangHold: { hold: 1, k: [hang(243), hang(250)], prop: 'bar' },
    legraise: {
      k: [hang(243), hang(243, { h: [-12, 154], t: -8, f: [118, 190], g: [114, 193], fa: 24, ga: 24 })],
      prop: 'bar',
      path: 'f'
    },
    row: {
      off: [62, 34],
      k: [
        P([79, 38], -80, {
          a: [26, 150],
          b: [32, 152],
          ar: 0,
          br: 0,
          f: [222, 12],
          g: [218, 15],
          fa: 76,
          ga: 76,
          n: 6
        }),
        P([90, 71], -66, {
          a: [26, 150],
          b: [32, 152],
          ar: 0,
          br: 0,
          f: [222, 12],
          g: [218, 15],
          fa: 66,
          ga: 66,
          n: 10
        })
      ],
      prop: 'barLow',
      path: 's'
    },
    dip: {
      x: [-132, 112],
      k: [
        P([-6, 160], 5, { a: [10, 155], b: [17, 163], ar: 0, br: 0, f: [-48, 41], g: [-60, 48], fa: -55, ga: -62 }),
        P([-26, 112], 26, {
          a: [10, 155],
          b: [17, 163],
          ar: 0,
          br: 0,
          n: -8,
          f: [-68, 26],
          g: [-80, 34],
          fa: -72,
          ga: -78
        })
      ],
      prop: 'dipbar',
      path: 's'
    },
    dipBench: {
      k: [
        P([18, 66], 0, { a: [-10, 54], b: [-6, 56], ar: 0, br: 0, f: [128, 9], g: [122, 11] }),
        P([20, 28], -4, { a: [-10, 54], b: [-6, 56], ar: 0, br: 0, f: [128, 9], g: [122, 11] })
      ],
      prop: 'bench',
      path: 's'
    },
    bandrow: {
      k: [
        P([-6, 146], -4, { a: [88, -34], b: [84, -32], f: [34, 9], g: [-34, 11] }),
        P([-10, 146], -8, { a: [18, -42], b: [14, -40], f: [34, 9], g: [-34, 11] })
      ],
      prop: 'bandF',
      path: 'a'
    },
    curl: {
      k: [stand({ a: [18, -100], b: [14, -99] }), stand({ a: [38, -16], b: [34, -14] })],
      prop: 'bandFoot',
      path: 'a'
    },
    press: {
      k: [
        stand({ a: [28, 6], b: [24, 8], g: [-26, 11], f: [18, 9] }),
        stand({ a: [12, 102], b: [8, 102], g: [-26, 11], f: [18, 9] })
      ],
      prop: 'bandFoot',
      path: 'a'
    },
    chestpress: {
      k: [
        P([-4, 146], 6, { a: [26, -22], b: [22, -20], f: [36, 9], g: [-36, 11] }),
        P([4, 146], 9, { a: [98, -14], b: [94, -12], f: [36, 9], g: [-36, 11] })
      ],
      prop: 'bandB',
      path: 'a'
    },
    bandleg: {
      k: [stand({ a: [40, -40], b: [36, -38] }), P([-34, 92], 34, { n: -18, a: [58, -10], b: [54, -8] })],
      prop: 'bandKnee',
      path: 'h'
    },
    throwW: {
      loop: 1.7,
      k: [
        P([-10, 140], 8, { a: [30, -22], b: [28, -20], f: [30, 9], g: [-34, 11] }),
        P([2, 146], 14, { a: [96, 6], b: [92, 8], f: [30, 9], g: [-34, 11] }),
        P([-4, 143], 10, { a: [84, 0], b: [80, 2], f: [30, 9], g: [-34, 11] })
      ],
      prop: 'wallBall',
      path: 'a'
    },
    overhead: {
      loop: 2,
      k: [
        P([-6, 146], -8, { a: [-14, 86], b: [-16, 84], f: [28, 9], g: [-32, 11] }),
        P([6, 140], 28, { a: [74, 26], b: [72, 28], f: [28, 9], g: [-32, 14], ga: -20 })
      ],
      prop: 'ball',
      path: 'a'
    },
    run: {
      loop: 0.86,
      k: [
        P([0, 152], 10, { a: [44, -44], b: [-44, -56], f: [-46, 62], g: [16, 11], fa: -70 }),
        P([0, 160], 10, { a: [0, -80], b: [0, -80], f: [20, 70], g: [-22, 22], fa: -20, ga: -40 }),
        P([0, 152], 10, { a: [-44, -56], b: [44, -44], f: [16, 9], g: [-46, 62], ga: -70 }),
        P([0, 160], 10, { a: [0, -80], b: [0, -80], f: [-22, 22], g: [20, 70], fa: -40, ga: -20 })
      ],
      prop: 'cones'
    },
    dribble: {
      loop: 0.8,
      k: [
        P([-24, 108], 34, { n: -26, a: [62, -34], b: [-20, -70], f: [44, 9], g: [-54, 14], ga: -20 }),
        P([-24, 104], 36, { n: -28, a: [62, -58], b: [-20, -70], f: [44, 9], g: [-54, 14], ga: -20 })
      ],
      prop: 'dribble'
    },
    react: {
      loop: 1.3,
      k: [
        P([-10, 118], 26, { n: -16, a: [50, -36], b: [-30, -60], f: [34, 9], g: [-40, 11] }),
        P([14, 112], 36, { n: -20, a: [96, -40], b: [-34, -40], f: [44, 9], g: [-46, 22], ga: -40 })
      ],
      prop: 'cones',
      path: 'a'
    }
  };

  /* שם התרגיל במאגר ← דפוס תנועה */
  const RULES = [
    [/^חימום$/, 'warm'],
    [/בהונות למוט/, 'legraise'],
    [/סנטר/, 'pullup'],
    [/מלאכי קיר/, 'press'],
    [/הליכת קיר/, 'pike'],
    [/חטיבת עץ/, 'twist'],
    [/משיכת מגבת/, 'superman'],
    [/אחד נגד השני/, 'bandrow'],
    [/^מעגל|זוגות ידיים/, 'pushup'],
    [/פייק/, 'pike'],
    [/דד.?באג/, 'deadbug'],
    [/סופרמן|גב תחתון|היפראקסטנציה|פשיטת גב|הרמת רגליים לאחור|הרמות [TV]|הרמות ידיים בשכיבה|superman/, 'superman'],
    [/מטפס/, 'climb'],
    [/זחילת דוב|הליכת חיות|bear|סוחבות גוף|הליכה על הידיים/, 'bear'],
    [/שכיבות.*(בשיפוע|מוט)|incline/, 'pushIncl'],
    [/שכיבות.*(בירידה|רגליים על)/, 'pushDecl'],
    [/שכיבות.*(כדור|יד אחת על)/, 'pushBall'],
    [/שכיבות|פוש.?אפ|push/, 'pushup'],
    [/פלאנק.*(העברת|נגיעות|טפיחות|גלגול|הערמת|הזזת|תפיסת|גבוה|מצד)/, 'plankTap'],
    [/פלאנק|plank|ערבוב סיר/, 'plank'],
    [/V-?אפ|מתחת לרגליים|רגליים מורמות/, 'vup'],
    [/טוויסט|מעל הראש מצד לצד/, 'twist'],
    [/הגיע ברגל/, 'legreach'],
    [/הרמת (רגליים|ברכיים) בתלייה|הרמות ברכיים בתלייה|מגבי שמשה|הרמת רגליים בתלייה/, 'legraise'],
    [/תלייה/, 'hangHold'],
    [/אוסטרלי|מתחת לשולחן|row$|מגבת סביב/, 'row'],
    [/מתח|מאסל|סקין/, 'pullup'],
    [/דיפס.*(ספסל|מדרגות)/, 'dipBench'],
    [/דיפס|מקבילים/, 'dip'],
    [/ישיבת קיר|ישיבה על קיר/, 'wallsit'],
    [/קפיצ|ניתור/, 'jump'],
    [/לאנ|מכרע|מפוצל|כריעה/, 'lunge'],
    [/פיסטול|שרימפ|רגל אחת - |סקוואט רגל אחת/, 'single'],
    [/דדליפט/, 'hinge'],
    [/סקוואט.*(כדור|זריקת)/, 'squatBall'],
    [/סקוואט/, 'squat'],
    [/מדרג|step/, 'stepup'],
    [/חתירה|פייס פול|משיכת שכמות/, 'bandrow'],
    [/כפיפ(ת|ה).*(מרפק|גומייה|אחיזה)|סחיטת/, 'curl'],
    [/לחיצת כתפיים|הרחקה|חיזוק כתפיים|פשיטת מרפקים|כתפיים/, 'press'],
    [/פרפר|לחיצת חזה/, 'chestpress'],
    [/הטחת|מעל הראש|זריקת חוץ|זריקות חוץ|מאחורי הראש/, 'overhead'],
    [/מסיר|זריק|לקיר/, 'throwW'],
    [/כדרור|כדורסל זמן/, 'dribble'],
    [/תגובה|קונוסים|כדורגל|שליטה|קורדינא|מסלול|יציאה|פסים|סולם|טניס|ריצה/, 'react'],
    [/גומיות (ארבע|ברכיים|ירכיים|רגליים)/, 'bandleg'],
    [/גומיות בטן/, 'crunch'],
    [/גומ/, 'bandrow'],
    [/בטן|crunch|כפיפות/, 'crunch'],
    [/גשר/, 'bridge'],
    [/ידיים/, 'pushup']
  ];
  const BY_MUSCLE = {
    legs: 'squat',
    glutes: 'bridge',
    chest: 'pushup',
    back: 'superman',
    shoulders: 'press',
    arms: 'curl',
    biceps: 'curl',
    triceps: 'dipBench',
    core: 'crunch'
  };
  function moveFor(ex) {
    const n = `${ex.he || ex.name || ''}`.replace(/שמיכה/g, 'סמיכה');
    for (const [re, m] of RULES) if (re.test(n)) return m;
    if (/מעגל/.test(n)) return 'jump';
    return BY_MUSCLE[(ex.muscles || [])[0]] || 'squat';
  }

  /* ---- גאומטריה ---- */
  const mixP = (A, B, k) => {
    const o = {};
    for (const q in A)
      o[q] = Array.isArray(A[q])
        ? [lerp(A[q][0], B[q]?.[0] ?? A[q][0], k), lerp(A[q][1], B[q]?.[1] ?? A[q][1], k)]
        : typeof A[q] === 'number' && typeof B[q] === 'number'
          ? lerp(A[q], B[q], k)
          : A[q];
    o.ar = A.ar;
    o.br = A.br;
    if (A.ed) o.ed = A.ed;
    return o;
  };
  /* ידיים יחסיות ומוחלטות בין תנוחות: ממירים למוחלט לפני הערבוב */
  const abs = (p) => {
    const s = [p.h[0] + Math.sin(p.t * D) * L.to, p.h[1] + Math.cos(p.t * D) * L.to];
    const w = (v, r) => (r ? [s[0] + v[0], s[1] + v[1]] : v);
    return { ...p, a: w(p.a, p.ar), b: w(p.b, p.br), ar: 0, br: 0 };
  };
  for (const m in M) M[m].k = M[m].k.map(abs);

  function poseAt(name, time) {
    const m = M[name],
      K = m.k;
    if (m.hold) {
      const k = 0.5 - 0.5 * Math.cos(time * 1.9);
      return [mixP(K[0], K[1], k), 0.75 + 0.25 * k];
    }
    if (m.loop) {
      const u = ((time / m.loop) % 1) * K.length,
        i = Math.floor(u);
      return [mixP(K[i], K[(i + 1) % K.length], ease(u - i)), 0.6 + 0.4 * Math.abs(Math.sin(u * Math.PI))];
    }
    /* חזרה: ירידה 1.35, עצירה 0.35, עלייה 0.9, עצירה 0.4 */
    const T = 3,
      u = time % T;
    let k;
    if (u < 1.35) k = ease(u / 1.35);
    else if (u < 1.7) k = 1;
    else if (u < 2.6) k = 1 - ease((u - 1.7) / 0.9);
    else k = 0;
    return [mixP(K[0], K[1], k), 0.35 + 0.65 * k];
  }
  const ik = (p, q, l1, l2, dir) => {
    let dx = q[0] - p[0],
      dy = q[1] - p[1],
      d = Math.hypot(dx, dy) || 0.01;
    const mx = l1 + l2 - 0.6;
    if (d > mx) {
      q = [p[0] + (dx / d) * mx, p[1] + (dy / d) * mx];
      dx = q[0] - p[0];
      dy = q[1] - p[1];
      d = mx;
    }
    d = Math.max(d, Math.abs(l1 - l2) + 1);
    const a = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)))),
      b = Math.atan2(dy, dx) + a * dir;
    return [[p[0] + Math.cos(b) * l1, p[1] + Math.sin(b) * l1], q];
  };
  function solve(p) {
    const s = [p.h[0] + Math.sin(p.t * D) * L.to, p.h[1] + Math.cos(p.t * D) * L.to],
      ed = p.ed || -1;
    const fh = [p.h[0] + 3, p.h[1] + 2],
      fs = [s[0] + 4, s[1] + 2];
    const e = p.ed ? -1 : 1;
    const [ek, eh] = ik(s, p.a, L.ua, L.fa, -e),
      [fk, fhn] = ik(fs, p.b, L.ua, L.fa, -e);
    const [nk, na] = ik(p.h, p.f, L.th, L.sh, 1),
      [rk, ra] = ik(fh, p.g, L.th, L.sh, 1);
    return { h: p.h, s, ek, eh, fk, fhn, nk, na, rk, ra, fh, fs, ed, e };
  }

  /* ---- ציור ---- */
  const INK = {
    skin: '#EFE3DB',
    skinD: '#CDB9AE',
    far: '#8A746B',
    farD: '#6B5750',
    line: '#B9A296',
    hair: '#2A1D1A',
    gold: '#E6B731',
    goldD: '#A87F12',
    shoe: '#F7F1EC'
  };
  const spline = (c, pts) => {
    c.beginPath();
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const a = pts[i],
        b = pts[(i + 1) % n],
        m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (!i) {
        const z = pts[n - 1];
        c.moveTo((z[0] + a[0]) / 2, (z[1] + a[1]) / 2);
      }
      c.quadraticCurveTo(a[0], a[1], m[0], m[1]);
    }
    c.closePath();
  };
  /* מסגרת מקומית לאורך עצם: u לאורך, v לחזית */
  const frame = (p, q, front) => {
    const dx = q[0] - p[0],
      dy = q[1] - p[1],
      l = Math.hypot(dx, dy) || 1,
      ux = dx / l,
      uy = dy / l;
    const vx = -uy * front,
      vy = ux * front;
    return (u, v) => [p[0] + dx * u + vx * v, p[1] + dy * u + vy * v];
  };
  const heat = (c, k) =>
    k > 0.02
      ? `rgba(${Math.round(lerp(205, 232, k))},${Math.round(lerp(90, 34, k))},${Math.round(lerp(72, 30, k))},${0.25 + 0.75 * k})`
      : null;
  const shape = (c, F, arr, fill) => {
    spline(
      c,
      arr.map(([u, v]) => F(u, v))
    );
    c.fillStyle = fill;
    c.fill();
  };

  function limb(c, F, prof, fill) {
    const up = prof.map(([u, f]) => [u, f]),
      dn = prof
        .slice()
        .reverse()
        .map(([u, , b]) => [u, -b]);
    shape(c, F, [...up, ...dn], fill);
  }
  const TH = [
    [-0.05, 13, 15],
    [0.12, 17, 18],
    [0.4, 17, 15],
    [0.72, 12.5, 11],
    [0.94, 10.5, 9.5],
    [1.03, 8, 7]
  ];
  const SH = [
    [-0.04, 8, 7],
    [0.08, 9.5, 10],
    [0.28, 8.5, 14.5],
    [0.52, 7, 11],
    [0.8, 5.6, 6.2],
    [1.02, 5.5, 6]
  ];
  const UA = [
    [-0.12, 9, 9],
    [0.06, 13.5, 13],
    [0.35, 11, 11],
    [0.7, 8.5, 9],
    [1.02, 6.5, 7]
  ];
  const FA = [
    [-0.06, 6.5, 7],
    [0.16, 9, 9.2],
    [0.45, 7.4, 7.2],
    [0.85, 4.8, 4.8],
    [1.02, 4.4, 4.4]
  ];

  function foot(c, an, ang, far) {
    c.save();
    c.translate(an[0], an[1]);
    c.rotate(ang * D);
    c.beginPath();
    c.moveTo(-9, 6);
    c.quadraticCurveTo(-13, -6, -10, -9);
    c.lineTo(25, -9);
    c.quadraticCurveTo(31, -7, 25, -1);
    c.quadraticCurveTo(12, 3, 7, 9);
    c.quadraticCurveTo(-2, 11, -9, 6);
    c.closePath();
    c.fillStyle = far ? '#8C6D16' : INK.gold;
    c.fill();
    c.beginPath();
    c.rect(-11, -9.5, 39, 3.4);
    c.fillStyle = far ? '#9b8f89' : INK.shoe;
    c.fill();
    c.restore();
  }
  function leg(c, h, k, a, ang, far, w) {
    const cross = (k[0] - h[0]) * (a[1] - k[1]) - (k[1] - h[1]) * (a[0] - k[0]);
    void cross;
    const T = frame(h, k, 1),
      S = frame(k, a, 1),
      base = far ? INK.far : INK.skin;
    const g = (F, r) => {
      if (far) return base;
      const p = F(0.4, r),
        q = F(0.4, -r),
        G = c.createLinearGradient(p[0], p[1], q[0], q[1]);
      G.addColorStop(0, '#FAF1EA');
      G.addColorStop(0.55, INK.skin);
      G.addColorStop(1, INK.skinD);
      return G;
    };
    foot(c, a, ang, far);
    limb(c, S, SH, g(S, 13));
    limb(c, T, TH, g(T, 17));
    if (!far) {
      shape(
        c,
        S,
        [
          [0.1, -3],
          [0.26, -13],
          [0.46, -9.5],
          [0.56, -4],
          [0.34, -2]
        ],
        heat(c, w.calves) || 'rgba(160,130,116,.35)'
      );
      shape(
        c,
        T,
        [
          [0.3, 14.5],
          [0.52, 14],
          [0.78, 10],
          [0.93, 7],
          [0.82, 2],
          [0.5, 2],
          [0.3, 4]
        ],
        heat(c, w.quads) || 'rgba(160,130,116,.28)'
      );
      shape(
        c,
        T,
        [
          [0.38, -13],
          [0.62, -11],
          [0.88, -7],
          [0.8, -2.5],
          [0.5, -3]
        ],
        heat(c, w.hams) || 'rgba(160,130,116,.35)'
      );
    }
    /* מכנסיים */
    limb(
      c,
      T,
      [
        [-0.12, 15, 17],
        [0.1, 18.6, 20],
        [0.3, 19.4, 18.4],
        [0.42, 18.6, 17.2]
      ],
      far ? '#7D611A' : INK.gold
    );
    if (!far) {
      shape(
        c,
        T,
        [
          [-0.08, -4],
          [0.02, -17],
          [0.2, -17.5],
          [0.32, -12],
          [0.2, -4]
        ],
        w.glutes > 0.02 ? heat(c, w.glutes) : 'rgba(120,86,8,.35)'
      );
      c.lineWidth = 2;
      c.strokeStyle = '#C22826';
      const p = T(0.4, 17.8),
        q = T(0.4, -16.6);
      c.beginPath();
      c.moveTo(...p);
      c.lineTo(...q);
      c.stroke();
    }
  }
  function arm(c, s, e, h, front, far, w) {
    const U = frame(s, e, front),
      F = frame(e, h, front),
      base = far ? INK.far : INK.skin;
    limb(c, U, UA, base);
    limb(c, F, FA, base);
    if (!far) {
      shape(
        c,
        F,
        [
          [0.04, 5],
          [0.22, 7.4],
          [0.5, 4.6],
          [0.4, 0],
          [0.1, 0]
        ],
        heat(c, w.forearms) || 'rgba(160,130,116,.28)'
      );
      shape(
        c,
        U,
        [
          [0.34, 8.8],
          [0.55, 9],
          [0.82, 5.6],
          [0.7, 1.2],
          [0.4, 1.4]
        ],
        heat(c, w.biceps) || 'rgba(160,130,116,.3)'
      );
      shape(
        c,
        U,
        [
          [0.3, -9.4],
          [0.52, -9.4],
          [0.84, -6],
          [0.72, -1.6],
          [0.38, -1.4]
        ],
        heat(c, w.triceps) || 'rgba(160,130,116,.36)'
      );
      shape(
        c,
        U,
        [
          [-0.12, 5],
          [0.06, 12],
          [0.28, 9.4],
          [0.4, 1],
          [0.28, -9],
          [0.06, -11.4],
          [-0.12, -5]
        ],
        heat(c, w.shoulders) || 'rgba(160,130,116,.42)'
      );
    }
    const p = F(1.1, 0);
    c.beginPath();
    c.arc(p[0], p[1], 7.2, 0, 7);
    c.fillStyle = base;
    c.fill();
  }
  function torso(c, h, s, curve, w) {
    const F0 = frame(h, s, -1),
      F = (u, v) => F0(u, v + curve * Math.sin(Math.min(1, Math.max(0, u)) * Math.PI) * -0.6);
    const p = F(0.6, 22),
      q = F(0.6, -18),
      G = c.createLinearGradient(p[0], p[1], q[0], q[1]);
    G.addColorStop(0, '#FAF1EA');
    G.addColorStop(0.5, INK.skin);
    G.addColorStop(1, INK.skinD);
    limb(
      c,
      F,
      [
        [-0.1, 13, 14],
        [0.08, 15, 14],
        [0.3, 13.5, 11.5],
        [0.55, 18, 15],
        [0.76, 21.5, 18],
        [0.94, 16, 16],
        [1.08, 7, 9]
      ],
      G
    );
    shape(
      c,
      F,
      [
        [0.62, -4],
        [0.4, -10],
        [0.5, -15],
        [0.76, -17],
        [0.98, -13],
        [1.02, -4],
        [0.8, -2]
      ],
      heat(c, w.back) || 'rgba(160,130,116,.36)'
    );
    shape(
      c,
      F,
      [
        [0.08, -3],
        [0.1, -12],
        [0.34, -10.5],
        [0.4, -5],
        [0.24, -2]
      ],
      heat(c, w.lower) || 'rgba(160,130,116,.3)'
    );
    const ab = heat(c, w.core) || 'rgba(160,130,116,.32)';
    for (const [a, b] of [
      [0.06, 0.19],
      [0.21, 0.34],
      [0.36, 0.5]
    ])
      shape(
        c,
        F,
        [
          [a, 5],
          [a, 13],
          [b, 13.4],
          [b, 5]
        ],
        ab
      );
    shape(
      c,
      F,
      [
        [0.12, -1],
        [0.3, 3],
        [0.5, 2],
        [0.44, -4],
        [0.24, -5]
      ],
      w.core > 0.02 ? heat(c, w.core * 0.7) : 'rgba(160,130,116,.22)'
    );
    shape(
      c,
      F,
      [
        [0.56, 6],
        [0.58, 17],
        [0.76, 20.4],
        [0.94, 14.6],
        [0.94, 3],
        [0.74, 0]
      ],
      heat(c, w.chest) || 'rgba(160,130,116,.36)'
    );
    c.beginPath();
    c.arc(h[0], h[1], 17.4, 0, 7);
    c.fillStyle = INK.gold;
    c.fill();
    limb(
      c,
      F,
      [
        [-0.04, 16.6, 17.4],
        [0.03, 17, 17.4],
        [0.09, 16.4, 15.6]
      ],
      INK.gold
    );
    return F;
  }
  function head(c, s, t, n) {
    c.save();
    c.translate(s[0], s[1]);
    c.rotate(-t * D);
    c.beginPath();
    c.moveTo(-9, 2);
    c.lineTo(8, 2);
    c.lineTo(9, 22);
    c.lineTo(-5, 22);
    c.closePath();
    c.fillStyle = INK.skinD;
    c.fill();
    c.translate(3, 32);
    c.rotate(-n * D);
    c.beginPath();
    c.ellipse(0, 3, 15, 18.5, 0, 0, 7);
    c.fillStyle = INK.skin;
    c.fill();
    c.beginPath();
    c.moveTo(13, 9);
    c.quadraticCurveTo(16, 4, 20, -1);
    c.quadraticCurveTo(19, -4, 14.5, -4);
    c.quadraticCurveTo(16.5, -9, 12, -14);
    c.quadraticCurveTo(6, -19, -2, -15);
    c.lineTo(0, 8);
    c.closePath();
    c.fill();
    c.beginPath();
    c.moveTo(13.6, 12);
    c.quadraticCurveTo(6, 25, -6, 22.5);
    c.quadraticCurveTo(-19, 19, -16.5, 0);
    c.quadraticCurveTo(-15, -8, -9, -9);
    c.quadraticCurveTo(-8, 0, -3, 3);
    c.quadraticCurveTo(-1, 11, 13.6, 12);
    c.closePath();
    c.fillStyle = INK.hair;
    c.fill();
    c.beginPath();
    c.ellipse(-3, -1, 3, 4.4, 0, 0, 7);
    c.fillStyle = INK.skinD;
    c.fill();
    c.beginPath();
    c.ellipse(10.6, 0.4, 1.5, 2.1, 0, 0, 7);
    c.fillStyle = INK.hair;
    c.fill();
    c.beginPath();
    c.moveTo(7.4, 5.6);
    c.quadraticCurveTo(10.5, 7, 13.6, 5);
    c.lineWidth = 1.7;
    c.strokeStyle = INK.hair;
    c.stroke();
    c.restore();
  }

  /* a closed fist around a bar that runs along the picture */
  function grip(c, h, e, far) {
    const d = Math.hypot(h[0] - e[0], h[1] - e[1]) || 1,
      x = h[0] + ((h[0] - e[0]) / d) * 5,
      y = h[1] + ((h[1] - e[1]) / d) * 5;
    c.beginPath();
    c.roundRect(x - 10.5, y - 8, 21, 16, 6.5);
    c.fillStyle = far ? INK.far : INK.skin;
    c.fill();
    c.beginPath();
    for (const i of [-5, 0, 5]) {
      c.moveTo(x + i, y - 5);
      c.lineTo(x + i, y + 6);
    }
    c.lineWidth = 1.5;
    c.strokeStyle = far ? INK.farD : INK.line;
    c.stroke();
  }
  const GRIP = { bar: 1, barLow: 1, dipbar: 1 };
  const box = (c, x, y, w, h, top = '#5A302B', side = '#3A1F1B') => {
    c.fillStyle = side;
    c.fillRect(x, y, w, h);
    c.fillStyle = top;
    c.fillRect(x, y + h - 6, w, 6);
  };
  const cone = (c, x, s = 1) => {
    c.beginPath();
    c.moveTo(x - 13 * s, 0);
    c.lineTo(x - 3 * s, 34 * s);
    c.lineTo(x + 3 * s, 34 * s);
    c.lineTo(x + 13 * s, 0);
    c.closePath();
    c.fillStyle = '#C22826';
    c.fill();
    c.fillStyle = '#F7F1EC';
    c.beginPath();
    c.moveTo(x - 8 * s, 14 * s);
    c.lineTo(x - 6 * s, 21 * s);
    c.lineTo(x + 6 * s, 21 * s);
    c.lineTo(x + 8 * s, 14 * s);
    c.fill();
  };
  const ball = (c, x, y, r = 17) => {
    const G = c.createRadialGradient(x - r * 0.3, y + r * 0.4, 2, x, y, r);
    G.addColorStop(0, '#FFE08A');
    G.addColorStop(1, '#C08A12');
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fillStyle = G;
    c.fill();
    c.strokeStyle = 'rgba(70,40,0,.55)';
    c.lineWidth = 1.6;
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.moveTo(x - r, y);
    c.quadraticCurveTo(x, y + r * 0.5, x + r, y);
    c.moveTo(x, y - r);
    c.quadraticCurveTo(x + r * 0.5, y, x, y + r);
    c.stroke();
  };
  const band = (c, p, q, sag = 0) => {
    c.beginPath();
    c.moveTo(...p);
    c.quadraticCurveTo((p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - sag, ...q);
    c.lineWidth = 5;
    c.strokeStyle = '#E6B731';
    c.lineCap = 'round';
    c.stroke();
    c.lineWidth = 1.4;
    c.strokeStyle = '#7d5c08';
    c.stroke();
  };
  const steel = '#A3948C',
    steelD = '#5d504b';
  /* one of the two parallel bars, seen from its side */
  const rail = (c, dx, dy, post, top) => {
    c.fillStyle = post;
    c.fillRect(-118 + dx, 0, 8, 150 + dy);
    c.fillRect(90 + dx, 0, 8, 150 + dy);
    c.fillStyle = top;
    c.fillRect(-126 + dx, 146 + dy, 232, 8);
  };
  const propB = {
    box: (c) => box(c, 34, 0, 74, 52),
    boxB: (c, p) => box(c, p.f[0] - 46, 0, 78, 50),
    wallB: (c) => {
      c.fillStyle = '#2f1b18';
      c.fillRect(-120, 0, 62, 300);
      c.fillStyle = '#4a2a25';
      c.fillRect(-62, 0, 5, 300);
    },
    stairs: (c) => {
      box(c, 26, 0, 210, 46);
      box(c, 108, 46, 128, 46);
    },
    bench: (c) => {
      box(c, -78, 34, 86, 18, '#C22826', '#7d1a19');
      c.fillStyle = steelD;
      c.fillRect(-70, 0, 7, 34);
      c.fillRect(-8, 0, 7, 34);
    },
    bar: (c) => {
      c.fillStyle = steelD;
      c.fillRect(56, 0, 9, 352);
      c.fillStyle = steel;
      c.fillRect(-14, 344, 80, 7);
    },
    barLow: (c) => {
      c.fillStyle = steelD;
      c.fillRect(-92, 0, 8, 154);
      c.fillStyle = steel;
      c.fillRect(-92, 147, 142, 7);
    },
    dipbar: (c) => {
      rail(c, 8, 8, '#4d423d', '#6f625b');
    },
    cone: (c) => cone(c, 84),
    cones: (c) => {
      cone(c, 118);
      cone(c, -122, 0.8);
      cone(c, 178, 0.7);
    },
    bandF: (c, p, q) => {
      c.fillStyle = steelD;
      c.fillRect(196, 0, 8, 250);
      band(c, q.eh, [198, 190]);
    },
    bandB: (c, p, q) => {
      c.fillStyle = steelD;
      c.fillRect(-176, 0, 8, 250);
      band(c, [-172, 206], q.eh, 4);
    },
    wallBall: (c) => {
      c.fillStyle = '#2f1b18';
      c.fillRect(214, 0, 60, 330);
      c.fillStyle = '#4a2a25';
      c.fillRect(210, 0, 5, 330);
    }
  };
  const propF = {
    ball: (c, p, q) => ball(c, q.eh[0] + 8, q.eh[1] + 2, 17),
    ballHand: (c) => ball(c, 60, 15, 15),
    bandFoot: (c, p, q) => band(c, [p.f[0] + 4, 4], q.eh, -3),
    bandKnee: (c, p, q) => band(c, [q.nk[0] - 13, q.nk[1] + 5], [q.nk[0] + 12, q.nk[1] - 3]),
    wallBall: (c, p, q, t) => {
      const u = (t / 1.7) % 1;
      let x, y;
      if (u < 0.3) {
        x = q.eh[0] + 14;
        y = q.eh[1];
      } else {
        const k = (u - 0.3) / 0.7,
          go = k < 0.5 ? k * 2 : 2 - k * 2;
        x = lerp(q.eh[0] + 14, 194, go);
        y = q.eh[1] + Math.sin(k * Math.PI) * 16;
      }
      ball(c, x, y, 16);
    },
    dribble: (c, p, q, t) => {
      const k = Math.abs(Math.cos((t / 0.8) * Math.PI));
      ball(c, 66, lerp(16, q.eh[1] - 12, k), 16);
    }
  };

  /* משקל שרירים לפי נתוני המאגר, עם פירוט לפי דפוס */
  const SPLIT = {
    legs: { quads: 1, hams: 0.7, glutes: 0.8, calves: 0.4 },
    glutes: { glutes: 1 },
    chest: { chest: 1 },
    back: { back: 1, lower: 0.5 },
    shoulders: { shoulders: 1 },
    arms: { biceps: 0.8, triceps: 0.8, forearms: 0.5 },
    biceps: { biceps: 1 },
    triceps: { triceps: 1 },
    core: { core: 1 },
    forearms: { forearms: 1 }
  };
  const EXTRA = {
    superman: { lower: 1, glutes: 0.5 },
    pushup: { triceps: 0.5, shoulders: 0.35 },
    pullup: { biceps: 0.5 },
    row: { biceps: 0.5 }
  };
  function weights(muscles, move) {
    const w = {
      quads: 0,
      hams: 0,
      glutes: 0,
      calves: 0,
      chest: 0,
      back: 0,
      lower: 0,
      core: 0,
      shoulders: 0,
      biceps: 0,
      triceps: 0,
      forearms: 0
    };
    for (const m of muscles || []) for (const q in SPLIT[m] || {}) w[q] = Math.max(w[q], SPLIT[m][q]);
    for (const q in EXTRA[move] || {}) w[q] = Math.max(w[q], EXTRA[move][q]);
    return w;
  }

  function bounds(name) {
    const m = M[name];
    if (m.bb) return m.bb;
    let x0 = 1e9,
      x1 = -1e9,
      y1 = 0;
    const T = m.loop || 3;
    for (let i = 0; i < 24; i++) {
      const [p] = poseAt(name, (i * T) / 24),
        q = solve(p);
      const hd = [q.s[0] + Math.sin(p.t * D) * 50, q.s[1] + Math.cos(p.t * D) * 50];
      for (const v of [q.h, q.s, q.eh, q.ek, q.nk, q.na, q.ra, q.fhn, hd]) {
        x0 = Math.min(x0, v[0] - 22);
        x1 = Math.max(x1, v[0] + 22);
        y1 = Math.max(y1, v[1] + 14);
      }
    }
    if (/F$|wallBall/.test(m.prop || '') && m.prop !== 'bandF') x1 = Math.max(x1, 200);
    if (m.prop === 'bandF') x1 = 206;
    if (m.prop === 'cones') {
      x0 = Math.min(x0, -130);
      x1 = Math.max(x1, 140);
    }
    if (m.x) {
      x0 = Math.min(x0, m.x[0]);
      x1 = Math.max(x1, m.x[1]);
    }
    return (m.bb = { x0, x1, y1 });
  }
  const pt = (q, p, w) =>
    w === 's'
      ? q.s
      : w === 'h'
        ? q.h
        : w === 'a'
          ? q.eh
          : w === 'f'
            ? q.na
            : [q.s[0] + Math.sin(p.t * D) * 34, q.s[1] + Math.cos(p.t * D) * 34];

  /* o: {time, muscles, scale, x, y, ghost, alpha, silhouette} ; (x,y) נקודת אמצע על הרצפה */
  function draw(c, name, o) {
    const m = M[name],
      [p, eff] = poseAt(name, o.time),
      q = solve(p),
      bb = bounds(name),
      mid = (bb.x0 + bb.x1) / 2;
    const base = weights(o.muscles, name),
      w = {};
    for (const k in base) w[k] = base[k] * (o.flat ? 0.95 : eff);
    c.save();
    c.translate(o.x, o.y);
    c.scale((o.flip === false ? 1 : -1) * o.scale, -o.scale);
    c.translate(-mid, 0);
    c.lineJoin = 'round';
    if (o.silhouette) {
      c.globalAlpha = o.alpha ?? 1;
      INK._ = 1;
      sil(c, p, q, o.silhouette);
      c.restore();
      return;
    }
    /* צל */
    const sx = (p.h[0] + q.s[0] + q.na[0] + q.eh[0]) / 4,
      sw = Math.max(60, Math.min(190, Math.abs(q.s[0] - q.na[0]) * 0.62 + 40));
    const G = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    G.addColorStop(0, 'rgba(0,0,0,.6)');
    G.addColorStop(1, 'rgba(0,0,0,0)');
    c.save();
    c.translate(sx, -4);
    c.scale(sw, 12);
    c.fillStyle = G;
    c.beginPath();
    c.arc(0, 0, 1, 0, 7);
    c.fill();
    c.restore();
    propB[m.prop]?.(c, p, q, o.time);
    /* קו התנועה */
    if (o.ghost && m.path) {
      const T = m.loop || 3,
        pts = m.pts || (m.pts = []);
      if (!pts.length)
        for (let i = 0; i <= 40; i++) {
          const u = m.loop ? (i / 40) * T : (i / 40) * 1.35;
          const [pp] = poseAt(name, u);
          pts.push(pt(solve(pp), pp, m.path));
        }
      const lying = m.path === 's' && m.k[0].flat;
      const [off, offy] = m.off || [m.path === 'h' || (m.path === 's' && !lying) ? -34 : 0, lying ? 40 : 0];
      c.setLineDash([1, 9]);
      c.lineCap = 'round';
      c.lineWidth = 3.4;
      c.strokeStyle = 'rgba(230,183,49,.85)';
      c.beginPath();
      pts.forEach((v, i) => c[i ? 'lineTo' : 'moveTo'](v[0] + off, v[1] + offy));
      c.stroke();
      c.setLineDash([]);
      const cur = pt(q, p, m.path);
      c.beginPath();
      c.arc(cur[0] + off, cur[1] + offy, 6, 0, 7);
      c.fillStyle = '#E6B731';
      c.fill();
      for (const kk of m.loop ? [] : [0, 1]) {
        const gp = m.k[kk],
          gq = solve(gp);
        sil(c, gp, gq, o.ghostColor || '#4B3112');
      }
    }
    arm(c, q.fs, q.fk, q.fhn, q.e, true, w);
    if (GRIP[m.prop]) grip(c, q.fhn, q.fk, true);
    leg(c, q.fh, q.rk, q.ra, p.ga, true, w);
    head(c, q.s, p.t, p.n);
    leg(c, p.h, q.nk, q.na, p.fa, false, w);
    torso(c, p.h, q.s, p.c, w);
    if (m.prop === 'ball') propF.ball(c, p, q);
    /* the near bar passes in front of the hips, so the hand is seen resting on it */
    if (m.prop === 'dipbar') rail(c, 0, 0, steelD, steel);
    arm(c, q.s, q.ek, q.eh, q.e, false, w);
    if (GRIP[m.prop]) grip(c, q.eh, q.ek, false);
    if (m.prop !== 'ball') propF[m.prop]?.(c, p, q, o.time);
    c.restore();
  }
  function sil(c, p, q, col) {
    c.fillStyle = col;
    const l = (a, b, pr, f) => limb(c, frame(a, b, f), pr, col);
    l(q.fs, q.fk, UA, q.e);
    l(q.fk, q.fhn, FA, q.e);
    l(q.fh, q.rk, TH, 1);
    l(q.rk, q.ra, SH, 1);
    l(p.h, q.nk, TH, 1);
    l(q.nk, q.na, SH, 1);
    limb(
      c,
      frame(p.h, q.s, -1),
      [
        [-0.1, 13, 14],
        [0.08, 15, 14],
        [0.3, 13.5, 11.5],
        [0.55, 18, 15],
        [0.76, 21.5, 18],
        [0.94, 16, 16],
        [1.08, 7, 9]
      ],
      col
    );
    l(q.s, q.ek, UA, q.e);
    l(q.ek, q.eh, FA, q.e);
    c.save();
    c.translate(...q.s);
    c.rotate(-p.t * D);
    c.fillRect(-6, 0, 13, 22);
    c.translate(3, 32);
    c.rotate(-p.n * D);
    c.beginPath();
    c.ellipse(0, 3, 16.5, 19.5, 0, 0, 7);
    c.fill();
    c.restore();
    for (const [a, g] of [
      [q.na, p.fa],
      [q.ra, p.ga]
    ]) {
      c.save();
      c.translate(...a);
      c.rotate(g * D);
      c.beginPath();
      c.moveTo(-10, 7);
      c.lineTo(-10, -9);
      c.lineTo(27, -9);
      c.lineTo(8, 8);
      c.fill();
      c.restore();
    }
  }
  // The frame shown when nothing moves: the working half of the rep.
  const midTime = (name) => (M[name].loop ? M[name].loop * 0.02 : M[name].hold ? 0 : 1.5);
  const api = { draw, moveFor, bounds, moves: M, midTime, skeletonAt: (name, time) => solve(poseAt(name, time)[0]) };
  root.THFigure = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
