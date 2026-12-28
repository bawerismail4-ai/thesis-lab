"""Opaline: milky glass with a pearl sheen, warm one way and cold the other.

Panels of thick opal glass that read cream where the light passes through
them and pale blue where it reflects off them, so the same wall is two
colours depending on where you stand. Slim pewter frames; a soft floor.

Lumen is flat white. This is white that will not sit still.
"""
import math

import lib
import style as ST

HEIGHT = 3.95
TITLE = 'Opaline'
EXPOSURE = -0.28   # measured: 0.16 gave mean 115, no shadow anywhere
AMBIENT = 0.013


def palette(p):
    p['floor'] = lib.stone('op-floor', (0.215, 0.222, 0.238), 0.28, bump=0.06)
    p['rug'] = lib.matte('rug-pearl', (0.46, 0.468, 0.485), 0.93)
    p['wall'] = lib.matte('op-back', (0.30, 0.312, 0.335), 0.80)
    p['ceil'] = lib.matte('op-ceil', (0.195, 0.202, 0.218), 0.82)
    p['accent'] = lib.metal('pewter', (0.56, 0.575, 0.60), 0.26)
    p['uph'] = lib.matte('uph-shell', (0.50, 0.495, 0.49), 0.88)
    p['seat'] = lib.matte('seat-pearl', (0.26, 0.268, 0.282), 0.84)
    return p


def envelope(p, r, h):
    ST.arc('back', r + 0.10, 0.0, math.tau, 0.0, h, p['wall'], thick=0.14, seg=140)
    ST.ceiling_disc(p, r, h)

    # Alternating warm and cool opal panels: the two-colour trick, built
    # rather than hoped for.
    warm = lib.glow('op-warm', (1.0, 0.91, 0.74), 0.34)
    cool = lib.glow('op-cool', (0.72, 0.84, 1.0), 0.27)
    n = 26
    span = math.tau / n
    for i in range(n):
        a0 = span * i
        ST.arc('opal', r - 0.05, a0 + 0.020, a0 + span - 0.020, 0.30, h - 0.34,
               warm if i % 2 else cool, thick=0.055, seg=5)
        a = a0 + span - 0.010
        x, y = (r - 0.06) * math.cos(a), (r - 0.06) * math.sin(a)
        lib.box('frame', x, y, (h - 0.64) / 2 + 0.30, 0.095, 0.034, h - 0.64,
                p['accent'], rz=a, bevel=0.005)

    ST.arc('cill', r - 0.06, 0.0, math.tau, 0.22, 0.32, p['accent'], thick=0.10, seg=140)
    ST.arc('head', r - 0.06, 0.0, math.tau, h - 0.36, h - 0.24, p['accent'],
           thick=0.10, seg=140)
    ST.arc('skirt', r - 0.06, 0.0, math.tau, 0.0, 0.14, p['accent'], thick=0.08, seg=140)


def hero(p, r, h):
    # Three opal globes of different sizes at different heights.
    for rad, x, y, z, warmish in ((0.34, 0.0, 0.0, h - 0.95, True),
                                  (0.24, 0.92, 0.35, h - 1.28, False),
                                  (0.19, -0.78, -0.48, h - 0.78, True)):
        lib.ball('globe', rad, (x, y, z),
                 lib.glow('op-globe-%d' % int(rad * 100),
                          (1.0, 0.94, 0.84) if warmish else (0.84, 0.90, 1.0),
                          1.3), subdiv=3)
        lib.cyl('stem', 0.006, h - z - rad, (x, y, z + rad + (h - z - rad) / 2),
                p['accent'], verts_n=8)


def fill(p, r, h):
    ST.light_ring(r * 0.54, h - 0.22, lib.glow('op-up', (1.0, 0.96, 0.90), 1.1), 0.26)
