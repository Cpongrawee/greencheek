import os

HERE = os.path.dirname(os.path.abspath(__file__)).replace("\\", "/")
"""props2.py: things in the big aviary: main perch with cups and tray, tree branch, rope ring, steel beam, birch stump and stone bath
   Every perch point is at (0,0,0) of its group, and the bird faces +z"""
import sys

sys.argv = ["props2", "-"]
src = open(HERE + "/props.py", encoding="utf-8").read()
exec(src[: src.index("# ---------- three perches")])
PARTS.clear()


def rope(P, r, m=8, tw=70, n=90):
    V, F, U = loft(P, [r] * len(P), m, n, (1, 1), lambda q, l: 0.16 * np.sin(q * 2 + l * tw), ends=False)
    k = 0.5 + 0.5 * np.sin(np.tile(np.linspace(0, 2 * PI, m + 1), n) * 2 + U[:, 1] * tw)
    return (V, F, U), (lambda W: mixc("#c4ab80", "#f3e6c8", k))


PR = 0.115

# ---------- three main perches: straight in the middle for walking, both ends rise with side branches ----------
X = np.concatenate(
    [[-3.6, -3.585, -3.55, -3.48], np.linspace(-3.36, 3.36, 29), [3.48, 3.55, 3.585, 3.6]]
)  # more points near the ends, so they look round
arm = lambda x: (
    x,
    -PR + 0.16 * max(0, abs(x) - 1.75) ** 1.6 + 0.010 * math.sin(x * 4) * min(1, max(0, abs(x) - 1.0)),
    0.10 * math.sin(x * 1.7) * min(1, max(0, abs(x) - 1.5)),
)
trunk = [
    (0.30, -0.16, -0.02),
    (0.22, -0.55, -0.05),
    (0.10, -1.2, -0.07),
    (0.03, -2.4, -0.05),
    (0, -5, -0.03),
    (0, -12, 0),
    (0, -21.7, 0),
]
UVS.add("leaf")  # leaves in this file have veins (img/leaf.webp)


def stand(g, mat, kn, tl):
    r = [
        0.074
        + 0.040 * math.sin(PI * min(1, max(0, 0.5 + x / 7.4))) ** 0.8
        + 0.012 * math.exp(-(((x - 0.3) / 0.16) ** 2))
        + 0.009 * math.exp(-(((x + 1.0) / 0.1) ** 2))
        for x in X
    ]
    r = [
        a * (1 - 0.38 * smooth(2.7, 3.5, abs(x))) * math.sqrt(max(0.0004, 1 - max(0, (abs(x) - 3.54) / 0.06) ** 2))
        for a, x in zip(r, X)
    ]
    put(g, mat, loft([arm(x) for x in X], r, 22, 142, tl, bark(kn), ends=False), "#ffffff")
    put(g, mat, loft(trunk, (0.085, 0.10, 0.125, 0.15, 0.18, 0.24, 0.40), 18, 60, tl, bark(kn), ends=0.6), "#ffffff")
    for P, rr in (
        ([(2.2, 0.0, 0), (2.42, 0.42, -0.12), (2.52, 0.85, -0.25), (2.50, 1.25, -0.32)], (0.050, 0.038, 0.026, 0.010)),
        ([(-2.15, 0.0, 0), (-2.45, 0.40, -0.16), (-2.55, 0.82, -0.26)], (0.046, 0.030, 0.010)),
        ([(-3.0, 0.12, 0.05), (-3.2, 0.55, 0.14), (-3.22, 0.95, 0.16)], (0.036, 0.026, 0.01)),
        (
            [(2.98, 0.08, -0.09), (3.14, 0.36, -0.02), (3.38, 0.58, 0.02), (3.46, 0.84, 0.0)],
            (0.036, 0.028, 0.019, 0.008),
        ),
    ):
        put(g, mat, loft(P, rr, 10, 18, tl, bark(kn)), "#ffffff")
    for i, (x, y, z, dx, dz) in enumerate(
        (
            (2.45, 0.5, -0.14, 1, 0.3),
            (2.51, 0.78, -0.22, -1, 0.4),
            (2.53, 1.0, -0.28, 1, 0.2),
            (2.50, 1.25, -0.32, 0.1, 0.3),
            (-2.48, 0.45, -0.18, -1, 0.35),
            (-2.54, 0.66, -0.23, 0.9, 0.3),
            (-2.55, 0.82, -0.26, -0.3, 0.4),
            (-3.21, 0.7, 0.15, -0.9, 0.4),
            (-3.22, 0.95, 0.16, 0.5, 0.4),
            (3.15, 0.38, -0.02, -1, 0.4),
            (3.38, 0.58, 0.02, 1, 0.3),
            (3.46, 0.84, 0.0, 0.2, 0.4),
        )
    ):
        leafy(g, (x, y, z), (dx, 0.55, dz), (0, 0.35, 1), 0.46 + 0.07 * (i % 3), 0.235, tone=i)


stand("stand0", "bark", 0.045, (1, 1.15))
stand("stand1", "birch", 0.012, (1, 1.15))
g = "stand2"
put(g, "wood", grain(loft([(-3.4, -PR, 0), (3.4, -PR, 0)], [0.090, 0.090], 22, 26, line=True), 1), "#ffffff")
n = 40 * 16
t = np.linspace(0, 1, n)
a = t * 40 * 2 * PI
P = np.stack([-1.20 + 2.40 * t, -PR + np.sin(a) * 0.098, np.cos(a) * 0.098], -1)
V, F, U = loft(P, [0.0315] * n, 8, n, (1, 1), lambda q, l: 0.10 * np.sin(q * 3 + l * 60), ends=False)
q = np.tile(np.linspace(0, 2 * PI, 9), n)
tw = 0.5 + 0.5 * np.sin(q * 3 + U[:, 1] * 60)
put(g, "plain", (V, F, U), lambda V: mixc("#c9b48e", "#f7edd8", tw))
for s in (-1, 1):
    put(g, "wood", grain(loft([(s * 1.95, -PR, 0), (s * 2.05, -PR, 0)], [0.145, 0.145], 26, 12), 2), "#f3d3b0")
    put(g, "plain", torus(0.094, 0.03, (s * 1.215, -PR, 0), (0, 0, PI / 2), 40, 10), "#e8d8b6")
put(
    g,
    "wood",
    grain(
        loft(
            [(0.30, -0.18, -0.02), (0.28, -1.0, -0.04), (0.2, -4, -0.03), (0, -12, 0), (0, -21.7, 0)],
            [0.085, 0.10, 0.13, 0.17, 0.26],
            20,
            40,
            ends=0.5,
        ),
        1,
    ),
    "#ffffff",
)


# ---------- food cup, water cup, brass rings on the perch, and floor tray ----------
def cup(g, body, rim):
    put(
        g,
        "gloss",
        lathe(
            [
                (0, -0.21),
                (0.17, -0.21),
                (0.20, -0.20),
                (0.27, -0.12),
                (0.325, -0.02),
                (0.345, 0.07),
                (0.348, 0.10),
                (0.335, 0.112),
                (0.318, 0.10),
                (0.305, 0.04),
                (0.25, -0.08),
                (0.16, -0.155),
                (0, -0.165),
            ],
            56,
            48,
        ),
        lambda V: np.where((V[:, 1] > 0.078)[:, None], lin(rim), lin(body)),
    )
    put(g, "brass", torus(0.338, 0.020, (0, -0.015, 0), seg=64, sec=10), "#cfa052")
    s = -1  # the arm runs back towards the perch
    put(
        g,
        "brass",
        loft(
            [(s * 0.345, -0.02, 0), (s * 0.46, -0.05, 0.0), (s * 0.56, -0.105, 0), (s * 0.66, -PR, 0)],
            [0.022, 0.022, 0.024, 0.03],
            12,
            18,
        ),
        "#cfa052",
    )


cup("cupF", "#fbf4e8", "#ec7a68")
cup("cupW", "#e9f3f4", "#5fa9c4")
g = "tray"
put(
    g,
    "wood",
    turned(
        lathe(
            [
                (0, -0.10),
                (1.86, -0.10),
                (1.95, -0.09),
                (1.99, -0.04),
                (2.0, 0.06),
                (1.985, 0.15),
                (1.95, 0.165),
                (1.915, 0.15),
                (1.90, 0.06),
                (1.86, 0.012),
                (1.80, 0.010),
            ],
            96,
            40,
        ),
        1.9,
        2,
    ),
    "#ffffff",
)
put(g, "plain", lathe([(1.82, 0.008), (0.9, 0.008), (0, 0.008)], 60, 6), "#b98a5e")
paper = lambda V: lin("#efe6d2") * (1 + 0.035 * nz(5)(V) + 0.02 * np.sin(V[:, 0] * 9) * np.sin(V[:, 2] * 9))[:, None]
put(
    "paper",
    "plain",
    lathe([(1.84, 0.048), (1.80, 0.032), (1.70, 0.024), (1.2, 0.022), (0.6, 0.021), (0, 0.020)], 72, 14),
    paper,
)

# ---------- branch of the big tree ----------
# The branch runs to the big tree trunk in the backdrop, tree(2.35, 1.45) in aviary.py, which the game projects 48 units away. So it grows from the real tree instead of floating
# Vertex colours here are not wood colours: lower red = closer to the trunk colour, lower green = fading into the trunk (material limb in js/world.js)
g = "limbT"
P = [
    (15.2, -2.5, -12.4),
    (13.2, -1.85, -10.8),
    (11.0, -1.40, -8.0),
    (8.2, -1.0, -4.7),
    (5.4, -0.66, -2.1),
    (3.0, -0.34, -0.62),
    (1.5, -0.15, -0.06),
    (0, -PR, 0),
    (-1.5, -0.09, 0.02),
    (-2.9, 0.10, -0.12),
    (-4.2, 0.55, -0.4),
    (-5.3, 1.15, -0.7),
]
shade = lambda V: np.stack([1 - smooth(6.0, 12.4, V[:, 0]), 1 - smooth(12.9, 14.5, V[:, 0]), np.ones(len(V))], -1)
put(
    g,
    "bark",
    loft(
        P, [0.95, 0.80, 0.62, 0.48, 0.36, 0.24, 0.135, 0.118, 0.108, 0.092, 0.060, 0.02], 22, 150, (2, 1.15), bark(0.05)
    ),
    shade,
)
for Q, rr in (
    ([(3.0, -0.36, -0.60), (2.7, 0.45, -0.78), (2.9, 1.35, -0.98), (2.6, 2.25, -1.08)], (0.12, 0.085, 0.055, 0.018)),
    ([(-2.4, 0.02, -0.05), (-2.75, 0.62, 0.05), (-2.65, 1.25, 0.1)], (0.055, 0.036, 0.012)),
    ([(5.4, -0.72, -2.1), (5.15, -1.75, -1.85), (5.45, -2.65, -1.65)], (0.12, 0.07, 0.016)),
    ([(8.3, -0.9, -4.8), (7.95, 0.1, -4.5), (8.35, 1.05, -4.4)], (0.14, 0.08, 0.018)),
):
    put(g, "bark", loft(Q, rr, 12, 30, (1, 1.15), bark(0.04)), shade)
for i in range(46):
    seg = [
        ((2.65, 2.15, -1.08), 1.0),
        ((2.8, 1.25, -0.93), 0.8),
        ((-2.68, 1.15, 0.08), 0.8),
        ((-4.9, 0.95, -0.6), 1.1),
        ((-3.9, 0.45, -0.35), 0.8),
        ((5.4, -2.45, -1.7), 0.9),
        ((-5.3, 1.15, -0.7), 0.7),
    ][i % 7]
    b = np.array(seg[0]) + R.normal(0, 0.16, 3) * seg[1]
    a = R.uniform(0, 2 * PI)
    leafy(
        g,
        b,
        (math.cos(a), R.uniform(0.1, 0.7), math.sin(a) * 0.6 + 0.25),
        (R.normal(0, 0.3), 0.5, 1),
        R.uniform(0.55, 0.85),
        0.27,
        tone=i,
        sway=0.35,
    )
RL = np.random.default_rng(5)  # leaves near the trunk use their own random sequence, so everything else stays the same
for i in range(14):
    b = np.array([(8.35, 1.0, -4.4), (8.1, 0.4, -4.5)][i % 2]) + RL.normal(0, 0.18, 3)
    a = RL.uniform(0, 2 * PI)
    leafy(
        g,
        b,
        (math.cos(a), RL.uniform(0.1, 0.7), math.sin(a) * 0.6 + 0.25),
        (RL.normal(0, 0.3), 0.5, 1),
        RL.uniform(0.6, 0.9),
        0.27,
        tone=i,
        sway=0.35,
    )

# ---------- hanging wooden ring wrapped in rope ----------
g = "hoop"
R0 = 1.75
C0 = R0 - PR + 0.0
put(g, "wood", grain(torus(R0, 0.082, (0, C0, 0), (PI / 2, 0, 0), 120, 16), 2), "#ffffff")
n = 17 * 16
t = np.linspace(-1, 1, n)
th = t * 0.62
a = t * 17 * PI
rr = R0 + np.cos(a) * 0.092
P = np.stack([np.sin(th) * rr, C0 - np.cos(th) * rr, np.sin(a) * 0.092], -1)
V, F, U = loft(P, [0.030] * n, 8, n, (1, 1), lambda q, l: 0.10 * np.sin(q * 3 + l * 60), ends=False)
q = np.tile(np.linspace(0, 2 * PI, 9), n)
tw = 0.5 + 0.5 * np.sin(q * 3 + U[:, 1] * 60)
put(g, "plain", (V, F, U), lambda V: mixc("#c9b48e", "#f7edd8", tw))
q, c = rope([(0, 14, 0), (0, 8, 0), (0, C0 + R0 + 0.05, 0)], 0.034, 6, 34, 160)
put(g, "plain", q, c)
put(g, "brass", torus(0.13, 0.03, (0, C0 + R0 + 0.10, 0), (PI / 2, 0, 0), 36, 10), "#cfa052")
q, c = rope([(1.05, C0 + 1.42, 0), (1.05, C0 + 0.9, 0.02), (1.05, C0 + 0.35, 0)], 0.020, 6, 60, 36)
put(g, "plain", q, c)
for i, (y, h) in enumerate(((0.42, "#f0657f"), (0.20, "#ffcf63"), (-0.02, "#5fb0dd"))):
    put(
        g,
        "gloss",
        rbox((0.15, 0.085, 0.13), 0.04, (1.05, C0 + y, 0), (0.05 * i, i * 0.8, 0.06 * (i % 2 * 2 - 1))),
        vary(h, 0.05, 6),
    )

# ---------- white steel beam under the roof ----------
g = "beam"
put(g, "gloss", loft([(-26, -PR, 0), (0, -PR, 0), (26, -PR, 0)], [0.112] * 3, 22, 40, line=True), "#eceee6")
for x in (-5.2, 5.2):
    put(g, "gloss", loft([(x - 0.16, -PR, 0), (x + 0.16, -PR, 0)], [0.17, 0.17], 22, 10), "#dfe2d8")
    put(g, "gloss", loft([(x, 0, 0), (x * 1.02, 6, -0.5), (x * 1.05, 14, -1.4)], [0.07, 0.07, 0.07], 14, 24), "#eceee6")
for i in range(9):
    x = -9.5 + i * 0.55 + R.normal(0, 0.1)
    y0 = -PR - 0.1
    pts = [
        (x, y0, 0.02),
        (x + 0.1 * math.sin(i), y0 - 0.9 - 0.2 * (i % 3), 0.10),
        (x + 0.16 * math.sin(i * 2), y0 - 2.0 - 0.5 * (i % 4), 0.05),
    ]
    put(g, "leaf", loft(pts, [0.022, 0.018, 0.008], 6, 18), G1)
    [
        leafy(
            g,
            np.array(pts[0]) * (1 - f) + np.array(pts[2]) * f,
            (R.normal(0, 0.7), -0.5, R.uniform(0.1, 0.8)),
            (0, 0.3, 1),
            R.uniform(0.34, 0.52),
            0.30,
            tone=k,
        )
        for k, f in enumerate(np.linspace(0.12, 0.98, 7))
    ]

# ---------- birch stump by the door ----------
g = "stump"
put(
    g,
    "birch",
    loft(
        [
            (-1.9, 1.35, -0.35),
            (-1.45, 0.55, -0.22),
            (-0.9, 0.05, -0.08),
            (0, -PR, 0),
            (0.95, -0.10, 0.02),
            (1.9, 0.12, -0.10),
            (2.6, 0.62, -0.25),
        ],
        [0.035, 0.070, 0.098, 0.116, 0.112, 0.080, 0.02],
        20,
        90,
        (1, 1.15),
        bark(0.012),
    ),
    "#ffffff",
)
put(
    g,
    "birch",
    loft(
        [(0.45, -0.15, -0.01), (0.38, -0.9, -0.06), (0.2, -2.6, -0.08), (0.05, -7, 0), (0, -16.6, 0)],
        [0.10, 0.14, 0.19, 0.25, 0.34],
        20,
        60,
        (1, 1.15),
        bark(0.012),
        ends=0.6,
    ),
    "#ffffff",
)
for i in range(16):
    seg = [(-1.88, 1.3, -0.34), (2.55, 0.58, -0.24), (-1.6, 0.8, -0.27)][i % 3]
    b = np.array(seg) + R.normal(0, 0.07, 3)
    a = R.uniform(0, 2 * PI)
    leafy(
        g,
        b,
        (math.cos(a), R.uniform(0.2, 0.8), math.sin(a) * 0.5 + 0.3),
        (0, 0.4, 1),
        R.uniform(0.38, 0.58),
        0.27,
        tone=i + 1,
    )

# ---------- stone bath: the edge is at (0,0,0), the middle at z=-1.95 ----------
g = "basin"
stone = lambda V: (
    lin("#d9cfbc")
    * (1 + 0.07 * nz(2.6)(V) + 0.05 * nz(9)(V))[:, None]
    * np.where(
        (V[:, 1] < -0.20)[:, None] & ((V[:, 0] ** 2 + (V[:, 2] + 1.95) ** 2) < 3.2)[:, None],
        np.array([0.80, 0.93, 0.92]),
        1.0,
    )
)
fl = lambda a: 1 + 0.028 * np.cos(a * 14)
put(
    g,
    "gloss",
    lathe(
        [
            (0.0, -1.02),
            (0.55, -1.00),
            (1.10, -0.86),
            (1.62, -0.58),
            (1.93, -0.26),
            (2.04, -0.08),
            (2.055, -0.015),
            (2.02, 0.025),
            (1.95, 0.035),
            (1.88, 0.010),
            (1.80, -0.07),
            (1.66, -0.22),
            (1.42, -0.36),
            (1.05, -0.46),
            (0.6, -0.50),
            (0, -0.51),
        ],
        112,
        90,
        (0, 0, -1.95),
        flute=fl,
    ),
    stone,
)
put(
    g,
    "plain",
    lathe(
        [
            (1.35, -14.7),
            (1.38, -14.3),
            (1.15, -13.9),
            (0.95, -13.5),
            (0.62, -12.6),
            (0.47, -10.5),
            (0.42, -7.5),
            (0.46, -4.4),
            (0.60, -2.6),
            (0.86, -1.7),
            (0.98, -1.32),
            (0.90, -1.12),
            (0.70, -1.0),
            (0.5, -0.96),
        ],
        64,
        90,
        (0, 0, -1.95),
    ),
    stone,
)
put(g, "plain", torus(0.52, 0.10, (0, -4.2, -1.95), seg=48), stone)
for i, a in enumerate((0.6, 1.05, 2.3, 3.9, 4.4, 5.4)):
    rr = [1.02, 0.86, 1.12, 0.95, 1.2, 0.7][i]
    put(
        g,
        "gloss",
        ball(
            (0.17 + 0.05 * (i % 3), 0.085, 0.13 + 0.04 * (i % 2)),
            (math.sin(a) * rr, -0.46 + 0.10 * (rr - 0.8), -1.95 + math.cos(a) * rr),
            20,
            12,
        ),
        vary(["#a89c8b", "#8f9a94", "#c2a98d"][i % 3], 0.08, 5),
    )  # pebbles in the bath
# curved brass tap beside the bath
put(
    g,
    "brass",
    loft(
        [
            (-1.75, -0.9, -3.35),
            (-1.72, 0.5, -3.35),
            (-1.66, 1.25, -3.28),
            (-1.40, 1.72, -3.05),
            (-1.02, 1.74, -2.72),
            (-0.82, 1.48, -2.55),
            (-0.80, 1.30, -2.53),
        ],
        [0.085, 0.080, 0.075, 0.070, 0.066, 0.062, 0.070],
        18,
        60,
    ),
    "#cfa052",
)
put(
    g,
    "brass",
    lathe([(0.13, 0), (0.15, 0.02), (0.15, 0.09), (0.12, 0.12), (0.085, 0.14)], 30, 14, (-1.735, 0.55, -3.35)),
    "#cfa052",
)
put(
    g,
    "brass",
    loft([(-1.735, 0.78, -3.35), (-1.95, 0.86, -3.18), (-2.10, 0.88, -3.05)], [0.035, 0.032, 0.045], 12, 12),
    "#cfa052",
)
put(g, "gloss", ball((0.075, 0.075, 0.075), (-2.13, 0.885, -3.03)), "#ec7a68")
put(
    g,
    "brass",
    loft([(-1.75, -0.9, -3.35), (-1.72, -1.3, -3.1), (-1.4, -1.35, -2.75)], [0.085, 0.08, 0.07], 14, 16),
    "#cfa052",
)
# ---------- enamel water jug: the spout is at (0,0,0) and points to -x ----------
g = "jug"
J0 = (0.52, -0.42, 0)
put(
    g,
    "gloss",
    lathe(
        [
            (0, -0.36),
            (0.24, -0.36),
            (0.275, -0.33),
            (0.30, -0.18),
            (0.285, 0.06),
            (0.225, 0.26),
            (0.20, 0.36),
            (0.225, 0.44),
            (0.235, 0.445),
            (0.215, 0.42),
            (0.19, 0.35),
            (0.21, 0.24),
            (0.265, 0.05),
            (0.27, -0.18),
            (0.24, -0.31),
            (0, -0.32),
        ],
        56,
        70,
        J0,
    ),
    lambda V: np.where((V[:, 1] > 0.008)[:, None], lin("#3f7f95"), lin("#f4f8f6")),
)
put(
    g,
    "gloss",
    loft(
        [(0.40, -0.10, 0), (0.24, -0.04, 0), (0.10, 0.0, 0), (0.0, 0.015, 0)],
        [(0.10, 0.13), (0.085, 0.10), (0.060, 0.07), (0.042, 0.05)],
        18,
        20,
        ends=False,
    ),
    "#f4f8f6",
)
put(
    g,
    "gloss",
    loft(
        [(0.74, -0.02, 0), (0.96, 0.0, 0), (1.05, -0.20, 0), (0.98, -0.44, 0), (0.80, -0.58, 0)],
        [0.036, 0.034, 0.034, 0.034, 0.036],
        12,
        40,
    ),
    "#3f7f95",
)
# matt stone bath
for q in PARTS:
    if q[0] == "basin" and q[1] == "gloss" and len(q[2]) > 4000:
        q[1] = "plain"
bake(0.9, 40)
export(HERE + "/out/models2.js")
s = open(HERE + "/out/models2.js", encoding="utf-8").read()
s = (
    s.replace(
        "/* models.js: things in the scene, modelled and shaded with Blender. Made by props.py */",
        "/* models2.js: things in the big aviary, modelled and shaded with Blender. Made by props2.py */",
    )
    .replace("const MODELS = ", "Object.assign(MODELS, ")
    .rstrip()
    .rstrip(";")
    + ");\n"
)
open(HERE + "/out/models2.js", "w", encoding="utf-8").write(s)
