/* bird.js: a green-cheeked conure in real proportions. Every feather is drawn strand by strand and can puff up, part, lie flat or get wet. It walks, hangs upside down and has a real hooked beak
   g is age: 0 newly hatched, 1 can fly (7 days), 1.3 adult */
'use strict';
const Bird = (() => {
  const T = THREE,
    { V, C, lerp, clamp, smooth, rng, LU, LIGHT, OUT, skin } = K,
    PI = Math.PI;

  // ---------- Feather colours ----------
  const dark = { beak: '#4d4746', cere: '#aea295', leg: '#7c706b' },
    horn = { beak: '#d2b8a0', cere: '#e6d5c7', leg: '#cfa392' };
  const RAW = {
    normal: {
      ...dark,
      crown: '#4b3a32',
      front: '#5e3a31',
      cheek: '#5a8a37',
      ear: '#7f7a5c',
      breast: '#7b745a',
      edge: '#cbc09c',
      belly: '#8f3f30',
      flank: '#6a9c45',
      vent: '#5b9f86',
      back: '#3f7434',
      backT: '#5d8f41',
      cover: '#3a7032',
      coverT: '#568a3d',
      sec: '#30734a',
      prim: '#2a559c',
      primT: '#1f3d7c',
      tail: '#7d2a30',
      tailT: '#5c1f27',
      ring: '#b5a99b',
      iris: '#5d3619',
    },
    pineapple: {
      ...horn,
      crown: '#bf9367',
      front: '#d98e58',
      cheek: '#aed654',
      ear: '#d3b87f',
      breast: '#f2b340',
      edge: '#ffe596',
      belly: '#ec5b3a',
      flank: '#f6d34d',
      vent: '#a5d6a6',
      back: '#8fc945',
      backT: '#c0e56c',
      cover: '#86c342',
      coverT: '#badf68',
      sec: '#83c98c',
      prim: '#6db6da',
      primT: '#5a9acb',
      tail: '#d47763',
      tailT: '#b95d54',
      ring: '#fbf2e9',
      iris: '#793324',
    },
    turquoise: {
      ...dark,
      crown: '#5a5f67',
      front: '#6f7076',
      cheek: '#45b7a0',
      ear: '#9da7a8',
      breast: '#949d9d',
      edge: '#e3e9e6',
      belly: '#bda79f',
      flank: '#6cc6b5',
      vent: '#71bfd0',
      back: '#2ba196',
      backT: '#61cbb7',
      cover: '#299c92',
      coverT: '#5cc7b3',
      sec: '#2c97ab',
      prim: '#2e67bd',
      primT: '#274e9a',
      tail: '#858c96',
      tailT: '#666d79',
      ring: '#f3f1ed',
      iris: '#64401f',
    },
    cinnamon: {
      ...horn,
      crown: '#ab835f',
      front: '#b97e5e',
      cheek: '#90c655',
      ear: '#c8b189',
      breast: '#c7ae86',
      edge: '#f3e7c6',
      belly: '#cf735b',
      flank: '#aad267',
      vent: '#94ccb2',
      back: '#79b647',
      backT: '#a9d86c',
      cover: '#74b045',
      coverT: '#a2d368',
      sec: '#7cc28a',
      prim: '#8fb9e2',
      primT: '#749dcf',
      tail: '#bb5e4f',
      tailT: '#9c4d44',
      ring: '#faf1e8',
      iris: '#7b3426',
    },
    yellowside: {
      ...dark,
      crown: '#4c3c34',
      front: '#763f34',
      cheek: '#66a63e',
      ear: '#988d6d',
      breast: '#dcb947',
      edge: '#f9eaa6',
      belly: '#e25337',
      flank: '#efd450',
      vent: '#80bfa7',
      back: '#42923a',
      backT: '#70ba4e',
      cover: '#3f8f39',
      coverT: '#6bb64c',
      sec: '#3b925c',
      prim: '#336bb8',
      primT: '#294f98',
      tail: '#973338',
      tailT: '#72282f',
      ring: '#f5efe6',
      iris: '#78451f',
    },
    // Combined colours that only come from breeding
    tqcin: {
      ...horn,
      crown: '#a99c90',
      front: '#b8a498',
      cheek: '#7fd0bb',
      ear: '#c8c3b6',
      breast: '#c9c5b7',
      edge: '#f3f1e8',
      belly: '#d9b9a6',
      flank: '#9bdccb',
      vent: '#a5d8e2',
      back: '#64c4af',
      backT: '#9ee5d2',
      cover: '#5ebfaa',
      coverT: '#97e0cc',
      sec: '#72c3cf',
      prim: '#8fb8e8',
      primT: '#749ed6',
      tail: '#b5a9a5',
      tailT: '#998e8b',
      ring: '#faf4ee',
      iris: '#7b3426',
    },
    tqys: {
      ...dark,
      crown: '#575a62',
      front: '#6b6a70',
      cheek: '#4fbda6',
      ear: '#a3aba8',
      breast: '#dcdfc4',
      edge: '#fbfae2',
      belly: '#e8b195',
      flank: '#cde6c6',
      vent: '#8fcfd6',
      back: '#2da495',
      backT: '#6bd1bc',
      cover: '#2a9e91',
      coverT: '#64cdb7',
      sec: '#2f9bad',
      prim: '#3a72c8',
      primT: '#2e58a8',
      tail: '#9b8f96',
      tailT: '#7b7079',
      ring: '#f4f2ee',
      iris: '#64401f',
    },
    tqpine: {
      ...horn,
      crown: '#bba78f',
      front: '#cfae92',
      cheek: '#93dcc3',
      ear: '#d6cdb7',
      breast: '#f2e6b4',
      edge: '#fffbdf',
      belly: '#f6b496',
      flank: '#e4f0cb',
      vent: '#b4e0dc',
      back: '#7bd0b4',
      backT: '#b8eed8',
      cover: '#74cbaf',
      coverT: '#b0e9d3',
      sec: '#8fd0cf',
      prim: '#9cc6ec',
      primT: '#82aede',
      tail: '#cfb0a7',
      tailT: '#b3948c',
      ring: '#fcf5ee',
      iris: '#793324',
    },
  };
  const cache = {},
    palette = (k) => cache[k] || (cache[k] = Object.fromEntries(Object.entries(RAW[k]).map(([n, v]) => [n, C(v)])));

  // ---------- Body shape: 7 points from the base of the tail to the neck ----------
  const AD = {
    y: [0.3, 0.345, 0.485, 0.73, 1.03, 1.36, 1.72],
    z: [-0.68, -0.5, -0.285, -0.08, 0.055, 0.145, 0.205],
    x: [0.055, 0.235, 0.38, 0.478, 0.492, 0.422, 0.285],
    d: [0.045, 0.225, 0.395, 0.498, 0.512, 0.446, 0.3],
    hc: [0, 1.785, 0.235],
    hr: [0.352, 0.338, 0.385],
    eye: [0.835, 0.175, 0.52],
  };
  const CH = {
    y: [0.2, 0.25, 0.34, 0.44, 0.54, 0.69, 0.9],
    z: [-0.7, -0.56, -0.34, -0.08, 0.17, 0.38, 0.5],
    x: [0.07, 0.27, 0.48, 0.57, 0.47, 0.29, 0.22],
    d: [0.06, 0.22, 0.37, 0.45, 0.4, 0.27, 0.21],
    hc: [0, 1.06, 0.62],
    hr: [0.385, 0.365, 0.42],
    eye: [0.775, 0.13, 0.62],
  };
  const spl = (a, u) => {
    const n = a.length - 1,
      x = clamp(u) * n,
      i = Math.min(n - 1, x | 0),
      t = x - i,
      b = a[i],
      c = a[i + 1],
      p = a[Math.max(0, i - 1)],
      q = a[Math.min(n, i + 2)];
    return 0.5 * (2 * b + (c - p) * t + (2 * p - 5 * b + 4 * c - q) * t * t + (3 * b - p - 3 * c + q) * t * t * t);
  };
  const shape = (k, fat, crop) => {
    const S = { k };
    for (const n in AD) S[n] = AD[n].map((x, i) => lerp(CH[n][i], x, k));
    for (const n of ['x', 'd']) S[n] = S[n].map((r, i) => (i && i < 6 ? r * fat : r));
    S.crop = crop;
    return S;
  };
  // a: 0 is the breast, ±π is the back
  const pos = (S, u, a, o = V()) => {
    let ty = spl(S.y, u + 0.012) - spl(S.y, u - 0.012),
      tz = spl(S.z, u + 0.012) - spl(S.z, u - 0.012);
    const l = Math.hypot(ty, tz) || 1;
    ty /= l;
    tz /= l;
    const c = Math.cos(a),
      r = spl(S.d, u) + S.crop * 0.17 * Math.exp(-(((u - 0.79) / 0.1) ** 2)) * Math.max(0, c);
    return o.set(Math.sin(a) * spl(S.x, u), spl(S.y, u) - tz * c * r, spl(S.z, u) + ty * c * r);
  };
  const surf = (S, u, a) => {
    const p = pos(S, u, a),
      du = pos(S, Math.min(1, u + 0.02), a).sub(pos(S, Math.max(0, u - 0.02), a)),
      da = pos(S, u, a + 0.03).sub(pos(S, u, a - 0.03));
    const n = V().crossVectors(da, du).normalize();
    if (n.dot(p.clone().sub(V(0, spl(S.y, u), spl(S.z, u)))) < 0) n.negate();
    return { p, n, d: du.normalize().negate() };
  };
  // Head: an ellipsoid with full cheeks, a round forehead and a full nape
  const LUMP = [
    [V(0.62, -0.46, 0.5).normalize(), 0.055, 6],
    [V(-0.62, -0.46, 0.5).normalize(), 0.055, 6],
    [V(0, 1, 0.05).normalize(), -0.055, 3.5],
    [V(0, 0.15, -1).normalize(), 0.06, 3.5],
    [V(0, -0.8, -0.45).normalize(), 0.05, 3],
    [V(0, 0.5, 0.8).normalize(), 0.018, 10],
  ];
  const hq = V(),
    hpos = (S, th, ph, o = V()) => {
      const st = Math.sin(th);
      hq.set(st * Math.cos(ph), st * Math.sin(ph), Math.cos(th));
      let r = 1;
      for (const [c, k, w] of LUMP) r += S.k * k * Math.exp(w * (hq.dot(c) - 1));
      return o.set(hq.x * S.hr[0] * r + S.hc[0], hq.y * S.hr[1] * r + S.hc[1], hq.z * S.hr[2] * r + S.hc[2]);
    };
  const hsurf = (S, th, ph) => {
    const st = Math.sin(th),
      q = V(st * Math.cos(ph), st * Math.sin(ph), Math.cos(th)),
      p = hpos(S, th, ph),
      dt = hpos(S, th + 0.02, ph).sub(hpos(S, th - 0.02, ph)),
      dp = hpos(S, th, ph + 0.03).sub(hpos(S, th, ph - 0.03)),
      n = V().crossVectors(dt, dp).normalize();
    if (n.dot(q) < 0) n.negate();
    return { q, p, n, d: dt.normalize() };
  };
  const neckW = (u) => 0.95 * smooth(0.71, 0.97, u);
  const CERE = V(0, 0.05, 0.998).normalize(),
    CHIN = V(0, -0.3, 0.954).normalize();

  // Colour of each feather: [main colour, tip colour]
  function plume(k, q, u, a) {
    if (q) {
      const ear = smooth(0.2, -0.2, q.z) * smooth(0.62, 0.15, Math.abs(q.y)) * smooth(0.3, 0.6, Math.abs(q.x));
      const chin = smooth(-0.36, -0.7, q.y) * smooth(-0.5, 0, q.z),
        crown = smooth(0.12, 0.38, q.y + 0.3 * smooth(0.1, -0.7, q.z)),
        front = smooth(0.5, 0.82, q.z) * smooth(-0.1, 0.15, q.y);
      return [
        k.cheek
          .clone()
          .lerp(k.ear, ear * 0.8)
          .lerp(k.breast, chin * 0.8)
          .lerp(k.crown, crown)
          .lerp(k.front, front * 0.8),
        k.cheek
          .clone()
          .lerp(k.backT, 0.45)
          .lerp(k.ear, ear * 0.6)
          .lerp(k.edge, chin * 0.7)
          .lerp(k.crown, crown * 0.8)
          .lerp(k.front, front * 0.6),
      ];
    }
    const A = Math.abs(a),
      back = smooth(1.3, 1.8, A),
      br = smooth(0.4, 0.58, u),
      nape = smooth(0.84, 0.98, u) * back;
    const belly = smooth(1.25, 0.45, A) * smooth(0.12, 0.27, u) * smooth(0.62, 0.42, u),
      vent = smooth(0.2, 0.06, u);
    return [
      k.flank
        .clone()
        .lerp(k.breast, br)
        .lerp(k.belly, belly)
        .lerp(k.vent, vent)
        .lerp(k.back, back)
        .lerp(k.crown, nape * 0.7),
      k.flank
        .clone()
        .lerp(k.breast.clone().lerp(k.edge, 0.62), br)
        .lerp(k.belly, belly * 0.8)
        .lerp(k.vent, vent)
        .lerp(k.backT, back * 0.9)
        .lerp(k.crown, nape * 0.5),
    ];
  }

  // ---------- Shaders: the neck bends softly; feathers puff up, part under a finger and clump when wet ----------
  const BEND = `
uniform vec4 uHeadQ; uniform vec3 uHeadP, uNeck, uCropC; uniform float uCrop;
float cropAt(vec3 p){ vec3 d = p - uCropC; return uCrop * exp(-dot(d, d) * 26.); }
vec3 qrot(vec4 q, vec3 v){ return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
vec4 wq(float w){ return normalize(vec4(uHeadQ.xyz * w, mix(1., uHeadQ.w, w))); }
vec3 bendP(vec3 p, float w){ return uNeck + qrot(wq(w), p - uNeck) + uHeadP * w; }
`;
  const FUR_V = `
#define FAST
${LIGHT}${BEND}
attribute vec3 aPos, aDir, aNor, aCol, aTip; attribute vec4 aSize, aW; attribute vec3 aFl; // aFl: how far this point can puff out, how much the surface steepens along the feather when puffed, how much the tip follows the head
#ifdef LONGF
attribute vec3 aOP, aOD, aSide; uniform vec4 uWing; uniform vec3 uFan, uSh, uTailN, uFwd; uniform vec2 uGrow;
vec3 rotA(vec3 v, vec3 k, float a){ float c = cos(a), s = sin(a); return v * c + cross(k, v) * s + k * dot(k, v) * (1. - c); }
#endif
uniform float uFe, uDown, uFluff, uSlick, uT, uTouchA, uMoult, uWet; uniform vec3 uTouch, uDownCol;
varying vec2 vUv; varying vec4 vK; varying vec3 vC, vE, vL;
#ifdef LONGF
varying vec2 vS;
#endif
void main(){
  float hard = 0., rnd = aSize.z, y = position.y, isF = 1., isP = 0., isD = 0., hw = aSize.x, ln = aSize.y, lift = 0., td = 0., mo = 0., drop = aW.w, cell = aW.z; vec3 N = aNor, D = aDir, B0 = aPos;
#ifdef LONGF
  float fe = smoothstep(0., .5, uFe), gr = aSide.z > .5 ? pow(uGrow.x, .4) : aSide.x == 0. ? uGrow.y : uGrow.x, s = aSide.x; hw *= mix(.35, 1., gr) * mix(1., .72, uWet); ln *= gr;
  if (s != 0.) {
    float w = clamp(s < 0. ? uWing.x : uWing.y, 0., 1.); hard = smoothstep(.05, .3, w);
    if (w > .003) { vec3 z = normalize(mix(vec3(0., 0., 1.), uFwd, uFan.y)), sh = vec3(s * uSh.x, uSh.yz); float a = s * uWing.z; B0 = mix(aPos, rotA(aOP - sh, z, a) + sh, w); D = normalize(mix(aDir, rotA(aOD, z, a), w)); N = normalize(mix(aNor, rotA(uTailN, z, a), w)); drop = mix(drop, -.03 * ln, w); hw *= mix(1., 1.7 - .55 * aSide.z, w); }
    B0 += aNor * uFluff * aFl.x * (1. - w); // when the body puffs up, the folded wings are pushed out too
  } else { D = rotA(aDir, uTailN, aSide.y * uFan.x + uWing.w); D = normalize(D + uTailN * uFan.z); }
  if (ln < .01) hw = 0.;
#else
  float fe = smoothstep(aW.y * .74, aW.y * .74 + .26, uFe), full = smoothstep(.35, .95, fe);
  isF = step(.36 + .14 * fract(rnd * 3.7), fe); isP = (1. - isF) * step(.05, fe) * step(fract(rnd * 7.3), .6); isD = (1. - isF) * (1. - isP) * step(rnd, uDown);
  mo = step(fract(rnd * 31.7), uMoult * .28) * full * step(.5, aW.x + step(fract(rnd * 17.3), .14)); // pin feathers during the moult
  if (mo > .5) { isF = 0.; isP = 1.; }
  cell = isF > .5 ? aW.z : isP > .5 ? 7. : 4. + step(.5, fract(rnd * 5.1));
  hw *= isF > .5 ? mix(.8, 1., full) * mix(1., .52, uWet) : isP > .5 ? mix(.8, .9, mo) : mix(1.0, 2.3, smoothstep(.12, .7, uDown)) * isD; ln *= isF > .5 ? mix(.7, 1., full) : isP > .5 ? mix(.35 + fe, .8, mo) : isD * mix(.65, 1.35, fract(rnd * 9.7)) * mix(1.5, 1.42, smoothstep(.12, 1., uDown)) * mix(1., .72, smoothstep(.2, .8, uFe));
  td = (1. - smoothstep(.04, .30, distance(aPos, uTouch))) * uTouchA * (.3 + .7 * aW.x); vec3 aw = aPos - uTouch; aw -= N * dot(aw, N); D = normalize(D + td * 1.25 * normalize(aw + vec3(1e-4)));
  float hd = smoothstep(.5, .95, aW.x), nr = min(1., aFl.x * 20.), fl = uFluff * nr; // near the eyelid and the base of the beak, feathers always lie flat
  hw *= 1. + .30 * fl; ln *= 1. + .22 * fl;
  lift = aSize.w * isF + uFluff * aFl.y + fl * mix(.13 + .18 * rnd, .09 + .15 * rnd, hd) + td * .62 + isD * (.42 + .5 * fract(rnd * 13.1)) + isP * (.16 + .2 * fract(rnd * 5.7)) - uSlick * .06 + sin(uT * 2.2 + rnd * 40.) * .01;
  // Wet feathers: neighbouring tips gather into pointed clumps
  vec3 g3 = aPos * 17.; vec3 pull = vec3(sin(g3.x + 2. * sin(g3.y)), sin(g3.y * 1.3 + 2. * sin(g3.z)), sin(g3.z * 1.1 + 2. * sin(g3.x))); D = normalize(D + uWet * isF * .55 * (pull - N * dot(pull, N))); lift += uWet * isF * (.10 + .22 * fract(rnd * 3.3));
  D = normalize(D + isD * .8 * cross(D, N) * (fract(rnd * 23.9) - .5)); drop = (drop * (1. - td) - fl * mix(.024, .012, hd)) * isF; B0 += N * (uFluff * aFl.x * mix(.55, 1., fe) + td * .012 - uWet * .03 + cropAt(aPos)); // tips curl back, so a puffed bird looks round and soft, not spiky
#endif
  vec3 d = normalize(D * cos(lift) + N * sin(lift)), n = normalize(N * cos(lift) - D * sin(lift)), b = normalize(cross(d, n));
  vec3 P = B0 + b * position.x * hw + d * y * ln + n * drop * y * y - n * position.x * position.x * hw * .12;
  // Light mostly follows the body surface, so the plumage reads as one coat and not as scales
#ifdef LONGF
  vec3 No = normalize(mix(normalize(n + b * position.x * .30), N, .55));
#else
  vec3 No = normalize(mix(normalize(n - d * (2. * drop * y / max(ln, .02)) + b * position.x * .25), N, mix(.86, .6, uWet)));
#endif
#ifdef LONGF
  float w = aW.x;
#else
  float w = mix(aW.x, aFl.z, y * y * (3. - 2. * y));
#endif
#ifdef DEPTH
  gl_Position = projectionMatrix * modelViewMatrix * vec4(bendP(P, w), 1.);
#ifdef LONGF
  if (aW.y > 1.5) gl_Position = vec4(2., 2., 2., 1.);
#endif
#else
#ifdef LONGF
  w = 0.;
#endif
#ifdef LONGF
  vec4 W = modelMatrix * vec4(bendP(P, w), 1.);
#else
  // When the neck turns far, the root and tip of a feather rotate by different amounts. Keep its length from the root, or it stretches into a long line
  vec3 B1 = bendP(B0, aW.x), v1 = bendP(P, w) - B1; v1 *= min(1., 1.12 * length(P - B0) / max(length(v1), 1e-4)); vec4 W = modelMatrix * vec4(B1 + v1, 1.);
#endif
  vec3 Nw = normalize(mat3(modelMatrix) * qrot(wq(w), No)), Dw = normalize(mat3(modelMatrix) * qrot(wq(w), d)), E = normalize(cameraPosition - W.xyz);
#ifdef LONGF
  if (dot(Nw, E) < 0.) { Nw = -Nw; hard = aW.y > 0. ? 0. : 1.; } // from below the wing the stacking order is reversed, so use hard edges
  // Tail feathers are stored twice in opposite order: set 1 is seen from above, set 2 from below. Only one is used at a time, so edges are soft from both sides. vS.x: -1 under the neighbour, 1 the exposed edge
  float over = 1.; vS = vec2(0.);
  if (aW.y > 0.) { over = dot(mat3(modelMatrix) * uTailN, cameraPosition - (modelMatrix * vec4(vec3(0., aPos.yz) + aDir * .8, 1.)).xyz) > 0. ? 1. : -1.; vS = vec2(position.x * sign(b.x * aSide.y) * over, 1.5 - over * .5); }
#endif
#if NUM_DIR_LIGHT_SHADOWS > 0
  jitter = (vec2(fract(rnd * 91.7), fract(rnd * 57.3)) - .5) * 6.;
#endif
  float nl = dot(Nw, uSunD), fr = pow(1. - clamp(dot(Nw, E), 0., 1.), 3.), sh = shadowAt(W.xyz, Nw * 1.6);
  vL = shIrr(Nw) + uSunC * clamp((nl + .25) / 1.25, 0., 1.) * sh + ptLit(W.xyz, Nw, .4) + uRimC * fr * clamp(dot(Nw, uRimD) * .6 + .5, 0., 1.);
  // Sheen along the strands: it flows in bands over the back and wings, and is stronger when wet
  float th = dot(Dw, normalize(uSunD + E)), gl = pow(max(0., 1. - th * th), mix(26., 60., uWet)) * smoothstep(-.1, .5, nl) * sh;
  float jit = .94 + .12 * fract(rnd * 13.7); vC = aCol * jit * mix(1., .42, uWet * isF); vE = aTip * jit * mix(1., .50, uWet * isF);
#ifdef LONGF
  gl *= .115;
#else
  gl *= .085;
#endif
  { float g0 = clamp((vC.g - max(vC.r, vC.b)) * 6., 0., 1.), q = pow(1. - clamp(dot(Nw, E), 0., 1.), 2.); vC *= mix(vec3(1.), vec3(.92, 1.10, 1.42), g0 * q * .30); vE *= mix(vec3(1.), vec3(.96, 1.14, 1.30), g0 * q * .30); } // green feathers shimmer at the edge of the body
  vK = vec4(y, isF - hard * 2., mix(.74, .86, aW.x * isF), gl * (1. + uWet * 3.5));
#ifdef LONGF
  vK.z = mix(.74, .88, aSide.z); // wing coverts stay light at the root, or they look like scales
  if (aW.y > 0.) vC = mix(aOP, vC, smoothstep(.10, .46, y)); // the base of the tail picks up the back colour
#endif
  if (isD > .5) { float j0 = fract(rnd * 37.7); vC = uDownCol * mix(.74, .84, j0); vE = uDownCol * mix(.98, 1.10, j0); } if (isP > .5) { vC = mix(vec3(.50, .47, .43), vec3(.80, .77, .70), mo); vE = aTip; }
#ifdef LONGF
  vUv = vec2((cell + .5 + position.x * .49) * .25, (.008 + .984 * y) * .5);
#else
  vUv = vec2((mod(cell, 4.) + .5 + position.x * .49) * .25, .75 - floor(cell * .25 + .01) * .25 + (.01 + .97 * y) * .25);
#endif
  gl_Position = projectionMatrix * viewMatrix * W;
#ifdef LONGF
  if (aW.y > 0. && (aW.y > 1.5) == (over > 0.)) gl_Position = vec4(2., 2., 2., 1.);
#else
  if (dot(normalize(mat3(modelMatrix) * qrot(wq(aW.x), aNor)), normalize(cameraPosition - (modelMatrix * vec4(B1, 1.)).xyz)) < -.34) gl_Position = vec4(2., 2., 2., 1.); // feathers on the far side of the body are not drawn
#endif
#endif
}`;
  const FUR_F = `
uniform sampler2D uFeT; uniform vec3 uSunC; varying vec2 vUv; varying vec4 vK; varying vec3 vC, vE, vL;
#ifdef LONGF
varying vec2 vS;
#endif
void main(){
  vec3 t = texture2D(uFeT, vUv).rgb; float h = step(vK.y, -.01), a = t.b;
#ifdef LONGF
  a = mix(a, clamp((a - .5) / max(fwidth(a), .02) + .5, 0., 1.), h); if (a < mix(.03, .3, h)) discard; // even hard edges are blended over one screen pixel, so they are not jagged
#else
  if (a < mix(.03, .5, h)) discard; a = mix(a, 1., h);
#endif
  float r = t.r * 1.667; vec3 c = mix(vC, vE, t.g);
#ifdef LONGF
  if (vS.y > .5) { // Tail: each feather is dark where it slides under its neighbour and lighter towards the exposed edge (the underside is in shade, so it is brightened to show the pattern), with a central shaft and clearer strands than the wing
    float x = vS.x / .66; r = mix(r, r * r, .6); c = mix(vC, vE, smoothstep(.45, 1., vK.x)) * mix(.55, 1.24, smoothstep(-.75, .70, x)) * (1. + .55 * smoothstep(.55, .92, x)) * (vS.y > 1.5 ? 1.55 : 1.) * (1. - .30 * smoothstep(.10, .03, abs(x)) * smoothstep(1., .6, vK.x));
  }
#endif
  c *= mix(vK.z, 1., smoothstep(.10, .75, vK.x)) * r * sqrt(r);
  gl_FragColor = vec4(c * vL + uSunC * vK.w * r, a);${OUT}}`;
  // Skin of a new chick: fine wrinkles, pink patches, faint veins and light through thin edges. It is skipped once down covers the body (uNude), so the graphics card does not compute what nobody sees
  const SKIN_P = `varying vec3 vO; float hs3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); } float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 e = vec2(0., 1.); return mix(mix(mix(hs3(i), hs3(i + e.yxx), f.x), mix(hs3(i + e.xyx), hs3(i + e.yyx), f.x), f.y), mix(mix(hs3(i + e.xxy), hs3(i + e.yxy), f.x), mix(hs3(i + e.xyy), hs3(i + e.yyy), f.x), f.y), f.z); } float rg(vec3 p){ return 1. - abs(2. * vn(p) - 1.); } float sk(vec3 q){ vec3 w = q + .05 * vec3(vn(q * 6.), vn(q * 6. + 7.), vn(q * 6. + 3.)); return .6 * pow(rg(w * vec3(9., 22., 9.)), 2.) + .4 * vn(w * 46.); }`;
  const SKIN_F = `float k0 = uNude; if (k0 > .01) { vec3 q = vO; float h = sk(q); vec3 sx = dFdx(vP), sy = dFdy(vP), r1 = cross(sy, N), r2 = cross(N, sx); float det = dot(sx, r1); N = normalize(abs(det) * N - sign(det) * k0 * .0055 * ((sk(q + dFdx(q)) - h) * r1 + (sk(q + dFdy(q)) - h) * r2)); float ve = smoothstep(.93, .995, rg(q * 3.1 + .5 * vn(q * 7.))), f0 = pow(1. - max(dot(N, normalize(cameraPosition - vP)), 0.), 2.); alb *= mix(vec3(1.04), vec3(1.06, .95, .93), k0 * smoothstep(.40, .80, vn(q * 3.7 + 3.))); alb *= mix(vec3(1.), vec3(.98, .93, .92), k0 * smoothstep(.45, .95, h)); alb *= mix(vec3(1.), vec3(.95, .90, .98), k0 * ve * .45); alb *= 1. + k0 * f0 * vec3(.26, .10, .07); rough = mix(rough, .50, k0); spec = mix(spec, .028, k0); } `;
  const DEPTH_F = '#include <packing>\nvoid main(){ gl_FragColor = packDepthToRGBA(gl_FragCoord.z); }';
  const EYE_V = `varying vec3 vO, vN, vP, vT, vB; void main(){ vO = position; vec4 m = modelMatrix * vec4(position, 1.); vP = m.xyz; vN = normalize(mat3(modelMatrix) * normal); vT = normalize(mat3(modelMatrix) * vec3(1., 0., 0.)); vB = normalize(mat3(modelMatrix) * vec3(0., 1., 0.)); gl_Position = projectionMatrix * viewMatrix * m; }`;
  // A real bird's eye: a dark brown iris under a clear cornea, a dark outer ring, a reflection of the greenhouse and one small sharp highlight
  const EYE_F = `${LIGHT}${K.REFL}
uniform vec3 uIris; uniform float uPupil, uLight; uniform vec2 uGaze; varying vec3 vO, vN, vP, vT, vB;
void main(){
  vec3 N = normalize(vN), E = normalize(cameraPosition - vP), Z = normalize(cross(vT, vB)); vec3 o = normalize(vO), e = vec3(dot(E, vT), dot(E, vB), dot(E, Z)), rf = refract(-e, o, .72); float k = (.62 - o.z) / min(rf.z, -.25); vec2 q = o.xy + rf.xy * max(k, 0.) - uGaze * .6;
  float r = length(q) / .86, an = atan(q.y, q.x), st = .5 + .5 * sin(an * 47. + sin(an * 11.) * 2.), p = uPupil;
  vec3 c = mix(uIris * 1.25, uIris * .42, smoothstep(p, .98, r)) * (.74 + .36 * st * smoothstep(p, p + .22, r)) * (1. + .8 * smoothstep(.3, -.8, q.y / .8));
  c = mix(vec3(.0022, .0018, .002), c, smoothstep(p - .035, p + .035, r)); c = mix(c, vec3(.006, .004, .0035), smoothstep(.84, 1.0, r)); float up = smoothstep(.98, .25, o.y);
  c *= (shIrr(N) * .6 + uSunC * .32 + .10) * mix(.35, 1., up); vec3 R = reflect(-E, N); float fr = pow(1. - max(dot(N, E), 0.), 4.);
  c += envAt(R, 1.0) * (.030 + .42 * fr) * mix(.3, 1., up);
  vec3 h = normalize(vec3(-.42, .60, .68)); float g = max(dot(R, h), 0.); c += (smoothstep(.973, .987, g) * .95 + pow(g, 24.) * .05) * (.25 + .75 * uLight) * mix(.5, 1., up);
  gl_FragColor = vec4(c, 1.);${OUT}}`;

  // ---------- Smaller shapes ----------
  // one feather is a smooth curved sheet
  const card = (rows, xs) => {
    const p = [],
      n = [],
      u = [],
      f = [],
      m = xs.length;
    for (let i = 0; i <= rows; i++)
      for (const x of xs) {
        p.push(x, i / rows, 0);
        n.push(0, 0, 1);
        u.push((x + 1) / 2, i / rows);
      }
    for (let i = 0; i < rows; i++)
      for (let k = 0; k < m - 1; k++) {
        const a = i * m + k;
        f.push(a, a + 1, a + m + 1, a, a + m + 1, a + m);
      }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
    g.setIndex(f);
    return g;
  };
  const ATTR = { aPos: 3, aDir: 3, aNor: 3, aCol: 3, aTip: 3, aSize: 4, aW: 4, aFl: 3 },
    LATTR = { ...ATTR, aOP: 3, aOD: 3, aSide: 3 };
  const instanced = (base, n, attr) => {
    const g = new T.InstancedBufferGeometry();
    g.index = base.index;
    for (const k in base.attributes) g.setAttribute(k, base.attributes[k]);
    for (const k in attr) g.setAttribute(k, new T.InstancedBufferAttribute(new Float32Array(n * attr[k]), attr[k]));
    g.instanceCount = 0;
    return g;
  };
  const spl2 = (a, u) => {
    const n = a.length - 1,
      x = clamp(u) * n,
      i = Math.min(n - 1, x | 0),
      t = x - i,
      b = a[i],
      c = a[i + 1],
      p = i ? a[i - 1] : 2 * b - c,
      q = i + 2 <= n ? a[i + 2] : 2 * c - b;
    return 0.5 * (2 * b + (c - p) * t + (2 * p - 5 * b + 4 * c - q) * t * t + (3 * b - p - 3 * c + q) * t * t * t);
  };
  const sq = (c) => Math.sqrt(Math.max(0, c));
  // smooth surface from functions: fn(u, v) returns a point, col(u, v) returns [colour, crease shade]
  function patch(nu, nv, fn, col) {
    const p = [],
      c = [],
      f = [],
      t = [];
    for (let i = 0; i <= nu; i++)
      for (let j = 0; j <= nv; j++) {
        const q = fn(i / nu, j / nv),
          [k, ao = 1] = col(i / nu, j / nv);
        p.push(q.x, q.y, q.z);
        t.push(j / nv, i / nu);
        c.push(sq(k.r), sq(k.g), sq(k.b), ao);
      }
    for (let i = 0; i < nu; i++)
      for (let j = 0; j < nv; j++) {
        const a = i * (nv + 1) + j,
          b = a + nv + 1;
        f.push(a, a + 1, b + 1, a, b + 1, b);
      }
    return weld({ p, c, f, t });
  }
  // smooth tube along a curve: col(t, angle) returns [colour, shade]
  function loft(pts, rad, seg, rows, col, o = {}) {
    const n = pts.length - 1,
      P = 'xyz'.split('').map((k) => pts.map((p) => p[k])),
      rx = rad.map((r) => (r.length ? r[0] : r)),
      ry = rad.map((r) => (r.length ? r[1] : r)),
      at = (t) => V(spl2(P[0], t), spl2(P[1], t), spl2(P[2], t)),
      p = [],
      c = [],
      f = [];
    let side = null;
    for (let i = 0; i <= rows; i++) {
      const t = i / rows,
        m = at(t),
        g = at(Math.min(1, t + 0.01))
          .sub(at(Math.max(0, t - 0.01)))
          .normalize();
      if (!side)
        side = V()
          .crossVectors(Math.abs(g.y) > 0.92 ? V(0, 0, 1) : V(0, 1, 0), g)
          .normalize();
      else side = side.clone().addScaledVector(g, -side.dot(g)).normalize();
      const up = V().crossVectors(g, side),
        a = Math.max(0.0004, spl2(rx, t)),
        b = Math.max(0.0004, spl2(ry, t));
      for (let k = 0; k <= seg; k++) {
        const w = (k / seg) * PI * 2,
          e = o.bump ? o.bump(t, w) : 1,
          q = m
            .clone()
            .addScaledVector(side, Math.cos(w) * a * e)
            .addScaledVector(up, Math.sin(w) * b * e * (o.flat && Math.sin(w) < 0 ? o.flat : 1));
        p.push(q.x, q.y, q.z);
        const [cc, ao = 1] = col(t, w);
        c.push(sq(cc.r), sq(cc.g), sq(cc.b), ao);
      }
    }
    for (let i = 0; i < rows; i++)
      for (let k = 0; k < seg; k++) {
        const a = i * (seg + 1) + k,
          b = a + seg + 1;
        f.push(a, a + 1, b + 1, a, b + 1, b);
      }
    return weld({ p, c, f });
  }
  // smooth normals, merging points that meet at the seam
  function weld({ p, c, f, w, t, l }) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(c, 4));
    g.setAttribute('uv', new T.Float32BufferAttribute(t || new Float32Array((p.length / 3) * 2), 2));
    if (w) g.setAttribute('aBend', new T.Float32BufferAttribute(w, 1));
    if (l) g.setAttribute('aFl', new T.Float32BufferAttribute(l, 1));
    g.setIndex(f);
    g.computeVertexNormals();
    const N = g.attributes.normal,
      m = new Map();
    for (let i = 0; i < N.count; i++) {
      const k = `${Math.round(p[i * 3] * 5e3)},${Math.round(p[i * 3 + 1] * 5e3)},${Math.round(p[i * 3 + 2] * 5e3)}`,
        q = m.get(k);
      if (q) q.push(i);
      else m.set(k, [i]);
    }
    for (const l of m.values())
      if (l.length > 1) {
        const s = V();
        l.forEach((i) => s.add(V(N.getX(i), N.getY(i), N.getZ(i))));
        s.normalize();
        l.forEach((i) => N.setXYZ(i, s.x, s.y, s.z));
      }
    return g;
  }
  const merge = (gs) => {
    const r = { position: [], normal: [], color: [], uv: [] },
      f = [];
    let n = 0;
    for (const g of gs) {
      for (const k in r) for (const v of g.attributes[k].array) r[k].push(v);
      for (const i of g.index.array) f.push(i + n);
      n += g.attributes.position.count;
    }
    const g = new T.BufferGeometry();
    for (const k in r) g.setAttribute(k, new T.Float32BufferAttribute(r[k], { color: 4, uv: 2 }[k] || 3));
    g.setIndex(f);
    return g;
  };

  // Upper beak: a ridge that curves down from the forehead, cutting edges inside, sharp tip pointing down
  const BILL = {
    cy: [0.128, 0.148, 0.118, 0.046, -0.045, -0.125, -0.182],
    cz: [0.27, 0.372, 0.455, 0.5, 0.505, 0.478, 0.436],
    ey: [-0.066, -0.074, -0.086, -0.108, -0.142, -0.17, -0.184],
    ez: [0.24, 0.315, 0.368, 0.403, 0.423, 0.43, 0.432],
    w: [0.098, 0.107, 0.1, 0.081, 0.055, 0.029, 0.003],
  };
  const bill = (t, a, k = 1) => {
    // a: -1..1 from the left edge, over the ridge, to the right edge
    const cy = spl2(BILL.cy, t),
      cz = spl2(BILL.cz, t),
      ey = spl2(BILL.ey, t),
      ez = spl2(BILL.ez, t),
      w = Math.max(0.002, spl2(BILL.w, t)),
      h = (a * PI) / 2,
      s = Math.sin(h),
      c = 1 - Math.pow(Math.cos(h), 0.82);
    return V(
      Math.sign(s) * Math.pow(Math.abs(s), 0.9) * w * k,
      cy + (ey - cy) * c + (cy - ey) * (k - 1) * 0.5 * Math.cos(h),
      cz + (ez - cz) * c + (cz - ez) * (k - 1) * 1.2 * Math.cos(h),
    );
  };
  const MOUTH = V(0, -0.152, 0.392),
    INSIDE = V(0, -0.112, 0.325),
    GAPE = V(-0.03, -0.112, 0.322); // held behind the tip of the upper beak, inside the mouth, and the gap at the side where the syringe goes (real hand feeding enters from the corner)
  const LOW = {
    by: [-0.1, -0.166, -0.188, -0.176],
    bz: [0.17, 0.265, 0.345, 0.408],
    ty: [-0.05, -0.062, -0.082, -0.12],
    tz: [0.2, 0.285, 0.352, 0.41],
    w: [0.082, 0.086, 0.072, 0.044],
  };
  const lowbill = (t, a) => {
    const h = (a * PI) / 2,
      s = Math.sin(h),
      c = 1 - Math.pow(Math.cos(h), 0.7),
      w = spl2(LOW.w, t);
    return V(s * w, lerp(spl2(LOW.by, t), spl2(LOW.ty, t), c), lerp(spl2(LOW.bz, t), spl2(LOW.tz, t), c));
  };

  // ---------- Springs for each joint: [stiffness, damping] ----------
  const SP = {
    yaw: [230, 25],
    pitch: [230, 25],
    roll: [150, 19],
    hx: [110, 18],
    hy: [110, 18],
    hz: [110, 18],
    lean: [70, 13],
    turn: [55, 12],
    tilt: [70, 13],
    up: [140, 18],
    puff: [38, 10],
    slick: [60, 14],
    lid: [300, 32],
    jaw: [260, 26],
    wingL: [80, 14],
    wingR: [80, 14],
    flap: [160, 20],
    fan: [60, 12],
    wag: [120, 10],
    foot: [90, 15],
    pupil: [110, 18],
    gx: [160, 22],
    gy: [160, 22],
    fly: [70, 14],
    tailUp: [70, 13],
    hang: [26, 8.5],
    walk: [60, 14],
    scr: [120, 18],
    squat: [70, 14],
    grip: [90, 16],
    gripL: [90, 16],
    stub: [90, 14],
  };

  // Poses: t is the spring target, o a direct offset, w the weight for easing in and out, s the side
  const ACTS = {
    tilt: (t, o, n, w, p, s) => {
      t.roll += s * 0.55 * w;
    },
    shake: (t, o, n, w) => {
      t.puff = 0.95;
      o.tilt = Math.sin(n * 44) * 0.085 * w;
      o.yaw = Math.sin(n * 44 + 0.7) * 0.22 * w;
      o.roll = Math.sin(n * 44 + 1.3) * 0.12 * w;
      t.wingL = t.wingR = 0.1 * w;
      o.wag = Math.sin(n * 44 - 1) * 0.12 * w;
      t.lid = Math.max(t.lid, 0.55 * w);
    },
    // three kinds of preening: breast, shoulder and base of the tail
    preen: (t, o, n, w, p, s) => {
      t.yaw = lerp(t.yaw, s * 1.5, w);
      t.pitch = lerp(t.pitch, 0.92, w);
      t.roll = lerp(t.roll, -s * 0.1, w);
      t.hx += s * 0.05 * w;
      t.hy += 0.1 * w;
      t.hz += 0.11 * w;
      t.tilt = -s * 0.05 * w;
      o.jaw = (0.5 + 0.5 * Math.sin(n * 19)) * 0.13 * w;
      o.pitch = Math.sin(n * 8.5) * 0.07 * w;
      o.yaw = Math.sin(n * 2.3) * 0.13 * w;
      t.lid = Math.max(t.lid, 0.5 * w);
      t.puff = Math.max(t.puff, 0.4);
      t[s > 0 ? 'wingR' : 'wingL'] = 0.07 * w;
    },
    preenChest: (t, o, n, w, p, s) => {
      t.yaw = lerp(t.yaw, s * 0.35, w);
      t.pitch = lerp(t.pitch, 1.18, w);
      t.roll *= 1 - w;
      t.hy += 0.06 * w;
      t.hz += 0.13 * w;
      o.jaw = (0.5 + 0.5 * Math.sin(n * 21)) * 0.14 * w;
      o.pitch = Math.sin(n * 7.5) * 0.09 * w;
      o.yaw = Math.sin(n * 1.9) * 0.22 * w;
      t.lid = Math.max(t.lid, 0.55 * w);
      t.puff = Math.max(t.puff, 0.55);
    },
    preenTail: (t, o, n, w, p, s) => {
      t.yaw = lerp(t.yaw, s * 1.95, w);
      t.pitch = lerp(t.pitch, 0.74, w);
      t.roll = lerp(t.roll, -s * 0.08, w);
      t.hx += s * 0.1 * w;
      t.hy += 0.08 * w;
      t.hz += 0.02 * w;
      t.tilt = -s * 0.22 * w;
      t.wag = s * 0.3 * w;
      t.tailUp = 0.22 * w;
      o.jaw = (0.5 + 0.5 * Math.sin(n * 17)) * 0.12 * w;
      o.pitch = Math.sin(n * 6) * 0.1 * w;
      t.lid = Math.max(t.lid, 0.45 * w);
      t.puff = Math.max(t.puff, 0.35);
    },
    scratch: (t, o, n, w, p, s) => {
      t.scr = w;
      t.roll = lerp(t.roll, 0.72, w);
      t.pitch = lerp(t.pitch, 0.62, w);
      t.yaw = lerp(t.yaw, 0.3, w);
      t.hy -= 0.26 * w;
      t.hx += 0.08 * w;
      t.hz += 0.05 * w;
      t.lean = 0.16 * w;
      t.tilt = -0.12 * w;
      o.roll = Math.sin(n * 30) * 0.03 * w;
      t.lid = Math.max(t.lid, 0.9 * w);
      t.puff = Math.max(t.puff, 0.5 * w);
    },
    wipe: (t, o, n, w, p, s) => {
      t.lean = 0.92 * w;
      t.pitch = lerp(t.pitch, 0.55, w);
      t.squat = 0.5 * w;
      o.yaw = Math.sin(n * 9) * 0.75 * w;
      o.roll = Math.cos(n * 9) * 0.25 * w;
    },
    stretch: (t, o, n, w, p, s) => {
      t[s > 0 ? 'wingR' : 'wingL'] = 0.72 * w;
      t.flap = -0.35 * w;
      t.lean = 0.16 * w;
      t.fan = 0.8 * w;
      t.pitch -= 0.1 * w;
      t.tilt = s * 0.1 * w;
    },
    stretchUp: (t, o, n, w) => {
      t.wingL = t.wingR = 0.5 * w;
      t.flap = 0.85 * w;
      t.lean = 0.42 * w;
      t.pitch -= 0.25 * w;
      t.fan = 0.4 * w;
      t.hz += 0.08 * w;
    },
    flutter: (t, o, n, w) => {
      t.wingL = t.wingR = 0.92 * w;
      o.flap = Math.sin(n * 23) * 0.6 * w;
      t.lean = 0.16 * w;
      o.up = Math.abs(Math.sin(n * 11.5)) * 0.05 * w;
      t.fan = w;
    },
    grind: (t, o, n, w) => {
      o.jaw = Math.abs(Math.sin(n * 13)) * 0.045 * w;
      o.hx = Math.sin(n * 13) * 0.004 * w;
      t.lid = Math.max(t.lid, 0.72 * w);
      t.puff = Math.max(t.puff, 0.6 * w);
      t.hy -= 0.05 * w;
    },
    bob: (t, o, n, w) => {
      const b = Math.abs(Math.sin(n * 7.5));
      o.hy = -b * 0.15 * w;
      o.pitch = b * 0.2 * w;
      o.up = -b * 0.03 * w;
      t.pupil = 0.5;
    },
    wag: (t, o, n, w) => {
      o.wag = Math.sin(n * 25) * 0.3 * w;
      t.fan = 0.5 * w;
    },
    yawn: (t, o, n, w) => {
      t.jaw = 0.62 * w;
      t.pitch -= 0.3 * w;
      t.lid = Math.max(t.lid, 0.75 * w);
    },
    chirp: (t, o, n, w) => {
      o.jaw = Math.abs(Math.sin(n * 19)) * 0.28 * w;
      t.pitch -= 0.14 * w;
      o.hy = Math.sin(n * 19) * 0.01 * w;
      o.wag = Math.sin(n * 19) * 0.03 * w;
    },
    // loud call: stretch up, lean forward, open the wings a little
    call: (t, o, n, w) => {
      o.jaw = Math.abs(Math.sin(n * 12)) * 0.42 * w;
      t.lean = 0.2 * w;
      t.pitch -= 0.2 * w;
      t.hy += 0.06 * w;
      t.wingL = t.wingR = 0.06 * w;
      o.wag = Math.sin(n * 12) * 0.06 * w;
      t.slick = 0.5 * w;
    },
    nip: (t, o, n, w, p) => {
      const h = p < 0.4 ? 1 : 0;
      t.hz = 0.26 * h;
      t.pitch += 0.22 * h;
      t.jaw = 0.5 * (p < 0.28 ? 1 : 0);
      t.slick = 1;
      t.lid = 0;
    },
    nibble: (t, o, n, w) => {
      t.hz += 0.1 * w;
      o.jaw = (0.5 + 0.5 * Math.sin(n * 11)) * 0.2 * w;
      o.roll = Math.sin(n * 2.6) * 0.22 * w;
      t.lid = Math.max(t.lid, 0.3 * w);
    },
    beg: (t, o, n, w) => {
      t.pitch = lerp(t.pitch, -0.55, w);
      t.hy = 0.07 * w;
      t.jaw = 0.42 * w;
      o.jaw = Math.sin(n * 10) * 0.14 * w;
      o.roll = Math.sin(n * 5.2) * 0.13 * w;
    },
    pump: (t, o, n, w) => {
      t.pitch = lerp(t.pitch, -0.5, w);
      t.jaw = 0.36 * w;
      o.hy = Math.sin(n * 12) * 0.075 * w;
      o.pitch = Math.sin(n * 12 + 0.5) * 0.1 * w;
    },
    // chew a treat or medicine already in the beak
    eat: (t, o, n, w, p, s, a, b) => {
      if (!a.c) {
        a.c = 1;
        b.carry('beak', a.tint || '#e2c48f', 0.85);
      }
      const u = clamp(p / 0.72),
        k1 = smooth(0.05, 0.32, p);
      b.bit.visible = p < 0.36;
      b.bit.position.lerpVectors(MOUTH, INSIDE, k1);
      b.bit.scale.setScalar(0.85 * lerp(1, 0.62, k1));
      const g = u < 1 ? 1 : 0,
        k = u < 1 ? 0 : Math.sin(PI * clamp((p - 0.72) / 0.28));
      t.pitch = lerp(t.pitch, 0.12, w) - 0.28 * k;
      t.jaw = lerp(0.34, 0.05, smooth(0.16, 0.36, p)) * w;
      o.jaw = (0.03 + 0.08 * Math.max(0, Math.sin(n * 40))) * g * w;
      o.pitch = Math.sin(n * 40) * 0.016 * g * w;
      o.roll = Math.sin(n * 3) * 0.07 * w;
      t.hy += 0.05 * k;
      t.lid = Math.max(t.lid, 0.34 * w);
    },
    // Real bites: tilt the head to choose a piece, bend and pick it up, rise and chew. Sometimes it holds the piece in one foot and nibbles, then swallows. Every bite has a different length
    // a.at(): point on the food, a.col(): colour of the piece, a.on(name, point): reports each moment, a.over = true: stop after this bite
    dine: (t, o, n, w, p, s, a, b) => {
      const R = Math.random,
        dt = a.t - (a.was || 0);
      a.was = a.t;
      const q = a.q || (a.q = { k: '', t: 0, d: 0 }),
        go = (k, d) => {
          q.k = k;
          q.t = 0;
          q.d = d;
        },
        tell = (k) => a.on && a.on(k, b.mouth());
      q.t += dt;
      b.brisk = 1.7;
      b.soft = 15;
      if (q.t >= q.d)
        switch (q.k) {
          case '':
          case 'gulp':
            if (a.over || (a.once && q.k)) {
              b.bit.visible = false;
              a.t = a.d;
              return;
            }
            q.side = (a.face || 1) * (R() < 0.85 ? 1 : -1);
            q.goal = null;
            go('look', a.once ? 0.16 : 0.35 + R() * 0.55);
            break;
          case 'look':
            q.goal = a.at();
            go('dip', 0.42);
            break;
          case 'dip':
            go('grab', 0.24);
            q.got = 0;
            break;
          case 'grab':
            if (!a.once && R() < 0.28 && !q.dug) {
              q.dug = 1;
              b.bit.visible = false;
              tell('crumb');
              q.goal = a.at();
              go('dip', 0.38);
            } else {
              q.dug = 0;
              go('lift', 0.46);
            }
            break; // sometimes it digs around and changes its mind
          case 'lift':
            if (a.empty) {
              a.t = a.d;
              return;
            }
            if (!a.once && !a.nofoot && R() < 0.5) {
              q.nib = 2 + ((R() * 2) | 0);
              b.leg = b.paw();
              go('pass', 0.66);
            } else {
              q.nib = 0;
              go('chew', a.once ? 0.8 : 1.2 + R() * 1.1);
            }
            break;
          case 'pass':
            b.carry('foot');
            tell('hold');
            go('chew', 0.5 + R() * 0.3);
            break;
          case 'chew':
            if (q.nib > 0) go('nib', 0.66);
            else {
              go('gulp', 0.42);
              b.bit.visible = false;
            }
            break;
          case 'nib':
            q.nib--;
            tell('crumb');
            if (q.nib > 0) {
              b.bit.scale.multiplyScalar(0.8);
              go('chew', 0.55 + R() * 0.6);
            } else {
              b.bit.visible = false;
              go('chew', 0.8 + R() * 0.5);
            }
            break;
        }
      if (q.k === 'grab' && !q.got && q.t > 0.13) {
        q.got = 1;
        if (!a.empty) b.carry('beak', a.col ? a.col() : '#d9a45c', 0.85 + R() * 0.35);
        tell('grab');
      } // pick up only when the beak has really reached the food
      const u = clamp(q.t / Math.max(q.d, 0.01)),
        foot = b.bit.visible && b.bit.parent !== b.beak,
        G = b.leg ? 'grip' : 'gripL';
      t.yaw = (a.face || 0) * 0.3 + 0.14 * Math.sin(n * 0.9) + 0.08 * Math.sin(n * 2.3);
      t.roll *= 0.4;
      t.lean = 0.17;
      t.lid = Math.max(t.lid, 0.22);
      if (q.k === 'look') {
        t.lean = 0.4;
        t.yaw = q.side * 0.5;
        t.roll = -q.side * 0.34;
        t.pitch = 0.52;
        t.lid = 0.04;
        t.pupil = 0.44;
      } // aim at the piece with one eye
      else if (q.k === 'dip' || q.k === 'grab') {
        const r = b.reach(q.goal, 1.28, 1.12, 0.85);
        t.lean = r.lean;
        t.hx = r.hx;
        t.hy = r.hy;
        t.hz = r.hz;
        t.pitch = r.pitch;
        t.yaw = 0;
        t.roll = q.side * 0.1;
        t.tailUp = 0.12;
        t.squat = 0.85;
        t.jaw = q.k === 'dip' ? 0.46 * smooth(0.1, 0.7, u) : 0.13;
        t.lid = 0.3;
      } else if (q.k === 'lift') {
        t.pitch = -0.06;
        t.roll = q.side * 0.18;
        t.jaw = 0.11;
        t.hy += 0.03;
      } else if (q.k === 'pass' || q.k === 'nib') {
        t[G] = 1;
        const r = b.reach(b.gripAt(), 0.8, 0.42);
        const m = q.k === 'pass' ? smooth(0.2, 0.55, u) : smooth(0, 0.3, u) * smooth(1, 0.72, u);
        t.lean = lerp(0.14, r.lean, m);
        t.hx = r.hx * m;
        t.hy = r.hy * m;
        t.hz = r.hz * m;
        t.pitch = lerp(0.18, r.pitch, m);
        q.m = m;
        t.yaw *= 1 - m;
        t.roll = q.side * 0.14 * (1 - m);
        t.jaw = q.k === 'nib' ? 0.34 * smooth(0.02, 0.25, u) * smooth(0.72, 0.52, u) : 0.1;
      } else if (q.k === 'chew') {
        // quick bites in bursts: the lower beak grinds and the head barely moves
        const g = smooth(-0.35, 0.25, Math.sin(q.t * 5.2 + 1.1)),
          c = Math.sin(q.t * 40);
        t[G] = foot ? 1 : 0;
        t.pitch = foot ? 0.24 : 0.1;
        const inn = b.bit.visible && !foot,
          k1 = inn ? smooth(0.04, 0.3, q.t) : 1;
        t.jaw = inn ? lerp(0.36, 0.06, smooth(0.16, 0.36, q.t)) : 0.02;
        if (inn) {
          b.bit.position.lerpVectors(MOUTH, INSIDE, k1);
          b.bit.scale.setScalar(b.bit.userData.r * lerp(1, 0.62, k1));
          if (q.t > 0.4) b.bit.visible = false;
        }
        o.jaw = (0.035 + 0.075 * Math.max(0, c)) * g * smooth(0.3, 0.45, inn ? q.t : 1);
        o.pitch = c * 0.016 * g;
        o.hx = Math.sin(q.t * 20) * 0.006 * g;
        o.roll = q.side * 0.07 * Math.sin(q.t * 2.6);
        t.puff += 0.1;
        t.lid = 0.34;
        if (g > 0.5 && (q.c || 0) < q.t) {
          q.c = q.t + 0.16 + R() * 0.1;
          tell('chew');
          if (R() < 0.3) tell('crumb');
        } else if (q.t < 0.02) q.c = 0;
      } else if (q.k === 'gulp') {
        const k = Math.sin(PI * u);
        t.pitch = -0.3 * k;
        t.hy += 0.05 * k;
        o.puff = 0.1 * k;
        t.lid = 0.3 + 0.5 * k;
        o.jaw = 0.06 * Math.max(0, Math.sin(q.t * 26));
      }
      if (t[G]) {
        t.tilt = (b.leg ? -0.06 : 0.06) * (1 - (q.k === 'pass' || q.k === 'nib' ? q.m : 0));
        t.lean = Math.max(t.lean, 0.1);
      }
    },
    // A chick drinks from the syringe: it grabs the tip, pumps its head in bursts, pauses to swallow and pumps again, tiny wings shaking. a.flow 0-1 is how much it has eaten
    gulp: (t, o, n, w, p, s, a, b) => {
      const dt = a.t - (a.was || 0);
      a.was = a.t;
      const T = 1.95,
        c = a.t % T,
        go0 = smooth(0, 0.18, c) * smooth(1.52, 1.36, c),
        sw = smooth(1.42, 1.58, c) * smooth(1.95, 1.8, c),
        f = Math.sin(a.t * 20.5);
      a.flow = Math.min(1, (a.flow || 0) + (go0 * dt) / 3.9);
      const go = (a.go = go0 * smooth(1, 0.92, a.flow));
      b.brisk = 1.5;
      b.soft = 18;
      t.yaw = 0.04 * Math.sin(a.t * 1.3);
      t.roll = 0.05 * Math.sin(a.t * 2.1);
      t.pitch = lerp(-0.34, -0.2, sw);
      t.hy = 0.06 - 0.05 * sw;
      t.hz = 0.05 * go;
      t.jaw = lerp(0.36, 0.27, sw);
      o.hy = f * 0.078 * go;
      o.hz = Math.sin(a.t * 20.5 + 0.9) * 0.04 * go;
      o.pitch = Math.sin(a.t * 20.5 + 0.6) * 0.13 * go;
      o.up = Math.max(0, f) * 0.03 * go;
      o.lean = Math.sin(a.t * 20.5 + 0.4) * 0.045 * go;
      o.jaw = Math.max(0, -f) * 0.05 * go;
      t.stub = 0.45 + 0.4 * go;
      o.stub = Math.sin(a.t * 33) * 0.3 * go;
      t.lid = Math.max(1 - b.eyeOpen, 0.42 + 0.3 * go + 0.5 * sw);
      o.puff = 0.16 * Math.sin(PI * sw);
    },
    // licks its beak when full
    smack: (t, o, n, w) => {
      o.jaw = Math.max(0, Math.sin(n * 15)) * 0.16 * w;
      o.pitch = Math.sin(n * 7.5) * 0.05 * w;
      t.pitch = lerp(t.pitch, -0.06, w);
      t.lid = Math.max(t.lid, 0.62 * w);
      t.puff = Math.max(t.puff, 0.55 * w);
      o.roll = Math.sin(n * 3.4) * 0.1 * w;
      t.hy -= 0.03 * w;
    },
    // taps an empty cup, or pecks briefly
    peck: (t, o, n, w, p, s, a) => {
      const c = (a.t % 1.9) / 1.9,
        dn = smooth(0, 0.14, c) * smooth(0.46, 0.34, c);
      t.lean = lerp(0.3, 1.08, dn) * w;
      t.squat = dn * 0.9 * w;
      t.pitch = lerp(lerp(0.05, 0.52, dn), t.pitch, 1 - w);
      t.yaw *= 1 - w;
      t.roll = 0;
      t.hz += 0.1 * dn * w;
      t.hy -= 0.06 * dn * w;
      t.tailUp = 0.2 * dn * w;
      o.jaw = (dn > 0.5 ? Math.abs(Math.sin(n * 13)) * 0.3 : c > 0.46 ? Math.abs(Math.sin(n * 17)) * 0.16 : 0) * w;
      t.lid = Math.max(t.lid, (dn > 0.5 ? 0.35 : 0.1) * w);
    },
    // dips the beak in water, then tips the head back to swallow
    sip: (t, o, n, w, p, s, a, b) => {
      const c = (a.t % 2.3) / 2.3,
        dn = smooth(0, 0.12, c) * smooth(0.44, 0.34, c),
        up = smooth(0.44, 0.56, c) * smooth(1, 0.9, c);
      if (a.at) {
        b.brisk = 1.5;
        b.soft = 15;
        const r = b.reach(a.at(), 1.2, 1.25, 0.95);
        t.lean = lerp(0.2, r.lean, dn) * w;
        t.hx = r.hx * dn * w;
        t.hy = (r.hy * dn + 0.07 * up) * w;
        t.hz = r.hz * dn * w;
        t.yaw *= 1 - w;
        t.roll = 0;
        t.pitch = lerp(-0.62 * up, r.pitch, dn) * w;
        t.tailUp = 0.12 * dn * w;
        t.squat = 0.95 * dn * w;
        o.jaw = (dn > 0.6 ? 0.05 + 0.07 * Math.abs(Math.sin(n * 9)) : up * Math.max(0, Math.sin(n * 22)) * 0.07) * w;
        o.puff = up * 0.06 * w;
        t.lid = Math.max(t.lid, up * 0.55 * w);
        return;
      }
      t.lean = lerp(0.24, 1.06, dn) * w;
      t.squat = dn * 0.9 * w;
      t.yaw *= 1 - w;
      t.roll = 0;
      t.pitch = (dn * 0.5 - up * 0.62) * w;
      t.hz += 0.1 * dn * w;
      t.hy += (0.07 * up - 0.06 * dn) * w;
      t.tailUp = 0.2 * dn * w;
      o.jaw = (dn > 0.6 ? Math.abs(Math.sin(n * 9)) * 0.16 : up * Math.abs(Math.sin(n * 13)) * 0.08) * w;
      t.lid = Math.max(t.lid, up * 0.4 * w);
    },
    poop: (t, o, n, w, p) => {
      const k = Math.sin(PI * p);
      t.lean = 0.3 * k;
      t.tailUp = 0.62 * k;
      t.squat = 0.55 * k;
      t.puff = 0.55 * k;
      o.wag = p > 0.62 ? Math.sin(n * 26) * 0.22 * w : 0;
    },
    alert: (t, o, n, w) => {
      t.slick = w;
      t.hy += 0.13 * w;
      t.pitch -= 0.06 * w;
      t.lid = 0;
      t.pupil = 0.4;
    },
    startle: (t, o, n, w, p) => {
      t.slick = w;
      t.wingL = t.wingR = 0.55 * w * (p < 0.55 ? 1 : 0);
      o.flap = Math.sin(n * 34) * 0.4 * w * (p < 0.55 ? 1 : 0);
      t.hy += 0.12 * w;
      t.lean = -0.12 * w;
      t.lid = 0;
      t.pupil = 0.36;
    },
    // chews the toy: reach, bite, twist, pull
    chew: (t, o, n, w) => {
      t.hz += 0.14 * w;
      t.hy += 0.05 * w;
      o.jaw = (0.5 + 0.5 * Math.sin(n * 10)) * 0.26 * w;
      o.roll = Math.sin(n * 3.1) * 0.42 * w;
      o.pitch = Math.sin(n * 4.3) * 0.14 * w;
      o.yaw = Math.sin(n * 2.2) * 0.12 * w;
      o.hz = Math.sin(n * 6.3) * 0.03 * w;
    },
    // Bath: duck the head to throw water over the back, then crouch and beat the wings
    dunk: (t, o, n, w, p, s, a) => {
      const c = (a.t % 1.15) / 1.15,
        dn = smooth(0, 0.2, c) * smooth(0.55, 0.34, c),
        up = smooth(0.45, 0.6, c) * smooth(1, 0.8, c);
      t.squat = w;
      t.lean = (0.45 + dn * 0.62) * w;
      t.pitch = (dn * 0.75 - up * 0.7) * w;
      t.yaw *= 1 - w;
      t.wingL = t.wingR = (0.16 + 0.14 * up) * w;
      o.flap = Math.sin(n * 36) * 0.22 * up * w;
      t.puff = 0.75 * w;
      o.roll = Math.sin(n * 30) * 0.14 * up * w;
      t.lid = Math.max(t.lid, 0.55 * dn * w);
      t.tailUp = 0.16 * w;
    },
    splash: (t, o, n, w) => {
      t.squat = w;
      t.lean = 0.42 * w;
      t.wingL = t.wingR = 0.4 * w;
      o.flap = Math.sin(n * 42) * 0.55 * w;
      o.up = Math.abs(Math.sin(n * 21)) * 0.05 * w;
      o.tilt = Math.sin(n * 7) * 0.1 * w;
      t.puff = 0.9 * w;
      t.fan = w;
      o.wag = Math.sin(n * 24) * 0.16 * w;
      t.lid = Math.max(t.lid, 0.5 * w);
      t.pitch = 0.05;
    },
    nuzzle: (t, o, n, w) => {
      t.hz = 0.16 * w;
      t.lean = 0.16 * w;
      o.roll = Math.sin(n * 3.2) * 0.34 * w;
      o.yaw = Math.sin(n * 2.1) * 0.2 * w;
      t.lid = Math.max(t.lid, 0.92 * w);
      t.puff = 0.7 * w;
    },
    // Tricks: k is how complete the move is
    spin: (t, o, n, w, p, s, a) => {
      o.turn = s * PI * 2 * (a.k >= 0.95 ? smooth(0.06, 0.94, p) : a.k * Math.sin(PI * p) * 0.8);
      o.up = Math.abs(Math.sin(p * PI * 5)) * 0.045 * w;
      o.tilt = Math.sin(p * PI * 5) * 0.07 * w;
      t.pitch = 0.1;
      t.wingL = t.wingR = 0.1 * w;
    },
    wave: (t, o, n, w, p, s, a, b) => {
      b.wv = w * (0.55 + 0.45 * a.k);
      t.tilt = 0.1 * w;
      t.wingR = 0.14 * w;
      t.roll = -0.22 * w;
      t.yaw = lerp(t.yaw, 0.3, w);
      t.puff = 0.3;
    },
    bow: (t, o, n, w) => {
      t.lean = 0.55 * w;
      t.wingL = t.wingR = 0.34 * w;
      t.fan = w;
    },
    // Asks to step up: leans towards the player, holds one foot up and shakes its wings in short bursts. The eyes find the player by themselves
    seek: (t, o, n, w, p, s, a, b) => {
      const c = a.t % 3.3,
        up = smooth(0.35, 0.7, c) * smooth(2.05, 1.75, c),
        q = smooth(2.2, 2.35, c) * smooth(3.2, 3.0, c);
      t.lean = 0.36 * w;
      t.hz += 0.11 * w;
      t.squat = 0.3 * w;
      t[b.leg ? 'grip' : 'gripL'] = 0.43 * up * w;
      t.tilt = (b.leg ? -0.09 : 0.09) * up * w;
      t.wingL = t.wingR = (0.05 + 0.17 * q) * w;
      o.flap = Math.sin(n * 36) * 0.2 * q * w;
      t.fan = 0.35 * q * w;
      o.hy = -Math.abs(Math.sin(n * 6)) * 0.05 * q * w;
      t.lid = Math.min(t.lid, 0.1);
      t.pupil = 0.5;
      t.slick = Math.max(t.slick, 0.2 * w);
    },
    // Puts something down: lean forward, open the beak, look up. a.drop() is called at the release
    give: (t, o, n, w, p, s, a) => {
      const k = smooth(0, 0.34, p) * smooth(0.98, 0.7, p);
      t.lean = 0.34 * k;
      t.hz += 0.12 * k;
      t.hy -= 0.03 * k;
      t.pitch = lerp(t.pitch, 0.5, k);
      t.roll = lerp(t.roll, s * 0.12, k);
      t.yaw *= 1 - 0.7 * k;
      t.jaw = 0.36 * smooth(0.42, 0.5, p) * smooth(0.72, 0.6, p);
      if (p > 0.48 && !a.let) {
        a.let = 1;
        if (a.drop) a.drop();
      }
    },
    // Holding the rope: b.vine says where the feet and beak are on it (mind.js controls the timing). The body is upright against the rope and the tail hangs as a prop
    cling: (t, o, n, w, p, s, a, b) => {
      const c = b.vine;
      if (!c) return;
      b.brisk = 1.35;
      b.soft = 26;
      const k = c.k;
      t.lean = lerp(t.lean, c.lean, k);
      t.tailUp = -0.16 * k;
      t.fan = (0.35 + 0.9 * c.wing) * k;
      t.puff = Math.max(t.puff, 0.16);
      t.lid = Math.min(t.lid, 0.16);
      t.wag = c.tail || 0;
      t.wingL = t.wingR = c.wing * 0.92;
      o.flap = Math.sin(n * 34) * 0.62 * c.wing;
      if (c.bite > 0.01) {
        const r = b.hook(c.at, c.lean, c.nod),
          q = c.bite;
        t.hx = lerp(t.hx, r.hx, q);
        t.hy = lerp(t.hy, r.hy, q);
        t.hz = lerp(t.hz, r.hz, q);
        t.pitch = lerp(t.pitch, c.nod, q);
        t.yaw *= 1 - q;
        t.roll = lerp(t.roll, c.roll || 0, q);
        t.jaw = c.jaw;
        o.roll *= 1 - q;
      } else t.pitch = clamp(t.pitch - c.lean * 0.55, -0.8, 0.85);
      {
        const f = k * (1 - c.bite);
        t.yaw = lerp(t.yaw, clamp(t.yaw, -1.7, -0.55), f);
        t.hz -= 0.12 * f;
      } // at rest it turns its face towards the player, so the face does not go through the rope
    },
    // Rubs against wet leaves: pushes its face in, rubs cheek and neck on each side, leans a shoulder in, then shakes its open wings
    leafbath: (t, o, n, w, p, s, a) => {
      const T = 2.6,
        c = (a.t % T) / T,
        sd = Math.floor(a.t / T) % 2 ? 1 : -1,
        rub = smooth(0, 0.12, c) * smooth(0.6, 0.5, c),
        flick = smooth(0.6, 0.68, c) * smooth(1, 0.92, c),
        v = Math.sin(a.t * 8.5);
      a.rub = rub;
      a.flick = flick;
      t.squat = (0.35 + 0.35 * flick) * w;
      t.lean = (0.3 + 0.24 * rub) * w;
      t.hz += 0.13 * rub * w;
      t.hy -= 0.05 * rub * w;
      t.pitch = lerp(t.pitch, 0.22 * rub + 0.1, w);
      t.yaw = lerp(t.yaw, sd * 0.3 * rub, w);
      o.yaw = v * 0.38 * rub * w;
      t.roll = lerp(t.roll, sd * 0.42 * rub, w);
      o.roll = Math.cos(a.t * 8.5) * 0.22 * rub * w;
      o.turn = (sd * 0.2 * rub + Math.sin(a.t * 4.2) * 0.1 * rub) * w;
      o.tilt = v * 0.045 * rub * w;
      t.puff = Math.max(t.puff, 0.72 * w);
      t.wingL = t.wingR = (0.1 + 0.34 * flick) * w;
      t[sd > 0 ? 'wingR' : 'wingL'] += 0.16 * rub * w;
      o.flap = Math.sin(n * 40) * 0.42 * flick * w;
      o.wag = Math.sin(n * 24) * 0.14 * flick * w;
      t.fan = (0.3 + 0.7 * flick) * w;
      t.lid = Math.max(t.lid, (0.35 + 0.45 * rub) * w);
    },
    // Brings up food for the player: slim body, bright eyes, head pumping in bursts until the food comes up, then offers its beak. a.on(moment, beak position)
    regurge: (t, o, n, w, p, s, a, b) => {
      const u = a.t,
        P = 3.6,
        c = u % 1.2,
        pump = u < P ? smooth(0, 0.14, c) * smooth(1.1, 0.92, c) * w : 0,
        f = Math.sin(u * 13.5),
        out = smooth(P + 0.1, P + 0.7, u) * smooth(a.d - 0.1, a.d - 0.7, u),
        up = smooth(P - 0.5, P - 0.1, u) * smooth(P + 0.5, P + 0.2, u);
      b.brisk = 1.4;
      b.soft = 20;
      t.slick = 0.62 * w;
      t.puff = lerp(t.puff, 0.06, w);
      t.lid = lerp(t.lid, 0.03, w);
      t.pupil = 0.46 + 0.08 * f * pump;
      t.roll *= 1 - w;
      t.yaw *= 1 - 0.3 * out;
      t.lean = lerp(0.02, 0.36, out) * w;
      t.hy += (0.1 * pump + 0.11 * up - 0.02 * out) * w;
      t.hz += (0.05 * pump + 0.15 * out) * w;
      o.hy = f * 0.105 * pump;
      o.hz = Math.sin(u * 13.5 + 0.7) * 0.055 * pump;
      o.pitch = Math.sin(u * 13.5 + 0.5) * 0.2 * pump;
      o.up = Math.max(0, -f) * 0.025 * pump;
      o.puff = Math.max(0, f) * 0.1 * pump;
      t.jaw = Math.max(0.07 * pump, 0.17 * up, 0.2 * out);
      o.jaw = Math.sin(u * 17) * 0.03 * out;
      o.roll = Math.sin(u * 5) * 0.06 * out;
      o.hy += Math.sin(u * 9) * 0.018 * out;
      t.wingL = t.wingR = 0.05 * w;
      if (u > P - 0.15 && !a.up) {
        a.up = 1;
        b.carry('beak', '#d8b064', 0.92);
        if (a.on) a.on('up');
      }
      if (a.up && !a.fed) b.bit.visible = true;
      if (u > a.d - 0.95 && !a.fed) {
        a.fed = 1;
        b.bit.visible = false;
        if (a.on) a.on('give', b.mouth());
      }
    },
    // Guards the cup: stands over it, head low, tail spread, wings dropped, staring (pulsing pupils and the stiff body come from mode.warn)
    guard: (t, o, n, w, p, s, a) => {
      const c = a.t % 1.7,
        j = smooth(0.95, 1.05, c) * smooth(1.35, 1.15, c);
      t.lean = (0.3 + 0.1 * j) * w;
      t.hz += (0.1 + 0.1 * j) * w;
      t.hy -= 0.12 * w;
      t.pitch = lerp(t.pitch, 0.02, w);
      t.wingL = t.wingR = (0.24 + 0.1 * j) * w;
      o.flap = Math.sin(n * 31) * 0.07 * w;
      t.fan = 1.9 * w;
      t.tailUp = -0.16 * w;
      t.jaw = (0.14 + 0.22 * j) * w;
      t.yaw *= 1 - 0.5 * w;
      o.wag = Math.sin(n * 20) * 0.06 * w;
      t.lid = 0;
      t.squat = 0.25 * w;
      o.tilt = Math.sin(n * 2.6) * 0.03 * w;
    },
    cuddle: (t, o, n, w, p, s) => {
      t.tilt = -s * 0.13 * w;
      t.yaw = lerp(t.yaw, s * 1.15, w);
      t.pitch = lerp(t.pitch, 0.25 + Math.sin(n * 5) * 0.08, w);
      t.lid = Math.max(t.lid, 0.72 * w);
      t.puff = Math.max(t.puff, 0.45 * w);
      o.jaw = (0.5 + 0.5 * Math.sin(n * 15)) * 0.1 * w;
    },
    scoot: (t, o, n, w) => {
      o.tilt = Math.sin(n * 13) * 0.07 * w;
      o.up = Math.abs(Math.sin(n * 13)) * 0.03 * w;
    },
  };

  const UP = V(0, 1, 0),
    WHITE = C('#ffffff'),
    PR = 0.115; // PR: radius of the perch
  const feT = { value: K.pic('img/feather.webp', { raw: true, aniso: 4 }) };
  class Model {
    // den: feather density. The main bird is 1, other birds use less to keep the game smooth
    constructor(den = 1) {
      const val = (v) => ({ value: v });
      this.den = den;
      const U = (this.U = {
        uHeadQ: val(new T.Vector4(0, 0, 0, 1)),
        uHeadP: val(V()),
        uNeck: val(V()),
        uFe: val(1),
        uDown: val(0),
        uDownCol: val(C('#ece6da')),
        uFluff: val(0),
        uSlick: val(0),
        uTouch: val(V(0, -9, 0)),
        uTouchA: val(0),
        uMoult: val(0),
        uWet: val(0),
        uCov: val(1),
        uNude: val(0),
        uCrop: val(0),
        uCropC: val(V()),
      });
      this.UL = {
        ...U,
        uFe: val(1),
        uMoult: val(0),
        uTouchA: val(0),
        uWing: val(new T.Vector4()),
        uFan: val(V()),
        uSh: val(V()),
        uTailN: val(V()),
        uFwd: val(V()),
        uGrow: val(new T.Vector2(1, 1)),
      };
      this.E = { uIris: val(C('#5d3619')), uPupil: val(0.4), uLight: val(1), uGaze: val(new T.Vector2()) };
      // flip: turns the whole body around the perch, for hanging upside down
      this.root = new T.Group();
      this.flip = new T.Group();
      this.hold = new T.Group();
      this.feet = new T.Group();
      this.torso = new T.Group();
      this.inner = new T.Group();
      this.head = new T.Group();
      this.skull = new T.Group();
      this.root.add(this.flip);
      this.flip.add(this.hold);
      this.flip.position.y = -PR;
      this.flip.rotation.order = 'YXZ';
      this.hold.position.y = PR;
      this.hold.add(this.feet, this.torso);
      this.torso.add(this.inner);
      this.inner.add(this.head);
      this.head.add(this.skull);

      // skin under the feathers
      const bend = {
        pars: 'attribute float aBend, aFl; uniform float uFluff; varying vec3 vO;' + BEND,
        vert: 'vO = position; p = bendP(position + normal * (aFl * uFluff + cropAt(position)), aBend); n = qrot(wq(aBend), normal);',
        fpars: 'uniform float uWet, uCov, uNude; ' + SKIN_P, // under the feathers is dark down, not bare skin
        frag:
          SKIN_F +
          'float s0 = .5 + .5 * sin(vUv.x * 137. + 4. * sin(vUv.y * 11.)), s1 = .5 + .5 * sin(vUv.x * 59. + 5. * sin(vUv.y * 17.) + 1.); alb *= mix(1., .56 + .24 * s0 + .20 * s1, uCov); alb *= 1. - .52 * uWet;',
        uniforms: {
          uHeadQ: U.uHeadQ,
          uHeadP: U.uHeadP,
          uNeck: U.uNeck,
          uWet: U.uWet,
          uFluff: U.uFluff,
          uCov: U.uCov,
          uNude: U.uNude,
          uCrop: U.uCrop,
          uCropC: U.uCropC,
        },
        key: 'body',
      };
      this.body = new T.Mesh(
        new T.BufferGeometry(),
        skin({ ...bend, wrap: [0.55, 0.34, 0.28], rough: 0.7, spec: 0.02 }),
      );
      const dm = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
      dm.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, bend.uniforms);
        s.vertexShader = s.vertexShader
          .replace('#include <common>', '#include <common>\nattribute float aBend, aFl; uniform float uFluff;' + BEND)
          .replace(
            '#include <begin_vertex>',
            'vec3 transformed = bendP(position + normal * (aFl * uFluff + cropAt(position)), aBend);',
          );
      };
      dm.customProgramCacheKey = () => 'gc-depth';
      this.body.customDepthMaterial = dm;
      this.body.castShadow = true;
      const fm = (u, def = {}) =>
        new T.ShaderMaterial({
          lights: true,
          transparent: true,
          side: T.DoubleSide,
          defines: def,
          uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.lights), ...LU, ...u, uFeT: feT },
          vertexShader: FUR_V,
          fragmentShader: FUR_F,
        });
      // Drawn in real stacking order: body, tail, body feathers, wings, then flank, neck and head over the wing edge
      const base = card(2, [-1, 1]),
        FM = fm(U);
      this.max = [Math.ceil(9800 * den), Math.ceil(9000 * den)];
      this.fur = new T.Mesh(instanced(base, this.max[0], ATTR), FM);
      this.top = new T.Mesh(instanced(base, this.max[1], ATTR), FM);
      this.tail = new T.Mesh(instanced(card(8, [-1, 0, 1]), 24, LATTR), fm(this.UL, { LONGF: 1 }));
      this.long = new T.Mesh(instanced(card(5, [-1, 0, 1]), 320, LATTR), this.tail.material);
      const ld = new T.ShaderMaterial({
        side: T.DoubleSide,
        defines: { LONGF: 1, DEPTH: 1 },
        uniforms: { ...this.UL, uT: LU.uT },
        vertexShader: FUR_V,
        fragmentShader: DEPTH_F,
      });
      for (const m of [this.tail, this.long]) {
        m.castShadow = true;
        m.customDepthMaterial = ld;
      }
      [this.body, this.tail, this.fur, this.long, this.top].forEach((m, i) => {
        m.frustumCulled = false;
        m.renderOrder = i;
        this.inner.add(m);
      });

      // Eyes: eyeball, upper and lower lids, and bare wrinkled skin that follows the head
      this.ringM = skin({ rough: 0.62, spec: 0.025, wrap: [0.5, 0.38, 0.34], side: T.DoubleSide });
      this.lidM = skin({
        color4: false,
        rough: 0.7,
        spec: 0.01,
        wrap: [0.5, 0.36, 0.32],
        side: T.DoubleSide,
        key: 'lid',
        frag: 'alb *= mix(.07, 1., smoothstep(.030, .066, vUv.y)) * mix(.84, 1., smoothstep(.05, .30, vUv.y)) * (.965 + .035 * sin(vUv.y * 34. + 1.6 * sin(vUv.x * 19.)));',
      });
      const eyeM = new T.ShaderMaterial({
        lights: true,
        uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.lights), ...LU, ...this.E },
        vertexShader: EYE_V,
        fragmentShader: EYE_F,
      });
      const lid = new T.SphereGeometry(1.05, 28, 10, 0, PI * 2, 0, PI / 2),
        lid2 = lid.clone().rotateX(PI);
      this.eyes = [-1, 1].map((s) => {
        const e = new T.Group(),
          ball = new T.Mesh(new T.SphereGeometry(1, 36, 24), eyeM),
          up = new T.Mesh(lid, this.lidM),
          lo = new T.Mesh(lid2, this.lidM),
          ring = new T.Mesh(new T.BufferGeometry(), this.ringM);
        e.add(ball, up, lo);
        e.userData = { s, up, lo, ring };
        this.skull.add(e, ring);
        return e;
      });

      // Beak: matt like horn, lines along the growth, dark ridge and tip
      const horn = (t, a) => {
        const f = 0.5 + 0.5 * Math.sin(a * 21 + 3 * Math.sin(t * 5 + a * 4)),
          l = lerp(1.3, 0.48, smooth(0.15, 1, t)) * (1 + 0.1 * (f - 0.5)) * (1 + 0.12 * smooth(0.5, 0.95, Math.abs(a)));
        return [
          WHITE.clone().multiplyScalar(l),
          lerp(0.55, 1, smooth(0.02, 0.2, t)) * lerp(1, 0.72, smooth(0.75, 1, Math.abs(a))),
        ];
      };
      const upG = patch(
          34,
          40,
          (u, v) => bill(u, v * 2 - 1),
          (u, v) => horn(u, v * 2 - 1),
        ),
        inG = patch(
          20,
          6,
          (u, v) =>
            bill(u * 0.97, v * 2 - 1 > 0 ? 0.985 : -0.985)
              .multiply(V(Math.abs(v * 2 - 1), 1, 1))
              .add(V(0, 0.012 * (1 - (v * 2 - 1) ** 2), 0)),
          () => [C('#3a2a2a'), 0.6],
        );
      const loG = patch(
        14,
        22,
        (u, v) => lowbill(u, v * 2 - 1).sub(V(0, -0.085, 0.2)),
        (u, v) => horn(u * 0.7, v * 2 - 1),
      );
      this.beakM = skin({
        rough: 0.34,
        spec: 0.05,
        wrap: [0.35, 0.28, 0.24],
        side: T.DoubleSide,
        key: 'horn',
        frag: 'float g0 = vUv.x + .012 * sin(vUv.y * 13. + vUv.x * 17.), g1 = sin(g0 * 83.) * .35 + sin(g0 * 37. + 2. * sin(vUv.y * 4.)) * .4 + sin(g0 * 19. + vUv.y * 3.) * .35, g2 = sin(vUv.y * 21. + 3. * sin(vUv.x * 9.)) * sin(vUv.x * 13. + vUv.y * 7.); N = normalize(N + .016 * g1 * normalize(cross(N, vec3(0., 1., 0.)))); alb *= 1. + .11 * g1 + .09 * g2; rough = .30 + .09 * g2 + .05 * g1;',
      });
      this.cereM = skin({ rough: 0.62, spec: 0.025, wrap: [0.5, 0.38, 0.34], side: T.DoubleSide });
      const inM = skin({ rough: 0.5, side: T.DoubleSide });
      this.beak = new T.Group();
      this.bill = new T.Group();
      this.jaw = new T.Group();
      this.jaw.position.set(0, -0.085, 0.2);
      this.bill.position.set(0, 0.03, 0.25);
      const tongue = new T.Mesh(
        new T.SphereGeometry(0.05, 14, 10).scale(0.9, 0.5, 1.8),
        skin({ color4: false, color: '#5b4a49', rough: 0.5 }),
      );
      tongue.position.set(0, 0.012, 0.075);
      const mouth = new T.Mesh(
        new T.SphereGeometry(1, 14, 10).scale(0.082, 0.045, 0.13),
        skin({ color4: false, color: '#5a3230', rough: 0.5 }),
      );
      mouth.position.set(0, -0.055, 0.25);
      this.jaw.add(new T.Mesh(loG, this.beakM), tongue);
      const cere = patch(
        18,
        56,
        (u, v) => {
          const q = v * 2 - 1,
            a = q * 0.86,
            e = smooth(1, 0.7, Math.abs(q)),
            n = Math.exp(-(((Math.abs(a) - 0.4) / 0.13) ** 2) - ((u - 0.6) / 0.2) ** 2);
          return bill(
            0.06 + u * (0.245 - 0.06 * Math.abs(q)),
            a,
            1 +
              e * (0.11 * Math.sin(PI * clamp(u * 0.72 + 0.22)) - 0.11 * smooth(0.8, 1, u) + 0.05 * n) -
              0.05 * (1 - e),
          );
        },
        (u, v) => {
          const a = (v * 2 - 1) * 0.86,
            n = Math.hypot((Math.abs(a) - 0.4) / 0.07, (u - 0.64) / 0.11);
          return [
            WHITE.clone().multiplyScalar(
              lerp(0.8, 1, smooth(0.6, 1.3, n)) * (1 - 0.05 * Math.sin(a * 50 + u * 9) ** 2),
            ),
            lerp(0.75, 1, smooth(0, 0.3, u)) * lerp(0.62, 1, smooth(1.0, 0.84, u)),
          ];
        },
      );
      const um = new T.Mesh(upG, this.beakM);
      um.castShadow = true;
      for (const m of [um, new T.Mesh(inG, inM), new T.Mesh(cere, this.cereM)]) {
        m.position.copy(this.bill.position).negate();
        this.bill.add(m);
      }
      const nos = skin({ color4: false, color: '#1c1412', rough: 0.85, spec: 0.006 }),
        cf = (u, a) => {
          const b = Math.abs(a) / 0.86,
            e = smooth(1, 0.7, b),
            n = Math.exp(-(((Math.abs(a) - 0.4) / 0.13) ** 2) - ((u - 0.6) / 0.2) ** 2);
          return bill(
            0.06 + u * (0.245 - 0.06 * b),
            a,
            1 +
              e * (0.11 * Math.sin(PI * clamp(u * 0.72 + 0.22)) - 0.11 * smooth(0.8, 1, u) + 0.05 * n) -
              0.05 * (1 - e),
          );
        };
      for (const sd of [-1, 1]) {
        const a = sd * 0.4,
          q = cf(0.62, a),
          n = cf(0.68, a)
            .sub(cf(0.56, a))
            .cross(cf(0.62, a + 0.05).sub(cf(0.62, a - 0.05)))
            .normalize(),
          m = new T.Mesh(new T.SphereGeometry(1, 16, 10), nos);
        if (n.dot(V(q.x, 0.06, q.z - 0.25)) < 0) n.negate();
        m.scale.set(0.0105, 0.0125, 0.0036);
        m.quaternion.setFromUnitVectors(V(0, 0, 1), n);
        m.position.copy(q).addScaledVector(n, -0.0012).sub(this.bill.position);
        this.bill.add(m);
      } // two small round nostrils
      this.beak.add(this.bill, this.jaw, mouth);
      this.skull.add(this.beak);
      // the piece of food in the beak or foot
      {
        const g = new T.SphereGeometry(0.058, 16, 12),
          P = g.attributes.position;
        for (let i = 0; i < P.count; i++) {
          const x = P.getX(i),
            y = P.getY(i),
            z = P.getZ(i),
            k = 1 + 0.13 * Math.sin(x * 60 + 1) * Math.sin(y * 48) + 0.08 * Math.sin(z * 71);
          P.setXYZ(i, x * 1.12 * k, y * 0.86 * k, z * 1.05 * k);
        }
        g.computeVertexNormals();
        this.bit = new T.Mesh(g, skin({ color4: false, rough: 0.5, spec: 0.03, wrap: [0.4, 0.36, 0.3] }));
        this.bit.visible = false;
        this.bit.castShadow = true;
        this.beak.add(this.bit);
      }

      // Legs and toes: two in front and two behind, wrapped around the perch, with scales in rings and dark curved claws
      this.legM = skin({ rough: 0.66, spec: 0.025, wrap: [0.42, 0.32, 0.28] });
      const claw = C('#2a2422'),
        scute = (t, n) => {
          const q = Math.abs(Math.sin(t * PI * n));
          return 1 - 0.24 * smooth(0.35, 0.0, q);
        };
      const parts = [
        loft(
          [V(0, 0.44, 0.02), V(0, 0.28, 0.005), V(0, 0.14, -0.008), V(0, 0.045, -0.012)],
          [0.066, 0.05, 0.041, 0.046],
          16,
          26,
          (t, w) => [WHITE.clone().multiplyScalar(scute(t, 11) * (0.92 + 0.08 * Math.sin(w * 3))), 0.88],
          { bump: (t) => 1 + 0.03 * Math.sin(t * PI * 22) },
        ),
      ];
      for (const [dx, f, l] of [
        [-0.042, 1, 1],
        [0.046, 1, 1.12],
        [-0.04, -1, 0.94],
        [0.044, -1, 1.04],
      ]) {
        const A = [-0.15, 0.35, 0.82, 1.28, 1.7, 2.02, 2.32].map((a) => a * l),
          rr = [0.036, 0.034, 0.037, 0.033, 0.029, 0.017, 0.002],
          pts = A.map((a, i) =>
            V(
              dx * (0.35 + 0.32 * Math.min(4, i)),
              -PR + (PR + (i > 4 ? 0.034 : 0.028)) * Math.cos(a),
              f * (PR + (i > 4 ? 0.034 : 0.028)) * Math.sin(a) - 0.01,
            ),
          );
        parts.push(
          loft(
            pts,
            rr,
            12,
            30,
            (t, w) => {
              const nail = smooth(0.7, 0.75, t);
              return [
                WHITE.clone()
                  .multiplyScalar(lerp(scute(t, 13), 1, nail))
                  .lerp(claw, nail),
                lerp(0.62, 1, 0.5 + 0.5 * Math.sin(w)),
              ];
            },
            { bump: (t) => (t < 0.7 ? 1 + 0.05 * Math.sin(t * PI * 26) + 0.07 * Math.sin(t * PI * 6.5) : 1) },
          ),
        );
      }
      const foot = merge(parts),
        FR = 0.046;
      {
        // a foot on the thin rope: toes curl tighter than on the perch
        const q = [parts[0]];
        for (const [dx, f, l] of [
          [-0.04, 1, 1],
          [0.044, 1, 1.1],
          [-0.034, -1, 0.92],
          [0.04, -1, 1],
        ]) {
          const A = [-0.25, 0.5, 1.25, 2.0, 2.7, 3.25, 3.7].map((a) => a * l),
            rr = [0.034, 0.031, 0.033, 0.03, 0.026, 0.015, 0.002],
            pts = A.map((a, i) =>
              V(
                dx * (0.35 + 0.3 * Math.min(4, i)),
                -FR + (FR + 0.024) * Math.cos(a),
                f * (FR + 0.024) * Math.sin(a) - 0.01,
              ),
            );
          q.push(
            loft(
              pts,
              rr,
              12,
              30,
              (t, w) => {
                const nail = smooth(0.7, 0.75, t);
                return [
                  WHITE.clone()
                    .multiplyScalar(lerp(scute(t, 13), 1, nail))
                    .lerp(claw, nail),
                  lerp(0.62, 1, 0.5 + 0.5 * Math.sin(w)),
                ];
              },
              { bump: (t) => (t < 0.7 ? 1 + 0.05 * Math.sin(t * PI * 26) + 0.07 * Math.sin(t * PI * 6.5) : 1) },
            ),
          );
        }
        this.fist = merge(q);
        this.open = foot;
        this.FR = FR;
      }
      this.legs = [-1, 1].map((s) => {
        const m = new T.Mesh(foot, this.legM);
        m.position.x = s * 0.155;
        m.castShadow = true;
        this.feet.add(m);
        return m;
      });
      // the chick's small bare wings
      const arm = (s) =>
        loft(
          [
            V(0, 0.02, 0.03),
            V(s * 0.055, -0.05, -0.05),
            V(s * 0.06, -0.12, -0.16),
            V(s * 0.035, -0.15, -0.27),
            V(s * 0.01, -0.16, -0.33),
          ],
          [0.03, 0.075, 0.062, 0.042, 0.004],
          14,
          12,
          () => [WHITE, 1],
        );
      this.armM = skin({ wrap: [0.55, 0.34, 0.28], rough: 0.62, spec: 0.03 });
      this.arms = [-1, 1].map((s) => {
        const m = new T.Mesh(arm(s), this.armM);
        m.castShadow = true;
        this.inner.add(m);
        return m;
      });

      this.x = {};
      this.v = {};
      this.t = {};
      this.o = {};
      this.g = {};
      this.r = {};
      this.seen = {};
      this.tag = '';
      for (const k in SP) this.x[k] = this.v[k] = this.t[k] = this.o[k] = this.g[k] = this.r[k] = this.seen[k] = 0;
      this.x.pupil = 0.4;
      this.mode = {
        sleep: 0,
        bliss: 0,
        warn: 0,
        sick: 0,
        sulk: 0,
        trust: 40,
        busy: false,
        hang: 0,
        puff: 0,
        tuck: 1,
        chill: 0,
        hot: 0,
      };
      this.gaze = null;
      this.oneEye = 0;
      this.wa = { yaw: 0, pitch: 0, roll: 0 };
      this.eyeAt = { yaw: 0, pitch: 0, t: 0 };
      this.nextLook = 0;
      this.nextAct = 3;
      this.nextBlink = 2;
      this.blink = 0;
      this.time = 0;
      this.act = null;
      this.scr = null;
      this.wet = 0;
      this.gait = 0;
      this.pace = 0;
      this.auto = true;
      this.sing = 0;
      this.foot = '';
      this.leg = 1;
      this.held = null; // foot: preferred foot, L, R or empty. leg: the one in use, 0 left, 1 right. held: what it is bringing to the player
      this.q = new T.Quaternion();
      this.e = new T.Euler(0, 0, 0, 'YXZ');
      this.look = {};
      this.ext = {};
    }

    // set age, colour and weight, then build the model again
    setLook({ g = 1.3, skin = 'normal', seed = 7, fat = 1, crop = 0 }) {
      const l = this.look;
      if (l.skin === skin && l.seed === seed && Math.abs(l.g - g) < 0.004 && Math.abs(l.fat - fat) < 0.015)
        return this.swell(crop);
      this.look = { g, skin, seed, fat, crop };
      this.build();
      this.swell(crop);
      this.U.uCropC.value.copy(pos(this.S, 0.79, 0));
    }
    // how full the crop is, 0-1. Can change every frame
    swell(v) {
      this.U.uCrop.value = (v - this.look.crop) * 0.17;
    }

    build() {
      const { g, skin, seed, fat, crop } = this.look,
        k = (this.sk = palette(skin)),
        R = rng(seed * 977 + 13),
        den = Math.sqrt(this.den * lerp(1.4, 1.85, smooth(0.4, 0.95, g))); // chick down is finer and denser than real feathers
      const up = smooth(0.05, 0.62, g),
        S = (this.S = shape(up, fat, crop)),
        fe = clamp((g - 0.28) / 0.64),
        cov = smooth(0.26, 0.5, g);
      this.up = up;
      this.gw = smooth(0.28, 0.92, g);
      this.gt = smooth(0.42, 1.18, g);
      this.size = lerp(0.46, 1, smooth(0, 0.72, g));
      this.eyeOpen = smooth(0.16, 0.27, g);
      const U = this.U;
      U.uFe.value = fe;
      this.UL.uFe.value = smooth(0.22, 0.55, g);
      this.UL.uGrow.value.set(this.gw, this.gt);
      U.uDown.value = lerp(0.055, 1, smooth(0.07, 0.24, g));
      U.uDownCol.value.set('#fff6e2').lerp(C('#ecdfca'), smooth(0.2, 0.4, g)); // warm cream, chosen by the player from pictures. Do not make it greyer
      U.uNeck.value.set(0, spl(S.y, 0.88), spl(S.z, 0.88));
      const EYE = V(...S.eye).normalize();
      S.eyeD = EYE;

      // Body and head: two forms that swell into each other at the neck, so they look like one piece
      const pink = C('#f0a893'),
        belly = C('#f9c9b4'),
        older = C('#d3aa9c'),
        B = { p: [], c: [], w: [], f: [], l: [], t: [] };
      U.uCov.value = cov;
      U.uNude.value = smooth(0.25, 0.15, g);
      const skinC = (a) =>
        pink
          .clone()
          .lerp(belly, smooth(1.4, 0.3, Math.abs(a)))
          .lerp(older, smooth(0.2, 0.5, g) * 0.7);
      const push = (p, c, ao, w, l, x, y) => {
          B.p.push(p.x, p.y, p.z);
          B.c.push(sq(c.r), sq(c.g), sq(c.b), ao);
          B.w.push(w);
          B.l.push(l * cov * 0.84);
          B.t.push(x, y);
        },
        wall = (n0, r, m, flip) => {
          for (let i = 0; i < r; i++)
            for (let j = 0; j < m; j++) {
              const a = n0 + i * (m + 1) + j,
                b = a + m + 1;
              flip ? B.f.push(a, b + 1, a + 1, a, b, b + 1) : B.f.push(a, a + 1, b + 1, a, b + 1, b);
            }
        };
      // Feathers puff by different amounts: cheeks, neck, nape and breast a lot, forehead a little, and flat against the eyelids and the base of the beak
      const er = (this.er = lerp(0.122, 0.081, smooth(0.1, 0.75, g))),
        eyeA = (er * 1.1) / S.hr[1],
        billA = lerp(0.2, 0.315, up),
        tv = V(),
        off = (v) => tv.set(Math.abs(v.x), v.y, v.z).angleTo(EYE);
      const nr = (q) =>
          smooth(0.9, 2.5, off(q) / eyeA) *
          smooth(0.9, 2.3, Math.min(q.angleTo(CERE) / billA, q.angleTo(CHIN) / (billA * 0.82))),
        flH = (q) =>
          nr(q) * (0.05 + 0.05 * smooth(0.1, -0.5, q.y) * smooth(-0.7, 0.1, q.z) + 0.045 * smooth(0.2, -0.7, q.z)),
        hv = V(),
        flB = (u, a, p) => {
          let f = smooth(0, 0.18, u) * lerp(0.074, 0.1, smooth(1.9, 1.0, Math.abs(a)));
          if (p && u > 0.7) {
            hv.set((p.x - S.hc[0]) / S.hr[0], (p.y - S.hc[1]) / S.hr[1], (p.z - S.hc[2]) / S.hr[2]);
            const l = hv.length() || 1;
            f *= lerp(nr(hv.divideScalar(l)), 1, smooth(1.1, 1.7, l));
          }
          return f;
        };
      const HC = V(...S.hc),
        HR = V(...S.hr),
        fh2 = (s, q, ln) => {
          const f = flH(q);
          return [
            f,
            clamp(
              (flH(
                hv
                  .copy(s.p)
                  .addScaledVector(s.d, ln * 0.7)
                  .sub(HC)
                  .divide(HR)
                  .normalize(),
              ) -
                f) /
                (ln * 0.7),
              -0.35,
              0.7,
            ),
          ];
        },
        fb2 = (s, u, a, ln) => {
          const f = flB(u, a, s.p),
            p2 = s.p.clone().addScaledVector(s.d, ln * 0.7);
          return [
            f,
            clamp((flB(Math.max(0, u - (ln * 0.7) / 1.75), a, p2) - f) / (ln * 0.7), -0.35, 0.7),
            neckW(Math.max(0, u - ln / 1.75)),
          ];
        };
      const under = (l) =>
          l[0]
            .clone()
            .lerp(l[1], 0.4)
            .multiplyScalar(lerp(0.86, 0.8, cov)),
        inH = (p) => Math.hypot((p.x - S.hc[0]) / S.hr[0], (p.y - S.hc[1]) / S.hr[1], (p.z - S.hc[2]) / S.hr[2]) - 1,
        sink = cov * 0.02;
      // Feathers grow in the order of a real chick: wings, back, sides, belly, breast, cheeks, then head and forehead last (0 first, 1 last)
      const dB = (u, a) => {
          const A = Math.abs(a);
          return (
            lerp(
              lerp(0.5, 0.62, smooth(0.3, 0.75, u)) - 0.12 * smooth(0.9, 1.35, A),
              0.16 + 0.14 * smooth(0.3, 0.8, u),
              smooth(1.3, 1.8, A),
            ) +
            0.16 * smooth(0.78, 0.98, u)
          );
        },
        dH = (q) =>
          lerp(
            lerp(0.74, 0.88, smooth(0.0, 0.4, q.y + 0.3 * smooth(0.1, -0.7, q.z))),
            1,
            smooth(0.45, 0.85, q.z) * smooth(-0.1, 0.2, q.y),
          ),
        jig = (d, k = 0.13) => clamp(d + (R() - 0.5) * k);
      const bare = C('#a59d92'),
        young = smooth(0.24, 0.4, g),
        cl = (d) => smooth(d * 0.74 + 0.06, d * 0.74 + 0.24, fe),
        hide = (c, to, d) => c.lerp(bare, young * 0.8).lerp(to, cl(d)); // skin under the down must not show the colour before the real feathers grow
      const nU = 34,
        nA = 36,
        nT = 22,
        nP = 36,
        bulge = (h) => 0.05 * Math.exp(-((h / 0.36) ** 2)) * (h < 0 ? smooth(-0.22, 0.04, h) : 1); // thick neck feathers hide the join between head and body
      for (let i = 0; i <= nU; i++)
        for (let j = 0; j <= nA; j++) {
          const u = i / nU,
            a = (j / nA) * PI * 2 - PI,
            s = surf(S, u, a),
            h = inH(s.p),
            c = hide(
              skinC(a),
              under(plume(k, null, u, a)).lerp(
                k.cheek.clone().multiplyScalar(0.74),
                smooth(0.2, 0.0, h) * smooth(2.0, 1.4, Math.abs(a)) * 0.7,
              ),
              dB(u, a),
            );
          s.p.addScaledVector(s.n, bulge(h) * lerp(1, 0.72, cov) - sink);
          push(s.p, c, lerp(1, 0.7, Math.exp(-((h / 0.16) ** 2)) * (1 - cov)), neckW(u), flB(u, a, s.p), a, u * 3);
        }
      wall(0, nU, nA);
      const n1 = B.p.length / 3;
      for (let i = 0; i <= nT; i++)
        for (let j = 0; j <= nP; j++) {
          const s = hsurf(S, clamp(i / nT, 0.002, 0.998) * PI, (j / nP) * PI * 2),
            c = hide(skinC(1), under(plume(k, s.q)), dH(s.q));
          s.p.addScaledVector(s.n, -sink);
          push(s.p, c, 1, 1, flH(s.q), (j / nP) * PI * 2, (i / nT) * PI);
        }
      wall(n1, nT, nP, true);
      this.body.geometry.dispose();
      this.body.geometry = weld(B);

      // Planting feathers: collect them all first, then sort from tail to head so that front ones cover back ones
      const L0 = [],
        L1 = [],
        put = (over, key, s, c, t, hw, ln, lift, w, delay, drop, cell, fl) =>
          (over ? L1 : L0).push([key, s, c, t, hw, ln, lift, w, delay, cell, drop, fl]);
      const near = (p) => Math.exp(-((inH(p) / 0.3) ** 2)),
        wob = (p) => 1 + 0.055 * Math.sin(p.x * 11 + 2 * Math.sin(p.y * 7)) + 0.045 * Math.sin(p.y * 13 + p.z * 9),
        ruffle = (s, a, b) => {
          s.d.x += (R() - 0.5) * a;
          s.d.y += (R() - 0.5) * b;
          s.d.addScaledVector(s.n, -s.d.dot(s.n)).normalize();
        };
      if (up > 0.5) {
        const r = [0.108, 0.175, 0.125];
        for (const sd of [-1, 1]) {
          const c0 = V(sd * 0.16, 0.345, 0.0),
            m0 = Math.round(22 * den),
            nr = Math.round(11 * den);
          for (let i = 0; i < nr; i++)
            for (let j = 0; j < m0; j++) {
              // thigh feathers
              const th = lerp(0.35, 2.0, i / (nr - 1)),
                ph = ((j + (i % 2) * 0.5 + (R() - 0.5) * 0.7) / m0) * PI * 2,
                q = V(Math.sin(th) * Math.cos(ph), -Math.cos(th), Math.sin(th) * Math.sin(ph)),
                n0 = V(q.x / r[0], q.y / r[1], q.z / r[2]).normalize(),
                d0 = V(0, -1, 0).addScaledVector(n0, n0.y).normalize(),
                [c, t] = plume(k, null, 0.3, 1.25 + R() * 0.3);
              c.lerp(k.belly, 0.18).multiplyScalar(0.66);
              t.lerp(k.belly, 0.1).multiplyScalar(0.7);
              put(
                0,
                -2 + i / nr,
                { p: V(c0.x + q.x * r[0], c0.y + q.y * r[1], c0.z + q.z * r[2]), n: n0, d: d0 },
                c,
                t,
                0.042 / den,
                0.115 / den,
                0.1 + R() * 0.08,
                0,
                jig(0.5),
                -0.012,
                R() < 0.5 ? 2 : (R() * 2) | 0,
                0.03,
              );
            }
        }
      }
      // soft base coat over the whole body
      const chest = (u, A0) => smooth(1.62, 1.35, A0) * smooth(0.32, 0.42, u),
        ul = [0];
      for (let i = 1; i <= 200; i++)
        ul[i] =
          ul[i - 1] +
          Math.hypot(spl(S.y, i / 200) - spl(S.y, (i - 1) / 200), spl(S.z, i / 200) - spl(S.z, (i - 1) / 200));
      const uAt = (f) => {
          const x = f * ul[200];
          let i = 1;
          while (i < 200 && ul[i] < x) i++;
          return (i - 1 + (x - ul[i - 1]) / (ul[i] - ul[i - 1])) / 200;
        },
        rowsB = Math.round(54 * den);
      for (let i = 0; i < rowsB; i++) {
        const u = uAt(lerp(0.012, 0.985, i / (rowsB - 1))),
          r = (spl(S.x, u) + spl(S.d, u)) / 2,
          nk = smooth(0.7, 0.86, u),
          m = Math.max(8, Math.round(((2 * PI * r) / lerp(0.047, 0.036, nk)) * den));
        for (let j = 0; j < m; j++) {
          const a = ((j + (i % 2) * 0.5 + (R() - 0.5) * 0.8) / m) * PI * 2 - PI,
            uj = clamp(u + (R() - 0.5) * 0.03),
            A0 = Math.abs(a),
            ch = chest(uj, A0);
          if (up > 0.5 && R() < ch * 0.34 * (1 - nk)) continue;
          const s = surf(S, uj, a),
            [c, t] = plume(k, null, uj, a),
            h = near(s.p),
            hw = lerp(0.05, 0.032, nk) / den,
            ln = (lerp(0.165, 0.112, nk) / Math.sqrt(den)) * (1 + 0.22 * h),
            drop = clamp(
              pos(S, Math.max(0, uj - ln / 1.75), a, tv)
                .sub(s.p)
                .dot(s.n),
              -0.09,
              0.02,
            );
          ruffle(s, 0.26, 0.12);
          s.p.addScaledVector(s.n, bulge(inH(s.p)) * 0.8);
          const f = smooth(0.2, 0.0, inH(s.p)) * smooth(2.0, 1.4, A0) * 0.7,
            z = wob(s.p) * (0.94 + R() * 0.12);
          c.lerp(k.cheek, f);
          t.lerp(k.cheek.clone().multiplyScalar(1.06), Math.min(1, f * 1.3));
          const vane = R() > 0.2 + 0.3 * nk;
          put(
            uj > 0.845,
            uj - (vane ? 0.004 : 0),
            s,
            c.multiplyScalar(z),
            t.multiplyScalar(z),
            hw * (vane ? 1 + 0.45 * nk : 1),
            ln,
            0.05 + R() * 0.06 + 0.05 * h,
            neckW(uj),
            jig(dB(uj, a)),
            drop,
            vane ? 2 : (R() * 2) | 0,
            fb2(s, uj, a, ln),
          );
        }
      }
      // scalloped breast: larger feathers with pale edges, spaced so the pattern shows
      const rowsC = Math.round(19 * den);
      if (up > 0.45)
        for (let i = 0; i < rowsC; i++) {
          const u = lerp(0.36, 0.955, i / (rowsC - 1)),
            m = Math.round(((2.9 * spl(S.x, u)) / 0.076) * den);
          for (let j = 0; j < m; j++) {
            const a = ((j + (i % 2) * 0.5 + (R() - 0.5) * 0.34) / (m - 0.5) - 0.5) * 2.95,
              uj = clamp(u + (R() - 0.5) * 0.012),
              s = surf(S, uj, a),
              [c, t] = plume(k, null, uj, a),
              h = near(s.p),
              ln = 0.15 * (0.92 + R() * 0.16),
              drop = clamp(
                pos(S, Math.max(0, uj - ln / 1.75), a, tv)
                  .sub(s.p)
                  .dot(s.n),
                -0.09,
                0.02,
              ),
              z = wob(s.p) * (0.92 + R() * 0.16);
            if (Math.abs(a) > 1.2 && R() < 0.4) continue;
            ruffle(s, 0.16, 0.08);
            s.p.addScaledVector(s.n, bulge(inH(s.p)) * 0.8 + 0.004);
            const f = smooth(0.2, 0.0, inH(s.p));
            if (R() < f) continue;
            c.multiplyScalar(lerp(0.74, 1, f));
            t.lerp(WHITE, 0.1 * (1 - f)).multiplyScalar(1.12);
            put(
              uj > 0.845,
              uj + 0.003,
              s,
              c.multiplyScalar(z),
              t.multiplyScalar(z),
              (0.061 * (0.92 + R() * 0.16)) / den,
              ln,
              0.05 + R() * 0.05 + 0.06 * h,
              neckW(uj),
              jig(dB(uj, a)),
              drop,
              3,
              fb2(s, uj, a, ln),
            );
          }
        }
      // long flank feathers cover the wing edge, so the wing looks tucked in
      if (up > 0.5)
        for (const sd of [-1, 1])
          for (let i = 0; i < 22 * den; i++)
            for (let j = 0; j < 4; j++) {
              const u = lerp(0.36, 0.84, (i + R() * 0.7) / (22 * den)),
                a = sd * lerp(1.02, 1.42, (j + R() * 0.8) / 4),
                s = surf(S, u, a),
                [c, t] = plume(k, null, u, a * 0.9),
                z = wob(s.p) * (0.92 + R() * 0.16);
              s.p.addScaledVector(s.n, 0.022 + 0.012 * j);
              s.d.x += sd * 0.16;
              ruffle(s, 0.2, 0.1);
              put(
                1,
                u - 0.2,
                s,
                c.multiplyScalar(z),
                t.multiplyScalar(z),
                0.046 / den,
                0.185,
                0.05 + R() * 0.08,
                0,
                jig(0.36),
                -0.055,
                R() < 0.55 ? 2 : 3,
                [flB(u, a), -0.17],
              );
            }
      // Two layers on the head: dense overlapping feathers below, thin soft strands above, flowing from the forehead over the nape
      const DOWN = V(0, -1, 0);
      for (const [top, rows, step] of [
        [0, Math.round(29 * den), 0.044],
        [1, Math.round(41 * den), 0.0285],
      ])
        for (let i = rows - 1; i >= 0; i--) {
          const th = lerp(0.27, 3.04, i / (rows - 1)),
            m = Math.max(5, Math.round(((2 * PI * Math.sin(th) * S.hr[0]) / step) * den)),
            face = smooth(1.15, 0.4, th),
            ln =
              ((top ? lerp(0.1, 0.056, face) : lerp(0.136, 0.088, face)) * (1 + 0.5 * smooth(1.6, 2.4, th))) /
              Math.sqrt(den),
            hw = (top ? lerp(0.034, 0.023, face) : lerp(0.052, 0.04, face)) / den;
          for (let j = 0; j < m; j++) {
            const jt = lerp(1, 0.5, face),
              ph = ((j + (i % 2) * 0.5 + (R() - 0.5) * jt) / m) * PI * 2,
              tj = clamp(th + (R() - 0.5) * 0.06 * jt, 0.05, 3.12),
              s = hsurf(S, tj, ph),
              q = s.q,
              tt = tj + ln * 2.1,
              tip = V(Math.sin(tt) * Math.cos(ph), Math.sin(tt) * Math.sin(ph), Math.cos(tt));
            const eo = off(q) / eyeA;
            if (eo < 0.78 || q.angleTo(CERE) < billA * 0.86 || q.angleTo(CHIN) < billA * 0.6) continue; // leave out the skin around the eyes and nostrils
            const [c, t] = plume(k, q),
              jowl = smooth(-0.3, -0.62, q.y) * smooth(-0.6, 0.1, q.z),
              bk = smooth(1.75, 2.6, tj),
              low = smooth(0.05, -0.35, q.y) * smooth(0, -0.5, q.z),
              drop =
                clamp(
                  hpos(S, tj + ln / S.hr[1], ph, tv)
                    .sub(s.p)
                    .dot(s.n),
                  -0.03,
                  0.01,
                ) *
                (1 - bk),
              z = wob(s.p) * (0.9 + R() * 0.2);
            s.d.lerp(DOWN, bk);
            s.d.addScaledVector(s.n, -s.d.dot(s.n)).normalize();
            ruffle(s, 0.24, 0.24);
            s.d.y -= jowl * 0.8;
            s.d.addScaledVector(s.n, -s.d.dot(s.n)).normalize();
            if (eo < 2.4) {
              const to = V(EYE.x * (q.x < 0 ? -1 : 1), EYE.y, EYE.z).sub(q);
              to.addScaledVector(s.n, -to.dot(s.n)).normalize();
              const kk = s.d.dot(to);
              if (eo < 1.0 && kk > -0.3) continue;
              if (kk > -0.1) s.d.addScaledVector(to, -(kk + 0.12) * smooth(2.4, 1.25, eo)).normalize();
            } // feathers flow around the eye, never across it
            if (!top) {
              c.multiplyScalar(0.86);
              t.multiplyScalar(1.06);
            }
            put(
              1,
              2 + lerp(PI - th, th - PI, low) - (top ? 0 : 0.05),
              s,
              c.multiplyScalar(z),
              t.multiplyScalar(z),
              hw * (1 + 0.5 * jowl),
              ln * (1 + 0.85 * jowl),
              (top ? 0.05 : 0.02) + R() * 0.07 + jowl * 0.05,
              1 - 0.12 * jowl,
              jig(dH(q), 0.24),
              drop * (1 - jowl) - 0.01 * bk,
              top ? (R() * 2) | 0 : 2,
              fh2(s, q, ln),
            );
          }
        }
      this.count = 0;
      [
        [this.fur, L0, this.max[0]],
        [this.top, L1, this.max[1]],
      ].forEach(([mesh, L, max]) => {
        L.sort((a, b) => a[0] - b[0]);
        if (L.length > max) L.splice(0, L.length - max);
        const A = mesh.geometry.attributes;
        let n = 0;
        for (const [, s, c, t, hw, ln, lift, w, delay, cell, drop, fl] of L) {
          s.p.toArray(A.aPos.array, n * 3);
          s.d.toArray(A.aDir.array, n * 3);
          s.n.toArray(A.aNor.array, n * 3);
          c.toArray(A.aCol.array, n * 3);
          t.toArray(A.aTip.array, n * 3);
          const z = 0.9 + R() * 0.2;
          A.aSize.array.set([hw * z, ln * z, R(), lift], n * 4);
          A.aW.array.set([w, delay, cell, drop], n * 4);
          A.aFl.array.set(fl.length ? [fl[0], fl[1], fl[2] ?? w] : [fl, 0, w], n * 3);
          n++;
        }
        mesh.geometry.instanceCount = n;
        this.count += n;
        for (const a in ATTR) A[a].needsUpdate = true;
      });

      // wings and tail: both the folded and the open pose are stored, and the graphics card blends them
      const sh = pos(S, 0.8, 1.35),
        td = V(0, lerp(-0.12, -0.76, up), lerp(-0.99, -0.65, up)).normalize();
      this.sh = sh;
      this.tailN = V(0, -td.z, td.y);
      this.fwd = td.clone().negate();
      this.UL.uSh.value.copy(sh);
      this.UL.uTailN.value.copy(this.tailN);
      this.UL.uFwd.value.copy(this.fwd);
      const fill = (mesh, L) => {
        const W = mesh.geometry.attributes;
        L.forEach((f, i) => {
          for (const [a, v] of [
            ['aPos', f.p],
            ['aDir', f.d],
            ['aNor', f.n],
            ['aCol', f.c],
            ['aTip', f.t],
            ['aOP', f.op || f.p],
            ['aOD', f.od || f.d],
          ])
            v.toArray(W[a].array, i * 3);
          W.aSize.array.set([f.hw, f.ln, R(), 0], i * 4);
          W.aW.array.set([0, f.set || 0, f.cell, f.drop], i * 4);
          W.aSide.array.set([f.w, f.e || 0, f.small ? 1 : 0], i * 3);
          W.aFl.array[i * 3] = f.fl || 0;
        });
        mesh.geometry.instanceCount = L.length;
        for (const a in LATTR) W[a].needsUpdate = true;
      };
      const L = [];
      [
        ['prim', 'primT', 0.355, 1.6, 2.22, 10, 0.084, 1.08, 0.016, 0],
        ['sec', 'prim', 0.435, 1.48, 2.46, 11, 0.086, 0.68, 0.034, 1],
        ['cover', 'coverT', 0.515, 1.34, 2.52, 13, 0.072, 0.4, 0.048, 3],
        ['cover', 'coverT', 0.575, 1.27, 2.54, 14, 0.062, 0.3, 0.056, 3],
        ['cover', 'coverT', 0.63, 1.22, 2.53, 15, 0.054, 0.235, 0.061, 3],
        ['cover', 'coverT', 0.68, 1.19, 2.5, 16, 0.048, 0.19, 0.063, 3],
        ['cover', 'coverT', 0.724, 1.18, 2.47, 16, 0.044, 0.16, 0.061, 3],
        ['back', 'backT', 0.764, 1.19, 2.43, 16, 0.041, 0.145, 0.056, 3],
        ['back', 'backT', 0.8, 1.22, 2.37, 15, 0.039, 0.135, 0.047, 3],
        ['back', 'backT', 0.834, 1.27, 2.29, 14, 0.038, 0.125, 0.034, 3],
        ['back', 'backT', 0.866, 1.33, 2.19, 12, 0.037, 0.12, 0.016, 3],
      ].forEach(([c, ct, u, a0, a1, m, hw, ln, off, cell], r) => {
        for (const s of [-1, 1])
          for (let i = 0; i < m; i++) {
            const f = i / (m - 1),
              out = 1 - f,
              jt = r > 1 ? 0.8 : 0.12,
              q = surf(S, u + (R() - 0.5) * 0.026 * jt, s * lerp(a0, a1, f + (R() - 0.5) * 0.04 * jt)),
              edge = smooth(-0.12, 0.26, f) * smooth(1.1, 0.84, f);
            q.p.addScaledVector(q.n, lerp(-0.025, off, edge) + f * 0.004 + R() * 0.003);
            q.d.x += (R() - 0.5) * 0.1 * jt;
            q.d.normalize();
            if (r < 2) q.d.lerp(td, r ? 0.2 : 0.42).normalize();
            const ph = r === 0 ? lerp(0.35, 1.42, out) : r === 1 ? lerp(-0.06, 0.38, out) : lerp(-0.05, 0.95, out),
              bx = r === 0 ? 0.6 + 0.46 * out : r === 1 ? 0.1 + 0.52 * out : 0.06 - r * 0.004 + (1 - r * 0.05) * out,
              j = 0.95 + R() * 0.1,
              z = 0.93 + R() * 0.14;
            L.push({
              w: s,
              fl: flB(u, lerp(a0, a1, f)) + 0.006,
              small: r > 1,
              p: q.p,
              d: q.d,
              n: q.n,
              op: V(
                s * (sh.x + bx),
                sh.y + 0.02 + 0.1 * bx + Math.max(0, r - 1) * 0.012,
                sh.z - 0.06 + r * 0.012,
              ).addScaledVector(this.tailN, r * 0.012),
              od: V(s * Math.sin(ph), 0, 0)
                .addScaledVector(td, Math.cos(ph))
                .normalize(),
              hw: hw * j,
              ln: (r ? ln : ln * lerp(0.9, 1.06, 1 - Math.abs(out - 0.55))) * j,
              drop: r < 2 ? -0.02 : -0.012 - 0.03 * ln,
              cell,
              c: k[c].clone().multiplyScalar(z),
              t: k[ct].clone().multiplyScalar(z),
            });
          }
      });
      fill(this.long, L);
      const tb = pos(S, 0.02, PI),
        Tl = [];
      for (let i = 0; i < 12; i++) {
        const o = i < 6 ? i * 2 : 23 - i * 2,
          e = o / 5.5 - 1,
          ae = Math.abs(e);
        Tl.push({
          w: 0,
          e,
          p: V(e * 0.055, tb.y, tb.z)
            .addScaledVector(this.tailN, 0.03 * (1 - ae) - 0.045 + i * 0.0006)
            .addScaledVector(td, -0.05),
          d: td,
          n: this.tailN,
          hw: 0.096,
          ln: 1.72 * (1 - 0.46 * Math.pow(ae, 1.2)) * (e > 0 ? 1 : 0.975),
          drop: -0.05,
          cell: 2,
          c: k.tail.clone().multiplyScalar(1.16 - 0.1 * ae + (i % 3) * 0.05),
          t: k.tailT,
          op: k.tail.clone().lerp(k.back, 0.42),
          set: 1,
        });
      }
      Tl.sort((a, b) => Math.abs(b.e) - Math.abs(a.e));
      fill(this.tail, [...Tl, ...Tl.map((f) => ({ ...f, set: 2 })).reverse()]);

      // face
      this.skull.position.set(...S.hc).sub(U.uNeck.value);
      for (const e of this.eyes) {
        const d = V(EYE.x * e.userData.s, EYE.y, EYE.z);
        e.parent.remove(e);
        hpos(S, Math.acos(d.z), Math.atan2(d.y, d.x), e.position)
          .sub(V(...S.hc))
          .multiplyScalar(lerp(0.905, 0.925, up));
        e.lookAt(
          e.position.clone().add(
            d
              .clone()
              .divide(V(...S.hr))
              .normalize(),
          ),
        );
        e.scale.setScalar(er);
        this.skull.add(e);
        const HR = V(...S.hr),
          p0 = d.clone().multiply(HR),
          n0 = d.clone().divide(HR).normalize(),
          tx = V(0, 1, 0).cross(n0).normalize(),
          ty = n0.clone().cross(tx).normalize(),
          rw = lerp(0.44, 0.265, up),
          q = V();
        e.userData.ring.geometry.dispose();
        e.userData.ring.geometry = patch(
          9,
          52,
          (u, v) => {
            const a = v * PI * 2,
              top = up * smooth(-0.1, 0.75, Math.sin(a)),
              r = (0.8 + (rw + 0.06 + 0.085 * top) * u) * er * (1 + 0.12 * u * Math.cos(a) ** 2);
            q.copy(p0)
              .addScaledVector(tx, Math.cos(a) * r)
              .addScaledVector(ty, Math.sin(a) * r * 0.96)
              .divide(HR)
              .normalize();
            const p = hpos(S, Math.acos(clamp(q.z, -1, 1)), Math.atan2(q.y, q.x)).sub(V(...S.hc));
            return p.multiplyScalar(
              1 +
                lerp(0.026 + 0.012 * top, -0.03, smooth(0.3 + 0.25 * top, 1, u)) +
                0.02 * Math.exp(-(((u - 0.24) / 0.12) ** 2)) +
                0.005 * Math.sin(u * 30 + 2 * Math.sin(a * 5)) +
                0.004 * Math.sin(a * 23) * u,
            );
          },
          (u, v) => [
            WHITE.clone().multiplyScalar(
              lerp(0.16, 1, smooth(0.02, 0.22, u)) * (1 - 0.12 * Math.sin(u * 30 + 2 * Math.sin(v * PI * 10)) ** 2),
            ),
            lerp(0.5, 1, smooth(0, 0.2, u)) * lerp(1, 0.6, smooth(0.62, 1, u)),
          ],
        );
      }
      this.beak.scale.setScalar(lerp(1.02, 1, up));
      this.beak.position.set(0, lerp(0.02, 0.006, up), S.hr[2] - 0.385 + 0.018 * up);
      const tint = (m, c) => m.uniforms.uCol.value.copy(c);
      tint(this.ringM, skinC(1).lerp(k.ring, smooth(0.7, 0.92, g)));
      tint(
        this.lidM,
        this.ringM.uniforms.uCol.value
          .clone()
          .lerp(C('#a5808d'), 0.6 * smooth(0.3, 0.1, g))
          .lerp(k.ring.clone().lerp(k.ear, 0.16).multiplyScalar(0.86), smooth(0.7, 0.92, g)),
      );
      tint(this.beakM, C('#efc6b4').lerp(k.beak, smooth(0.58, 0.95, g)));
      tint(this.cereM, C('#f0bdaa').lerp(k.cere, smooth(0.58, 0.92, g)));
      tint(this.legM, C('#eeb0a0').lerp(k.leg, smooth(0.5, 0.92, g)));
      tint(this.armM, skinC(1.2));
      this.E.uIris.value.set('#1c1512').lerp(k.iris, smooth(0.8, 1.3, g));
      this.armM.uniforms.uCol.value.lerp(U.uDownCol.value, smooth(0.14, 0.24, g));
      this.arms.forEach((m, i) => {
        m.visible = g < 0.42;
        m.position.copy(pos(S, 0.8, i ? 1.45 : -1.45));
        m.scale.setScalar(lerp(1.25, 0.9, smooth(0.14, 0.26, g)));
      });
      this.root.scale.setScalar(this.size);
      this.hip = V(0, 0.34, -0.05);
      this.torso.position.copy(this.hip);
      this.inner.position.copy(this.hip).negate();
      this.feet.visible = up > 0.55;
    }

    play(n, d = 1.4, s = Math.random() < 0.5 ? -1 : 1, done, k = 1) {
      if (n === 'scratch') s = 1;
      this.act = { n, d, s, t: 0, done, k };
      if (this.onplay) this.onplay(n, d);
      return this.act;
    }

    think(dt) {
      const m = this.mode,
        t = this.t,
        o = this.o,
        n = this.time,
        g = this.look.g,
        chick = this.up < 0.6,
        awake = 1 - m.sleep;
      for (const k in SP) t[k] = o[k] = 0;
      this.wv = 0;
      this.brisk = 1;
      this.soft = 40;
      if (
        this.bit.visible &&
        !(this.act && (this.act.n === 'dine' || this.act.n === 'eat' || this.act.n === 'regurge'))
      )
        this.bit.visible = false;
      if (this.air) {
        // Flying: body level, head steady, wings beating around the body axis
        const a = this.air;
        t.fly = 1;
        t.wingL = t.wingR = a.wing;
        o.flap = a.flap;
        t.lean = a.lean;
        t.tilt = a.tilt;
        t.pitch = -a.lean * 0.72;
        t.roll = a.tilt * 0.5;
        t.fan = a.fan;
        t.slick = 0.7;
        t.lid = 0.1;
        t.pupil = 0.5;
        this.act = null;
        if (this.held) t.jaw = 0.1;
        return;
      }
      const br = Math.sin(n * (m.sleep > 0.5 ? 2.1 : 3.8));
      t.puff = 0.1 + m.sleep * 0.8 + m.sick * 0.55 + m.bliss * 0.42 + m.puff;
      o.puff = br * 0.035;
      o.up = br * 0.006;
      t.slick = m.warn;
      t.hang = m.hang;
      if (m.chill > 0.02) {
        t.puff += m.chill * 0.75 * (1 - m.sleep * 0.8);
        t.hy -= 0.05 * m.chill * awake;
        o.roll = Math.sin(n * 38) * 0.012 * m.chill * awake * Math.max(0, Math.sin(n * 0.9));
      } // cold: puffed up, neck in, shivering now and then
      if (m.hot > 0.02) {
        const q = m.hot * awake;
        t.slick = Math.max(t.slick, 0.7 * q);
        t.puff *= 1 - 0.6 * q;
        t.wingL = Math.max(t.wingL || 0, 0.2 * q);
        t.wingR = Math.max(t.wingR || 0, 0.2 * q);
        o.jaw = (0.16 + 0.07 * Math.sin(n * 15)) * q;
      } // hot: feathers flat, wings out, panting
      if (!chick) {
        o.tilt = Math.sin(n * 0.41) * 0.012 * awake;
        o.turn = Math.sin(n * 0.23 + 1) * 0.03 * awake;
      } // shifts its weight gently from side to side
      t.pupil = 0.56 + m.bliss * 0.1 - m.warn * 0.12;
      if (m.warn > 0.3) o.pupil = Math.tanh(2.2 * Math.sin(n * 10.5)) * 0.17 * m.warn; // pupils pulse quickly before a bite

      // Where it looks: birds turn the head fast and then hold it still, they do not sweep slowly
      this.nextLook -= dt;
      if (this.nextLook < 0) {
        const r = Math.random;
        this.nextLook = 0.5 + r() * r() * (chick ? 5 : 3.6);
        this.wa = { yaw: (r() - 0.5) * 1.9, pitch: (r() - 0.5) * 0.55, roll: r() < 0.3 ? (r() - 0.5) * 0.6 : 0 };
        this.oneEye = r() < 0.6 ? (r() < 0.5 ? -1 : 1) : 0;
      }
      let { yaw, pitch, roll } = this.wa;
      if (this.gaze) {
        const q = this.inner.worldToLocal(this.gaze.clone()).sub(V(...this.S.hc)),
          y0 = clamp(Math.atan2(q.x, q.z), -1.9, 1.9),
          p0 = clamp(-Math.atan2(q.y, Math.hypot(q.x, q.z)), -0.8, 0.9),
          E = this.eyeAt;
        E.t -= dt;
        if (E.t < 0 || Math.abs(y0 - E.yaw) > 0.16 || Math.abs(p0 - E.pitch) > 0.14) {
          E.yaw = y0;
          E.pitch = p0;
          E.t = 0.5;
        }
        yaw = E.yaw;
        pitch = clamp(E.pitch, -0.7, lerp(0.85, 0.42, smooth(0.5, 1.5, Math.abs(yaw))));
        roll = 0;
        if (this.oneEye) {
          yaw = clamp(yaw + this.oneEye * (chick ? 0.6 : 0.82), -2, 2);
          roll = -this.oneEye * 0.16;
        }
      }
      if (chick) {
        yaw *= 0.6;
        pitch = pitch * 0.5 + 0.1;
        o.roll = Math.sin(n * 1.7) * 0.05 * awake;
        o.yaw = Math.sin(n * 1.1) * 0.07 * awake;
      }
      if (m.bliss > 0.02 && this.scr) {
        const s = this.scr.s,
          b = m.bliss,
          q = {
            cheek: [-s * 0.25, 0.12, s * 0.44],
            ear: [-s * 0.5, 0.18, s * 0.4],
            nape: [s * 0.1, 0.62, s * 0.12],
            chin: [s * 0.1, -0.42, s * 0.2],
            crown: [0, 0.36, s * 0.14],
          }[this.scr.r];
        yaw = lerp(yaw, q[0], b);
        pitch = lerp(pitch, q[1], b);
        roll = lerp(roll, q[2], b);
        t.hy -= 0.05 * b;
        o.roll += Math.sin(n * 2.4) * 0.035 * b;
      }
      if (m.warn > 0.1) {
        t.hz -= 0.1 * m.warn;
        t.hy += 0.05 * m.warn;
        roll *= 1 - m.warn;
        t.fan = 1.5 * m.warn;
        t.tailUp = -0.1 * m.warn;
        t.lean = 0.1 * m.warn;
        t.wingL = t.wingR = 0.05 * m.warn;
        o.wag = Math.sin(n * 21) * 0.03 * m.warn;
      } // spread tail and stiff body = please stop
      const tk = chick ? 0 : m.sleep * m.tuck; // Deep sleep: neck in, head turned with the beak in the breast feathers, round and fluffy
      t.yaw = lerp(yaw * awake, 0.62, tk);
      t.pitch = lerp(lerp(pitch, chick ? 0.5 : 0.2, m.sleep), 0.26, tk) + m.sick * 0.12;
      t.roll = lerp(roll * awake, 0.1, tk);
      t.hy -= m.sleep * (chick ? 0.2 : 0.07) + m.sick * 0.05;
      t.hz -= m.sleep * (chick ? -0.04 : 0.02);
      if (!chick) t.squat = m.sleep * 0.55 + m.sick * 0.2;
      t.foot = m.sleep > 0.5 && !chick ? 1 : 0;
      t.turn = m.sulk * 2.5;
      t.lid = Math.max(
        (0.12 + m.trust * 0.0016) * (1 - m.warn),
        m.sleep,
        m.bliss * 0.85,
        m.sick * 0.74,
        1 - this.eyeOpen,
      );
      this.nextBlink -= dt;
      if (this.nextBlink < 0) {
        this.blink = 0.12;
        this.nextBlink = 1.4 + Math.random() * 4.5;
      }
      if (this.blink > 0) {
        this.blink -= dt;
        t.lid = 1;
      }
      if (this.pace) {
        t.walk = 1;
        t.lid = Math.min(t.lid, 0.2);
      }

      // small things it does when idle (the main bird has its own mind, see mind.js)
      this.nextAct -= dt;
      if (this.auto && !this.act && this.nextAct < 0 && awake > 0.5 && !m.busy && m.bliss < 0.1 && m.warn < 0.1) {
        const hi = m.trust / 100,
          bag = chick
            ? [
                ['yawn', 1.6, 2],
                ['chirp', 0.7, 3],
                ...(g > 0.4
                  ? [
                      ['shake', 1, 2],
                      ['flutter', 1.3, 2],
                    ]
                  : []),
              ]
            : [
                ['tilt', 1.5, 3],
                ['shake', 1.1, 2],
                ['preen', 3.4, 2 + hi],
                ['preenChest', 3, 2],
                ['stretch', 2, 1.6],
                ['wag', 0.7, 1 + hi * 3],
                ['grind', 3, hi * 3],
                ['bob', 1.6, hi * 2],
                ['chirp', 0.8, 2],
                ['yawn', 1.5, 0.8],
                ['scratch', 1.9, 1],
              ];
        let r = Math.random() * bag.reduce((a, b) => a + b[2], 0);
        const p = bag.find((b) => (r -= b[2]) <= 0) || bag[0];
        this.play(p[0], p[1]);
        this.nextAct = 2.5 + Math.random() * 5;
      }
      if (this.act) {
        const a = this.act;
        a.t += dt;
        const p = a.t / a.d;
        if (p >= 1) {
          this.act = null;
          a.done?.();
        } else ACTS[a.n](t, o, n, Math.min(1, p * 6, a.t * 5, (1 - p) * 6, (a.d - a.t) * 5), p, a.s, a, this);
      }
      if (this.sing > 0) {
        this.sing -= dt;
        const q = Math.abs(Math.sin(n * 17)) * (0.7 + 0.3 * Math.sin(n * 7.3));
        o.jaw = Math.max(o.jaw, 0.05 + 0.13 * q);
        o.hy += 0.01 * q;
        o.puff += 0.03 * q;
      } // beak and throat move with the call
      for (const k in this.ext) t[k] += this.ext[k]; // push from the moving hand
      if (this.held && !(this.act && this.act.n === 'give')) {
        t.jaw = 0.1;
        o.jaw = 0;
      } // when carrying something, the beak opens just enough
    }

    update(dt, time) {
      this.time = time;
      this.think(dt);
      // When the pose changes, the old motion fades out instead of stopping, and the spring target slides over instead of jumping
      const A = this.act,
        tag = this.air ? 'air' : A ? A.n + (A.q ? A.q.k : '') : '',
        fresh = tag !== this.tag;
      this.tag = tag;
      const ease = 1 - Math.exp(-dt * this.soft),
        fade = Math.exp(-dt * 13);
      for (const k in SP) {
        if (fresh) this.r[k] = this.seen[k] - this.o[k];
        this.o[k] += this.r[k];
        this.r[k] *= fade;
        this.seen[k] = this.o[k];
        this.g[k] += (this.t[k] - this.g[k]) * ease;
      }
      const w = this.U.uWet;
      w.value += (this.wet - w.value) * Math.min(1, dt * 1.6);
      for (let left = Math.min(dt, 0.1); left > 1e-6; left -= 0.012) {
        const h = Math.min(0.012, left);
        for (const k in SP) {
          const q = this.brisk || 1;
          this.v[k] += ((this.g[k] - this.x[k]) * SP[k][0] * q * q - this.v[k] * SP[k][1] * q) * h;
          this.x[k] += this.v[k] * h;
        }
      }
      if (this.pace) {
        const g0 = (this.gait * 2) | 0;
        this.gait += (Math.abs(this.pace) * dt) / 0.21;
        if (((this.gait * 2) | 0) !== g0 && this.onstep) this.onstep();
      }
      this.sync();
    }

    sync() {
      const X = (k) => this.x[k] + this.o[k],
        U = this.U,
        L = this.UL,
        q = this.q.setFromEuler(this.e.set(X('pitch'), X('yaw'), X('roll'), 'YXZ'));
      if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w);
      U.uHeadQ.value.set(q.x, q.y, q.z, q.w);
      U.uHeadP.value.set(X('hx'), X('hy'), X('hz'));
      this.head.position.copy(U.uNeck.value).add(U.uHeadP.value);
      this.head.quaternion.copy(q);
      U.uFluff.value = clamp(X('puff'), 0, 1.2) * (1 - 0.7 * U.uWet.value);
      U.uSlick.value = clamp(X('slick'));
      const wk = clamp(X('walk')),
        gc = this.gait % 1,
        sway = Math.sin(gc * PI * 2) * wk;
      this.torso.rotation.set(X('lean'), X('turn'), X('tilt') + sway * 0.055);
      this.feet.rotation.y = X('turn');
      this.torso.position.set(
        this.hip.x,
        this.hip.y + X('up') - 0.085 - 0.12 * X('squat') + Math.abs(sway) * 0.018,
        this.hip.z,
      );
      const hg = clamp(X('hang'), -0.05, 1.05);
      this.flip.rotation.set(PI * hg, PI * hg, 0);
      const c = clamp(X('lid')),
        er = this.er; // a thin line stays visible when the eye is closed
      // birds close the lower lid first, so a happy bird seems to smile
      for (const e of this.eyes) {
        const c2 = c * c;
        e.userData.up.rotation.x = -(1 - c2) * 1.5 - 0.012 - 0.4 * c2;
        e.userData.lo.rotation.x = (1 - c) * 1.5 + 0.012 - 0.44 * c2;
        e.userData.up.scale.setScalar(1 + 0.115 * c2);
        e.userData.lo.scale.setScalar(1 + 0.125 * c2);
        e.userData.up.rotation.z = e.userData.lo.rotation.z = -0.62 * e.userData.s * c2 * smooth(0.6, 0.3, this.up);
        e.scale.set(er, er, er * 0.74);
      } // sleeping chick: the eye line slopes down, so it does not look angry
      const j = clamp(X('jaw'), 0, 0.8);
      this.E.uPupil.value = clamp(X('pupil'), 0.2, 0.74);
      this.E.uGaze.value.set(X('gx'), X('gy'));
      this.jaw.rotation.x = j;
      this.bill.rotation.x = -j * 0.22;
      // Feet: step sideways in turn, wave, or scratch the head
      const f = clamp(X('foot')),
        k = this.wv,
        dir = Math.sign(this.pace || this.dir || 1),
        st = 0.21 * dir;
      if (this.pace) this.dir = dir;
      this.legs.forEach((l, i) => {
        const lead = dir > 0 === (i === 1),
          rel = lead ? (gc < 0.5 ? smooth(0, 0.5, gc) - gc : 1 - gc) : gc < 0.5 ? -gc : smooth(0.5, 1, gc) - gc,
          lift = lead ? (gc < 0.5 ? Math.sin(PI * gc * 2) : 0) : gc >= 0.5 ? Math.sin(PI * (gc - 0.5) * 2) : 0;
        l.position.set((i ? 0.155 : -0.155) + rel * st * wk, lift * 0.075 * wk, 0);
        l.quaternion.identity();
        l.scale.setScalar(1);
      });
      const raise = (l1, m, f, k, sc, gr) => {
        if (f < 0.01 && k < 0.01 && sc < 0.01 && gr < 0.01) return; // m: 1 right, -1 left
        const b = l1.position,
          w2 = Math.min(1, k * 1.6 + sc * 1.4 + gr * 1.3);
        b.x += m * gr * -0.06;
        b.y += gr * 0.97;
        b.z += gr * 0.66;
        b.x += m * (k * (0.03 + 0.14 * Math.sin(this.time * 9.5)) + sc * 0.15);
        b.y += f * 0.16 + k * 0.6 + sc * (1.12 + 0.05 * Math.sin(this.time * 34));
        b.z += f * 0.05 + k * 0.84 + sc * (0.7 + 0.03 * Math.cos(this.time * 34));
        l1.quaternion.setFromUnitVectors(
          UP,
          V(m * 0.155, 0.42, 0.02)
            .sub(b)
            .normalize()
            .lerp(UP, 1 - w2)
            .normalize(),
        );
        const z = 1 - f * 0.25 + k * 0.55 + sc * 0.5 + gr * 0.35;
        l1.scale.set(1 - f * 0.25 + k * 0.4 + sc * 0.15, z, 1 - f * 0.25 + k * 0.4 + sc * 0.15);
      };
      raise(this.legs[1], 1, f, k, clamp(X('scr')), clamp(X('grip')));
      raise(this.legs[0], -1, 0, 0, 0, clamp(X('gripL')));
      {
        const c = this.vine,
          k = c ? c.k : 0;
        this.legs.forEach((l, i) => {
          // Gripping the rope: the grip runs along the rope and the leg points back to the hip
          const g = k > 0.5 ? this.fist : this.open;
          if (l.geometry !== g) l.geometry = g;
          if (k < 0.01) return;
          const m = i ? 1 : -1,
            F = this.feet.worldToLocal(c.feet[i].clone()),
            hip = V(m * 0.155, 0.25, 0.04).sub(F),
            ln = hip.length(),
            u = hip.normalize(),
            ax = this.feet.worldToLocal(c.feet[i].clone().add(c.dir)).sub(F).normalize(),
            y = u.clone().addScaledVector(ax, -u.dot(ax)).normalize(),
            z = V().crossVectors(ax, y),
            q0 = l.quaternion.clone(),
            q = new T.Quaternion()
              .setFromRotationMatrix(new T.Matrix4().makeBasis(ax, y, z))
              .slerp(
                new T.Quaternion()
                  .setFromUnitVectors(y, u)
                  .multiply(new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(ax, y, z))),
                0.75,
              );
          l.position.lerp(F.addScaledVector(u, this.FR), k);
          l.quaternion.copy(q0.slerp(q, k));
          l.scale.set(1, lerp(1, clamp(ln / 0.46, 0.55, 1.5), k), 1);
        });
      }
      if (this.arms[0].visible)
        this.arms.forEach((m, i) => {
          const v = X('stub');
          m.rotation.set(-v * 0.55, 0, (i ? 1 : -1) * v * 1.1);
        }); // uses a stub instead of wingL/R, because an open real wing would reveal the colour too early
      this.feet.visible = this.up > 0.55 && this.x.fly < 0.5;
      L.uWing.value.set(clamp(X('wingL')), clamp(X('wingR')), X('flap'), X('wag'));
      L.uFan.value.set(0.12 + X('fan') * 0.3, clamp(this.x.fly), X('tailUp'));
    }

    // which part of the bird the finger touches
    hit(ray) {
      const ell = (m, r) => {
        const L = ray.clone().applyMatrix4(new T.Matrix4().copy(m).invert()),
          o = L.origin.divide(r),
          d = L.direction.divide(r),
          a = d.dot(d),
          b = o.dot(d),
          k = b * b - a * (o.dot(o) - 1);
        return k < 0 ? null : o.addScaledVector(d, (-b - Math.sqrt(k)) / a);
      };
      const S = this.S,
        h = ell(this.skull.matrixWorld, V(...S.hr).multiplyScalar(1.2));
      if (h) {
        const s = h.x < 0 ? -1 : 1,
          r =
            h.z > 0.74 && h.y < 0.5
              ? 'beak'
              : h.y > 0.5
                ? 'crown'
                : h.z < -0.32
                  ? 'nape'
                  : h.y < -0.42
                    ? 'chin'
                    : h.z < 0.12
                      ? 'ear'
                      : 'cheek';
        return {
          part: 'head',
          r,
          s,
          bind: V(h.x * S.hr[0], h.y * S.hr[1], h.z * S.hr[2]).add(V(...S.hc)),
          world: this.skull.localToWorld(V(h.x * S.hr[0], h.y * S.hr[1], h.z * S.hr[2])),
        };
      }
      const c = V(0, spl(S.y, 0.5), spl(S.z, 0.5)),
        b = ell(
          this.inner.matrixWorld.clone().multiply(new T.Matrix4().makeTranslation(c.x, c.y, c.z)),
          V(spl(S.x, 0.5) * 1.2, lerp(0.5, 0.82, this.up), lerp(0.78, 0.62, this.up)),
        );
      if (!b) return null;
      const p = V(b.x * spl(S.x, 0.5), b.y * 0.7, b.z * 0.5).add(c);
      return {
        part: 'body',
        r: b.y < -0.55 ? 'feet' : b.z > 0.1 ? 'belly' : 'back',
        s: b.x < 0 ? -1 : 1,
        bind: p,
        world: this.inner.localToWorld(p.clone()),
      };
    }
    touch(p, a) {
      this.U.uTouch.value.copy(p || V(0, -9, 0));
      this.U.uTouchA.value = a;
    }
    headWorld(v = V()) {
      return this.skull.getWorldPosition(v);
    }
    // where the beak holds things, in world space
    mouth(v = V(), at = MOUTH) {
      this.beak.updateWorldMatrix(true, false);
      return this.beak.localToWorld(v.copy(at));
    }
    gape(v) {
      return this.mouth(v, GAPE);
    }
    // hold it in the beak, or pass it to the foot
    carry(where, col, r) {
      const m = this.bit;
      if (col) {
        m.material.uniforms.uCol.value.set(col);
        m.userData.r = r;
        m.rotation.set(r * 9, r * 23, r * 5);
        m.scale.setScalar(r);
      }
      m.visible = true;
      if (where === 'foot') {
        this.legs[this.leg].add(m);
        m.position.set(0, -PR, 0);
      } else {
        this.beak.add(m);
        m.position.copy(MOUTH);
      }
    }
    // Foot used this time: nearly always the preferred one. A bird without a preference alternates
    paw() {
      const r = Math.random(),
        k = this.foot === 'L' ? 0 : this.foot === 'R' ? 1 : r < 0.5 ? 0 : 1;
      return this.foot && r < 0.1 ? 1 - k : k;
    }
    // carry something to the player / let go and return the dropped piece
    bring(m) {
      this.held = m;
      this.beak.add(m);
      m.position.copy(MOUTH);
      m.rotation.set(0, 0, 0);
      m.scale.setScalar(1);
      m.visible = true;
    }
    release() {
      const m = this.held;
      this.held = null;
      return m;
    }
    gripAt() {
      const l = this.legs[this.leg];
      l.updateWorldMatrix(true, false);
      return l.localToWorld(V(0, -PR, 0));
    }
    // Find a bend that puts the beak tip exactly on world point p: try several body angles and keep the one that stretches the neck least. abs: head angle in radians relative to the ground
    reach(p, abs, most = 1.12, squat = 0) {
      const w = this.root.worldToLocal(p.clone()),
        hp = V(this.hip.x, this.hip.y - 0.085 - 0.12 * squat, this.hip.z),
        neck = this.U.uNeck.value,
        m = this.skull.position.clone().add(this.beak.position).addScaledVector(MOUTH, this.beak.scale.x),
        v = V(),
        e = new T.Euler(),
        qq = new T.Quaternion();
      let best = null;
      for (let i = 0; i <= 14; i++) {
        const lean = (most * i) / 14,
          pitch = clamp(abs - lean, -0.2, 0.85);
        v.copy(w)
          .sub(hp)
          .applyQuaternion(qq.setFromEuler(e.set(-lean, 0, 0)))
          .sub(this.inner.position)
          .sub(neck)
          .sub(m.clone().applyQuaternion(qq.setFromEuler(e.set(pitch, 0, 0))));
        const c = v.x ** 2 + (v.y + 0.03) ** 2 + (v.z - 0.07) ** 2 + 0.02 * lean * lean;
        if (!best || c < best.c) best = { c, lean, pitch, hx: v.x, hy: v.y, hz: v.z };
      }
      best.hx = clamp(best.hx, -0.22, 0.22);
      best.hy = clamp(best.hy, -0.3, 0.2);
      best.hz = clamp(best.hz, -0.12, 0.32);
      return best;
    }
    // Like reach, but the body and head angles are already known: how far must the head move so the beak touches p
    hook(p, lean, pitch) {
      const v = this.root.worldToLocal(p.clone()).sub(V(this.hip.x, this.hip.y - 0.085, this.hip.z)),
        q = new T.Quaternion(),
        e = new T.Euler();
      v.applyQuaternion(q.setFromEuler(e.set(-lean, 0, 0)))
        .sub(this.inner.position)
        .sub(this.U.uNeck.value)
        .sub(
          this.skull.position
            .clone()
            .add(this.beak.position)
            .addScaledVector(MOUTH, this.beak.scale.x)
            .applyQuaternion(q.setFromEuler(e.set(pitch, 0, 0))),
        );
      return { hx: clamp(v.x, -0.2, 0.2), hy: clamp(v.y, -0.3, 0.24), hz: clamp(v.z, -0.16, 0.34), miss: v };
    }
    beakWorld() {
      return this.skull.localToWorld(V(0, -0.12, 0.46));
    }
    tailWorld() {
      return this.inner.localToWorld(V(0, 0.28, -0.62));
    }
  }
  return { Model, SKINS: Object.keys(RAW), palette, loft, patch, merge, weld, sheet: feT, PR, acts: Object.keys(ACTS) };
})();
