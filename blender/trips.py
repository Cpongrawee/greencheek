import os

HERE = os.path.dirname(os.path.abspath(__file__)).replace("\\", "/")
"""trips.py: backgrounds of the trip photos, two angles per place, with lens blur. The bird and its branch are drawn live in the game
   Use: python trips.py <width> <spp> [picture ...]   writes out/trip-*.png, then converts to ../img/trip-*.webp"""
import sys, time

sys.path.insert(0, HERE)
from lib import *
import plants
from plants import Garden, frame
from PIL import Image

WID, SPP, ONLY = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3:]


def blades(mat, n, half, h, seed):
    """One sheet of grass that can be repeated"""
    r = np.random.default_rng(seed)
    p = r.uniform(-half, half, (n, 2))
    a = r.uniform(0, 2 * PI, n)
    H = h * r.uniform(0.5, 1.2, n)
    w = 0.006 + 0.004 * r.random(n)
    ln = r.uniform(-0.5, 0.5, (n, 2)) * H[:, None]
    c, s = np.cos(a) * w, np.sin(a) * w
    z = np.zeros(n)
    V = np.stack(
        [
            np.stack([p[:, 0] - c, p[:, 1] - s, z], -1),
            np.stack([p[:, 0] + c, p[:, 1] + s, z], -1),
            np.stack([p[:, 0] + ln[:, 0], p[:, 1] + ln[:, 1], H], -1),
        ],
        1,
    ).reshape(-1, 3)
    me = bpy.data.meshes.new("grass")
    me.from_pydata(V.tolist(), [], np.arange(3 * n).reshape(-1, 3).tolist())
    u = me.uv_layers.new(name="uv")
    u.data.foreach_set("uv", np.tile([0, 0, 1, 0, 0.5, 1.0], n))
    me.materials.append(mat)
    return me


def common(top, skip=lambda x, y: False, ground="#5a8a36", far=True):
    scene = reset()
    plants.R.seed(5)
    G = Garden()
    w = bpy.data.worlds.new("w")
    scene.world = w
    w.use_nodes = True
    N = w.node_tree.nodes.new
    K = w.node_tree.links.new
    bg = w.node_tree.nodes["Background"] if "Background" in w.node_tree.nodes else N("ShaderNodeBackground")
    tc = N("ShaderNodeTexCoord")
    sp = N("ShaderNodeSeparateXYZ")
    K(tc.outputs["Generated"], sp.inputs[0])
    rp = N("ShaderNodeValToRGB")
    e = rp.color_ramp.elements
    e[0].position = 0.0
    e[0].color = hexc("#f6efdc")
    e[1].position = 0.30
    e[1].color = hexc(top)
    K(sp.outputs[2], rp.inputs[0])
    K(rp.outputs[0], bg.inputs[0])
    bg.inputs[1].default_value = 1.15
    L = bpy.data.lights.new("sun", "SUN")
    L.energy = 6.2
    L.color = hexc("#ffe2b0")[:3]
    L.angle = 0.02
    o = bpy.data.objects.new("sun", L)
    scene.collection.objects.link(o)
    o.rotation_euler = Vector((-0.62, -0.35, 0.72)).to_track_quat("Z", "Y").to_euler()
    gm = leaf_mat("grass", "#2f5a22", "#8fbf4a", back=0.45, rough=0.5)
    base = principled("ground", ground, 0.95)
    bpy.ops.mesh.primitive_plane_add(size=160)
    bpy.context.object.data.materials.append(base)
    for q in range(3):
        me = blades(gm, 5200, 0.8, 0.13, q)
        for i in range(-7, 8):
            for j in range(0, 15):
                if (i * 7 + j * 3) % 3 == q and not skip(i * 1.6, j * 1.6 - 1):
                    add(me, TRS((i * 1.6, j * 1.6 - 1, 0), (0, 0, (i * 5 + j) % 4 * PI / 2)))
    for i in range(13 if far else 0):
        crown(
            G,
            -21 + i * 3.5 + math.sin(i * 5),
            30 + 2 * math.sin(i * 2.3),
            1.0,
            3.2 + 0.7 * math.sin(i * 3.1),
            420,
            0.2,
            None,
            40 + i,
            i,
            1.0,
        )  # distant row of trees that hides the horizon
    return scene, G


def crown(G, x, y, h, r, n, trunk=0.16, fruit=None, seed=0, tone=1, size=0.42):
    """Round tree: trunk, branches, leaves around the crown, and fruit"""
    q = random.Random(seed)
    add(
        tube(
            "tr",
            spline([(x, y, 0), (x + 0.05, y, h * 0.45), (x - 0.03, y, h)], 10),
            [trunk * (1.4 - 0.07 * i) for i in range(10)],
            10,
            G.wood,
        )
    )
    c = Vector((x, y, h + r * 0.55))
    for i in range(7):
        a = i * 2.4
        add(
            tube(
                "br",
                spline(
                    [
                        (x, y, h * 0.8),
                        (x + math.cos(a) * r * 0.4, y + math.sin(a) * r * 0.4, h + r * 0.3),
                        (x + math.cos(a) * r * 0.8, y + math.sin(a) * r * 0.8, h + r * (0.4 + 0.5 * q.random())),
                    ],
                    7,
                ),
                [trunk * (0.5 - 0.06 * k) for k in range(7)],
                6,
                G.wood,
            )
        )
    for i in range(n):
        d = Vector((q.gauss(0, 1), q.gauss(0, 1), q.gauss(0, 1))).normalized()
        rr = r * (0.55 + 0.5 * q.random() ** 0.6) * (1 + 0.18 * math.sin(d.x * 5 + seed) * math.sin(d.z * 4 + d.y * 3))
        p = c + Vector((d.x * rr, d.y * rr, d.z * rr * 0.82))
        add(
            G.ovl[(i + tone) % 3],
            frame(
                p,
                d + Vector((q.uniform(-0.7, 0.7), q.uniform(-0.7, 0.7), q.uniform(-0.9, 0.2))),
                (d.x * 0.3, d.y * 0.3, 1),
            )
            @ Matrix.Scale(size * q.uniform(0.7, 1.2), 4),
        )
    for i in range(fruit[1] if fruit else 0):
        d = Vector((q.gauss(0, 1), q.gauss(0, 1) - 0.5, q.gauss(-0.2, 0.8))).normalized()
        add(fruit[0], TRS(c + Vector((d.x, d.y, d.z * 0.82)) * r * 1.02, (0, 0, i), q.uniform(0.85, 1.15)))


def sphere(name, r, mat, flat=1.0):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, radius=r, location=(0, 0, -50))
    o = bpy.context.object
    o.scale = (1, 1, flat)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    me = o.data
    me.name = name
    me.materials.append(mat)
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    bpy.data.objects.remove(o)
    return me


def slab(p, s, m, rot=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=p, rotation=(0, 0, rot))
    o = bpy.context.object
    o.scale = s
    o.data.materials.append(m)
    return o


def blooms(G, x, y, w, d, n, cols, seed):
    """Flower bed: low clumps of leaves with round flowers"""
    q = random.Random(seed)
    ms = [sphere(f"fl{seed}{i}", 0.055, principled(f"f{seed}{i}", c, 0.6), 0.55) for i, c in enumerate(cols)]
    for i in range(n):
        px, py = x + q.uniform(-w, w), y + q.uniform(-d, d)
        h = q.uniform(0.25, 0.62)
        add(q.choice(ms), TRS((px, py, h), (q.uniform(-0.4, 0.4), q.uniform(-0.4, 0.4), 0), q.uniform(0.8, 1.7)))
        add(
            G.ovl[i % 3],
            frame((px, py, h * 0.5), (q.uniform(-1, 1), q.uniform(-1, 1), 0.7), (0, 0, 1))
            @ Matrix.Scale(q.uniform(0.16, 0.3), 4),
        )
        add(
            G.ovl[(i + 1) % 3],
            frame((px, py, 0.05), (q.uniform(-1, 1), q.uniform(-1, 1), 0.9), (0, 0, 1))
            @ Matrix.Scale(q.uniform(0.2, 0.36), 4),
        )


def yard():
    s, G = common("#8fc4ea")
    white = principled("paint", "#f2efe4", 0.55)
    wall = principled("wall", "#e9d3ad", 0.8)
    roof = principled("roof", "#a8563c", 0.8)
    glass = principled("gl", "#7fa6b5", 0.15)
    for i in range(-26, 27):
        slab((i * 0.24, 9.2, 0.55), (0.13, 0.03, 1.1), white)
    for z in (0.32, 0.82):
        slab((0, 9.24, z), (12.8, 0.04, 0.08), white)
    slab((-4.6, 15.5, 1.7), (6.4, 4, 3.4), wall)
    slab((-4.6, 13.42, 1.9), (1.5, 0.08, 1.3), white)
    slab((-4.6, 13.37, 1.9), (1.25, 0.05, 1.05), glass)
    r = slab((-4.6, 15.5, 4.0), (7.2, 4.8, 0.3), roof)
    r.rotation_euler = (0.28, 0, 0)
    blooms(G, -3.4, 8.1, 2.6, 0.55, 260, ["#f2796b", "#ffd35c", "#ffffff", "#d977b8"], 1)
    blooms(G, 3.6, 8.2, 2.4, 0.5, 230, ["#ffb03b", "#fff3e0", "#e8524a", "#9a7fe0"], 2)
    crown(G, 4.6, 12.5, 2.2, 2.3, 2100, 0.2, None, 3)
    crown(G, 0.4, 19, 2.6, 2.8, 1900, 0.22, None, 4, 0)
    crown(G, 8.8, 17, 2.4, 2.8, 1500, 0.2, None, 6, 2)
    crown(G, -11, 19, 2.4, 3, 1300, 0.2, None, 7, 1)
    for x in (-6.4, 6.8):
        G.bush(x, 7.2, 0, 1.0, 40, 0.34)
    pot = principled("pot", "#bd6a44", 0.75)
    slab((1.7, 6.0, 0.16), (0.34, 0.34, 0.32), pot)
    blooms(G, 1.7, 6.0, 0.16, 0.16, 26, ["#ff8fa8", "#ffffff"], 3)
    return s


def orchard():
    s, G = common("#a5cdea")
    red = sphere("apple", 0.085, principled("ap", "#cf3b2d", 0.35))
    gold = sphere("pear", 0.08, principled("pe", "#e3b83a", 0.4))
    crate = principled("crate", "#a97a4a", 0.75)
    for k, x in enumerate((-3.1, 3.1, -7.6, 7.6)):
        for j in range(4):
            crown(
                G,
                x + 0.2 * math.sin(j * 3 + k),
                6.5 + j * 4.6,
                1.25,
                1.55,
                1500 if j < 2 else 900,
                0.13,
                (red if (j + k) % 2 else gold, 46),
                k * 5 + j,
                j + k,
            )
    for i in range(5):
        slab((1.2, 6.4, 0.04 + 0.075 * i), (0.7, 0.5, 0.055), crate)
    q = random.Random(3)
    for i in range(18):
        add(red, TRS((1.2 + q.uniform(-0.27, 0.27), 6.4 + q.uniform(-0.17, 0.17), 0.42 + 0.04 * q.random())))
    for i in range(26):
        add(q.choice((red, gold)), TRS((q.choice((-3.1, 3.1)) + q.gauss(0, 0.9), q.uniform(5, 12), 0.07)))
    blooms(G, -1.1, 9, 0.8, 3.0, 120, ["#ffffff", "#ffe58a", "#cfa3ea"], 9)
    return s


def river():
    mid = lambda y: 0.5 + 1.5 * math.sin(y * 0.21 + 0.3)
    half = lambda y: 2.1 + 0.35 * math.sin(y * 0.5)
    s, G = common("#93c6ea", lambda x, y: abs(x - mid(y)) < half(y) + 0.75)
    q = random.Random(11)
    # water: smooth and shiny with small waves, reflecting trees and sky
    m, t, out = nodes("water")
    N, K = t.nodes.new, t.links.new
    b = N("ShaderNodeBsdfPrincipled")
    b.inputs["Base Color"].default_value = hexc("#2b6067")
    b.inputs["Roughness"].default_value = 0.06
    b.inputs["Specular IOR Level"].default_value = 0.9
    tc = N("ShaderNodeTexCoord")
    mp = N("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (1.6, 0.55, 1)
    K(tc.outputs["Object"], mp.inputs[0])
    ns = N("ShaderNodeTexNoise")
    ns.inputs["Scale"].default_value = 3.2
    ns.inputs["Detail"].default_value = 4
    K(mp.outputs[0], ns.inputs["Vector"])
    bp = N("ShaderNodeBump")
    bp.inputs["Strength"].default_value = 0.35
    bp.inputs["Distance"].default_value = 0.12
    K(ns.outputs[0], bp.inputs["Height"])
    K(bp.outputs[0], b.inputs["Normal"])
    K(b.outputs[0], out.inputs[0])
    Y = np.linspace(-3, 46, 90)
    add(grid_mesh("water", np.array([[(mid(y) + u * half(y), y, 0.03) for u in (-1, 1)] for y in Y]), mat=m))
    add(
        grid_mesh(
            "bank",
            np.array(
                [[(mid(y) + u * (half(y) + 0.7), y, 0.012 + (0.02 if abs(u) < 0.9 else 0)) for u in (-1, 1)] for y in Y]
            ),
            mat=principled("sand", "#c9b48c", 0.95),
        )
    )
    st = [
        sphere(f"rock{i}", 1, principled(f"rk{i}", c, 0.8), 0.6)
        for i, c in enumerate(("#9a958a", "#b7ad9b", "#7f8582", "#c7bda9"))
    ]
    for i in range(520):
        y = -2 + 26 * q.random() ** 1.3
        e = q.choice((-1, 1))
        add(
            q.choice(st),
            TRS(
                (mid(y) + e * (half(y) + q.uniform(-0.12, 0.65)), y, 0.03),
                (0, 0, q.random() * 6),
                (q.uniform(0.03, 0.10), q.uniform(0.03, 0.08), q.uniform(0.03, 0.07)),
            ),
        )
    for x, y, k in (
        (-0.9, 6.2, 0.42),
        (-0.35, 6.7, 0.26),
        (1.9, 9.4, 0.5),
        (2.5, 9.0, 0.3),
        (0.2, 13, 0.5),
        (3.0, 4.6, 0.34),
    ):
        add(
            q.choice(st),
            TRS((x, y, 0.06), (q.uniform(-0.2, 0.2), q.uniform(-0.2, 0.2), q.random() * 6), (k, k * 0.8, k * 0.7)),
        )
    reed = leaf_mat("reed", "#4c7a2c", "#a9c65a", back=0.4, rough=0.5)
    cat = principled("cat", "#7a4a26", 0.9)
    for y0, e, n in ((4.8, -1, 60), (8.6, 1, 90), (11.5, -1, 90), (6.0, 1, 40), (16, 1, 80)):
        me = blades(reed, 34, 0.32, 1.05, int(y0 * 10))
        for i in range(n // 10):
            y = y0 + q.uniform(-1.1, 1.1)
            x = mid(y) + e * (half(y) + q.uniform(-0.05, 0.4))
            add(me, TRS((x, y, 0), (0, 0, q.random() * 6), (1, 1, q.uniform(0.8, 1.25))))
            add(tube("cs", [(x, y, 0), (x + 0.03, y, 0.7), (x + 0.08, y, 1.15)], [0.008, 0.007, 0.006], 5, reed))
            add(
                tube(
                    "ct", [(x + 0.08, y, 1.12), (x + 0.09, y, 1.24), (x + 0.10, y, 1.36)], [0.026, 0.030, 0.022], 8, cat
                )
            )
    crown(G, -4.6, 9.5, 1.9, 2.2, 1900, 0.2, None, 21, 1)
    crown(G, 6.2, 13, 2.2, 2.5, 1700, 0.2, None, 22, 0)
    crown(G, -6.5, 17, 2.2, 2.7, 1200, 0.2, None, 23, 2)
    crown(G, 6.6, 6.4, 1.7, 1.8, 1500, 0.16, None, 24, 1)
    blooms(G, -3.4, 5.2, 0.7, 1.2, 110, ["#ffffff", "#ffe27a", "#8fa8f0"], 12)
    blooms(G, 4.4, 8.4, 0.6, 1.3, 90, ["#f4a3c0", "#ffffff", "#c79bea"], 13)
    return s


def forest():
    s, G = common("#b9d8c2", lambda x, y: True, "#3f4a26")
    q = random.Random(4)
    bark = principled("fbark", "#55432f", 0.95)
    moss = principled("moss", "#46682a", 0.95)
    litter = [
        sphere(f"lt{i}", 0.07, principled(f"l{i}", c, 0.9), 0.18)
        for i, c in enumerate(("#8a5a2c", "#a9752f", "#5d6b2c", "#6e4524"))
    ]
    for i in range(1500):
        y = 28 * q.random() ** 1.4 - 1
        add(
            q.choice(litter),
            TRS(
                (q.uniform(-1, 1) * (3 + y * 0.55), y, 0.02),
                (q.uniform(-0.5, 0.5), q.uniform(-0.5, 0.5), q.random() * 6),
                q.uniform(0.7, 1.7),
            ),
        )
    T_ = [
        (-2.6, 5.4, 0.30),
        (2.9, 6.0, 0.34),
        (-4.6, 8.8, 0.36),
        (4.9, 9.4, 0.33),
        (-1.2, 11.5, 0.30),
        (1.9, 13, 0.34),
        (-6.4, 13, 0.4),
        (6.9, 14, 0.38),
        (-3.2, 16, 0.32),
        (3.9, 18, 0.34),
        (0.4, 20, 0.32),
        (-8, 19, 0.4),
        (8.5, 21, 0.4),
        (-1.9, 24, 0.34),
        (5.6, 25, 0.36),
        (-5.6, 25, 0.36),
        (2.4, 28, 0.36),
        (10, 28, 0.4),
        (-10, 28, 0.4),
    ]
    for x, y, w in T_:  # trunks taller than the picture, with moss at the base
        k = q.uniform(-0.25, 0.25)
        add(
            tube(
                "tk",
                spline([(x, y, -0.1), (x + k * 0.3, y, 3), (x + k, y, 9)], 14),
                [w * (1.55 if i == 0 else 1.12 if i == 1 else 1 - 0.025 * i) for i in range(14)],
                14,
                bark,
            )
        )
        G.ferns(x + 0.1, y - w * 1.5, 0.02, 9, 0.6)
        for i in range(190):
            a = q.random() * 6.3
            d = q.uniform(0.4, 2.9)
            add(
                G.ovl[i % 3],
                frame(
                    (x + math.cos(a) * d, y + math.sin(a) * d, q.uniform(2.7, 6.6)),
                    (math.cos(a), math.sin(a), q.uniform(-0.7, 0.3)),
                    (0, 0, 1),
                )
                @ Matrix.Scale(q.uniform(0.4, 0.8), 4),
            )
    for i in range(11):
        crown(G, -19 + i * 3.8, 25 + 2 * math.sin(i * 2.1), 5.2, 3.6, 520, 0.16, None, 80 + i, i, 1.1)
    for x, y, z in (
        (-1.7, 4.6, 0.8),
        (1.6, 5.2, 0.7),
        (-3.6, 6.6, 1.0),
        (3.9, 7.4, 1.0),
        (0.2, 8.2, 0.8),
        (-2.2, 9.6, 0.9),
        (2.6, 10.6, 1.0),
        (-5.4, 10.8, 1.1),
        (5.8, 11.8, 1.1),
        (0.6, 14.5, 1.0),
        (-3.8, 13.5, 1.0),
    ):
        G.ferns(x, y, 0.02, 16, z)
    add(
        tube(
            "log",
            spline([(-1.4, 6.8, 0.16), (0.4, 7.1, 0.2), (2.2, 6.9, 0.15)], 10),
            [0.21, 0.2, 0.2, 0.19, 0.2, 0.19, 0.18, 0.18, 0.17, 0.15],
            14,
            bark,
        )
    )
    add(
        tube(
            "lm",
            spline([(-1.1, 6.8, 0.24), (0.4, 7.1, 0.27), (1.7, 6.95, 0.22)], 8),
            [0.05, 0.13, 0.15, 0.14, 0.15, 0.13, 0.11, 0.04],
            12,
            moss,
        )
    )
    cap = sphere("cap", 1, principled("cap", "#c8402c", 0.4), 0.62)
    capb = sphere("capb", 1, principled("capb", "#d9a35c", 0.5), 0.55)
    st = principled("stm", "#efe6d2", 0.7)
    for i in range(34):
        y = q.uniform(3.6, 9)
        x = q.uniform(-1, 1) * (1 + y * 0.3)
        h = q.uniform(0.08, 0.2)
        add(tube("sm", [(x, y, 0), (x, y, h)], [0.025, 0.018], 7, st))
        add(
            cap if i % 3 else capb,
            TRS((x, y, h), (q.uniform(-0.2, 0.2), q.uniform(-0.2, 0.2), 0), q.uniform(0.05, 0.10)),
        )
    for i in range(6):
        crown(G, (-9, 9.5, -5, 6, -1.5, 2.8)[i], 21 + i * 1.4, 0.7, 2.0, 420, 0.1, None, 60 + i, i, 0.8)
    return s


def mountain():
    s, G = common("#6fb0e6", lambda x, y: y > 13 or math.sin(x * 1.7 + y) > 0.55, "#7d9152", False)
    q = random.Random(9)
    nz = np.random.default_rng(6)

    def ridge(name, y0, h, snow, c0, c1, seed, w=130):  # jagged mountain ridge with snow on top
        r = np.random.default_rng(seed)
        n, m = 34, 220
        X = np.linspace(-w / 2, w / 2, m)
        top = np.zeros(m)
        f = 0.055
        for o in range(7):
            top += (1 - np.abs(np.sin(X * f + r.uniform(0, 6)))) * 0.56**o
            f *= 1.95
        top = h * (0.28 + 0.72 * (top - top.min()) / np.ptp(top))
        t = np.linspace(0, 1, n)[:, None]
        Z = top[None] * t
        Y = y0 + 16 * t + r.normal(0, 0.35, (n, m)) * (1 - t) + 1.7 * np.sin(X * 1.3 + 9 * t) * (1 - t)
        P = np.stack([np.broadcast_to(X, (n, m)), Y, Z], -1)
        mt, tr, out = nodes(name)
        N, K = tr.nodes.new, tr.links.new
        b = N("ShaderNodeBsdfPrincipled")
        b.inputs["Roughness"].default_value = 0.95
        ge = N("ShaderNodeNewGeometry")
        sp = N("ShaderNodeSeparateXYZ")
        K(ge.outputs["Position"], sp.inputs[0])
        ns = N("ShaderNodeTexNoise")
        ns.inputs["Scale"].default_value = 0.32
        ns.inputs["Detail"].default_value = 6
        K(ge.outputs["Position"], ns.inputs["Vector"])
        ml = N("ShaderNodeMath")
        ml.operation = "MULTIPLY_ADD"
        ml.inputs[1].default_value = h * 0.55
        K(ns.outputs[0], ml.inputs[0])
        K(sp.outputs[2], ml.inputs[2])
        mr = N("ShaderNodeMapRange")
        mr.inputs[1].default_value = 0
        mr.inputs[2].default_value = h * 1.3
        K(ml.outputs[0], mr.inputs[0])
        rp = N("ShaderNodeValToRGB")
        e = rp.color_ramp.elements
        e[0].color = hexc(c0)
        e[0].position = 0.25
        e[1].color = hexc(c1)
        e[1].position = 0.63
        if snow:
            a = rp.color_ramp.elements.new(0.67)
            a.color = hexc("#ffffff")
        K(mr.outputs[0], rp.inputs[0])
        K(rp.outputs[0], b.inputs["Base Color"])
        K(b.outputs[0], out.inputs[0])
        add(grid_mesh(name, P, mat=mt))

    ridge("far", 74, 34, True, "#56748c", "#7f95a6", 3, 190)
    ridge("midr", 52, 17, False, "#4f7362", "#7d8f86", 8, 150)
    ridge("near", 33, 5.5, False, "#5c7a44", "#7f8f5c", 12, 110)
    pine = [
        leaf_mat(f"pine{i}", a, b, back=0.2, rough=0.7)
        for i, (a, b) in enumerate((("#1d3f2a", "#3f6e44"), ("#24482c", "#507d49")))
    ]

    def cone(i):  # conifer built from layers of pointed cones
        P = []
        r = random.Random(i)
        me = plants.leaf(
            f"pn{i}",
            lambda t, s_: max(1e-3, 0.13 * (1 - t) ** 0.6),
            rows=5,
            cols=3,
            droop=0.35,
            fold=0.2,
            mat=pine[i % 2],
            seed=i,
        )
        for k in range(15):
            z = 0.35 + k * 0.175
            L = (1 - k / 15.5) * 0.95 + 0.08
            n = int(16 - k * 0.6)
            for a in range(n):
                b = a / n * 2 * PI + k
                P.append(
                    (
                        me,
                        frame((0, 0, z), (math.cos(b), math.sin(b), -0.28 + r.uniform(-0.1, 0.1)), (0, 0, 1))
                        @ Matrix.Scale(L * r.uniform(0.85, 1.1), 4),
                        0,
                    )
                )
        P.append((tube(f"pt{i}", [(0, 0, 0), (0, 0, 2.9)], [0.07, 0.01], 7, G.wood), Matrix(), 1))
        return plants.join(f"pine{i}", P, [pine[i % 2], G.wood])

    C = [cone(i) for i in range(3)]
    for i in range(130):
        y = 11 + 24 * q.random()
        x = q.uniform(-1, 1) * (5 + y * 0.75)
        0 if abs(x) < 2.2 and y < 20 else add(
            C[i % 3], TRS((x, y, -0.05 + max(0, y - 28) * 0.12), (0, 0, q.random() * 6), q.uniform(0.8, 1.5))
        )
    for x, y, k in ((-3.7, 8.6, 1.15), (4.3, 9.6, 1.35), (5.4, 8.2, 0.9), (-5.3, 10.4, 1.4)):
        add(C[int(k * 10) % 3], TRS((x, y, -0.03), (0, 0, k * 5), k))
    st = [
        sphere(f"mr{i}", 1, principled(f"mk{i}", c, 0.92), 0.72)
        for i, c in enumerate(("#9b9a96", "#b3aea4", "#83878a"))
    ]
    for i in range(170):
        y = 2.6 + 11 * q.random() ** 1.2
        k = q.uniform(0.04, 0.2)
        add(
            q.choice(st),
            TRS(
                (q.uniform(-1, 1) * (1.4 + y * 0.5), y, k * 0.2),
                (q.uniform(-0.4, 0.4), q.uniform(-0.4, 0.4), q.random() * 6),
                (k * q.uniform(0.8, 1.5), k, k * q.uniform(0.6, 1)),
            ),
        )
    for x, y, k in ((-1.9, 6.4, 0.62), (2.4, 7.2, 0.8), (1.7, 6.4, 0.4), (-2.8, 7.5, 0.5)):
        add(st[int(k * 10) % 3], TRS((x, y, k * 0.2), (0.2, 0.15, k * 9), (k * 1.25, k, k * 0.85)))
    blooms(G, -1.2, 5.4, 1.6, 0.9, 150, ["#7f8cf0", "#ffffff", "#ffd95a", "#e87fb4"], 31)
    blooms(G, 2.6, 5.4, 1.1, 0.7, 90, ["#ffffff", "#b58cf0", "#ffd95a"], 32)
    return s


SHOT = {
    "yard1": (yard, (0, 0, 1.55), (-0.4, 9, 1.35), 40),
    "yard2": (yard, (2.4, 1.2, 1.35), (5.2, 9, 1.5), 42),
    "orchard1": (orchard, (0, 0.4, 1.5), (0, 12, 1.65), 42),
    "orchard2": (orchard, (0.6, 3.2, 1.45), (-3.6, 8.2, 1.8), 40),
    "river1": (river, (0.6, 0.2, 1.75), (0.9, 9, 0.95), 44),
    "river2": (river, (-2.2, 1.4, 1.6), (2.6, 9.5, 0.9), 42),
    "forest1": (forest, (0.1, 0, 1.5), (0.2, 10, 1.75), 44),
    "forest2": (forest, (-1.6, 1.2, 1.35), (1.3, 9.5, 1.5), 42),
    "mountain1": (mountain, (0, 0, 1.75), (0.5, 12, 2.9), 46),
    "mountain2": (mountain, (-1.4, 1.2, 1.55), (4.4, 12, 2.6), 42),
}
last = None
for name, (make, eye, at, fov) in SHOT.items():
    if ONLY and name not in ONLY:
        continue
    t = time.time()
    if last is not make:
        scene = make()
        last = make
        cam = bpy.data.cameras.new("c")
        co = bpy.data.objects.new("c", cam)
        scene.collection.objects.link(co)
        scene.camera = co
    co.location = eye
    co.rotation_euler = (Vector(at) - Vector(eye)).to_track_quat("-Z", "Y").to_euler()
    cam.angle = math.radians(fov)
    cam.dof.use_dof = True
    cam.dof.focus_distance = 2.2
    cam.dof.aperture_fstop = 0.62
    cycles(WID, WID * 3 // 4, SPP, look="AgX - Punchy", exposure=0.72)
    p = f"{HERE}/out/trip-{name}.png"
    render(p)
    Image.open(p).convert("RGB").save(f"{HERE}/../img/trip-{name}.webp", quality=86, method=6)
    print(name, round(time.time() - t), "s", flush=True)
