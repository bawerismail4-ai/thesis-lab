"""Permafrost: pale blue ice, deep and still, lit from under the floor.

Thick slabs of translucent blue-white standing shoulder to shoulder round
the drum, lit from a trench at their feet so the light climbs up through
them and fades out before the top. The floor is dark and wet-looking; the
ceiling is almost black. All the light in the room comes from below.

Cryo is cold and clinical. This one is cold and geological - the same
temperature, a completely different feeling.
"""
import math

import lib
import style as ST

HEIGHT = 4.30
TITLE = 'Permafrost'
EXPOSURE = 0.38
AMBIENT = 0.006


def palette(p):
    p['floor'] = lib.stone('pf-floor', (0.048, 0.058, 0.072), 0.16, bump=0.05)
    p['rug'] = lib.matte('rug-deepice', (0.085, 0.105, 0.130), 0.92)
    p['wall'] = lib.matte('pf-back', (0.055, 0.066, 0.082), 0.82)
    p['ceil'] = lib.matte('pf-ceil', (0.040, 0.048, 0.060), 0.84)
    p['accent'] = lib.metal('steel-ice', (0.56, 0.63, 0.70), 0.22)
    p['uph'] = lib.matte('uph-ice', (0.165, 0.205, 0.245), 0.88)
    p['seat'] = lib.matte('seat-ice', (0.078, 0.095, 0.118), 0.82)
    return p


def envelope(p, r, h):
    ST.arc('back', r + 0.10, 0.0, math.tau, 0.0, h, p['wall'], thick=0.16, seg=150)
    ST.ceiling_disc(p, r, h)

    # Three stacked bands, each dimmer than the one below: light climbing
    # out of the trench and dying before it reaches the ceiling.
    bands = ((0.26, 1.70, 1.55), (1.70, 2.95, 0.80), (2.95, h - 0.22, 0.34))
    n = 30
    span = math.tau / n
    for i in range(n):
        a0 = span * i
        jut = 0.07 if i % 3 == 1 else (0.035 if i % 3 == 2 else 0.0)
        for z0, z1, strength in bands:
            ST.arc('slab', r - 0.16 - jut, a0 + 0.010, a0 + span - 0.010, z0, z1,
                   lib.glow('pf-slab-%.2f' % strength, (0.56, 0.74, 0.94), strength),
                   thick=0.14 + jut, seg=4)

    # The trench the light comes out of.
    ST.arc('trench', r - 0.30, 0.0, math.tau, 0.04, 0.24,
           lib.glow('pf-trench', (0.62, 0.80, 1.0), 7.0), thick=0.06, seg=140)
    ST.arc('trench-lip', r - 0.40, 0.0, math.tau, 0.0, 0.26, p['accent'],
           thick=0.08, seg=140)
    ST.arc('head', r - 0.16, 0.0, math.tau, h - 0.22, h - 0.08, p['accent'],
           thick=0.14, seg=140)


def hero(p, r, h):
    # A single shard hanging point-down, lit along its length.
    z = h - 0.50
    for k in range(5):
        t = k / 5.0
        lib.cyl('shard', 0.30 * (1.0 - t), 0.38, (0, 0, z - 0.38 * k - 0.19),
                lib.glow('pf-shard', (0.70, 0.86, 1.0), 0.9 + 0.5 * k),
                verts_n=7)
    lib.cyl('collar', 0.34, 0.10, (0, 0, z), p['accent'], verts_n=36)


def fill(p, r, h):
    ST.light_ring(r - 0.62, 0.09, lib.glow('pf-graze', (0.64, 0.82, 1.0), 0.9), 0.15)
