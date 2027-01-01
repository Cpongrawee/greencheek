/* world.js: the big greenhouse aviary in every direction, rendered in Blender as six faces at four times of day, with perches around the player, food and water cups, a floor tray and a bath with rippling water */
'use strict';
const World = (() => {
  const T = THREE,
    { V, C, M, lerp, clamp, smooth, mixC, rng, LU, REFL, LIGHT, OUT, skin, pic, cube } = K,
    PI = Math.PI;

  // ---------- Light over the day: the backdrop and the light on the bird use the same weights ----------
  // order: night, dawn, day, dusk
  const TIME = [
    {
      amb: 5.6,
      sun: C('#b4c4ff').multiplyScalar(0.44),
      dir: V(-0.55, 0.62, 0.56),
      rim: C('#8fb0ff').multiplyScalar(1.1),
      rd: V(0.5, 0.5, -0.75),
      env: 2.2,
    },
    {
      amb: 0.46,
      sun: C('#ffdfae').multiplyScalar(1.62),
      dir: V(0.56, 0.56, 0.61),
      rim: C('#ffe0ac').multiplyScalar(1.9),
      rd: V(0.32, 0.42, -0.85),
      env: 1,
    },
    {
      amb: 0.44,
      sun: C('#ffeed4').multiplyScalar(1.62),
      dir: V(-0.56, 0.66, 0.5),
      rim: C('#fff6e2').multiplyScalar(1.7),
      rd: V(-0.36, 0.55, -0.76),
      env: 1,
    },
    {
      amb: 1.5,
      sun: C('#ffcda6').multiplyScalar(1.22),
      dir: V(-0.64, 0.42, 0.64),
      rim: C('#ff9d62').multiplyScalar(2.2),
      rd: V(-0.2, 0.34, -0.92),
      env: 1.3,
    },
  ];
  const BG = ['night', 'dawn', 'day', 'dusk'],
    STEP = [
      [0, 0],
      [4.9, 0],
      [6.1, 1],
      [8.2, 1],
      [10.4, 2],
      [15.2, 2],
      [17.1, 3],
      [18.2, 3],
      [19.4, 0],
      [24, 0],
    ];
  const mixAt = (h) => {
    let i = 0;
    while (i < STEP.length - 2 && STEP[i + 1][0] <= h) i++;
    const [a, x] = STEP[i],
      [b, y] = STEP[i + 1],
      t = clamp((h - a) / (b - a));
    return [x, y, x === y ? 0 : t * t * (3 - 2 * t)];
  };

  // ---------- Meshes from Blender ----------
  const raw = (b, A) => {
    const s = atob(b),
      u = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    return new A(u.buffer);
  };
  function mesh(d) {
    const g = new T.BufferGeometry(),
      n = d.n,
      q = raw(d.p, Uint16Array),
      p = new Float32Array(n * 3),
      l = d.lo,
      h = d.hi;
    for (let i = 0; i < n * 3; i++) p[i] = l[i % 3] + (q[i] / 65535) * (h[i % 3] - l[i % 3]);
    g.setAttribute('position', new T.BufferAttribute(p, 3));
    g.setAttribute('normal', new T.BufferAttribute(raw(d.q, Int8Array), 3, true));
    g.setAttribute('color', new T.BufferAttribute(raw(d.c, Uint8Array), 4, true));
    const uv = new Float32Array(n * 2);
    if (d.u) {
      const w = raw(d.u, Uint16Array);
      for (let i = 0; i < n * 2; i++) uv[i] = d.ul[i % 2] + (w[i] / 65535) * (d.uh[i % 2] - d.ul[i % 2]);
    }
    g.setAttribute('uv', new T.BufferAttribute(uv, 2));
    if (d.s)
      g.setAttribute(
        'aSway',
        new T.BufferAttribute(
          Float32Array.from(raw(d.s, Uint8Array), (x) => (x / 255) * d.sm),
          1,
        ),
      );
    g.setIndex(new T.BufferAttribute(raw(d.f, d.w === 2 ? Uint16Array : Uint32Array), 1));
    return g;
  }
  // shallow relief from the brightness of the wood grain
  const BUMP = `float l0 = dot(texture2D(uMap, vUv).rgb, vec3(.35)); vec2 dl = vec2(dot(texture2D(uMap, vUv + dFdx(vUv)).rgb, vec3(.35)) - l0, dot(texture2D(uMap, vUv + dFdy(vUv)).rgb, vec3(.35)) - l0) * uBump; vec3 sx = dFdx(vP), sy = dFdy(vP), r1 = cross(sy, N), r2 = cross(N, sx); float det = dot(sx, r1); N = normalize(abs(det) * N - sign(det) * (dl.x * r1 + dl.y * r2));`;
  const METAL =
    'float ne = max(dot(N, normalize(cameraPosition - vP)), 0.); c = vC.rgb * vC.rgb * uCol * (shIrr(N) * .35 + uSunC * max(dot(N, uSunD), 0.) * .3 * shadowAt(vP, N) + ptLit(vP, N, .2) * .5) * ao; vec3 rr = reflect(-normalize(cameraPosition - vP), N); c += mix(vC.rgb * vC.rgb * uCol, vec3(1.), pow(1. - ne, 5.)) * envAt(rr, 2.4) * 1.5 * ao + uSunC * vC.rgb * pow(max(dot(rr, uSunD), 0.), 60.) * 2.5;';
  const HAZE = 'c = mix(c, uFog.rgb, uFog.a * smoothstep(12., 70., distance(cameraPosition, vP)));';
  // The branch that grows out of the big tree in the backdrop: closer to the tree it takes the trunk colour of that time of day, then fades into it (with alphaToCoverage, because transparent: true made every frame 15% slower even with the branch off screen)
  const LIMB = {
      key: 'limb',
      fade: 'vC.g * vC.g',
      fpars: 'uniform float uBump; uniform vec4 uFog; uniform vec3 uTrunk;',
      post: HAZE + 'c = mix(uTrunk * (.80 + .85 * l0), c, vC.r * vC.r);',
    },
    TRUNK = ['#5e3405', '#3a3223', '#353930', '#46240c'].map(C);

  // ---------- Map of the aviary: 15.5 game units = 1 metre. The player stands in the middle, at EYE ----------
  const U = 15.5,
    EYE = V(0, 1.55, 7.4),
    FLOOR = EYE.y - 1.5 * U,
    YAW = -0.42; // YAW: angle of the main perch
  // perches: [angle from the front in degrees, distance in metres, height above eye level]
  const SITE = {
    swing: [-32, 1.75, 0.28],
    tree: [35, 1.95, 0.4],
    bath: [-78, 1.42, -0.5],
    hoop: [112, 1.75, 0.06],
    beam: [-130, 2.7, 1.3],
    stump: [168, 2.2, -0.3],
  };

  // ---------- Egg ----------
  function makeEgg() {
    const prof = (a) => [Math.max(1e-4, Math.sin(a) * 0.315 * (1 - 0.07 * Math.cos(a))), -Math.cos(a) * 0.395];
    const geo = new T.LatheGeometry(
      [...Array(41)].map((_, i) => new T.Vector2(...prof((i / 40) * PI))),
      64,
    ).rotateY(PI);
    geo.computeVertexNormals();
    {
      const n = geo.attributes.normal;
      for (let j = 0; j < 41; j++) {
        const a = j,
          b = 64 * 41 + j,
          v = V(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
        n.setXYZ(a, v.x, v.y, v.z);
        n.setXYZ(b, v.x, v.y, v.z);
      }
    }
    const cv = document.createElement('canvas');
    cv.width = cv.height = 512;
    const x = cv.getContext('2d'),
      tex = new T.CanvasTexture(cv);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 4;
    const g = new T.Group(),
      shell = skin({
        map: tex,
        color4: false,
        rough: 0.42,
        spec: 0.032,
        wrap: [0.42, 0.36, 0.31],
        key: 'egg',
        frag: 'ao = mix(.42, 1., smoothstep(.12, .46, vP.y)); alb = mix(alb * vec3(1., .86, .66), alb, smoothstep(.16, .52, vP.y));',
      }),
      lit = new T.MeshBasicMaterial({ map: tex, fog: false, toneMapped: false }),
      whole = new T.Mesh(geo, shell);
    whole.castShadow = true;
    // two half shells for hatching, with jagged edges and real thickness
    const half = (top) => {
      const R = rng(3),
        n = 88,
        base = [...Array(23)].map(() => (R() - 0.5) * 0.16),
        edge = [...Array(n + 1)].map((_, i) => {
          const k = ((i % n) / n) * 22,
            a = k | 0,
            z = 1 - Math.abs((k - a) * 2 - 1);
          return 1.94 + (z - 0.5) * 0.2 + lerp(base[a % 22], base[(a + 1) % 22], k - a);
        }),
        p = [],
        c = [],
        f = [];
      for (const s of [1, 0.955])
        for (let i = 0; i <= 14; i++)
          for (let j = 0; j <= n; j++) {
            const a = top ? lerp(edge[j], PI, i / 14) : lerp(0, edge[j], i / 14),
              [r, y] = prof(a),
              h = (j / n) * PI * 2;
            p.push(Math.sin(h) * r * s, y * s, Math.cos(h) * r * s);
            const q = s < 1 ? 0.93 : 0.985;
            c.push(q, q * 0.985, q * 0.95, s < 1 ? lerp(0.55, 1, top ? 1 - i / 14 : i / 14) : 1);
          }
      const m = n + 1,
        k0 = 15 * m;
      for (let i = 0; i < 14; i++)
        for (let j = 0; j < n; j++) {
          const a = i * m + j,
            b = a + m;
          f.push(a, a + 1, b + 1, a, b + 1, b);
          const e = k0 + a,
            d = e + m;
          f.push(e, d + 1, e + 1, e, d, d + 1);
        }
      const r = top ? 0 : 14;
      for (let j = 0; j < n; j++) {
        const a = r * m + j,
          e = k0 + a;
        top ? f.push(a, e + 1, a + 1, a, e, e + 1) : f.push(a, a + 1, e + 1, a, e + 1, e);
      }
      const q = new T.Mesh(
        Bird.weld({ p, c, f }),
        skin({ rough: 0.5, spec: 0.03, wrap: [0.42, 0.36, 0.31], side: T.DoubleSide }),
      );
      q.castShadow = true;
      q.visible = false;
      return q;
    };
    const top = half(1),
      bot = half(0);
    g.add(whole, top, bot);
    // creamy white shell, cracks, and the hole made by the chick
    const paint = (crack) => {
      const R = rng(11),
        gr = x.createLinearGradient(0, 0, 0, 512);
      [
        [0, '#fbf3e6'],
        [0.5, '#fdf8ef'],
        [1, '#f8ecdb'],
      ].forEach(([o, c]) => gr.addColorStop(o, c));
      x.fillStyle = gr;
      x.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 420; i++) {
        x.fillStyle = `rgba(196,170,138,${0.05 + R() * 0.13})`;
        x.beginPath();
        x.ellipse(R() * 512, R() * 512, 0.6 + R() * 1.5, 0.5 + R() * 1.2, 0, 0, 7);
        x.fill();
      }
      if (crack > 0) {
        x.lineJoin = 'round';
        for (const [w, c] of [
          [5, 'rgba(255,255,255,.75)'],
          [2.6, '#6d5749'],
        ]) {
          const Q = rng(12);
          x.strokeStyle = c;
          for (let i = 0; i < 9; i++) {
            let a = (i / 9) * PI * 2 + Q(),
              px = 256 + (w > 3 ? 1.6 : 0),
              py = 168 + (w > 3 ? 1.6 : 0);
            const L = clamp(crack * 1.6 - i * 0.09) * 9;
            x.lineWidth = w;
            x.beginPath();
            x.moveTo(px, py);
            for (let k = 0; k < L; k++) {
              a += (Q() - 0.5) * 1.5;
              px += Math.cos(a) * 22 * 1.25;
              py += Math.sin(a) * 13;
              x.lineTo(px, py);
            }
            x.stroke();
          }
        }
        const h = smooth(0.35, 1, crack) * 34;
        if (h > 1) {
          x.fillStyle = '#2b1f1b';
          x.beginPath();
          for (let k = 0; k < 14; k++) {
            const a = (k / 14) * PI * 2,
              r = h * (0.82 + (k % 2) * 0.3);
            x.lineTo(256 + Math.cos(a) * r * 1.9, 168 + Math.sin(a) * r);
          }
          x.closePath();
          x.fill();
          x.fillStyle = '#efc3ad';
          x.beginPath();
          x.moveTo(256 - h * 0.9, 168 + h * 0.62);
          x.quadraticCurveTo(256 - h * 0.4, 168 - h * 0.7, 256 + h * 0.5, 168 - h * 0.35);
          x.quadraticCurveTo(256 + h * 1.0, 168 + h * 0.3, 256 + h * 0.7, 168 + h * 0.62);
          x.fill();
        }
      }
      tex.needsUpdate = true;
    };
    // Candling: veins spread in a circle first, then the curled embryo grows until it fills the egg (x is narrowed because the egg surface stretches around it)
    const candle = (p, t) => {
      const R = rng(29),
        gr = x.createLinearGradient(96, 0, 416, 0);
      [
        [0, '#7a240c'],
        [0.2, '#e06a27'],
        [0.5, '#ffbf6e'],
        [0.8, '#e06a27'],
        [1, '#7a240c'],
      ].forEach(([o, c]) => gr.addColorStop(o, c));
      x.fillStyle = gr;
      x.fillRect(0, 0, 512, 512);
      const air = 46 + p * 62;
      x.fillStyle = 'rgba(255,238,190,.6)';
      x.beginPath();
      x.ellipse(256, 0, 260, air, 0, 0, 7);
      x.fill();
      x.strokeStyle = 'rgba(140,48,16,.35)';
      x.lineWidth = 2.5;
      x.stroke();
      const kick = Math.sin(t * 0.37) > 0.9 ? Math.sin(t * 20) * 5 * p : 0,
        wob = Math.sin(t * 1.3) * (1.5 + p * 5) + kick,
        beat = Math.pow(Math.max(0, Math.sin(t * 7.5)), 5);
      x.save();
      x.translate(292, 274);
      x.scale(0.58, 1);
      x.lineCap = 'round';
      const reach = 62 + 165 * smooth(0, 0.55, p),
        fade = 1 - 0.55 * smooth(0.6, 1, p),
        vein = (bx, by, a, l, w, d, c) => {
          const n = a + c,
            qx = bx + Math.cos(n) * l,
            qy = by + Math.sin(n) * l;
          x.strokeStyle = `rgba(178,30,22,${(0.34 + 0.13 * d) * fade})`;
          x.lineWidth = w;
          x.beginPath();
          x.moveTo(bx, by);
          x.quadraticCurveTo(bx + Math.cos(a) * l * 0.55, by + Math.sin(a) * l * 0.55, qx, qy);
          x.stroke();
          if (d > 0) {
            const s = 0.32 + R() * 0.3;
            vein(qx, qy, n + s, l * (0.62 + R() * 0.14), w * 0.66, d - 1, 0.25);
            vein(qx, qy, n - s, l * (0.6 + R() * 0.14), w * 0.62, d - 1, -0.25);
          }
        };
      for (let i = 0; i < 9; i++)
        vein(wob * 0.4, 0, (i / 9) * PI * 2 + R() * 0.3, reach * 0.43, 3.4 + p * 2.4, 3, (R() - 0.5) * 0.9);
      if (p < 0.42) {
        x.strokeStyle = `rgba(178,30,22,${0.42 * (1 - smooth(0.26, 0.42, p))})`;
        x.lineWidth = 2.6;
        x.beginPath();
        for (let i = 0; i <= 40; i++) {
          const a = (i / 40) * PI * 2,
            r = reach * (1.04 + Math.sin(a * 5) * 0.025 + Math.sin(a * 3 + 1) * 0.03);
          x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
        }
        x.stroke();
      }
      const m = smooth(0.4, 0.82, p),
        s = 13 + p * 150,
        dark = smooth(0.12, 0.7, p),
        blob = (cx, cy, rx, ry, rot = 0) => {
          x.beginPath();
          x.ellipse(cx * s, cy * s, rx * s, ry * s, rot, 0, 7);
          x.fill();
        },
        tint = (l, a) =>
          `rgba(${(lerp(226, 112, dark) + l) | 0},${(lerp(96, 38, dark) + l * 0.6) | 0},${(lerp(70, 26, dark) + l * 0.4) | 0},${a})`;
      x.save();
      x.translate(wob, Math.cos(t * 0.9) * 3 - m * 10);
      x.rotate(lerp(0.35, 0.1, m) + Math.sin(t * 0.5) * 0.05);
      x.fillStyle = tint(0, 1);
      x.globalAlpha = lerp(0.5, 0.88, dark);
      // a curled body with a big head, later with wing, leg and hooked beak
      x.beginPath();
      x.moveTo(-0.3 * s, lerp(-0.7, -0.62, m) * s);
      x.bezierCurveTo(
        0.35 * s,
        lerp(-0.8, -0.95, m) * s,
        lerp(0.8, 1.05, m) * s,
        lerp(-0.2, -0.4, m) * s,
        lerp(0.62, 1, m) * s,
        lerp(0.3, 0.2, m) * s,
      );
      x.bezierCurveTo(
        lerp(0.52, 0.92, m) * s,
        lerp(0.72, 0.82, m) * s,
        lerp(0.05, 0.2, m) * s,
        lerp(0.72, 0.92, m) * s,
        lerp(-0.12, -0.35, m) * s,
        lerp(0.48, 0.74, m) * s,
      );
      x.bezierCurveTo(
        lerp(0.06, -0.7, m) * s,
        lerp(0.3, 0.5, m) * s,
        lerp(-0.02, -0.8, m) * s,
        lerp(0.05, 0.1, m) * s,
        -0.62 * s,
        -0.2 * s,
      );
      x.closePath();
      x.fill();
      x.globalAlpha = 1;
      x.fillStyle = tint(10, lerp(0.45, 0.95, dark));
      blob(lerp(-0.36, -0.55, m), lerp(-0.38, -0.18, m), lerp(0.42, 0.46, m), lerp(0.39, 0.43, m), -0.2);
      if (m > 0.02) {
        x.globalAlpha = m;
        x.fillStyle = tint(26, 0.95);
        x.beginPath();
        x.moveTo(-0.86 * s, 0.02 * s);
        x.quadraticCurveTo(-1.02 * s, 0.3 * s, -0.74 * s, 0.42 * s);
        x.quadraticCurveTo(-0.72 * s, 0.24 * s, -0.55 * s, 0.2 * s);
        x.closePath();
        x.fill();
        x.strokeStyle = tint(48, 0.8);
        x.lineWidth = 0.035 * s;
        x.beginPath();
        x.moveTo(0.02 * s, -0.42 * s);
        x.quadraticCurveTo(0.85 * s, -0.4 * s, 0.62 * s, 0.28 * s);
        x.quadraticCurveTo(0.24 * s, 0.3 * s, 0.02 * s, -0.06 * s);
        x.stroke();
        for (const k of [0, 1, 2]) {
          x.beginPath();
          x.moveTo((0.3 + k * 0.12) * s, (0.2 - k * 0.06) * s);
          x.quadraticCurveTo((0.42 + k * 0.1) * s, (0.02 - k * 0.08) * s, (0.4 + k * 0.08) * s, (-0.16 - k * 0.04) * s);
          x.stroke();
        }
        x.lineWidth = 0.06 * s;
        x.beginPath();
        x.moveTo(0.1 * s, 0.62 * s);
        x.lineTo(-0.28 * s, 0.56 * s);
        x.moveTo(-0.28 * s, 0.56 * s);
        x.lineTo(-0.46 * s, 0.46 * s);
        x.moveTo(-0.28 * s, 0.56 * s);
        x.lineTo(-0.48 * s, 0.6 * s);
        x.moveTo(-0.28 * s, 0.56 * s);
        x.lineTo(-0.42 * s, 0.72 * s);
        x.stroke();
        x.globalAlpha = 1;
      }
      if (p > 0.14) {
        const e = smooth(0.14, 0.3, p),
          ax = lerp(-0.44, -0.62, m),
          ay = lerp(-0.42, -0.2, m),
          er = lerp(0.13, 0.1, m);
        x.fillStyle = `rgba(38,9,7,${0.92 * e})`;
        blob(ax, ay, er, er);
        x.fillStyle = `rgba(255,200,150,${0.8 * e})`;
        blob(ax - er * 0.3, ay - er * 0.35, er * 0.28, er * 0.28);
      }
      x.shadowColor = 'rgba(255,60,30,.9)';
      x.shadowBlur = 10 + beat * 16;
      x.fillStyle = `rgba(255,${(70 + beat * 60) | 0},46,${(0.75 + beat * 0.25) * (1 - p * 0.6)})`;
      const h = (3.2 + p * 5) * (1 + beat * 0.5);
      x.beginPath();
      x.arc(0.12 * s, lerp(0.05, 0.32, m) * s, h, 0, 7);
      x.fill();
      x.restore();
      x.restore();
      tex.needsUpdate = true;
    };
    paint(0);
    return {
      g,
      whole,
      top,
      bot,
      paint,
      candle,
      mode(c) {
        whole.material = c ? lit : shell;
      },
    };
  }

  // ---------- Building the scene ----------
  function create(canvas) {
    const gl = new T.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: !!window.__test,
    });
    gl.toneMapping = T.CustomToneMapping;
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = T.BasicShadowMap;
    const scene = new T.Scene(),
      cam = new T.PerspectiveCamera(32, 1, 0.1, 400),
      W = { gl, scene, cam },
      uT = LU.uT,
      R = rng(42),
      val = (v) => ({ value: v });
    const group = (to = scene) => {
      const g = new T.Group();
      to.add(g);
      return g;
    };

    // Surrounding backdrop: a sharp image in flight, a lens-blurred one when looking at the bird. It is projected onto a simple floor, walls and roof, so camera movement shows depth
    const c1 = () => {
        const t = new T.CubeTexture(
          [...Array(6)].map(() => {
            const c = document.createElement('canvas');
            c.width = c.height = 1;
            const x = c.getContext('2d');
            x.fillStyle = '#7d9a80';
            x.fillRect(0, 0, 1, 1);
            return c;
          }),
        );
        t.colorSpace = T.SRGBColorSpace;
        t.generateMipmaps = false;
        t.minFilter = T.LinearFilter;
        t.needsUpdate = true;
        return t;
      },
      blank = c1(),
      noAux = (() => {
        const t = new T.CubeTexture(
          [...Array(6)].map(() => {
            const c = document.createElement('canvas');
            c.width = c.height = 1;
            c.getContext('2d').fillRect(0, 0, 1, 1);
            return c;
          }),
        );
        t.generateMipmaps = false;
        t.minFilter = T.LinearFilter;
        t.needsUpdate = true;
        return t;
      })();
    const bu = {
        uA: val(blank),
        uB: val(blank),
        uC: val(blank),
        uD: val(blank),
        uMix: val(0),
        uBlur: val(1),
        uAux: val(noAux),
        uTone: val(C('#ffffff')),
        uGain: val(C('#fff')),
        uEye: val(EYE),
        uFloor: val(FLOOR),
        uIV: val(new T.Matrix4()),
        uWx: val(new T.Vector4(0, 0, 0, 0.6)),
        uT,
      },
      back = new T.Mesh(
        new T.PlaneGeometry(2, 2),
        new T.ShaderMaterial({
          depthWrite: false,
          uniforms: bu,
          vertexShader:
            'uniform mat4 uIV; varying vec3 vD; void main(){ vec4 a = uIV * vec4(position.xy, 1., 1.); vD = a.xyz / a.w - cameraPosition; gl_Position = vec4(position.xy, 1., 1.); }',
          fragmentShader: `uniform samplerCube uA, uB, uC, uD, uAux; uniform float uMix, uBlur, uT, uFloor; uniform vec4 uWx; float hs(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float fall(vec2 u, vec2 n, float v, float wob, float sz, float len){ u.y += uT * v; u.x += wob * sin(uT * .7 + u.y * 5.); vec2 g = u * n, c = floor(g), f = fract(g) - .5; float k = hs(c); f.x += (hs(c + 7.) - .5) * .6; f.y += (hs(c + 3.) - .5) * .5; return step(.45, k) * smoothstep(sz, sz * .35, length(f * vec2(1., len))); }
uniform vec3 uGain, uEye, uTone; varying vec3 vD;
void main(){ vec3 d = normalize(vD), o = cameraPosition; vec2 p = o.xz - uEye.xz; float a = max(dot(d.xz, d.xz), 1e-5), b = dot(p, d.xz), t = (-b + sqrt(max(b * b - a * (dot(p, p) - 2304.), 0.))) / a;
  if (d.y < -1e-3) t = min(t, (uFloor - o.y) / d.y); else if (d.y > 1e-3) t = min(t, (uEye.y + 56. - o.y) / d.y);
  vec3 q = o + d * t - uEye, r = normalize(vec3(-q.x, q.yz)), m = textureCube(uAux, r).rgb; r += vec3(sin(uT * .9 + r.y * 9. + r.x * 6.), .5 * cos(uT * .7 + r.x * 8.), cos(uT * .8 + r.z * 7.)) * .0016 * m.g; m = textureCube(uAux, r).rgb;
  vec3 c = vec3(0.); float pk = 0.; if (uBlur < .999) { vec4 s = textureCube(uA, r); if (uMix > .001) s = mix(s, textureCube(uB, r), uMix); c = s.rgb; pk = (1. - s.a) * 2.; } if (uBlur > .001) { vec3 x = normalize(cross(r, vec3(.0, 1., .001))) * .0016, y = normalize(cross(x, r)) * .0016, e = textureCube(uC, r + x + y * .4).rgb + textureCube(uC, r - x - y * .4).rgb + textureCube(uC, r + y - x * .4).rgb + textureCube(uC, r - y + x * .4).rgb; e *= .25; if (uMix > .001) e = mix(e, textureCube(uD, r).rgb, uMix); c = mix(c, e, uBlur); }
  if (uWx.z + uWx.x + uWx.y > .01) { // rain and snow are outside the glass: only drawn on the sky parts
    float lum = dot(c, vec3(.3, .5, .2)), sky = smoothstep(-.02, .22, r.y) * smoothstep(uWx.w * .55, uWx.w, lum); c = mix(c, vec3(lum) * vec3(.50, .55, .62), uWx.z * sky * .8); c = mix(c, vec3(dot(c, vec3(.3, .5, .2))) * vec3(.94, 1., 1.06), uWx.z * .28);
    vec2 u = vec2(atan(r.x, r.z), r.y); float far = mix(.16, .30, uBlur), s = 0.;
    if (uWx.y > .01) s = (fall(u, vec2(26., 20.), .10, .02, far, 1.) + fall(u + 3.1, vec2(15., 12.), .15, .03, far, 1.) * .9 + fall(u + 9.7, vec2(42., 34.), .07, .01, far, 1.) * .6) * uWx.y;
    if (uWx.x > .01) s += (fall(u, vec2(90., 7.), 1.6, 0., .30, .55) + fall(u + 5.3, vec2(140., 10.), 1.3, 0., .30, .55) * .7) * uWx.x * .38;
    c += vec3(.86, .93, 1.) * s * sky * uWx.w * .75; }
  c *= mix(vec3(1.), uTone, mix(pk, m.b, uBlur)); float dn = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453); gl_FragColor = vec4(c * uGain * (1. + (dn - .5) * .022), 1.);
  #include <colorspace_fragment>
}`,
        }),
      );
    back.frustumCulled = false;
    back.renderOrder = 99;
    scene.add(back);
    cube((f) => `img/av-aux-${f}.webp`, {
      raw: true,
      then: (t) => {
        bu.uAux.value = t;
      },
    });
    // Load the blurred images for this time of day first (very small, the game can open at once) and the sharp ones later. The old image stays until the new one is complete. Devices with little memory use only the blurred ones
    const TONE = ['#ff7f69', '#fffdf8', '#a87cf2'].map(C),
      bg = {};
    let want = null,
      ahead = -1;
    const need = (i, lazy) => {
      const k = BG[i];
      if (bg[k]) return;
      const b = (bg[k] = {
        s: null,
        b: cube((f) => `img/av-${k}-${f}-b.webp`, {
          lazy,
          then: () => {
            paintBack();
            setTimeout(() => sharp(i), lazy ? 4000 : 400);
          },
        }),
      });
      return b;
    };
    const lite = navigator.deviceMemory && navigator.deviceMemory < 3,
      sharp = (i) => {
        const e = bg[BG[i]];
        if (e && !e.s && !lite) e.s = cube((f) => `img/av-${BG[i]}-${f}.webp`, { lazy: true, then: () => paintBack() });
      };
    function paintBack() {
      if (!want) return;
      const [i, j, t] = want,
        A = bg[BG[i]],
        B = bg[BG[j]],
        ok = (e, k) => e && e[k] && e[k].ok;
      let any = false;
      for (const [k, x, y] of [
        ['b', 'uC', 'uD'],
        ['s', 'uA', 'uB'],
      ]) {
        const a = ok(A, k),
          b = ok(B, k);
        if (!a && !b) continue;
        any = true;
        bu[x].value = (a ? A : B)[k];
        bu[y].value = (b ? B : A)[k];
      }
      W.crisp = ok(A, 's') || ok(B, 's');
      if (any) bu.uMix.value = t;
      for (const k in bg)
        if (BG.indexOf(k) !== i && BG.indexOf(k) !== j && BG.indexOf(k) !== ahead && ok(A, 'b')) {
          for (const q of ['s', 'b']) if (bg[k][q]) bg[k][q].dispose();
          delete bg[k];
        }
    }
    // reflections: blend the ambient images by time of day
    const ec = document.createElement('canvas'),
      ex = ec.getContext('2d', { willReadFrequently: true });
    ec.width = 128;
    ec.height = 64;
    const envT = new T.CanvasTexture(ec);
    envT.generateMipmaps = true;
    envT.minFilter = T.LinearMipmapLinearFilter;
    envT.wrapS = T.RepeatWrapping;
    LU.uEnv.value = envT;
    let envI = null;
    pic('img/env.png', {
      raw: true,
      then: (t, im) => {
        envI = im;
        W.relight();
      },
    });
    const reflect = ([i, j, t]) => {
      if (!envI) return;
      ex.globalAlpha = 1;
      ex.drawImage(envI, 0, i * 64, 128, 64, 0, 0, 128, 64);
      if (t > 0) {
        ex.globalAlpha = t;
        ex.drawImage(envI, 0, j * 64, 128, 64, 0, 0, 128, 64);
      }
      envT.needsUpdate = true;
    };

    // one main light with shadows, everything else measured from the scene
    const sun = new T.DirectionalLight('#fff', 1);
    sun.castShadow = true;
    sun.shadow.mapSize.set(512, 512);
    Object.assign(sun.shadow.camera, { left: -2.9, right: 2.9, top: 2.9, bottom: -2.9, near: 1, far: 18 });
    sun.target.position.set(0, 0.8, 0);
    scene.add(sun, sun.target);
    const sunAt = V(0, 0.8, 0);

    // materials
    const tex = (k) => pic(`img/${k}.webp`, { wrap: true, aniso: 4 }),
      fog = val(new T.Vector4(0.8, 0.9, 0.8, 0.35)),
      trunkC = val(C('#353930')),
      rough = (k, o) =>
        skin({
          map: o.map || tex(k),
          key: 'bump',
          fpars: 'uniform float uBump; uniform vec4 uFog;',
          frag: BUMP,
          post: HAZE,
          ...o,
          uniforms: { ...o.uniforms, uBump: val(o.bump), uFog: fog },
        }),
      plain = (o) => skin({ key: 'haze', fpars: 'uniform vec4 uFog;', post: HAZE, ...o, uniforms: { uFog: fog } });
    const MAT = {
      bark: rough('bark', { rough: 0.8, spec: 0.02, bump: 0.05, wrap: [0.3, 0.27, 0.25] }),
      birch: rough('birch', { rough: 0.62, spec: 0.025, bump: 0.02, wrap: [0.3, 0.28, 0.27] }),
      wood: plain({ map: tex('wood'), rough: 0.5, spec: 0.035, wrap: [0.26, 0.22, 0.2] }),
      plain: plain({ rough: 0.78, spec: 0.02, wrap: [0.35, 0.31, 0.28] }),
      gloss: plain({ rough: 0.27, spec: 0.045, wrap: [0.3, 0.28, 0.26] }),
      straw: plain({ rough: 0.7, spec: 0.02, wrap: [0.55, 0.48, 0.36] }),
      knit: plain({ rough: 0.95, spec: 0.012, wrap: [0.5, 0.46, 0.42] }),
      skin: plain({ rough: 0.5, spec: 0.028, wrap: [0.62, 0.36, 0.28] }),
      nail: plain({ rough: 0.26, spec: 0.045, wrap: [0.55, 0.36, 0.3] }),
      brass: skin({ key: 'metal', rough: 0.3, post: METAL }),
      leaf: skin({
        key: 'leaf',
        sway: true,
        side: T.DoubleSide,
        rough: 0.4,
        spec: 0.035,
        wrap: [0.62, 0.72, 0.5],
        fpars: 'uniform vec4 uFog;',
        post: HAZE,
        uniforms: { uFog: fog },
      }),
      vein: skin({
        key: 'vein',
        map: pic('img/leaf.webp', { aniso: 4 }),
        sway: true,
        side: T.DoubleSide,
        rough: 0.46,
        spec: 0.024,
        wrap: [0.62, 0.72, 0.5],
        fpars: 'uniform vec4 uFog;',
        post: HAZE,
        uniforms: { uFog: fog },
      }), // leaves with veins
    };
    // Leaves of the big branch: shiny with drops after misting, and they sway when the bird pushes them. uShake = (strength, phase)
    MAT.dew = skin({
      key: 'dew',
      map: MAT.vein.uniforms.uMap.value,
      sway: true,
      side: T.DoubleSide,
      rough: 0.44,
      spec: 0.024,
      wrap: [0.62, 0.72, 0.5],
      pars: 'uniform vec2 uShake; uniform vec4 uHead; varying vec3 vL;',
      vert: 'vL = position; { vec3 d = p - uHead.xyz; float l = length(d); p += normalize(d + vec3(-.30, .12, .0)) * max(0., uHead.w - l) * smoothstep(.0, .10, aSway); } { float q = uShake.x * aSway * smoothstep(1.5, .3, distance(position, vec3(-2.62, 1.1, .1))); p += vec3(sin(uShake.y + p.z * 5.), cos(uShake.y * 1.3 + p.x * 4.) * .7, sin(uShake.y * .8 + p.y * 5.)) * q; }',
      fpars: 'uniform vec4 uFog; uniform float uDew; varying vec3 vL;',
      frag: 'if (uDew > .01) { vec3 g = floor(vL * 30.), f = fract(vL * 30.) - .5; vec3 h = fract(sin(vec3(dot(g, vec3(127.1, 311.7, 74.7)), dot(g, vec3(269.5, 183.3, 246.1)), dot(g, vec3(113.5, 271.9, 124.6)))) * 43758.5453); vec3 o = f - (h - .5) * .5; float r = .16 + .20 * h.x, d = smoothstep(r, r * .7, length(o)) * step(.62, h.y) * uDew; N = normalize(N + o * d * 2.2); alb *= mix(1., .80, uDew) * (1. + .5 * d); rough = mix(rough, .20 - .10 * d, uDew); spec = mix(spec, .040 + .05 * d, uDew); }',
      post: HAZE,
      uniforms: { uFog: fog, uDew: val(0), uShake: val(new T.Vector2()), uHead: val(new T.Vector4(0, 9, 0, 0.56)) },
    });
    MAT.limb = rough('bark', {
      map: MAT.bark.uniforms.uMap.value,
      rough: 0.8,
      spec: 0.02,
      bump: 0.05,
      wrap: [0.3, 0.27, 0.25],
      ...LIMB,
      frag: BUMP + 'alb = texture2D(uMap, vUv).rgb;',
      uniforms: { uTrunk: trunkC },
    });
    MAT.limb.alphaToCoverage = true;
    for (const m of [MAT.vein, MAT.dew]) m.uniforms.uCol.value.multiplyScalar(1.6); // makes up for the brightness lost to the veins
    // Human skin: colour and surface direction come from images made by blender/hands.py, so folds, palm lines and knuckles catch real light
    // The thumb is part of the hand and bends around joint uJ by the modelled weight aSway. uBend = (angle, stretch)
    const bendU = { uJ: val(V(0.68, 1.38, -0.22)), uAx: val(V(0, 0, 1)), uBend: val(new T.Vector2()) },
      ROT =
        'vec3 rotA(vec3 v, vec3 k, float a){ float c = cos(a), s = sin(a); return v * c + cross(k, v) * s + k * dot(k, v) * (1. - c); } uniform vec3 uJ, uAx; uniform vec2 uBend; varying float vW;',
      THUMB_V =
        ROT +
        'attribute float aSway; void thumbP(inout vec3 p, inout vec3 n){ vW = aSway; p = uJ + rotA(p - uJ, uAx, uBend.x * vW) * (1. + uBend.y * vW); n = rotA(n, uAx, uBend.x * vW); }',
      THUMB_F = ROT + 'vec3 thumbN(vec3 n){ return rotA(n, uAx, uBend.x * vW); }';
    const nailT = () =>
      skin({
        key: 'nailT',
        rough: 0.26,
        spec: 0.045,
        wrap: [0.55, 0.36, 0.3],
        pars: THUMB_V,
        vert: 'thumbP(p, n);',
        fpars: 'uniform vec4 uFog;',
        post: HAZE,
        uniforms: { uFog: fog, ...bendU },
      });
    const flesh = (name) =>
      skin({
        key: 'flesh',
        map: pic(`img/hand-${name}.webp`, { aniso: 4 }),
        rough: 0.44,
        spec: 0.026,
        wrap: [0.6, 0.34, 0.26],
        pars: 'varying mat3 vM;' + THUMB_V,
        vert: 'vM = mat3(modelMatrix); thumbP(p, n);',
        fpars: 'uniform vec4 uFog; uniform sampler2D uNor; varying mat3 vM;' + THUMB_F,
        frag: 'vec3 n0 = normalize(vM * thumbN(texture2D(uNor, vUv).xyz * 2. - 1.)); if (dot(n0, N) > .1) N = n0; float ed = pow(1. - max(dot(N, normalize(cameraPosition - vP)), 0.), 3.); alb *= 1. + ed * vec3(.30, .06, .02);',
        post: HAZE,
        uniforms: { uFog: fog, ...bendU, uNor: val(pic(`img/hand-${name}-n.webp`, { raw: true, aniso: 4 })) },
      });
    const stuff = (name, to = scene, cast = true) => {
      const g = group(to),
        d = MODELS[name];
      for (const k in d) {
        const m = new T.Mesh(
          mesh(d[k]),
          k === 'leaf' && d[k].u
            ? MAT.vein
            : k === 'skin' && d[k].u
              ? flesh(name)
              : name === 'grip' && k === 'nail'
                ? nailT()
                : MAT[k],
        );
        m.castShadow = cast && k !== 'leaf';
        g.add(m);
      }
      return g;
    };

    // fairy lights: smooth round bulbs on a garland, with a glow
    const dot = document.createElement('canvas');
    dot.width = dot.height = 64;
    {
      const x = dot.getContext('2d'),
        g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.18, 'rgba(255,255,255,.55)');
      g.addColorStop(0.5, 'rgba(255,255,255,.14)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g;
      x.fillRect(0, 0, 64, 64);
    }
    const spr = new T.CanvasTexture(dot),
      bulbs = [],
      line = (a, b, sag, n) => {
        const p = [...Array(n + 1)].map((_, i) => {
          const t = i / n;
          return V()
            .lerpVectors(a, b, t)
            .add(V(0, -sag * 4 * t * (1 - t), 0));
        });
        p.forEach((q, i) => {
          if (i % 3 === 1) bulbs.push(q.clone().add(V(0, -0.24, 0)));
        });
        return Bird.loft(
          p,
          p.map(() => 0.045),
          5,
          n,
          () => [C('#5a4a3c'), 1],
        );
      };
    const far = (deg, d, h) => {
        const a = (deg * PI) / 180;
        return V(EYE.x + Math.sin(a) * d * U, EYE.y + h * U, EYE.z - Math.cos(a) * d * U);
      },
      posts = [0, 45, 90, 135, 180, 225, 270, 315].map((a, i) =>
        far(a + 14, 2.7 + (i % 2) * 0.5, 1.95 + (i % 3) * 0.14),
      );
    const wire = new T.Mesh(
      Bird.merge(posts.map((p, i) => line(p, posts[(i + 1) % posts.length], 3.4, 24))),
      MAT.plain,
    );
    scene.add(wire);
    const bm = skin({ color4: false, color: '#c9a56a', rough: 0.12, spec: 0.06, wrap: [0.6, 0.55, 0.5] }),
      bi = new T.Mesh(new T.BufferGeometry(), bm);
    {
      const one = new T.SphereGeometry(0.17, 12, 10).scale(1, 1.25, 1),
        P = [],
        Nn = [],
        U = [],
        I = [];
      bulbs.forEach((p, k) => {
        const o = P.length / 3,
          a = one.attributes;
        for (let i = 0; i < a.position.count; i++) {
          P.push(a.position.getX(i) + p.x, a.position.getY(i) + p.y, a.position.getZ(i) + p.z);
          Nn.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i));
          U.push(0, 0);
        }
        for (const i of one.index.array) I.push(i + o);
      });
      const g = bi.geometry;
      g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(Nn, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
      g.setIndex(I);
    }
    scene.add(bi);
    const pg = new T.BufferGeometry().setFromPoints(bulbs),
      glowM = new T.PointsMaterial({
        map: spr,
        color: '#ffc06a',
        size: 3.4,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        opacity: 0,
        fog: false,
      });
    scene.add(new T.Points(pg, glowM));

    // dust in the light, floating around the point the camera looks at
    const N = 60,
      dp = new Float32Array(N * 3),
      dg = new T.BufferGeometry();
    for (let i = 0; i < N; i++) dp.set([(R() - 0.5) * 5.4, R() * 5 - 1.6, (R() - 0.5) * 6], i * 3);
    dg.setAttribute('position', new T.BufferAttribute(dp, 3));
    const dustM = new T.PointsMaterial({
        map: spr,
        color: '#fff2cc',
        size: 0.06,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        opacity: 0.8,
      }),
      dust = new T.Points(dg, dustM);
    dust.frustumCulled = false;
    scene.add(dust);

    // things shown at each age
    const perch = (W.perch = group()),
      desk = (W.desk = group()),
      inc = (W.inc = group(desk)),
      nest = (W.nest = group(desk));
    const stands = [0, 1, 2].map((k) => stuff('stand' + k, perch));
    perch.rotation.y = YAW;
    W.yaw = YAW;
    W.onPerch = (x, y = 0, z = 0) => V(x, y, z).applyAxisAngle(V(0, 1, 0), perch.rotation.y); // from perch coordinates to scene coordinates
    // The hanging toy really swings. It pivots at the top of its rope
    const toyAt = V(1.02, 1.42, -0.08),
      hang = group(perch),
      toys = [0, 1, 2].map((k) => {
        const g = stuff('toy' + k, hang);
        g.position.y = -5.2;
        return g;
      });
    hang.position.copy(toyAt).add(V(0, 5.2, 0));
    const sg0 = (W.toy = { x: 0, z: 0, vx: 0, vz: 0, at: toyAt, on: false });
    W.push = (vx, vz = 0) => {
      sg0.vx += vx;
      sg0.vz += vz;
    };
    // Point on the rope above the toy at height y from the perch, in its current swing. W.ropeLow() is the lowest point a foot can grip, just above the toy
    const KNOT = [0.88, 0.5, 0.4];
    W.ropeLow = () => toyAt.y + KNOT[toys.findIndex((g) => g.visible)];
    W.rope = (y, v = V()) => {
      hang.updateWorldMatrix(true, false);
      return hang.localToWorld(v.set(0, y - toyAt.y - 5.2, 0));
    };
    // food cup (left), water cup (right) and the floor tray with paper
    const CUPX = 1.46,
      cupF = stuff('cupF', perch),
      cupW = stuff('cupW', perch),
      tray = stuff('tray', perch),
      sheet = stuff('paper', tray);
    cupF.position.x = -CUPX;
    cupF.rotation.y = PI;
    cupW.position.x = CUPX;
    for (const c of [cupF, cupW]) {
      c.rotation.x = 0.2;
      c.position.y = 0.03;
      c.position.z = 0.07;
    }
    /* cups lean towards the player, or the rim hides the food and they look empty */ tray.position.y = -2.35;
    tray.scale.setScalar(0.88);
    W.cups = { food: cupF, water: cupW, tray };
    W.cupX = CUPX;
    stuff('table', desk, false);
    inc.add(stuff('inc'));
    const knob = stuff('knob', inc);
    knob.position.y = 0.985;
    nest.add(stuff('nest'));
    const lampB = new T.Mesh(mesh(MODELS.bulb.plain), new T.MeshBasicMaterial({ color: '#ffe2ad' }));
    nest.add(lampB);
    const lampG = new T.Sprite(
      new T.SpriteMaterial({
        map: spr,
        color: '#ffb765',
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        opacity: 0.55,
      }),
    );
    lampG.position.set(-0.5, 1.7, -0.1);
    lampG.scale.setScalar(1.5);
    nest.add(lampG);
    // glass dome: clear in the middle, with a visible rim and window reflections
    const gk = val(1),
      glass = new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        lights: true,
        uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.lights), ...LU, k: gk },
        vertexShader:
          'varying vec3 vN, vP, vO; void main(){ vO = position; vec4 m = modelMatrix * vec4(position, 1.); vP = m.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * m; }',
        fragmentShader: `${LIGHT}${REFL} uniform float k; varying vec3 vN, vP, vO; void main(){ vec3 N = normalize(vN), E = normalize(cameraPosition - vP); float s = gl_FrontFacing ? 1. : -1.; N *= s; float ne = max(dot(N, E), 0.), f = pow(1. - ne, 3.2), an = mod(atan(vO.x, vO.z) - atan(cameraPosition.x, cameraPosition.z) + 9.42478, 6.28319) - 3.14159, y = vO.y / .92; vec3 e = envAt(reflect(-E, N), 1.2);
        float win = s > 0. ? smoothstep(.20, .13, abs(an + .92)) * smoothstep(.26, .36, y) * smoothstep(.86, .72, y) * (smoothstep(.006, .018, abs(an + .92)) * .75 + .25) * smoothstep(.008, .02, abs(y - .56)) : 0.; win += s > 0. ? smoothstep(.05, .03, abs(an - 1.12)) * smoothstep(.3, .42, y) * smoothstep(.8, .66, y) * .5 : 0.;
        vec3 c = e * (.25 + 1.1 * f) + (shIrr(N) * .5 + .15) * f * .55 + (shIrr(vec3(-.4, .5, .7)) * .8 + .15) * win; float a = clamp(f * .42 + win * .42 + .035, 0., .85) * (s > 0. ? 1. : .45); gl_FragColor = vec4(c * k, a);${OUT}}`,
      });
    const bell = new T.Mesh(new T.SphereGeometry(0.92, 64, 32, 0, PI * 2, 0, PI / 2), glass);
    bell.position.y = 0.1;
    bell.renderOrder = 5;
    inc.add(bell);
    W.bell = bell;
    const needle = stuff('needle', inc, false);
    {
      const e = new T.Euler(0.95, 0, 0),
        up = V(0, 1, 0).applyEuler(e);
      needle.position.set(-0.62, 0.215, 0.36).addScaledVector(up, 0.012);
      W.dial = (h) => {
        needle.quaternion
          .setFromEuler(e)
          .multiply(new T.Quaternion().setFromAxisAngle(V(0, 1, 0), -lerp(-2, 2, clamp((h - 10) / 90))));
      };
      W.dial(50);
    }
    const egg = (W.egg = makeEgg());
    egg.g.position.set(0, 0.47, 0);
    egg.g.rotation.z = 1.36;
    inc.add(egg.g);
    const halo = (W.halo = new T.Sprite(
      new T.SpriteMaterial({
        map: spr,
        color: '#ff8a3a',
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        opacity: 0,
      }),
    ));
    halo.scale.setScalar(3.2);
    halo.position.set(0, 0.47, -0.4);
    inc.add(halo);

    // Water: reflects the greenhouse, rings spread from each touch, and light glitters on the bottom of the bath
    const RN = 10,
      rip = [...Array(RN)].map(() => new T.Vector4(0, 0, -99, 0));
    let rn = 0;
    const waterM = (tint, k = 1) =>
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        lights: true,
        uniforms: {
          ...T.UniformsUtils.clone(T.UniformsLib.lights),
          ...LU,
          uR: val(rip),
          uTint: val(C(tint)),
          uK: val(k),
          uMud: val(0),
        },
        vertexShader:
          'varying vec3 vO, vP; void main(){ vO = position; vec4 m = modelMatrix * vec4(position, 1.); vP = m.xyz; gl_Position = projectionMatrix * viewMatrix * m; }',
        fragmentShader: `${LIGHT}${REFL} uniform vec4 uR[${RN}]; uniform vec3 uTint; uniform float uT, uK, uMud; varying vec3 vO, vP;
void main(){ vec2 p = vO.xz, g = vec2(.010 * sin(p.x * 5. + uT * 1.3 + sin(p.y * 3.)), .010 * cos(p.y * 6. + uT * 1.1 + p.x * 2.)) * uK; float h = 0.;
  for (int i = 0; i < ${RN}; i++) { float dt = uT - uR[i].z; if (dt > 0. && dt < 3.2) { vec2 d = p - uR[i].xy; float l = length(d) + 1e-3, x = l - dt * 1.5, e = uR[i].w * exp(-x * x * 16.) * exp(-dt * 1.4) * smoothstep(0., .08, dt); g += d / l * e * cos(x * 18.); h += e * sin(x * 18.); } }
  vec3 N = normalize(vec3(-g.x, 1., -g.y)), E = normalize(cameraPosition - vP), rf = reflect(-E, N); float ne = max(dot(N, E), 0.), fr = .03 + .97 * pow(1. - ne, 5.), sh = shadowAt(vP, N);
  vec2 q = p * 3.2 + g * 6.; float ca = pow(.5 + .5 * sin(q.x * 1.7 + uT * 1.4 + sin(q.y * 1.3 - uT)), 4.) * pow(.5 + .5 * sin(q.y * 2.1 - uT * 1.1 + sin(q.x * 1.6 + uT * .8)), 3.);
  vec3 lit = shIrr(vec3(0., 1., 0.)) + uSunC * .6 * sh, tint = mix(uTint, vec3(.34, .27, .15), uMud), c = tint * lit * .55 + tint * uSunC * sh * ca * .9 + envAt(rf, 1.) * fr * 1.3 + uSunC * sh * pow(max(dot(rf, uSunD), 0.), 260.) * 5. + max(h, 0.) * lit * .5;
  gl_FragColor = vec4(c, clamp(mix(.34, .72, uMud) + fr + abs(h) * .6 + ca * .12, 0., .96));${OUT}}`,
      });
    const water = (r, x, y, z, to, tint = '#7cc4d2', k = 1) => {
      const m = new T.Mesh(new T.CircleGeometry(r, 56).rotateX(-PI / 2), waterM(tint, k));
      m.position.set(x, y, z);
      m.renderOrder = 4;
      to.add(m);
      return m;
    };
    water(0.16, 0.63, 0.185, 0.3, inc, '#7cc4d2', 0);
    const cupPool = water(0.3, 0, 0.02, 0, cupW, '#8fd3df', 0.3);

    // perches around the aviary all face the player
    const place = ([a, d, h]) => far(a, d, h),
      sites = (W.sites = {});
    for (const k in SITE) {
      const p = place(SITE[k]),
        yaw = Math.atan2(EYE.x - p.x, EYE.z - p.z),
        g = group();
      g.position.copy(p);
      g.rotation.y = yaw;
      sites[k] = { k, p, yaw, g, at: V(0, 0, 0), face: 0, to: (x, y, z) => g.localToWorld(V(x, y, z)) };
    }
    {
      const w = stuff('swing', sites.swing.g);
      w.position.y = 1.854;
      sites.swing.g.children.forEach((m) => {
        m.userData.sw = 1;
      });
      W.swing = w;
    }
    stuff('limbT', sites.tree.g).children.forEach((m) => {
      m.material = m.material === MAT.bark ? MAT.limb : MAT.dew;
    });
    stuff('hoop', sites.hoop.g);
    stuff('beam', sites.beam.g);
    stuff('stump', sites.stump.g);
    stuff('basin', sites.bath.g);
    Object.assign(sites.tree, { face: -0.35 });
    Object.assign(sites.hoop, { face: 0.3 });
    Object.assign(sites.beam, { face: -0.3 });
    Object.assign(sites.stump, { face: 0.35 });
    Object.assign(sites.swing, { face: 0.3 });
    // The bird can walk along the big branch to the leaves on the left. Negative x is towards the leaves. W.dew: how wet they are, W.rustle: shakes them
    {
      const X = [-2.9, -1.5, 0],
        Y = [0.09, 0.012, 0],
        Z = [-0.12, 0.02, 0];
      sites.tree.along = (x) => {
        const i = x < X[1] ? 0 : 1,
          t = smooth(X[i], X[i + 1], x);
        return [x, lerp(Y[i], Y[i + 1], t), lerp(Z[i], Z[i + 1], t)];
      };
    }
    const dew = MAT.dew.uniforms;
    W.dew = 0;
    W.leafy = () => sites.tree.to(-2.62, 1.12, 0.12);
    let shakeK = 0;
    W.nudge = (p) => {
      const q = p ? sites.tree.g.worldToLocal(p) : V(0, 9, 0);
      dew.uHead.value.set(q.x, q.y, q.z, 0.56);
    };
    W.rustle = (k) => {
      shakeK = Math.min(1, shakeK + k);
    };
    W.wet = (dt) => {
      dew.uDew.value += (W.dew - dew.uDew.value) * Math.min(1, dt * 1.6);
      shakeK *= Math.exp(-dt * 3.2);
      dew.uShake.value.x = shakeK * 0.55;
      dew.uShake.value.y += dt * 21;
    };
    // Bath: it lands on the right edge, turns side-on so all of it shows, then hops into the middle
    const bc = V(0, 0, -1.95),
      pool = water(1.8, 0, -0.13, 0, sites.bath.g, '#7cc7cf', 1);
    pool.position.z = -1.95;
    Object.assign(sites.bath, { at: V(1.93, 0.035, -2.25), face: -1.45, mid: V(0.12, -0.5, -1.8), c: bc, pool });
    W.pool = pool;
    W.ripple = (w, k = 0.5) => {
      const p = pool.worldToLocal(w.clone());
      if (Math.hypot(p.x, p.z) > 1.9) return;
      rip[rn++ % RN].set(p.x, p.z, uT.value, k);
    };
    // water from the tap
    const jet = new T.Mesh(
      new T.CylinderGeometry(0.05, 0.085, 1.42, 12, 6, true).translate(0, -0.71, 0),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { ...LU, a: val(0) },
        vertexShader:
          'uniform float uT; varying vec2 u; varying vec3 n; void main(){ u = uv; vec3 p = position; p.x += sin(uT * 23. + p.y * 9.) * .010 * (1. - uv.y); p.z += cos(uT * 19. + p.y * 11.) * .010 * (1. - uv.y); n = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }',
        fragmentShader: `uniform vec3 uSH[9]; uniform vec3 uSunC; uniform float uT, a; varying vec2 u; varying vec3 n; void main(){ float s = .5 + .5 * sin(u.y * 30. + uT * 40. + sin(u.x * 18.) * 3.); vec3 c = (uSH[0] + uSH[1] * .6 + uSunC * .5) * (.6 + .6 * s * abs(n.x) + .3 * abs(n.z)); gl_FragColor = vec4(c, a * (.34 + .3 * s));${OUT}}`,
      }),
    );
    jet.position.set(-0.8, 1.29, -2.53);
    jet.visible = false;
    jet.renderOrder = 5;
    sites.bath.g.add(jet);
    W.pour = (on) => {
      jet.userData.on = on;
    };
    W.mud = (v) => {
      pool.material.uniforms.uMud.value = v;
    };
    let fillTo = 1;
    W.fill = (v, now) => {
      fillTo = v;
      if (now) pool.userData.v = v;
    };
    // the jug and its stream into the cup, and the sliding floor paper
    // Garden corner: a shelf of pots and a display frame, in a different direction from the main perch so it never hides the bird
    const rack = (() => {
      const p = far(72, 1.9, -0.34),
        yaw = Math.atan2(EYE.x - p.x, EYE.z - p.z),
        g = group();
      g.position.copy(p);
      g.rotation.y = yaw;
      g.add(stuff('rack', g, false));
      return { g, yaw, to: (x, y, z) => g.localToWorld(V(x, y, z)) };
    })();
    const pots = [...Array(8)].map((_, i) => {
        const g = group(rack.g),
          low = i > 3;
        g.position.set(-1.65 + (i % 4) * 1.1 + (low ? 0.12 : -0.04), low ? -0.02 : 0.78, low ? 0.95 : -0.1);
        stuff('pot', g, false);
        g.visible = false;
        return { g, key: '', in: null };
      }),
      frames = [0, 1, 2].map((i) => {
        const g = group(rack.g);
        g.position.set((i - 1) * 1.5, 2.3, -1.08);
        g.rotation.x = -0.1;
        stuff('frame', g, false);
        g.visible = false;
        const m = new T.Mesh(new T.PlaneGeometry(1.02, 1.02), null);
        m.position.set(0, 0.6, 0.002);
        g.add(m);
        return { g, m, id: '' };
      });
    W.garden = (list, show) => {
      pots.forEach((s, i) => {
        const x = list[i];
        s.g.visible = !!x;
        const key = x ? x.k + x.r.toFixed(2) : '';
        if (s.key === key) return;
        s.key = key;
        if (s.in) {
          s.g.remove(s.in);
          s.in.children.forEach((m) => m.geometry.dispose());
          s.in = null;
        }
        if (x) {
          s.in = stuff(x.k, s.g, false);
          s.in.position.y = 0.6;
          s.in.rotation.y = x.k === 'p_orchid' || x.k === 'p_sun' || x.k === 'p_hib' ? x.r * 0.3 : x.r;
          s.in.scale.setScalar(x.k === 'p_sun' ? 0.76 : 0.92);
        }
      });
      const at = show.length === 1 ? [1] : show.length === 2 ? [0, 2] : [0, 1, 2];
      frames.forEach((q, i) => {
        const x = show[at.indexOf(i)];
        q.g.visible = at.includes(i) && !!x;
        if (!x || q.id === x.id) return;
        q.id = x.id;
        const c = document.createElement('canvas'),
          k = c.getContext('2d'),
          im = new Image();
        c.width = c.height = 256;
        k.fillStyle = '#f7efdc';
        k.fillRect(0, 0, 256, 256);
        im.onload = () => {
          k.drawImage(im, 34, 34, 188, 188);
          const t = new T.CanvasTexture(c);
          t.colorSpace = T.SRGBColorSpace;
          t.anisotropy = 4;
          if (q.m.material) {
            q.m.material.uniforms.uMap.value.dispose();
            q.m.material.dispose();
          }
          q.m.material = plain({ map: t, color4: false, rough: 0.8, spec: 0.015, wrap: [0.35, 0.31, 0.28] });
          q.m.visible = true;
        };
        q.m.visible = !!q.m.material;
        im.src =
          'data:image/svg+xml;utf8,' + encodeURIComponent(x.svg.replace('<svg ', '<svg width="188" height="188" '));
      });
    };
    W.stuff = stuff;
    W.jug = stuff('jug');
    W.jug.visible = false;
    const thin = new T.Mesh(jet.geometry, jet.material.clone());
    Object.assign(thin.material.uniforms, { ...LU, a: val(0.9) });
    thin.visible = false;
    thin.renderOrder = 5;
    scene.add(thin);
    W.trickle = (p, h = 0.6) => {
      thin.visible = !!p;
      if (p) {
        thin.position.copy(p);
        thin.scale.set(0.7, h / 1.42, 0.7);
      }
    };
    W.sheet = (x) => {
      sheet.position.x = x;
      messM.forEach((m) => {
        m.position.x = x;
      });
    };
    // soft shadow under the base
    {
      const sm = new T.MeshBasicMaterial({
        map: spr,
        color: '#000',
        transparent: true,
        depthWrite: false,
        opacity: 0.55,
      });
      for (const [p, r] of [
        [V(0, 0, 0), 5],
        [sites.bath.to(0, 0, -1.95), 7.5],
        [sites.stump.p, 5],
      ]) {
        const m = new T.Mesh(new T.PlaneGeometry(r, r).rotateX(-PI / 2), sm);
        m.position.set(p.x, FLOOR + 0.06, p.z);
        m.renderOrder = 0;
        scene.add(m);
      }
    }
    // places for other birds: a branch behind the perch and a small swing. They appear when a bird uses them
    W.spots = { swing: V(-1.5, 1.05, -3.0), limb: V(1.55, 0.53, -2.7), guard: V(0.52, -0.56, -1.5) }; // guard: a parent standing watch behind the nest
    const seatS = stuff('swing', scene, false),
      seatL = stuff('limb', scene, false);
    seatS.position.set(-1.5, 2.904, -3.0);
    seatL.position.set(0.45, 0, -0.4);
    W.seat = (sw, lb) => {
      seatS.visible = sw;
      seatL.visible = lb;
    };
    W.seat(false, false);
    const rings = Object.keys(sites).map((k) => {
      const r = new T.Mesh(
        new T.TorusGeometry(0.62, 0.075, 12, 48),
        new T.MeshBasicMaterial({
          color: '#ffffff',
          transparent: true,
          opacity: 0.9,
          depthWrite: false,
          depthTest: false,
          fog: false,
        }),
      );
      r.position.copy(sites[k].to(...sites[k].at.toArray())).add(V(0, 1.0, 0));
      r.visible = false;
      r.userData.k = k;
      r.renderOrder = 20;
      scene.add(r);
      return r;
    });
    W.marks = (at) =>
      rings.forEach((r) => {
        r.visible = at !== null && r.userData.k !== at;
      });

    // droppings on the paper and spilled food: index numbers put them in the same places every time
    const messM = [new T.Mesh(new T.BufferGeometry(), MAT.plain), new T.Mesh(new T.BufferGeometry(), MAT.plain)];
    messM.forEach((m) => {
      m.visible = false;
      tray.add(m);
    });
    const blob = (x, z, r, h, col, a, e = 1) => {
      const g = new T.SphereGeometry(1, 12, 6, 0, PI * 2, 0, PI / 2);
      g.scale(r * e, h, r / e);
      g.rotateY(a);
      g.translate(x, 0.024, z);
      const k = C(col),
        n = g.attributes.position.count,
        c = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) c.set([Math.sqrt(k.r), Math.sqrt(k.g), Math.sqrt(k.b), 1], i * 4);
      g.setAttribute('color', new T.BufferAttribute(c, 4));
      return g;
    };
    let messK = '';
    W.mess = (n, bits = 0, cols = ['#c08a4c', '#d9a65e']) => {
      n = Math.min(26, n | 0);
      bits = Math.min(40, bits | 0);
      const k = n + ',' + bits;
      if (k === messK) return;
      messK = k;
      const A = [],
        B = [];
      for (let i = 0; i < n; i++) {
        const r = rng(i * 97 + 5),
          a = r() * 6.28,
          q = Math.sqrt(r()),
          x = Math.cos(a) * q * 0.85 + (r() < 0.3 ? (r() - 0.5) * 1.6 : 0),
          z = -0.72 + Math.sin(a) * q * 0.62,
          s = 0.85 + r() * 0.5;
        if (x * x + z * z > 2.9) continue;
        const t = r() * 6.28;
        A.push(
          blob(x, z, 0.07 * s, 0.01, '#e6e2d3', t, 1.35),
          blob(x + Math.cos(t) * 0.055, z + Math.sin(t) * 0.05, 0.038 * s, 0.012, '#ddd8c6', r() * 3, 1.1),
          blob(
            x - Math.cos(t) * 0.05,
            z - Math.sin(t) * 0.045,
            0.03 * s,
            0.03,
            r() < 0.5 ? '#5a6138' : '#6b5d38',
            r() * 3,
            1.9,
          ),
          blob(x - Math.cos(t) * 0.02, z - Math.sin(t) * 0.075, 0.022 * s, 0.024, '#4f5532', r() * 3, 1.7),
        );
      }
      for (let i = 0; i < bits; i++) {
        const r = rng(i * 131 + 9),
          a = r() * 6.28,
          q = Math.sqrt(r()) * 0.8;
        B.push(
          blob(
            -1.15 + Math.cos(a) * q * 0.8,
            Math.sin(a) * q,
            0.022 + r() * 0.02,
            0.022,
            cols[i % cols.length],
            r() * 3,
            1.3,
          ),
        );
      }
      [A, B].forEach((l, i) => {
        messM[i].visible = l.length > 0;
        if (l.length) {
          messM[i].geometry.dispose();
          messM[i].geometry = Bird.merge(l);
        }
      });
    };
    const drops = [...Array(3)].map(() => {
      const m = new T.Mesh(
        new T.SphereGeometry(0.05, 10, 8).scale(1, 1.5, 1),
        skin({ color4: false, color: '#eceadb', rough: 0.4 }),
      );
      m.visible = false;
      scene.add(m);
      return { m, v: 0, done: null, end: 0 };
    });
    W.plop = (p, end, done) => {
      const d = drops.find((x) => !x.m.visible) || drops[0];
      d.m.position.copy(p);
      d.m.visible = true;
      d.v = 0.4;
      d.end = end;
      d.done = done;
    };
    W.trayY = -2.32;

    // ball training: the ball stand on the left, the basket on the right
    const kit = (W.kit = stuff('kit', scene));
    W.ball = new T.Mesh(mesh(MODELS.ball.gloss), MAT.gloss);
    W.ball.castShadow = true;
    kit.add(W.ball);
    kit.visible = false;
    W.ballHome = V(-0.66, 0.92, 0.95);
    W.ballEnd = V(0.66, 0.87, 0.95);

    // falling moult feathers, using the same feather texture as the bird
    const plumeM = () =>
      new T.ShaderMaterial({
        transparent: true,
        side: T.DoubleSide,
        uniforms: { ...LU, uFeT: Bird.sheet, uCol: val(C('#fff')) },
        vertexShader:
          'varying vec2 u; varying vec3 n; void main(){ u = uv; n = normalize(mat3(modelMatrix) * normal); vec3 p = position; p.z += .16 * p.x * p.x + .10 * p.y * p.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }',
        fragmentShader: `uniform vec3 uSH[9]; uniform vec3 uSunC, uCol; uniform sampler2D uFeT; varying vec2 u; varying vec3 n; void main(){ vec3 t = texture2D(uFeT, vec2((3.5 + (u.x - .5) * .98) * .25, (.008 + .984 * u.y) * .5)).rgb; if (t.b < .1) discard; vec3 c = uCol * mix(.75, 1.15, u.y) * t.r * (uSH[0] + uSH[1] * abs(n.y) + uSunC * .5); gl_FragColor = vec4(c, smoothstep(.1, .8, t.b));${OUT}}`,
      });
    const plumes = [...Array(5)].map(() => {
      const m = new T.Mesh(new T.PlaneGeometry(0.21, 0.46, 4, 6), plumeM());
      m.visible = false;
      m.renderOrder = 6;
      scene.add(m);
      return { m, t: 0, p: V(), s: 0 };
    });
    let pn = 0;
    W.shed = (p, col) => {
      const q = plumes[pn++ % 5];
      q.m.material.uniforms.uCol.value.copy(col);
      q.p.copy(p);
      q.t = 0;
      q.s = Math.random() * 6;
      q.m.visible = true;
    };

    // Presents from the bird: a leaf, or a small piece of the toy (wood block, bead, palm strip). The stem is at the beak. When released it falls and disappears; it is not kept
    const tokens = {},
      token = (k) => {
        if (tokens[k]) return tokens[k];
        const g = group();
        g.visible = false;
        let m;
        if (k === 'leaf' || k === 'toy3') {
          const L = k === 'leaf' ? 0.54 : 0.46,
            wide = k === 'leaf' ? 0.125 : 0.028,
            c0 = C(k === 'leaf' ? '#5f9a2c' : '#c9a86a'),
            c1 = C(k === 'leaf' ? '#a9d25c' : '#e6cf98');
          m = new T.Mesh(
            Bird.patch(
              16,
              8,
              (u, v) => {
                const x = v * 2 - 1,
                  w =
                    k === 'leaf'
                      ? u < 0.16
                        ? 0.007
                        : wide * Math.sin(PI * Math.pow((u - 0.16) / 0.84, 0.8)) ** 0.85 + 0.004
                      : wide;
                return V(x * w, u * L, Math.abs(x) ** 1.3 * w * 0.3 - 0.16 * u * u * L);
              },
              (u) => [c0.clone().lerp(c1, u).multiplyScalar(1.7), 1],
            ),
            skin({
              key: 'token',
              map: MAT.vein.uniforms.uMap.value,
              side: T.DoubleSide,
              rough: 0.46,
              spec: 0.024,
              wrap: [0.62, 0.72, 0.5],
            }),
          );
          m.quaternion.setFromUnitVectors(V(0, 1, 0), V(0.84, -0.24, 0.48).normalize());
          m.rotateY(-0.5);
          m.position.set(-0.05, -0.012, 0.03);
        } else if (k === 'toy2') {
          m = new T.Mesh(
            new T.SphereGeometry(0.078, 24, 16).scale(1, 0.88, 1),
            skin({ color4: false, color: '#f2b63f', rough: 0.35, spec: 0.05 }),
          );
          m.position.set(0, -0.02, 0.05);
        } else {
          const G = new T.SphereGeometry(0.075, 24, 16),
            P = G.attributes.position;
          for (let i = 0; i < P.count; i++) {
            const v = V(P.getX(i), P.getY(i), P.getZ(i)).divideScalar(0.075),
              s = Math.pow(v.x ** 6 + v.y ** 6 + v.z ** 6, -1 / 6);
            P.setXYZ(i, v.x * s * 0.088, v.y * s * 0.052, v.z * s * 0.07);
          }
          G.computeVertexNormals();
          m = new T.Mesh(G, skin({ color4: false, color: '#3f8fd0', rough: 0.5, spec: 0.03 }));
          m.position.set(0, -0.015, 0.045);
          m.rotation.set(0.2, 0.5, 0.3);
        }
        m.castShadow = true;
        g.add(m);
        return (tokens[k] = g);
      };
    W.token = token;
    const falls = [];
    W.drop = (g) => {
      if (!g) return;
      scene.attach(g);
      falls.push({
        g,
        t: 0,
        light: g === tokens.leaf || g === tokens.toy3,
        p: g.position.clone(),
        s: Math.random() * 6,
      });
    };

    // hand, food dish and feeding syringe
    const hand = (W.hand = group());
    W.finger = stuff('finger', hand);
    W.palm = stuff('palm', hand);
    W.palm.scale.setScalar(0.66);
    hand.visible = false;
    const dish = (W.dish = stuff('dish'));
    dish.visible = false;
    let bits = null;
    const pile = (cols) => {
      // seeds and rounded pieces of fruit
      const r = rng(cols.length * 7 + 3),
        c = cols.map(C),
        gs = [],
        tone = (g, k) => {
          const n = g.attributes.position.count,
            a = new Float32Array(n * 4),
            P = g.attributes.position;
          for (let i = 0; i < n; i++)
            a.set(
              [Math.sqrt(k.r), Math.sqrt(k.g), Math.sqrt(k.b), lerp(0.62, 1, smooth(0.09, 0.19, P.getY(i)))],
              i * 4,
            );
          g.setAttribute('color', new T.BufferAttribute(a, 4));
          return g;
        };
      for (let i = 0; i < 46; i++) {
        const a = r() * 7,
          q = Math.sqrt(r()) * 0.235,
          k = c[i % c.length].clone().multiplyScalar(0.85 + r() * 0.3),
          z = 0.032 + r() * 0.024,
          g = new T.SphereGeometry(z, 12, 9);
        if (i % 3 === 0) {
          const P = g.attributes.position;
          for (let j = 0; j < P.count; j++) {
            const v = V(P.getX(j), P.getY(j), P.getZ(j)).divideScalar(z),
              s = Math.pow(Math.abs(v.x) ** 4 + Math.abs(v.y) ** 4 + Math.abs(v.z) ** 4, -0.25);
            P.setXYZ(j, v.x * s * z * 1.15, v.y * s * z * 0.8, v.z * s * z);
          }
          g.computeVertexNormals();
        } else g.scale(1, 0.72, 1.45);
        gs.push(
          tone(
            g.applyMatrix4(
              M([Math.cos(a) * q, 0.1 + r() * 0.07 + q * 0.12, Math.sin(a) * q], [r() * 3, r() * 3, r() * 0.6]),
            ),
            k,
          ),
        );
      }
      const m = new T.Mesh(Bird.merge(gs), MAT.gloss);
      m.castShadow = true;
      return m;
    };
    W.serve = (cols) => {
      if (bits) {
        dish.remove(bits);
        bits.geometry.dispose();
      }
      bits = pile(cols);
      dish.add(bits);
      dish.visible = true;
    };
    W.crumbs = (k) => {
      if (bits) bits.scale.set(1, Math.max(0.05, k), 1);
    };
    // food cup: k 0-1 is how much is left. It goes down as the bird really eats
    let heap = null,
      heapK = '';
    W.stock = (cols, k) => {
      const key = cols ? cols.join() : '';
      if (key !== heapK) {
        heapK = key;
        if (heap) {
          cupF.remove(heap);
          heap.geometry.dispose();
          heap = null;
        }
        if (cols) {
          heap = pile(cols);
          cupF.add(heap);
        }
      }
      if (heap) {
        heap.visible = k > 0.015;
        heap.position.y = lerp(-0.19, -0.085, Math.min(1, k * 1.15));
        const q = lerp(0.72, 1.02, smooth(0, 0.8, k));
        heap.scale.set(q, lerp(0.5, 1, k), q);
      }
    };
    W.level = (k, mud = 0) => {
      cupPool.visible = k > 0.015;
      cupPool.position.y = lerp(-0.08, 0.055, clamp(k));
      cupPool.scale.setScalar(lerp(0.76, 1, clamp(k)));
      cupPool.material.uniforms.uMud.value = mud;
    };
    // Syringe: one hand holds it and the thumb pushes the plunger. The milk level follows the rubber. W.feeder(0) is full, W.feeder(1) is empty
    const syr = (W.syringe = stuff('feeder')),
      press = stuff('press', syr);
    stuff('grip', syr);
    {
      const milk = new T.Mesh(
          new T.CylinderGeometry(0.09, 0.09, 1, 28).translate(0, 0.5, 0),
          skin({ color4: false, color: '#f8cf8e', rough: 0.5, wrap: [0.55, 0.46, 0.36] }),
        ),
        tubeM = new T.Mesh(new T.CylinderGeometry(0.102, 0.102, 0.78, 36, 1, true), glass),
        J = bendU.uJ.value,
        d = V(),
        at = (y, v) => v.set(-0.07, y + 0.985, 0.03).sub(J),
        mid = at(0.555, V()),
        L0 = mid.length(),
        c0 = V();
      bendU.uAx.value.crossVectors(at(0.86, V()), at(0.25, V())).normalize();
      mid.normalize();
      milk.position.y = 0.225;
      tubeM.position.y = 0.61;
      tubeM.renderOrder = 5;
      syr.add(milk, tubeM);
      W.feeder = (p) => {
        const y = lerp(0.86, 0.25, clamp(p));
        press.position.y = y;
        milk.visible = y > 0.255;
        milk.scale.y = Math.max(0.001, y - 0.225);
        at(y, d);
        const l = d.length();
        d.divideScalar(l);
        bendU.uBend.value.set(Math.atan2(c0.crossVectors(mid, d).dot(bendU.uAx.value), mid.dot(d)), l / L0 - 1);
      };
      W.feeder(0);
    }
    syr.visible = false;
    // falling crumbs and drops of formula
    const bitG = new T.SphereGeometry(1, 8, 6),
      bitsN = [...Array(10)].map(() => {
        const m = new T.Mesh(bitG, skin({ color4: false, rough: 0.6, spec: 0.02 }));
        m.visible = false;
        scene.add(m);
        return { m, v: V(), t: 0 };
      });
    let bitI = 0;
    W.bits = (p, cols, n = 1, r = 0.014) => {
      for (let i = 0; i < n; i++) {
        const q = bitsN[bitI++ % bitsN.length];
        q.m.material.uniforms.uCol.value.set(cols[(Math.random() * cols.length) | 0]);
        q.m.scale.set(r * (0.7 + Math.random() * 0.7), r, r * (0.7 + Math.random() * 0.7));
        q.m.position.copy(p);
        q.v.set((Math.random() - 0.5) * 0.5, 0.15 + Math.random() * 0.25, (Math.random() - 0.5) * 0.5);
        q.t = 1.1;
        q.m.visible = true;
      }
    };
    // points on the food in the cup, in the dish and on the water that the beak will touch
    W.foodAt = () => {
      const y = heap && heap.visible ? heap.position.y + 0.145 * heap.scale.y : -0.1;
      return cupF.localToWorld(V(0, y, 0)).add(V(0.02 + (Math.random() - 0.5) * 0.22, 0, (Math.random() - 0.5) * 0.18));
    };
    W.dishAt = () =>
      dish.localToWorld(
        V((Math.random() - 0.5) * 0.22, bits ? 0.06 + 0.1 * bits.scale.y : 0.06, (Math.random() - 0.5) * 0.18),
      );
    W.sipAt = () => cupPool.getWorldPosition(V()).add(V(-0.1, -0.012, 0));

    // Floating down: it bursts up, then drifts slowly to the ground
    const S = 30,
      sp = [...Array(S)].map(() => ({ l: 0, p: V(0, -99, 0), v: V(), r: 0, w: 0 })),
      sP = new Float32Array(S * 3).fill(-99),
      sA = new Float32Array(S),
      sR = new Float32Array(S),
      sC = new Float32Array(S * 3),
      sg = new T.BufferGeometry(),
      sc = [C('#f7f2e6'), C('#dfe9c9'), C('#efdfc6')];
    for (let i = 0; i < S; i++) sc[i % 3].toArray(sC, i * 3);
    sg.setAttribute('position', new T.BufferAttribute(sP, 3));
    sg.setAttribute('aA', new T.BufferAttribute(sA, 1));
    sg.setAttribute('aR', new T.BufferAttribute(sR, 1));
    sg.setAttribute('aC', new T.BufferAttribute(sC, 3));
    const sz = val(1);
    const sparks = new T.Points(
      sg,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { ...LU, sz },
        vertexShader:
          'attribute float aA; attribute float aR; attribute vec3 aC; uniform float sz; varying float a; varying float r; varying vec3 c; void main(){ a = min(1., aA * 1.7); r = aR; c = aC; vec4 m = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * m; gl_PointSize = sz * (.34 + .26 * fract(aC.b * 37.)) / -m.z; }',
        fragmentShader: `uniform vec3 uSH[9]; uniform vec3 uSunC; varying float a; varying float r; varying vec3 c; void main(){ vec2 p = gl_PointCoord * 2. - 1.; float s = sin(r), k = cos(r); p = mat2(k, s, -s, k) * p; float y = p.y, x = p.x - .30 * (1. - y * y) + .16, w = .56 * sqrt(max(0., 1. - y * y)) * (.86 + .14 * sin(y * 7. + c.g * 40.)) * mix(1.15, .8, y * .5 + .5), e = abs(x) / max(w, .02), b = .5 + .5 * sin((y * .7 + abs(x) * 1.25) * 15.), q = (1. - e * e) * step(e, 1.) * (.38 + .12 * b) * smoothstep(1., .5, abs(y)); q = max(q, smoothstep(.05, 0., abs(x)) * .55 * smoothstep(.98, .9, -y) * smoothstep(.6, .1, y)); vec3 l = uSH[0] + uSH[1] * .5 + uSunC * .42; gl_FragColor = vec4(c * l, q * a);${OUT}}`,
      }),
    );
    sparks.frustumCulled = false;
    sparks.renderOrder = 8;
    scene.add(sparks);
    let sn = 0;
    W.spark = (p, n = 1) => {
      n = Math.min(n, 5);
      for (let i = 0; i < n; i++) {
        const q = sp[sn++ % S],
          r = () => Math.random() - 0.5,
          sd = Math.random() < 0.5 ? -1 : 1;
        q.l = 1;
        q.r = r() * 6;
        q.w = r() * 3;
        tl.set(1, 0, 0).applyQuaternion(cam.quaternion);
        q.p.copy(p).addScaledVector(tl, sd * (0.42 + Math.random() * 0.34));
        q.p.y += r() * 0.8 - 0.1;
        q.p.addScaledVector(dv.set(0, 0, -1).applyQuaternion(cam.quaternion), 0.7);
        q.v.copy(tl).multiplyScalar(sd * (0.25 + Math.random() * 0.5));
        q.v.y = 0.3 + Math.random() * 0.6;
      }
    }; // it spreads sideways and behind the body, never in front of the face
    // drops of water: they fly with the force and make rings where they land
    const ND = 240,
      wp = new Float32Array(ND * 3).fill(-999),
      wsz = new Float32Array(ND),
      wv = [...Array(ND)].map(() => V()),
      we = new Float32Array(ND),
      wg = new T.BufferGeometry();
    wg.setAttribute('position', new T.BufferAttribute(wp, 3));
    wg.setAttribute('aS', new T.BufferAttribute(wsz, 1));
    const wm = new T.Points(
      wg,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { ...LU, sz },
        vertexShader:
          'attribute float aS; uniform float sz; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * m; gl_PointSize = max(1.5, sz * aS / -m.z); }',
        fragmentShader: `uniform vec3 uSH[9]; uniform vec3 uSunC; void main(){ vec2 p = gl_PointCoord * 2. - 1.; float r = length(p); if (r > 1.) discard; vec3 l = uSH[0] + uSH[1] * .6 + uSunC * .5; float e = smoothstep(.45, .95, r), g = exp(-dot(p - vec2(-.3, -.35), p - vec2(-.3, -.35)) * 14.); gl_FragColor = vec4(l * (.42 + .6 * e) + uSunC * g * 1.2 + g * .3, (.30 + .45 * e + g * .6) * smoothstep(1., .86, r));${OUT}}`,
      }),
    );
    wm.frustumCulled = false;
    wm.renderOrder = 7;
    scene.add(wm);
    let wn = 0;
    W.drops = (p, v, n = 5, spread = 1, size = 0.05, end = -9) => {
      for (let i = 0; i < n; i++) {
        const k = wn++ % ND,
          r = () => Math.random() - 0.5;
        wp.set([p.x + r() * 0.25, p.y + r() * 0.2, p.z + r() * 0.25], k * 3);
        wv[k].set(v.x + r() * 2 * spread, v.y + r() * 1.4 * spread, v.z + r() * 2 * spread);
        wsz[k] = size * (0.5 + Math.random());
        we[k] = end;
      }
    };
    W.mist = (p, n = 5) => W.drops(V(p.x + 0.9, p.y + 1.3, p.z + 0.9), V(-1.7, -0.2, -1.2), n, 0.5, 0.035, p.y - 3);

    // ---------- Light and decoration ----------
    const key = { h: 12, dim: 0, cosy: 0 };
    W.light = (h, { dim = 0, cosy = 0, dry = false } = {}) => {
      // dry: only set the light, do not load images yet
      Object.assign(key, { h, dim, cosy, dry });
      const m = mixAt(h),
        [i, j, t] = m,
        A = TIME[i],
        B = TIME[j],
        d = 1 - dim * 0.9,
        mix = (k) =>
          A[k].isColor
            ? mixC(A[k], B[k], t)
            : A[k].isVector3
              ? A[k].clone().lerp(B[k], t).normalize()
              : lerp(A[k], B[k], t),
        w = [0, 0, 0, 0];
      w[i] += 1 - t;
      w[j] += t;
      if (!dry) {
        want = m;
        need(i);
        if (t > 0) need(j);
        else {
          const q = STEP.find((q) => q[0] > h && q[1] !== i)?.[1] ?? (h > 12 ? 0 : 1),
            left = (STEP.find((q) => q[0] > h && q[1] !== i)?.[0] ?? 24) - h;
          if (q !== ahead && left < 3) {
            ahead = q;
            setTimeout(() => need(q, true), 12000);
          }
        }
        paintBack();
      }
      trunkC.value.setRGB(0, 0, 0);
      w.forEach((x, k) => {
        for (const q of ['r', 'g', 'b']) trunkC.value[q] += TRUNK[k][q] * x * d;
      });
      const lk = w[0] + w[3] * 0.55;
      K.ambient(w, 1, 0.55 + 0.27 * w[3]);
      const am = w.reduce((s, x, k) => s + x * TIME[k].amb, 0) * d * (1 - cosy * 0.18);
      LU.uSH.value.forEach((v) => v.multiplyScalar(am));
      if (w[0] > 0) {
        LU.uSH.value[0].add(V(0.03, 0.021, 0.012).multiplyScalar(w[0] * d * 2.4));
        LU.uSH.value[3].add(V(-0.05, -0.03, -0.012).multiplyScalar(w[0] * d * 1.6));
      }
      bu.uWx.value.w = w[0] * 0.05 + w[1] * 0.5 + w[2] * 0.62 + w[3] * 0.42;
      LU.uSunC.value.copy(mix('sun')).multiplyScalar(d * (1 - cosy * 0.35) * (1 - (W.grey || 0) * 0.5));
      LU.uSunD.value.copy(mix('dir')).normalize();
      LU.uRimC.value.copy(mix('rim')).multiplyScalar(d);
      LU.uRimD.value.copy(mix('rd'));
      LU.uEnvK.value = mix('env') * d;
      sun.position.copy(LU.uSunD.value).multiplyScalar(9).add(sunAt);
      reflect(m);
      bu.uGain.value.setScalar((1 - dim * 0.84) * (1 - cosy * 0.16) * (1 - (W.grey || 0) * 0.2));
      fog.value.set(
        ...mixC(mixC(C('#22304f'), C('#e9efe0'), w[1]), C('#d9eadf'), w[2])
          .lerp(C('#c98f86'), w[3])
          .multiplyScalar(d)
          .toArray(),
        0.42,
      );
      bm.uniforms.uGlow.value.copy(W.warm || C('#ffd89a')).multiplyScalar(lerp(0.12, 1.5, lk) * (1 - dim * 0.8));
      glowM.opacity = lerp(0.05, 0.8, lk) * (1 - dim);
      dustM.opacity = 0.7 * d;
      gk.value = lerp(1, 0.8, w[0]) * (1 - dim * 0.55);
      lampG.material.opacity = lerp(0.4, 0.8, lk);
      lamp = (w[0] + w[3] * 0.3) * d * (1 - cosy * 0.45);
    };
    W.weather = (rain, snow, grey) => {
      bu.uWx.value.set(rain, snow, grey, bu.uWx.value.w);
      W.grey = grey;
    };
    W.relight = () => W.light(key.h, key);
    W.decor = ({ perch: p = 0, toy: t = 0, bloom: b = 0, light: l = 0 }) => {
      stands.forEach((g, i) => (g.visible = i === p));
      toys.forEach((g, i) => (g.visible = i === t - 1));
      sg0.on = t > 0;
      bu.uTone.value.copy(TONE[b] || TONE[0]);
      W.warm = C(l ? '#ffa9c0' : '#ffd89a');
      glowM.color.set(l ? '#ff8fb0' : '#ffc06a');
    };
    let lamp = 0;
    W.heat = (k) => {
      if (k > 0.02) {
        LU.uPtC.value.set('#ffb066').multiplyScalar(k * 0.55);
        LU.uPtP.value.set(-0.42, 1.55, 0.25);
      } else {
        LU.uPtC.value.set('#ffa24e').multiplyScalar(lamp * 1.5);
        LU.uPtP.value.set(-2.1, 2.0, 1.5);
      }
    };
    W.show = (s) => {
      perch.visible = s === 'perch';
      desk.visible = s !== 'perch';
      inc.visible = s === 'egg';
      nest.visible = s === 'nest';
    };

    // ---------- Camera ----------
    // What each view frames: [centre, height, width, tilt, distance]. The camera always backs up to fit the space between the top bar and the buttons
    const VIEW = {
      egg: [0.58, 1.7, 2.12, 0.2, 0],
      nest: [0.66, 1.85, 1.8, 0.3, 0],
      perch: [0.62, 3.8, 2.35, 0.1, 0],
      near: [1.28, 2.0, 1.45, 0.06, 0],
      pride: [0.74, 3.06, 2.0, 0.07, 0],
      stand: [0.3, 4.5, 3.1, 0.13, 0],
      tray: [-0.55, 4.0, 3.0, 0.34, 0],
      under: [-0.45, 4.1, 2.6, 0.02, 0],
      hand: [1.0, 3.0, 1.7, 0.1, 1.05],
      cup: [1.12, 1.75, 1.75, 0.3, 0.95],
      kit: [0.95, 3.0, 2.35, 0.085, 0],
      pair: [0.86, 3.4, 2.9, 0.085, 0],
      clan: [1.2, 4.2, 3.3, 0.085, 0],
      many: [1.15, 4.1, 2.6, 0.085, 0],
    };
    const AREA = {
      bath: [0.62, 3.7, 3.9, 0.25, 0, 0.05, -1.95],
      tree: [0.8, 4.6, 2.9, -0.02],
      swing: [0.8, 4.4, 2.6, -0.02],
      hoop: [1.1, 5.0, 3.7, 0.03],
      beam: [0.7, 4.8, 3.0, -0.1],
      stump: [0.7, 4.4, 2.9, 0.06],
      garden: [1.62, 4.3, 5.5, 0.13],
    };
    W.focus = null;
    W.fly = false; // focus: the point the camera follows, fly: stand in the middle and turn with the flying bird
    const p = V(0, 1.6, 8),
      l = V(0, 1, 0),
      g = { l: V(0, 1, 0), th: 0, el: 0.1, r: 8, f: 32 },
      o = (W.orbit = { x: 0, y: 0, tx: 0, ty: 0, vx: 0 }),
      UPV = V(0, 1, 0);
    let shot = 'perch',
      fov = 32,
      soft1 = 1,
      pan = 0,
      first = true;
    W.still = false;
    W.inset = [60, 130, 0];
    W.w = 400;
    W.h = 800;
    W.lookX = 0;
    W.lift = 0;
    W.zoom = 1;
    W.tall = 0;
    // W.tall: top of the chick's head. The nest and palm views (the hand is .65 higher than the nest) move back to keep the head in view. The bottom of the picture stays where it is
    W.view = (n, now) => {
      if (n !== shot && !now) {
        o.tx = 0;
        o.ty = 0;
      }
      shot = n;
      const S1 = sites[n] || (n === 'garden' ? rack : null),
        [cy0, h0, w, el, z = 0, sx = 0, sz2 = 0] = S1 ? AREA[n] : VIEW[n],
        more = n === 'nest' || n === 'cup' ? Math.max(0, W.tall + (n === 'cup' ? 0.65 : 0) - cy0 - h0 / 2) : 0,
        cy = cy0 + more / 2,
        h = h0 + more,
        [a, b, r = 0] = W.inset,
        vh = Math.max((h * W.h) / Math.max(150, W.h - a - b), ((w / cam.aspect) * W.w) / Math.max(200, W.w - r)),
        x = ((r / 2) * vh) / W.h,
        y = cy + (((a - b) / 2) * vh) / W.h;
      g.r = vh / (2 * Math.tan((PI * 16) / 180));
      g.el = el;
      g.f = 32;
      if (S1) {
        g.l.copy(S1.to(x + sx, y, sz2));
        g.th = S1.yaw;
      } else {
        g.l.set(x, y, z);
        g.th = 0;
      }
      if (now) {
        settle();
        first = true;
      }
    };
    const goal = (q = V()) =>
        q
          .set(Math.sin(g.th) * Math.cos(g.el), Math.sin(g.el), Math.cos(g.th) * Math.cos(g.el))
          .multiplyScalar(g.r * W.zoom)
          .add(g.l),
      settle = () => {
        l.copy(g.l);
        goal(p);
        fov = g.f;
      };
    W.resize = (w, h, dpr) => {
      gl.setPixelRatio(dpr);
      gl.setSize(w, h, false);
      W.w = w;
      W.h = h;
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
      W.view(shot, true);
    };
    W.aim = () => W.view(shot);
    W.shot = () => shot;
    // look all the way around the bird. In flight, look around the aviary
    W.spin = (dx, dy) => {
      const lim = shot === 'egg' || shot === 'nest' || shot === 'cup' ? 1.1 : 1e9;
      o.tx = clamp(o.tx - dx * (W.fly ? 0.003 : 0.0062), -lim, lim);
      o.ty = W.fly ? clamp(o.ty + dy * 0.0026, -0.9, 0.9) : clamp(o.ty - dy * 0.003, -0.42, 0.34);
    };
    W.rest = () => {
      o.tx = Math.round(o.tx / (2 * PI)) * 2 * PI;
      o.ty = 0;
    }; // return to the starting angle by the shortest way
    const shotSoft = () => (W.fly ? 0 : 1),
      tp = V(),
      tl = V(),
      dv = V(),
      fp = V(),
      fv = V();
    let seen = false;
    W.update = (dt, t) => {
      uT.value = t;
      const k = (a) => 1 - Math.exp(-dt * a),
        s = W.still ? 0 : 1;
      o.x += (o.tx - o.x) * k(9);
      o.y += (o.ty - o.y) * k(9);
      if (Math.abs(o.tx) > 7 && Math.abs(o.x - o.tx) < 0.01) {
        const q = Math.round(o.tx / (2 * PI)) * 2 * PI;
        o.tx -= q;
        o.x -= q;
      }
      if (W.fly && W.focus) {
        // the camera is near the middle and turns with the bird
        if (!seen) {
          fp.copy(W.focus);
          fv.set(0, 0, 0);
          seen = true;
        }
        fv.lerp(dv.copy(W.focus).sub(fp).divideScalar(Math.max(dt, 0.004)), k(7));
        fp.copy(W.focus); // look slightly ahead of the bird, so it stays in the centre
        tp.copy(EYE)
          .add(dv.copy(W.focus).sub(EYE).multiplyScalar(0.1))
          .add(V(0, 0.4, 0));
        if (W.snap) {
          p.copy(tp);
          l.copy(W.focus);
          fov = 34;
          first = true;
          W.snap = false;
        }
        p.lerp(tp, k(2.2));
        l.lerp(tl.copy(W.focus).addScaledVector(fv, 0.1), k(9));
        const rest = fv.lengthSq() < 0.5 && Math.abs(o.tx) + Math.abs(o.ty) < 0.15;
        fov +=
          ((rest
            ? clamp(114.6 * Math.atan(5.6 / W.focus.distanceTo(p)), 24, 44)
            : clamp(114.6 * Math.atan(9.6 / W.focus.distanceTo(p)), 35, 46)) -
            fov) *
          k(rest ? 1.1 : 2.2); // zoom in when it has landed, move back when the player drags to look around
      } else {
        seen = false;
        tl.copy(g.l);
        if (W.focus) tl.add(dv.copy(W.focus).sub(g.l).multiplyScalar(0.55));
        tl.y += W.lift;
        tl.addScaledVector(V(Math.cos(g.th), 0, -Math.sin(g.th)), W.lookX + (W.fly ? 0 : W.track || 0));
        goal(tp).add(dv.copy(tl).sub(g.l));
        p.lerp(tp, k(3));
        l.lerp(tl, k(3.6));
        fov += (g.f - fov) * k(2.6);
      }
      cam.fov = fov;
      cam.updateProjectionMatrix();
      const sx = Math.sin(t * 0.21) * 0.022 * s,
        sy = Math.sin(t * 0.17) * 0.01 * s;
      if (W.fly) {
        dv.copy(l).sub(p);
        const r = dv.length(),
          th = Math.atan2(dv.x, dv.z) + o.x,
          ph = clamp(Math.asin(clamp(dv.y / r, -1, 1)) - o.y, -1.2, 1.25);
        cam.position.copy(p);
        cam.lookAt(tl.set(Math.sin(th) * Math.cos(ph), Math.sin(ph), Math.cos(th) * Math.cos(ph)).add(p));
      } else {
        dv.copy(p).sub(l);
        const r = dv.length(),
          th = Math.atan2(dv.x, dv.z) + o.x + sx,
          ph = clamp(Math.asin(clamp(dv.y / r, -1, 1)) - o.y + sy, -0.45, 1.15);
        cam.position
          .set(Math.sin(th) * Math.cos(ph), Math.sin(ph), Math.cos(th) * Math.cos(ph))
          .multiplyScalar(r)
          .add(l);
        cam.lookAt(l);
      }
      cam.updateMatrixWorld();
      bu.uIV.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).invert();
      const ws = shotSoft();
      soft1 += (ws - soft1) * (first ? 1 : k(1.9));
      bu.uBlur.value = W.crisp ? clamp(soft1) : 1;
      first = false;
      sz.value = (W.h * gl.getPixelRatio() * 0.52 * 32) / fov;
      // sharp shadow that follows the bird
      const sp0 = W.sunTo || V(0, 0.8, 0),
        q = 0.02;
      sunAt.set(Math.round(sp0.x / q) * q, Math.round(sp0.y / q) * q, Math.round(sp0.z / q) * q);
      sun.target.position.copy(sunAt);
      sun.position.copy(LU.uSunD.value).multiplyScalar(9).add(sunAt);
      dust.position.copy(W.fly ? p : l);
      dust.position.y -= 1;
      for (let i = 0; i < N; i++) {
        dp[i * 3] += Math.sin(t * 0.3 + i) * 0.0009;
        dp[i * 3 + 1] += 0.0011 + Math.sin(t * 0.5 + i * 2) * 0.0008;
        if (dp[i * 3 + 1] > 3.6) dp[i * 3 + 1] = -1.6;
      }
      dg.attributes.position.needsUpdate = true;
      let any = false;
      sp.forEach((q, i) => {
        if (q.l <= 0) return;
        any = true;
        q.l -= dt * 0.34;
        q.v.multiplyScalar(Math.exp(-dt * 1.5));
        q.v.y -= dt * 0.42;
        q.p.addScaledVector(q.v, dt);
        q.p.x += Math.cos(t * 2.1 + i * 1.7) * dt * 0.22;
        q.r += (q.w * 0.35 + Math.cos(t * 2.1 + i * 1.7) * 0.9) * dt;
        sR[i] = q.r;
        sA[i] = q.l > 0 ? Math.sin(PI * clamp(q.l)) : 0;
        q.p.toArray(sP, i * 3);
      });
      sparks.visible = any;
      if (any) sg.attributes.position.needsUpdate = sg.attributes.aA.needsUpdate = sg.attributes.aR.needsUpdate = true;
      {
        let wet = false;
        const py = pool.getWorldPosition(tl).y;
        for (let i = 0; i < ND; i++) {
          const y = wp[i * 3 + 1];
          if (y < -900) continue;
          wet = true;
          wv[i].y -= 13 * dt;
          wp[i * 3] += wv[i].x * dt;
          wp[i * 3 + 1] += wv[i].y * dt;
          wp[i * 3 + 2] += wv[i].z * dt;
          if (we[i] === 1 && wp[i * 3 + 1] < py && wv[i].y < 0) {
            if (i % 5 === 0) W.ripple(tl.set(wp[i * 3], py, wp[i * 3 + 2]), 0.12);
            wp[i * 3 + 1] = -999;
          } else if (wp[i * 3 + 1] < (we[i] === 1 ? py - 9 : we[i])) wp[i * 3 + 1] = -999;
        }
        if (wet || wm.visible) {
          wg.attributes.position.needsUpdate = true;
          wg.attributes.aS.needsUpdate = true;
        }
        wm.visible = wet;
      }
      // the toy swings like a pendulum
      for (let h = Math.min(dt, 0.05); h > 1e-6; h -= 0.01) {
        const e = Math.min(h, 0.01);
        sg0.vx += (-sg0.x * 9 - sg0.vx * 0.9) * e;
        sg0.vz += (-sg0.z * 9 - sg0.vz * 0.9) * e;
        sg0.x += sg0.vx * e;
        sg0.z += sg0.vz * e;
      }
      hang.rotation.set(-sg0.z + Math.sin(t * 0.7) * 0.004 * s, 0, sg0.x + Math.sin(t * 0.8) * 0.006 * s);
      W.wet(dt);
      W.swing.rotation.z = Math.sin(t * 0.9) * 0.008;
      {
        const v = (pool.userData.v = (pool.userData.v ?? 1) + (fillTo - (pool.userData.v ?? 1)) * k(1.2));
        pool.position.y = lerp(-0.42, -0.13, v) + Math.sin(t * 1.3) * 0.003;
        pool.scale.setScalar(lerp(0.62, 1, v));
      }
      {
        const u = jet.material.uniforms.a,
          on = jet.userData.on ? 1 : 0;
        u.value += (on - u.value) * k(6);
        jet.visible = u.value > 0.02;
        if (on && Math.random() < dt * 9) W.ripple(sites.bath.to(-0.8, 0, -2.53), 0.35);
      }
      rings.forEach((r, i) => {
        if (r.visible) {
          r.lookAt(cam.position);
          const d = r.position.distanceTo(cam.position) / 26,
            s = d * (1 + Math.sin(t * 3 + i) * 0.1);
          r.scale.setScalar(s);
          r.material.opacity = 0.8 + 0.15 * Math.sin(t * 3 + i);
        }
      });
      for (const q of bitsN)
        if (q.m.visible) {
          q.v.y -= 9 * dt;
          q.m.position.addScaledVector(q.v, dt);
          if ((q.t -= dt) <= 0) q.m.visible = false;
        }
      for (const d of drops)
        if (d.m.visible) {
          d.v -= 13 * dt;
          d.m.position.y += d.v * dt;
          if (d.m.position.y < d.end) {
            d.m.visible = false;
            if (d.done) d.done();
          }
        }
      for (let i = falls.length; i--;) {
        const q = falls[i];
        if (q.g.parent !== scene) {
          falls.splice(i, 1);
          continue;
        }
        q.t += dt;
        const a = q.t * 3.1 + q.s;
        if (q.light) {
          q.g.position.set(
            q.p.x + (Math.sin(a) - Math.sin(q.s)) * 0.2,
            q.p.y - 0.85 * q.t - 0.25 * q.t * q.t,
            q.p.z + 0.3 * Math.min(1, q.t),
          );
          q.g.rotation.z += Math.cos(a) * dt * 1.5;
          q.g.rotation.x += dt * 0.9;
        } else {
          q.g.position.y = q.p.y - 4.2 * q.t * q.t;
          q.g.position.z = q.p.z + 0.5 * q.t;
          q.g.rotation.x += dt * 6;
        }
        if (q.t > 5) {
          q.g.visible = false;
          scene.remove(q.g);
          q.g.rotation.set(0, 0, 0);
          falls.splice(i, 1);
        }
      }
      for (const q of plumes) {
        if (!q.m.visible) continue;
        q.t += dt;
        const a = q.t * 2.1 + q.s;
        q.m.position.set(q.p.x + (Math.sin(a) - Math.sin(q.s)) * 0.26, q.p.y - 0.45 * q.t, q.p.z + 0.25);
        q.m.rotation.set(0.5, q.t * 0.8, 1.3 + Math.cos(a) * 0.7);
        if (q.t > 12) q.m.visible = false;
      }
    };
    W.render = () => gl.render(scene, cam);
    // photo studio: always uses daylight, then restores the light
    W.booth = (f) => {
      const k = { ...key },
        pt = LU.uPtC.value.clone();
      W.light(12.2, { dry: true });
      LU.uPtC.value.set(0, 0, 0);
      try {
        f();
      } finally {
        LU.uPtC.value.copy(pt);
        W.light(k.h, k);
      }
    };
    // Warm up while the curtain is closed: the graphics card prepares everything, so later scene changes do not stutter
    W.prime = () => {
      const hid = [];
      scene.traverse((o) => {
        if (!o.visible) {
          hid.push(o);
          o.visible = true;
        }
      });
      const f = gl.getSize(new T.Vector2()),
        r = gl.getPixelRatio();
      gl.setPixelRatio(1);
      gl.setSize(64, 64, false);
      gl.render(scene, cam);
      hid.forEach((o) => {
        o.visible = false;
      });
      gl.setPixelRatio(r);
      gl.setSize(f.x, f.y, false);
    };
    W.decor({});
    W.light(12, { dry: true });
    W.show('perch');
    return W;
  }
  return { create, U, EYE, FLOOR, YAW, SITE };
})();
