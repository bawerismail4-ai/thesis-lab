"""Graphite: fine vertical fluting in grey, one tall slot of white.

A drum fluted from floor to ceiling in narrow half-round reeds, all one
cool grey, so the wall reads as texture and nothing else. The only event in
the room is a single full-height slot of white light - one break in an
otherwise perfectly regular surface.

Restraint as luxury: the opposite of a feature wall.
"""
import math

import lib
import style as ST

HEIGHT = 4.05
TITLE = 'Graphite'
EXPOSURE = 0.50
AMBIENT = 0.008


def palette(p):
    p['floor'] = lib.stone('gr-floor', (0.105, 0.108, 0.115), 0.28, bump=0.06)
    p['rug'] = lib.matte('rug-dove', (0.165, 0.170, 0.180), 0.93)
    p['wall'] = lib.matte('gr-wall', (0.175, 0.180, 0.192), 0.70)
    p['ceil'] = lib.matte('gr-ceil', (0.098, 0.100, 0.108), 0.82)
    p['accent'] = lib.metal('steel-dark', (0.42, 0.435, 0.46), 0.26)
    p['uph'] = lib.matte('uph-dove', (0.225, 0.232, 0.248), 0.88)
    p['seat'] = lib.matte('seat-dove', (0.135, 0.140, 0.150), 0.82)
    return p


def envelope(p, r, h):
    ST.arc('wall', r + 0.08, 0.0, math.tau, 0.0, h, p['wall'], thick=0.16, seg=150)
    ST.ceiling_disc(p, r, h)

    reed = lib.matte('gr-reed', (0.205, 0.210, 0.222), 0.62)
    n = 104
    for i in range(n):
        a = math.tau * i / n
        x, y = (r - 0.055) * math.cos(a), (r - 0.055) * math.sin(a)
        lib.cyl('reed', 0.042, h - 0.26, (x, y, (h - 0.26) / 2 + 0.13), reed,
                verts_n=10)

    # The one slot. Everything else in the room is identical to its
    # neighbour, which is what makes a single break worth looking at.
    a = 0.62
    x, y = (r - 0.06) * math.cos(a), (r - 0.06) * math.sin(a)
    lib.box('slot', x, y, (h - 0.50) / 2 + 0.22, 0.060, 0.115, h - 0.50,
            lib.glow('gr-slot', (0.96, 0.97, 1.0), 6.0), rz=a, bevel=0.0)
    for t in (-0.135, 0.135):
        lib.box('slot-lip', x - t * math.sin(a), y + t * math.cos(a),
                (h - 0.50) / 2 + 0.22, 0.085, 0.040, h - 0.50, p['accent'],
                rz=a, bevel=0.005)

    ST.arc('skirt', r - 0.02, 0.0, math.tau, 0.0, 0.13, p['accent'], thick=0.07, seg=140)
    ST.arc('cornice', r - 0.02, 0.0, math.tau, h - 0.13, h - 0.03, p['accent'],
           thick=0.07, seg=140)


def hero(p, r, h):
    # Three plain discs of light at three heights, offset from each other.
    for rad, z, off in ((0.74, h - 0.74, 0.0), (0.52, h - 1.06, 0.95),
                        (0.36, h - 1.34, -0.72)):
        lib.cyl('disc', rad, 0.055, (off, off * 0.4, z), p['accent'],
                verts_n=44, bevel=0.012)
        lib.cyl('disc-lamp', rad * 0.88, 0.025, (off, off * 0.4, z - 0.042),
                lib.glow('gr-core', (0.97, 0.98, 1.0), 3.2), verts_n=44)
        lib.cyl('rod', 0.007, h - z, (off, off * 0.4, z + (h - z) / 2),
                p['accent'], verts_n=8)


def fill(p, r, h):
    ST.light_ring(r * 0.52, h - 0.22, lib.glow('gr-up', (0.97, 0.98, 1.0), 1.5), 0.26)
    ST.light_ring(r - 0.58, 0.11, lib.glow('gr-graze', (0.97, 0.98, 1.0), 0.8), 0.15)
