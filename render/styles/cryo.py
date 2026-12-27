"""Cryo: a drum lined with lit vapour columns, deep steel blue, very cold.

The first version of this was flat sandblasted panel, and it came out as a
paler, duller Lumen - which is the one thing a language on this campus may
not be, because no two wings are allowed to look alike. So the wall is not
a wall any more: it is a close-set rank of frosted glass columns, each lit
from inside, standing in a dark steel frame. They read as the vapour tubes
of a cryogenic store, they give the drum a strong vertical rhythm no other
language has, and because the light comes from between them the room is
lit almost entirely by its own perimeter.

Everything in it is blue-cold. The only warm thing is whatever you carry in.
"""
import math

import lib
import style as ST

HEIGHT = 3.95
TITLE = 'Cryo'
EXPOSURE = 0.35
AMBIENT = 0.008


def palette(p):
    # Dark enough that a lit column has something to be lit against. The
    # first version put pale grey on pale grey and nothing read at all.
    p['floor'] = lib.stone('cryo-floor', (0.055, 0.075, 0.105), 0.26, bump=0.08)
    p['rug'] = lib.matte('rug-deep', (0.045, 0.065, 0.095), 0.92)
    p['wall'] = lib.matte('cryo-frame', (0.085, 0.105, 0.135), 0.64)
    p['ceil'] = lib.matte('cryo-ceil', (0.065, 0.082, 0.110), 0.78)
    p['accent'] = lib.metal('steel-cold', (0.52, 0.58, 0.66), 0.24)
    p['uph'] = lib.matte('uph-ice', (0.20, 0.26, 0.34), 0.86)
    p['seat'] = lib.matte('seat-steel', (0.10, 0.135, 0.18), 0.74)
    return p


def envelope(p, r, h):
    # The dark frame first, so the columns stand in front of something.
    ST.arc('frame', r + 0.08, 0.0, math.tau, 0.0, h, p['wall'], thick=0.18, seg=150)
    ST.ceiling_disc(p, r, h)

    # The sleeve has to BE the light. The first attempt put a bright core
    # inside a matte sleeve, and matte is opaque: the columns came out as
    # dark pillars with their own light sealed inside them.
    frost = lib.glow('cryo-frost', (0.50, 0.70, 0.96), 2.1)

    # The columns. Close-set, floor to just under the ceiling, each one a
    # frosted sleeve over a cold core.
    n = 44
    for i in range(n):
        a = math.tau * i / n
        x, y = (r - 0.26) * math.cos(a), (r - 0.26) * math.sin(a)
        lib.cyl('col', 0.105, h - 0.66, (x, y, (h - 0.66) / 2 + 0.30), frost, verts_n=20)
        # A steel collar top and bottom: the columns have to be fixed to
        # something or they read as a glowing fence.
        for z in (0.30, h - 0.36):
            lib.cyl('collar', 0.125, 0.07, (x, y, z), p['accent'], verts_n=18)

    # A continuous steel plinth under them, and a capping ring over.
    ST.arc('plinth', r - 0.26, 0.0, math.tau, 0.0, 0.30, p['accent'], thick=0.34, seg=130)
    ST.arc('cap', r - 0.26, 0.0, math.tau, h - 0.30, h - 0.14, p['accent'],
           thick=0.34, seg=130)


def hero(p, r, h):
    # Four cold bars crossing at the centre, hung low. Small on purpose:
    # the perimeter is doing the lighting, so the fitting is a marker rather
    # than a source. The first version hung a two-metre white disc here and
    # it read as a blown-out ceiling panel.
    z = h - 1.15
    for i in range(4):
        a = math.pi * i / 4
        lib.box('bar', 0, 0, z, 2.60, 0.085, 0.085, p['accent'], rz=a, bevel=0.008)
        lib.box('bar-lit', 0, 0, z - 0.055, 2.40, 0.050, 0.022,
                lib.glow('bar-glow', (0.62, 0.82, 1.0), 7.5), rz=a, bevel=0.0)
    lib.ball('hub', 0.14, (0, 0, z), p['accent'], subdiv=3)
    lib.cyl('stem', 0.012, h - z, (0, 0, z + (h - z) / 2), p['accent'], verts_n=10)


def fill(p, r, h):
    # Barely any: the columns are the light. One cold ring keeps the middle
    # of a wide drum from going flat.
    ST.light_ring(r * 0.52, h - 0.24, lib.glow('cryo-fill', (0.64, 0.80, 1.0), 1.3), 0.30)
