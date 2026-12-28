"""The campus from outside: sumatriptan succinate, built and rendered.

WHY THIS EXISTS
The interiors are pre-rendered Blender cube maps. The exterior used to be
a live three.js scene with its textures painted into a canvas at run time,
and side by side the exterior lost badly. Not because the plan was wrong -
the plan is the structural formula and that part has always worked - but
on four specific things:

  * the trees were one dark blob repeated, so the ground read as wallpaper
  * the water was a flat navy rectangle with no reflection
  * the towers had painted window strips and no depth, so at any distance
    they read as toy blocks
  * flat midday light with weak shadows, which flattens everything

THINGS LEARNED BUILDING THIS, so they are not learned again
  1. THE EMISSION RULE, for the fifth time in this project. A 2.5 m band
     wrapped round a 17 m tower is 130 square metres of emitter. At
     strength 1.5 every tower is a paper lantern. Large area, low strength.
  2. lib.stone leaves Specular IOR Level at 0.4. On a 1400 m ground plane
     seen at a grazing angle that is a mirror, and its noise is scaled for
     a worktop. Landscape needs its own material: _turf, specular zero.
  3. A cylinder cap with smooth shading reads as a DOME, so every tower
     looked like an oil drum. Roofs are flat-shaded, and they get a
     parapet, because a real roof has an edge you can stand behind.
  4. _layout() centres the plan on the origin. The camera must look at
     (0, 0), not at some remembered offset, or it frames empty grass.
"""
import json
import math
import os
import random

import bpy

import lib
import style as ST

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

BOND = 26.0          # metres per bond length
R_RING = 8.6         # tower radius, the nine indole-ring atoms
R_CHAIN = 6.8        # tower radius, everything else
FLOOR = 3.70         # floor to floor
RING = {'C4', 'C5', 'C6', 'C7', 'C7a', 'C3a', 'N1', 'C2', 'C3'}
APRON = 1.45       # the paved apron round a tower, in tower radii


def suc(k):
    """The succinate ion: the K spine and its P oxygens. The rest is the
    sumatriptan cation, and there is no bond between them - which is why
    the succinate sits across water with no bridge to it."""
    return k[0] in 'KP'


def _turf(name, color, rough=0.97, scale=2.0, var=0.30, spec=0.0):
    """Landscape, not polished stone: no specular, and a noise with real
    variation in it.

    scale is in FEATURES PER OBJECT, not metres, because the noise is fed
    from Generated coordinates which run 0..1 across each object's own
    bounding box. A 1600 m lawn and a 2 m shrub therefore need numbers
    three orders of magnitude apart for the same real-world grain. Getting
    this wrong is invisible in the code and obvious in the picture: the
    lawn came out a single flat green, like felt."""
    m, pr, nt = lib._principled(name)
    pr.inputs['Roughness'].default_value = rough
    pr.inputs['Specular IOR Level'].default_value = spec
    coord = nt.nodes.new('ShaderNodeTexCoord')
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = scale
    n.inputs['Detail'].default_value = 9.0
    n.inputs['Roughness'].default_value = 0.58
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = 0.34
    ramp.color_ramp.elements[0].color = (*[c * (1 - var) for c in color], 1)
    ramp.color_ramp.elements[1].position = 0.70
    ramp.color_ramp.elements[1].color = (*[min(1, c * (1 + var)) for c in color], 1)
    nt.links.new(coord.outputs['Generated'], n.inputs['Vector'])
    nt.links.new(n.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], pr.inputs['Base Color'])
    return m


def _window(name, tint, glow_col, rough=0.075):
    """One material for both: dark glass, with an emission that is switched
    on after dark. Building the campus takes eight minutes of Python - over
    five thousand objects - so it is built once and relit, not rebuilt for
    every time of day. A window is glass that glows when the lights are on,
    which is also just true."""
    m, p, _nt = lib._principled(name)
    p.inputs['Base Color'].default_value = (*tint, 1)
    p.inputs['Roughness'].default_value = rough
    p.inputs['Specular IOR Level'].default_value = 0.62
    p.inputs['Emission Color'].default_value = (*glow_col, 1)
    p.inputs['Emission Strength'].default_value = 0.0
    return m


def _emit(mat, strength):
    mat.node_tree.nodes['Principled BSDF'] \
        .inputs['Emission Strength'].default_value = strength


def _layout():
    d = json.load(open(os.path.join(HERE, 'molecule.json')))
    pts = d['atoms']
    xs = [a['p'][0] for a in pts.values()]
    ys = [a['p'][1] for a in pts.values()]
    cx, cy = (max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2
    at = {k: ((a['p'][0] - cx) * BOND, (a['p'][1] - cy) * BOND, a)
          for k, a in pts.items()}
    return at, d['bonds']


def _tower(name, x, y, r, floors, M, rng):
    """A laboratory tower: plinth, recessed and glazed ground floor under a
    canopy, a curtain wall of glazing bands and spandrels held by vertical
    mullions, then a FLAT roof behind a parapet, with plant and stacks."""
    GF = 5.60                                     # top of the ground floor
    h = GF + floors * FLOOR

    lib.cyl(name + '-plinth', r * 1.26, 0.55, (x, y, 0.27), M['pave'],
            verts_n=56, smooth=False)
    # recessed, so the tower reads as standing on something
    lib.cyl(name + '-gf', r * 0.88, 4.5, (x, y, 2.95), M['lit_gf'], verts_n=56)
    for a in range(10):                           # ground-floor columns
        t = a * math.pi / 5
        lib.cyl(name + '-col', 0.34, 4.6, (x + r * 0.99 * math.cos(t),
                y + r * 0.99 * math.sin(t), 2.90), M['trim'], verts_n=10)
    lib.cyl(name + '-canopy', r * 1.34, 0.52, (x, y, GF - 0.26), M['shell'],
            verts_n=56, smooth=False)
    lib.cyl(name + '-cslot', r * 1.20, 0.10, (x, y, GF - 0.56),
            M['warm'], verts_n=56)                # downlight under the canopy

    lib.cyl(name + '-core', r * 0.90, floors * FLOOR,
            (x, y, GF + floors * FLOOR / 2), M['shell'], verts_n=48)
    for f in range(floors):
        z = GF + f * FLOOR
        g = (M['glaze'] if rng.random() < 0.20
             else M['lit_w'] if rng.random() < 0.42 else M['lit_c'])
        lib.cyl(name + '-g', r * 0.985, 2.30, (x, y, z + 1.20), g, verts_n=48)
        lib.cyl(name + '-s', r, 1.40, (x, y, z + 3.05), M['shell'], verts_n=48)
    # mullions: the single thing that stops a glass tower reading as a tin
    for a in range(14):
        t = a * math.pi / 7
        lib.box(name + '-mul', x + r * 1.01 * math.cos(t),
                y + r * 1.01 * math.sin(t), GF + floors * FLOOR / 2,
                0.30, 0.17, floors * FLOOR, M['trim'], rz=t, bevel=0.02)

    # A FLAT roof. A smooth-shaded cylinder cap is a dome, and a dome on a
    # laboratory is an oil drum.
    lib.cyl(name + '-roof', r * 1.0, 0.45, (x, y, h + 0.22), M['shell'],
            verts_n=48, smooth=False)
    for a in range(16):
        t = a * math.pi / 8
        lib.box(name + '-par', x + r * 1.01 * math.cos(t),
                y + r * 1.01 * math.sin(t), h + 1.00,
                0.26, r * 0.43, 1.10, M['trim'], rz=t, bevel=0.02)
    for _ in range(4):
        a, rr = rng.uniform(0, 6.28), r * rng.uniform(0.15, 0.50)
        lib.box(name + '-plant', x + rr * math.cos(a), y + rr * math.sin(a),
                h + 1.45, rng.uniform(1.8, 3.2), rng.uniform(1.7, 2.9),
                rng.uniform(1.6, 2.6), M['shell'], rz=rng.uniform(0, 1.5),
                bevel=0.06)
    for _ in range(2):                            # fume-exhaust stacks
        a = rng.uniform(0, 6.28)
        lib.cyl(name + '-stk', 0.40, rng.uniform(3.4, 6.0),
                (x + r * 0.60 * math.cos(a), y + r * 0.60 * math.sin(a),
                 h + 3.0), M['trim'], verts_n=12)
    lib.cyl(name + '-beacon', 0.26, 0.26, (x, y, h + 1.85),
            lib.glow(name + '-bc', (1.0, 0.26, 0.20), 16.0), verts_n=10)
    return h


def _tree(x, y, s, rng, M):
    lib.cyl('trunk', 0.24 * s, 2.3 * s, (x, y, 1.15 * s), M['bark'], verts_n=7)
    for _ in range(rng.choice((4, 5, 5, 6))):
        lib.ball('leaf', rng.uniform(1.6, 2.5) * s,
                 (x + rng.uniform(-1.2, 1.2) * s,
                  y + rng.uniform(-1.2, 1.2) * s,
                  (2.9 + rng.uniform(0.0, 2.6)) * s),
                 M['leaf'], subdiv=2, squash=rng.uniform(0.70, 0.95))


def _lamp(x, y, M):
    lib.cyl('lamp-p', 0.13, 5.0, (x, y, 2.5), M['trim'], verts_n=8)
    lib.ball('lamp-h', 0.42, (x, y, 5.15), M['lampglow'], subdiv=2, squash=0.7)


def _garden(rng, M, y_cut, keep_clear):
    """A garden, because the brief asks for one: ring walks, radial walks,
    clipped parterres with beds in them, lamps along the walks, and groves
    out towards the boundary. Laid out around the molecule, never over it."""
    # two ring walks and a boundary hedge
    for r_in, r_out in ((120.0, 127.0), (168.0, 177.0), (258.0, 266.0)):
        lib.ring('walk', 96, r_in, r_out, 0.0, 0.10, M['gravel'])
    lib.ring('hedge-out', 120, 330.0, 334.5, 0.0, 2.10, M['hedge'])
    lib.ring('kerb-a', 96, 177.0, 177.8, 0.0, 0.26, M['pave'])
    lib.ring('kerb-b', 96, 257.2, 258.0, 0.0, 0.26, M['pave'])

    for i in range(12):                           # radial walks
        a = i * math.pi / 6 + 0.26
        for t in range(6):
            d = 148.0 + t * 36.0
            x, y = d * math.cos(a), d * math.sin(a)
            if abs(y - y_cut) < 26:
                continue
            lib.box('rwalk', x, y, 0.09, 36.2, 7.6, 0.18, M['gravel'],
                    rz=a, bevel=0.0)
        for t in range(5):                        # lamps along it
            d = 142.0 + t * 44.0
            x, y = d * math.cos(a), d * math.sin(a)
            if abs(y - y_cut) < 26:
                continue
            _lamp(x + 5.0 * math.sin(a), y - 5.0 * math.cos(a), M)

    # parterres between the two ring walks: clipped hedge frames with beds
    for i in range(12):
        a = (i + 0.5) * math.pi / 6 + 0.26
        d = 217.0
        cx, cy = d * math.cos(a), d * math.sin(a)
        if abs(cy - y_cut) < 34:
            continue
        w, L = 54.0, 66.0
        for sx, sy, ssx, ssy in ((0, L / 2, w, 2.4), (0, -L / 2, w, 2.4),
                                 (w / 2, 0, 2.4, L), (-w / 2, 0, 2.4, L)):
            lib.box('parterre', cx + sx * math.cos(a) - sy * math.sin(a),
                    cy + sx * math.sin(a) + sy * math.cos(a), 0.85,
                    ssx, ssy, 1.70, M['hedge'], rz=a, bevel=0.06)
        for bx in (-1, 1):
            for by in (-1, 0, 1):
                ox, oy = bx * w * 0.24, by * L * 0.27
                lib.box('bed', cx + ox * math.cos(a) - oy * math.sin(a),
                        cy + ox * math.sin(a) + oy * math.cos(a), 0.15,
                        w * 0.26, L * 0.15, 0.30,
                        M['beds'][rng.randrange(len(M['beds']))],
                        rz=a, bevel=0.05)

    # groves, kept off the buildings and off the water
    placed, tries = 0, 0
    while placed < 350 and tries < 24000:
        tries += 1
        a = rng.uniform(0, 6.283)
        d = rng.uniform(101.0, 322.0)
        x, y = d * math.cos(a), d * math.sin(a)
        if abs(y - y_cut) < 24:
            continue
        if 170 < d < 265 and rng.random() < 0.82:
            continue                              # keep the parterre belt open
        if any((x - sx) ** 2 + (y - sy) ** 2 < rr * rr
               for sx, sy, rr in keep_clear):
            continue
        _tree(x, y, rng.uniform(0.70, 1.65), rng, M)
        placed += 1
    return placed


# Filled by build(), read by relight(). The windows and the lamps have to
# be reachable after the campus is standing, because that is the whole
# point of relighting instead of rebuilding.
MATS = {}
SKY_PARTS = []


def relight(mode):
    """Put the campus into one of its three lights and give back the
    exposure its tonemap wants. Nothing is rebuilt: the world is replaced,
    a sun is hung or taken down, and the windows are switched on or off."""
    for ob in list(SKY_PARTS):
        try:
            bpy.data.objects.remove(ob, do_unlink=True)
        except (ReferenceError, RuntimeError):
            pass
    SKY_PARTS.clear()

    if mode == 'day':
        lib.sky(elevation=54.0, rotation=148.0, strength=0.55)
        SKY_PARTS.append(lib.sun(elevation=54.0, rotation=148.0,
                                 strength=3.8, angle=1.4))
        win, gf, warm, lamp, exposure = 0.0, 0.0, 0.0, 0.0, -2.95
    elif mode == 'dusk':
        # 2.2 degrees was pathological: the path through a Nishita sky at
        # that elevation samples so badly a preview ran past seventeen
        # minutes at eighteen samples. Eight degrees is still a low warm
        # sun and renders in normal time.
        lib.sky(elevation=8.0, rotation=206.0, strength=0.52)
        SKY_PARTS.append(lib.sun(elevation=8.0, rotation=206.0,
                                 strength=2.6, angle=2.4))
        win, gf, warm, lamp, exposure = 0.30, 0.075, 0.8, 5.0, -1.10
    else:
        lib.night(ambient=0.016)
        SKY_PARTS.append(ST.skydome(radius=900.0, kind='night'))
        SKY_PARTS.append(ST.moon(elevation=36.0, rotation=208.0, strength=2.6))
        win, gf, warm, lamp, exposure = 0.26, 0.085, 0.9, 6.5, 1.90

    _emit(MATS['lit_c'], win)
    _emit(MATS['lit_w'], win * 1.15)
    _emit(MATS['lit_gf'], gf)
    _emit(MATS['warm'], warm)
    _emit(MATS['lampglow'], lamp)
    return exposure


def adopt():
    """Re-attach to a campus loaded from a .blend instead of just built.

    Raising the campus is fifteen minutes of Python. Saving it once and
    reopening it costs seconds, so iterating on the light or on a material
    does not pay that cost again. relight() only needs the five materials
    it switches, which it finds here by name."""
    B = bpy.data.materials
    MATS.clear()
    MATS.update({'lit_c': B['cm-lit-c'], 'lit_w': B['cm-lit-w'],
                 'lit_gf': B['cm-lit-gf'], 'warm': B['cm-warm'],
                 'lampglow': B['cm-lamp']})
    SKY_PARTS.clear()


def build(view='aerial'):
    """Raise the campus. Call once, then relight() for each time of day."""
    at, bonds = _layout()
    rng = random.Random(7)

    g_day = (0.048, 0.092, 0.038)
    M = {
        'pave':  _turf('cm-pave', (0.235, 0.230, 0.220), rough=0.76,
                       scale=70.0, var=0.18, spec=0.10),
        'gravel': _turf('cm-grav', (0.215, 0.202, 0.180), rough=0.93,
                        scale=90.0, var=0.30),
        'hedge': _turf('cm-hedge', (0.056, 0.105, 0.052), rough=0.94,
                       scale=1.6, var=0.34),
        'bark':  _turf('cm-bark', (0.078, 0.064, 0.050), rough=0.93, scale=3.0),
        'leaf':  _turf('cm-leaf', (0.074, 0.128, 0.064), rough=0.90,
                       scale=2.4, var=0.36),
        'shell': lib.stone('cm-shell', (0.200, 0.205, 0.216), 0.52, bump=0.24),
        'trim':  lib.metal('cm-trim', (0.440, 0.450, 0.468), 0.26),
        'glaze': lib.glazing('cm-glaze', (0.16, 0.21, 0.26), 0.030),
        'lit_c': _window('cm-lit-c', (0.030, 0.044, 0.064), (0.74, 0.84, 1.0), 0.13),
        'lit_w': _window('cm-lit-w', (0.038, 0.035, 0.031), (1.0, 0.85, 0.60), 0.13),
        'lit_gf': _window('cm-lit-gf', (0.034, 0.031, 0.028), (1.0, 0.88, 0.68), 0.13),
        'warm':  _window('cm-warm', (0.10, 0.09, 0.08), (1.0, 0.87, 0.66), 0.5),
        'lampglow': _window('cm-lamp', (0.24, 0.23, 0.21), (1.0, 0.89, 0.70), 0.5),
        'water': lib.stone('cm-water', (0.012, 0.018, 0.030), 0.022, bump=0.0),
    }
    M['ground'] = _turf('cm-ground', g_day, scale=120.0, var=0.42)
    M['beds'] = [_turf('bed-a', (0.112, 0.062, 0.050), rough=0.96, scale=26.0, var=0.58),
                 _turf('bed-b', (0.118, 0.094, 0.046), rough=0.96, scale=26.0, var=0.58),
                 _turf('bed-c', (0.080, 0.058, 0.086), rough=0.96, scale=26.0, var=0.58),
                 _turf('bed-d', (0.072, 0.098, 0.052), rough=0.96, scale=26.0, var=0.58)]

    MATS.clear()
    MATS.update(M)

    lib.box('ground', 0, 0, -0.66, 1600, 1600, 1.2, M['ground'], bevel=0.0)

    # the water the succinate sits across
    def _edge(k):
        return (R_RING if k in RING else R_CHAIN) * APRON

    north = min(v[1] - _edge(k) for k, v in at.items() if not suc(k))
    south = max(v[1] + _edge(k) for k, v in at.items() if suc(k))
    y_cut = (north + south) / 2.0
    half = max(4.5, (north - south) / 2.0 - 1.0)
    print('  water: centre %.1f, half %.1f, banks at %.1f and %.1f, '
          'clearance %.1f m' % (y_cut, half, north, south,
                                (north - south) / 2.0 - half), flush=True)
    for k, v in at.items():
        r = R_RING if k in RING else R_CHAIN
        assert v[1] - r > y_cut + half or v[1] + r < y_cut - half, \
            '%s stands in the water' % k

    lib.box('water', 0, y_cut, -0.30, 560, half * 2, 0.6, M['water'], bevel=0.0)
    for s in (-1, 1):
        lib.box('quay', 0, y_cut + s * (half + 0.55), 0.40, 566, 1.5, 1.0,
                M['pave'], bevel=0.06)
        lib.box('quaygrass', 0, y_cut + s * (half + 2.3), 0.10, 572, 2.4, 0.2,
                M['hedge'], bevel=0.0)
        for i in range(17):
            _lamp(-240 + i * 30.0, y_cut + s * (half + 1.0), M)

    keep_clear = []
    tops = {}
    for k, (x, y, a) in at.items():
        r = R_RING if k in RING else R_CHAIN
        n = (rng.randint(4, 6) if suc(k)
             else rng.randint(8, 11) if k in RING else rng.randint(5, 8))
        tops[k] = _tower('t-' + k, x, y, r, n, M, rng)
        lib.cyl('apron', r * APRON, 0.20, (x, y, 0.10), M['pave'],
                verts_n=56, smooth=False)
        keep_clear.append((x, y, r * 2.6))

    # the bonds, as glazed link bridges at two levels
    for b in bonds:
        a0, a1 = b[0], b[1]
        if a0 not in at or a1 not in at or suc(a0) != suc(a1):
            continue                      # no bond, no bridge
        x0, y0, _ = at[a0]
        x1, y1, _ = at[a1]
        r0 = R_RING if a0 in RING else R_CHAIN
        r1 = R_RING if a1 in RING else R_CHAIN
        dx, dy = x1 - x0, y1 - y0
        d = math.hypot(dx, dy)
        span = d - r0 - r1
        if span <= 1.0:
            continue
        ang = math.atan2(dy, dx)
        mx = x0 + dx * (r0 + span / 2) / d
        my = y0 + dy * (r0 + span / 2) / d
        lib.box('path', mx, my, 0.11, span + r0 + r1, 7.0, 0.22, M['pave'],
                rz=ang, bevel=0.0)
        for z, mat in ((9.3, M['lit_c']), (16.7, M['lit_w'])):
            lib.box('bridge', mx, my, z, span, 3.6, 2.30, mat, rz=ang,
                    bevel=0.10)
            lib.box('bridge-u', mx, my, z - 1.32, span, 4.1, 0.34, M['trim'],
                    rz=ang, bevel=0.05)
            lib.box('bridge-t', mx, my, z + 1.30, span, 4.1, 0.26, M['trim'],
                    rz=ang, bevel=0.05)

    _garden(rng, M, y_cut, keep_clear)

    if view == 'aerial':
        lib.camera((176.0, -352.0, 368.0), (0.0, -4.0, 16.0), lens=39.0)
    else:
        lib.camera((22.0, -268.0, 30.0), (0.0, -30.0, 38.0), lens=40.0)


def campus(mode='night', view='aerial'):
    """Build and light in one call, for a single picture."""
    build(view=view)
    return relight(mode)


# The towers, for the app's hotspots. Kept here so the renderer and the
# app agree on which building is which without a second list to drift.
def tower_points():
    at, _ = _layout()
    out = {}
    for k, (x, y, a) in at.items():
        out[k] = (x, y, 0.0, a.get('n', ''), a.get('e', 'C'))
    return out
