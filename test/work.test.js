// node test/work.test.js: focus sessions, coins, shop, sitter, death and opening old saves
const L = require('../js/life.js'),
  W = require('../js/work.js'),
  assert = require('assert'),
  { H, DAY } = L,
  MIN = 6e4;
let seed = 5;
const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  t0 = new Date(2027, 0, 4, 8, 0).getTime(),
  ok = (x) => console.log(x + ': pass');
const house = (age, now = t0) => {
  const b = L.fresh(now - 3 * DAY - age * DAY, R),
    f = L.flock(b);
  f.begun = true;
  b.hatched = now - age * DAY;
  b.at = b.last = now;
  Object.assign(b.bar, { food: 80, water: 80, energy: 80, mood: 70, fun: 70, clean: 90, health: 90 });
  L.upgrade(f, now);
  W.setup(f, now);
  f.cage = L.cage(now);
  return f;
};
const go = (f, to) => {
  W.brief(f, to);
  f.birds.forEach((b) => L.advance(b, to, f.cage));
};

{
  // an old save gets the starter supplies once, and the egg is not touched
  const e = L.fresh(t0 - DAY, R),
    old = JSON.parse(JSON.stringify(L.flock(e)));
  delete old.birds[0].why;
  delete old.birds[0].menu;
  const was = JSON.stringify([e.genes, e.skin, e.born]);
  const f = L.upgrade(old, t0),
    w = W.setup(f, t0);
  assert(w.stock.formula === 12 && w.stock.med === 3 && w.coins === 0);
  w.coins = 7;
  assert(W.setup(f, t0 + DAY).coins === 7);
  const b = f.birds[0];
  assert.strictEqual(JSON.stringify([b.genes, b.skin, b.born]), was);
  go(f, t0 + 20 * DAY);
  assert(!b.dead);
  ok('an old save that is still an egg');
  const s = L.flock(L.fresh(t0 - 20 * DAY, R));
  Object.assign(s.birds[0], { hatched: t0 - 10 * DAY, sick: { since: t0, dose: 0, next: 0 } });
  s.birds[0].bar.health = 20;
  W.setup(L.upgrade(s, t0), t0);
  assert(s.birds[0].bar.health === 100 && !s.birds[0].sick && s.work.stock.plate === 3);
  ok('an existing bird starts at full health');
}
{
  // focus session
  const w = house(12).work;
  W.start(w, t0, ' อ่านหนังสือ ');
  assert(!W.settle(w, t0 + 29 * MIN).length && w.coins === 0);
  assert.deepStrictEqual(W.settle(w, t0 + 30 * MIN), ['paid']);
  assert(w.coins === 10 && w.run.kind === 'rest' && W.today(w, t0) === 30 && w.log[0][1] === 'อ่านหนังสือ');
  assert(!W.settle(w, t0 + 31 * MIN).length && w.coins === 10);
  assert.deepStrictEqual(W.settle(w, t0 + 35 * MIN), ['rested']);
  assert(!w.run);
  W.start(w, t0 + H);
  W.stop(w, t0 + H + 12 * MIN);
  assert(w.coins === 10 && !w.run && w.log[1][2] === 0 && w.log[1][3] === 12);
  W.start(w, t0 + 2 * H);
  assert.deepStrictEqual(W.settle(w, t0 + 9 * H), ['paid', 'rested']);
  assert(w.coins === 20);
  ok('focus sessions, stopping early and a sleeping computer');
}
{
  // session length: the same coins per minute, longer breaks for longer sessions, the choice is remembered, and old saves are 30 minutes
  for (const [min, coins, rest] of [
    [30, 10, 5],
    [45, 15, 10],
    [60, 20, 10],
    [90, 30, 15],
    [120, 40, 20],
  ]) {
    const w = house(12).work,
      r = W.start(w, t0, '', min);
    assert(W.mins(r) === min && w.min === min && !W.settle(w, t0 + min * MIN - 1).length && w.coins === 0);
    assert.deepStrictEqual(W.settle(w, t0 + min * MIN), ['paid']);
    assert(
      w.coins === coins &&
        W.worth(min) === coins &&
        W.mins(w.run) === rest &&
        w.log[0][3] === min &&
        W.today(w, t0) === min &&
        w.back.length === Math.floor(min / 30),
    );
    assert(!W.settle(w, t0 + (min + rest) * MIN - 1).length);
    assert.deepStrictEqual(W.settle(w, t0 + (min + rest) * MIN), ['rested']);
    W.start(w, t0 + 5 * H);
    assert(W.mins(w.run) === min);
  }
  const w = house(12).work;
  assert(
    W.mins(W.start(w, t0)) === 30 && W.mins(W.start(w, t0, '', 77)) === 30 && W.mins(W.start(w, t0, '', '90')) === 90,
  );
  ok('five lengths');
  // stopped early: every full half hour pays
  for (const [min, at, coins] of [
    [120, 95, 30],
    [120, 29.9, 0],
    [120, 30, 10],
    [120, 119.9, 30],
    [45, 44, 10],
    [30, 29.9, 0],
  ]) {
    const s = house(12).work;
    W.start(s, t0, 'ก', min);
    const got = W.stop(s, t0 + at * MIN),
      d = W.tally(s, W.day0(t0), W.day0(t0, 1));
    assert(
      got === coins &&
        s.coins === coins &&
        !s.run &&
        (s.back || []).length === coins / 10 &&
        d.min === Math.floor(at) &&
        W.today(s, t0) === Math.floor(at),
      [min, at, got],
    );
  }
  {
    const s = house(12).work;
    W.start(s, t0, '', 60);
    assert(W.stop(s, t0 + 60 * MIN) === 0 && s.coins === 20 && s.run.kind === 'rest');
    W.stop(s, t0 + 61 * MIN);
    assert(!s.run && s.coins === 20 && s.log.length === 1);
  }
  ok('stopped early');
  {
    const s = house(12).work;
    W.start(s, t0, '', 120);
    assert(!W.settle(s, t0 - 3 * H).length && W.mins(s.run) === 120 && s.run.end === t0 - H);
  } // the clock goes back while closed: a long session is never longer than chosen
  {
    const s = house(12).work;
    for (let i = 0; i < 1003; i++) s.log.push([t0 + i, '', 1, 60]);
    s.log.unshift([t0 - 2, '', 0, 95], [t0 - 1, '', 0, 12]);
    W.start(s, t0 + H);
    W.settle(s, t0 + 2 * H);
    assert(s.log.length === 1000);
    assert.deepStrictEqual(s.old, [4, 90 + 4 * 60]);
  }
  ok('clock set back, and old totals');
}
{
  // shop
  const w = house(12).work;
  assert(!W.buy(w, 'plate', t0));
  w.coins = 100;
  assert(W.buy(w, 'formula', t0) && w.stock.formula === 4 && W.buy(w, 'greens', t0) && w.coins === 50);
  assert(
    W.count(w, 'greens', t0 + 47 * H) === 1 &&
      W.count(w, 'greens', t0 + 49 * H) === 0 &&
      !W.take(w, 'greens', t0 + 49 * H),
  );
  assert(W.take(w, 'formula', t0) && w.stock.formula === 3);
  ok('shop and fresh food');
}
{
  // three sessions a day pay for one day of food, one bird can live on it, and the same food every day makes it ill in the end
  const run = (vary) => {
    const f = house(12),
      b = f.birds[0],
      w = f.work;
    w.stock.plate = 0;
    w.stock.med = 0;
    let spent = 0;
    for (let d = 0; d < 21; d++)
      for (const h of [0, 5, 11]) {
        const t = t0 + d * DAY + h * H;
        go(f, t);
        if (b.dead) return { b, d, spent };
        if (h === 0) {
          w.coins += 30;
          const id = vary && d % 3 === 2 ? 'greens' : 'plate';
          assert(W.buy(w, id, t) && W.take(w, id, t));
          spent += W.SHOP[id].price;
          L.fillFood(b, f.cage, id, t);
          L.wipe(b, f.cage);
        }
        L.fillWater(b, f.cage, t);
        if (b.bar.clean < 60) L.clean(b, t);
        L.add(b, { mood: 30, fun: 30 });
        b.last = t;
      }
    return { b, d: 21, spent };
  };
  const x = run(true),
    y = run(false);
  console.log(
    `3 weeks, varied food: health ${x.b.bar.health.toFixed(0)}, ill ${!!x.b.sick}, spent ${x.spent} coins | main dish every day: health ${y.b.bar.health.toFixed(0)}, ill because of ${y.b.sick && y.b.sick.by}`,
  );
  assert(!x.b.sick && x.b.bar.health > 80 && y.b.sick && y.b.sick.by === 'same');
  ok('one day of food for three sessions');
}
{
  // death: about three and a half days without food at any age
  for (const age of [1, 3, 5, 12]) {
    const f = house(age),
      b = f.birds[0];
    f.cage.food.left = 0;
    f.work.stock.plate = 0;
    let sick = 0,
      low = 0;
    for (let h = 1; h < 200 && !b.dead; h++) {
      f.cage.water = { left: 100, at: t0 + h * H };
      go(f, t0 + h * H);
      if (b.sick && !sick) sick = h;
      if (b.low && !low) low = h;
    }
    const d = (b.dead - t0) / DAY;
    console.log(
      `age ${age} days without food: ill after ${sick} h, lowest after ${low} h, died on day ${d.toFixed(1)} because of ${b.cause}`,
    );
    assert(d > 3.2 && d < 4 && b.cause === 'food');
  }
  // at the lowest point: food alone does not save it, food with medicine does
  const dying = () => {
      const f = house(12),
        b = f.birds[0];
      f.cage.food.left = 0;
      let h = 0;
      while (!b.low) go(f, t0 + ++h * H);
      return [f, b, t0 + h * H];
    },
    care = (f, b, t) => {
      L.fillFood(b, f.cage, 'plate', t);
      L.fillWater(b, f.cage, t);
      L.wipe(b, f.cage);
      L.add(b, { food: 60, water: 60, clean: 60, mood: 60 });
    };
  {
    const [f, b, t] = dying();
    assert(L.fading(b, t) > 22 * H);
    for (let k = 0; k < 9; k++) {
      care(f, b, t + k * 4 * H);
      go(f, t + (k + 1) * 4 * H);
    }
    assert(b.dead);
  }
  {
    const [f, b, t] = dying();
    for (let k = 0; k < 9; k++) {
      care(f, b, t + k * 4 * H);
      if (k === 2) L.fillFood(b, f.cage, 'greens', t);
      if (b.sick) L.dose(b, t + k * 4 * H);
      go(f, t + (k + 1) * 4 * H);
    }
    assert(!b.dead && !b.sick && b.bar.health > 60);
  }
  ok('death and rescue');
}
{
  // sitter
  const f = house(12),
    b = f.birds[0],
    w = f.work;
  w.coins = 1000;
  assert(!W.sitter(f, 8, t0) && W.sitter(f, 5, t0) && w.coins === 800 && W.sitDays(w, t0) === 2 && !W.sitter(f, 3, t0));
  const tr = b.trust;
  f.cage.food.left = 0;
  go(f, t0 + 4.9 * DAY);
  assert(!b.sick && b.bar.health > 80 && b.trust === tr);
  go(f, t0 + 12 * DAY);
  assert(b.dead);
  ok('sitter');
}
{
  // burial, a new egg, and homes with several birds
  const f = house(12),
    w = f.work,
    b = f.birds[0];
  f.cage.food.left = 0;
  go(f, t0 + 9 * DAY);
  const g = W.bury(f, b.id, t0 + 9 * DAY);
  assert(g && w.graves.length === 1 && f.birds.length === 1 && f.birds[0].empty);
  go(f, t0 + 40 * DAY);
  assert(!f.birds[0].dead);
  assert(!W.egg(f, t0 + 40 * DAY, R));
  w.coins = 500;
  const e = W.egg(f, t0 + 40 * DAY, R);
  assert(e && w.coins === 20 && f.birds.length === 1 && f.birds[0] === e && !e.empty);
  const h = house(30),
    a = h.birds[0],
    m = L.welcome(h, a, L.strangers(a, t0)[0], 'ฟ้า', t0);
  assert(W.sitPrice(h) === 55);
  a.dead = t0;
  a.cause = 'food';
  W.bury(h, a.id, t0);
  assert(h.birds.length === 1 && h.birds[0] === m && !h.pair && h.cur === 0);
  ok('memorial, new egg and several birds');
  const k = JSON.parse(JSON.stringify(h));
  L.upgrade(k, t0);
  W.setup(k, t0);
  assert.deepStrictEqual(k.work, h.work);
  ok('saved and opened again completely');
}
{
  // the line of saves, and sessions made on different devices
  const f = { saved: 100 },
    g = JSON.parse(JSON.stringify(f));
  L.stamp(f, 200);
  assert(f.saved === 200 && !L.foreign(f, 100) && !L.foreign(f, 200) && L.foreign(f, 150));
  L.stamp(f, 90);
  assert(f.saved === 201); // the clock goes back: the save number still goes up
  assert(L.foreign(g, 200) && !L.foreign(g, 50));
  for (let i = 0; i < 40; i++) L.stamp(f, 0);
  assert(f.trail.length === 20 && !L.foreign(f, f.trail[0]));
  ok('line of saves');
  const a = house(12).work,
    b = JSON.parse(JSON.stringify(a)),
    c = JSON.parse(JSON.stringify(a)),
    d = JSON.parse(JSON.stringify(a));
  W.start(a, t0, 'x');
  W.settle(a, t0 + 30 * MIN);
  assert(
    W.carry(a, b, t0 + 31 * MIN) === 1 &&
      b.coins === 10 &&
      b.log.length === 1 &&
      W.carry(a, b, t0 + 31 * MIN) === 0 &&
      b.coins === 10,
  ); // moves only once
  W.start(c, t0, 'x');
  assert(W.carry(a, c, t0 + 31 * MIN) === 0);
  W.settle(c, t0 + 31 * MIN);
  assert(c.coins === 10); // another device runs the same session: it is not paid twice
  W.start(d, t0, 'x');
  W.stop(d, t0 + 5 * MIN);
  assert(W.carry(a, d, t0 + 31 * MIN) === 0 && d.coins === 0);
  ok('session from another device');
  const z = () => house(12).work,
    two = z(),
    far = z();
  W.start(two, t0, 'ย', 120);
  W.settle(two, t0 + 2 * H);
  assert(W.carry(two, far, t0 + 2 * H) === 1 && far.coins === 40); // long sessions move with all their coins
  const cut = z(),
    to = z();
  W.start(cut, t0, '', 120);
  W.stop(cut, t0 + 95 * MIN);
  assert(W.carry(cut, to, t0 + 2 * H) === 1 && to.coins === 30 && W.carry(cut, to, t0 + 2 * H) === 0);
  assert.deepStrictEqual(
    W.ends(cut.log[0]),
    [30, 60, 90].map((m) => t0 + m * MIN),
  ); // a stopped session that earned coins
  const own = z();
  W.start(own, t0 + 10 * MIN, '', 60);
  assert(W.carry(two, own, t0 + 2 * H) === 0);
  W.settle(own, t0 + 70 * MIN);
  own.run = null;
  assert(W.carry(two, own, t0 + 2 * H) === 0 && own.coins === 20); // running on two devices at once: not paid twice
  const next = z();
  W.start(next, t0 + 2 * H, '', 30);
  assert(W.carry(two, next, t0 + 2 * H + MIN) === 1 && next.coins === 40);
  ok('a long session from another device'); // a next session that starts right at the end does not count as an overlap
}
{
  // Shop labels must match real eating: how many hours a cup lasts, one treat a day is fine, two a day make it ill
  const L = require('../js/life.js'),
    t = new Date(2027, 1, 1, 7, 15).getTime(),
    H = L.H,
    bird = () => {
      const b = L.fresh(t - 33 * L.DAY, () => 0.5),
        f = L.flock(b);
      b.hatched = t - 30 * L.DAY;
      b.at = b.last = b.menuAt = t;
      b.moult = { n: 1, pins: 0, next: t + 99 * L.DAY };
      f.cage = L.cage(t);
      return [b, f];
    };
  for (const id of ['plate', 'greens', 'corn', 'fruit']) {
    const [b, f] = bird();
    Object.assign(b.bar, { food: 60, water: 80 });
    L.fillFood(b, f.cage, id, t);
    let good = 0;
    for (let h = 1; h < 40; h++) {
      f.cage.water = { left: 100, at: t + h * H };
      L.advance(b, t + h * H, f.cage);
      if (f.cage.food.left > 0 && !L.stale(f.cage, t + h * H)) good = h;
    }
    const say = id === 'plate' ? 24 : +W.SHOP[id].d.match(/(\d+) ชั่วโมง/)[1];
    console.log(`${W.SHOP[id].th} lasts ${good} h, the label says ${say}`);
    assert(Math.abs(good - say) <= 2, id);
  }
  const sweet = (n) => {
      const [b, f] = bird();
      b.bar.health = 100;
      let bad = 0,
        low = 100;
      for (let d = 0; d < 12; d++)
        for (let h = 0; h < 24; h++) {
          const x = t + (d * 24 + h) * H;
          f.cage = L.cage(x);
          f.cage.food.id = d % 3 ? 'plate' : 'greens';
          Object.assign(b.bar, { mood: 80, clean: 80, food: 70 });
          if (h < n) L.feed(b, 'seed', x);
          L.advance(b, x + H, f.cage);
          if (L.diet(b, x) === 'seed') bad++;
          low = Math.min(low, b.bar.health);
        }
      return [bad, low];
    },
    one = sweet(1),
    two = sweet(2);
  assert(!one[0] && one[1] > 98 && two[0] > 100 && two[1] < 93, JSON.stringify([one, two]));
  console.log('food and treat labels match the rules: pass');
}
{
  // record: real minutes, midnight, subject names and colours, old totals, and two devices
  const w0 = (log) => {
      const w = house(12).work;
      w.log = log;
      return w;
    },
    D = (d, h, m = 0) => new Date(2027, 0, d, h, m).getTime(),
    sum = (w, a, b) => W.tally(w, a, b).min;
  {
    const w = w0([
        [D(5, 0, 30), 'ก', 1, 60],
        [D(5, 9, 50), 'ข', 0, 50],
      ]),
      a = W.tally(w, D(4, 0), D(5, 0)),
      b = W.tally(w, D(5, 0), D(6, 0));
    assert(
      a.min === 30 &&
        b.min === 80 &&
        a.hours[23] === 30 &&
        b.hours[0] === 30 &&
        b.hours[9] === 50 &&
        b.parts[0].end === D(5, 0, 30) &&
        a.parts[0].end === D(5, 0) &&
        b.by[0][0] === 'ข',
    );
    assert(W.tally(w, D(4, 0), D(6, 0)).n === 2);
  }
  for (const s of [1, 29, 31, 59]) {
    const l = [D(5, 0, 20) + s * 1e3, '', 1, 45],
      p = W.pieces(l);
    assert(p.length === 2 && p[0].min + p[1].min === 45);
  }
  assert(!W.pieces([t0, '', 0, 0]).length);
  ok('split at midnight');
  assert(
    new Date(W.week0(D(6, 9))).getDay() === 0 &&
      W.week0(D(3, 9)) === D(3, 0) &&
      W.week0(D(2, 9)) === new Date(2026, 11, 27).getTime() &&
      W.month0(D(9, 9), -1) === new Date(2026, 11, 1).getTime(),
  );
  {
    const w = w0([
      [D(5, 10), 'ก', 1, 60],
      [D(6, 10), 'ก', 1, 30],
      [D(6, 20), 'ก', 1, 120],
      [D(12, 10), 'ก', 1, 30],
      [D(13, 10), 'ก', 1, 90],
    ]);
    assert(
      W.versus(w, D(13, 12), D(13, 12)) === 30 &&
        W.versus(w, D(13, 12), D(25, 12)) === -90 &&
        W.versus(w, D(6, 12), D(13, 12)) === null,
    );
    assert(W.first(w, D(13, 12)) === D(5, 0) && W.first(w0([]), t0) === W.day0(t0));
    ok('compared with the week before');
  }
  {
    const log = [...Array(10)].map((_, i) => [D(i + 2, i % 3 ? 11 : 20), 'ก', 1, 60]),
      w = w0(log),
      m = () => W.tally(w, D(1, 0), D(32, 0));
    assert(W.peak(m()) === 9 || W.peak(m()) === 10);
    w.log.pop();
    assert(W.peak(m()) === -1);
    ok('usual hours');
  }
  {
    const w = w0('กขคงจฉชซ'.split('').map((n, i) => [D(2, 8 + i), n, 1, 30]));
    let h = W.hues(w);
    assert.deepStrictEqual([...h.values()], [0, 1, 2, 3, 4, 5, -1, -1]);
    assert(
      w.subs.length === 6 &&
        W.tint(w, 'ช', 2) &&
        !W.tint(w, 'ช', 6) &&
        !W.tint(w, 'ไม่มี', 1) &&
        W.hues(w).get('ช') === 2,
    );
    w.label = 'ก';
    assert(
      W.rename(w, 'ก', '  อ่าน   หนังสือ ') &&
        W.hues(w).get('อ่าน หนังสือ') === 0 &&
        w.label === 'อ่าน หนังสือ' &&
        w.log[0][1] === w.label &&
        !W.rename(w, 'ข', ' ') &&
        !W.rename(w, '', 'x'),
    );
    assert(
      W.rename(w, 'ข', 'ค') &&
        W.tally(w, D(2, 0), D(3, 0)).by.find((x) => x[0] === 'ค')[1] === 60 &&
        W.hues(w).get('ค') === 2 &&
        !W.hues(w).has('ข'),
    );
    assert(
      W.mark(w, D(2, 11), 'ใหม่') &&
        W.hues(w).get('ใหม่') === 1 &&
        !W.hues(w).has('ง') &&
        !W.mark(w, 5, 'x') &&
        w.log[3][3] === 30,
    );
    assert.deepStrictEqual(W.recent(w), ['ซ', 'ช', 'ฉ', 'จ']);
    for (const n of ['constructor', '__proto__']) {
      W.mark(w, D(2, 12), n);
      assert(
        W.tally(w, D(2, 0), D(3, 0)).by.find((x) => x[0] === n)[1] === 30 &&
          W.hues(JSON.parse(JSON.stringify(w))).has(n),
      );
    }
    ok('subject names and colours');
  }
  {
    const w = w0([]),
      H0 = D(1, 9);
    for (let i = 0; i < 1400; i++) {
      const t = H0 + i * 8 * H;
      W.start(w, t, i % 5 ? 'หลัก' : 'ชื่อ' + i, 60);
      W.settle(w, t + 2 * H);
    }
    const all = W.tally(w, D(1, 0), D(1, 0) + 500 * DAY),
      a = W.tally(w, D(1, 0), D(2, 0));
    assert(
      w.log.length === 1000 &&
        all.min === 1400 * 60 &&
        a.min === 120 &&
        a.old &&
        !a.parts.length &&
        W.first(w, H0) === D(1, 0) &&
        W.peak(W.tally(w, D(1, 0), D(32, 0))) === -1,
    );
    assert(
      w.past.names.filter(Boolean).length <= 60 &&
        all.by.find((x) => x[0] === 'หลัก')[1] === 1120 * 60 &&
        all.by.some((x) => x[0] === W.REST) &&
        w.old[1] === 400 * 60,
    );
    const n = all.by.find((x) => x[0] === 'หลัก')[1];
    W.rename(w, 'หลัก', 'รอง');
    assert(W.tally(w, D(1, 0), D(1, 0) + 500 * DAY).by.find((x) => x[0] === 'รอง')[1] === n);
    const k = w.past.names.find((x) => x && x.startsWith('ชื่อ'));
    W.rename(w, k, 'รอง');
    const z = W.tally(w, D(1, 0), D(1, 0) + 500 * DAY);
    assert(z.min === 1400 * 60 && z.by.find((x) => x[0] === 'รอง')[1] === n + 60);
    const big = w0([]);
    for (let i = 0; i < 6000; i++) {
      const t = H0 + i * 6 * H;
      W.start(big, t, ('ชื่อยาวมากไม่ซ้ำกันเลยสักรอบ' + i).slice(-30), 60);
      W.settle(big, t + 2 * H);
    }
    const size = Buffer.byteLength(JSON.stringify(JSON.stringify([big.log, big.past, (W.hues(big), big.subs)])));
    console.log('size of the record after four years of different names', size >> 10, 'KB');
    ok('old totals per day');
  }
  {
    const a = w0([]),
      b = w0([]);
    W.start(a, t0, 'ก');
    W.stop(a, t0 + 12 * MIN);
    W.start(a, t0 + H, 'ก');
    W.stop(a, t0 + H);
    assert(
      W.carry(a, b, t0 + 2 * H) === 1 &&
        b.coins === 0 &&
        b.log.length === 1 &&
        b.log[0][3] === 12 &&
        !W.ends(b.log[0]).length &&
        W.carry(a, b, t0 + 2 * H) === 0,
    );
    ok('short session from another device');
  }
}
console.log('all passed');
