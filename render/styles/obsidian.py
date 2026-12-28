"""Obsidian: black glass, mirror-polished, the room doubled in its own walls.

A drum of near-black glass panels polished to a mirror, set in blackened
steel. Everything in the room appears twice, once solid and once as a
reflection sliding round the curve, so a circular room finally gets to use
the fact that it is circular. The light is thin, white and horizontal:
long slots at eye height that the glass repeats to infinity.

The opposite of Basalt. Same darkness, no mass at all.
"""
import math

import lib
import style as ST

HEIGHT = 4.00
TITLE = 'Obsidian'
EXPOSURE = 0.48
AMBIENT = 0.007


def palette(p):
    p['floor'] = lib.stone('obs-floor', (0.040, 0.042, 0.048), 0.14, bump=0.03)
    p['rug'] = lib.matte('rug-jet', (0.070, 0.072, 0.080), 0.94)
    p['wall'] = lib.metal('black-glass', (0.055, 0.058, 0.068), 0.055)
    p['ceil'] = lib.matte('obs-ceil', (0.050, 0.052, 0.060), 0.76)
    p['accent'] = lib.metal('steel-black', (0.22, 0.23, 0.26), 0.22)
    p['uph'] = lib.matte('uph-jet', (0.10, 0.105, 0.12), 0.86)
    p['seat'] = lib.matte('seat-jet', (0.075, 0.078, 0.09), 0.80)
    return p


def envelope(p, r, h):
    ST.ceiling_disc(p, r, h)
    # Mirror panels in a steel frame. Narrow enough that the curve breaks
    # the reflection into facets instead of one smeared panorama.
    n = 28
    span = math.tau / n
    for i in range(n):
        a0 = span * i
        ST.arc('mirror', r + 0.05, a0 + 0.012, a0 + span - 0.012, 0.12, h - 0.14,
               p['wall'], thick=0.10, seg=6)
        a = a0 + span - 0.006
        x, y = (r - 0.02) * math.cos(a), (r - 0.02) * math.sin(a)
        lib.box('mull', x, y, (h - 0.26) / 2 + 0.12, 0.055, 0.028, h - 0.26,
                p['accent'], rz=a, bevel=0.004)

    # Two horizontal slots of cold light. The glass does the rest.
    for z in (1.58, h - 0.52):
        ST.arc('slot', r - 0.055, 0.0, math.tau, z, z + 0.055,
               lib.glow('obs-slot', (0.88, 0.93, 1.0), 7.5), thick=0.045, seg=150)
    ST.arc('skirt', r - 0.01, 0.0, math.tau, 0.0, 0.12, p['accent'], thick=0.06, seg=140)


def hero(p, r, h):
    # A black blade crossing the room, lit only along its lower edge.
    z = h - 0.80
    lib.box('blade', 0, 0, z, r * 0.95, 0.26, 0.11, p['accent'], bevel=0.012)
    lib.box('blade-lit', 0, 0, z - 0.072, r * 0.90, 0.17, 0.028,
            lib.glow('blade-core', (0.92, 0.95, 1.0), 10.0), bevel=0.0)
    for s in (-1, 1):
        lib.cyl('rod', 0.008, h - z - 0.05, (s * r * 0.38, 0.0, z + (h - z) / 2),
                p['accent'], verts_n=8)


def fill(p, r, h):
    ST.light_ring(r * 0.46, h - 0.22, lib.glow('obs-up', (0.86, 0.91, 1.0), 1.9), 0.26)
