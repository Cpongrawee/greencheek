/* kin.js: the bird family: other birds in the scene, DNA test, adoption, pairing, eggs and new homes for chicks */
'use strict';
const makeKin = (X) => {
  const { V, lerp, clamp } = K,
    { W, L, esc } = X,
    R = Math.random,
    pool = [],
    pics = {},
    seats = ['swing', 'limb'];
  const label = (b) => b.name || (b.hatched ? tr('ลูกนก', 'Chick') : tr('ไข่', 'Egg')),
    birds = () => X.F.birds,
    by = (id) => birds().find((b) => b.id === id),
    sexTh = (g) => (g.sex === 'M' ? tr('ตัวผู้', 'Male') : tr('ตัวเมีย', 'Female'));
  const partner = (s) => {
    const p = X.F.pair;
    return p && (p.a === s.id || p.b === s.id) ? by(p.a === s.id ? p.b : p.a) || null : null;
  };
  const mate = () => (X.S.hatched ? partner(X.S) : null);

  const rest = (b, t) => (L.asleep(b, t) && !X.F.demo ? 1 : 0);

  // the parents take turns guarding eggs and chicks, one hour each
  const guard = () => {
    const k = X.S.kin;
    if (!k || X.at() === 'perch') return null;
    const l = k.map(by).filter(Boolean);
    return l[Math.floor(X.now() / L.H) % l.length] || null;
  };

  // ---------- Other birds in the scene: a pair shares the perch, the rest use the swing and branches ----------
  function sync() {
    const S = X.S,
      t = X.now(),
      m = X.at() === 'perch' && !X.alone() ? mate() : null,
      l =
        X.at() === 'perch'
          ? birds()
              .filter((b) => b !== S && b.hatched && L.grow(b, t) >= 0.55)
              .sort((a, b) => (b === m) - (a === m))
              .slice(0, m ? 3 : 2)
          : [guard()].filter(Boolean);
    let s = 0;
    pool.forEach((o, i) => {
      if (!l[i]) {
        o.m.root.visible = false;
        o.b = null;
        o.at = '';
      }
    });
    l.forEach((b, i) => {
      const o = pool[i] || (pool[i] = { m: new Bird.Model(0.5), at: '', b: null, t: 2 });
      if (!o.m.root.parent) W.scene.add(o.m.root);
      const at = b === m ? 'mate' : X.at() === 'perch' ? seats[s++] : 'guard';
      o.b = b;
      o.m.root.visible = true;
      o.m.setLook({
        g: L.grow(b, t),
        skin: b.skin,
        seed: b.seed,
        fat: lerp(0.86, 1.05, clamp((b.fat - 0.82) / 0.23)),
        crop: 0,
      });
      o.m.U.uMoult.value = b.moult.pins / 100;
      if (o.at !== at) {
        o.at = at;
        const k = spot(o);
        o.m.root.position.copy(seat(k));
        o.m.root.rotation.y = turn(k);
        o.h = 0;
        o.m.mode.sleep = rest(b, t);
      }
    });
    W.seat(
      pool.some((o) => o.b && o.at === 'swing'),
      pool.some((o) => o.b && (o.at === 'limb' || o.at === 'mate')),
    ); // the branch behind the perch appears when a bird uses it
  }
  const seat = (at) => (at === 'mate' ? W.onPerch(0.56) : W.spots[at].clone()),
    turn = (at) => (at === 'mate' ? W.yaw + 0.14 : at === 'swing' ? 0.3 : at === 'guard' ? -0.4 : -0.35);
  // Partners that are not close yet watch from the back branch. Once close, they sit together, and make room when the other eats, plays or is on the player's hand
  const BUSY = ['eat', 'drink', 'askFood', 'askWater', 'toy', 'see'],
    spot = (o) =>
      o.at !== 'mate' ||
      pool.some((q) => q.b && q.at === 'limb') ||
      !((X.F.pair && X.F.pair.bond < 20) || X.onHand() || BUSY.includes(X.job()))
        ? o.at
        : 'limb';
  const shift = (o, dt) => {
    const k = spot(o),
      to = seat(k),
      p = o.m.root.position,
      d = p.distanceTo(to),
      r = o.m.root.rotation;
    r.y += (turn(k) - r.y) * Math.min(1, dt * 5);
    if (d < 0.02) {
      p.copy(to);
      if (o.h) o.m.ext = {};
      o.h = 0;
      return;
    }
    if (!o.h || o.k !== k) {
      o.k = k;
      o.h = 1e-6;
      o.from = p.clone();
    }
    o.h = Math.min(1, o.h + dt / 0.62);
    const e = o.h * o.h * (3 - 2 * o.h),
      w = Math.sin(Math.PI * o.h);
    p.lerpVectors(o.from, to, e);
    p.y += w * 0.5;
    o.m.ext = { wingL: w * 0.9, wingR: w * 0.9, flap: Math.sin(o.h * 60) * 0.5 * w };
  };
  // each bird has its own voice and answers when it hears another call
  const speak = (o, k) => {
    const d = Sound.talk(k, {
      who: o.b.id,
      tone: X.tone(o.b),
      vol: o.at === 'mate' ? 0.7 : 0.42,
      pan: o.at === 'swing' ? -0.6 : o.at === 'guard' ? 0 : 0.5,
      ...(L.grow(o.b, X.now()) < 0.55 ? { rate: 1.32 } : {}),
    });
    if (d) o.m.sing = d;
    return d;
  };
  const heard = (who, mood, d) => {
    if (!['callus', 'happy', 'idle', 'answer', 'excited'].includes(mood) || R() > (mood === 'callus' ? 0.8 : 0.4))
      return;
    const l = pool.filter((o) => o.b && o.b.id !== who && !rest(o.b, X.now())),
      o = l.find((o) => o.at === 'mate') || l[0];
    if (o && !o.say)
      o.say = { t: d + 0.12 + R() * 0.5, k: mood === 'callus' ? 'answer' : mood === 'excited' ? 'excited' : 'idle' };
  };
  function step(dt, clock) {
    const t = X.now();
    for (const o of pool) {
      if (!o.b) continue;
      const m = o.m,
        b = o.b,
        nap = rest(b, t);
      m.mode.sleep += (nap - m.mode.sleep) * Math.min(1, dt);
      m.mode.trust = b.trust;
      m.mode.sick = b.sick ? 1 : 0;
      o.t -= dt;
      if (o.t < 0) {
        o.t = 5 + R() * 8;
        const pair = o.at === 'mate' && spot(o) === 'mate' && X.idle();
        m.gaze =
          o.at === 'guard' && R() < 0.7
            ? V(0, 0.5, 0)
            : pair && R() < 0.6
              ? X.B.headWorld()
              : R() < 0.4
                ? W.cam.position.clone()
                : null;
        if (pair && !nap && X.F.pair.bond > 24 && R() < 0.55) {
          m.play('cuddle', 4, -1);
          if (!X.B.act) X.B.play('cuddle', 4, 1);
        }
        if (!nap && R() < 0.4 && speak(o, R() < 0.4 ? 'happy' : 'idle') && R() < 0.4) X.prompt();
      }
      if (o.say && (o.say.t -= dt) < 0) {
        const k = o.say.k;
        o.say = null;
        if (!nap) speak(o, k);
      }
      shift(o, dt);
      m.update(dt, clock + b.id * 1.7);
    }
  }
  const taken = (k) => pool.some((o) => o.b && o.at === k),
    hit = (ray) => {
      for (const o of pool) if (o.b && o.m.hit(ray)) return o.b;
      return null;
    };

  // ---------- Others in the home: small pictures beside the name. Tap to visit, a red dot means care is needed ----------
  function pic(b, g) {
    const s = g < 0.12 ? 0.04 : g < 0.3 ? 0.2 : g < 1 ? Math.floor(g * 12) / 12 : 1.3,
      k = b.id + b.skin + b.seed + s;
    if (!pics[k]) {
      const c = document.createElement('canvas');
      c.width = 112;
      c.height = 112;
      X.portrait(c, s, b.skin, b.seed, 0.62);
      pics[k] = c.toDataURL('image/jpeg', 0.85);
    }
    return pics[k];
  }
  const face = (b) =>
    b.hatched
      ? `<img alt="" src="${pic(b, L.grow(b, X.now()))}">`
      : b.empty
        ? UI.ic('nest')
        : UI.egg(X.now() - b.born >= L.EGG);
  const alert = (b, t) =>
    b.hatched
      ? b.sick ||
        b.bar.food < 26 ||
        b.bar.clean < 22 ||
        b.bar.mood < 12 ||
        (L.grow(b, t) >= L.ROOST && b.bar.water < 22)
      : t - b.born >= L.EGG || !Object.values(L.eggOk(b, t)).every(Boolean);
  function row() {
    const e = document.getElementById('flock'),
      t = X.now(),
      h = X.F.begun
        ? birds()
            .filter((b) => b !== X.S)
            .map(
              (b) =>
                `<button data-b="${b.id}" class="${alert(b, t) ? 'hot' : ''}${b.low && !b.dead ? ' dying' : ''}" aria-label="${tr(`ไปหา ${esc(label(b))}${b.low && !b.dead ? ' อาการหนักมาก' : alert(b, t) ? ' ต้องดูแล' : ''}`, `Go to ${esc(label(b))}${b.low && !b.dead ? ', critically ill' : alert(b, t) ? ', needs care' : ''}`)}">${face(b)}</button>`,
            )
            .join('')
        : '';
    if (e.dataset.h !== h) {
      e.dataset.h = h;
      e.innerHTML = h;
    }
  }

  // ---------- Family page ----------
  const bars = (o, t) =>
    `<h3>${t}</h3><div class="odds">${Object.entries(o)
      .sort((a, b) => b[1] - a[1])
      .map(
        ([k, p]) =>
          `<div><span>${L.SKIN[k]}</span><i><u style="width:${p * 100}%;background:${dye(k)}"></u></i><b>${p < 0.1 ? (p * 100).toFixed(1) : Math.round(p * 100)}%</b></div>`,
      )
      .join('')}</div>`;
  const dye = (k) =>
    '#' +
    Bird.palette(k)[
      {
        normal: 'back',
        turquoise: 'back',
        pineapple: 'breast',
        cinnamon: 'backT',
        yellowside: 'flank',
        tqcin: 'backT',
        tqys: 'back',
        tqpine: 'edge',
      }[k]
    ].getHexString();
  const genes = (b) => {
    const s = L.splits(b.genes);
    return tr(
      `${sexTh(b.genes)} สี${L.SKIN[b.skin]}${s.length ? ` แฝง${s.join('กับ')}` : ''}`,
      `${sexTh(b.genes)}, ${L.SKIN[b.skin]}${s.length ? `, carries ${s.join(' and ')}` : ''}`,
    );
  };
  function sheet() {
    const F = X.F,
      S = X.S,
      t = X.now(),
      m = mate(),
      p = F.pair,
      grown = L.ripe(S, t);
    let h = '';
    if (!S.hatched) h += `<p>${tr(`เลือกนกที่ฟักแล้วเพื่อดูเรื่องคู่`, `Choose a hatched bird to see its partner`)}</p>`;
    else {
      h += S.sexed
        ? `<p><b>${esc(label(S))}</b> ${tr(`เป็น${L.shown(S, t) ? genes(S) : `${sexTh(S.genes)} ส่วนสีรอดูตอนขนขึ้นครบ`}`, `is ${lc(L.shown(S, t) ? genes(S) : `${sexTh(S.genes)}. Its colour shows when all feathers are in`)}`)}</p>`
        : `<p><b>${esc(label(S))}</b> ${tr(`ยังไม่รู้เพศ กรีนชีคดูจากภายนอกไม่ออก ต้องตรวจจากขนหรือเลือด`, `is still a mystery. Males and females look the same, so it takes a feather or blood test to tell`)}</p><button class="go alt" id="dna"${!L.shown(S, t) ? ' disabled' : ''}>${!L.shown(S, t) ? tr('รอขนขึ้นครบก่อนค่อยตรวจ DNA', 'Wait for all feathers before the DNA test') : tr('ตรวจ DNA หาเพศและสีแฝง', 'DNA test for sex and hidden colours')}</button>`;
      if (m) {
        const dad = S.genes.sex === 'M' ? S : m,
          mum = dad === S ? m : S,
          o = L.odds(dad.genes, mum.genes),
          full = F.birds.length >= L.MAX,
          rest = p.rest > t;
        h += `<h3>${tr(`คู่กับ ${esc(label(m))}`, `Paired with ${esc(label(m))}`)}</h3><p class="sub">${genes(m)}</p><div class="trk"><div><small>${tr(`ความสนิทของคู่`, `Pair bond`)}</small><i><u style="width:${Math.max(3, p.bond)}%"></u></i></div><em>${Math.round(p.bond)}%</em></div>`;
        h += p.lay
          ? `<p>${tr(`แม่นกเข้ากล่องรังบ่อยแล้ว น่าจะออกไข่ในอีก ${X.dur(p.lay - t)}`, `The hen keeps visiting the nest box. Eggs are likely in ${X.dur(p.lay - t)}`)}</p>`
          : p.box
            ? tr(
                '<p>วางกล่องรังแล้ว รอให้สนิทกันอีกนิด</p>',
                '<p>The nest box is in place. Give them a little more time together</p>',
              )
            : `<button class="go" id="box"${p.bond < 60 || rest || full ? ' disabled' : ''}>${full ? tr('บ้านเต็ม 6 ตัวแล้ว', 'The home is full with 6 birds') : rest ? tr(`แม่นกพักอีก ${X.dur(p.rest - t)}`, `The hen rests for another ${X.dur(p.rest - t)}`) : p.bond < 60 ? tr('วางกล่องรังได้เมื่อสนิทถึง 60%', 'The nest box needs a bond of 60%') : tr('วางกล่องรัง', 'Place nest box')}</button>`;
        h +=
          bars(o.M, tr('โอกาสสีของลูกตัวผู้', 'Colour chances for sons')) +
          bars(o.F, tr('โอกาสสีของลูกตัวเมีย', 'Colour chances for daughters'));
      } else if (grown && S.sexed && S.trust >= 50 && F.birds.length < L.MAX && !S.kin && !p)
        h +=
          `<h3>${tr(`รับคู่ให้ ${esc(label(S))}`, `Find a partner for ${esc(label(S))}`)}</h3><p class="sub">${tr(`วันนี้มีสามตัวรอบ้าน พรุ่งนี้จะเป็นอีกชุด`, `Three birds need a home today. Tomorrow there will be others`)}</p>` +
          L.strangers(S, t)
            .map(
              (g, i) =>
                `<button class="pick" data-m="${i}"><canvas width="104" height="104" data-k="${L.looks(g)}"></canvas><span><b>${L.SKIN[L.looks(g)]}</b><small>${sexTh(g)}${L.splits(g).length ? ` ${tr(`แฝง${L.splits(g).join('กับ')}`, `(carries ${L.splits(g).join(' and ')})`)}` : tr(' ไม่มีสีแฝง', ' (no hidden colours)')}</small></span><em>${tr(`480 เหรียญ`, `480 coins`)}</em></button>`,
            )
            .join('');
      else if (!S.kin)
        h += `<h3>${tr(`รับนกตัวที่สอง`, `Adopt a second bird`)}</h3><ul class="todo">${[
          [tr('อายุครบ 52 วัน', '52 days old'), grown],
          [tr('ความไว้ใจถึง 50', 'Trust of 50'), S.trust >= 50],
          [tr('ตรวจ DNA แล้ว', 'DNA tested'), S.sexed],
        ]
          .map(
            ([x, ok]) =>
              `<li class="${ok ? 'ok' : ''}"><span>${x}</span><span>${ok ? tr('พร้อม', 'Ready') : tr('ยัง', 'Not yet')}</span></li>`,
          )
          .join('')}</ul>`;
    }
    h +=
      `<h3>${tr(`สมาชิก ${F.birds.length} จาก ${L.MAX}`, `${F.birds.length} of ${L.MAX} birds`)}</h3>` +
      F.birds
        .map(
          (b) =>
            `<div class="trk"><div><b>${esc(label(b))}</b><small>${b.hatched ? `${L.pickLabel(L.STAGE, L.grow(b, t))} ${L.shown(b, t) ? tr('สี', '') + L.SKIN[b.skin] : tr('ยังไม่รู้สี', 'Colour not known yet')}${b.kin ? tr(' ลูกในบ้าน', ', hatched here') : ''}` : t - b.born >= L.EGG ? tr('พร้อมฟักแล้ว', 'Ready to hatch') : tr(`ฟักในอีก ${X.dur(L.EGG - (t - b.born))}`, `Hatches in ${X.dur(L.EGG - (t - b.born))}`)}</small></div>${b === S ? tr('<em>อยู่ด้วยกัน</em>', '<em>With you</em>') : `<button data-go="${b.id}">${tr(`ไปหา`, `Go to`)}</button>`}</div>${b.kin && b.hatched && L.grow(b, t) >= 1 && F.birds.length > 2 ? `<button class="go alt" data-bye="${b.id}">${tr(`ส่ง ${esc(label(b))} ไปบ้านใหม่`, `Give ${esc(label(b))} a new home`)}</button>` : ''}`,
        )
        .join('');
    if (F.homes.length)
      h += `<p class="sub" style="margin-top:14px">${tr(`ไปอยู่บ้านใหม่แล้ว: ${F.homes.map((x) => esc(x.name || 'ลูกนก')).join(' ')}`, `Living in a new home: ${F.homes.map((x) => esc(x.name || 'Chick')).join(', ')}`)}</p>`;
    X.sheet(tr('ครอบครัวนก', 'Bird family'), h, (b) => {
      b.querySelectorAll('canvas[data-k]').forEach((c, i) => X.portrait(c, 1.3, c.dataset.k, 100 + i));
      const on = (q, f) => b.querySelectorAll(q).forEach((e) => (e.onclick = () => f(e)));
      on('#dna', () => {
        S.sexed = true;
        X.note('dna');
        X.save();
        sheet();
      });
      on('#box', () => {
        p.box = t;
        if (F.demo) p.lay = p.at = t;
        X.save();
        X.close();
        X.say(tr('วางกล่องรังแล้ว แม่นกเดินเข้าไปสำรวจ', 'The nest box is in place. The hen goes in to explore'), 7);
        const e = L.pairStep(F, t);
        if (e) {
          if (F.demo) {
            e.forEach((k) => {
              k.born = t - L.EGG;
            });
            p.rest = 0;
          }
          laid(e);
        }
      }); // in the sample, skip time: the egg is laid and ready to hatch
      on('[data-go]', (e) => {
        X.close();
        X.select(+e.dataset.go);
      });
      on('[data-m]', (e) => adopt(L.strangers(S, t)[+e.dataset.m]));
      on('[data-bye]', (e) => {
        if (!e.dataset.sure) {
          e.dataset.sure = 1;
          e.textContent = tr('แตะอีกครั้งเพื่อยืนยัน', 'Tap again to confirm');
          return;
        }
        const k = by(+e.dataset.bye),
          same = k === S;
        L.rehome(F, k.id, t);
        X.close();
        X.reload(same);
        X.say(
          tr(
            `${label(k)} ไปอยู่บ้านใหม่แล้ว มีคนรอดูแลอยู่`,
            `${label(k)} has moved to a new home, where somebody kind was waiting`,
          ),
          8,
        );
        X.save();
      });
    });
  }
  function adopt(g) {
    const S = X.S;
    X.sheet(
      tr('ยินดีต้อนรับ', 'Welcome'),
      `<div class="hatch"><canvas id="ac" width="256" height="292"></canvas><div><b>${L.SKIN[L.looks(g)]}</b><span>${tr(`${sexTh(g)} โตเต็มวัย`, `${sexTh(g)}, adult`)}</span></div></div><p>${tr(`มันยังไม่รู้จักเราและไม่รู้จัก ${esc(label(S))} ค่อยๆ ให้เวลาทั้งสองตัว`, `It does not know you or ${esc(label(S))} yet. Give them both time`)}</p><label class="sub" for="an">${tr(`ตั้งชื่อให้มัน`, `Name it`)}</label><input type="text" id="an" maxlength="14" autocomplete="off" placeholder="${tr(`ชื่อนก`, `Bird's name`)}"><button class="go" id="ak"${X.rich(Work.EGG) ? '' : ' disabled'}>${X.rich(Work.EGG) ? tr(`พาเข้าบ้าน ${Work.EGG} เหรียญ`, `Bring home for ${Work.EGG} coins`) : tr(`ต้องมี ${Work.EGG} เหรียญ`, `You need ${Work.EGG} coins`)}</button><p class="sub" style="margin-top:10px">${tr(`อาหารจะหมดเร็วขึ้นราวครึ่งหนึ่งต่อนกหนึ่งตัว`, `Each extra bird makes the food run out about half as fast again`)}</p>`,
      (b) => {
        X.portrait(b.querySelector('#ac'), 1.3, L.looks(g), 100);
        b.querySelector('#ak').onclick = () => {
          if (!X.pay(Work.EGG)) return;
          const n = b.querySelector('#an').value.trim().slice(0, 14) || tr('เพื่อนใหม่', 'New friend'),
            m = L.welcome(X.F, S, g, n, X.now());
          X.tie(m);
          X.close();
          X.note('mate');
          X.reload(false);
          X.say(tr(`${label(S)} กับ ${n} มองหน้ากันอยู่ห่างๆ`, `${label(S)} and ${n} look at each other from a distance`), 8);
          W.spark(V(0, 1.6, 0.5), 10);
          X.save();
        };
      },
    );
  }
  // runs every second: how close the pair is, and new eggs
  function tick() {
    const p = X.F.pair;
    if (!p || X.F.demo) return;
    const was = p.bond,
      e = L.pairStep(X.F, X.now());
    if (was < 60 && p.bond >= 60) {
      X.say(
        tr('คู่นี้สนิทกันแล้ว วางกล่องรังได้ในหน้าครอบครัว', 'This pair has bonded. You can place a nest box from the family page'),
        9,
      );
      X.save();
    }
    if (e) laid(e);
  }
  function laid(e) {
    e.forEach(X.tie);
    X.note('eggs');
    X.say(
      tr(
        `มีไข่ ${e.length} ฟองในกล่องรัง! ย้ายเข้าตู้ฟักแล้ว แตะรูปไข่ข้างบนเพื่อไปดู`,
        `${e.length === 1 ? 'There is an egg' : `There are ${e.length} eggs`} in the nest box! Moved to the incubator. Tap the egg above to see`,
      ),
      10,
    );
    W.spark(V(0, 1.4, 0.6), 14);
    X.save();
    X.hud();
    row();
  }
  const crowd = () => pool.filter((o) => o.b && o.at !== 'mate').length,
    apart = () => pool.some((o) => o.b && o.at === 'mate' && X.F.pair && X.F.pair.bond < 20);
  const where = () => {
    const o = pool.find((o) => o.b && o.at === 'mate');
    return o ? o.m.root.position : null;
  };
  return { sync, step, heard, guard, crowd, apart, where, face, mate, taken, hit, row, sheet, tick, label, partner };
};
