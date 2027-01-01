// node test/persona.test.js: personality starts in the egg, care slowly changes it, then it almost stops. It never touches trust, health or old saves
const L = require('../js/life.js'),
  assert = require('assert'),
  { H, DAY } = L;
let seed = 11;
const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  t0 = new Date(2027, 0, 1, 9, 0).getTime();
const bird = (age = 0, o = {}) => {
  const b = L.fresh(t0 - 3 * DAY - age * DAY, R);
  Object.assign(b, { name: 'ก', hatched: t0 - age * DAY, at: t0, last: t0, trust: 60, peak: 60, ...o });
  b.day.key = L.dayKey(t0);
  return b;
};
const keep = (b) => Object.assign(b.bar, { food: 80, water: 80, energy: 80, mood: 75, fun: 70, clean: 85, health: 95 });
const live = (b, days, act) => {
  for (let d = 0; d < days; d++)
    for (const h of [0, 4, 8]) {
      keep(b);
      L.advance(b, t0 + d * DAY + h * H);
      if (act) act(b, h);
    }
  return L.persona(b);
};

// Start: fixed for each egg, spread widely, preferred foot close to 47/33/20
{
  const n = { L: 0, R: 0, '': 0 },
    spots = {};
  let lo = 0,
    hi = 0,
    sum = 0;
  for (let i = 0; i < 20000; i++) {
    const s = { seed: i * 49 + 3 },
      a = L.inborn(s);
    assert.deepStrictEqual(a, L.inborn(JSON.parse(JSON.stringify(s))));
    n[a.foot]++;
    spots[a.spot] = (spots[a.spot] || 0) + 1;
    sum += a.bold;
    if (a.bold < -0.3) lo++;
    if (a.bold > 0.3) hi++;
    assert(['bold', 'busy', 'cling'].every((k) => Math.abs(a[k]) <= 0.8));
  }
  assert(
    Math.abs(n.L / 2e4 - 0.47) < 0.02 &&
      Math.abs(n.R / 2e4 - 0.33) < 0.02 &&
      Object.values(spots).every((x) => Math.abs(x / 2e4 - 0.2) < 0.02) &&
      Math.abs(sum / 2e4) < 0.02 &&
      lo > 2500 &&
      hi > 2500,
  );
  console.log('start: pass', n, 'shy', lo, 'bold', hi);
}
// two kinds of care for the same egg must give two personalities
{
  const a = bird(),
    b = JSON.parse(JSON.stringify(a)),
    p0 = L.inborn(a),
    A = live(a, 28, (s) => {
      L.nudge(s, 'bold', 2);
      L.nudge(s, 'busy', 3);
      L.nudge(s, 'cling', 90);
    }),
    B = live(b, 28);
  for (const k of ['bold', 'busy', 'cling'])
    assert(A[k] >= p0[k] && B[k] <= p0[k] && A[k] - B[k] > 0.6, k + JSON.stringify([p0, A, B]));
  assert(A.spot === B.spot && A.foot === B.foot);
  const mid = L.persona(a),
    late = (() => {
      for (let d = 34; d < 60; d++)
        for (const h of [0, 8]) {
          keep(a);
          L.advance(a, t0 + d * DAY + h * H);
        }
      return L.persona(a);
    })();
  assert(Math.abs(late.cling - mid.cling) < 0.45, 'หลังสี่สัปดาห์ยังเปลี่ยนมาก ' + JSON.stringify([mid, late]));
  console.log('care shapes personality: pass', A, B);
}
// a grown bird changes little
{
  const a = bird(40),
    p = L.persona(a),
    q = live(a, 30);
  for (const k of ['bold', 'busy', 'cling']) assert(Math.abs(p[k] - q[k]) < 0.12, k);
}
// personality does not touch trust, needs or weight: two extremes must give exactly the same numbers
{
  const run = (v) => {
    const a = bird(9);
    a.persona = { from: t0, bold: v, busy: v, cling: v };
    for (let i = 0; i < 40; i++) {
      L.advance(a, t0 + i * 3 * H);
      L.bond(a, 'scratch', 1);
      L.bond(a, 'listen', 0.5);
      L.feed(a, 'greens', a.at);
    }
    return JSON.stringify([a.trust, a.bar, a.fat, a.sick]);
  };
  assert.strictEqual(run(-1), run(1));
}
// the first partial day does not count, days with a sitter do not count, and a clock set back breaks nothing
{
  const a = bird(9);
  a.persona.from = t0;
  L.advance(a, t0 + 20 * H);
  assert(a.persona.bold === 0, 'the first day was counted');
  const b = bird(9);
  b.persona.from = t0 - DAY * 2;
  L.advance(b, t0 + 6 * DAY, { ...L.cage(t0), sit: t0 + 7 * DAY });
  assert(Math.abs(b.persona.bold) < 0.07, 'วันที่มีคนช่วยถูกนับ ' + b.persona.bold);
  L.advance(b, t0 - 5 * DAY);
}
// an old save without personality
{
  const a = bird(5);
  delete a.persona;
  delete a.day.m;
  const f = L.upgrade(JSON.parse(JSON.stringify({ ...L.flock(a), begun: true })), t0);
  assert(f.birds[0].persona.from === t0 && f.birds[0].seed === a.seed);
  const p = L.persona(f.birds[0]),
    q = L.inborn(a);
  assert.deepStrictEqual(p, q);
  L.advance(f.birds[0], t0 + 3 * DAY);
  assert(Object.values(f.birds[0].persona).every(Number.isFinite));
  assert(L.persona({ seed: 5 }).foot !== undefined);
}
// coming by itself: not without trust, more often when attached
{
  const w = (trust, cling) => L.wish({ seed: 1, trust, persona: { cling } });
  assert(w(34, 1) === 0 && w(60, 0.7) > w(60, -0.7) && w(100, 2) <= 0.95);
}
// can have a partner at 52 days
{
  const a = bird(51.9),
    b = bird(52);
  assert(!L.ripe(a, t0) && L.ripe(b, t0) && !L.ripe({ hatched: 0 }, t0));
}
console.log('all passed');
