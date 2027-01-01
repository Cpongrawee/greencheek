/* desk.js: work and money as the player sees them: the work clock, shop, health sheet, farewell and memorial. All rules are in work.js */
'use strict';
const makeDesk = (X) => {
  const { L, esc } = X,
    W = Work,
    $ = (id) => document.getElementById(id),
    H = L.H,
    el = $('desk'),
    ic = UI.ic;
  const w = () => X.F && X.F.work,
    now = () => X.now(),
    coin = (n) => `<span class="coin" aria-hidden="true"></span>${n}`;
  const clock = (ms) => {
    const s = Math.max(0, Math.ceil(ms / 1000));
    return `${(s / 60) | 0}:${String(s % 60).padStart(2, '0')}`;
  };
  const span = (m) =>
      [
        m >= 60 ? tr(`${(m / 60) | 0} ชั่วโมง`, `${(m / 60) | 0} hr`) : '',
        m % 60 ? tr(`${m % 60} นาที`, `${m % 60} min`) : '',
      ]
        .filter(Boolean)
        .join(' ') || tr('0 นาที', '0 min'),
    long = () => (W.TIMES[w().min] ? w().min : 30);
  let away = 0,
    late = '',
    lateAt = 0,
    on = false,
    since = 0,
    sure = 0,
    view = '',
    msg = '';

  // ---------- Bell: scheduled in the audio system in advance, so it rings on time even in a background tab ----------
  let ac = null,
    set = null,
    seen = null;
  const mute = () => {
    const k = w();
    return !!(k && k.run && k.bell && !(ac && ac.state === 'running'));
  };
  function wake() {
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state !== 'running') Promise.resolve(ac.resume()).catch(() => {});
    } catch {
      ac = null;
    }
  }
  function ring(at) {
    // three rising notes, soft and slow to fade. Returns the list so it can be cancelled
    return [659.3, 784, 1046.5].map((f, i) => {
      const o = ac.createOscillator(),
        g = ac.createGain(),
        t = at + i * 0.42;
      o.frequency.value = f;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.2, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0004, t + 2.4);
      o.connect(g);
      g.connect(ac.destination);
      o.start(t);
      o.stop(t + 2.5);
      return o;
    });
  }
  const hush = () => {
    if (set)
      set.l.forEach((o) => {
        try {
          o.stop();
        } catch {}
      });
    set = null;
  };
  function arm() {
    // after the computer sleeps, audio time and real time differ, so compare and schedule again
    const k = w(),
      r = k && k.run;
    if (!r || !k.bell || !ac || ac.state !== 'running') {
      if (set && (!r || !k.bell)) hush();
      return;
    }
    const at = ac.currentTime + (r.end - now()) / 1000;
    if (at < ac.currentTime) return;
    if (set && set.end === r.end && Math.abs(set.at - at) < 1.5) return;
    hush();
    set = { end: r.end, at, l: ring(at) };
  }

  // ---------- Running the clock ----------
  const title = document.title;
  function tick() {
    const k = w();
    if (!k || X.S.demo || !X.F.begun || X.asking()) return;
    if (away) return;
    const t = now(),
      m = performance.now(),
      slip = seen ? t - seen[0] - (m - seen[1]) : 0;
    seen = [t, m];
    if (k.run && slip < -5000) {
      k.run.at += slip;
      k.run.end += slip;
      X.save();
    } // the clock was set back during a session, so move the session too
    const r0 = k.run,
      out = W.settle(k, t),
      home = X.returned();
    if (out.length) {
      const end = r0.end,
        rang = set && set.end === end && ac.currentTime > set.at - 2;
      if (!rang) hush();
      /* the computer slept, so the scheduled sound has not played */ if (
        !rang &&
        k.bell &&
        ac &&
        ac.state === 'running'
      )
        ring(ac.currentTime + 0.05);
      if (rang) set = null;
      if (out.includes('paid'))
        msg = tr(
          `ครบรอบแล้ว ได้ ${W.worth(W.mins(r0))} เหรียญ${home ? ` และ${home}กลับถึงบ้านแล้ว` : ''}`,
          `Session complete. You earned ${W.worth(W.mins(r0))} coins${home ? `, and ${home} is home` : ''}`,
        );
      if (out.includes('rested')) msg = out.length > 1 ? msg : tr('พักครบแล้ว', 'Break is over');
      if (!on && out.includes('rested')) X.say(msg, 9);
      X.save();
      X.hud();
    }
    if (late && !on && Date.now() > lateAt && X.free()) {
      X.say(late, 9, true);
      late = '';
    }
    arm();
    if (sure && Date.now() - sure > 5000) sure = 0;
    document.title = k.run
      ? `${clock(k.run.end - now())} ${k.run.kind === 'focus' ? tr('ทำงาน', 'Work') : tr('พัก', 'Break')}`
      : title;
    paint();
    pill();
  }
  const HINT = `<button class="nook" data-k="bell" hidden>${ic('mute')}<span>${tr(`เปิดเสียง`, `Turn on sound`)}</span></button>`; // shown only when the browser blocks sound and the bell would not ring
  // Where the bird is now: each trip takes 30 minutes, then it flies home by itself while the player keeps working
  const where = (r) => {
    const l = r.trips || [],
      i = Math.floor((now() - r.at) / W.HALF),
      q = l.find((x) => x.i === i);
    return {
      q,
      th: !l.length
        ? ''
        : `${esc(X.nameOf(l[0].b))} ${q ? (q.i ? tr('ออกไปเที่ยวอีกรอบแล้ว', 'is out on another trip') : tr(`ออกไปเที่ยวแล้ว ${Trip.FEEL[q.feel]}`, `is out on a trip and ${Trip.FEEL[q.feel]}`)) : l.some((x) => x.i < i) ? tr('กลับถึงบ้านแล้ว', 'is back home') : tr('อยู่บ้านก่อน', 'is staying home')}`,
    };
  };
  const chosen = () => {
    const i = $('lab');
    if (i) pressed(el.querySelectorAll('.recent button'), W.tidy(i.value));
  };
  function paint() {
    if (!on) return;
    const k = w(),
      r = k.run,
      v = r ? r.kind : 'ready',
      name = X.S.empty
        ? tr('หน้าเรือนกระจก', 'View of the aviary')
        : X.S.hatched
          ? esc(X.S.name || tr('ลูกนก', 'Chick'))
          : tr('ไข่', 'Egg'),
      n = W.today(k, now()),
      m = long();
    if (v !== view) {
      view = v;
      sure = 0;
      const rec = `<button class="nook" data-k="rec">${ic('bars')}<span class="tally"></span></button>`,
        last = k.log[k.log.length - 1],
        won = r && last && last[0] === r.at ? W.worth(last[3]) : 0; // won: coins of the session that just ended
      el.innerHTML =
        v === 'focus'
          ? `<p class="what">${esc(r.label || tr('กำลังทำงาน', 'Working'))}</p><div class="big" role="timer"></div><p class="out" hidden></p>${HINT}<div class="acts"><button class="quiet" data-k="stop"></button></div>`
          : v === 'rest'
            ? `<p class="what rest" role="status">${tr(`พัก`, `Break`)}<span class="sr">${msg}</span></p><div class="big" role="timer"></div>${won ? `<p class="won">${coin(`+${won}`)}</p>` : ''}${rec}<div class="acts"><button class="main" data-k="home">${tr(`เสร็จแล้ว`, `Done`)}</button><button class="quiet" data-k="go">${tr(`ทำต่อ ${m} นาที`, `Work ${m} more minutes`)}</button></div>`
            : `<div class="pane"><p class="what" role="status"></p><div class="big"></div><div class="times" role="group" aria-label="${tr(`เลือกความยาวรอบ`, `Choose session length`)}">${Object.keys(
                W.TIMES,
              )
                .map(
                  (t) =>
                    `<button data-k="len" data-m="${t}" aria-label="${tr(`${t} นาที`, `${t} min`)}"><b>${t}</b><span> ${tr(`นาที`, `minutes`)}</span></button>`,
                )
                .join(
                  '',
                )}</div></div><div class="pane"><label class="lab"><span>${tr(`กำลังจะทำอะไร (ไม่ใส่ก็ได้)`, `What will you work on? (optional)`)}</span><input type="text" id="lab" maxlength="30" autocomplete="off" value="${esc(k.label || '')}"></label>${
                W.recent(k).length
                  ? `<div class="recent" role="group" aria-label="${tr(`งานล่าสุด`, `Recent work`)}">${W.recent(k)
                      .map((n) => `<button data-k="sub" data-n="${esc(n)}" title="${esc(n)}">${esc(n)}</button>`)
                      .join('')}</div>`
                  : ''
              }<div class="plan"></div>${rec}<div class="acts"><button class="main" data-k="go">${tr(`เริ่มทำงาน`, `Start working`)}</button><button class="quiet" data-k="home">${tr(`กลับไปหา${X.S.empty ? 'เรือนกระจก' : name}`, `Back to ${X.S.empty ? 'the aviary' : name}`)}</button></div></div>`;
      const b = el.querySelector(v === 'focus' ? '[data-k=stop]' : '.main');
      if (b) b.focus({ preventScroll: true });
      chosen();
    }
    const px = Math.max(160, Math.floor(320 / (devicePixelRatio || 1))) + 'px';
    if (el.style.getPropertyValue('--sharp') !== px) el.style.setProperty('--sharp', px); // also adjusts when the window moves to another screen
    const big = el.querySelector('.big'),
      t = clock(r ? r.end - now() : m * 6e4);
    if (big.textContent !== t) big.textContent = t;
    if (!r) {
      const e = el.querySelector('.what'),
        h =
          msg ||
          tr(
            `ทำงาน ${m} นาที ได้ ${W.worth(m)} เหรียญ แล้วพัก ${W.TIMES[m]} นาที`,
            `Work ${m} minutes, earn ${W.worth(m)} coins, rest ${W.TIMES[m]} minutes`,
          );
      if (e.textContent !== h) e.textContent = h;
      el.querySelectorAll('[data-m]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.m === m));
    }
    const c = el.querySelector('.tally');
    if (c) {
      const h = tr(`วันนี้ ${span(n)}`, `Today ${span(n)}`);
      if (c.textContent !== h) {
        c.textContent = h;
        c.parentNode.setAttribute('aria-label', tr(`บันทึกการทำงาน ${h}`, `Work record, ${h}`));
      }
    }
    const pl = el.querySelector('.plan');
    if (pl) {
      const [a, b] = X.plan(m);
      put(pl, a ? `<p>${a}</p>${b ? `<button class="link" data-k="stay">${b}</button>` : ''}` : '');
    }
    const q = el.querySelector('[data-k=bell]');
    if (q) q.hidden = !mute();
    const s = el.querySelector('[data-k=stop]');
    if (s) {
      const o = where(r),
        g = W.halves(now() - r.at) * W.PAY,
        p = el.querySelector('.out');
      put(p, o.th);
      p.hidden = !o.th;
      const h = sure
        ? tr(
            `แตะอีกครั้งเพื่อหยุด ${g ? `ได้ ${g} เหรียญจากที่ทำครบแล้ว` : `รอบนี้จะไม่ได้เหรียญ${o.q ? ' นกจะกลับมามือเปล่า' : ''}`}`,
            `Tap again to stop. ${g ? `You keep ${g} coins for the time completed` : `No coins this time${o.q ? ', and your bird comes home with nothing' : ''}`}`,
          )
        : tr('หยุด', 'Stop');
      if (s.textContent !== h) s.textContent = h;
    }
  }
  el.onclick = (e) => {
    const b = e.target.closest('[data-k]'),
      k = w();
    if (!b || !k) return;
    const a = b.dataset.k;
    if (a === 'bell') {
      wake();
      setTimeout(tick, 400);
    } else if (a === 'rec') {
      leave();
      if (X.free()) record();
    } else if (a === 'sub') {
      const i = $('lab');
      i.value = W.tidy(i.value) === b.dataset.n ? '' : b.dataset.n;
      chosen();
    } else if (a === 'stay') {
      X.stay();
      paint();
    } else if (a === 'len') {
      k.min = +b.dataset.m;
      msg = '';
      X.save();
      paint();
    } else if (a === 'go') {
      const i = $('lab'),
        long = now() - since > 6e4;
      wake();
      msg = '';
      const r = W.start(k, now(), i ? i.value : k.label);
      X.setOff(r);
      hush();
      setTimeout(arm, 400);
      X.save();
      const q = (r.trips || [])[0];
      if (q && !q.i && !X.still()) wave(q);
      else paint();
    } else if (a === 'stop') {
      tick();
      if (!w().run || w().run.kind !== 'focus') return;
      if (!sure) {
        sure = Date.now();
        return paint();
      }
      const { q } = where(k.run),
        got = W.stop(k, now()),
        back = X.returned();
      hush();
      msg = '';
      X.save();
      leave();
      if (X.S.dead || back) return;
      if (got)
        X.say(
          tr(
            `หยุดแล้ว ได้ ${got} เหรียญจาก ${span(got * 3)}ที่ทำครบ`,
            `Stopped. You earned ${got} coins for ${span(got * 3)} completed`,
          ),
          7,
          true,
        );
      else if (q)
        X.say(
          tr(`${X.nameOf(q.b)} กลับมาแล้ว รอบนี้ไม่มีอะไรติดมา`, `${X.nameOf(q.b)} is back, with nothing to show this time`),
          7,
          true,
        );
    } else leave();
  };
  addEventListener(
    'pointerdown',
    () => {
      if (mute() && !X.S.demo) {
        wake();
        setTimeout(tick, 400);
      }
    },
    true,
  ); // page reloaded during a session: sound needs a tap first
  el.addEventListener('input', chosen);
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.repeat) return e.preventDefault();
    /* key held down: the Stop button receives focus next */ if (e.key === 'Enter' && e.target.id === 'lab') {
      e.preventDefault();
      el.querySelector('.main').click();
    }
  });
  function open() {
    if (X.S.demo) X.undemo();
    X.close();
    if (!X.free()) return X.say(tr('ทำทีละอย่างก่อนนะ', 'One thing at a time'));
    on = true;
    since = now();
    view = '';
    if (w().run) wake();
    el.hidden = false;
    document.body.classList.add('desk');
    X.settle();
    X.fence();
    tick();
    paint();
  }
  // let the player see the bird fly off before the clock appears. Time runs from the tap on Start
  function wave(q) {
    on = false;
    el.hidden = true;
    document.body.classList.remove('desk');
    X.depart(q);
    away = setTimeout(() => {
      away = 0;
      X.gone();
      on = true;
      view = '';
      el.hidden = false;
      document.body.classList.add('desk');
      tick();
      paint();
    }, 5200);
  }
  const back = () => {
    const k = w();
    if (away) return false;
    if (k && k.run && k.run.kind === 'focus') return false;
    leave();
    return true;
  }; // the device's Back button does not leave during a session
  function leave() {
    on = false;
    msg = '';
    el.hidden = true;
    document.body.classList.remove('desk');
    document.title = title;
    X.back(now() - since > 6e4);
    pill();
  }
  const refresh = () => {
    sure = 0;
    msg = '';
    view = '';
    paint();
    pill();
  }; // the save was replaced by one from another device
  // opened during a running session: stay on the clock
  function resume() {
    const k = w();
    if (!k) return false;
    const r = k.run,
      paid = W.settle(k, now()).includes('paid');
    X.returned();
    if (paid && !X.F.trip.news.length) {
      late = tr(
        `รอบทำงานจบแล้วตอนที่ปิดเกมไว้ ได้ ${W.worth(W.mins(r))} เหรียญ`,
        `Your session ended while the game was closed. You earned ${W.worth(W.mins(r))} coins`,
      );
      lateAt = Date.now() + 5000;
    }
    if (on) {
      view = '';
      paint();
    } else if (k.run && k.run.kind === 'focus') {
      on = true;
      since = k.run.at;
      view = '';
      el.hidden = false;
      document.body.classList.add('desk');
    } else return false;
    X.hud();
    paint();
    return true;
  }

  // ---------- Pills on the screen: health, coins and the work button ----------
  const put = (e, h) => {
    if (e.dataset.h !== h) {
      e.dataset.h = h;
      e.innerHTML = h;
    }
  };
  function pill() {
    const F = X.F,
      S = X.S,
      k = w(),
      show = !!(F && F.begun && k && !S.demo);
    $('coin').hidden = $('work').hidden = !show;
    $('hp').hidden = !(F && F.begun && S.hatched);
    if (!$('hp').hidden) {
      const v = Math.round(S.bar.health),
        e = $('hp'),
        bad = !!S.sick || v < 42;
      put(e, `${ic('pair')}<span>${v}</span>`);
      e.classList.toggle('bad', bad);
      e.setAttribute(
        'aria-label',
        tr(
          `สุขภาพ ${v}${S.sick ? ' ป่วยอยู่' : ''} แตะเพื่อดูรายละเอียด`,
          `Health ${v}${S.sick ? ', ill' : ''}. Tap for details`,
        ),
      );
    }
    if (!show) return;
    put($('coin'), `${coin(k.coins)}`);
    $('coin').setAttribute(
      'aria-label',
      tr(`มี ${k.coins} เหรียญ แตะเพื่อเปิดร้าน`, `${k.coins} coins. Tap to open the shop`),
    );
    const r = k.run;
    put(
      $('work'),
      r && r.kind === 'rest'
        ? `${ic('clock')}<span class="live">${clock(r.end - now())}</span>`
        : `${ic('clock')}<span>${tr(`ทำงาน`, `Work`)}</span>`,
    );
    $('work').setAttribute(
      'aria-label',
      r && r.kind === 'rest'
        ? tr('กำลังพัก แตะเพื่อเปิดหน้านาฬิกา', 'On a break. Tap to open the clock')
        : tr('เริ่มทำงาน', 'Start working'),
    );
    $('work').classList.toggle('rest', !!r);
  }
  $('coin').onclick = () => {
    if (X.free()) shop();
  };
  $('work').onclick = open;
  $('hp').onclick = () => {
    if (X.free()) X.vet();
  };

  // ---------- Shop ----------
  const ART = {
    med: `<svg viewBox="0 0 50 50" aria-hidden="true"><rect x="15" y="16" width="20" height="26" rx="5" fill="#d9774a"/><rect x="18" y="8" width="14" height="8" rx="2.500" fill="#fff" stroke="#cbd8d0"/><rect x="15" y="24" width="20" height="11" fill="#fff"/><path d="M25 26v7M21.500 29.500h7" stroke="#cf4038" stroke-width="2.500" stroke-linecap="round"/></svg>`,
  };
  const need = (n) => {
    const d = n - w().coins;
    return d > 0
      ? tr(
          `ขาดอีก ${d} เหรียญ ทำงานอีก ${span(Math.max(30, Math.ceil(d / 5) * 15))}`,
          `${d} coins short. That is ${span(Math.max(30, Math.ceil(d / 5) * 15))} of work`,
        )
      : '';
  }; // sessions can be chosen in steps of 15 minutes, which is 5 coins
  function shop(why = '', keep = 0) {
    const k = w(),
      F = X.F,
      t = now();
    if (!k || X.S.demo)
      return X.say(tr('ร้านเปิดเมื่อกลับไปหานกของเรา', 'The shop opens when you go back to your own bird'));
    const gone = W.spoil(k, t);
    if (gone) X.save();
    const young = F.birds.some((b) => !b.empty && L.grow(b, t) < 0.75),
      left = W.sitDays(k, t),
      sp = W.sitPrice(F),
      full = F.birds.length >= L.MAX,
      birds = F.birds.filter((b) => !b.empty).length;
    const row = (id, x) => {
      const n = W.count(k, id, t),
        no = k.coins < x.price;
      return `<div class="ware"><span>${UI.food[id] || ART[id]}</span><span><b>${x.th}</b><small>${x.d}</small><small class="have">${n ? tr(`มีอยู่ ${n} ${x.unit}`, `${n} ${x.unit} left`) : tr('ยังไม่มี', 'None yet')}</small></span><button data-buy="${id}"${no ? ' disabled' : ''} aria-label="${tr(`ซื้อ${x.th} ${x.price} เหรียญ`, `Buy ${lc(x.th)}, ${x.price} coins`)}">${coin(x.price)}</button></div>`;
    };
    const days = [1, 3, 7].filter((d) => d <= left);
    X.sheet(
      tr('ร้าน', 'Shop'),
      `<div class="purse"><b>${coin(k.coins)}</b><span>${tr(`เหรียญ ทำงานทุก 30 นาทีได้ ${W.PAY}`, `Every 30 minutes of work earns ${W.PAY} coins`)}</span></div>${why ? `<p class="why">${why}</p>` : ''}${gone ? `<p class="sub">${tr(`ของสด ${gone} ถ้วยเก็บเกิน 2 วัน เลยต้องทิ้ง`, `Fresh food kept over 2 days had to be thrown away (${gone})`)}</p>` : ''}
      <h3>${tr(`อาหาร`, `Food`)}</h3>${Object.entries(W.SHOP)
        .filter(([id]) => id !== 'med' && (id !== 'formula' || young))
        .map(([id, x]) => row(id, x))
        .join(
          '',
        )}<p class="sub">${tr(`จานหลักคุ้มที่สุด ถ้าเหรียญไม่พอ รอเก็บเพิ่มดีกว่าซื้อผักหรือผลไม้แทน แต่กินอย่างเดียวซ้ำเกิน 4 วันจะค่อยๆ ป่วย ควรสลับกันบ้าง`, `The main dish is the best value. If you are short of coins, save up instead of buying greens or fruit to replace it. But the same food for over 4 days slowly makes a bird ill, so vary it`)}</p><h3>${tr(`ยา`, `Medicine`)}</h3>${row('med', W.SHOP.med)}
      ${birds ? `<h3>${tr(`คนช่วยดูแล`, `Bird sitter`)}</h3><p class="sub">${tr(`วันที่เปิดเกมไม่ได้ มีคนมาให้อาหารและทำความสะอาดแทน วันละ ${sp} เหรียญ ความไว้ใจจะไม่เพิ่มระหว่างนั้น`, `Feeds and cleans on days you cannot open the game, for ${sp} coins a day. Trust does not grow during that time`)}</p>${k.sit > t ? `<p><b>${tr(`จ้างไว้ถึง ${new Date(k.sit).toLocaleString(LOCALE, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`, `Booked until ${new Date(k.sit).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`)}</b></p>` : ''}<div class="chips">${days.map((d) => `<button data-sit="${d}"${k.coins < sp * d ? ' disabled' : ''}>${tr(`${d} วัน ${coin(sp * d)}`, `${d} ${d === 1 ? 'day' : 'days'} ${coin(sp * d)}`)}</button>`).join('') || tr('<span class="sub">จ้างครบ 7 วันแล้ว</span>', '<span class="sub">Booked for the full 7 days</span>')}</div>` : ''}
      <h3>${tr(`ไข่ฟองใหม่`, `New egg`)}</h3><p class="sub">${full ? tr('บ้านเต็ม 6 ตัวแล้ว', 'The home is full with 6 birds') : tr(`เท่ากับทำงาน 24 ชั่วโมง ใช้เวลาฟัก 3 วัน สียังเป็นความลับ${birds ? ' ยิ่งมีหลายตัว ยิ่งกินมากขึ้น' : ''}`, `As much as 24 hours of work. It hatches in 3 days, and its colour is a secret${birds ? '. More birds eat more food' : ''}`)}</p><button class="go alt" id="egg"${full || k.coins < W.EGG ? ' disabled' : ''}>${tr(`รับไข่ ${W.EGG} เหรียญ`, `Get an egg, ${W.EGG} coins`)}</button>${full ? '' : `<p class="sub" style="margin-top:8px">${need(W.EGG)}</p>`}`,
      (b) => {
        b.scrollTop = keep;
        const again = (m) => {
          X.save();
          X.hud();
          shop('', b.scrollTop);
          if (m) X.say(m, 4);
        };
        b.querySelectorAll('[data-buy]').forEach(
          (e) =>
            (e.onclick = () => {
              const id = e.dataset.buy;
              if (W.buy(k, id, now())) {
                X.buzz(8);
                again();
                const f = $('body').querySelector(`[data-buy="${id}"]`);
                if (f && !f.disabled) f.focus({ preventScroll: true });
              }
            }),
        );
        b.querySelectorAll('[data-sit]').forEach(
          (e) =>
            (e.onclick = () => {
              if (!e.dataset.sure) {
                b.querySelectorAll('[data-sit]').forEach((x) => delete x.dataset.sure);
                e.dataset.sure = 1;
                e.textContent = tr('แตะอีกครั้งเพื่อจ้าง', 'Tap again to book');
                return;
              }
              if (W.sitter(F, +e.dataset.sit, now())) again();
            }),
        );
        const g = b.querySelector('#egg');
        g.onclick = () => {
          if (!g.dataset.sure) {
            g.dataset.sure = 1;
            g.textContent = tr(`แตะอีกครั้งเพื่อจ่าย ${W.EGG} เหรียญ`, `Tap again to pay ${W.EGG} coins`);
            return;
          }
          newEgg();
        };
      },
    );
  }
  function newEgg() {
    const F = X.F,
      had = X.S.empty,
      e = W.egg(F, now());
    if (!e) return;
    X.tie(e);
    X.close();
    if (had) X.reload();
    X.save();
    X.hud();
    X.say(
      had
        ? tr(
            'ไข่ฟองใหม่มาถึงแล้ว ตู้ฟักยังเย็นไป แตะปรับอุ่นก่อนเลย',
            'A new egg is here. The incubator is still cold, so warm it up first',
          )
        : tr('ไข่ฟองใหม่มาถึงแล้ว แตะรูปไข่ข้างบนเพื่อไปดู', 'A new egg is here. Tap the egg above to see it'),
      10,
    );
  }
  // supplies ran out: open the shop and say what is missing
  const has = (id) => X.S.demo || W.count(w(), id, now()) > 0,
    use = (id) => X.S.demo || W.take(w(), id, now());
  const out = (id) =>
    shop(
      tr(
        `${W.SHOP[id].th}หมดแล้ว ${need(W.SHOP[id].price) || 'ซื้อเพิ่มก่อนนะ'}`,
        `Out of ${lc(W.SHOP[id].th)}. ${need(W.SHOP[id].price) || 'Buy more first'}`,
      ),
    );
  const stock = (id) =>
    X.S.demo ? '' : ((n) => (n ? tr(`มี ${n}`, `${n} left`) : tr('หมด', 'None left')))(W.count(w(), id, now()));
  const pay = (n) => X.S.demo || W.pay(w(), n),
    rich = (n) => X.S.demo || w().coins >= n;

  // ---------- Why it is ill and how to fix it ----------
  const WHY = {
    food: [
      tr('อดอาหารนานเกินไป', 'going without food for too long'),
      tr('เติมถ้วยอาหารอย่าให้ว่าง', 'Never leave the food cup empty'),
    ],
    water: [tr('ขาดน้ำ', 'lack of water'), tr('เติมน้ำสะอาดทุกวัน', 'Fill up with clean water every day')],
    dirt: [
      tr('ที่อยู่สกปรก หรือกินของค้างกับน้ำขุ่น', 'a dirty home, or stale food and cloudy water'),
      tr('เปลี่ยนน้ำ กระดาษรอง และอาบน้ำให้บ่อยขึ้น', 'Change the water and paper and give baths more often'),
    ],
    lone: [
      tr('เหงาและเครียดมาหลายวัน', 'several lonely, stressful days'),
      tr('เล่นและเกาหัวให้ทุกวัน', 'Play and scratch its head every day'),
    ],
    same: [
      tr('กินอย่างเดียวซ้ำๆ ขาดวิตามิน', 'the same food every day, without enough vitamins'),
      tr('สลับผักสด ข้าวโพด หรือผลไม้บ้าง', 'Add fresh greens, corn or fruit now and then'),
    ],
    seed: [
      tr('กินเมล็ดทานตะวันมากไป', 'too many sunflower seeds'),
      tr('ลดขนม ให้ผักสดกับจานหลักแทน', 'Fewer treats. Give fresh greens and the main dish'),
    ],
    cold: [
      tr('ห้องหนาวเกินไป', 'a room that was too cold'),
      tr('เปิดเครื่องทำความร้อน เผื่อช่วงกลางคืนด้วย', 'Turn on the heater, and allow for the night too'),
    ],
    heat: [
      tr('ห้องร้อนเกินไป', 'a room that was too hot'),
      tr('เปิดพัดลมหรือลดเครื่องทำความร้อน', 'Turn on the fan or turn down the heater'),
    ],
    weather: [
      tr('อากาศเปลี่ยนจนเป็นหวัด', 'a cold, caught when the weather changed'),
      tr('รักษาห้องให้ 18–27° และอย่าให้แห้งหรือชื้นไป', 'Keep the room at 18–27°, not too dry or humid'),
    ],
  };
  const why = (k) => WHY[k] || WHY.food;

  // ---------- Work record: day, week, month. All numbers come from work.js ----------
  const hrs = (m) =>
      m < 60 ? tr(`${m} นาที`, `${m} min`) : tr(`${+(m / 60).toFixed(1)} ชม.`, `${+(m / 60).toFixed(1)} hr`),
    hm = (t, end) => {
      const d = new Date(t),
        h = d.getHours(),
        m = d.getMinutes();
      return end && !h && !m ? '24:00' : `${h}:${String(m).padStart(2, '0')}`;
    };
  const called = (n) => (n === W.REST ? tr('อื่นๆ', 'Other') : n || tr('ไม่ได้ใส่ชื่อ', 'No name')),
    WEEK = [tr('อา', 'Su'), tr('จ', 'Mo'), tr('อ', 'Tu'), tr('พ', 'We'), tr('พฤ', 'Th'), tr('ศ', 'Fr'), tr('ส', 'Sa')],
    TEN = 6e5,
    ax = `<div class="ax" aria-hidden="true">${[0, 6, 12, 18, 24].map((x) => `<span>${x}</span>`).join('')}</div>`;
  const ARROW = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m14.500 6-6 6 6 6"/></svg>';
  const pressed = (box, v) => box.forEach((b) => b.setAttribute('aria-pressed', b.dataset.n === v));
  function record() {
    const k = w();
    if (!k || X.S.demo) return;
    let tab = 0,
      at = now(),
      from = 0,
      to = 0,
      box = null;
    const th = (t, o) =>
      new Date(t).toLocaleDateString(LOCALE, {
        ...o,
        ...(new Date(t).getFullYear() === new Date(now()).getFullYear() ? {} : { year: 'numeric' }),
      });
    const hue = (h, n) => {
        const i = h.get(n);
        return i >= 0 ? `h${i}` : 'hx';
      },
      range = (a, b) => tr(`${hm(a)} ถึง ${hm(b, true)} น.`, `${hm(a)} to ${hm(b, true)}`);
    // One square is 10 minutes and belongs to whoever used more than half of it. Very short sessions still show one square. Gaps of more than three hours become a single row
    function grid(parts, h) {
      const day = parts[0].day,
        own = new Map(),
        best = parts.map((p, i) => {
          let b = 0,
            most = 0;
          for (let c = Math.floor((p.at - day) / TEN); day + c * TEN < p.end; c++) {
            const o = Math.min(p.end, day + c * TEN + TEN) - Math.max(p.at, day + c * TEN);
            if (o > most) {
              most = o;
              b = c;
            }
            if (o >= TEN / 2 && !(own.has(c) && own.get(c)[1] >= o)) own.set(c, [i, o]);
          }
          return b;
        });
      best.forEach((c, i) => {
        if (![...own.values()].some((v) => v[0] === i)) own.set(c, [i, TEN]);
      });
      const cs = [...own.keys()],
        a = Math.floor(Math.min(...cs) / 6),
        z = Math.floor(Math.max(...cs) / 6),
        met = new Set();
      let out = '';
      const busy = new Set(cs.map((c) => Math.floor(c / 6)));
      for (let r = a; r <= z; r++) {
        let e = r;
        while (!busy.has(e)) e++;
        if (e - r > 3) {
          out += `<span>${r}–${e - 1}</span><i class="gap"></i>`;
          r = e - 1;
          continue;
        }
        out += `<span>${r}</span>`;
        for (let c = r * 6; c < r * 6 + 6; c++) {
          const v = own.get(c);
          if (!v) {
            out += '<i></i>';
            continue;
          }
          const p = parts[v[0]],
            one = !met.has(v[0]);
          met.add(v[0]);
          out += `<button class="${hue(h, p.name)}" data-s="${v[0]}" ${one ? `data-f="s${v[0]}" aria-label="${tr(`${range(p.at, p.end)} ${esc(called(p.name))} ${hrs(p.min)} แตะเพื่อแก้ชื่องาน`, `${range(p.at, p.end)}, ${esc(called(p.name))}, ${hrs(p.min)}. Tap to edit`)}"` : 'tabindex="-1" aria-hidden="true"'}></button>`;
        }
      }
      return `<div class="ten">${out}</div><p class="sub" id="rectip">${tr(`แตะช่องสีเพื่อแก้ชื่องาน`, `Tap a coloured block to edit it`)}</p>`;
    }
    const share = (x, h) =>
      x.min
        ? `<h3>${tr(`แยกตามงาน`, `By subject`)}</h3><div class="share" aria-hidden="true">${x.by.map(([n, m]) => `<i class="${hue(h, n)}" style="flex:${m}">${m / x.min > 0.13 ? Math.round((m / x.min) * 100) + '%' : ''}</i>`).join('')}</div><div class="subs">${x.by
            .map(([n, m], i) => {
              const s = `<i class="${hue(h, n)}"></i><span>${esc(called(n))}</span><b>${hrs(m)}</b><em>${m / x.min < 0.005 ? '&lt;1' : Math.round((m / x.min) * 100)}%</em>`;
              return n && n !== W.REST ? `<button data-n="${i}" data-f="n${i}">${s}</button>` : `<div>${s}</div>`;
            })
            .join('')}</div>`
        : '';
    function week(x, h) {
      const top = Math.max(120, ...[...x.days.values()].map((d) => d.min)),
        rank = x.by.map((b) => b[0]);
      return `<div class="wk">${WEEK.map((n, i) => {
        const t = W.day0(from, i),
          d = x.days.get(t),
          s = `${
            d
              ? `<b>${(d.min / 60) | 0}:${String(d.min % 60).padStart(2, '0')}</b>${rank
                  .filter((q) => d.by.has(q))
                  .reverse()
                  .map(
                    (q) =>
                      `<i class="${hue(h, q)}" style="height:${Math.max(2, (d.by.get(q) / top) * 118).toFixed(1)}px"></i>`,
                  )
                  .join('')}`
              : ''
          }<small>${n}</small>`;
        return t > now()
          ? `<div>${s}</div>`
          : `<button data-day="${t}" data-f="d${i}" aria-label="${th(t, { weekday: 'long', day: 'numeric', month: 'long' })} ${hrs(d ? d.min : 0)}">${s}</button>`;
      }).join('')}</div>`;
    }
    function month(x) {
      const n = Math.round((to - from) / 864e5),
        lv = (m) => (!m ? 0 : m < 60 ? 1 : m < 120 ? 2 : m < 240 ? 3 : 4),
        b = W.peak(x),
        top = Math.max(1, ...x.hours);
      return `<div class="cal">${WEEK.map((s) => `<small>${s}</small>`).join('')}${'<span></span>'.repeat(new Date(from).getDay())}${[
        ...Array(n),
      ]
        .map((_, i) => {
          const t = W.day0(from, i),
            d = x.days.get(t),
            m = d ? d.min : 0;
          return t > now()
            ? `<span>${i + 1}</span>`
            : `<button class="l${lv(m)}${t === W.day0(now()) ? ' tod' : ''}" data-day="${t}" data-f="d${i}" aria-label="${th(t, { day: 'numeric', month: 'long' })} ${hrs(m)}">${i + 1}</button>`;
        })
        .join(
          '',
        )}</div><div class="key">${[tr('ไม่ถึง 1 ชม.', 'Under 1 hr'), '1–2', '2–4', tr('4 ชม. ขึ้นไป', '4 hr or more')].map((s, i) => `<span><i class="l${i + 1}"></i>${s}</span>`).join('')}</div>
        ${x.min && !x.old ? `<h3>${tr(`ช่วงเวลาที่ทำบ่อย`, `Your usual hours`)}</h3><div class="hr" role="img" aria-label="${tr(`เวลาทำงานแต่ละชั่วโมงของวัน`, `Work time for each hour of the day`)}">${x.hours.map((m, i) => `<i class="${b >= 0 && (i === b || i === b + 1) ? 'top' : ''}" style="height:${((m / top) * 100).toFixed(1)}%"></i>`).join('')}</div>${ax}${b >= 0 ? `<p class="peak">${tr(`ทำงานมากที่สุดช่วง ${b}:00 ถึง ${b + 2}:00 น.`, `You work most from ${b}:00 to ${b + 2}:00`)}</p>` : ''}` : ''}`;
    }
    const diff = () => {
      const v = W.versus(w(), from, now()),
        q = now() < to ? tr('ช่วงเดียวกันของสัปดาห์ก่อน', 'this point last week') : tr('สัปดาห์ก่อนหน้า', 'the week before');
      return v === null
        ? ''
        : !v
          ? tr(`เท่ากับ${q}`, `Same as ${q}`)
          : `${v > 0 ? tr('มากกว่า', 'More than ') : tr('น้อยกว่า', 'Less than ')}${q} ${hrs(Math.abs(v))}`;
    };
    function draw(f) {
      const k = w(),
        t = now();
      [from, to] =
        tab === 0
          ? [W.day0(at), W.day0(at, 1)]
          : tab === 1
            ? [W.week0(at), W.day0(W.week0(at), 7)]
            : [W.month0(at), W.month0(at, 1)];
      const x = W.tally(k, from, to),
        h = W.hues(k),
        start = W.first(k, t),
        old = tab === 0 && x.old,
        short = { day: 'numeric', month: 'short' },
        name =
          tab === 0
            ? th(from, { weekday: 'long', day: 'numeric', month: 'long' })
            : tab === 1
              ? tr(
                  `${th(from, short)} ถึง ${th(W.day0(to, -1), short)}`,
                  `${th(from, short)} to ${th(W.day0(to, -1), short)}`,
                )
              : th(from, { month: 'long' });
      const sub = !x.min
        ? t < to
          ? tr('ยังไม่มีบันทึก', 'Nothing recorded yet')
          : tr('ไม่มีบันทึก', 'Nothing recorded')
        : tab === 0
          ? old
            ? tr('วันเก่าเหลือเฉพาะยอดรวม', 'Only the total is kept for older days')
            : range(x.parts[0].at, x.parts[x.parts.length - 1].end)
          : tab === 1
            ? diff()
            : tr(
                `เฉลี่ยวันละ ${hrs(Math.round(x.min / Math.max(1, Math.round((Math.min(to, W.day0(t, 1)) - Math.max(from, start)) / 864e5))))}`,
                `${hrs(Math.round(x.min / Math.max(1, Math.round((Math.min(to, W.day0(t, 1)) - Math.max(from, start)) / 864e5))))} a day on average`,
              );
      box.innerHTML = `<div class="seg" role="group" aria-label="${tr(`ช่วงเวลา`, `Period`)}">${[tr('วัน', 'Day'), tr('สัปดาห์', 'Week'), tr('เดือน', 'Month')].map((s, i) => `<button data-t="${i}" data-f="t${i}" aria-pressed="${i === tab}">${s}</button>`).join('')}</div><div class="nav"><button data-go="-1" data-f="prev" aria-label="${tr(`ก่อนหน้า`, `Previous`)}" ${from > start ? '' : 'disabled'}>${ARROW}</button><b role="status">${name}</b><button data-go="1" data-f="next" aria-label="${tr(`ถัดไป`, `Next`)}" ${to <= t ? '' : 'disabled'}>${ARROW}</button></div>
        <p class="sum">${hrs(x.min)}</p><p class="sub">${sub}</p>${tab === 0 ? (x.parts.length && !old ? `<h3>${tr(`ทำตอนไหน`, `When you worked`)}</h3>${grid(x.parts, h)}` : '') : tab === 1 ? (x.min ? week(x, h) : '') : month(x)}${tab < 2 ? share(x, h) : ''}`;
      box.onclick = (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        const d = b.dataset;
        if (d.t) {
          if (from <= now() && now() < to) at = now();
          tab = +d.t;
          draw(d.f);
        } else if (d.go) {
          at = d.go > 0 ? to : tab < 2 ? W.day0(from, tab ? -7 : -1) : W.month0(from, -1);
          if (now() < (tab === 0 ? W.day0(at, 1) : tab === 1 ? W.day0(at, 7) : W.month0(at, 1))) at = now();
          draw(d.f);
        } else if (d.day) {
          at = +d.day;
          tab = 0;
          draw('t0');
        } else if (d.s) fix(x.parts[d.s].id, d.f || `s${d.s}`);
        else if (d.n) edit(x.by[d.n][0]);
      };
      const tip = box.querySelector('#rectip'),
        rest = tip && tip.textContent;
      if (tip)
        box.querySelectorAll('[data-s]').forEach((b) => {
          const same = (on) =>
            box.querySelectorAll(`[data-s="${b.dataset.s}"]`).forEach((c) => c.classList.toggle('hot', on));
          b.onpointerenter = b.onfocus = () => {
            const p = x.parts[b.dataset.s];
            same(true);
            tip.textContent = `${range(p.at, p.end)} ${called(p.name)}`;
          };
          b.onpointerleave = b.onblur = () => {
            same(false);
            tip.textContent = rest;
          };
        });
      focus(f);
    }
    const focus = (f) => {
        const e = f && box.querySelector(`[data-f="${f}"]`);
        if (e && !e.disabled) e.focus({ preventScroll: true });
        else if (f) $('shx').focus({ preventScroll: true });
      },
      top = () => {
        $('body').scrollTop = 0;
      };
    const back = `<button class="bk" data-x="1">${ARROW}<span>${tr(`กลับ`, `Back`)}</span></button>`,
      done = (f) => {
        X.save();
        draw(f);
      };
    // edit the name or colour of a whole subject. An existing name merges both
    function edit(name) {
      const h = W.hues(w());
      let c = h.get(name);
      box.innerHTML = `${back}<h3><label for="rcn">${tr(`ชื่องาน`, `Subject`)}</label></h3><input type="text" id="rcn" maxlength="30" autocomplete="off" value="${esc(name)}"><p class="sub" id="rcm" role="status"></p><div id="rcc"><h3>${tr(`สี`, `Colour`)}</h3><div class="hue">${[0, 1, 2, 3, 4, 5, -1].map((i) => `<button class="${i < 0 ? 'hx' : 'h' + i}" data-c="${i}" aria-label="${[tr('เขียว', 'Green'), tr('ส้ม', 'Orange'), tr('ฟ้า', 'Blue'), tr('ชมพู', 'Pink'), tr('ม่วง', 'Purple'), tr('เหลือง', 'Yellow'), tr('เทา', 'Grey')][i < 0 ? 6 : i]}" aria-pressed="${i === c}"></button>`).join('')}</div></div><button class="go" data-ok="1">${tr(`บันทึก`, `Save`)}</button>`;
      top();
      const i = $('rcn'),
        ok = box.querySelector('[data-ok]'),
        see = () => {
          const v = W.tidy(i.value),
            two = v !== name && h.has(v);
          ok.disabled = !v;
          ok.textContent = two ? tr('รวมเป็นงานเดียว', 'Merge subjects') : tr('บันทึก', 'Save');
          $('rcm').textContent = two
            ? tr(
                `มี “${v}” อยู่แล้ว เวลาของสองงานจะรวมกัน และแยกกลับไม่ได้`,
                `“${v}” already exists. The time of both will be added together and cannot be separated again`,
              )
            : '';
          $('rcc').hidden = two;
        },
        save = () => {
          const v = W.tidy(i.value);
          if (!v) return;
          if (!h.has(v) || v === name) W.tint(w(), name, c);
          W.rename(w(), name, v);
          top();
          done('t' + tab);
        };
      i.oninput = see;
      i.onkeydown = (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          save();
        }
      };
      box.onclick = (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        if (b.dataset.x) {
          top();
          draw('t' + tab);
        } else if (b.dataset.ok) save();
        else if (b.dataset.c) {
          c = +b.dataset.c;
          box.querySelectorAll('[data-c]').forEach((q) => q.setAttribute('aria-pressed', q === b));
        }
      };
      box.querySelector('[data-x]').focus({ preventScroll: true });
    }
    // change what one session was about. Its time cannot be changed
    function fix(id, f) {
      const k = w(),
        l = k.log.find((q) => q[0] === id);
      if (!l) return;
      box.innerHTML = `${back}<p class="sum">${hrs(l[3])}</p><p class="sub">${range(id - l[3] * 6e4, id)}</p><h3><label for="rcn">${tr(`รอบนี้ทำอะไร`, `What did you work on?`)}</label></h3><input type="text" id="rcn" maxlength="30" autocomplete="off" value="${esc(l[1])}"><div class="chips" style="margin-top:12px">${W.recent(
        k,
        8,
      )
        .map((n) => `<button data-n="${esc(n)}">${esc(n)}</button>`)
        .join('')}</div><button class="go" data-ok="1">${tr(`บันทึก`, `Save`)}</button>`;
      top();
      const i = $('rcn'),
        c = box.querySelectorAll('[data-n]'),
        see = () => pressed(c, W.tidy(i.value)),
        save = () => {
          W.mark(w(), id, i.value);
          top();
          done(f);
        };
      see();
      i.oninput = see;
      i.onkeydown = (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          save();
        }
      };
      box.onclick = (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        if (b.dataset.x) {
          top();
          draw(f);
        } else if (b.dataset.ok) save();
        else if (b.dataset.n !== undefined) {
          i.value = b.dataset.n;
          see();
        }
      };
      box.querySelector('[data-x]').focus({ preventScroll: true });
    }
    X.sheet(tr('บันทึกการทำงาน', 'Work record'), '<div id="rec"></div>', (b) => {
      box = b.querySelector('#rec');
      draw();
    });
  }

  // ---------- Farewell ----------
  const age = (g) =>
    X.dur((g.died || g.dead) - (g.came || g.hatched))
      .split(' ')
      .slice(0, 2)
      .join(' ');
  function farewell(b) {
    let done = false;
    const n = esc(b.name || tr('ลูกนก', 'Chick')),
      end = () => {
        if (done) return;
        done = true;
        W.bury(X.F, b.id, now());
        X.close();
        X.rejoin();
        X.save();
        X.hud();
        X.say(
          X.S.empty
            ? tr(
                'เรือนกระจกเงียบลง ความทรงจำยังอยู่ในสมุด',
                'The greenhouse has gone quiet. The memories stay in the journal',
              )
            : tr(`เหลือ ${X.S.name || 'ลูกนก'} ที่ยังต้องการเรา`, `${X.S.name || 'Chick'} is still here and needs you`),
          10,
        );
      };
    X.sheet(
      tr(`ลาก่อน ${b.name || 'ลูกนก'}`, `Goodbye, ${b.name || 'Chick'}`),
      `<div class="hatch"><canvas id="fc" width="256" height="292"></canvas><div><b>${n}</b><span>${tr(`อยู่ด้วยกัน ${age(b)}`, `Together for ${age(b)}`)}</span></div></div><p>${tr(`${n} จากไปอย่างสงบ เพราะ${why(b.cause)[0]}`, `${n} passed away peacefully. Cause: ${why(b.cause)[0]}`)}</p><p class="sub">${tr(`เรื่องของ ${n} จะอยู่ในสมุดเสมอ ครั้งหน้า ${why(b.cause)[1]}`, `The story of ${n} will always be in the journal. Next time: ${lc(why(b.cause)[1])}`)}</p><button class="go" id="fb">${tr(`เก็บไว้ในความทรงจำ`, `Keep in memory`)}</button>`,
      (x) => {
        X.portrait(x.querySelector('#fc'), L.grow(b, b.dead), b.skin, b.seed);
        x.querySelector('#fb').onclick = end;
        X.onClose(end);
      },
    );
  }
  function memorial() {
    const l = w().graves,
      day = (d) => new Date(d).toLocaleDateString(LOCALE, { day: 'numeric', month: 'short', year: '2-digit' });
    X.sheet(
      tr('ในความทรงจำ', 'In memory'),
      l.length
        ? l
            .slice()
            .reverse()
            .map(
              (g, i) =>
                `<div class="grave"><canvas width="160" height="184" data-i="${l.length - 1 - i}"></canvas><div><b>${esc(g.name || tr('ลูกนก', 'Chick'))}</b><small>${tr(`${day(g.came || g.hatched)} ถึง ${day(g.died)}`, `${day(g.came || g.hatched)} to ${day(g.died)}`)}</small><small>${tr(`อยู่ด้วยกัน ${age(g)}${g.shown ? ` สี${L.SKIN[g.skin]}` : ''}`, `Together for ${age(g)}${g.shown ? `, ${L.SKIN[g.skin]}` : ''}`)}</small><small>${tr(`ไว้ใจเราสูงสุด ${g.trust} จาก 100`, `Highest trust in you: ${g.trust} of 100`)}</small><small>${tr(`จากไปเพราะ${why(g.cause)[0]}`, `Cause: ${why(g.cause)[0]}`)}</small></div></div>`,
            )
            .join('')
        : tr('<p>ยังไม่มีใครจากไป ดูแลกันให้ดีต่อไปนะ</p>', '<p>Nobody has been lost. Keep taking good care of each other</p>'),
      (b) =>
        b.querySelectorAll('canvas').forEach((c) => {
          const g = l[+c.dataset.i];
          X.portrait(c, g.age, g.skin, g.seed);
        }),
    );
  }

  setInterval(tick, 500);
  return {
    open,
    leave,
    back,
    resume,
    refresh,
    tick,
    pill,
    shop,
    record,
    out,
    has,
    use,
    stock,
    pay,
    rich,
    why,
    farewell,
    memorial,
    on: () => on,
  };
};
