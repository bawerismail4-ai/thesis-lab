"""Kiln: stacked terracotta tubes, honeycombed, warm light in every mouth.

The wall is built from hundreds of short fired-clay tubes laid end-on, so
it reads as a honeycomb of small round openings with warm light sitting
deep inside each one. Unglazed clay, matt and chalky, in three firings
from pale buff to dark brick.

A wall made entirely of holes - which, for a wing full of sample bays, is
a plan as much as a finish.
"""
import math

import lib
import style as ST

HEIGHT = 3.85
TITLE = 'Kiln'
EXPOSURE = -0.22   # measured: 0.28 gave mean 123; clay went to cream
AMBIENT = 0.009


def palette(p):
    p['floor'] = lib.stone('kiln-floor', (0.150, 0.118, 0.092), 0.44, bump=0.26)
    p['rug'] = lib.matte('rug-buff', (0.34, 0.235, 0.165), 0.94)
    p['wall'] = lib.matte('clay-dark', (0.195, 0.120, 0.080), 0.86)
    p['ceil'] = lib.matte('kiln-ceil', (0.115, 0.090, 0.072), 0.86)
    p['accent'] = lib.metal('brass-dim', (0.56, 0.44, 0.24), 0.34)
    p['uph'] = lib.matte('uph-terra', (0.42, 0.26, 0.165), 0.90)
    p['seat'] = lib.matte('seat-terra', (0.175, 0.112, 0.075), 0.86)
    return p


CLAYS = ((0.52, 0.355, 0.235), (0.42, 0.255, 0.165), (0.345, 0.195, 0.125))


def envelope(p, r, h):
    # The lit cavity the tube mouths look into.
    ST.arc('glowback', r - 0.04, 0.0, math.tau, 0.16, h - 0.22,
           lib.glow('kiln-back', (1.0, 0.50, 0.18), 0.50), thick=0.05, seg=140)
    ST.arc('shell', r + 0.14, 0.0, math.tau, 0.0, h, p['wall'], thick=0.16, seg=140)
    ST.ceiling_disc(p, r, h)

    mats = [lib.matte('clay-%d' % i, c, 0.88) for i, c in enumerate(CLAYS)]
    cols, rows = 58, 10
    span = math.tau / cols
    z0, z1 = 0.22, h - 0.28
    th = (z1 - z0) / rows
    for row in range(rows):
        for col in range(cols):
            a = span * col + (span / 2 if row % 2 else 0.0)
            z = z0 + th * (row + 0.5)
            x, y = (r - 0.165) * math.cos(a), (r - 0.165) * math.sin(a)
            # The tube is a short ring seen end-on: a mouth with a wall.
            lib.cyl('tube', 0.072, 0.20, (x, y, z),
                    mats[(col * 2 + row * 3) % 3], verts_n=12)
            lib.cyl('bore', 0.045, 0.24,
                    ((r - 0.145) * math.cos(a), (r - 0.145) * math.sin(a), z),
                    lib.glow('kiln-bore', (1.0, 0.48, 0.17), 0.95), verts_n=12)

    ST.arc('plinth', r - 0.10, 0.0, math.tau, 0.0, 0.22, p['accent'],
           thick=0.12, seg=130)
    ST.arc('head', r - 0.10, 0.0, math.tau, h - 0.28, h - 0.14, p['accent'],
           thick=0.12, seg=130)


def hero(p, r, h):
    # One big clay vessel hung mouth-down with the light inside it.
    z = h - 0.80
    for k in range(4):
        t = k / 4.0
        lib.cyl('vessel', 0.62 - 0.11 * k, 0.22, (0, 0, z - 0.22 * k),
                lib.matte('vessel-%d' % k, CLAYS[k % 3], 0.88), verts_n=36,
                bevel=0.012)
    lib.cyl('vessel-lamp', 0.40, 0.04, (0, 0, z - 0.70),
            lib.glow('kiln-core', (1.0, 0.62, 0.26), 7.0), verts_n=36)
    for a in (0.5, 2.6, 4.7):
        lib.cyl('cord', 0.006, h - z, (0.58 * math.cos(a), 0.58 * math.sin(a),
                                       z + (h - z) / 2), p['accent'], verts_n=6)


def fill(p, r, h):
    ST.light_ring(r * 0.48, h - 0.20, lib.glow('kiln-up', (1.0, 0.68, 0.32), 1.3), 0.24)
    ST.light_ring(r - 0.60, 0.11, lib.glow('kiln-graze', (1.0, 0.62, 0.28), 0.8), 0.15)
