"""Shared scene set-up for the campus renders.

Nothing here downloads anything. Every material is built out of Blender's own
procedural textures, because the repository is public and an image library is
neither ours to ship nor ours to promise will still be there.

Blender 4.0 renamed the Principled BSDF sockets: 'Transmission' is now
'Transmission Weight'. Ubuntu's Blender is also built WITHOUT OpenImageDenoise,
so denoising is off and adaptive sampling does the quietening instead.
"""

import math
import bpy

FLOOR = 4.2  # metres, floor to floor; the same figure src/lab/molecule.js uses


# ---------------------------------------------------------------- scene -----

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def cycles(samples=400, res=(1600, 900), threshold=0.03, bounces=12):
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.samples = samples
    s.cycles.use_adaptive_sampling = True
    s.cycles.adaptive_threshold = threshold
    # Ubuntu's build raises "Build without OpenImageDenoiser" if this is on.
    s.cycles.use_denoising = False
    s.cycles.max_bounces = bounces
    s.cycles.transmission_bounces = 8
    s.cycles.transparent_max_bounces = 8
    s.render.resolution_x, s.render.resolution_y = res
    s.render.resolution_percentage = 100
    s.render.film_transparent = False
    s.render.image_settings.file_format = 'WEBP'
    s.render.image_settings.quality = 92
    # Filmic at 0 blows the Nishita sky to white. -3 was usable outdoors but
    # left the night interiors muddy, with half of a wide drum falling into
    # black; -2.45 lifts the room without burning the sky out.
    s.view_settings.view_transform = 'Filmic'
    s.view_settings.look = 'Medium Contrast'
    s.view_settings.exposure = -2.45


# The three recipes, settled rather than chosen afresh each time.
#
# Measured on this machine, not estimated. The decision that drives them is
# not picture quality, it is app weight: this is an offline-first PWA that has
# to install on a phone, it is already about 20 MB, and 55 rooms at the top
# setting would add 21 MB more. A 1280-wide image is also already past what an
# iPhone screen can show (about 1179 px across), so the extra pixels are
# weight carried and never seen.
#
#   hero      the four tall volumes - atrium, both towers, the entrance.
#             These are the ones shown on a laptop, and the only ones where
#             haze earns its cost, because haze only reads where sunlight
#             falls through a tall space.
#   standard  every other room. Same detail, same materials; smaller frame,
#             fewer samples, no haze.
#   preview   framing checks only. Never shipped.
RECIPES = {
    'hero':     dict(samples=300, res=(1600, 900), threshold=0.04, bounces=10, quality=85, haze=True),
    'standard': dict(samples=160, res=(1280, 720), threshold=0.05, bounces=8, quality=82, haze=False),
    'preview':  dict(samples=40, res=(640, 360), threshold=0.12, bounces=6, quality=70, haze=False),
}


def recipe(name):
    """Apply a named recipe. Returns it, so the caller can read `haze`."""
    r = RECIPES[name]
    cycles(samples=r['samples'], res=r['res'], threshold=r['threshold'], bounces=r['bounces'])
    bpy.context.scene.render.image_settings.quality = r['quality']
    return r


def sky(elevation=42.0, rotation=160.0, strength=1.0):
    w = bpy.data.worlds.new('sky')
    bpy.context.scene.world = w
    w.use_nodes = True
    nt = w.node_tree
    nt.nodes.clear()
    tex = nt.nodes.new('ShaderNodeTexSky')
    tex.sky_type = 'NISHITA'
    tex.sun_elevation = math.radians(elevation)
    tex.sun_rotation = math.radians(rotation)
    tex.altitude = 300
    tex.air_density = 1.0
    tex.dust_density = 1.4   # a little haze; perfectly clear air looks synthetic
    bg = nt.nodes.new('ShaderNodeBackground')
    bg.inputs['Strength'].default_value = strength
    out = nt.nodes.new('ShaderNodeOutputWorld')
    nt.links.new(tex.outputs['Color'], bg.inputs['Color'])
    nt.links.new(bg.outputs['Background'], out.inputs['Surface'])


def sun(elevation=42.0, rotation=160.0, strength=3.2, angle=1.5):
    d = bpy.data.lights.new('sun', 'SUN')
    d.energy = strength
    d.angle = math.radians(angle)   # a hard sun edge is a giveaway; soften it
    o = bpy.data.objects.new('sun', d)
    bpy.context.collection.objects.link(o)
    o.rotation_euler = (math.radians(90 - elevation), 0, math.radians(rotation))
    return o


def camera(loc, look_at, lens=24.0, shift=(0.0, 0.0)):
    d = bpy.data.cameras.new('cam')
    d.lens = lens
    # Architectural photography keeps verticals vertical: the camera stays
    # level and the frame is shifted, rather than tilting up and letting the
    # columns lean in. Tilting is the single clearest sign of a render.
    d.shift_x, d.shift_y = shift
    o = bpy.data.objects.new('cam', d)
    bpy.context.collection.objects.link(o)
    bpy.context.scene.camera = o
    o.location = loc
    dx, dy, dz = (look_at[0] - loc[0], look_at[1] - loc[1], look_at[2] - loc[2])
    # Pitch is atan2(hypot, -dz), NOT atan2(hypot, dz).
    #
    # Blender's camera looks along local -Z. After a rotation of t about X it
    # points (0, sin t, -cos t), so matching a target direction needs
    # cos t = -dz/L, that is t = atan2(hypot, -dz). With the wrong sign the
    # camera looks UP by as much as it should look down.
    #
    # Every shot until now was level, where dz = 0 and both forms give 90
    # degrees, so nothing caught it. It surfaced on the first aerial - which
    # rendered pure black, pointed at the sky - and on a bench shot that
    # showed the ceiling instead of the bench.
    o.rotation_euler = (
        math.atan2(math.hypot(dx, dy), -dz),
        0.0,
        math.atan2(-dx, dy),
    )
    return o


# ------------------------------------------------------------ materials -----

def _principled(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    return m, m.node_tree.nodes['Principled BSDF'], m.node_tree


def stone(name='travertine', color=(0.78, 0.715, 0.60), rough=0.42, bump=0.35):
    """Warm travertine: veined, slightly uneven, never one flat colour."""
    m, p, nt = _principled(name)
    p.inputs['Base Color'].default_value = (*color, 1)
    p.inputs['Roughness'].default_value = rough
    p.inputs['Specular IOR Level'].default_value = 0.4
    coord = nt.nodes.new('ShaderNodeTexCoord')
    # Stretched noise reads as bedding planes, which is what travertine has.
    mapn = nt.nodes.new('ShaderNodeMapping')
    mapn.inputs['Scale'].default_value = (1.0, 1.0, 7.0)
    vein = nt.nodes.new('ShaderNodeTexNoise')
    vein.inputs['Scale'].default_value = 5.5
    vein.inputs['Detail'].default_value = 9.0
    vein.inputs['Roughness'].default_value = 0.62
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = 0.38
    ramp.color_ramp.elements[0].color = (*[c * 0.86 for c in color], 1)
    ramp.color_ramp.elements[1].position = 0.63
    ramp.color_ramp.elements[1].color = (*[min(1, c * 1.07) for c in color], 1)
    grain = nt.nodes.new('ShaderNodeTexNoise')
    grain.inputs['Scale'].default_value = 90.0
    grain.inputs['Detail'].default_value = 6.0
    bmp = nt.nodes.new('ShaderNodeBump')
    bmp.inputs['Strength'].default_value = bump
    bmp.inputs['Distance'].default_value = 0.004
    nt.links.new(coord.outputs['Object'], mapn.inputs['Vector'])
    nt.links.new(mapn.outputs['Vector'], vein.inputs['Vector'])
    nt.links.new(vein.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], p.inputs['Base Color'])
    nt.links.new(grain.outputs['Fac'], bmp.inputs['Height'])
    nt.links.new(bmp.outputs['Normal'], p.inputs['Normal'])
    return m


def metal(name='bronze', color=(0.56, 0.39, 0.22), rough=0.30):
    m, p, nt = _principled(name)
    p.inputs['Base Color'].default_value = (*color, 1)
    p.inputs['Metallic'].default_value = 1.0
    p.inputs['Roughness'].default_value = rough
    # Real metal is never evenly rough; this is what makes it read as metal
    # rather than as grey plastic.
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 24.0
    n.inputs['Detail'].default_value = 5.0
    r = nt.nodes.new('ShaderNodeMapRange')
    r.inputs['To Min'].default_value = max(0.02, rough - 0.10)
    r.inputs['To Max'].default_value = rough + 0.10
    nt.links.new(n.outputs['Fac'], r.inputs['Value'])
    nt.links.new(r.outputs['Result'], p.inputs['Roughness'])
    return m


def glazing(name='glass', tint=(0.86, 0.90, 0.90), rough=0.015):
    m, p, nt = _principled(name)
    p.inputs['Base Color'].default_value = (*tint, 1)
    p.inputs['Roughness'].default_value = rough
    p.inputs['Transmission Weight'].default_value = 1.0   # renamed in 4.0
    p.inputs['IOR'].default_value = 1.52
    m.use_screen_refraction = True
    return m


def matte(name, color, rough=0.72):
    m, p, _ = _principled(name)
    p.inputs['Base Color'].default_value = (*color, 1)
    p.inputs['Roughness'].default_value = rough
    return m


def glow(name, color=(1.0, 0.86, 0.68), strength=9.0):
    m, p, _ = _principled(name)
    p.inputs['Emission Color'].default_value = (*color, 1)
    p.inputs['Emission Strength'].default_value = strength
    p.inputs['Base Color'].default_value = (0, 0, 0, 1)
    return m


# --------------------------------------------------------------- shapes -----

def _mesh(name, verts, faces, mat, bevel=0.012):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.validate()
    me.polygons.foreach_set('use_smooth', [False] * len(me.polygons))
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    if mat:
        ob.data.materials.append(mat)
    if bevel:
        # A perfectly sharp edge does not exist and the eye knows it. A 12 mm
        # bevel catches a line of light on every arris, which is most of the
        # difference between "render" and "photograph".
        b = ob.modifiers.new('bevel', 'BEVEL')
        b.width = bevel
        b.segments = 2
        b.limit_method = 'ANGLE'
        b.angle_limit = math.radians(35)
    return ob


def ring(name, n, r_in, r_out, z0, z1, mat, rot=0.0, bevel=0.012):
    """An n-sided annular prism: a gallery slab, a parapet, a band."""
    verts, faces = [], []
    for i in range(n):
        a = rot + 2 * math.pi * i / n
        ca, sa = math.cos(a), math.sin(a)
        verts += [
            (r_out * ca, r_out * sa, z0), (r_out * ca, r_out * sa, z1),
            (r_in * ca, r_in * sa, z0), (r_in * ca, r_in * sa, z1),
        ]
    for i in range(n):
        o, j = 4 * i, 4 * ((i + 1) % n)
        faces += [
            (o + 0, o + 1, j + 1, j + 0),      # outer face
            (o + 2, j + 2, j + 3, o + 3),      # inner face
            (o + 1, o + 3, j + 3, j + 1),      # top
            (o + 0, j + 0, j + 2, o + 2),      # soffit
        ]
    return _mesh(name, verts, faces, mat, bevel)


def box(name, cx, cy, cz, sx, sy, sz, mat, rz=0.0, bevel=0.012):
    hx, hy, hz = sx / 2, sy / 2, sz / 2
    c, s = math.cos(rz), math.sin(rz)
    verts = []
    for dx, dy, dz in [(-1, -1, -1), (1, -1, -1), (1, 1, -1), (-1, 1, -1),
                       (-1, -1, 1), (1, -1, 1), (1, 1, 1), (-1, 1, 1)]:
        x, y = dx * hx, dy * hy
        verts.append((cx + x * c - y * s, cy + x * s + y * c, cz + dz * hz))
    faces = [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1),
             (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]
    return _mesh(name, verts, faces, mat, bevel)


def cyl(name, r, h, loc, mat, verts_n=28, bevel=0.0, smooth=True):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts_n, radius=r, depth=h, location=loc)
    ob = bpy.context.object
    ob.name = name
    if mat:
        ob.data.materials.append(mat)
    if smooth:
        # A flat-shaded cylinder reads as a faceted block, which is most of
        # why the first set of figures looked like mannequins.
        for poly in ob.data.polygons:
            poly.use_smooth = True
    return ob


def ball(name, r, loc, mat, subdiv=2, squash=1.0, smooth=True):
    """A sphere: a head, a leaf cluster, an atom.

    Shaded smooth by default. An icosphere at two subdivisions is 320 flat
    triangles, and flat-shaded it reads as a cut gemstone - which turned a
    tree into a pile of blocks and a brass atom into a golf ball.
    """
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=subdiv, radius=r, location=loc)
    ob = bpy.context.object
    ob.name = name
    ob.scale = (1.0, 1.0, squash)
    if smooth:
        for poly in ob.data.polygons:
            poly.use_smooth = True
    if mat:
        ob.data.materials.append(mat)
    return ob


def person(x, y, z, facing=0.0, coat=(0.17, 0.18, 0.21), skin=(0.62, 0.46, 0.36), h=1.72):
    """A figure at true scale.

    Not a character - a person-sized object, correctly proportioned, read at a
    distance. Nothing says how big a room is like somebody standing in it, and
    nothing makes a render look fake faster than a room with nobody in it.
    """
    s = h / 1.72
    c = matte(f'coat{x:.2f}{y:.2f}', coat, 0.78)
    k = matte(f'skin{x:.2f}{y:.2f}', skin, 0.62)
    parts = []
    parts.append(box(f'p-leg-l{x:.2f}{y:.2f}', x - 0.09 * s, y, z + 0.42 * s,
                     0.15 * s, 0.17 * s, 0.84 * s, matte(f'tr{x:.2f}{y:.2f}', (0.13, 0.14, 0.17), 0.8), facing, 0.03))
    parts.append(box(f'p-leg-r{x:.2f}{y:.2f}', x + 0.09 * s, y, z + 0.42 * s,
                     0.15 * s, 0.17 * s, 0.84 * s, matte(f'tr2{x:.2f}{y:.2f}', (0.13, 0.14, 0.17), 0.8), facing, 0.03))
    parts.append(box(f'p-body{x:.2f}{y:.2f}', x, y, z + 1.13 * s,
                     0.40 * s, 0.22 * s, 0.60 * s, c, facing, 0.05))
    parts.append(cyl(f'p-head{x:.2f}{y:.2f}', 0.095 * s, 0.24 * s,
                     (x, y, z + 1.56 * s), k, 16))
    return parts


# ------------------------------------------------- detail, and daylight ----

def stone_varied(name='stone-varied', a=(0.80, 0.735, 0.62), b=(0.70, 0.635, 0.53),
                 rough=0.22, bump=0.22):
    """Travertine where no two slabs are quite the same.

    One material, but Object Info's Random output shifts each slab between two
    tones. A floor of identical slabs is one of the loudest tells that a room
    was computed: real stone is cut from different blocks and never matches.
    Roughness is low enough to reflect, because a polished floor returning a
    soft image of the people standing on it does more for believability than
    any amount of extra geometry.
    """
    m, p, nt = _principled(name)
    p.inputs['Roughness'].default_value = rough
    info = nt.nodes.new('ShaderNodeObjectInfo')
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = (*a, 1)
    ramp.color_ramp.elements[1].color = (*b, 1)
    vein = nt.nodes.new('ShaderNodeTexNoise')
    vein.inputs['Scale'].default_value = 7.0
    vein.inputs['Detail'].default_value = 8.0
    mix = nt.nodes.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    mix.inputs['Factor'].default_value = 0.30
    grain = nt.nodes.new('ShaderNodeTexNoise')
    grain.inputs['Scale'].default_value = 110.0
    bmp = nt.nodes.new('ShaderNodeBump')
    bmp.inputs['Strength'].default_value = bump
    bmp.inputs['Distance'].default_value = 0.003
    nt.links.new(info.outputs['Random'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], mix.inputs[6])
    nt.links.new(vein.outputs['Color'], mix.inputs[7])
    nt.links.new(mix.outputs[2], p.inputs['Base Color'])
    nt.links.new(grain.outputs['Fac'], bmp.inputs['Height'])
    nt.links.new(bmp.outputs['Normal'], p.inputs['Normal'])
    return m


def haze(size, center=(0, 0, 0), density=0.0016, color=(0.86, 0.90, 0.95)):
    """A breath of air INSIDE the room, in a box.

    This was first written onto the world, and a world volume is infinite: the
    camera looked out through the glass, through endless fog, and the daytime
    sky was extinguished to black. The render came back looking like night
    with only the light fittings burning. The air has to be bounded by the
    building it is in.

    Worth having, in a tall volume: distant surfaces lose a little contrast and
    sun through glass becomes something you can see. Worth nothing in a small
    room, which is why only the hero recipe asks for it.
    """
    sx, sy, sz = size
    me = bpy.data.meshes.new('air')
    hx, hy, hz = sx / 2, sy / 2, sz / 2
    verts = [(center[0] + dx * hx, center[1] + dy * hy, center[2] + dz * hz)
             for dx, dy, dz in [(-1, -1, -1), (1, -1, -1), (1, 1, -1), (-1, 1, -1),
                                (-1, -1, 1), (1, -1, 1), (1, 1, 1), (-1, 1, 1)]]
    me.from_pydata(verts, [], [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1),
                               (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)])
    me.validate()
    ob = bpy.data.objects.new('air', me)
    bpy.context.collection.objects.link(ob)
    m = bpy.data.materials.new('air')
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    vol = nt.nodes.new('ShaderNodeVolumePrincipled')
    vol.inputs['Color'].default_value = (*color, 1)
    vol.inputs['Density'].default_value = density
    vol.inputs['Anisotropy'].default_value = 0.35
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(vol.outputs['Volume'], out.inputs['Volume'])
    ob.data.materials.append(m)
    # The box itself must not block anything: it is air, not a wall.
    ob.visible_shadow = False
    return ob


def pendant(x, y, z_top, drop, mat_rod, mat_body, mat_light, r=0.085, body=0.46):
    """A hanging luminaire: rod, bronze body, lit underside."""
    z = z_top - drop
    cyl('pend-rod', 0.012, drop, (x, y, z + drop / 2), mat_rod, 8)
    cyl('pend-body', r, body, (x, y, z), mat_body, 20)
    cyl('pend-lens', r * 0.92, 0.03, (x, y, z - body / 2 - 0.015), mat_light, 20)


def figure(x, y, z, facing=0.0, coat=(0.17, 0.18, 0.21), skin=(0.62, 0.46, 0.36),
           h=1.72, trouser=(0.13, 0.14, 0.17)):
    """A person with arms, at a believable height.

    Still simple, but proportioned from a real figure: head one seventh of the
    height, shoulders a quarter wide, arms that hang. The earlier version had
    no arms, and a torso with no arms is the thing the eye catches first.
    """
    s = h / 1.72
    tag = f'{x:.2f}_{y:.2f}'
    co = matte(f'co{tag}', coat, 0.80)
    sk = matte(f'sk{tag}', skin, 0.58)
    tr = matte(f'tr{tag}', trouser, 0.82)
    box(f'leg-l{tag}', x - 0.085 * s, y, z + 0.41 * s, 0.145 * s, 0.17 * s, 0.82 * s, tr, facing, 0.03)
    box(f'leg-r{tag}', x + 0.085 * s, y, z + 0.41 * s, 0.145 * s, 0.17 * s, 0.82 * s, tr, facing, 0.03)
    box(f'body{tag}', x, y, z + 1.14 * s, 0.38 * s, 0.21 * s, 0.58 * s, co, facing, 0.06)
    c, sn = math.cos(facing), math.sin(facing)
    for side in (-1, 1):
        ax, ay = side * 0.235 * s, 0.0
        box(f'arm{side}{tag}', x + ax * c - ay * sn, y + ax * sn + ay * c,
            z + 1.10 * s, 0.10 * s, 0.12 * s, 0.56 * s, co, facing, 0.03)
    cyl(f'neck{tag}', 0.052 * s, 0.10 * s, (x, y, z + 1.46 * s), sk, 12)
    ball(f'head{tag}', 0.098 * s, (x, y, z + 1.60 * s), sk, 2, 1.18)

# ---------------------------------------------------------------- night lab

def night(ambient=0.012):
    """No sun, no sky. A lab lit only by its own fittings.

    The building is for two people and it is never open to daylight: the rule
    is that however bright it is outside, inside is always night with the
    lights on. That is not a limitation, it is a simplification. Daylight
    through glass is the hardest thing in the file to get right and the most
    expensive to trace; a fixed artificial rig is tuned once and reused in
    every room, so all fifty rooms match without any of them being matched by
    hand.

    The glass stops being a window and becomes a dark mirror, which is what
    gives a night interior its depth.
    """
    w = bpy.context.scene.world
    if w is None:
        # reset() clears the scene, world included; sky() made its own and
        # night() has to do the same rather than assume one is waiting.
        w = bpy.data.worlds.new('night')
        bpy.context.scene.world = w
    w.use_nodes = True
    nt = w.node_tree
    nt.nodes.clear()
    bg = nt.nodes.new('ShaderNodeBackground')
    bg.inputs['Color'].default_value = (0.02, 0.025, 0.035, 1)
    bg.inputs['Strength'].default_value = ambient
    out = nt.nodes.new('ShaderNodeOutputWorld')
    nt.links.new(bg.outputs['Background'], out.inputs['Surface'])
    bpy.context.scene.view_settings.exposure = 0.0


def trough(name, p0, p1, width=0.22, z=None, watts=18.0, warm=(0.97, 0.975, 1.0)):
    """A long soft ceiling emitter, not a bright point.

    Many small bright lamps is how a night interior is usually lit and it is
    the wrong way round for a path tracer: each one is a tiny target to find,
    so the image stays noisy for hundreds of samples. One long emitter the
    size of a real light trough is an easy target, converges in a fraction of
    the samples, and casts the soft wrapped shadow a real fitting casts.

    The default is cool white, around 4000 K, because that is what a
    laboratory is lit with. Warm white is domestic, and a warm laboratory
    reads as a kitchen no matter what is standing on the bench.
    """
    (x0, y0), (x1, y1) = p0, p1
    import math as _m
    dx, dy = x1 - x0, y1 - y0
    ln = _m.hypot(dx, dy)
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    me = bpy.data.meshes.new(name)
    hw, hl = width / 2, ln / 2
    me.from_pydata([(-hl, -hw, 0), (hl, -hw, 0), (hl, hw, 0), (-hl, hw, 0)], [], [(0, 1, 2, 3)])
    me.validate()
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    ob.location = (cx, cy, z)
    ob.rotation_euler = (0, 0, _m.atan2(dy, dx))
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    em = nt.nodes.new('ShaderNodeEmission')
    em.inputs['Color'].default_value = (*warm, 1)
    em.inputs['Strength'].default_value = watts
    o = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(em.outputs['Emission'], o.inputs['Surface'])
    ob.data.materials.append(m)
    return ob


# The app is a cube map: you stand inside a box of six square faces. These are
# its six directions, in its own axes (Y up), mapped to Blender's (Z up).
CUBE = {'f': (0, 1, 0), 'r': (1, 0, 0), 'b': (0, -1, 0),
        'l': (-1, 0, 0), 'u': (0, 0, 1), 'd': (0, 0, -1)}


def cube_face(eye, face, px):
    """A 90-degree square camera, for one face of a room's cube.

    Nothing rendered for the app is a photograph with a chosen frame: it is
    one sixth of everything visible from one standing point. The lens is not a
    choice - six 90 degree faces are exactly a full sphere, and any other
    value leaves a seam.
    """
    import math as _m
    dx, dy, dz = CUBE[face]
    cam = bpy.data.cameras.new('cam')
    cam.lens_unit = 'FOV'
    cam.angle = _m.radians(90.0)
    ob = bpy.data.objects.new('cam', cam)
    bpy.context.collection.objects.link(ob)
    ob.location = eye
    # A Blender camera looks along its own MINUS Z. So an untouched camera,
    # rotation (0, 0, 0), is pointing at the FLOOR - which is why 'u' used to
    # render the floor and 'd' the ceiling, in every room shot through here.
    # Nobody noticed because you rarely look straight up in a room with a
    # flat ceiling; in a room with a glass dome over it you notice at once.
    if face == 'u':
        ob.rotation_euler = (_m.pi, 0, 0)
    elif face == 'd':
        ob.rotation_euler = (0, 0, 0)
    else:
        ob.rotation_euler = (_m.pi / 2, 0, _m.atan2(-dx, dy))
    bpy.context.scene.camera = ob
    r = bpy.context.scene.render
    r.resolution_x = r.resolution_y = px
    return ob



# ------------------------------------------------------- the denoise handoff

def exr_passes(folder, stem):
    """Write colour, albedo and normal as linear EXR, for the denoiser.

    Cycles' own denoiser is not in this build, so the noise has to leave the
    building to be cleaned. Albedo and normal go with it: without them a
    denoiser cannot tell speckle from texture and flattens both.
    """
    S = bpy.context.scene
    S.view_layers[0].cycles.denoising_store_passes = True
    S.use_nodes = True
    nt = S.node_tree
    nt.nodes.clear()
    rl = nt.nodes.new('CompositorNodeRLayers')
    # 'Noisy Image' only exists where Cycles would have denoised. In a build
    # without a denoiser there is no such socket: 'Image' IS the noisy image.
    colour = 'Noisy Image' if 'Noisy Image' in rl.outputs else 'Image'
    for socket, name in ((colour, 'colour'), ('Denoising Albedo', 'albedo'),
                         ('Denoising Normal', 'normal')):
        if socket not in rl.outputs:
            continue
        fo = nt.nodes.new('CompositorNodeOutputFile')
        fo.base_path = folder
        fo.format.file_format = 'OPEN_EXR'
        fo.format.color_mode = 'RGB'
        fo.format.color_depth = '32'
        fo.file_slots[0].path = f'{stem}-{name}'
        nt.links.new(rl.outputs[socket], fo.inputs[0])


def tonemap(exr, out, quality=80, exposure=1.15):
    """Linear EXR in, finished WebP out, through the scene's own view
    transform - so a denoised frame looks exactly like one Blender wrote.

    This is where the exposure of every finished picture is actually decided.
    The value cycles() sets never arrives here: reset() runs between the
    render and this call and clears it, so for a long time every interior was
    tonemapped at 0 and came out muddy, with half of a wide drum falling away
    into black. Changing it in cycles() did nothing at all, twice.
    """
    S = bpy.context.scene
    S.render.image_settings.file_format = 'WEBP'
    S.render.image_settings.quality = quality
    S.view_settings.view_transform = 'Filmic'
    S.view_settings.exposure = exposure
    img = bpy.data.images.load(exr)
    img.save_render(filepath=out, scene=S)
    return out
