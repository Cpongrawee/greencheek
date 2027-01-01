/* life.js: the life of the bird, calculated only from real time. No drawing, so it can be tested alone
   Times are in milliseconds. Every need runs from 0 to 100
   Food and water are in cups. A grown bird eats by itself whether the player is there or not. The player fills, changes and cleans */
'use strict';
if (typeof module !== 'undefined') Object.assign(globalThis, require('./i18n.js')); // in the browser a script tag does this
const Life = (() => {
  const H = 36e5,
    DAY = 24 * H,
    EGG = 3 * DAY,
    GROW = 7 * DAY,
    STEP = 10 * 6e4,
    BED = 21,
    WAKE = 7;
  const clamp = (x, a = 0, b = 100) => Math.min(b, Math.max(a, x)),
    lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const hourOf = (t) => {
    const d = new Date(t);
    return d.getHours() + d.getMinutes() / 60;
  };
  const dayKey = (t) => {
    const d = new Date(t);
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  };
  const isNight = (t) => {
    const h = hourOf(t);
    return h >= BED || h < WAKE;
  };

  const FLOOR = 12,
    LAST = DAY; // lowest health, and the time left after reaching it
  const SKIN = {
    normal: tr('เขียวคลาสสิก', 'Classic green'),
    cinnamon: tr('ซินนามอน', 'Cinnamon'),
    yellowside: tr('เยลโลว์ไซด์', 'Yellow-sided'),
    pineapple: tr('ไพน์แอปเปิล', 'Pineapple'),
    turquoise: tr('เทอร์ควอยซ์', 'Turquoise'),
    tqcin: tr('เทอร์ควอยซ์ซินนามอน', 'Turquoise cinnamon'),
    tqys: tr('เทอร์ควอยซ์เยลโลว์ไซด์', 'Turquoise yellow-sided'),
    tqpine: tr('บลูไพน์แอปเปิล', 'Blue pineapple'),
  };
  const ODDS = [
    ['normal', 0.36],
    ['cinnamon', 0.17],
    ['yellowside', 0.17],
    ['pineapple', 0.15],
    ['turquoise', 0.15],
  ];
  const SPOTS = {
    cheek: tr('แก้ม', 'the cheek'),
    ear: tr('หลังหู', 'behind the ear'),
    nape: tr('ท้ายทอย', 'the nape'),
    chin: tr('ใต้คาง', 'under the chin'),
    crown: tr('กลางหัว', 'the crown'),
  };
  const MENU = {
    formula: {
      th: tr('อาหารลูกป้อนอุ่นๆ', 'Warm chick formula'),
      d: tr('ป้อนด้วยหลอดทีละนิด', 'Fed by syringe, a little at a time'),
      food: 55,
      mood: 4,
      health: 2,
      chick: 1,
    },
    plate: {
      th: tr('จานหลัก', 'Main dish'),
      d: tr('อาหารเม็ดกับผักสับ', 'Pellets with chopped vegetables'),
      gain: 130,
      keep: 30,
      food: 48,
      mood: 3,
      health: 4,
      cols: ['#c98b4a', '#5da548', '#e8803a', '#d9a45c', '#8bc34a'],
    },
    greens: {
      th: tr('ผักสดรวม', 'Fresh greens'),
      d: tr('บรอกโคลี คะน้า แครอต', 'Broccoli, kale and carrot'),
      gain: 74,
      keep: 10,
      food: 26,
      mood: 2,
      health: 7,
      cols: ['#3f9142', '#6cb84a', '#f0862f', '#2f7d3b'],
    },
    corn: {
      th: tr('ข้าวโพดกับพริกหวาน', 'Corn and bell pepper'),
      d: tr('กรุบๆ แกะกินสนุก', 'Crunchy and fun to pick apart'),
      gain: 92,
      keep: 10,
      food: 34,
      mood: 6,
      health: 2,
      cols: ['#ffd23f', '#e8473f', '#ffe27a', '#f59b2d'],
    },
    fruit: {
      th: tr('ผลไม้สด', 'Fresh fruit'),
      d: tr('มะละกอ แก้วมังกร แอปเปิลไม่มีเมล็ด', 'Papaya, dragon fruit, seedless apple'),
      gain: 62,
      keep: 8,
      food: 20,
      mood: 9,
      health: 2,
      cols: ['#ff8a4c', '#f8f4f4', '#e8467c', '#d8e87a'],
    },
    seed: {
      th: tr('เมล็ดทานตะวัน', 'Sunflower seeds'),
      d: tr('ขนมรางวัล วันละครั้งกำลังดี', 'A treat. Once a day is about right'),
      food: 7,
      mood: 13,
      health: 0,
      treat: 1,
      cols: ['#4a4038', '#e9dfcb', '#2f2925'],
    },
  };
  const GIFTS = [
    ['toy', 1],
    ['bloom', 1],
    ['perch', 1],
    ['toy', 2],
    ['light', 1],
    ['bloom', 2],
    ['perch', 2],
    ['toy', 3],
  ];
  const STAGE = [
    [0, tr('เพิ่งฟัก', 'Newly hatched')],
    [0.12, tr('ลูกนกขนอุย', 'Downy chick')],
    [0.3, tr('ขนเริ่มแทง', 'Pin feathers')],
    [0.55, tr('นกหัดบิน', 'Learning to fly')],
    [1, tr('นกวัยรุ่น', 'Juvenile')],
    [1.29, tr('นกโตเต็มวัย', 'Adult')],
  ];
  const BOND = [
    [0, tr('ยังแปลกหน้า', 'Still strangers')],
    [15, tr('คุ้นหน้า', 'Knows your face')],
    [35, tr('เริ่มไว้ใจ', 'Starting to trust you')],
    [55, tr('เพื่อนกัน', 'Friends')],
    [75, tr('สนิท', 'Close friends')],
    [92, tr('คู่ใจ', 'Soulmates')],
  ];
  const pickLabel = (list, x) => list.reduce((a, b) => (x >= b[0] ? b : a))[1];

  // ---------- Genetics ----------
  // Cinnamon and yellow-sided are recessive genes on the Z chromosome (males are ZZ and have two copies, females are ZW and have one). They are on the same chromosome, so they are inherited together more often than apart
  // Turquoise is a recessive gene on an ordinary chromosome. Slots 0 and 1 are the two copies
  const all = (a) => a.every(Boolean),
    REC = 0.33;
  const looks = (g) => {
    const c = all(g.cin),
      y = all(g.ys);
    return all(g.tq)
      ? c && y
        ? 'tqpine'
        : c
          ? 'tqcin'
          : y
            ? 'tqys'
            : 'turquoise'
      : c && y
        ? 'pineapple'
        : c
          ? 'cinnamon'
          : y
            ? 'yellowside'
            : 'normal';
  };
  const splits = (g) =>
    [
      ['cin', tr('ซินนามอน', 'cinnamon')],
      ['ys', tr('เยลโลว์ไซด์', 'yellow-sided')],
      ['tq', tr('เทอร์ควอยซ์', 'turquoise')],
    ]
      .filter(([k]) => g[k].some(Boolean) && !all(g[k]))
      .map((x) => x[1]);
  // chance of each chick colour, counted over every case, for sons and daughters
  function odds(dad, mum) {
    const out = { M: {}, F: {} },
      put = (s, g, p) => {
        const k = looks(g);
        out[s][k] = (out[s][k] || 0) + p;
      };
    for (const h of [0, 1])
      for (const x of [0, 1])
        for (const a of dad.tq)
          for (const b of mum.tq) {
            const c = dad.cin[h],
              y = dad.ys[x ? 1 - h : h],
              p = (0.5 * (x ? REC : 1 - REC)) / 4;
            put('M', { cin: [c, mum.cin[0]], ys: [y, mum.ys[0]], tq: [a, b] }, p);
            put('F', { cin: [c], ys: [y], tq: [a, b] }, p);
          }
    return out;
  }
  function cross(dad, mum, R) {
    const h = R() < 0.5 ? 0 : 1,
      y = R() < REC ? 1 - h : h,
      tq = [dad.tq[R() < 0.5 ? 0 : 1], mum.tq[R() < 0.5 ? 0 : 1]];
    return R() < 0.5
      ? { sex: 'M', cin: [dad.cin[h], mum.cin[0]], ys: [dad.ys[y], mum.ys[0]], tq }
      : { sex: 'F', cin: [dad.cin[h]], ys: [dad.ys[y]], tq };
  }
  function founder(R, o = {}) {
    let r = R(),
      want = o.want || 'normal';
    if (!o.want)
      for (const [k, p] of ODDS) {
        if (r < p) {
          want = k;
          break;
        }
        r -= p;
      }
    for (;;) {
      const sex = o.sex || (R() < 0.5 ? 'M' : 'F'),
        n = sex === 'M' ? 2 : 1,
        al = (m, on) => [...Array(m)].map(() => (on || R() < 0.22 ? 1 : 0));
      const g = {
        sex,
        cin: al(n, /cin|pine/.test(want)),
        ys: al(n, /yell|ys|pine/.test(want)),
        tq: al(2, /^t(q|ur)/.test(want)),
      };
      if (looks(g) === want) return g;
    }
  }

  // ---------- Personality ----------
  // Three sides from -1 to 1: bold (shy or brave), busy (calm or playful), cling (independent or attached). They start from the seed of the egg, so reopening the game changes nothing
  // Daily care slowly moves them for about four weeks, then they almost stop. No type is better. Never tell or hint this to the player, and never use it for coins, health or how fast trust grows
  const SIDES = { bold: [4, () => ROOST], busy: [6, () => 1], cling: [240, () => 0] }; // doing this much in one day counts as full, and from what age it counts
  const HAUNTS = ['swing', 'tree', 'hoop', 'beam', 'stump'];
  const inborn = (s) => {
    const R = seeded(s.seed * 7919 + 271),
      side = () => (R() + R() - 1) * 0.8,
      bold = side(),
      busy = side(),
      cling = side(),
      spot = HAUNTS[Math.floor(R() * 5)],
      f = R();
    return { bold, busy, cling, spot, foot: f < 0.47 ? 'L' : f < 0.8 ? 'R' : '' };
  };
  const persona = (s) => {
    const a = inborn(s),
      p = s.persona || {};
    for (const k in SIDES) a[k] = clamp(a[k] + (p[k] || 0), -1, 1);
    return a;
  };
  const nudge = (s, k, n) => {
    if (s.demo || !s.hatched) return;
    const m = s.day.m || (s.day.m = {});
    m[k] = (m[k] || 0) + n;
  };
  // End of day: days with a lot of it push up, days without push down. The first partial day and days with a sitter do not count
  function dusk(s, now, sit = 0) {
    const mid = (k) => {
        const [y, m, d] = k.split('-').map(Number);
        return new Date(y, m - 1, d).getTime();
      },
      p = s.persona,
      d0 = mid(s.day.key),
      n = Math.min(60, Math.round((mid(dayKey(now)) - d0) / DAY));
    if (!p || !s.hatched) return;
    for (let i = 0; i < n; i++) {
      const t = d0 + i * DAY;
      if (t < Math.max(p.from, s.hatched) || (i && t < sit)) continue;
      const w = 0.09 * (1 - 0.95 * smooth(20, 32, (t - s.hatched) / DAY)),
        m = i ? {} : s.day.m || {};
      for (const k in SIDES) {
        const [full, from] = SIDES[k];
        if (grow(s, t) >= from()) p[k] += ((clamp((m[k] || 0) / full, 0, 1) * 2 - 1) * 0.7 - p[k]) * w;
      }
    }
  }
  // Will it come to the player this time, 0-1. It must already trust a little. Attached or brave birds come more often
  const wish = (s) => {
    const p = persona(s);
    return s.trust < 35 ? 0 : clamp(0.25 + (s.trust - 35) / 130 + 0.25 * p.cling + 0.12 * p.bold, 0.08, 0.95);
  };
  const born0 = (now) => ({ from: now, bold: 0, busy: 0, cling: 0 });

  function fresh(now, R = Math.random) {
    const genes = founder(R),
      pick = (a) => a[Math.floor(R() * a.length)];
    return {
      v: 1,
      at: now,
      saved: 0,
      name: '',
      born: now,
      hatched: 0,
      seed: Math.floor(R() * 1e6),
      genes,
      skin: looks(genes),
      egg: { dial: 36.6, hum: 48, turn: now, turns: 0, sum: 0, n: 0 },
      bar: { food: 70, water: 78, energy: 80, mood: 60, fun: 60, clean: 95, health: 90 },
      trust: 6,
      peak: 6,
      fat: 1,
      sick: null,
      fav: { spot: pick(Object.keys(SPOTS)), food: pick(['plate', 'greens', 'corn', 'fruit']) },
      day: { key: dayKey(now), t: {}, care: {}, done: false, treats: 0 },
      good: 0,
      decor: { perch: 0, toy: 0, bloom: 0, light: 0 },
      log: [],
      wts: [],
      hours: Array(24).fill(0),
      last: now,
      visits: 0,
      id: 1,
      kin: null,
      sexed: false,
      tricks: { step: 0, recall: 0, spin: 0, wave: 0, basket: 0 },
      moult: { n: 0, pins: 0, next: now + 13 * DAY },
      why: {},
      menu: {},
      seeds: [],
      menuAt: now,
      low: 0,
      persona: born0(now),
    };
  }

  // ---------- The whole home: several birds share one room and one save ----------
  const MAX = 6,
    ROOST = 0.55; // old enough to perch and eat alone
  // the cage: food cup, water cup, bath and tray, shared by the whole home
  const cage = (now) => ({
    food: { id: 'plate', left: 62, at: now },
    water: { left: 74, at: now },
    bath: now,
    poop: 2,
    crumb: 4,
  });
  const flock = (b) => ({
    v: 2,
    begun: false,
    saved: 0,
    decor: b.decor || { perch: 0, toy: 0, bloom: 0, light: 0 },
    good: b.good || 0,
    nid: 2,
    cur: 0,
    birds: [b],
    pair: null,
    homes: [],
    cage: cage(b.at),
  });
  function fill(b, now) {
    // saves from phase 1 do not have the later fields
    b.id = b.id || 1;
    if (b.kin === undefined) b.kin = null;
    if (b.bar.water === undefined) b.bar.water = 76;
    if (b.bar.fun === undefined) b.bar.fun = 58;
    b.tricks = Object.assign({ step: 0, recall: 0, spin: 0, wave: 0, basket: 0 }, b.tricks);
    if (!b.moult) b.moult = { n: 0, pins: 0, next: Math.max(now + DAY, (b.hatched || now + EGG) + 10 * DAY) };
    if (!b.why) b.why = {};
    if (!b.menu) {
      b.menu = {};
      b.seeds = [];
      b.menuAt = now;
    }
    b.low = b.low || 0;
    if (!b.persona) b.persona = born0(now); // old save: care counts from today
    if (looks(b.genes) !== b.skin && b.skin === 'turquoise') {
      b.genes.cin[0] = 0;
      b.genes.ys[0] = 0;
    }
    return b;
  }
  function upgrade(f, now) {
    if (f.v !== 2) {
      const { begun, saved, guess } = f;
      f = Object.assign(flock(f), { begun: !!begun, saved: saved || 0 });
      if (guess) f.guess = true;
    }
    if (!f.cage) f.cage = cage(Math.max(...f.birds.map((b) => b.at)));
    f.birds.forEach((b) => fill(b, now));
    return f;
  }

  // ---------- The line of saves ----------
  // saved is the number of this save, trail the numbers it grew from. A save outside this line means another tab or device has cared for the bird, so it must not be overwritten
  const know = (f, n) => {
    if (n)
      f.trail = (f.trail || [])
        .filter((x) => x !== n)
        .concat(n)
        .slice(-20);
  };
  const stamp = (f, t) => {
    know(f, f.saved);
    f.saved = Math.max(t, ...(f.trail || []).map((n) => n + 1));
  };
  const foreign = (f, n) =>
    !!n && n !== f.saved && !(f.trail || []).includes(n) && n > Math.min(f.saved || 0, ...(f.trail || []));

  // ---------- Wrong device clock ----------
  // A forward jump of more than LEAP can be a real absence or a wrong clock, so the state before the jump is kept. If the clock later returns to a time inside the jump, it was wrong and the old state comes back
  // Any other step back means the clock is slow now: the bird's time waits (advance never moves at back). If it stays slow for over a day, the new clock is taken as right
  const LEAP = 6 * H,
    BACK = H,
    tip = (f) => Math.max(...f.birds.map((b) => b.at)),
    copy = (x) => JSON.parse(JSON.stringify(x));
  function tide(f, now) {
    const at = tip(f);
    if (now >= at - BACK) {
      f.slow = 0;
      if (now - at > LEAP) {
        const j = {
            from: at,
            to: now,
            birds: copy(f.birds),
            cage: copy(f.cage),
            pair: copy(f.pair),
            sit: f.work ? f.work.sit : 0,
          },
          big = (f.jumps || []).filter((x) => now - x.to < 10 * DAY).sort((a, b) => b.to - b.from - a.to + a.from)[0];
        f.jumps = big ? [big, j] : [j];
      }
      return false;
    }
    const j = (f.jumps || []).filter((x) => now >= x.from - BACK && now < x.to).pop();
    if (j) {
      rewind(f, j, now, at - now);
      return true;
    }
    if (!f.slow || now < f.slow) f.slow = now;
    else if (now - f.slow > DAY) {
      f.birds.forEach((b) => {
        b.at = now;
      });
      f.slow = 0;
      f.jumps = [];
    }
    return false;
  }
  function rewind(f, j, now, d) {
    // d: how far ahead the clock was. Things bought and work done in between are kept, only their times move back
    const back = (t) => (t > now ? t - d : t),
      w = f.work,
      cur = (f.birds[f.cur] || {}).id,
      had = new Set(j.birds.map((b) => b.id)),
      c = f.cage,
      late = (x) => x && x.at >= j.to - 6e4;
    const old = copy(j.birds);
    old.forEach((b) => {
      const n = f.birds.find((x) => x.id === b.id);
      if (!n) return;
      if (b.hatched && !b.name) b.name = n.name;
      b.trust = Math.max(b.trust, n.trust);
      b.peak = Math.max(b.peak, n.peak);
      if (n.trips) b.trips = n.trips;
    });
    const own = f.birds.filter((b) => !b.empty && !had.has(b.id) && !(b.kin && b.born > j.from)); // eggs laid in time that never happened do not count. Bought eggs and birds still belong to the player
    own.forEach((b) => {
      for (const k of ['at', 'born', 'last', 'up', 'menuAt', 'came']) if (b[k]) b[k] = back(b[k]);
      if (b.hatched) b.hatched -= d;
      b.egg.turn = back(b.egg.turn);
      if (b.moult) b.moult.next -= d;
      for (const l of [b.log, b.wts])
        l.forEach((x) => {
          x[0] = back(x[0]);
        });
    });
    f.birds = old
      .filter((b) => !b.empty || !own.length)
      .concat(own)
      .slice(0, MAX);
    f.cur = Math.max(
      0,
      f.birds.findIndex((b) => b.id === cur),
    );
    f.pair = copy(j.pair);
    f.homes = f.homes.filter((h) => !(h.t > j.from));
    f.cage = { ...copy(j.cage), poop: Math.min(c.poop, j.cage.poop), crumb: Math.min(c.crumb, j.cage.crumb) };
    for (const k of ['food', 'water']) if (late(c[k])) f.cage[k] = { ...c[k], at: now };
    if (w) {
      w.graves = w.graves.filter((g) => !(g.died > j.from && had.has(g.id)));
      w.log.forEach((l) => {
        l[0] = back(l[0]);
      });
      if (w.sit !== j.sit) w.sit -= d;
      if (w.run) {
        const n = back(w.run.end) - w.run.end;
        w.run.at += n;
        w.run.end += n;
      }
      for (const k in w.fresh) w.fresh[k] = w.fresh[k].map(back);
    }
    const q = f.trip;
    if (q) {
      q.rows.forEach((r) => {
        r[0] = back(r[0]);
      });
      q.news = q.news.map(back);
      q.plants.forEach((p) => {
        p[1] = back(p[1]);
      });
      for (const k in q.got) q.got[k][0] = back(q.got[k][0]);
      if (w)
        (w.back || []).forEach((r) => {
          const e = back(r.end) - r.end;
          r.at += e;
          r.end += e;
        });
    }
    f.jumps = f.jumps.filter((x) => x !== j && x.to <= now);
    f.slow = 0;
  }

  // ---------- Values calculated from the state ----------
  const age = (s, now) => (s.hatched ? (now - s.hatched) / GROW : 0);
  const grow = (s, now) => {
    const a = age(s, now);
    return a <= 1 ? Math.max(0, a) : 1 + 0.3 * Math.min(1, (a - 1) / 3);
  };
  // the colour shows part by part: [age when that part is complete, name, colour to show]
  const PARTS = [
      [0.52, tr('ปีกกับหลัง', 'wing and back'), ['back', 'prim']],
      [0.66, tr('ท้องกับสีข้าง', 'belly and side'), ['belly', 'flank']],
      [0.74, tr('อก', 'breast'), ['breast', 'edge']],
      [0.83, tr('แก้ม', 'cheek'), ['cheek']],
      [0.92, tr('หัว', 'head'), ['crown', 'front']],
    ],
    FULL = 0.92,
    shown = (s, now) => !!(s.came || (s.hatched && grow(s, now) >= FULL));
  const weight = (s, now) => lerp(5, 67, smooth(-0.05, 0.8, grow(s, now))) * s.fat;
  const temp = (s, t) => s.egg.dial + 0.38 * Math.sin(((hourOf(t) - 8) / 24) * Math.PI * 2);
  const eggP = (s, now) => clamp((now - s.born) / EGG, 0, 1);
  const eggOk = (s, t) => {
    const T = temp(s, t),
      last = t - s.born > 2 * DAY;
    return {
      temp: T > 37.05 && T < 37.98,
      hum: s.egg.hum > (last ? 50 : 38) && s.egg.hum < 72,
      turn: last || isNight(t) || t - s.egg.turn < 6 * H,
    };
  };
  const asleep = (s, t) => isNight(t) && !(s.up > t);
  const FIRST = H / 2; // hatched at night: stays awake for the first half hour, so it can be fed and held before it sleeps

  // ---------- Moving time forward ----------
  // eats and drinks from the cups and returns what it really got. Used both live and when catching up
  const stale = (c, now) => c.food.id && now - c.food.at > MENU[c.food.id].keep * H,
    murky = (c, now) => clamp((now - c.water.at) / H / 30 - 0.35, 0, 1);
  // each further bird eats about half as much as the first, so one cup lasts a little better with several birds
  const share = (c) => Math.max(1, (0.74 * (c.n || 1)) / (0.5 + 0.5 * (c.n || 1)));
  // remembers what it ate and when. The same food every day, or too many seeds, slowly weakens it
  const VARY = 4 * DAY,
    ate = (s, id, now) => {
      if (!s.menu) return;
      if (id === 'seed') {
        s.seeds = s.seeds.filter((t) => now - t < VARY);
        s.seeds.push(now);
      } else s.menu[id] = now;
    };
  const SWEET = 7,
    treats = (s, now) => (s.seeds || []).filter((t) => now - t < VARY).length; // treats in the last 4 days. Above SWEET, health starts to drop
  const diet = (s, now) => {
    if (!s.menu || !s.hatched || now - Math.max(s.menuAt, s.came || s.hatched + ROOST * GROW) < VARY) return '';
    if (treats(s, now) > SWEET) return 'seed';
    return Object.keys(s.menu).filter((k) => k !== 'formula' && now - s.menu[k] < VARY).length === 1 ? 'same' : '';
  };
  // remembers why health dropped, so the vet can name the real cause
  const blame = (s, k, n) => {
      s.why = s.why || {};
      s.why[k] = (s.why[k] || 0) + n;
    },
    cause = (s) =>
      Object.entries(s.why || {})
        .sort((a, b) => b[1] - a[1])
        .map((x) => x[0])[0] || 'food';
  function eat(s, c, amt, now) {
    const f = c.food,
      m = f.id && MENU[f.id];
    if (!m || f.left <= 0) return 0;
    const cup = m.gain * share(c),
      got = Math.min(amt, 100 - s.bar.food, (f.left * cup) / 100);
    if (got <= 0) return 0;
    f.left = Math.max(0, f.left - (got / cup) * 100);
    ate(s, f.id, now);
    if (stale(c, now)) blame(s, 'dirt', got * 0.05);
    if (f.left < 0.5) f.left = 0;
    const old = stale(c, now),
      fav = s.fav.food === f.id;
    add(s, {
      food: got,
      mood: ((got * m.mood) / 60) * (fav ? 2 : 1) * (old ? 0 : 1),
      health: got * (old ? -0.05 : m.health / 90),
    });
    c.crumb = Math.min(60, c.crumb + got * 0.1);
    return got;
  }
  function sip(s, c, amt, now) {
    const w = c.water,
      got = Math.min(amt, 100 - s.bar.water, w.left * 1.6);
    if (got <= 0) return 0;
    w.left = Math.max(0, w.left - got / 1.6);
    if (w.left < 0.5) w.left = 0;
    if (murky(c, now) > 0.55) blame(s, 'dirt', got * 0.05);
    add(s, { water: got, health: murky(c, now) > 0.55 ? -got * 0.05 : 0 });
    return got;
  }
  const fillFood = (s, c, id, now) => {
    const fav = s.fav.food === id;
    c.food = { id, left: 100, at: now };
    bond(s, 'food', (s.bar.food < 55 ? 1 : 0.5) + (fav ? 0.4 : 0));
    return { fav, gift: care(s, 'feed') };
  };
  const fillWater = (s, c, now) => {
    const old = murky(c, now) > 0.2 || c.water.left < 60;
    c.water = { left: 100, at: now };
    if (old) bond(s, 'care', 0.5);
    return { fresh: !old, gift: old ? care(s, 'feed') : null };
  };
  const wipe = (s, c) => {
    const had = c.poop + c.crumb * 0.2;
    c.poop = 0;
    c.crumb = 0;
    if (had > 3) bond(s, 'care', 0.6);
    return { had, gift: had > 3 ? care(s, 'clean') : null };
  };
  const grime = (c) => clamp(c.poop * 4 + c.crumb * 0.5, 0, 100); // how dirty the tray is
  // grown birds that are awake eat from the cup while the player is away
  function roost(s, c, t, h) {
    if (!c || !s.hatched || grow(s, t) < ROOST || asleep(s, t)) return;
    const b = s.bar;
    if (b.food < 74 && c.food.left > 0) eat(s, c, Math.min(82 - b.food, 40 * h), t);
    if (b.water < 74 && c.water.left > 0) sip(s, c, Math.min(84 - b.water, 60 * h), t);
    c.poop = Math.min(26, c.poop + 1.3 * h);
    if (c.poop > 15) {
      b.clean = clamp(b.clean - 1.2 * h);
      if (c.poop > 23) {
        b.health = clamp(b.health - 0.35 * h, FLOOR);
        blame(s, 'dirt', 0.35 * h);
      }
    }
  }
  // a sitter stands in: full, clean and not lonely enough to fall ill, but trust does not grow
  function tend(s, c, t) {
    if (!s.hatched) {
      const e = s.egg;
      e.hum = Math.max(e.hum, 55);
      if (t - e.turn > 5 * H) {
        e.turn = t;
        e.turns++;
      }
      if (Math.abs(e.dial - 37.5) > 0.3) e.dial = 37.5;
      return;
    }
    const b = s.bar;
    for (const [k, v] of [
      ['food', 76],
      ['water', 76],
      ['clean', 62],
      ['mood', 46],
      ['fun', 46],
    ])
      b[k] = Math.max(b[k], v);
    c.poop = Math.min(c.poop, 4);
    s.low = 0;
  }
  function advance(s, now, c, air) {
    // air(t): effect of the room air at time t
    if (now < s.at) return s;
    if (s.empty || s.dead) {
      s.at = now;
      return s;
    } // The clock went back: wait, do not follow. Otherwise the correct clock later looks like a long time without food
    let left = Math.min(now - s.at, 45 * DAY),
      t = now - left;
    while (left > 0) {
      const d = Math.min(STEP, left);
      t += d;
      const sit = !!c && t < (c.sit || 0);
      tick(s, t, d / H, c, sit, air);
      if (s.dead) break;
      if (sit) tend(s, c, t);
      roost(s, c, t, d / H);
      left -= d;
    }
    s.at = now;
    const k = dayKey(now);
    if (s.day.key !== k) dusk(s, now, c ? c.sit : 0);
    if (s.day.key !== k) s.day = { key: k, t: {}, care: {}, done: false, treats: 0 };
    if (s.hatched) {
      const w = s.wts,
        l = w[w.length - 1];
      if (!l || now - l[0] > 10 * H) {
        w.push([now, +weight(s, now).toFixed(1)]);
        if (w.length > 90) w.shift();
      }
    }
    return s;
  }
  function tick(s, t, h, c, sit, air) {
    const b = s.bar;
    if (!s.hatched) {
      const e = s.egg;
      if (t - s.born > EGG) return;
      e.hum = clamp(e.hum - 1.5 * h);
      const ok = eggOk(s, t);
      e.sum += (((ok.temp ? 1 : 0) + (ok.hum ? 1 : 0) + (ok.turn ? 1 : 0)) / 3) * h;
      e.n += h;
      return;
    }
    const g = grow(s, t),
      nap = asleep(s, t),
      k = nap ? 0.2 : 1,
      mo = s.moult;
    if (mo && g >= 1) {
      if (!mo.pins && t >= mo.next) {
        mo.pins = 100;
        mo.next = t + 45 * DAY;
      } else if (mo.pins > 0) {
        mo.pins = Math.max(0, mo.pins - 0.75 * h);
        if (!mo.pins) mo.n++;
      }
    }
    const itch = mo && mo.pins > 0,
      ill = s.sick ? 1.25 : itch ? 1.2 : 1;
    b.food = clamp(b.food - lerp(13, 6, smooth(0, 1, g)) * (itch ? 1.15 : 1) * k * h);
    if (s.kin && g < 1 && (!c || !c.ids || s.kin.some((k) => c.ids.includes(k)))) {
      if (b.food < 45) {
        if (!c) b.food = 74;
        else if (c.food.left > 0) eat(s, c, 29, t);
      }
      if (b.clean < 40) b.clean = 72;
    } // the parents help to feed and clean the nest
    if (g >= ROOST) b.water = clamp(b.water - (nap ? 1 : 5.2) * h);
    else b.water = Math.max(b.water, 70); // chicks get water from their formula
    b.fun = g < 0.3 ? Math.max(b.fun, 60) : clamp(b.fun + (nap ? (b.fun < 55 ? 1 : 0) : -(s.decor.toy ? 3.4 : 5)) * h);
    b.energy = clamp(b.energy + (nap ? 11 : g < 0.3 ? 0.5 : -3.6 * ill) * h);
    b.mood = clamp(b.mood + (nap ? (b.mood < 65 ? 1.2 : 0) : -(s.decor.toy ? 3 : 4) * ill) * h);
    b.clean = clamp(b.clean - 2.4 * (nap ? 0.4 : 1) * h);
    const poor = diet(s, t),
      wx = air && g >= 1 && !sit ? air(t) : null,
      hurt = [
        [wx ? wx.k : 'cold', wx ? wx.n : 0],
        ['food', b.food < 18 ? 1.5 : 0],
        ['water', b.water < 14 ? 1.2 : 0],
        ['dirt', b.clean < 18 ? 0.9 : 0],
        ['lone', b.mood < 8 ? 0.4 : 0],
        [poor || 'same', poor ? 0.5 : 0],
        ['ill', s.sick && t > s.sick.next + 12 * H ? 0.35 : 0],
      ]; // ill and without medicine on time, it gets worse by itself
    const bad = sit
      ? 0
      : Math.min(
          1.5,
          hurt.reduce((a, x) => a + x[1], 0),
        ); // several problems together are never faster than starving
    if (bad) {
      b.health = clamp(b.health - bad * h, FLOOR);
      hurt.forEach(([k, n]) => {
        if (n && k !== 'ill') blame(s, k, n * h);
      });
    } else if (!s.sick && b.food > 35 && b.clean > 35) {
      b.health = clamp(b.health + 1.1 * h);
      for (const k in s.why) s.why[k] *= Math.pow(0.96, h);
    }
    if (s.wet) {
      const cold = wx && wx.temp < 24;
      if (cold && !s.sick) s.risk = (s.risk || 0) + Math.min(h, s.wet / 2) * 0.5;
      s.wet = Math.max(0, s.wet - h / (cold ? 0.5 : 0.08));
      if (s.wet < 0.02) s.wet = 0;
    } // wet from a storm: dries in five minutes in a warm room, in a cold one it takes half an hour and can cause illness
    if (wx && !s.sick) {
      s.risk = (s.risk || 0) + (wx.risk * (b.health < 70 ? 2 : 1) * h) / 24;
      if (s.risk >= fate(s)) {
        s.risk = 0;
        s.falls = (s.falls || 0) + 1;
        b.health = Math.max(30, b.health - 25);
        s.sick = { since: t, dose: 0, next: t, by: 'weather' };
      }
    }
    if (!s.sick && b.health < 42) s.sick = { since: t, dose: 0, next: t, by: cause(s) };
    // a full day at the lowest health without food or medicine: it really dies
    if (b.health > FLOOR + 0.5) s.low = 0;
    else if (!s.low) s.low = t;
    else if (t - s.low >= LAST) {
      s.dead = t;
      s.cause = (s.sick && s.sick.by) || cause(s);
      return;
    }
    s.fat += (lerp(0.82, 1.05, clamp(b.food / 70, 0, 1)) - s.fat) * Math.min(1, 0.03 * h);
    if (!sit && (t - s.last > 20 * H || b.food < 8)) s.trust = Math.max(s.peak * 0.5, s.trust - 0.3 * h); // long absence or great hunger slowly lowers trust, but never to zero
  }

  // ---------- Trust: each action has a daily limit, so a bond takes time ----------
  const CAP = { food: 1.8, scratch: 2.8, hand: 2.4, care: 1.2, listen: 1.4 };
  function bond(s, kind, n) {
    if (n > 0 && s.cage && s.cage.sit > s.at) return 0; // trust does not grow while a sitter is paid
    if (n < 0) {
      s.trust = clamp(s.trust + n);
      return n;
    }
    const had = s.day.t[kind] || 0,
      add = Math.min(n, Math.max(0, CAP[kind] - had));
    s.day.t[kind] = had + add;
    s.trust = clamp(s.trust + add);
    s.peak = Math.max(s.peak, s.trust);
    return add;
  }
  const add = (s, o) => {
    for (const k in o) if (k in s.bar) s.bar[k] = clamp(s.bar[k] + o[k], k === 'health' ? FLOOR : 0);
  };
  const note = (s, id, now) => {
    if (s.log.some((l) => l[1] === id)) return false;
    s.log.push([now, id]);
    return true;
  };

  // what it wants now, most urgent first: [what, strength 0-1]
  function wants(s, c, now) {
    if (!s.hatched) return [];
    const b = s.bar,
      g = grow(s, now),
      l = [],
      put = (k, v) => {
        if (v > 0.02) l.push([k, clamp(v, 0, 1)]);
      };
    if (s.sick) put('sick', now >= s.sick.next ? 1 : 0.3);
    if (asleep(s, now)) return l;
    if (g < ROOST) {
      put('food', (50 - b.food) / 34);
      put('tray', (44 - b.clean) / 34);
      put('love', (42 - b.mood) / 40);
      return l.sort((x, y) => y[1] - x[1]);
    }
    put('food', c.food.left > 3 ? 0 : (78 - b.food) / 50 + 0.06);
    put('water', c.water.left > 3 ? (murky(c, now) > 0.6 ? 0.5 : 0) : (80 - b.water) / 50 + 0.06);
    put('tray', (grime(c) - 46) / 60);
    put('bath', (52 - b.clean) / 40);
    put('love', (48 - b.mood) / 44);
    put('play', (44 - b.fun) / 44);
    put('sleep', (24 - b.energy) / 24);
    return l.sort((x, y) => y[1] - x[1]);
  }

  // counts days of full care. GIFTS only remains to know what old saves received
  const NEED = (s) => (s.hatched ? { feed: 2, clean: 1, love: 1 } : { turn: 2, water: 1, look: 1 });
  function care(s, kind) {
    s.day.care[kind] = (s.day.care[kind] || 0) + 1;
    const n = NEED(s);
    if (s.day.done || !Object.keys(n).every((k) => (s.day.care[k] || 0) >= n[k])) return null;
    s.day.done = true;
    s.good++;
    return null; // decorations are now sold in the shop
  }

  function feed(s, id, now) {
    const m = MENU[id],
      g = grow(s, now);
    if (s.bar.food > 93 && !m.treat) return { full: true };
    if (m.treat && s.day.treats >= 3) return { stop: true };
    const need = s.bar.food < 55,
      fav = s.fav.food === id;
    if (m.treat) s.day.treats++;
    ate(s, id, now);
    add(s, { food: m.food, mood: m.mood * (fav ? 2 : 1), health: m.health * 0.5 });
    bond(s, 'food', (need ? 1 : 0.4) + (fav ? 0.5 : 0));
    note(s, 'food', now);
    if (fav) note(s, 'fav', now);
    return { fav, chick: g < 0.55, gift: care(s, 'feed') };
  }
  function clean(s, now) {
    add(s, { clean: 70, mood: 5 });
    bond(s, 'care', 1);
    return { gift: care(s, 'clean') };
  }
  function dose(s, now) {
    const k = s.sick;
    if (!k || now < k.next) return { wait: k ? k.next - now : 0 };
    k.dose++;
    k.next = now + 4 * H;
    add(s, { health: 17 });
    bond(s, 'care', 0.8);
    if (k.dose >= 3) {
      s.sick = null;
      s.why = {};
      s.bar.health = Math.max(s.bar.health, 72);
      note(s, 'well', now);
      return { cured: true };
    }
    return { left: 3 - k.dose };
  }
  function turn(s, now) {
    const e = s.egg,
      soon = now - e.turn < 45 * 6e4 && e.turns;
    e.turn = now;
    if (soon) return { soon: true };
    e.turns++;
    return { gift: care(s, 'turn') };
  }
  function hatch(s, now) {
    const q = s.egg.n ? s.egg.sum / s.egg.n : 0.6;
    s.hatched = now;
    s.at = now;
    s.last = now;
    s.up = now + FIRST;
    s.bar = { food: 38, water: 80, energy: 70, mood: 70, fun: 70, clean: 96, health: Math.round(78 + 18 * q) };
    s.trust = s.peak = 5 + 7 * q;
    s.day = { key: dayKey(now), t: {}, care: {}, done: s.day.done && s.day.key === dayKey(now), treats: 0 };
    note(s, 'hatch', now);
    s.wts = [[now, +weight(s, now).toFixed(1)]];
    if (s.moult) s.moult.next = now + 10 * DAY;
    return q;
  }

  // ---------- Pairs and chicks ----------
  const MATE = 52 * DAY,
    ripe = (s, now) => !!s.hatched && now - s.hatched >= MATE; // can have a partner from day 52, one bird year
  // Moody period: once in each bird year, first on day 52, for 3 days, then about every 52 days, up to 4 days earlier or later by the bird's own number. 0-1, it comes and goes over 6 hours
  // It only changes behaviour: the bird guards the cup and accepts shorter scratches, but always warns first. Never use it for coins or health
  const MOOD = 3,
    turnAt = (s, n) => 52 * n + (n > 1 ? (seeded(s.seed * 53 + n * 7717)() - 0.5) * 8 : 0);
  const moody = (s, now) => {
    if (!ripe(s, now)) return 0;
    const d = (now - s.hatched) / DAY,
      n = Math.round(d / 52);
    for (const k of [n - 1, n])
      if (k > 0) {
        const x = d - turnAt(s, k);
        if (x >= 0 && x < MOOD) return smooth(0, 0.25, x) * smooth(MOOD, MOOD - 0.25, x);
      }
    return 0;
  };
  // brings up food for the player: a grown, very close, healthy and well-fed bird, at most every 3 days
  const courts = (s, now) =>
    ripe(s, now) &&
    s.trust >= 85 &&
    !s.sick &&
    !s.low &&
    s.bar.food > 40 &&
    s.bar.health > 60 &&
    now - (s.crop || 0) > 3 * DAY;
  const related = (a, b) =>
    a.id === b.id ||
    !!(a.kin && a.kin.includes(b.id)) ||
    !!(b.kin && b.kin.includes(a.id)) ||
    !!(a.kin && b.kin && a.kin.some((k) => b.kin.includes(k)));
  const seeded = (n) => {
    let a = n >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  // three birds that need a home today, of the other sex than the chosen bird
  function strangers(s, now) {
    const k = dayKey(now),
      R = seeded([...k].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, s.seed)),
      w = ODDS.map((o) => o[0])
        .sort(() => R() - 0.5)
        .slice(0, 3);
    return w.map((want) => founder(R, { want, sex: s.genes.sex === 'M' ? 'F' : 'M' }));
  }
  function welcome(F, s, genes, name, now) {
    const b = fresh(now);
    Object.assign(b, {
      id: F.nid++,
      genes,
      skin: looks(genes),
      name,
      hatched: now - 58 * DAY,
      born: now - 61 * DAY,
      came: now,
      trust: 9,
      peak: 9,
      sexed: true,
      wts: [],
      log: [[now, 'home']],
      moult: { n: 1, pins: 0, next: now + 20 * DAY },
    });
    b.wts.push([now, +weight(b, now).toFixed(1)]);
    F.birds.push(b);
    F.pair = { a: s.id, b: b.id, bond: 6, at: now, box: 0, lay: 0, rest: 0, n: 0 };
    return b;
  }
  function pairStep(F, now, R = Math.random) {
    const p = F.pair;
    if (!p) return null;
    const a = F.birds.find((x) => x.id === p.a),
      b = F.birds.find((x) => x.id === p.b);
    if (!a || !b) {
      F.pair = null;
      return null;
    }
    if (now < p.at) return null;
    const h = Math.min(1080, (now - p.at) / H),
      ok = a.bar.mood > 30 && b.bar.mood > 30 && !a.sick && !b.sick;
    p.at = now;
    p.bond = clamp(p.bond + (ok ? 0.9 : -0.3) * h);
    if (p.box && !p.lay && p.bond >= 60) p.lay = now + 18 * H;
    if (!p.lay || now < p.lay || F.birds.length >= MAX) return null;
    const dad = a.genes.sex === 'M' ? a : b,
      mum = dad === a ? b : a,
      n = Math.min(MAX - F.birds.length, R() < 0.5 ? 2 : 3),
      out = [];
    for (let i = 0; i < n; i++) {
      const e = fresh(now, R);
      e.id = F.nid++;
      e.genes = cross(dad.genes, mum.genes, R);
      e.skin = looks(e.genes);
      e.kin = [dad.id, mum.id];
      e.egg.dial = 37.5;
      e.egg.hum = 56;
      F.birds.push(e);
      out.push(e);
    }
    Object.assign(p, { lay: 0, box: 0, rest: now + 14 * DAY, n: p.n + 1 });
    return out;
  }
  const rehome = (F, id, now) => {
    const i = F.birds.findIndex((b) => b.id === id),
      b = F.birds[i],
      keep = F.birds[F.cur];
    F.homes.push({ name: b.name, skin: b.skin, t: now });
    F.birds.splice(i, 1);
    F.cur = Math.max(0, F.birds.indexOf(keep));
    if (F.pair && (F.pair.a === id || F.pair.b === id)) F.pair = null;
  };
  // The next weather illness comes when the collected risk reaches this number, 1 on average. It belongs to the bird, so reopening the game changes nothing
  const fate = (s) => clamp(-Math.log(1 - seeded(s.seed * 31 + (s.falls || 0) * 9973)()), 0.2, 3);
  const fading = (s, now) => (s.low && !s.dead ? Math.max(0, s.low + LAST - now) : 0); // how much time is left to help
  // the player returns: how long they were away, and whether it is a usual time
  function visit(s, now) {
    const gap = now - s.last,
      h = new Date(now).getHours(),
      usual = s.visits > 8 && s.hours[h] / s.visits > 0.12;
    if (gap > 20 * 6e4 || !s.visits) {
      s.hours[h]++;
      s.visits++;
    }
    s.last = Math.max(s.last, now);
    return { gap, usual };
  }
  function sample(g, skin, now) {
    const s = fresh(now, () => 0.5);
    Object.assign(s, {
      demo: 1,
      skin,
      genes: founder(Math.random, { want: skin }),
      hatched: now - (g <= 1 ? g * GROW : g >= 1.3 ? 60 * DAY : (1 + ((g - 1) / 0.3) * 3) * GROW),
      trust: 82,
      peak: 82,
      name: tr('ตัวอย่าง', 'Sample'),
      seed: 7,
      good: 8,
      sexed: true,
      tricks: { step: 100, recall: 100, spin: 100, wave: 40, basket: 100 },
      moult: { n: 1, pins: 0, next: now + 90 * DAY },
    });
    s.bar = { food: 66, water: 60, energy: 92, mood: 70, fun: 58, clean: 46, health: 97 };
    return s;
  }

  return {
    FLOOR,
    LAST,
    fading,
    SWEET,
    treats,
    diet,
    cause,
    FIRST,
    PARTS,
    FULL,
    shown,
    H,
    DAY,
    EGG,
    GROW,
    ROOST,
    cage,
    eat,
    sip,
    fillFood,
    fillWater,
    wipe,
    grime,
    stale,
    murky,
    wants,
    SKIN,
    SPOTS,
    MENU,
    GIFTS,
    STAGE,
    BOND,
    CAP,
    clamp,
    smooth,
    lerp,
    pickLabel,
    hourOf,
    dayKey,
    isNight,
    asleep,
    looks,
    founder,
    fresh,
    age,
    grow,
    weight,
    temp,
    eggP,
    eggOk,
    advance,
    bond,
    add,
    note,
    care,
    NEED,
    feed,
    clean,
    dose,
    turn,
    hatch,
    visit,
    sample,
    MAX,
    flock,
    upgrade,
    splits,
    odds,
    cross,
    MATE,
    ripe,
    MOOD,
    moody,
    courts,
    inborn,
    persona,
    nudge,
    wish,
    HAUNTS,
    related,
    strangers,
    welcome,
    pairStep,
    rehome,
    know,
    stamp,
    foreign,
    tide,
  };
})();
if (typeof module !== 'undefined') module.exports = Life;
