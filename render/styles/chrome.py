"""Chrome: polished steel, horizontal banding, a machine-age interior.

Wide horizontal bands of polished and brushed steel alternating up the
drum, with a lit reveal between each pair, so the wall is a stack of
mirrored stripes. Everything is horizontal; nothing is wood and nothing
is stone.

Confident and slightly retro - the future as drawn when streamlining was
new - which is why it is here rather than more white minimalism.
"""
import math

import lib
import style as ST

HEIGHT = 3.95
TITLE = 'Chrome'
EXPOSURE = 0.22    # a mirrored wall puts every lamp in the room twice
AMBIENT = 0.009


def palette(p):
    p['floor'] = lib.stone('chrome-floor', (0.115, 0.118, 0.128), 0.20, bump=0.04)
    p['rug'] = lib.matte('rug-steel', (0.175, 0.180, 0.195), 0.92)
    p['wall'] = lib.metal('steel-polish', (0.40, 0.410, 0.43), 0.09)
    p['ceil'] = lib.matte('chrome-ceil', (0.105, 0.108, 0.118), 0.80)
    p['accent'] = lib.metal('steel-brush', (0.52, 0.535, 0.56), 0.30)
    p['uph'] = lib.matte('uph-oxblood', (0.26, 0.105, 0.095), 0.86)
    p['seat'] = lib.matte('seat-graphite', (0.135, 0.138, 0.150), 0.82)
    return p


def envelope(p, r, h):
    ST.ceiling_disc(p, r, h)
    z = 0.0
    i = 0
    while z < h - 0.14:
        th = 0.46 if i % 2 == 0 else 0.28
        th = min(th, h - 0.14 - z)
        if th <= 0.02:
            break
        mat = p['wall'] if i % 2 == 0 else p['accent']
        ST.arc('band', r + 0.06 - (0.0 if i % 2 else 0.045), 0.0, math.tau,
               z, z + th, mat, thick=0.12 + (0.0 if i % 2 else 0.045), seg=150)
        if i % 2:
            ST.arc('reveal', r - 0.06, 0.0, math.tau, z - 0.028, z,
                   lib.glow('chrome-reveal', (1.0, 0.95, 0.88), 2.0),
                   thick=0.04, seg=140)
        z += th
        i += 1
    ST.arc('cornice', r - 0.02, 0.0, math.tau, h - 0.14, h - 0.03, p['accent'],
           thick=0.07, seg=140)


def hero(p, r, h):
    # A streamlined steel torus with its light in the underside groove.
    z = h - 0.92
    ST.light_ring(r * 0.33, z, p['wall'], 0.26)
    ST.light_ring(r * 0.33, z - 0.10, p['accent'], 0.19)
    ST.light_ring(r * 0.33, z - 0.155,
                  lib.glow('chrome-core', (1.0, 0.96, 0.90), 1.9), 0.12)
    for a in (0.3, 2.4, 4.5):
        lib.cyl('rod', 0.009, h - z - 0.10,
                (r * 0.33 * math.cos(a), r * 0.33 * math.sin(a), z + (h - z) / 2),
                p['accent'], verts_n=8)


def fill(p, r, h):
    ST.light_ring(r * 0.52, h - 0.22, lib.glow('chrome-up', (1.0, 0.96, 0.90), 0.7), 0.26)
    ST.light_ring(r - 0.58, 0.11, lib.glow('chrome-graze', (1.0, 0.95, 0.88), 0.8), 0.15)
