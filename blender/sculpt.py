import os

HERE = os.path.dirname(os.path.abspath(__file__)).replace("\\", "/")
"""sculpt.py: models smooth surfaces (curved tubes, turned shapes, blended forms), lets Blender bake the shade in creases, and exports one file for the game
   Same axes as the game: x right, y up, z towards the player"""
import sys, base64, json

sys.path.insert(0, HERE)
from lib import *
from skimage.measure import marching_cubes

R = np.random.default_rng(21)
PARTS = []  # (group, material, V, F, C, UV, S)
lin = lambda h: np.array(hexc(h)[:3])
mixc = lambda a, b, t: lin(a) * (1 - np.asarray(t)[..., None]) + lin(b) * np.asarray(t)[..., None]


def cat(P, u):
    """Catmull-Rom curve whose ends do not curl"""
    P = np.array(P, float)
    n = len(P) - 1
    Q = np.concatenate([[2 * P[0] - P[1]], P, [2 * P[-1] - P[-2]]])
    x = np.clip(np.asarray(u, float), 0, 1) * n
    i = np.minimum(n - 1, x.astype(int))
    t = (x - i).reshape((-1,) + (1,) * (P.ndim - 1))
    a, b, c, d = Q[i], Q[i + 1], Q[i + 2], Q[i + 3]
    return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t**3)


def quads(r, c):
    i = np.arange((r - 1) * c).reshape(r - 1, c)[:, :-1].ravel()
    return np.concatenate([np.stack([i, i + 1, i + c + 1], -1), np.stack([i, i + c + 1, i + c], -1)])


def loft(pts, rad, seg=16, rows=40, tile=None, bump=None, ends=True, line=False):
    """Smooth tube. Radius = a number or (width, thickness). Both ends are rounded. uv = (around, along)"""
    u = np.linspace(0, 1, rows)
    P = np.array(pts, float)
    P = np.stack([np.interp(u, np.linspace(0, 1, len(P)), P[:, k]) for k in range(3)], -1) if line else cat(P, u)
    r = np.array([(a, a) if np.isscalar(a) else a for a in rad], float)
    r = np.maximum(cat(r, u), 0.0005)
    L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
    if ends:  # close the ends with half circles
        for d, k in ((L, 0), (L[-1] - L, -1)):
            q = r[k].mean() * (1 if ends is True else ends)
            s = np.sqrt(np.clip(1 - np.clip(1 - d / max(q, 1e-6), 0, 1) ** 2, 0, 1))
            r = r * np.maximum(s, 0.02)[:, None]
    T = np.gradient(P, axis=0)
    T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-9
    side = np.cross([0, 0, 1.0] if abs(T[0][1]) > 0.92 else [0, 1.0, 0], T[0])
    side /= np.linalg.norm(side)
    V, a = [], np.linspace(0, 2 * PI, seg + 1)
    for i in range(rows):
        side = side - T[i] * side.dot(T[i])
        side /= np.linalg.norm(side)
        up = np.cross(T[i], side)
        b = 1 if bump is None else (1 + bump(a, L[i]))[:, None]
        V.append(P[i] + (side * np.cos(a)[:, None] * r[i, 0] + up * np.sin(a)[:, None] * r[i, 1]) * b)
    V = np.array(V)
    V[:, -1] = V[:, 0]
    ta, tl = tile or (1, 1)
    UV = np.stack(np.broadcast_arrays((a / (2 * PI) * ta)[None], (L / tl)[:, None]), -1)
    return V.reshape(-1, 3), quads(rows, seg + 1), UV.reshape(-1, 2)


def lathe(prof, seg=48, rows=60, at=(0, 0, 0), tilt=None, line=False, flute=None):
    """Shape turned around the y axis from a profile [(radius, height)]"""
    u = np.linspace(0, 1, rows)
    P = np.array(prof, float)
    P = np.stack([np.interp(u, np.linspace(0, 1, len(P)), P[:, k]) for k in (0, 1)], -1) if line else cat(P, u)
    P[:, 0] = np.maximum(P[:, 0], 0.0005)
    a = np.linspace(0, 2 * PI, seg + 1)
    f = 1 if flute is None else flute(a)[None]
    V = np.stack([P[:, 0:1] * np.sin(a) * f, np.repeat(P[:, 1:2], seg + 1, 1), P[:, 0:1] * np.cos(a) * f], -1)
    V[:, -1] = V[:, 0]
    V = V.reshape(-1, 3)
    if tilt is not None:
        V = V @ np.array(Euler(tilt).to_matrix()).T
    F = quads(rows, seg + 1)
    return V + np.array(at, float), F, np.stack(np.broadcast_arrays(a[None] / (2 * PI), u[:, None]), -1).reshape(-1, 2)


def rbox(half, r, at=(0, 0, 0), rot=(0, 0, 0), n=7):
    """Box with rounded edges"""
    g = np.sin(np.linspace(-1, 1, n) * PI / 2 * 0.999)
    A, B = np.meshgrid(g, g, indexing="ij")
    o = np.ones_like(A)
    V, F = [], []
    h = np.array(half, float)
    for ax in range(3):
        for s in (-1, 1):
            q = [None] * 3
            q[ax] = s * o
            q[(ax + 1) % 3] = A
            q[(ax + 2) % 3] = B
            v = np.stack(q, -1).reshape(-1, 3)
            f = quads(n, n)
            F.append((f if s < 0 else f[:, ::-1]) + len(V) * n * n)
            V.append(v)
    q = np.concatenate(V) * h
    i = np.maximum(h - r, 1e-4)
    c = np.clip(q, -i, i)
    d = q - c
    d = np.where(np.linalg.norm(d, axis=1, keepdims=True) < 1e-9, 1e-9, d)
    v = c + r * d / np.linalg.norm(d, axis=1, keepdims=True)
    m = np.array(Euler(rot).to_matrix())
    return v @ m.T + np.array(at, float), np.concatenate(F), v[:, :2]


def ball(r, at=(0, 0, 0), seg=24, rows=16):
    r = np.array(r if hasattr(r, "__len__") else (r, r, r), float)
    th = np.linspace(0, PI, rows)[:, None]
    a = np.linspace(0, 2 * PI, seg + 1)[None]
    V = np.stack([np.sin(th) * np.sin(a), -np.cos(th) + 0 * a, np.sin(th) * np.cos(a)], -1).reshape(-1, 3) * r
    return V + np.array(at, float), quads(rows, seg + 1), np.zeros((len(V), 2))


def torus(R0, r, at=(0, 0, 0), rot=(0, 0, 0), seg=64, sec=14, bump=None):
    a = np.linspace(0, 2 * PI, seg + 1)[:, None]
    b = np.linspace(0, 2 * PI, sec + 1)[None]
    q = r * (1 if bump is None else 1 + bump(a, b))
    V = np.stack(
        [(R0 + q * np.cos(b)) * np.sin(a), q * np.sin(b) + 0 * a, (R0 + q * np.cos(b)) * np.cos(a)], -1
    ).reshape(-1, 3)
    m = np.array(Euler(rot).to_matrix())
    return (
        V @ m.T + np.array(at, float),
        quads(seg + 1, sec + 1)[:, ::-1],
        np.stack(np.broadcast_arrays(b / (2 * PI), a * R0 * 1.6), -1).reshape(-1, 2),
    )


def leaf(base, d, n, L, w=0.24, droop=0.4, fold=0.3, rows=12, cols=5, prof=None, wave=0.012):
    """Curved leaf facing n"""
    t = np.linspace(0, 1, rows)[:, None]
    u = np.linspace(-1, 1, cols)[None]
    W = prof(t) if prof else w * np.sin(PI * (t * 0.98 + 0.01) ** 0.85) ** 0.8
    x = u * W
    z = -droop * t * t * 0.6 + np.abs(u) ** 1.3 * W * fold + wave * np.abs(u) * np.sin(t * 17)
    y = t * (1 - 0.1 * droop * t) + 0 * u
    d = np.array(d, float)
    d /= np.linalg.norm(d)
    n = np.array(n, float)
    sx = np.cross(d, n)
    sx /= np.linalg.norm(sx)
    n = np.cross(sx, d)
    V = np.array(base, float) + L * (x[..., None] * sx + y[..., None] * d + z[..., None] * n)
    return V.reshape(-1, 3), quads(rows, cols), np.stack(np.broadcast_arrays(u * 0.5 + 0.5, t), -1).reshape(-1, 2)


def put(group, mat, g, col, sway=None):
    """Stores a part: col is one colour, or a function of the point"""
    V, F, U = g
    C = (
        np.broadcast_to(lin(col), V.shape).copy()
        if isinstance(col, str)
        else np.asarray(col(V) if callable(col) else col, float)
    )
    PARTS.append(
        [
            group,
            mat,
            V,
            F,
            C,
            U,
            np.zeros(len(V)) if sway is None else np.asarray(sway(V) if callable(sway) else sway, float),
        ]
    )


# ---------- blended forms ----------
def cone(P, a, b, ra, rb, flat=None):
    a, b = np.array(a, float), np.array(b, float)
    d = b - a
    t = np.clip(((P - a) @ d) / (d @ d + 1e-9), 0, 1)
    q = P - (a + t[..., None] * d)
    if flat is not None:
        q = q / np.array(flat)
    return np.linalg.norm(q, axis=-1) - (ra + (rb - ra) * t)


def ell(P, c, r):
    q = (P - np.array(c, float)) / np.array(r, float)
    k = np.linalg.norm(q, axis=-1)
    return (
        (k - 1) * min(r) if False else k * (k - 1) / np.maximum(np.linalg.norm(q / np.array(r, float), axis=-1), 1e-6)
    )


def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


def smax(a, b, k):
    return -smin(-a, -b, k)


def chain(P, pts, rad, k=0.03, flat=None):
    d = None
    for i in range(len(pts) - 1):
        e = cone(P, pts[i], pts[i + 1], rad[i], rad[i + 1], flat)
        d = e if d is None else smin(d, e, k)
    return d


def solid(f, lo, hi, h, target):
    """Surface of form f, then reduced in Blender"""
    ax = [np.arange(lo[i], hi[i], h) for i in range(3)]
    G = np.stack(np.meshgrid(*ax, indexing="ij"), -1).astype(np.float32)
    D = np.concatenate([f(G[i : i + 24]) for i in range(0, len(G), 24)])
    V, F, _, _ = marching_cubes(D, 0, spacing=(h, h, h))
    V = V + np.array(lo)
    me = bpy.data.meshes.new("s")
    me.from_pydata(V.tolist(), [], F.tolist())
    o = add(me)
    o.data.update()
    for _ in range(1):
        m = o.modifiers.new("s", "SMOOTH")
        m.factor = 0.5
        m.iterations = 4
    m = o.modifiers.new("d", "DECIMATE")
    m.ratio = min(1, target / len(F))
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get())
    q = e.to_mesh()
    q.calc_loop_triangles()
    v = np.empty(len(q.vertices) * 3)
    q.vertices.foreach_get("co", v)
    t = np.empty(len(q.loop_triangles) * 3, int)
    q.loop_triangles.foreach_get("vertices", t)
    v = v.reshape(-1, 3)
    t = t.reshape(-1, 3)
    e.to_mesh_clear()
    bpy.data.objects.remove(o)
    n = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]])
    c = v[t].mean(1)
    eps = 1e-3
    g = np.stack(
        [
            f((c + eps * np.eye(3)[i]).astype(np.float32)[None])[0]
            - f((c - eps * np.eye(3)[i]).astype(np.float32)[None])[0]
            for i in range(3)
        ],
        -1,
    )
    if (n * g).sum() < 0:
        t = t[:, ::-1]
    return v, t, np.zeros((len(v), 2))


# ---------- baking shade and exporting ----------
def bake(dist=0.55, samples=48):
    """Shade in creases (AO) per vertex, computed for the whole group"""
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.device = "CPU"
    s.cycles.samples = samples
    s.cycles.use_denoising = False
    w = s.world or bpy.data.worlds.new("w")
    s.world = w
    w.light_settings.distance = dist
    s.render.bake.target = "VERTEX_COLORS"
    out = {}
    for grp in dict.fromkeys(p[0] for p in PARTS):
        L = [p for p in PARTS if p[0] == grp]
        obs = []
        for p in L:
            me = bpy.data.meshes.new("p")
            V = p[2]
            me.from_pydata(np.stack([V[:, 0], -V[:, 2], V[:, 1]], -1).tolist(), [], p[3].tolist())
            me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
            me.color_attributes.new("ao", "FLOAT_COLOR", "POINT")
            me.materials.append(BM)
            obs.append(add(me))
        for p, o in zip(L, obs):
            bpy.ops.object.select_all(action="DESELECT")
            o.select_set(True)
            bpy.context.view_layer.objects.active = o
            o.data.color_attributes.active_color = o.data.color_attributes["ao"]
            o.data.color_attributes.render_color_index = 0
            bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")
            a = np.empty(len(o.data.vertices) * 4, np.float32)
            o.data.color_attributes["ao"].data.foreach_get("color", a)
            p.append(np.clip(a.reshape(-1, 4)[:, 0], 0, 1))
        for o in obs:
            bpy.data.objects.remove(o)
        print("bake", grp, len(L), "parts", sum(len(p[3]) for p in L), "faces", flush=True)


def normals(V, F):
    n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    N = np.zeros_like(V)
    [np.add.at(N, F[:, k], n) for k in range(3)]
    key = np.round(V * 4000).astype(np.int64)
    _, inv = np.unique(key, axis=0, return_inverse=True)
    inv = inv.ravel()
    M = np.zeros((inv.max() + 1, 3))
    np.add.at(M, inv, N)
    N = M[inv]
    return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12)


UVS = {"bark", "birch", "wood"}  # materials with a texture also need image positions


def export(path, keep=None):
    """Joins parts of the same group and material into one mesh"""
    out = {}
    tot = 0
    for key in dict.fromkeys((p[0], p[1]) for p in PARTS):
        L = [p for p in PARTS if (p[0], p[1]) == key]
        V, F, C, U, S, N, A, n = [], [], [], [], [], [], [], 0
        for g, m, v, f, c, u, s, a in L:
            V.append(v)
            F.append(f + n)
            C.append(c)
            U.append(u)
            S.append(s)
            N.append(normals(v, f))
            A.append(a)
            n += len(v)
        V, F, C, U, S, N, A = [np.concatenate(x) for x in (V, F, C, U, S, N, A)]
        lo, hi = V.min(0), V.max(0)
        q = np.round((V - lo) / np.maximum(hi - lo, 1e-9) * 65535).astype("<u2")
        ul, uh = U.min(0), U.max(0)
        uq = np.round((U - ul) / np.maximum(uh - ul, 1e-9) * 65535).astype("<u2")
        nq = np.round(np.clip(N, -1, 1) * 127).astype("i1")
        cq = np.round(np.concatenate([np.sqrt(np.clip(C, 0, 1)), A[:, None]], 1) * 255).astype("u1")
        b = lambda a: base64.b64encode(a.tobytes()).decode()
        d = dict(
            n=len(V),
            lo=np.round(lo, 5).tolist(),
            hi=np.round(hi, 5).tolist(),
            p=b(q),
            q=b(nq),
            c=b(cq),
            f=b(F.astype("<u2" if len(V) < 65536 else "<u4")),
            w=2 if len(V) < 65536 else 4,
        )
        if key[1] in UVS:
            d.update(ul=np.round(ul, 5).tolist(), uh=np.round(uh, 5).tolist(), u=b(uq))
        if S.max() > 0:
            d.update(sm=float(S.max()), s=b(np.round(S / S.max() * 255).astype("u1")))
        out.setdefault(key[0], {})[key[1]] = d
        tot += len(F)
        print(" ", key, len(V), "vertices", len(F), "faces")
    open(path, "w", encoding="utf-8").write(
        "/* models.js: things in the scene, modelled and shaded with Blender. Made by props.py */\n'use strict';\nconst MODELS = "
        + json.dumps(out, separators=(",", ":"))
        + ";\n"
    )
    import os

    print("total", tot, "faces", os.path.getsize(path) // 1024, "KB")


reset()
BM = principled("ao", "#cccccc", 0.9)
