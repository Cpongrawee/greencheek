import os

HERE = os.path.dirname(os.path.abspath(__file__)).replace("\\", "/")
"""aviary.py: the big greenhouse aviary in every direction. The player stands in the middle. Renders the six faces of a cube (linear EXR)
   Use: python aviary.py <folder> time:face:size:spp ...   faces: nz=front pz=back px=left nx=right py=up ny=down aux=masks for all faces env=ambient light"""
import sys, time, os

sys.path.insert(0, HERE)
from lib import *
import plants
from plants import Garden, frame

OUT, JOBS = sys.argv[1], [j.split(":") for j in sys.argv[2:]]
scene = reset()
R = random.Random(8)
plants.R.seed(21)
T0 = time.time()
white = principled("iron", "#eceee6", 0.42)
cream = principled("wall", "#d9cdb4", 0.85)
terra = principled("terra", "#b8643f", 0.75)
soil = principled("soil", "#35241a", 0.95)
wood = principled("wood", "#8f6540", 0.6)
brass = principled("brass", "#c9973f", 0.28, Metallic=1.0)
zinc = principled("zinc", "#9aa6a4", 0.38, Metallic=0.9)
moss = principled("moss", "#5d7f38", 0.95)
HW, EAVE, RISE, Y0, Y1 = 4.1, 2.75, 2.75, -6.4, 8.6  # half width, eaves, height of the curve, back, front
EYE_Z, PLAZA, PATH = 1.5, 1.95, 0.56


def bar(a, b, r=0.022, m=white, n=8):
    return add(tube("bar", [a, tuple((np.array(a) + np.array(b)) / 2), b], [r] * 3, n, m))


def arch(y, rad=HW, r=0.035, z=EAVE, legs=True, n=40, rise=RISE):
    p = [(-rad, y, 0)] if legs else []
    p += [(-math.cos(a) * rad, y, z + math.sin(a) * rise * rad / HW) for a in np.linspace(0, PI, n)]
    p += [(rad, y, 0)] if legs else []
    add(tube("arch", p, [r] * len(p), 10, white))


def box(p, s, m, bev=0.02):
    bpy.ops.mesh.primitive_cube_add(size=1, location=p)
    o = bpy.context.object
    o.scale = s
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append(m)
    b = o.modifiers.new("b", "BEVEL")
    b.width = bev
    b.segments = 3
    bpy.ops.object.shade_smooth()
    return o


# ---------- curved steel frame, both gables ----------
ys = np.linspace(Y0, Y1, 11)
for y in ys:
    arch(y, r=0.042)
for y in (ys[:-1] + ys[1:]) / 2:
    arch(y, r=0.016)
for i in range(1, 16):
    a = PI * i / 16
    bar(
        (-math.cos(a) * HW, Y0, EAVE + math.sin(a) * RISE),
        (-math.cos(a) * HW, Y1, EAVE + math.sin(a) * RISE),
        0.045 if i == 8 else 0.034 if i in (4, 12) else 0.014,
    )
for s in (-1, 1):
    for z in (0.75, 1.75, EAVE):
        bar((s * HW, Y0, z), (s * HW, Y1, z), 0.02 if z < EAVE else 0.045)
for yy in (Y0, Y1):
    for rad, th in ((HW * 0.985, 0.034), (HW * 0.72, 0.02), (HW * 0.36, 0.034)):
        arch(yy, rad, th, legs=False)
    for i in range(17):
        a = PI * i / 16
        c, s = -math.cos(a), math.sin(a) * RISE / HW
        bar((c * HW * 0.36, yy, EAVE + s * HW * 0.36), (c * HW, yy, EAVE + s * HW), 0.015)
    for x in np.linspace(-HW, HW, 13):
        bar((x, yy, 0), (x, yy, EAVE), 0.026 if abs(abs(x) - HW * 1 / 6) < 0.01 or abs(x) == HW else 0.015)
    bar((-HW, yy, EAVE), (HW, yy, EAVE), 0.05)
    bar((-HW, yy, 0.75), (HW, yy, 0.75), 0.026)
for y in ys[1:-1:2]:
    bar((-HW, y, EAVE + 0.02), (HW, y, EAVE + 0.02), 0.02)  # cross beam, birds can perch on it
for x in (-HW / 6, HW / 6):
    bar((x, Y0 - 0.02, 0), (x, Y0 - 0.02, 2.3), 0.04)
bar((-HW / 6, Y0 - 0.02, 2.3), (HW / 6, Y0 - 0.02, 2.3), 0.04)
for s in (-1, 1):
    box((s * (HW + 0.06), (Y0 + Y1) / 2, 0.36), (0.16, Y1 - Y0, 0.72), cream)
for yy, d in ((Y1, 0.06), (Y0, -0.06)):
    for s in (-1, 1):
        box((s * (HW / 6 + (HW - HW / 6) / 2), yy + d, 0.36), (HW - HW / 6, 0.16, 0.72), cream)

# ---------- round stone court, four paths and soil beds ----------
stones = [
    principled(f"stone{i}", c, 0.84)
    for i, c in enumerate(("#c0a68c", "#ab8f76", "#cdb79d", "#97806c", "#b89a7c", "#a4907f"))
]


def block(name, sx, sy, sz, bev, mats):
    bpy.ops.mesh.primitive_cube_add(size=1)
    o = bpy.context.object
    o.scale = (sx, sy, sz)
    bpy.ops.object.transform_apply(scale=True)
    b = o.modifiers.new("b", "BEVEL")
    b.width = bev
    b.segments = 2
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_apply(modifier="b")
    m = o.data
    bpy.data.objects.remove(o)
    r = []
    for k in mats:
        q = m.copy()
        q.materials.clear()
        q.materials.append(k)
        q.polygons.foreach_set("use_smooth", [False] * len(q.polygons))
        r.append(q)
    return r


S1 = block("st", 0.150, 0.118, 0.05, 0.012, stones)
BR = block(
    "br",
    0.198,
    0.098,
    0.05,
    0.008,
    [principled(f"brick{i}", c, 0.84) for i, c in enumerate(("#b98468", "#a9705a", "#c4977a", "#9c6650", "#b07c5e"))],
)
ED = block("ed", 0.30, 0.13, 0.16, 0.03, stones[:4])
r = 0.12
while r < PLAZA:
    n = max(5, round(2 * PI * r / 0.16))
    o = R.random() * 6
    for i in range(n):
        a = o + i / n * 2 * PI
        add(
            R.choice(S1),
            TRS(
                (math.cos(a) * r, math.sin(a) * r, R.uniform(-0.005, 0.004)),
                (R.uniform(-0.02, 0.02), R.uniform(-0.02, 0.02), a + PI / 2),
                (2 * PI * r / n / 0.16, 1, 1),
            ),
        )
    r += 0.127
onpath = lambda x, y, g=0: math.hypot(x, y) < PLAZA + g or abs(x) < PATH + g or (abs(y) < PATH * 0.9 + g)


def path(horizontal, a, b):
    m = int((b - a) / 0.106)
    for j in range(m):
        for i in range(-3, 4):
            u, v = i * 0.208 + (j % 2) * 0.104 - 0.05, a + j * 0.106
            x, y = (v, u) if horizontal else (u, v)
            if math.hypot(x, y) < PLAZA + 0.03:
                continue
            add(
                R.choice(BR),
                TRS((x, y, R.uniform(-0.005, 0.003)), (0, 0, R.uniform(-0.015, 0.015) + (PI / 2 if horizontal else 0))),
            )


path(False, Y0, Y1)
path(True, -HW, HW)
bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 1, -0.035))
bpy.context.object.data.materials.append(principled("grout", "#7d6d58", 0.95))
for sx in (-1, 1):
    for ya, yb in ((PATH * 0.9 + 0.1, Y1), (Y0, -PATH * 0.9 - 0.1)):  # four corner beds, curved around the court
        g = 26
        P = []
        for i in range(g + 1):
            row = []
            for k in range(g + 1):
                x = sx * (PATH + 0.1 + (HW - PATH - 0.1) * i / g)
                y = ya + (yb - ya) * k / g
                row.append(
                    (
                        x,
                        y,
                        0.15 + 0.05 * math.sin(x * 2.3 + y) + 0.03 * math.sin(y * 3.1)
                        if not onpath(x, y, 0.12)
                        else -0.08,
                    )
                )
            P.append(row)
        add(grid_mesh("bed", np.array(P), mat=soil))
for i in range(64):  # stone bed edging
    a = i / 64 * 2 * PI + 0.02
    x, y = math.cos(a) * (PLAZA + 0.1), math.sin(a) * (PLAZA + 0.1)
    if abs(x) > PATH and abs(y) > PATH * 0.9:
        add(R.choice(ED), TRS((x, y, 0.06), (0, R.uniform(-0.03, 0.03), a + PI / 2), (0.64, 1, R.uniform(0.9, 1.1))))
for s in (-1, 1):
    for t in np.arange(PLAZA + 0.1, Y1, 0.31):
        for sy in (-1, 1):
            if t < abs(Y0) or sy > 0:
                add(
                    R.choice(ED),
                    TRS(
                        (s * (PATH + 0.13), sy * t, 0.06),
                        (0, 0, PI / 2 + R.uniform(-0.03, 0.03)),
                        (1, 1, R.uniform(0.9, 1.1)),
                    ),
                )
    for t in np.arange(PLAZA + 0.1, HW, 0.31):
        for sy in (-1, 1):
            add(
                R.choice(ED),
                TRS(
                    (s * t, sy * (PATH * 0.9 + 0.13), 0.06), (0, 0, R.uniform(-0.03, 0.03)), (1, 1, R.uniform(0.9, 1.1))
                ),
            )
print("frame and floor", round(time.time() - T0), "s", flush=True)

# ---------- big trees ----------
bark = principled("bark", "#6d5742", 0.9)
G = Garden()
g = 0.17
G.ban = [
    plants.leaf(
        f"ban{i}",
        (
            lambda q: (
                lambda t, s_: max(
                    1e-3,
                    0.118
                    * math.sin(PI * (t * 0.97 + 0.02) ** 0.72) ** 0.5
                    * (1 - (0.32 if abs((t * 9 + q + (0.5 if s_ > 0 else 0)) % 1 - 0.5) < 0.035 and t > 0.35 else 0)),
                )
            )
        )(i * 0.37),
        rows=130,
        cols=13,
        droop=[0.7, 0.95, 1.1, 0.8][i],
        fold=0.5,
        wave=0.012,
        mat=G.mat[[0, 1, 0, 3][i]],
        seed=i,
    )
    for i in range(4)
]


def twig(name, mat, seed):
    r = random.Random(seed)
    parts = [
        (
            tube(
                name + "s",
                spline([(0, 0, 0), (0, 0.3, 0.06), (0.05, 0.62, 0.0)], 8),
                [0.012 - 0.0011 * i for i in range(8)],
                5,
                G.wood,
            ),
            Matrix(),
            1,
        )
    ]
    for i in range(26):
        t = 0.15 + 0.85 * i / 25
        a = i * 2.39996
        d = Vector((math.cos(a) * 0.9, 0.55, math.sin(a) * 0.55 + 0.1))
        parts.append(
            (
                G.ovl[0],
                frame((0.05 * t, 0.62 * t, 0.06 * math.sin(PI * t)), d, (0, -0.1, 1))
                @ Matrix.Scale(r.uniform(0.17, 0.27), 4),
                0,
            )
        )
    return plants.join(name, parts, [mat, G.wood])


TW = [twig("leaftw0", G.mat[1], 1), twig("leaftw1", G.mat[3], 2), twig("leaftw2", G.mat[0], 3)]


def tree(x, y, h, seed, lean=(0, 0), top=0.17, crown=1.0):
    r = random.Random(seed)
    tips = []

    def limb(p, d, L, w, lv):
        n = 9
        P = [p]
        q = Vector(p)
        e = Vector(d).normalized()
        for i in range(n - 1):
            e = (e + Vector((r.uniform(-0.16, 0.16), r.uniform(-0.16, 0.16), r.uniform(-0.05, 0.12)))).normalized()
            q = q + e * L / (n - 1)
            P.append(tuple(q))
        rad = [w * (1 - 0.55 * i / (n - 1)) for i in range(n)]
        if lv == 0:
            rad[0] *= 1.75
            rad[1] *= 1.18
        add(tube("limb", spline(P, 22), np.interp(np.linspace(0, n - 1, 22), range(n), rad), 14 if lv < 2 else 8, bark))
        if lv >= 3:
            tips.append((q, e))
            return
        k = [5, 3, 3][lv]
        a0 = r.random() * 6
        for i in range(k):
            j = n - 1 if i == 0 else r.randrange(5 if lv == 0 else 3, n - 1)
            a = a0 + i * 2.4
            o = Vector((math.cos(a), math.sin(a), 0.35 if lv else 0.55))
            limb(P[j], e * 0.55 + o * 0.85, L * r.uniform(0.5, 0.72), rad[j] * 0.72, lv + 1)

    limb((x, y, 0), (lean[0], lean[1], 1), h, top, 0)
    for q, e in tips:
        for i in range(max(2, round(5 * crown))):
            a = r.random() * 6
            add(
                r.choice(TW),
                frame(
                    q - e * r.uniform(0, 0.35),
                    e * 0.4 + Vector((math.cos(a), math.sin(a), r.uniform(-0.25, 0.5))),
                    (0, 0, 1),
                )
                @ Matrix.Scale(r.uniform(0.7, 1.15), 4),
            )
    return tips


tree(2.35, 1.45, 2.05, 5, (-0.10, 0.02), 0.19)  # the big tree at the front right
tree(-2.9, -3.6, 1.7, 11, (0.1, 0.1), 0.13, 0.8)
tree(2.8, -4.5, 1.6, 17, (-0.1, 0.0), 0.12, 0.8)
print("big trees", round(time.time() - T0), "s", len(bpy.data.objects), flush=True)


# ---------- planting in layers: low by the paths, tall by the walls ----------
def spots(n, lo, hi, gap, seed, extra=lambda x, y: True):
    r = random.Random(seed)
    out = []
    for _ in range(n * 60):
        x, y = r.uniform(-HW + 0.3, HW - 0.3), r.uniform(Y0 + 0.3, Y1 - 0.3)
        d = min(math.hypot(x, y) - PLAZA, abs(x) - PATH, abs(y) - PATH * 0.9) if not onpath(x, y) else -1
        if d < lo or d > hi or not extra(x, y) or any((x - a) ** 2 + (y - b) ** 2 < gap * gap for a, b in out):
            continue
        out.append((x, y))
        if len(out) >= n:
            break
    return out


clear = lambda x, y: (
    math.hypot(x - 2.3, y + 1.35) > 0.95
    and math.hypot(x - 1.35, y + 5.5) > 0.9
    and math.hypot(x + 1.5, y - 7.6) > 0.9
    and math.hypot(x - 1.95, y - 1.25) > 0.75
)
far = lambda x, y: math.hypot(x, y) > 3.0 and clear(x, y)
for x, y in spots(22, 0.75, 9, 1.05, 1, far):
    G.banana(x, y, g, R.uniform(1.9, 2.8), 9)
for x, y in spots(24, 0.7, 9, 1.0, 2, far):
    G.palmtree(x, y, g, R.uniform(1.7, 2.6), 15, R.uniform(0.95, 1.2))
for x, y in spots(5, 1.3, 9, 2.2, 3, far):
    G.palmtree(x, y, g, R.uniform(3.0, 3.5), 18, 1.35)
for x, y in spots(48, 0.45, 9, 0.75, 4, clear):
    G.monstera(x, y, g, R.uniform(0.9, 1.45), 14, R.uniform(0.38, 0.52))
for i, (x, y) in enumerate(spots(96, 0.28, 2.2, 0.52, 5, lambda x, y: math.hypot(x - 2.3, y + 1.35) > 0.8)):
    G.bush(x, y, g, R.uniform(0.5, 0.95), 30, 0.18, plum=i % 5 == 1)
for x, y in spots(150, 0.10, 0.6, 0.34, 6):
    G.ferns(x, y, g, 16, R.uniform(0.36, 0.58))
for i in range(76):  # vines from the curved beams, leaving the middle open for flying
    y = R.choice(list(ys)) + R.uniform(-0.03, 0.03)
    a = R.uniform(0.06, 0.94) * PI
    if 0.36 < a / PI < 0.64 and Y0 + 0.5 < y < Y1 - 0.5:
        continue
    G.vine(-math.cos(a) * HW * 0.97, y, EAVE + math.sin(a) * RISE * 0.97, R.uniform(0.5, 1.6))


# white petals, the game tints them
def flower(name, c0, c1, mid):
    m = leaf_mat(name, c0, c1, back=0.45, rough=0.55, var=0.04, vein=0.1)
    pet = plants.leaf(
        name + "p",
        lambda t, s: max(1e-3, 0.36 * math.sin(PI * (t * 0.9 + 0.04) ** 1.25) ** 0.7),
        rows=12,
        cols=7,
        droop=-0.35,
        fold=0.25,
        wave=0.02,
        mat=m,
        seed=4,
    )
    ce = principled(name + "c", mid, 0.6)
    parts = [(pet, Matrix.Rotation(i * 2 * PI / 5, 4, "Z") @ Matrix.Rotation(0.55, 4, "X"), 0) for i in range(5)]
    st = tube(name + "s", [(0, 0, 0), (0, 0, 0.3), (0, 0.04, 0.5)], [0.03, 0.025, 0.045], 8, ce)
    return plants.join(name, parts + [(st, Matrix(), 1)], [m, ce])


F = [flower("petalA", "#efd9d2", "#fffaf6", "#ffd75e"), flower("petalB", "#e6dcd0", "#ffffff", "#f4b942")]
for x, y in spots(130, 0.15, 1.6, 0.3, 7, lambda x, y: math.hypot(x - 2.3, y + 1.35) > 0.75):
    z = g + R.uniform(0.45, 1.15)
    L = math.hypot(x, y)
    ix, iy = -x / L, -y / L
    for k in range(R.choice((2, 3, 3, 4))):
        p = (x + R.uniform(-0.17, 0.17), y + R.uniform(-0.17, 0.17), z + R.uniform(-0.15, 0.15))
        add(
            R.choice(F),
            frame(p, (R.uniform(-0.3, 0.3) + ix * 0.2, R.uniform(-0.3, 0.3) + iy * 0.2, 1), (ix, iy, 0.35))
            @ Matrix.Scale(R.uniform(0.085, 0.15), 4),
        )
        add(tube("fs", spline([(x, y, g), (x * 0.98, y * 0.98, (g + p[2]) / 2), p], 7), [0.006] * 7, 5, G.stem))
print("planted", round(time.time() - T0), "s", len(bpy.data.objects), flush=True)

# ---------- human things: pots, potting table, bench, watering can ----------
pot = grid_mesh(
    "pot",
    np.array(
        [
            [(math.cos(a) * r, math.sin(a) * r, z) for a in np.linspace(0, 2 * PI, 33)]
            for r, z in (
                (0.001, 0),
                (0.1, 0),
                (0.105, 0.01),
                (0.145, 0.19),
                (0.165, 0.19),
                (0.168, 0.235),
                (0.15, 0.238),
                (0.14, 0.2),
                (0.001, 0.19),
            )
        ]
    ),
    mat=terra,
)
for a, rr, s in (
    (0.42, 1.72, 1.0),
    (0.62, 1.80, 0.75),
    (1.12, 1.74, 0.9),
    (2.2, 1.75, 1.0),
    (2.42, 1.82, 0.7),
    (3.6, 1.78, 0.95),
    (3.82, 1.80, 0.7),
    (4.15, 1.74, 1.1),
    (5.3, 1.76, 1.0),
    (5.52, 1.82, 0.75),
):
    x, y = math.cos(a) * rr, math.sin(a) * rr
    add(pot, TRS((x, y, 0.02), s=s))
    G.ferns(x, y, 0.22 * s, 15, 0.36 * s + 0.06)
for x, y, z in (
    (-1.9, 2.6, 3.0),
    (1.7, 3.6, 3.15),
    (-1.6, 5.2, 3.1),
    (1.9, 6.6, 3.0),
    (-2.2, -2.6, 3.0),
    (1.6, -3.0, 3.1),
    (-2.5, 0.6, 3.1),
    (2.6, -1.0, 3.1),
):
    add(pot, TRS((x, y, z), s=1.05))
    G.ferns(x, y, z + 0.2, 24, 0.62, 0.35)
    [
        bar((x + c * 0.15, y + d * 0.15, z + 0.24), (x, y, z + 0.85), 0.004, brass, 5)
        for c, d in ((1, 0), (-0.5, 0.86), (-0.5, -0.86))
    ]
    bar((x, y, z + 0.85), (x, y, 5.2), 0.004, brass, 5)
tx, ty = 2.35, -1.55  # potting table at the back right
for i in range(5):
    box((tx, ty + (i - 2) * 0.115, 0.82), (1.3, 0.105, 0.035), wood, 0.006)
for sx in (-0.58, 0.58):
    for sy in (-0.22, 0.22):
        box((tx + sx, ty + sy, 0.41), (0.055, 0.055, 0.82), wood, 0.006)
for i, (x, s) in enumerate(((-0.48, 0.62), (-0.2, 0.8), (0.12, 0.6), (0.38, 0.9))):
    add(pot, TRS((tx + x, ty + R.uniform(-0.06, 0.06), 0.84), s=s))
    G.ferns(tx + x, ty, 0.84 + 0.2 * s, 13, 0.22 + 0.12 * s)


def bench(x, y, rot):
    M0 = TRS((x, y, 0), (0, 0, rot))
    for i in range(4):
        o = box((0, 0, 0), (1.25, 0.085, 0.03), wood, 0.006)
        o.matrix_world = M0 @ TRS((0, (i - 1.5) * 0.1, 0.43))
    for i in range(3):
        o = box((0, 0, 0), (1.25, 0.03, 0.085), wood, 0.006)
        o.matrix_world = M0 @ TRS((0, 0.23 + 0.02 * i, 0.58 + i * 0.11), (-0.18, 0, 0))
    for s in (-0.55, 0.55):
        o = box((0, 0, 0), (0.05, 0.44, 0.43), white, 0.01)
        o.matrix_world = M0 @ TRS((s, 0, 0.215))


bench(1.35, -5.75, PI)
bench(-1.5, 7.9, 0)
cx, cy = 1.52, -1.12  # watering can
can = grid_mesh(
    "can",
    np.array(
        [
            [(math.cos(a) * r, math.sin(a) * r, z) for a in np.linspace(0, 2 * PI, 33)]
            for r, z in (
                (0.001, 0),
                (0.105, 0),
                (0.11, 0.02),
                (0.1, 0.22),
                (0.09, 0.235),
                (0.07, 0.245),
                (0.001, 0.245),
            )
        ]
    ),
    mat=zinc,
)
add(can, TRS((cx, cy, 0.025)))
add(
    tube(
        "sp",
        spline([(cx - 0.1, cy, 0.09), (cx - 0.24, cy, 0.2), (cx - 0.34, cy, 0.33)], 9),
        [0.022, 0.02, 0.018, 0.016, 0.014, 0.014, 0.014, 0.02, 0.035],
        10,
        zinc,
    )
)
add(
    tube(
        "hd",
        spline([(cx + 0.1, cy, 0.06), (cx + 0.2, cy, 0.19), (cx + 0.05, cy, 0.33), (cx - 0.05, cy, 0.25)], 14),
        [0.009] * 14,
        8,
        zinc,
    )
)

# the garden outside
tree_m = [
    leaf_mat(f"far{i}", a, b, back=0.3, var=0.2)
    for i, (a, b) in enumerate((("#3f7a3c", "#8fbf72"), ("#55924a", "#aed088")))
]


def crown(name, mat, seed):
    r = np.random.default_rng(seed)
    n = 2600
    c = r.normal(size=(9, 3))
    c /= np.linalg.norm(c, axis=1)[:, None]
    c = c * np.array([0.62, 0.62, 0.42]) + [0, 0, 0.15]
    k = r.integers(0, 9, n)
    d = r.normal(size=(n, 3))
    d /= np.linalg.norm(d, axis=1)[:, None]
    p = c[k] + d * r.uniform(0.40, 0.56, n)[:, None]
    u = np.cross(d, r.normal(size=(n, 3)))
    u /= np.linalg.norm(u, axis=1)[:, None]
    v = np.cross(d, u)
    z = r.uniform(0.06, 0.11, n)[:, None]
    d2 = d * 0.035
    q = np.stack([p - u * z * 0.5, p + v * z - d2, p + u * z * 0.5 + 0 * d2, p - v * z - d2], 1).reshape(-1, 3)
    me = bpy.data.meshes.new(name)
    me.from_pydata(q.tolist(), [], np.arange(n * 4).reshape(n, 4).tolist())
    l = me.uv_layers.new(name="uv")
    l.data.foreach_set("uv", np.tile(np.array([0.2, 0, 0.5, 1, 0.8, 0.5, 0.5, 0]), n))
    me.materials.append(mat)
    core = [Vector(x) for x in c]
    me.update()
    return me


blob = [crown(f"crown{i}", tree_m[i % 2], i) for i in range(4)]
for i in range(230):
    a = R.uniform(0, 2 * PI)
    r = R.uniform(17, 44)
    s = R.uniform(1.0, 2.6)
    add(
        R.choice(blob),
        TRS((math.sin(a) * r, math.cos(a) * r + 2, s * 0.6 + R.uniform(-0.3, 1.3)), (0, 0, R.random() * 6), (s, s, s)),
    )
for i in range(44):
    a = R.uniform(0, 2 * PI)
    r = R.uniform(0, 1)
    add(
        R.choice(blob),
        TRS(
            (math.sin(a) * (7 + 3.5 * r), 1 + math.cos(a) * (12 + 3 * r), 0.7),
            (0, 0, R.random() * 6),
            R.uniform(1.0, 1.8),
        ),
    )
bpy.ops.mesh.primitive_plane_add(size=160, location=(0, 0, -0.06))
bpy.context.object.data.materials.append(principled("grass", "#9cc474", 0.95))
print("total", round(time.time() - T0), "s", len(bpy.data.objects), "objects", flush=True)

# ---------- light for each time of day ----------
SKY = dict(
    day=dict(el=52, az=-38, sun=4.8, sc="#ffe9c4", sky=0.36, exp=0.15, ang=1.0),
    dawn=dict(
        el=24,
        az=24,
        sun=8.5,
        sc="#ffcf92",
        sky=1.55,
        exp=0.85,
        ang=1.4,
        grad=("#ffe4bd", "#dcebf0", "#8fbfe4"),
        glow=("#ffca86", 6, 14),
    ),
    dusk=dict(
        el=15,
        az=-20,
        sun=7.0,
        sc="#ff9a58",
        sky=0.72,
        exp=0.66,
        ang=1.6,
        grad=("#ffb274", "#e79aa4", "#6a72b4"),
        glow=("#ff8642", 6, 14),
    ),
    night=dict(
        el=48,
        az=-30,
        sun=0.42,
        sc="#9db8ff",
        sky=0.38,
        exp=1.35,
        ang=2.5,
        grad=("#33598f", "#1c3566", "#0c1838"),
        glow=None,
    ),
)
w = bpy.data.worlds.new("w")
scene.world = w
w.use_nodes = True
tmp = []
em = principled("glow", "#ffb765", 0.5)
eb = [n for n in em.node_tree.nodes if n.type == "BSDF_PRINCIPLED"][0]
eb.inputs["Emission Color"].default_value = hexc("#ffb060")


def when(name):
    global tmp
    P = SKY[name]
    t = w.node_tree
    t.nodes.clear()
    N, K_ = t.nodes.new, t.links.new
    bg = N("ShaderNodeBackground")
    out_ = N("ShaderNodeOutputWorld")
    K_(bg.outputs[0], out_.inputs[0])
    for o in tmp:
        bpy.data.objects.remove(o, do_unlink=True)
    tmp = []
    el, az = math.radians(P["el"]), math.radians(P["az"])
    sund = Vector((math.sin(az) * math.cos(el), math.cos(az) * math.cos(el), math.sin(el)))
    if "grad" in P:
        tc = N("ShaderNodeTexCoord")
        nz = N("ShaderNodeVectorMath")
        nz.operation = "NORMALIZE"
        K_(tc.outputs["Generated"], nz.inputs[0])
        sx = N("ShaderNodeSeparateXYZ")
        K_(nz.outputs[0], sx.inputs[0])
        rp = N("ShaderNodeValToRGB")
        K_(sx.outputs[2], rp.inputs[0])
        e = rp.color_ramp.elements
        e[0].position = 0.0
        e[0].color = hexc(P["grad"][0])
        e[1].position = 0.75
        e[1].color = hexc(P["grad"][2])
        q = e.new(0.26)
        q.color = hexc(P["grad"][1])
        K_(rp.outputs[0], bg.inputs[0])
        if P["glow"]:
            c_, k_, p_ = P["glow"]
            dt = N("ShaderNodeVectorMath")
            dt.operation = "DOT_PRODUCT"
            K_(nz.outputs[0], dt.inputs[0])
            dt.inputs[1].default_value = sund
            mx = N("ShaderNodeMath")
            mx.operation = "MAXIMUM"
            mx.inputs[1].default_value = 0
            K_(dt.outputs["Value"], mx.inputs[0])
            pw = N("ShaderNodeMath")
            pw.operation = "POWER"
            pw.inputs[1].default_value = p_
            K_(mx.outputs[0], pw.inputs[0])
            ml = N("ShaderNodeMath")
            ml.operation = "MULTIPLY"
            ml.inputs[1].default_value = k_
            K_(pw.outputs[0], ml.inputs[0])
            b2 = N("ShaderNodeBackground")
            b2.inputs[0].default_value = hexc(c_)
            K_(ml.outputs[0], b2.inputs[1])
            ad = N("ShaderNodeAddShader")
            K_(bg.outputs[0], ad.inputs[0])
            K_(b2.outputs[0], ad.inputs[1])
            K_(ad.outputs[0], out_.inputs[0])
    else:
        sk = N("ShaderNodeTexSky")
        sk.sky_type = [
            x.identifier
            for x in sk.bl_rna.properties["sky_type"].enum_items
            if "SCATTER" in x.identifier or "NISHITA" in x.identifier
        ][-1]
        sk.sun_disc = False
        sk.sun_elevation = el
        sk.sun_rotation = az
        tc = N("ShaderNodeTexCoord")
        mp = N("ShaderNodeMapping")
        mp.inputs["Scale"].default_value = (1.6, 1.6, 4.2)
        K_(tc.outputs["Generated"], mp.inputs[0])
        ns = N("ShaderNodeTexNoise")
        ns.inputs["Scale"].default_value = 1.7
        ns.inputs["Detail"].default_value = 7
        K_(mp.outputs[0], ns.inputs["Vector"])
        rm = N("ShaderNodeMapRange")
        rm.inputs[1].default_value = 0.47
        rm.inputs[2].default_value = 0.72
        rm.inputs[4].default_value = 0.82
        K_(ns.outputs[0], rm.inputs[0])
        mc = N("ShaderNodeMix")
        mc.data_type = "RGBA"
        K_(rm.outputs[0], mc.inputs[0])
        K_(sk.outputs[0], mc.inputs[6])
        mc.inputs[7].default_value = (6.2, 6.4, 6.8, 1)
        K_(mc.outputs[2], bg.inputs[0])
    bg.inputs[1].default_value = P["sky"]

    def put(o):
        tmp.append(o)
        return o

    L = bpy.data.lights.new("sun", "SUN")
    L.energy = P["sun"]
    L.color = hexc(P["sc"])[:3]
    L.angle = math.radians(P["ang"])
    so = put(bpy.data.objects.new("sun", L))
    scene.collection.objects.link(so)
    so.rotation_euler = sund.to_track_quat("Z", "Y").to_euler()
    if name in ("night", "dusk"):
        k = name == "night"
        eb.inputs["Emission Strength"].default_value = 26 if k else 14
        r = random.Random(4)
        pts = (
            [
                (s * (1.25 + 0.1 * (i % 3)), 2.3 + i * 0.9, [1.9, 2.35, 1.6][i % 3])
                for i in range(7)
                for s in ((-1, 1)[i % 2],)
            ]
            + [(s * 1.35, -2.4 - i * 1.1, [1.9, 2.3, 1.7][i % 3]) for i in range(4) for s in ((-1, 1)[i % 2],)]
            + [
                (2.6, 0.75, 1.95),
                (3.4, -0.75, 2.2),
                (-2.5, -0.75, 1.9),
                (-3.4, 0.75, 2.2),
                (2.35, -1.5, 1.75),
                (1.4, 1.9, 2.1),
            ]
        )
        for p in pts:
            bpy.ops.mesh.primitive_uv_sphere_add(radius=0.06, location=p)
            o = put(bpy.context.object)
            o.data.materials.append(em)
            bpy.ops.object.shade_smooth()
            put(bar((p[0], p[1], p[2] + 0.06), (p[0], p[1], EAVE + 2.4), 0.003, brass, 5))
            l = bpy.data.lights.new("p", "POINT")
            l.energy = 10 if k else 4.5
            l.color = (1, 0.58, 0.26)
            l.shadow_soft_size = 0.08
            q = put(bpy.data.objects.new("p", l))
            q.location = (p[0] * 0.97, p[1] * 0.97, p[2] - 0.1)
            scene.collection.objects.link(q)
    return P


# ---------- the six cameras ----------
cam = bpy.data.cameras.new("c")
co = bpy.data.objects.new("c", cam)
scene.collection.objects.link(co)
scene.camera = co
cam.sensor_fit = "HORIZONTAL"
cam.angle = PI / 2
cam.clip_start = 0.05
cam.clip_end = 300
FACE = dict(
    nz=((0, 1, 0), (0, 0, 1)),
    pz=((0, -1, 0), (0, 0, 1)),
    px=((-1, 0, 0), (0, 0, 1)),
    nx=((1, 0, 0), (0, 0, 1)),
    py=((0, 0, 1), (0, 1, 0)),
    ny=((0, 0, -1), (0, -1, 0)),
)


def aim(face):
    f, u = map(Vector, FACE[face])
    r = f.cross(u)
    M = Matrix(((r.x, u.x, -f.x, 0), (r.y, u.y, -f.y, 0), (r.z, u.z, -f.z, EYE_Z), (0, 0, 0, 1)))
    co.matrix_world = M


def mask():  # red = nearness, green = petals, blue = leaves that can sway
    for m in bpy.data.materials:
        if not m.use_nodes:
            continue
        t = m.node_tree
        t.nodes.clear()
        N, L_ = t.nodes.new, t.links.new
        o = N("ShaderNodeOutputMaterial")
        e = N("ShaderNodeEmission")
        c = N("ShaderNodeCombineColor")
        cd = N("ShaderNodeCameraData")
        dv = N("ShaderNodeMath")
        dv.operation = "DIVIDE"
        dv.inputs[0].default_value = 1.2
        L_(cd.outputs["View Distance"], dv.inputs[1])
        L_(dv.outputs[0], c.inputs[0])
        n = m.name
        petal = n.startswith("petal") and not n.endswith("c")
        c.inputs[1].default_value = 1.0 if petal else 0.0
        c.inputs[2].default_value = 1.0 if petal or n[:4] in ("leaf", "plum", "stem", "peta") else 0.0
        L_(c.outputs[0], e.inputs[0])
        L_(e.outputs[0], o.inputs[0])
    t = w.node_tree
    t.nodes.clear()
    o = t.nodes.new("ShaderNodeOutputWorld")
    e = t.nodes.new("ShaderNodeBackground")
    e.inputs[0].default_value = (0, 0, 0, 1)
    t.links.new(e.outputs[0], o.inputs[0])
    for l in list(bpy.data.lights):
        bpy.data.lights.remove(l)


last = None
for job in JOBS:
    name, face, size, spp = job[0], job[1], int(job[2]), int(job[3])
    f = f"{OUT}/{name}_{face}.exr"
    if os.path.exists(f) and "force" not in job:
        continue
    t0 = time.time()
    if name == "aux":
        if last != "aux":
            mask()
        aim(face)
        cycles(size, size, spp)
        scene.view_settings.view_transform = "Raw"
        scene.view_settings.look = "None"
        scene.cycles.max_bounces = 0
        scene.cycles.use_denoising = False
    else:
        if last != name:
            P = when(name)
        cycles(size, size, spp, exposure=P["exp"])
        if face == "env":
            cam.type = "PANO"
            cam.panorama_type = "EQUIRECTANGULAR"
            co.matrix_world = TRS((0, 0.5, EYE_Z), (PI / 2, 0, 0))
            scene.render.resolution_y = size // 2
        else:
            cam.type = "PERSP"
            aim(face)
    last = name
    render(f + ".part.exr", "OPEN_EXR", "16")
    os.rename(f + ".part.exr", f)
    print(name, face, size, spp, round(time.time() - t0), "s", flush=True)
