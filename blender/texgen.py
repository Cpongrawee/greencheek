import os

HERE = os.path.dirname(os.path.abspath(__file__)).replace("\\", "/")
"""texgen.py: bark, birch and plank textures that tile without seams"""
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

O = HERE + "/out/"
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
hx = lambda h: np.array([int(h[i : i + 2], 16) for i in (1, 3, 5)], float) / 255


def noise(h, w, fy, fx, seed, beta=1.0):
    """Noise that tiles. fy, fx: main frequency along each axis"""
    r = np.random.default_rng(seed)
    Y, X = np.meshgrid(np.fft.fftfreq(h) * h, np.fft.fftfreq(w) * w, indexing="ij")
    q = np.sqrt((Y / fy) ** 2 + (X / fx) ** 2)
    a = np.exp(-q * q / 2) * (q > 0) if beta == 0 else (1 / (1 + q ** (beta + 2))) * (q > 0)
    f = np.fft.ifft2(np.fft.fft2(r.normal(size=(h, w))) * a).real
    return (f - f.mean()) / f.std()


def ramp(t, stops):
    p, c = [s[0] for s in stops], np.array([hx(s[1]) for s in stops])
    return np.stack([np.interp(t, p, c[:, i]) for i in range(3)], -1)


def shade(h, k):  # dark grooves, light ridges
    b = gaussian_filter(h, 6, mode="wrap")
    return 1 + np.clip((h - b) * k, -0.55, 0.3)


def save(a, n, q=88):
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8))
    im.save(O + n + ".webp", quality=q, method=6)
    import os

    print(n, im.size, os.path.getsize(O + n + ".webp") // 1024, "KB")
    return im


# bark: rows run along the branch, columns around it
h, w = 1024, 512
warp = noise(h, w, 4, 2, 1)
g = noise(h, w, 3, 5, 2)
r1 = 1 - np.abs(noise(h, w, 2.4, 9, 3, 2.2) + 0.22 * warp) * 0.9
r2 = noise(h, w, 26, 34, 4)
r3 = 1 - np.abs(noise(h, w, 6, 20, 9, 2))
H = 0.62 * r1 + 0.30 * g + 0.07 * r2 + 0.22 * r3
H = gaussian_filter((H - H.min()) / (H.max() - H.min()), 1.2, mode="wrap")
H = sm(0.22, 0.86, H)
yy, xx = np.mgrid[0:h, 0:w]
R_ = np.random.default_rng(5)
for i in range(3):  # faint knots
    cy, cx, q = R_.integers(h), R_.integers(w), R_.uniform(14, 24)
    dy, dx = (yy - cy + h / 2) % h - h / 2, (xx - cx + w / 2) % w - w / 2
    d = np.hypot(dy / 1.5, dx) / q
    H = H * (1 - 0.55 * np.exp(-(d**2) * 1.2)) + np.exp(-(d**2) * 1.2) * (0.30 + 0.10 * np.cos(d * 7)) * 0.55
c = (
    ramp(H, [(0, "#5a4332"), (0.3, "#7d6049"), (0.65, "#9c7f62"), (1, "#b9a084")])
    * (1 + np.clip((H - gaussian_filter(H, 9, mode="wrap")) * 0.8, -0.3, 0.16))[..., None]
)
moss = sm(1.0, 2.1, noise(h, w, 4, 3, 7) + 0.3 * noise(h, w, 30, 30, 8))[..., None] * 0.5
c = c * (1 - moss) + moss * hx("#93a35c") * (0.75 + 0.4 * H[..., None])
pale = sm(1.1, 2.2, noise(h, w, 6, 4, 17))[..., None] * 0.35
c = c * (1 - pale) + pale * hx("#d6c6a6") * (0.8 + 0.25 * H[..., None])
A = save(c, "bark")
# birch: creamy white with dark marks across
rng = np.random.default_rng(12)
c = ramp(sm(-2, 2, noise(h, w, 10, 5, 21)), [(0, "#dccfba"), (0.5, "#efe7d8"), (1, "#f9f4ea")])
c *= (1 + 0.035 * noise(h, w, 90, 6, 22))[..., None]
yy, xx = np.mgrid[0:h, 0:w]
d = np.zeros((h, w))
for i in range(85):
    cy, cx, ly, lx = rng.integers(h), rng.integers(w), rng.uniform(1.4, 4.2), rng.uniform(10, 64)
    dy = (yy - cy + h / 2) % h - h / 2 + 2.2 * np.sin(xx * 0.05 + i)
    dx = (xx - cx + w / 2) % w - w / 2
    d = np.maximum(d, np.exp(-((dy / ly) ** 2) - (np.abs(dx) / lx) ** 4) * rng.uniform(0.5, 1))
for i in range(7):
    cy, cx, s = rng.integers(h), rng.integers(w), rng.uniform(16, 34)
    dy = (yy - cy + h / 2) % h - h / 2
    dx = (xx - cx + w / 2) % w - w / 2
    q = np.hypot(dy / (s * 0.7), dx / (s * 1.5))
    d = np.maximum(d, sm(1.1, 0.55, q + 0.12 * noise(h, w, 50, 40, 60 + i)) * 0.95)
d = (d * (0.8 + 0.25 * noise(h, w, 80, 60, 24)))[..., None].clip(0, 1)
c = c * (1 - d) + d * hx("#4a3d35")
B = save(c, "birch")
# honey-coloured plank: grain along the horizontal axis
n = 1024
u = np.linspace(0, 1, n, endpoint=False)
P = 5
c = np.zeros((n, n, 3))
pal = [
    ("#a86f42", "#d9a873"),
    ("#b27a4b", "#e2b581"),
    ("#9c6439", "#cf9b66"),
    ("#b98352", "#e6bd8b"),
    ("#a56b3f", "#d6a56f"),
]
for k in range(P):
    a, b = k * n // P, (k + 1) * n // P
    m = b - a
    w1 = noise(n, n, 6, 2.2, 40 + k)[:m]
    fine = noise(n, n, 210, 5, 50 + k)[:m]
    pore = noise(n, n, 300, 26, 55 + k)[:m]
    y = np.linspace(0, 1, m)[:, None]
    ring = 0.5 + 0.5 * np.sin((y * 7 + w1 * 0.95 + k * 1.7) * 2 * np.pi)
    t = 0.5 + 0.26 * (ring - 0.5) * 2 + 0.11 * fine
    q = ramp(np.clip(t, 0, 1), [(0, pal[k][0]), (1, pal[k][1])]) * (1 - 0.16 * sm(1.3, 2.4, pore))[..., None]
    e = np.minimum(np.arange(m), m - 1 - np.arange(m))[:, None]
    q *= (0.38 + 0.62 * sm(0, 7, e))[..., None]
    c[a:b] = q
D = save(c, "wood", 86)
s = Image.new("RGB", (1536, 512))
s.paste(A.resize((256, 512)), (0, 0))
s.paste(A.crop((0, 0, 256, 512)), (256, 0))
s.paste(B.resize((256, 512)), (512, 0))
s.paste(B.crop((0, 0, 256, 512)), (768, 0))
s.paste(D.resize((512, 512)), (1024, 0))
s.save(O + "tex_view.jpg", quality=90)
