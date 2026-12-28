"""Ink: deep blue-black lacquer with gold leaf in the joints.

Panels of lacquer so dark they are almost black, with a faint blue in them
where the light grazes, and a thin line of gold leaf in every joint. A
single gold band at mid height. Light is scarce and precise.

The most formal language here. Nothing glows except the gold.
"""
import math

import lib
import style as ST

HEIGHT = 4.15
TITLE = 'Ink'
EXPOSURE = 0.70
AMBIENT = 0.006


def palette(p):
    p['floor'] = lib.stone('ink-floor', (0.040, 0.046, 0.062), 0.18, bump=0.04)
    p['rug'] = lib.matte('rug-midnight', (0.055, 0.062, 0.085), 0.94)
    p['wall'] = lib.metal('lacquer-ink', (0.052, 0.060, 0.085), 0.14)
    p['ceil'] = lib.matte('ink-ceil', (0.042, 0.048, 0.064), 0.82)
    p['accent'] = lib.metal('gold-leaf', (0.86, 0.68, 0.32), 0.16)
    p['uph'] = lib.matte('uph-indigo', (0.090, 0.100, 0.135), 0.88)
    p['seat'] = lib.matte('seat-indigo', (0.055, 0.062, 0.085), 0.82)
    return p


def envelope(p, r, h):
    ST.ceiling_disc(p, r, h)
    n = 26
    span = math.tau / n
    for i in range(n):
        a0 = span * i
        ST.arc('lacquer', r + 0.06, a0 + 0.014, a0 + span - 0.014, 0.12, h - 0.16,
               p['wall'], thick=0.12, seg=6)
        a = a0 + span - 0.007
        x, y = (r - 0.025) * math.cos(a), (r - 0.025) * math.sin(a)
        lib.box('leaf', x, y, (h - 0.28) / 2 + 0.12, 0.035, 0.014, h - 0.28,
                p['accent'], rz=a, bevel=0.002)

    ST.arc('band', r - 0.025, 0.0, math.tau, 1.94, 2.06, p['accent'], thick=0.06, seg=150)
    ST.arc('band-lamp', r - 0.075, 0.0, math.tau, 2.06, 2.09,
           lib.glow('ink-band', (1.0, 0.86, 0.56), 5.5), thick=0.04, seg=140)
    ST.arc('skirt', r - 0.025, 0.0, math.tau, 0.0, 0.12, p['accent'], thick=0.06, seg=140)
    ST.arc('cornice', r - 0.025, 0.0, math.tau, h - 0.16, h - 0.05, p['accent'],
           thick=0.06, seg=140)


def hero(p, r, h):
    # Gold rods hung at varying lengths, each tipped with a small light.
    import random
    rnd = random.Random(7)
    for k in range(26):
        a = rnd.uniform(0, math.tau)
        rad = rnd.uniform(0.18, 1.25)
        drop = rnd.uniform(0.55, 1.70)
        x, y = rad * math.cos(a), rad * math.sin(a)
        lib.cyl('rod', 0.009, drop, (x, y, h - drop / 2 - 0.05), p['accent'], verts_n=8)
        lib.ball('tip', 0.042, (x, y, h - drop - 0.03),
                 lib.glow('ink-tip', (1.0, 0.84, 0.52), 11.0), subdiv=3)


def fill(p, r, h):
    ST.light_ring(r * 0.48, h - 0.22, lib.glow('ink-up', (1.0, 0.88, 0.62), 1.1), 0.26)
    ST.light_ring(r - 0.60, 0.10, lib.glow('ink-graze', (1.0, 0.86, 0.58), 0.7), 0.15)
