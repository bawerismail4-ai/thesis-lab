"""Five ways in: the picture behind the passcode.

This is the one screen both of you see every single time you open the app,
so it carries the whole project and says nothing a stranger could read -
no name, no institution, no title. Portrait, because that is how a phone
is held.

The earlier set was abstract and monochrome and was rejected for exactly
that: generic and gloomy. These five are all built from the campus itself -
the real wings, in the real design languages, lit as they will actually be
- so the sign-in screen is a window into the building rather than a poster
hung in front of it.
"""
import importlib
import json
import math
import os

import kit
import lib
import style as ST

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MOL = json.load(open(os.path.join(HERE, 'molecule.json')))

ELEM = {
    'C': ((0.09, 0.09, 0.10), 0.42),
    'N': ((0.10, 0.22, 0.52), 0.35),
    'O': ((0.55, 0.09, 0.07), 0.35),
    'S': ((0.66, 0.52, 0.07), 0.38),
}


def _wing(wing, style):
    """Build a real wing in a real language, and hand back its radius and
    height so a camera can be placed in it properly."""
    mod = importlib.import_module(f'wings.{wing}')
    ST.world(style)
    p = ST.palette(style, kit.palette())
    h = ST.envelope(style, p, mod.R)
    ST.hero(style, p, mod.R, h)
    ST.fill(style, p, mod.R, h)
    mod.furnish(p, mod.R, h, style)
    return mod, p, h


def _molecule(scale=1.0, z=0.0, y=0.0, drug_only=False, lit=True):
    """The structural formula as a physical object, standing in the x-z
    plane so a camera at eye height sees its face and not its edge."""
    m = {e: lib.matte(f'el-{e}', c, r) for e, (c, r) in ELEM.items()}
    m['bond'] = lib.metal('bond', (0.78, 0.63, 0.36), 0.20)
    atoms, bonds = MOL['atoms'], MOL['bonds']
    keep = {k: a for k, a in atoms.items()
            if not (drug_only and k.startswith('Sc'))}
    cx = (min(a['p'][0] for a in keep.values())
          + max(a['p'][0] for a in keep.values())) / 2
    cy = (min(a['p'][1] for a in keep.values())
          + max(a['p'][1] for a in keep.values())) / 2
    keep = {k: {**a, 'p': [a['p'][0] - cx, a['p'][1] - cy]} for k, a in keep.items()}
    glowm = lib.glow('atom-halo', (1.0, 0.78, 0.44), 0.9)
    for k, a in keep.items():
        x, zz = a['p'][0] * scale, z + a['p'][1] * scale
        rr = 0.115 * scale * (1.25 if a['e'] == 'S' else 1.0)
        lib.ball(f'at-{k}', rr, (x, y, zz), m.get(a['e'], m['C']), 3)
        if lit:
            lib.ball(f'ha-{k}', rr * 1.22, (x, y, zz), glowm, 3)
    for b in bonds:
        a0, a1 = b[0], b[1]
        if a0 not in keep or a1 not in keep:
            continue
        order = b[2] if len(b) > 2 else 1
        x0, z0 = keep[a0]['p'][0] * scale, z + keep[a0]['p'][1] * scale
        x1, z1 = keep[a1]['p'][0] * scale, z + keep[a1]['p'][1] * scale
        dx, dz = x1 - x0, z1 - z0
        ln = math.hypot(dx, dz)
        offs = (0.0,) if order == 1 else (-0.055 * scale, 0.055 * scale)
        for o in offs:
            ox, oz = -dz / ln * o, dx / ln * o
            ob = lib.cyl(f'bd-{a0}{a1}{o}', 0.034 * scale, ln,
                         (x0 + dx / 2 + ox, y, z0 + dz / 2 + oz), m['bond'], 16)
            # Built at the origin would be wrong here: cyl places it, and
            # only the rotation is set afterwards, about its own centre.
            ob.rotation_euler = (0, math.atan2(dx, dz), 0)


# ------------------------------------------------------------------- 1 vault

def vault():
    """Standing in the Succinate pavilion, looking at the molecule.

    The room you already chose, in the language you already chose, with the
    one object that is unambiguously this thesis lit in the middle of it.
    Backlit onyx behind, warm stone, the sculpture carrying its own light.
    """
    mod, p, h = _wing('pavilion', 'onyx')
    # Back and up. From 4.75 m at eye height the plinth filled the bottom
    # third of a portrait frame and the sculpture ran off both edges.
    lib.camera((-0.60, -5.45, 2.05), (0.05, 0.15, 1.82), lens=34.0)
    return 'onyx'


# ------------------------------------------------------------------ 2 ascent

def ascent():
    """Looking up a drum: the full height of the room in one portrait frame.

    Portrait is a bad shape for a room and a very good shape for a column
    of light, so this one stops fighting it - low camera, steep tilt, the
    whole wall and the fitting above it stacked up the frame.
    """
    mod, p, h = _wing('qbd', 'obsidian')
    # Less tilt. Aimed at h - 0.55 the top two thirds was bare ceiling; the
    # wall this language exists for was squeezed into a strip at the bottom.
    lib.camera((1.55, -3.35, 1.20), (-0.30, 0.50, h - 1.85), lens=26.0)
    return 'obsidian'


# ---------------------------------------------------------------- 3 approach

def approach():
    """Arriving: standing in the doorway of the Preformulation wing.

    The first version put the camera outside the drum in a dark forecourt,
    looking at the building. A drum wall is a continuous arc with no hole in
    it - the same fact that makes furnish.portal a lit recess rather than an
    opening - so the whole frame came back as one unlit curve of wall.

    So you are just inside instead, at the threshold, with the room opening
    out in front of you. Same feeling, and it is actually a picture.
    """
    mod, p, h = _wing('preform', 'terrace')
    R = mod.R
    # A dark reveal behind the camera's shoulders, so the shot reads as a
    # doorway rather than as a room with an odd viewpoint.
    dark = lib.matte('jamb-dark', (0.020, 0.021, 0.025), 0.92)
    for s_ in (-1, 1):
        lib.box('jamb', s_ * 1.25, -(R - 0.55), 1.60, 0.34, 0.60, 3.20, dark)
    lib.box('lintel', 0.0, -(R - 0.55), 2.68, 2.90, 0.60, 0.26, dark)
    lib.camera((0.0, -(R - 1.05), 1.62), (0.0, 1.30, 1.28), lens=30.0)
    return 'terrace'


# ------------------------------------------------------------------- 4 crown

def crown():
    """The molecule overhead, seen from directly beneath it.

    Hung as a lit ceiling piece in the Analysis drum with the aurora wall
    behind it, so the formula reads as a constellation rather than a
    diagram. The one composition here with no horizon in it at all.
    """
    mod, p, h = _wing('analysis', 'aurora')
    # Scale 0.46 is a molecule about 3.2 by 3.9 metres, and z = h + 1.05 put
    # it ABOVE the ceiling - so the frame caught one sliver of it through the
    # slab and nothing else. Inside the room, and small enough to fit in it.
    _molecule(scale=0.26, z=h - 1.95, y=0.35, drug_only=False, lit=True)
    lib.camera((0.0, -3.95, 1.30), (0.0, 0.30, h - 1.95), lens=30.0)
    return 'aurora'


# ---------------------------------------------------------------- 5 specimen

def specimen():
    """The molecule close, in a case, like something on loan to a museum.

    Shallow and jewel-like: the drug ion alone, large in frame, glass in
    front of it, the Permafrost drum cold and almost black behind. Nothing
    else is legible, which is the point - it says what the work is about
    and nothing about who is doing it.
    """
    mod, p, h = _wing('stability', 'permafrost')
    # 0.72 is a five-by-six-metre molecule standing in a two-metre case: the
    # camera saw the plinth and nothing else. The drug ion spans about 7 by
    # 8.5 bond lengths, so 0.20 is roughly 1.4 by 1.7 m - a vitrine piece.
    _molecule(scale=0.20, z=1.72, y=1.15, drug_only=True, lit=True)
    # The vitrine: a plinth and four posts, with glass implied by the frame.
    steel = lib.metal('case-steel', (0.62, 0.68, 0.74), 0.18)
    lib.box('case-plinth', 0.0, 1.15, 0.36, 2.60, 0.95, 0.72,
            lib.matte('case-dark', (0.045, 0.052, 0.062), 0.40))
    for sx in (-1.28, 1.28):
        for sy in (0.70, 1.60):
            lib.cyl('post', 0.022, 2.35, (sx, sy, 1.90), steel, verts_n=10)
    lib.box('case-top', 0.0, 1.15, 3.07, 2.62, 0.96, 0.05, steel)
    lib.trough('case-lx', (-1.1, 1.15), (1.1, 1.15), 0.14, 3.00, 9.0,
               (0.80, 0.90, 1.0))
    lib.camera((0.06, -2.75, 1.74), (0.0, 1.15, 1.72), lens=38.0)
    return 'permafrost'


OPTIONS = {'vault': vault, 'ascent': ascent, 'approach': approach,
           'crown': crown, 'specimen': specimen}
