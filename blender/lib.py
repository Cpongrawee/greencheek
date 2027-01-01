"""lib.py: modelling tools shared by all Blender scripts (metres, Z up)"""

import bpy, math, random
import numpy as np
from mathutils import Matrix, Vector, Euler, Quaternion

PI = math.pi


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    return bpy.context.scene


def hexc(h, a=1.0):
    """sRGB colour to linear values"""
    h = h.lstrip("#")
    c = [int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) for x in c) + (a,)


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def grid_mesh(name, P, uv=True, close=False, mat=None, col=None):
    """Grid mesh from points P[row, column, 3], smooth shaded"""
    n, m = P.shape[:2]
    me = bpy.data.meshes.new(name)
    idx = np.arange(n * m).reshape(n, m)
    a, b, c, d = idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]
    F = np.stack([a, b, c, d], -1).reshape(-1, 4)
    if close:
        F = np.concatenate([F, np.stack([idx[:-1, -1], idx[:-1, 0], idx[1:, 0], idx[1:, -1]], -1)])
    me.from_pydata(P.reshape(-1, 3).tolist(), [], F.tolist())
    if uv:
        l = me.uv_layers.new(name="uv")
        vi = np.empty(len(me.loops), int)
        me.loops.foreach_get("vertex_index", vi)
        U = np.stack([(vi % m) / max(1, m - 1), (vi // m) / max(1, n - 1)], -1)
        l.data.foreach_set("uv", U.ravel())
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    if mat:
        me.materials.append(mat)
    me.update()
    return me


def tube_points(pts, rad, seg=10, cap=True):
    """Smooth tube along points: the radius is a number or (width, thickness)"""
    pts = [Vector(p) for p in pts]
    n = len(pts)
    R = np.zeros((n, seg, 3))
    side = None
    for i, p in enumerate(pts):
        t = (pts[min(n - 1, i + 1)] - pts[max(0, i - 1)]).normalized()
        if side is None:
            side = (Vector((0, 0, 1)) if abs(t.z) < 0.92 else Vector((0, 1, 0))).cross(t).normalized()
        else:
            side = (side - t * side.dot(t)).normalized()
        up = t.cross(side)
        r = rad[i] if hasattr(rad[i], "__len__") else (rad[i], rad[i])
        for k in range(seg):
            a = k / seg * 2 * PI
            R[i, k] = p + side * math.cos(a) * r[0] + up * math.sin(a) * r[1]
    return R


def tube(name, pts, rad, seg=10, mat=None, cap=True):
    R = tube_points(pts, rad, seg)
    me = grid_mesh(name, R, close=True, mat=mat)
    if cap:
        import bmesh

        bm = bmesh.new()
        bm.from_mesh(me)
        bm.verts.ensure_lookup_table()
        n = len(pts)
        for ring, flip in (
            ([bm.verts[k] for k in range(seg)], True),
            ([bm.verts[(n - 1) * seg + k] for k in range(seg)], False),
        ):
            f = bm.faces.new(ring[::-1] if flip else ring)
            f.smooth = True
        bm.to_mesh(me)
        bm.free()
    return me


def spline(pts, n):
    """Points on a Catmull-Rom curve"""
    P = np.array(pts, float)
    m = len(P) - 1
    out = []
    for x in np.linspace(0, m, n):
        i = min(int(x), m - 1)
        t = x - i
        a, b, c, d = P[max(0, i - 1)], P[i], P[i + 1], P[min(m, i + 2)]
        out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t**3))
    return np.array(out)


def add(me, M=None, col=None, name=None):
    o = bpy.data.objects.new(name or me.name, me)
    (col or bpy.context.scene.collection).objects.link(o)
    if M is not None:
        o.matrix_world = M
    return o


def TRS(p=(0, 0, 0), r=(0, 0, 0), s=1.0):
    s = s if hasattr(s, "__len__") else (s, s, s)
    return Matrix.LocRotScale(Vector(p), Euler(r), Vector(s))


def nodes(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    out = t.nodes.new("ShaderNodeOutputMaterial")
    return m, t, out


def principled(name, color, rough=0.5, **k):
    m, t, out = nodes(name)
    b = t.nodes.new("ShaderNodeBsdfPrincipled")
    b.inputs["Base Color"].default_value = hexc(color) if isinstance(color, str) else color
    b.inputs["Roughness"].default_value = rough
    for n, v in k.items():
        b.inputs[n.replace("_", " ")].default_value = v
    t.links.new(b.outputs[0], out.inputs[0])
    return m


def leaf_mat(name, c0, c1, back=0.42, rough=0.38, var=0.12, vein=0.5):
    """Leaf material: colour runs from stem to tip, light passes through, and every leaf differs a little"""
    m, t, out = nodes(name)
    N, L = t.nodes.new, t.links.new
    uv = N("ShaderNodeUVMap")
    sep = N("ShaderNodeSeparateXYZ")
    L(uv.outputs[0], sep.inputs[0])
    mix = N("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.inputs[6].default_value = hexc(c0)
    mix.inputs[7].default_value = hexc(c1)
    L(sep.outputs[1], mix.inputs[0])
    # midrib
    mr = N("ShaderNodeMath")
    mr.operation = "SUBTRACT"
    mr.inputs[1].default_value = 0.5
    L(sep.outputs[0], mr.inputs[0])
    ab = N("ShaderNodeMath")
    ab.operation = "ABSOLUTE"
    L(mr.outputs[0], ab.inputs[0])
    rp = N("ShaderNodeMapRange")
    rp.inputs[1].default_value = 0
    rp.inputs[2].default_value = 0.05
    rp.inputs[3].default_value = vein
    rp.inputs[4].default_value = 0
    L(ab.outputs[0], rp.inputs[0])
    m2 = N("ShaderNodeMix")
    m2.data_type = "RGBA"
    m2.inputs[7].default_value = tuple(min(1, x * 1.9 + 0.03) for x in hexc(c1)[:3]) + (1,)
    L(rp.outputs[0], m2.inputs[0])
    L(mix.outputs[2], m2.inputs[6])
    oi = N("ShaderNodeObjectInfo")
    hs = N("ShaderNodeHueSaturation")
    r1 = N("ShaderNodeMapRange")
    r1.inputs[3].default_value = 0.5 - var * 0.18
    r1.inputs[4].default_value = 0.5 + var * 0.18
    L(oi.outputs["Random"], r1.inputs[0])
    L(r1.outputs[0], hs.inputs["Hue"])
    ml = N("ShaderNodeMath")
    ml.operation = "MULTIPLY"
    ml.inputs[1].default_value = 7.31
    L(oi.outputs["Random"], ml.inputs[0])
    fr = N("ShaderNodeMath")
    fr.operation = "FRACT"
    L(ml.outputs[0], fr.inputs[0])
    r2 = N("ShaderNodeMapRange")
    r2.inputs[3].default_value = 1 - var * 2.4
    r2.inputs[4].default_value = 1 + var * 2.4
    L(fr.outputs[0], r2.inputs[0])
    L(r2.outputs[0], hs.inputs["Value"])
    L(m2.outputs[2], hs.inputs["Color"])
    b = N("ShaderNodeBsdfPrincipled")
    b.inputs["Roughness"].default_value = rough
    L(hs.outputs[0], b.inputs["Base Color"])
    tr = N("ShaderNodeBsdfTranslucent")
    hs2 = N("ShaderNodeHueSaturation")
    hs2.inputs["Hue"].default_value = 0.485
    hs2.inputs["Saturation"].default_value = 1.15
    hs2.inputs["Value"].default_value = 1.7
    L(hs.outputs[0], hs2.inputs["Color"])
    L(hs2.outputs[0], tr.inputs[0])
    mx = N("ShaderNodeMixShader")
    mx.inputs[0].default_value = back
    L(b.outputs[0], mx.inputs[1])
    L(tr.outputs[0], mx.inputs[2])
    L(mx.outputs[0], out.inputs[0])
    return m


def cycles(w, h, spp, bounces=8, transparent=False, look="AgX - Medium High Contrast", exposure=0.0):
    s = bpy.context.scene
    r = s.render
    r.engine = "CYCLES"
    c = s.cycles
    c.device = "CPU"
    c.samples = spp
    c.use_adaptive_sampling = True
    c.adaptive_threshold = 0.02
    c.use_denoising = True
    c.denoiser = "OPENIMAGEDENOISE"
    c.max_bounces = bounces
    c.diffuse_bounces = 4
    c.glossy_bounces = 3
    c.transmission_bounces = 6
    c.transparent_max_bounces = 12
    c.caustics_reflective = c.caustics_refractive = False
    c.sample_clamp_indirect = 6
    r.resolution_x, r.resolution_y, r.resolution_percentage = w, h, 100
    r.film_transparent = transparent
    r.threads_mode = "AUTO"
    r.use_persistent_data = True
    s.view_settings.view_transform = "AgX"
    s.view_settings.look = look
    s.view_settings.exposure = exposure
    return s


def render(path, fmt="PNG", depth="8", rgba=False):
    s = bpy.context.scene
    f = s.render.image_settings
    f.file_format = fmt
    f.color_mode = "RGBA" if rgba else "RGB"
    if fmt in ("PNG", "OPEN_EXR"):
        f.color_depth = depth
    s.render.filepath = path
    bpy.ops.render.render(write_still=True)
