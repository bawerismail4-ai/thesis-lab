"""Sable: deep charcoal velvet in tall channels, with gold thread between.

Upholstered channels run floor to ceiling the whole way round - soft, very
dark, light-absorbing - separated by thin gold beads that are the only
bright thing in the room. The light is low and gold and comes from a
continuous slot behind the cornice.

The darkest language here by a distance, and the quietest. Almost nothing
reflects, so the room has no glare in it anywhere.
"""
import math

import lib
import style as ST

HEIGHT = 3.90
TITLE = 'Sable'
EXPOSURE = 0.80
AMBIENT = 0.005


def palette(p):
    p['floor'] = lib.stone('sa-floor', (0.052, 0.050, 0.052), 0.22, bump=0.05)
    p['rug'] = lib.matte('rug-sable', (0.075, 0.072, 0.075), 0.96)
    p['wall'] = lib.matte('velvet', (0.060, 0.056, 0.058), 0.97)
    p['ceil'] = lib.matte('sa-ceil', (0.048, 0.046, 0.048), 0.90)
    p['accent'] = lib.metal('gold-thread', (0.84, 0.68, 0.34), 0.20)
    p['uph'] = lib.matte('uph-sable', (0.098, 0.092, 0.095), 0.95)
    p['seat'] = lib.matte('seat-sable', (0.062, 0.058, 0.060), 0.92)
    return p


def envelope(p, r, h):
    ST.arc('back', r + 0.10, 0.0, math.tau, 0.0, h, p['wall'], thick=0.16, seg=140)
    ST.ceiling_disc(p, r, h)

    # Padded channels: half-round cylinders standing side by side.
    n = 60
    for i in range(n):
        a = math.tau * i / n
        x, y = (r - 0.12) * math.cos(a), (r - 0.12) * math.sin(a)
        lib.cyl('channel', 0.085, h - 0.44, (x, y, (h - 0.44) / 2 + 0.18),
                p['wall'], verts_n=12)
        ab = a + math.tau / (2 * n)
        lib.box('thread', (r - 0.055) * math.cos(ab), (r - 0.055) * math.sin(ab),
                (h - 0.44) / 2 + 0.18, 0.030, 0.012, h - 0.44,
                p['accent'], rz=ab, bevel=0.002)

    ST.arc('cornice', r - 0.06, 0.0, math.tau, h - 0.26, h - 0.10, p['accent'],
           thick=0.10, seg=140)
    ST.arc('cornice-lamp', r - 0.20, 0.0, math.tau, h - 0.24, h - 0.18,
           lib.glow('sa-cove', (1.0, 0.80, 0.46), 3.4), thick=0.06, seg=130)
    ST.arc('plinth', r - 0.06, 0.0, math.tau, 0.0, 0.18, p['accent'],
           thick=0.10, seg=140)
    ST.arc('plinth-lamp', r - 0.22, 0.0, math.tau, 0.13, 0.17,
           lib.glow('sa-plinth', (1.0, 0.78, 0.44), 2.6), thick=0.05, seg=130)


def hero(p, r, h):
    # A long gold rod with small shaded lamps, like a jeweller's bar.
    z = h - 0.92
    lib.box('bar', 0, 0, z, r * 1.05, 0.05, 0.05, p['accent'], bevel=0.006)
    for k in range(7):
        t = -1.0 + 2.0 * k / 6
        x = t * r * 0.48
        lib.cyl('shade', 0.105, 0.17, (x, 0, z - 0.21), p['accent'],
                verts_n=20, bevel=0.008)
        lib.ball('lamp', 0.052, (x, 0, z - 0.30),
                 lib.glow('sa-lamp', (1.0, 0.78, 0.42), 12.0), subdiv=3)
    for s in (-1, 1):
        lib.cyl('rod', 0.007, h - z, (s * r * 0.44, 0, z + (h - z) / 2),
                p['accent'], verts_n=8)


def fill(p, r, h):
    ST.light_ring(r - 0.60, 0.11, lib.glow('sa-graze', (1.0, 0.80, 0.46), 0.7), 0.15)
