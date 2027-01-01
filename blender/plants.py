"""plants.py: tropical greenhouse plants, modelled as smooth curved leaves and repeated by reusing the same meshes"""

from lib import *

R = random.Random(7)


def leaf(name, W, L=1.0, rows=40, cols=11, droop=0.35, fold=0.25, wave=0.0, curl=0.0, mat=None, seed=0):
    """General leaf: W(t) is half the width. It grows along +Y and faces +Z"""
    r = np.random.default_rng(seed)
    t = np.linspace(0, 1, rows)[:, None]
    u = np.linspace(-1, 1, cols)[None, :]
    w = np.array([[W(x, s) for s in (-1, 1)] for x in t[:, 0]])
    ww = np.where(u < 0, w[:, :1], w[:, 1:])
    x = u * ww * L
    ph = r.uniform(0, 6, 3)
    a = droop * t**1.4
    y = L * np.cumsum(np.cos(np.gradient(a[:, 0]).cumsum() * 1.0) / rows)[:, None] + 0 * u
    z = -L * droop * t**2 * 0.6 + 0 * u
    z = (
        z
        + np.abs(u) ** 1.3 * ww * L * fold
        - curl * L * np.abs(u) ** 3 * ww
        + wave * L * np.abs(u) ** 1.5 * (np.sin(t * 22 + ph[0] + u) * 0.6 + np.sin(t * 37 + ph[1]) * 0.4)
    )
    return grid_mesh(name, np.stack([x, y, z], -1), mat=mat)


def monstera_leaf(mat, seed=0):
    r = random.Random(seed)
    cuts = [
        (0.24 + i * 0.118 + r.uniform(-0.012, 0.012), 0.5 + 0.3 * math.sin(i * 1.1 + 1) * 0.5 + r.uniform(0, 0.12))
        for i in range(6)
    ]

    def W(t, s):
        base = 0.56 * math.sin(PI * min(1, max(0, t)) ** 0.62) ** 0.72 * (1 - 0.22 * t)
        for c, d in cuts:
            q = c + (0.03 if s > 0 else 0)
            k = math.exp(-(((t - q) / 0.017) ** 2))
            base *= 1 - d * k
        return max(1e-3, base)

    me = leaf(
        f"mon{seed}",
        W,
        rows=150,
        cols=15,
        droop=0.45 + r.random() * 0.25,
        fold=0.16,
        wave=0.012,
        curl=0.12,
        mat=mat,
        seed=seed,
    )
    return me


def banana_leaf(mat, seed=0):
    r = random.Random(seed)
    d = r.uniform(0.6, 1.15)
    return leaf(
        f"ban{seed}",
        lambda t, s: max(1e-3, 0.15 * math.sin(PI * (t * 0.97 + 0.02) ** 0.72) ** 0.5),
        rows=70,
        cols=13,
        droop=d,
        fold=0.5,
        wave=0.007,
        mat=mat,
        seed=seed,
    )


def heart_leaf(mat, seed=0):
    return leaf(
        f"heart{seed}",
        lambda t, s: max(1e-3, 0.46 * (1 - t) ** 0.62 * (t + 0.02) ** 0.16 * 1.12),
        rows=26,
        cols=9,
        droop=0.5,
        fold=0.2,
        wave=0.008,
        curl=0.2,
        mat=mat,
        seed=seed,
    )


def oval_leaf(mat, seed=0, w=0.24):
    return leaf(
        f"oval{seed}{w}",
        lambda t, s: max(1e-3, w * math.sin(PI * (t * 0.98 + 0.01) ** 0.85) ** 0.8),
        rows=26,
        cols=9,
        droop=0.4,
        fold=0.3,
        wave=0.006,
        mat=mat,
        seed=seed,
    )


def join(name, parts, mats):
    """Joins meshes into one: parts = [(mesh, matrix, material index)]"""
    V, F, U, Mi, n = [], [], [], [], 0
    for me, M, mi in parts:
        k = len(me.vertices)
        v = np.empty(k * 3)
        me.vertices.foreach_get("co", v)
        v = v.reshape(-1, 3)
        A = np.array(M)
        V.append(v @ A[:3, :3].T + A[:3, 3])
        for p in me.polygons:
            F.append([i + n for i in p.vertices])
            Mi.append(mi)
        l = me.uv_layers.active
        u = np.zeros((len(me.loops), 2))
        if l:
            l.data.foreach_get("uv", q := np.empty(len(me.loops) * 2))
            u = q.reshape(-1, 2)
        U.append(u)
        n += k
    o = bpy.data.meshes.new(name)
    o.from_pydata(np.concatenate(V).tolist(), [], F)
    uv = o.uv_layers.new(name="uv")
    uv.data.foreach_set("uv", np.concatenate(U).ravel())
    o.polygons.foreach_set("material_index", Mi)
    o.polygons.foreach_set("use_smooth", [True] * len(F))
    for m in mats:
        o.materials.append(m)
    o.update()
    return o


def frame(p, d, n):
    """Matrix that points a leaf along d, facing n"""
    d = Vector(d).normalized()
    n = Vector(n)
    x = d.cross(n)
    if x.length < 1e-4:
        x = d.cross(Vector((1, 0, 0)))
    x.normalize()
    n = x.cross(d)
    return Matrix(((x.x, d.x, n.x, p[0]), (x.y, d.y, n.y, p[1]), (x.z, d.z, n.z, p[2]), (0, 0, 0, 1)))


def frond(name, mat, stem, L=1.5, n=30, w=0.42, lw=0.028, droop=0.75, seed=0, fern=False):
    """Palm or fern frond: a curved stem with leaflets on both sides"""
    r = random.Random(seed)
    P = [
        Vector((0, L * (t - 0.12 * droop * t * t), L * droop * (0.32 * t - 0.85 * t**2.1)))
        for t in np.linspace(0, 1, 24)
    ]
    parts = [(tube(name + "s", P, [0.011 * L * (1 - 0.85 * i / 23) + 0.0015 for i in range(24)], 6, stem), Matrix(), 1)]
    base = [
        leaf(
            f"{name}l{k}",
            lambda t, s: max(1e-4, lw / w * math.sin(PI * (t * 0.96 + 0.03) ** (0.55 if not fern else 0.7))),
            rows=9,
            cols=5,
            droop=0.25 + 0.3 * k,
            fold=0.35,
            mat=mat,
            seed=k,
        )
        for k in range(3)
    ]
    for i in range(n):
        t = 0.1 + 0.89 * i / (n - 1) if fern else 0.2 + 0.79 * i / (n - 1)
        x = t * 23
        j = min(22, int(x))
        p = P[j].lerp(P[j + 1], x - j)
        g = (P[j + 1] - P[j]).normalized()
        ln = w * L * (math.sin(PI * (0.1 + 0.86 * t) ** (0.62 if fern else 0.8)) ** 0.8 + 0.05)
        for s in (-1, 1):
            d = g * (0.42 if fern else 0.72) + Vector(
                (s, 0, -0.12 + r.uniform(-0.06, 0.06) + (0.18 if not fern else 0))
            ) * (0.9 if fern else 0.75)
            parts.append((base[r.randrange(3)], frame(p, d, (0, -0.2, 1)) @ Matrix.Scale(ln, 4), 0))
    return join(name, parts, [mat, stem])


class Garden:
    """Library of leaves in many colours, ready to plant in clumps"""

    def __init__(self, k=1.0):
        G = [("#1c4a26", "#3f8a3a"), ("#2c6a2c", "#6fb24a"), ("#1d4f3c", "#4c9a78"), ("#3b7a2c", "#a3cf57")]
        self.mat = [leaf_mat(f"leaf{i}", a, b) for i, (a, b) in enumerate(G)]
        self.plum = leaf_mat("plum", "#4a1b33", "#a34a6a", back=0.35)
        self.stem = principled("stem", "#4c7a35", 0.6)
        self.wood = principled("trunk", "#6b4d35", 0.85)
        self.mon = [monstera_leaf(self.mat[i % 2], i) for i in range(4)]
        self.ban = [banana_leaf(self.mat[[1, 3, 1, 0][i]], i) for i in range(4)]
        self.hrt = [heart_leaf(self.mat[[1, 3, 0][i]], i) for i in range(3)]
        self.ovl = [oval_leaf(self.mat[[0, 1, 2][i]], i) for i in range(3)]
        self.plm = [oval_leaf(self.plum, 9, 0.2)]
        self.palm = [
            frond(f"palm{i}", self.mat[[1, 0, 3][i]], self.stem, droop=0.6 + i * 0.25, seed=i) for i in range(3)
        ]
        self.fern = [
            frond(
                f"fern{i}",
                self.mat[[3, 1, 2][i]],
                self.stem,
                L=1.0,
                n=34,
                w=0.24,
                lw=0.03,
                droop=0.8 + i * 0.25,
                seed=i + 9,
                fern=True,
            )
            for i in range(3)
        ]

    def stems(self, x, y, z, h, n, pool, size, spread=0.5, up=0.8, face=0.6, thick=0.012):
        for i in range(n):
            a = i / n * 2 * PI + R.uniform(0, 0.8)
            H = h * R.uniform(0.5, 1.05)
            o = h * spread * R.uniform(0.45, 1)
            c, s = math.cos(a), math.sin(a)
            b = Vector((x, y, z))
            tip = Vector((x + c * o, y + s * o, z + H))
            mid = b.lerp(tip, 0.5) + Vector((-c * o * 0.22, -s * o * 0.22, H * 0.12))
            P = spline([b, mid, tip], 10)
            add(tube("st", P, [thick * (1.2 - 0.6 * k / 9) for k in range(10)], 6, self.stem))
            d = Vector((c * face, s * face, -0.15 - R.random() * 0.35)) + (tip - mid).normalized() * 0.25
            add(
                R.choice(pool),
                frame(tip, d, (c * 0.3, s * 0.3 - 0.5, 1)) @ Matrix.Scale(size * R.uniform(0.75, 1.2), 4),
            )

    def monstera(self, x, y, z, h=1.4, n=13, size=0.5):
        self.stems(x, y, z, h, n, self.mon, size)

    def bush(self, x, y, z, h=0.8, n=26, size=0.22, plum=False):
        self.stems(x, y, z, h, n, self.plm if plum else self.ovl, size, 0.55, thick=0.006)

    def banana(self, x, y, z, h=2.4, n=8):
        for i in range(n):
            a = i / n * 2 * PI + R.uniform(0, 0.7)
            u = R.uniform(0.9, 1.7)
            d = Vector((math.cos(a) * 0.5, math.sin(a) * 0.5, u)).normalized()
            b = Vector((x, y, z))
            L = h * R.uniform(0.75, 1.1)
            s = b + d * L * 0.42
            add(tube("bs", [b, b.lerp(s, 0.5), s], [0.035, 0.024, 0.014], 8, self.stem))
            add(R.choice(self.ban), frame(s, d, (-d.x, -d.y - 0.4, 0.6)) @ Matrix.Scale(L * 0.72, 4))

    def palmtree(self, x, y, z, h=2.2, n=13, size=1.0):
        if h > 0.4:
            add(
                tube(
                    "pt",
                    spline([(x, y, z), (x + 0.05, y, z + h * 0.5), (x, y, z + h)], 10),
                    [0.06, 0.055, 0.05, 0.05, 0.048, 0.047, 0.046, 0.046, 0.05, 0.055],
                    10,
                    self.wood,
                )
            )
        for i in range(n):
            a = i / n * 2 * PI * 1.62 + R.random() * 0.4
            e = R.uniform(0.15, 1.15)
            add(
                R.choice(self.palm),
                frame((x, y, z + h), (math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e)), (0, 0, 1))
                @ Matrix.Scale(size * R.uniform(0.7, 1.1), 4),
            )

    def ferns(self, x, y, z, n=20, size=0.7, up=0.7):
        for i in range(n):
            a = i / n * 2 * PI * 2.4 + R.random() * 0.5
            e = R.uniform(0.1, up * 1.6)
            add(
                R.choice(self.fern),
                frame((x, y, z), (math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e)), (0, 0, 1))
                @ Matrix.Scale(size * R.uniform(0.6, 1.1), 4),
            )

    def vine(self, x, y, z, L=1.4, size=0.13, dens=0.055):
        n = max(6, int(L / dens))
        ph = R.uniform(0, 6)
        P = [
            Vector((x + math.sin(i * 0.35 + ph) * 0.035, y + math.cos(i * 0.27 + ph) * 0.03, z - L * i / n))
            for i in range(n + 1)
        ]
        add(tube("vn", P, [0.004] * (n + 1), 5, self.stem))
        for i, p in enumerate(P[1:]):
            a = i * 2.4 + R.random()
            d = Vector((math.cos(a) * 0.8, math.sin(a) * 0.8, -0.75))
            add(
                R.choice(self.hrt),
                frame(p, d, (math.cos(a) * 0.6, math.sin(a) * 0.6 - 0.4, 0.7))
                @ Matrix.Scale(size * R.uniform(0.65, 1.15) * (1 - 0.35 * i / n), 4),
            )
