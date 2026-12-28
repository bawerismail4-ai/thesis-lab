"""Amber: cast resin panels with things suspended in them, lit from behind.

Tall panels of honey-coloured resin with seeds, fibres and bubbles caught
inside, backlit so the inclusions show as dark specks in a warm glow. Dark
bronze frames, dark floor. The room is lit almost entirely through the
resin, so all the light in it is amber.

Warm the way Vellum is warm, but with something to look AT in the material
rather than a plain glowing surface.
"""
import math
import random

import lib
import style as ST

HEIGHT = 4.00
TITLE = 'Amber'
EXPOSURE = -0.30   # measured: 0.20 gave mean 123, cream instead of honey
AMBIENT = 0.007


def palette(p):
    p['floor'] = lib.stone('amb-floor', (0.090, 0.070, 0.050), 0.30, bump=0.10)
    p['rug'] = lib.matte('rug-rust', (0.22, 0.135, 0.075), 0.93)
    p['wall'] = lib.matte('amb-dark', (0.075, 0.058, 0.042), 0.80)
    p['ceil'] = lib.matte('amb-ceil', (0.082, 0.064, 0.048), 0.82)
    p['accent'] = lib.metal('bronze-mid', (0.56, 0.40, 0.21), 0.26)
    p['uph'] = lib.matte('uph-honey', (0.42, 0.285, 0.145), 0.88)
    p['seat'] = lib.matte('seat-bark', (0.115, 0.082, 0.055), 0.82)
    return p


def envelope(p, r, h):
    ST.arc('wall', r + 0.10, 0.0, math.tau, 0.0, h, p['wall'], thick=0.16, seg=150)
    ST.ceiling_disc(p, r, h)

    resin = lib.glow('amb-resin', (1.0, 0.56, 0.20), 0.40)
    rnd = random.Random(23)
    n = 18
    span = math.tau / n
    for i in range(n):
        a0 = span * i
        ST.arc('resin', r - 0.03, a0 + 0.030, a0 + span - 0.030, 0.40, h - 0.40,
               resin, thick=0.040, seg=6)
        # The inclusions: small dark bodies sitting in front of the glow.
        for k in range(14):
            aa = a0 + 0.045 + rnd.uniform(0.0, span - 0.09)
            zz = rnd.uniform(0.50, h - 0.52)
            rr = r - 0.075 - rnd.uniform(0.0, 0.035)
            lib.ball('seed', rnd.uniform(0.010, 0.030),
                     (rr * math.cos(aa), rr * math.sin(aa), zz),
                     lib.matte('amb-seed', (0.14, 0.085, 0.045), 0.78),
                     subdiv=2, squash=rnd.uniform(0.40, 1.0))
        a = a0 + span - 0.015
        x, y = (r - 0.04) * math.cos(a), (r - 0.04) * math.sin(a)
        lib.box('frame', x, y, (h - 0.80) / 2 + 0.40, 0.13, 0.065, h - 0.80,
                p['accent'], rz=a, bevel=0.006)

    ST.arc('rail', r - 0.04, 0.0, math.tau, 0.34, 0.44, p['accent'], thick=0.11, seg=140)
    ST.arc('head', r - 0.04, 0.0, math.tau, h - 0.44, h - 0.32, p['accent'],
           thick=0.11, seg=140)
    ST.arc('skirt', r - 0.04, 0.0, math.tau, 0.0, 0.16, p['accent'], thick=0.08, seg=140)


def hero(p, r, h):
    # A single thick resin slab hung on bronze straps, lit along its top.
    z = h - 1.00
    lib.cyl('slab', r * 0.17, 0.10, (0, 0, z),
            lib.glow('amb-slab', (1.0, 0.58, 0.22), 0.9), verts_n=52, bevel=0.02)
    ST.light_ring(r * 0.17, z + 0.085, p['accent'], 0.055)
    for a in (0.5, 2.6, 4.7):
        lib.box('strap', (r * 0.17) * math.cos(a), (r * 0.17) * math.sin(a),
                z + (h - z) / 2, 0.045, 0.014, h - z, p['accent'], rz=a, bevel=0.003)


def fill(p, r, h):
    ST.light_ring(r * 0.50, h - 0.22, lib.glow('amb-up', (1.0, 0.78, 0.46), 1.4), 0.26)
    ST.light_ring(r - 0.58, 0.11, lib.glow('amb-graze', (1.0, 0.74, 0.42), 0.8), 0.15)
