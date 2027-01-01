import os

HERE = os.path.dirname(os.path.abspath(__file__)).replace("\\", "/")
"""feathertex.py: the feather sheet, drawn strand by strand with soft frayed edges instead of scales
   R = light and shade of the strands (0.6 = unchanged), G = mask of the tip colour, B = opacity.   Cells: top 4 body feathers, second row down and pin feathers, bottom wing and tail"""
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, grey_closing

O = HERE + "/out/"
SS = 4
C = 256
rng = np.random.default_rng(5)
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))


class Cell:
    def __init__(s, w, h):
        s.w, s.h = w * SS, h * SS
        s.a = np.zeros((s.h, s.w), np.float32)
        s.l = np.zeros_like(s.a)
        s.n = np.zeros_like(s.a) + 1e-6
        s.g = np.zeros_like(s.a)

    def stroke(s, x, y, r, a, lum, g):
        """Dense dots along a line: x -1..1, y 0..1, r radius (pixels before scaling), a opacity"""
        X = (x * 0.97 + 1) / 2 * (s.w - 1)
        Y = (1 - y) * (s.h - 1)
        R = r * SS
        k = int(np.ceil(R.max())) + 1
        o = np.arange(-k, k + 1)
        ox, oy = np.meshgrid(o, o)
        ix = np.round(X).astype(int)
        iy = np.round(Y).astype(int)
        fx, fy = X - ix, Y - iy
        for dx, dy in zip(ox.ravel(), oy.ravel()):
            d = np.hypot(dx - fx, dy - fy)
            w = np.clip(R - d + 0.5, 0, 1) * a
            px, py = ix + dx, iy + dy
            m = (px >= 0) & (px < s.w) & (py >= 0) & (py < s.h) & (w > 0)
            if not m.any():
                continue
            np.maximum.at(s.a, (py[m], px[m]), w[m])
            np.add.at(s.l, (py[m], px[m]), (w * lum)[m])
            np.add.at(s.g, (py[m], px[m]), (w * g)[m])
            np.add.at(s.n, (py[m], px[m]), w[m])

    def out(s, shadow=0.0, sh_r=5, fill=None):
        h, w = s.h // SS, s.w // SS
        if fill:  # the inside of a feather is solid, only the edge is frayed
            Y, X = np.mgrid[0 : s.h, 0 : s.w]
            y = 1 - Y / (s.h - 1)
            x = (X / (s.w - 1) * 2 - 1) / 0.97
            m0 = fill(x, y)
            m0 = np.clip(m0, 0, 1).astype(np.float32)
            t = m0 > s.a
            k = s.n > 0.01
            s.l = np.where(t & ~k, 0.54 * m0, s.l)
            s.n = np.where(t & ~k, m0 + 1e-6, s.n)
            s.a = np.maximum(s.a, m0)
        ds = lambda v: v.reshape(h, SS, w, SS).mean((1, 3))
        a = ds(s.a)
        l = ds(s.l) / ds(s.n)
        g = ds(s.g) / ds(s.n)
        m = a > 0.02
        # spread the colour past the edge, so edges are not black
        k = m.astype(np.float32)
        L, Gm, D = l * k, g * k, k.copy()
        for q in (1, 2, 4, 8, 16, 32):
            b = gaussian_filter(k, q)
            t = b * 10.0 ** (-q)
            L = L + gaussian_filter(l * k, q) * 10.0 ** (-q) * (1 - k)
            Gm = Gm + gaussian_filter(g * k, q) * 10.0 ** (-q) * (1 - k)
            D = D + t * (1 - k)
        l = np.where(m, l, L / np.maximum(D, 1e-30))
        g = np.where(m, g, Gm / np.maximum(D, 1e-30))
        g = gaussian_filter(grey_closing(g, size=(9, 9)), 1.0)
        if shadow:  # soft shadow under the edge, falling on the feather below
            b = gaussian_filter(a, sh_r)
            b = np.roll(b, 2, 0)
            f = np.clip(b * shadow, 0, 1) * (1 - a)
            t = a + f
            l = np.where(t > 1e-3, (l * a + 0.20 * f) / np.maximum(t, 1e-3), l)
            a = t
        return np.stack([l, g, a], -1)


def vane(
    c, W, n, rise, soft, gap, G, base=0.0, thick=1.5, rach=2.2, wisp=0.12, lum=0.60, asym=None, tuck=0.0, var=0.085
):
    """Feather with a shaft: W(y) half width, rise(y0) how far strands climb, soft frayed edge, G(x/W, y) tip colour"""
    s = np.linspace(0, 1, 260)
    for sd in (-1, 1):
        for i in range(n):
            y0 = base + (1 - base) * (i + rng.random() * 0.7) / n * 0.985
            r = rise(y0)
            jit = 1 + rng.normal() * wisp * soft
            tilt = rng.normal() * 0.012 * (1 + soft)
            y1 = min(1.0, y0 + r + tilt)
            w1 = W(min(0.999, y1), sd) * jit
            x = sd * w1 * s**0.92
            y = y0 + (y1 - y0) * (0.35 * s + 0.65 * s**1.8) + tuck * s * s
            cut = 1 - soft * (0.10 + 0.30 * rng.random() ** 2)
            a = 1 - sm(cut - 0.28 * soft - 0.02, 1.0 * cut + 0.02, s)
            th = thick * (1 - 0.55 * s * soft)
            l = lum * (1 + rng.normal() * var) * (1 + 0.10 * np.sin(s * PI_)) * (0.80 + 0.20 * sm(0, 0.32, y))
            q = np.clip(np.abs(x) / max(1e-3, W(min(0.999, y1), sd)), 0, 1.1)
            c.stroke(x, y, th, a * (1 - gap * sm(0.45, 1, s) * rng.random()), l, G(q, y, s))
    if rach:
        y = np.linspace(0, 0.965, 900)
        c.stroke(
            np.zeros_like(y) + 0.004 * np.sin(y * 5),
            y,
            rach * (1 - 0.8 * y),
            np.ones_like(y),
            np.full_like(y, lum * 1.16),
            G(np.zeros_like(y), y, np.zeros_like(y)),
        )


PI_ = np.pi


def tuft(c, n, spread, lo, hi, thick, lum=0.6):
    """Head tuft: many thin strands flowing one way, with uneven tips"""
    s = np.linspace(0, 1, 260)
    for i in range(n):
        f = (i + 0.5) / n * 2 - 1 + rng.normal() * 0.05
        x0 = f * 0.30 * spread + rng.normal() * 0.03
        x1 = f * 0.74 * spread + rng.normal() * 0.06
        L = lo + (hi - lo) * max(0, 1 - f * f) ** 0.5 * (0.72 + 0.28 * rng.random()) + rng.normal() * 0.03
        y0 = 0.02 + 0.16 * rng.random() + 0.14 * f * f
        x = x0 + (x1 - x0) * s**1.25 + 0.035 * np.sin(s * 3 + rng.random() * 6) * s
        y = y0 + (min(0.99, L) - y0) * s
        a = (1 - sm(0.62, 1, s)) * (0.85 + 0.15 * rng.random())
        c.stroke(
            x,
            y,
            thick * (1 - 0.62 * s),
            a,
            lum * (1 + rng.normal() * 0.12) * (0.84 + 0.16 * sm(0, 0.4, y)),
            sm(0.25, 1.0, y) * np.ones_like(s),
        )


sheet = np.zeros((1024, 1024, 3), np.float32)
sheet[..., 0] = 0.6


def put(r, c, img):
    h, w = img.shape[:2]
    y = r * C if h == C else 512
    sheet[y : y + h, c * C : (c + 1) * C] = img


# 0 1: two kinds of head tuft
c = Cell(C, C)
tuft(c, 58, 1.0, 0.74, 1.0, 1.55)
put(0, 0, c.out(0.10, 4))
c = Cell(C, C)
tuft(c, 44, 0.82, 0.62, 0.98, 1.7)
put(0, 1, c.out(0.10, 4))
# 2: soft body feather with a frayed edge
oval = lambda p, q, k=1: lambda y, sd: k * np.sin(PI_ * np.clip(y, 0.001, 0.999) ** p) ** q


def inside(W, e0, e1, top=0.86):
    return lambda x, y: (
        (1 - sm(e0, e1, np.abs(x) / np.maximum(1e-3, W(np.clip(y, 0, 1), 1))))
        * (1 - sm(top - 0.10, top, y))
        * sm(0, 0.05, y)
    )


W2 = oval(0.95, 0.62, 0.90)
c = Cell(C, C)
vane(
    c,
    W2,
    210,
    lambda y: 0.34 * (1 - y) ** 0.5 + 0.02,
    1.0,
    0.5,
    lambda q, y, s: sm(0.35, 1.05, y + 0.25 * (q - 0.5)),
    base=0.03,
    thick=1.0,
    rach=1.3,
    wisp=0.15,
)
put(0, 2, c.out(0.14, 5, inside(W2, 0.45, 0.78, 0.84)))


# 3: breast feather, dark centre with a pale curved edge
def rim(q, y, s):
    d = np.maximum(q, sm(0.55, 1.0, y) * 0.98)
    return sm(0.62, 0.90, d) * sm(0.30, 0.52, y)


W3 = oval(1.05, 0.55, 0.96)
c = Cell(C, C)
vane(c, W3, 230, lambda y: 0.30 * (1 - y) ** 0.5 + 0.02, 0.55, 0.35, rim, base=0.03, thick=1.0, rach=1.0, wisp=0.09)
put(0, 3, c.out(0.18, 5, inside(W3, 0.60, 0.86, 0.90)))
# second row: unchanged (down, fluff, pin feathers)
old = np.asarray(Image.open(O + "feather.png").convert("RGB")).astype(np.float32) / 255
o = old[256:512].copy()
o[..., 0] = np.clip(0.60 * (0.3 + 0.7 * o[..., 0] ** 2) / 0.9, 0, 1)
yy = np.linspace(1, 0, 256)[:, None]
o[..., 1] = sm(0.45, 1, yy + 0 * o[..., 1])
sheet[256:512] = o


# bottom: primary, secondary, tail and covert feathers
def long(
    W,
    n,
    soft,
    G,
    rise,
    shadow,
    thick=1.0,
    rach=2.4,
    wisp=0.03,
    lum=0.6,
    gap=0.08,
    e=(0.86, 0.97),
    top=0.985,
    var=0.085,
    ft=1e-6,
):
    c = Cell(C, 512)
    vane(c, W, n * 2, rise, soft, gap, G, base=0.0, thick=thick, rach=rach, wisp=wisp, lum=lum, var=var)

    def f(x, y):
        w = np.where(x > 0, W(np.clip(y, 0, 1), 1), W(np.clip(y, 0, 1), -1))
        return (1 - sm(e[0], e[1], np.abs(x) / np.maximum(1e-3, w))) * (1 - sm(top - ft, top + 1e-6, y))

    return c.out(shadow, 6, f)


prim = lambda y, sd: (
    (0.60 if sd > 0 else 0.40)
    * np.minimum(1, (np.clip(y, 0.001, 1) / 0.10) ** 0.5)
    * (1 - sm(0.55, 1.02, y) * 0.80)
    * np.clip((1.0 - y) / 0.05, 0, 1) ** 0.5
)
secw = lambda y, sd: 0.62 * np.minimum(1, (np.clip(y, 0.001, 1) / 0.10) ** 0.5) * np.clip((1.0 - y) / 0.16, 0, 1) ** 0.5
tailw = lambda y, sd: (
    0.70
    * np.minimum(1, (np.clip(y, 0.001, 1) / 0.14) ** 0.5)
    * (1 - 0.30 * sm(0.45, 1, y))
    * np.clip((1.0 - y) / 0.12, 0, 1) ** 0.55
)
covw = lambda y, sd: 0.84 * np.sin(PI_ * np.clip(y, 0.001, 0.999) ** 1.12) ** 0.50
tipG = lambda a, b: lambda q, y, s: np.clip(sm(a, b, y) * 0.85 + 0.35 * sm(0.7, 1, q), 0, 1)
put(
    2,
    0,
    long(
        prim,
        190,
        0.10,
        lambda q, y, s: np.clip(sm(0.45, 0.95, y) + 0.5 * sm(0.55, 1, q), 0, 1),
        lambda y: 0.10 * (1 - y) ** 0.4 + 0.004,
        0.34,
    ),
)
put(2, 1, long(secw, 180, 0.12, tipG(0.5, 1), lambda y: 0.11 * (1 - y) ** 0.4 + 0.004, 0.32))
put(2, 2, long(tailw, 180, 0.12, tipG(0.35, 1), lambda y: 0.11 * (1 - y) ** 0.4 + 0.004, 0.32, rach=3.2))
put(
    2,
    3,
    long(
        covw,
        150,
        0.85,
        tipG(0.30, 1.0),
        lambda y: 0.22 * (1 - y) ** 0.5 + 0.006,
        0.12,
        rach=1.2,
        wisp=0.13,
        gap=0.40,
        e=(0.46, 0.82),
        top=0.93,
        var=0.17,
        ft=0.26,
    ),
)  # covert: soft frayed edge, without the black outline of fish scales
im = Image.fromarray((np.clip(sheet, 0, 1) * 255 + 0.5).astype(np.uint8))
im.save(O + "feather2.png")
im.save(O + "feather2.webp", lossless=True, method=6)
import os

print(os.path.getsize(O + "feather2.webp") // 1024, "KB")
v = Image.new("L", (3000, 1000))
[
    v.paste(Image.fromarray((np.clip(sheet[..., i], 0, 1) * 255).astype(np.uint8)).resize((1000, 1000)), (i * 1000, 0))
    for i in range(3)
]
v.resize((1800, 600), Image.LANCZOS).save(O + "feather2_view.jpg", quality=92)
