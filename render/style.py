"""Four ways to build the same room.

A wing is a LAYOUT - where the benches stand, which instruments are on them.
A style is an ENVELOPE - the floor you stand on, the ceiling overhead, what is
beyond the glass and what light falls on it all. Keeping those two apart is
the only reason four options for eight wings is thirty-two renders rather than
thirty-two rooms built by hand.

The night rule still holds: inside is always night with the lights on. What
changes between styles is what KIND of night - a glass dome open to the stars,
a timber terrace over a dark valley, a lit onyx chamber with no outside at
all, or a floor of dark marble above a city.
"""
import math
import os
import random

import bpy

import lib
import styles

# A luxury ceiling is not a laboratory ceiling. These rooms are taller than
# the working labs, because every one of the reference images gets its drama
# from height, and because a 2.95 m ceiling with a chandelier under it reads
# as a basement.
HEIGHT = None  # set below, once _Lazy exists

class _Lazy(dict):
    """A dict that fetches a language's value from its module on first ask.

    The four original languages are written in here; every later one is a
    module under styles/. Those modules import this one, so this one cannot
    import them at the top - hence filling on demand rather than up front.
    """

    def __init__(self, attr, base):
        super().__init__(base)
        self.attr = attr

    def __missing__(self, name):
        mod = styles.get(name)
        if mod is None:
            raise KeyError(name)
        self[name] = getattr(mod, self.attr)
        return self[name]


NAMES = styles.ALL

# How far each style is lifted at tonemap. See lib.tonemap: this, and not
# the value in lib.cycles, is what sets the brightness of a finished frame.
EXPOSURE = _Lazy('EXPOSURE', {'observatory': 1.15, 'terrace': 1.00,
                              'onyx': -0.30, 'lumen': 0.45})
HEIGHT = _Lazy('HEIGHT', {'observatory': 4.6, 'terrace': 3.70,
                          'onyx': 4.10, 'lumen': 3.95})

TITLE = _Lazy('TITLE', {
    'observatory': 'Observatory',
    'terrace': 'Terrace',
    'onyx': 'Onyx',
    'lumen': 'Lumen',
})


# --------------------------------------------------------------------------
# materials the base palette does not have
# --------------------------------------------------------------------------

def _mat(name):
    m = bpy.data.materials.get(name)
    if m:
        return m
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    return m


def marble(name, base, vein, rough=0.06, scale=1.4):
    """Polished marble: a dark mirror with veins in it.

    The floor is doing most of the work in three of the four styles. A flat
    colour at low roughness reflects correctly and still looks like plastic;
    what makes marble read as stone is that the veins move while the
    reflection stays put.
    """
    m = _mat(name)
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
    tex = nt.nodes.new('ShaderNodeTexNoise')
    tex.inputs['Scale'].default_value = scale
    tex.inputs['Detail'].default_value = 12.0
    tex.inputs['Distortion'].default_value = 1.6
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    # Narrow band: the vein is a thin bright line through dark stone, not
    # half the surface. Wide stops gave a floor of camouflage.
    ramp.color_ramp.elements[0].position = 0.515
    ramp.color_ramp.elements[0].color = (*base, 1)
    ramp.color_ramp.elements[1].position = 0.575
    ramp.color_ramp.elements[1].color = (*vein, 1)
    co = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (1.0, 0.22, 1.0)
    mp.inputs['Rotation'].default_value = (0.0, 0.0, 0.55)
    nt.links.new(co.outputs['Object'], mp.inputs['Vector'])
    nt.links.new(mp.outputs['Vector'], tex.inputs['Vector'])
    nt.links.new(tex.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = 0.0
    nt.links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])
    return m


def onyx(name='onyx', warm=(0.62, 0.17, 0.035), pale=(1.0, 0.63, 0.26), strength=1.5):
    """A backlit stone wall: light coming THROUGH the veins, not off them."""
    m = _mat(name)
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    em = nt.nodes.new('ShaderNodeEmission')
    tex = nt.nodes.new('ShaderNodeTexNoise')
    tex.inputs['Scale'].default_value = 2.6
    tex.inputs['Detail'].default_value = 14.0
    tex.inputs['Distortion'].default_value = 1.4
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = 0.44
    ramp.color_ramp.elements[0].color = (*warm, 1)
    ramp.color_ramp.elements[1].position = 0.58
    ramp.color_ramp.elements[1].color = (*pale, 1)
    co = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (1.0, 1.0, 0.16)
    nt.links.new(co.outputs['Object'], mp.inputs['Vector'])
    nt.links.new(mp.outputs['Vector'], tex.inputs['Vector'])
    nt.links.new(tex.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], em.inputs['Color'])
    em.inputs['Strength'].default_value = strength
    nt.links.new(em.outputs['Emission'], out.inputs['Surface'])
    return m


def windows(name='citywin', lit=(1.0, 0.82, 0.55), dark=(0.03, 0.035, 0.05),
            strength=1.5, lit_share=0.5):
    """A tower's worth of windows in one material: some lit, most not.

    `lit_share` is roughly the fraction of windows with a light on. Half is
    right for a city seen from far off, where the towers are small on the
    screen and the eye reads an average. A building a hundred metres away
    fills a window of the room you are standing in, and at half lit it
    stops being a building and becomes a glowing pillar - which is exactly
    what the first version of the campus outside this lab looked like. Two
    people work here at night; almost every window should be dark.
    """
    m = _mat(name)
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    em = nt.nodes.new('ShaderNodeEmission')
    brick = nt.nodes.new('ShaderNodeTexBrick')
    brick.inputs['Scale'].default_value = 1.6
    brick.inputs['Mortar Size'].default_value = 0.055
    brick.inputs['Color1'].default_value = (*lit, 1)
    brick.inputs['Color2'].default_value = (*lit, 1)
    brick.inputs['Mortar'].default_value = (*dark, 1)
    brick.inputs['Bias'].default_value = 0.0
    noise = nt.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 26.0
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    # Most windows dark, a scatter of them lit: that scatter is the whole
    # reason a night skyline reads as inhabited rather than as a wall.
    # The noise runs about 0.5 either side; moving the step up the range
    # turns lights off. 0.5 share sits at the middle, 0.12 well above it.
    cut = 0.50 + (0.5 - min(max(lit_share, 0.02), 0.95)) * 0.78
    ramp.color_ramp.elements[0].position = cut
    ramp.color_ramp.elements[0].color = (0, 0, 0, 1)
    ramp.color_ramp.elements[1].position = cut + 0.06
    ramp.color_ramp.elements[1].color = (1, 1, 1, 1)
    mix = nt.nodes.new('ShaderNodeMixRGB')
    mix.blend_type = 'MULTIPLY'
    mix.inputs['Fac'].default_value = 1.0
    co = nt.nodes.new('ShaderNodeTexCoord')
    nt.links.new(co.outputs['Object'], brick.inputs['Vector'])
    nt.links.new(co.outputs['Object'], noise.inputs['Vector'])
    nt.links.new(noise.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(brick.outputs['Color'], mix.inputs['Color1'])
    nt.links.new(ramp.outputs['Color'], mix.inputs['Color2'])
    nt.links.new(mix.outputs['Color'], em.inputs['Color'])
    em.inputs['Strength'].default_value = strength
    nt.links.new(em.outputs['Emission'], out.inputs['Surface'])
    return m


def starry(name='starry', top=(0.012, 0.020, 0.055), low=(0.10, 0.13, 0.26),
           glow=None, stars=True):
    """The night sky as a painted dome: a gradient, a horizon, and stars.

    Driven by GENERATED coordinates, which run 0..1 across the sphere. The
    first version used object coordinates, which on a 420 m sphere run to
    +-420: the star texture then had a frequency far above what the sampler
    could resolve and every star aliased into a white streak across the
    mountains. The fix is not more samples. It is the right coordinate space.
    """
    m = _mat(name)
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    em = nt.nodes.new('ShaderNodeEmission')
    co = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    grad = nt.nodes.new('ShaderNodeValToRGB')
    el = grad.color_ramp.elements
    el[0].position = 0.495
    el[0].color = (*(glow or low), 1)
    el[1].position = 0.78
    el[1].color = (*top, 1)
    mid = grad.color_ramp.elements.new(0.545)
    mid.color = (*low, 1)
    nt.links.new(co.outputs['Generated'], sep.inputs['Vector'])
    nt.links.new(sep.outputs['Z'], grad.inputs['Fac'])
    last = grad.outputs['Color']
    if stars:
        vor = nt.nodes.new('ShaderNodeTexVoronoi')
        vor.inputs['Scale'].default_value = 420.0
        star = nt.nodes.new('ShaderNodeValToRGB')
        star.color_ramp.elements[0].position = 0.0
        star.color_ramp.elements[0].color = (2.2, 2.3, 2.6, 1)
        star.color_ramp.elements[1].position = 0.055
        star.color_ramp.elements[1].color = (0, 0, 0, 1)
        fade = nt.nodes.new('ShaderNodeMixRGB')
        fade.blend_type = 'MULTIPLY'
        fade.inputs['Fac'].default_value = 1.0
        up = nt.nodes.new('ShaderNodeValToRGB')
        up.color_ramp.elements[0].position = 0.50
        up.color_ramp.elements[0].color = (0, 0, 0, 1)
        up.color_ramp.elements[1].position = 0.70
        up.color_ramp.elements[1].color = (1, 1, 1, 1)
        add = nt.nodes.new('ShaderNodeMixRGB')
        add.blend_type = 'ADD'
        add.inputs['Fac'].default_value = 1.0
        nt.links.new(co.outputs['Generated'], vor.inputs['Vector'])
        nt.links.new(vor.outputs['Distance'], star.inputs['Fac'])
        nt.links.new(sep.outputs['Z'], up.inputs['Fac'])
        nt.links.new(star.outputs['Color'], fade.inputs['Color1'])
        nt.links.new(up.outputs['Color'], fade.inputs['Color2'])
        nt.links.new(grad.outputs['Color'], add.inputs['Color1'])
        nt.links.new(fade.outputs['Color'], add.inputs['Color2'])
        last = add.outputs['Color']
    nt.links.new(last, em.inputs['Color'])
    em.inputs['Strength'].default_value = 2.3
    nt.links.new(em.outputs['Emission'], out.inputs['Surface'])
    return m


def slats(name='slat-wood', a=(0.33, 0.185, 0.085), b=(0.46, 0.27, 0.13)):
    """Timber with grain, for a slat ceiling seen from directly below."""
    m = _mat(name)
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
    tex = nt.nodes.new('ShaderNodeTexNoise')
    tex.inputs['Scale'].default_value = 3.0
    tex.inputs['Detail'].default_value = 7.0
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = (*a, 1)
    ramp.color_ramp.elements[1].color = (*b, 1)
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (0.08, 1.0, 1.0)
    co = nt.nodes.new('ShaderNodeTexCoord')
    nt.links.new(co.outputs['Object'], mp.inputs['Vector'])
    nt.links.new(mp.outputs['Vector'], tex.inputs['Vector'])
    nt.links.new(tex.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = 0.45
    nt.links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])
    return m


# --------------------------------------------------------------------------
# the palette each style paints the room with
# --------------------------------------------------------------------------

def palette(style, base):
    """Take the working-lab palette and dress it for this style.

    The INSTRUMENTS keep their own colours in every style - an amber bottle is
    amber in a glass dome and amber in an onyx chamber, because that is what
    stops any of these reading as an architect's drawing. What changes is the
    room around them.
    """
    p = dict(base)
    p['bronze'] = lib.metal('bronze', (0.60, 0.40, 0.21), 0.22)
    p['brass'] = lib.metal('brass', (0.70, 0.54, 0.26), 0.16)
    p['darkglass'] = lib.glazing('darkglass', (0.12, 0.14, 0.17), 0.02)
    p['white'] = lib.glow('whitelight', (1.0, 0.97, 0.92), 7.0)
    p['cream'] = lib.matte('cream', (0.72, 0.69, 0.63), 0.78)
    p['boucle'] = lib.matte('boucle', (0.70, 0.67, 0.60), 0.88)
    p['leaf'] = lib.matte('leaf', (0.10, 0.20, 0.09), 0.70)
    p['bark'] = lib.matte('bark', (0.16, 0.13, 0.11), 0.80)
    p['soil'] = lib.matte('soil', (0.09, 0.08, 0.07), 0.90)

    mod = styles.get(style)
    if mod is not None:
        return mod.palette(p)

    if style == 'observatory':
        p['floor'] = lib.stone('oak-floor', (0.33, 0.21, 0.115), 0.33, bump=0.5)
        p['rug'] = lib.matte('rug-navy', (0.055, 0.075, 0.145), 0.92)
        p['wall'] = lib.matte('dome-base', (0.62, 0.60, 0.56), 0.72)
        p['ceil'] = lib.matte('dome-base', (0.62, 0.60, 0.56), 0.72)
        p['accent'] = p['brass']
        p['uph'] = p['cream']
        p['seat'] = lib.matte('seat-navy', (0.055, 0.085, 0.175), 0.85)

    elif style == 'terrace':
        p['floor'] = lib.stone('pale-stone', (0.62, 0.60, 0.575), 0.14, bump=0.10)
        p['rug'] = lib.matte('rug-sand', (0.46, 0.43, 0.38), 0.92)
        p['wall'] = lib.stone('warm-plaster', (0.50, 0.47, 0.43), 0.70, bump=0.22)
        p['ceil'] = slats('slat-warm', (0.36, 0.21, 0.10), (0.50, 0.31, 0.15))
        p['accent'] = p['brass']
        p['uph'] = p['boucle']
        p['seat'] = p['boucle']

    elif style == 'onyx':
        p['floor'] = marble('black-marble', (0.016, 0.015, 0.014), (0.26, 0.21, 0.145), 0.05, 1.4)
        p['rug'] = lib.matte('rug-coal', (0.035, 0.033, 0.032), 0.93)
        p['wall'] = lib.matte('coal', (0.055, 0.050, 0.047), 0.55)
        p['ceil'] = lib.matte('coal-ceil', (0.042, 0.038, 0.036), 0.62)
        p['accent'] = p['bronze']
        p['uph'] = p['boucle']
        p['seat'] = p['boucle']

    else:  # lumen
        # The futuristic laboratory, and the only one of the four with no
        # warmth in it at all: seamless pale resin, white panel, steel, and a
        # single cold line of light where the wall meets the floor. Luxury
        # here is the absence of a joint, not the presence of a bronze one.
        # The floor was almost as pale as the walls, and once the exposure
        # was raised to something you could actually work by, the whole room
        # went white on white - furniture, floor and wall at one value, with
        # nothing reading against anything. A dark resin floor is what gives
        # a white room its edges back.
        p['floor'] = lib.stone('resin-floor', (0.075, 0.082, 0.095), 0.38, bump=0.05)
        p['rug'] = lib.matte('rug-ash', (0.16, 0.175, 0.20), 0.92)
        p['wall'] = lib.matte('panel-white', (0.66, 0.675, 0.70), 0.52)
        p['ceil'] = lib.matte('panel-ceil', (0.30, 0.315, 0.335), 0.62)
        p['accent'] = lib.metal('brushed-steel', (0.63, 0.645, 0.665), 0.30)
        p['uph'] = lib.matte('uph-ash', (0.41, 0.425, 0.45), 0.84)
        p['seat'] = lib.matte('seat-slate', (0.145, 0.160, 0.185), 0.70)
        p['edge'] = lib.glow('coldline', (0.52, 0.80, 0.95), 9.0)

    return p


# --------------------------------------------------------------------------
# what is beyond the glass
# --------------------------------------------------------------------------

def mountains(seed=4, radius=300.0, n=34, snow=True):
    """A far ridge, with air in between.

    Three bands at three distances, each paler and bluer than the one in
    front. That is the whole trick of a landscape: it is not detail that
    makes distance, it is contrast falling off.
    """
    rng = random.Random(seed)
    bands = [
        (lib.matte('rock-near', (0.030, 0.038, 0.062), 0.94),
         lib.matte('snow-near', (0.40, 0.44, 0.56), 0.88), 0.72, 1.00),
        (lib.matte('rock-mid', (0.055, 0.068, 0.105), 0.94),
         lib.matte('snow-mid', (0.50, 0.55, 0.68), 0.88), 1.15, 1.45),
        (lib.matte('rock-far', (0.090, 0.108, 0.155), 0.94),
         lib.matte('snow-far', (0.58, 0.63, 0.76), 0.88), 1.70, 2.30),
    ]
    for rock, cap, lo, hi in bands:
        for i in range(n):
            a = (i / n) * math.tau + rng.uniform(-0.30, 0.30)
            r = radius * rng.uniform(lo, hi)
            h = rng.uniform(34.0, 105.0) * (0.75 + 0.45 * (r / radius) / 2.0)
            br = h * rng.uniform(0.40, 2.10)
            x, y = r * math.cos(a), r * math.sin(a)
            bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=br, depth=h,
                                            location=(x, y, h / 2 - 26))
            ob = bpy.context.object
            ob.rotation_euler = (rng.uniform(-0.05, 0.05), rng.uniform(-0.05, 0.05),
                                 rng.uniform(0, 1.0))
            ob.data.materials.append(rock)
            if snow and h > 58:
                ch = h * 0.30
                bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=br * 0.30, depth=ch,
                                                location=(x, y, h - 26 - ch / 2))
                c = bpy.context.object
                c.rotation_euler = ob.rotation_euler
                c.data.materials.append(cap)


def city(seed=9, inner=165.0, outer=620.0, n=240):
    """A lit skyline, far enough off to be scenery rather than architecture."""
    rng = random.Random(seed)
    win = windows()
    for _ in range(n):
        a = rng.uniform(0, math.tau)
        r = rng.uniform(inner, outer)
        x, y = r * math.cos(a), r * math.sin(a)
        w = rng.uniform(11, 26)
        d = rng.uniform(11, 26)
        h = rng.uniform(22, 125) * (1.0 - 0.40 * (r - inner) / (outer - inner))
        lib.box(f'tower{int(x)}{int(y)}', x, y, h / 2 - 9, w, d, h, win, bevel=0.0)


def campus_night(here=None, spread=95.0, seed=3):
    """The rest of the site, lit, across the grounds at night.

    Every wing of this laboratory stands in the plan of sumatriptan
    succinate, so what you see out of one wing's glass is the others - not
    an invented skyline. The towers are placed at the real atom positions
    from molecule.json, scaled up until the molecule is a few hundred
    metres across, and the wing you are standing in is dropped so that you
    are not looking at your own building from inside it.

    Lit windows only, no sun on them: at this distance a tower is a
    silhouette with lights in it, and anything more is detail nobody will
    ever be close enough to read.
    """
    import json as _json
    rng = random.Random(seed)
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'molecule.json')
    with open(path) as fh:
        atoms = _json.load(fh)['atoms']

    xs = [a['p'][0] for a in atoms.values()]
    ys = [a['p'][1] for a in atoms.values()]
    cx = (min(xs) + max(xs)) / 2.0
    cy = (min(ys) + max(ys)) / 2.0

    # Dim. A lit tower a hundred metres off is a dark mass with a scatter
    # of warm windows in it; anything brighter reads as a glowing pillar,
    # which is what the first attempt at this looked like.
    win = windows('campuswin', lit=(1.0, 0.84, 0.60), strength=1.6, lit_share=0.12)
    cap = lib.glow('campuscap', (0.95, 0.74, 0.50), 0.8)
    for key, a in atoms.items():
        if here and key == here:
            continue                      # the building you are inside
        x = (a['p'][0] - cx) * spread
        y = (a['p'][1] - cy) * spread
        d = math.hypot(x, y)
        if d < 88.0:
            continue                      # too close to read as scenery
        # Succinate is a separate ion across the water, so its blocks sit
        # lower and further out, the way they do on the real site.
        ion = key[0] in 'KP'
        r = rng.uniform(6.0, 10.0) * (0.80 if ion else 1.0)
        h = rng.uniform(24.0, 46.0) * (0.62 if ion else 1.0)
        lib.cyl(f'far-{key}', r, h, (x, y, h / 2 - 7.0), win, verts_n=20)
        lib.cyl(f'far-{key}-c', r * 1.06, 0.5, (x, y, h - 7.0), cap, verts_n=20)


def grounds(mountains_r=320.0, ridge=26, here=None, spread=58.0):
    """Night outside the glass, once and the same for every wing.

    The rule for this building is that inside is always night with the
    lights on, whatever the hour. Daylight through glass is the hardest
    thing here to get right and the most expensive to trace; a fixed night
    rig is tuned once and every room matches without being matched by hand.
    """
    skydome(kind='night')
    # Weak and cold. It is there so the ridge is not a flat cut-out, and
    # weak enough that it changes nothing indoors.
    moon(elevation=11.0, strength=0.17)
    valley(level=-7.0, colour=(0.022, 0.028, 0.042))
    mountains(radius=mountains_r, n=ridge)
    campus_night(here=here, spread=spread)


def skydome(radius=760.0, kind='night'):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=radius)
    ob = bpy.context.object
    if kind == 'dusk':
        mat = starry('sky-dusk', top=(0.012, 0.022, 0.065), low=(0.065, 0.080, 0.150),
                     glow=(0.30, 0.21, 0.22), stars=True)
    else:
        mat = starry('sky-night', top=(0.0035, 0.0065, 0.022), low=(0.030, 0.045, 0.105),
                     glow=(0.085, 0.090, 0.145), stars=True)
    ob.data.materials.append(mat)
    for poly in ob.data.polygons:
        poly.flip()
    ob.data.update()
    return ob


def moon(elevation=14.0, rotation=232.0, strength=0.9):
    """One cold distant light, for the landscape only.

    Without it the mountains are unlit geometry and the view is a flat cut-out.
    It is weak enough that indoors it changes nothing.
    """
    sun = lib.sun(elevation=elevation, rotation=rotation, strength=strength, angle=2.0)
    try:
        sun.data.color = (0.72, 0.80, 1.0)
    except AttributeError:
        pass
    return sun


def valley(level=-8.0, size=900.0, colour=(0.030, 0.038, 0.058)):
    """Ground, so the view has a floor and the horizon is a line."""
    lib.box('ground', 0, 0, level - 1.0, size, size, 2.0,
            lib.matte('ground', colour, 0.95), bevel=0.0)


# --------------------------------------------------------------------------
# the envelope - and it is ROUND
# --------------------------------------------------------------------------
#
# The campus outside is sumatriptan succinate: rings of atoms, and a wing
# standing on each ring. So a wing is a drum, not a box. Everything below is
# built in polar coordinates for that reason - the wall is an arc, the
# ceiling fins run radially to a centre, the light coves are already circles,
# and the camera stands on one side of a drum looking across it.
#
# This is not decoration. A rectangular room inside a molecule-shaped
# building is the single thing that would give away that the outside and the
# inside were designed by two different people.


def arc(name, r, a0, a1, z0, z1, mat, thick=0.14, seg=None, bevel=0.0):
    """A curved wall, as a run of short straight boxes.

    Fifty-four segments around a twelve-metre drum is a chord of 0.7 m, which
    at any distance you can stand at inside the room reads as a curve.
    """
    span = a1 - a0
    seg = seg or max(8, int(abs(span) / math.tau * 72))
    step = span / seg
    chord = 2 * (r + thick / 2) * math.sin(abs(step) / 2) * 1.04
    for i in range(seg):
        a = a0 + step * (i + 0.5)
        cx = (r + thick / 2) * math.cos(a)
        cy = (r + thick / 2) * math.sin(a)
        lib.box(name, cx, cy, (z0 + z1) / 2, thick, chord, z1 - z0, mat,
                rz=a, bevel=bevel)


def arc_glass(p, r, a0, a1, h, mullions=None, sill=True):
    """Curved glazing with slim upright posts between the panes."""
    g = lib.glazing('viewglass', (0.80, 0.86, 0.89), 0.008)
    arc('glz', r - 0.03, a0, a1, 0.02, h, g, thick=0.03, bevel=0.0)
    span = a1 - a0
    mullions = mullions or max(6, int(abs(span) / math.tau * 26))
    for i in range(mullions + 1):
        a = a0 + span * i / mullions
        lib.box('mull', r * math.cos(a), r * math.sin(a), h / 2,
                0.075, 0.060, h, p['accent'], rz=a)
    arc('head', r, a0, a1, h - 0.09, h - 0.01, p['accent'], thick=0.11)
    if sill:
        arc('cill', r, a0, a1, 0.01, 0.09, p['accent'], thick=0.13)


def radial_fins(p, r, h, n=72, inner=1.25, drop=0.19):
    """Timber fins running from the centre out, like spokes.

    In a round room a fin ceiling wants to be radial. Parallel slats in a
    drum look like a rectangular ceiling that was trimmed to fit, which is
    exactly what it would be.
    """
    for i in range(n):
        a = math.tau * i / n
        ln = r - inner
        cr = inner + ln / 2
        lib.box('fin', cr * math.cos(a), cr * math.sin(a), h - drop / 2 - 0.02,
                ln, 0.06, drop, p['ceil'], rz=a, bevel=0.005)


def ceiling_disc(p, r, h, mat=None, t=0.14):
    lib.cyl('ceil', r + t, t, (0, 0, h + t / 2), mat or p['ceil'], verts_n=96)


def floor_disc(p, r, t=0.16):
    lib.cyl('floor', r + t, t, (0, 0, -t / 2), p['floor'], verts_n=96)


def light_ring(rad, z, mat, width=0.13, n=96):
    return lib.ring('lightring', n, rad - width / 2, rad + width / 2,
                    z - 0.03, z + 0.03, mat)


def clear_glass(name='domeglass'):
    """Glass with almost no reflection in it.

    Ordinary glazing at IOR 1.52 reflects about 4 % per surface, and at
    night, with a lit room behind you and a dim sky in front, 4 % is enough
    to win: the dome turned into a faceted bronze mirror and the stars never
    arrived. Index-matched coated glass is a real product (museum glazing),
    and it is the only honest way to have a lit room under a visible sky.
    """
    m = _mat(name)
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
    bsdf.inputs['Base Color'].default_value = (0.92, 0.95, 0.96, 1)
    bsdf.inputs['Roughness'].default_value = 0.0
    bsdf.inputs['Transmission Weight'].default_value = 1.0
    bsdf.inputs['IOR'].default_value = 1.02
    nt.links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])
    return m


def envelope(style, p, r):
    """Floor, drum wall, ceiling and what lies beyond, for one style."""
    h = HEIGHT[style]
    floor_disc(p, r)

    mod = styles.get(style)
    if mod is not None:
        mod.envelope(p, r, h)
        return h

    if style == 'observatory':
        # A glass vault on a low parapet. In a round room this is the
        # obvious move and the only one of the four that could not be done
        # in a rectangle at all.
        skydome(kind='night')
        moon(strength=0.45)
        valley(level=-60.0)
        mountains(radius=330.0, n=32)
        dome_r = r * 1.18
        for sub, mat, wire in ((3, clear_glass(), None),
                               (3, p['brass'], 0.038)):
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=dome_r,
                                                  location=(0, 0, 0))
            ob = bpy.context.object
            ob.scale = (1.0, 1.0, h / dome_r)
            if wire:
                wf = ob.modifiers.new('wire', 'WIREFRAME')
                wf.thickness = wire
                wf.use_even_offset = True
            ob.data.materials.append(mat)
        arc('parapet', r, 0, math.tau, 0.0, 0.94, p['wall'], thick=0.16)
        arc('parapet-cap', r, 0, math.tau, 0.94, 1.00, p['accent'], thick=0.20)

    elif style == 'terrace':
        # Night, with the rest of the site lit across the grounds. This
        # building is never open to daylight: however bright it is outside,
        # inside is night with the lights on.
        grounds(mountains_r=300.0, ridge=28, here='C4')
        ceiling_disc(p, r, h, p['dark'])
        radial_fins(p, r, h, n=80)
        # Glazed through most of the drum, solid behind you, because a room
        # glazed the whole way round has no wall to put anything against.
        arc_glass(p, r, -0.52, math.pi + 0.52, h)
        arc('solid', r, math.pi + 0.52, math.tau - 0.52, 0.0, h, p['wall'], thick=0.16)
        # The oculus the fins run to.
        lib.cyl('oculus', 1.25, 0.10, (0, 0, h - 0.06), p['dark'], verts_n=64)
        light_ring(1.18, h - 0.13, lib.glow('oculus-lit', (1.0, 0.93, 0.82), 11.0), 0.16)

    elif style == 'onyx':
        ceiling_disc(p, r, h)
        arc('drum', r, 0, math.tau, 0.0, h, p['wall'], thick=0.16)
        # A curved wall of backlit stone through a third of the drum.
        arc('onyx', r - 0.03, 0.42, 2.30, 0.42, h - 0.42, onyx(), thick=0.06)
        for i in range(9):
            a = 0.42 + (2.30 - 0.42) * i / 8
            lib.box('onyx-joint', (r - 0.07) * math.cos(a), (r - 0.07) * math.sin(a),
                    (h - 0.42 + 0.42) / 2, 0.05, 0.035, h - 0.84, p['bronze'], rz=a)
        # Bronze fluting around the rest of the drum.
        n = 76
        for i in range(n):
            a = math.tau * i / n
            if 0.36 < a < 2.36:
                continue
            lib.box('flute', (r - 0.05) * math.cos(a), (r - 0.05) * math.sin(a), h / 2,
                    0.085, 0.075, h - 0.28, p['bronze'], rz=a, bevel=0.01)
        # Stepped coves. A circular room was always going to want these.
        for rr, zz in ((r * 0.74, h - 0.09), (r * 0.54, h - 0.32), (r * 0.34, h - 0.55)):
            lib.ring('cove', 96, rr - 0.13, rr, zz - 0.06, zz, p['dark'])
            light_ring(rr - 0.075, zz - 0.10, lib.glow('cove-glow', (1.0, 0.80, 0.55), 13.0), 0.075)

    else:  # lumen
        ceiling_disc(p, r, h)
        arc('drum', r, 0, math.tau, 0.0, h, p['wall'], thick=0.16)
        # The cold line where wall meets floor, right round the drum.
        light_ring(r - 0.05, 0.055, p['edge'], 0.022)
        # Concentric light slots, recessed, which in a drum beat parallel ones.
        for k, rr in enumerate((r * 0.84, r * 0.62, r * 0.40, r * 0.18)):
            lib.ring('slot-recess', 96, rr - 0.15, rr + 0.15, h - 0.10, h - 0.002, p['dark'])
            light_ring(rr, h - 0.105, lib.glow('slotlit', (0.96, 0.98, 1.0), 13.0), 0.20)
        # A glazed arc onto a lit corridor, so the drum is not a sealed tube.
        arc('corridor', r + 2.9, -0.95, 0.95, 0.0, h,
            lib.matte('corr', (0.56, 0.58, 0.60), 0.60), thick=0.20)
        arc_glass(p, r, -0.80, 0.80, h, sill=False)
        lib.trough('corr-light', ((r + 1.3), -2.2), ((r + 1.3), 2.2),
                   width=0.55, z=h - 0.22, watts=6.0, warm=(0.90, 0.95, 1.0))
    return h


# --------------------------------------------------------------------------
# the hero fitting
# --------------------------------------------------------------------------

def hero(style, p, r, h):
    mod = styles.get(style)
    if mod is not None:
        return mod.hero(p, r, h)
    if style == 'observatory':
        for i, (rad, tilt, dz) in enumerate(((1.55, 0.05, 0.0), (0.72, 0.05, 0.62))):
            z = h * 0.64 + dz
            ring = light_ring(rad, z, lib.glow('halo', (1.0, 0.95, 0.88), 4.2), 0.070)
            ring.rotation_euler = (tilt, tilt * 0.6, 0)
            for a in (0.4, 2.5, 4.6):
                lib.cyl('rod', 0.006, h - z,
                        (rad * math.cos(a) * 0.9, rad * math.sin(a) * 0.9, (h + z) / 2),
                        p['brass'], verts_n=6)

    elif style == 'terrace':
        # The oculus does the work; this is the ring of downlights under it.
        for i in range(10):
            a = math.tau * i / 10
            lib.cyl('dl', 0.075, 0.05, (r * 0.58 * math.cos(a), r * 0.58 * math.sin(a), h - 0.24),
                    p['accent'], verts_n=16)
            lib.cyl('dl-lit', 0.055, 0.02, (r * 0.58 * math.cos(a), r * 0.58 * math.sin(a), h - 0.27),
                    lib.glow('dl-lit', (1.0, 0.92, 0.80), 28.0), verts_n=16)

    elif style == 'onyx':
        rng = random.Random(11)
        pt = lib.glow('droplet', (1.0, 0.86, 0.62), 42.0)
        for _ in range(150):
            a = rng.uniform(0, math.tau)
            rr = r * (0.20 + 0.16 * math.sqrt(rng.random()))
            x, y = rr * math.cos(a), rr * math.sin(a)
            drop = rng.uniform(0.25, 1.05)
            z = h - 0.20 - drop
            lib.cyl('thread', 0.0035, drop, (x, y, z + drop / 2), p['brass'], verts_n=4)
            lib.ball('droplet', 0.021, (x, y, z), pt, subdiv=1)

    else:  # lumen
        rr = r * 0.30
        lib.ring('halo-recess', 96, rr - 0.26, rr + 0.03, h - 0.13, h - 0.004, p['dark'])
        light_ring(rr - 0.11, h - 0.125, lib.glow('halolit', (0.94, 0.975, 1.0), 17.0), 0.17)


def fill(style, p, r, h):
    """The working light: enough to read a label by, never enough to flatten.

    Every one of these is either tucked behind something or small. The first
    version hung a 1.5 m emitting plane under the ceiling, which in a drum
    shot on a 25 mm lens is a white slab across the top of the picture. A
    light you can see is a fitting; a light you cannot see is lighting.
    """
    mod = styles.get(style)
    if mod is not None:
        return mod.fill(p, r, h)
    if style == 'observatory':
        # Uplight behind the parapet, which is the only place in a glass
        # dome you can hide a light at all.
        for i in range(14):
            a = math.tau * i / 14
            x0 = (r - 0.50) * math.cos(a) - 0.42 * math.sin(a)
            y0 = (r - 0.50) * math.sin(a) + 0.42 * math.cos(a)
            x1 = (r - 0.50) * math.cos(a) + 0.42 * math.sin(a)
            y1 = (r - 0.50) * math.sin(a) - 0.42 * math.cos(a)
            lib.trough('cove', (x0, y0), (x1, y1), width=0.18, z=0.88,
                       watts=11.0, warm=(0.99, 0.95, 0.88))
        # A second, softer ring over the working side of the room. Without it
        # the far half of a drum this wide simply falls away into black.
        light_ring(r * 0.56, h - 0.40, lib.glow('obs-fill', (1.0, 0.95, 0.86), 1.1), 0.34)
    elif style == 'terrace':
        # Between the fins and the deck above them: the fins hide the source
        # and you see only the stripe it throws.
        for i in range(12):
            a = math.tau * i / 12
            lib.trough('fin-wash', (r * 0.30 * math.cos(a), r * 0.30 * math.sin(a)),
                       (r * 0.92 * math.cos(a), r * 0.92 * math.sin(a)),
                       width=0.22, z=h - 0.015, watts=11.0, warm=(1.0, 0.95, 0.87))
    elif style == 'onyx':
        # Behind the lowest cove, pointing at the ceiling.
        light_ring(r * 0.46, h - 0.62, lib.glow('onyx-fill', (1.0, 0.92, 0.80), 1.5), 0.30)
    else:  # lumen
        light_ring(r * 0.52, h - 0.14, lib.glow('lumen-fill', (0.96, 0.98, 1.0), 2.2), 0.26)


def world(style):
    """Outside the glass. Dim, because inside has to win."""
    mod = styles.get(style)
    ambient = mod.AMBIENT if mod is not None else (
        0.004 if style in ('onyx', 'lumen') else 0.030)
    lib.night(ambient)
