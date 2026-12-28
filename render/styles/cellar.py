"""Cellar: a brick undercroft with arched niches, warm and very still.

Deep arched recesses round the whole drum, each one a bay for samples, in
hand-sized brick that goes from umber to grey as it climbs. A low vaulted
feel, warm light inside each arch, cold nowhere. It is the one room on the
campus that looks older than the building.

Stability is about leaving things alone for months, and no other language
here says "nothing will move" as plainly as masonry does.
"""
import math

import lib
import style as ST

HEIGHT = 3.70
TITLE = 'Cellar'
EXPOSURE = 0.24
AMBIENT = 0.008


def palette(p):
    p['floor'] = lib.stone('cel-floor', (0.165, 0.135, 0.110), 0.46, bump=0.40)
    p['rug'] = lib.matte('rug-clay', (0.30, 0.205, 0.145), 0.94)
    p['wall'] = lib.stone('brick', (0.245, 0.165, 0.120), 0.62, bump=0.95)
    p['ceil'] = lib.stone('cel-ceil', (0.150, 0.118, 0.095), 0.70, bump=0.60)
    p['accent'] = lib.metal('iron-black', (0.26, 0.235, 0.215), 0.40)
    p['uph'] = lib.matte('uph-leather', (0.30, 0.195, 0.125), 0.84)
    p['seat'] = lib.matte('seat-brown', (0.145, 0.102, 0.072), 0.82)
    return p


def envelope(p, r, h):
    ST.arc('wall', r + 0.08, 0.0, math.tau, 0.0, h, p['wall'], thick=0.20, seg=150)
    ST.ceiling_disc(p, r, h)

    # Brick courses: thin bands at slightly varying radius, which is what
    # gives masonry its horizontal grain without a texture map.
    z = 0.0
    k = 0
    while z < h - 0.10:
        push = 0.016 if k % 2 else 0.0
        ST.arc('course', r - 0.02 - push, 0.0, math.tau, z, z + 0.075,
               lib.stone('brick-%d' % (k % 4),
                         (0.225 + 0.022 * (k % 4), 0.155 + 0.016 * (k % 4),
                          0.112 + 0.012 * (k % 4)), 0.64, bump=0.9),
               thick=0.05 + push, seg=110)
        z += 0.082
        k += 1

    # The niches. Ten arched recesses, each lit from inside its head.
    n = 10
    span = math.tau / n
    for i in range(n):
        a0 = span * i + span * 0.18
        a1 = a0 + span * 0.64
        ST.arc('niche', r - 0.34, a0, a1, 0.30, h - 0.95,
               lib.stone('niche-back', (0.175, 0.120, 0.090), 0.70, bump=0.8),
               thick=0.10, seg=10)
        # The arch head: stepped rings, narrowing, standing in for a curve.
        for s in range(4):
            t = s / 4.0
            ST.arc('arch', r - 0.34 + 0.0, a0 + span * 0.64 * 0.5 * t,
                   a1 - span * 0.64 * 0.5 * t,
                   h - 0.95 + 0.085 * s, h - 0.95 + 0.085 * (s + 1),
                   p['wall'], thick=0.16, seg=8)
        am = (a0 + a1) / 2
        ST.arc('niche-lamp', r - 0.46, a0 + 0.03, a1 - 0.03,
               h - 1.03, h - 0.97,
               lib.glow('cel-lamp', (1.0, 0.72, 0.38), 5.0), thick=0.05, seg=8)
        lib.box('jamb', (r - 0.30) * math.cos(a0), (r - 0.30) * math.sin(a0),
                (h - 1.25) / 2 + 0.30, 0.22, 0.05, h - 1.25, p['accent'],
                rz=a0, bevel=0.005)
        lib.box('jamb', (r - 0.30) * math.cos(a1), (r - 0.30) * math.sin(a1),
                (h - 1.25) / 2 + 0.30, 0.22, 0.05, h - 1.25, p['accent'],
                rz=a1, bevel=0.005)
    ST.arc('plinth', r - 0.30, 0.0, math.tau, 0.0, 0.30, p['accent'],
           thick=0.14, seg=130)


def hero(p, r, h):
    # Iron lanterns on a plain ring, low and warm.
    z = h - 0.92
    ST.light_ring(r * 0.36, z, p['accent'], 0.06)
    for k in range(8):
        a = math.tau * k / 8
        x, y = r * 0.36 * math.cos(a), r * 0.36 * math.sin(a)
        lib.box('lantern', x, y, z - 0.18, 0.16, 0.16, 0.26, p['accent'],
                rz=a, bevel=0.012)
        lib.ball('flame', 0.055, (x, y, z - 0.18),
                 lib.glow('cel-flame', (1.0, 0.66, 0.28), 10.0), subdiv=3)
    for a in (0.6, 2.7, 4.8):
        lib.cyl('chain', 0.006, h - z, (r * 0.36 * math.cos(a), r * 0.36 * math.sin(a),
                                        z + (h - z) / 2), p['accent'], verts_n=6)


def fill(p, r, h):
    ST.light_ring(r * 0.46, h - 0.20, lib.glow('cel-up', (1.0, 0.76, 0.44), 1.2), 0.24)
    ST.light_ring(r - 0.62, 0.10, lib.glow('cel-graze', (1.0, 0.72, 0.40), 0.8), 0.15)
