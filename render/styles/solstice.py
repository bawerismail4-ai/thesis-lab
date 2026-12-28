"""Solstice: a radiating sunburst of gold rays from a low horizon.

Tapered gold rays spring from a continuous lit band at waist height and
fan upwards and outwards over a cream plaster wall, getting finer as they
rise. The band itself is the horizon; everything above it radiates.

The one openly decorative language on the campus. Warm, symmetrical and
unmistakable from any angle, which is exactly what a round room can do and
a rectangular one cannot.
"""
import math

import lib
import style as ST

HEIGHT = 4.20
TITLE = 'Solstice'
EXPOSURE = 0.18
AMBIENT = 0.010


def palette(p):
    p['floor'] = lib.stone('so-floor', (0.160, 0.135, 0.108), 0.32, bump=0.12)
    p['rug'] = lib.matte('rug-sand', (0.40, 0.345, 0.265), 0.93)
    p['wall'] = lib.matte('plaster-cream', (0.44, 0.395, 0.330), 0.86)
    p['ceil'] = lib.matte('so-ceil', (0.135, 0.115, 0.095), 0.84)
    p['accent'] = lib.metal('gold-warm', (0.82, 0.64, 0.30), 0.18)
    p['uph'] = lib.matte('uph-sand', (0.42, 0.335, 0.235), 0.88)
    p['seat'] = lib.matte('seat-sand', (0.185, 0.148, 0.108), 0.84)
    return p


def envelope(p, r, h):
    ST.arc('wall', r + 0.08, 0.0, math.tau, 0.0, h, p['wall'], thick=0.16, seg=150)
    ST.ceiling_disc(p, r, h)

    HZ = 1.12          # the horizon
    # The rays. Each is a stack of short arcs, narrowing as it climbs, so
    # the fan is built from real tapering pieces.
    n = 40
    span = math.tau / n
    steps = 7
    for i in range(n):
        a0 = span * i
        for s in range(steps):
            t = (s + 1) / steps
            w = span * 0.46 * (1.0 - 0.72 * t)
            am = a0 + span * 0.5
            z0 = HZ + (h - 0.30 - HZ) * (s / steps)
            z1 = HZ + (h - 0.30 - HZ) * ((s + 1) / steps)
            ST.arc('ray', r - 0.035, am - w, am + w, z0, z1, p['accent'],
                   thick=0.030, seg=3)

    # The horizon band, and a lit reveal under it.
    ST.arc('horizon', r - 0.035, 0.0, math.tau, HZ - 0.07, HZ + 0.03,
           p['accent'], thick=0.07, seg=150)
    ST.arc('horizon-lamp', r - 0.10, 0.0, math.tau, HZ - 0.12, HZ - 0.075,
           lib.glow('so-horizon', (1.0, 0.80, 0.44), 6.0), thick=0.05, seg=140)
    ST.arc('skirt', r - 0.035, 0.0, math.tau, 0.0, 0.14, p['accent'],
           thick=0.07, seg=140)
    ST.arc('cornice', r - 0.035, 0.0, math.tau, h - 0.30, h - 0.16, p['accent'],
           thick=0.07, seg=140)


def hero(p, r, h):
    # A small sun: a gold disc on edge with a bright core behind it.
    # A 1.7 m glowing ball at strength 6.5 is not a sun, it is an eclipse:
    # it blew out and sat in front of the wall this language exists for.
    z = h - 1.15
    lib.cyl('sun', r * 0.115, 0.05, (0, 0, z), p['accent'], verts_n=56, bevel=0.015)
    lib.ball('core', r * 0.070, (0, 0, z + 0.07),
             lib.glow('so-core', (1.0, 0.82, 0.46), 3.2), subdiv=3)
    for k in range(16):
        a = math.tau * k / 16
        lib.box('spike', (r * 0.165) * math.cos(a), (r * 0.165) * math.sin(a), z,
                0.16, 0.013, 0.013, p['accent'], rz=a, bevel=0.0)
    lib.cyl('stem', 0.008, h - z, (0, 0, z + (h - z) / 2), p['accent'], verts_n=8)


def fill(p, r, h):
    ST.light_ring(r * 0.52, h - 0.26, lib.glow('so-up', (1.0, 0.86, 0.60), 1.7), 0.28)
    ST.light_ring(r - 0.60, 0.12, lib.glow('so-graze', (1.0, 0.82, 0.52), 0.9), 0.16)
