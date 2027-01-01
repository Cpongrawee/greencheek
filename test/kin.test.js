// node test/kin.test.js: genetics, pairing, moulting and opening old saves
const L = require('../js/life.js'),
  assert = require('assert'),
  { H, DAY } = L;
let seed = 7;
const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  near = (a, b, e = 0.012) => assert(Math.abs(a - b) < e, `${a} and ${b}`);

// The calculated chances must add up to 100% and match two hundred thousand random pairings
for (let k = 0; k < 6; k++) {
  const dad = L.founder(R, { sex: 'M' }),
    mum = L.founder(R, { sex: 'F' }),
    o = L.odds(dad, mum),
    n = { M: {}, F: {} },
    t = { M: 0, F: 0 };
  for (let i = 0; i < 2e5; i++) {
    const g = L.cross(dad, mum, R),
      c = L.looks(g);
    assert(g.cin.length === (g.sex === 'M' ? 2 : 1));
    n[g.sex][c] = (n[g.sex][c] || 0) + 1;
    t[g.sex]++;
  }
  for (const s of ['M', 'F']) {
    near(
      Object.values(o[s]).reduce((a, b) => a + b, 0),
      1,
      1e-9,
    );
    for (const c of new Set([...Object.keys(o[s]), ...Object.keys(n[s])])) near(o[s][c] || 0, (n[s][c] || 0) / t[s]);
  }
}
// Textbook rule: pineapple father x green mother gives only pineapple daughters, and green sons that all carry it
const G = (sex, cin, ys, tq) => ({ sex, cin, ys, tq });
assert.deepStrictEqual(L.odds(G('M', [1, 1], [1, 1], [0, 0]), G('F', [0], [0], [0, 0])), {
  M: { normal: 1 },
  F: { pineapple: 1 },
});
// Cinnamon mother x green father who carries nothing: no cinnamon chicks / two turquoise carriers: one in four / combined colours appear when every gene is there
assert.deepStrictEqual(L.odds(G('M', [0, 0], [0, 0], [0, 0]), G('F', [1], [0], [0, 0])), {
  M: { normal: 1 },
  F: { normal: 1 },
});
near(L.odds(G('M', [0, 0], [0, 0], [0, 1]), G('F', [0], [0], [1, 0])).M.turquoise, 0.25, 1e-9);
near(L.odds(G('M', [1, 1], [1, 1], [1, 0]), G('F', [0], [0], [1, 1])).F.tqpine, 0.5, 1e-9);
assert.deepStrictEqual(L.splits(G('M', [1, 0], [0, 0], [0, 1])), ['ซินนามอน', 'เทอร์ควอยซ์']);
console.log('genetics: pass');

// a phase 1 save opens with every value
const t0 = new Date(2026, 11, 28, 18, 0).getTime(),
  old = JSON.parse(JSON.stringify(L.fresh(t0 - 9 * DAY, R)));
for (const k of ['id', 'kin', 'sexed', 'tricks', 'moult']) delete old[k];
Object.assign(old, {
  begun: true,
  saved: 123,
  name: 'มะม่วง',
  hatched: t0 - 6 * DAY,
  trust: 33,
  good: 4,
  decor: { perch: 1, toy: 1, bloom: 0, light: 0 },
  at: t0,
  last: t0,
});
const F = L.upgrade(JSON.parse(JSON.stringify(old)), t0),
  b = F.birds[0];
assert(
  F.v === 2 &&
    F.begun &&
    F.saved === 123 &&
    F.good === 4 &&
    F.decor.perch === 1 &&
    b.name === 'มะม่วง' &&
    b.trust === 33 &&
    b.hatched === old.hatched &&
    b.moult.next > t0 &&
    b.tricks.spin === 0,
);
assert.strictEqual(L.upgrade(JSON.parse(JSON.stringify(F)), t0).birds.length, 1);
console.log('open a phase 1 save: pass');

// Moult: starts about day 10 after hatching, ends by itself in 5–6 days, then 45 days without
let on = 0,
  off = 0;
for (let h = 0; h < 40 * 24; h++) {
  const t = t0 + h * H;
  b.bar.food = b.bar.water = b.bar.clean = b.bar.mood = 80;
  L.advance(b, t);
  if (b.moult.pins && !on) on = t;
  if (on && !b.moult.pins && !off) off = t;
}
console.log(`moult: starts on day ${((on - b.hatched) / DAY).toFixed(1)}, lasts ${((off - on) / DAY).toFixed(1)} days`);
assert(on && off && b.moult.n === 1 && (off - on) / DAY < 7);

// adopt a partner, bond, place a nest box, lay eggs, hatch, and the parents help
let t = t0 + 40 * DAY;
b.sexed = true;
b.trust = 70;
const c = L.strangers(b, t);
assert(c.length === 3 && c.every((g) => g.sex !== b.genes.sex) && new Set(c.map(L.looks)).size === 3);
assert.deepStrictEqual(c, L.strangers(b, t + 6e4));
const m = L.welcome(F, b, c[0], 'ฟ้า', t);
assert(!L.related(b, m) && L.ripe(m, t) && t - m.hatched > 55 * DAY);
let eggs = null,
  days = 0;
while (!eggs && days < 40) {
  for (let h = 0; h < 24; h += 4) {
    t += 4 * H;
    for (const x of F.birds) {
      Object.assign(x.bar, { food: 80, water: 80, mood: 70, clean: 80 });
      L.advance(x, t);
    }
    eggs = eggs || L.pairStep(F, t, R);
  }
  days++;
  if (F.pair.bond >= 60 && !F.pair.box && !eggs) F.pair.box = t;
}
console.log(`the pair laid ${eggs.length} eggs after ${days} days together`);
assert(
  eggs.length >= 2 &&
    F.birds.length <= L.MAX &&
    eggs.every((e) => e.kin.length === 2 && L.related(e, b) && L.looks(e.genes) === e.skin),
);
if (eggs.length > 1) assert(L.related(eggs[0], eggs[1]));
const e = eggs[0];
t += L.EGG;
L.advance(e, t);
L.hatch(e, t);
L.advance(e, t + 5 * DAY);
assert(e.bar.food >= 40 && !e.sick);
console.log('parents feed the chick: pass');
F.cur = 0;
L.rehome(F, e.id, t);
assert(!F.birds.includes(e) && F.homes.length === 1 && F.birds[F.cur] === b && F.pair);
L.rehome(F, m.id, t);
assert(F.pair === null);
console.log('all passed');
