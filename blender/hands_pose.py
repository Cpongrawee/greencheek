# Hand poses (used by hands.py). Same axes as the game: x right, y up, z towards the player
def fk(m, fwd, dor, L, ang, spread=0.0):
    """Bends each joint from the base of the finger towards the palm"""
    fwd, dor = unit(fwd), unit(dor)
    side = np.cross(fwd, dor)
    fwd = unit(fwd * math.cos(spread) + side * math.sin(spread))
    P = [np.array(m, float)]
    a = 0
    for l, g_ in zip(L, ang):
        a += math.radians(g_)
        P.append(P[-1] + (fwd * math.cos(a) - dor * math.sin(a)) * l)
    return P


if "palm" in WANT:  # left hand, palm up, fingers pointing left, thumb on the player's side
    M = [(-0.46, -0.145, 0.37), (-0.54, -0.185, 0.13), (-0.51, -0.180, -0.12), (-0.41, -0.145, -0.35)]
    L = [(0.50, 0.32, 0.26), (0.55, 0.36, 0.27), (0.51, 0.34, 0.27), (0.41, 0.25, 0.24)]
    D = (0, -1, 0)
    FG = [
        Finger(fk(m, (-1, 0, 0), D, l, a, s), r, None)
        for m, l, a, s, r in zip(
            M,
            L,
            ((8, 24, 20), (10, 27, 22), (13, 30, 24), (18, 32, 26)),
            (-0.10, -0.01, 0.06, 0.15),
            (0.128, 0.132, 0.127, 0.112),
        )
    ]
    TH = Finger(
        [(0.42, -0.155, 0.46), (0.10, -0.045, 0.70), (-0.22, 0.035, 0.74), (-0.47, 0.085, 0.69)],
        0.138,
        (0.10, 0.15, 1),
        True,
    )

    def f(P):
        d = palmblock(
            P,
            (0.80, -0.245, 0),
            (1.95, -0.94, 0),
            M,
            (0, 0, 1),
            (0, 1, 0),
            1.0,
            ((0.60, -0.20, 0.26), (0.22, -0.12, 0.52), 0.20, 0.165),
            ((0.62, -0.21, -0.24), (-0.05, -0.16, -0.37), 0.165, 0.150),
            ((-0.05, 0.53, 0.0), (0.86, 0.56, 0.60)),
        )
        for q in FG:
            d = smin(d, q.f(P), 0.045)
        return smin(d, TH.f(P), 0.075)

    for q in FG + [TH]:
        q.nail("palm")
    bakehand(
        "palm",
        f,
        FG + [TH],
        (-1.80, -1.3, -0.80),
        (2.0, 0.60, 1.0),
        9500,
        creases=[
            ([(-0.44, -0.05, 0.34), (-0.30, -0.06, 0.10), (-0.33, -0.06, -0.16), (-0.40, -0.05, -0.44)], 0.9),
            ([(-0.40, -0.05, 0.42), (-0.16, -0.07, 0.16), (0.06, -0.07, -0.10), (0.20, -0.07, -0.34)], 0.8),
            ([(-0.38, -0.05, 0.44), (-0.02, -0.07, 0.30), (0.30, -0.06, 0.16), (0.62, -0.07, 0.06)], 1.0),
        ],
        veins=[([(1.5, -0.44, 0.10), (1.1, -0.22, 0.06), (0.80, -0.05, 0.04)])],
        pal=(0, 1, 0),
        back=0.6,
    )
    cuff("palm", (1.50, -0.65, 0), (1, -0.60, 0), 0.312)

if "finger" in WANT:  # right hand offering a finger, seen from the thumb side. The top of the index finger is at y = 0
    D, Fw, Tw = unit((0.05, 0.93, -0.36)), unit((-1, 0.03, 0)), unit((0, 0.36, 0.93))
    m0 = A3(0.62, -0.150, 0.0)
    M = [m0, m0 + A3(0.05, -0.10, -0.255), m0 + A3(0.13, -0.20, -0.49), m0 + A3(0.24, -0.29, -0.70)]
    I = Finger([m0, (0.10, -0.118, 0.012), (-0.29, -0.104, 0.02), (-0.60, -0.108, 0.02)], 0.110, (0, 1, 0.05))
    FG = [I] + [
        Finger(fk(m, Fw, D, l, a, s), r)
        for m, l, a, s, r in zip(
            M[1:],
            ((0.52, 0.35, 0.27), (0.49, 0.33, 0.27), (0.40, 0.25, 0.24)),
            ((72, 92, 44), (76, 96, 46), (80, 98, 48)),
            (0.04, 0.02, 0),
            (0.134, 0.129, 0.114),
        )
    ]
    TH = Finger(
        [(1.10, -0.52, 0.20), (0.80, -0.47, 0.33), (0.47, -0.43, 0.37), (0.20, -0.40, 0.345)],
        0.142,
        (-0.05, 0.35, 0.94),
        True,
    )

    def f(P):
        d = palmblock(
            P,
            (1.46, -0.62, -0.30),
            (2.05, -1.22, -0.30),
            M,
            Tw,
            -D,
            1.02,
            ((1.28, -0.60, -0.05), (0.98, -0.52, 0.20), 0.20, 0.17),
            ((1.34, -0.74, -0.52), (0.98, -0.60, -0.66), 0.16, 0.15),
        )
        for q in FG:
            d = smin(d, q.f(P), 0.035)
        return smin(d, TH.f(P), 0.055)

    for q in FG + [TH]:
        q.nail("finger")
    v0 = lambda m, k: [
        (1.55, -0.52, -0.30 + k),
        tuple(np.array((1.05, -0.23, -0.32 + k * 1.4))),
        tuple(np.array(m) + D * 0.16 + A3(0.14, 0, 0)),
    ]
    bakehand(
        "finger",
        f,
        FG + [TH],
        (-0.80, -1.6, -1.2),
        (2.05, 0.14, 0.62),
        9800,
        veins=[v0(M[0], 0.10), v0(M[1], 0.0), v0(M[2], -0.10)],
        pal=-D,
    )
    cuff("finger", (1.74, -0.905, -0.30), (1, -1.0, 0), 0.315)

if "grip" in WANT:  # hand with the syringe along y: index and middle finger wrap around it, the other two are relaxed
    FG = [
        Finger(p, r)
        for p, r in (
            ([(0.42, 1.27, -0.30), (0.355, 0.900, 0.010), (0.105, 0.800, 0.212), (-0.165, 0.800, 0.185)], 0.111),
            ([(0.47, 1.06, -0.38), (0.375, 0.660, -0.005), (0.105, 0.560, 0.214), (-0.180, 0.560, 0.183)], 0.114),
            ([(0.55, 0.88, -0.42), (0.560, 0.440, -0.160), (0.440, 0.350, 0.110), (0.250, 0.390, 0.235)], 0.110),
            ([(0.64, 0.73, -0.42), (0.700, 0.360, -0.250), (0.640, 0.245, -0.050), (0.500, 0.250, 0.110)], 0.097),
        )
    ]
    J, TM = np.array((0.68, 1.38, -0.22)), np.array((-0.07, 1.525, 0.03))
    TH = Finger([J, (0.44, 1.465, -0.115), (0.175, 1.535, -0.02), TM], 0.120, (0, 1, 0.25), True)
    td = unit(TM - J)
    tl = np.linalg.norm(TM - J)  # the thumb is modelled halfway through the push, and the game bends it around joint J

    def bend(V):  # bend weight: 0 at the palm, 1 from the middle of the thumb
        q = np.asarray(V) - J
        t = q @ td
        r = np.linalg.norm(q - np.clip(t, 0, tl)[:, None] * td, axis=1)
        sm = lambda a, b, x: (lambda k: k * k * (3 - 2 * k))(np.clip((x - a) / (b - a), 0, 1))
        return sm(0.04, 0.42, t / tl) * sm(0.30, 0.20, r)

    def f(P):
        d = palmblock(
            P,
            (1.02, 1.74, -0.44),
            (1.75, 2.62, -0.44),
            [q.p[0] for q in FG],
            unit((-0.55, 0.60, 0.35)),
            (-0.6, -0.2, 0.7),
            1.0,
            ((0.98, 1.62, -0.36), (0.68, 1.40, -0.24), 0.175, 0.170),
            ((1.02, 1.40, -0.50), (0.74, 0.92, -0.44), 0.165, 0.150),
        )
        for q in FG:
            d = smin(d, q.f(P), 0.035)
        return smin(d, TH.f(P), 0.085)

    for q in FG:
        q.nail("grip")
    TH.nail("grip", bend)
    bakehand(
        "grip",
        f,
        FG + [TH],
        (-0.38, 0.02, -0.95),
        (1.80, 2.70, 0.46),
        9800,
        veins=[
            [(1.35, 2.05, -0.20), (0.95, 1.55, -0.60), (0.62, 1.12, -0.56)],
            [(1.40, 2.15, -0.30), (1.05, 1.45, -0.66), (0.74, 0.98, -0.60)],
        ],
        pal=(-0.6, -0.2, 0.7),
        bend=bend,
    )
    cuff("grip", (1.36, 2.15, -0.44), (0.64, 0.77, 0), 0.308)

# ---------- feeding syringe ----------
if len(WANT) == 3:  # feeder = barrel, press = plunger (the origin is the face of the rubber)
    g = "feeder"
    put(
        g,
        "gloss",
        lathe(
            [
                (0.012, 0),
                (0.022, 0.003),
                (0.026, 0.05),
                (0.034, 0.13),
                (0.044, 0.16),
                (0.098, 0.195),
                (0.108, 0.215),
                (0.100, 0.235),
                (0.084, 0.236),
            ],
            32,
            44,
        ),
        "#fffaf2",
    )
    put(
        g,
        "gloss",
        lathe([(0.100, 0.985), (0.175, 0.985), (0.184, 0.999), (0.175, 1.014), (0.100, 1.014)], 36, 16),
        "#fffaf2",
    )
    for k in range(6):
        put(
            g,
            "plain",
            rbox((0.030 if k % 2 else 0.048, 0.0042, 0.0022), 0.002, (0, 0.34 + k * 0.10, 0.1035), n=4),
            "#5b7f86",
        )
    g = "press"
    put(
        g,
        "plain",
        lathe(
            [
                (0, 0),
                (0.060, 0.004),
                (0.088, 0.022),
                (0.092, 0.045),
                (0.084, 0.058),
                (0.092, 0.072),
                (0.092, 0.10),
                (0.080, 0.115),
                (0, 0.118),
            ],
            30,
            26,
        ),
        "#4a4f55",
    )
    for a in (0, PI / 2):
        put(g, "gloss", rbox((0.062, 0.37, 0.010), 0.008, (0, 0.48, 0), (0, a, 0), n=5), "#fffaf2")
    put(
        g,
        "gloss",
        lathe([(0, 0.838), (0.128, 0.838), (0.142, 0.852), (0.140, 0.872), (0.118, 0.884), (0, 0.880)], 34, 20),
        "#ee6f7d",
    )
OUTF = HERE + ("/out/models4.js" if len(WANT) == 3 else f"/out/models4-{WANT[0]}.js")
bake(0.5, 24 if DRAFT else 48)
export(OUTF)
s = open(OUTF, encoding="utf-8").read()
s = (
    s.replace(
        "/* models.js: things in the scene, modelled and shaded with Blender. Made by props.py */",
        "/* models4.js: three human hands and the feeding syringe, modelled and shaded with Blender. Made by hands.py */",
    )
    .replace("const MODELS = ", "Object.assign(MODELS, ")
    .rstrip()
    .rstrip(";")
    + ");\n"
)
open(OUTF, "w", encoding="utf-8").write(s)
