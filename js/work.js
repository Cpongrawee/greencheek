/* work.js: rules for work and money: focus sessions, coins, supplies, sitter and memorial. No drawing, so it can be tested alone
   Everything is stored in F.work, in the same save as the bird. Times are in milliseconds */
'use strict';
const Work = (() => {
  const L = typeof module !== 'undefined' ? require('./life.js') : Life,
    MIN = 6e4,
    HALF = 30 * MIN,
    PAY = 10,
    KEEP = 2 * L.DAY,
    SITMAX = 7;
  // n: pieces per purchase, fresh: fresh food that keeps for two days
  const SHOP = {
    formula: {
      price: 30,
      n: 4,
      unit: tr('มื้อ', 'meals'),
      th: tr('อาหารลูกป้อน', 'Chick formula'),
      d: tr('ผงชง 4 มื้อ พอสำหรับหนึ่งวัน', 'Powder for 4 meals, enough for one day'),
    },
    plate: {
      price: 30,
      n: 1,
      unit: tr('ถ้วย', 'cups'),
      th: tr('จานหลัก', 'Main dish'),
      d: tr('หนึ่งถ้วย อยู่ได้ราวหนึ่งวัน', 'One cup lasts about a day'),
    },
    greens: {
      price: 20,
      n: 1,
      unit: tr('ถ้วย', 'cups'),
      fresh: 1,
      th: tr('ผักสดรวม', 'Fresh greens'),
      d: tr(
        'หมดหรือค้างใน 9 ชั่วโมง บำรุงสุขภาพ เก็บในตู้ได้ 2 วัน',
        'Gone or stale in 9 hours. Good for health. Keeps 2 days in the cupboard',
      ),
    },
    corn: {
      price: 25,
      n: 1,
      unit: tr('ถ้วย', 'cups'),
      fresh: 1,
      th: tr('ข้าวโพดกับพริกหวาน', 'Corn and bell pepper'),
      d: tr('หมดหรือค้างใน 10 ชั่วโมง เก็บในตู้ได้ 2 วัน', 'Gone or stale in 10 hours. Keeps 2 days in the cupboard'),
    },
    fruit: {
      price: 20,
      n: 1,
      unit: tr('ถ้วย', 'cups'),
      fresh: 1,
      th: tr('ผลไม้สด', 'Fresh fruit'),
      d: tr(
        'หมดหรือค้างใน 7 ชั่วโมง นกชอบ เก็บในตู้ได้ 2 วัน',
        'Gone or stale in 7 hours. A favourite. Keeps 2 days in the cupboard',
      ),
    },
    seed: {
      price: 5,
      n: 1,
      unit: tr('ครั้ง', 'servings'),
      th: tr('เมล็ดทานตะวัน', 'Sunflower seeds'),
      d: tr(
        'ขนม วันละครั้งกำลังดี ให้บ่อยกว่านั้นหลายวันจะป่วย',
        'A treat. Once a day is about right; more than that for several days makes a bird sick',
      ),
    },
    med: {
      price: 10,
      n: 1,
      unit: tr('โดส', 'doses'),
      th: tr('ยา', 'Medicine'),
      d: tr('ป่วยหนึ่งครั้งใช้ 3 โดส', 'One illness takes 3 doses'),
    },
  };
  const EGG = 480,
    sitPrice = (f) => 40 + 15 * Math.max(0, f.birds.filter((b) => !b.empty).length - 1);

  // decorations: the first of each kind is already owned. Things once earned by full days of care still belong to the player
  const DECOR = { perch: [0, 60, 80], toy: [0, 50, 100, 150], bloom: [0, 50, 70], light: [0, 120] };
  const had = (f) => L.GIFTS.slice(0, f.good || 0).map((g) => g[0] + g[1]),
    owns = (w, k, i) => i === 0 || w.deco.includes(k + i);
  function decorate(w, k, i) {
    if (owns(w, k, i) || !DECOR[k][i] || !pay(w, DECOR[k][i])) return false;
    w.deco.push(k + i);
    return true;
  }

  // first time with these rules: supplies for three days, medicine for one illness, and the bird starts at full health
  function setup(f, now) {
    if (f.work) {
      if (!f.work.deco) f.work.deco = had(f);
      return f.work;
    }
    const grown = f.birds.some((b) => b.hatched && L.grow(b, now) >= L.ROOST);
    f.work = {
      v: 1,
      since: now,
      coins: 0,
      stock: { formula: grown ? 0 : 12, plate: grown ? 3 : 0, seed: 0, med: 3 },
      fresh: { greens: [], corn: [], fruit: [] },
      run: null,
      log: [],
      deco: had(f),
      label: '',
      bell: true,
      sit: 0,
      graves: [],
    };
    f.birds.forEach((b) => {
      if (b.hatched) {
        b.bar.health = 100;
        b.sick = null;
        b.low = 0;
      }
    });
    return f.work;
  }

  // ---------- Focus sessions ----------
  // One rule for every length: each full 30 minutes earns 10 coins and allows one trip. TIMES: session length and the break after it, in minutes
  // the length is always read from end - at, so old saves without a choice are 30 minutes
  const TIMES = { 30: 5, 45: 10, 60: 10, 90: 15, 120: 20 },
    mins = (r) => Math.round((r.end - r.at) / MIN),
    worth = (min) => Math.floor((min * PAY) / 30),
    halves = (ms) => Math.max(0, Math.floor(ms / HALF + 1e-6));
  const done = (l) => (l[2] ? l[3] : Math.floor(l[3] / 30) * 30),
    begun = (l) => l[0] - l[3] * MIN,
    ends = (l) => [...Array((done(l) / 30) | 0)].map((_, i) => begun(l) + (i + 1) * HALF); // done: minutes that count as work. A session stopped early counts only full half hours
  function start(w, now, label = '', min = w.min) {
    w.min = TIMES[min] ? +min : 30;
    w.label = tidy(label);
    w.run = { kind: 'focus', at: now, end: now + w.min * MIN, label: w.label };
    return w.run;
  }
  // hands each full half hour to trip.js, which decides what the bird brings home
  const share = (w, r, to) => {
    for (let i = 0; i < halves(to - r.at); i++)
      (w.back = w.back || []).push({
        at: r.at + i * HALF,
        end: r.at + (i + 1) * HALF,
        trip: (r.trips || []).find((q) => q.i === i),
      });
  };
  // Settle by real time: a finished session pays and goes into the break. After the break it waits for the player to start. Returns what just happened
  const LOG = 1000,
    book = (w, row) => {
      w.log.push(row);
      hues(w, row[1]);
      while (w.log.length > LOG) {
        const o = w.log.shift();
        shelve(w, o);
        if (done(o)) {
          w.old = w.old || [0, 0];
          w.old[0] += o[2] ? 1 : 0;
          w.old[1] += done(o);
        }
      }
    }; // account storage is limited to 256 KB: old entries become totals, with minutes per day and subject in w.past
  function settle(w, now) {
    const out = [];
    let r = w.run;
    if (r) {
      const d = r.end - r.at;
      if (r.end - now > d + 2 * MIN) {
        r.at = now;
        r.end = now + d;
      }
    } // the clock was set back while the game was closed
    if (r && r.kind === 'focus' && now >= r.end) {
      const m = mins(r);
      w.coins += worth(m);
      book(w, [r.end, r.label, 1, m]);
      share(w, r, r.end);
      r = w.run = { kind: 'rest', at: r.end, end: r.end + (TIMES[m] || 5) * MIN, label: r.label };
      out.push('paid');
    }
    if (r && r.kind === 'rest' && now >= r.end) {
      w.run = null;
      out.push('rested');
    }
    return out;
  }
  // Stopped early: keep the coins and trips of every full half hour and return the coins. If the time is up exactly when Stop is tapped, the session counts as complete
  function stop(w, now) {
    const r = w.run;
    if (!r) return 0;
    if (r.kind !== 'focus') {
      w.run = null;
      return 0;
    }
    if (now >= r.end) {
      settle(w, now);
      return 0;
    }
    const got = halves(now - r.at) * PAY;
    w.coins += got;
    book(w, [now, r.label, 0, Math.max(0, Math.floor((now - r.at) / MIN))]);
    share(w, r, now);
    w.run = null;
    return got;
  }

  // Two devices went separate ways: sessions paid in a that b does not know move to b with their coins. Sessions that overlap b's do not count, so nothing is paid twice. Sessions stopped before the first half hour move too, with zero coins, because the work record counts every minute
  function carry(a, b, now) {
    if (!a || !b || a === b) return 0;
    let n = 0;
    const over = (l, at, end) => end > begun(l) && at < l[0] - 2 * MIN;
    for (const l of a.log.slice(-60))
      if (
        l[3] > 0 &&
        now - l[0] < 2 * L.DAY &&
        !b.log.some((x) => over(l, begun(x), x[0])) &&
        !(b.run && b.run.kind === 'focus' && over(l, b.run.at, b.run.end))
      ) {
        b.log.push(l);
        hues(b, l[1]);
        b.coins += worth(done(l));
        n++;
      }
    if (n) b.log.sort((x, y) => x[0] - y[0]);
    return n;
  }

  // ---------- Work record: real minutes, including sessions stopped early. Not related to coins ----------
  const tidy = (s) =>
      String(s || '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 30)
        .trim(),
    REST = ' ',
    HUES = 6,
    NAMES = 60; // REST: old subjects merged into "other". A typed name can never be a single space
  const day0 = (t, n = 0) => {
    const d = new Date(t);
    d.setHours(0, 0, 0, 0);
    if (n) d.setDate(d.getDate() + n);
    return d.getTime();
  };
  // splits a session by day. One that crosses midnight gives two parts with the same total
  function pieces(l) {
    const out = [];
    let a = begun(l),
      left = l[3] || 0;
    while (left > 0) {
      const next = day0(a, 1),
        last = l[0] <= next,
        m = last ? left : Math.min(left, Math.round((next - a) / MIN));
      if (m) out.push({ day: day0(a), at: a, end: last ? l[0] : next, min: m, name: l[1], id: l[0] });
      if (last) break;
      left -= m;
      a = next;
    }
    return out;
  }
  // Sessions too old to keep become minutes per day and subject: past.names are the names, past.d[day] is [name index, minutes, ...]. With too many names, the smallest merge into REST, so the save cannot grow forever
  const slot = (p, name) => {
    let i = p.names.indexOf(name);
    if (i < 0) {
      i = p.names.indexOf(null);
      if (i < 0) i = p.names.length;
      p.names[i] = name;
    }
    return i;
  };
  const pour = (row, i, m) => {
    for (let q = 0; q < row.length; q += 2)
      if (row[q] === i) {
        row[q + 1] += m;
        return;
      }
    row.push(i, m);
  };
  function fuse(p, from, to) {
    for (const k in p.d) {
      const old = p.d[k],
        row = [];
      for (let q = 0; q < old.length; q += 2) pour(row, old[q] === from ? to : old[q], old[q + 1]);
      p.d[k] = row;
    }
    p.names[from] = null;
  }
  function shelve(w, l) {
    const parts = pieces(l);
    if (!parts.length) return;
    const p = (w.past = w.past || { names: [], d: {} });
    for (const x of parts) {
      const k = L.dayKey(x.day);
      pour((p.d[k] = p.d[k] || []), slot(p, x.name), x.min);
    }
    if (p.names.filter((n) => n !== null).length <= NAMES) return;
    const sum = p.names.map(() => 0);
    for (const k in p.d) for (let q = 0; q < p.d[k].length; q += 2) sum[p.d[k][q]] += p.d[k][q + 1];
    const small = p.names
        .map((n, i) => i)
        .filter((i) => p.names[i] && p.names[i] !== REST)
        .sort((a, b) => sum[a] - sum[b])
        .slice(0, NAMES / 2),
      to = slot(p, REST);
    small.forEach((i) => fuse(p, i, to));
  }
  // adds up time between from and to: total, per subject, per day, per hour. old: some days only have a total
  function tally(w, from, to) {
    const by = new Map(),
      days = new Map(),
      hours = Array(24).fill(0),
      parts = [],
      ids = new Set();
    let min = 0,
      old = false;
    const add = (day, name, m) => {
      min += m;
      by.set(name, (by.get(name) || 0) + m);
      const d = days.get(day) || days.set(day, { min: 0, by: new Map() }).get(day);
      d.min += m;
      d.by.set(name, (d.by.get(name) || 0) + m);
    };
    for (const l of w.log)
      if (l[0] > from && begun(l) < to)
        for (const x of pieces(l)) {
          if (x.at >= to || x.end <= from) continue;
          const end = Math.min(x.end, to),
            m = end < x.end ? Math.min(x.min, Math.round((end - x.at) / MIN)) : x.min;
          if (!m) continue;
          add(x.day, x.name, m);
          parts.push(x);
          ids.add(x.id);
          for (let t = x.at; t < end;) {
            const d = new Date(t),
              h = d.getHours(),
              n = Math.min(end, d.setMinutes(60, 0, 0));
            hours[h] += (n - t) / MIN;
            t = n;
          }
        }
    if (w.past)
      for (let t = day0(from); t < to; t = day0(t, 1)) {
        const r = w.past.d[L.dayKey(t)];
        if (r) {
          old = true;
          for (let q = 0; q < r.length; q += 2) add(t, w.past.names[r[q]], r[q + 1]);
        }
      }
    return {
      min,
      n: ids.size,
      old,
      hours,
      days,
      parts: parts.sort((a, b) => a.at - b.at),
      by: [...by].sort((a, b) => b[1] - a[1]),
    };
  }
  const today = (w, now) => tally(w, day0(now), day0(now, 1)).min;
  const first = (w, now) => {
    let t = day0(now);
    for (const l of w.log) if (l[3] > 0) t = Math.min(t, day0(begun(l)));
    if (w.past)
      for (const k in w.past.d) {
        const [y, m, d] = k.split('-').map(Number);
        t = Math.min(t, new Date(y, m - 1, d).getTime());
      }
    return t;
  }; // first day with an entry
  const week0 = (t) => day0(t, -new Date(t).getDay()),
    month0 = (t, n = 0) => {
      const d = new Date(t);
      return new Date(d.getFullYear(), d.getMonth() + n, 1).getTime();
    }; // weeks start on Sunday
  // minutes more or less than the week before. This week is only compared up to the same day and time. Returns null if the week before was empty
  function versus(w, t, now) {
    const a = week0(t),
      b = day0(a, 7),
      p = day0(a, -7);
    if (!tally(w, p, a).min) return null;
    const d = new Date(now);
    d.setDate(d.getDate() - 7);
    return tally(w, a, b).min - tally(w, p, now < b ? d.getTime() : a).min;
  }
  // the two busiest hours of the month, when there is enough data
  const peak = (x) => {
    if (x.n < 10 || x.old) return -1;
    let b = 0;
    for (let h = 1; h < 23; h++) if (x.hours[h] + x.hours[h + 1] > x.hours[b] + x.hours[b + 1] + 1e-6) b = h;
    return b;
  };

  // Subject colours: the first six get one, later ones are grey (-1) until the player chooses. w.subs only keeps subjects with a colour or a choice, and subjects no longer in the record give theirs back. add: a new subject that takes a free colour
  function hues(w, add) {
    const seen = new Set((w.past ? w.past.names : []).concat(w.log.map((l) => l[1])).filter((n) => n && n !== REST)),
      all = !w.subs,
      subs = (w.subs = (w.subs || []).filter((s) => seen.has(s[0]))),
      got = new Map(subs);
    for (const n of seen)
      if (!got.has(n)) {
        const used = new Set(got.values());
        let i = 0;
        while (used.has(i)) i++;
        if (i >= HUES || (!all && n !== add)) i = -1;
        else subs.push([n, i]);
        got.set(n, i);
      }
    return got;
  }
  const tint = (w, name, i) => {
    if (!hues(w).has(name) || !(i >= -1 && i < HUES)) return false;
    const s = w.subs.find((x) => x[0] === name);
    if (s) s[1] = i;
    else w.subs.push([name, i]);
    return true;
  };
  // rename a subject everywhere. If the new name exists, both become one and keep its colour
  function rename(w, from, to) {
    to = tidy(to);
    if (!from || !to || from === to || from === REST) return false;
    const has = hues(w).has(to),
      s = w.subs.find((s) => s[0] === from);
    if (!hues(w).has(from)) return false;
    if (s) {
      if (has) w.subs.splice(w.subs.indexOf(s), 1);
      else s[0] = to;
    }
    w.log.forEach((l) => {
      if (l[1] === from) l[1] = to;
    });
    if (w.label === from) w.label = to;
    if (w.run && w.run.label === from) w.run.label = to;
    const p = w.past,
      a = p ? p.names.indexOf(from) : -1;
    if (a >= 0) {
      const b = p.names.indexOf(to);
      if (b >= 0) fuse(p, a, b);
      else p.names[a] = to;
    }
    return true;
  }
  const mark = (w, id, name) => {
    const l = w.log.find((x) => x[0] === id);
    if (!l) return false;
    hues(w);
    l[1] = tidy(name);
    hues(w, l[1]);
    return true;
  }; // change the subject of one session. Its time does not change
  const recent = (w, n = 4) => {
    const out = [];
    for (let i = w.log.length - 1; i >= 0 && out.length < n; i--) {
      const x = w.log[i][1];
      if (x && !out.includes(x)) out.push(x);
    }
    return out;
  };

  // ---------- Supplies ----------
  const spoil = (w, now) => {
    let n = 0;
    for (const k in w.fresh) {
      const a = w.fresh[k],
        b = a.filter((t) => now - t < KEEP);
      n += a.length - b.length;
      w.fresh[k] = b;
    }
    return n;
  };
  const count = (w, id, now) => (SHOP[id].fresh ? w.fresh[id].filter((t) => now - t < KEEP).length : w.stock[id] || 0);
  function buy(w, id, now) {
    const x = SHOP[id];
    if (!x || w.coins < x.price) return false;
    w.coins -= x.price;
    if (x.fresh) w.fresh[id].push(now);
    else w.stock[id] = (w.stock[id] || 0) + x.n;
    return true;
  }
  function take(w, id, now) {
    if (!count(w, id, now)) return false;
    if (SHOP[id].fresh) {
      spoil(w, now);
      w.fresh[id].shift();
    } else w.stock[id]--;
    return true;
  }
  const pay = (w, n) => {
    if (w.coins < n) return false;
    w.coins -= n;
    return true;
  };

  // sitter: paid in advance by the day, at most seven days from now
  const sitDays = (w, now) =>
    Math.max(0, Math.min(SITMAX, Math.floor(SITMAX - Math.max(0, w.sit - now) / L.DAY + 1e-6)));
  function sitter(f, days, now) {
    const w = f.work;
    if (days < 1 || days > sitDays(w, now) || !pay(w, sitPrice(f) * days)) return false;
    w.sit = Math.max(w.sit, now) + days * L.DAY;
    return true;
  }

  // ---------- Death and a new egg ----------
  // when the last bird dies, one empty place is left for a new egg
  const hollow = (now) => Object.assign(L.fresh(now), { empty: true });
  function bury(f, id, now) {
    const i = f.birds.findIndex((b) => b.id === id),
      b = f.birds[i];
    if (!b || !b.dead) return null;
    const keep = f.birds[f.cur];
    const g = {
      id,
      name: b.name,
      skin: b.skin,
      seed: b.seed,
      born: b.born,
      hatched: b.hatched,
      came: b.came || 0,
      died: b.dead,
      cause: b.cause,
      trust: Math.round(b.peak),
      age: L.grow(b, b.dead),
      shown: L.shown(b, b.dead),
      log: b.log.slice(),
    };
    f.work.graves.push(g);
    f.birds.splice(i, 1);
    if (f.pair && (f.pair.a === id || f.pair.b === id)) f.pair = null;
    if (!f.birds.length) {
      const h = hollow(now);
      h.id = f.nid++;
      f.birds.push(h);
    }
    f.cur = Math.max(0, f.birds.indexOf(keep));
    return g;
  }
  function egg(f, now, R) {
    if (f.birds.length >= L.MAX || !pay(f.work, EGG)) return null;
    const e = L.fresh(now, R);
    e.id = f.nid++;
    const i = f.birds.findIndex((b) => b.empty);
    if (i >= 0) f.birds.splice(i, 1, e);
    else f.birds.push(e);
    return e;
  }

  // before moving time forward, tell the cage who is home and until when a sitter is paid
  const brief = (f, now) => {
    const c = f.cage;
    c.ids = f.birds.filter((b) => b.hatched && !b.dead).map((b) => b.id);
    c.n = f.birds.filter((b) => b.hatched && !b.dead && L.grow(b, now) >= L.ROOST).length;
    c.sit = f.work ? f.work.sit : 0;
  };

  return {
    DECOR,
    owns,
    decorate,
    tidy,
    REST,
    HUES,
    day0,
    week0,
    month0,
    pieces,
    tally,
    first,
    versus,
    peak,
    hues,
    tint,
    rename,
    mark,
    recent,
    TIMES,
    HALF,
    PAY,
    mins,
    worth,
    halves,
    ends,
    EGG,
    SITMAX,
    SHOP,
    setup,
    start,
    settle,
    stop,
    carry,
    today,
    count,
    spoil,
    buy,
    take,
    pay,
    sitPrice,
    sitDays,
    sitter,
    bury,
    egg,
    brief,
  };
})();
if (typeof module !== 'undefined') module.exports = Work;
