/* air.js: the weather the player sees: temperature pill, room sheet, rain and snow outside the glass, the sound of rain, and the bird's poses when cold or hot. The rules are in sky.js */
'use strict';
const makeAir = (X) => {
  const { L } = X,
    $ = (id) => document.getElementById(id),
    ic = UI.ic,
    now = () => X.now(),
    r = () => X.F && !X.S.demo && X.F.room,
    deg = (v) => `${Math.round(v)}°`,
    clock = (t) => `${String(new Date(t).getHours()).padStart(2, '0')}:00`;
  const live = () => {
      const k = r();
      return k && X.F.begun ? Sky.room(k, now()) : null;
    },
    flier = () => X.F.birds.some((b) => b.hatched && L.grow(b, now()) >= 1);
  const word = (x) =>
    x.off < -8
      ? tr('หนาวจัด อันตราย', 'dangerously cold')
      : x.off < 0
        ? tr('หนาวไป', 'too cold')
        : x.off > 6
          ? tr('ร้อนจัด อันตราย', 'dangerously hot')
          : x.off > 0
            ? tr('ร้อนไป', 'too hot')
            : x.temp >= Sky.BEST[0]
              ? tr('กำลังดีที่สุด', 'ideal')
              : tr('อยู่ในช่วงปลอดภัย', 'in the safe range');
  let shown = '',
    wet = 0,
    white = 0,
    grey = 0,
    chill = 0,
    hot = 0,
    lit = -1,
    tick = 0,
    cur = null;

  // ---------- Pill: red means bad now, yellow means bad within 12 hours ----------
  function pill() {
    const e = $('air'),
      F = X.F,
      x = live(),
      show = !!x && F.birds.some((b) => b.hatched && L.grow(b, now()) >= L.ROOST);
    e.hidden = !show;
    if (!show) return;
    const bad = x.off || x.leak,
      soon = !bad && Sky.ahead(r(), now(), 12).some((a) => a.bad),
      h = `${ic(Sky.KIND[x.kind].icon)}<span>${deg(x.temp)}</span>`;
    if (shown !== h || e.dataset.h !== h) {
      shown = e.dataset.h = h;
      e.innerHTML = h;
    }
    e.classList.toggle('bad', !!bad);
    e.classList.toggle('soon', soon);
    e.setAttribute(
      'aria-label',
      tr(
        `ห้อง ${deg(x.temp)} ${word(x)}${soon ? ' อีกไม่นานจะออกนอกช่วงปลอดภัย' : ''} แตะเพื่อปรับห้อง`,
        `Room ${deg(x.temp)}, ${word(x)}${soon ? '. It will soon leave the safe range' : ''}. Tap to adjust`,
      ),
    );
  }
  $('air').onclick = () => {
    if (X.free()) sheet();
  };

  // ---------- Chart of the room for the next 24 hours ----------
  function chart(box, d) {
    const w = Math.max(260, box.clientWidth),
      h = 180,
      x0 = 34,
      x1 = w - 12,
      y0 = 22,
      y1 = h - 46,
      all = d.map((a) => a.temp),
      lo = Math.min(14, ...all) - 2,
      hi = Math.max(31, ...all) + 2,
      X1 = (i) => x0 + ((x1 - x0) * i) / (d.length - 1),
      Y = (v) => y1 - ((v - lo) / (hi - lo)) * (y1 - y0),
      [a, b] = Sky.SAFE;
    const mx = all.indexOf(Math.max(...all)),
      mn = all.indexOf(Math.min(...all)),
      tag = (i, dy) =>
        `<circle cx="${X1(i)}" cy="${Y(all[i])}" r="4.500" fill="var(--ink)" stroke="var(--paper)" stroke-width="2"/><text x="${Math.max(x0 + 12, Math.min(x1 - 14, X1(i)))}" y="${Y(all[i]) + dy}" text-anchor="middle" font-size="14" font-weight="700" fill="var(--ink)">${deg(all[i])}</text>`;
    box.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${tr(`ห้องใน 24 ชั่วโมงข้างหน้า ต่ำสุด ${deg(all[mn])} ตอน ${clock(d[mn].t)} สูงสุด ${deg(all[mx])} ตอน ${clock(d[mx].t)}`, `Room over the next 24 hours: lowest ${deg(all[mn])} at ${clock(d[mn].t)}, highest ${deg(all[mx])} at ${clock(d[mx].t)}`)}"><rect x="${x0}" y="${Y(b)}" width="${x1 - x0}" height="${Y(a) - Y(b)}" fill="var(--band)"/>${[a, b].map((v) => `<text x="${x0 - 6}" y="${Y(v) + 5}" text-anchor="end" font-size="13" fill="var(--soft)">${v}°</text>`).join('')}<polyline points="${d.map((p, i) => `${X1(i).toFixed(1)},${Y(p.temp).toFixed(1)}`).join(' ')}" fill="none" stroke="var(--ink)" stroke-width="2.500" stroke-linejoin="round" stroke-linecap="round"/>${tag(mx, -11)}${mn === mx ? '' : tag(mn, 20)}${[0, 6, 12, 18, 24].map((i) => `<text x="${X1(i)}" y="${h - 6}" text-anchor="${i ? (i === 24 ? 'end' : 'middle') : 'start'}" font-size="13" fill="var(--soft)">${i ? clock(d[i].t) : tr('ตอนนี้', 'Now')}</text>`).join('')}<g class="at" visibility="hidden"><path stroke="var(--ink)" stroke-width="1" d=""/><circle r="5" fill="var(--ink)" stroke="var(--paper)" stroke-width="2"/></g></svg>`;
    const s = box.firstChild,
      g = s.querySelector('.at'),
      tip = $('airtip'),
      rest = tip.textContent;
    s.onpointermove = s.onpointerdown = (e) => {
      const q = s.getBoundingClientRect(),
        i = Math.max(
          0,
          Math.min(
            d.length - 1,
            Math.round(((((e.clientX - q.left) / q.width) * w - x0) / (x1 - x0)) * (d.length - 1)),
          ),
        );
      g.setAttribute('visibility', 'visible');
      g.children[0].setAttribute('d', `M${X1(i)} ${y0 - 8}V${y1}`);
      g.children[1].setAttribute('cx', X1(i));
      g.children[1].setAttribute('cy', Y(d[i].temp));
      tip.textContent = tr(
        `${i ? clock(d[i].t) : 'ตอนนี้'} ห้อง ${deg(d[i].temp)} ${Sky.KIND[d[i].kind].th}`,
        `${i ? clock(d[i].t) : 'Now'}: room ${deg(d[i].temp)}, ${lc(Sky.KIND[d[i].kind].th)}`,
      );
    };
    s.onpointerleave = () => {
      g.setAttribute('visibility', 'hidden');
      tip.textContent = rest;
    };
  }

  // ---------- Room sheet ----------
  function paint() {
    const k = r(),
      t = now(),
      x = live(),
      d = Sky.ahead(k, t),
      tm = Sky.KIND[Sky.kind(k, Sky.day(t) + 1)],
      K0 = Sky.KIND[x.kind],
      bad = d.findIndex((a) => a.bad),
      tip =
        bad < 0
          ? tr('ตั้งแบบนี้อยู่ได้ทั้ง 24 ชั่วโมง', 'These settings are safe for the next 24 hours')
          : bad === 0
            ? tr('ตอนนี้อยู่นอกช่วงปลอดภัย', 'Outside the safe range now')
            : tr(`ราว ${clock(d[bad].t)} จะออกนอกช่วงปลอดภัย`, `Leaves the safe range around ${clock(d[bad].t)}`);
    const hum = x.dry ? tr('แห้งไป', 'too dry') : x.damp ? tr('ชื้นไป', 'too humid') : tr('พอดี', 'good');
    $('airnow').innerHTML =
      `<div class="nums"><div><b class="${x.off ? 'hurt' : ''}">${deg(x.temp)}</b><span>${tr(`ในห้อง ${word(x)}`, `Room, ${word(x)}`)}</span></div><div><b>${deg(x.out)}</b><span>${tr(`ข้างนอก ${K0.th}`, `Outside, ${lc(K0.th)}`)}</span></div><div><b class="${x.dry || x.damp ? 'hurt' : ''}">${Math.round(x.hum)}%</b><span>${tr(`ความชื้น ${hum}`, `Humidity, ${hum}`)}</span></div></div>${x.leak ? tr('<p class="why">ลมฝนเข้าห้อง นกเสี่ยงป่วยมากขึ้น กางผ้าใบช่วยได้</p>', '<p class="why">Wind and rain are getting in, so birds fall ill more easily. Close the rain cover</p>') : ''}`;
    $('airtip').textContent = tip;
    $('airtip').classList.toggle('hurt', bad >= 0);
    chart($('airchart'), d);
    $('airnext').innerHTML =
      `${ic(tm.icon)}<span><b>${tr(`พรุ่งนี้ ${tm.th}`, `Tomorrow: ${lc(tm.th)}`)}</b><small>${tr(`ข้างนอก ${tm.lo}° ถึง ${tm.hi}°`, `Outside ${tm.lo}° to ${tm.hi}°`)}</small></span>`;
    for (const g in Sky.GEAR) {
      const e = document.querySelector(`[data-g="${g}"]`),
        G = Sky.GEAR[g],
        c = Sky.cap(k, g);
      e.querySelector('output').textContent =
        g === 'cover'
          ? k[g]
            ? tr('กางอยู่', 'In use')
            : c
              ? tr('เก็บอยู่', 'Put away')
              : tr('ยังไม่มี', 'Not owned')
          : c
            ? `${k[g]}/${c}`
            : tr('ยังไม่มี', 'Not owned');
      const [m, p] = e.querySelectorAll('[data-s]');
      m.disabled = k[g] <= 0;
      p.disabled = k[g] >= c;
      const b = e.querySelector('[data-b]');
      if (b) {
        if (k.own[g]) b.remove();
        else {
          const no = X.F.work.coins < G.price;
          b.disabled = no;
          if (!b.dataset.sure)
            b.innerHTML = `${tr(`ซื้อ${G.up.startsWith('รุ่น') ? 'รุ่นแรง' : ''}`, `Buy${G.up.startsWith('Stronger') ? ' stronger' : ''}`)} <span class="coin"></span>${G.price}`;
        }
      }
    }
    pill();
  }
  function sheet() {
    if (!r()) return X.say(tr('ปรับห้องได้เมื่อกลับไปหานกของเรา', 'Go back to your own bird to adjust the room'));
    const gear = Object.entries(Sky.GEAR)
      .map(
        ([g, G]) =>
          `<div class="gear" data-g="${g}"><span><b>${G.th}</b><small>${G.d}</small></span><div class="stepper"><button data-s="-1" aria-label="${tr(`ลด${G.th}`, `Lower the ${lc(G.th)}`)}">−</button><output aria-live="polite"></output><button data-s="1" aria-label="${tr(`เพิ่ม${G.th}`, `Raise the ${lc(G.th)}`)}">+</button></div><div class="more"><small>${G.up}</small><button data-b></button></div></div>`,
      )
      .join('');
    X.sheet(
      tr('ห้องของนก', "The bird's room"),
      `<div id="airnow"></div>${flier() ? '' : tr('<p class="sub" style="margin-top:12px">ไข่และลูกนกอยู่ในที่อุ่นของมันเอง อุณหภูมิห้องจะมีผลเมื่อเริ่มบินได้</p>', '<p class="sub" style="margin-top:12px">Eggs and chicks have their own warm place. Room temperature matters once a bird can fly</p>')}<h3>${tr(`ในห้อง 24 ชั่วโมงข้างหน้า`, `Room, next 24 hours`)}</h3><p class="sub">${tr(`แถบเขียวคือช่วงปลอดภัย 18–27° ดีที่สุด 24–27°`, `The green band is the safe range, 18–27°. Best is 24–27°`)}</p><div id="airchart"></div><p id="airtip"></p><div id="airnext"></div><h3>${tr(`อุปกรณ์`, `Equipment`)}</h3>${gear}`,
      (b) => {
        paint();
        b.querySelectorAll('.gear').forEach((e) => {
          const g = e.dataset.g;
          e.querySelectorAll('[data-s]').forEach(
            (q) =>
              (q.onclick = () => {
                X.F.birds.forEach(X.adv);
                Sky.set(r(), g, r()[g] + +q.dataset.s);
                X.buzz(8);
                X.save();
                paint();
              }),
          ); // apply the effect of the old settings first, then change them
          const y = e.querySelector('[data-b]');
          if (y)
            y.onclick = () => {
              if (!y.dataset.sure) {
                b.querySelectorAll('[data-b]').forEach((o) => delete o.dataset.sure);
                paint();
                y.dataset.sure = 1;
                y.textContent = tr('แตะอีกครั้งเพื่อซื้อ', 'Tap again to buy');
                return;
              }
              if (Sky.buy(X.F, g)) {
                X.save();
                X.hud();
                e.querySelector('.more').remove();
                paint();
              }
            };
          if (r().own[g]) e.querySelector('.more').remove();
        });
      },
    );
  }

  // ---------- Scene, sound and bird ----------
  function step(dt) {
    if ((tick -= dt) < 0) {
      tick = 1;
      cur = live();
      pill();
      if (cur && $('airnow') && $('sheet').classList.contains('on') && Math.random() < 0.05) paint();
    }
    const k = cur && cur.kind,
      e = Math.min(1, dt * 0.8),
      to = (a, b) => a + (b - a) * e,
      fly = X.S.hatched && L.grow(X.S, now()) >= 1;
    wet = to(wet, k === 'storm' ? 1 : 0);
    white = to(white, k === 'snow' ? 1 : 0);
    grey = to(grey, { storm: 0.85, snow: 0.7, cold: 0.5, cool: 0.3 }[k] || 0);
    chill = to(chill, cur && fly && cur.off < -1 ? Math.min(1, 0.35 - cur.off * 0.06) : 0);
    if (X.S.wet > 0.1 && !X.S.demo) chill = Math.max(chill, 0.3 + 0.4 * X.S.wet);
    hot = to(hot, cur && fly && cur.off > 1 ? Math.min(1, 0.35 + cur.off * 0.08) : 0);
    Object.assign(X.B.mode, { chill, hot });
    X.W.weather(wet, white, grey);
    if (Math.abs(grey - lit) > 0.03) {
      lit = grey;
      X.W.relight();
    }
    Sound.rain(cur && !X.S.demo ? wet * (cur.leak ? 1 : 0.55) : 0);
  }
  // hints when it is cold or hot, so the player learns to read the bird
  function tell(n) {
    if (!cur || !(X.S.hatched && L.grow(X.S, now()) >= 1)) return '';
    return cur.off < -1
      ? tr(
          `${n} พองขนจนกลม ห้องหนาว ${deg(cur.temp)}`,
          `${n} is fluffed up into a ball. The room is cold, ${deg(cur.temp)}`,
        )
      : cur.off > 1
        ? tr(
            `${n} กางปีกอ้าปากหอบ ห้องร้อน ${deg(cur.temp)}`,
            `${n} is panting with wings held out. The room is hot, ${deg(cur.temp)}`,
          )
        : cur.leak
          ? tr('ลมฝนพัดเข้าห้อง กางผ้าใบไว้ดีกว่า', 'Wind and rain are blowing in. Better close the rain cover')
          : '';
  }
  const storm = () => !!cur && cur.kind === 'storm';
  const warm = () => (cur && r() ? r().heat : 0);
  return {
    pill,
    sheet,
    step,
    tell,
    warm,
    storm,
    reset: () => {
      tick = 0;
    },
  };
};
