"""Halo: concentric rings of light on charcoal, the room as an instrument.

Everything is drawn in circles. The ceiling is a set of concentric lit
rings stepping inwards and upwards, the wall carries three fine horizontal
light lines, and the floor repeats one ring under the middle of the room.
The surfaces between are charcoal micro-render, matt and almost textureless,
so nothing competes with the geometry.

It reads like the inside of an optical bench, which is the point: this is
the wing where a straight line through five points decides everything.
"""
import math

import lib
import style as ST

HEIGHT = 4.10
TITLE = 'Halo'
EXPOSURE = 0.62
AMBIENT = 0.007


def palette(p):
    p['floor'] = lib.stone('halo-floor', (0.070, 0.073, 0.080), 0.30, bump=0.05)
    p['rug'] = lib.matte('rug-coal', (0.105, 0.108, 0.118), 0.93)
    p['wall'] = lib.matte('halo-wall', (0.098, 0.102, 0.112), 0.78)
    p['ceil'] = lib.matte('halo-ceil', (0.072, 0.075, 0.083), 0.82)
    p['accent'] = lib.metal('nickel', (0.70, 0.72, 0.745), 0.19)
    p['uph'] = lib.matte('uph-coal', (0.155, 0.160, 0.175), 0.88)
    p['seat'] = lib.matte('seat-coal', (0.098, 0.100, 0.112), 0.82)
    return p


def envelope(p, r, h):
    ST.arc('wall', r + 0.07, 0.0, math.tau, 0.0, h, p['wall'], thick=0.16, seg=160)
    ST.ceiling_disc(p, r, h)

    # Three fine lines round the room. Thin emitters, so they can be bright.
    for z in (0.92, 1.86, 2.80):
        ST.arc('line', r - 0.045, 0.0, math.tau, z, z + 0.026,
               lib.glow('halo-line', (0.94, 0.96, 1.0), 6.5), thick=0.035, seg=150)
        ST.arc('line-lip', r - 0.012, 0.0, math.tau, z - 0.018, z + 0.044,
               p['accent'], thick=0.022, seg=150)

    # Concentric ceiling rings, stepping in and up.
    for k in range(5):
        rad = r * (0.90 - 0.165 * k)
        z = h - 0.06 - 0.085 * k
        ST.arc('coffer', rad, 0.0, math.tau, z - 0.075, z, p['accent'],
               thick=0.045, seg=130)
        ST.light_ring(rad - 0.055, z - 0.052,
                      lib.glow('halo-ring', (0.96, 0.97, 1.0), 2.1), 0.055)

    ST.arc('skirt', r - 0.02, 0.0, math.tau, 0.0, 0.11, p['accent'], thick=0.05, seg=140)


def hero(p, r, h):
    # A single nickel ring hung low with its light facing up, so the thing
    # you see is the ceiling it draws, not the fitting.
    z = h - 1.30
    ST.light_ring(r * 0.26, z, p['accent'], 0.10)
    ST.light_ring(r * 0.26, z + 0.055,
                  lib.glow('halo-core', (1.0, 0.97, 0.92), 3.4), 0.065)
    for a in (0.4, 2.5, 4.6):
        lib.cyl('rod', 0.006, h - z - 0.06,
                (r * 0.26 * math.cos(a), r * 0.26 * math.sin(a), z + (h - z) / 2),
                p['accent'], verts_n=8)


def fill(p, r, h):
    ST.light_ring(r - 0.56, 0.10, lib.glow('halo-graze', (0.95, 0.96, 1.0), 0.9), 0.15)
