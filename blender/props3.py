import os

HERE = os.path.dirname(os.path.abspath(__file__)).replace("\\", "/")
"""props3.py: garden corner: stepped wooden shelf, display frame, pots, seedling, ten flowers, and the branches in trip photos
   The base of every plant is at (0,0,0), the soil surface in the pot"""
import sys

sys.argv = ["props3", "-"]
src = open(HERE + "/props.py", encoding="utf-8").read()
exec(src[: src.index("# ---------- three perches")])
PARTS.clear()
V3 = lambda *a: np.array(a, float)
unit = lambda v: v / (np.linalg.norm(v) + 1e-9)
ST = "#4f8a35"


def stalk(g, P, r=0.028):
    put(g, "leaf", loft(P, [r, r * 0.85, r * 0.7], 7, 12), ST, lambda V: np.clip(V[:, 1], 0, 2) ** 2 * 0.05)


def petals(g, c, n, up, L, w, c0, c1, tilt=0.25, droop=0.25, k0=0.0, rows=8, r0=0.05, prof=None):
    """Petals around point c, with the flower facing up"""
    c, up = V3(*c), unit(V3(*up))
    x = unit(np.cross(up, [0, 0, 1.0] if abs(up[2]) < 0.9 else [1.0, 0, 0]))
    y = np.cross(up, x)
    for i in range(n):
        a = (i + k0) / n * 2 * PI
        d = x * math.cos(a) + y * math.sin(a)
        q = leaf(
            c + d * r0,
            d + up * tilt,
            up - d * tilt,
            L * (1 + 0.06 * math.sin(i * 5)),
            w,
            droop,
            0.25,
            rows,
            5,
            prof=prof,
            wave=0.01,
        )
        t = q[2][:, 1]
        s = max(0, c[1])
        put(g, "leaf", q, mixc(c0, c1, np.clip(t * 1.1, 0, 1)), np.full(len(t), 0.05 * s * s))


def heart(g, c, up, r, col, flat=0.45, bump=0):  # centre of the flower
    c, up = V3(*c), unit(V3(*up))
    b, F, U = ball((r, r * flat, r), (0, 0, 0), 20, 12)
    e = Vector(up).to_track_quat("Y", "Z").to_matrix()
    b = b * (1 + bump * np.sin(b[:, [0]] * 90) * np.sin(b[:, [2]] * 90))
    s = max(0, c[1])
    put(g, "leaf", (b @ np.array(e).T + c, F, U), vary(col, 0.16, 9), lambda V: np.full(len(V), 0.05 * s * s))


def foliage(g, n, h, L, w=0.24, spread=0.8, seed=1, tone=0, y0=0.05):
    q = np.random.default_rng(seed)
    for i in range(n):
        a = i * 2.39996 + q.uniform(-0.3, 0.3)
        y = y0 + h * (i / max(1, n - 1)) ** 0.9
        leafy(
            g,
            (math.cos(a) * 0.05, y, math.sin(a) * 0.05),
            (math.cos(a) * spread, q.uniform(0.35, 0.8), math.sin(a) * spread),
            (0, 1, 0.15),
            L * q.uniform(0.8, 1.15) * (1 - 0.3 * i / n),
            w,
            tone=tone + i,
            sway=0.12,
        )


# ---------- shelf, frame, pots ----------
g = "rack"
for k, (y, z) in enumerate(((-0.02, 0.95), (0.78, -0.10), (2.30, -1.10))):
    for j in range(3):
        put(g, "wood", grain(rbox((2.55, 0.045, 0.155), 0.025, (0, y - 0.045, z + (j - 1) * 0.335)), k + j), "#ffffff")
for x in (-2.35, 2.35):
    for z, y in ((0.95, -0.02), (-0.10, 0.78), (-1.10, 2.30)):
        put(g, "wood", grain(rbox((0.07, (y + 3.4) / 2, 0.07), 0.02, (x, (y - 3.4) / 2 - 0.07, z)), 2), "#ead2b4")
    put(g, "wood", grain(rbox((0.05, 0.05, 1.35), 0.02, (x, -1.2, -0.08)), 1), "#ead2b4")
g = "frame"
put(g, "wood", grain(rbox((0.60, 0.05, 0.045), 0.02, (0, 0.05, 0)), 1), "#ffffff")
put(g, "wood", grain(rbox((0.60, 0.05, 0.045), 0.02, (0, 1.15, 0)), 2), "#ffffff")
for x in (-0.55, 0.55):
    put(g, "wood", grain(rbox((0.05, 0.60, 0.045), 0.02, (x, 0.60, 0)), 3), "#ffffff")
put(g, "wood", grain(rbox((0.52, 0.52, 0.012), 0.008, (0, 0.60, -0.03)), 0), "#c9a884")
g = "pot"
put(
    g,
    "plain",
    lathe(
        [
            (0, 0),
            (0.26, 0),
            (0.285, 0.02),
            (0.34, 0.30),
            (0.385, 0.52),
            (0.40, 0.53),
            (0.425, 0.54),
            (0.43, 0.66),
            (0.415, 0.685),
            (0.385, 0.68),
            (0.375, 0.60),
            (0.36, 0.575),
        ],
        56,
        60,
    ),
    lambda V: lin("#c4704a") * (1 + 0.06 * nz(7)(V) + 0.04 * np.sin(V[:, 1] * 60))[:, None],
)
put(
    g,
    "plain",
    lathe([(0.375, 0.585), (0.25, 0.60), (0.12, 0.612), (0, 0.615)], 44, 14),
    lambda V: lin("#4a3326") * (1 + 0.35 * nz(23)(V))[:, None],
)

# ---------- before blooming: every kind looks the same, to keep the surprise ----------
g = "sprout"
stalk(g, [(0, -0.03, 0), (0.01, 0.10, 0), (0, 0.20, 0.01)], 0.018)
for s in (-1, 1):
    leafy(g, (0, 0.19, 0.01), (s, 0.55, 0.1), (0, 1, 0.2), 0.19, 0.34, tone=2, sway=0.1)
g = "young"
stalk(g, [(0, -0.03, 0), (0.02, 0.25, 0), (0, 0.52, 0.01)], 0.024)
foliage(g, 9, 0.48, 0.40, 0.26, seed=3)
g = "bud"
stalk(g, [(0, -0.03, 0), (0.03, 0.45, 0), (0, 0.92, 0.02)], 0.026)
foliage(g, 12, 0.70, 0.44, 0.26, seed=4)
put(
    g,
    "leaf",
    ball((0.095, 0.15, 0.095), (0, 1.02, 0.02), 16, 12),
    lambda V: mixc("#4f8a35", "#a9cf6a", np.clip((V[:, 1] - 0.88) * 3.5, 0, 1)),
    lambda V: np.full(len(V), 0.05),
)
for i in range(5):
    a = i / 5 * 2 * PI
    leafy(
        g,
        (math.cos(a) * 0.05, 0.90, 0.02 + math.sin(a) * 0.05),
        (math.cos(a) * 0.35, 1, math.sin(a) * 0.35),
        (math.cos(a), 0.1, math.sin(a)),
        0.20,
        0.22,
        tone=1,
        sway=0.05,
    )

# ---------- ten flowers ----------
F0 = (0.10, 0.35, 1)  # flowers face the player
g = "p_sun"
stalk(g, [(0, -0.03, 0), (0.05, 0.7, -0.02), (0, 1.38, 0.03)], 0.036)
foliage(g, 9, 0.95, 0.56, 0.36, seed=11, tone=1)
c = (0.0, 1.42, 0.09)
petals(g, c, 17, F0, 0.34, 0.19, "#f2a516", "#ffd53a", 0.10, 0.2, r0=0.17)
petals(g, (0, 1.42, 0.075), 17, F0, 0.36, 0.19, "#e48f0e", "#ffc428", 0.02, 0.2, 0.5, r0=0.17)
heart(g, c, F0, 0.20, "#5a3418", 0.35, 0.06)
g = "p_daisy"
foliage(g, 16, 0.34, 0.36, 0.2, seed=12)
for i, (x, y, z) in enumerate(
    ((0, 0.98, 0.08), (-0.27, 0.74, 0.12), (0.27, 0.80, 0.05), (0.10, 0.58, 0.26), (-0.12, 1.12, -0.12))
):
    stalk(g, [(x * 0.15, 0, z * 0.15), (x * 0.6, y * 0.55, z * 0.5), (x, y, z)], 0.016)
    u = (x * 0.8, 0.55, 0.9)
    petals(g, (x, y + 0.01, z + 0.02), 14, u, 0.165, 0.19, "#ffffff", "#f7f5ee", 0.12, 0.15, r0=0.045, rows=6)
    heart(g, (x, y + 0.015, z + 0.03), u, 0.062, "#f4b92e", 0.5, 0.05)
g = "p_cosmos"
foliage(g, 18, 0.62, 0.34, 0.10, seed=13, tone=1)
for i, (x, y, z) in enumerate(((0.02, 1.24, 0.05), (-0.30, 0.98, 0.10), (0.31, 1.04, 0.02), (0.14, 0.76, 0.26))):
    stalk(g, [(x * 0.15, 0, z * 0.15), (x * 0.7, y * 0.55, z * 0.5), (x, y, z)], 0.014)
    u = (x * 0.7, 0.5, 1)
    petals(
        g,
        (x, y + 0.01, z + 0.02),
        8,
        u,
        0.23,
        0.30,
        ["#d94f93", "#f3a9cc", "#e874ac", "#fbe0ec"][i],
        ["#f08abb", "#fbd3e4", "#f6a8cd", "#ffffff"][i],
        0.16,
        0.2,
        r0=0.03,
        rows=7,
    )
    heart(g, (x, y + 0.015, z + 0.035), u, 0.045, "#f0b52c", 0.6)
g = "p_poppy"
foliage(g, 14, 0.40, 0.42, 0.17, seed=14, tone=1)
for i, (x, y, z) in enumerate(((0.02, 1.12, 0.05), (-0.30, 0.82, 0.12), (0.30, 0.90, 0.04))):
    stalk(g, [(x * 0.15, 0, z * 0.15), (x * 1.1, y * 0.6, z * 0.5), (x, y, z)], 0.015)
    u = (x * 0.7, 0.75, 0.75)
    petals(g, (x, y, z), 4, u, 0.27, 0.62, "#8f1512", "#ee3d28", 0.62, -0.25, r0=0.015)
    petals(g, (x, y, z), 4, u, 0.25, 0.60, "#a81a14", "#f5553a", 0.85, -0.2, 0.5, r0=0.012)
    heart(g, (x, y + 0.035, z + 0.03), u, 0.05, "#23201c", 0.8)
g = "p_mari"
foliage(g, 20, 0.55, 0.34, 0.16, seed=15)
for i, (x, y, z) in enumerate(((0, 0.98, 0.06), (-0.27, 0.76, 0.12), (0.27, 0.80, 0.06), (0.05, 0.62, 0.28))):
    stalk(g, [(x * 0.15, 0, z * 0.15), (x * 0.7, y * 0.55, z * 0.5), (x, y, z)], 0.02)
    u = (x * 0.7, 0.75, 0.7)
    for k in range(4):
        petals(
            g,
            (x, y + 0.012 * k, z + 0.012 * k),
            13 - 2 * k,
            u,
            0.17 - 0.032 * k,
            0.30,
            ["#d95f0e", "#e8750f", "#f28a16", "#f8a21f"][k],
            ["#f5941e", "#ffae2b", "#ffbf3a", "#ffd058"][k],
            0.15 + 0.38 * k,
            0.1,
            k * 0.37,
            6,
            0.02,
        )
g = "p_tulip"
TP = lambda t: 0.30 * np.sin(PI * np.clip(t * 0.90 + 0.07, 0, 1) ** 0.85) ** 0.75
for i in range(6):
    a = i * 2.4
    leafy(
        g,
        (math.cos(a) * 0.06, 0, math.sin(a) * 0.06),
        (math.cos(a) * 0.42, 1, math.sin(a) * 0.42),
        (math.cos(a) * 0.3, 0.2, 1),
        0.78,
        0.12,
        tone=1,
        sway=0.1,
        droop=0.6,
    )
for i, (x, y, z) in enumerate(((0.02, 1.10, 0.04), (-0.24, 0.88, 0.08), (0.25, 0.94, 0.0))):
    stalk(g, [(x * 0.15, 0, z * 0.15), (x * 0.8, y * 0.55, z * 0.5), (x, y, z)], 0.022)
    u = (x * 0.3, 1, 0.12)
    petals(g, (x, y, z), 3, u, 0.36, 0.3, "#f7b84a", "#ef5a6f", 2.3, -0.55, r0=0.035, prof=TP)
    petals(g, (x, y, z), 3, u, 0.35, 0.3, "#f9c65c", "#f4788a", 2.0, -0.6, 0.5, r0=0.045, prof=TP)
g = "p_lav"
foliage(g, 22, 0.34, 0.36, 0.075, seed=17, tone=1)
q = np.random.default_rng(5)
for i in range(9):
    a = i * 2.4
    r = 0.06 + 0.24 * (i / 9) ** 0.5
    x, z = math.cos(a) * r, math.sin(a) * r * 0.8
    y = 1.10 - 0.25 * q.random()
    stalk(g, [(x * 0.3, 0, z * 0.3), (x * 0.8, y * 0.5, z * 0.8), (x * 1.25, y, z * 1.25)], 0.011)
    for k in range(16):
        t = k / 15
        b = a + k * 2.4
        put(
            g,
            "leaf",
            ball(
                (0.030 * (1.15 - 0.5 * t), 0.034, 0.030 * (1.15 - 0.5 * t)),
                (
                    x * (1 + 0.25 * (0.72 + 0.3 * t)) + math.cos(b) * 0.032,
                    y * (0.72 + 0.34 * t),
                    z * (1 + 0.25 * (0.72 + 0.3 * t)) + math.sin(b) * 0.032,
                ),
                7,
                5,
            ),
            ["#7a5cc0", "#9b7fe0", "#6848ae"][k % 3],
            lambda V: np.full(len(V), 0.05),
        )
g = "p_bell"
for i in range(9):
    a = i * 2.4
    leafy(
        g,
        (math.cos(a) * 0.05, 0, math.sin(a) * 0.05),
        (math.cos(a) * 0.6, 1, math.sin(a) * 0.6),
        (math.cos(a) * 0.3, 0.4, 1),
        0.66,
        0.075,
        tone=1,
        sway=0.12,
        droop=0.7,
    )
for s, (x, z, h) in enumerate(((0, 0.05, 1.18), (-0.22, 0.10, 0.95), (0.22, 0.0, 1.02))):
    P = cat(
        [(x * 0.2, 0, z * 0.2), (x * 0.8, h * 0.6, z), (x + 0.06, h, z + 0.02), (x + 0.22, h * 0.97, z + 0.08)],
        np.linspace(0, 1, 20),
    )
    stalk(g, P[::7], 0.018)
    for k in range(7):
        p = P[11 + k]
        d = 1 if k % 2 else -1
        c = p + V3(0.05 * d, -0.045, 0.05)
        b = lathe(
            [(0.004, 0.0), (0.036, -0.012), (0.050, -0.05), (0.052, -0.10), (0.075, -0.135), (0.082, -0.140)],
            14,
            12,
            tuple(c),
            (0.25, 0, 0.30 * d),
            flute=lambda a: 1 + 0.07 * np.cos(a * 6),
        )
        put(
            g,
            "leaf",
            b,
            lambda V, c=c: mixc("#6f86ea", "#4159c9", np.clip((c[1] - V[:, 1]) * 7, 0, 1)),
            lambda V: np.full(len(V), 0.06),
        )
g = "p_hib"
foliage(g, 20, 0.85, 0.46, 0.36, seed=19)
for i, (x, y, z) in enumerate(((0.03, 1.08, 0.20), (-0.30, 0.74, 0.24))):
    stalk(g, [(x * 0.15, 0.1, 0), (x * 0.8, y * 0.6, z * 0.4), (x, y, z)], 0.024)
    u = (x * 0.6, 0.3, 1)
    petals(g, (x, y, z), 5, u, 0.37, 0.47, "#8d1038", "#ff5d7d", 0.30, 0.5, r0=0.02, rows=10)
    e = V3(x, y, z) + unit(V3(*u)) * 0.30 + V3(0, 0.06, 0)
    put(
        g, "leaf", loft([(x, y, z), (V3(x, y, z) + e) / 2 + V3(0, 0.02, 0), e], [0.018, 0.016, 0.014], 8, 10), "#ffc9a0"
    )
    [
        put(
            g,
            "leaf",
            ball(0.018, e + V3(math.cos(k * 2.4) * 0.032, math.sin(k * 2.4) * 0.032, -0.012 * (k % 4)), 7, 5),
            "#ffd84f",
        )
        for k in range(9)
    ]
g = "p_orchid"
for i in range(6):
    a = i / 6 * 2 * PI + 0.3
    leafy(
        g,
        (math.cos(a) * 0.04, 0, math.sin(a) * 0.04),
        (math.cos(a), 0.42, math.sin(a) * 0.8),
        (0, 1, 0.1),
        0.52,
        0.20,
        tone=0,
        sway=0.05,
        droop=0.7,
    )
P = cat(
    [(0, 0, 0), (-0.10, 0.62, 0.0), (-0.02, 1.18, 0.05), (0.26, 1.36, 0.12), (0.50, 1.22, 0.18)], np.linspace(0, 1, 30)
)
stalk(g, P[::9], 0.018)
for k in range(6):
    c = P[13 + k * 3] + V3(0, -0.05, 0.07)
    u = (0.12 * (-1) ** k, 0.10, 1)
    petals(g, c, 3, u, 0.155, 0.26, "#5a78e6", "#b9cbff", 0.08, 0.2, 0.25, 7, 0.018)
    petals(g, c + V3(0, 0, 0.012), 2, u, 0.175, 0.40, "#4c69dc", "#a5bbff", 0.10, 0.2, 0, 7, 0.015)
    petals(g, c + V3(0, -0.012, 0.02), 1, (0, 0.5, 1), 0.10, 0.34, "#f7e27a", "#4336a8", 0.5, -0.2, 0.75, 6, 0.01)
    heart(g, c + V3(0, 0.005, 0.03), u, 0.022, "#ffffff", 0.9)

# ---------- branches in photos ----------
g = "snapB"
put(
    g,
    "bark",
    loft(
        [
            (-4.5, -0.30, -0.2),
            (-2.4, -0.16, -0.05),
            (-0.9, -PR0 if False else -0.115, 0),
            (0.9, -0.115, 0),
            (2.6, 0.02, -0.1),
            (4.6, 0.42, -0.3),
        ],
        [0.16, 0.13, 0.112, 0.108, 0.085, 0.05],
        20,
        90,
        (1, 1.15),
        bark(0.05),
    ),
    "#ffffff",
)
for i in range(12):
    s = [(-2.6, -0.05, -0.05), (2.9, 0.10, -0.12), (3.6, 0.22, -0.2), (-3.4, -0.12, -0.1)][i % 4]
    a = R.uniform(0, 2 * PI)
    leafy(
        g,
        s,
        (math.cos(a), R.uniform(0.3, 0.9), math.sin(a) * 0.4 + 0.2),
        (0, 0.4, 1),
        R.uniform(0.5, 0.75),
        0.27,
        tone=i,
    )
g = "snapF"  # white wooden fence
put(g, "plain", rbox((5, 0.10, 0.13), 0.03, (0, -0.10, 0)), vary("#f4f1e8", 0.03, 5))
for i in range(-6, 7):
    put(g, "plain", rbox((0.17, 1.6, 0.045), 0.02, (i * 0.62 + 0.31, -1.86, 0.0)), vary("#f1ede2", 0.04, 5))

bake(0.7, 32)
export(HERE + "/out/models3.js")
s = open(HERE + "/out/models3.js", encoding="utf-8").read()
s = (
    s.replace(
        "/* models.js: things in the scene, modelled and shaded with Blender. Made by props.py */",
        "/* models3.js: the garden corner and the branches in photos, modelled and shaded with Blender. Made by props3.py */",
    )
    .replace("const MODELS = ", "Object.assign(MODELS, ")
    .rstrip()
    .rstrip(";")
    + ");\n"
)
open(HERE + "/out/models3.js", "w", encoding="utf-8").write(s)
