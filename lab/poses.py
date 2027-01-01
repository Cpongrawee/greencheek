"""Many poses on one sheet: python lab/poses.py name cell_width cell_height columns '<json list>'"""

import json, sys, pathlib, io
from PIL import Image
from playwright.sync_api import sync_playwright

here = pathlib.Path(__file__).parent
name, w, h, cols, js = sys.argv[1:6]
w, h, cols = int(w), int(h), int(cols)
jobs = json.loads(js)
im = []
with sync_playwright() as p:
    b = p.chromium.launch(
        channel="chrome",
        args=[
            "--use-angle=swiftshader",
            "--enable-unsafe-swiftshader",
            "--ignore-gpu-blocklist",
            "--allow-file-access-from-files",
        ],
    )
    pg = b.new_page(viewport={"width": w, "height": h}, device_scale_factor=1.4)
    pg.on(
        "console",
        lambda m: (
            print(m.text[:900])
            if m.type in ("error", "warning") and "GPU stall" not in m.text and "eprecated" not in m.text
            else None
        ),
    )
    pg.on("pageerror", lambda e: print("ERR", str(e)[:900]))
    pg.goto((here / "bird.html").as_uri())
    pg.wait_for_function("window.ready", timeout=60000)
    pg.evaluate("bg('../blender/out/p_day.png', 0)")
    for o in jobs:
        q = {"skin": "normal", "g": 1.3, "yaw": -0.6, "wa": {"yaw": 0.2, "pitch": 0, "roll": 0}, **o}
        pg.evaluate(
            "o => shot(o)",
            {
                "birds": [q],
                "cam": o.get("cam", [0, 1.3, 8]),
                "look": o.get("look", [0, 0.8, 0]),
                "fov": o.get("fov", 25),
                "perch": o.get("perch", 1),
                "light": o.get("light", {}),
            },
        )
        im.append(Image.open(io.BytesIO(pg.screenshot())).convert("RGB"))
    b.close()
W, H = im[0].size
R = -(-len(im) // cols)
s = Image.new("RGB", (W * cols, H * R))
for i, x in enumerate(im):
    s.paste(x, (i % cols * W, i // cols * H))
s.save(here / f"{name}.jpg", quality=90)
