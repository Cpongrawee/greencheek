// node test/sky.test.js: weather, room temperature, effect on the bird, and illness from weather
const L = require('../js/life.js'),
  W = require('../js/work.js'),
  S = require('../js/sky.js'),
  assert = require('assert'),
  { H, DAY } = L,
  t0 = new Date(2027, 0, 10, 9).getTime(),
  ok = (x) => console.log(x + ': pass');
const home = (seed = 5, since = t0 - 30 * DAY) => ({
  seed,
  since,
  heat: 0,
  fan: 0,
  mist: 0,
  cover: 0,
  own: { heat: 1, fan: 1, mist: 1, cover: 1 },
});
{
  // share of each weather, a mild first week, and a continuous temperature curve
  const n = {};
  let far = 0;
  for (let s = 1; s < 60; s++) {
    const r = home(s * 1013);
    for (let d = 0; d < 100; d++) {
      const k = S.kind(r, S.day(t0) + d);
      n[k] = (n[k] || 0) + 1;
    }
    for (let h = 0; h < 24 * 20; h++)
      far = Math.max(far, Math.abs(S.outside(r, t0 + h * H) - S.outside(r, t0 + (h + 1) * H)));
  }
  console.log(
    'weather',
    Object.entries(n)
      .map(([k, v]) => `${k} ${(v / 59).toFixed(0)}%`)
      .join(' '),
    '| fastest change',
    far.toFixed(1),
    '° per hour',
  );
  assert(Object.keys(n).length === 7 && far < 6);
  const r = home(9, t0);
  for (let d = 0; d < 7; d++) assert(['mild', 'warm'].includes(S.kind(r, S.day(t0) + d)));
  ok('weather');
}
{
  // every weather must have settings that are safe all day, and the free equipment cannot handle snow
  for (const k in S.KIND) {
    const r = home();
    r.pin = {};
    for (let d = -1; d < 3; d++) r.pin[S.day(t0) + d] = k;
    const good = [];
    for (let a = 0; a <= 6; a++)
      for (let f = 0; f <= 4; f++)
        for (let c = 0; c < 2; c++)
          for (let m = 0; m < 4; m++) {
            Object.assign(r, { heat: a, fan: f, cover: c, mist: m });
            if (S.ahead(r, t0).every((x) => !x.bad) && !S.room(r, t0).dry && !S.room(r, t0).damp)
              good.push([a, f, m, c]);
          }
    console.log(`${k}: ${good.length} settings stay safe all day, for example heat ${good[0]}`);
    assert(good.length);
  }
  const r = home();
  r.own = {};
  assert(S.set(r, 'heat', 9) === 2 && S.set(r, 'fan', 9) === 1 && S.set(r, 'mist', 1) === 0);
  ok('equipment');
}
const bird = (age) => {
    const b = L.fresh(t0 - 3 * DAY - age * DAY, () => 0.4),
      f = L.flock(b);
    b.hatched = t0 - age * DAY;
    b.at = b.last = t0;
    L.upgrade(f, t0);
    W.setup(f, t0);
    f.room = home();
    f.cage = L.cage(t0);
    return f;
  },
  keep = (f, t) => {
    const b = f.birds[0];
    W.brief(f, t);
    Object.assign(b.bar, { food: 80, water: 80, clean: 80, mood: 70, fun: 70 });
    b.menu = { plate: t, greens: t };
    f.cage.poop = 0;
    L.advance(b, t, f.cage, S.effect(f.room));
  };
{
  // snow without heating: ill from cold. With heating: fine. A chick in the nest is not affected
  const snow = (f) => {
    f.room.pin = {};
    for (let d = -1; d < 9; d++) f.room.pin[S.day(t0) + d] = 'snow';
    f.birds[0].seed = 3;
    return f;
  };
  const f = snow(bird(12)),
    b = f.birds[0];
  let h = 0;
  while (!b.sick && h < 200) keep(f, t0 + ++h * H);
  console.log(`snow without heating: ill in ${h} hours because of ${b.sick.by}`);
  assert(h > 12 && h < 90);
  const g = snow(bird(12));
  Object.assign(g.room, { heat: 5, mist: 2 });
  for (let i = 1; i < 72; i++) keep(g, t0 + i * H);
  assert(g.birds[0].bar.health > 70);
  const c = snow(bird(3));
  for (let i = 1; i < 48; i++) keep(c, t0 + i * H);
  assert(!c.birds[0].sick && c.birds[0].bar.health > 90);
  ok('cold');
}
{
  // random illness: about once a month in a good room, more often in a bad one, and the same however often the game is opened
  const falls = (seed, mild, step) => {
    const f = bird(12),
      b = f.birds[0];
    b.seed = seed;
    f.room.seed = seed;
    f.room.pin = {};
    for (let d = -1; d < 125; d++) f.room.pin[S.day(t0) + d] = mild ? 'mild' : 'storm';
    let n = 0;
    for (let t = t0 + step * H; t < t0 + 120 * DAY; t += step * H) {
      keep(f, t);
      if (b.sick) {
        n++;
        b.sick = null;
        b.bar.health = 90;
      }
    }
    return n;
  };
  let a = 0,
    z = 0;
  for (let s = 1; s <= 24; s++) {
    a += falls(s * 77, true, 12);
    z += falls(s * 77, false, 12);
  }
  console.log(
    `illnesses per month: good room ${(a / 24 / 4).toFixed(2)}, storms without the rain cover ${(z / 24 / 4).toFixed(2)}`,
  );
  assert(a / 96 > 0.5 && a / 96 < 1.4 && z > a * 1.8);
  const p = bird(12),
    q = bird(12);
  q.room = JSON.parse(JSON.stringify(p.room));
  L.advance(p.birds[0], t0 + 20 * H, null, S.effect(p.room));
  for (let i = 1; i <= 20; i++) L.advance(q.birds[0], t0 + i * H, null, S.effect(q.room));
  assert(
    Math.abs(p.birds[0].risk - q.birds[0].risk) < 1e-6 &&
      Math.abs(p.birds[0].bar.health - q.birds[0].bar.health) < 1e-6,
  );
  ok('illness from weather');
}
{
  // buying equipment and decorations, and the work summary
  const f = bird(12);
  f.room.own = {};
  assert(!S.buy(f, 'heat'));
  f.work.coins = 260;
  assert(S.buy(f, 'heat') && !S.buy(f, 'heat') && f.work.coins === 160 && S.cap(f.room, 'heat') === 6);
  assert(
    W.decorate(f.work, 'toy', 1) &&
      !W.decorate(f.work, 'toy', 1) &&
      !W.decorate(f.work, 'light', 1) &&
      f.work.coins === 110 &&
      W.owns(f.work, 'toy', 1) &&
      W.owns(f.work, 'perch', 0),
  );
  const o = L.flock(L.fresh(t0));
  o.good = 3;
  delete o.work;
  W.setup(o, t0);
  assert.deepStrictEqual(o.work.deco, ['toy1', 'bloom1', 'perch1']);
  delete o.work.deco;
  W.setup(o, t0);
  assert(o.work.deco.length === 3);
  const w = f.work;
  w.log = [
    [t0, 'อ่าน', 1, 30],
    [t0 - 2 * H, 'อ่าน', 1, 30],
    [t0 - 3 * DAY, '', 1, 30],
    [t0, 'อ่าน', 0, 12],
    [t0 - 20 * DAY, 'เขียน', 1, 30],
  ];
  const x = W.tally(w, W.day0(t0, -6), W.day0(t0, 1));
  assert(x.min === 102 && x.by[0][0] === 'อ่าน' && W.tally(w, W.day0(t0, -29), W.day0(t0, 1)).min === 132);
  ok('shop and work summary');
}
console.log('all passed');
