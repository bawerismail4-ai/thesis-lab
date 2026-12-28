"""Ferro: blackened steel plate, exposed bolts, light in the gaps.

The drum is clad in overlapping steel plates, each one bolted back with a
visible line of heads, lapped like ship's hull plating so there is a hard
shadow down every joint. Blued steel, not black paint: it holds a faint
blue-brown heat colour that shifts with the light.

Industrial, deliberate and heavy, but precise rather than crude - the
difference between a workshop and a foundry.
"""
import math

import lib
import style as ST

HEIGHT = 4.20
TITLE = 'Ferro'
EXPOSURE = 0.26
AMBIENT = 0.008


def palette(p):
    p['floor'] = lib.stone('ferro-floor', (0.060, 0.064, 0.074), 0.28, bump=0.14)
    p['rug'] = lib.matte('rug-iron', (0.14, 0.145, 0.155), 0.92)
    p['wall'] = lib.metal('steel-blued', (0.085, 0.098, 0.125), 0.40)
    p['ceil'] = lib.matte('ferro-ceil', (0.085, 0.088, 0.095), 0.80)
    p['accent'] = lib.metal('steel-bright', (0.74, 0.76, 0.79), 0.16)
    p['uph'] = lib.matte('uph-iron', (0.165, 0.175, 0.195), 0.88)
    p['seat'] = lib.matte('seat-iron', (0.105, 0.11, 0.125), 0.80)
    return p


def envelope(p, r, h):
    ST.ceiling_disc(p, r, h)
    # Lapped plates in three courses. Alternate plates sit a little proud,
    # which is what gives the hard shadow down each joint.
    n = 18
    span = math.tau / n
    courses = ((0.14, 1.42), (1.42, 2.78), (2.78, h - 0.18))
    for ci, (z0, z1) in enumerate(courses):
        for i in range(n):
            a0 = span * i + (span / 2 if ci % 2 else 0.0)
            # A bigger lap: at 35 mm the shadow line did not read at all and
            # the wall came out as flat grey panelling.
            out = 0.075 if (i + ci) % 2 else 0.0
            plate = lib.metal('plate-%d' % ((i + ci) % 3),
                              (0.075 + 0.030 * ((i + ci) % 3),
                               0.090 + 0.026 * ((i + ci) % 3),
                               0.120 + 0.020 * ((i + ci) % 3)), 0.34 + 0.09 * (i % 2))
            ST.arc('plate', r + 0.06 - out, a0 + 0.010, a0 + span - 0.010, z0, z1,
                   plate, thick=0.11 + out, seg=7)
            # The bolt line down the leading edge of each plate.
            ab = a0 + 0.030
            for k in range(4):
                zb = z0 + (z1 - z0) * (0.14 + 0.24 * k)
                lib.ball('bolt', 0.019,
                         ((r - 0.085) * math.cos(ab), (r - 0.085) * math.sin(ab), zb),
                         p['accent'], subdiv=2, squash=0.55)

    # Light only in the horizontal gaps between courses.
    for z in (1.42, 2.78):
        ST.arc('gap', r - 0.09, 0.0, math.tau, z - 0.030, z + 0.030,
               lib.glow('ferro-gap', (1.0, 0.90, 0.74), 6.0), thick=0.05, seg=140)
    ST.arc('skirt', r - 0.02, 0.0, math.tau, 0.0, 0.14, p['accent'], thick=0.06, seg=140)


def hero(p, r, h):
    # A bright steel truss across the room with lamps slung under it.
    z = h - 0.78
    for s in (-0.26, 0.26):
        lib.box('chord', 0, s, z, r * 1.00, 0.055, 0.055, p['accent'], bevel=0.006)
    for k in range(9):
        t = -1.0 + 2.0 * k / 8
        lib.cyl('web', 0.016, 0.52, (t * r * 0.47, 0.0, z),
                p['accent'], verts_n=8)
    for k in range(5):
        t = -1.0 + 2.0 * k / 4
        lib.box('lamp', t * r * 0.40, 0.0, z - 0.14, 0.52, 0.17, 0.055,
                lib.glow('ferro-lamp', (1.0, 0.92, 0.80), 9.0), bevel=0.0)
    for s in (-1, 1):
        lib.cyl('rod', 0.009, h - z - 0.04, (s * r * 0.40, 0.0, z + (h - z) / 2),
                p['accent'], verts_n=8)


def fill(p, r, h):
    ST.light_ring(r * 0.50, h - 0.24, lib.glow('ferro-up', (1.0, 0.90, 0.76), 2.0), 0.28)
    ST.light_ring(r - 0.58, 0.12, lib.glow('ferro-graze', (1.0, 0.88, 0.70), 1.2), 0.16)
