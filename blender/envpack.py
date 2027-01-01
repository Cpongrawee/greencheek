import os

HERE = os.path.dirname(os.path.abspath(__file__)).replace("\\", "/")
"""Ambient light on the bird from the real greenhouse: 9 SH coefficients per time of day, and a 128x64 reflection map"""
import numpy as np, json, base64
from PIL import Image

O = HERE + "/out/"
T = ["night", "dawn", "day", "dusk"]
EXP = dict(day=0.38, dawn=0.85, dusk=0.66, night=1.35)
out = {}
sheet = []
for w in T:
    a = np.load(O + f"env_{w}.npy") * 2 ** EXP[w]
    H, W = a.shape[:2]
    lat = ((np.arange(H) + 0.5) / H - 0.5) * np.pi
    lon = ((np.arange(W) + 0.5) / W - 0.5) * 2 * np.pi
    la, lo = np.meshgrid(lat, lon, indexing="ij")
    x, y, z = np.sin(lo) * np.cos(la), np.sin(la), -np.cos(lo) * np.cos(la)
    dw = np.cos(la) * (np.pi / H) * (2 * np.pi / W)
    a = np.minimum(a, 12)
    B = [
        0.282095 + 0 * x,
        0.488603 * y,
        0.488603 * z,
        0.488603 * x,
        1.092548 * x * y,
        1.092548 * y * z,
        0.315392 * (3 * z * z - 1),
        1.092548 * x * z,
        0.546274 * (x * x - y * y),
    ]
    A = [1, 2 / 3, 2 / 3, 2 / 3, 1 / 4, 1 / 4, 1 / 4, 1 / 4, 1 / 4]
    k = [0.282095, 0.488603, 0.488603, 0.488603, 1.092548, 1.092548, 0.315392, 1.092548, 0.546274]
    sh = [[float((a[..., c] * b * dw).sum() * al * kk) for c in range(3)] for b, al, kk in zip(B, A, k)]
    out[w] = [[round(v, 4) for v in s] for s in sh]
    print(
        w,
        "up",
        np.round(np.array(sh[0]) + sh[1] - np.array(sh[6]) - sh[8], 3),
        "front",
        np.round(np.array(sh[0]) + sh[2] + 2 * np.array(sh[6]), 3),
        "down",
        np.round(np.array(sh[0]) - sh[1] - np.array(sh[6]) - sh[8], 3),
    )
    s = a.reshape(H // 2, 2, W // 2, 2, 3).mean((1, 3)) if W == 256 else a
    sheet.append(np.sqrt(np.clip(s, 0, 9) / 9)[::-1])
im = Image.fromarray((np.concatenate(sheet) * 255 + 0.5).astype(np.uint8))
im.save(O + "env.png")
im.resize((512, 1024)).save(O + "env_view.jpg")
json.dump(out, open(O + "sh.json", "w", encoding="utf-8"))
import os

print(im.size, os.path.getsize(O + "env.png") // 1024, "KB")
