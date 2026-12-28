"""Verdigris: oxidised copper, green patina, warm light in the seams.

Copper that has been left alone for fifty years. The drum is panelled in
it, every panel a slightly different age, so the wall shifts between raw
metal and that chalky blue-green as it goes round. The light is warm and
low and comes out of the joints between panels, which makes the patina
read as a surface with depth rather than green paint.

Mass without the gloom of Basalt: this is an old material treated with
respect, not a dark room.
"""
import math

import lib
import style as ST

HEIGHT = 4.15
TITLE = 'Verdigris'
EXPOSURE = 0.22
AMBIENT = 0.009


def palette(p):
    p['floor'] = lib.stone('verd-floor', (0.105, 0.112, 0.108), 0.34, bump=0.12)
    p['rug'] = lib.matte('rug-olive', (0.145, 0.165, 0.135), 0.92)
    p['wall'] = lib.metal('copper-aged', (0.30, 0.42, 0.355), 0.62)
    p['ceil'] = lib.matte('verd-ceil', (0.085, 0.095, 0.092), 0.80)
    p['accent'] = lib.metal('copper-raw', (0.68, 0.37, 0.20), 0.24)
    p['uph'] = lib.matte('uph-moss', (0.19, 0.225, 0.19), 0.88)
    p['seat'] = lib.matte('seat-olive', (0.12, 0.14, 0.12), 0.80)
    return p


def envelope(p, r, h):
    ST.ceiling_disc(p, r, h)
    seam = lib.glow('verd-seam', (1.0, 0.74, 0.44), 4.2)

    # Panels of three ages, dealt round the drum so no two neighbours match.
    ages = (
        lib.metal('cu-old', (0.27, 0.41, 0.34), 0.70),
        lib.metal('cu-mid', (0.34, 0.44, 0.355), 0.58),
        lib.metal('cu-young', (0.44, 0.40, 0.29), 0.44),
    )
    n = 20
    span = math.tau / n
    for i in range(n):
        a0 = span * i
        ST.arc('panel', r + 0.06, a0 + 0.016, a0 + span - 0.016, 0.16, h - 0.22,
               ages[(i * 7) % 3], thick=0.13, seg=7)
        # The joint between panels is where the light lives.
        a = a0 + span - 0.008
        x, y = (r - 0.04) * math.cos(a), (r - 0.04) * math.sin(a)
        lib.box('seam', x, y, (h - 0.38) / 2 + 0.16, 0.035, 0.030, h - 0.44,
                seam, rz=a, bevel=0.0)

    # Raw copper at both ends of the wall: new metal against old.
    ST.arc('skirt', r - 0.01, 0.0, math.tau, 0.0, 0.16, p['accent'], thick=0.07, seg=140)
    ST.arc('cornice', r - 0.01, 0.0, math.tau, h - 0.22, h - 0.08, p['accent'],
           thick=0.07, seg=140)


def hero(p, r, h):
    # A shallow copper dish hung face-up, bouncing light off the ceiling.
    # Nothing points down: the room is lit entirely by reflection, which is
    # what keeps a green wall from looking like a swimming pool.
    z = h - 0.78
    lib.cyl('dish', r * 0.19, 0.045, (0, 0, z), p['accent'], verts_n=56, bevel=0.02)
    lib.cyl('dish-in', r * 0.175, 0.030, (0, 0, z + 0.040),
            lib.metal('cu-polish', (0.78, 0.46, 0.26), 0.11), verts_n=56)
    ST.light_ring(r * 0.125, z + 0.12, lib.glow('dish-lamp', (1.0, 0.80, 0.52), 12.0), 0.085)
    for a in (0.45, 2.55, 4.65):
        lib.cyl('rod', 0.008, h - z - 0.05,
                (r * 0.19 * math.cos(a), r * 0.19 * math.sin(a), z + (h - z) / 2),
                p['accent'], verts_n=8)


def fill(p, r, h):
    ST.light_ring(r * 0.56, h - 0.26, lib.glow('verd-up', (1.0, 0.86, 0.62), 2.4), 0.30)
    ST.light_ring(r - 0.60, 0.13, lib.glow('verd-graze', (1.0, 0.80, 0.54), 1.3), 0.16)
