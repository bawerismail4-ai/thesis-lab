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
EXPOSURE = 0.08   # measured: 0.38 gave mean 122 and no blue at all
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
    bands = ((0.26, 1.70, 0.52), (1.70, 2.95, 0.26), (2.95, h - 0.22, 0.11))
    n = 30
    span = math.tau / n
    for i in range(n):
        a0 = span * i
        jut = 0.07 if i % 3 == 1 else (0.035 if i % 3 == 2 else 0.0)
        for z0, z1, strength in bands:
            ST.arc('slab', r - 0.16 - jut, a0 + 0.010, a0 + span - 0.010, z0, z1,
                   lib.glow('pf-slab-%.2f' % strength, (0.30, 0.58, 0.96), strength),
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
    # A cluster of thin icicles, not one fat cone: the first version
    # stacked five wide cylinders and rendered as a ventilation duct.
    import random
    rnd = random.Random(31)
    z = h - 0.34
    for k in range(34):
        aa = rnd.uniform(0, math.tau)
        rad = rnd.uniform(0.10, 1.15)
        ln = rnd.uniform(0.45, 1.65)
        x, y = rad * math.cos(aa), rad * math.sin(aa)
        for s in range(3):
            t = s / 3.0
            lib.cyl('ice', 0.050 * (1.0 - t * 0.78), ln / 3,
                    (x, y, z - ln * (s + 0.5) / 3),
                    lib.glow('pf-ice-%d' % s, (0.62, 0.82, 1.0), 1.4 + 1.1 * s),
                    verts_n=6)
    ST.light_ring(1.20, z + 0.05, p['accent'], 0.09)


def fill(p, r, h):
    ST.light_ring(r - 0.62, 0.09, lib.glow('pf-graze', (0.64, 0.82, 1.0), 0.9), 0.15)
