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
    lib.camera((-0.55, -4.75, 1.48), (0.10, 0.25, 1.70), lens=30.0)
    return 'onyx'


# ------------------------------------------------------------------ 2 ascent

def ascent():
    """Looking up a drum: the full height of the room in one portrait frame.

    Portrait is a bad shape for a room and a very good shape for a column
    of light, so this one stops fighting it - low camera, steep tilt, the
    whole wall and the fitting above it stacked up the frame.
    """
    mod, p, h = _wing('qbd', 'obsidian')
    lib.camera((1.95, -3.05, 1.05), (-0.35, 0.55, h - 0.55), lens=24.0)
    return 'obsidian'


# ---------------------------------------------------------------- 3 approach

def approach():
    """The lab seen from the dark, through the way in.

    You are outside, it is lit and waiting, and unlocking is walking in.
    The room beyond is the real Preformulation wing in Terrace, so the door
    leads somewhere that actually exists.
    """
    mod, p, h = _wing('preform', 'terrace')
    # A dark forecourt outside the drum, with a lit reveal at the opening.
    dark = lib.matte('fore-dark', (0.022, 0.024, 0.028), 0.92)
    R = mod.R
    for a_deg, w in ((-26, 3.4), (26, 3.4)):
        a = math.radians(a_deg - 90)
        x, y = (R + 1.9) * math.cos(a), (R + 1.9) * math.sin(a)
        lib.box('fore-wall', x, y, 1.75, 0.30, w, 3.5, dark, rz=a, bevel=0.0)
    lib.box('fore-ceil', 0, -(R + 2.3), 3.45, 9.0, 4.6, 0.22, dark)
    lib.box('fore-floor', 0, -(R + 2.3), -0.07, 9.0, 4.6, 0.14,
            lib.stone('fore-fl', (0.055, 0.052, 0.050), 0.30, bump=0.10))
    lib.trough('fore-lx', (-0.9, -(R + 3.5)), (0.9, -(R + 3.5)), 0.20, 3.30, 2.2)
    lib.camera((0.0, -(R + 3.55), 1.58), (0.0, 0.8, 1.42), lens=28.0)
    return 'terrace'


# ------------------------------------------------------------------- 4 crown

def crown():
    """The molecule overhead, seen from directly beneath it.

    Hung as a lit ceiling piece in the Analysis drum with the aurora wall
    behind it, so the formula reads as a constellation rather than a
    diagram. The one composition here with no horizon in it at all.
    """
    mod, p, h = _wing('analysis', 'aurora')
    _molecule(scale=0.46, z=h + 1.05, y=0.0, drug_only=False, lit=True)
    lib.camera((0.0, -1.55, 0.95), (0.0, 0.10, h - 0.15), lens=26.0)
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
    _molecule(scale=0.72, z=1.62, y=1.15, drug_only=True, lit=True)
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
    lib.camera((0.10, -1.95, 1.72), (0.0, 1.15, 1.70), lens=42.0)
    return 'permafrost'


OPTIONS = {'vault': vault, 'ascent': ascent, 'approach': approach,
           'crown': crown, 'specimen': specimen}
