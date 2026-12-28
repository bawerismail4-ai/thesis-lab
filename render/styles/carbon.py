"""Carbon: woven carbon fibre, matte black, one line of signal orange.

The drum is skinned in carbon weave - a real twill, built as crossing
tows rather than painted on - matte and almost light-free, with a single
continuous line of warm orange running round the room at waist height and
nothing else bright anywhere.

Technical rather than decorative, and the only language here that uses one
saturated colour as a stripe. It suits the wing where the answer is a
number and everything else is noise.
"""
import math

import lib
import style as ST

HEIGHT = 4.00
TITLE = 'Carbon'
EXPOSURE = 0.78
AMBIENT = 0.005


def palette(p):
    p['floor'] = lib.stone('cb-floor', (0.040, 0.041, 0.044), 0.26, bump=0.05)
    p['rug'] = lib.matte('rug-carbon', (0.062, 0.063, 0.068), 0.94)
    p['wall'] = lib.matte('cb-weave', (0.052, 0.053, 0.058), 0.60)
    p['ceil'] = lib.matte('cb-ceil', (0.038, 0.039, 0.042), 0.86)
    p['accent'] = lib.metal('alu-dark', (0.40, 0.41, 0.43), 0.26)
    p['uph'] = lib.matte('uph-carbon', (0.088, 0.090, 0.098), 0.90)
    p['seat'] = lib.matte('seat-carbon', (0.050, 0.051, 0.056), 0.86)
    return p


def envelope(p, r, h):
    ST.arc('shell', r + 0.10, 0.0, math.tau, 0.0, h, p['wall'], thick=0.16, seg=140)
    ST.ceiling_disc(p, r, h)

    # The weave. Vertical tows, then horizontal tows over them at two
    # different radii, which is what makes a twill read as woven and not
    # as a grid drawn on a wall.
    tow_a = lib.metal('tow-a', (0.070, 0.072, 0.080), 0.52)
    tow_b = lib.metal('tow-b', (0.048, 0.049, 0.054), 0.66)
    n = 84
    for i in range(n):
        a = math.tau * i / n
        x, y = (r - 0.06) * math.cos(a), (r - 0.06) * math.sin(a)
        lib.box('tow-v', x, y, h / 2, 0.075, 0.016, h - 0.16,
                tow_a if i % 2 else tow_b, rz=a, bevel=0.002)
    z = 0.10
    k = 0
    while z < h - 0.12:
        ST.arc('tow-h', r - 0.085 - (0.012 if k % 2 else 0.0), 0.0, math.tau,
               z, z + 0.055, tow_b if k % 2 else tow_a, thick=0.022, seg=120)
        z += 0.072
        k += 1

    # The one bright thing in the room.
    ST.arc('signal', r - 0.115, 0.0, math.tau, 1.04, 1.075,
           lib.glow('cb-signal', (1.0, 0.44, 0.12), 7.5), thick=0.035, seg=140)
    ST.arc('signal-lip', r - 0.08, 0.0, math.tau, 1.00, 1.12, p['accent'],
           thick=0.035, seg=140)
    ST.arc('skirt', r - 0.04, 0.0, math.tau, 0.0, 0.10, p['accent'], thick=0.06, seg=130)


def hero(p, r, h):
    # A dark aerofoil blade with a cold strip along its underside.
    z = h - 0.72
    for k in range(3):
        t = -1 + k
        lib.box('blade', 0, t * 0.40, z - abs(t) * 0.06,
                r * (0.98 - 0.12 * abs(t)), 0.22, 0.065, p['accent'], bevel=0.012)
        lib.box('blade-lit', 0, t * 0.40, z - abs(t) * 0.06 - 0.046,
                r * (0.92 - 0.12 * abs(t)), 0.13, 0.020,
                lib.glow('cb-core', (0.92, 0.95, 1.0), 6.0), bevel=0.0)
    for s in (-1, 1):
        lib.cyl('rod', 0.008, h - z, (s * r * 0.40, 0.0, z + (h - z) / 2),
                p['accent'], verts_n=8)


def fill(p, r, h):
    ST.light_ring(r * 0.48, h - 0.20, lib.glow('cb-up', (0.92, 0.94, 1.0), 1.0), 0.24)
