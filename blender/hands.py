import os

HERE = os.path.dirname(os.path.abspath(__file__)).replace("\\", "/")
"""hands.py: three human hands (open palm, pointing finger, holding the syringe) and the feeding syringe   python hands.py [palm finger grip] [draft]
   Sculpted in real proportions. Skin, folds and veins are painted into two images per hand: colour (img/hand-*.webp) and surface direction (img/hand-*-n.webp),
   so the model stays light but shows the detail of real skin"""
import sys, time

ARG = [a for a in sys.argv[1:]]
DRAFT = "draft" in ARG
WANT = [a for a in ARG if a != "draft"] or ["palm", "finger", "grip"]
sys.argv = ["hands", "-"]
src = open(HERE + "/props.py", encoding="utf-8").read()
exec(src[: src.index("# ---------- three perches")])
PARTS.clear()
exec(src[src.index("SK, SD, SL, PK") : src.index("if want('finger'):")])
UVS.add("skin")
from PIL import Image
from scipy.ndimage import distance_transform_edt

A3 = lambda *a: np.array(a, np.float32)
unit = lambda v: np.asarray(v, float) / (np.linalg.norm(v) + 1e-9)


def ecap(P, a, b, ra, rb, wide, k):
    """Rod with an oval section: wide is the wide direction, k is width over thickness"""
    w = A3(*unit(wide))
    s = (P @ w)[..., None] * w
    Q = P + s * (1 / k - 1)
    f = lambda p: np.array(p, np.float32) + w * float(np.dot(p, w)) * (1 / k - 1)
    return cone(Q, f(a), f(b), ra, rb)


class Finger:
    """One finger: pts = [base, middle joint, last joint, tip], r radius at the base, dor = direction of the back of the finger (the nail)"""

    def __init__(s, pts, r, dor=None, thumb=False):
        s.p = [np.array(p, float) for p in pts]
        s.r = r
        s.thumb = thumb
        s.ax = [unit(s.p[i + 1] - s.p[i]) for i in range(3)]
        n = np.cross(s.ax[0], s.ax[2])
        s.dor = []
        for i in range(3):
            d = np.array(dor, float) if dor is not None else np.cross(np.cross(s.ax[0], s.ax[2]), s.ax[i]) * -1
            d = d - s.ax[i] * (d @ s.ax[i])
            s.dor.append(unit(d))
        K = (
            [(0, 1.10), (0.45, 0.97), (1, 1.03), (1.5, 0.90), (2, 0.93), (2.45, 0.90), (2.86, 0.80)]
            if not thumb
            else [(0, 1.16), (0.5, 1.02), (1, 1.10), (1.5, 0.98), (2, 1.0), (2.4, 1.02), (2.84, 0.84)]
        )
        s.c = [
            (s.p[int(min(2, t))] + (s.p[int(min(2, t)) + 1] - s.p[int(min(2, t))]) * (t - int(min(2, t))), r * m)
            for t, m in K
        ]

    def f(s, P):
        d = None
        for (a, ra), (b, rb) in zip(s.c, s.c[1:]):
            e = cone(P, a, b, ra, rb)
            d = e if d is None else smin(d, e, 0.018)
        q = s.p[2] + (s.p[3] - s.p[2]) * 0.52 - s.dor[2] * s.r * 0.16
        d = smin(
            d, cone(P, q - s.ax[2] * s.r * 0.35, q + s.ax[2] * s.r * 0.50, s.r * 0.84, s.r * 0.74), 0.03
        )  # fingertip pad
        for j, m in ((1, 0.20), (2, 0.12)):
            d = smin(
                d, cone(P, s.p[j] + s.dor[j - 1] * s.r * m, s.p[j] + s.dor[j] * s.r * m, s.r * 0.86, s.r * 0.84), 0.03
            )  # knuckles rise slightly at the back
        return d

    def lines(s, P):
        """Folds: returns (depth, redness)"""
        h = np.zeros(len(P), np.float32)
        for j, pal, bk in (
            (0, [(0.30, 0.9), (0.40, 0.6)], []),
            (1, [(-0.10, 1), (0.10, 0.8)], [(-0.42, 0.5), (-0.20, 0.8), (0.02, 1), (0.24, 0.7), (0.44, 0.4)]),
            (2, [(0, 1)], [(-0.22, 0.6), (0, 0.8), (0.20, 0.5)]),
        ):
            a = unit(s.ax[min(2, j)] + (s.ax[j - 1] if j else s.ax[0]))
            dd = unit(s.dor[min(2, j)] + (s.dor[j - 1] if j else s.dor[0]))
            q = P - A3(*s.p[j])
            t = q @ A3(*a)
            v = q - t[:, None] * A3(*a)
            rr = np.linalg.norm(v, axis=1) + 1e-6
            up = (v @ A3(*dd)) / rr
            near = np.exp(-(np.maximum(0, rr - s.r * 1.25) ** 2) / 0.0016)
            sw = (
                0.10 * s.r * np.sin(np.arctan2(v @ A3(*np.cross(a, dd)), v @ A3(*dd)) * 3 + j)
            )  # folds are never perfectly straight
            for o, w in pal:
                h += (
                    w
                    * np.exp(-(((t - o * s.r + sw * 0.5) / (0.055 * s.r + 0.0035)) ** 2))
                    * np.clip((0.35 - up) * 1.7, 0, 1)
                    * near
                )
            for o, w in bk:
                h += (
                    0.40
                    * w
                    * np.exp(
                        -(
                            (
                                (t - o * s.r + (1 - up) * 0.35 * s.r * np.sign(o + 0.001) * 0.4 + sw * 0.4)
                                / (0.050 * s.r + 0.003)
                            )
                            ** 2
                        )
                    )
                    * np.clip((up - 0.30) * 1.8, 0, 1)
                    * near
                )
        return h

    def red(s, P):  # knuckles and fingertips are pinker
        g = lambda c, k: np.exp(-((np.linalg.norm(P - A3(*c), axis=1) / k) ** 2))
        return (
            0.55 * g(s.p[1] + s.dor[1] * s.r * 0.7, s.r * 1.25)
            + 0.42 * g(s.p[2] + s.dor[2] * s.r * 0.7, s.r * 1.1)
            + 0.85 * g(s.p[3] - s.dor[2] * s.r * 0.4, s.r * 1.6)
        )

    def nail(s, g, bend=None):
        """Nail that fits the flesh: cast down onto the skin, then raise the rounded edge. With a half moon and a white tip"""
        f = s.f
        a, n = s.ax[2], s.dor[2]
        x = np.cross(a, n)
        w, L = s.r * (0.60 if not s.thumb else 0.66), s.r * (1.02 if not s.thumb else 1.16)
        c = s.p[3] - a * s.r * (0.30 if not s.thumb else 0.36)
        R, C = 26, 19
        U, V = np.meshgrid(np.linspace(-1, 1, C), np.linspace(-1, 1, R))
        prof = np.where(V > 0, (1 - np.abs(V) ** 3.2 * 0.62), (1 - np.abs(V) ** 4 * 0.30))
        X = U * w * prof
        Y = V * L * 0.56 - U * U * L * 0.10 * np.where(V > 0, 1.5, 0.5)
        O = (c + X[..., None] * x + Y[..., None] * a + n * s.r * 1.9).reshape(-1, 3).astype(np.float32)
        D = -A3(*n)
        t = np.zeros(len(O), np.float32)
        for _ in range(26):
            t += np.clip(f(O + t[:, None] * D), -0.05, 0.3) * 0.85
        t = np.minimum(t, s.r * 1.9 + s.r * 0.55)
        H = O + t[:, None] * D
        e = np.maximum(np.abs(U), np.abs(V)).ravel()
        lift = 0.0105 * np.clip((1 - e) / 0.16, 0, 1) ** 0.5 - 0.010 * (e > 0.985)
        q = H - lift[:, None] * D
        v = V.ravel()
        u = U.ravel()
        base = mixc("#e6a08e", "#efb9a6", np.clip(v * 0.5 + 0.5, 0, 1))
        lun = np.clip(1 - ((u / 0.62) ** 2 + ((v + 0.98) / 0.46) ** 2), 0, 1) ** 0.5
        base = base * (1 - 0.40 * lun[:, None]) + lin("#fbe9e0") * 0.40 * lun[:, None]
        free = np.clip((v - 0.80 + 0.05 * u * u) / 0.06, 0, 1)[:, None]
        base = base * (1 - free) + lin("#fdf3ea") * free
        edge = np.clip((e - 0.90) / 0.10, 0, 1)[:, None]
        base = base * (1 - 0.30 * edge)
        F = quads(R, C)
        nn = np.cross(q[F[0][1]] - q[F[0][0]], q[F[0][2]] - q[F[0][0]])
        F = F if nn @ n > 0 else F[:, ::-1]
        put(g, "nail", (q.astype(float), F, np.zeros((len(q), 2))), base, bend)
        s.nf = (c, a, n, x, w, L)

    def bed(s, P):  # groove around the nail
        c, a, n, x, w, L = s.nf
        q = P - A3(*c)
        X, Y, Z = q @ A3(*x) / w, q @ A3(*a) / (L * 0.56), q @ A3(*n)
        e = np.maximum(np.abs(X), np.where(Y > 0, 0, np.abs(Y)))
        return np.exp(-(((e - 1.06) / 0.07) ** 2)) * (Z > 0) * (Y < 1.0) * (Y > -1.35) * (np.abs(X) < 1.4)


def noise3(P, s, seed=0):
    """Pattern without repeats, from sines in many directions"""
    r = np.random.default_rng(seed)
    o = 0
    for _ in range(7):
        d = unit(r.normal(size=3)) * s * r.uniform(0.6, 1.5)
        o = o + np.sin(
            P @ A3(*d) + r.uniform(0, 6) + 1.3 * np.sin(P @ A3(*(unit(r.normal(size=3)) * s * 0.7)) + r.uniform(0, 6))
        )
    return o / 7


def bakehand(g, f, F, lo, hi, tri, creases=(), veins=(), pal=None, size=1024, back=1.0, bend=None):
    """Form -> light mesh + colour and direction images.  pal = palm direction, creases = palm lines, veins = veins on the back"""
    t0 = time.time()
    V, T, _ = solid(f, lo, hi, 0.024 if DRAFT else 0.0175, tri)
    me = bpy.data.meshes.new(g)
    me.from_pydata(V.tolist(), [], T.tolist())
    o = add(me)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(68), island_margin=0.006, area_weight=0.3)
    bpy.ops.object.mode_set(mode="OBJECT")
    uv = np.empty(len(me.loops) * 2)
    me.uv_layers.active.data.foreach_get("uv", uv)
    uv = uv.reshape(-1, 2)
    vi = np.empty(len(me.loops), int)
    me.loops.foreach_get("vertex_index", vi)
    bpy.data.objects.remove(o)
    key, inv = np.unique(
        np.concatenate([vi[:, None], np.round(uv * 65535).astype(int)], 1), axis=0, return_inverse=True
    )
    inv = inv.ravel()
    V2 = V[key[:, 0]]
    U2 = key[:, 1:] / 65535.0
    T2 = inv.reshape(-1, 3)
    put(g, "skin", (V2, T2, U2), "#ffffff", bend)
    N = 512 if DRAFT else size
    pos = np.zeros((N, N, 3), np.float32)
    hit = np.zeros((N, N), bool)
    S = U2 * N - 0.5  # position map: every pixel knows where on the hand it is
    for a, b, c in T2:
        A, B, C = S[a], S[b], S[c]
        x0, y0 = np.floor(np.minimum(np.minimum(A, B), C)).astype(int)
        x1, y1 = np.ceil(np.maximum(np.maximum(A, B), C)).astype(int)
        x0, y0, x1, y1 = max(0, x0), max(0, y0), min(N - 1, x1), min(N - 1, y1)
        de = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0])
        if abs(de) < 1e-9:
            continue
        X, Y = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1))
        w1 = ((X - A[0]) * (C[1] - A[1]) - (Y - A[1]) * (C[0] - A[0])) / de
        w2 = ((B[0] - A[0]) * (Y - A[1]) - (B[1] - A[1]) * (X - A[0])) / de
        m = (w1 >= -0.02) & (w2 >= -0.02) & (w1 + w2 <= 1.02)
        if m.any():
            w1, w2 = w1[m][:, None], w2[m][:, None]
            pos[Y[m], X[m]] = V2[a] * (1 - w1 - w2) + V2[b] * w1 + V2[c] * w2
            hit[Y[m], X[m]] = True
    P = pos[hit]
    E = A3(1, -1, -1), A3(-1, -1, 1), A3(-1, 1, -1), A3(1, 1, 1)
    fb = lambda P: np.concatenate([f(P[i : i + 60000]) for i in range(0, len(P), 60000)])
    grad = lambda q, h, P: (lambda G: G / (np.linalg.norm(G, axis=1, keepdims=True) + 1e-9))(
        sum(e * q(P + e * h)[:, None] for e in E)
    )
    for _ in range(2):
        P = P - fb(P)[:, None] * grad(fb, 0.004, P)
    n0 = grad(fb, 0.006, P)
    palm = np.clip((n0 @ A3(*unit(pal))) * 1.6 + 0.2, 0, 1) if pal is not None else np.zeros(len(P))

    def crease(P):
        h = np.zeros(len(P), np.float32)
        for pts, w in creases:
            q = cat(pts, np.linspace(0, 1, 40))
            d = np.min(
                np.stack(
                    [
                        np.linalg.norm(
                            P
                            - A3(
                                *(
                                    a
                                    + (b - a)
                                    * np.clip(((P - A3(*a)) @ A3(*(b - a))) / ((b - a) @ (b - a) + 1e-9), 0, 1)[:, None]
                                )
                            ),
                            axis=1,
                        )
                        if False
                        else np.linalg.norm(
                            np.cross(P - A3(*a), A3(*unit(b - a))) if False else P - A3(*((a + b) / 2)), axis=1
                        )
                        for a, b in zip(q, q[1:])
                    ]
                ),
                0,
            )
            h += w * np.exp(-((d / 0.017) ** 2))
        return h

    fine = lambda P: 0.0011 * noise3(P, 95, 3) + 0.0008 * noise3(P, 170, 4) - 0.0016 * np.abs(noise3(P, 60, 5)) ** 0.5
    vein = lambda P: (
        sum(
            np.exp(
                -(
                    (
                        np.min(np.stack([np.linalg.norm(P - A3(*q), axis=1) for q in cat(v, np.linspace(0, 1, 26))]), 0)
                        / 0.034
                    )
                    ** 2
                )
            )
            for v in veins
        )
        if veins
        else np.zeros(len(P))
    )
    ln = lambda P: np.clip(sum(q.lines(P) for q in F) + crease(P), 0, 1.3)
    bed = lambda P: sum(q.bed(P) for q in F if hasattr(q, "nf")) if any(hasattr(q, "nf") for q in F) else 0
    full = lambda P: fb(P) + 0.0092 * ln(P) - fine(P) - 0.0075 * back * vein(P) + 0.006 * bed(P)
    n = grad(full, 0.0030, P)
    l, r, b_, ve = ln(P), np.clip(sum(q.red(P) for q in F), 0, 1.1), bed(P), vein(P)
    mot = noise3(P, 9, 8) * 0.5 + noise3(P, 21, 9) * 0.5
    base = lin("#dba482")[None] * (1 - palm[:, None] * 0.60) + lin("#f0c3a4")[None] * palm[:, None] * 0.60
    k = lambda w, c: np.clip(w, 0, 1)[:, None] * lin(c)[None]
    mixin = lambda B, w, c: B * (1 - np.clip(w, 0, 1)[:, None]) + k(w, c)
    base = mixin(base, r * 0.42, "#e58f78")
    base = mixin(base, np.clip(mot, 0, 1) * 0.16, "#e39a80")
    base = mixin(base, np.clip(-mot, 0, 1) * 0.12, "#d9ab86")
    base = mixin(base, ve * 0.20 * back, "#a9a08c")
    base = mixin(base, l * 0.46, "#a95f4a")
    base = mixin(base, b_ * 0.35, "#c47a66") * (1 + 0.035 * noise3(P, 130, 11))[:, None]
    sr = lambda a: np.where(a <= 0.0031308, a * 12.92, 1.055 * np.clip(a, 0, 1) ** (1 / 2.4) - 0.055)
    idx = distance_transform_edt(~hit, return_distances=False, return_indices=True)
    for nm, dat, q in (("", sr(np.clip(base, 0, 1)), 90), ("-n", n * 0.5 + 0.5, 94)):
        im = np.zeros((N, N, 3), np.float32)
        im[hit] = dat
        im = im[idx[0], idx[1]]
        Image.fromarray((np.clip(im[::-1], 0, 1) * 255 + 0.5).astype(np.uint8)).save(
            f"{HERE}/out/hand-{g}{nm}.webp", quality=q, method=5
        )
    print(
        g,
        len(V2),
        "vertices",
        len(T2),
        "faces, image filled",
        round(hit.mean() * 100),
        "%",
        round(time.time() - t0),
        "s",
        flush=True,
    )


def palmblock(P, W, arm, M, wide, pal, sc=1.0, thenar=None, hypo=None, hollow=None):
    """Palm: four palm bones, a flat wrist, and the pads of the thumb and little finger"""
    W = np.array(W, float)
    wide = unit(wide)
    d = ecap(P, W, arm, 0.205 * sc, 0.215 * sc, wide, 1.36)
    off = (0.24, 0.08, -0.08, -0.22)
    for m, o in zip(M, off):
        m = np.array(m, float)
        d = smin(d, cone(P, W + wide * o * sc + (m - W) * 0.16, m, 0.165 * sc, 0.145 * sc), 0.10 * sc)
    for a, b in zip(M, M[1:]):
        d = smin(
            d,
            cone(
                P,
                np.array(a, float) - unit(np.array(a) - W) * 0.10,
                np.array(b, float) - unit(np.array(b) - W) * 0.10,
                0.125 * sc,
                0.125 * sc,
            ),
            0.07 * sc,
        )
    for q in (thenar, hypo):
        if q:
            d = smin(d, cone(P, *q), 0.13 * sc)
    if hollow:
        d = smax(d, -ell(P, *hollow), 0.10)
    return d


exec(open(HERE + "/hands_pose.py", encoding="utf-8").read())
