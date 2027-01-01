"""avtone.py: reads six EXR faces, applies the same AgX tones as Blender and saves PNG (used for previews and the final images)"""

import bpy, numpy as np, os

EXP = dict(day=0.38, dawn=0.85, dusk=0.66, night=1.35)


def read(f):
    im = bpy.data.images.load(f, check_existing=False)
    a = np.empty(im.size[0] * im.size[1] * im.channels, np.float32)
    im.pixels.foreach_get(a)
    a = a.reshape(im.size[1], im.size[0], im.channels)[::-1, :, :3].copy()
    bpy.data.images.remove(im)
    return a


def tone(a, f, exposure, look="AgX - Medium High Contrast"):
    s = bpy.context.scene
    v = s.view_settings
    v.view_transform = "AgX"
    v.look = look
    v.exposure = exposure
    s.render.image_settings.file_format = "PNG"
    s.render.image_settings.color_mode = "RGB"
    s.render.image_settings.color_depth = "8"
    h, w = a.shape[:2]
    im = bpy.data.images.new("t", w, h, alpha=False, float_buffer=True)
    im.colorspace_settings.name = "Linear Rec.709"
    b = np.ones((h, w, 4), np.float32)
    b[..., :3] = a[::-1]
    im.pixels.foreach_set(b.ravel())
    im.save_render(f, scene=s)
    bpy.data.images.remove(im)
