/* app.js: ties everything together: touch, buttons, time and saving */
'use strict';
{
  const T = THREE,
    { V, lerp, clamp, smooth } = K,
    L = Life,
    H = L.H,
    PI = Math.PI,
    cv = document.getElementById('c');
  const $ = (id) => document.getElementById(id),
    esc = (s) =>
      String(s).replace(
        /[&<>"']/g,
        (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
      );
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches,
    rnd = (a) => a[(Math.random() * a.length) | 0];
  let W, B;
  try {
    W = World.create(cv);
    B = new Bird.Model();
  } catch (e) {
    if (!document.documentElement.dataset.stuck)
      $('bootmsg').textContent = tr(
        'เครื่องนี้เปิดภาพ 3D ไม่ได้ ลองเปิดด้วย Chrome รุ่นล่าสุด',
        'This device cannot show 3D. Try the latest version of Chrome',
      );
    throw e;
  }
  W.scene.add(B.root);
  W.still = calm;

  let F = null,
    S = null,
    mine = null,
    held = false,
    solo = false,
    skew = 0,
    clock = 0,
    sec = 0,
    live = false,
    at = '',
    seq = null,
    hatching = false,
    candle = false,
    afar = false,
    sulk = 0,
    doze = false,
    met = false,
    spin = 0,
    proud = false,
    pose = 0;
  const now = () => Date.now() + skew,
    G = () => L.grow(S, now()),
    nm = () => S.name || tr('ลูกนก', 'Chick'),
    chick = () => G() < 0.55;
  const kind = () => (!S.hatched ? 'egg' : chick() ? 'nest' : 'perch'),
    ready = () => !S.hatched && !S.empty && now() - S.born >= L.EGG;
  const dur = (ms) => {
    const h = Math.max(0, ms) / H;
    return h >= 24
      ? tr(
          `${Math.floor(h / 24)} วัน ${Math.floor(h % 24)} ชม.`,
          `${plural(Math.floor(h / 24), 'day')} ${Math.floor(h % 24)} hr`,
        )
      : h >= 1
        ? tr(
            `${Math.floor(h)} ชม. ${Math.floor((h * 60) % 60)} นาที`,
            `${Math.floor(h)} hr ${Math.floor((h * 60) % 60)} min`,
          )
        : tr(`${Math.max(1, Math.ceil(h * 60))} นาที`, `${Math.max(1, Math.ceil(h * 60))} min`);
  };
  const buzz = (n) => {
    try {
      navigator.vibrate && navigator.vibrate(n);
    } catch {}
  };
  // F is the whole home, S the bird being cared for. Things shared by the home can be read and written through S
  const SHARE = ['begun', 'guess', 'saved', 'demo', 'decor', 'good', 'cage', 'work'];
  const tie = (b) => {
    for (const k of SHARE) {
      delete b[k];
      Object.defineProperty(b, k, {
        configurable: true,
        get: () => F[k],
        set: (v) => {
          F[k] = v;
        },
      });
    }
    return b;
  };
  const use = (f) => {
    F = f;
    F.birds.forEach(tie);
    if (!F.birds[F.cur]) F.cur = 0;
    S = F.birds[F.cur];
  };
  const free = () => !afar && !seq && !proud && !hand.on && !hatching && !held && !Trick.busy(),
    here = () => free() && !Mind.on(),
    adv = (b) => {
      Work.brief(F, now());
      return L.advance(b, now(), F.cage, F.room ? Sky.effect(F.room) : null);
    };
  // Move time forward for the whole home. If the device clock turns out to have been wrong, rewind first; second() then tells the player and redraws
  let mended = false;
  const elapse = () => {
    if (!S.demo && L.tide(F, now())) {
      use(F);
      mended = true;
    }
    F.birds.forEach((b) => adv(b));
  };
  const others = () => F.birds.filter((b) => b !== S && b.hatched && L.grow(b, now()) >= 0.55);
  const fader = () => F.birds.find((b) => b !== S && b.low && b.hatched && !b.dead); // another bird in the home that is about to die
  const clutch = (f) =>
    F.birds.forEach((b) => {
      if (b !== S && !b.hatched && Math.abs(b.born - S.born) < 6e4) f(b.egg);
    }); // eggs of one clutch share one incubator

  // ---------- Messages: what the bird is showing ----------
  let quiet = 0,
    tray = '',
    news = '';
  let grip = 0; // an important message (top) cannot be replaced at first
  const say = (t, s = 5, top) => {
    if (!top && clock < grip) return;
    grip = top ? clock + 5 : 0;
    UI.say(t, s);
    quiet = s + 7 + Math.random() * 6;
  }; // say it and fade, with quiet time in between to watch the bird
  const NOTES = {
    hatch: () => tr('ฟักออกจากไข่ เราอยู่ตรงนั้นด้วย', 'Hatched, with you right there'),
    food: () => tr('กินจากมือเราครั้งแรก', 'Ate from your hand for the first time'),
    fav: () => tr(`เมนูโปรดคือ${L.MENU[S.fav.food].th}`, `Favourite food: ${lc(L.MENU[S.fav.food].th)}`),
    stroke: () => tr('ให้ลูบตัวครั้งแรก', 'Let you stroke it for the first time'),
    scratch: () => tr('ยอมให้เกาหัวครั้งแรก', 'Let you scratch its head for the first time'),
    spot: () => tr(`จุดโปรดคือ${L.SPOTS[S.fav.spot]}`, `Favourite spot: ${L.SPOTS[S.fav.spot]}`),
    palm: () => tr('นอนในอุ้งมือเราครั้งแรก', 'Slept in your palm for the first time'),
    step: () => tr('ก้าวขึ้นนิ้วเราครั้งแรก', 'Stepped onto your finger for the first time'),
    listen: () => tr('รู้ว่าเราหยุดเมื่อมันไม่ไหว', 'Learned that you stop when it has had enough'),
    nap: () => tr('เผลอหลับบนมือเรา', 'Fell asleep on your hand'),
    bath: () => tr('ลงอาบน้ำในอ่างครั้งแรก', 'Had its first bath'),
    well: () => tr('หายป่วยแล้ว', 'Recovered from illness'),
    eyes: () => tr('ลืมตาครั้งแรก', 'Opened its eyes for the first time'),
    color: () => tr('ขนสีแรกโผล่ที่ปีก', 'The first colour appeared on the wings'),
    c2: () => tr('ขนท้องกับสีข้างขึ้นครบ', 'Belly and side feathers are in'),
    c3: () => tr('ขนอกขึ้นครบ', 'Breast feathers are in'),
    c4: () => tr('ขนแก้มขึ้นครบ', 'Cheek feathers are in'),
    c5: () => tr(`ขนขึ้นครบทั้งตัว เป็นสี${L.SKIN[S.skin]}`, `All feathers are in. Colour: ${L.SKIN[S.skin]}`),
    perch: () => tr('ย้ายจากรังขึ้นคอน', 'Moved from the nest to the perch'),
    fly: () => tr('ปีกแข็งแรงพอจะบินแล้ว', 'Wings strong enough to fly'),
    b35: () => tr('เริ่มไว้ใจเรา', 'Starting to trust you'),
    b55: () => tr('กลายเป็นเพื่อนกัน', 'You became friends'),
    b75: () => tr('สนิทกันแล้ว', 'You are close friends'),
    b92: () => tr('เป็นคู่ใจกัน', 'You are soulmates'),
    fly1: () => tr('บินรอบเรือนกระจกครั้งแรก', 'First flight around the greenhouse'),
    recall: () => tr('บินมาหาเมื่อเราเรียก', 'Flew to you when called'),
    spin: () => tr('หมุนตัวตามสั่งได้', 'Learned to turn around'),
    wave: () => tr('โบกขาทักทายเป็นแล้ว', 'Learned to wave'),
    basket: () => tr('เก็บบอลใส่ตะกร้าได้', 'Learned to put the ball in the basket'),
    moult: () => tr('ผลัดขนครบชุดแรก', 'First full moult finished'),
    dna: () => tr(`ตรวจ DNA แล้วเป็น${sexTh()}`, `DNA test: ${lc(sexTh())}`),
    mate: () => tr('ได้เจอเพื่อนใหม่', 'Met a new friend'),
    eggs: () => tr('มีไข่ในกล่องรัง', 'An egg in the nest box'),
    home: () => tr('ย้ายเข้ามาอยู่บ้านเรา', 'Moved in with you'),
    foot: () => tr('ใช้เท้าจับอาหารขึ้นมาแทะ', 'Holds food in one foot to nibble it'),
    flare: () =>
      tr('กางหาง ม่านตาหดขยายถี่ๆ แปลว่าขอให้หยุดก่อนจะงับ', 'Spread tail and pulsing pupils mean: stop now, or I bite'),
    seek: () => tr('เดินมาหาเราเอง ยกเท้ารอขึ้นมือ', 'Walked over to you and raised a foot to step up'),
    present: () => tr('คาบของมาให้เราครั้งแรก', 'Brought you something for the first time'),
    climb: () =>
      tr(
        'ปีนเชือกของเล่น ใช้ปากเกี่ยวแล้วดึงตัวขึ้นทีละเท้า',
        'Climbed the toy rope: hooked the beak on, then pulled up one foot at a time',
      ),
    leafbath: () => tr('ถูตัวอาบน้ำกับใบไม้เปียก', 'Bathed by rubbing against wet leaves'),
    regurge: () =>
      tr(
        'ขย้อนอาหารมาป้อนเรา แบบที่นกป้อนคู่ของมัน ไม่ได้ป่วย',
        'Brought up food for you, as birds do for a partner. It is not illness',
      ),
    guard: () =>
      tr(
        'ช่วงหวงของ ปีนกละครั้ง ราว 3 วัน กางหางเตือนเมื่อเราเข้าใกล้ถ้วย',
        'A moody period: once in each bird year, for about 3 days. The tail spreads as a warning when you come near the food cup',
      ),
  };
  const note = (id) => !S.demo && L.note(S, id, now()),
    sexTh = () => (S.genes.sex === 'M' ? tr('ตัวผู้', 'Male') : tr('ตัวเมีย', 'Female'));
  function read() {
    const n = nm(),
      b = S.bar,
      k = kind(),
      t = now(),
      h = L.hourOf(t);
    if (!S.begun)
      return tr(
        'มีไข่กรีนชีคหนึ่งฟองในตู้ฟัก รอคนมาดูแล',
        'A green-cheek egg is in the incubator, waiting for somebody to care for it',
      );
    if (S.empty)
      return F.work.coins >= Work.EGG
        ? tr('เหรียญพอแล้ว รับไข่ฟองใหม่ได้เลย', 'You have enough coins for a new egg')
        : tr(
            `ตู้ฟักว่างอยู่ เก็บให้ครบ ${Work.EGG} เหรียญเพื่อรับไข่ฟองใหม่`,
            `The incubator is empty. Save ${Work.EGG} coins for a new egg`,
          );
    const o0 = fader();
    if (o0 && (!S.low || Math.random() < 0.5))
      return tr(
        `${Kin.label(o0)} อาการหนักมาก เหลือเวลาอีก ${dur(L.fading(o0, t))} แตะรูปข้างบนไปช่วยด่วน`,
        `${Kin.label(o0)} is critically ill, with ${dur(L.fading(o0, t))} left. Tap the picture above to help now`,
      );
    if (k === 'egg') {
      if (ready()) return tr('เปลือกเริ่มร้าวแล้ว ลูกนกรอเราอยู่', 'The shell is cracking. The chick is waiting for you');
      const o = L.eggOk(S, t),
        p = L.eggP(S, t);
      if (!o.temp)
        return L.temp(S, t) < 37.4
          ? tr('ตู้ยังเย็นไป แตะปรับอุ่นให้ได้ราว 37.5°', 'The incubator is too cold. Warm it to about 37.5°')
          : tr('ตู้ร้อนไป แตะปรับอุ่นลดลงหน่อย', 'The incubator is too hot. Turn it down a little');
      if (!o.hum)
        return S.egg.hum < 60
          ? tr('อากาศในตู้แห้งไป เติมน้ำหน่อย', 'The air inside is too dry. Add some water')
          : tr('ชื้นไปนิด รอให้แห้งเอง ยังไม่ต้องเติมน้ำ', 'A little too humid. Let it dry, no water for now');
      if (!o.turn) return tr('ถึงเวลากลับไข่แล้ว', 'Time to turn the egg');
      return rnd(
        p > 0.85
          ? [
              tr('ได้ยินเสียงจิ๊บเบาๆ จากในเปลือก', 'A faint cheep comes from inside the shell'),
              tr('ไข่ขยับเองนิดหนึ่ง ใกล้แล้ว', 'The egg moved a little. Nearly there'),
            ]
          : [
              tr('ไข่อุ่นกำลังดี', 'The egg is nice and warm'),
              tr('ลองส่องไฟดูตัวอ่อนข้างในสิ', 'Try shining a light to see inside'),
              p > 0.35
                ? tr('หัวใจดวงเล็กเต้นอยู่ข้างใน', 'A tiny heart is beating inside')
                : tr('เส้นเลือดเส้นแรกกำลังแตกแขนง', 'The first blood vessels are branching out'),
            ],
      );
    }
    if (k === 'nest' && !doze && peckish() && L.asleep(S, t))
      return b.food < 32
        ? tr(`${n} หลับทั้งที่หิว แตะป้อนได้เลย มันจะตื่นมากิน`, `${n} fell asleep hungry. Tap to feed, and it will wake up to eat`)
        : tr(
            `${n} หลับอยู่ ท้องเริ่มว่าง ป้อนก่อนนอนยาวได้`,
            `${n} is asleep with room for more. You can feed it before the long night`,
          );
    if (B.mode.sleep > 0.5)
      return doze
        ? tr(`${n} หลับบนมือเรา`, `${n} is asleep on your hand`)
        : k === 'nest'
          ? tr(`${n} หลับซุกอยู่ในรัง`, `${n} is asleep, tucked into the nest`)
          : tr(`${n} หลับอยู่ ขนพองฟู ยืนขาเดียว`, `${n} is asleep, fluffed up, on one foot`);
    if (S.low)
      return tr(
        `${n} อาการหนักมาก เหลือเวลาอีก ${dur(L.fading(S, t))} ต้องได้ยาและอาหารเดี๋ยวนี้`,
        `${n} is critically ill, with ${dur(L.fading(S, t))} left. It needs medicine and food right now`,
      );
    if (S.sick)
      return tr(
        `${n} ขนฟู ตาปรือ ไม่ค่อยขยับ ต้องพาไปหาหมอ`,
        `${n} is fluffed up, half asleep and hardly moving. It needs the vet`,
      );
    const wx = Air.tell(n);
    if (wx && Math.random() < 0.6) return wx;
    if (sulk > 0)
      return tr(
        `${n} หันหลังให้ ยังงอนอยู่ ลองชวนกินอะไรดู`,
        `${n} has its back to you and is still sulking. Try offering some food`,
      );
    if (k === 'nest') {
      if (b.food < 32) return tr(`${n} อ้าปากโยกหัว หิวแล้ว`, `${n} is hungry, beak open and head bobbing`);
      if (b.clean < 30) return tr('วัสดุรองรังเริ่มชื้น เปลี่ยนใหม่ให้หน่อย', 'The nest bedding is getting damp. Please change it');
    } else {
      const w = L.wants(S, F.cage, t)[0],
        T = {
          food: tr(`ถ้วยอาหารว่างแล้ว แตะที่ถ้วยเพื่อเติมให้ ${n}`, `The food cup is empty. Tap it to feed ${n}`),
          water:
            F.cage.water.left > 3
              ? tr('น้ำในถ้วยเริ่มขุ่น แตะเพื่อเปลี่ยนน้ำ', 'The water is getting cloudy. Tap to change it')
              : tr('ถ้วยน้ำแห้ง แตะเพื่อเติมน้ำ', 'The water cup is dry. Tap to fill it'),
          tray: tr('กระดาษรองเลอะแล้ว แตะเพื่อเปลี่ยนแผ่นใหม่', 'The floor paper is dirty. Tap to change it'),
          bath: tr(`ขนเริ่มเหนียว ${n} อยากอาบน้ำ`, `Sticky feathers. ${n} would love a bath`),
          love: tr(`${n} มองหาเรา อยากให้เกาหัวหรือเล่นด้วย`, `${n} is looking for you, hoping for a scratch or a game`),
          play: tr(`${n} เบื่อแล้ว ชวนเล่นหรือปล่อยบินหน่อย`, `${n} is bored. Play together or let it fly`),
          sleep: tr(`${n} หาวบ่อย เริ่มง่วงแล้ว`, `${n} keeps yawning and is getting sleepy`),
        };
      if (w && w[1] > 0.12 && T[w[0]] && Math.random() < 0.75) return T[w[0]];
      if (Mind.where() !== 'home')
        return rnd([
          tr(`${n} กำลังมองรอบๆ จากมุมนี้`, `${n} is enjoying the view from here`),
          tr('ลากจอเพื่อหมุนดูรอบตัวมัน', 'Drag to look around your bird'),
          tr(`${n} ชอบที่สูงๆ มองเห็นเราได้`, `${n} likes high places, and can see you from there`),
        ]);
    }
    if (b.energy < 25) return tr(`${n} หาวบ่อย เริ่มง่วงแล้ว`, `${n} keeps yawning and is getting sleepy`);
    const gd = Kin.guard();
    if (gd && Math.random() < 0.35)
      return tr(`${Kin.label(gd)} ยืนเฝ้าอยู่หลังรัง ไม่ห่างเลย`, `${Kin.label(gd)} is standing guard behind the nest`);
    if (!S.came && G() > 0.34 && G() < L.FULL && Math.random() < 0.35) {
      const x = L.PARTS.find((q) => G() < q[0]);
      return tr(`ขน${x[1]}กำลังขึ้น อยากรู้แล้วว่าจะเป็นสีอะไร`, `New ${x[1]} feathers are growing. What colour will they be?`);
    }
    if (k === 'nest')
      return rnd(
        G() < 0.2
          ? [
              tr(`${n} ซุกหาความอุ่น`, `${n} snuggles in for warmth`),
              tr('ตัวอุ่นนุ่ม หายใจเบาๆ', 'Warm and soft, breathing gently'),
              tr('ลูบเบาๆ มันชอบ', 'Stroke gently. It likes that'),
            ]
          : [
              tr(`${n} มองตามนิ้วเรา`, `${n} follows your finger`),
              tr('กระพือปีกเล็กๆ ซ้อมไว้ก่อน', 'Tiny wings flap. Practice for later'),
              tr('โยกตัวดุ๊กดิ๊กอยู่ในรัง', 'Wiggling around in the nest'),
            ],
      );
    if (S.moult.pins > 0 && Math.random() < 0.5)
      return rnd([
        tr(`${n} คันปลอกขนบนหัว ช่วยเกาให้หน่อย`, `${n} has itchy new feathers on its head. Give them a scratch`),
        tr('กำลังผลัดขน หงุดหงิดง่ายกว่าปกติ', 'Moulting, and grumpier than usual'),
        tr('ปลอกขนสีขาวขึ้นเต็มหัว เกาเบาๆ ให้มันแตก', 'Its head is full of white pin feathers. Scratch gently to open them'),
      ]);
    const w = Kin.mate();
    if (w && Math.random() < 0.35)
      return F.pair.bond < 30
        ? tr(`${n} กับ ${w.name} ยังเว้นระยะกันอยู่`, `${n} and ${w.name} still keep their distance`)
        : F.pair.bond < 65
          ? tr(`${n} ขยับเข้าไปใกล้ ${w.name}`, `${n} moves a little closer to ${w.name}`)
          : tr(`${n} ไซ้ขนให้ ${w.name}`, `${n} preens ${w.name}`);
    if (h > 19.5)
      return tr(`ใกล้เวลานอนของ ${n} แล้ว ขนเริ่มพอง`, `It is almost bedtime for ${n}, who is starting to fluff up`);
    return rnd(
      S.trust < 15
        ? [
            tr(`${n} มองเราอยู่ห่างๆ`, `${n} watches you from a distance`),
            tr('ลองยื่นนิ้วไปใกล้หัว แล้วรอให้มันพร้อม', 'Hold a finger near its head and wait until it is ready'),
          ]
        : S.trust < 45
          ? [
              tr(`${n} เอียงคอมองเรา`, `${n} tilts its head and looks at you`),
              tr('ตาโต ขนเรียบ กำลังสนใจ', 'Big eyes, smooth feathers: very interested'),
              tr('ไซ้ขนอยู่ แปลว่าสบายใจ', 'Preening means it feels safe'),
            ]
          : [
              tr(`${n} ก้มหัวมาให้เกา`, `${n} bows for a head scratch`),
              tr('ขบปากเบาๆ แปลว่ามีความสุข', 'Soft beak grinding means it is happy'),
              tr('ส่ายหางดีใจที่เราอยู่ตรงนี้', 'A tail wag: glad you are here'),
              tr(`${n} เดินมาชิดฝั่งเรา`, `${n} walks over to your side`),
            ],
    );
  }

  // ---------- Saving: on this device at once, then to the account ----------
  // index.html?demo plays the bird made by demo.html. It has its own save, so a visitor's real bird is never touched
  const DEMO = new URLSearchParams(location.search).has('demo');
  const KEY = DEMO ? 'greencheek-demo' : 'greencheek-v1',
    cloud = { doc: null, st: 'wait', busy: false, again: false, timer: 0, live: false, tries: 0, off: null };
  let pend = null,
    asking = 0,
    jam = false,
    nag = 0;
  const unsaved = () => jam && (cloud.st === 'none' || cloud.st === 'err'); // jam: the browser refuses to write
  const local = {
    get() {
      try {
        return JSON.parse(localStorage.getItem(KEY));
      } catch {
        return null;
      }
    },
    set(v) {
      keep();
      const put = () => {
        localStorage.setItem(KEY, JSON.stringify(v));
        jam = false;
      };
      try {
        put();
      } catch {
        try {
          localStorage.removeItem(OLD);
          put();
        } catch {
          jam = true;
        }
      }
    },
  };
  // A copy of the save before the first write of each day, for the last 3 days played. Only for restoring a bird killed by a bug. The game never reads it. If storage is full, the copies go before the real save
  const OLD = DEMO ? 'greencheek-demo-old' : 'greencheek-old';
  let kept = '';
  function keep() {
    const day = L.dayKey(Date.now());
    if (day === kept) return;
    try {
      const json = localStorage.getItem(KEY);
      if (!json) return;
      kept = day;
      let a = [];
      try {
        a = JSON.parse(localStorage.getItem(OLD));
      } catch {}
      if (!Array.isArray(a)) a = [];
      if (!a.some((x) => x.day === day)) localStorage.setItem(OLD, JSON.stringify(a.concat({ day, json }).slice(-3)));
    } catch {}
  }
  const send = () => {
    if (cloud.doc && !(mine || F).guess) {
      clearTimeout(cloud.timer);
      cloud.timer = setTimeout(push, 1800);
    }
  };
  // has another tab in this browser saved something newer than we know?
  const late = () => {
    const me = mine || F;
    if (!me || !me.begun || me.guess) return null;
    const x = local.get();
    return x && x.begun && (x.v === 1 || x.v === 2) && L.foreign(me, x.saved) ? x : null;
  };
  function save() {
    if (!S || S.demo || !S.begun || pend) return;
    const x = late();
    if (x) return arrive(x, true);
    L.stamp(F, Date.now());
    local.set(F);
    send();
  }
  const sendable = () => {
    const me = mine || F;
    return cloud.doc && me && !me.demo && me.begun && !me.guess && !pend ? me : null;
  };
  async function push(fast) {
    // Before writing, check what another device has saved, except when the page is closing and live updates are running, because then it must be quick
    cloud.timer = 0;
    if (!sendable()) return;
    if (cloud.busy) {
      cloud.again = true;
      return;
    }
    cloud.busy = true;
    let news = null,
      wait = 0;
    try {
      if (fast !== true || !cloud.live) {
        const s = await cloud.doc.get(),
          d = s.exists ? s.data() : null,
          me = sendable();
        if (me && d && d.json && L.foreign(me, d.saved)) news = JSON.parse(d.json);
        else if (s.metadata && s.metadata.fromCache && cloud.tries++ < 5) wait = 2000;
      }
      const me = sendable();
      if (me && !news && !wait) {
        await cloud.doc.set({ saved: me.saved, json: JSON.stringify(me) });
        cloud.tries = 0;
      }
      cloud.st = 'ok';
    } catch {
      cloud.st = 'err';
    }
    cloud.busy = false;
    if (news) {
      cloud.again = false;
      return arrive(news, true);
    }
    if (cloud.again || wait) {
      cloud.again = false;
      clearTimeout(cloud.timer);
      cloud.timer = setTimeout(push, wait || 1500);
    }
  }
  // A save from another tab or device arrived: wait for the current action to end, then switch to it. Do not save over it while waiting
  function arrive(f, lost) {
    pend = { f, lost: lost || !!cloud.timer };
    adopt();
  }
  function adopt() {
    if (
      !pend ||
      !S ||
      (!S.demo &&
        (seq || hatching || held || sc.on || Trick.busy() || ($('bn') && $('sheet').classList.contains('on'))))
    )
      return;
    const { lost } = pend,
      t = now(),
      me = mine || F,
      id = (me.birds[me.cur] || {}).id,
      had = local.get(),
      f = L.upgrade(pend.f, t);
    pend = null;
    clearTimeout(cloud.timer);
    cloud.timer = 0;
    Work.setup(f, t);
    Sky.setup(f, t);
    Trip.setup(f, t);
    const knew = new Set(f.work.log.map((l) => l[0])),
      won = Work.carry(me.work, f.work, t),
      i = f.birds.findIndex((b) => b.id === id);
    if (i >= 0) f.cur = i;
    if (won) Trip.carry(me, f, f.work.log.filter((l) => !knew.has(l[0])).flatMap(Work.ends));
    let kept = won;
    for (const b of f.birds) {
      const o = me.birds.find((x) => x.id === b.id && x.seed === b.seed);
      if (o && o.name && !b.name) {
        b.name = o.name;
        kept = 1;
      }
    } // keep a name that was just given
    const out = kept || !had || had.saved !== f.saved;
    if (out) {
      if (had) {
        L.know(f, f.saved);
        f.saved = Math.max(f.saved || 0, had.saved || 0);
      }
      L.stamp(f, Date.now());
    }
    if (S.demo) mine = f;
    else {
      halt();
      close();
      wide = false;
      use(f);
      elapse();
      fresh();
      fit();
      Desk.refresh();
      if (lost && !document.hidden)
        say(
          tr('อีกจอเพิ่งดูแลไป โหลดของล่าสุดมาให้แล้ว', 'Another screen just took care of things. The latest save is loaded'),
          8,
          true,
        );
    }
    if (out) local.set(f);
    if (kept) send();
  }
  function watch() {
    // the account reports at once when another device saves
    if (!cloud.doc || !cloud.doc.onSnapshot || cloud.off) return;
    try {
      cloud.off = cloud.doc.onSnapshot(
        (s) => {
          if (!s.metadata || !s.metadata.fromCache) cloud.live = true;
          const d = s.exists ? s.data() : null,
            me = mine || F;
          if (d && d.json && me && me.begun && !me.guess && L.foreign(me, d.saved)) arrive(JSON.parse(d.json));
        },
        () => {
          cloud.live = false;
        },
      );
    } catch {}
  }
  async function pull() {
    if (DEMO || !window.claude || !window.claude.use) {
      cloud.st = 'none';
      return null;
    }
    try {
      const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]),
        id = db && user && (await user.id());
      if (!id) {
        cloud.st = 'none';
        return null;
      }
      const doc = db.doc('data/users/' + id + '/bird'),
        snap = await doc.get(),
        d = snap.exists ? snap.data() : null;
      if (!d && snap.metadata && snap.metadata.fromCache) {
        cloud.st = 'err';
        return null;
      } // not sure yet whether an older save exists, so do not overwrite
      cloud.doc = doc;
      cloud.st = 'ok';
      return d && d.json ? JSON.parse(d.json) : null;
    } catch {
      cloud.st = 'err';
      return null;
    }
  }

  // ---------- Scene ----------
  const pair = () => at === 'perch' && !solo && !!Kin.mate(),
    homeX = () => (pair() ? -0.45 : 0),
    home = () => (at === 'perch' ? W.onPerch(homeX()) : V(0, at === 'nest' ? 0.08 : 0, 0)),
    yaw0 = () => (at === 'nest' ? 0.5 : W.yaw),
    vw = () => {
      const n = at === 'perch' && !solo ? Kin.crowd() : 0;
      return W.kit.visible ? 'kit' : pair() ? (n || Kin.apart() ? 'clan' : 'pair') : n ? 'many' : at;
    };
  function look() {
    if (S.hatched) {
      const g = G();
      B.setLook({
        g,
        skin: S.skin,
        seed: S.seed,
        fat: lerp(0.86, 1.05, clamp((S.fat - 0.82) / 0.23)),
        crop: g < 0.6 ? S.bar.food / 100 : 0,
      });
      self = L.persona(S);
      B.foot = self.foot;
    }
    const tall = S.hatched && chick() ? 3.13 * B.size - 0.71 : 0;
    if (Math.abs(tall - W.tall) > 0.02 || !tall) {
      W.tall = tall;
      if (tall && !Mind.on()) W.aim();
    } // top of the chick's head, measured at its highest stretch on days 0-3.85
    W.decor(S.decor);
    B.U.uMoult.value = S.hatched ? S.moult.pins / 100 : 0;
    stock();
  }
  // cups, water and tray in the scene match the cage
  function stock() {
    const c = F.cage;
    if (!c) return;
    const m = L.MENU[c.food.id];
    W.stock(m ? m.cols : null, c.food.left / 100);
    W.level(c.water.left / 100, L.murky(c, now()));
    W.mess(c.poop, c.crumb, m ? m.cols : undefined);
  }
  let shot = '',
    self = { bold: 0, busy: 0, cling: 0 }; // self: personality of this bird, for the code only, never shown
  function place(cut) {
    const k = kind(),
      moved = k !== at;
    at = k;
    if (moved) W.show(k);
    W.egg.g.visible = !S.empty;
    B.root.visible = k !== 'egg';
    look();
    Kin.sync();
    if (!hand.on && !Mind.on()) {
      if (moved || cut) {
        B.root.position.copy(home());
        B.root.rotation.y = yaw0();
      }
      W.view((shot = vw()), cut);
    }
  }
  const fresh = () => {
    met = doze = pip = candle = false;
    tray = '';
    sulk = 0;
    at = '';
    W.egg.mode(0);
    W.egg.whole.visible = true;
    W.egg.top.visible = W.egg.bot.visible = false;
    W.egg.whole.rotation.y = 0;
    W.egg.paint(0);
    B.act = null;
    B.ext = {};
    place(true);
    hud();
    dock();
    Kin.row();
    Album.shelf();
  };
  function select(id) {
    if (!free()) return say(tr('ทำทีละอย่างก่อนนะ', 'One thing at a time'));
    if (Mind.air()) return say(tr('รอมันเกาะก่อน', 'Wait until it lands'));
    Mind.stop();
    const i = F.birds.findIndex((b) => b.id === id);
    if (i < 0 || F.birds[i] === S) return;
    F.cur = i;
    S = F.birds[i];
    fresh();
    say(read(), 6);
    save();
  }
  const halt = () => {
    veil();
    X.letgo(true);
    if (hand.on) {
      hand.on = false;
      hand.st = 'off';
      W.hand.visible = false;
    }
    if (seq) {
      seq = null;
      tail = null;
      W.dish.visible = W.syringe.visible = W.hand.visible = false;
    }
    Mind.stop();
    Trick.reset();
    B.wet = 0;
    B.U.uWet.value = 0;
    hatching = held = solo = doze = afar = sc.on = false;
    B.act = null;
    B.ext = {};
  }; // stop everything in progress before changing birds
  const reload = () => {
    S = F.birds[F.cur] || F.birds[0];
    F.cur = F.birds.indexOf(S);
    fresh();
  };
  let tail = null; // runs after the bird has moved in each frame, to keep the syringe tip at the beak
  function run(steps, done, show = '') {
    seq = { steps, i: -1, t: 0, d: 0, done, show };
    tray = '';
    dock();
  } // show: which cup stays visible during this action
  function runSeq(dt) {
    if (!seq) return;
    seq.t += dt;
    while (seq && seq.t >= seq.d) {
      const c = seq.steps[seq.i];
      if (c && c[1]) c[1](1, dt);
      seq.t -= seq.d;
      seq.i++;
      const n = seq.steps[seq.i];
      if (!n) {
        const d = seq.done;
        seq = null;
        B.ext = {};
        if (d) d();
        hud();
        dock();
        return;
      }
      seq.d = n[0];
      if (n[2]) n[2]();
    }
    const c = seq.steps[seq.i];
    if (c[1]) c[1](seq.t / seq.d, dt);
  }

  // ---------- Touch ----------
  const sc = {
    on: false,
    id: -1,
    t: 0,
    idle: 0,
    sp: 0,
    f: 0,
    warn: 0,
    wt: 0,
    hit: null,
    str: 0,
    shy: 0,
    spark: 0,
    body: false,
    told: false,
    x: 0,
    y: 0,
  };
  const hand = {
    on: false,
    st: 'off',
    k: 'finger',
    p: V(),
    to: V(),
    v: V(),
    from: V(),
    t: 0,
    h: 0,
    nz: 0,
    ask: 0,
    peck: false,
    drag: null,
    still: 0,
  };
  let orb = null,
    roll = null,
    wake = null,
    wide = false,
    taps = [];
  const rc = new T.Raycaster(),
    ndc = new T.Vector2();
  const rayAt = (e) => {
    ndc.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
    rc.setFromCamera(ndc, W.cam);
    return rc.ray;
  };
  const onPlane = (r, z) => r.at((z - r.origin.z) / r.direction.z, V()),
    onFlat = (r, y) => {
      const t = (y - r.origin.y) / r.direction.y;
      return t > 0 ? r.at(t, V()) : null;
    };
  // what the finger touches: food cup, water cup, toy, tray, bath water or tap
  function thing(r) {
    if (at !== 'perch' || W.fly || W.shot() === 'garden') return '';
    const wp = (o) => o.getWorldPosition(V());
    if (W.shot() === 'bath') {
      const b = W.sites.bath;
      if (r.distanceToPoint(b.to(-1.55, 1.1, -3.1)) < 0.75) return 'tap';
      const p = onFlat(r, wp(W.pool).y);
      return p && p.distanceTo(wp(W.pool)) < 2 ? 'pool' : '';
    }
    if (W.shot() === 'tree' && r.distanceToPoint(W.leafy()) < 0.72) return 'leaf';
    if (W.sites[W.shot()]) return '';
    if (r.distanceToPoint(wp(W.cups.food)) < 0.48) return 'food';
    if (r.distanceToPoint(wp(W.cups.water)) < 0.48) return 'water';
    if (W.toy.on && r.distanceToPoint(W.onPerch(W.toy.at.x, W.toy.at.y, W.toy.at.z)) < 0.62) return 'toy';
    const p = onFlat(r, wp(W.cups.tray).y);
    return p && Math.hypot(p.x, p.z) < 1.7 ? 'tray' : '';
  }

  cv.addEventListener('pointerdown', (e) => {
    if (!S || !S.begun || e.button) return;
    try {
      cv.setPointerCapture(e.pointerId);
    } catch {}
    if (tray) open('');
    if (Trick.busy() || held) return;
    const r = rayAt(e),
      id = e.pointerId,
      base = { id, x: e.clientX, y: e.clientY, px: e.clientX, py: e.clientY, tap: true, t: performance.now() },
      h = B.root.visible && !hatching && !seq && !Mind.air() && !wide ? B.hit(r) : null;
    if (h) {
      if (Mind.M.inPool) {
        orb = { ...base, what: 'pool' };
        return;
      }
      if (B.mode.sleep > 0.5 && !doze && !Mind.doze()) {
        wake = { id, t: 0 };
        return say(tr(`กดค้างไว้ถ้าจะปลุก ${nm()} มันอาจงอนนะ`, `Press and hold to wake ${nm()}, who may sulk`));
      }
      return grab(e, h);
    }
    if (here()) {
      const o = Kin.hit(r);
      if (o) return select(o.id);
    }
    if (at === 'egg' && !seq && !candle && r.distanceToPoint(W.egg.g.getWorldPosition(V())) < 0.6) {
      roll = { id, x: e.clientX, y: e.clientY, sum: 0 };
      return;
    }
    if (hand.st === 'hold') {
      hand.drag = id;
      return;
    }
    orb = { ...base, what: seq || hand.on || proud ? '' : thing(r) };
  });
  cv.addEventListener('pointermove', (e) => {
    const id = e.pointerId;
    if (sc.on && id === sc.id) {
      const d = Math.hypot(e.clientX - sc.x, e.clientY - sc.y),
        h = B.hit(rayAt(e));
      sc.x = e.clientX;
      sc.y = e.clientY;
      sc.f += d;
      if (d > 0.5) sc.idle = 0;
      if (h && !sc.body && (h.part === 'head' || chick())) sc.hit = h;
    } else if (roll && id === roll.id) {
      const d = e.clientY - roll.y + (e.clientX - roll.x) * 0.4;
      roll.x = e.clientX;
      roll.y = e.clientY;
      roll.sum += d;
      W.egg.whole.rotation.y -= d * 0.014;
      if (Math.abs(roll.sum) > 130) {
        roll = null;
        turnEgg(true);
      }
    } else if (hand.drag === id) {
      const p = onPlane(rayAt(e), hand.p.z);
      hand.to.set(
        clamp(p.x, -0.6, 0.6),
        clamp(p.y - (hand.k === 'palm' ? 0.1 : 0.6), -0.55, hand.k === 'palm' ? 1.1 : 0.55),
        hand.p.z,
      );
      hand.still = 0;
    } else if (orb && id === orb.id) {
      const dx = e.clientX - orb.px,
        dy = e.clientY - orb.py;
      orb.px = e.clientX;
      orb.py = e.clientY;
      if (Math.hypot(e.clientX - orb.x, e.clientY - orb.y) > 10) orb.tap = false;
      if (orb.tap) return;
      if (orb.what === 'toy') {
        W.push(dx * 0.03, dy * 0.02);
        if (Math.abs(dx) > 5) {
          rattle();
          if (!Mind.busy() && Math.random() < 0.2) Mind.G.toy();
        }
      } else if (orb.what === 'pool') {
        const p = onFlat(rayAt(e), W.pool.getWorldPosition(V()).y);
        if (p) {
          W.ripple(p, 0.3);
          if (Math.hypot(dx, dy) > 9) Mind.sprinkle(p);
        }
      } else W.spin(dx, dy);
    }
    if (S && S.begun && at === 'perch' && !W.fly) Mind.finger(onPlane(rayAt(e), 0.75)); // the bird watches the finger
  });
  const up = (e) => {
    const id = e.pointerId;
    if (sc.on && id === sc.id) letGo();
    if (roll && id === roll.id) roll = null;
    if (hand.drag === id) hand.drag = null;
    if (wake && wake.id === id) wake = null;
    if (orb && id === orb.id) {
      const o = orb;
      orb = null;
      if (o.tap && e.type === 'pointerup') poke(o.what, e);
    }
  };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  // One tap: each thing reacts differently. Tapping quickly again and again frightens the bird
  function poke(k, e) {
    const t = performance.now();
    taps = taps.filter((x) => t - x < 900);
    taps.push(t);
    if (k === 'food') return open('food');
    if (k === 'water') return refill();
    if (k === 'tray') return paper();
    if (k === 'toy') {
      W.push(Math.random() < 0.5 ? 1.8 : -1.8, 0.6);
      rattle();
      if (here() && !Mind.busy() && Math.random() < 0.5) Mind.G.toy();
      return;
    }
    if (k === 'pool') return Mind.sprinkle(onFlat(rayAt(e), W.pool.getWorldPosition(V()).y));
    if (k === 'tap') return faucet();
    if (k === 'leaf') return spray();
    if (at !== 'perch' || !free()) return;
    if (wide && !Mind.air()) {
      const p = B.root.position
        .clone()
        .add(V(0, 1, 0))
        .project(W.cam);
      if (
        p.z < 1 &&
        Math.hypot(((p.x + 1) / 2) * innerWidth - e.clientX, ((1 - p.y) / 2) * innerHeight - e.clientY) < 60
      )
        return zoom(false);
      if (Mind.tap(e.clientX, e.clientY)) return;
    }
    if (taps.length > 3) {
      taps = [];
      Mind.scare();
    }
  }

  function grab(e, h) {
    const c = chick();
    Object.assign(sc, {
      on: true,
      id: e.pointerId,
      t: 0,
      idle: 0,
      sp: 0,
      f: 0,
      warn: 0,
      hit: h,
      x: e.clientX,
      y: e.clientY,
      spark: 0,
      told: false,
      itch: false,
      shed: 0,
      body: h.part === 'body' && !c,
      shy: !c && S.trust < 14 && !met ? 1.4 : 0,
    });
    sc.beak = !c && h.r === 'beak' ? performance.now() : 0;
    if (!c && h.r === 'feet' && S.trust >= 16 && here() && B.mode.sleep < 0.4) {
      sc.on = false;
      return offer();
    } // tapping the feet or belly asks it to step up
    if (sc.body) {
      if (S.trust < 45) {
        B.play('scoot', 0.7);
        L.add(S, { mood: -1 });
        say(tr('ขยับหนี กรีนชีคชอบให้แตะแค่หัวกับคอ', 'It moves away. Green-cheeks like touch only on the head and neck'));
      } else
        say(tr(`${nm()} ยืนนิ่งให้ลูบ แต่ชอบให้เกาหัวมากกว่า`, `${nm()} stands still for a stroke, but prefers head scratches`));
      return;
    }
    if (sulk > 0) sulk = Math.min(sulk, 4);
    if (!sc.shy) voice('soft');
    if (sc.shy)
      say(tr(`${nm()} ชะงักมองนิ้ว รอให้มันพร้อมก่อน`, `${nm()} stops and looks at your finger. Wait until it is ready`));
  }
  function rub(dt) {
    const m = B.mode,
      c = chick();
    if (!sc.on || sc.body) {
      m.bliss = Math.max(0, m.bliss - dt * 0.7);
      m.warn = Math.max(0, m.warn - dt * 2.5);
      sc.str = Math.max(0, sc.str - dt * 4);
      if (sc.hit) B.touch(sc.hit.bind, sc.str);
      return;
    }
    const h = sc.hit;
    B.gaze = m.bliss > 0.35 ? null : h.world;
    B.oneEye = 0;
    sc.str = Math.min(1, sc.str + dt * 5);
    B.touch(h.bind, sc.str);
    if (sc.shy > 0) {
      sc.shy -= dt;
      sc.f = 0;
      if (sc.shy <= 0) {
        met = true;
        L.nudge(S, 'bold', 1);
        say(tr(`${nm()} ยอมแล้ว เกาเบาๆ ได้เลย`, `${nm()} says yes. Scratch gently`));
      }
      return;
    }
    sc.idle += dt;
    sc.sp = lerp(sc.sp, sc.f / dt, 0.12);
    sc.f = 0;
    const r = L.SPOTS[h.r] ? h.r : 'crown',
      fav = !c && r === S.fav.spot;
    B.scr = { r: c ? 'crown' : r, s: h.s };
    if (sc.warn) {
      m.bliss = Math.max(0, m.bliss - dt * 3);
      m.warn = Math.min(1, m.warn + dt * 5);
      sc.wt -= dt;
      if (sc.wt < 0) nip();
      return;
    }
    const ok = sc.idle < 0.7;
    m.bliss = clamp(m.bliss + dt * (ok ? (fav ? 1.1 : 0.7) : -0.35), 0, c ? 1 : clamp(0.4 + S.trust / 85));
    if (ok) {
      sc.t += dt;
      L.nudge(S, 'cling', dt);
      L.bond(S, 'scratch', dt * (fav ? 0.16 : 0.09));
      L.add(S, { mood: dt * (fav ? 2.8 : 1.8) });
      sc.spark -= dt;
      if (sc.spark < 0 && m.bliss > 0.5) {
        sc.spark = fav ? 0.45 : 1.2;
        W.spark(h.world, fav ? 2 : 1);
        buzz(fav ? 10 : 5);
      }
      if (!c && S.moult.pins > 0) itch(dt, h);
    }
    if (fav && sc.t > 1.5 && note('spot'))
      say(
        tr(`เจอจุดโปรดแล้ว! ${nm()} ชอบให้เกา${L.SPOTS[r]}`, `You found the favourite spot! ${nm()} loves ${L.SPOTS[r]}`),
        7,
      );
    else if (sc.t > 0.9 && !sc.told) {
      sc.told = true;
      say(
        c
          ? tr(`${nm()} ซุกเข้าหานิ้ว หลับตาพริ้ม`, `${nm()} leans into your finger, eyes closed`)
          : fav
            ? tr(
                `${nm()} หลับตา ขนฟูทั้งหน้า ตรงนี้แหละจุดโปรด`,
                `${nm()} closes both eyes, whole face fluffed. This is the spot`,
              )
            : rnd([
                tr(`${nm()} เอียงหัวให้เกา`, `${nm()} tilts its head for a scratch`),
                tr('ขนพองขึ้น ตาปรือ แปลว่าสบาย', 'Fluffed up, eyes half closed. That means relaxed'),
                tr(
                  `เกา${L.SPOTS[r]} ก็ดี ลองหาจุดที่ชอบที่สุดดู`,
                  `A scratch here is nice: ${L.SPOTS[r]}. Look for the favourite spot`,
                ),
              ]),
        6,
      );
    }
    if (
      !c &&
      (sc.t > (5 + S.trust * 0.17 + S.bar.mood * 0.04 + (fav ? 4 : 0)) * (1 - 0.5 * Mind.cross()) || sc.sp > 1900)
    ) {
      sc.warn = 1;
      sc.wt = 2.8;
      const first = note('flare');
      if (first || S.demo)
        say(
          tr(
            `${nm()} กางหาง ม่านตาหดขยายถี่ๆ ตัวเกร็ง = พอก่อนนะ ยกนิ้วขึ้น`,
            `${nm()} spreads its tail, pupils pulsing, body stiff. That means stop. Lift your finger`,
          ),
          7,
          true,
        );
      else if (sc.sp > 1900) say(tr('เร็วไป ตกใจแล้ว', 'Too fast. You scared it'), 4);
      buzz(15);
    } // explain the meaning once, then let the player read the bird
  }
  // moulting: scratching opens the pin feathers
  function itch(dt, h) {
    const o = S.moult,
      k = Bird.palette(S.skin);
    o.pins = Math.max(0, o.pins - dt * 2.6);
    L.add(S, { mood: dt * 1.2 });
    sc.shed -= dt;
    B.U.uMoult.value = o.pins / 100;
    if (sc.shed < 0) {
      sc.shed = 1.1;
      W.shed(h.world, rnd([k.cheek, k.backT, k.breast, k.crown]));
      if (!sc.itch && sc.t > 1.5) {
        sc.itch = true;
        say(tr('ปลอกขนแตกออก ขนใหม่คลี่บาน มันชอบมาก', 'The pin feathers open into new ones. It loves that'), 5);
      }
    }
    if (!o.pins) {
      o.n++;
      note('moult');
      say(tr(`${nm()} ผลัดขนเสร็จแล้ว ขนชุดใหม่เงาสวย!`, `${nm()} finished moulting. The new feathers shine!`), 8);
      W.spark(B.headWorld(), 16);
      save();
    }
  }
  function nip() {
    sc.on = false;
    B.play('nip', 0.8);
    B.mode.warn = 1;
    if (!S.demo) {
      L.bond(S, 'scratch', -1.4);
      L.add(S, { mood: -4 });
      L.nudge(S, 'bold', -2);
    }
    say(tr('โดนงับเบาๆ ครั้งหน้าลองดูตากับขนของมันก่อน', 'A gentle nip. Next time, watch its eyes and feathers first'), 6);
    buzz([30, 30, 40]);
    document.body.classList.add('shake');
    setTimeout(() => document.body.classList.remove('shake'), 350);
    save();
  }
  function letGo() {
    sc.on = false;
    if (sc.body || sc.shy > 0) return;
    if (sc.beak && performance.now() - sc.beak < 380 && S.trust >= 16 && B.mode.sleep < 0.4) {
      B.play('nibble', 1.7);
      L.add(S, { mood: 2, fun: 1.5 });
      L.bond(S, 'hand', 0.08);
      return say(
        rnd([
          tr(`${nm()} เอาปากแตะนิ้ว ชิมเบาๆ ไม่เจ็บ`, `${nm()} tastes your finger softly. It does not hurt`),
          tr('ใช้ปากสำรวจนิ้วเรา เหมือนเด็กหยิบของ', 'It explores your finger with its beak, like a child picking things up'),
        ]),
        5,
      );
    } // a short touch on the beak is a gentle nibble, holding on is a scratch
    if (sc.warn) {
      L.nudge(S, 'bold', 2);
      L.bond(S, 'listen', 0.9);
      L.add(S, { mood: 3 });
      note('listen');
      say(
        tr(
          `หยุดทันที ${nm()} กลับมาฟู มันจำได้ว่าเราฟัง`,
          `You stopped at once and ${nm()} relaxed. It remembers that you listen`,
        ),
        6,
        true,
      );
      B.play('shake', 1.1);
    } else if (sc.t > 1.2) {
      note(chick() ? 'stroke' : 'scratch');
      gift(L.care(S, 'love'));
      if (sc.t > 4 && !chick()) B.play(S.trust > 40 ? 'grind' : 'shake', S.trust > 40 ? 2.6 : 1.1);
    }
    save();
    hud();
  }

  // ---------- On the hand ----------
  const OFF = V(2.8, -1.9, 1.5),
    NEAR = { finger: V(0.05, 0, 0.62), palm: V(0, 0.46, 0.95) },
    HOLD = { finger: V(0, 0.08, 1.05), palm: V(0, 0.8, 0.95) };
  function offer() {
    if (seq || held || Trick.busy()) return;
    if (!hand.on && Mind.on()) return Mind.recall();
    if (hand.on) {
      if (hand.st === 'hold') {
        doze = false;
        Object.assign(hand, { st: 'back', t: 0, drag: null });
        hand.to.copy(NEAR[hand.k]).setX(NEAR[hand.k].x + homeX());
        dock();
      }
      return;
    }
    if (B.mode.sleep > 0.5) return say(tr(`${nm()} หลับอยู่ ให้มันนอนก่อน`, `${nm()} is asleep. Let it rest`));
    const c = chick();
    const came = !c && Mind.M.job === 'come';
    sulk = 0;
    Mind.clear(came);
    W.rest();
    if (came) {
      L.bond(S, 'listen', 0.5);
      L.add(S, { mood: 3 });
    } // it came by itself, and the player offered a hand
    Object.assign(hand, {
      on: true,
      st: 'in',
      k: c ? 'palm' : 'finger',
      t: 0,
      h: 0,
      nz: 4,
      peck: came,
      still: 0,
      loved: false,
      came,
    });
    hand.p.copy(OFF);
    hand.to.copy(NEAR[hand.k]).setX(NEAR[hand.k].x + homeX());
    W.hand.visible = true;
    W.finger.visible = !c;
    W.palm.visible = c;
    if (!came)
      say(
        c
          ? tr('ค่อยๆ สอดมือไปใต้ตัว', 'Slowly slide your hand underneath')
          : S.trust > 60
            ? tr(`${nm()} เห็นมือแล้วเดินมาหาเลย`, `${nm()} sees your hand and comes right over`)
            : tr('ยื่นนิ้วค้างไว้นิ่งๆ ให้มันตัดสินใจเอง', 'Hold your finger still and let it decide'),
      );
    dock();
  }
  function handStep(dt) {
    if (!hand.on) return;
    hand.t += dt;
    const q = hand.p.clone(),
      c = hand.k === 'palm',
      R = B.root,
      st = hand.st;
    hand.p.lerp(hand.to, 1 - Math.exp(-dt * (st === 'hold' ? 6 : 4)));
    hand.v.lerp(hand.p.clone().sub(q).divideScalar(Math.max(dt, 0.002)), 0.25);
    W.hand.position.copy(hand.p);
    const top = hand.p.clone().add(V(0, c ? -0.02 : 0, 0)),
      next = (s, f) => {
        hand.st = s;
        hand.t = 0;
        if (f) f();
      };
    if (st === 'in' && hand.t > 1)
      next('ask', () => {
        hand.ask = c || hand.came ? 0.3 : (S.trust > 60 ? 0.3 : S.trust > 30 ? 1.8 : 3.4) * (1 - 0.4 * self.bold);
      });
    else if (st === 'ask') {
      B.gaze = hand.p.clone().add(V(-0.35, 0.15, 0.1));
      if (!c && S.trust <= 45 && hand.t > 0.7 && !hand.peck) {
        hand.peck = true;
        B.play('nibble', 1.3);
        say(tr('เอาปากแตะนิ้วก่อน กำลังดูว่าไว้ใจได้ไหม', 'It touches your finger with its beak, checking if you are safe'));
      }
      if (hand.t > hand.ask)
        next('hop', () => {
          hand.from.copy(B.root.position);
          buzz(12);
        });
    } else if (st === 'hop' || st === 'home') {
      const p = clamp(hand.t / 0.55),
        a = st === 'hop' ? hand.from : hand.from,
        b = st === 'hop' ? top : home();
      R.position.lerpVectors(a, b, smooth(0, 1, p));
      R.position.y += Math.sin(PI * p) * 0.2;
      R.rotation.y = lerp(R.rotation.y, st === 'hop' ? (c ? 0.3 : -0.22) : yaw0(), 0.12);
      const w = c ? 0 : Math.sin(PI * p) * 0.6;
      B.ext = { wingL: w, wingR: w, flap: 0.2 * w };
      if (p >= 1) {
        B.ext = {};
        if (st === 'hop')
          next('hold', () => {
            hand.to.copy(HOLD[hand.k]);
            W.view(c ? 'cup' : 'hand');
            const first = note(c ? 'palm' : 'step');
            if (!c) {
              S.tricks.step = Math.min(100, S.tricks.step + 8);
              L.nudge(S, 'bold', 1);
            }
            if (first || !hand.came)
              say(
                first
                  ? c
                    ? tr(
                        `${nm()} นอนในอุ้งมือเราครั้งแรก ตัวอุ่นมาก`,
                        `${nm()} is sleeping in your palm for the first time. So warm`,
                      )
                    : tr(`${nm()} ก้าวขึ้นนิ้วเราแล้ว!`, `${nm()} stepped onto your finger!`)
                  : c
                    ? tr('ตัวอุ่นๆ อยู่ในอุ้งมือ', 'Warm in the palm of your hand')
                    : tr(
                        'ลากมือพาไปรอบๆ ได้ หรือเกาหัวเบาๆ',
                        'Drag your hand to carry it around, or scratch its head gently',
                      ),
                6,
              );
            dock();
          });
        else
          next('out', () => {
            hand.to.copy(OFF);
            Mind.M.x = Mind.M.face = 0;
            W.view(vw());
            dock();
          });
      }
    } else if (st === 'hold') {
      R.position.copy(top);
      const v = hand.v,
        sp = v.length();
      hand.still += dt;
      if (sp > 0.5) hand.still = 0;
      if (doze && sp > 1.4) {
        doze = false;
        say(tr('ตื่นแล้ว มือขยับแรงไปหน่อย', 'It woke up. Your hand moved a little too much'));
      }
      B.ext = c
        ? { roll: clamp(-v.x * 0.1, -0.3, 0.3) }
        : {
            tilt: clamp(v.x * 0.14, -0.32, 0.32),
            lean: clamp(v.y * 0.12, -0.2, 0.25),
            wingL: sp > 2.4 ? 0.7 : 0,
            wingR: sp > 2.4 ? 0.7 : 0,
            fan: sp > 1 ? 0.6 : 0,
          };
      hand.h += dt;
      if (B.held && hand.t > 0.9 && !(B.act && B.act.n === 'give')) {
        hand.nz = 6;
        Object.assign(B.play('give', 2.2), {
          drop: () => {
            X.letgo();
            if (note('present')) {
              say(tr(`${nm()} คาบของมาวางให้เรา`, `${nm()} puts something down for you`), 6, true);
              save();
            }
          },
        });
      }
      if (hand.h > 1) {
        hand.h = 0;
        L.nudge(S, 'cling', 1);
        L.bond(S, 'hand', 0.07);
        L.add(S, { mood: 0.6 });
        if (!hand.loved && hand.t > 4) {
          hand.loved = true;
          gift(L.care(S, 'love'));
          save();
        }
        hud();
      }
      if (B.act && B.act.n === 'regurge') {
        B.gaze = W.cam.position.clone();
        B.oneEye = 0;
        hand.still = 0;
      }
      hand.nz -= dt;
      if (
        hand.nz < 0 &&
        !B.act &&
        !sc.on &&
        !doze &&
        !c &&
        !B.held &&
        L.courts(S, now()) &&
        (Mind.M.feed || Math.random() < 0.35)
      )
        return regurge();
      if (hand.nz < 0 && !B.act && !sc.on && !doze) {
        hand.nz = 5 + Math.random() * 5;
        const a = c ? 'yawn' : S.trust > 45 ? 'nuzzle' : S.trust > 20 ? 'bob' : 'tilt';
        B.play(a, 2.4);
        if (a === 'nuzzle') {
          say(tr(`${nm()} ซุกหัวเข้ามาหา`, `${nm()} snuggles its head against you`), 4);
          W.spark(B.headWorld(), 3);
        }
      }
      if (!doze && hand.still > 14 && !sc.on && (c || (S.trust > 50 && (S.bar.energy < 45 || L.hourOf(now()) > 19)))) {
        doze = true;
        note('nap');
        say(tr(`${nm()} หลับบนมือเรา ไว้ใจมากเลย`, `${nm()} fell asleep on your hand. That is real trust`), 7);
      }
    } else if (st === 'back') {
      R.position.copy(top);
      if (hand.t > 0.6) next('home', () => hand.from.copy(top));
    } else if (st === 'out' && hand.t > 1) {
      hand.on = false;
      hand.st = 'off';
      W.hand.visible = false;
      B.ext = {};
      dock();
      save();
    }
  }

  // A very close adult sometimes brings up food for the player. It is affection, not illness. Missing it costs nothing
  function regurge() {
    hand.nz = 14;
    S.crop = now();
    Mind.M.feed = 0;
    Object.assign(B.play('regurge', 7.2), {
      on: (k, p) => {
        if (k === 'up') return voice('soft');
        W.bits(p, ['#d8b064', '#c99a4e', '#e6c888'], 5, 0.017);
        W.spark(B.headWorld(), 3);
        L.add(S, { mood: 6 });
      },
    });
    if (note('regurge'))
      say(
        tr(
          `${nm()} โยกหัวขย้อนอาหารมาป้อนเรา แบบที่นกป้อนคู่ของมัน แปลว่ารักมาก ไม่ได้ป่วย`,
          `${nm()} bobs its head and brings up food for you, as birds do for a partner. It means love, not illness`,
        ),
        10,
        true,
      );
    save();
  }

  // the hand waiting for the bird to fly back
  const holdOut = () => {
    Object.assign(hand, {
      on: true,
      st: 'wait',
      k: 'finger',
      t: 0,
      h: 0,
      nz: 5,
      peck: true,
      drag: null,
      still: 0,
      loved: true,
      came: false,
    });
    hand.p.copy(OFF);
    hand.to.set(0, 0.1, 1.05);
    W.hand.visible = W.finger.visible = true;
    W.palm.visible = false;
    return V(0, 0.1, 1.05);
  };
  const landed = () => {
    Object.assign(hand, { st: 'hold', t: 0 });
    hand.p.set(0, 0.1, 1.05);
    hand.to.copy(hand.p);
    hand.v.set(0, 0, 0);
    W.hand.position.copy(hand.p);
    W.view('hand');
    hud();
    dock();
  };

  // ---------- Food, cleaning and the vet ----------
  // fill the cup: pour the food in, and the bird walks over to eat
  const cupAt = (k, y = 0) => W.cups[k].getWorldPosition(V()).add(V(0, y, 0));
  let swap = {},
    eased = -1e9;
  const sure2 = (k) => swap.id === k && clock - swap.t < 8;
  function serve(id) {
    const c0 = F.cage.food;
    if (!S.demo && c0.id && c0.id !== id && c0.left > 50 && !L.stale(F.cage, now()) && !sure2(id) && free()) {
      swap = { id, t: clock };
      dock();
      return say(
        tr(
          `ในถ้วยยังเหลือ${L.MENU[c0.id].th} ${Math.round(c0.left)}% แตะอีกครั้งถ้าจะเทเปลี่ยน`,
          `The cup still has ${lc(L.MENU[c0.id].th)}, ${Math.round(c0.left)}%. Tap again to replace it`,
        ),
        7,
      );
    }
    swap = {};
    open('');
    if (!free())
      return say(
        hand.on
          ? tr('วางนกคืนก่อน แล้วค่อยเติมอาหาร', 'Put the bird back before filling the cup')
          : tr('ทำทีละอย่างก่อนนะ', 'One thing at a time'),
      );
    if (Mind.air()) return say(tr('รอมันเกาะก่อน', 'Wait until it lands'));
    const c = F.cage,
      m = L.MENU[id];
    if (c.food.id === id && c.food.left > 90 && !L.stale(c, now()))
      return say(tr('ถ้วยยังเต็มอยู่เลย', 'The cup is still full'));
    if (!Desk.has(id)) return Desk.out(id);
    if (!S.demo && c.food.id === id && c.food.left > 50 && !L.stale(c, now()))
      return say(
        tr(
          `ในถ้วยยังเหลือ ${Math.round(c.food.left)}% รอให้พร่องกว่านี้ก่อน จะได้ไม่เสียของ`,
          `The cup is still ${Math.round(c.food.left)}% full. Wait until it is lower so nothing is wasted`,
        ),
      );
    if (Mind.M.job === 'guard' && B.mode.warn > 0.3) {
      nip();
      eased = clock;
    } // warned, and still reached into the cup
    else if (
      Mind.cross() > 0.3 &&
      clock - eased > 600 &&
      !Mind.on() &&
      at === 'perch' &&
      B.mode.sleep < 0.4 &&
      !S.sick
    ) {
      eased = clock;
      Mind.clear();
      W.rest();
      if (S.log.some((l) => l[1] === 'guard'))
        say(tr(`${nm()} หวงถ้วยอยู่ รอมันคลายก่อน`, `${nm()} is guarding the cup. Wait for it to relax`), 5);
      return Mind.G.guard(() => {
        L.bond(S, 'listen', 0.5);
        serve(id);
      });
    }
    if (Mind.on()) {
      zoom(false);
      W.view('perch');
    } else {
      Mind.clear();
      W.rest();
    }
    const top = cupAt('food', 0.62).add(V(0.12, 0, 0.3)),
      off = V(-2.7, -1.2, 1.9),
      put = (v) => {
        W.hand.position.copy(v);
        W.dish.position.copy(v).y += 0.03;
      },
      old = c.food.id === id ? c.food.left / 100 : 0;
    W.lookX = -0.7;
    W.serve(m.cols);
    W.dish.scale.setScalar(0.95);
    run(
      [
        [
          0.75,
          (p) => {
            put(V().lerpVectors(off, top, smooth(0, 1, p)));
            B.gaze = W.dish.position.clone();
          },
          () => {
            W.hand.visible = true;
            W.finger.visible = false;
            W.palm.visible = true;
          },
        ],
        [
          1.25,
          (p) => {
            const q = smooth(0, 0.35, p) * smooth(1, 0.8, p);
            W.dish.rotation.z = q * 0.75;
            W.hand.rotation.z = q * 0.35;
            W.crumbs(1 - smooth(0.2, 0.85, p));
            W.stock(m.cols, lerp(old, 1, smooth(0.25, 0.95, p)));
            B.gaze = cupAt('food');
            if (Math.random() < 0.25) Sound.tick2();
          },
        ],
        [0.6, (p) => put(V().lerpVectors(top, off, smooth(0, 1, p)))],
      ],
      () => {
        W.dish.visible = W.hand.visible = false;
        W.dish.rotation.z = W.hand.rotation.z = 0;
        W.lookX = 0;
        if (!Desk.use(id)) {
          stock();
          return Desk.out(id);
        }
        const r = L.fillFood(S, c, id, now());
        stock();
        say(
          r.fav
            ? tr(
                `${m.th}เต็มถ้วยแล้ว ${nm()} จ้องตาไม่กะพริบ`,
                `The cup is full: ${lc(m.th)}. ${nm()} stares without blinking`,
              )
            : tr(`เติม${m.th}เต็มถ้วยแล้ว`, `The cup is full: ${lc(m.th)}`),
          5,
        );
        gift(r.gift);
        save();
        if (Mind.on()) {
          if (S.bar.food < 80 || r.fav) Mind.home();
          else W.view(Mind.where());
        }
        Mind.filled('food');
      },
    );
  }
  function refill() {
    open('');
    if (!free())
      return say(
        hand.on
          ? tr('วางนกคืนก่อน แล้วค่อยเติมน้ำ', 'Put the bird back before filling the water')
          : tr('ทำทีละอย่างก่อนนะ', 'One thing at a time'),
      );
    if (Mind.air()) return say(tr('รอมันเกาะก่อน', 'Wait until it lands'));
    const c = F.cage,
      was = c.water.left / 100,
      mud = L.murky(c, now());
    if (was > 0.92 && mud < 0.1) return say(tr('น้ำยังเต็มและใสอยู่', 'The water is still full and clear'));
    if (Mind.on()) {
      zoom(false);
      W.view('perch');
    } else {
      Mind.clear();
      W.rest();
    }
    const J = W.jug,
      top = cupAt('water', 0.7).add(V(0.03, 0, 0.02)),
      off = V(3.4, 1.7, 1.8);
    W.lookX = 1.05;
    run(
      [
        [
          0.7,
          (p) => {
            J.position.lerpVectors(off, top, smooth(0, 1, p));
            B.gaze = J.position.clone();
            if (mud > 0.2) W.level(was * (1 - p), mud);
          },
          () => {
            J.visible = true;
            J.rotation.z = 0;
          },
        ],
        [
          1.5,
          (p) => {
            J.rotation.z = smooth(0, 0.25, p) * smooth(1, 0.85, p) * 0.95;
            const on = p > 0.2 && p < 0.86;
            W.trickle(on ? cupAt('water', 0.6) : null, 0.5);
            if (on && Math.random() < 0.5) Sound.drip();
            W.level(lerp(mud > 0.2 ? 0 : was, 1, smooth(0.2, 0.9, p)), 0);
            B.gaze = cupAt('water');
          },
        ],
        [0.55, (p) => J.position.lerpVectors(top, off, smooth(0, 1, p))],
      ],
      () => {
        J.visible = false;
        W.trickle(null);
        W.lookX = 0;
        const r = L.fillWater(S, c, now());
        stock();
        say(mud > 0.2 ? tr('เปลี่ยนน้ำใหม่ใสแจ๋ว', 'Fresh, clear water') : tr('เติมน้ำเต็มถ้วยแล้ว', 'The water cup is full'), 4);
        gift(r.gift);
        save();
        if (Mind.on()) W.view(Mind.where());
        Mind.filled('water');
      },
    );
  }
  // change the paper: the old sheet slides out and the new one in
  function paper() {
    open('');
    if (!free()) return say(tr('ทำทีละอย่างก่อนนะ', 'One thing at a time'));
    if (Mind.air()) return say(tr('รอมันเกาะก่อน', 'Wait until it lands'));
    if (chick()) return wash();
    const c = F.cage;
    if (c.poop < 1 && c.crumb < 5) return say(tr('กระดาษยังสะอาดอยู่', 'The paper is still clean'));
    if (Mind.on()) {
      zoom(false);
    }
    W.view('tray');
    run(
      [
        [0.5, null],
        [0.8, (p) => W.sheet(smooth(0, 1, p) * 5.2)],
        [
          0.8,
          (p) => W.sheet(-5.2 * (1 - smooth(0, 1, p))),
          () => {
            const r = L.wipe(S, c);
            stock();
            setTimeout(() => gift(r.gift), 900);
          },
        ],
        [0.35, null],
      ],
      () => {
        W.sheet(0);
        W.view(Mind.on() ? Mind.where() : (shot = vw()));
        say(tr('เปลี่ยนกระดาษรองแผ่นใหม่แล้ว สะอาดน่าอยู่', 'Fresh paper on the floor. Nice and clean'), 5);
        L.add(S, { mood: 2 });
        save();
        hud();
      },
    );
  }
  // mist the leaves on the big branch. Free. They stay wet for about ten minutes
  let misty = 0;
  function spray() {
    if (Mind.air()) return say(tr('รอมันเกาะก่อน', 'Wait until it lands'));
    if (seq || held) return;
    misty = Math.max(misty, 0.9);
    W.dew = Math.min(1, W.dew + 0.85);
    Sound.splash(0.22);
    Mind.sprayed();
  }
  function drizzle(dt) {
    W.nudge(Mind.M.job === 'leaves' ? B.headWorld() : null); // leaves part around the head and do not go through the face
    if (misty > 0) {
      misty -= dt;
      const q = W.leafy();
      W.rustle(dt * 2.4);
      for (let i = 0; i < 3; i++)
        if (Math.random() < dt * 60)
          W.drops(
            V(q.x + (Math.random() - 0.5) * 1.5, q.y + 1.5, q.z + 0.8),
            V(0, -0.7, -0.9),
            2,
            0.8,
            0.085,
            q.y - 2.6,
          );
    }
    if (W.dew > 0) {
      W.dew = Math.max(0, W.dew - dt / 600);
      if (Math.random() < dt * 1.6 * W.dew) {
        const q = W.leafy();
        W.drops(
          V(q.x + (Math.random() - 0.5) * 0.9, q.y - 0.15, q.z + (Math.random() - 0.5) * 0.4),
          V(0, -0.2, 0),
          1,
          0.1,
          0.09,
          q.y - 4,
        );
      }
    }
  }
  let flow = 0;
  function faucet() {
    flow = flow > 0 ? 0 : 6;
    W.pour(flow > 0);
    if (flow > 0) {
      W.fill(1);
      if (now() - F.cage.bath > 3 * H) {
        F.cage.bath = now();
        F.cage.bathed = 0;
        W.mud(0);
      }
    }
  }
  const rattle = () => Sound.rattle(S.decor.toy);
  // see the whole aviary, or move close to the bird
  function zoom(v) {
    wide = v;
    if (Mind.on() && !Mind.air()) {
      W.fly = v;
      W.marks(v ? Mind.where() : null);
      if (!v) {
        W.focus = null;
        W.view(Mind.where());
      }
    }
    dock();
  }
  function feed(id) {
    if (!Desk.has(id)) return Desk.out(id);
    if (!L.MENU[id].chick && !L.MENU[id].treat) return serve(id);
    if (Mind.on()) {
      close();
      return Mind.recall();
    }
    Mind.clear();
    W.rest();
    close();
    if (!free())
      return say(
        hand.on
          ? tr('วางนกคืนก่อน แล้วค่อยให้อาหาร', 'Put the bird back before feeding')
          : tr('ทำทีละอย่างก่อนนะ', 'One thing at a time'),
      );
    if (B.mode.sleep > 0.5) return say(tr(`${nm()} หลับอยู่ รอมันตื่นก่อน`, `${nm()} is asleep. Wait until it wakes up`));
    if (!Desk.has(id)) return Desk.out(id);
    if (L.MENU[id].treat && !S.demo && L.treats(S, now()) >= L.SWEET && !sure2(id)) {
      swap = { id, t: clock };
      dock();
      return say(
        tr(
          `ช่วงนี้ ${nm()} กินขนมบ่อยแล้ว ให้อีกจะเริ่มป่วย พักสัก 2 วันก่อน แตะอีกครั้งถ้ายังจะให้`,
          `${nm()} has had many treats lately. More will make it ill, so pause for 2 days. Tap again to give one anyway`,
        ),
        9,
      );
    }
    swap = {};
    const was = S.bar.food,
      r = L.feed(S, id, now());
    if (r.full) return say(tr(`${nm()} อิ่มแล้ว หันหน้าหนี`, `${nm()} is full and looks away`));
    if (r.stop) return say(tr('วันนี้ให้ขนมครบ 3 ครั้งแล้ว พรุ่งนี้ค่อยให้ใหม่', 'That was treat number 3 today. More tomorrow'));
    Desk.use(id);
    const end = S.bar.food,
      m = L.MENU[id];
    let sip = -1;
    const show = (p) => {
      S.bar.food = lerp(was, end, p);
      if (((p * 12) | 0) !== sip) {
        sip = (p * 12) | 0;
        hud();
      }
    };
    sulk = 0;
    S.bar.food = was;
    const done = () => {
      S.bar.food = end;
      look();
      if (r.fav) W.spark(B.headWorld(), 8);
      say(
        r.fav
          ? tr(`${nm()} กินรวดเดียวหมด นี่เมนูโปรดเลย!`, `${nm()} ate it all in one go. This is the favourite!`)
          : rnd([
              tr(`${nm()} เช็ดปากกับคอน อิ่มสบาย`, `${nm()} wipes its beak on the perch, full and happy`),
              tr('อิ่มแล้ว ขนพองนิดๆ', 'Full, and slightly fluffed'),
              tr(`${nm()} กินหมดเลย`, `${nm()} ate everything`),
            ]),
        6,
      );
      if (!chick()) B.play(r.fav ? 'bob' : 'wag', 1.4);
      if (id !== 'formula') others().forEach((b) => L.add(b, { food: m.food, mood: m.mood, health: m.health * 0.5 }));
      gift(r.gift);
      save();
    };
    if (id === 'formula') {
      // Turn to the syringe, grab the tip, pump until it is empty, then lick the beak. tail keeps the tip at the beak in every frame, wherever the head moves
      const y = W.syringe,
        from = B.root.rotation.y,
        to = 1.4,
        ax = V(),
        mo = V(),
        X1 = V(),
        Z1 = V(),
        mat = new T.Matrix4(),
        tilt = new T.Euler(0, 0, 0, 'YXZ');
      let near = 0,
        act = null;
      const turn = (p) => {
        B.root.rotation.y = lerp(from, to, p);
      };
      tail = () => {
        const out = 1 - near;
        ax.set(-0.36, 0.02, 0.93)
          .applyEuler(tilt.set(-0.36, B.root.rotation.y, 0))
          .normalize(); // goes in at the corner of the beak facing the player
        Z1.set(0, 0, 1).addScaledVector(ax, -ax.z).normalize();
        X1.crossVectors(ax, Z1);
        y.quaternion.setFromRotationMatrix(mat.makeBasis(X1, ax, Z1));
        y.position
          .copy(B.gape(mo))
          .addScaledVector(ax, out * 2.4)
          .add(V(0, out * 0.3, 0));
        W.feeder(act ? act.flow : 0);
      };
      W.lookX = 0.3;
      run(
        [
          [
            1.25,
            (p) => {
              near = smooth(0.05, 1, p);
              turn(smooth(0, 0.6, p));
            },
            () => {
              y.visible = true;
              y.scale.setScalar(0.36 + 0.3 * B.size);
              B.gaze = null;
              B.play('beg', 1.5);
            },
          ],
          [
            30,
            (p, dt) => {
              if (!act) return;
              const q = Math.min(1, act.flow || 0);
              show(q);
              B.swell(S.bar.food / 100);
              if (Math.random() < dt * 0.8 * (act.go || 0)) W.bits(B.mouth(mo), ['#f8cf8e'], 1, 0.012);
              if (q >= 1) seq.t = seq.d;
            },
            () => {
              act = B.play('gulp', 40);
              say(
                tr(
                  'โยกหัวกินไม่หยุด กระเพาะพักที่คอค่อยๆ ป่อง',
                  'Bobbing and swallowing without a pause. The crop in its neck slowly fills',
                ),
                6,
              );
            },
          ],
          [
            1.35,
            (p) => {
              near = 1 - smooth(0, 0.75, p);
              turn(1 - smooth(0.35, 1, p));
            },
            () => {
              B.play('smack', 2.4);
              W.bits(B.mouth(mo), ['#f8cf8e'], 2, 0.013);
              W.lookX = 0;
            },
          ],
        ],
        () => {
          y.visible = false;
          tail = null;
          done();
        },
        'food',
      );
      return;
    }
    let bites = 0;
    const a = V(2.6, -1.3, 1.7),
      b = V(-0.22 + homeX(), 0.7, 1.04),
      at2 = (v) => {
        W.hand.position.copy(v);
        W.dish.position.copy(v).y += 0.03;
      };
    run(
      [
        [
          0.85,
          (p) => {
            at2(V().lerpVectors(a, b, smooth(0, 1, p)));
            B.root.rotation.y = lerp(yaw0(), -0.22, p);
            B.gaze = W.dish.position.clone();
          },
          () => {
            W.serve(m.cols);
            W.dish.scale.setScalar(0.95);
            W.hand.visible = true;
            W.finger.visible = false;
            W.palm.visible = true;
          },
        ],
        [
          40,
          (p) => {
            if (!B.act || B.act.n !== 'dine') seq.t = seq.d;
            else if (bites >= 2) B.act.over = true;
          },
          () => {
            Object.assign(B.play('dine', 99), {
              at: W.dishAt,
              nofoot: true,
              col: () => rnd(m.cols),
              on: (k, p) => {
                if (k === 'grab') {
                  bites++;
                  W.crumbs(1 - bites / 3);
                  show(Math.min(1, bites / 2));
                } else if (k === 'chew') Sound.crunch();
                else W.bits(p, m.cols, 1);
              },
            });
            say(tr(`${nm()} ก้มกิน${m.th}จากมือเรา`, `${nm()} eats from your hand: ${lc(m.th)}`), 6);
          },
        ],
        [
          0.75,
          (p) => {
            at2(V().lerpVectors(b, a, smooth(0, 1, p)));
            B.root.rotation.y = lerp(-0.22, yaw0(), p);
          },
        ],
      ],
      () => {
        W.dish.visible = W.hand.visible = false;
        done();
      },
      'food',
    );
  }
  // tap Food: a chick is fed at once, a grown bird opens the food tray with the bird still fully visible
  const menu = () => (!chick() ? open('food') : B.mode.sleep > 0.5 && peckish() ? stir() : feed('formula')); // still in the nest, cannot eat from the cup
  // A hungry chick at night can always be woken and fed without losing trust, and falls asleep again. Otherwise somebody who comes home late could not feed it in time and it would fall ill
  const peckish = () => S.hatched && chick() && S.bar.food < 60;
  function stir() {
    if (!free()) return say(tr('ทำทีละอย่างก่อนนะ', 'One thing at a time'));
    if (!Desk.has('formula')) return Desk.out('formula');
    S.up = now() + 12 * 6e4;
    save();
    run(
      [
        [
          1.4,
          null,
          () => say(tr(`${nm()} ได้กลิ่นอาหาร ค่อยๆ ลืมตาขึ้นมา`, `${nm()} smells food and slowly opens its eyes`), 5),
        ],
      ],
      () => feed('formula'),
    );
  }
  function wash() {
    if (!chick()) {
      open('');
      if (!free())
        return say(
          hand.on ? tr('วางนกคืนก่อนนะ', 'Put the bird back first') : tr('ทำทีละอย่างก่อนนะ', 'One thing at a time'),
        );
      if (B.mode.sleep > 0.5)
        return say(
          tr(
            `${nm()} หลับอยู่ ถ้าจะอาบตอนนี้ กดค้างที่ตัวเพื่อปลุกก่อน`,
            `${nm()} is asleep. To give a bath now, press and hold the bird to wake it`,
          ),
          7,
        );
      if (Mind.air()) return say(tr('รอมันเกาะก่อน', 'Wait until it lands'));
      if (G() < 1) return mist();
      if (S.sick) return say(tr(`${nm()} ไม่สบาย ยังไม่ควรอาบน้ำ`, `${nm()} is ill and should not bathe yet`));
      if (Mind.M.inPool) return say(tr('มันกำลังอาบอยู่เลย', 'It is already having a bath'));
      sulk = 0;
      wide = false;
      W.rest();
      return Mind.bathe(true);
    }
    if (!free())
      return say(hand.on ? tr('วางนกคืนก่อนนะ', 'Put the bird back first') : tr('ทำทีละอย่างก่อนนะ', 'One thing at a time'));
    if (B.mode.sleep > 0.5)
      return say(
        tr(
          `${nm()} หลับอยู่ ถ้าจะเปลี่ยนตอนนี้ กดค้างที่ตัวเพื่อปลุกก่อน`,
          `${nm()} is asleep. To change it now, press and hold the bird to wake it`,
        ),
        7,
      );
    const was = S.bar.clean,
      r = L.clean(S, now()),
      to = S.bar.clean,
      rise = (p) => {
        S.bar.clean = lerp(was, to, Math.min(1, p * 1.25));
        if (((p * 20) | 0) % 2) hud();
      };
    sulk = 0;
    run(
      [
        [
          1.6,
          rise,
          () => {
            W.spark(V(0, 0.5, 0.5), 10);
            say(tr('เปลี่ยนวัสดุรองรังใหม่', 'Changing the nest bedding'));
            B.play('flutter', 1.4);
          },
        ],
      ],
      () => {
        gift(r.gift);
        say(tr('รังใหม่แห้งสบาย', 'The new nest is dry and cosy'));
        save();
      },
      'clean',
    );
  }
  // Wings too weak to reach the bath: a warm mist on the perch, and it shakes itself. Also possible when ill
  function mist() {
    Mind.clear();
    sulk = 0;
    const was = S.bar.clean,
      r = L.clean(S, now()),
      to = S.bar.clean;
    S.bar.clean = was;
    run(
      [
        [
          2,
          (p, dt) => {
            S.bar.clean = lerp(was, to, p);
            B.wet = 0.4 * p;
            {
              const q = B.root.position;
              W.drops(
                V(q.x + (Math.random() - 0.5) * 1.6, q.y + 2.3, q.z + 0.9),
                V(0, -0.6, -0.9),
                Math.random() < dt * 40 ? 3 : 0,
                0.9,
                0.07,
                q.y - 3,
              );
            }
            if (((p * 20) | 0) % 2) hud();
          },
          () => {
            say(tr(`พ่นละอองน้ำอุ่นบางๆ ให้ ${nm()}`, `A fine warm mist for ${nm()}`));
            B.play('flutter', 1.8);
            Sound.splash(0.25);
          },
        ],
        [
          1.4,
          (p) => {
            B.wet = 0.4 * (1 - p);
          },
          () => B.play('shake', 1.4),
        ],
      ],
      () => {
        S.bar.clean = to;
        B.wet = 0;
        gift(r.gift);
        say(tr(`${nm()} สะบัดน้ำ ขนสะอาดแล้ว`, `${nm()} shakes off the water, clean again`));
        save();
      },
      'clean',
    );
  }
  // health sheet: signs, cause, medicine and every need
  const cell = (th, v, c) =>
    `<div><span class="orb"><span class="liq"><i style="--c:var(--${c});--v:${v / 100}"></i></span><b>${Math.round(v)}</b></span>${th}</div>`;
  const gauges = (g) => {
    const b = S.bar;
    return `<div class="now">${cell(tr('อิ่ม', 'Food'), b.food, 'grain') + (g >= 0.55 ? cell(tr('ดื่มน้ำ', 'Water'), b.water, 'water') : '') + cell(tr('แรง', 'Energy'), b.energy, 'warm') + cell(tr('อุ่นใจ', 'Comfort'), b.mood, 'heart') + (g >= 0.55 ? cell(tr('สนุก', 'Fun'), b.fun, 'moss') : '') + cell(tr('ตัวสะอาด', 'Clean'), b.clean, 'shell') + cell(tr('สุขภาพ', 'Health'), b.health, 'mint')}</div>`;
  };
  function vet() {
    if (!S.hatched) return;
    const k = S.sick,
      t = now(),
      g = Math.round(S.bar.health),
      left = L.fading(S, t),
      n = esc(nm()),
      pills = S.demo ? 9 : Work.count(F.work, 'med', t),
      price = Work.SHOP.med.price,
      soon = k && t < k.next,
      poor = k && !pills && !Desk.rich(price),
      diet = L.diet(S, t);
    sheet(
      tr('สุขภาพ', 'Health'),
      (left
        ? `<p class="why"><b>${tr(`หมอเตือน: เหลือเวลาอีก ${dur(left)}`, `The vet warns: ${dur(left)} left.`)}</b> ${tr(`ถ้าไม่ได้ทั้งยาและอาหาร ${n} จะไม่รอด`, `${n} needs both medicine and food to survive`)}</p>`
        : '') +
        (k
          ? `<p><b>${tr(`${n} ป่วย`, `${n} is ill.`)}</b> ${tr(`เพราะ${Desk.why(k.by)[0]} ${Desk.why(k.by)[1]}`, `Cause: ${Desk.why(k.by)[0]}. ${Desk.why(k.by)[1]}`)}</p><ul class="todo">${[0, 1, 2].map((i) => `<li class="${i < k.dose ? 'ok' : ''}"><span>${tr(`ยาครั้งที่ ${i + 1}`, `Dose ${i + 1}`)}</span><span>${i < k.dose ? tr('กินแล้ว', 'Taken') : i === k.dose ? (soon ? tr('อีก ', 'In ') + dur(k.next - t) : tr('ให้ได้เลย', 'Ready now')) : tr('ห่างกัน 4 ชม.', '4 hr apart')}</span></li>`).join('')}</ul><button class="go" id="pill"${soon || poor ? ' disabled' : ''}>${soon ? tr('ยังไม่ถึงเวลายา', 'Not time for medicine yet') : pills ? tr('ป้อนยา', 'Give medicine') : poor ? tr('ยาหมด ทำงาน 1 รอบเพื่อซื้อ', 'No medicine. Work one session to buy some') : tr(`ซื้อยา ${price} เหรียญแล้วป้อน`, `Buy medicine for ${price} coins and give it`)}</button><p class="sub" style="margin-top:10px">${tr(`${S.demo ? '' : `มียา ${pills} โดส `}ถ้าไม่ได้ยาตามเวลา อาการจะทรุดลงเรื่อยๆ`, `${S.demo ? '' : `You have ${pills} doses. `}Without medicine on time it slowly gets worse`)}</p>`
          : `<p>${g > 80 ? `<b>${tr(`${n} แข็งแรงดี`, `${n} is healthy`)}</b> ${tr(`ตาใส ขนเรียบ`, `with bright eyes and smooth feathers`)}` : g > 55 ? `<b>${tr(`${n} ยังโอเค`, `${n} is okay`)}</b> ${tr(`แต่ควรดูแลให้มากขึ้น`, `but needs better care`)}` : `<b>${tr(`${n} เริ่มอ่อนแรง`, `${n} is getting weak`)}</b> ${tr(`ถ้าต่ำกว่า 42 จะป่วย`, `and falls ill below 42`)}`}</p>${diet ? `<p class="why">${diet === 'seed' ? tr('กินเมล็ดทานตะวันบ่อยไป สุขภาพกำลังค่อยๆ ลด', 'Too many sunflower seeds. Health is slowly dropping') : tr('กินอย่างเดียวมาหลายวันแล้ว สุขภาพกำลังค่อยๆ ลด ลองผักหรือผลไม้', 'The same food for several days. Health is slowly dropping. Try greens or fruit')}</p>` : ''}`) +
        `<h3>${tr(`ตอนนี้`, `Right now`)}</h3>${gauges(G())}<h3>${tr(`ร่างกาย`, `Body`)}</h3><div class="nums"><div><b>${L.weight(S, t).toFixed(1)}</b><span>${tr(`กรัม`, `grams`)}</span></div><div><b>${dur(
          t - S.hatched,
        )
          .split(' ')
          .slice(0, 2)
          .join(
            ' ',
          )}</b><span>${tr(`อายุ`, `Age`)}</span></div><div><b>${S.sexed ? sexTh() : tr('ไม่รู้', '?')}</b><span>${tr(`เพศ`, `Sex`)}</span></div></div>${!S.sexed && L.shown(S, t) ? tr('<button class="go alt" id="dna">ตรวจ DNA หาเพศ</button>', '<button class="go alt" id="dna">DNA test for sex</button>') : ''}<p class="sub" style="margin-top:14px">${tr(`ห้ามให้กินอะโวคาโด ช็อกโกแลต กาแฟ หัวหอม และเมล็ดแอปเปิลเด็ดขาด`, `Never feed avocado, chocolate, coffee, onion or apple seeds`)}</p>`,
      (b) => {
        const d = b.querySelector('#dna');
        if (d)
          d.onclick = () => {
            S.sexed = true;
            note('dna');
            save();
            close();
            say(tr(`ผลตรวจออกแล้ว ${nm()} เป็น${sexTh()}!`, `The result is in. ${nm()} is ${lc(sexTh())}!`), 9);
            W.spark(B.headWorld(), 8);
          };
        const e = b.querySelector('#pill');
        if (e)
          e.onclick = () => {
            if (!S.sick || now() < S.sick.next) return;
            if (!Desk.has('med') && !Work.buy(F.work, 'med', now())) return;
            close();
            if (!free())
              return say(
                hand.on ? tr('วางนกคืนก่อนนะ', 'Put the bird back first') : tr('ทำทีละอย่างก่อนนะ', 'One thing at a time'),
              );
            Desk.use('med');
            const r = L.dose(S, now());
            save();
            hud();
            run(
              [
                [
                  1.6,
                  null,
                  () => {
                    B.play(chick() ? 'pump' : 'eat', 1.6);
                    say(tr('ป้อนยาทีละหยด เก่งมาก', 'Medicine, one drop at a time. Well done'));
                  },
                ],
              ],
              () => {
                say(
                  r.cured
                    ? tr(`${nm()} หายดีแล้ว!`, `${nm()} has recovered!`)
                    : tr(`ต้องให้ยาอีก ${r.left} ครั้ง ห่างกัน 4 ชม.`, `${plural(r.left, 'more dose')} needed, 4 hours apart`),
                  6,
                );
                if (r.cured) {
                  W.spark(B.headWorld(), 10);
                  B.play(chick() ? 'flutter' : 'shake', 1.3);
                  note('well');
                }
                save();
              },
            );
          };
      },
    );
  }

  // ---------- Egg ----------
  function turnEgg(byHand) {
    const r = L.turn(S, now());
    clutch((e) => {
      e.turn = S.egg.turn;
      e.turns = S.egg.turns;
    });
    if (byHand !== true) spin = PI * 0.9;
    say(
      r.soon
        ? tr('เพิ่งกลับไปเมื่อกี้ อีกสักพักค่อยกลับใหม่', 'You just turned it. Wait a while before the next turn')
        : tr('กลับไข่แล้ว ตัวอ่อนจะได้ไม่ติดเปลือก', 'Egg turned, so the embryo does not stick to the shell'),
    );
    buzz(8);
    gift(r.gift);
    save();
    hud();
    dock();
  }
  function water() {
    const h = S.egg.hum,
      low = now() - S.born > 2 * L.DAY ? 54 : 44;
    if (h > 56) {
      gift(L.care(S, 'water'));
      save();
      return say(
        h > 72
          ? tr(
              `ชื้นไปนิด รอให้แห้งเองราว ${Math.ceil((h - 72) / 1.5)} ชม. ไม่ต้องเติม`,
              `A little too humid. Let it dry for about ${Math.ceil((h - 72) / 1.5)} hr. No water needed`,
            )
          : tr(
              `ความชื้นกำลังดี อีกราว ${Math.max(1, Math.round((h - low) / 1.5))} ชม. ค่อยเติม`,
              `Humidity is just right. Add water in about ${Math.max(1, Math.round((h - low) / 1.5))} hr`,
            ),
        6,
      );
    }
    S.egg.hum = Math.min(100, S.egg.hum + 16);
    clutch((e) => {
      e.hum = S.egg.hum;
    });
    say(tr('เติมน้ำในตู้แล้ว ความชื้นค่อยๆ ขึ้น', 'Water added. The humidity slowly rises'));
    gift(L.care(S, 'water'));
    W.drops(V(0.62, 0.75, 0.4), V(0, -0.4, 0), 6, 0.25, 0.05);
    save();
    hud();
  }
  function torch() {
    candle = !candle;
    W.egg.mode(candle);
    W.egg.whole.rotation.y = 0;
    if (!candle) W.egg.paint(0);
    else {
      torchT = 0;
      const p = L.eggP(S, now());
      say(
        p < 0.3
          ? tr('เส้นเลือดแตกแขนงจากจุดเล็กๆ ตรงกลาง', 'Blood vessels branch out from a small spot in the middle')
          : p < 0.62
            ? tr('เห็นหัวใจเต้นแล้ว ตัวเริ่มขยับ', 'You can see a heartbeat. It is starting to move')
            : tr('ตัวเกือบเต็มไข่ เหลือช่องอากาศด้านเดียว', 'It almost fills the egg, with air left on one side only'),
        8,
      );
      gift(L.care(S, 'look'));
      save();
    }
    dock();
  }
  let torchT = 0;
  function heat() {
    open('heat');
    const s = $('hs');
    if (!s) return;
    const tell = () => {
      const T0 = L.temp(S, now());
      $('hv').textContent = S.egg.dial.toFixed(1) + '°';
      UI.say(
        `${tr(`ในตู้ตอนนี้ ${T0.toFixed(1)}°`, `Incubator now ${T0.toFixed(1)}°`)} ${T0 < 37.05 ? tr('ยังเย็นไป', 'too cold') : T0 > 37.98 ? tr('ร้อนไป', 'too hot') : tr('กำลังดี', 'just right')}`,
      );
      UI.hold();
    };
    s.oninput = () => {
      S.egg.dial = Math.abs(+s.value - 37.5) < 0.06 ? 37.5 : +s.value;
      clutch((e) => {
        e.dial = S.egg.dial;
      });
      tell();
    };
    tell();
  }
  const heatDone = () => {
    open('');
    gift(L.care(S, 'water'));
    say(read());
    save();
  };
  function startHatch() {
    if (seq) return;
    hatching = true;
    candle = false;
    chat = 0.6;
    const E = W.egg;
    let k = -1,
      u = 0;
    E.mode(0);
    E.whole.rotation.y = 0;
    E.g.rotation.z = 1.36;
    run(
      [
        [
          13,
          (p, dt) => {
            const c = (p * 40) | 0;
            if (c !== k) {
              k = c;
              E.paint(smooth(0, 1, p));
            }
            const j = Math.max(0, Math.sin(clock * 2.3)) ** 6;
            E.g.rotation.z = 1.36 + Math.sin(clock * 34) * 0.035 * j;
            E.g.position.x = Math.sin(clock * 27) * 0.012 * j;
            if (j > 0.9 && u !== (clock | 0)) {
              u = clock | 0;
              buzz(14);
            }
          },
          () => say(tr('ลูกนกกำลังเจาะเปลือกเอง อยู่ข้างๆ มันนะ', 'The chick is breaking the shell by itself. Stay close'), 8),
        ],
        [
          2.4,
          (p) => {
            E.top.position.set(p * 0.05, p * 0.55, p * 0.1);
            E.top.rotation.set(p * 0.5, 0, p * 0.9);
            B.root.position.set(0.05, lerp(0.12, 0.2, p), 0.05);
          },
          () => {
            L.hatch(S, now());
            look();
            E.whole.visible = false;
            E.top.visible = E.bot.visible = true;
            B.root.visible = true;
            B.root.rotation.y = 0.4;
            B.play('beg', 2.4);
            W.spark(V(0, 0.7, 0.4), 14);
            buzz([20, 40, 60]);
            say(tr('ออกมาแล้ว!', 'It is out!'), 6);
          },
        ],
        [1.4, null, () => B.play('chirp', 1.2)],
      ],
      () => {
        hatching = false;
        at = 'egg';
        save();
        born();
      },
    );
  }
  function born() {
    sheet(
      tr('ลูกนกของเรา', 'Your chick'),
      `<div class="hatch"><canvas id="bc" width="256" height="292"></canvas><div><b>${tr(`สียังเป็นความลับ`, `The colour is still a secret`)}</b><span>${tr(`ขนปีกจะขึ้นก่อนในราว 3 วัน ขนหัวขึ้นหลังสุด`, `Wing feathers come first, in about 3 days. The head comes last`)}</span></div></div><p>${tr(`แรกเกิดหนัก ${L.weight(S, now()).toFixed(0)} กรัม ตายังไม่เปิด ส่วนเพศยังไม่รู้ เพราะกรีนชีคดูจากภายนอกไม่ออก`, `It weighs ${L.weight(S, now()).toFixed(0)} grams and its eyes are still closed. Its sex is unknown, because green-cheeks all look the same from outside`)}</p><label class="sub" for="bn">${tr(`ตั้งชื่อให้มัน`, `Give it a name`)}</label><input type="text" id="bn" maxlength="14" autocomplete="off" placeholder="${tr(`ชื่อลูกนก`, `Chick's name`)}"><button class="go" id="bk">${tr(`พาเข้ารังอุ่นๆ`, `Into the warm nest`)}</button>`,
      (b) => {
        portrait(b.querySelector('#bc'), 0.03, S.skin, S.seed);
        const go = () => {
          S.name = b.querySelector('#bn').value.trim().slice(0, 14) || tr('ลูกนก', 'Chick');
          S.up = now() + L.FIRST;
          close();
          W.egg.top.visible = W.egg.bot.visible = false;
          place();
          say(
            S.kin
              ? tr(
                  `${S.name} ซุกอยู่ในรัง พ่อแม่ช่วยป้อนให้ด้วย`,
                  `${S.name} is tucked into the nest. The parents help with feeding`,
                )
              : tr(`${S.name} หิวแล้ว แตะป้อนได้เลย`, `${S.name} is hungry. Tap to feed`),
            9,
          );
          Kin.row();
          save();
          hud();
          dock();
        };
        b.querySelector('#bk').onclick = go;
        onClose = go;
      },
    );
  }

  // All feathers are in: the buttons hide, the camera moves closer, the real bird shakes and turns around once, and only then the colour name appears. If the game closes before the name, it starts again next time
  function reveal() {
    const dress = (c) => document.body.classList.add(c);
    proud = true;
    dress('coat');
    Mind.clear();
    sulk = 0;
    W.rest();
    say(tr('ขนขึ้นครบทั้งตัวแล้ว', 'All feathers are in'), 9, true);
    W.view('pride');
    fit(false);
    run(
      [
        [
          1.5,
          null,
          () => {
            W.spark(B.headWorld(), 5);
            B.play('shake', 1.3);
          },
        ],
        ...(calm ? [] : [[5, null, () => B.play('spin', 5, 1)]]),
        [0.5, null],
      ],
      () => {
        note('c5');
        const e = $('coat');
        e.innerHTML = `<p>${tr(`สีของ ${esc(nm())}`, `The colour of ${esc(nm())}`)}</p><h1>${L.SKIN[S.skin]}</h1><button class="wide" id="rk">${tr(`ไปหา ${esc(nm())}`, `Go to ${esc(nm())}`)}</button>`;
        e.hidden = false;
        dress('named');
        $('rk').onclick = unveil;
        fence();
        fit(false);
        pose = 2.6;
        W.spark(B.headWorld(), 5);
        B.play('flutter', 1.5);
        buzz([20, 40, 60]);
        save();
      },
    );
  }
  function veil() {
    if (!proud) return false;
    proud = false;
    $('coat').hidden = true;
    document.body.classList.remove('coat', 'named');
    return true;
  }
  function unveil() {
    if (seq || !veil()) return;
    place();
    fit(false);
    hud();
    dock();
    say(
      tr(
        `จากลูกนกเกือบโล้น จนมีขนครบทั้งตัว เราเห็น ${nm()} มาตั้งแต่ต้น`,
        `From an almost bare chick to a full coat of feathers. You saw ${nm()} grow from the very start`,
      ),
      8,
      true,
    );
  }
  function coat(g) {
    // which parts already show colour, and which are still a surprise
    if (S.came) return '';
    const p = Bird.palette(S.skin),
      t = now();
    return `<h3>${tr(`สีขน`, `Feather colour`)}</h3>${g >= L.FULL ? `<p>${L.SKIN[S.skin]}</p>` : ''}<ul class="todo">${L.PARTS.map(
      ([x, th, c]) =>
        `<li><span>${th}</span>${
          g >= x
            ? `<span class="dye">${c.map((k) => `<i style="background:#${p[k].getHexString()}"></i>`).join('')}</span>`
            : `<span>${tr(`ขึ้นครบในอีก`, `Complete in`)} ${dur(S.hatched + x * L.GROW - t)
                .split(' ')
                .slice(0, 2)
                .join(' ')}</span>`
        }</li>`,
    ).join('')}</ul>`;
  }

  // ---------- Pictures of the bird ----------
  let studio = null;
  const SKY0 = new T.Color('#bfe0d6'),
    views = {};
  function booth() {
    if (!studio) {
      // same lights as the main scene, so the graphics card can use the same program
      const s = new T.Scene(),
        l = new T.DirectionalLight('#fff', 1);
      s.background = SKY0;
      l.castShadow = true;
      l.shadow.mapSize.set(256, 256);
      Object.assign(l.shadow.camera, { left: -2, right: 2, top: 2.6, bottom: -1, near: 1, far: 18 });
      s.add(l, l.target);
      studio = { s, l, m: new Bird.Model(0.55), c: new T.PerspectiveCamera(26, 1, 0.1, 60) };
      s.add(studio.m.root);
    }
    return studio;
  }
  // Trip photos: the background is pre-rendered, bird and branch are drawn live, so it really is that bird. For row see trip.js
  const POSE = [
    [-0.62, 'tilt', 0.5, 0.2],
    [0.42, 'preen', 0.5, -0.2],
    [-1.05, 'chirp', 0.4, 0.16],
    [0.36, 'stretch', 0.55, -0.16],
    [-0.3, 'bob', 0.3, 0.1],
  ];
  const scenery = (id) =>
    views[id] ||
    (views[id] = new Promise((ok) =>
      new T.TextureLoader().load(
        `img/trip-${id}.webp`,
        (t) => {
          t.colorSpace = T.SRGBColorSpace;
          t.generateMipmaps = false;
          t.minFilter = T.LinearFilter;
          ok(t);
        },
        undefined,
        () => {
          delete views[id];
          ok(null);
        },
      ),
    ));
  async function snap(out, row, who) {
    const bg = await scenery(row[2] + (row[3] + 1));
    if (!out.isConnected) return;
    const { s, m, c, l } = booth(),
      [yaw, act, at, side] = POSE[row[4] % POSE.length],
      wet = row[7] === 1 ? 0.6 : 0,
      fence = row[2] === 'yard';
    if (!studio.br) {
      studio.br = W.stuff('snapB', s);
      studio.fe = W.stuff('snapF', s);
    }
    studio.br.visible = !fence;
    studio.fe.visible = fence;
    studio.br.rotation.y = side > 0 ? 0.16 : -0.12;
    m.setLook({ g: Math.max(1, row[6]), skin: who[1] || 'normal', seed: who[2] || 1, fat: 1, crop: 0 });
    m.mode.trust = 70;
    m.root.rotation.y = yaw;
    m.wet = wet;
    m.U.uWet.value = wet;
    m.play(act, 2.2, 1);
    m.act.t = 0;
    for (let i = 0; i < Math.round(2.2 * at * 30); i++) {
      m.nextLook = m.nextAct = m.nextBlink = 9;
      m.oneEye = 0;
      m.update(1 / 30, i / 30 + row[4]);
    }
    const ar = out.width / out.height,
      sa = cv.width / cv.height,
      f = Math.min(1, sa / ar),
      h = 4.3,
      d = h / (2 * Math.tan((13 * PI) / 180) * f),
      cy = 1.02,
      ch = cv.height * f,
      cw = ch * ar,
      x0 = (cv.width - cw) / 2,
      y0 = (cv.height - ch) / 2;
    c.aspect = sa;
    c.position.set(side * h, cy + 0.5, d);
    c.lookAt(side * h, cy, 0);
    c.updateProjectionMatrix();
    if (bg) {
      bg.repeat.set(cv.width / cw, cv.height / ch);
      bg.offset.set(-x0 / cw, -y0 / ch);
      s.background = bg;
    }
    try {
      W.booth(() => {
        l.position.copy(K.LU.uSunD.value).multiplyScalar(9);
        W.gl.render(s, c);
      });
      const k = out.getContext('2d');
      k.drawImage(cv, x0, y0, cw, ch, 0, 0, out.width, out.height);
      dusky(k, out.width, out.height, L.hourOf(row[0] - 9e5));
      if (row[7] === 1) rainy(k, out.width, out.height, row[0]);
      else if (row[7]) wintry(k, out.width, out.height, row[0], row[7] === 2);
    } finally {
      s.background = SKY0;
      studio.br.visible = studio.fe.visible = false;
      m.wet = 0;
      m.U.uWet.value = 0;
      m.act = null;
      W.render();
    }
  }
  function dusky(k, w, h, hour) {
    // after 17:30 the sky slowly turns to evening, almost dark by 20:30
    const a = smooth(17.4, 19.4, hour);
    if (!a) return;
    const g = k.createLinearGradient(0, 0, 0, h),
      n = smooth(18.6, 20.5, hour),
      mix = (p, q) => '#' + new T.Color(p).lerp(new T.Color(q), n).getHexString();
    g.addColorStop(0, mix('#6a75b4', '#36407a'));
    g.addColorStop(0.5, mix('#f0a98a', '#6a6699'));
    g.addColorStop(1, mix('#b08fa0', '#44486e'));
    k.save();
    k.globalAlpha = a;
    k.globalCompositeOperation = 'multiply';
    k.fillStyle = g;
    k.fillRect(0, 0, w, h);
    k.restore();
  }
  function wintry(k, w, h, seed, snow) {
    // great cold: pale and bluish, with flakes on snowy days
    k.save();
    k.globalCompositeOperation = 'saturation';
    k.fillStyle = 'rgba(128,128,128,.5)';
    k.fillRect(0, 0, w, h);
    k.globalCompositeOperation = 'multiply';
    k.fillStyle = '#d3deee';
    k.fillRect(0, 0, w, h);
    k.globalCompositeOperation = 'screen';
    k.fillStyle = snow ? '#46505f' : '#262c36';
    k.fillRect(0, 0, w, h);
    k.globalCompositeOperation = 'source-over';
    if (snow) {
      let r = seed % 9973;
      const R = () => (r = (r * 16807 + 11) % 2147483647) / 2147483647;
      for (let i = 0; i < 150; i++) {
        const z = R();
        k.fillStyle = `rgba(250,252,255,${0.35 + z * 0.5})`;
        k.beginPath();
        k.arc(R() * w, R() * h, 1.2 + z * z * 5, 0, PI * 2);
        k.fill();
      }
    }
    k.restore();
  }
  function rainy(k, w, h, seed) {
    // storm: grey sky and lines of rain
    k.save();
    k.globalCompositeOperation = 'multiply';
    k.fillStyle = '#a9b6c6';
    k.fillRect(0, 0, w, h);
    k.globalCompositeOperation = 'source-over';
    k.lineCap = 'round';
    let r = seed % 9973;
    const R = () => (r = (r * 16807 + 11) % 2147483647) / 2147483647;
    for (let i = 0; i < 110; i++) {
      const x = R() * w * 1.1,
        y = R() * h,
        n = 14 + R() * 34;
      k.strokeStyle = `rgba(232,242,250,${0.12 + R() * 0.3})`;
      k.lineWidth = 1 + R() * 1.4;
      k.beginPath();
      k.moveTo(x, y);
      k.lineTo(x - n * 0.22, y + n);
      k.stroke();
    }
    k.restore();
  }
  function portrait(out, g, skin, seed, z = 1) {
    // z below 1 zooms in on the face
    const { s, m, c } = booth();
    m.setLook({ g, skin, seed, fat: 1, crop: 0.3 });
    m.mode.trust = 70;
    m.root.rotation.y = g < 0.5 ? 0.5 : -0.5;
    for (let i = 0; i < 24; i++) {
      m.nextLook = m.nextAct = m.nextBlink = 9;
      m.wa = { yaw: g < 0.5 ? 0 : 0.35, pitch: 0, roll: 0 };
      m.oneEye = 0;
      m.update(1 / 30, i / 30);
    }
    const ar = out.width / out.height,
      sa = cv.width / cv.height,
      f = Math.min(1, sa / ar),
      H1 = lerp(1.55, 2.66, m.up) * m.size * 1.12,
      h = H1 * z,
      d = h / (2 * Math.tan((13 * PI) / 180) * f),
      cy = z < 1 ? m.S.hc[1] * m.size * 0.93 : H1 * 0.42;
    c.aspect = sa;
    c.position.set(0, cy + h * 0.16, d);
    c.lookAt(0, cy, 0);
    c.updateProjectionMatrix();
    W.booth(() => {
      studio.l.position.copy(K.LU.uSunD.value).multiplyScalar(9);
      W.gl.render(s, c);
    });
    const ch = cv.height * f,
      cw = ch * ar;
    out.getContext('2d').drawImage(cv, (cv.width - cw) / 2, (cv.height - ch) / 2, cw, ch, 0, 0, out.width, out.height);
    W.render();
  }

  // ---------- Sheets ----------
  let onClose = null,
    back = null;
  function sheet(title, html, bind) {
    back = document.activeElement;
    onClose = null;
    tray = '';
    $('sht').textContent = title;
    $('body').innerHTML = html;
    $('body').scrollTop = 0;
    $('sheet').classList.add('on');
    $('shade').classList.add('on');
    fence();
    if (bind) bind($('body'));
    if (!$('sheet').contains(document.activeElement)) $('shx').focus({ preventScroll: true });
    if (S && !seq) dock();
    fit(false);
  }
  function close() {
    if (!$('sheet').classList.contains('on')) return;
    $('sheet').classList.remove('on');
    $('shade').classList.remove('on');
    onClose = null;
    if (back && back.isConnected) back.focus({ preventScroll: true });
    fit(false);
  }
  const shut = () => {
    const f = onClose;
    if (f) f();
    else close();
  };
  // a phone's Back button closes the sheet, tray or clock first, not the game
  let fenced = !!(history.state && history.state.gc);
  function fence() {
    if (fenced) return;
    try {
      history.pushState({ gc: 1 }, '');
      fenced = true;
    } catch {}
  }
  addEventListener('popstate', () => {
    fenced = false;
    if ($('sheet').classList.contains('on')) shut();
    else if (proud) unveil();
    else if (Desk.on()) {
      if (!Desk.back()) fence();
    } else if (tray) open('');
  });
  $('shx').onclick = $('shade').onclick = shut;
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') $('sheet').classList.contains('on') ? shut() : unveil();
  });

  {
    // swipe the sheet header down to close
    const e = $('sheet'),
      h = e.querySelector('header');
    let y0 = null;
    h.onpointerdown = (ev) => {
      if (ev.target.closest('button') || document.body.classList.contains('side')) return;
      y0 = ev.clientY;
      e.style.transition = 'none';
      try {
        h.setPointerCapture(ev.pointerId);
      } catch {}
    };
    h.onpointermove = (ev) => {
      if (y0 !== null) e.style.transform = `translateY(${Math.max(0, ev.clientY - y0)}px)`;
    };
    h.onpointerup = h.onpointercancel = (ev) => {
      if (y0 === null) return;
      const d = ev.clientY - y0;
      y0 = null;
      e.style.transition = e.style.transform = '';
      if (d > 60) shut();
    };
  }
  const ITEMS = {
    perch: [
      tr('คอน', 'Perch'),
      [tr('กิ่งไม้ป่า', 'Wild branch'), tr('กิ่งเบิร์ช', 'Birch branch'), tr('คอนพันเชือก', 'Rope perch')],
    ],
    toy: [
      tr('ของเล่น', 'Toy'),
      [
        tr('ไม่มี', 'None'),
        tr('บล็อกไม้', 'Wooden blocks'),
        tr('ห่วงกระดิ่ง', 'Ring with bell'),
        tr('ลูกบอลฉีกเล่น', 'Shredding ball'),
      ],
    ],
    bloom: [tr('ดอกไม้', 'Flowers'), [tr('สีคอรัล', 'Coral'), tr('สีขาว', 'White'), tr('สีม่วง', 'Purple')]],
    light: [tr('ไฟประดับ', 'Fairy lights'), [tr('สีอุ่น', 'Warm'), tr('สีชมพู', 'Pink')]],
  };
  const gift = () => {}; // full days of care used to earn decorations. Now they cost coins
  function room() {
    const w = F.work,
      own = (k, i) => S.demo || Work.owns(w, k, i);
    sheet(
      tr('จัดห้อง', 'Decorate'),
      `${S.demo ? '' : `<div class="purse"><b><span class="coin"></span>${w.coins}</b><span>${tr(`แตะของที่มีเพื่อเปลี่ยน แตะของใหม่เพื่อซื้อ`, `Tap what you own to switch. Tap something new to buy it`)}</span></div>`}` +
        Object.entries(ITEMS)
          .map(
            ([k, [t, l]]) =>
              `<h3>${t}</h3><div class="deco">${l
                .map((x, i) => {
                  const o = own(k, i),
                    p = Work.DECOR[k][i],
                    no = !o && w.coins < p;
                  return `<button data-k="${k}" data-i="${i}" class="${o ? (S.decor[k] === i ? 'on' : '') : no ? 'no' : ''}"${no ? ' disabled' : ''}>${UI.thing(k, i)}${x}${o ? '' : `<br><span class="cost"><span class="coin"></span>${p}</span>`}</button>`;
                })
                .join('')}</div>`,
          )
          .join(''),
      (b) =>
        b.querySelectorAll('[data-k]').forEach(
          (e) =>
            (e.onclick = () => {
              const k = e.dataset.k,
                i = +e.dataset.i;
              if (!own(k, i)) {
                if (!e.dataset.sure) {
                  b.querySelectorAll('[data-sure]').forEach((x) => {
                    delete x.dataset.sure;
                    x.querySelector('.cost').innerHTML =
                      `<span class="coin"></span>${Work.DECOR[x.dataset.k][+x.dataset.i]}`;
                  });
                  e.dataset.sure = 1;
                  e.querySelector('.cost').textContent = tr('แตะอีกครั้งเพื่อซื้อ', 'Tap again to buy');
                  return;
                }
                if (!Work.decorate(w, k, i)) return;
                W.spark(V(0, 1.2, 0.8), 12);
              }
              S.decor[k] = i;
              W.decor(S.decor);
              lt = 0;
              save();
              hud();
              const y = b.scrollTop;
              room();
              $('body').scrollTop = y;
            }),
        ),
    );
  }
  function book() {
    if (S.empty) return Desk.memorial();
    const t = now(),
      g = G(),
      egg = !S.hatched,
      ages = [
        [0.03, tr('เพิ่งฟัก', 'Hatched')],
        [0.2, tr('ขนอุย', 'Down')],
        [0.42, tr('ขนแทง', 'Pins')],
        [0.68, tr('หัดบิน', 'Fledging')],
        [1, tr('วัยรุ่น', 'Juvenile')],
        [1.3, tr('โตเต็มวัย', 'Adult')],
      ].filter((a) => g >= a[0] - 0.02 && (!S.came || a[0] > 1.2));
    const day = (d) => new Date(d).toLocaleDateString(LOCALE, { day: 'numeric', month: 'short' });
    if (egg)
      return sheet(
        tr('ไข่ฟองนี้', 'This egg'),
        `<p>${tr(`มาถึงเมื่อ ${day(S.born)} ${ready() ? 'พร้อมฟักแล้ว' : `จะฟักในอีก ${dur(L.EGG - (t - S.born))}`}`, `Arrived on ${day(S.born)}. ${ready() ? 'Ready to hatch' : `Hatches in ${dur(L.EGG - (t - S.born))}`}`)}</p><div class="nums"><div><b>${S.egg.turns}</b><span>${tr(`ครั้งที่กลับไข่`, `Times turned`)}</span></div><div><b>${S.egg.n ? Math.round((S.egg.sum / S.egg.n) * 100) : 100}%</b><span>${tr(`เวลาที่ดูแลพอดี`, `Time in good conditions`)}</span></div><div><b>${S.good}</b><span>${tr(`วันที่ดูแลครบ`, `Days of full care`)}</span></div></div><h3>${tr(`ไข่ชอบแบบนี้`, `What the egg likes`)}</h3><ul class="todo"><li><span>${tr(`ความอุ่น`, `Warmth`)}</span><span>37.5°</span></li><li><span>${tr(`ความชื้น`, `Humidity`)}</span><span>${tr(`40–70% วันสุดท้าย 50–70%`, `40–70%, last day 50–70%`)}</span></li><li><span>${tr(`กลับไข่`, `Turning`)}</span><span>${tr(`ทุก 6 ชม. ตอนกลางวัน`, `Every 6 hr during the day`)}</span></li></ul>`,
      );
    const tricks = Object.entries(Trick.LIST).map(([k, x]) => [x.th, Math.round(S.tricks[k] || 0), x.how]);
    sheet(
      tr('สมุดบันทึก', 'Journal'),
      `<div class="id"><canvas id="bp" width="208" height="238"></canvas><div><input type="text" id="rn" maxlength="14" autocomplete="off" aria-label="${tr(`ชื่อนก`, `Bird's name`)}" value="${esc(S.name)}"><p>${L.pickLabel(L.STAGE, g)} ${dur(
        t - S.hatched,
      )
        .split(' ')
        .slice(0, 2)
        .join(
          ' ',
        )} ${tr(`หนัก ${L.weight(S, t).toFixed(1)} กรัม`, `· ${L.weight(S, t).toFixed(1)} grams`)}</p></div></div>${gauges(g)}
      <h3>${tr(`ความไว้ใจ`, `Trust`)}</h3><div class="trk" style="border:0;padding:0"><div><small>${L.pickLabel(L.BOND, S.trust)}</small><i><u style="width:${Math.max(3, S.trust)}%"></u></i></div><em>${Math.round(S.trust)}</em></div><h3>${tr(`แต่ละช่วงวัย`, `Growing up`)}</h3><div class="film">${ages.map((a) => `<figure><canvas width="224" height="256" data-g="${Math.min(a[0], g)}"></canvas><figcaption>${a[1]}</figcaption></figure>`).join('')}</div>${coat(g)}${g >= 0.55 ? `<h3>${tr(`ทริค`, `Tricks`)}</h3><ul class="todo">${tricks.map((x) => `<li class="${x[1] >= 100 ? 'ok' : ''}"><span>${x[0]}</span><span>${x[1] >= 100 ? tr('ทำได้แล้ว', 'Learned') : x[1] ? x[1] + '%' : tr('ยังไม่เคย', 'Not tried')}</span></li>`).join('')}</ul>` : ''}<h3>${tr(`น้ำหนัก`, `Weight`)}</h3><svg id="wt" role="img" aria-label="${tr(`กราฟน้ำหนัก`, `Weight chart`)}"></svg><h3>${tr(`เรื่องของเรา`, `Our story`)}</h3><ul class="diary">${S.log
        .slice()
        .reverse()
        .filter((l) => NOTES[l[1]])
        .map((l) => `<li><time>${day(l[0])}</time><span>${esc(NOTES[l[1]]())}</span></li>`)
        .join('')}</ul>`,
      (b) => {
        portrait(b.querySelector('#bp'), g, S.skin, S.seed);
        const r = b.querySelector('#rn');
        r.onchange = () => {
          S.name = r.value.trim().slice(0, 14) || S.name;
          r.value = S.name;
          save();
          hud();
        };
        b.querySelectorAll('[data-g]').forEach((c) => portrait(c, +c.dataset.g, S.skin, S.seed));
        chart(b.querySelector('#wt'), S.wts.concat([[t, +L.weight(S, t).toFixed(1)]]));
      },
    );
  }
  function chart(s, d) {
    const w = s.clientWidth || 320,
      h = 130,
      x0 = d[0][0],
      x1 = Math.max(d[d.length - 1][0], x0 + L.DAY),
      hi = Math.max(...d.map((a) => a[1])) * 1.15,
      X = (v) => 34 + ((v - x0) / (x1 - x0)) * (w - 50),
      Y = (v) => h - 24 - (v / hi) * (h - 44),
      p = d.map((a) => `${X(a[0]).toFixed(1)},${Y(a[1]).toFixed(1)}`),
      e = d[d.length - 1],
      n = Math.round((x1 - x0) / L.DAY);
    s.setAttribute('viewBox', `0 0 ${w} ${h}`);
    s.innerHTML = `<path d="M34 ${h - 24}H${w - 16}" stroke="var(--line)"/><polygon points="34,${h - 24} ${p.join(' ')} ${X(e[0])},${h - 24}" fill="#f0776a" opacity=".16"/><polyline points="${p.join(' ')}" fill="none" stroke="#f0776a" stroke-width="3" stroke-linejoin="round"/><circle cx="${X(e[0])}" cy="${Y(e[1])}" r="5" fill="var(--price)"/><text x="${Math.min(w - 16, Math.max(30, X(e[0])))}" y="${Y(e[1]) - 10}" text-anchor="${X(e[0]) < 100 ? 'start' : 'end'}" font-size="14" font-weight="700" fill="var(--ink)">${tr(`${e[1]} กรัม`, `${e[1]} g`)}</text><text x="34" y="${h - 6}" font-size="13" fill="var(--soft)">${tr(`วันแรก`, `First day`)}</text><text x="${w - 16}" y="${h - 6}" text-anchor="end" font-size="13" fill="var(--soft)">${tr(`วันที่ ${n + 1}`, `Day ${n + 1}`)}</text>`;
  }
  // The language is chosen in the settings or on the first screen. Save first, because the page reloads
  function language(lang) {
    if (lang === LANG) return;
    if (S.begun && !S.demo) save();
    setLang(lang);
  }
  function settings() {
    const sw = (k, t, dis) =>
        `<button class="sw" role="switch" data-s="${k}" aria-checked="${!!Sound.on[k]}"${dis ? ' disabled' : ''}><span>${t}</span><i></i></button>`,
      st = {
        ok: tr(
          'เซฟไว้กับบัญชี Claude แล้ว เปิดเครื่องไหนก็เจอนกตัวเดิม',
          'Saved to your Claude account. Every device shows the same bird',
        ),
        wait: tr('กำลังเชื่อมที่เก็บเซฟ', 'Connecting to your saves'),
        jam: tr(
          'เซฟไม่ได้ พื้นที่ของเบราว์เซอร์เต็มหรือถูกปิดไว้ ปิดเกมแล้วความคืบหน้าจะหาย',
          'Cannot save. Browser storage is full or turned off, so progress will be lost when you close the game',
        ),
        none: tr('เซฟไว้ในเครื่องนี้เท่านั้น', 'Saved on this device only'),
        err: tr('เชื่อมบัญชีไม่ได้ ตอนนี้เซฟไว้ในเครื่องนี้ก่อน', 'Could not reach your account. Saving on this device for now'),
      }[unsaved() ? 'jam' : cloud.st];
    sheet(
      tr('ตั้งค่า', 'Settings'),
      `<h3>ภาษา · Language</h3><div class="seg lang">${[
        ['th', 'ไทย'],
        ['en', 'English'],
      ]
        .map(([id, name]) => `<button data-lang="${id}" lang="${id}" aria-pressed="${id === LANG}">${name}</button>`)
        .join(
          '',
        )}</div><h3>${tr(`เสียง`, `Sound`)}</h3>${sw('bird', tr('เสียงกรีนชีคจริง', 'Real green-cheek calls'))}${sw('amb', tr('เรือนกระจก', 'Greenhouse'))}${sw('mus', tr('เพลงคลอ', 'Music'))}${S.demo ? '' : `<button class="sw" role="switch" id="bell" aria-checked="${!!F.work.bell}"><span>${tr(`ระฆังตอนครบเวลาทำงานและพัก`, `Bell when work or a break ends`)}</span><i></i></button>`}<p class="sub" style="margin-top:8px">${tr(`ถ้าเปิดแล้วไม่ได้ยิน ลองเพิ่มเสียงสื่อของเครื่อง เสียงนกอัดโดย Sjoerd Mayer ที่โบลิเวีย (XC2202, xeno-canto.org)`, `If you hear nothing, turn up the media volume. Bird calls recorded by Sjoerd Mayer in Bolivia (XC2202, xeno-canto.org), CC BY-NC-SA 3.0`)}</p><h3>${tr(`การเซฟ`, `Saving`)}</h3><p class="sub">${st}</p>`,
      (b) => {
        b.querySelectorAll('[data-lang]').forEach((e) => (e.onclick = () => language(e.dataset.lang)));
        const all = b.querySelectorAll('[data-s]');
        all.forEach(
          (e) =>
            (e.onclick = () => {
              const k = e.dataset.s,
                v = !Sound.on[k];
              hear(Sound.set(k, v), v, k === 'bird');
              all.forEach((x) => x.setAttribute('aria-checked', !!Sound.on[x.dataset.s]));
            }),
        );
        const bl = b.querySelector('#bell');
        if (bl)
          bl.onclick = () => {
            F.work.bell = !F.work.bell;
            bl.setAttribute('aria-checked', F.work.bell);
            save();
          };
      },
    );
  }
  // ---------- Trips while the player works ----------
  function returned() {
    // a session just ended: trip.js decides who came back. Returns the bird's name
    const l = F.work.back;
    if (!l || !l.length) return '';
    elapse();
    F.work.back = [];
    /* bring the bird's time up to now first, or its wetness is lost in time not yet calculated */ let who = '';
    for (const r of l) {
      const x = Trip.land(F, r, now());
      if (x) {
        const b = F.birds.find((q) => q.id === x[1]);
        if (b) L.nudge(b, 'busy', 1);
      }
      if (x) who = (Trip.line(F, x) && F.trip.who[x[1]][0]) || tr('นก', 'Birdie');
    }
    save();
    return who;
  }
  // the player returns to a bird that just came home: it flies in first, then second() opens the sheet with its find
  function homecoming() {
    if (S.demo || S.low || S.dead) return false;
    const l = Trip.news(F);
    if (!l.length) return false;
    const own = l.some((r) => r[1] === S.id);
    hud();
    dock();
    Kin.row();
    if (own && at === 'perch' && !calm && !S.sick && !L.asleep(S, now()))
      flyIn(
        S.wet > 0.3
          ? tr(`${nm()} ฝ่าพายุกลับมา ตัวเปียกโชก`, `${nm()} came back through the storm, soaking wet`)
          : tr(`${nm()} กลับมาแล้ว คาบอะไรมาด้วย`, `${nm()} is back, carrying something`),
        null,
        true,
      );
    else Album.welcome();
    save();
    return true;
  }
  function towel() {
    // dry with a warm towel, dry at once
    if (!S.wet) return;
    if (!free()) return say(tr('ทำทีละอย่างก่อนนะ', 'One thing at a time'));
    if (Mind.on()) {
      Mind.stop();
      place(true);
    }
    Mind.clear();
    const w = S.wet;
    run(
      [
        [
          2.6,
          (p) => {
            S.wet = w * (1 - p * 0.9);
            B.wet = 0.25 + 0.55 * S.wet;
          },
          () => {
            say(tr(`ห่อ ${nm()} ด้วยผ้าอุ่น ซับน้ำเบาๆ`, `Wrapping ${nm()} in a warm towel and drying gently`), 5);
            B.play('cuddle', 2.4);
          },
        ],
        [
          1.4,
          (p) => {
            B.wet = 0.3 * (1 - p);
          },
          () => {
            S.wet = 0;
            B.play('shake', 1.3);
          },
        ],
      ],
      () => {
        S.wet = 0;
        B.wet = 0;
        L.add(S, { mood: 6 });
        L.bond(S, 'care', 0.5);
        say(tr(`${nm()} ตัวแห้งและอุ่นแล้ว`, `${nm()} is dry and warm`));
        save();
      },
    );
  }

  // sample adult: for tests only. The player cannot reach it, because it would spoil the wait
  function demo(g = 1.3, skin = 'normal') {
    halt();
    if (!mine) mine = F;
    use(L.flock(L.sample(g, skin, now())));
    F.begun = F.demo = true;
    B.mode.sulk = B.mode.sleep = 0;
    fresh();
    fit();
    say(tr('ตัวอย่างนกโต ลองเกาหัว แตะเล่น หรือแตะปรับนก', 'A sample adult. Scratch its head, play, or tap Adjust'), 8);
  }
  function undemo() {
    halt();
    use(mine);
    mine = null;
    at = '';
    if (S.begun) elapse();
    fresh();
    hud();
    dock();
    fit();
    say(read());
  }
  function tune() {
    if (Mind.on()) Mind.stop();
    const g = G();
    sheet(
      tr('ปรับตัวอย่าง', 'Adjust the sample'),
      `<label class="sub" for="dg">${tr(`อายุ`, `Age`)} <b id="dl">${L.pickLabel(L.STAGE, g)}</b></label><input type="range" id="dg" min="0" max="1.3" step="0.01" value="${g.toFixed(2)}"><h3>${tr(`สีขน`, `Colour`)}</h3><div class="chips">${Object.entries(
        L.SKIN,
      )
        .map(([k, n]) => `<button data-c="${k}" class="${S.skin === k ? 'on' : ''}">${n}</button>`)
        .join(
          '',
        )}</div><h3>${tr(`ครอบครัว`, `Family`)}</h3><button class="go alt" id="dp">${F.pair ? tr('เปิดหน้าครอบครัว', 'Open the family page') : tr('ดูตอนมีคู่', 'See a pair')}</button>`,
      (b) => {
        const r = b.querySelector('#dg');
        r.oninput = () => {
          const v = +r.value;
          S.hatched = now() - (v <= 1 ? v : 1 + ((v - 1) / 0.3) * 3) * L.GROW;
          b.querySelector('#dl').textContent = L.pickLabel(L.STAGE, v);
          place(true);
          hud();
          dock();
        };
        b.querySelector('#dp').onclick = () => {
          if (!F.pair) {
            S.hatched = now() - 4 * L.GROW;
            tie(Object.assign(L.welcome(F, S, L.strangers(S, now())[0], tr('ฟ้าใส', 'Sky'), now()), { trust: 70 }));
            F.pair.bond = 72;
            close();
            reload();
          }
          Kin.sheet();
        };
        b.querySelectorAll('[data-c]').forEach(
          (e) =>
            (e.onclick = () => {
              S.skin = e.dataset.c;
              S.genes = L.founder(Math.random, { want: S.skin, sex: S.genes.sex });
              look();
              b.querySelectorAll('[data-c]').forEach((x) => x.classList.toggle('on', x === e));
            }),
        );
      },
    );
  }

  // ---------- Screen: names on top, status cups at the bottom, the middle belongs to the bird ----------
  const cup = (a, icon, th, fn, o = {}) => ({ a, icon, th, fn, ...o });
  const WORD = {
    food: [tr('หิวมาก', 'Starving'), tr('เริ่มหิว', 'Hungry'), tr('พอดี', 'Fine'), tr('อิ่ม', 'Full')],
    fun: [tr('เบื่อมาก', 'Very bored'), tr('เริ่มเบื่อ', 'Bored'), tr('พอได้', 'Okay'), tr('สนุก', 'Having fun')],
    clean: [tr('สกปรก', 'Dirty'), tr('เริ่มเปื้อน', 'Grubby'), tr('พอใช้', 'Okay'), tr('สะอาด', 'Clean')],
    mood: [tr('เหงา', 'Lonely'), tr('เบื่อๆ', 'Bored'), tr('สบายๆ', 'Relaxed'), tr('ร่าเริง', 'Cheerful')],
    health: [tr('ป่วย', 'Ill'), tr('อ่อนแรง', 'Weak'), tr('พอใช้', 'Okay'), tr('แข็งแรง', 'Strong')],
  };
  const need = (a, icon, th, fn, k, c, o = {}) => {
    const v = S.bar[k];
    return cup(a, icon, th, fn, {
      c,
      v: v / 100,
      sub: WORD[k][v < 26 ? 0 : v < 50 ? 1 : v < 72 ? 2 : 3],
      low: v < 26,
      ...o,
    });
  };
  const ago = (ms) =>
    ms < 3e5
      ? tr('เมื่อกี้', 'Just now')
      : ms < H
        ? tr(`${Math.round(ms / 6e4)} นาทีก่อน`, `${Math.round(ms / 6e4)} min ago`)
        : tr(`${Math.floor(ms / H)} ชม.ก่อน`, `${Math.floor(ms / H)} hr ago`);
  let rows = false; // the row of other birds appeared or left, so the camera needs new margins
  function hud() {
    const on = S.begun;
    $('hero').hidden = on;
    $('tag').hidden = !on;
    $('exit').hidden = !S.demo;
    $('tag').classList.toggle('bare', !!S.demo && F.birds.length > 1);
    document.body.classList.toggle('night', L.isNight(now()));
    $('snd').classList.toggle('mini', on);
    if (on) {
      const egg = !S.hatched,
        e = $('nm'),
        t = S.empty
          ? tr('ตู้ฟักว่าง', 'Empty')
          : egg
            ? ready()
              ? tr('พร้อมฟักแล้ว', 'Ready to hatch')
              : tr(`อีก ${dur(L.EGG - (now() - S.born))}`, `In ${dur(L.EGG - (now() - S.born))}`)
            : S.demo && !S.name
              ? tr('ตัวอย่าง', 'Sample')
              : nm();
      if (e.textContent !== t) e.textContent = t;
      e.className = egg ? '' : 'nm';
      $('tag').setAttribute(
        'aria-label',
        egg
          ? t.replace(/^อีก/, tr('ฟักในอีก', 'Hatches in'))
          : tr(`${t} แตะเพื่อเปิดสมุดบันทึก`, `${t}. Tap to open the journal`),
      );
      Desk.pill();
      Air.pill();
      const two = $('flock').childElementCount > 0 || !$('air').hidden;
      if (two !== rows) {
        rows = two;
        fit(false);
      }
      const f = hatching ? UI.egg(true) : Kin.face(S);
      if ($('face').dataset.f !== f) {
        $('face').dataset.f = f;
        $('face').innerHTML = f;
      }
    }
    dock();
  }
  const more = () => cup('more', 'more', tr('อื่นๆ', 'More'), () => open('more'));
  const vetCup = () => {
    const k = S.sick;
    return need(
      'vet',
      'cross',
      tr('สุขภาพ', 'Health'),
      vet,
      'health',
      'mint',
      k
        ? {
            low: now() >= k.next,
            sub: now() >= k.next ? tr('ถึงเวลายา', 'Medicine now') : tr('รอยาครั้งหน้า', 'Next dose later'),
          }
        : {},
    );
  };
  // main cups: the middle one is what the player wants most. For an egg it is candling, for a bird the hand
  function root() {
    const t = now(),
      c = chick(),
      z = S.hatched && B.mode.sleep > 0.5;
    if (S.empty)
      return [
        cup('new', 'egg', tr('ไข่ฟองใหม่', 'New egg'), () => Desk.shop(), {
          sub: tr(`${Work.EGG} เหรียญ`, `${Work.EGG} coins`),
          c: 'shell',
          v: Math.min(1, F.work.coins / Work.EGG),
        }),
        cup('work', 'clock', tr('ทำงาน', 'Work'), () => Desk.open(), {
          cls: 'hub',
          sub: tr('30-120 นาที', '30-120 min'),
        }),
        cup('mem', 'book', tr('ความทรงจำ', 'Memories'), () => Desk.memorial()),
        more(),
      ];
    if (kind() === 'egg') {
      const o = L.eggOk(S, t),
        e = S.egg,
        p = L.eggP(S, t),
        T0 = L.temp(S, t),
        last = t - S.born > 2 * L.DAY,
        gap = t - e.turn;
      return [
        cup('turn', 'turn', tr('กลับไข่', 'Turn'), turnEgg, {
          c: 'shell',
          v: last || !e.turns ? +last : 1 - gap / (6 * H),
          sub: last ? tr('ใกล้ฟักแล้ว', 'Almost time') : e.turns ? ago(gap) : tr('ยังไม่ได้กลับ', 'Not yet'),
          low: !last && (!o.turn || !e.turns),
        }),
        cup('water', 'drop', tr('เติมน้ำ', 'Water'), water, {
          c: 'water',
          v: e.hum / 100,
          zone: [last ? 0.5 : 0.38, 0.72],
          sub: Math.round(e.hum) + '%',
          low: !o.hum && e.hum < 60,
        }),
        cup('torch', candle ? 'x' : 'look', candle ? tr('ปิดไฟ', 'Light off') : tr('ส่องไฟ', 'Light'), torch, {
          cls: candle ? 'hub on' : 'hub',
          c: 'yolk',
          v: p,
          sub: tr(`โต ${Math.round(p * 100)}%`, `${Math.round(p * 100)}% grown`),
        }),
        cup('heat', 'heat', tr('ปรับอุ่น', 'Warmth'), heat, {
          c: 'warm',
          v: (T0 - 36) / 3,
          zone: [0.35, 0.66],
          sub: T0.toFixed(1) + '°',
          low: !o.temp,
        }),
        more(),
      ];
    }
    const cg = F.cage,
      w = c ? {} : Object.fromEntries(L.wants(S, cg, t)),
      dry = cg.water.left < 4,
      bare = cg.food.left < 4;
    const l = [
      c
        ? need('feed', 'bowl', tr('ป้อน', 'Feed'), menu, 'food', 'grain')
        : need('feed', 'bowl', tr('อาหาร', 'Food'), menu, 'food', 'grain', {
            low: w.food > 0.12 || w.water > 0.12,
            ...(bare || dry ? { sub: bare ? tr('ถ้วยว่าง', 'Empty') : tr('น้ำหมด', 'Empty') } : {}),
          }),
      c
        ? need('wash', 'nest', tr('รองรัง', 'Nest'), wash, 'clean', 'water')
        : need('wash', 'mist', tr('ความสะอาด', 'Cleaning'), () => open('clean'), 'clean', 'water', {
            low: w.bath > 0.25 || w.tray > 0.15,
            ...(w.tray > 0.15 ? { sub: tr('ถาดเลอะ', 'Dirty tray') } : {}),
          }),
      cup('hand', 'hand', c ? tr('อุ้ม', 'Hold') : tr('ขึ้นมือ', 'Hand'), offer, {
        cls: 'hub',
        c: 'heart',
        v: S.trust / 100,
        sub: L.pickLabel(L.BOND, S.trust),
      }),
      S.wet > 0.05
        ? cup('towel', 'mist', tr('เช็ดตัว', 'Dry off'), towel, { low: true, sub: tr('ตัวเปียก', 'Wet') })
        : c || S.sick
          ? vetCup()
          : need('play', 'wing', tr('เล่น', 'Play'), () => open('play'), 'fun', 'moss', { low: w.play > 0.4 }),
      S.demo ? cup('tune', 'gear', tr('ปรับนก', 'Adjust'), tune) : more(),
    ];
    if (z)
      l.forEach((x) => {
        if (['more', 'vet'].includes(x.a) || (c ? x.a === 'feed' && peckish() : ['feed', 'wash'].includes(x.a))) return;
        x.off = true;
        x.low = false;
      });
    return l; // cups can be filled and the paper changed for the morning while it sleeps
  }
  // tray: choose things in the same row as the cups, with no white sheet over the bird
  const SHORT = {
    formula: tr('ป้อนหลอด', 'Formula'),
    plate: tr('จานหลัก', 'Main dish'),
    greens: tr('ผักสด', 'Greens'),
    corn: tr('ข้าวโพด', 'Corn'),
    fruit: tr('ผลไม้', 'Fruit'),
    seed: tr('ทานตะวัน', 'Seeds'),
  };
  const TRAY = {
    food: () => {
      const fav = S.demo || S.log.some((l) => l[1] === 'fav'),
        c = F.cage,
        mud = L.murky(c, now());
      return [
        cup('water', 'drop', tr('น้ำ', 'Water'), refill, {
          c: 'water',
          v: c.water.left / 100,
          sub:
            c.water.left < 4
              ? tr('หมด', 'Empty')
              : mud > 0.5
                ? tr('ขุ่นแล้ว', 'Cloudy')
                : tr(`เหลือ ${Math.round(c.water.left)}%`, `${Math.round(c.water.left)}% left`),
          low: c.water.left < 12 || mud > 0.6,
        }),
        ...Object.entries(L.MENU)
          .filter(([, m]) => (m.chick ? G() < 0.75 : 1))
          .map(([k, m]) =>
            cup('f-' + k, '', SHORT[k], () => feed(k), {
              art: UI.food[k],
              sub: sure2(k)
                ? tr('แตะอีกครั้ง', 'Tap again')
                : m.treat && !S.demo && L.treats(S, now()) >= L.SWEET
                  ? tr('พอก่อน', 'Not now')
                  : m.treat || m.chick
                    ? Desk.stock(k) || tr('ป้อนจากมือ', 'By hand')
                    : c.food.id === k && c.food.left > 3
                      ? L.stale(c, now())
                        ? tr('ค้างแล้ว', 'Stale')
                        : tr(`ในถ้วย ${Math.round(c.food.left)}%`, `${Math.round(c.food.left)}% left`)
                      : Desk.stock(k) || tr('เทใส่ถ้วย', 'Into the cup'),
              cls: fav && S.fav.food === k ? 'fav' : '',
              off: !!m.treat && S.day.treats > 2,
            }),
          ),
      ];
    },
    clean: () => {
      const d = L.grime(F.cage);
      return [
        cup('bath', 'mist', G() < 1 ? tr('พ่นน้ำอุ่น', 'Warm mist') : tr('อาบน้ำ', 'Bath'), wash, {
          c: 'water',
          v: S.bar.clean / 100,
          sub: WORD.clean[S.bar.clean < 26 ? 0 : S.bar.clean < 50 ? 1 : S.bar.clean < 72 ? 2 : 3],
        }),
        cup('paper', 'nest', tr('เปลี่ยนกระดาษ', 'Paper'), paper, {
          c: 'shell',
          v: 1 - d / 100,
          sub: d > 46 ? tr('เลอะแล้ว', 'Dirty') : d > 12 ? tr('เริ่มเลอะ', 'Used') : tr('สะอาด', 'Clean'),
          low: d > 55,
        }),
      ];
    },
    play: () => [
      cup(
        'fly',
        'wing',
        tr('ปล่อยบิน', 'Fly'),
        () =>
          G() >= 1
            ? (open(''), (wide = true), Mind.enter(), dock())
            : say(
                tr(
                  `ปีกยังไม่แข็งแรง บินได้ในอีก ${dur(S.hatched + L.GROW - now())}`,
                  `The wings are not strong enough yet. Flying starts in ${dur(S.hatched + L.GROW - now())}`,
                ),
              ),
        {
          off: G() < 1,
          sub:
            G() < 1
              ? `${tr(`อีก`, `In`)} ${dur(S.hatched + L.GROW - now())
                  .split(' ')
                  .slice(0, 2)
                  .join(' ')}`
              : tr('รอบกรง', 'In the aviary'),
        },
      ),
      cup(
        'call',
        'click',
        tr('ผิวปาก', 'Whistle'),
        () => {
          open('');
          Mind.whistle();
        },
        { sub: tr('เรียกหา', 'Call') },
      ),
      ...(W.toy.on
        ? [
            cup(
              'toy',
              'ball',
              tr('ของเล่น', 'Toy'),
              () => {
                open('');
                W.push(1.6, 0.4);
                rattle();
                Mind.clear();
                Mind.G.toy();
              },
              { sub: tr('ชวนเล่น', 'Play') },
            ),
          ]
        : []),
      ...[
        ['spin', 'spin', tr('หมุนตัว', 'Turn')],
        ['wave', 'foot', tr('โบกขา', 'Wave')],
        ['basket', 'ball', tr('เก็บบอล', 'Ball')],
      ].map(([k, i, th]) => {
        const s = Math.round(S.tricks[k] || 0);
        return cup(
          't-' + k,
          i,
          th,
          () => {
            open('');
            if (s >= 100) Trick.cue(k);
            else Trick.start(k);
          },
          {
            c: 'moss',
            v: s / 100,
            sub: s >= 100 ? tr('สั่งเลย', 'Ask') : s ? tr(`ฝึก ${s}%`, `Skill ${s}%`) : tr('เริ่มฝึก', 'Start'),
          },
        );
      }),
    ],
    more: () => [
      ...(S.demo
        ? []
        : [
            cup('shop', 'shop', tr('ร้าน', 'Shop'), () => {
              open('');
              Desk.shop();
            }),
          ]),
      cup('book', 'book', tr('สมุด', 'Journal'), book),
      ...(S.demo
        ? []
        : [
            cup(
              'trip',
              'wing',
              tr('ของสะสม', 'Finds'),
              () => {
                open('');
                Album.book();
              },
              { news: F.trip.seeds.length > 0 },
            ),
          ]),
      ...(!S.demo && !S.empty && F.work.graves.length
        ? [cup('mem', 'book', tr('ความทรงจำ', 'Memories'), () => Desk.memorial())]
        : []),
      cup('room', 'pot', tr('จัดห้อง', 'Decorate'), room),
      ...(S.demo
        ? []
        : [
            cup('air', 'heat', tr('อุณหภูมิ', 'Room'), () => {
              open('');
              Air.sheet();
            }),
            ...(F.work.graves.length
              ? []
              : [
                  cup('rec', 'clock', tr('บันทึกงาน', 'Record'), () => {
                    open('');
                    Desk.record();
                  }),
                ]),
          ]),
      ...(S.hatched ? [cup('vet', 'cross', tr('สุขภาพ', 'Health'), vet)] : []),
      ...(kind() === 'perch' || F.birds.length > 1
        ? [cup('kin', 'pair', tr('ครอบครัว', 'Family'), () => Kin.sheet())]
        : []),
      cup('set', 'gear', tr('ตั้งค่า', 'Settings'), settings),
    ],
    heat: () => [
      {
        a: 'dial',
        html: `<div class="dial"><output id="hv"></output><div><input type="range" id="hs" min="36" max="39" step="0.1" value="${S.egg.dial}" aria-label="${tr(`อุณหภูมิตู้ฟัก`, `Incubator temperature`)}"></div><p><span>${tr(`เย็นไป`, `Too cold`)}</span><span>${tr(`37.5° พอดี`, `37.5° is ideal`)}</span><span>${tr(`ร้อนไป`, `Too hot`)}</span></p></div>`,
      },
    ],
  };
  function open(n) {
    if (n && !free())
      return say(hand.on ? tr('วางนกคืนก่อนนะ', 'Put the bird back first') : tr('ทำทีละอย่างก่อนนะ', 'One thing at a time'));
    if (n === 'play' && B.mode.sleep > 0.5)
      return say(tr(`${nm()} หลับอยู่ ให้มันนอนก่อน`, `${nm()} is asleep. Let it rest`));
    if (n === 'heat' && candle) torch();
    tray = n;
    dock();
    if (!n) return UI.fade();
    fence();
    const f = S.bar.food,
      left = Math.max(0, 3 - (S.day.train || 0)),
      b = nm();
    if (n === 'food')
      UI.say(
        chick()
          ? ''
          : F.cage.food.left < 4
            ? tr(
                'ถ้วยอาหารว่าง เลือกเติมได้เลย จานหลักอยู่ท้องที่สุด',
                'The food cup is empty. Choose what to add. The main dish is the most filling',
              )
            : tr(
                `ในถ้วยยังมี${L.MENU[F.cage.food.id].th} ${b} เดินมากินเองเมื่อหิว`,
                `The cup still has food: ${lc(L.MENU[F.cage.food.id].th)}. ${b} eats when hungry`,
              ),
      );
    else if (n === 'clean')
      UI.say(
        S.bar.clean < 50
          ? tr(`ขน ${b} เริ่มเหนียว ได้เวลาอาบน้ำแล้ว`, `The feathers of ${b} are getting sticky. Time for a bath`)
          : tr('แตะกระดาษรองในฉากก็เปลี่ยนได้เหมือนกัน', 'You can also tap the floor paper in the scene to change it'),
      );
    else if (n === 'play')
      UI.say(
        left || S.demo
          ? tr(`วันนี้ฝึกทริคได้อีก ${S.demo ? 3 : left} รอบ`, `${plural(S.demo ? 3 : left, 'more training round')} today`)
          : tr(
              'วันนี้ฝึกครบแล้ว ปล่อยบินหรือสั่งทริคที่เป็นแล้วได้',
              'Training is done for today. Let it fly, or ask for a trick it knows',
            ),
      );
    else if (n === 'more') UI.say('');
    UI.hold();
  }
  function dock() {
    const back = cup('back', 'back', tr('กลับ', 'Back'), () => open(''), { cls: 'back' });
    if (!S.begun)
      return UI.cups([{ a: 'begin', th: tr('รับไข่มาเลี้ยง', 'Adopt the egg'), fn: begin, cls: 'wide' }], 'col');
    if (afar || proud) return UI.cups([]);
    if (hatching)
      return UI.cups([
        cup(
          'hush',
          'pair',
          tr('อยู่ข้างๆ มันนะ', 'Stay close'),
          () => {
            Sound.talk('beg', { rate: 1.5, cut: 5200, who: S.id });
            buzz(8);
          },
          { cls: 'hub' },
        ),
      ]);
    if (Trick.on())
      return UI.cups([
        cup('stop', 'stop', tr('พอแค่นี้', 'Stop here'), () => Trick.stop()),
        cup('click', 'click', tr('คลิก!', 'Click!'), () => Trick.click(), { cls: 'hub go2', sub: Trick.dots() }),
        { a: 'pad', html: '<span class="cup"></span>' },
      ]);
    if (Mind.M.inPool || (Mind.M.job === 'bath' && Mind.where() === 'bath' && !Mind.air()))
      return UI.cups([
        cup('home', 'branch', tr('กลับคอน', 'To perch'), () => Mind.home()),
        cup('splash', 'mist', tr('สาดน้ำ', 'Splash'), () => Mind.sprinkle(), {
          cls: 'hub',
          c: 'water',
          v: S.bar.clean / 100,
        }),
        cup('tap', 'drop', flow > 0 ? tr('ปิดก๊อก', 'Tap off') : tr('เปิดก๊อก', 'Tap on'), faucet),
      ]);
    if (Mind.on() && !seq && !tray)
      return UI.cups([
        cup('home', 'branch', tr('กลับคอน', 'To perch'), () => {
          zoom(false);
          Mind.home();
        }),
        cup('recall', 'hand', tr('เรียกมาที่มือ', 'Call to hand'), () => Mind.recall(), {
          cls: 'hub',
          c: 'heart',
          v: S.tricks.recall / 100,
        }),
        ...(Mind.where() === 'tree' && !wide
          ? [cup('leaf', 'mist', tr('พ่นใบไม้', 'Mist leaves'), spray, { off: Mind.air() })]
          : []),
        cup(
          'wide',
          wide ? 'look' : 'wing',
          wide ? tr('เข้าไปใกล้', 'Closer') : tr('ดูทั้งกรง', 'Whole aviary'),
          () => zoom(!wide),
          { off: Mind.air() },
        ),
      ]);
    if (seq)
      return UI.cups(
        seq.show
          ? [
              seq.show === 'food'
                ? need('feed', 'bowl', tr('อิ่ม', 'Food'), null, 'food', 'grain', { cls: 'hub', low: false })
                : need('wash', 'nest', tr('สะอาด', 'Clean'), null, 'clean', 'water', { cls: 'hub', low: false }),
            ]
          : [],
      );
    if (held) return UI.cups([]);
    if (hand.on)
      return UI.cups([
        cup(
          'hand',
          'hand',
          hand.st === 'hold'
            ? chick()
              ? tr('วางในรัง', 'To the nest')
              : tr('วางคืนคอน', 'To the perch')
            : tr('รอมันก่อน', 'Wait for it'),
          offer,
          {
            cls: 'hub',
            c: 'heart',
            v: S.trust / 100,
            off: hand.st !== 'hold',
          },
        ),
      ]);
    if (kind() === 'egg' && ready())
      return UI.cups([cup('hatch', 'egg', tr('เฝ้าดูมันฟัก', 'Watch it hatch'), startHatch, { cls: 'hub go2' })]);
    if (tray === 'heat' && S.hatched) tray = '';
    if (!tray) return UI.cups(root());
    const l = TRAY[tray]();
    if (tray === 'heat') return UI.cups([...l, cup('ok', 'ok', tr('เสร็จ', 'Done'), heatDone, { cls: 'go2' })], 'heat');
    UI.cups(
      [back, ...l],
      l.length > 7 ? 'many' : l.length > 5 ? 'many n4' : l.length > 4 && innerWidth < 375 ? 'many n3' : '',
    );
  }
  $('tag').onclick = () => {
    if (seq) return;
    if (S.demo && S.hatched) tune();
    else book();
  };
  $('snd').onclick = () => {
    const v = !Sound.live;
    hear(Sound.power(v), v, true);
  };
  $('exit').onclick = () => {
    close();
    undemo();
  };
  $('flock').onclick = (e) => {
    const b = e.target.closest('button');
    if (b) select(+b.dataset.b);
  };
  function begin() {
    const g = F.guess;
    use(L.flock(L.fresh(now())));
    Work.setup(F, now());
    Sky.setup(F, now());
    Trip.setup(F, now());
    F.begun = true;
    F.guess = g;
    pip = false;
    place();
    hud();
    fit(false);
    say(tr('ตู้ฟักยังเย็นไป แตะปรับอุ่นก่อนเลย', 'The incubator is still cold. Start by warming it up'), 14);
    save();
  }

  // it starts somewhere else in the aviary, sees the player, calls and flies over
  function flyIn(t, after, fast) {
    const k = rnd(['tree', 'swing', 'stump']),
      q = W.sites[k];
    Mind.M.at = k;
    B.root.position.copy(q.to(...q.at.toArray()));
    B.root.rotation.y = q.yaw + q.face;
    W.fly = W.snap = true;
    W.focus = B.root.position.clone().add(V(0, 0.7, 0));
    say(t, 7);
    Mind.run('hello', [
      ...(fast
        ? [['wait', 0.3]]
        : [
            ['wait', 1.2],
            ['act', 'call', 1.0],
          ]),
      ['fly', 'home', {}],
      ['act', 'bob', fast ? 0.9 : 1.6],
      ...(fast ? [] : [['act', 'chirp', 0.8]]),
      ...(after ? [['do', after]] : []),
    ]);
    dock();
  }
  // a bird died in the meantime: say goodbye before anything else
  function mourn() {
    const d = !S.demo && F.birds.find((b) => b.dead);
    if (!d) return false;
    if (free() && !Desk.on() && !$('sheet').classList.contains('on')) {
      Mind.stop();
      hud();
      dock();
      Desk.farewell(d);
    }
    return true;
  }
  // the player returns: the greeting depends on trust and time away
  function greet() {
    if (mourn()) return;
    if (homecoming()) {
      L.visit(S, now());
      return;
    }
    if (S.empty) {
      hud();
      dock();
      say(read(), 10);
      save();
      return;
    }
    const v = L.visit(S, now()),
      n = nm();
    Mind.M.seek = Math.min(Mind.M.seek, 35 + Math.random() * 60);
    F.birds.forEach((b) => {
      b.last = Math.max(b.last, now());
    });
    hud();
    dock();
    Kin.row();
    if (S.hatched && S.low) {
      say(read(), 12);
      vet();
      save();
      return;
    }
    if (fader()) {
      say(read(), 12);
      save();
      return;
    }
    if (!S.hatched || S.sick || L.asleep(S, now())) {
      say(read(), 9);
      save();
      return;
    }
    const w =
      at === 'perch' ? L.wants(S, F.cage, now()).find((x) => x[1] > 0.3 && ['food', 'water'].includes(x[0])) : null;
    if (
      at === 'perch' &&
      G() >= 1 &&
      v.gap > 12 * 6e4 &&
      S.trust > 28 &&
      S.bar.energy > 25 &&
      !w &&
      !calm &&
      S.trust > 0 &&
      !(v.gap > 22 * H && S.trust < 90)
    ) {
      // perched somewhere else, it sees the player and flies over
      flyIn(tr(`${n} เห็นเราแล้ว บินมารับเลย!`, `${n} saw you and flew over to greet you!`));
      save();
      return;
    }
    if (w) {
      say(
        w[0] === 'food'
          ? tr(
              `ถ้วยอาหารว่าง ${n} หิวแล้ว แตะที่ถ้วยเพื่อเติม`,
              `The food cup is empty and ${n} is hungry. Tap the cup to fill it`,
            )
          : tr(
              `ถ้วยน้ำแห้ง ${n} หิวน้ำแล้ว แตะที่ถ้วยเพื่อเติม`,
              `The water cup is dry and ${n} is thirsty. Tap the cup to fill it`,
            ),
        9,
      );
      Mind.G[w[0] === 'food' ? 'askFood' : 'askWater']();
      save();
      return;
    }
    if (v.gap > 22 * H && S.trust < 90) {
      sulk = 40;
      say(
        tr(
          `${n} หันหลังให้ งอนที่หายไป ${dur(v.gap).split(' ').slice(0, 2).join(' ')}`,
          `${n} turns away, upset that you were gone for ${dur(v.gap).split(' ').slice(0, 2).join(' ')}`,
        ),
        8,
      );
      Mind.clear();
      Mind.M.rest = 14;
    } else if (chick()) {
      say(S.bar.food < 40 ? tr(`${n} ได้ยินเสียงแล้วอ้าปากรอเลย`, `${n} hears you and opens its beak, waiting`) : read(), 6);
      B.play('beg', 2);
    } else if (v.usual && S.trust > 25) {
      say(
        tr(
          `${n} มองมาทางนี้อยู่ก่อนแล้ว เหมือนรู้ว่าเราจะมา`,
          `${n} was already looking this way, as if it knew you were coming`,
        ),
        8,
      );
      B.play('chirp', 1);
    } else {
      const [t, a] =
        S.trust < 15
          ? [tr('ถอยไปนิดหนึ่ง แล้วมองเราเงียบๆ', 'steps back a little and watches you quietly'), 'scoot']
          : S.trust < 35
            ? [tr('เอียงคอมอง จำหน้าเราได้แล้ว', 'tilts its head and knows your face now'), 'tilt']
            : S.trust < 55
              ? [tr('ส่ายหางดีใจที่เรามา', 'wags its tail, glad you came'), 'wag']
              : S.trust < 75
                ? [tr('ร้องทัก แล้วเดินมาใกล้', 'calls hello and walks closer'), 'chirp']
                : [tr('กางปีกดีใจ แล้วก้มหัวให้เกา', 'spreads its wings with joy, then bows for a scratch'), 'flutter'];
      say(`${n} ${t}`, 7);
      B.play(a, 1.6);
    }
    save();
  }

  // ---------- Parts in other files: flight, tricks, family ----------
  const X = {
    W,
    B,
    L,
    say,
    run,
    note,
    esc,
    rnd,
    buzz,
    dur,
    now,
    tie,
    portrait,
    sheet,
    close,
    save,
    hud,
    dock,
    place,
    select,
    reload,
    free,
    homeX,
    holdOut,
    landed,
    gift,
    get S() {
      return S;
    },
    get F() {
      return F;
    },
    voice: (k, v) => voice(k, v),
    fit: () => fit(),
    at: () => at,
    idle: () => free() && !sc.on && B.mode.sleep < 0.4,
    busy: (v) => {
      held = v;
      dock();
    },
    solo: (v) => {
      if (solo !== v) {
        solo = v;
        place();
      }
    },
    alone: () => solo,
    taken: (k) => Kin.taken(k),
    tick: () => Sound.tick(),
    up: () => !!S && S.begun && B.root.visible,
    still: () => calm,
    stock,
    pointing: () => wide,
    reading: () => !!tray || $('sheet').classList.contains('on') || !!orb,
    whistle: () => Sound.whistle(),
    rattle: () => rattle(),
    wash: (dt) => {
      if (Math.random() < dt * 9) Sound.splash(0.35);
    },
    splashSound: (v) => Sound.splash(v),
    nibble: () => Sound.nibble(0.3),
    wide: (v) => zoom(v),
    job: () => Mind.M.job,
    onHand: () => hand.on,
    tone: (b) => tone(b),
    prompt: () => {
      chat = Math.min(chat, 0.35 + Math.random() * 0.6);
    },
    others,
    adv,
    pay: (n) => Desk.pay(n),
    rich: (n) => Desk.rich(n),
    vet: () => vet(),
    undemo: () => undemo(),
    settle: () => {
      if (hand.on || Mind.on()) {
        halt();
        at = '';
        place(true);
      }
      open('');
    },
    onClose: (f) => {
      onClose = f;
    },
    rejoin: () => {
      use(F);
      reload();
    },
    asking: () => asking > 0,
    fence: () => fence(),
    pluck: (k) => {
      if (!B.held) B.bring(W.token(k));
    },
    letgo: (hide) => {
      const m = B.release();
      if (!m) return;
      if (hide) {
        m.visible = false;
        m.parent.remove(m);
      } else W.drop(m);
    },
    sulky: () => sulk > 0,
    snap,
    towel,
    returned,
    nameOf: (id) => (F.birds.find((b) => b.id === id) || {}).name || tr('นก', 'Birdie'),
    plan: (m) => Album.plan(m),
    stay: () => Album.toggle(),
    storm: () => Air.storm(),
    setOff: (r) => {
      Work.brief(F, now());
      return Trip.leave(
        F,
        S,
        r,
        (t) => (F.room ? Sky.room(F.room, t).kind : ''),
        Math.random,
        F.room ? Sky.effect(F.room) : null,
      );
    },
    unview: () => (Mind.on() && W.sites[Mind.where()] ? W.view(Mind.where()) : place()),
    depart: (q) => {
      halt();
      at = '';
      place(true);
      afar = true;
      hud();
      say(tr(`${nm()} ${Trip.FEEL[q.feel]} แล้วบินออกไป`, `${nm()} ${Trip.FEEL[q.feel]} and flies out`), 6, true);
      Mind.depart(q.feel);
      dock();
    },
    gone: () => {
      Mind.stop();
      afar = false;
      B.root.visible = false;
    },
    back: (long) => {
      afar = false;
      grip = 0;
      elapse();
      place(true);
      fit();
      if (homecoming()) return;
      if (long || S.low || F.birds.some((b) => b.dead)) greet();
      else {
        hud();
        dock();
      }
    },
    crunch: () => Sound.crunch(),
    drip: () => Sound.drip(),
    flap: (v) => Sound.flap(v),
  };
  const Mind = makeMind(X),
    Trick = makeTrick(X),
    Kin = makeKin(X),
    Desk = makeDesk(X),
    Air = makeAir(X),
    Album = makeAlbum(X);

  // ---------- Running the game ----------
  let lt = 0,
    eye = 1,
    eyeOn = true,
    dim = 0,
    was = [0, 0],
    pip = false;
  const MILE = [
      [0.2, 'eyes', (n) => tr(`${n} ลืมตาแล้ว สิ่งแรกที่เห็นคือเรา`, `${n} opened its eyes. The first thing it sees is you`)],
      [
        0.42,
        'color',
        () =>
          tr('ขนสีแรกโผล่ที่ปีกแล้ว! ลองเดาสีทั้งตัวดูไหม', 'The first colour is showing on the wings! Can you guess the rest?'),
      ],
      [0.55, 'perch', (n) => tr(`${n} โตพอจะเกาะคอนแล้ว`, `${n} is big enough for the perch`)],
      [
        0.66,
        'c2',
        (n) =>
          tr(
            `ขนท้องของ ${n} ขึ้นครบแล้ว เห็นสีเพิ่มอีกส่วน`,
            `The belly feathers of ${n} are in. One more part of the colour is showing`,
          ),
      ],
      [
        0.74,
        'c3',
        () => tr('ขนอกขึ้นครบแล้ว เริ่มเดาสีออกหรือยัง', 'The breast feathers are in. Can you guess the colour yet?'),
      ],
      [0.83, 'c4', () => tr('แก้มมีสีแล้ว เหลือแค่ขนบนหัว', 'The cheeks have colour. Only the head is left')],
      [1, 'fly', (n) => tr(`ปีกของ ${n} แข็งแรงพอจะบินแล้ว`, `The wings of ${n} are strong enough to fly`)],
    ],
    BONDS = [
      [35, 'b35'],
      [55, 'b55'],
      [75, 'b75'],
      [92, 'b92'],
    ];
  function second() {
    if (unsaved() && clock > nag && S.begun && !S.demo && free()) {
      nag = clock + 120;
      say(
        tr(
          'เซฟไม่ได้ พื้นที่ของเบราว์เซอร์เต็มหรือถูกปิดไว้ ถ้าปิดเกม ความคืบหน้าจะหาย',
          'Cannot save. Browser storage is full or turned off. If you close the game, progress will be lost',
        ),
        14,
        true,
      );
    }
    if (pend) adopt();
    if (S.begun && !S.demo && !asking) {
      const had = S.moult.pins;
      elapse();
      if (mended) {
        mended = false;
        halt();
        close();
        fresh();
        fit();
        Desk.refresh();
        say(
          tr(
            'นาฬิกาเครื่องเคยเพี้ยน ย้อนเวลากลับให้แล้ว ทุกอย่างปลอดภัย',
            'The device clock was wrong for a while. Time has been put right and everything is safe',
          ),
          10,
          true,
        );
        save();
        return;
      }
      if (mourn()) return;
      if (!hatching && !seq) Kin.tick();
      Album.shelf();
      if (
        F.trip.news.length &&
        here() &&
        !S.low &&
        !tray &&
        !Desk.on() &&
        !sc.on &&
        !$('sheet').classList.contains('on')
      )
        Album.welcome();
      if (!had && S.moult.pins) {
        say(
          tr(
            `${nm()} เริ่มผลัดขน จะคันและหงุดหงิดง่ายราว 5 วัน เกาหัวช่วยได้มาก`,
            `${nm()} is starting to moult: itchy and grumpy for about 5 days. Head scratches help a lot`,
          ),
          10,
        );
        save();
      } else if (had && !S.moult.pins && !sc.on) {
        note('moult');
        say(tr(`${nm()} ผลัดขนครบชุดแล้ว`, `${nm()} finished moulting`), 8);
        save();
      }
      if (S.moult.pins > 0 && at === 'perch' && B.mode.sleep < 0.4 && Math.random() < 0.07) {
        const k = Bird.palette(S.skin);
        W.shed(
          B.root.position.clone().add(V((Math.random() - 0.5) * 0.6, 0.9, 0.5)),
          rnd([k.back, k.flank, k.prim, k.breast]),
        );
      }
    }
    if (sulk > 0) sulk -= 1;
    if (S.begun) {
      Kin.sync();
      Kin.row();
      if (at === 'perch' && shot !== vw() && here() && !sc.on) place();
    } // another bird in the scene: the camera backs up to show them all
    if (S.hatched && !hatching && !seq) {
      if (kind() !== at && !hand.on && !Mind.on()) {
        if (kind() === 'perch' && !S.came && !S.log.some((l) => l[1] === 'perch') && !S.demo) {
          F.cage = L.cage(now());
        }
        place();
      } else look();
      if (!S.demo) {
        const g = G();
        if (!S.came)
          for (const [x, id, f] of MILE)
            if (g >= x && note(id)) {
              say(f(nm()), 9);
              W.spark(B.headWorld(), 10);
              save();
            }
        if (
          !S.came &&
          g >= L.FULL &&
          !S.log.some((l) => l[1] === 'c5') &&
          here() &&
          at === 'perch' &&
          !sc.on &&
          !tray &&
          B.mode.sleep < 0.4 &&
          !$('sheet').classList.contains('on')
        )
          reveal();
        for (const [x, id] of BONDS)
          if (S.trust >= x && note(id)) {
            say(
              `${nm()} ${{ b35: tr('เริ่มไว้ใจเราแล้ว', 'is starting to trust you'), b55: tr('นับเราเป็นเพื่อนแล้ว', 'sees you as a friend'), b75: tr('สนิทกับเราแล้ว', 'is close to you now'), b92: tr('เลือกเราเป็นคู่ใจ', 'chose you as its soulmate') }[id]}`,
              9,
            );
            W.spark(B.headWorld(), 14);
            save();
          }
      }
    } else if (S.begun && at === 'egg' && ready() && !hatching && !pip) {
      pip = true;
      if (candle) torch();
      W.egg.paint(0.16);
      say(read(), 9);
    }
    if (S.up && S.up < now()) S.up = 0;
    hud();
    if (!hatching) dock();
  }
  function step(dt) {
    clock += dt;
    sec += dt;
    quiet -= dt;
    UI.tick(dt);
    if (sec > 1) {
      sec = 0;
      second();
    }
    if (quiet < 0 && !tray) say(read(), 6);
    const m = B.mode,
      nap =
        S.begun &&
        S.hatched &&
        !hatching &&
        (doze ||
          (L.asleep(S, now()) && !hand.on && !seq && !S.demo && !held && !Mind.on() && !Trick.busy()) ||
          (Mind.doze() && !sc.on)),
      k = Math.min(1, dt * 1.1);
    m.tuck = doze || Mind.doze() ? 0 : 1;
    m.sleep += ((nap ? 1 : 0) - m.sleep) * k;
    m.sick += ((S.sick ? 1 : 0) - m.sick) * k;
    m.sulk += ((sulk > 0 ? 1 : 0) - m.sulk) * Math.min(1, dt * 1.6);
    m.trust = S.trust;
    m.busy = !!seq || sc.on || held || Trick.busy() || hand.st === 'ask' || hand.st === 'hop';
    if (wake) {
      wake.t += dt;
      if (wake.t > 1.1) {
        wake = null;
        S.up = now() + 12 * 6e4;
        const hungry = peckish();
        if (!S.demo && !hungry) {
          L.bond(S, 'care', -0.8);
          L.add(S, { mood: -9, energy: -4 });
        }
        say(
          hungry
            ? tr(`${nm()} ตื่นแล้ว หิวอยู่พอดี`, `${nm()} is awake, and hungry`)
            : tr(`${nm()} ตื่นแล้ว แต่ขมวดหน้าใส่`, `${nm()} is awake, but frowns at you`),
          6,
        );
        B.play('shake', 1.1);
        save();
      }
    }
    eye -= dt;
    if (!sc.on && !seq && !held && !Trick.busy() && !Mind.air() && hand.st !== 'ask') {
      if (eye < 0) {
        eyeOn = Math.random() < 0.4 + S.trust * 0.005 + 0.15 * self.cling;
        eye = eyeOn ? 2 + Math.random() * 3.5 : 1.4 + Math.random() * 3.5;
        if (eyeOn) B.oneEye = Math.random() < 0.6 ? (Math.random() < 0.5 ? -1 : 1) : 0;
      }
      B.gaze = eyeOn && m.bliss < 0.1 ? W.cam.position.clone() : null;
    }
    peep -= dt;
    if (peep < 0 && B.root.visible) {
      if (B.act && (B.act.n === 'pump' || B.act.n === 'beg')) {
        peep = 0.4 + Math.random() * 0.5;
        voice('beg');
      } else if (S.hatched && m.sleep < 0.3 && S.bar.mood < 35) {
        peep = 5 + Math.random() * 8;
        voice('callus');
      } else peep = 0.3;
    }
    chat -= dt;
    if (chat < 0) chat = chatter();
    if (wide && !Mind.on()) wide = false;
    W.sunTo = B.root.visible && at === 'perch' ? B.root.position.clone().add(V(0, 0.8, 0)) : null;
    if (flow > 0 && (flow -= dt) <= 0) {
      W.pour(false);
      dock();
    }
    if (proud && !seq && !B.act && (pose -= dt) < 0) {
      pose = 3.5 + Math.random() * 3;
      B.play(rnd(['stretch', 'tilt', 'chirp', 'bob', 'wag']), 1.8);
    }
    rub(dt);
    handStep(dt);
    runSeq(dt);
    Mind.step(dt, free() || afar, sc.on && !sc.body);
    Trick.step(dt);
    Air.step(dt);
    if (B.root.visible) B.update(dt, clock);
    if (tail) tail();
    drizzle(dt);
    Kin.step(dt, clock);
    if (at === 'egg') {
      if (spin > 0.001) {
        const d = Math.min(spin, dt * 3.2);
        spin -= d;
        W.egg.whole.rotation.y -= d;
      }
      if (candle) {
        torchT += dt;
        if (((torchT * 12) | 0) !== was[0]) {
          was[0] = (torchT * 12) | 0;
          W.egg.candle(L.eggP(S, now()), clock);
        }
        if (torchT > 30) torch();
      } else if (!hatching && !roll) {
        const p = L.eggP(S, now()),
          j = p > 0.8 ? Math.max(0, Math.sin(clock * 1.1)) ** 24 : 0;
        W.egg.g.rotation.z = 1.36 + Math.sin(clock * 30) * 0.02 * j;
      }
    }
    dim += ((candle ? 1 : 0) - dim) * Math.min(1, dt * 4);
    W.halo.material.opacity = dim * (0.5 + Math.sin(clock * 3) * 0.04);
    lt -= dt;
    const key = dim + m.sleep;
    if (lt < 0 || Math.abs(key - was[1]) > 0.015) {
      lt = 5;
      was[1] = key;
      W.light(L.hourOf(now()), { dim, cosy: m.sleep });
    }
    W.heat(
      (at === 'egg' ? 1.7 : at === 'nest' ? 2.6 * (1 - 0.75 * smooth(0.2, 0.5, G())) : S.demo ? 0 : 0.13 * Air.warm()) *
        (1 - dim),
    );
    if (at === 'egg') W.dial(S.egg.hum);
    W.update(dt, clock);
  }
  // if the device cannot keep up, lower the resolution step by step
  let last = 0,
    slow = 0,
    dpr = Math.min(window.devicePixelRatio || 1, 2);
  // the bird's space is the whole screen between the name and the cups. When a sheet opens, the camera moves so that all of the bird stays visible
  function fit(cut = true) {
    const sh = $('sheet'),
      on = sh.classList.contains('on'),
      side = on && innerWidth >= 860 && innerHeight >= 480,
      go = S && S.begun,
      h = $('hero'),
      top = go
        ? Math.max(
            $('snd').getBoundingClientRect().bottom,
            $('flock').getBoundingClientRect().bottom,
            $('air').getBoundingClientRect().bottom,
          ) + 2
        : h.offsetTop + h.offsetHeight;
    document.body.classList.toggle('side', side);
    W.inset = proud
      ? [18, $('coat').hidden ? 96 : $('coat').offsetHeight + 14, 0]
      : [
          top,
          on && !side
            ? sh.offsetHeight + 4
            : go
              ? (innerHeight <= 520 ? 86 : 118) + parseFloat(getComputedStyle($('dock')).paddingBottom) - 10
              : $('dock').offsetHeight + 34,
          side ? sh.offsetWidth : 0,
        ];
    if (cut) W.resize(innerWidth, innerHeight, dpr);
    else W.aim();
  }
  addEventListener('resize', () => fit());
  fit();
  setTimeout(() => ear());
  // the speaker button always shows whether sound is on, and says why if nothing is heard
  const ear = () => {
    const v = Sound.live,
      e = $('snd');
    e.classList.toggle('on', v);
    e.setAttribute('aria-pressed', v);
    e.setAttribute('aria-label', v ? tr('ปิดเสียง', 'Turn off sound') : tr('เปิดเสียง', 'Turn on sound'));
    e.querySelector('use').setAttribute('href', v ? '#i-snd' : '#i-mute');
  };
  async function hear(job, v, bird) {
    ear();
    if (v && !Sound.clips && bird) say(tr('กำลังเปิดเสียง', 'Turning on sound'), 4);
    const ok = await job;
    if (Sound.live !== v && v) return;
    if (!v) return say(Sound.live ? tr('ปิดเสียงนี้แล้ว', 'This sound is off') : tr('ปิดเสียงแล้ว', 'Sound is off'), 4);
    if (!ok) {
      const no = Sound.err;
      Sound.power(false);
      ear();
      return say(
        no
          ? tr(
              'โหลดเสียงนกไม่สำเร็จ เช็กอินเทอร์เน็ตแล้วแตะลำโพงอีกครั้ง',
              'The bird calls did not load. Check your internet connection and tap the speaker again',
            )
          : tr('เครื่องยังไม่ยอมเล่นเสียง แตะลำโพงอีกครั้ง', 'The device did not allow sound yet. Tap the speaker again'),
        10,
      );
    }
    if (!Sound.on.bird || !bird) return say(tr('เปิดเสียงแล้ว', 'Sound is on'), 4);
    Sound.talk('happy', { vol: 1.1, who: 'hello' });
    chat = 4;
    say(
      !S || !S.hatched
        ? tr(
            'นี่คือเสียงกรีนชีคจริง ไข่จะเริ่มส่งเสียงตอนใกล้ฟัก',
            'This is a real green-cheek call. The egg starts to cheep just before it hatches',
          )
        : B.mode.sleep > 0.5
          ? tr(
              `นี่คือเสียงกรีนชีคจริง ตอนนี้ ${nm()} หลับอยู่ จะร้องอีกทีตอนเช้า`,
              `This is a real green-cheek call. ${nm()} is asleep now and will call again in the morning`,
            )
          : tr(
              'นี่คือเสียงกรีนชีคจริง ถ้ายังไม่ได้ยิน เพิ่มเสียงสื่อของเครื่อง',
              'This is a real green-cheek call. If you hear nothing, turn up the media volume',
            ),
      10,
    );
  }
  Sound.day = () => !L.isNight(now());
  // Green-cheeks are talkative: awake they chirp now and then, in flight they call, near hatching muffled cheeps come from the shell, and asleep they are silent
  let chat = 3;
  function chatter() {
    const r = Math.random,
      m = B.mode;
    if (!Sound.live || !S || !S.begun || S.empty || Desk.on()) return 1.5;
    if (!S.hatched) {
      const p = L.eggP(S, now()),
        up = hatching ? 1 : p >= 1 ? 0.55 : p > 0.85 ? 0.3 : 0;
      if (up) Sound.talk('beg', { rate: 1.5, vol: up * 1.15, cut: hatching ? 5200 : 3000, who: S.id });
      return hatching ? 0.9 + r() * 1.3 : 3.5 + r() * 5;
    }
    if (m.sleep > 0.4) return 3;
    if (B.held) return 2;
    if (Mind.air()) {
      voice('fly', 0.85);
      return 1.6 + r() * 1.8;
    }
    if (seq || S.sick) return 3;
    if (m.bliss > 0.3) {
      voice('soft', 0.9);
      return 2.5 + r() * 4;
    }
    const j = Mind.M.job,
      b = S.bar;
    if (j === 'bath') {
      voice(Mind.M.inPool ? 'happy' : 'idle', 0.9);
      return 2 + r() * 3;
    }
    if (j === 'eat' || j === 'drink') {
      voice('soft', 0.8);
      return 5 + r() * 6;
    }
    if (hand.on) {
      voice(r() < 0.5 ? 'soft' : 'idle', 0.85);
      return 4 + r() * 5;
    }
    const h = L.hourOf(now());
    if (!B.act && !m.busy && r() < 0.5) B.play('chirp', 0.8);
    else
      voice(
        b.mood < 40
          ? 'callus'
          : (h > 19 || b.energy < 30) && r() < 0.6
            ? 'soft'
            : b.mood > 72 && r() < 0.45
              ? 'happy'
              : 'idle',
        0.85,
      );
    return (4 + r() * 6) * (h < 9 || h > 17 ? 0.75 : 1) * (b.mood < 35 ? 0.7 : 1);
  }
  // Calls match pose and mood. Each bird has its own pitch. Chicks use the same calls, made smaller
  const VOICE = {
      call: 'callus',
      beg: 'beg',
      pump: 'beg',
      flutter: 'happy',
      bob: 'happy',
      wag: 'idle',
      nuzzle: 'soft',
      cuddle: 'soft',
      nip: 'upset',
      guard: 'upset',
      startle: 'startle',
      alert: 'idle',
    },
    FOLEY = {
      shake: (d) => Sound.ruffle(Math.min(d, 1.3)),
      grind: (d) => Sound.grind(d),
      preen: (d) => Sound.nibble(d),
      preenChest: (d) => Sound.nibble(d),
      preenTail: (d) => Sound.nibble(d),
    };
  const tone = (b) => 0.95 + (((b.seed || 0) % 100) / 100) * 0.11,
    voice = (k, vol = 1) => {
      if (!k || !S) return 0;
      const d = Sound.talk(k, {
        who: S.id,
        tone: tone(S),
        ...(S.hatched && chick() ? { rate: 1.32, vol: vol * 0.7 } : { vol }),
      });
      if (d) {
        B.sing = d;
        Kin.heard(S.id, k, d);
      }
      return d;
    };
  B.onplay = (n, d) => {
    if (FOLEY[n]) FOLEY[n](d);
    voice(n === 'chirp' && S ? (S.trust < 30 ? 'soft' : S.bar.mood > 65 ? 'happy' : 'idle') : VOICE[n]);
  };
  B.onstep = () => Sound.step();
  let peep = 0;
  // Drawing pace: the bird never stops moving, but only as many frames are drawn as the eye needs. 60 a second when it acts, walks, flies or is touched, 30 when calm, 20 when another program is in use
  // the game may run inside a frame on claude.ai, so a mouse moving over it counts as watching even without focus
  let seen = 0,
    brisk = 0,
    due = 0;
  for (const n of ['pointerdown', 'pointermove', 'wheel', 'keydown'])
    addEventListener(
      n,
      (e) => {
        seen = performance.now();
        if (n !== 'pointermove' || e.buttons) brisk = seen + 3000;
      },
      { capture: true, passive: true },
    );
  const pace = (t) =>
    !document.hasFocus() && t - seen > 15000
      ? 20
      : t < brisk ||
          Mind.air() ||
          hand.on ||
          held ||
          seq ||
          hatching ||
          proud ||
          flow > 0 ||
          Trick.busy() ||
          Mind.M.inPool ||
          B.act ||
          B.pace
        ? 60
        : 30;
  function frame(t) {
    requestAnimationFrame(frame);
    if (document.hidden || Desk.on()) {
      last = t;
      return;
    }
    const gap = 1 / pace(t),
      raw = (t - last) / 1000;
    if (t < due - 4) return;
    due = Math.max(due, t - gap * 1000) + gap * 1000;
    last = t;
    const dt = clamp(raw, 0.001, 0.05);
    step(dt);
    W.render();
    slow = raw > gap * 1.8 && raw < 0.3 ? slow + 1 : Math.max(0, slow - 0.6);
    if (slow > 70) {
      slow = 0;
      if (dpr > 1) {
        dpr = Math.max(1, dpr - 0.35);
        fit();
      } else if (B.den > 0.55) {
        B.den = 0.5;
        B.look = {};
        look();
      } else slow = -1e9;
    }
  }

  // open the curtain when the images for this time of day are complete. On a very slow connection open anyway and let them follow
  let open1 = false;
  async function curtain() {
    if (open1) return;
    open1 = true;
    const all = Promise.all(K.jobs),
      slow = setTimeout(() => {
        $('bootmsg').textContent = tr(
          'กำลังโหลดภาพเรือนกระจก เน็ตช้านิดหนึ่ง',
          'Loading the greenhouse. The connection is a little slow',
        );
      }, 5000);
    await Promise.race([all, new Promise((r) => setTimeout(r, 25000))]);
    clearTimeout(slow);
    W.relight();
    W.prime();
    W.render();
    $('boot').classList.add('gone');
    if (K.hub.bad.length)
      say(
        tr(
          'โหลดภาพบางส่วนไม่สำเร็จ เช็กอินเทอร์เน็ตแล้วเปิดเกมใหม่',
          'Some pictures did not load. Check your internet connection and open the game again',
        ),
        12,
      );
  }
  function start(st) {
    halt();
    mine = pend = null;
    use(st ? L.upgrade(st, now()) : L.flock(L.fresh(now())));
    {
      const h = local.get();
      if (h && h.saved !== F.saved) L.know(F, h.saved);
    }
    if (!st) F.guess = cloud.st !== 'ok' && cloud.st !== 'none';
    Work.setup(F, now());
    Sky.setup(F, now());
    Trip.setup(F, now());
    if (S.begun) elapse();
    at = '';
    pip = false;
    place(true);
    lt = 0;
    W.light(L.hourOf(now()));
    curtain();
    if (S.begun) Desk.resume() || greet();
    else {
      hud();
      UI.say('');
      quiet = 1e9;
    }
    fit();
    if (!live) {
      live = true;
      if (!window.__test)
        requestAnimationFrame((t) => {
          last = t;
          frame(t);
        });
    }
  }
  // an older save from the account always wins if this device started before knowing about it
  // A local save so old that the bird should have died: check the account first, because another device may care for it every day. This avoids a false farewell
  const gone = (f) => {
    try {
      const c = L.upgrade(JSON.parse(JSON.stringify(f)), now()),
        t = now();
      L.tide(c, t);
      Work.brief(c, t);
      c.birds.forEach((b) => L.advance(b, t, c.cage, c.room ? Sky.effect(c.room) : null));
      return c.birds.some((b) => b.dead);
    } catch {
      return false;
    }
  };
  function boot(d) {
    const a = [d && d.s, local.get()]
        .filter((x) => x && (x.v === 1 || x.v === 2) && x.begun)
        .sort((x, y) => y.saved - x.saved)[0],
      seen = a ? a.saved || 0 : 0;
    if (a && !(window.claude && window.claude.use && gone(a))) start(a); // compare with the time of the real save, not the time it was opened
    pull().then((r) => {
      const cur = mine || F || a;
      if (r && (r.v === 1 || r.v === 2) && r.begun && (!cur || !cur.begun || cur.guess || r.saved > seen)) {
        close();
        start(r);
        return watch();
      }
      if (!F) start(a || null);
      const me = mine || F;
      if (cloud.doc) {
        delete me.guess;
        if (r) L.know(me, r.saved);
        if (me.begun) push();
        watch();
      }
    });
    setTimeout(() => {
      if (!S) start(a || null);
    }, 10000);
  }
  // back on this page: if another device has cared for it, use the newer save
  async function sync() {
    const x = late();
    if (x) arrive(x);
    if (!cloud.doc || !(mine || F)) return !!x;
    try {
      const s = await Promise.race([
          cloud.doc.get(),
          new Promise((_, no) => setTimeout(() => no(new Error('slow')), 5000)),
        ]),
        d = s.exists ? s.data() : null;
      if (d && d.json && L.foreign(mine || F, d.saved)) {
        arrive(JSON.parse(d.json));
        return true;
      }
    } catch {}
    return !!x;
  }
  addEventListener('storage', (e) => {
    if (e.key === KEY && S) {
      const x = late();
      if (x) arrive(x);
    }
  });
  let changed = 0;
  document.addEventListener('visibilitychange', async () => {
    if (!S) return;
    if (document.hidden) {
      if (!S.demo && S.begun && !pend && !late()) local.set(F);
      if ((mine || F).saved !== changed) {
        changed = (mine || F).saved;
        clearTimeout(cloud.timer);
        push(true);
      }
      return;
    }
    asking++;
    try {
      await sync();
    } finally {
      asking--;
    } // while asking, do not yet count the time missed by the old save
    if (Desk.on()) return Desk.tick();
    if (S.begun && !S.demo && !proud && now() - S.last > 20 * 6e4) {
      elapse();
      greet();
    }
  });
  setInterval(() => {
    if (S && S.begun && !document.hidden && !S.demo && !Desk.on() && !pend && !asking) {
      const x = late();
      if (x) return arrive(x);
      F.birds.forEach((b) => {
        b.last = Math.max(b.last, now());
      });
      local.set(F);
    }
  }, 60000);
  if (window.__test)
    window.__gc = {
      step,
      pace,
      roll: () => {
        last = seen = performance.now();
        requestAnimationFrame(frame);
      },
      get sharp() {
        return dpr;
      },
      L,
      W,
      B,
      start,
      demo,
      undemo,
      feed,
      offer,
      wash,
      vet,
      room,
      book,
      settings,
      heat,
      menu,
      torch,
      startHatch,
      close,
      tune,
      hud,
      dock,
      open,
      fit,
      hand,
      sc,
      get S() {
        return S;
      },
      set S(v) {
        S = v;
      },
      set skew(v) {
        skew = v;
      },
      get seq() {
        return seq;
      },
      place,
      second,
      now,
      sync,
      save,
      Mind,
      Trick,
      Kin,
      select,
      read,
      serve,
      refill,
      paper,
      zoom,
      poke,
      Desk,
      Air,
      Album,
      towel,
      get wide() {
        return wide;
      },
      get F() {
        return F;
      },
    };
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => ({ s: JSON.parse(JSON.stringify(mine || F)) }));
  if (hot && hot.ready) hot.ready(boot);
  else boot((hot && hot.data) || {});
}
