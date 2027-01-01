// node test/trip.test.js: rules for trips: who can go, where, finds, seeds, garden, wet birds, and saves from two devices
const L = require('../js/life.js'),
  W = require('../js/work.js'),
  S = require('../js/sky.js'),
  T = require('../js/trip.js'),
  assert = require('assert'),
  { H, DAY } = L,
  MIN = 6e4;
let seed = 7;
const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  t0 = new Date(2027, 0, 12, 9).getTime(),
  ok = (x) => console.log(x + ': pass'),
  copy = (x) => JSON.parse(JSON.stringify(x));
const house = (age = 12, bar = {}) => {
  const b = L.fresh(t0 - 3 * DAY - age * DAY, R),
    f = L.flock(b);
  f.begun = true;
  b.name = 'มะม่วง';
  b.hatched = t0 - age * DAY;
  b.at = b.last = t0;
  b.trust = b.peak = 80;
  L.upgrade(f, t0);
  W.setup(f, t0);
  Object.assign(b.bar, { food: 80, water: 80, energy: 90, mood: 75, fun: 60, clean: 80, health: 95 }, bar);
  S.setup(f, t0 - 30 * DAY);
  T.setup(f, t0);
  f.cage = L.cage(t0);
  return f;
};
const go = (f, t, storm = false) => {
  const b = f.birds[0],
    r = W.start(f.work, t, '');
  T.leave(f, b, r, storm, R);
  W.settle(f.work, t + 30 * MIN);
  const l = f.work.back;
  f.work.back = [];
  assert(l.length === 1);
  f.work.run = null;
  return T.land(f, l[0], t + 30 * MIN);
};
{
  // who can go
  const why = (o, t = t0, f = house()) => {
      Object.assign(f.birds[0], o);
      return T.why(f, f.birds[0], t);
    },
    at = (h, m = 0) => new Date(2027, 0, 12, h, m).getTime();
  assert(
    why({}) === '' &&
      why({ hatched: 0 }) === 'egg' &&
      why({ hatched: t0 - 6.9 * DAY }) === 'young' &&
      why({ sick: {} }) === 'sick' &&
      why({ wet: 0.8 }) === 'wet',
  );
  assert(
    why({}, at(20, 29)) === '' &&
      why({}, at(20, 31)) === 'night' &&
      why({}, at(6)) === 'night' &&
      why({}, at(7)) === '',
  );
  assert(
    T.why(house(12, { energy: 20 }), house(12, { energy: 20 }).birds[0], t0) === 'tired' &&
      T.why(house(), house(12, { food: 10 }).birds[0], t0) === 'hungry',
  );
  const f = house();
  f.trip.home = L.dayKey(t0);
  assert(why({}, t0, f) === 'home' && T.why(f, f.birds[0], t0 + DAY) === '');
  ok('who can go');
  const y = house(5),
    r = W.start(y.work, t0, '');
  assert(!T.leave(y, y.birds[0], r, false, R).length && !r.trips);
  W.settle(y.work, t0 + 30 * MIN);
  assert(T.land(y, y.work.back[0], t0 + 30 * MIN) === null && y.trip.owed === 1 && y.work.coins === 10);
  ok('a bird that cannot fly: work still earns coins and counts towards seeds');
}
{
  // choosing a place: brave birds go far, storms keep them near, closed places are never used
  const far = (o, storm) => {
    const f = house(12, o),
      b = f.birds[0];
    b.trips.n = 200;
    if (o.trust) b.trust = o.trust;
    let a = 0;
    for (let i = 0; i < 40; i++) {
      b.seed = i * 977;
      a += T.odds(b, storm, T.PLACES).reduce((s, x, k) => s + x[1] * k, 0) / 40;
    }
    return a;
  };
  const good = far({}, false),
    wind = far({}, true),
    poor = far({ energy: 60, trust: 20, mood: 25, health: 55 }, false);
  console.log(`average distance: good care ${good.toFixed(2)}, storm ${wind.toFixed(2)}, poor care ${poor.toFixed(2)}`);
  assert(good > wind + 0.6 && good > poor + 1);
  const f = house(),
    b = f.birds[0];
  assert.deepStrictEqual(
    T.open(b).map((p) => p.id),
    ['yard'],
  );
  b.trips.n = 10;
  assert.deepStrictEqual(
    T.open(b).map((p) => p.id),
    ['yard', 'orchard'],
  );
  b.trips.n = 500;
  assert(T.open(b).length === T.LIVE);
  ok('where it goes');
  {
    const m = T.place('mountain'),
      c = (n) => T.cost({ trips: { n } }, m);
    assert(c(0) === 30 && c(60) === 24 && Math.abs(c(120) - 18) < 1e-9 && c(900) === c(120));
  }
  const g = house(),
    q = g.birds[0];
  q.trips.n = 24;
  assert(T.open(q).length === 2);
  const l = go(g, t0);
  assert.deepStrictEqual(g.trip.far, [[q.id, 'river']]);
  assert(l[2] !== 'river' && T.open(q).length === 3 && T.seen(g).length === 1); // trip 25 opens the river
  const A = Object.values(T.FINDS),
    ids = A.flat().map((x) => x[0]),
    src = require('fs').readFileSync(__dirname + '/../js/album.js', 'utf8');
  assert(
    new Set(ids).size === ids.length &&
      A.every((x) => x.length === 12 && [7, 3, 2].every((n, k) => x.filter((y) => y[2] === k).length === n)),
  );
  for (const id of ids) assert(new RegExp(`\\b${id}:\\s`).test(src), 'ไม่มีภาพวาด ' + id);
  for (const p of T.PLACES.slice(0, T.LIVE)) {
    assert(T.LINES[p.id].length === 5 && T.TALES[p.id].length === 4);
    for (let i = 1; i <= T.PICS; i++)
      assert(require('fs').existsSync(`${__dirname}/../img/trip-${p.id}${i}.webp`), p.id + i);
  }
  ok('every place has its finds, pictures and lines');
}
{
  // finds: right shares, never more than ten trips without a seed, and reopening does not change the result
  const f = house(),
    b = f.birds[0],
    n = { c: 0, u: 0, r: 0, seed: 0, tale: 0 };
  let gap = 0,
    worst = 0,
    N = 6000;
  b.trips.n = 10;
  for (let i = 0; i < N; i++) {
    b.bar.energy = 90;
    b.wet = 0;
    const x = go(f, t0 + (i % 600) * MIN + ((i / 600) | 0) * DAY),
      id = x[5];
    gap++;
    if (id === 'seed') {
      n.seed++;
      worst = Math.max(worst, gap);
      gap = 0;
      f.trip.seeds = [];
    } else if (!id) n.tale++;
    else n['cur'[T.find(id)[2]]]++;
    assert(T.line(f, x).includes('มะม่วง') && !T.line(f, x).includes('{'));
  }
  console.log(
    'per hundred trips',
    Object.entries(n)
      .map(([k, v]) => `${k} ${((v / N) * 100).toFixed(1)}`)
      .join(' '),
    '| longest gap between seeds',
    worst,
    'trips',
  );
  assert(
    worst <= 10 &&
      n.u / N > 0.16 &&
      n.u / N < 0.23 &&
      n.r / N > 0.025 &&
      n.r / N < 0.042 &&
      Object.keys(f.trip.got).length === 60 &&
      f.trip.rows.length === 1000,
  );
  const a = house(),
    r = W.start(a.work, t0, '');
  T.leave(a, a.birds[0], r, false, R);
  W.settle(a.work, t0 + 30 * MIN);
  const z = copy(a);
  assert.deepStrictEqual(T.land(a, a.work.back[0], t0 + 30 * MIN), T.land(z, z.work.back[0], t0 + 5 * H));
  ok('finds');
  const size = JSON.stringify(f.trip).length;
  console.log(`trip data at its largest: ${(size / 1024).toFixed(0)} KB`);
  assert(size < 90e3);
}
{
  // long sessions: every 30 minutes is one trip, the same as several short sessions
  const long = (f, t, min, storm = false, cut = min) => {
      const b = f.birds[0],
        r = W.start(f.work, t, '', min);
      const l = T.leave(f, b, r, storm, R);
      if (cut < min) W.stop(f.work, t + cut * MIN);
      else W.settle(f.work, t + min * MIN);
      const k = f.work.back || [];
      f.work.back = [];
      f.work.run = null;
      return [l, k.map((x) => T.land(f, x, t + cut * MIN))];
    },
    at = (h, m = 0) => new Date(2027, 0, 12, h, m).getTime(),
    fit = (o) => {
      const f = house(12, o);
      f.birds[0].at = f.birds[0].last = 0;
      return f;
    };
  const start = (h, m, o) => {
    const f = house(12, o),
      b = f.birds[0];
    b.at = b.last = at(h, m);
    f.cage = L.cage(at(h, m));
    return f;
  };
  for (const [min, n] of [
    [30, 1],
    [45, 1],
    [60, 2],
    [90, 3],
    [120, 4],
  ]) {
    const f = house(),
      [l, rows] = long(f, t0, min);
    assert(
      l.length === n &&
        rows.length === n &&
        rows.every(Boolean) &&
        f.birds[0].trips.n === n &&
        f.trip.n === n &&
        f.trip.news.length === n &&
        new Set(rows.map((x) => x[0])).size === n,
      [min, l.length],
    );
    assert.deepStrictEqual(
      rows.map((x) => x[0]),
      [...Array(n)].map((_, i) => t0 + (i + 1) * 30 * MIN),
    );
  }
  ok('number of trips by length');
  {
    const was = house(),
      snap = JSON.stringify([was.birds[0], was.cage]),
      r = W.start(was.work, t0, '', 120);
    T.leave(was, was.birds[0], r, false, R);
    assert(JSON.stringify([was.birds[0], was.cage]) === snap);
    ok('decided in advance without touching the real bird');
  }
  {
    const f = house(),
      b = f.birds[0];
    for (const k of ['decor', 'cage']) {
      const v = b[k] || f[k];
      delete b[k];
      Object.defineProperty(b, k, { configurable: true, get: () => v });
    }
    assert(T.leave(f, b, W.start(f.work, t0, '', 120), false, R).length === 4);
    ok('things attached to the bird, as in the real game');
  }
  {
    const [l, rows] = long(house(), t0, 120, false, 95);
    assert(l.length === 4 && rows.length === 3 && rows.every(Boolean));
    const f = house(),
      [, none] = long(f, t0, 120, false, 20);
    assert(!none.length && f.birds[0].trips.n === 0 && f.trip.owed === 0);
    ok('stopped early: finished trips are kept');
  }
  {
    const n = (h, m, min) =>
      T.leave(...((f) => [f, f.birds[0], W.start(f.work, at(h, m), '', min), false, R])(start(h, m))).map((x) => x.i);
    assert.deepStrictEqual(n(19, 45, 120), [0, 1]);
    assert.deepStrictEqual(n(20, 29, 120), [0]);
    assert.deepStrictEqual(n(20, 31, 120), []);
    assert.deepStrictEqual(n(6, 20, 120), [2, 3]);
    assert(
      T.slots(at(19, 45), 120) === 2 &&
        T.slots(at(10), 120) === 4 &&
        T.slots(at(10), 45) === 1 &&
        T.slots(at(20, 31), 120) === 0 &&
        T.slots(at(6, 20), 120, 1) === 2,
    );
    ok('before 9 pm and before 7 am');
  }
  {
    const f = start(9, 0, { energy: 36 }),
      [l, rows] = long(f, at(9), 120);
    assert(
      l.length === 2 &&
        rows.length === 4 &&
        rows.filter(Boolean).length === 2 &&
        f.trip.owed <= 4 &&
        f.birds[0].bar.energy >= 13,
      [l.length, f.birds[0].bar.energy],
    );
    const h = start(9, 0, { food: 23 });
    h.cage.food.left = 0;
    assert(T.leave(h, h.birds[0], W.start(h.work, at(9), '', 120), false, R).length === 1);
    ok('stays home when tired or hungry');
  }
  {
    const cold = () => ({ k: 'cold', n: 0, risk: 0, temp: 19 }),
      f = start(9, 0),
      r = W.start(f.work, at(9), '', 120),
      l = T.leave(f, f.birds[0], r, true, R, cold).map((x) => x.i);
    assert.deepStrictEqual(l, [0, 2]);
    const g = start(9, 0),
      s = W.start(g.work, at(9), '', 120),
      k = T.leave(g, g.birds[0], s, (t) => t > at(9, 50), R);
    assert.deepStrictEqual(
      k.map((x) => x.storm),
      [0, 0, 1].slice(0, k.length),
    );
    ok('storm: a wet bird rests for one half hour');
  }
  {
    // fair: one session of 120 minutes and four of 30 give about the same
    const sum = (many) => {
        let n = 0,
          c = 0;
        for (let i = 0; i < 400; i++) {
          const f = house();
          if (many)
            for (let k = 0; k < 4; k++) {
              const t = t0 + k * 30 * MIN;
              if (k) L.advance(f.birds[0], t, f.cage);
              n += long(f, t, 30)[1].filter((x) => x && x[5]).length;
            }
          else n += long(f, t0, 120)[1].filter((x) => x && x[5]).length;
          c += f.work.coins;
        }
        return [n / 400, c / 400];
      },
      [a, b] = [sum(false), sum(true)];
    console.log(
      `finds in 2 hours: one session ${a[0].toFixed(2)}, four sessions ${b[0].toFixed(2)}, coins ${a[1]} and ${b[1]}`,
    );
    assert(a[1] === 40 && b[1] === 40 && Math.abs(a[0] - b[0]) < 0.15);
    ok('long and short sessions are equally fair');
  }
  {
    const f = house(),
      r = (f.work.run = {
        kind: 'focus',
        at: t0,
        end: t0 + 30 * MIN,
        label: '',
        trip: { b: f.birds[0].id, to: 'yard', seed: 5, storm: 0, feel: 'hot' },
      });
    T.setup(f, t0);
    assert(!r.trip && r.trips.length === 1 && r.trips[0].i === 0);
    W.settle(f.work, t0 + 30 * MIN);
    assert(T.land(f, f.work.back[0], t0 + 30 * MIN) && f.work.coins === 10);
    ok('a session left from an earlier version');
  }
  {
    const a = house(),
      b = copy(a);
    long(a, t0, 120, false, 95);
    a.trip.news = a.trip.rows.map((r) => r[0]);
    const knew = new Set(b.work.log.map((l) => l[0]));
    assert(W.carry(a.work, b.work, t0 + 2 * H) === 1);
    const times = b.work.log.filter((l) => !knew.has(l[0])).flatMap(W.ends);
    assert(
      T.carry(a, b, times) === 3 &&
        T.carry(a, b, times) === 0 &&
        b.birds[0].trips.n === 3 &&
        b.trip.news.length === 3 &&
        b.work.coins === 30,
    );
    assert.deepStrictEqual(b.trip.rows, a.trip.rows);
    ok('a long session from another device');
  }
}
{
  // energy and wetness: dries fast in a warm room, may fall ill in a cold one, and never loses health directly
  const f = house(),
    b = f.birds[0];
  go(f, t0);
  assert(Math.abs(b.bar.energy - 82) < 0.01 && !b.wet);
  const wet = (temp) => {
    const g = house(),
      q = g.birds[0];
    go(g, t0, true);
    assert(q.wet === 1 && q.bar.energy === 74 && q.bar.health === 95);
    q.at = t0;
    q.risk = 0;
    let m = 0;
    while (q.wet && m < 60) {
      m++;
      L.advance(q, t0 + m * MIN, g.cage, () => ({ k: 'cold', n: 0, risk: 0, temp }));
    }
    return [m, q.risk, q.bar.health];
  };
  const warm = wet(25),
    cold = wet(19);
  console.log(
    `dry in: warm room ${warm[0]} min, cold room ${cold[0]} min, added risk ${warm[1].toFixed(2)} and ${cold[1].toFixed(2)}`,
  );
  assert(
    warm[0] <= 6 && warm[1] === 0 && cold[0] >= 25 && cold[0] <= 35 && cold[1] > 0.1 && cold[1] < 0.3 && cold[2] >= 95,
  );
  ok('storm');
  const g = house(),
    r = W.start(g.work, t0, '');
  T.leave(g, g.birds[0], r, true, R);
  W.settle(g.work, t0 + 10 * H);
  T.land(g, g.work.back[0], t0 + 10 * H);
  assert(!g.birds[0].wet && g.birds[0].bar.energy === 90);
  ok('reopened after a long time');
}
{
  // garden and display frame
  const f = house();
  f.trip.seeds = ['sun', 'orchid'];
  assert(T.plant(f, t0) && T.plant(f, t0) && !T.plant(f, t0));
  const [a, o] = f.trip.plants;
  assert(
    T.stage(a, t0) === 0 &&
      T.stage(a, t0 + 1.1 * DAY) === 1 &&
      T.stage(a, t0 + 3.1 * DAY) === 2 &&
      T.bloom(a, t0 + 5 * DAY) &&
      !T.bloom(o, t0 + 5 * DAY),
  );
  for (const k of ['leaf', 'snail', 'peg', 'key']) f.trip.got[k] = [t0, 1, 1];
  assert(!T.display(f, 'marble'));
  ['leaf', 'snail', 'peg', 'key'].forEach((k) => T.display(f, k));
  assert.deepStrictEqual(f.trip.show, ['snail', 'peg', 'key']);
  assert(!T.display(f, 'peg') && f.trip.show.length === 2);
  ok('garden and frame');
}
{
  // the bird dies: finds stay, a new egg starts from zero, and old saves without trips open
  const f = house(),
    b = f.birds[0];
  go(f, t0);
  const had = copy(f.trip.rows);
  b.dead = t0 + H;
  b.cause = 'food';
  W.bury(f, b.id, t0 + H);
  T.setup(f, t0 + H);
  assert.deepStrictEqual(f.trip.rows, had);
  assert(T.line(f, f.trip.rows[0]).includes('มะม่วง'));
  f.work.coins = 480;
  const e = W.egg(f, t0 + 2 * H, R);
  assert(T.open(e).length === 1 && T.why(f, e, t0) === 'egg');
  const o = house();
  delete o.trip;
  delete o.birds[0].trips;
  o.work.log = [...Array(4)].map((_, i) => [t0 - i * H, '', 1, 30]);
  T.setup(o, t0);
  assert(o.trip.owed === 4 && o.birds[0].trips.n === 0);
  ok('death and old saves');
}
{
  // two devices: trips finished on one move with the session, once
  const a = house(),
    b = copy(a);
  go(a, t0);
  const knew = new Set(b.work.log.map((l) => l[0]));
  assert(W.carry(a.work, b.work, t0 + 31 * MIN) === 1);
  const times = b.work.log.filter((l) => !knew.has(l[0])).map((l) => l[0]);
  assert(T.carry(a, b, times) === 1 && T.carry(a, b, times) === 0);
  assert.deepStrictEqual(b.trip.rows, a.trip.rows);
  assert(b.birds[0].trips.n === 1 && b.trip.news.length === 1);
  ok('two devices');
}
{
  // the clock was wrong: trips and plants dated in the future move back
  const f = house();
  L.tide(f, t0 + 3 * DAY);
  f.birds.forEach((b) => L.advance(b, t0 + 3 * DAY, f.cage));
  f.birds[0].dead = 0;
  f.birds[0].sick = null;
  f.birds[0].low = 0;
  Object.assign(f.birds[0].bar, { food: 80, water: 80, energy: 90 });
  go(f, t0 + 3 * DAY);
  f.trip.seeds = ['sun'];
  T.plant(f, t0 + 3 * DAY + H);
  assert(L.tide(f, t0 + H));
  assert(
    f.trip.rows[0][0] <= t0 + 2 * H &&
      f.trip.plants[0][1] <= t0 + 2 * H &&
      f.birds[0].trips.n === 1 &&
      f.trip.news[0] === f.trip.rows[0][0],
  );
  ok('wrong clock');
}
{
  // photos and lines fit the sky and hour, and never repeat within a session
  const at = (h, m = 0) => new Date(2027, 0, 12, h, m).getTime(),
    seen = {};
  let same = 0,
    close = 0,
    n = 0;
  for (const [kind, code] of [
    ['mild', 0],
    ['storm', 1],
    ['snow', 2],
    ['cold', 3],
  ])
    for (const h of [9, 18])
      for (const to of T.PLACES.map((p) => p.id)) {
        const f = house(),
          b = f.birds[0],
          late = h >= T.DUSK,
          bad = new Set([...((code && T.FAIR[to]) || []), ...((late && T.DAYLIT[to]) || [])]);
        for (let i = 0; i < 120; i++) {
          const run = {
              at: at(h),
              end: at(h, 30) + i * 1000,
              trip: { i: 0, b: b.id, to, seed: i * 7919 + h, storm: code === 1 ? 1 : 0, sky: code, feel: 'hot' },
            },
            r = T.land(f, run, run.end),
            last = f.trip.rows.slice(-4, -1).filter((x) => !x[5] === !r[5]);
          assert(r[7] === code && T.line(f, r).includes('มะม่วง'), [kind, to, r]);
          if (r[5]) {
            assert(r[4] >= 10 || !bad.has(r[4]), `${kind} ${h}:00 ${T.line(f, r)}`);
            assert(r[4] < 10 || ((r[4] / 10) | 0) === (code || 4));
            if (last.some((x) => x[4] === r[4])) same++;
          } else if (code || late) assert(!/ผึ้ง/.test(T.line(f, r)));
          n++;
          seen[r[4]] = 1;
        }
      }
  assert(!same && [10, 20, 30, 40].every((k) => seen[k] && seen[k + 1] && seen[k + 2]), same);
  ok(`lines fit the sky in ${n} trips, no repeats within 4 trips in a row`);
  let twice = 0;
  for (const code of [0, 1, 2, 3])
    for (const h of [9, 18]) {
      const f = house(),
        b = f.birds[0];
      let day = [];
      for (let i = 0; i < 400; i++) {
        const to = T.PLACES[(i * 7 + ((i / 4) | 0)) % 5].id,
          end = at(h, 30) + i * 1000,
          r = T.land(
            f,
            { at: end - 30 * MIN, end, trip: { b: b.id, to, seed: i * 104729 + code, storm: 0, sky: code } },
            end,
          ),
          x = T.line(f, r);
        if (i % 4 === 0) day = [];
        if (r[5]) {
          if (day.includes(x)) twice++;
          day.push(x);
        }
      }
    }
  assert(!twice, twice);
  ok('four trips of one session to different places do not repeat a line either');
  const f = house(),
    k = ['snow', 'cold', 'storm', 'mild'].map(
      (x) => T.leave(house(), f.birds[0], W.start(f.work, t0, ''), () => x, R)[0],
    );
  assert.deepStrictEqual(
    k.map((x) => [x.sky, x.storm]),
    [
      [2, 0],
      [3, 0],
      [1, 1],
      [0, 0],
    ],
  );
  assert(
    T.line(house(), [t0, 1, 'yard', 0, 1, 'peg', 1.3, 0]) &&
      T.land(
        house(),
        { at: t0, end: t0 + 30 * MIN, trip: { b: 1, to: 'yard', seed: 3, storm: 1 } },
        t0 + 30 * MIN,
      )[7] === 1,
  );
  ok('the sky is stored with the trip, and sessions from earlier versions');
}
console.log('all passed');
