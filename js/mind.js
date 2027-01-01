/* mind.js: the bird's mind. It walks, flies, eats, drinks, plays, bathes, calls and asks for attention by itself, depending on what it needs */
'use strict';
const makeMind = (X) => {
  const T = THREE,
    { V, lerp, clamp, smooth } = K,
    { W, B, L } = X,
    PI = Math.PI,
    R = Math.random,
    pick = (a) => a[(R() * a.length) | 0];
  // at: where it is (home or a perch name), x: position on the main perch, face: how far it is turned from its normal direction
  const M = {
    at: 'home',
    x: 0,
    face: 0,
    want: 0,
    q: null,
    i: 0,
    t: 0,
    air: null,
    rest: 2,
    away: 0,
    job: '',
    poop: 40 + R() * 50,
    idle: 0,
    roam: 30 + R() * 25,
    lookT: 0,
    lookP: null,
    bored: 0,
    told: {},
    hang: 0,
    miss: 0,
    dry: 0,
    called: 0,
    soak: 0,
    guest: false,
    ease: 1,
    seek: 45 + R() * 60,
    vine: null,
    drop: null,
    wary: 0,
    feed: 0,
  };
  const me = () => L.persona(X.S); // personality: only changes what it chooses, how often, and how fast
  const near = (a, b) => {
      let d = b - a;
      while (d > PI) d -= 2 * PI;
      while (d < -PI) d += 2 * PI;
      return d;
    },
    nm = () => X.S.name || tr('นก', 'Birdie'),
    now = () => X.now(),
    S = () => X.S,
    C = () => X.F.cage;
  const site = () => W.sites[M.at],
    grown = () => X.at() === 'perch';
  const say = (t, s) => X.say(t, s),
    once = (k, gap, t, s = 5) => {
      const n = performance.now();
      if (M.told[k] && n - M.told[k] < gap * 1000) return false;
      M.told[k] = n;
      say(t, s);
      return true;
    };

  // a partner is next to it: walk only on its own side, and go back to its place afterwards
  const mine = (v) => (X.homeX() ? clamp(X.homeX() + v * 0.3, -0.74, -0.4) : v),
    astray = () => M.at === 'home' && X.homeX() && M.x > -0.36;

  // ---------- Script runner: a script is a list of steps done one by one, and it can always be stopped ----------
  // [kind, value, ...] walk to x, face turns, act plays a pose, wait, do runs at once, fly, hop
  function script(job, steps, o = {}) {
    M.q = steps;
    M.i = -1;
    M.t = 0;
    M.job = job;
    M.fin = o.done || null;
    M.keep = !!o.keep;
    next();
  }
  function next() {
    M.i++;
    M.t = 0;
    if (M.q && M.i >= M.q.length && astray()) {
      M.q = [
        ['face', 0],
        ['walk', X.homeX()],
      ];
      M.i = 0;
    }
    const s = M.q && M.q[M.i];
    if (!s) {
      const f = M.fin;
      M.q = null;
      M.job = '';
      M.fin = null;
      M.rest = (1.2 + R() * 2.6) * M.ease;
      B.pace = 0;
      B.mode.hang = M.hang;
      if (f) f();
      return;
    }
    const [k, a, b, c, , e] = s;
    if (k === 'do') {
      a();
      if (M.q && M.q[M.i] === s) next();
    } else if (k === 'act') {
      const q = B.play(a, b || 1.4, c, null);
      if (q && e) Object.assign(q, e);
      s.on = false;
    } else if (k === 'fly') fly(a, b);
    else if (k === 'rope') climbOn();
    else if (k === 'hop') {
      M.hop = { a: B.root.position.clone(), b: a.clone(), y0: B.root.rotation.y, y1: b, d: c || 0.5 };
    }
  }
  // keep: still carrying something, used when the player's hand arrives just then
  function clear(keep) {
    if (keep !== true) X.letgo();
    if (M.vine) climbOff();
    W.lift = 0;
    if (M.job === 'hang') X.place();
    M.q = null;
    M.job = '';
    M.fin = null;
    M.hop = null;
    B.pace = 0;
    M.hang = B.mode.hang = 0;
    if (B.act && !['nip'].includes(B.act.n)) B.act = null;
    W.lookX = 0;
    M.rest = 2;
  }
  const busy = () => !!M.q || !!M.air;
  function run(dt) {
    if (!M.q || M.air) return;
    const s = M.q[M.i];
    if (!s) return next();
    M.t += dt;
    const [k, a, b, c, d] = s;
    if (k === 'walk') {
      const e = a - M.x,
        v = (b || 0.95) * dt;
      if (Math.abs(e) <= v) {
        M.x = a;
        B.pace = 0;
        next();
      } else {
        M.x += Math.sign(e) * v;
        B.pace = Math.sign(e) * (b || 0.95);
        if (Math.cos(M.face) < 0) B.pace *= -1;
      }
    } else if (k === 'face') {
      M.face = lerp(M.face, a, 1 - Math.exp(-dt * 7));
      if (Math.abs(M.face - a) < 0.05) {
        M.face = a;
        next();
      }
    } else if (k === 'act') {
      if (d) d(dt, M.t / (b || 1.4));
      if (!M.q || M.q[M.i] !== s) return;
      if (!B.act || M.t > (b || 1.4)) next();
    } else if (k === 'rope') {
      if (climb(dt)) next();
    } else if (k === 'wait') {
      if (b) b(dt, M.t);
      if (M.q && M.q[M.i] === s && M.t > a) next();
    } else if (k === 'hop' && M.hop) {
      const h = M.hop,
        p = clamp(M.t / h.d);
      B.root.position.lerpVectors(h.a, h.b, smooth(0, 1, p));
      B.root.position.y += Math.sin(PI * p) * 0.55;
      B.root.rotation.y = h.y0 + near(h.y0, h.y1) * smooth(0, 1, p);
      const w = Math.sin(PI * p);
      B.ext = { wingL: w * 0.8, wingR: w * 0.8, flap: Math.sin(M.t * 40) * 0.5 * w };
      if (p >= 1) {
        M.hop = null;
        B.ext = {};
        next();
      }
    }
  }

  // ---------- Climbing the toy's rope ----------
  // Hops onto the rope above the toy, then climbs like a real parrot: the beak hooks on higher up, the body is pulled up, the feet follow one at a time and the tail hangs as a prop
  // b: height of the body on the rope, f: both feet, all measured from the perch. A gripped point stays fixed on the rope and does not slide
  const RISE = 0.3,
    ARM = 0.6,
    SEAT = 0.23,
    FACE = PI / 2 - 0.34;
  function climbOn() {
    const y = W.ropeLow() + 0.22,
      st = R() < 0.5 ? 0 : 1;
    M.vine = {
      p: 'leap',
      t: 0,
      b: y,
      f: st ? [y - 0.12, y + 0.12] : [y + 0.12, y - 0.12],
      n: 2 + ((R() * 2) | 0),
      a: B.root.position.clone(),
      r: B.root.rotation.y,
      lead: st,
      mate: 0,
    };
    B.vine = {
      k: 0,
      lean: -0.2,
      nod: 0,
      jaw: 0.06,
      bite: 0,
      wing: 0,
      roll: 0,
      at: V(),
      dir: V(0, 1, 0),
      feet: [V(), V()],
    };
    B.play('cling', 999);
    W.lookX = 0.45;
    X.voice('happy', 0.5);
  }
  function climbOff() {
    M.vine = null;
    if (B.act && B.act.n === 'cling') B.act = null;
    W.lift = 0;
    M.x = 0.42;
    M.drop = { a: B.root.position.clone(), r: B.root.rotation.y, t: 0 };
  }
  function climb(dt) {
    const v = M.vine,
      c = B.vine;
    if (!v) return true;
    v.t += dt;
    const go = (p) => {
        v.p = p;
        v.t = 0;
        v.b0 = v.b;
        v.f0 = [...v.f];
      },
      t = v.t;
    c.wing += ((v.p === 'leap' || v.p === 'flap' ? 1 : 0) - c.wing) * Math.min(1, dt * 7);
    c.tail = Math.sin(t * 2.1) * 0.05;
    if (v.p === 'leap') {
      c.k = smooth(0.36, 0.56, t);
      if (t > 0.62) {
        W.push(1.3, 0.35);
        X.rattle();
        go('rest');
        v.d = 0.9;
      }
    } else if (v.p === 'rest') {
      c.k = 1;
      c.bite = 0;
      if (t > v.d) {
        if (v.n-- > 0) {
          v.lead = 1 - v.lead;
          go('climb');
        } else if (!v.mate) {
          v.mate = 1;
          go('flap');
          W.push(0.7, 0.3);
        } else return true;
      }
    } else if (v.p === 'climb') {
      // one step: hook, pull, first foot, second foot, release the beak
      const q = smooth(0.46, 1.16, t),
        foot = (i, a, z) => {
          v.f[i] = v.f0[i] + RISE * smooth(a, z, t);
        };
      if (v.h === undefined || t <= dt) v.h = v.b0 + 1.79;
      v.b = v.b0 + RISE * q;
      foot(v.lead, 0.52, 0.8);
      foot(1 - v.lead, 0.86, 1.14);
      c.bite = smooth(0.02, 0.34, t) * smooth(1.52, 1.26, t);
      c.at.copy(W.rope(v.h));
      c.lean = lerp(-0.2, -0.02, c.bite);
      c.nod = lerp(-0.5, -0.04, q);
      c.jaw = 0.42 * smooth(0.06, 0.22, t) * smooth(0.46, 0.36, t) + 0.09;
      c.roll = (v.lead ? 1 : -1) * 0.14 * Math.sin(PI * q);
      if (t > 0.4 && !v.hit) {
        v.hit = 1;
        W.push((R() - 0.5) * 0.5, (R() - 0.5) * 0.3);
        X.nibble();
      }
      if (t > 1.55) {
        v.hit = 0;
        v.h = undefined;
        go('rest');
        v.d = v.n > 0 ? 0.15 + R() * 0.45 : 1.5;
        if (v.n <= 0) {
          M.lookP = 'cam';
          M.lookT = 3;
        }
      }
    } else if (v.p === 'flap') {
      if (R() < dt * 4) W.push((R() - 0.4) * 0.5, (R() - 0.5) * 0.3);
      L.add(S(), { fun: dt * 5, energy: -dt * 0.4 });
      if (R() < dt * 9) X.flap(0.25);
      if (t > 1.9) {
        go('rest');
        v.d = 1.5;
        M.lookP = 'cam';
        M.lookT = 3;
        X.voice('happy', 0.8);
      }
    }
    // the body hangs from the rope where it grips
    const y = W.yaw + FACE,
      d = V(Math.sin(y), 0, Math.cos(y)),
      at = W.rope(v.b),
      to = at
        .clone()
        .addScaledVector(d, -ARM)
        .add(V(0, -SEAT, 0)),
      p = v.p === 'leap' ? smooth(0.06, 0.56, t) : 1;
    B.root.position.lerpVectors(v.a, to, p);
    B.root.position.y += Math.sin(PI * p) * 0.16;
    B.root.rotation.y = v.r + near(v.r, y) * p;
    c.dir
      .copy(W.rope(v.b + 0.5))
      .sub(W.rope(v.b - 0.5))
      .normalize();
    [0, 1].forEach((i) => {
      const lift = v.p === 'climb' ? Math.sin(PI * clamp((v.f[i] - v.f0[i]) / RISE)) : 0;
      W.rope(v.f[i], c.feet[i]).addScaledVector(d, -0.1 * lift);
    });
    W.lift = Math.max(0.55, to.y * 0.8);
    return false;
  }
  function falling(dt) {
    const q = M.drop;
    q.t += dt;
    const p = clamp(q.t / 0.55),
      w = Math.sin(PI * p);
    if (B.vine) {
      B.vine.k = 1 - smooth(0, 0.15, q.t);
      if (q.t > 0.15) B.vine = null;
    }
    B.root.position.lerpVectors(q.a, W.onPerch(M.x), smooth(0, 1, p));
    B.root.position.y += w * 0.22;
    B.root.rotation.y = q.r + near(q.r, W.yaw + M.face) * smooth(0, 1, p);
    B.ext = { wingL: w * 0.9, wingR: w * 0.9, flap: Math.sin(q.t * 42) * 0.55 * w };
    if (p >= 1) {
      M.drop = null;
      B.ext = {};
    }
  }

  // ---------- Flight: launch up, curve around the aviary, then lift the head and glide down to land ----------
  const spotOf = (to) => {
    if (to === 'home') return [W.onPerch(0), W.yaw];
    const s = W.sites[to];
    return [s.to(...s.at.toArray()), s.yaw + s.face];
  };
  function fly(to, o = {}) {
    const a = B.root.position.clone(),
      [b, end] = o.to ? [o.to.clone(), o.end ?? 0] : spotOf(to),
      E = World.EYE,
      ang = (p) => Math.atan2(p.x - E.x, -(p.z - E.z)),
      rad = (p) => Math.hypot(p.x - E.x, p.z - E.z),
      a0 = ang(a),
      dir = o.dir || Math.sign(near(a0, ang(b))) || 1;
    let da = near(a0, ang(b));
    if (dir > 0 && da < 0) da += 2 * PI;
    if (dir < 0 && da > 0) da -= 2 * PI;
    da += dir * 2 * PI * (o.loops || 0);
    // a curve around the player: the further the higher, rising and falling in waves
    const n = Math.max(2, Math.round(Math.abs(da) / 0.62)),
      out = V(Math.sin(end), 0, Math.cos(end)),
      up = a.clone().add(V(Math.sin(B.root.rotation.y) * 1.6, 1.5, Math.cos(B.root.rotation.y) * 1.6)),
      p = [a, up],
      r0 = Math.max(16, rad(a)),
      r1 = Math.max(16, rad(b)),
      far = 24 + R() * 6,
      hi = 7 + R() * 5,
      ph = R() * 6;
    for (let i = 1; i < n; i++) {
      const t = i / n,
        an = a0 + da * t,
        bow = Math.sin(PI * t),
        rr = lerp(lerp(r0, r1, t), far, bow * (Math.abs(da) > 1 ? 0.85 : 0.3));
      p.push(
        V(
          E.x + Math.sin(an) * rr,
          lerp(a.y, b.y, t) + bow * (Math.abs(da) > 1 ? hi : 2.4) + Math.sin(an * 2 + ph) * 1.2,
          E.z - Math.cos(an) * rr,
        ),
      );
    }
    p.push(
      b
        .clone()
        .addScaledVector(out, -3.4)
        .add(V(0, 1.5, 0)),
      b
        .clone()
        .addScaledVector(out, -0.9)
        .add(V(0, 0.55, 0)),
      b,
    );
    const c = new T.CatmullRomCurve3(p, false, 'centripetal');
    c.arcLengthDivisions = 120;
    M.air = {
      c,
      t: 0,
      d: clamp(c.getLength() / (o.speed || 27), 0.8, 13),
      yaw: B.root.rotation.y,
      end,
      to,
      then: o.then || null,
      bank: 0,
      ph: 0,
      v: 0,
    };
    B.mode.hang = M.hang = 0;
    B.pace = 0;
    if (M.at === 'hoop') W.push(0, 0);
    W.marks(null);
    X.voice('fly', 1);
    X.buzz(8);
    if (!o.quiet) {
      W.fly = Math.abs(da) > 0.5 || rad(a) > 14 || rad(b) > 14;
      if (W.fly) W.rest();
    }
    M.away = to === 'home' || to === 'hand' ? 0 : 1;
    X.dock();
  }
  function wing(dt) {
    const A = M.air;
    if (!A) return;
    A.t += dt;
    const q = clamp(A.t / A.d),
      u = lerp(q, q * q * (3 - 2 * q), 0.55),
      g = A.c.getTangentAt(clamp(u, 0.002, 0.995)),
      off = smooth(0, 0.2 / A.d + 0.02, q),
      land = smooth(1 - 0.62 / A.d, 1, q);
    const y = A.yaw + near(A.yaw, Math.atan2(g.x, g.z)) * Math.min(1, dt * 9),
      w = near(A.yaw, y) / Math.max(dt, 0.004);
    A.yaw = y;
    A.bank = lerp(A.bank, clamp(-w * 0.32, -0.95, 0.95), Math.min(1, dt * 5));
    const ph0 = A.ph;
    A.ph += dt * (44 + 16 * clamp(g.y + 0.3) + 14 * land);
    if (((A.ph / (2 * PI)) | 0) !== ((ph0 / (2 * PI)) | 0) && !A.g)
      X.flap(clamp(1.4 - B.root.position.distanceTo(W.cam.position) / 40, 0.15, 1));
    const glide = g.y < -0.1 && land < 0.05 && Math.sin(A.t * 2.6) > -0.1;
    A.g = glide;
    B.root.position.copy(A.c.getPointAt(u));
    B.root.rotation.y = A.yaw + near(A.yaw, A.end) * land;
    B.air = {
      wing: lerp(0.35, 1, off) - (glide ? 0 : 0.16 * Math.max(0, Math.cos(A.ph))),
      flap: glide ? 0.16 : Math.sin(A.ph) * 0.86 + 0.1,
      lean: lerp(lerp(0.2, 1.1 - g.y * 0.5, off), -0.22, land),
      tilt: A.bank * (1 - land),
      fan: 0.25 + 0.75 * land,
    };
    W.focus = A.to === 'out' ? null : B.root.position.clone().add(V(0, 0.7, 0));
    if (q >= 1) land1();
  }
  function land1() {
    const A = M.air;
    M.air = null;
    B.air = null;
    M.at = A.to;
    M.x = 0;
    M.face = 0;
    B.root.position.copy(A.c.points[A.c.points.length - 1]);
    B.root.rotation.y = A.end;
    W.fly = false;
    W.focus = null;
    L.add(S(), { energy: -0.9, mood: 1.5, fun: 5 });
    B.x.up = -0.1;
    if (A.to === 'swing' || A.to === 'hoop') W.push(0, 0);
    if (W.sites[A.to]) {
      if (X.pointing()) {
        W.fly = true;
        W.focus = B.root.position.clone().add(V(0, 0.8, 0));
        W.marks(A.to);
      } else W.view(A.to);
    } else if (A.to === 'home') {
      W.marks(null);
      X.place();
    }
    if (A.then) A.then();
    if (M.q && M.q[M.i] && M.q[M.i][0] === 'fly') next();
    X.hud();
    X.dock();
  }

  // ---------- Behaviour ----------
  const G = {
    // Eat: walk to the cup, turn side-on and take real bites. The cup goes down by what is eaten
    eat() {
      const c = C(),
        left = c.food.left;
      if (left < 3) return G.askFood();
      const f = L.MENU[c.food.id],
        fav = S().fav.food === c.food.id,
        dur = 7 + R() * 5;
      W.lookX = -0.75;
      script('eat', [
        ['walk', -0.36],
        ['face', -PI / 2],
        [
          'act',
          'dine',
          99,
          1,
          (dt, t) => {
            L.eat(S(), c, dt * 4.2, now());
            if (B.act && (t > dur || S().bar.food > 96 || c.food.left <= 0)) B.act.over = true;
          },
          {
            at: W.foodAt,
            face: 1,
            col: () => pick(f.cols),
            on: (k, p) => {
              if (k === 'grab') {
                X.stock();
                X.hud();
              } else if (k === 'chew') X.crunch();
              else if (k === 'hold') {
                if (X.note('foot')) {
                  X.say(
                    tr(
                      `${nm()} ใช้เท้าจับอาหารยกขึ้นมาแทะ เหมือนเราถือขนมปัง`,
                      `${nm()} holds the food in one foot and nibbles it, like a slice of toast`,
                    ),
                    7,
                    true,
                  );
                  X.save();
                }
              } else W.bits(p, f.cols, 1 + ((R() * 2) | 0));
            },
          },
        ],
        [
          'do',
          () => {
            X.stock();
            if (fav) {
              X.note('fav');
              W.spark(B.headWorld(), 5);
              say(tr(`${nm()} กินไม่หยุดเลย ${f.th}คือเมนูโปรด`, `${nm()} can't stop eating. ${f.th} is the favourite`), 6);
            } else if (c.food.left <= 0) say(tr(`${nm()} กินหมดถ้วยแล้ว`, `${nm()} finished the whole cup`), 5);
          },
        ],
        ['act', 'wipe', 1.7],
        ['face', 0],
        ['act', pick(['wag', 'shake', 'bob']), 1.1],
        [
          'do',
          () => {
            W.lookX = 0;
            X.save();
          },
        ],
      ]);
      once(
        'eat',
        90,
        pick([
          tr(`${nm()} เดินไปกิน${f.th}เอง`, `${nm()} walks over to eat the ${lc(f.th)}`),
          tr(`${nm()} เลือกหยิบชิ้นที่ชอบก่อน`, `${nm()} picks out the best pieces first`),
        ]),
      );
    },
    // empty cup: looks in, taps it, then looks up at the player
    askFood() {
      W.lookX = -0.6;
      script('askFood', [
        ['walk', -0.36],
        ['face', -PI / 2],
        ['act', 'dine', 6, 1, null, { at: W.foodAt, face: 1, empty: true }],
        ['act', 'tilt', 0.9],
        ['face', -0.55],
        [
          'do',
          () => {
            M.lookP = 'cam';
            M.lookT = 4;
            once(
              'askFood',
              25,
              tr(`${nm()} เคาะถ้วยเปล่าแล้วมองมาที่เรา หิวแล้ว`, `${nm()} taps the empty cup and looks at you. Time to eat`),
              7,
            );
          },
        ],
        ['act', 'call', 1.5],
        ['wait', 1.2],
        ['act', 'bob', 1.4],
        ['face', 0],
        [
          'do',
          () => {
            W.lookX = 0;
          },
        ],
      ]);
    },
    drink() {
      const c = C();
      if (c.water.left < 3) return G.askWater();
      const mud = L.murky(c, now()) > 0.6;
      W.lookX = 0.75;
      script('drink', [
        ['walk', 0.34],
        ['face', PI / 2],
        [
          'act',
          'sip',
          mud ? 2.2 : 5 + R() * 3,
          1,
          (dt) => {
            L.sip(S(), c, dt * 5.5, now());
            if (R() < dt * 1.6) X.drip();
            if (R() < dt) {
              X.stock();
              X.hud();
            }
            if (S().bar.water > 97 || c.water.left <= 0) B.act = null;
          },
          { at: W.sipAt },
        ],
        [
          'do',
          () => {
            X.stock();
            if (mud)
              once(
                'mud',
                60,
                tr(
                  `น้ำขุ่นแล้ว ${nm()} จิบนิดเดียวก็หยุด เปลี่ยนน้ำให้หน่อย`,
                  `The water is cloudy. ${nm()} takes one sip and stops. Please change it`,
                ),
                7,
              );
          },
        ],
        ['act', 'shake', 0.9],
        ['face', 0],
        [
          'do',
          () => {
            W.lookX = 0;
            X.save();
          },
        ],
      ]);
      once('drink', 90, tr(`${nm()} จุ่มปากตักน้ำ แล้วเงยหน้ากลืน`, `${nm()} scoops up water, then tips back to swallow`));
    },
    askWater() {
      W.lookX = 0.6;
      script('askWater', [
        ['walk', 0.34],
        ['face', PI / 2],
        ['act', 'sip', 1.5, 1],
        ['act', 'tilt', 0.9],
        ['face', 0.55],
        [
          'do',
          () => {
            M.lookP = 'cam';
            M.lookT = 4;
            once(
              'askWater',
              25,
              tr(`ถ้วยน้ำแห้ง ${nm()} หันมามองเรา`, `The water cup is dry. ${nm()} turns to look at you`),
              7,
            );
          },
        ],
        ['act', 'call', 1.5],
        ['wait', 1],
        ['face', 0],
        [
          'do',
          () => {
            W.lookX = 0;
          },
        ],
      ]);
    },
    // toy: walk over, bite, pull, let it swing, sometimes hang upside down
    toy() {
      if (!W.toy.on) return R() < 0.5 ? G.hang() : G.stroll();
      if (nimble() && R() < Math.max(0.12, 0.26 + 0.14 * me().busy + 0.08 * me().bold)) return G.climb();
      const bite = (dt) => {
        if (R() < dt * 2.4) {
          W.push((R() - 0.35) * 1.1, (R() - 0.5) * 0.7);
          X.rattle();
        }
        L.add(S(), { fun: dt * 3.2 });
      };
      W.lookX = 0.4;
      script('toy', [
        ['walk', 0.2],
        ['face', PI / 2 - 0.12],
        ['act', 'chew', 3.2 + R() * 2.5, 1, bite],
        [
          'do',
          () => {
            W.push(1.6, 0.5);
            X.rattle();
          },
        ],
        ['act', 'bob', 1.1],
        ['act', 'chew', 2.2 + R() * 2, 1, bite],
        [
          'do',
          () => {
            W.push(2.1, -0.4);
            X.rattle();
            once(
              'toy',
              60,
              pick([
                tr(`${nm()} งับของเล่นแล้วเหวี่ยงเล่น`, `${nm()} grabs the toy and swings it around`),
                tr(`${nm()} แทะของเล่นเพลินเลย`, `${nm()} is happily chewing the toy`),
              ]),
            );
          },
        ],
        ['act', 'wag', 0.9],
        ['face', 0],
        [
          'do',
          () => {
            W.lookX = 0;
          },
        ],
      ]);
    },
    climb() {
      script('climb', [
        ['walk', 0.46],
        ['face', FACE],
        [
          'do',
          () => {
            M.lookP = W.rope(W.ropeLow() + 0.5);
            M.lookT = 1.5;
            B.oneEye = 0;
          },
        ],
        [
          'act',
          'bob',
          0.9,
          1,
          (dt, p) => {
            W.lift = 0.55 * smooth(0.2, 1, p);
          },
        ],
        ['rope'],
        [
          'do',
          () => {
            climbOff();
            L.add(S(), { fun: 9 });
          },
        ],
        ['wait', 0.6],
        ['act', pick(['shake', 'wag']), 1],
        ['face', 0],
        [
          'do',
          () => {
            W.lookX = 0;
            X.save();
          },
        ],
      ]);
      if (X.note('climb')) {
        X.say(
          tr(
            `${nm()} ปีนเชือกเอง ใช้ปากเกี่ยวก่อน แล้วดึงตัวขึ้นทีละเท้า`,
            `${nm()} climbs the rope alone: hook the beak on first, then pull up one foot at a time`,
          ),
          8,
          true,
        );
        X.save();
      }
    },
    // leaves on the big branch: dry ones are just chewed, wet ones are for rubbing and bathing
    leaves() {
      const end = [
          ['face', 0],
          [
            'do',
            () => {
              W.lookX = 0;
            },
          ],
          ['walk', 0],
        ],
        wet = W.dew > 0.35;
      W.lookX = -0.95;
      if (!wet)
        return script('leaves', [
          ['walk', -1.6],
          ['face', LEAF],
          [
            'act',
            'chew',
            2.6 + R() * 1.6,
            1,
            (dt) => {
              if (R() < dt * 5) W.rustle(0.35);
            },
          ],
          ['act', 'tilt', 1.1],
          [
            'do',
            () => {
              M.lookP = 'cam';
              M.lookT = 2.5;
            },
          ],
          ['wait', 1.2],
          ...end,
        ]);
      const rub = (dt) => {
        const a = B.act,
          k = a && a.n === 'leafbath' ? a.rub || 0 : 0,
          f = (a && a.flick) || 0;
        if (k > 0.3) {
          W.rustle(dt * 7 * k);
          if (R() < dt * 26 * W.dew) {
            const q = W.leafy();
            W.drops(
              V(q.x + (R() - 0.5) * 0.9, q.y + (R() - 0.3) * 0.7, q.z + (R() - 0.5) * 0.5),
              V(0, -0.6, 0),
              1,
              0.5,
              0.1,
              q.y - 4,
            );
          }
          if (R() < dt * 2.2) X.splashSound(0.1);
        }
        if (f > 0.4) shed(dt, 0.7);
        B.wet = Math.min(0.62, B.wet + dt * 0.09 * W.dew);
        L.add(S(), { clean: dt * (W.dew > 0.1 ? 2.6 : 0.6), mood: dt * 1.1, fun: dt * 1.6 });
        W.dew = Math.max(0, W.dew - dt * 0.05);
      };
      script('leaves', [
        ['walk', -1.6],
        ['face', LEAF],
        [
          'do',
          () => {
            if (X.note('leafbath')) {
              X.say(
                tr(
                  `${nm()} มุดเข้าไปถูตัวกับใบไม้เปียก นกในป่าก็อาบน้ำแบบนี้`,
                  `${nm()} dives in and rubs against the wet leaves. Wild conures bathe like this too`,
                ),
                8,
                true,
              );
              X.save();
            }
          },
        ],
        ['act', 'leafbath', 7.8, 1, rub],
        ['act', 'shake', 1.2, 1, (dt) => shed(dt, 1)],
        ['act', 'leafbath', 5.2, 1, rub],
        ['act', 'shake', 1.4, 1, (dt) => shed(dt, 1.2)],
        [
          'do',
          () => {
            M.dry = 40;
            B.wet = Math.min(B.wet, 0.3);
            X.gift(L.care(S(), 'clean'));
            L.bond(S(), 'care', 0.4);
            X.save();
            X.hud();
          },
        ],
        ...end,
        ['act', 'preen', 3.2],
        ['act', 'preenChest', 2.6],
        ['act', 'shake', 1],
      ]);
    },
    // Moody period: stands over the cup, tail spread, staring at the player, then relaxes by itself. then: what the player was about to do with the cup
    guard(then) {
      M.wary = 90 + R() * 90;
      W.lookX = -0.6;
      script(
        'guard',
        [
          ['walk', -0.4, 1.5],
          ['face', -0.62],
          [
            'do',
            () => {
              M.lookP = 'cam';
              M.lookT = 4;
              B.oneEye = 0;
              if (X.note('guard')) {
                X.say(
                  tr(
                    `${nm()} หวงถ้วยอาหาร กางหางเตือน เป็นช่วงสั้นๆ ของนกโต ไม่ได้ป่วย รอให้มันคลายก่อน`,
                    `${nm()} is guarding the food cup, tail spread as a warning. Adult birds do this for a short time. It is not illness. Wait for it to pass`,
                  ),
                  9,
                  true,
                );
                X.save();
              }
            },
          ],
          [
            'act',
            'guard',
            3.4,
            1,
            (dt) => {
              B.mode.warn = Math.min(1, B.mode.warn + dt * 8);
              B.oneEye = 0;
              M.lookP = 'cam';
              M.lookT = 0.5;
            },
          ],
          ['act', 'shake', 0.9],
          ['face', 0],
          [
            'do',
            () => {
              W.lookX = 0;
            },
          ],
        ],
        { done: then },
      );
    },
    hang() {
      script('hang', [
        ['walk', X.homeX() ? mine(0) : clamp(M.x, -0.5, 0.5)],
        [
          'do',
          () => {
            W.view('under');
            M.hang = B.mode.hang = 1;
            once(
              'hang',
              40,
              tr(`${nm()} ห้อยหัวเล่น แปลว่าอารมณ์ดีมาก`, `${nm()} is hanging upside down. That means a very good mood`),
            );
          },
        ],
        ['wait', 1.5],
        ['act', 'flutter', 1.4],
        ['wait', 0.7],
        ['act', 'chirp', 0.8],
        ['wait', 0.9],
        [
          'do',
          () => {
            M.hang = B.mode.hang = 0;
            L.add(S(), { fun: 9 });
            X.place();
          },
        ],
        ['wait', 1.1],
        ['act', 'shake', 1.1],
      ]);
    },
    stroll() {
      const x = mine(clamp((R() - 0.5) * 1.7, -0.8, 0.8));
      script('stroll', [
        ['walk', x],
        ['act', pick(['tilt', 'preen', 'bob', 'stretch', 'preenChest', 'wipe']), 1.6 + R() * 1.6],
        ...(R() < 0.5 ? [['walk', mine((R() - 0.5) * 0.8)]] : []),
      ]);
    },
    // grooming in a set, like the real bird: preen several spots, shake, then stretch
    groom() {
      const s = R() < 0.5 ? -1 : 1;
      script('groom', [
        ['act', 'preen', 3 + R() * 2, s],
        ['act', pick(['preenChest', 'preenTail']), 2.6 + R() * 1.6, -s],
        ['act', 'shake', 1.2],
        ...(R() < 0.5 ? [['act', 'scratch', 2.1]] : []),
        ['act', 'stretch', 1.9, s],
        ['act', 'stretch', 1.9, -s],
        ...(R() < 0.4 ? [['act', 'stretchUp', 1.5]] : []),
      ]);
    },
    // lonely: walks towards the player, tilts its head, calls, then bows for a scratch
    call() {
      const s = S();
      script('call', [
        ['walk', mine(0.1)],
        ['face', -W.yaw * 0.8],
        [
          'do',
          () => {
            M.lookP = 'cam';
            M.lookT = 7;
            M.called = 9;
          },
        ],
        ['act', 'call', 1.6],
        ['wait', 0.7],
        ['act', 'bob', 1.6],
        [
          'do',
          () =>
            once(
              'call',
              30,
              s.trust > 35
                ? tr(`${nm()} ร้องเรียก อยากให้มาเล่นด้วย`, `${nm()} is calling you to come and play`)
                : tr(`${nm()} ร้องหา แต่ยังไม่กล้าเข้าใกล้`, `${nm()} is calling, but does not dare to come closer yet`),
              7,
            ),
        ],
        ...(s.trust > 35 ? [['act', 'nuzzle', 2.6]] : [['act', 'tilt', 1.4]]),
        ['face', 0],
      ]);
    },
    bow() {
      script('bow', [
        ['walk', mine(0.05)],
        ['face', -W.yaw * 0.9],
        [
          'do',
          () => {
            M.lookP = 'cam';
            M.lookT = 5;
            once(
              'bow',
              40,
              tr(`${nm()} ก้มหัวพองขน ขอให้เกาหัวหน่อย`, `${nm()} bows and fluffs up, asking for a head scratch`),
              7,
            );
          },
        ],
        ['act', 'nuzzle', 3.6],
        ['wait', 1.2],
        ['act', 'tilt', 1.4],
        ['face', 0],
      ]);
    },
    nap() {
      let z = 0;
      script('nap', [
        ['walk', mine(0)],
        ['act', 'grind', 3],
        [
          'do',
          () => {
            M.doze = 1;
            once(
              'nap',
              60,
              tr(
                `${nm()} ขบปากเบาๆ ตาปรือ แปลว่าสบายใจกำลังจะงีบ`,
                `${nm()} grinds the beak softly, eyes half closed. Happy, and nearly napping`,
              ),
            );
          },
        ],
        [
          'wait',
          14 + R() * 10,
          (dt) => {
            z += dt;
            L.add(S(), { energy: dt * 0.25 });
          },
        ],
        [
          'do',
          () => {
            M.doze = 0;
          },
        ],
        ['act', 'yawn', 1.6],
        ['act', 'stretch', 1.9],
      ]);
    },
    poop() {
      script('poop', [
        ['walk', clamp(M.x, -0.55, 0.55)],
        [
          'act',
          'poop',
          1.5,
          1,
          (dt, p) => {
            if (p > 0.55 && !M.dropped) {
              M.dropped = true;
              const v = B.tailWorld();
              W.plop(v, B.root.position.y + W.trayY, () => {
                if (M.at === 'home') {
                  C().poop = Math.min(26, C().poop + 1);
                  X.stock();
                }
              });
            }
          },
        ],
        [
          'do',
          () => {
            M.dropped = false;
          },
        ],
        ['act', 'wag', 0.8],
      ]);
    },
    away() {
      const spot = me().spot,
        all = Object.keys(W.sites).filter((k) => k !== 'bath' && k !== M.at),
        l = R() < 0.4 && all.includes(spot) ? [spot] : all; // it has its own favourite perch
      script('away', [
        ['act', 'alert', 0.5],
        ['fly', pick(l), { loops: R() < 0.35 ? 1 : 0, dir: R() < 0.5 ? 1 : -1 }],
      ]);
      once(
        'away',
        45,
        pick([
          tr(`${nm()} ออกไปบินเล่นเอง`, `${nm()} goes for a little flight`),
          tr(`${nm()} อยากไปดูมุมอื่นบ้าง`, `${nm()} wants to see another corner`),
        ]),
      );
    },
    back() {
      script('back', [
        ['act', 'alert', 0.4],
        ['fly', 'home', { loops: R() < 0.25 ? 1 : 0, dir: R() < 0.5 ? 1 : -1 }],
        ['act', 'shake', 1],
      ]);
    },
    bath() {
      bathe();
    },
    // Comes to the player: leans over with one foot raised and waits for a hand, sometimes carrying a leaf or a piece of the toy. If nobody takes it, it goes back to other things and nothing is lost
    come(what) {
      const out = M.at !== 'home',
        l = [];
      M.seek = 2400;
      M.stay = 0;
      if (what === 'leaf')
        l.push(
          ...(M.at === 'tree'
            ? []
            : [
                ['act', 'alert', 0.5],
                ['fly', 'tree', {}],
              ]),
          ['face', 1.35],
          [
            'do',
            () => {
              M.lookP = B.root.localToWorld(V(0, 1.2, 2.4));
              M.lookT = 2.9;
              B.oneEye = 0;
            },
          ],
          ['act', 'chew', 2.4, 1],
          ['do', () => X.pluck('leaf')],
          ['wait', 0.7],
          ['face', 0],
          ['wait', 0.5],
          ['fly', 'home', {}],
        ); // turns and picks it from the branch beside it
      else if (what === 'toy')
        l.push(
          ...(out ? [['fly', 'home', {}]] : []),
          [
            'do',
            () => {
              W.lookX = 0.4;
            },
          ],
          ['walk', 0.2],
          ['face', PI / 2 - 0.12],
          [
            'act',
            'chew',
            2.6,
            1,
            (dt) => {
              if (R() < dt * 2.4) {
                W.push((R() - 0.35) * 1.1, (R() - 0.5) * 0.7);
                X.rattle();
              }
            },
          ],
          [
            'do',
            () => {
              W.push(1.8, 0.4);
              X.rattle();
              X.pluck('toy' + S().decor.toy);
            },
          ],
          ['wait', 0.5],
          [
            'do',
            () => {
              W.lookX = 0;
            },
          ],
        );
      else if (out) l.push(['act', 'alert', 0.4], ['fly', 'home', {}]);
      script('come', [
        ...l,
        ['walk', mine(0.06)],
        ['face', -W.yaw * 0.92],
        [
          'do',
          () => {
            M.lookP = 'cam';
            M.lookT = 12;
            B.oneEye = 0;
            B.leg = B.paw();
            const a = X.note('seek'),
              b = B.held && X.note('present');
            if (a || b) {
              X.say(
                b
                  ? tr(
                      `${nm()} คาบของมาให้เรา แตะปุ่มขึ้นมือเพื่อรับ`,
                      `${nm()} brought you something. Tap the hand button to take it`,
                    )
                  : tr(
                      `${nm()} เดินมาหาเราเอง ยกเท้ารอขึ้นมือ แตะปุ่มขึ้นมือได้เลย`,
                      `${nm()} walked over to you with one foot raised. Tap the hand button`,
                    ),
                9,
                true,
              );
              X.save();
            }
          },
        ],
        [
          'act',
          'seek',
          10.5,
          1,
          () => {
            if (X.reading()) B.act = null;
          },
        ],
        ['do', () => X.letgo()],
        ['act', 'tilt', 1.1],
        ['face', 0],
      ]);
    },
  };

  const LEAF = -PI / 2 + 0.35 + 0.42; // turns to the leaves, a little towards the player (the big branch is already turned -.35)
  const nimble = () =>
    W.toy.on && !X.homeX() && L.grow(S(), now()) >= 1 && S().bar.energy > 30 && M.at === 'home' && !X.reading();
  const cross = () => L.moody(S(), now()); // 0-1, how much it is guarding right now

  // ---------- Bath: perch on the edge, taste the water, hop in, beat the wings, duck the head, climb out, shake, preen dry ----------
  const splash = (n, k = 1) => {
    const p = B.root.position,
      w = () => R() - 0.5;
    for (let i = 0; i < n; i++)
      W.drops(
        V(p.x + w() * 1.2, p.y + 0.55 + R() * 0.5, p.z + w() * 1.2),
        V(w() * 6 * k, 3.4 + R() * 3.6 * k, w() * 6 * k),
        2,
        0.6,
        0.08 + R() * 0.09,
        1,
      );
    if (R() < 0.7) W.ripple(V(p.x + w() * 0.9, p.y, p.z + w() * 0.9), 0.35 + R() * 0.3);
  };
  const soak = (dt, k) => {
    B.wet = Math.min(1, B.wet + dt * 0.16 * k);
    M.soak += dt;
    L.add(S(), { clean: dt * 4.6 * k, mood: dt * 1.1, fun: dt * 1.5 });
    C().bathed = (C().bathed || 0) + dt;
    W.mud(clamp((C().bathed - 30) / 90));
  };
  function bathe(asked) {
    const b = W.sites.bath,
      mid = b.to(b.mid.x, b.mid.y, b.mid.z),
      rim = b.to(...b.at.toArray()),
      yb = b.yaw + b.face,
      r = () => yb + (R() - 0.5) * 2.4;
    let hopIn = false;
    const wingy = (dt) => {
        splash((dt * 60 * 0.9 + R()) | 0);
        soak(dt, 1);
        X.wash(dt);
      },
      dunk = (dt) => {
        splash((dt * 60 * 0.5 + R()) | 0, 0.8);
        soak(dt, 1.3);
      };
    const steps = [
      ...(M.at === 'bath'
        ? []
        : [
            [
              'do',
              () => {
                if (now() - C().bath > 20 * L.H || asked) {
                  W.pour(true);
                  setTimeout(() => W.pour(false), 5200);
                  if (now() - C().bath > 6 * L.H) {
                    C().bath = now();
                    C().bathed = 0;
                  }
                }
              },
            ],
            ['fly', 'bath', { dir: -1 }],
          ]),
      [
        'do',
        () =>
          once(
            'bath1',
            20,
            tr(`${nm()} เกาะขอบอ่าง ชะโงกดูน้ำก่อน`, `${nm()} perches on the edge of the bath and checks the water first`),
            5,
          ),
      ],
      ['act', 'tilt', 1.0],
      ['act', 'sip', 2.1, 1],
      [
        'do',
        () => {
          hopIn = true;
        },
      ],
      ['hop', mid, yb + 1.0, 0.46],
      [
        'do',
        () => {
          splash(16, 1.1);
          W.ripple(mid, 0.9);
          X.splashSound(1);
          M.inPool = true;
          say(
            X.note('bath')
              ? tr(`${nm()} ลงอาบน้ำในอ่างครั้งแรก!`, `${nm()} is having a first bath!`)
              : tr(`${nm()} ลงไปแช่ แล้วตีปีกกระจาย`, `${nm()} gets in and splashes with both wings`),
            6,
          );
        },
      ],
      ['act', 'splash', 2.6, 1, wingy],
      ['act', 'dunk', 3.5, 1, dunk],
      ['face0', 0],
      ['act', 'splash', 2.8, 1, wingy],
      [
        'do',
        () => {
          M.spinTo = r();
        },
      ],
      ['act', 'dunk', 2.4, 1, dunk],
      ['act', 'splash', 2.2, 1, wingy],
      ['act', 'shake', 1.0, 1, (dt) => splash((dt * 60 * 0.8 + R()) | 0, 1.2)],
      ['wait', 0.4],
    ].filter((s) => s[0] !== 'face0');
    script('bath', [
      ...steps,
      ['hop', rim, yb, 0.5],
      [
        'do',
        () => {
          M.inPool = false;
          W.ripple(mid, 0.7);
          say(tr(`${nm()} ขึ้นมาสะบัดน้ำ ขนลีบแหลมเชียว`, `${nm()} climbs out and shakes, all thin and spiky`), 5);
        },
      ],
      [
        'act',
        'shake',
        1.5,
        1,
        (dt) => {
          shed(dt, 1.4);
        },
      ],
      [
        'do',
        () => {
          B.wet = 0.55;
        },
      ],
      ['wait', 0.5],
      [
        'act',
        'shake',
        1.3,
        1,
        (dt) => {
          shed(dt, 1);
        },
      ],
      [
        'do',
        () => {
          B.wet = 0.34;
          M.dry = 46;
          const g = L.care(S(), 'clean');
          L.bond(S(), 'care', 0.6);
          X.others().forEach((b) => L.add(b, { clean: 60, mood: 4 }));
          X.gift(g);
          X.save();
          X.hud();
        },
      ],
      ['act', 'preen', 3.4],
      ['act', 'preenChest', 2.8],
      ['do', () => say(tr(`${nm()} ไซ้ขนให้แห้ง ตัวหอมสะอาดแล้ว`, `${nm()} preens dry. Clean and fresh`), 6)],
      ['act', 'shake', 1],
      ['wait', 1.5],
      ['fly', 'home', { dir: 1 }],
      ['act', 'preen', 3.2],
      ['act', 'shake', 1.1],
    ]);
  }
  const shed = (dt, k) => {
    const p = B.root.position;
    if (R() < dt * 50)
      W.drops(
        V(p.x, p.y + 1 + R() * 0.6, p.z),
        V((R() - 0.5) * 8 * k, 1.5 + R() * 3, (R() - 0.5) * 8 * k),
        3,
        1.2,
        0.085,
        1,
      );
  };
  // the player splashes: the more, the better
  function sprinkle(w) {
    const p = w || W.pool.getWorldPosition(V());
    X.splashSound(0.5);
    W.ripple(p, 0.7);
    W.drops(p.clone().add(V(0, 0.1, 0)), V(0, 6.8, 0), 22, 1.8, 0.12, 1);
    if (M.at === 'bath' && M.inPool) {
      B.wet = Math.min(1, B.wet + 0.12);
      L.add(S(), { mood: 1.4, fun: 2.5, clean: 1.5 });
      L.bond(S(), 'care', 0.06);
      if (M.job === 'bath' && B.act) B.act.t = Math.max(0, B.act.t - 1.1);
      once(
        'sprinkle',
        14,
        pick([
          tr(`${nm()} ชอบใจ ตีน้ำแรงกว่าเดิม`, `${nm()} loves it and splashes even harder`),
          tr('สาดอีก! มันอ้าปากรับน้ำ', 'More! It opens its beak to catch the water'),
        ]),
      );
    } else if (M.at === 'bath') {
      B.play('startle', 0.8);
    }
  }

  // ---------- Choosing what to do next ----------
  function decide() {
    const s = S(),
      b = s.bar,
      c = C(),
      l = [];
    if (s.sick) return script('sick', [['wait', 6 + R() * 5]]);
    const put = (k, v) => {
        if (v > 0) l.push([k, v]);
      },
      calm = X.still(),
      p = me();
    M.ease = 1 - 0.35 * p.busy;
    if (
      M.seek <= 0 &&
      s.trust >= 35 &&
      b.food > 30 &&
      b.water > 25 &&
      b.energy > 18 &&
      !X.reading() &&
      !X.pointing() &&
      !X.sulky() &&
      (M.at === 'home' || (M.at !== 'bath' && b.energy > 25))
    ) {
      if (s.seek || R() < L.wish(s)) {
        const can = L.grow(s, now()) >= 1 && b.energy > 30,
          r = R(),
          w = s.seek || (r < 0.24 && can ? 'leaf' : r < 0.38 && W.toy.on ? 'toy' : 'self');
        delete s.seek;
        if (w === 'climb') return nimble() ? G.climb() : G.stroll();
        if (w === 'crop') M.feed = 1;
        return G.come(w === 'crop' ? 'self' : w);
      }
      M.seek = 150 + R() * 120; // s.seek is only used by the demo page and the tests
    }
    if (M.at !== 'home') {
      // away from home: play there for a while, then go somewhere else or back
      const s0 = site();
      M.stay = (M.stay || 0) + 1;
      if (
        b.energy < 12 ||
        M.stay > 4 + R() * 3 + (M.at === p.spot ? 3 : 0) ||
        (b.food < 40 && c.food.left > 3) ||
        L.asleep(s, now())
      ) {
        M.stay = 0;
        return R() < 0.3 && b.energy > 30 && b.fun < 80 ? G.away() : G.back();
      }
      if (M.at === 'tree' && M.dry <= 0 && (W.dew > 0.35 ? b.clean < 98 : R() < 0.22)) return G.leaves();
      return script(
        'there',
        M.at === 'hoop' && R() < 0.5
          ? [
              [
                'do',
                () => {
                  M.hang = B.mode.hang = 1;
                  once('hang2', 40, tr(`${nm()} ห้อยหัวบนห่วง`, `${nm()} hangs upside down from the ring`));
                },
              ],
              ['wait', 1.6],
              ['act', 'flutter', 1.5],
              ['wait', 1],
              [
                'do',
                () => {
                  M.hang = B.mode.hang = 0;
                  L.add(s, { fun: 8 });
                },
              ],
              ['wait', 1.2],
            ]
          : [
              [
                'act',
                pick(['tilt', 'preen', 'bob', 'chirp', 'stretch', 'preenChest', 'wag', 'shake', 'scratch']),
                1.5 + R() * 1.6,
              ],
              ['wait', 0.8 + R() * 2.2],
            ],
      );
    }
    const mo = cross();
    if (mo > 0.3 && c.food.left > 3 && M.wary <= 0) put('guard', 1.6 * mo);
    const hungry = clamp((86 - b.food) / 46),
      thirsty = clamp((86 - b.water) / 46);
    put('eat', c.food.left > 3 ? hungry * 3.4 + (M.filled === 'food' ? 6 : 0) : b.food < 68 ? 1.2 + hungry * 2 : 0);
    put(
      'drink',
      c.water.left > 3 ? thirsty * 2.8 + (M.filled === 'water' ? 5 : 0) : b.water < 68 ? 1.2 + thirsty * 2 : 0,
    );
    put('call', b.mood < 46 ? ((46 - b.mood) / 16) * (1 + 0.5 * p.cling) : 0);
    put('bow', s.trust > 38 && !calm ? (0.25 + clamp((75 - b.mood) / 60)) * (1 + 0.7 * p.cling) * (1 - 0.6 * mo) : 0);
    put('toy', (W.toy.on ? 0.5 + clamp((70 - b.fun) / 26) : clamp((50 - b.fun) / 40) * 0.6) * (1 + 0.6 * p.busy));
    put('hang', b.fun > 40 && b.energy > 35 ? 0.22 * (1 + 0.6 * p.busy + 0.3 * p.bold) : 0);
    put('nap', b.energy < 34 ? 1.6 : (L.hourOf(now()) > 12.5 && L.hourOf(now()) < 14.5 ? 0.4 : 0) * (1 - 0.6 * p.busy));
    put('stroll', 1.2 * (1 + 0.4 * p.busy));
    put('groom', 1.1 * (1 - 0.4 * p.busy) + (M.dry > 0 ? 3 : 0) + clamp((60 - b.clean) / 50));
    put('idle', 1.4 * (1 - 0.3 * p.busy));
    const can = L.grow(s, now()) >= 1 && b.energy > 30 && !X.reading() && s.trust > 10 && M.roam <= 0 && M.dry <= 0;
    if (can) {
      put('away', (0.9 + clamp((62 - b.fun) / 24)) * (1 + 0.5 * p.busy + 0.2 * p.bold));
      put('bath', b.clean < 58 && !X.taken('bath') ? (58 - b.clean) / 14 : 0);
    }
    if (M.dirty) {
      put('groom', 1);
    }
    M.filled = null;
    let r = R() * l.reduce((a, x) => a + x[1], 0);
    const k = (l.find((x) => (r -= x[1]) <= 0) || ['idle'])[0];
    if (k === 'away' || k === 'bath') M.roam = 45 + R() * 55;
    if (k === 'idle')
      return script('idle', [
        ['act', pick(['tilt', 'chirp', 'wag', 'bob', 'yawn', 'stretch', 'grind', 'scratch', 'shake']), 1.2 + R() * 1.4],
        ['wait', (1 + R() * 2.5) * M.ease],
      ]);
    G[k]();
  }

  // ---------- Every frame ----------
  // free: nobody is using the bird (not held, trained or fed), hands: being scratched
  function step(dt, free, hands) {
    const s = S();
    if (!X.up() || !s.hatched) return;
    const adult = grown(),
      asleep = L.asleep(s, now()) && !s.demo;
    M.roam -= dt;
    if (!asleep) M.seek -= dt;
    M.called = Math.max(0, M.called - dt);
    M.wary -= dt;
    if (M.vine && !free) clear();
    if (M.drop) falling(dt);
    if (M.dry > 0) {
      M.dry -= dt;
      B.wet = Math.min(B.wet, 0.34 * clamp(M.dry / 46));
    } else if (!M.inPool && M.job !== 'bath' && M.job !== 'leaves' && B.wet > 0) B.wet = Math.max(0, B.wet - dt * 0.05);
    if (s.wet) B.wet = Math.max(B.wet, 0.25 + 0.55 * s.wet);
    wing(dt);
    if (M.air || M.at === 'out') return;
    if (!adult) {
      if (M.q) clear();
      return;
    }
    if (hands) {
      if (M.q && M.job !== 'bath') clear();
      M.rest = 1.6;
    } else if (free) {
      if (asleep) {
        if (M.at !== 'home') {
          if (!M.q) G.back();
        } else if (M.q && M.job !== 'back') clear();
      }
      M.poop -= dt;
      run(dt);
      if (!M.q && !M.air && !asleep && astray())
        script('see', [
          ['face', 0],
          ['walk', X.homeX()],
        ]);
      if (!M.q && !M.air && !asleep) {
        M.rest -= dt;
        if (M.rest < 0) {
          if (M.poop < 0 && M.at === 'home') {
            M.poop = 210 + R() * 170;
            M.dropped = false;
            G.poop();
          } else decide();
        }
      }
    }
    // where it stands and which way it faces
    if (free && !M.air && !M.hop && !M.vine && !M.drop) {
      if (M.at === 'home') {
        B.root.position.copy(W.onPerch(M.x));
        B.root.rotation.y += near(B.root.rotation.y, W.yaw + M.face) * Math.min(1, dt * 12);
      } else if (M.inPool) {
        if (M.spinTo !== undefined) B.root.rotation.y += near(B.root.rotation.y, M.spinTo) * Math.min(1, dt * 1.6);
      } else {
        const st = site();
        B.root.position.copy(st.to(...(st.along ? st.along(M.x) : st.at.toArray())));
        if (M.at === 'swing') B.root.position.x += Math.sin(performance.now() / 1100) * 0.02;
        B.root.rotation.y += near(B.root.rotation.y, st.yaw + st.face + M.face) * Math.min(1, dt * 8);
      }
    }
    W.track = M.at === 'home' && !M.air && !W.lookX && !M.hang ? (M.x - (X.homeX() || 0)) * 0.72 : 0; // the camera follows when it walks along the perch
    if (M.at !== 'home')
      W.focus = X.pointing() || M.job === 'hello' || M.at === 'bath' ? B.root.position.clone().add(V(0, 0.8, 0)) : null; // at the bath, the camera follows it from the edge into the water
    // eyes: a finger on the screen first, then the player and the surroundings
    if (M.lookT > 0) {
      M.lookT -= dt;
      B.gaze = M.lookP === 'cam' ? W.cam.position.clone() : M.lookP;
    }
    B.auto = false;
  }
  // it watches the finger, and gets curious when it is very close
  function finger(p) {
    if (!grown() || M.at !== 'home' || B.mode.sleep > 0.4) return;
    if (
      M.wary <= 0 &&
      !M.vine &&
      (!M.q || M.job === 'idle' || M.job === 'stroll') &&
      X.idle() &&
      !S().sick &&
      cross() > 0.3 &&
      p.distanceTo(W.cups.food.getWorldPosition(V())) < 0.6
    ) {
      clear();
      return G.guard();
    }
    M.lookP = p;
    M.lookT = 1.5;
    const s = S(),
      d = p.distanceTo(B.headWorld()),
      bold = d < 1.0 ? me().bold : 0;
    if (d < 1.0 && s.trust > 18 - 10 * bold && !M.q && !B.act && R() < 0.08 * (1 + 0.6 * bold)) {
      B.play('nibble', 1.6);
      once('nibble', 40, tr(`${nm()} ยื่นหน้ามาดมนิ้วเรา`, `${nm()} leans in to sniff your finger`));
    }
  }
  // a fast swipe frightens it. If it is not a friend yet, it flies away
  function scare() {
    const s = S();
    if (!grown() || M.air || B.mode.sleep > 0.4) return;
    if (M.inPool) return;
    clear();
    B.play('startle', 0.9);
    if (!s.demo) L.add(s, { mood: -2 });
    L.nudge(s, 'bold', -2);
    if (s.trust < 45 - 25 * me().bold && L.grow(s, now()) >= 1 && s.bar.energy > 15 && M.at === 'home') {
      say(tr(`${nm()} ตกใจ บินหนีไปตั้งหลัก`, `${nm()} got scared and flew off to recover`), 6);
      script('flee', [
        ['wait', 0.3],
        ['fly', pick(['tree', 'swing', 'beam', 'stump']), {}],
        ['act', 'alert', 1.6],
        ['wait', 5],
      ]);
    } else
      once('scare', 20, tr(`ปัดเร็วไป ${nm()} สะดุ้ง ขยับนิ้วช้าๆ นะ`, `Too fast. ${nm()} jumped. Move your finger slowly`), 5);
  }

  // ---------- Requests from the player ----------
  function enter() {
    const s = S();
    if (s.sick)
      return say(tr(`${nm()} ไม่สบายอยู่ ให้หายก่อนค่อยบิน`, `${nm()} is ill. Flying can wait until after recovery`));
    if (s.bar.energy < 12)
      return say(tr(`${nm()} เหนื่อยอยู่ ให้พักก่อนค่อยบิน`, `${nm()} is tired. Let it rest before flying`));
    clear();
    M.miss = 0;
    M.stay = 0;
    const first = X.note('fly1');
    say(
      first
        ? tr(`${nm()} บินรอบกรงครั้งแรก!`, `${nm()} just flew around the aviary for the first time!`)
        : tr('ลากจอเพื่อหันดูรอบกรง แตะวงขาวเพื่อชี้ที่เกาะ', 'Drag to look around. Tap a white ring to point at a perch'),
      8,
    );
    fly(pick(['tree', 'swing', 'hoop', 'beam', 'stump']), { loops: first ? 2 : 1, dir: R() < 0.5 ? 1 : -1 });
    X.gift(L.care(s, 'love'));
    L.nudge(s, 'busy', 1);
    if (first) W.spark(B.headWorld(), 12);
  }
  function go(k) {
    if (M.air) return say(tr('รอมันเกาะก่อน', 'Wait until it lands'));
    if (k === M.at) return;
    if (k === 'bath') {
      clear();
      M.stay = 0;
      return bathe(true);
    }
    if (M.inPool) return say(tr('มันกำลังอาบน้ำอยู่ รอให้เสร็จก่อน', 'It is having a bath. Let it finish first'));
    clear();
    M.stay = 0;
    L.nudge(S(), 'busy', 1);
    script('sent', [['fly', k, { loops: 0 }]]);
  }
  function home() {
    if (M.air) return say(tr('รอมันเกาะก่อน แล้วค่อยพากลับ', 'Wait until it lands, then bring it back'));
    if (M.inPool) {
      M.inPool = false;
      B.wet = Math.max(B.wet, 0.4);
      M.dry = 40;
    }
    clear();
    script('home', [
      ['fly', 'home', {}],
      ['act', 'shake', 1],
    ]);
  }
  // call to the hand: whether it comes depends on trust and training
  function recall() {
    if (M.air) return say(tr('รอมันเกาะก่อน แล้วค่อยเรียก', 'Wait until it lands, then call it'));
    if (M.inPool) return say(tr('มันกำลังอาบน้ำอยู่ รอให้เสร็จก่อน', 'It is having a bath. Let it finish first'));
    const s = S(),
      m = s.tricks.recall;
    X.whistle();
    if (M.job !== 'come' && M.miss < 2 && R() > 0.3 + s.trust / 170 + m / 170) {
      M.miss++;
      clear();
      M.rest = 4;
      M.lookP = 'cam';
      M.lookT = 3;
      B.play('tilt', 1.2);
      return say(
        pick([
          tr(`${nm()} มองมา แต่ทำเป็นไม่ได้ยิน`, `${nm()} looks over but pretends not to hear`),
          tr('เอียงคอคิดอยู่ ลองเรียกอีกที', 'Head tilted, thinking about it. Call again'),
          tr(`${nm()} ยังอยากเล่นต่อ`, `${nm()} still wants to play`),
        ]),
      );
    }
    M.miss = 0;
    clear(!!B.held);
    const p = X.holdOut();
    fly('hand', {
      to: p,
      end: -0.22,
      then: () => {
        M.at = 'home';
        M.x = 0;
        M.face = 0;
        s.tricks.recall = Math.min(100, m + 12);
        const f = X.note('recall');
        X.landed();
        say(
          f
            ? tr(`${nm()} บินมาหาเมื่อเรียกครั้งแรก!`, `${nm()} came when called for the first time!`)
            : tr(`${nm()} บินมาเกาะมือเลย เก่งมาก`, `${nm()} flew straight to your hand. Well done`),
          7,
        );
        W.spark(B.headWorld(), 10);
        L.bond(s, 'hand', 0.6);
        L.nudge(s, 'busy', 1);
        X.save();
      },
    });
  }
  // off on a trip: its pose before take-off shows how it feels, then it flies off screen and the camera stays
  function depart(feel) {
    clear();
    const f = {
      hot: [
        ['act', 'flutter', 1.1],
        ['act', 'bob', 0.8],
      ],
      calm: [
        ['act', 'stretch', 1.2],
        ['act', 'wag', 0.6],
      ],
      shy: [
        ['act', 'alert', 0.9],
        ['act', 'tilt', 0.9],
      ],
    }[feel];
    script('trip', [
      ...f,
      [
        'fly',
        'out',
        {
          to: B.root.position.clone().add(V(9, 9, -20)),
          end: -2.4,
          quiet: true,
          speed: 15,
          then: () => {
            B.root.visible = false;
          },
        },
      ],
    ]);
  }
  // The player mists the leaves: on the big branch it walks over to dive in. Already playing, it plays longer
  function sprayed() {
    const s = S();
    if (M.at !== 'tree' || M.air || B.mode.sleep > 0.4 || s.sick) return;
    if (M.job === 'leaves' && B.act && B.act.n === 'leafbath') {
      B.act.t = Math.max(0.6, B.act.t - 2.6);
      B.wet = Math.min(0.62, B.wet + 0.1);
      L.add(s, { mood: 1.4, fun: 2 });
      return;
    }
    clear();
    script('see', [
      [
        'do',
        () => {
          M.lookP = W.leafy();
          M.lookT = 1.6;
          B.oneEye = 0;
        },
      ],
      ['act', 'bob', 1.1],
      ['do', () => G.leaves()],
    ]);
  }
  // whistle: it answers, and feels less lonely
  function whistle() {
    const s = S();
    X.whistle();
    if (M.air || B.mode.sleep > 0.4) return;
    const calling = M.called > 0;
    if (!M.inPool) {
      clear();
      M.rest = 2.4;
    }
    M.lookP = 'cam';
    M.lookT = 4;
    setTimeout(() => {
      if (M.air) return;
      X.voice(s.trust > 30 ? 'answer' : 'soft', 1);
      if (!M.inPool) B.play(s.trust > 30 ? 'bob' : 'tilt', 1.2);
    }, 620);
    L.add(s, { mood: calling ? 9 : 3 });
    L.bond(s, 'listen', calling ? 0.5 : 0.12);
    say(
      calling
        ? tr(`${nm()} ได้ยินเราขานรับ แล้วใจเย็นลงทันที`, `${nm()} heard you answer and calmed down at once`)
        : pick([
            tr(`${nm()} หันขวับ แล้วร้องตอบ`, `${nm()} turns quickly and calls back`),
            tr(`${nm()} ขานรับเสียงเรา`, `${nm()} answers you`),
          ]),
      5,
    );
  }
  function tap(x, y) {
    // tap a white ring or near a perch, and it flies there
    if (M.air) return false;
    let best = null,
      bd = 74;
    for (const k in W.sites) {
      if (k === M.at) continue;
      const v = W.sites[k]
        .to(...W.sites[k].at.toArray())
        .add(V(0, 1, 0))
        .project(W.cam);
      if (v.z > 1) continue;
      const d = Math.hypot(((v.x + 1) / 2) * innerWidth - x, ((1 - v.y) / 2) * innerHeight - y);
      if (d < bd) {
        bd = d;
        best = k;
      }
    }
    if (!best) return false;
    go(best);
    return true;
  }
  const filled = (k) => {
    M.filled = k;
    if (M.at === 'home' && !M.air && B.mode.sleep < 0.4) {
      const b = S().bar;
      if (k === 'food' && (b.food < 88 || S().fav.food === C().food.id)) {
        clear();
        script('see', [
          [
            'do',
            () => {
              M.lookP = W.cups.food.getWorldPosition(V());
              M.lookT = 1.4;
            },
          ],
          ['act', 'tilt', 0.8],
          ['do', () => G.eat()],
        ]);
      } else if (k === 'water' && b.water < 90) {
        clear();
        script('see', [
          ['act', 'tilt', 0.7],
          ['do', () => G.drink()],
        ]);
      }
    }
  };
  return {
    M,
    G,
    depart,
    step,
    run: script,
    clear,
    busy,
    decide,
    enter,
    home,
    recall,
    whistle,
    tap,
    go,
    finger,
    scare,
    sprinkle,
    sprayed,
    cross,
    filled,
    bathe,
    on: () => M.at !== 'home' || !!M.air,
    air: () => !!M.air,
    where: () => M.at,
    doze: () => !!M.doze,
    stop() {
      M.vine = M.drop = null;
      B.vine = null;
      W.lift = 0;
      M.feed = 0;
      M.air = null;
      B.air = null;
      M.at = 'home';
      M.x = M.face = 0;
      M.inPool = false;
      M.spinTo = undefined;
      M.doze = 0;
      M.stay = 0;
      clear();
      W.fly = false;
      W.focus = null;
      W.marks(null);
      W.pour(false);
    },
  };
};
