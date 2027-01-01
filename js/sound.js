/* sound.js: real bird calls, greenhouse sounds and quiet music
   The calls are cut from a recording of wild green-cheeks in Bolivia by Sjoerd Mayer, XC2202 on xeno-canto.org, CC BY-NC-SA 3.0 (see test/cut_calls.py)
   Wind, water drops and music are synthesized live */
'use strict';
const Sound = (() => {
  // each sound is [start, length] in seconds in the file, by type of call. All come from one real flock
  const CALLS = {
    file: 'audio/calls.mp3',
    chip: [
      [0.1, 0.22],
      [0.45, 0.14],
      [0.72, 0.17],
      [1.02, 0.17],
      [1.32, 0.24],
      [1.69, 0.28],
      [2.1, 0.23],
      [2.46, 0.23],
      [2.82, 0.25],
      [3.2, 0.27],
    ], // single chirp
    kree: [
      [3.6, 0.33],
      [4.06, 0.36],
      [4.55, 0.34],
      [5.02, 0.33],
      [5.48, 0.24],
      [5.85, 0.37],
      [6.35, 0.39],
      [6.87, 0.26],
      [7.26, 0.38],
      [7.77, 0.34],
      [8.24, 0.31],
    ], // rolling call to find each other
    tsiu: [
      [8.68, 0.19],
      [9.0, 0.23],
      [9.36, 0.26],
      [9.75, 0.45],
      [10.33, 0.3],
    ], // short and high: interested or happy
    whee: [
      [10.76, 0.55],
      [11.44, 0.49],
      [12.06, 0.4],
      [12.59, 0.33],
    ], // long whistle
    chat: [
      [13.05, 0.73],
      [13.91, 1.41],
      [15.45, 1.13],
      [16.71, 0.67],
      [17.51, 1.28],
      [18.92, 0.61],
      [19.66, 0.86],
      [20.65, 0.69],
      [21.47, 0.95],
      [22.55, 1.13],
      [23.81, 1.13],
      [25.07, 0.91],
      [26.11, 1.07],
      [27.31, 1.16],
      [28.6, 0.72],
    ], // chatter in phrases
    loud: [
      [29.45, 1.15],
      [30.73, 1.02],
      [31.88, 0.81],
      [32.82, 0.79],
      [33.74, 0.85],
      [34.72, 0.45],
      [35.3, 0.55],
    ], // loud, when excited or flying
    krek: [
      [35.98, 0.38],
      [36.49, 0.25],
      [36.87, 0.23],
      [37.23, 0.18],
      [37.54, 0.17],
      [37.84, 0.17],
      [38.14, 0.24],
      [38.51, 0.29],
      [38.93, 0.27],
      [39.33, 0.3],
      [39.76, 0.3],
    ], // short and hoarse: startled or annoyed
    mumble: [
      [40.19, 0.77],
      [41.09, 0.52],
      [41.74, 0.49],
      [42.36, 0.78],
      [43.27, 0.75],
    ], // content mumbling
    far: [
      [44.15, 0.61],
      [44.89, 1.61],
      [46.63, 0.4],
      [47.16, 0.69],
      [47.98, 0.54],
      [48.65, 1.52],
    ], // a flock flying away
  };
  // phrases by mood: [weight, sound, pause in seconds, sound, ...], put together at random so they do not repeat
  const MOOD = {
      idle: [
        [3, 'chip'],
        [2.4, 'chip', 0.28, 'chip'],
        [1.2, 'chip', 0.2, 'chip', 0.42, 'chip'],
        [1.6, 'tsiu'],
        [1.4, 'mumble'],
        [1.3, 'chat'],
        [0.6, 'whee'],
        [0.9, 'chip', 0.16, 'tsiu'],
      ],
      happy: [
        [3, 'chat'],
        [1.6, 'tsiu', 0.1, 'chat'],
        [1.4, 'tsiu', 0.12, 'tsiu'],
        [1, 'chat', 0.28, 'whee'],
        [1, 'chip', 0.12, 'chip', 0.12, 'tsiu'],
      ],
      callus: [
        [2, 'kree'],
        [2, 'kree', 0.38, 'kree'],
        [1.2, 'kree', 0.34, 'kree', 0.34, 'kree'],
        [1, 'whee', 0.25, 'kree'],
        [0.8, 'chip', 0.2, 'kree'],
      ],
      answer: [
        [2, 'whee'],
        [1.5, 'kree', 0.12, 'tsiu'],
        [1.5, 'tsiu', 0.14, 'tsiu'],
        [1.2, 'kree'],
        [1, 'chat'],
      ],
      soft: [
        [3, 'mumble'],
        [2, 'chip'],
        [1, 'mumble', 0.45, 'chip'],
        [0.7, 'chip', 0.5, 'mumble'],
      ],
      excited: [
        [2, 'loud'],
        [1, 'krek', 0.06, 'krek', 0.06, 'loud'],
        [1.4, 'chat'],
        [1, 'kree', 0.1, 'loud'],
      ],
      upset: [
        [2, 'krek'],
        [1.4, 'krek', 0.07, 'krek'],
      ],
      startle: [
        [2, 'krek', 0.05, 'loud'],
        [1.4, 'krek', 0.05, 'krek', 0.05, 'krek'],
      ],
      fly: [
        [2, 'loud'],
        [1.4, 'krek', 0.14, 'krek', 0.14, 'krek'],
        [1.2, 'kree', 0.18, 'kree'],
        [0.8, 'tsiu'],
      ],
      beg: [
        [2, 'chip'],
        [2, 'chip', 0.16, 'chip'],
        [1, 'chip', 0.12, 'chip', 0.12, 'chip'],
      ],
      far: [
        [3, 'far'],
        [1, 'kree', 0.4, 'kree'],
        [1, 'chat'],
      ],
    },
    GAIN = { soft: 0.6, idle: 0.85, beg: 0.85, answer: 0.95 },
    KEY = 'greencheek-sound',
    pick = (a) => a[(Math.random() * a.length) | 0];
  // want: the chosen sounds, live: whether the speaker is on. Both are needed to hear anything
  let ac,
    out,
    bird,
    buf,
    clips,
    raw,
    err = '',
    live = false;
  const want = { bird: true, amb: true, mus: false },
    node = {},
    timer = {},
    last = {},
    is = (k) => live && want[k];
  function make() {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const lim = ac.createDynamicsCompressor();
    lim.threshold.value = -5;
    lim.knee.value = 4;
    lim.ratio.value = 14;
    lim.attack.value = 0.002;
    lim.release.value = 0.14;
    lim.connect(ac.destination);
    out = ac.createGain();
    out.connect(lim);
    bird = ac.createGain();
    bird.gain.value = 0.74;
    bird.connect(out);
    // echo of a large glass aviary: a few early reflections, then a soft fade, not a repeated echo
    const cv = ac.createConvolver(),
      ir = ac.createBuffer(2, (ac.sampleRate * 1.1) | 0, ac.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c),
        sr = ac.sampleRate;
      let v = 0;
      for (let i = 0; i < d.length; i++) {
        const t = i / sr;
        v += (Math.random() * 2 - 1 - v) * (0.62 - 0.42 * Math.min(1, t * 1.5));
        d[i] = t < 0.014 ? 0 : v * Math.exp(-t * 5.4);
      }
      for (const [ms, g] of [
        [11, 0.9],
        [19, -0.6],
        [27, 0.5],
        [38, -0.4],
      ])
        d[(((ms + c * 2.3) * sr) / 1000) | 0] += g;
    }
    cv.buffer = ir;
    node.send = ac.createGain();
    node.send.gain.value = 0.62;
    node.send.connect(cv);
    cv.connect(out);
    buf = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate);
    const d = buf.getChannelData(0);
    let v = 0;
    for (let i = 0; i < d.length; i++) {
      v = v * 0.985 + (Math.random() * 2 - 1) * 0.1;
      d[i] = v;
    }
  }
  const wake = async () => {
    try {
      if (!ac) make();
      if (ac.state !== 'running') await Promise.race([ac.resume(), new Promise((r) => setTimeout(r, 900))]);
    } catch (e) {
      err = String((e && e.message) || e);
    }
    return !!ac && ac.state === 'running';
  };
  // load the file early, so the speaker button plays at once
  const fetchRaw = () =>
    raw ||
    (raw = fetch(CALLS.file)
      .then((r) => {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.arrayBuffer();
      })
      .catch((e) => {
        raw = null;
        throw e;
      }));
  let loading = null;
  const load = () =>
    clips
      ? Promise.resolve(true)
      : loading ||
        (loading = fetchRaw()
          .then((b) => new Promise((ok, no) => ac.decodeAudioData(b.slice(0), ok, no)))
          .then((b) => {
            clips = b;
            err = '';
            return true;
          })
          .catch((e) => {
            err = String((e && e.message) || e) || tr('โหลดไม่ได้', 'Could not load');
            return false;
          })
          .then((v) => {
            loading = null;
            return v;
          }));
  // one short note
  function note(f, t, len, vol, type = 'sine', to = f) {
    const o = ac.createOscillator(),
      g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + len * 0.5);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.6, len * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0004, t + len);
    o.connect(g);
    g.connect(out);
    g.connect(node.send);
    o.start(t);
    o.stop(t + len + 0.05);
  }
  const loop = {
    // water drops, slow pentatonic chords, and wild green-cheeks far away by day
    amb: [
      'amb',
      () => {
        note(700 + Math.random() * 500, ac.currentTime + 0.02, 0.16, 0.05, 'sine', 1300 + Math.random() * 900);
        return 1400 + Math.random() * 5200;
      },
    ],
    mus: [
      'mus',
      () => {
        const s = [0, 2, 4, 7, 9, 12, 14, 16],
          r = 196 * (Math.random() < 0.3 ? 0.75 : 1),
          t = ac.currentTime + 0.05,
          n = 1 + ((Math.random() * 3) | 0);
        for (let i = 0; i < n; i++)
          note(r * Math.pow(2, pick(s) / 12), t + i * 0.42, 3.4, 0.035, i ? 'sine' : 'triangle');
        if (Math.random() < 0.5) note(r / 2, t, 6, 0.03, 'sine');
        return 2300 + Math.random() * 1500;
      },
    ],
    far: [
      'bird',
      () => {
        if (api.day() && clips)
          for (let i = 0, n = 1 + ((Math.random() * 3) | 0), q = Math.random() * 1.6 - 0.8; i < n; i++)
            setTimeout(
              () => talk('far', { who: 'far' + i, vol: 0.2 + Math.random() * 0.14, cut: 3400, wet: 1.1, pan: q }),
              i * (260 + Math.random() * 700),
            );
        return 11000 + Math.random() * 16000;
      },
    ],
  };
  function run(k) {
    if (!is(loop[k][0])) {
      timer[k] = 0;
      return;
    }
    timer[k] = setTimeout(run, !document.hidden && ac.state === 'running' ? loop[k][1]() : 1200, k);
  }
  // rain on the glass roof, as loud as the rain is strong, only with greenhouse sounds on
  let shower = 0;
  function rain(v) {
    shower = v;
    const want1 = v > 0.03 && ac && ac.state === 'running' && is('amb');
    if (want1 && !node.rain) {
      const s = ac.createBufferSource(),
        b = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate),
        d = b.getChannelData(0),
        hp = ac.createBiquadFilter(),
        lp = ac.createBiquadFilter(),
        g = ac.createGain();
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < 0.004 ? 1 : 0.22);
      s.buffer = b;
      s.loop = true;
      hp.type = 'highpass';
      hp.frequency.value = 500;
      lp.type = 'lowpass';
      lp.frequency.value = 5200;
      g.gain.value = 0;
      s.connect(hp);
      hp.connect(lp);
      lp.connect(g);
      g.connect(out);
      s.start();
      node.rain = { s, g };
    }
    if (node.rain) {
      if ((!want1 && v <= 0.03) || !is('amb')) {
        node.rain.s.stop();
        node.rain = null;
      } else node.rain.g.gain.setTargetAtTime(v * 0.22, ac.currentTime, 0.4);
    }
  }
  function wind(v) {
    if (v && !node.wind) {
      const s = ac.createBufferSource(),
        f = ac.createBiquadFilter(),
        g = ac.createGain(),
        l = ac.createOscillator(),
        lg = ac.createGain();
      s.buffer = buf;
      s.loop = true;
      f.type = 'lowpass';
      f.frequency.value = 620;
      g.gain.value = 0.13;
      l.frequency.value = 0.09;
      lg.gain.value = 0.06;
      l.connect(lg);
      lg.connect(g.gain);
      s.connect(f);
      f.connect(g);
      g.connect(out);
      s.start();
      l.start();
      node.wind = [s, l];
    }
    if (!v && node.wind) {
      node.wind.forEach((n) => n.stop());
      node.wind = null;
    }
  }
  // set everything to match the switches, and return whether sound can really play
  async function apply() {
    try {
      localStorage.setItem(KEY, JSON.stringify({ ...want, live }));
    } catch {}
    const fade = () => {
      if (ac) out.gain.setTargetAtTime(live ? 1 : 0, ac.currentTime, 0.04);
    };
    if (!live) {
      if (ac) {
        fade();
        wind(false);
        setTimeout(() => {
          if (!live) Promise.resolve(ac.suspend()).catch(() => {});
        }, 450);
      }
      return true;
    } // speaker off: silent at once and no battery use
    const awake = await wake();
    if (!ac) return false;
    if (!live) return true;
    fade();
    wind(is('amb'));
    if (is('bird') && !(await load())) return false;
    for (const k in loop) if (is(loop[k][0]) && !timer[k]) timer[k] = setTimeout(run, k === 'far' ? 9000 : 300, k);
    return awake;
  }
  function power(v) {
    live = v;
    if (v && !Object.values(want).some(Boolean)) want.bird = want.amb = true;
    return apply();
  }
  function set(k, v) {
    if (v && !live) for (const j in want) want[j] = false;
    want[k] = v;
    live = Object.values(want).some(Boolean);
    if (!live) want.bird = want.amb = true;
    return apply();
  }
  const ready = () => is('bird') && clips && !document.hidden && ac.state === 'running';
  // picks sounds like a shuffled deck: all are used before any repeats
  const deck = {},
    prev = {},
    draw = (kind, who) => {
      const k = kind + who;
      let d = deck[k];
      if (!d || !d.length) {
        d = deck[k] = CALLS[kind].map((_, i) => i).sort(() => Math.random() - 0.5);
        if (d.length > 1 && d[d.length - 1] === prev[k]) d.unshift(d.pop());
      }
      return CALLS[kind][(prev[k] = d.pop())];
    };
  // One sound. tone: the bird's own voice, cut: removes high sounds to seem far away or inside the egg, at: starts after this many seconds. Returns its length
  function shot(kind, o) {
    const { vol = 1, rate = 1, tone = 1, who = 0, cut = 0, wet = 0.2, pan = 0, at = 0.01 } = o,
      t = ac.currentTime + at,
      [a, d] = draw(kind, who),
      r = rate * tone * (0.965 + Math.random() * 0.07),
      s = ac.createBufferSource(),
      g = ac.createGain(),
      w = ac.createGain();
    let e = s;
    s.buffer = clips;
    s.playbackRate.value = r;
    g.gain.value = vol * (0.82 + Math.random() * 0.32);
    w.gain.value = wet;
    if (cut) {
      const f = ac.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = cut;
      e.connect(f);
      e = f;
    }
    if (pan && ac.createStereoPanner) {
      const q = ac.createStereoPanner();
      q.pan.value = pan;
      e.connect(q);
      e = q;
    }
    e.connect(g);
    g.connect(bird);
    g.connect(w);
    w.connect(node.send);
    s.start(t, a, d);
    return d / r;
  }
  // One phrase by mood. who: stops one bird from talking over itself. Returns the length in seconds, so the beak moves with the sound
  function talk(mood = 'idle', o = {}) {
    if (!ready()) return 0;
    const who = o.who || 0,
      t = ac.currentTime;
    if (t < (last[who] || 0)) return 0;
    const l = MOOD[mood] || MOOD.idle,
      vol = (o.vol ?? 1) * (GAIN[mood] || 1);
    let r = Math.random() * l.reduce((a, p) => a + p[0], 0),
      at = 0.01;
    const p = l.find((p) => (r -= p[0]) <= 0) || l[0];
    for (let i = 1; i < p.length; i++)
      at += typeof p[i] === 'number' ? p[i] * (0.75 + Math.random() * 0.5) : shot(p[i], { ...o, vol, who, at });
    last[who] = t + at + 0.05;
    return at;
  }
  // short hiss: splashing water, beating wings, pellets
  let white = null;
  const hiss = (len, f, q, vol, to = f, type = 'bandpass', at = 0) => {
    if (!live || !ac || ac.state !== 'running' || document.hidden) return;
    if (!white) {
      white = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = white.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const s = ac.createBufferSource(),
      b = ac.createBiquadFilter(),
      g = ac.createGain(),
      t = ac.currentTime + 0.005 + at;
    s.buffer = white;
    b.type = type;
    b.Q.value = q;
    b.frequency.setValueAtTime(f, t);
    if (to !== f) b.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.02, len * 0.3));
    g.gain.exponentialRampToValueAtTime(0.0004, t + len);
    s.connect(b);
    b.connect(g);
    g.connect(out);
    g.connect(node.send);
    s.start(t, Math.random() * 0.7, len + 0.05);
  };
  const splash = (v = 1) => {
      hiss(0.28 + Math.random() * 0.2, 1500 + Math.random() * 1400, 0.7, 0.16 * v, 700);
      if (Math.random() < 0.6) hiss(0.09, 3600 + Math.random() * 1500, 2, 0.07 * v);
    },
    flap = (v = 1) => hiss(0.075, 420 + Math.random() * 120, 0.8, 0.11 * v, 240),
    crunch = () => hiss(0.035, 2600 + Math.random() * 1800, 3, 0.09),
    drip = () => {
      if (live && ac)
        note(620 + Math.random() * 420, ac.currentTime + 0.005, 0.09, 0.05, 'sine', 1400 + Math.random() * 600);
    },
    tick2 = () => hiss(0.03, 3200 + Math.random() * 1600, 4, 0.1);
  // sounds of the bird that are not calls: shaking, beak grinding before a nap, preening and claws on the branch
  const rnd = Math.random,
    ruffle = (d = 1) => {
      for (let a = 0; a < d; a += 0.071) {
        const e = Math.sin(Math.PI * Math.min(1, (a + 0.06) / d));
        hiss(0.055, 700 + rnd() * 500, 0.5, 0.2 * e, 420, 'bandpass', a);
        hiss(0.03, 3000 + rnd() * 1500, 0.8, 0.07 * e, 2200, 'bandpass', a + 0.02);
      }
    },
    grind = (d = 3) => {
      for (let a = 0.1; a < d; a += 0.125 + rnd() * 0.04)
        for (let i = 0; i < 3; i++)
          hiss(0.016, 3200 + rnd() * 1700, 5, 0.24 * (0.6 + rnd() * 0.4), 2600, 'bandpass', a + i * 0.015);
    },
    nibble = (d = 2) => {
      for (let a = 0.3; a < d - 0.3; a += 0.08 + rnd() * rnd() * 0.5)
        hiss(0.013, 4000 + rnd() * 2200, 5, 0.17, 3400, 'bandpass', a);
    },
    step = () => hiss(0.015, 1500 + rnd() * 900, 3, 0.2);
  const rattle = (k) => {
    if (!live || !ac) return;
    const t = ac.currentTime + 0.005;
    if (k === 2) [2093, 2637, 3136].forEach((f, i) => note(f * (1 + Math.random() * 0.01), t + i * 0.035, 0.9, 0.05));
    else
      for (let i = 0; i < 3; i++)
        setTimeout(() => hiss(0.04, 900 + Math.random() * 700, 6, 0.16), i * 55 + Math.random() * 30);
  };
  // two-note whistle
  const whistle = () => {
    if (!live || !ac) return;
    const t = ac.currentTime + 0.02,
      o = ac.createOscillator(),
      g = ac.createGain();
    o.type = 'sine';
    const f = o.frequency;
    f.setValueAtTime(1350, t);
    f.exponentialRampToValueAtTime(2250, t + 0.2);
    f.setValueAtTime(2300, t + 0.27);
    f.exponentialRampToValueAtTime(1500, t + 0.62);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.12, t + 0.04);
    g.gain.linearRampToValueAtTime(0.1, t + 0.18);
    g.gain.linearRampToValueAtTime(0.0, t + 0.235);
    g.gain.linearRampToValueAtTime(0.12, t + 0.3);
    g.gain.linearRampToValueAtTime(0.0, t + 0.66);
    o.connect(g);
    g.connect(out);
    g.connect(node.send);
    o.start(t);
    o.stop(t + 0.7);
  };
  const tick = () => {
    if (live && ac) note(2400, ac.currentTime + 0.005, 0.05, 0.16, 'square', 1100);
  }; // clicker sound
  try {
    const p = JSON.parse(localStorage.getItem(KEY));
    if (p) {
      live = p.live === undefined ? !!(p.bird || p.amb || p.mus) : !!p.live;
      if (live || p.live !== undefined) for (const k in want) want[k] = !!p[k];
    }
  } catch {}
  // Left on from last time: browsers only allow sound after a tap, so try again at each tap until it plays
  for (const t of ['pointerup', 'touchend', 'click', 'keydown'])
    addEventListener(
      t,
      () => {
        if (live && (!ac || ac.state !== 'running')) apply();
      },
      { capture: true, passive: true },
    );
  document.addEventListener('visibilitychange', () => {
    if (!ac) return;
    try {
      Promise.resolve(document.hidden ? ac.suspend() : live ? ac.resume() : 0).catch(() => {});
    } catch {}
  });
  setTimeout(() => fetchRaw().catch(() => {}), 2500);
  const api = {
    set,
    power,
    rain,
    talk,
    ruffle,
    grind,
    nibble,
    step,
    MOOD,
    tick,
    splash,
    flap,
    crunch,
    drip,
    tick2,
    rattle,
    whistle,
    CALLS,
    day: () => true,
    get live() {
      return live;
    },
    get on() {
      return { bird: is('bird'), amb: is('amb'), mus: is('mus') };
    },
    get err() {
      return err;
    },
    get clips() {
      return clips;
    },
    get state() {
      return ac ? ac.state : 'none';
    },
  };
  return api;
})();
