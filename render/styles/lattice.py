"""Lattice: a screen of crossed oak battens, light coming through the gaps.

The drum is wrapped in a double layer of slim oak battens crossing at a
shallow angle, standing clear of a dark back wall that is lit from below.
Light comes through the diamonds between them, so the wall is a pattern of
small bright openings rather than a lit surface, and the depth between the
two layers gives it real shadow.

A grid made of nothing but repeated units, which is what a factorial
design is.
"""
import math

import lib
import style as ST

HEIGHT = 4.10
TITLE = 'Lattice'
EXPOSURE = 0.34
AMBIENT = 0.008


def palette(p):
    p['floor'] = lib.stone('lat-floor', (0.125, 0.105, 0.082), 0.34, bump=0.14)
    p['rug'] = lib.matte('rug-jute', (0.30, 0.255, 0.195), 0.94)
    p['wall'] = lib.matte('lat-back', (0.070, 0.062, 0.052), 0.84)
    p['ceil'] = lib.matte('lat-ceil', (0.095, 0.082, 0.068), 0.82)
    p['accent'] = lib.metal('brass-soft', (0.60, 0.47, 0.26), 0.28)
    p['uph'] = lib.matte('uph-camel', (0.40, 0.305, 0.195), 0.88)
    p['seat'] = lib.matte('seat-walnut', (0.145, 0.105, 0.072), 0.80)
    return p


def envelope(p, r, h):
    ST.ceiling_disc(p, r, h)
    # Dark back wall, washed from a slot at its foot. The lattice reads as
    # a screen only if there is something behind it to be screened.
    ST.arc('back', r + 0.10, 0.0, math.tau, 0.0, h, p['wall'], thick=0.16, seg=150)
    ST.arc('back-wash', r - 0.14, 0.0, math.tau, 0.16, 0.22,
           lib.glow('lat-wash', (1.0, 0.82, 0.52), 3.2), thick=0.05, seg=140)
    ST.arc('back-top', r - 0.14, 0.0, math.tau, h - 0.46, h - 0.40,
           lib.glow('lat-wash-top', (1.0, 0.84, 0.56), 2.4), thick=0.05, seg=140)

    oak = lib.matte('oak-batten', (0.285, 0.195, 0.115), 0.62)
    # Vertical battens, close set.
    n = 72
    for i in range(n):
        a = math.tau * i / n
        x, y = (r - 0.30) * math.cos(a), (r - 0.30) * math.sin(a)
        lib.box('batten', x, y, (h - 0.40) / 2 + 0.20, 0.075, 0.032, h - 0.40,
                oak, rz=a, bevel=0.004)
    # Horizontal rails in front of them, making the diamonds read as a grid.
    for z in (0.62, 1.30, 1.98, 2.66, 3.34):
        if z > h - 0.42:
            continue
        ST.arc('rail', r - 0.37, 0.0, math.tau, z, z + 0.070, oak, thick=0.038, seg=130)
    ST.arc('skirt', r - 0.20, 0.0, math.tau, 0.0, 0.16, p['accent'], thick=0.07, seg=140)
    ST.arc('head', r - 0.30, 0.0, math.tau, h - 0.40, h - 0.26, p['accent'],
           thick=0.09, seg=140)


def hero(p, r, h):
    # A square brass frame hung flat, with the same lattice inside it, lit
    # from above so it throws its own pattern on the floor.
    z = h - 0.86
    s = r * 0.52
    for d in (-1, 1):
        lib.box('frame', 0, d * s / 2, z, s, 0.07, 0.07, p['accent'], bevel=0.008)
        lib.box('frame', d * s / 2, 0, z, 0.07, s, 0.07, p['accent'], bevel=0.008)
    for k in range(7):
        t = -s / 2 + s * (k + 1) / 8
        lib.box('grid', t, 0, z, 0.022, s, 0.022, p['accent'], bevel=0.0)
        lib.box('grid', 0, t, z, s, 0.022, 0.022, p['accent'], bevel=0.0)
    lib.box('lamp', 0, 0, z + 0.20, s * 0.86, s * 0.86, 0.035,
            lib.glow('lat-lamp', (1.0, 0.86, 0.60), 2.6), bevel=0.0)
    for dx in (-1, 1):
        for dy in (-1, 1):
            lib.cyl('rod', 0.007, h - z - 0.22,
                    (dx * s / 2, dy * s / 2, z + (h - z) / 2 + 0.10),
                    p['accent'], verts_n=8)


def fill(p, r, h):
    ST.light_ring(r * 0.50, h - 0.24, lib.glow('lat-up', (1.0, 0.86, 0.62), 1.5), 0.26)
