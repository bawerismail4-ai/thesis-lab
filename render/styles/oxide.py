"""Oxide: weathered corten steel, rust orange over deep brown, raw and warm.

Big plates of weathering steel with the rust left on them, bolted in a
loose grid with wide open joints. The colour runs from burnt orange where
the light hits to almost black in the joints. Nothing is polished and
nothing is hidden.

The warmest dark language here. Basalt is cold mass; this is warm mass.
"""
import math

import lib
import style as ST

HEIGHT = 4.15
TITLE = 'Oxide'
EXPOSURE = 0.30
AMBIENT = 0.008


def palette(p):
    p['floor'] = lib.stone('ox-floor', (0.105, 0.085, 0.070), 0.36, bump=0.20)
    p['rug'] = lib.matte('rug-ember', (0.26, 0.145, 0.085), 0.93)
    p['wall'] = lib.metal('corten', (0.34, 0.165, 0.080), 0.72)
    p['ceil'] = lib.matte('ox-ceil', (0.085, 0.070, 0.058), 0.84)
    p['accent'] = lib.metal('steel-raw', (0.52, 0.48, 0.44), 0.32)
    p['uph'] = lib.matte('uph-rust', (0.36, 0.195, 0.115), 0.88)
    p['seat'] = lib.matte('seat-ember', (0.135, 0.090, 0.062), 0.82)
    return p


RUSTS = (
    (0.42, 0.195, 0.085),
    (0.30, 0.145, 0.072),
    (0.37, 0.215, 0.115),
    (0.24, 0.115, 0.062),
)


def envelope(p, r, h):
    ST.arc('back', r + 0.12, 0.0, math.tau, 0.0, h, lib.matte('ox-void', (0.03, 0.025, 0.02), 0.9),
           thick=0.14, seg=140)
    ST.ceiling_disc(p, r, h)

    cols, rows = 16, 4
    span = math.tau / cols
    z0, z1 = 0.12, h - 0.16
    th = (z1 - z0) / rows
    for row in range(rows):
        for col in range(cols):
            m = lib.metal('rust-%d' % ((col * 3 + row * 5) % 4),
                          RUSTS[(col * 3 + row * 5) % 4], 0.68 + 0.08 * (col % 2))
            a0 = span * col
            ST.arc('plate', r + 0.02, a0 + 0.020, a0 + span - 0.020,
                   z0 + th * row + 0.035, z0 + th * (row + 1) - 0.035, m,
                   thick=0.12, seg=5)
            # Four bolts, inset from the corners.
            for ba, bz in ((0.040, 0.075), (span - 0.040, 0.075),
                           (0.040, th - 0.075), (span - 0.040, th - 0.075)):
                aa = a0 + ba
                lib.ball('bolt', 0.021,
                         ((r - 0.045) * math.cos(aa), (r - 0.045) * math.sin(aa),
                          z0 + th * row + bz),
                         p['accent'], subdiv=2, squash=0.5)

    # Light in the open joints only, warm, so the rust lights the room.
    for row in range(1, rows):
        ST.arc('joint', r - 0.085, 0.0, math.tau,
               z0 + th * row - 0.030, z0 + th * row + 0.030,
               lib.glow('ox-joint', (1.0, 0.70, 0.36), 4.2), thick=0.05, seg=130)
    ST.arc('skirt', r - 0.02, 0.0, math.tau, 0.0, 0.12, p['accent'], thick=0.07, seg=130)


def hero(p, r, h):
    # A raw steel ring carrying bare warm lamps, hung on three chains.
    z = h - 0.88
    ST.light_ring(r * 0.38, z, p['accent'], 0.14)
    for k in range(10):
        a = math.tau * k / 10
        lib.ball('bulb', 0.070,
                 (r * 0.38 * math.cos(a), r * 0.38 * math.sin(a), z - 0.13),
                 lib.glow('ox-bulb', (1.0, 0.70, 0.34), 11.0), subdiv=3)
    for a in (0.4, 2.5, 4.6):
        lib.cyl('chain', 0.007, h - z,
                (r * 0.38 * math.cos(a), r * 0.38 * math.sin(a), z + (h - z) / 2),
                p['accent'], verts_n=6)


def fill(p, r, h):
    ST.light_ring(r * 0.50, h - 0.22, lib.glow('ox-up', (1.0, 0.74, 0.40), 1.3), 0.26)
    ST.light_ring(r - 0.60, 0.10, lib.glow('ox-graze', (1.0, 0.70, 0.36), 0.9), 0.15)
