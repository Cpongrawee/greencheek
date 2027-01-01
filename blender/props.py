import os

HERE = os.path.dirname(os.path.abspath(__file__)).replace("\\", "/")
"""props.py: everything the bird touches: perches, swing, branches, bath, incubator, nest, egg, dish, toys, training set"""
import sys

sys.path.insert(0, HERE)
from sculpt import *

only = set(sys.argv[1:])
want = lambda g: (
    g in only if g in ("finger", "palm", "syringe") else not only or g in only
)  # the old hands and syringe, now made by hands.py
nz = lambda s, k=1.0: (
    lambda V: (
        k
        * (
            np.sin(V[:, 0] * 7.1 * s + 1.3) * np.sin(V[:, 1] * 6.3 * s + 0.4)
            + np.sin(V[:, 2] * 8.7 * s + V[:, 0] * 4 * s)
        )
        * 0.5
    )
)
vary = lambda h, k=0.08, s=3: lambda V: lin(h) * (1 + k * nz(s)(V))[:, None]
G1, G2, G3 = "#2f7a35", "#8fc552", "#4f9a3e"


def leafy(g, at, d, n, L, w=0.24, sway=0.5, tone=0, droop=0.45):  # glossy leaf, coloured from base to tip
    q = leaf(at, d, n, L, w, droop)
    t = q[2][:, 1]
    u = np.abs(q[2][:, 0] - 0.5) * 2
    c = (
        mixc([G1, "#2a6b45", "#3d8a34"][tone % 3], [G2, "#62ad6e", "#a9d25c"][tone % 3], t * 0.8)
        * (1 + 0.35 * np.exp(-((u / 0.1) ** 2)) * (1 - t))[:, None]
    )
    put(g, "leaf", q, lambda V: c, lambda V: t * t * L * sway)


def grain(q, k=0, s=2.4):
    return (
        q[0],
        q[1],
        np.stack(
            [q[2][:, 1] / s + k * 0.17, 0.215 + 0.2 * (k % 4) + 0.17 * (0.5 - np.abs(q[2][:, 0] % 1 - 0.5)) * 2 * 0.95],
            -1,
        ),
    )  # wooden log


def turned(q, r, k=0):
    return (
        q[0],
        q[1],
        np.stack([q[2][:, 0] * 2 * PI * r / 2.4, 0.215 + 0.2 * (k % 4) + 0.16 * q[2][:, 1]], -1),
    )  # turned wood


def bud(at, d):
    return loft([at, np.array(at) + np.array(d) * 0.5, np.array(at) + np.array(d)], [0.014, 0.017, 0.004], 8, 6)


bark = lambda k: (
    lambda a, l: k * (np.sin(a * 5 + l * 3) * 0.5 + np.sin(a * 11 - l * 7 + 1) * 0.3 + np.sin(l * 23 + a * 2) * 0.25)
)

# ---------- three perches ----------
X = np.linspace(-3.0, 2.9, 25)
arm = lambda y0=-0.1, w=0.2: [
    (
        x,
        y0 + max(0, abs(x) - 0.6) ** 1.8 * w + (0.012 * math.sin(x * 5) if abs(x) > 0.6 else 0),
        0.05 * math.sin(x * 2.4) * min(1, max(0, abs(x) - 0.5)),
    )
    for x in X
]
trunk = [
    (0.62, -0.14, -0.03),
    (0.42, -0.50, -0.10),
    (0.20, -1.2, -0.13),
    (0.06, -2.4, -0.08),
    (0, -4.6, -0.05),
    (0, -8, 0),
]


def stand(g, mat, kn, tl, trunk_r=(0.075, 0.085, 0.105, 0.13, 0.15, 0.16)):
    r = [
        0.052
        + 0.048 * math.sin(PI * min(1, max(0, 0.5 + x / 6.2))) ** 0.7
        + 0.012 * math.exp(-(((x - 0.62) / 0.16) ** 2))
        + 0.010 * math.exp(-(((x + 1.35) / 0.1) ** 2))
        for x in X
    ]
    put(g, mat, loft(arm(), r, 20, 110, tl, bark(kn)), "#ffffff")
    put(g, mat, loft(trunk, trunk_r, 16, 34, tl, bark(kn), ends=0.6), "#ffffff")
    for P, rr in (
        (
            [(1.12, -0.05, 0), (1.27, 0.24, -0.08), (1.36, 0.56, -0.15), (1.40, 0.80, -0.18)],
            (0.042, 0.032, 0.022, 0.010),
        ),
        ([(-1.28, -0.02, 0), (-1.52, 0.24, -0.11), (-1.62, 0.54, -0.19)], (0.038, 0.026, 0.010)),
        ([(-2.0, 0.16, 0), (-2.2, 0.5, 0.06), (-2.26, 0.8, 0.05)], (0.034, 0.024, 0.01)),
    ):
        put(g, mat, loft(P, rr, 10, 16, tl, bark(kn)), "#ffffff")
    for i, (x, y, z, dx, dz) in enumerate(
        (
            (1.29, 0.30, -0.09, 1, 0.3),
            (1.345, 0.50, -0.14, -1, 0.4),
            (1.38, 0.66, -0.16, 1, 0.2),
            (1.40, 0.80, -0.18, 0.1, 0.3),
            (-1.55, 0.30, -0.12, -1, 0.35),
            (-1.60, 0.44, -0.17, 0.9, 0.3),
            (-1.62, 0.55, -0.19, -0.3, 0.4),
            (-2.24, 0.66, 0.05, -0.9, 0.4),
            (-2.26, 0.8, 0.05, 0.5, 0.4),
            (2.2, 0.34, 0.04, 0.3, 0.5),
        )
    ):
        leafy(g, (x, y, z), (dx, 0.55, dz), (0, 0.35, 1), 0.34 + 0.05 * (i % 3), 0.25, tone=i)


if want("stand0"):
    stand("stand0", "bark", 0.045, (1, 1.15))
if want("stand1"):
    stand("stand1", "birch", 0.012, (1, 1.15))
if want("stand2"):
    g = "stand2"
    put(g, "wood", grain(loft([(-3.0, -0.1, 0), (3.0, -0.1, 0)], [0.082, 0.082], 20, 24, line=True), 1), "#ffffff")
    n = 27 * 16
    t = np.linspace(0, 1, n)
    a = t * 27 * 2 * PI
    y = np.stack([lin("#f4e8cf")] * 1)
    P = np.stack([-0.80 + 1.60 * t, -0.1 + np.sin(a) * 0.098, np.cos(a) * 0.098], -1)
    V, F, U = loft(P, [0.0315] * n, 8, n, (1, 1), lambda q, l: 0.10 * np.sin(q * 3 + l * 60), ends=False)
    q = np.tile(np.linspace(0, 2 * PI, 9), n)
    tw = 0.5 + 0.5 * np.sin(q * 3 + U[:, 1] * 60)
    put(g, "plain", (V, F, U), lambda V: mixc("#c9b48e", "#f7edd8", tw))
    for s in (-1, 1):
        put(g, "wood", grain(loft([(s * 1.02, -0.1, 0), (s * 1.10, -0.1, 0)], [0.135, 0.135], 26, 12), 2), "#f3d3b0")
        put(g, "plain", torus(0.088, 0.03, (s * 0.815, -0.1, 0), (0, 0, PI / 2), 40, 10), "#e8d8b6")
    put(
        g,
        "wood",
        grain(
            loft(
                [(0.62, -0.16, -0.02), (0.62, -1.0, -0.06), (0.5, -3, -0.05), (0.4, -8, 0)],
                [0.075, 0.08, 0.1, 0.12],
                18,
                24,
                ends=0.5,
            ),
            1,
        ),
        "#ffffff",
    )


# ---------- swing, branch and bird bath ----------
def rope(P, r, m=8, tw=70, n=90):
    V, F, U = loft(P, [r] * len(P), m, n, (1, 1), lambda q, l: 0.16 * np.sin(q * 2 + l * tw), ends=False)
    k = 0.5 + 0.5 * np.sin(np.tile(np.linspace(0, 2 * PI, m + 1), n) * 2 + U[:, 1] * tw)
    return (V, F, U), (lambda W: mixc("#c4ab80", "#f3e6c8", k))


if want("swing"):
    g = "swing"
    put(g, "wood", grain(loft([(-0.50, -1.91, 0), (0.50, -1.91, 0)], [0.056, 0.056], 18, 18), 3), "#ffffff")
    for x in (-0.38, 0.38):
        q, c = rope([(x, 4.4, 0), (x, 1, 0), (x, -1.80, 0)], 0.019, 6, 60, 90)
        put(g, "plain", q, c)
        put(g, "gloss", ball((0.075, 0.06, 0.075), (x, -1.785, 0)), "#ee7566")
        put(g, "gloss", ball((0.055, 0.045, 0.055), (x, -1.69, 0)), "#ffd173")
        put(g, "plain", ball((0.05, 0.055, 0.05), (x, -1.985, 0)), "#ead9b4")
if want("limb"):
    g = "limb"
    P = [
        (10.2, -21.7, -4.2),
        (9.6, -12, -3.9),
        (8.2, -5.0, -3.4),
        (6.3, -1.75, -2.9),
        (4.2, -1.05, -2.6),
        (2.75, -0.62, -2.42),
        (1.95, -0.06, -2.37),
        (1.42, 0.335, -2.32),
        (0.98, 0.462, -2.29),
        (0.60, 0.585, -2.25),
        (0.36, 0.76, -2.2),
    ]
    put(
        g,
        "bark",
        loft(
            P, [0.52, 0.38, 0.28, 0.21, 0.17, 0.125, 0.092, 0.078, 0.068, 0.042, 0.014], 18, 110, (1, 1.15), bark(0.05)
        ),
        "#ffffff",
    )  # the base grows out of the ground instead of floating
    put(
        g,
        "bark",
        loft(
            [(1.72, 0.10, -2.35), (1.86, 0.52, -2.30), (1.78, 0.92, -2.24)],
            [0.05, 0.03, 0.009],
            12,
            24,
            (1, 1.15),
            bark(0.04),
        ),
        "#ffffff",
    )
    for i, (x, y, z, dx) in enumerate(
        (
            (0.37, 0.75, -2.2, -0.9),
            (0.40, 0.74, -2.2, 0.7),
            (0.60, 0.60, -2.24, -0.9),
            (0.80, 0.54, -2.26, 0.5),
            (1.60, 0.24, -2.3, -0.8),
            (1.83, 0.5, -2.3, 0.9),
            (1.84, 0.66, -2.27, -0.9),
            (1.79, 0.9, -2.24, 0.3),
            (2.2, -0.2, -2.34, 0.7),
            (2.6, -0.5, -2.38, 0.9),
        )
    ):
        leafy(g, (x, y, z), (dx, 0.5, 0.35), (0, 0.4, 1), 0.36 + 0.06 * (i % 3), 0.26, tone=i + 1)
if want("bath"):
    g = "bath"
    stone = lambda V: lin("#e9e1d2") * (1 + 0.06 * nz(4)(V))[:, None]
    put(
        g,
        "gloss",
        lathe(
            [
                (0.32, -9.0),
                (0.20, -7),
                (0.14, -3.2),
                (0.115, -2.0),
                (0.12, -1.66),
                (0.21, -1.50),
                (0.46, -1.38),
                (0.64, -1.22),
                (0.685, -1.10),
                (0.665, -1.068),
                (0.62, -1.078),
                (0.575, -1.12),
                (0.50, -1.2),
                (0.30, -1.275),
                (0.0, -1.30),
            ],
            44,
            44,
            (0, 0, -5.4),
        ),
        stone,
    )
    put(g, "gloss", torus(0.135, 0.03, (0, -1.72, -5.4), seg=36), stone)

# ---------- table ----------
if want("table"):
    g = "table"
    pr = [
        (0, -0.30),
        (2.35, -0.30),
        (2.45, -0.292),
        (2.485, -0.27),
        (2.50, -0.235),
        (2.50, -0.17),
        (2.488, -0.135),
        (2.46, -0.113),
        (2.42, -0.105),
        (2.36, -0.105),
        (2.28, -0.105),
        (2.0, -0.105),
        (1.7, -0.105),
        (1.5, -0.105),
        (1.36, -0.105),
        (1.26, -0.105),
        (1.19, -0.105),
        (1.14, -0.105),
        (1.08, -0.105),
        (0.98, -0.105),
        (0.86, -0.105),
        (0.74, -0.105),
        (0.62, -0.105),
        (0.5, -0.105),
        (0, -0.105),
    ]
    V, F, U = lathe(pr, 80, len(pr), line=True)
    put(g, "wood", (V, F, np.stack([V[:, 0] / 2.6 + 0.03, V[:, 2] / 2.6 + V[:, 1] * 0.12 + 0.185], -1)), "#ffffff")
    put(
        g,
        "wood",
        grain(loft([(0, -0.25, 0), (0, -1.6, 0), (0, -9, 0)], [0.26, 0.17, 0.22], 24, 16, ends=False), 1),
        "#ffffff",
    )


# ---------- incubator: turned wood base, ceramic dish, brass rim ----------
def straws(g, n, place, cols, L=(0.3, 0.62), r=0.0085, seg=4, rows=6, lim=9):
    for i in range(n):
        p, d, bow = place(i)
        l = R.uniform(*L)
        d = np.array(d, float)
        d /= np.linalg.norm(d)
        q = np.linspace(-0.5, 0.5, 4)[:, None]
        P = np.array(p) + d * l * q + np.array(bow) * (q**2 * -1 + 0.12) * l
        q = np.hypot(P[:, 0], P[:, 2])
        P[:, [0, 2]] *= np.minimum(1, lim / np.maximum(q, 1e-6))[:, None]
        c = lin(cols[R.integers(len(cols))]) * R.uniform(0.82, 1.15)
        rr = r * R.uniform(0.7, 1.25)
        put(
            g,
            "straw",
            loft(P, [rr * 0.55, rr, rr, rr * 0.4], seg, rows, ends=False),
            lambda V, c=c: np.broadcast_to(c, V.shape),
        )


HAY = ["#d9b36a", "#e8c98a", "#c79a4e", "#f0d9a2", "#b98d47", "#cfae62"]


def ringnest(R0, w, y0, h):  # straw wound into a nest ring
    def f(i):
        a = R.uniform(0, 2 * PI)
        k = R.uniform(-1, 1)
        r = R0 + k * w
        y = y0 + h * math.sqrt(max(0, 1 - k * k)) * R.uniform(0.35, 1.0)
        t = np.array([math.cos(a), 0, -math.sin(a)])
        o = np.array([math.sin(a), 0, math.cos(a)])
        return o * r + [0, y, 0], t + o * R.normal(0, 0.28) + [0, R.normal(0, 0.16), 0], -o * 1.1 * (1 / R0) * 0.5

    return f


if want("inc"):
    g = "inc"
    put(
        g,
        "wood",
        turned(
            lathe(
                [
                    (0.98, -0.105),
                    (1.11, -0.100),
                    (1.135, -0.06),
                    (1.12, -0.01),
                    (1.09, 0.03),
                    (1.085, 0.06),
                    (1.05, 0.078),
                    (1.0, 0.08),
                ],
                80,
                24,
            ),
            1.1,
            2,
        ),
        "#ffffff",
    )
    put(
        g,
        "gloss",
        lathe(
            [
                (1.045, 0.06),
                (1.05, 0.098),
                (1.03, 0.112),
                (0.985, 0.112),
                (0.955, 0.102),
                (0.93, 0.094),
                (0.5, 0.092),
                (0, 0.092),
            ],
            80,
            30,
        ),
        "#fbf5ea",
    )
    put(g, "brass", torus(1.048, 0.020, (0, 0.108, 0), seg=80, sec=10), "#d9a650")
    # brass humidity gauge and water cup
    put(
        g,
        "gloss",
        lathe(
            [
                (0.135, 0),
                (0.165, 0.02),
                (0.182, 0.07),
                (0.19, 0.115),
                (0.182, 0.128),
                (0.17, 0.122),
                (0.158, 0.085),
                (0.09, 0.07),
                (0, 0.068),
            ],
            40,
            26,
            (0.63, 0.092, 0.30),
        ),
        "#79b9d6",
    )
    tilt = (0.95, 0, 0)
    put(
        g,
        "brass",
        lathe(
            [
                (0.02, -0.035),
                (0.128, -0.035),
                (0.145, -0.02),
                (0.147, 0.012),
                (0.138, 0.024),
                (0.126, 0.016),
                (0.122, 0.004),
            ],
            40,
            18,
            (-0.62, 0.215, 0.36),
            tilt,
        ),
        "#d6a24a",
    )
    put(g, "gloss", lathe([(0.126, 0.003), (0.06, 0.004), (0, 0.004)], 40, 6, (-0.62, 0.215, 0.36), tilt), "#fffaf0")
    put(g, "brass", loft([(-0.62, 0.10, 0.34), (-0.62, 0.16, 0.345)], [0.05, 0.035], 16, 8), "#d6a24a")
    m = np.array(Euler(tilt).to_matrix())
    dial = lambda a, r: tuple(np.array([-0.62, 0.215, 0.36]) + m @ np.array([math.sin(a) * r, 0.007, -math.cos(a) * r]))
    for i in range(9):
        a = (i - 4) * 0.5
        put(
            g,
            "gloss",
            loft([dial(a, 0.092), dial(a, 0.108)], [0.0045, 0.0045], 6, 4),
            "#39786b" if 3 <= i <= 5 else "#b9b2a4",
        )
    put("needle", "gloss", loft([(0, 0, 0.03), (0, 0, -0.095)], [0.007, 0.0035], 8, 6), "#e4475f")
    put("needle", "brass", ball((0.016, 0.01, 0.016), (0, 0.004, 0), 14, 8), "#d6a24a")
    straws(g, 270, ringnest(0.43, 0.20, 0.115, 0.20), HAY)
    straws(
        g,
        70,
        lambda i: (
            lambda a, r: (
                [math.sin(a) * r, 0.115 + 0.03 * R.random(), math.cos(a) * r],
                [R.normal(), R.normal(0, 0.12), R.normal()],
                [0, 0.25, 0],
            )
        )(R.uniform(0, 6.28), 0.36 * math.sqrt(R.random())),
        HAY,
    )
    put(
        g,
        "plain",
        lathe([(0.52, 0.09), (0.49, 0.125), (0.41, 0.165), (0.34, 0.16), (0.27, 0.125), (0, 0.115)], 40, 16),
        lambda V: lin("#c2954c") * (1 + 0.25 * nz(16)(V))[:, None],
    )
    put(
        "knob",
        "wood",
        turned(
            lathe(
                [
                    (0.02, 0),
                    (0.05, 0.004),
                    (0.058, 0.02),
                    (0.036, 0.045),
                    (0.040, 0.07),
                    (0.082, 0.105),
                    (0.095, 0.15),
                    (0.078, 0.195),
                    (0.035, 0.215),
                    (0, 0.218),
                ],
                30,
                26,
            ),
            0.08,
            3,
        ),
        "#ffffff",
    )

# ---------- nest: clay bowl, straw and a warming lamp ----------
if want("nest"):
    g = "nest"
    put(
        g,
        "plain",
        lathe(
            [
                (0.0, -0.105),
                (0.60, -0.105),
                (0.70, -0.095),
                (0.90, 0.02),
                (1.02, 0.18),
                (1.06, 0.30),
                (1.055, 0.345),
                (1.02, 0.355),
                (0.985, 0.33),
                (0.95, 0.22),
                (0.82, 0.08),
                (0.6, 0.0),
                (0, -0.03),
            ],
            64,
            34,
        ),
        lambda V: mixc("#b86a45", "#d98f63", np.clip(V[:, 1] * 1.6 + 0.25 + 0.15 * nz(5)(V), 0, 1)),
    )
    straws(g, 340, ringnest(0.68, 0.19, 0.10, 0.27), HAY, (0.35, 0.62), 0.0105, lim=0.905)
    straws(
        g,
        200,
        lambda i: (
            lambda a, r: (
                [math.sin(a) * r, 0.035 + 0.06 * r + 0.035 * R.random(), math.cos(a) * r],
                [R.normal(), R.normal(0, 0.1), R.normal()],
                [0, 0.25, 0],
            )
        )(R.uniform(0, 6.28), 0.66 * math.sqrt(R.random())),
        HAY[:4],
        (0.3, 0.6),
        lim=0.74,
    )
    put(
        g,
        "plain",
        lathe([(0.97, 0.25), (0.84, 0.29), (0.66, 0.17), (0.5, 0.06), (0, 0.03)], 48, 18),
        lambda V: lin("#c2954c") * (1 + 0.25 * nz(16)(V))[:, None],
    )
    put(
        g,
        "brass",
        loft(
            [
                (-1.32, -0.10, -0.62),
                (-1.36, 0.8, -0.66),
                (-1.24, 1.75, -0.56),
                (-0.92, 2.10, -0.36),
                (-0.66, 2.02, -0.23),
            ],
            [0.032] * 5,
            12,
            36,
        ),
        "#cfa052",
    )
    put(
        g,
        "brass",
        lathe(
            [(0.0, 0), (0.22, 0), (0.235, 0.012), (0.22, 0.035), (0.06, 0.05), (0.032, 0.08)],
            40,
            20,
            (-1.32, -0.105, -0.62),
        ),
        "#cfa052",
    )
    T_ = (0.18, 0, 0.32)
    V, F, U = lathe(
        [(0.365, -0.20), (0.372, -0.19), (0.33, -0.06), (0.22, 0.08), (0.11, 0.16), (0.07, 0.22), (0.0, 0.235)],
        44,
        24,
        (-0.56, 1.86, -0.16),
        T_,
    )
    put(g, "gloss", (V, F, U), "#ee7566")
    V, F, U = lathe(
        [(0.0, 0.20), (0.09, 0.15), (0.20, 0.07), (0.31, -0.06), (0.352, -0.19), (0.365, -0.20)],
        44,
        16,
        (-0.56, 1.86, -0.16),
        T_,
    )
    put(g, "plain", (V, F, U), "#ffe9bf")
    put("bulb", "plain", ball((0.10, 0.12, 0.10), (-0.52, 1.74, -0.14)), "#fff2cc")

# ---------- dish and syringe ----------
if want("dish"):
    put(
        "dish",
        "gloss",
        lathe(
            [
                (0, 0),
                (0.20, 0),
                (0.22, 0.008),
                (0.30, 0.085),
                (0.345, 0.165),
                (0.35, 0.195),
                (0.335, 0.205),
                (0.315, 0.19),
                (0.27, 0.11),
                (0.19, 0.055),
                (0, 0.045),
            ],
            48,
            34,
        ),
        lambda V: np.where((V[:, 1] > 0.172)[:, None], lin("#ee7f8a"), lin("#fdf8ee")),
    )
if want("syringe"):
    g = "syringe"
    put(
        g,
        "gloss",
        lathe(
            [
                (0.010, 0),
                (0.018, 0.002),
                (0.020, 0.05),
                (0.028, 0.15),
                (0.034, 0.165),
                (0.098, 0.195),
                (0.104, 0.21),
                (0.098, 0.222),
                (0.08, 0.222),
            ],
            28,
            44,
        ),
        "#ffffff",
    )
    put(
        g,
        "gloss",
        lathe([(0.098, 0.815), (0.150, 0.815), (0.156, 0.828), (0.150, 0.842), (0.098, 0.842)], 32, 16),
        "#ffffff",
    )
    put(g, "gloss", loft([(0, 0.80, 0), (0, 1.10, 0)], [0.030, 0.030], 14, 8), "#f6f3ec")
    put(
        g,
        "gloss",
        lathe([(0, 1.095), (0.108, 1.095), (0.118, 1.108), (0.116, 1.128), (0.10, 1.138), (0, 1.138)], 32, 20),
        "#ee6f7d",
    )

# ---------- hanging toys ----------
if want("toy0"):
    g = "toy0"
    q, c = rope([(0, 5.2, 0), (0, 2, 0), (0, 0.3, 0), (0, -0.36, 0)], 0.017, 6, 70, 110)
    put(g, "plain", q, c)
    cols = ["#f0657f", "#ffcf63", "#5fb0dd", "#9bd07a", "#f4a261"]
    y = 0.74
    for i, (k, hgt) in enumerate(
        (("ball", 0.15), ("cube", 0.22), ("ball", 0.15), ("disc", 0.10), ("cube", 0.22), ("ball", 0.15))
    ):
        y -= hgt / 2 + 0.006
        c = vary(cols[(i * 2 + 1) % 5], 0.05, 6)
        put(
            g,
            "gloss",
            ball((0.098, 0.078, 0.098), (0, y, 0))
            if k == "ball"
            else rbox((0.118, 0.108, 0.10), 0.035, (0, y, 0), (0.04 * i, i * 0.7, 0.05 * (i % 2 * 2 - 1)))
            if k == "cube"
            else lathe(
                [(0, -0.045), (0.13, -0.045), (0.155, -0.02), (0.155, 0.02), (0.13, 0.045), (0, 0.045)],
                36,
                20,
                (0, y, 0),
            ),
            c,
        )
        y -= hgt / 2
    for i in range(3):
        a = i * 2.1
        q, c = rope(
            [
                (0, -0.28, 0),
                (math.sin(a) * 0.05, -0.42, math.cos(a) * 0.05),
                (math.sin(a) * 0.09, -0.60, math.cos(a) * 0.09),
            ],
            0.012,
            6,
            70,
            26,
        )
        put(g, "plain", q, c)
if want("toy1"):
    g = "toy1"
    q, c = rope([(0, 5.2, 0), (0, 2, 0), (0, 0.42, 0)], 0.017, 6, 70, 100)
    put(g, "plain", q, c)
    V, F, U = torus(0.315, 0.036, (0, 0.05, 0), (PI / 2, 0, 0.35), 80, 16)
    put(g, "wood", grain((V, F, U), 1), "#ffffff")
    m = np.array(Euler((PI / 2, 0, 0.35)).to_matrix())
    for i in range(7):
        t = (i - 3) * 0.30 + PI
        p = m @ np.array([math.sin(t) * 0.315, 0, math.cos(t) * 0.315]) + [0, 0.05, 0]
        put(g, "gloss", ball((0.066, 0.066, 0.066), p, 20, 14), ["#f0657f", "#ffcf63", "#5fb0dd", "#9bd07a"][i % 4])
    q, c = rope([(0, -0.27, 0), (0, -0.33, 0)], 0.012, 6, 70, 6)
    put(g, "plain", q, c)
    put(
        g,
        "brass",
        lathe(
            [
                (0.135, -0.545),
                (0.150, -0.54),
                (0.128, -0.50),
                (0.108, -0.44),
                (0.09, -0.375),
                (0.05, -0.335),
                (0, -0.325),
            ],
            40,
            40,
        ),
        "#e2b04f",
    )
    put(
        g, "brass", lathe([(0, -0.35), (0.08, -0.38), (0.10, -0.44), (0.12, -0.50), (0.135, -0.545)], 40, 20), "#b98a38"
    )
    put(g, "brass", ball(0.036, (0, -0.555, 0)), "#c99a44")
if want("toy2"):
    g = "toy2"
    q, c = rope([(0, 5.2, 0), (0, 2, 0), (0, 0.28, 0)], 0.017, 6, 70, 100)
    put(g, "plain", q, c)
    for i in range(17):  # woven rattan ball
        ax = Vector(R.normal(size=3)).normalized()
        u = ax.orthogonal().normalized()
        v = ax.cross(u)
        a = np.linspace(0, 2 * PI, 32)
        rr = 0.235 + 0.012 * np.sin(a * 5 + i)
        P = np.array(u)[None] * (np.cos(a) * rr)[:, None] + np.array(v)[None] * (np.sin(a) * rr)[:, None] + [0, 0.03, 0]
        put(g, "plain", loft(P, [0.0165] * 32, 6, 32, ends=False), vary(["#d9ab6e", "#c8965a", "#e8c48c"][i % 3], 0.06))
    cols = ["#f0657f", "#ffcf63", "#5fb0dd", "#9bd07a", "#f4e3c1", "#b79cf0"]
    for i in range(16):
        a = i * 2.4
        b = R.uniform(-1.2, 0.5)
        d = np.array([math.cos(a) * math.cos(b), math.sin(b), math.sin(a) * math.cos(b)])
        q = leaf(
            np.array([0, 0.03, 0]) + d * 0.12,
            d + [0, -0.35, 0],
            (d[2], 0.4, -d[0] + 0.3),
            R.uniform(0.3, 0.46),
            0.05,
            0.8,
            0.1,
            9,
            3,
            prof=lambda t: 0.05 + 0 * t,
            wave=0.09,
        )
        put(g, "leaf", q, cols[i % 6], lambda V, q=q: q[2][:, 1] ** 2 * 0.18)

# ---------- ball training set ----------
if want("kit"):
    g = "kit"
    for s in (-1, 1):
        put(
            g,
            "brass",
            loft(
                [
                    (s * 0.40, -0.13, 0.05),
                    (s * 0.52, 0.02, 0.30),
                    (s * 0.62, 0.34, 0.62),
                    (s * 0.66, 0.68, 0.90),
                    (s * 0.66, 0.735, 0.95),
                ],
                [0.020] * 5,
                12,
                36,
            ),
            "#cfa052",
        )
        put(g, "brass", torus(0.105, 0.022, (s * 0.40, -0.1, 0.0), (0, 0, PI / 2), 36, 10), "#cfa052")
    put(
        g,
        "gloss",
        lathe(
            [
                (0, 0.73),
                (0.06, 0.73),
                (0.115, 0.77),
                (0.142, 0.825),
                (0.138, 0.84),
                (0.125, 0.83),
                (0.09, 0.785),
                (0, 0.765),
            ],
            40,
            40,
            (-0.66, 0, 0.95),
        ),
        "#fbf3e4",
    )
    c, nb, nr = np.array([0.66, 0, 0.95]), 22, 9
    for j in range(nr):
        y = 0.775 + 0.235 * j / (nr - 1)
        r0 = 0.172 + 0.062 * j / (nr - 1)
        a = np.linspace(0, 2 * PI, nb * 4 + 1)
        rr = r0 + 0.0095 * np.cos(a * nb / 2 + j * PI)
        put(
            g,
            "straw",
            loft(
                np.stack([np.sin(a) * rr, 0 * a + y, np.cos(a) * rr], -1) + c,
                [(0.0135, 0.0165)] * len(a),
                5,
                len(a),
                ends=False,
            ),
            ["#d6a765", "#c8944f"][j % 2],
        )
    for i in range(nb):
        a = i / nb * 2 * PI
        put(
            g,
            "straw",
            loft(
                [
                    (math.sin(a) * 0.170 + 0.66, 0.755, math.cos(a) * 0.170 + 0.95),
                    (math.sin(a) * 0.235 + 0.66, 1.015, math.cos(a) * 0.235 + 0.95),
                ],
                [0.009, 0.009],
                6,
                6,
            ),
            "#b9843f",
        )
    put(
        g,
        "straw",
        torus(0.236, 0.021, (0.66, 1.02, 0.95), seg=60, sec=10, bump=lambda a, b: 0.12 * np.sin(b * 2 + a * 34)),
        "#c08a45",
    )
    put(
        g,
        "straw",
        lathe([(0, 0.752), (0.165, 0.752), (0.178, 0.765), (0.165, 0.778), (0, 0.778)], 40, 16, (0.66, 0, 0.95)),
        "#c8944f",
    )
    V, F, U = ball(0.1, seg=36, rows=24)
    put(
        "ball",
        "gloss",
        (V, F, U),
        lambda V: np.where((np.abs(V[:, 1]) < 0.021)[:, None], lin("#fff6ea"), lin("#ee5d73")),
    )

# ---------- hand ----------
SK, SD, SL, PK = "#d99e79", "#b9785a", "#efc3a3", "#e88f78"


def skinc(V, joints, tips, lightY=None):
    c = np.broadcast_to(lin(SK), V.shape).copy()
    g = lambda P, r: np.max([np.exp(-((np.linalg.norm(V - np.array(p), axis=1) / r) ** 2)) for p in P], axis=0)[:, None]
    c = c * (1 - 0.42 * g(joints, 0.10)) + 0.42 * g(joints, 0.10) * lin(PK)
    c = c * (1 - 0.45 * g(tips, 0.13)) + 0.45 * g(tips, 0.13) * lin("#f0a088")
    return c * (1 + 0.03 * nz(9)(V))[:, None]


def cuff(g, a, d, r0):  # knitted ribbed cuff
    a, d = np.array(a, float), np.array(d, float)
    d /= np.linalg.norm(d)
    rib = lambda q, l: 0.035 * np.cos(q * 26) ** 3
    P = [a - d * 0.02, a + d * 0.05, a + d * 0.17, a + d * 0.29, a + d * 0.33]
    put(
        g,
        "knit",
        loft(P, [r0 * 0.93, r0 * 1.03, r0 * 1.06, r0 * 1.04, r0 * 0.96], 104, 12, (1, 1), rib, ends=False),
        "#ee7566",
    )
    put(
        g,
        "knit",
        loft([a + d * 0.03, a + d * 0.031, a + d * 0.032], [r0 * 0.93, r0 * 0.8, r0 * 0.6], 40, 4, ends=False),
        "#a34a40",
    )
    V, F, U = loft(
        [a + d * 0.28, a + d * 0.36, a + d * 0.8, a + d * 1.6, a + d * 3.4],
        [r0 * 0.96, r0 * 1.12, r0 * 1.22, r0 * 1.34, r0 * 1.6],
        54,
        46,
        (1, 1),
        lambda q, l: 0.022 * np.cos(q * 18) + 0.012 * np.cos(l * 40) * np.cos(q * 18),
        ends=False,
    )
    put(g, "knit", (V, F, U), "#f7ecd8")


if want("finger"):
    g = "finger"
    I = [(0.80, -0.215, -0.02), (0.26, -0.118, 0.0), (-0.17, -0.104, 0.012), (-0.52, -0.112, 0.02)]
    M_ = [(0.80, -0.40, -0.03), (0.38, -0.375, 0.0), (0.285, -0.405, 0.17), (0.50, -0.43, 0.235)]
    N_ = [(0.86, -0.575, -0.03), (0.47, -0.555, 0.0), (0.385, -0.585, 0.16), (0.585, -0.605, 0.22)]
    Q_ = [(0.93, -0.73, -0.02), (0.61, -0.715, 0.0), (0.535, -0.735, 0.13), (0.69, -0.755, 0.185)]
    H = [(1.30, -0.50, 0.10), (1.04, -0.27, 0.235), (0.76, -0.185, 0.285), (0.53, -0.165, 0.265)]

    def f(P):
        d = chain(P, I, [0.142, 0.121, 0.107, 0.090], 0.04)
        d = smin(d, cone(P, I[1], I[1], 0.128, 0.128), 0.03)
        palm = smin(
            cone(P, (0.86, -0.27, -0.03), (1.38, -0.62, -0.02), 0.165, 0.17, (1, 1, 1)),
            cone(P, (0.96, -0.66, -0.02), (1.38, -0.78, 0), 0.135, 0.16),
            0.22,
        )
        palm = smin(palm, cone(P, (1.38, -0.70, 0), (2.0, -1.32, 0), 0.19, 0.20), 0.16)
        d = smin(d, palm, 0.07)
        for C, r in (
            (M_, [0.135, 0.122, 0.106, 0.086]),
            (N_, [0.128, 0.114, 0.099, 0.081]),
            (Q_, [0.110, 0.096, 0.084, 0.070]),
        ):
            e = chain(P, C, r, 0.025)
            d = smin(d, e, 0.022)
        th = chain(P, H, [0.165, 0.132, 0.112, 0.088], 0.05)
        d = smin(d, th, 0.035)
        for c, dr, r in ((I[3], (-1, -0.02, 0), 0.1), (H[3], (-1, 0.08, 0), 0.1)):
            pass
        return d

    V, F, U = solid(f, (-0.72, -1.55, -0.32), (2.0, 0.08, 0.48), 0.0165, 9000)
    tips = [(-0.60, -0.11, 0.02), (0.44, -0.16, 0.30), (0.56, -0.43, 0.29), (0.64, -0.6, 0.27), (0.74, -0.75, 0.23)]
    joints = [I[1], I[2], M_[1], M_[2], N_[1], N_[2], Q_[1], H[1], H[2], (0.80, -0.12, 0.03)]
    put(g, "skin", (V, F, U), skinc(V, joints, tips))

    def nail(c, d, n, L, w):
        V, F, U = ball((w, 0.016, L), (0, 0, 0), 22, 14)
        n = Vector(n).normalized()
        d = Vector(d).normalized()
        x = d.cross(n).normalized()
        n = x.cross(d)
        m = np.array([x, n, d]).T
        F = F[:, ::-1]
        V[:, 1] -= 0.42 * V[:, 0] ** 2 / w * 0.9
        put(
            g,
            "nail",
            (V @ m.T + np.array(c), F, U),
            lambda q: mixc(
                "#f3bfae", "#fbe3d8", np.clip(((q - np.array(c)) @ np.array(d)) / L * 0.5 + 0.45, 0, 1) ** 3
            ),
        )

    nail((-0.545, -0.040, 0.055), (-1, -0.10, 0.02), (-0.10, 0.9, 0.38), 0.070, 0.052)
    nail((0.505, -0.088, 0.300), (-1, 0.06, -0.1), (-0.12, 0.80, 0.60), 0.068, 0.055)
    nail((0.545, -0.405, 0.318), (0.95, -0.08, 0.2), (-0.18, 0.25, 0.95), 0.050, 0.046)
    nail((0.625, -0.585, 0.298), (0.95, -0.08, 0.2), (-0.18, 0.22, 0.95), 0.046, 0.042)
    nail((0.725, -0.742, 0.252), (0.95, -0.08, 0.2), (-0.18, 0.2, 0.95), 0.038, 0.035)
    cuff(g, (1.62, -0.94, 0), (1, -1, 0), 0.245)
if want("palm"):
    g = "palm"
    TH = [(0.62, -0.16, 0.42), (0.28, -0.045, 0.72), (-0.06, 0.055, 0.77), (-0.27, 0.10, 0.72)]

    def f(P):
        d = ell(P, (0.02, -0.16, 0.02), (0.86, 0.20, 0.66))
        d = smin(d, cone(P, (0.55, -0.17, 0), (1.35, -0.42, 0), 0.20, 0.17, (1, 0.9, 1.35)), 0.16)
        d = smin(d, cone(P, (1.35, -0.42, 0), (2.0, -0.95, 0), 0.19, 0.20), 0.12)
        d = smax(d, -ell(P, (-0.05, 0.52, 0), (0.92, 0.56, 0.70)), 0.10)
        for i in range(4):
            z = -0.435 + i * 0.268
            l = (0.84, 1.0, 1.03, 0.92)[i]
            r = (0.118, 0.134, 0.138, 0.130)[i]
            C = [
                (-0.55, -0.13, z),
                (-0.90 * l, -0.085, z * 1.02),
                (-1.14 * l, 0.055, z * 0.97),
                (-1.20 * l, 0.235, z * 0.92),
            ]
            d = smin(d, chain(P, C, [r * 1.06, r, r * 0.90, r * 0.74], 0.03), 0.035)
        return smin(d, chain(P, TH, [0.19, 0.142, 0.118, 0.092], 0.05), 0.07)

    V, F, U = solid(f, (-1.5, -1.3, -0.75), (2.0, 0.42, 1.0), 0.019, 9000)
    tips = [(-1.2 * l, 0.30, z) for l, z in ((0.84, -0.40), (1, -0.15), (1.03, 0.09), (0.92, 0.34))] + [
        (-0.34, 0.12, 0.70)
    ]
    c = skinc(
        V, [(-0.9, -0.03, -0.44), (-0.9, -0.03, -0.17), (-0.92, -0.03, 0.1), (-0.84, -0.03, 0.37), TH[1], TH[2]], tips
    )
    k = np.clip((V[:, 1] + 0.16) / 0.12, 0, 1)[:, None] * (V[:, 0] < 0.75)[:, None] * 0.35
    put(g, "skin", (V, F, U), c * (1 - k) + lin(SL) * k)
    cuff(g, (1.52, -0.56, 0), (1, -0.82, 0), 0.245)
# falling moult feathers
if want("plume"):
    q = leaf(
        (0, -0.2, 0),
        (0, 1, 0),
        (0, 0, 1),
        0.46,
        0.13,
        0.25,
        0.25,
        18,
        7,
        prof=lambda t: 0.13 * np.sin(PI * np.clip(t * 0.94 + 0.05, 0, 1) ** 0.8) ** 0.6,
        wave=0.0,
    )
    put("plume", "leaf", q, "#ffffff")
    put(
        "plume",
        "plain",
        loft([(0, -0.27, 0.004), (0, 0.0, 0.012), (0, 0.2, -0.01)], [0.007, 0.006, 0.002], 6, 12),
        "#fff7ea",
    )

bake()
export(HERE + "/out/models.js")
