import os

HERE = os.path.dirname(os.path.abspath(__file__)).replace("\\", "/")
import bpy, numpy as np

for w in ("day", "dawn", "dusk", "night"):
    im = bpy.data.images.load(f"{HERE}/out/av/{w}_env.exr")
    a = np.empty(im.size[0] * im.size[1] * im.channels, np.float32)
    im.pixels.foreach_get(a)
    a = a.reshape(im.size[1], im.size[0], im.channels)[..., :3]
    np.save(f"{HERE}/out/env_{w}.npy", a)
    print(w, a.shape, a.mean((0, 1)), a.max())
