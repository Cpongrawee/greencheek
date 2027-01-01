/* demo.js: builds a ready-made save for demo.html and opens the game with it.
   The save goes to its own storage key, and index.html?demo reads only that key. */
'use strict';
(() => {
  const L = Life,
    MIN = 6e4,
    now = () => Date.now(),
    SEEN = ['eyes', 'color', 'perch', 'c2', 'c3', 'c4', 'c5', 'fly'];

  function setUp(birds, n) {
    birds.begun = true;
    birds.saved = n;
    L.upgrade(birds, n);
    Work.setup(birds, n);
    birds.cage = L.cage(n);
    Sky.setup(birds, n);
    Trip.setup(birds, n);
    return birds;
  }

  // One bird of this age in days. It stays awake for 6 hours, so the demo also works at night
  function home(age, { coins = 100, trust = 70, ...needs } = {}) {
    const n = now(),
      home = L.flock(L.fresh(n - 3 * L.DAY - age * L.DAY)),
      bird = home.birds[0];
    Object.assign(bird, {
      name: tr('มะม่วง', 'Mango'),
      hatched: n - age * L.DAY,
      at: n,
      last: n,
      up: n + 6 * L.H,
      trust,
      peak: trust,
      log: age > 7 ? SEEN.map((k) => [n, k]) : [],
    });
    Object.assign(bird.bar, { food: 70, water: 75, energy: 90, mood: 75, fun: 60, clean: 85, ...needs });
    setUp(home, n);
    bird.menu = { plate: n, greens: n, fruit: n }; // it has eaten well lately
    home.work.coins = coins;
    return home;
  }

  // An adult that will soon do something by itself: 'leaf' brings a leaf, 'climb' climbs the rope
  function grown(seek) {
    const h = home(30),
      bird = h.birds[0],
      born = L.inborn(bird);
    bird.persona = { from: now(), bold: 0.6 - born.bold, busy: 0.6 - born.busy, cling: 0.6 - born.cling };
    bird.moult.next = now() + 30 * L.DAY;
    h.decor.toy = bird.decor.toy = 1;
    if (seek) bird.seek = seek;
    return h;
  }

  function hungry() {
    const h = home(30, { food: 25 });
    h.cage.food = { id: 'plate', left: 100, at: now() };
    return h;
  }

  function egg() {
    const n = now(),
      h = setUp(L.flock(L.fresh(n - 3 * L.DAY - MIN)), n);
    h.work.coins = 100;
    return h;
  }

  // A work session with one minute left. The bird is on a trip and comes home when it ends
  function onTrip() {
    const h = home(22),
      bird = h.birds[0],
      n = now();
    bird.trips.n = 26;
    h.trip.owed = 9; // a seed is certain this time
    h.work.run = {
      kind: 'focus',
      at: n - 29 * MIN,
      end: n + MIN,
      label: tr('ตัวอย่าง', 'Demo'),
      trips: [{ i: 0, b: bird.id, to: 'river', seed: Math.floor(Math.random() * 1e9), storm: 0, sky: 0, feel: 'hot' }],
    };
    return h;
  }

  function collection() {
    const h = home(40),
      T = h.trip,
      bird = h.birds[0],
      n = now(),
      all = Object.entries(Trip.FINDS).flatMap(([place, finds]) => finds.map((f) => [place, f[0]]));
    bird.trips.n = T.n = 120;
    T.who[bird.id] = [bird.name, bird.skin, bird.seed];
    all.forEach(([, id], i) => {
      if (i % 6 !== 5) T.got[id] = [n - (70 - i) * 5 * L.H, 1 + (i % 3), bird.id];
    });
    all
      .filter((x, i) => i % 3 === 1)
      .slice(-18)
      .forEach(([place, id], i) => T.rows.push([n - (18 - i) * 7 * L.H, bird.id, place, i % 2, i % 5, id, 1.3, 0]));
    T.show = ['jay', 'clover4', 'key'].filter((k) => T.got[k]);
    Object.keys(Trip.PLANTS)
      .slice(0, 7)
      .forEach((k, i) => T.plants.push([k, n - (i < 5 ? 9 : 8 - i) * L.DAY]));
    T.seeds = ['orchid', 'hib'];
    return h;
  }

  function snow() {
    const h = home(12, { coins: 200 }),
      day = Sky.day(now());
    h.room.since = now() - 20 * L.DAY;
    h.room.pin = { [day - 1]: 'snow', [day]: 'snow', [day + 1]: 'snow', [day + 2]: 'cool' };
    return h;
  }

  const LIST = [
    [
      tr('นกโตที่ไว้ใจคุณ', 'A grown bird that trusts you'),
      tr('เกาหัว เติมอาหาร ปล่อยบิน หรือพาไปอาบน้ำ', 'Scratch its head, feed it, let it fly or give it a bath'),
      () => grown(),
    ],
    [
      tr('ไข่ที่กำลังจะฟัก', 'An egg about to hatch'),
      tr('เฝ้าดูมันฟัก แล้วตั้งชื่อ', 'Watch it hatch, then give the chick a name'),
      egg,
    ],
    [
      tr('ลูกนกอายุ 2 วัน', 'A two-day-old chick'),
      tr('ลองป้อนด้วยหลอดและอุ้ม', 'Feed it with a syringe and hold it in your palm'),
      () => home(2.1, { food: 35 }),
    ],
    [
      tr('นกกำลังหิว', 'A hungry bird'),
      tr('รอไม่กี่วินาที มันจะเดินไปกินเอง', 'Wait a few seconds and it walks over to eat'),
      hungry,
    ],
    [
      tr('นกคาบใบไม้มาให้', 'A bird with a present'),
      tr('รอราวหนึ่งนาที แล้วแตะปุ่มขึ้นมือเพื่อรับ', 'Wait about a minute, then tap the hand button to take it'),
      () => grown('leaf'),
    ],
    [
      tr('นกปีนเชือก', 'A bird that climbs'),
      tr('รอราวหนึ่งนาที มันใช้ปากเกี่ยวแล้วดึงตัวขึ้น', 'Wait about a minute. It pulls itself up with its beak'),
      () => grown('climb'),
    ],
    [
      tr('รอบทำงานที่เหลือ 1 นาที', 'One minute left to work'),
      tr('รอระฆัง แล้วดูว่านกคาบอะไรกลับมา', 'Wait for the bell, then see what the bird brings home'),
      onTrip,
    ],
    [
      tr('วันหิมะตก', 'A snowy day'),
      tr('ห้องกำลังเย็น แตะป้ายอุณหภูมิเพื่อปรับ', 'The room is getting cold. Tap the temperature to adjust it'),
      snow,
    ],
    [
      tr('สมุดสะสมที่เกือบเต็ม', 'A nearly full collection'),
      tr('แตะ อื่นๆ แล้วเลือก ของสะสม', 'Tap More, then Finds'),
      collection,
    ],
  ];

  LIST.forEach(([title, text, build]) => {
    const b = document.createElement('button'),
      h = document.createElement('b'),
      s = document.createElement('small');
    h.textContent = title;
    s.textContent = text;
    b.append(h, s);
    b.onclick = () => {
      localStorage.setItem('greencheek-demo', JSON.stringify(build()));
      location.href = 'index.html?demo';
    };
    document.getElementById('list').append(b);
  });
  localize();
})();
