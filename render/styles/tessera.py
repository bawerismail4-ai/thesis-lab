"""Tessera: a mosaic of small glazed tiles, deep green-blue, gold grout.

The whole drum is tiled in small squares - four glaze colours dealt so no
patch repeats - with gold in the joints catching every light in the room.
Close up it is thousands of separate pieces; from across the room it is one
deep shifting colour.

Many small units making one result. The tiles are modelled, not textured,
so the wall has real relief and every one of them has an edge.
"""
import math

import lib
import style as ST

HEIGHT = 3.95
TITLE = 'Tessera'
EXPOSURE = 0.95   # measured: 0.52 gave mean 47, the island top read as a black slab
AMBIENT = 0.009


def palette(p):
    p['floor'] = lib.stone('tess-floor', (0.075, 0.090, 0.095), 0.26, bump=0.08)
    p['rug'] = lib.matte('rug-teal', (0.105, 0.145, 0.150), 0.93)
    p['wall'] = lib.metal('grout-gold', (0.56, 0.44, 0.22), 0.34)
    p['ceil'] = lib.matte('tess-ceil', (0.068, 0.080, 0.085), 0.82)
    p['accent'] = lib.metal('gold-warm', (0.80, 0.63, 0.30), 0.18)
    p['uph'] = lib.matte('uph-teal', (0.14, 0.195, 0.205), 0.88)
    p['seat'] = lib.matte('seat-deep', (0.078, 0.100, 0.108), 0.82)
    return p


GLAZES = (
    (0.055, 0.145, 0.160),
    (0.090, 0.205, 0.195),
    (0.040, 0.105, 0.145),
    (0.130, 0.235, 0.215),
)


def envelope(p, r, h):
    ST.ceiling_disc(p, r, h)
    # The gold backing: every joint in the mosaic is this showing through.
    ST.arc('grout', r + 0.05, 0.0, math.tau, 0.08, h - 0.14, p['wall'],
           thick=0.10, seg=160)

    mats = [lib.metal('glaze-%d' % i, c, 0.12 + 0.05 * i) for i, c in enumerate(GLAZES)]
    cols = 96
    span = math.tau / cols
    rows = 13
    z0, z1 = 0.16, h - 0.22
    th = (z1 - z0) / rows
    for row in range(rows):
        for col in range(cols):
            # A deal that does not fall into stripes: both indices, with
            # coprime multipliers, so the pattern never lines up.
            m = mats[(col * 5 + row * 3) % 4]
            a0 = span * col + (span / 2 if row % 2 else 0.0)
            ST.arc('tile', r - 0.045, a0 + 0.0055, a0 + span - 0.0055,
                   z0 + th * row + 0.008, z0 + th * (row + 1) - 0.008,
                   m, thick=0.030, seg=2)
    ST.arc('skirt', r - 0.02, 0.0, math.tau, 0.0, 0.16, p['accent'], thick=0.08, seg=140)
    ST.arc('cornice', r - 0.02, 0.0, math.tau, h - 0.22, h - 0.06, p['accent'],
           thick=0.08, seg=140)
    # Light raking ACROSS the tiles from top and bottom, never facing them:
    # a mosaic is relief, and relief needs a low angle or it reads flat.
    ST.arc('rake-lo', r - 0.21, 0.0, math.tau, 0.17, 0.21,
           lib.glow('tess-rake', (1.0, 0.90, 0.70), 4.5), thick=0.05, seg=140)
    ST.arc('rake-hi', r - 0.21, 0.0, math.tau, h - 0.27, h - 0.23,
           lib.glow('tess-rake-hi', (1.0, 0.90, 0.72), 3.6), thick=0.05, seg=140)


def hero(p, r, h):
    # A gold dome-lamp, small, hung low over the middle.
    z = h - 1.05
    lib.ball('dome', r * 0.17, (0, 0, z), p['accent'], subdiv=3, squash=0.55)
    lib.cyl('dome-lamp', r * 0.155, 0.03, (0, 0, z - 0.045),
            lib.glow('tess-core', (1.0, 0.88, 0.62), 7.0), verts_n=48)
    lib.cyl('stem', 0.010, h - z, (0, 0, z + (h - z) / 2), p['accent'], verts_n=10)


def fill(p, r, h):
    ST.light_ring(r * 0.52, h - 0.22, lib.glow('tess-up', (1.0, 0.90, 0.70), 1.4), 0.26)
