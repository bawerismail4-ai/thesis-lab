"""Strata: the wall as a cut through rock, band on band of different stone.

Horizontal courses of stone, each a different colour and depth, stacked up
the drum like a cliff face in section - pale limestone, rust, charcoal,
cream, back to pale. Some courses stand slightly proud, so the wall has a
shadow line every few hundred millimetres and the curve reads as geology
rather than wallpaper.

It suits a wing about building a case layer by layer.
"""
import math

import lib
import style as ST

HEIGHT = 4.30
TITLE = 'Strata'
EXPOSURE = 0.20    # lamps are 1.5 now, not 4.0 on every single course
AMBIENT = 0.011


def palette(p):
    p['floor'] = lib.stone('strata-floor', (0.30, 0.285, 0.26), 0.40, bump=0.22)
    p['rug'] = lib.matte('rug-sand', (0.36, 0.335, 0.295), 0.92)
    p['wall'] = lib.stone('strata-pale', (0.44, 0.415, 0.365), 0.56, bump=0.45)
    p['ceil'] = lib.matte('strata-ceil', (0.20, 0.195, 0.185), 0.80)
    p['accent'] = lib.metal('bronze-pale', (0.58, 0.45, 0.28), 0.30)
    p['uph'] = lib.matte('uph-clay', (0.38, 0.31, 0.26), 0.88)
    p['seat'] = lib.matte('seat-umber', (0.22, 0.185, 0.155), 0.80)
    return p


# colour, course height, how far it stands proud
BEDS = (
    ((0.60, 0.565, 0.50), 0.42, 0.000),
    ((0.42, 0.315, 0.235), 0.17, 0.035),
    ((0.235, 0.225, 0.215), 0.26, 0.012),
    ((0.68, 0.645, 0.575), 0.33, 0.028),
    ((0.345, 0.305, 0.255), 0.21, 0.000),
    ((0.515, 0.455, 0.375), 0.38, 0.020),
)


def envelope(p, r, h):
    ST.ceiling_disc(p, r, h)
    z = 0.0
    i = 0
    while z < h - 0.16:
        col, th, out = BEDS[i % len(BEDS)]
        th = min(th, h - 0.16 - z)
        if th <= 0.01:
            break
        mat = lib.stone('bed-%d' % (i % len(BEDS)), col, 0.52 + 0.06 * (i % 3),
                        bump=0.55)
        ST.arc('bed', r + 0.06 - out, 0.0, math.tau, z, z + th, mat,
               thick=0.14 + out, seg=150)
        # A proud course gets a line of light tucked under its overhang.
        if out >= 0.025:
            ST.arc('bed-lamp', r - 0.10, 0.0, math.tau, z - 0.035, z - 0.005,
                   lib.glow('strata-lamp', (1.0, 0.88, 0.68), 1.5), thick=0.04, seg=130)
        z += th
        i += 1
    ST.arc('cornice', r - 0.02, 0.0, math.tau, h - 0.16, h - 0.04, p['accent'],
           thick=0.08, seg=140)


def hero(p, r, h):
    # Three stone slabs hung at different heights, lit from between, as if
    # a core sample had been taken apart and suspended.
    for k, (rad, z, col) in enumerate((
            (r * 0.34, h - 0.72, (0.62, 0.585, 0.52)),
            (r * 0.25, h - 1.00, (0.40, 0.30, 0.225)),
            (r * 0.15, h - 1.26, (0.66, 0.625, 0.555)))):
        lib.cyl('slab', rad, 0.075, (0, 0, z),
                lib.stone('slab-%d' % k, col, 0.54, bump=0.5), verts_n=48, bevel=0.012)
        ST.light_ring(rad * 0.92, z - 0.055,
                      lib.glow('slab-lamp', (1.0, 0.86, 0.62), 6.5), 0.05)
    for a in (0.5, 2.6, 4.7):
        lib.cyl('rod', 0.008, 1.00,
                (r * 0.34 * math.cos(a), r * 0.34 * math.sin(a), h - 0.42),
                p['accent'], verts_n=8)


def fill(p, r, h):
    ST.light_ring(r * 0.54, h - 0.28, lib.glow('strata-up', (1.0, 0.92, 0.78), 2.2), 0.30)
