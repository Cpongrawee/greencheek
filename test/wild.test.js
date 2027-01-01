// node test/wild.test.js: rules for the moody period and for bringing up food
const L = require('../js/life.js'),
  assert = require('assert'),
  { H, DAY } = L,
  t0 = new Date(2027, 0, 1, 9).getTime();
let s = 9;
const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
const bird = (o = {}) =>
  Object.assign(L.fresh(t0 - 3 * DAY, R), { name: 'ก', hatched: t0, at: t0, last: t0, trust: 90, peak: 90 }, o);
// first exactly on day 52 for 3 days, then about every 52 days, at most 4 days off, and the same each time the game opens
for (let i = 0; i < 300; i++) {
  const b = bird({ seed: i * 37 + 1 }),
    on = (d) => L.moody(b, t0 + d * DAY) > 0;
  assert(!on(10) && !on(51.99) && on(52.2) && on(54.8) && !on(55.01) && !on(58));
  const st = [];
  for (let d = 0, was = false; d < 330; d += 0.1) {
    const x = on(d);
    if (x && !was) st.push(d);
    was = x;
  }
  assert(st.length === 6, st.join());
  st.forEach((d, n) => assert(Math.abs(d - 52 * (n + 1)) < 4.2));
  assert(L.moody(b, t0 + 107 * DAY) === L.moody(JSON.parse(JSON.stringify(b)), t0 + 107 * DAY));
}
assert(L.moody(bird({ hatched: 0 }), t0) === 0);
// an adopted partner does not arrive in a moody period
{
  const b = bird(),
    f = L.upgrade({ ...L.flock(b), begun: true }, t0),
    m = L.welcome(f, b, L.founder(R, {}), 'ข', t0);
  assert(L.moody(m, t0) === 0);
}
// the moody period does not touch health, needs or trust: with other bird numbers the results must be equal
{
  const run = (seed) => {
    const b = bird({ seed, moult: { n: 0, pins: 0, next: 9e15 } });
    for (let i = 1; i < 320; i++) {
      b.bar.food = b.bar.water = 80;
      L.advance(b, t0 + i * 8 * H);
      L.bond(b, 'hand', 0.2);
    }
    return [b.bar, b.trust, b.fat];
  };
  assert.deepStrictEqual(run(3), run(99));
}
// bringing up food: only a very close, healthy adult, at most every three days
{
  const d = t0 + 60 * DAY,
    ok = (o = {}, bar = {}) => {
      const b = bird(o);
      Object.assign(b.bar, { food: 80, health: 95 }, bar);
      return L.courts(b, d);
    };
  assert(
    ok() &&
      !ok({ trust: 84 }) &&
      !ok({ sick: { since: 1, dose: 0, next: 1 } }) &&
      !ok({}, { food: 20 }) &&
      !ok({}, { health: 50 }) &&
      !ok({ crop: d - 2 * DAY }) &&
      ok({ crop: d - 4 * DAY }) &&
      !ok({ hatched: d - 51 * DAY }),
  );
}
console.log('all passed');
