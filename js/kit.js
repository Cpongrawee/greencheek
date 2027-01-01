/* kit.js: modelling tools, image loading, and the one set of lights that every surface in the game shares */
'use strict';
// Some game files did not load: tell the player instead of hanging on the opening screen
const stuck = () => {
  const e = document.getElementById('bootmsg');
  if (e && !document.getElementById('boot').classList.contains('gone')) {
    e.textContent = tr(
      'โหลดเกมไม่สำเร็จ เช็กอินเทอร์เน็ตแล้วเปิดเกมใหม่',
      'The game did not load. Check your internet connection and open it again',
    );
    document.documentElement.dataset.stuck = '1';
  }
};
addEventListener(
  'error',
  (e) => {
    if (e.target && e.target.tagName === 'SCRIPT') stuck();
  },
  true,
);
if (typeof THREE === 'undefined') {
  stuck();
  throw new Error(tr('three.js ไม่ได้โหลด', 'three.js did not load'));
}
const K = (() => {
  const T = THREE,
    PI = Math.PI;
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const C = (h) => new T.Color(h);
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const smooth = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
  const mixC = (a, b, t) => a.clone().lerp(b, t);
  const rng = (seed) => {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  // Matrix from position, rotation and scale
  const M = (p = [0, 0, 0], r = [0, 0, 0], s = 1) =>
    new T.Matrix4().compose(
      V(...p),
      new T.Quaternion().setFromEuler(new T.Euler(...r)),
      Array.isArray(s) ? V(...s) : V(s, s, s),
    );

  // Triangle bag: collects many parts into one mesh to reduce draw calls
  class Bag {
    constructor() {
      this.p = [];
      this.c = [];
      this.s = [];
    }
    tri(a, b, c, ca, cb = ca, cc = ca, sa = 0, sb = sa, sc = sa) {
      this.p.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
      this.c.push(ca.r, ca.g, ca.b, cb.r, cb.g, cb.b, cc.r, cc.g, cc.b);
      this.s.push(sa, sb, sc);
    }
    quad(a, b, c, d, ca, cb = ca, sa = 0, sb = sa) {
      this.tri(a, b, c, ca, ca, cb, sa, sa, sb);
      this.tri(a, c, d, ca, cb, cb, sa, sb, sb);
    }
    geo(g, m, col, jitter = 0, rnd = Math.random) {
      const q = g.index ? g.toNonIndexed() : g,
        P = q.attributes.position,
        a = V(),
        b = V(),
        c = V();
      for (let i = 0; i < P.count; i += 3) {
        a.fromBufferAttribute(P, i);
        b.fromBufferAttribute(P, i + 1);
        c.fromBufferAttribute(P, i + 2);
        if (m) {
          a.applyMatrix4(m);
          b.applyMatrix4(m);
          c.applyMatrix4(m);
        }
        const k = typeof col === 'function' ? col(a, b, c) : col;
        this.tri(a, b, c, jitter ? k.clone().multiplyScalar(1 + (rnd() - 0.5) * jitter) : k);
      }
      return this;
    }
    build() {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
      g.setAttribute('aSway', new T.Float32BufferAttribute(this.s, 1));
      g.computeVertexNormals();
      return g;
    }
  }

  // Tube along points: the radius is a number, or [width, thickness]
  function tube(bag, pts, rad, seg, col, o = {}) {
    const { cap = true, sway = 0 } = o,
      n = pts.length,
      rings = [];
    let side = null;
    for (let i = 0; i < n; i++) {
      const t = pts[Math.min(n - 1, i + 1)]
        .clone()
        .sub(pts[Math.max(0, i - 1)])
        .normalize();
      if (!side)
        side = V()
          .crossVectors(Math.abs(t.y) > 0.92 ? V(0, 0, 1) : V(0, 1, 0), t)
          .normalize();
      else side = side.clone().addScaledVector(t, -side.dot(t)).normalize();
      const up = V().crossVectors(t, side),
        r = Array.isArray(rad[i]) ? rad[i] : [rad[i], rad[i]],
        ring = [];
      for (let k = 0; k < seg; k++) {
        const a = (k / seg) * PI * 2;
        ring.push(
          pts[i]
            .clone()
            .addScaledVector(side, Math.cos(a) * r[0])
            .addScaledVector(up, Math.sin(a) * r[1]),
        );
      }
      rings.push(ring);
    }
    const at = (i) => (typeof col === 'function' ? col(i / (n - 1)) : col);
    for (let i = 0; i < n - 1; i++)
      for (let k = 0; k < seg; k++) {
        const q = (k + 1) % seg;
        bag.quad(
          rings[i][k],
          rings[i][q],
          rings[i + 1][q],
          rings[i + 1][k],
          at(i),
          at(i + 1),
          sway * i,
          sway * (i + 1),
        );
      }
    if (cap)
      for (let k = 0; k < seg; k++) {
        const q = (k + 1) % seg;
        bag.tri(pts[0], rings[0][q], rings[0][k], at(0));
        bag.tri(pts[n - 1], rings[n - 1][k], rings[n - 1][q], at(n - 1), at(n - 1), at(n - 1), sway * (n - 1));
      }
    return bag;
  }

  // Leaf: folded along the middle, drooping under its own weight
  function blade(bag, base, dir, nor, len, wid, o) {
    const {
      seg = 4,
      droop = 0.3,
      fold = 0.3,
      c0,
      c1 = c0,
      sway = 0.08,
      prof = (t) => Math.sin(PI * Math.pow(t, 0.7)),
    } = o;
    const d = dir.clone().normalize(),
      n = nor.clone().addScaledVector(d, -nor.dot(d)).normalize(),
      b = V().crossVectors(d, n);
    let a = null;
    for (let i = 0; i <= seg; i++) {
      const t = i / seg,
        w = wid * Math.max(0, prof(t)),
        m = base.clone().addScaledVector(d, len * t * (1 - 0.12 * t * droop));
      m.y -= droop * len * t * t * 0.55;
      const l = m
          .clone()
          .addScaledVector(b, -w)
          .addScaledVector(n, w * fold),
        r = m
          .clone()
          .addScaledVector(b, w)
          .addScaledVector(n, w * fold);
      const c = mixC(c0, c1, t),
        k = c.clone().multiplyScalar(0.84),
        s = sway * t * t * len;
      if (a) {
        bag.quad(a.l, a.m, m, l, a.c, c, a.s, s);
        bag.quad(a.m, a.r, r, m, a.k, k, a.s, s);
      }
      a = { l, m, r, c, k, s };
    }
  }

  // Tone mapping that keeps colours vivid and only compresses the very bright parts
  T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace(
    'vec3 CustomToneMapping( vec3 color ) { return color; }',
    `vec3 CustomToneMapping( vec3 color ) { color *= toneMappingExposure; float p = max(color.r, max(color.g, color.b)); const float s = .62; if (p < s) return color;
     float d = 1. - s, n = 1. - d * d / (p + d - s); color *= n / p; return mix(vec3(n), color, 1. / (.18 * (p - n) + 1.)); }`,
  );

  // ---------- Image loading ----------
  const jobs = [],
    hub = { bad: [] };
  function pic(url, o = {}) {
    const t = new T.Texture(),
      im = new Image();
    t.colorSpace = o.raw ? T.NoColorSpace : T.SRGBColorSpace;
    t.generateMipmaps = o.mip !== false;
    t.minFilter = o.mip === false ? T.LinearFilter : T.LinearMipmapLinearFilter;
    t.anisotropy = o.aniso || 1;
    if (o.wrap) t.wrapS = t.wrapT = T.RepeatWrapping;
    const go = (left) =>
      new Promise((ok) => {
        im.onload = () => {
          t.image = im;
          t.needsUpdate = true;
          o.then && o.then(t, im);
          ok(true);
        };
        im.onerror = () => {
          if (left) setTimeout(() => go(left - 1).then(ok), 700);
          else {
            hub.bad.push(url);
            ok(false);
          }
        };
        im.src = url + (left < 2 ? '?r=' + left : '');
      });
    t.done = go(2);
    if (!o.lazy) jobs.push(t.done);
    return t;
  }

  // Six-sided surround image: url(side). Shown only when every side has arrived
  const FACES = ['px', 'nx', 'py', 'ny', 'pz', 'nz'];
  function cube(url, o = {}) {
    const t = new T.CubeTexture();
    t.colorSpace = o.raw ? T.NoColorSpace : T.SRGBColorSpace;
    t.generateMipmaps = false;
    t.minFilter = T.LinearFilter;
    t.ok = false;
    const one = (f, left = 2) =>
      new Promise((ok) => {
        const im = new Image(),
          u = url(f);
        im.onload = () => ok(im);
        im.onerror = () => {
          if (left) setTimeout(() => one(f, left - 1).then(ok), 700);
          else {
            hub.bad.push(u);
            ok(null);
          }
        };
        im.src = u + (left < 2 ? '?r=' + left : '');
      });
    t.done = Promise.all(FACES.map((f) => one(f))).then((l) => {
      if (l.some((x) => !x)) return false;
      const n = Math.max(...l.map((i) => i.naturalWidth));
      t.images = l.map((i) => {
        if (i.naturalWidth === n) return i;
        const c = document.createElement('canvas');
        c.width = c.height = n;
        c.getContext('2d').drawImage(i, 0, 0, n, n);
        return c;
      });
      t.needsUpdate = true;
      t.ok = true;
      o.then && o.then(t);
      return true;
    });
    if (!o.lazy) jobs.push(t.done);
    return t;
  }

  // ---------- Ambient light, measured from the greenhouse rendered in Blender: night, dawn, day, dusk ----------
  const SH = [
    [
      [0.0595, 0.0458, 0.0209],
      [-0.0178, -0.0021, 0.0053],
      [-0.0039, -0.0055, 0.0002],
      [0.0078, 0.006, 0.003],
      [-0.0001, 0.0007, -0.0018],
      [-0.01, -0.0068, -0.0019],
      [0.0031, 0.0035, 0.0005],
      [-0.0016, -0.0024, 0.0021],
      [0.0051, 0.007, 0.0005],
    ],
    [
      [0.8248, 1.0154, 0.9898],
      [0.6414, 0.8975, 1.0969],
      [-0.215, -0.0758, 0.0216],
      [0.0647, 0.03, -0.0007],
      [0.0572, 0.006, -0.0449],
      [-0.2311, -0.0977, 0.0259],
      [0.044, 0.0024, -0.0528],
      [-0.0322, 0.0265, 0.0835],
      [-0.1076, -0.1609, -0.2488],
    ],
    [
      [0.6776, 0.9995, 1.3344],
      [0.4143, 0.7781, 1.3378],
      [0.012, -0.0182, -0.0521],
      [-0.0023, -0.0275, -0.0837],
      [-0.1603, -0.1678, -0.2026],
      [-0.1087, -0.1054, -0.0991],
      [-0.0283, -0.0344, -0.0675],
      [0.1016, 0.1296, 0.1862],
      [-0.1163, -0.1317, -0.2311],
    ],
    [
      [0.4073, 0.1969, 0.1936],
      [0.202, 0.1215, 0.2116],
      [-0.1854, -0.0433, 0.0057],
      [0.0033, 0.005, -0.0049],
      [-0.0405, -0.0115, -0.0161],
      [-0.1416, -0.031, 0.0095],
      [0.054, 0.0129, -0.0112],
      [0.0693, 0.0195, 0.0216],
      [-0.0221, -0.0124, -0.0528],
    ],
  ].map((a) => a.map((c) => V(...c)));
  const val = (v) => ({ value: v });
  const LU = {
    uSH: val([...Array(9)].map(() => V())),
    uSunD: val(V(-0.45, 0.65, 0.6).normalize()),
    uSunC: val(C('#ffffff')),
    uRimD: val(V(0.35, 0.45, -0.82).normalize()),
    uRimC: val(C('#ffffff')),
    uPtP: val(V(0, 2, 0)),
    uPtC: val(C(0)),
    uEnv: val(null),
    uShade: val(1),
    uEnvK: val(1),
    uT: val(0),
  };
  // w: weights of the four times of day, k: overall brightness, flat: how much of the garden's blue-green to remove from the light on the bird
  function ambient(w, k = 1, flat = 0.5) {
    const q = V(),
      Y = (v) => v.x * 0.3 + v.y * 0.59 + v.z * 0.11;
    LU.uSH.value.forEach((o, i) => {
      o.set(0, 0, 0);
      w.forEach((x, j) => x && o.addScaledVector(q.copy(SH[j][i]).lerp(V(1, 1, 1).multiplyScalar(Y(q)), flat), x * k));
    });
  }
  const LIGHT = `
#include <packing>
uniform vec3 uSH[9]; uniform vec3 uSunD, uSunC, uRimD, uRimC, uPtP, uPtC; uniform float uShade;
vec3 shIrr(vec3 n){ return max(vec3(0.), uSH[0] + uSH[1] * n.y + uSH[2] * n.z + uSH[3] * n.x + uSH[4] * (n.x * n.y) + uSH[5] * (n.y * n.z) + uSH[6] * (3. * n.z * n.z - 1.) + uSH[7] * (n.x * n.z) + uSH[8] * (n.x * n.x - n.y * n.y)); }
vec3 ptLit(vec3 p, vec3 n, float w){ vec3 d = uPtP - p; float r = dot(d, d); return uPtC * clamp((dot(n, d) * inversesqrt(r) + w) / (1. + w), 0., 1.) / (1. + r * 1.4); }
#if NUM_DIR_LIGHT_SHADOWS > 0
uniform sampler2D directionalShadowMap[NUM_DIR_LIGHT_SHADOWS]; uniform mat4 directionalShadowMatrix[NUM_DIR_LIGHT_SHADOWS];
float shTap(vec2 uv, float z){ return step(z, unpackRGBAToDepth(textureLod(directionalShadowMap[0], uv, 0.))); }
vec2 jitter = vec2(0.);
float shadowAt(vec3 p, vec3 n){
  vec4 c = directionalShadowMatrix[0] * vec4(p + n * .035, 1.); vec3 q = c.xyz / c.w; if (uShade < .5 || q.x < .02 || q.x > .98 || q.y < .02 || q.y > .98 || q.z > 1.) return 1.;
  q.z -= .0015; vec2 sz = vec2(textureSize(directionalShadowMap[0], 0)), uv = q.xy * sz - .5, i = floor(uv), f = uv - i; float s = 0.;
  #ifdef FAST
  return shTap(q.xy + jitter / sz, q.z);
  #else
  float q4 = shTap((i + vec2(-.5)) / sz, q.z) + shTap((i + vec2(2.5, -.5)) / sz, q.z) + shTap((i + vec2(-.5, 2.5)) / sz, q.z) + shTap((i + vec2(2.5)) / sz, q.z); if (q4 < .5 || q4 > 3.5) return q4 * .25;
  for (int y = -1; y < 3; y++) for (int x = -1; x < 3; x++) s += (x < 0 ? 1. - f.x : x > 1 ? f.x : 1.) * (y < 0 ? 1. - f.y : y > 1 ? f.y : 1.) * shTap((i + vec2(x, y) + .5) / sz, q.z); return s / 9.;
  #endif
}
#else
float shadowAt(vec3 p, vec3 n){ return 1.; }
#endif
`;
  const REFL = `
uniform sampler2D uEnv; uniform float uEnvK;
vec3 envAt(vec3 r, float l){ vec3 c = textureLod(uEnv, vec2(atan(r.x, -r.z) * .15915494 + .5, asin(clamp(r.y, -1., 1.)) * .31830989 + .5), l).rgb; return c * c * 9. * uEnvK; }
vec3 aoTint(vec3 a, float o){ return max(vec3(o), ((o * (2.0404 * a - .3324) + (-4.7951 * a + .6417)) * o + (2.7552 * a + .6903)) * o); }
// Soft surface: light wraps around the form, warm shadow edges, gentle reflections
vec3 soft(vec3 alb, vec3 N, vec3 P, float ao, float sh, vec3 wrap, float rough, float spec){
  vec3 E = normalize(cameraPosition - P); float nl = dot(N, uSunD), ne = max(dot(N, E), 0.), fr = pow(1. - ne, 4.); vec3 w = clamp((nl + wrap) / (1. + wrap), 0., 1.);
  vec3 c = alb * (shIrr(N) * aoTint(alb, ao) + uSunC * w * sh * mix(.75, 1., ao) + ptLit(P, N, wrap.x) * ao);
  vec3 H = normalize(E + uSunD); float nh = max(dot(N, H), 0.), a = max(rough * rough, .02), d = a / (nh * nh * (a * a - 1.) + 1.); float F = spec + (1. - spec) * fr * (1. - rough);
  #ifdef GLOSSY
  vec3 rf = envAt(reflect(-E, N), rough * 5.);
#else
  vec3 rf = shIrr(reflect(-E, N));
#endif
  c += F * rf * ao + uSunC * sh * max(nl, 0.) * min(d * d * .08, 6.) * (spec * 6. + .04);
  return c + uRimC * alb * fr * clamp(dot(N, uRimD) * .6 + .5, 0., 1.) * ao;
}
`;
  const OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
  // Soft material for everything in the scene. Colour comes from the vertices (rgb = surface, a = shade in creases) or from an image
  function skin(o = {}) {
    const u = {
      ...T.UniformsUtils.clone(T.UniformsLib.lights),
      ...LU,
      uCol: val(C(o.color || '#ffffff')),
      uMap: val(o.map || null),
      uWrap: val(V(...(o.wrap || [0.25, 0.25, 0.25]))),
      uRS: val(new T.Vector2(o.rough ?? 0.6, o.spec ?? 0.04)),
      uGlow: val(C(o.glow || 0)),
      uAlpha: val(o.alpha ?? 1),
      ...o.uniforms,
    };
    const m = new T.ShaderMaterial({
      lights: true,
      uniforms: u,
      side: o.side || T.FrontSide,
      transparent: !!o.transparent,
      depthWrite: o.depthWrite ?? true,
      vertexColors: false,
      defines: {
        ...(o.map ? { MAPPED: 1 } : {}),
        ...(o.color4 === false ? {} : { TINTED: 1 }),
        ...(o.sway ? { SWAY: 1 } : {}),
        ...((o.rough ?? 0.6) < 0.45 ? { GLOSSY: 1 } : {}),
        ...o.defines,
      },
      vertexShader: `${o.pars || ''}
#ifdef TINTED
attribute vec4 color;
#endif
#ifdef SWAY
attribute float aSway;
#endif
uniform float uT; varying vec3 vP, vN; varying vec4 vC; varying vec2 vUv;
void main(){
  vec3 p = position, n = normal; ${o.vert || ''}
  #ifdef SWAY
  p += vec3(sin(uT * 1.1 + p.z * 1.3 + p.y), 0., cos(uT * .8 + p.x * 1.7) * .6) * aSway * .5;
  #endif
  #ifdef TINTED
  vC = color;
  #else
  vC = vec4(1.);
  #endif
  vUv = uv; vec4 w = modelMatrix * vec4(p, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * n); gl_Position = projectionMatrix * viewMatrix * w;
}`,
      fragmentShader: `${LIGHT}${REFL}
uniform vec3 uCol, uWrap, uGlow; uniform vec2 uRS; uniform sampler2D uMap; uniform float uAlpha, uT; varying vec3 vP, vN; varying vec4 vC; varying vec2 vUv; ${o.fpars || ''}
void main(){
  vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N; vec3 alb = vC.rgb * vC.rgb * uCol; float ao = vC.a, rough = uRS.x, spec = uRS.y;
  #ifdef MAPPED
  alb *= texture2D(uMap, vUv).rgb;
  #endif
  ${o.frag || ''}
  vec3 c = soft(alb, N, vP, ao, shadowAt(vP, N), uWrap, rough, spec) + uGlow; ${o.post || ''}
  gl_FragColor = vec4(c, uAlpha${o.fade ? ' * ' + o.fade : ''});${OUT}}`,
    });
    m.customProgramCacheKey = () =>
      'soft' +
      (o.key || '') +
      (o.map ? 'm' : '') +
      (o.color4 === false ? '' : 'c') +
      (o.sway ? 's' : '') +
      ((o.rough ?? 0.6) < 0.45 ? 'g' : '');
    return m;
  }

  return {
    V,
    C,
    M,
    lerp,
    clamp,
    smooth,
    mixC,
    rng,
    Bag,
    tube,
    blade,
    pic,
    cube,
    jobs,
    hub,
    LU,
    LIGHT,
    REFL,
    OUT,
    ambient,
    skin,
  };
})();
