import os

HERE = os.path.dirname(os.path.abspath(__file__)).replace("\\", "/")
import sys

sys.path.insert(0, HERE)
from avtone import *
from PIL import Image

d, when, out, n = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4])
im = Image.new("RGB", (n * 4, n * 2 if len(sys.argv) < 6 else n))
for i, f in enumerate(("px", "nz", "nx", "pz", "py", "ny")):
    p = f"{d}/{when}_{f}.exr"
    if not os.path.exists(p):
        continue
    tone(read(p), HERE + "/out/_t.png", EXP[when])
    q = Image.open(HERE + "/out/_t.png").resize((n, n), Image.LANCZOS)
    im.paste(q, ((i % 4) * n, (i // 4) * n))
im.save(out, quality=90)
