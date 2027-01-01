/* album.js: the trips the player sees: drawings of finds, the homecoming sheet, the collection book and the garden. All rules are in trip.js */
'use strict';
const makeAlbum = (X) => {
  const { L, W, esc } = X,
    T = Trip,
    $ = (id) => document.getElementById(id),
    now = () => X.now(),
    t = () => X.F && X.F.trip;
  // ---------- Drawings ----------
  const svg = (s, box = 50) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${box} ${box}" aria-hidden="true">${s}</svg>`,
    dot = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`,
    path = (d, c, s = '', w = 0) =>
      `<path d="${d}" fill="${c}"${s ? ` stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"` : ''}/>`,
    turn = (a, s, x = 25, y = 25) => `<g transform="rotate(${a} ${x} ${y})">${s}</g>`;
  const plume = (a, b, c, bars = '') =>
    turn(
      38,
      path('M25 5C34 12 35 27 26 38L25 40 24 38C15 27 16 12 25 5Z', a) +
        path('M25 5C34 12 35 27 26 38L25 40Z', b) +
        bars +
        path('M25 8V46', 'none', c, 1.5) +
        path('M17 21l5 4M33 17l-5 4M19 30l4 3', 'none', '#fff', 1.1),
    );
  const lobe = (x, y, a, c, d) =>
    `<g transform="translate(${x} ${y}) rotate(${a})">${path('M0 0C-9-3-11-13-5-15-2-16 0-13 0-12 0-13 2-16 5-15 11-13 9-3 0 0Z', c) + path('M-5-9Q0-5 5-9', 'none', d, 1.3)}</g>`;
  const ring = (n, r, rx, ry, c, x = 25, y = 25, o = 0) =>
    [...Array(n)]
      .map(
        (_, i) =>
          `<ellipse cx="0" cy="${-r}" rx="${rx}" ry="${ry}" fill="${Array.isArray(c) ? c[i % c.length] : c}" transform="translate(${x} ${y}) rotate(${(i * 360) / n + o})"/>`,
      )
      .join('');
  const ART = {
    leaf:
      path('M25 43C10 33 6 23 9 15 12 8 21 8 25 16 29 8 38 8 41 15 44 23 40 33 25 43Z', '#6aa84a') +
      path('M25 16V47M25 26l-9-6M25 26l9-6M25 34l-7-5M25 34l7-5', 'none', '#3f7a33', 1.6),
    sparrow: plume('#b98a5a', '#9a6d42', '#6b4a2d', path('M18 18l14-3M17 25l16-3M19 32l12-2', 'none', '#6b4a2d', 2)),
    dove: plume('#c3c9d1', '#a3abb6', '#7b8490'),
    jay: plume(
      '#4f9be0',
      '#2f74bd',
      '#1c3f6b',
      path('M18 15l13-2M17 20l16-2M17 25l16-2M19 30l12-2', 'none', '#17324f', 1.8),
    ),
    snail:
      path('M8 39C7 26 12 12 26 11 38 11 44 21 42 30 41 36 37 39 32 39Z', '#e0bd8d') +
      path('M34 30c0-6-4-10-9-10s-9 4-9 9 4 7 7 7 6-2 6-6-2-5-4-5-4 2-3 4', 'none', '#a4713f', 2.6) +
      path('M8 39C7 26 12 12 26 11', 'none', '#f5dfbd', 1.6),
    petal:
      ring(5, 10, 6.6, 10.5, '#fffdf6', 25, 26) +
      ring(5, 5.5, 3.2, 6, '#f8cf55', 25, 26) +
      ring(5, 15, 0.5, 4, '#eadfc4', 25, 26),
    peg: turn(
      28,
      path('M17 6h6v38h-4l-2-6Z', '#d9ae74') +
        path('M33 6h-6v38h4l2-6Z', '#c4955a') +
        `<rect x="14" y="19" width="22" height="6" rx="3" fill="#9aa6a4"/>` +
        path('M18 10v7M31 10v7', 'none', '#a67a43', 1.2),
    ),
    twig:
      path('M24 46C25 36 24 31 23 26M23 26C20 19 15 14 11 6M23 27C28 20 34 17 38 8', 'none', '#7d5838', 4.4) +
      path('M33 17c5 1 8-1 10-4-4-2-8-1-10 4Z', '#78b152') +
      path('M15 13c-4 2-8 1-10-2 3-3 7-2 10 2Z', '#5d9a42') +
      path('M24 42C25 35 24 31 24 28', 'none', '#a57c55', 1.3),
    clover:
      path('M25 25C26 34 28 40 32 46', 'none', '#4b8238', 2.6) +
      lobe(25, 25, 0, '#5fa64a', '#a8d58c') +
      lobe(25, 25, 118, '#559b42', '#a8d58c') +
      lobe(25, 25, -118, '#559b42', '#a8d58c'),
    clover4:
      path('M25 24C27 34 30 40 35 46', 'none', '#2f7a4a', 2.6) +
      [45, 135, 225, 315].map((a) => lobe(25, 24, a, '#34a05c', '#c9f0b4')).join('') +
      dot(25, 24, 1.8, '#f4d35e'),
    button:
      dot(25, 26, 17, '#3d7fb8') +
      dot(25, 25, 17, '#62a8dd') +
      `<circle cx="25" cy="25" r="12.5" fill="none" stroke="#3d7fb8" stroke-width="2"/>` +
      [
        [21, 21],
        [29, 21],
        [21, 29],
        [29, 29],
      ]
        .map((a) => dot(...a, 2.2, '#1e4a70'))
        .join('') +
      path('M21 21l8 8M29 21l-8 8', 'none', '#fff', 1.5),
    ribbon:
      path('M25 22C19 10 7 10 8 19 9 27 19 26 25 22Z', '#d63d45') +
      path('M25 22C31 10 43 10 42 19 41 27 31 26 25 22Z', '#e4525a') +
      path('M23 23C20 32 15 37 11 44l8-2 3 4C24 38 26 31 27 23Z', '#c22f39') +
      path('M27 23C29 32 34 37 39 43l-8-1-2 5C26 38 25 31 24 23Z', '#d63d45') +
      `<rect x="20.500" y="17.500" width="9" height="9" rx="3.500" fill="#f0737a"/>`,
    marble:
      dot(25, 26, 16, '#2c7f8d') +
      dot(25, 25, 16, '#8fd9dd') +
      path('M13 31C18 17 29 34 37 17 37 28 28 38 13 31Z', '#e9604f') +
      path('M13 26C19 13 28 27 34 13', 'none', '#f7c948', 2.6) +
      `<ellipse cx="19" cy="17" rx="4.500" ry="2.800" fill="#fff" opacity=".9" transform="rotate(-35 19 17)"/>`,
    key: turn(
      40,
      `<circle cx="25" cy="13" r="7.500" fill="none" stroke="#c2923a" stroke-width="4"/>` +
        path('M25 21V44M25 43h7M25 36h5.500', 'none', '#c2923a', 4) +
        path('M20 9a6.500 6.500 0 0 1 5-3M24 23v18', 'none', '#f1d489', 1.4),
    ),
    apple:
      ring(5, 10.5, 7.4, 9.5, '#fbd3dc', 25, 25) +
      ring(5, 7.5, 5, 6.5, '#fff', 25, 25) +
      ring(10, 6, 0.6, 5, '#e08a9d', 25, 25) +
      ring(10, 10.5, 1.4, 1.4, '#f2b93c', 25, 25) +
      dot(25, 25, 2.4, '#b9cf6a'),
    stem:
      path('M25 46C25 36 25 28 25 6', 'none', '#7b5a35', 2.4) +
      path('M25 31C14 31 9 24 9 15 19 15 25 21 25 31Z', '#5c9e46') +
      path('M25 24C35 24 41 17 41 8 31 8 25 14 25 24Z', '#74b556') +
      path('M25 41C34 41 39 36 40 29 31 28 26 33 25 41Z', '#4e8f3d') +
      path('M23 28L13 18M27 21 37 11M27 38l9-7', 'none', '#cfe8b4', 1.2),
    pit:
      `<ellipse cx="25" cy="28" rx="12" ry="14" fill="#c99a6b"/>` +
      path('M25 14C31 20 31 36 25 42', 'none', '#8d6238', 2) +
      `<ellipse cx="19.500" cy="23" rx="2.600" ry="5" fill="#e8c69f" transform="rotate(16 19 23)"/>` +
      path('M25 14C25 9 29 6 34 5', 'none', '#6d8a3b', 2),
    cork: turn(
      -24,
      `<rect x="16" y="9" width="18" height="32" rx="3.500" fill="#d3a873"/><ellipse cx="25" cy="10.500" rx="9" ry="3.200" fill="#e9c999"/>` +
        [
          [20, 20],
          [28, 17],
          [24, 27],
          [30, 31],
          [20, 35],
          [27, 37],
        ]
          .map((a) => `<ellipse cx="${a[0]}" cy="${a[1]}" rx="1.700" ry="1" fill="#94693a"/>`)
          .join('') +
        path('M34 24l-4 2 4 3Z', '#fffdf6'),
    ),
    bark:
      path(
        'M12 8C18 5 24 9 30 6 37 5 40 9 38 16 36 23 41 29 38 37 36 45 28 42 22 44 14 46 10 42 12 34 14 27 9 20 12 8Z',
        '#a8794e',
      ) +
      path('M17 12c-2 8 3 13 0 22M24 12c-3 9 3 15 0 27M31 11c-2 8 3 14 1 26', 'none', '#6e4a2c', 2) +
      path('M20.500 13c-2 9 3 14 0 24M27.500 12c-2 9 3 14 1 25', 'none', '#cda277', 1.2),
    berry:
      path('M25 6C25 12 21 16 17 22M25 6C27 13 31 17 33 23M25 6C25 15 25 24 25 31', 'none', '#6d8a3b', 2) +
      [
        [16, 27],
        [34, 28],
        [25, 36],
      ]
        .map(
          ([x, y]) => dot(x, y, 7.5, '#5b4aa3') + dot(x - 2.4, y - 2.6, 2, '#a99ae0') + dot(x, y + 5, 1.4, '#33276b'),
        )
        .join('') +
      path('M25 9c5-6 11-5 14-2-4 5-10 6-14 2Z', '#6fb54b'),
    comb: [
      [17, 14],
      [31, 14],
      [10, 26],
      [24, 26],
      [38, 26],
      [17, 38],
      [31, 38],
    ]
      .map(
        ([x, y], i) =>
          `<path d="M${x} ${y - 7.8}l6.800 3.900v7.800l-6.800 3.900-6.800-3.900v-7.800Z" fill="${i % 3 === 1 ? '#f6b52f' : '#fbd061'}" stroke="#c9861c" stroke-width="2.200" stroke-linejoin="round"/>`,
      )
      .join(''),
    tag: turn(
      -14,
      path('M14 15h26v24H14l-7-12Z', '#d9ae74', '#a67a43', 1.6) +
        dot(14, 27, 2.6, '#7a5630') +
        path('M20 23h15M20 30h11', 'none', '#6b4a2d', 2.2) +
        path('M14 27C9 18 8 12 14 6', 'none', '#8b9a92', 1.6),
    ),
    robin:
      path('M10 27C10 15 17 7 25 7S40 15 40 27l-4-3-4 4-4-4-4 4-4-4-4 4-3-4Z', '#86cfd3') +
      path('M12 33l4-3 4 4 4-4 4 4 4-4 5 3C36 40 31 45 25 45S13 40 12 33Z', '#6fbcc4') +
      [
        [20, 16],
        [28, 13],
        [32, 20],
        [24, 21],
        [22, 39],
        [29, 38],
      ]
        .map((a) => dot(...a, 1.1, '#7a5a3c'))
        .join('') +
      `<ellipse cx="18" cy="17" rx="2.200" ry="5" fill="#c4ecec" transform="rotate(24 18 17)"/>`,
    gold:
      path('M25 5C37 13 41 25 25 42 9 25 13 13 25 5Z', '#eab02c') +
      path('M25 5C37 13 41 25 25 42Z', '#f7cf5b') +
      path('M25 9V47M25 18l-7-3M25 18l7-3M25 26l-9-4M25 26l9-4M25 33l-6-3M25 33l6-3', 'none', '#b27a12', 1.5) +
      path('M9 10l1.500 3L14 14l-3.500 1L9 18l-1-3-3-1 3-1ZM41 33l1 2.500 3 1-3 1-1 2.500-1-2.500-3-1 3-1Z', '#fff3c2'),
    stone:
      `<ellipse cx="25" cy="30" rx="18" ry="10.500" fill="#7c8a90"/><ellipse cx="25" cy="27.500" rx="18" ry="10.500" fill="#a5b1b5"/>` +
      path('M10 25C18 31 32 32 41 25', 'none', '#e4eaeb', 2.4) +
      path('M15 21c5-3 12-4 18-2', 'none', '#c6cfd2', 1.8),
    shell:
      path('M25 42C10 36 5 23 11 14 17 6 33 6 39 14 45 23 40 36 25 42Z', '#e9c7b1') +
      path('M25 41L13 14M25 41L19 10M25 41V8M25 41L31 10M25 41L37 14', 'none', '#c58f76', 1.7) +
      path('M9 23C18 29 32 29 41 23M13 32c7 4 17 4 24 0', 'none', '#f7e4d8', 1.7) +
      path('M20 41h10l-2 4h-6Z', '#c58f76'),
    reed:
      path('M24 47C24 36 25 30 26 24', 'none', '#6f8f3c', 2.4) +
      path('M22 47C18 34 12 25 8 20 17 24 23 33 25 47ZM26 47C29 36 34 29 42 25 36 32 30 38 28 47Z', '#8bb04f') +
      turn(
        6,
        `<rect x="21.500" y="7" width="8" height="20" rx="4" fill="#7a4a26"/>` +
          path('M24 10v13', 'none', '#a9713f', 1.6) +
          path('M25.500 7V3', 'none', '#6f8f3c', 1.8),
      ),
    duck: plume(
      '#5e7f78',
      '#3f5f5a',
      '#26413d',
      path('M17 27l16-3M18 31l14-2', 'none', '#e9efe9', 2.4) + path('M17 20l16-3', 'none', '#7fd0b8', 2),
    ),
    king: plume(
      '#1fa3c9',
      '#0f78a8',
      '#7a4a26',
      path('M18 16l14-3M17 22l16-3M18 28l15-3', 'none', '#9be6f5', 1.7) + path('M20 34l9-2', 'none', '#f08a35', 3),
    ),
    drift:
      path('M5 31C12 23 20 28 27 21 33 15 38 17 44 11 45 17 41 22 35 25 28 30 22 35 14 35 9 36 5 35 5 31Z', '#b9a58b') +
      path('M24 24C25 16 21 12 22 7 27 10 30 14 30 20Z', '#a8937a') +
      path('M10 31c8-4 14 0 21-7M19 32c6-2 10-5 14-8', 'none', '#806c54', 1.5),
    willow: turn(
      30,
      path('M25 3C33 15 32 33 25 47 18 33 17 15 25 3Z', '#93b85a') +
        path('M25 3C33 15 32 33 25 47Z', '#a9cb70') +
        path('M25 6V48M25 17l-4-4M25 17l4-4M25 26l-5-4M25 26l5-4M25 35l-4-4M25 35l4-4', 'none', '#5f8534', 1.3),
    ),
    horse: turn(
      18,
      `<rect x="21" y="19" width="8" height="28" rx="2" fill="#6ba35a"/><rect x="21" y="3" width="8" height="12" rx="3" fill="#7db56a"/>` +
        [19, 29, 39].map((y) => path(`M20 ${y}h10l-1.500 4h-7Z`, '#35523a')).join('') +
        path('M20.500 13.500h9', 'none', '#35523a', 2.6) +
        path('M23 24v3M23 34v3M23 6v5', 'none', '#b4dba2', 1.4),
    ),
    glass:
      path('M12 17C18 8 31 8 39 15 44 22 39 36 30 40 20 43 9 36 8 28 8 23 10 20 12 17Z', '#5fb8a0') +
      path('M15 19C20 12 30 12 36 17 39 23 35 33 28 36 20 38 13 33 12 27Z', '#8ed8c2') +
      path('M17 21c4-4 9-5 14-4', 'none', '#e6fbf4', 2.8),
    boat:
      path('M5 28H45L36 41H14Z', '#f4f6f2', '#b9c7c0', 1.5) +
      path('M25 9L37 28H13Z', '#ffffff', '#b9c7c0', 1.5) +
      path('M25 9V28L37 28Z', '#dfe8e3') +
      path('M25 28L36 41H14Z', '#e6ede9') +
      path('M6 45c4-3 7-3 11 0s8 3 12 0 8-3 14 0', 'none', '#67b7d1', 2.4),
    pearl:
      path('M6 30C10 18 40 18 44 30 40 43 10 43 6 30Z', '#8f9aa8') +
      path('M10 30C14 22 36 22 40 30 36 38 14 38 10 30Z', '#e8dfee') +
      dot(25, 27, 8.5, '#cfc4dc') +
      dot(25, 26, 8.5, '#f8f3f8') +
      `<ellipse cx="22" cy="22.500" rx="2.800" ry="1.900" fill="#fff"/>` +
      path('M20 31c4 2 8 1 11-3', 'none', '#e3c8dd', 1.6),
    bottle: turn(
      32,
      path('M20 14V9h10v5c0 4 6 5 6 11v15a5 5 0 0 1-5 5H19a5 5 0 0 1-5-5V25c0-6 6-7 6-11Z', '#a9dccf') +
        `<rect x="21" y="3" width="8" height="8" rx="2" fill="#c08a4c"/><rect x="19" y="23" width="12" height="18" rx="2.500" fill="#fbf0d6"/>` +
        path('M22 28h6M22 32h6M22 36h4', 'none', '#a67a43', 1.5) +
        path('M17 25v13', 'none', '#eefcf7', 2),
    ),
    acorn:
      path('M13 22C13 36 19 43 25 47 31 43 37 36 37 22Z', '#c58a45') +
      path('M17 25c0 8 3 13 6 16', 'none', '#e6b678', 2.4) +
      path('M10 23C10 13 17 9 25 9S40 13 40 23C35 26 15 26 10 23Z', '#7a5230') +
      path('M14 20c7 2 15 2 22 0M16 15c6 2 12 2 18 0', 'none', '#a1734a', 1.6) +
      path('M25 9C25 6 26 4 29 3', 'none', '#5f3f24', 2.6),
    fern:
      path('M17 47C19 36 18 28 19 21 20 11 34 8 38 17 41 25 32 31 27 26 23 21 29 16 32 20', 'none', '#6aa544', 4.6) +
      path(
        'M18 40l-7-4M18.500 33l-8-3M18 26l-7-5M20 18l-5-7M27 11l-2-7M36 13l5-5M40 21l6 0M37 28l4 4',
        'none',
        '#86bf5b',
        2.6,
      ),
    moss:
      path('M6 35C5 27 10 25 12 21 15 14 21 17 25 13 31 9 34 17 38 18 44 20 45 29 44 35 38 41 12 41 6 35Z', '#5f8f36') +
      path('M10 33C12 25 17 26 20 21 25 18 29 22 33 22 38 24 40 29 40 33Z', '#7fb04a') +
      [
        [15, 28],
        [22, 25],
        [30, 26],
        [36, 30],
        [25, 32],
        [18, 34],
        [32, 34],
      ]
        .map((a) => dot(...a, 1.7, '#a9d072'))
        .join('') +
      path('M22 14V7M31 13V5', 'none', '#8a6a3a', 1.3) +
      dot(22, 6, 1.8, '#b5803f') +
      dot(31, 4.5, 1.8, '#b5803f'),
    shroom:
      path('M20 25C21 35 19 41 18 45 22 48 29 48 32 45 31 41 29 35 30 25Z', '#f4ead6') +
      path('M20 32c3 2 7 2 10 0', 'none', '#d8c8a6', 2) +
      path('M5 27C6 13 15 6 25 6S44 13 45 27C36 31 14 31 5 27Z', '#d2392c') +
      [
        [16, 17, 3.2],
        [27, 12, 2.6],
        [35, 20, 3],
        [24, 22, 2.4],
        [11, 24, 1.8],
      ]
        .map((a) => dot(...a, '#fff7ea'))
        .join(''),
    glow:
      dot(25, 25, 22, '#d9f7ea') +
      [
        [17, 1, 0],
        [33, 0.8, 5],
      ]
        .map(
          ([x, s, y]) =>
            `<g transform="translate(${x} ${26 + y}) scale(${s})">${path('M-3 0C-2 8-3 13-4 18H4C3 13 2 8 3 0Z', '#bff2dc') + path('M-13 1C-12-10-6-15 0-15S12-10 13 1C7 4-7 4-13 1Z', '#35c79a') + path('M-9-3C-7-9-3-11 1-11', 'none', '#c9ffe9', 2.2)}</g>`,
        )
        .join('') +
      dot(8, 14, 1.3, '#35c79a') +
      dot(43, 13, 1.5, '#35c79a') +
      dot(25, 6, 1.2, '#35c79a'),
    walnut:
      path('M7 25C7 14 15 9 25 9S43 14 43 25 35 42 25 42 7 36 7 25Z', '#a8763f') +
      path('M11 25C11 17 17 13 25 13S39 17 39 25 33 38 25 38 11 33 11 25Z', '#6b4523') +
      path('M25 14V37M18 17c3 4-3 7 0 11 2 3 0 5 1 8M32 17c-3 4 3 7 0 11-2 3 0 5-1 8', 'none', '#c79a63', 2),
    maple:
      path(
        'M25 4L29 13 35 10 34 19 44 16 41 22 47 26 37 31 38 35 27 34 25 38 23 34 12 35 13 31 3 26 9 22 6 16 16 19 15 10 21 13Z',
        '#d8472b',
      ) + path('M25 9V47M25 32L12 21M25 32L38 21M25 33l-9 0M25 33l9 0', 'none', '#8f2616', 1.5),
    vine:
      path(
        'M13 38C4 28 9 11 25 10 40 10 45 25 37 34 30 41 17 37 17 27 17 19 29 16 32 24 33 30 25 32 24 27',
        'none',
        '#7a5a34',
        3.4,
      ) +
      [
        [10, 22, -60],
        [22, 10, 20],
        [39, 17, 70],
        [36, 36, 150],
        [20, 37, 200],
      ]
        .map(
          ([x, y, a]) =>
            `<g transform="translate(${x} ${y}) rotate(${a})">${path('M0 0C-5-3-5-8 0-11 5-8 5-3 0 0Z', '#74ad48')}</g>`,
        )
        .join(''),
    owl: plume(
      '#d9c3a0',
      '#b89868',
      '#6b4f30',
      path('M20 15l10-2M20 21l11-2M20 27l11-2M22 33l7-1.5', 'none', '#7d5c37', 2.8),
    ),
    eagle: plume('#6f5138', '#4c3524', '#2c1f15', path('M20 11l9-2M18 15l13-2', 'none', '#f4ede0', 4)),
    beetle:
      path('M24 7C11 10 7 27 14 42 21 43 24 37 24 30Z', '#1f9e7a') +
      path('M26 7C39 10 43 27 36 42 29 43 26 37 26 30Z', '#2b7fc4') +
      path('M20 13C14 19 13 28 16 36', 'none', '#b6f07a', 2.6) +
      path('M31 13c5 6 6 14 4 22', 'none', '#c79bf5', 2.6) +
      path('M18 20c-1 5 0 9 1 13M32 20c1 5 0 9-1 13', 'none', '#0f5a5f', 1.2),
    chime:
      path('M20 9a5 5 0 0 1 10 0', 'none', '#8f6a24', 3) +
      path('M25 10C35 10 36 20 37 28 38 33 41 35 42 38H8C9 35 12 33 13 28 14 20 15 10 25 10Z', '#d7a440') +
      path('M19 15c-3 5-3 11-4 17', 'none', '#f7dc93', 2.6) +
      dot(25, 41, 4, '#9a7128') +
      path('M9 37.500h32M14 30h22', 'none', '#a87b28', 1.8),
    amber:
      path('M14 12C20 5 34 6 40 15 45 24 40 38 30 43 19 46 7 37 7 27 7 20 10 16 14 12Z', '#e08a1c') +
      path('M15 16C21 10 32 11 36 18 40 26 35 35 28 38 20 40 12 34 12 26 12 21 13 19 15 16Z', '#f6b13c') +
      path('M21 28l-4 4M23 30l-2 5M29 28l5 3M27 30l3 5M22 22l-4-2M28 21l3-4', 'none', '#5b3510', 1.3) +
      `<ellipse cx="25" cy="25" rx="3.400" ry="5.500" fill="#5b3510"/>` +
      dot(25, 18.5, 2.3, '#5b3510') +
      path('M15 21c2-4 5-6 9-6', 'none', '#fff0c4', 2.6),
    cone:
      path('M25 5C36 11 41 24 37 35 34 43 29 46 25 46S16 43 13 35C9 24 14 11 25 5Z', '#8d5f38') +
      [
        [25, 12],
        [19, 19],
        [31, 19],
        [14, 27],
        [25, 26],
        [36, 27],
        [19, 34],
        [31, 34],
        [25, 41],
      ]
        .map(([x, y]) =>
          path(`M${x - 6} ${y - 2}Q${x} ${y - 7} ${x + 6} ${y - 2}L${x} ${y + 5}Z`, '#b98554', '#6b4425', 1.2),
        )
        .join(''),
    gentian:
      path('M25 26C26 36 25 41 25 48', 'none', '#4d8f3b', 2.6) +
      path('M25 43C17 43 12 38 11 32 19 32 24 37 25 43ZM25 40C33 40 38 35 39 29 31 29 26 34 25 40Z', '#5d9a42') +
      ring(5, 9, 5, 8, '#2f55c8', 25, 20) +
      ring(5, 9.5, 1.2, 5.8, '#7f9cf2', 25, 20) +
      dot(25, 20, 3.8, '#e8eefc') +
      dot(25, 20, 1.9, '#f4c94e'),
    wool:
      [
        [16, 28, 9],
        [25, 21, 10],
        [35, 27, 9],
        [22, 33, 9],
        [31, 34, 8],
      ]
        .map((a) => dot(...a, '#efe9dc'))
        .join('') +
      path(
        'M13 27c2-5 7-5 7 0s-5 4-4 1M24 19c3-4 8-2 7 2s-6 3-5 0M32 29c3-3 7 0 5 3s-6 1-4-1M20 35c3-3 7-1 6 2',
        'none',
        '#cbbfa6',
        1.9,
      ),
    slate:
      path('M8 16L32 8 44 24 36 41 13 43 6 30Z', '#5d6b7a') +
      path('M8 16L32 8 44 24 22 30Z', '#7a8a9a') +
      path('M8 16L22 30 13 43 6 30Z', '#4a5665') +
      path('M14 17l17-5M20 25l18-4M27 35l9-3', 'none', '#a6b4c1', 1.5),
    needle:
      path('M25 47C25 33 26 20 25 6', 'none', '#7a5636', 2.8) +
      [...Array(9)]
        .map((_, i) => {
          const y = 8 + i * 4;
          return path(
            `M25 ${y + 3}L${10 + Math.abs(i - 4)} ${y - 4}M25 ${y + 3}L${40 - Math.abs(i - 4)} ${y - 4}M25 ${y + 5}L${12 + Math.abs(i - 4)} ${y + 1}M25 ${y + 5}L${38 - Math.abs(i - 4)} ${y + 1}`,
            'none',
            i % 2 ? '#3f7a4a' : '#579860',
            1.9,
          );
        })
        .join(''),
    lichen:
      path('M7 27C6 15 15 8 26 9 38 9 45 18 43 29 41 39 31 43 21 41 12 40 8 35 7 27Z', '#8f9596') +
      [
        [18, 20, 7],
        [30, 18, 5.5],
        [27, 30, 7.5],
        [15, 32, 4.5],
        [37, 27, 4],
      ]
        .map(
          ([x, y, r]) =>
            ring(7, r * 0.75, r * 0.42, r * 0.5, '#f0902c', x, y) +
            dot(x, y, r * 0.62, '#f7b04a') +
            dot(x, y, r * 0.25, '#c8641a'),
        )
        .join(''),
    rowan:
      path(
        'M25 4C25 12 25 16 25 22M25 14C18 18 15 21 13 26M25 14C32 18 35 21 37 26M25 18C22 24 21 28 20 33M25 18C28 24 29 28 30 33',
        'none',
        '#6b7f3a',
        1.9,
      ) +
      [
        [12, 28],
        [38, 28],
        [20, 26],
        [30, 26],
        [25, 32],
        [17, 36],
        [33, 36],
        [25, 42],
      ]
        .map(([x, y]) => dot(x, y, 5, '#d8352b') + dot(x - 1.6, y - 1.7, 1.3, '#ff9a8c'))
        .join('') +
      path('M25 9C31 3 38 4 42 8 37 13 30 13 25 9Z', '#7cab4a'),
    quartz:
      path('M17 46L13 22 20 8 27 20 28 46Z', '#bfe3f0') +
      path('M20 8L27 20 28 46 21 46Z', '#e8f8fd') +
      path('M28 46L29 26 35 16 41 27 38 46Z', '#a4d2e6') +
      path('M35 16L41 27 38 46 34 46Z', '#d3eef8') +
      path('M12 46L6 33 10 27 16 34 17 46Z', '#cfeaf4') +
      path('M17 24v16M32 29v12', 'none', '#fff', 1.7) +
      path('M41 8l1.200 3 3 1.200-3 1.200-1.200 3-1.200-3-3-1.200 3-1.200Z', '#fff', '#a4d2e6', 0.8),
    flag:
      path('M13 5V47', 'none', '#8a6238', 3) +
      path('M14 7C22 3 28 12 42 8 40 14 41 20 43 26 30 30 23 21 14 26Z', '#e2553f') +
      path('M14 13C22 9 28 18 41.500 14L42 20C29 24 22 15 14 20Z', '#fff3dc') +
      dot(13, 5, 2.4, '#d7a440'),
    edel:
      path('M25 28C26 37 25 42 24 48', 'none', '#7f9b74', 2.6) +
      ring(8, 11.5, 3.8, 9.5, ['#f8f8f2', '#e4e9df'], 25, 22) +
      ring(8, 11, 0.7, 6, '#c3cdbd', 25, 22) +
      [
        [25, 22],
        [20.5, 20],
        [29.5, 20],
        [22, 26.5],
        [28, 26.5],
        [25, 16.8],
      ]
        .map((a) => dot(...a, 2.9, '#e9c94f') + dot(...a, 1.2, '#a9862a'))
        .join(''),
    star:
      path('M10 24C10 13 20 7 30 9 40 12 45 22 41 32 37 42 24 45 16 40 10 36 9 30 10 24Z', '#4d4a55') +
      path('M14 23C15 15 22 12 29 13 36 15 39 22 37 29', 'none', '#7d7988', 2.6) +
      [
        [20, 24, 3.4],
        [30, 21, 2.4],
        [27, 33, 3.8],
        [18, 33, 2],
        [36, 29, 2],
      ]
        .map((a) => dot(...a, '#322f3a'))
        .join('') +
      path('M23 19l4 3-1 5 5 2M33 34l-3 4', 'none', '#ff9d3c', 1.9) +
      path(
        'M8 7l1.300 3.200L12.500 11.500l-3.200 1.300L8 16l-1.300-3.200L3.500 11.500l3.200-1.300ZM44 40l1 2.400 2.400 1-2.400 1-1 2.400-1-2.400-2.400-1 2.400-1Z',
        '#ffc65c',
      ),
    seed:
      path('M25 10C35 17 36 32 25 41 14 32 15 17 25 10Z', '#8a5f3a') +
      path('M25 10C31 18 31 32 25 41Z', '#a87850') +
      path('M25 13V38M20 19c-1.500 5-1 11 1.500 15M30 19c1.500 5 1 11-1.500 15', 'none', '#f0dcb8', 1.5),
    tale:
      path('M9 13h32a3 3 0 0 1 3 3v17a3 3 0 0 1-3 3H26l-9 8v-8H9a3 3 0 0 1-3-3V16a3 3 0 0 1 3-3Z', '#dfeee6') +
      path('M14 21h22M14 28h15', 'none', '#7da392', 2.6),
  };
  const stalk =
    path('M25 26C26 36 25 41 25 48', 'none', '#4d8f3b', 2.6) + path('M25 41c5-6 10-6 13-4-3 5-8 6-13 4Z', '#6fb54b');
  const bell = (x, y, a) =>
    `<g transform="translate(${x} ${y}) rotate(${a})">${path('M-4 0C-5 7-6 9-8 11l4-1 4 2 4-2 4 1C6 9 5 7 4 0 2-3-2-3-4 0Z', '#5b74dc')}</g>`;
  const FLOWER = {
    sun:
      stalk +
      ring(14, 12, 3, 6.5, ['#f7b718', '#ffd23f'], 25, 19) +
      dot(25, 19, 7.5, '#6b3f1c') +
      ring(8, 4.4, 0.8, 0.8, '#a86c33', 25, 19),
    daisy: stalk + ring(12, 9.5, 2.5, 6, ['#fff', '#eef1ee'], 25, 19) + dot(25, 19, 4.6, '#f4b92e'),
    cosmos: stalk + ring(8, 9, 4.4, 7.5, ['#f08abb', '#e56ba5'], 25, 19) + dot(25, 19, 3.6, '#f6c445'),
    poppy:
      stalk +
      path('M10 14C12 4 22 5 25 9 28 5 38 4 40 14 42 25 33 31 25 31S8 25 10 14Z', '#e8402c') +
      path('M14 16c5-4 9-2 11 3 2-5 6-7 11-3-1 9-6 12-11 12s-10-3-11-12Z', '#f7674c') +
      dot(25, 20, 4, '#2c2622'),
    mari:
      stalk +
      ring(13, 10.5, 3.2, 5, '#ee7d14', 25, 19) +
      ring(10, 7, 3, 4.5, '#f99a22', 25, 19) +
      ring(7, 3.4, 2.4, 3.6, '#ffb93d', 25, 19) +
      dot(25, 19, 2, '#ffd873'),
    tulip:
      stalk +
      path('M14 9c4 1 6 3 7 5 1-4 2-7 4-9 2 2 3 5 4 9 1-2 3-4 7-5 2 11-1 21-11 21S12 20 14 9Z', '#ef5a6f') +
      path('M21 14c-1 7 0 12 4 16 4-4 5-9 4-16-1-4-2-7-4-9-2 2-3 5-4 9Z', '#f98896'),
    lav: [
      [-9, 14, -14],
      [0, 6, 0],
      [9, 14, 14],
    ]
      .map(([x, y, a]) =>
        turn(
          a,
          path(`M${25 + x} ${y + 18}V48`, 'none', '#5f9a55', 2) +
            [0, 5, 10, 15, 20]
              .map(
                (k, i) =>
                  dot(23 + x, y + k, 2.9 - i * -0.2, i % 2 ? '#7f62c6' : '#9b7fe0') +
                  dot(27 + x, y + k + 2, 2.9, i % 2 ? '#9b7fe0' : '#6b4fb3'),
              )
              .join(''),
          25,
          46,
        ),
      )
      .join(''),
    bell:
      path('M20 48C18 30 18 14 28 7 33 5 38 8 40 12', 'none', '#4d8f3b', 2.6) +
      bell(40, 13, -6) +
      bell(31, 13, 6) +
      bell(22, 20, 14) +
      bell(26, 31, -10) +
      path('M20 46c-4-8-9-10-13-9 2 6 7 9 13 9Z', '#6fb54b'),
    hib:
      stalk +
      ring(5, 10, 8, 9.5, ['#ff5d7d', '#f2476b'], 25, 20) +
      ring(5, 5, 2.4, 5, '#a3153f', 25, 20) +
      path('M25 20C29 16 32 12 34 7', 'none', '#ffd3b0', 2.4) +
      dot(34, 6, 2, '#ffd84f') +
      dot(31.5, 8, 1.4, '#ffd84f'),
    orchid:
      path('M12 48C10 28 16 12 38 8', 'none', '#4d8f3b', 2.6) +
      [
        [36, 12, 0.8],
        [24, 17, 1],
        [15, 29, 0.9],
      ]
        .map(
          ([x, y, s]) =>
            `<g transform="translate(${x} ${y}) scale(${s})">${ring(3, 6, 3.4, 5.6, '#9fb6ff', 0, 0) + ring(2, 5.5, 4.6, 5.6, '#6c8af0', 0, 0, 90) + path('M-3 1C-3 6 3 6 3 1Z', '#4336a8') + dot(0, 0, 1.4, '#fff')}</g>`,
        )
        .join(''),
  };
  const YOUNG = [
    path('M25 44V36', 'none', '#5d9a42', 2.6) +
      path('M25 37c-7 1-10-3-10-7 6-1 10 2 10 7ZM25 37c7 1 10-3 10-7-6-1-10 2-10 7Z', '#7cc057'),
    path('M25 46V22', 'none', '#4d8f3b', 2.6) +
      [
        [25, 38, 1],
        [25, 30, 0.85],
        [25, 24, 0.7],
      ]
        .map(
          ([x, y, s]) =>
            `<g transform="translate(${x} ${y}) scale(${s})">${path('M0 0c-9 1-13-4-13-9 8-1 13 3 13 9ZM0 0c9 1 13-4 13-9-8-1-13 3-13 9Z', '#6fb54b')}</g>`,
        )
        .join(''),
    path('M25 47V18', 'none', '#4d8f3b', 2.6) +
      path('M25 40c-9 1-13-4-13-9 8-1 13 3 13 9ZM25 34c9 1 13-4 13-9-8-1-13 3-13 9Z', '#6fb54b') +
      path('M25 22c-6-3-6-11 0-17 6 6 6 14 0 17Z', '#a9cf6a') +
      path('M25 22c-6-3-6-8-4-12 2 4 4 8 4 12ZM25 22c6-3 6-8 4-12-2 4-4 8-4 12Z', '#5d9a42'),
  ];
  const art = (id) => svg(ART[id] || ART.tale),
    RANK = ['', tr('ไม่บ่อยนัก', 'Uncommon'), tr('หายาก', 'Rare')],
    days = (ms) => X.dur(ms).split(' ').slice(0, 2).join(' '),
    day = (d) => new Date(d).toLocaleDateString(LOCALE, { day: 'numeric', month: 'short' });
  const name = (id) => (X.F.birds.find((b) => b.id === id) || {}).name || (t().who[id] || [])[0] || tr('นก', 'Birdie');

  // ---------- Garden corner: the shelf in the aviary ----------
  const MESH = ['sprout', 'young', 'bud'],
    shown = () => t().plants.slice(-8);
  function shelf() {
    if (!X.F || !X.F.trip || X.S.demo) return W.garden([], []);
    W.garden(
      shown().map((p, i) => {
        const s = T.stage(p, now());
        return { k: s > 2 ? 'p_' + p[0] : MESH[s], r: ((p[1] / 1e3) % 7) * 0.25 - 0.8 };
      }),
      t().show.map((id) => ({ id, svg: art(id) })),
    );
  }

  // ---------- Back home ----------
  const card = (r, i) => {
    const id = r[5],
      f = T.find(id),
      n = f && t().got[id] ? t().got[id][1] : 0;
    return `<article class="trip"><canvas width="640" height="480" data-i="${i}" role="img" aria-label="${esc(T.line(X.F, r))}"></canvas><p class="cap">${esc(T.line(X.F, r))}<small>${T.place(r[2]).th}${['', tr(' ฝ่าพายุมา', ', through a storm'), tr(' วันหิมะตก', ', on a snowy day'), tr(' วันอากาศหนาวจัด', ', on a freezing day')][r[7]] || ''}</small></p>${id ? `<div class="got">${art(id)}<span><b>${id === 'seed' ? tr('เมล็ดปริศนา', 'Mystery seed') : f[1]}</b><small>${id === 'seed' ? tr('ปลูกแล้วรอดูว่าจะเป็นดอกอะไร', 'Plant it and wait to see which flower it is') : f[3]}</small></span>${f && n < 2 ? tr('<em>ชิ้นใหม่</em>', '<em>New</em>') : f && f[2] ? `<em>${RANK[f[2]]}</em>` : f ? `<em class="dup">${tr(`มี ${n}`, `You have ${n}`)}</em>` : ''}</div>` : ''}</article>`;
  };
  // draw one picture at a time, so the device does not freeze
  const develop = (box, rows) => {
    const l = [...box.querySelectorAll('canvas[data-i]')],
      go = () => {
        const c = l.shift();
        if (!c || !c.isConnected) return;
        const r = rows[+c.dataset.i],
          w = t().who[r[1]] || [];
        X.snap(c, r, w).then(() => setTimeout(go, 30));
      };
    go();
  };
  function welcome() {
    const F = X.F,
      rows = T.news(F);
    if (!rows.length) return false;
    const far = T.seen(F)
        .map(
          ([b, p]) =>
            `<p class="far">${tr(`${esc(name(b))} บินเก่งขึ้นแล้ว ต่อจากนี้อาจไปไกลถึง${T.place(p).th}`, `${esc(name(b))} flies better now and may go as far as the ${lc(T.place(p).th)}`)}</p>`,
        )
        .join(''),
      wet = X.S.wet > 0.05,
      seeds = t().seeds.length,
      l = rows.slice(-4).reverse(),
      who = [...new Set(l.map((r) => name(r[1])))].join(tr(' กับ ', ' and '));
    X.save();
    X.sheet(
      tr(`${who} กลับมาแล้ว`, `${who} came home`),
      `${wet ? `<p class="why">${tr(`${esc(X.S.name)} ตัวเปียกและหนาว เช็ดตัวให้ หรือทำห้องให้อุ่นถึง ${T.WARM}° จะแห้งเร็ว ถ้าปล่อยไว้ในห้องเย็นจะเสี่ยงป่วย`, `${esc(X.S.name)} is wet and cold. Dry it with a towel, or warm the room to ${T.WARM}° so it dries fast. In a cold room it may fall ill`)}</p><button class="go" id="tw">${tr(`เช็ดตัวด้วยผ้าอุ่น`, `Dry with a warm towel`)}</button>` : ''}${far}${l.map(card).join('')}${rows.length > 4 ? `<p class="sub">${tr(`อีก ${rows.length - 4} เที่ยวอยู่ในสมุดสะสม`, `${rows.length - 4} more in the collection book`)}</p>` : ''}${seeds ? tr('<button class="go" id="pl">ปลูกเมล็ดในสวน</button>', '<button class="go" id="pl">Plant the seed in the garden</button>') : ''}<button class="go alt" id="bk">${tr(`เปิดสมุดสะสม`, `Open the collection book`)}</button>`,
      (b) => {
        develop(b, l);
        b.querySelector('#bk').onclick = () => book();
        const p = b.querySelector('#pl'),
          w = b.querySelector('#tw');
        if (p) p.onclick = () => sow();
        if (w)
          w.onclick = () => {
            X.close();
            X.towel();
          };
      },
    );
    return true;
  }

  // ---------- Collection book ----------
  const tabs = (on) =>
    `<div class="chips tabs">${[
      ['got', tr('ของที่เก็บได้', 'Finds')],
      ['pic', tr('ภาพถ่าย', 'Photos')],
      ['gar', tr('สวน', 'Garden')],
    ]
      .map(([k, n]) => `<button data-t="${k}" class="${k === on ? 'on' : ''}" aria-pressed="${k === on}">${n}</button>`)
      .join('')}</div>`;
  const bind = (b) =>
    b
      .querySelectorAll('[data-t]')
      .forEach((e) => (e.onclick = () => ({ got: book, pic: photos, gar: garden })[e.dataset.t]()));
  const leaveShelf = () => {
    if (W.shot() === 'garden') X.unview();
  };
  const best = () => Math.max(0, ...X.F.birds.map((b) => (b.trips || {}).n || 0));
  function book(pick = '', keep = 0) {
    leaveShelf();
    const k = t(),
      n = Object.keys(k.got).length,
      all = T.PLACES.slice(0, T.LIVE),
      total = all.reduce((a, p) => a + T.FINDS[p.id].length, 0),
      f = T.find(pick),
      g = f && k.got[pick],
      on = k.show.includes(pick);
    const seen = (p) =>
      T.FINDS[p.id].some((x) => k.got[x[0]]) ||
      X.F.birds.some((b) => T.open(b).includes(p) && b.hatched && L.grow(b, now()) >= 1);
    X.sheet(
      tr('สมุดสะสม', 'Collection'),
      `${tabs('got')}<p class="sub">${k.n ? tr(`ออกไปมาแล้ว ${k.n} เที่ยว เจอของ ${n} จาก ${total} แบบ`, `${k.n} ${k.n === 1 ? 'trip' : 'trips'}, ${n} of ${total} finds`) : tr('นกที่บินได้จะออกไปเที่ยวระหว่างที่เราทำงาน แล้วคาบของกลับมาฝาก', 'Birds that can fly go on trips while you work, and bring things home for you')}</p>
      ${g ? `<div class="got big">${art(pick)}<span><b>${f[1]}</b><small>${f[3]}</small><small>${tr(`${esc(name(g[2]))} เจอครั้งแรก ${day(g[0])}${g[1] > 1 ? ` รวม ${g[1]} ชิ้น` : ''}`, `First found by ${esc(name(g[2]))} on ${day(g[0])}${g[1] > 1 ? `, ${g[1]} in total` : ''}`)}</small></span><button data-show>${on ? tr('เก็บเข้าสมุด', 'Put back in the book') : tr('ใส่กรอบโชว์', 'Put in the frame')}</button></div>` : ''}
      ${all.map((p) => (seen(p) ? `<h3>${p.th}</h3><div class="finds">${T.FINDS[p.id].map(([id, th, r]) => (k.got[id] ? `<button data-f="${id}" class="${id === pick ? 'on' : ''}" aria-pressed="${id === pick}">${art(id)}<span>${th}</span>${k.show.includes(id) ? tr('<i>โชว์อยู่</i>', '<i>On display</i>') : ''}</button>` : `<div class="none"><b aria-hidden="true">?</b><span>${r > 1 ? tr('หายาก', 'Rare') : tr('ยังไม่เจอ', 'Not found yet')}</span></div>`)).join('')}</div>` : `<h3>${p.th}</h3><p class="sub">${tr(`ยังไกลเกินไป ต้องออกไปบินอีก ${Math.max(1, p.need - best())} เที่ยวก่อน`, `Still too far. ${Math.max(1, p.need - best())} more trips first`)}</p>`)).join('')}`,
      (b) => {
        b.scrollTop = keep;
        bind(b);
        b.querySelectorAll('[data-f]').forEach(
          (e) =>
            (e.onclick = () => {
              const y = b.scrollTop;
              book(e.dataset.f, y > 60 ? 0 : y);
            }),
        );
        const s = b.querySelector('[data-show]');
        if (s)
          s.onclick = () => {
            T.display(X.F, pick);
            X.buzz(8);
            shelf();
            X.save();
            if (k.show.includes(pick)) {
              garden(tr(`${f[1]}อยู่ในกรอบบนชั้นแล้ว`, `In the frame on the shelf: ${lc(f[1])}`));
            } else book(pick);
          };
      },
    );
  }
  function photos(n = 6) {
    leaveShelf();
    const k = t(),
      l = k.rows.slice(-n).reverse();
    X.sheet(
      tr('สมุดสะสม', 'Collection'),
      `${tabs('pic')}${l.length ? l.map((r, i) => `<figure class="shot"><canvas width="640" height="480" data-i="${i}" role="img" aria-label="${esc(T.line(X.F, r))}"></canvas><figcaption>${esc(T.line(X.F, r))}<small>${T.place(r[2]).th} ${day(r[0])}</small></figcaption></figure>`).join('') : tr('<p class="sub">ยังไม่มีภาพ ทุกครั้งที่ออกไปเที่ยวจะได้ภาพกลับมาหนึ่งใบ</p>', '<p class="sub">No photos yet. Every trip brings one home</p>')}${k.rows.length > n ? tr('<button class="go alt" id="mr">ดูภาพก่อนหน้านี้</button>', '<button class="go alt" id="mr">Show earlier photos</button>') : ''}`,
      (b) => {
        bind(b);
        develop(b, l);
        const m = b.querySelector('#mr');
        if (m)
          m.onclick = () => {
            const y = b.scrollTop;
            photos(n + 6);
            $('body').scrollTop = y;
          };
      },
    );
  }
  function garden(msg = '') {
    const k = t(),
      l = k.plants,
      n = k.seeds.length,
      left = T.OWED - k.owed;
    shelf();
    X.sheet(
      tr('สมุดสะสม', 'Collection'),
      `${tabs('gar')}${msg ? `<p class="far">${msg}</p>` : ''}${n ? `<div class="got big">${art('seed')}<span><b>${tr(`เมล็ดปริศนา${n > 1 ? ` ${n} เมล็ด` : ''}`, `${n > 1 ? `${n} mystery seeds` : 'Mystery seed'}`)}</b><small>${tr(`ไม่มีใครรู้ว่าเป็นดอกอะไร จนกว่าจะบาน`, `Nobody knows which flower it is until it blooms`)}</small></span><button id="pl">${tr(`ปลูก`, `Plant`)}</button></div>` : ''}
      ${
        l.length
          ? `<div class="finds">${l
              .slice()
              .reverse()
              .map((p) => {
                const s = T.stage(p, now()),
                  left = p[1] + T.PLANTS[p[0]][1] * L.DAY - now();
                return `<div class="plant">${svg(s > 2 ? FLOWER[p[0]] : YOUNG[s])}<span>${s > 2 ? T.PLANTS[p[0]][0] : tr('ยังเป็นความลับ', 'Still a secret')}</span><small>${s > 2 ? tr(`ปลูก ${day(p[1])}`, `Planted ${day(p[1])}`) : tr(`บานในอีก ${days(left)}`, `Blooms in ${days(left)}`)}</small></div>`;
              })
              .join(
                '',
              )}</div>${l.length > 8 ? tr('<p class="sub">บนชั้นวางเห็น 8 ต้นล่าสุด</p>', '<p class="sub">The shelf shows the latest 8 plants</p>') : ''}`
          : n
            ? ''
            : tr(
                '<p>ชั้นยังว่างอยู่ นกจะคาบเมล็ดกลับมาให้ปลูกบ้างเป็นบางครั้ง</p>',
                '<p>The shelf is empty. Now and then a bird brings home a seed to plant</p>',
              )
      }
      ${n ? '' : `<p class="sub">${left > 0 ? tr(`ทำงานอีกไม่เกิน ${[left > 1 ? `${left >> 1} ชั่วโมง` : '', left % 2 ? '30 นาที' : ''].filter(Boolean).join(' ')} จะได้เมล็ดแน่นอน`, `A seed is certain within ${[left > 1 ? `${left >> 1} ${left >> 1 === 1 ? 'hour' : 'hours'}` : '', left % 2 ? '30 minutes' : ''].filter(Boolean).join(' ')} of work`) : tr('เที่ยวต่อไปได้เมล็ดแน่นอน', 'The next trip is certain to bring a seed')}</p>`}`,
      (b) => {
        bind(b);
        const p = b.querySelector('#pl');
        if (p) p.onclick = sow;
        X.onClose(() => {
          X.close();
          X.unview();
        });
      },
    );
    if (!W.fly) W.view('garden');
  }
  function sow() {
    if (!T.plant(X.F, now())) return;
    X.buzz(12);
    X.save();
    garden(
      tr('ปลูกแล้ว ไม่ต้องรดน้ำ แค่รอดูว่าจะเป็นดอกอะไร', 'Planted. No watering needed. Just wait and see which flower it is'),
    );
  }

  // ---------- Before leaving: the line on the work screen ----------
  function plan(min) {
    // [text, toggle button]. min: the chosen session length
    const F = X.F,
      S = X.S,
      n = esc(S.name || tr('นก', 'Birdie'));
    if (!F.trip || S.demo) return ['', ''];
    const w = T.why(F, S, now()),
      storm = X.storm(),
      k = T.slots(now(), min),
      dusk = k * 30 + 30 <= min && L.isNight(now() + min * T.MIN);
    if ((w === 'wet' || w === 'night') && T.slots(now(), min, 1))
      return [
        tr(
          `${n} ${w === 'wet' ? 'ตัวยังเปียก แห้งแล้ว' : 'ยังไม่ตื่น ตื่นแล้ว'}จะออกไปเที่ยวระหว่างเราทำงาน`,
          `${n} ${w === 'wet' ? 'is still wet, and when dry' : 'is still asleep, and after waking up'} will go out while you work`,
        ),
        tr('วันนี้ให้อยู่บ้าน', 'Stay home today'),
      ];
    return {
      '': [
        tr(
          `${n} จะออกไปเที่ยว${k > 1 ? `ได้ถึง ${k} เที่ยว` : ''}ระหว่างเราทำงาน${dusk ? ' แล้วกลับถึงบ้านก่อน 3 ทุ่ม' : ''}${storm ? ' ข้างนอกมีพายุ อาจกลับมาตัวเปียก' : ''}`,
          `${n} will go out while you work${k > 1 ? `, up to ${k} trips` : ''}${dusk ? ', and be home before 9 pm' : ''}${storm ? '. It is stormy outside, so expect a wet bird' : ''}`,
        ),
        tr('วันนี้ให้อยู่บ้าน', 'Stay home today'),
      ],
      home: [tr(`วันนี้ ${n} อยู่บ้าน`, `${n} stays home today`), tr('ให้ออกไปเที่ยวได้', 'Allow trips')],
      egg: ['', ''],
      young: [
        tr(
          `${n} จะออกไปเที่ยวได้เมื่อปีกแข็งแรง อีก ${days(S.hatched + L.GROW - now())}`,
          `${n} can go on trips once its wings are strong, in ${days(S.hatched + L.GROW - now())}`,
        ),
        '',
      ],
      sick: [tr(`${n} ไม่สบาย ให้พักอยู่บ้านก่อน`, `${n} is ill and should rest at home`), ''],
      night: [tr(`ใกล้เวลานอนแล้ว รอบนี้ ${n} อยู่บ้าน`, `It is almost bedtime. ${n} stays home this time`), ''],
      hungry: [tr(`${n} หิวอยู่ ถ้าได้กินก่อนถึงจะออกไปเที่ยวไหว`, `${n} is hungry. Feed it first and it can go on a trip`), ''],
      wet: [tr(`${n} ตัวยังเปียก รอบนี้อยู่บ้าน`, `${n} is still wet and stays home this time`), ''],
      tired: [tr(`${n} เหนื่อยแล้ว รอบนี้พักอยู่บ้าน`, `${n} is tired and stays home this time`), ''],
    }[w];
  }
  const toggle = () => {
    const k = t(),
      d = L.dayKey(now());
    k.home = k.home === d ? '' : d;
    X.save();
  };
  return { ART, FLOWER, art, welcome, book, photos, garden, shelf, plan, toggle, sow };
};
