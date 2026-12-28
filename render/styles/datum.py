"""Datum: dark glass ruled with a fine grid of light, like lit graph paper.

The wall is a continuous sheet of near-black glass with a precise grid
scribed into it in thin light - majors every metre, minors every hundred
millimetres - so the whole drum is a measuring surface. One horizontal
major is brighter than the rest: the baseline.

Halo draws circles, this draws a grid. The room is an instrument scale
wrapped into a cylinder.
"""
import math

import lib
import style as ST

HEIGHT = 4.10
TITLE = 'Datum'
EXPOSURE = 0.66
AMBIENT = 0.005


def palette(p):
    p['floor'] = lib.stone('dt-floor', (0.044, 0.048, 0.056), 0.18, bump=0.04)
    p['rug'] = lib.matte('rug-slate', (0.072, 0.078, 0.090), 0.93)
    p['wall'] = lib.metal('dt-glass', (0.048, 0.052, 0.062), 0.09)
    p['ceil'] = lib.matte('dt-ceil', (0.038, 0.042, 0.050), 0.86)
    p['accent'] = lib.metal('alu-cold', (0.56, 0.585, 0.62), 0.22)
    p['uph'] = lib.matte('uph-steelblue', (0.115, 0.135, 0.165), 0.88)
    p['seat'] = lib.matte('seat-slate', (0.062, 0.068, 0.080), 0.84)
    return p


def envelope(p, r, h):
    ST.arc('glass', r + 0.06, 0.0, math.tau, 0.0, h, p['wall'], thick=0.14, seg=150)
    ST.ceiling_disc(p, r, h)

    minor = lib.glow('dt-minor', (0.72, 0.84, 1.0), 2.0)
    major = lib.glow('dt-major', (0.86, 0.93, 1.0), 4.5)
    base = lib.glow('dt-base', (1.0, 0.90, 0.60), 8.0)

    # Horizontals. Minors every 100 mm, majors every metre, one baseline.
    z = 0.10
    k = 0
    while z < h - 0.12:
        if abs(z - 1.50) < 0.004:
            m, t = base, 0.030
        elif k % 10 == 0:
            m, t = major, 0.024
        else:
            m, t = minor, 0.012
        ST.arc('h-line', r - 0.045, 0.0, math.tau, z, z + t, m, thick=0.030, seg=130)
        z += 0.10
        k += 1

    # Verticals, same hierarchy round the circumference.
    n = 120
    for i in range(n):
        a = math.tau * i / n
        maj = (i % 10 == 0)
        x, y = (r - 0.045) * math.cos(a), (r - 0.045) * math.sin(a)
        lib.box('v-line', x, y, h / 2, 0.030, 0.024 if maj else 0.012, h - 0.22,
                major if maj else minor, rz=a, bevel=0.0)

    ST.arc('skirt', r - 0.02, 0.0, math.tau, 0.0, 0.10, p['accent'], thick=0.06, seg=140)
    ST.arc('cornice', r - 0.02, 0.0, math.tau, h - 0.12, h - 0.02, p['accent'],
           thick=0.06, seg=140)


def hero(p, r, h):
    # A pair of crossed rules, lit along one edge each.
    z = h - 0.82
    for rz in (0.0, math.pi / 2):
        lib.box('rule', 0, 0, z, r * 1.02, 0.14, 0.045, p['accent'], rz=rz, bevel=0.006)
        lib.box('rule-lit', 0, 0, z - 0.034, r * 0.96, 0.075, 0.016,
                lib.glow('dt-rule', (0.90, 0.94, 1.0), 6.5), rz=rz, bevel=0.0)
    lib.ball('origin', 0.10, (0, 0, z),
             lib.glow('dt-origin', (1.0, 0.88, 0.56), 9.0), subdiv=3)
    for a in (0.0, math.pi / 2, math.pi, 3 * math.pi / 2):
        lib.cyl('rod', 0.006, h - z,
                (r * 0.44 * math.cos(a), r * 0.44 * math.sin(a), z + (h - z) / 2),
                p['accent'], verts_n=8)


def fill(p, r, h):
    ST.light_ring(r * 0.46, h - 0.20, lib.glow('dt-up', (0.84, 0.90, 1.0), 0.9), 0.24)
