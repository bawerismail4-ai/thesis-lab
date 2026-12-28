"""Quartz: a faceted crystal drum, white and silver, cut rather than built.

The wall is not a curve but a ring of flat facets at alternating angles, so
the light breaks along every edge and the drum reads as something cleaved
out of crystal. Pale, cold and extremely clean, with a lit seam running up
every second joint.

Where Lumen is soft white, this is hard white: edges everywhere.
"""
import math

import lib
import style as ST

HEIGHT = 4.00
TITLE = 'Quartz'
EXPOSURE = 0.34
AMBIENT = 0.012


def palette(p):
    p['floor'] = lib.stone('quartz-floor', (0.33, 0.335, 0.355), 0.24, bump=0.06)
    p['rug'] = lib.matte('rug-ice', (0.46, 0.47, 0.50), 0.92)
    p['wall'] = lib.stone('quartz-face', (0.72, 0.73, 0.755), 0.30, bump=0.10)
    p['ceil'] = lib.matte('quartz-ceil', (0.26, 0.265, 0.285), 0.80)
    p['accent'] = lib.metal('silver', (0.78, 0.80, 0.83), 0.13)
    p['uph'] = lib.matte('uph-pearl', (0.52, 0.53, 0.56), 0.86)
    p['seat'] = lib.matte('seat-ash', (0.28, 0.285, 0.305), 0.82)
    return p


def envelope(p, r, h):
    ST.ceiling_disc(p, r, h)
    n = 24
    span = math.tau / n
    shades = (
        lib.stone('facet-a', (0.74, 0.75, 0.775), 0.26, bump=0.08),
        lib.stone('facet-b', (0.66, 0.672, 0.70), 0.34, bump=0.12),
        lib.stone('facet-c', (0.70, 0.712, 0.74), 0.30, bump=0.10),
    )
    for i in range(n):
        a0 = span * i
        # Alternate facets sit at slightly different radii: that offset is
        # what makes a ring of flat panels read as a cut crystal rather
        # than as a polygon.
        push = 0.085 if i % 2 else 0.0
        ST.arc('facet', r + 0.06 - push, a0 + 0.004, a0 + span - 0.004, 0.10, h - 0.12,
               shades[i % 3], thick=0.13 + push, seg=3)
        if i % 2 == 0:
            a = a0 + 0.002
            x, y = (r - 0.10) * math.cos(a), (r - 0.10) * math.sin(a)
            lib.box('seam', x, y, (h - 0.30) / 2 + 0.10, 0.030, 0.022, h - 0.30,
                    lib.glow('quartz-seam', (0.92, 0.95, 1.0), 5.0), rz=a, bevel=0.0)
    ST.arc('cornice', r - 0.06, 0.0, math.tau, h - 0.12, h - 0.02, p['accent'],
           thick=0.08, seg=140)
    ST.arc('skirt', r - 0.06, 0.0, math.tau, 0.0, 0.10, p['accent'], thick=0.08, seg=140)


def hero(p, r, h):
    # A cluster of hanging crystal prisms at three heights.
    import random
    rnd = random.Random(11)
    glass = lib.glazing('quartz-prism', (0.90, 0.93, 0.97), 0.03)
    for k in range(22):
        a = rnd.uniform(0, math.tau)
        rad = rnd.uniform(0.25, 1.05)
        z = h - rnd.uniform(0.70, 1.65)
        x, y = rad * math.cos(a), rad * math.sin(a)
        lib.cyl('prism', rnd.uniform(0.045, 0.085), rnd.uniform(0.26, 0.52),
                (x, y, z), glass, verts_n=6)
        lib.cyl('wire', 0.004, h - z, (x, y, z + (h - z) / 2), p['accent'], verts_n=6)
    ST.light_ring(0.30, h - 0.16, lib.glow('quartz-core', (1.0, 0.98, 0.95), 5.5), 0.14)


def fill(p, r, h):
    ST.light_ring(r * 0.56, h - 0.24, lib.glow('quartz-up', (0.95, 0.97, 1.0), 1.5), 0.28)
    ST.light_ring(r - 0.58, 0.11, lib.glow('quartz-graze', (0.96, 0.97, 1.0), 0.8), 0.16)
