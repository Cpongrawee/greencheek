import os

HERE = os.path.dirname(os.path.abspath(__file__)).replace("\\", "/")
"""avpack.py: six EXR faces -> thin mist by distance -> sharp images, and lens-blurred ones (real bokeh discs, computed in linear light) -> WebP
   Use: python avpack.py day night ... [aux]"""
import sys

sys.path.insert(0, HERE)
from avtone import *
from PIL import Image
from scipy.ndimage import maximum_filter

D, G = HERE + "/out/av/", HERE + "/../img/"
F = ["px", "nx", "py", "ny", "pz", "nz"]
HAZE = dict(
    day=((0.66, 0.74, 0.66), 0.24),
    dawn=((0.60, 0.50, 0.38), 0.34),
    dusk=((0.46, 0.27, 0.24), 0.30),
    night=((0.010, 0.018, 0.034), 0.30),
)


def fit(a, n):
    return (
        a
        if a.shape[0] == n
        else np.stack([np.asarray(Image.fromarray(a[..., c]).resize((n, n), Image.LANCZOS)) for c in range(3)], -1)
    )


def dirs(face, n):  # direction of each pixel, as used to look up a cube map
    s = (np.arange(n) + 0.5) / n * 2 - 1
    sc, tc = np.meshgrid(s, s)
    o = np.ones_like(sc)
    return {
        "px": (o, -tc, -sc),
        "nx": (-o, -tc, sc),
        "py": (sc, o, tc),
        "ny": (sc, -o, -tc),
        "pz": (sc, -tc, o),
        "nz": (-sc, -tc, -o),
    }[face]


def look(cube, x, y, z):  # bilinear lookup by direction
    n = cube.shape[1]
    ax, ay, az = abs(x), abs(y), abs(z)
    f = np.where(
        (ax >= ay) & (ax >= az), np.where(x > 0, 0, 1), np.where(ay >= az, np.where(y > 0, 2, 3), np.where(z > 0, 4, 5))
    )
    m = np.choose(f, [ax, ax, ay, ay, az, az])
    sc = np.choose(f, [-z, z, x, x, x, -x]) / m
    tc = np.choose(f, [-y, -y, z, -z, -y, -y]) / m
    u = np.clip((sc + 1) / 2 * n - 0.5, 0, n - 1.001)
    v = np.clip((tc + 1) / 2 * n - 0.5, 0, n - 1.001)
    i, j = u.astype(int), v.astype(int)
    a, b = (u - i)[..., None], (v - j)[..., None]
    return (cube[f, j, i] * (1 - a) + cube[f, j, i + 1] * a) * (1 - b) + (
        cube[f, j + 1, i] * (1 - a) + cube[f, j + 1, i + 1] * a
    ) * b


def blur(cube, n, rad, rings=6):  # rad in radians: an even disc with a slightly brighter edge
    pts = [(0, 0, 1)] + [
        (math.cos(a) * r, math.sin(a) * r, 1 + 0.25 * (r > 0.8))
        for k in range(1, rings + 1)
        for r in (k / rings,)
        for a in np.arange(k * 6) / (k * 6) * 2 * np.pi + k * 0.4
    ]
    W = sum(p[2] for p in pts)
    out = []
    for f in F:
        x, y, z = dirs(f, n)
        l = np.sqrt(x * x + y * y + z * z)
        d = np.stack([x / l, y / l, z / l], -1)
        up = np.where(np.abs(d[..., 1:2]) > 0.9, np.array([1.0, 0, 0]), np.array([0, 1.0, 0]))
        t = np.cross(up, d)
        t /= np.linalg.norm(t, axis=-1, keepdims=True)
        b = np.cross(d, t)
        o = 0
        for px, py, w in pts:
            q = d + (t * px + b * py) * rad
            o = o + look(cube, q[..., 0], q[..., 1], q[..., 2]) * w
        out.append(o / W)
    return np.stack(out)


import math

RAD = 0.0080
aux = np.stack([fit(read(f"{D}aux_{f}.exr"), 1280) for f in F])


def save(
    a, name, w, q, k=None
):  # k: share of light from petals, stored in the alpha channel (255 = no flower, 128 = only flower), so petal edges are as sharp as the image
    tone(a.astype(np.float32), HERE + "/out/_f.png", EXP[w])
    im = Image.open(HERE + "/out/_f.png").convert("RGB")
    if k is not None:
        im.putalpha(Image.fromarray((255 - np.round(np.clip(k, 0, 1) * 16) / 16 * 127 + 0.5).astype(np.uint8)))
    im.save(G + name, quality=q, method=6, exact=True)
    return os.path.getsize(G + name) // 1024


only = "sharp" in sys.argv  # only the sharp images
for w in [x for x in sys.argv[1:] if x != "sharp"]:
    if (
        w == "aux"
    ):  # green = leaves that can sway, blue = petal share in the blurred image, so tinted petals have no white edge
        lum = lambda a: a @ np.array([0.2126, 0.7152, 0.0722], np.float32)
        N = 1280
        col, am = HAZE["day"]
        S, P = [], []
        for f, x in zip(F, aux):
            a = fit(np.maximum(read(f"{D}day_{f}.exr"), 0), N)
            dist = 1.2 / np.maximum(x[..., 0], 1e-3)
            k = np.where(x[..., 0] > 0.004, am * (1 - np.exp(-np.maximum(0, dist - 2.2) / 9)), 0)
            l = np.minimum(lum(a), 14) * (1 - k)
            S.append(l + k * float(lum(np.array(col, np.float32))))
            P.append(l * np.clip(x[..., 1], 0, 1))
        S, P = np.stack(S), np.stack(P)
        q = blur(np.stack([S, P, 0 * P], -1).astype(np.float32), 512, RAD)
        soft = q[..., 1] / np.maximum(q[..., 0], 1e-4)
        for n, f in enumerate(F):
            r = fit(np.stack([S[n], P[n], np.clip(aux[n][..., 2], 0, 1)], -1).astype(np.float32), 512)
            o = np.stack(
                [
                    0 * r[..., 0],
                    np.round(np.clip(r[..., 2], 0, 1) * 20) / 20,
                    np.round(np.clip(soft[n] * 1.02 - 0.01, 0, 1) * 32) / 32,
                ],
                -1,
            )
            Image.fromarray((o * 255 + 0.5).astype(np.uint8)).save(G + f"av-aux-{f}.webp", lossless=True, method=6)
        print("aux", sum(os.path.getsize(G + f"av-aux-{f}.webp") for f in F) // 1024, "KB")
        continue
    N = 1280 if w == "day" else 800 if w == "night" else 1024
    raw = [read(f"{D}{w}_{f}.exr") for f in F]
    col, am = HAZE[w]
    cube, pet = [], []
    lum = lambda a: a @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    for a, x in zip(raw, aux):
        a = fit(np.maximum(a, 0), N)
        x = fit(x, N)
        dist = 1.2 / np.maximum(x[..., 0], 1e-3)
        k = np.where(x[..., 0] > 0.004, am * (1 - np.exp(-np.maximum(0, dist - 2.2) / 9)), 0)[..., None]
        b = a * (1 - k) + np.array(col, np.float32) * k
        cube.append(b)
        l = lum(np.minimum(a, 14)) * (1 - k[..., 0])
        r = l * np.clip(x[..., 1], 0, 1) / np.maximum(lum(np.minimum(b, 14)), 1e-4)
        pet.append(np.maximum(r, 0.95 * maximum_filter(r, 3)))  # one extra pixel to hide white edges from compression
    cube = np.stack(cube).astype(np.float32)
    a = [save(c, f"av-{w}-{f}.webp", w, 80 if f not in ("py",) else 72, k) for f, c, k in zip(F, cube, pet)]
    print(w, N, "sharp", a, flush=True)
    if not only:
        b = blur(np.minimum(cube, 14), 768, RAD)
        print(w, "blurred", [save(q, f"av-{w}-{f}-b.webp", w, 93) for f, q in zip(F, b)], flush=True)
