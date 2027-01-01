/* ui.js: parts of the screen: fading messages, status cups, trays and small drawings. The one rule: never cover the bird */
'use strict';
const UI = (() => {
  const $ = (id) => document.getElementById(id),
    ic = (n) => `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;

  // ---------- Message: say it, then fade ----------
  let shown = 0;
  function say(t, s = 5) {
    const e = $('say');
    if (e.textContent !== t || e.classList.contains('off')) {
      e.textContent = t;
      e.classList.remove('off', 'pop');
      void e.offsetWidth;
      e.classList.add('pop');
    }
    shown = s;
  }
  function tick(dt) {
    if (shown > 0 && (shown -= dt) <= 0) $('say').classList.add('off');
  }

  // ---------- Cups: the level in the cup is the status, so button and status are one ----------
  let act = {};
  const orb = (x) =>
    `<span class="orb"><span class="liq"><i></i>${(x.zone || []).map((z) => `<s style="bottom:${z * 100}%"></s>`).join('')}</span>${x.art ? `<span class="art">${x.art}</span>` : x.icon ? ic(x.icon) : ''}</span>`;
  const make = (x) =>
    x.html
      ? x.html
      : /wide/.test(x.cls || '')
        ? `<button data-a="${x.a}"></button>`
        : `<button data-a="${x.a}">${orb(x)}<b></b><small></small></button>`;
  const put = (o, k, v) => {
    if (o[k] !== v) o[k] = v;
  };
  function patch(e, x) {
    if (x.html) return;
    const wide = /wide/.test(x.cls || ''),
      v = x.v === undefined ? '' : String(Math.round(Math.max(0, Math.min(1, x.v)) * 100) / 100);
    put(
      e,
      'className',
      wide
        ? x.cls
        : ['cup', x.cls, x.low && 'low', x.off && 'dim', x.v === undefined && !x.art && 'flat', x.news && 'news']
            .filter(Boolean)
            .join(' '),
    );
    if (wide) return put(e, 'textContent', x.th);
    if (e.dataset.v !== v + (x.c || '')) {
      e.dataset.v = v + (x.c || '');
      const i = e.querySelector('.liq i');
      i.style.setProperty('--v', v || 0);
      i.style.setProperty('--c', x.c ? `var(--${x.c})` : 'none');
    }
    put(e.children[1], 'textContent', x.th);
    put(e.children[2], 'textContent', x.sub || '');
    const use = e.querySelector('.orb>svg use');
    if (use && x.icon && use.getAttribute('href') !== '#i-' + x.icon) use.setAttribute('href', '#i-' + x.icon);
    if (x.off) e.setAttribute('aria-disabled', 'true');
    else e.removeAttribute('aria-disabled');
  }
  function cups(list, cls = '') {
    const e = $('dock'),
      k = cls + '|' + list.map((x) => x.a).join();
    act = Object.fromEntries(list.map((x) => [x.a, x.fn]));
    if (e.dataset.k !== k) {
      e.dataset.k = k;
      e.className = cls;
      e.innerHTML = list.map(make).join('');
      e.scrollLeft = 0;
      void e.offsetWidth;
      e.classList.add('in');
    }
    list.forEach((x, i) => patch(e.children[i], x));
  }
  // clicker timing must be exact, so it counts from the touch, not the release
  let hit = 0;
  $('dock').onpointerdown = (e) => {
    const b = e.target.closest('[data-a=click]');
    if (b && act.click) {
      hit = performance.now();
      act.click();
    }
  };
  $('dock').onclick = (e) => {
    const b = e.target.closest('button'),
      a = b && b.dataset.a;
    if (a === 'click' && performance.now() - hit < 900) return;
    if (a && act[a]) act[a]();
  };

  // ---------- Small drawings ----------
  const svg = (w, h, s) => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${s}</svg>`,
    dot = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`,
    bit = (x, y, w, h, c, a = 0, r = 2.5) =>
      `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="${r}" fill="${c}" transform="translate(${x} ${y}) rotate(${a})"/>`;
  const food = {
    formula: svg(
      50,
      50,
      `<path d="M9 24h32c0 11-7 17-16 17S9 35 9 24Z" fill="#7fb9c9"/><ellipse cx="25" cy="24" rx="16" ry="5" fill="#f6d9a0"/><path d="M19 15c0-3 3-3 3-6M27 15c0-3 3-3 3-6" fill="none" stroke="#c9a56a" stroke-width="2.200" stroke-linecap="round"/>`,
    ),
    plate: svg(
      50,
      50,
      bit(17, 19, 11, 8, '#c08a4c', 20) +
        bit(29, 16, 11, 8, '#a8713a', -25) +
        bit(34, 27, 11, 8, '#cf9b5d', 60) +
        bit(22, 31, 11, 8, '#b57c40', -10) +
        bit(33, 36, 8, 8, '#ee7d33', 15) +
        `<path d="M10 28c4-5 9-4 11 0-4 4-9 4-11 0Z" fill="#4d9b3e"/><path d="M24 40c1-5 6-6 9-3-1 5-6 6-9 3Z" fill="#6fb54b" transform="translate(-4 1)"/>`,
    ),
    greens: svg(
      50,
      50,
      `<path d="M20 26h9l2 14H18Z" fill="#9ccc6a"/>` +
        dot(15, 22, 7, '#3b8a3c') +
        dot(25, 16, 8.5, '#469b45') +
        dot(34, 22, 7, '#2f7a35') +
        dot(20, 25, 5.5, '#57a94d') +
        dot(30, 26, 5.5, '#3b8a3c') +
        dot(38, 36, 6, '#f08a35') +
        dot(38, 36, 2.6, '#ffb469'),
    ),
    corn: svg(
      50,
      50,
      `<g transform="rotate(28 25 25)"><rect x="18" y="8" width="14" height="32" rx="7" fill="#f6c02e"/><g fill="#ffde72">${[12, 18, 24, 30].map((y) => [21, 25, 29].map((x) => `<circle cx="${x}" cy="${y}" r="1.700"/>`).join('')).join('')}</g><path d="M17 26c-1 9 3 15 8 16 5-1 9-7 8-16-3 5-5 7-8 7s-5-2-8-7Z" fill="#6cab45"/></g>` +
        `<path d="M35 33c5-1 8 3 6 7s-9 4-10 0 1-6 4-7Z" fill="#e2483d"/>`,
    ),
    fruit: svg(
      50,
      50,
      `<ellipse cx="19" cy="24" rx="10" ry="14" fill="#f58a44" transform="rotate(-18 19 24)"/><ellipse cx="19" cy="24" rx="4" ry="7.500" fill="#d8612a" transform="rotate(-18 19 24)"/>` +
        dot(18, 21, 1.3, '#2c1c16') +
        dot(20, 25, 1.3, '#2c1c16') +
        dot(19, 29, 1.3, '#2c1c16') +
        dot(34, 31, 9.5, '#e5468c') +
        dot(34, 31, 7.2, '#fff') +
        [
          [31, 29],
          [35, 28],
          [37, 32],
          [33, 34],
          [34, 31],
        ]
          .map((a) => dot(a[0], a[1], 0.95, '#2a2a2a'))
          .join(''),
    ),
    seed: svg(
      50,
      50,
      [
        [17, 18, 20],
        [31, 16, -24],
        [24, 30, 4],
        [36, 31, 38],
        [14, 34, -38],
      ]
        .map(
          ([x, y, a]) =>
            `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M0-8C5-3 5 4 0 7-5 4-5-3 0-8Z" fill="#36302c"/><path d="M0-6v11M-2.200-2v5M2.200-2v5" stroke="#efe6d6" stroke-width="1.100" stroke-linecap="round"/></g>`,
        )
        .join(''),
    ),
  };
  const petal = (x, y, r, c, m) =>
    [0, 72, 144, 216, 288]
      .map(
        (a) =>
          `<ellipse cx="0" cy="${-r}" rx="${r * 0.62}" ry="${r * 0.9}" fill="${c}" transform="translate(${x} ${y}) rotate(${a})"/>`,
      )
      .join('') + dot(x, y, r * 0.42, m);
  const bulbs = (c) =>
    `<path d="M8 22c16 14 56 14 72 0" fill="none" stroke="#6d7f76" stroke-width="2.200"/>` +
    [
      [20, 33],
      [36, 38],
      [52, 38],
      [68, 33],
    ]
      .map(([x, y]) => dot(x, y + 5, 9, c + '55') + dot(x, y + 5, 5.5, c))
      .join('');
  const log = (c, d, e) =>
    `<rect x="10" y="30" width="68" height="16" rx="8" fill="${c}"/>${e}<ellipse cx="76" cy="38" rx="4.500" ry="8" fill="${d}"/>`;
  const deco = {
    perch: [
      log(
        '#8d6039',
        '#c79a68',
        '<path d="M22 34h18M34 41h22M50 35h12" stroke="#6f4827" stroke-width="2" stroke-linecap="round"/><path d="M30 30c0-7 4-10 9-12" stroke="#8d6039" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M39 18c4-5 10-4 12 0-4 4-9 4-12 0Z" fill="#6fb54b"/>',
      ),
      log(
        '#d9cfbb',
        '#c2ae88',
        '<rect x="11.500" y="31.500" width="63" height="13" rx="6.500" fill="#fbf9f2"/><path d="M20 33v5M31 38v6M43 32v6M55 39v5M64 33v4" stroke="#3f3a35" stroke-width="3" stroke-linecap="round"/>',
      ),
      log(
        '#d8b47c',
        '#a97c46',
        '<path d="M18 30l6 16M27 30l6 16M36 30l6 16M45 30l6 16M54 30l6 16M63 30l5 14" stroke="#a97c46" stroke-width="2.400"/>',
      ),
    ],
    toy: [
      `<circle cx="44" cy="38" r="17" fill="none" stroke="#a9bdb2" stroke-width="2.500" stroke-dasharray="5 6"/>`,
      `<path d="M44 6v58" stroke="#9c7b52" stroke-width="2.500"/>` +
        bit(44, 22, 26, 11, '#e2574c', -6, 3) +
        bit(44, 38, 26, 11, '#f4b942', 5, 3) +
        bit(44, 54, 26, 11, '#4fa3c0', -4, 3),
      `<path d="M44 6v12" stroke="#9c7b52" stroke-width="2.500"/><circle cx="44" cy="36" r="17" fill="none" stroke="#7cba55" stroke-width="6"/><path d="M37 60c0-7 2-9 7-9s7 2 7 9Z" fill="#f2b443"/>` +
        dot(44, 62, 2.5, '#8d6039'),
      `<path d="M44 6v14" stroke="#9c7b52" stroke-width="2.500"/>` +
        dot(44, 40, 19, '#e9a77a') +
        '<path d="M28 32c10 5 22 5 32 0M26 42c11 5 25 5 36 0M44 21c-7 11-7 27 0 38" stroke="#b9683d" stroke-width="2.400" fill="none"/>',
    ],
    bloom: ['#f0665c', '#ffffff', '#9a6fd0'].map(
      (c, i) =>
        `<path d="M44 74V46" stroke="#4d9b3e" stroke-width="3"/><path d="M44 66c7-8 14-7 17-3-5 6-12 6-17 3Z" fill="#6fb54b"/>` +
        petal(44, 32, 12, c, i === 1 ? '#f2b443' : '#ffe08a'),
    ),
    light: [bulbs('#f5b23c'), bulbs('#f77fa8')],
  };
  const thing = (k, i) => svg(88, 76, deco[k][i]);
  const egg = (crack) =>
    svg(
      46,
      46,
      `<rect width="46" height="46" fill="#bfe0d6"/><path d="M23 8c6.500 0 11.500 9 11.500 17a11.500 11.500 0 0 1-23 0C11.500 17 16.500 8 23 8Z" fill="#fff6ea"/><path d="M23 36.500A11.500 11.500 0 0 0 34.500 25c0-3-.700-6-1.800-8.700C33 27 28 33 16 34.300A11.400 11.400 0 0 0 23 36.500Z" fill="#ecd3b4"/>${crack ? '<path d="m15 22 4 3 3-4 4 5 4-4 3 3" fill="none" stroke="#8a6a48" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round"/>' : ''}`,
    );
  return {
    say,
    tick,
    cups,
    ic,
    food,
    thing,
    egg,
    orb,
    hold() {
      shown = 1e9;
    },
    fade() {
      shown = 0.01;
    },
  };
})();
