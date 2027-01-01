// node test/life.test.js: simulates different players and checks that the bird's life follows the rules
const L = require('../js/life.js'),
  assert = require('assert'),
  { H, DAY } = L;
const t0 = new Date(2026, 11, 28, 9, 0).getTime();
let seed = 1;
const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// drawn colours must be close to the set chances, and genes must match the colour
const n = {};
for (let i = 0; i < 20000; i++) {
  const g = L.founder(R),
    k = L.looks(g);
  n[k] = (n[k] || 0) + 1;
  assert(g.cin.length === (g.sex === 'M' ? 2 : 1));
}
console.log('colours', Object.fromEntries(Object.entries(n).map(([k, v]) => [k, (v / 200).toFixed(1) + '%'])));

function play(name, hours, days, act) {
  const s = L.fresh(t0, R);
  let t = t0;
  const out = [];
  s.egg.dial = 37.5;
  for (let d = 0; d < days; d++)
    for (const h of hours) {
      const at = t0 - 9 * H + d * DAY + h * H;
      if (at < t0) continue;
      t = at;
      L.advance(s, t);
      L.visit(s, t);
      if (!s.hatched) {
        if (t - s.born >= L.EGG) {
          const q = L.hatch(s, t);
          out.push(`ฟักวันที่ ${((t - t0) / DAY).toFixed(1)} คุณภาพ ${q.toFixed(2)}`);
        } else {
          L.turn(s, t);
          if (s.egg.hum < 52) s.egg.hum = Math.min(100, s.egg.hum + 18);
          L.care(s, 'water');
          L.care(s, 'look');
        }
      } else act(s, t);
      for (const k in s.bar) assert(s.bar[k] >= 0 && s.bar[k] <= 100, k);
    }
  const g = L.grow(s, t);
  console.log(
    `${name}: ${out.join(' ')} | day ${days} age ${g.toFixed(2)} ${L.pickLabel(L.STAGE, g)} weight ${L.weight(s, t).toFixed(1)} g trust ${s.trust.toFixed(0)} (${L.pickLabel(L.BOND, s.trust)}) needs ${Object.values(s.bar).map(Math.round).join('/')} ill ${!!s.sick} good days ${s.good}`,
  );
  return s;
}
const good = (s, t) => {
  const g = L.grow(s, t);
  if (s.bar.food < 75) L.feed(s, g < 0.6 ? 'formula' : new Date(t).getDate() % 3 ? 'plate' : 'greens', t);
  L.add(s, { water: 60 });
  if (s.bar.clean < 60) L.clean(s, t);
  L.bond(s, 'scratch', 2);
  L.add(s, { mood: 22 });
  L.care(s, 'love');
  L.bond(s, 'hand', 1);
  if (s.sick) L.dose(s, t);
};
const a = play('แวะ 5 รอบต่อวัน', [7, 10, 13, 17, 20], 14, good);
assert(!a.sick && a.trust > 70 && a.bar.food > 40);
const b = play('แวะ 3 รอบต่อวัน', [8, 13, 19], 14, good);
assert(!b.sick);
const c = play('แวะวันละรอบ', [18], 14, good);
const d = play('ให้แต่อาหาร', [8, 13, 19], 14, (s, t) => L.feed(s, L.grow(s, t) < 0.6 ? 'formula' : 'plate', t));
assert(d.trust < 60);

// away for two and a half days: thinner, ill, less trust, but it can still be saved
const peak = a.trust,
  w = a.fat;
let t = t0 + 14 * DAY + 2.5 * DAY;
L.advance(a, t);
console.log(
  `away 2.5 days: trust ${peak.toFixed(0)} down to ${a.trust.toFixed(0)}, health ${a.bar.health.toFixed(0)}, ill because of ${a.sick && a.sick.by}`,
);
assert(a.sick && !a.dead && a.bar.health >= L.FLOOR && a.trust >= peak * 0.49 && a.fat < w);
const lost = JSON.parse(JSON.stringify(a));
let doses = 0;
while (a.sick) {
  L.dose(a, t);
  L.feed(a, 'plate', t);
  L.clean(a, t);
  L.add(a, { mood: 30, water: 60 });
  doses++;
  t += 4.1 * H;
  L.advance(a, t);
  assert(doses < 9);
}
console.log(`recovered after ${doses} doses, health ${a.bar.health.toFixed(0)}`);
assert(a.bar.health > 60);
// never comes back: the bird really dies, and later time changes nothing
L.advance(lost, t0 + 24 * DAY);
assert(lost.dead && lost.cause);
const end = lost.dead;
L.advance(lost, t0 + 30 * DAY);
assert(lost.dead === end);

// the device clock goes back: nothing breaks and no need drops
const f = { ...b.bar };
L.advance(b, b.at - 3 * H);
assert.deepStrictEqual(f, b.bar);
const e = L.fresh(t0, R);
e.egg.dial = 37.5;
for (let h = 0; h < 24; h++) assert(L.eggOk(e, t0 + h * H).temp, 'อุณหภูมิ ' + h);
// hatched after bedtime: it must stay awake to be fed and held, then sleep
{
  const t = new Date(t0).setHours(21, 17, 0, 0),
    n = L.fresh(t - L.EGG, R);
  L.hatch(n, t);
  assert(!L.asleep(n, t + 6e4), 'hatched at night and fell asleep at once');
  assert(L.asleep(n, t + L.FIRST + 6e4), 'hatched at night and never fell asleep');
}
{
  // wrong device clock
  const W = require('../js/work.js'),
    n0 = new Date(2027, 0, 4, 9, 0).getTime(),
    house = () => {
      const b = L.fresh(n0 - 15 * DAY, R),
        f = L.flock(b);
      f.begun = true;
      Object.assign(b, { name: 'ก', hatched: n0 - 12 * DAY, at: n0, last: n0, trust: 50, peak: 50 });
      Object.assign(b.bar, { food: 80, water: 80, mood: 80, fun: 80, clean: 90, health: 90 });
      f.cage = L.cage(n0);
      L.upgrade(f, n0);
      W.setup(f, n0);
      return f;
    };
  const go = (f, t) => {
    const r = L.tide(f, t);
    W.brief(f, t);
    f.birds.forEach((b) => L.advance(b, t, f.cage));
    return r;
  };
  {
    const f = house();
    assert(!go(f, n0 + 6 * DAY) && f.birds[0].dead);
    go(f, n0 + 6 * DAY + 1e3);
    assert(go(f, n0 + 6e4) && !f.birds[0].dead && f.birds[0].bar.health > 85 && !go(f, n0 + 12e4));
  } // ahead, then corrected
  {
    const f = house(),
      w = f.work;
    w.coins = 520;
    go(f, n0 + 6 * DAY);
    W.bury(f, 1, n0 + 6 * DAY);
    const e = W.egg(f, n0 + 6 * DAY, R);
    W.start(w, n0 + 6 * DAY);
    for (let k = 0; k < 4; k++) go(f, n0 + 6 * DAY + k * 9 * H);
    W.settle(w, n0 + 6 * DAY + H / 2);
    assert(
      go(f, n0 + 2 * DAY) &&
        f.birds.length === 2 &&
        f.birds[0].name === 'ก' &&
        !f.birds[0].dead &&
        !w.graves.length &&
        w.coins === 50 &&
        w.log[0][0] <= n0 + 2 * DAY,
    );
    assert(f.birds.includes(e) && e.born <= n0 + 2 * DAY);
  } // corrected after burying the bird, buying an egg and working
  {
    const f = house();
    go(f, n0 - 10 * DAY);
    go(f, n0 - 10 * DAY + 5 * H);
    assert(f.birds[0].at === n0);
    go(f, n0 + 5 * H);
    assert(!f.birds[0].dead && f.birds[0].bar.food > 45);
  } // behind, then corrected
  {
    const f = house();
    go(f, n0 - 10 * DAY);
    go(f, n0 - 10 * DAY + 25 * H);
    go(f, n0 - 10 * DAY + 30 * H);
    assert(f.birds[0].at === n0 - 10 * DAY + 30 * H);
  } // behind for a long time: that clock is taken as right
  {
    const f = house();
    go(f, n0 + 9 * H);
    f.cage.food = { id: 'greens', left: 100, at: n0 + 9 * H };
    const tr = f.birds[0].trust;
    assert(
      !go(f, n0 + 9 * H - 20 * 6e4) && f.cage.food.left > 99 && f.birds[0].trust === tr && f.birds[0].at === n0 + 9 * H,
    );
  } // two devices with slightly different clocks: no rewind
  {
    const f = house();
    for (let d = 0; d < 30; d++) {
      f.birds[0].dead = 0;
      go(f, n0 + d * 9 * H);
    }
    assert(f.jumps.length <= 2 && JSON.stringify(f).length < 6e4);
    go(f, n0 + 40 * DAY);
    assert(f.birds[0].dead);
    console.log('wrong clock: pass, save', JSON.stringify(f).length, 'characters');
  }
}
console.log('all passed');
