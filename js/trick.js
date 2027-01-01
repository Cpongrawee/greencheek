/* trick.js: clicker training: click exactly when the bird does the move, then give a treat. 5 tries per round */
'use strict';
const makeTrick = (X) => {
  const { V, lerp, clamp, smooth } = K,
    { W, B, L } = X,
    PI = Math.PI,
    R = Math.random,
    nm = () => X.S.name || tr('นก', 'Birdie');
  const LIST = {
    step: { th: tr('ก้าวขึ้นนิ้ว', 'Step up'), how: tr('เก่งขึ้นทุกครั้งที่ขึ้นมือ', 'Improves every time it steps onto your hand') },
    recall: {
      th: tr('บินมาหาเมื่อเรียก', 'Come when called'),
      how: tr('เก่งขึ้นทุกครั้งที่ปล่อยบินแล้วเรียกกลับมา', 'Improves every time you let it fly and call it back'),
    },
    spin: { th: tr('หมุนตัว', 'Turn around'), see: tr('หมุนตัว', 'turns around'), d: 2.4, win: () => [0.14, 0.9] },
    wave: { th: tr('โบกขา', 'Wave'), see: tr('ยกขาขึ้นโบก', 'lifts a foot to wave'), d: 2.5, win: () => [0.12, 0.9] },
    basket: {
      th: tr('เก็บบอลใส่ตะกร้า', 'Ball in the basket'),
      see: tr('คาบลูกบอล', 'picks up the ball'),
      d: 5.2,
      win: (k) => [0.2, drop(k) + 0.09],
    }, // only count while the ball is in the beak
  };
  const drop = (k) => (k >= 0.95 ? 0.68 : k >= 0.6 ? 0.47 : 0.36); // the better the skill, the longer it can carry
  let q = null,
    bk = null; // the training round, and the ball move being played
  const ballBack = () => {
    W.ball.position.copy(W.ballHome);
    W.ball.visible = true;
  };

  function perform(id, k, done) {
    if (id !== 'basket') return B.play(id, LIST[id].d, -1, done, k);
    ballBack();
    bk = { t: 0, d: LIST.basket.d, k, done, held: false, out: false, v: 0 };
  }
  function ball(dt) {
    bk.t += dt;
    const p = clamp(bk.t / bk.d),
      go = bk.k >= 0.95 ? 1 : bk.k >= 0.6 ? 0.5 : 0,
      bump = (a, z) => Math.sin(PI * clamp((p - a) / (z - a))),
      l = smooth(0.02, 0.12, p) * (1 - smooth(0.38, 0.5, p)),
      r = go * smooth(0.38, 0.52, p) * (1 - smooth(0.84, 0.95, p)),
      dip = bump(0.12, 0.38),
      put = go === 1 ? bump(0.52, 0.82) : 0;
    B.ext = {
      turn: -0.16 * l + 1.06 * r,
      lean: 0.52 * dip + 0.5 * put,
      pitch: 0.62 * dip + 0.6 * put,
      jaw: (p > 0.16 && p < 0.24 ? 0.5 : 0) + (bk.out && p < 0.8 ? 0.35 : 0),
    };
    B.gaze = null;
    B.wa = { yaw: 0, pitch: 0, roll: 0 };
    B.nextLook = 0.5;
    const end = drop(bk.k),
      beak = B.beakWorld(),
      o = W.ball.position;
    if (p > 0.24 && !bk.held) {
      bk.held = true;
      X.buzz(8);
    }
    if (bk.held && !bk.out) o.lerp(beak, Math.min(1, dt * 18));
    if (p > end && !bk.out) {
      bk.out = true;
      bk.v = 0;
    }
    if (bk.out) {
      bk.v += dt * 7;
      if (go === 1) {
        o.lerp(W.ballEnd, Math.min(1, dt * 12));
      } else {
        o.y -= bk.v * dt;
        if (o.y < -3) W.ball.visible = false;
      }
    }
    if (p >= 1) {
      const f = bk.done;
      bk = null;
      B.ext = {};
      if (f) f();
    }
  }

  // ---------- Training round ----------
  const skill = (id) => X.S.tricks[id] || 0;
  function start(id) {
    const S = X.S;
    X.close();
    if (!X.free()) return X.say(tr('ทำทีละอย่างก่อนนะ', 'One thing at a time'));
    if ((S.day.train || 0) >= 3 && !S.demo)
      return X.say(tr(`${nm()} เบื่อฝึกแล้ววันนี้ พรุ่งนี้ค่อยต่อ`, `${nm()} has had enough training today. Continue tomorrow`));
    if (S.bar.energy < 14) return X.say(tr(`${nm()} เหนื่อยอยู่ ให้พักก่อน`, `${nm()} is tired. Rest first`));
    if (id === 'basket') {
      W.kit.visible = true;
      ballBack();
    }
    X.solo(true);
    q = { id, rep: 0, got: 0, st: 'gap', t: 1.6, fake: 1, d: 1 };
    X.say(tr(`กดคลิกตอนที่ ${nm()} ${LIST[id].see}`, `Click at the moment ${nm()} ${LIST[id].see}`), 9);
    X.dock();
  }
  function stop(msg) {
    if (!q) return;
    const { id, got, rep } = q;
    q = null;
    bk = null;
    B.ext = {};
    B.act = null;
    W.kit.visible = false;
    X.solo(false);
    const S = X.S,
      s = skill(id);
    if (rep) {
      L.nudge(S, 'busy', 2);
      S.day.train = (S.day.train || 0) + 1;
      L.bond(S, 'care', 0.3 * got);
      L.add(S, { mood: got * 1.5, energy: -4 });
      X.gift(L.care(S, 'love'));
    }
    const first = s >= 100 && X.note(id);
    X.say(
      first
        ? tr(
            `${nm()} ${LIST[id].th}ได้แล้ว! สั่งได้ทุกเมื่อ`,
            `${nm()} learned a trick: ${lc(LIST[id].th)}! Ask for it any time`,
          )
        : rep
          ? tr(
              `คลิกถูก ${got} จาก ${rep} ครั้ง ฝีมือ ${Math.round(s)}%`,
              `${got} of ${rep} clicks were right. Skill ${Math.round(s)}%`,
            )
          : tr('ไว้ค่อยฝึกกันใหม่', 'Training can wait'),
      8,
    );
    if (first) W.spark(B.headWorld(), 18);
    X.save();
    X.hud();
    X.dock();
  }
  function next() {
    q.rep++;
    if (q.rep >= 5) return stop();
    Object.assign(q, { st: 'gap', t: 0.5 + R() * 0.7, fake: 1 + ((R() * 2) | 0) });
  }
  function step(dt) {
    if (bk) ball(dt);
    if (!q) return;
    q.t -= dt;
    if (q.t > 0) return;
    if (q.st === 'gap') {
      if (q.fake-- > 0) {
        const l = ['tilt', 'shake', 'bob', 'wag', 'bow'].filter((a) => a !== q.last);
        q.last = l[(R() * l.length) | 0];
        B.play(q.last, 1.25);
        q.st = 'fake';
        q.t = 1.4;
      } else {
        const T = LIST[q.id],
          s = skill(q.id);
        q.st = 'act';
        q.d = q.t = T.d;
        q.k = s >= 85 ? 1 : lerp(0.42, 0.92, s / 85);
        perform(q.id, q.k);
      }
    } else if (q.st === 'fake') {
      q.st = 'gap';
      q.t = 0.3;
    } else if (q.st === 'act') {
      X.say(tr('พลาดจังหวะไป ท่าเมื่อกี้แหละ', 'You missed it. That was the move'), 3);
      next();
    } else next();
  }
  function click() {
    if (!q || q.st === 'treat') return;
    X.buzz(12);
    X.tick();
    const S = X.S;
    if (q.st === 'act') {
      const p = 1 - q.t / q.d,
        [a, z] = LIST[q.id].win(q.k),
        mid = 1 - Math.abs((p - (a + z) / 2) / ((z - a) / 2));
      if (mid > 0) {
        const top = mid > 0.55,
          s = skill(q.id);
        S.tricks[q.id] = Math.min(100, s + (top ? 11 : 7) * (1 - s / 260));
        q.got++;
        q.st = 'treat';
        q.t = Math.max(1.5, bk ? q.t + 1 : 1.5);
        X.say(
          top
            ? tr('เป๊ะ! คลิกแล้วให้ขนมทันที', 'Perfect! Click, then a treat straight away')
            : tr('ดี! มันเริ่มเข้าใจแล้ว', 'Good! It is starting to understand'),
          3,
        );
        W.spark(B.headWorld(), top ? 8 : 4);
        if (!bk) B.play('eat', 1.3);
        L.add(S, { food: 1, mood: 1 });
        return;
      }
    }
    if (!bk) B.play('tilt', 0.9);
    X.say(tr('ยังไม่ใช่ท่านั้น มันงงเลย รอจังหวะก่อน', 'That was not the move, and now it is confused. Wait for it'), 3);
    if (q.st !== 'act') {
      q.st = 'gap';
      q.t = 1.1;
      q.fake = Math.max(1, q.fake);
    }
  }
  // ask for a trick it already knows
  function cue(id) {
    X.close();
    if (!X.free()) return X.say(tr('ทำทีละอย่างก่อนนะ', 'One thing at a time'));
    const S = X.S,
      ok = R() < 0.55 + S.trust / 250 + S.bar.mood / 500;
    if (!ok) {
      B.play('preen', 2);
      return X.say(tr(`${nm()} ไซ้ขนเฉย วันนี้ไม่มีอารมณ์`, `${nm()} just keeps preening. Not in the mood today`));
    }
    if (id === 'basket') {
      W.kit.visible = true;
      X.solo(true);
    }
    X.busy(true);
    perform(id, 1, () => {
      setTimeout(() => {
        W.kit.visible = false;
        X.solo(false);
        X.busy(false);
      }, 900);
      W.spark(B.headWorld(), 8);
      L.add(S, { mood: 4 });
      L.bond(S, 'care', 0.2);
      X.say(tr(`${nm()} ${LIST[id].th}ให้ดู!`, `${nm()} shows you a trick: ${lc(LIST[id].th)}!`), 5);
      B.play('bow', 1.3);
      X.save();
    });
  }
  return {
    LIST,
    start,
    stop,
    click,
    step,
    cue,
    perform,
    state: () => q && { st: q.st, p: 1 - q.t / q.d, win: LIST[q.id].win(q.k || 0.42) },
    on: () => !!q,
    busy: () => !!q || !!bk,
    dots: () => (q ? tr(`ครั้งที่ ${q.rep + 1} จาก 5`, `Try ${q.rep + 1} of 5`) : ''),
    reset() {
      q = bk = null;
      W.kit.visible = false;
    },
  };
};
