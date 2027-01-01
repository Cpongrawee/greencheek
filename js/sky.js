/* sky.js: rules for weather and room temperature. No drawing, so it can be tested alone
   The weather of a day comes from the home's own number and the date, so it is the same whenever the game opens. Stored in F.room
   Room = outside + heater - fan. Safe range 18–27°, best 24–27° */
'use strict';
const Sky = (() => {
  const L = typeof module !== 'undefined' ? require('./life.js') : Life,
    { H, DAY } = L,
    GRACE = 7 * DAY,
    SAFE = [18, 27],
    BEST = [24, 27],
    DAMP = [38, 76],
    PEAK = 15,
    DIP = 5;
  // hi/lo: outside temperature at 3 pm and 5 am, w: weight in the draw
  const KIND = {
    mild: { th: tr('อากาศสบาย', 'Mild'), hi: 26, lo: 20, hum: 60, w: 24, icon: 'sun' },
    warm: { th: tr('อุ่นถึงร้อน', 'Warm to hot'), hi: 32, lo: 25, hum: 55, w: 20, icon: 'sun' },
    hot: { th: tr('ร้อนจัด', 'Heatwave'), hi: 38, lo: 30, hum: 45, w: 14, icon: 'hot' },
    storm: { th: tr('พายุฝน', 'Rainstorm'), hi: 27, lo: 21, hum: 86, w: 16, icon: 'rain' },
    cool: { th: tr('เย็น', 'Cool'), hi: 17, lo: 10, hum: 46, w: 10, icon: 'cloud' },
    cold: { th: tr('หนาวจัด', 'Bitter cold'), hi: 7, lo: 0, hum: 36, w: 9, icon: 'cloud' },
    snow: { th: tr('หิมะตก', 'Snow'), hi: 0, lo: -6, hum: 36, w: 7, icon: 'snow' },
  };
  const GEAR = {
    heat: {
      th: tr('เครื่องทำความร้อน', 'Heater'),
      d: tr('ระดับละ +5°', '+5° per level'),
      free: 2,
      max: 6,
      price: 100,
      up: tr('รุ่นแรงถึงระดับ 6', 'Stronger model, up to level 6'),
    },
    fan: {
      th: tr('พัดลม', 'Fan'),
      d: tr('ระดับละ −3°', '−3° per level'),
      free: 1,
      max: 4,
      price: 100,
      up: tr('รุ่นแรงถึงระดับ 4', 'Stronger model, up to level 4'),
    },
    mist: {
      th: tr('เครื่องทำความชื้น', 'Humidifier'),
      d: tr('ระดับละ +15%', '+15% per level'),
      free: 0,
      max: 3,
      price: 100,
      up: tr('ปรับได้ 3 ระดับ', '3 levels'),
    },
    cover: {
      th: tr('ผ้าใบกันฝน', 'Rain cover'),
      d: tr('กันลมฝน แต่ห้องอุ่นขึ้น 3°', 'Keeps wind and rain out, but warms the room by 3°'),
      free: 0,
      max: 1,
      price: 60,
      up: tr('กางเมื่อพายุเข้า', 'Close it when a storm comes'),
    },
  };
  const clamp = L.clamp,
    day = (t) => {
      const d = new Date(t);
      return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY);
    };
  const rand = (n) => {
    let t = ((n >>> 0) + 0x6d2b79f5) | 0;
    t = Math.imul(t ^ (t >>> 15), 1 | t);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  function setup(f, now) {
    return (
      f.room ||
      (f.room = { seed: Math.floor(Math.random() * 1e9), since: now, heat: 0, fan: 0, mist: 0, cover: 0, own: {} })
    );
  }
  const cap = (r, k) => (r.own[k] ? GEAR[k].max : GEAR[k].free);

  // ---------- Weather outside ----------
  const mean = (k) => (KIND[k].hi + KIND[k].lo) / 2;
  function raw(r, d) {
    if (r.pin && r.pin[d]) return r.pin[d];
    let x = rand(r.seed + (d >> 1) * 7919);
    if (d < day(r.since + GRACE)) return 'mild'; // the first week is mild, to leave time to save coins
    x *= Object.values(KIND).reduce((a, k) => a + k.w, 0);
    for (const k in KIND) if ((x -= KIND[k].w) < 0) return k;
    return 'mild';
  }
  // Weather comes in two-day sets. Nobody could adjust in time from a heatwave to snow overnight, so a set that is very different starts with a cool day
  const kind = (r, d) => {
    const k = raw(r, d);
    return !(r.pin && r.pin[d]) && Math.abs(mean(k) - mean(raw(r, d - 1))) > 18 ? 'cool' : k;
  };
  function outside(r, t) {
    // a curve through the 5 am low and the 3 pm high of each day
    const d = day(t),
      h = L.hourOf(t),
      a = KIND[kind(r, d)];
    const [p, q, x] =
      h < DIP
        ? [KIND[kind(r, d - 1)].hi, a.lo, (h + 24 - PEAK) / (24 - PEAK + DIP)]
        : h < PEAK
          ? [a.lo, a.hi, (h - DIP) / (PEAK - DIP)]
          : [a.hi, KIND[kind(r, d + 1)].lo, (h - PEAK) / (24 - PEAK + DIP)];
    return p + (q - p) * (0.5 - 0.5 * Math.cos(Math.PI * x));
  }
  const now1 = (r, t) => kind(r, day(t));
  function room(r, t) {
    const k = now1(r, t),
      storm = k === 'storm',
      out = outside(r, t),
      temp = out + 5 * r.heat - 3 * r.fan + (r.cover ? 3 : 0) - (storm && !r.cover ? 3 : 0),
      hum = clamp(KIND[k].hum - 3 * r.heat + 15 * r.mist + (r.cover ? (storm ? -14 : 5) : 0), 5, 99);
    const off = temp < SAFE[0] ? temp - SAFE[0] : temp > SAFE[1] ? temp - SAFE[1] : 0;
    return { kind: k, out, temp, hum, off, dry: hum < DAMP[0], damp: hum > DAMP[1], leak: storm && !r.cover };
  }
  // the next 24 hours if nothing is changed
  const ahead = (r, t, n = 24) =>
    [...Array(n + 1)].map((_, i) => {
      const a = t + i * H,
        x = room(r, a);
      return { t: a, temp: x.temp, off: x.off, kind: x.kind, bad: x.off || x.leak };
    });
  // Effect on the bird at time t: more than 1° outside the range lowers health. After the first week there is always some risk of illness
  const effect = (r) => (t) => {
    const x = room(r, t),
      o = Math.abs(x.off),
      n = o > 1 ? Math.min(1, (o - 1) * 0.06) : 0,
      best = x.temp >= BEST[0] && x.temp <= BEST[1];
    return {
      temp: x.temp,
      k: x.off < 0 ? 'cold' : 'heat',
      n,
      risk:
        t < r.since + GRACE
          ? 0
          : ((o ? 1 + Math.min(4, o * 0.4) : best ? 0.65 : 0.9) * (x.dry || x.damp ? 1.6 : 1) * (x.leak ? 3 : 1)) / 30,
    };
  };
  const set = (r, k, v) => {
    r[k] = clamp(Math.round(v), 0, cap(r, k));
    return r[k];
  };
  function buy(f, k) {
    const r = f.room,
      w = f.work;
    if (r.own[k] || w.coins < GEAR[k].price) return false;
    w.coins -= GEAR[k].price;
    r.own[k] = 1;
    return true;
  }
  return { GRACE, SAFE, BEST, DAMP, KIND, GEAR, day, setup, cap, kind, outside, room, ahead, effect, set, buy };
})();
if (typeof module !== 'undefined') module.exports = Sky;
