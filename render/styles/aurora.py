"""Aurora: a dark room with a slow curtain of green and violet light.

The wall is near-black glass, and behind it a broad soft wash of colour
climbs and fades - deep green low down through teal to violet at the top,
with no hard edge anywhere. It is one continuous gradient round the whole
drum rather than a row of coloured things.

Prism has colour in hard slices. This has colour with no edges at all,
which is a completely different room to stand in.
"""
import math

import lib
import style as ST

HEIGHT = 4.25
TITLE = 'Aurora'
EXPOSURE = 0.46
AMBIENT = 0.005


def palette(p):
    p['floor'] = lib.stone('au-floor', (0.042, 0.050, 0.055), 0.18, bump=0.04)
    p['rug'] = lib.matte('rug-abyss', (0.065, 0.080, 0.085), 0.93)
    p['wall'] = lib.metal('au-glass', (0.050, 0.058, 0.064), 0.10)
    p['ceil'] = lib.matte('au-ceil', (0.035, 0.042, 0.048), 0.86)
    p['accent'] = lib.metal('nickel-dark', (0.48, 0.52, 0.55), 0.24)
    p['uph'] = lib.matte('uph-teal', (0.105, 0.150, 0.155), 0.88)
    p['seat'] = lib.matte('seat-abyss', (0.058, 0.070, 0.078), 0.84)
    return p


# low to high: green, through teal and blue, to violet
SKY = ((0.10, 0.78, 0.44), (0.12, 0.72, 0.60), (0.14, 0.58, 0.78),
       (0.26, 0.42, 0.86), (0.46, 0.32, 0.80), (0.56, 0.28, 0.66))


def envelope(p, r, h):
    ST.arc('shell', r + 0.16, 0.0, math.tau, 0.0, h,
           lib.matte('au-shell', (0.025, 0.030, 0.034), 0.90), thick=0.14, seg=140)
    ST.ceiling_disc(p, r, h)

    # The curtain: many thin bands, each a step along the gradient and each
    # dim, so they blend into one wash instead of reading as stripes.
    bands = 26
    z0, z1 = 0.20, h - 0.30
    th = (z1 - z0) / bands
    for k in range(bands):
        t = k / (bands - 1.0)
        f = t * (len(SKY) - 1)
        i = min(int(f), len(SKY) - 2)
        u = f - i
        c = tuple(SKY[i][j] + (SKY[i + 1][j] - SKY[i][j]) * u for j in range(3))
        # Brightest in the middle of the wall, fading at both ends, which
        # is what stops it looking like a lit panel with edges.
        fade = math.sin(math.pi * t) ** 0.7
        ST.arc('curtain', r - 0.10, 0.0, math.tau, z0 + th * k, z0 + th * (k + 1),
               lib.glow('au-%02d' % k, c, 0.22 + 0.62 * fade), thick=0.05, seg=120)

    # Dark glass in front of it, so the colour is seen THROUGH something.
    n = 34
    span = math.tau / n
    for i in range(n):
        a = span * i
        x, y = (r - 0.03) * math.cos(a), (r - 0.03) * math.sin(a)
        lib.box('mull', x, y, h / 2, 0.055, 0.020, h - 0.10, p['accent'],
                rz=a, bevel=0.003)
    ST.arc('head', r - 0.03, 0.0, math.tau, h - 0.30, h - 0.16, p['accent'],
           thick=0.09, seg=140)
    ST.arc('cill', r - 0.03, 0.0, math.tau, 0.06, 0.20, p['accent'],
           thick=0.09, seg=140)


def hero(p, r, h):
    # A thin dark ring with a cold white core: a moon over the curtain.
    z = h - 1.05
    ST.light_ring(r * 0.28, z, p['accent'], 0.07)
    lib.ball('moon', 0.20, (0, 0, z),
             lib.glow('au-moon', (0.86, 0.92, 1.0), 7.0), subdiv=3)
    lib.cyl('stem', 0.006, h - z, (0, 0, z + (h - z) / 2), p['accent'], verts_n=8)


def fill(p, r, h):
    ST.light_ring(r - 0.62, 0.09, lib.glow('au-graze', (0.60, 0.80, 0.90), 0.7), 0.15)
