"""Meridian: dark walnut, brass rings, a room built like an instrument.

The warm one, and the only language on the campus that takes its geometry
from navigation rather than from architecture. Brass rings of different
radii cross the drum at different heights, the way the rings of an
armillary sphere cross each other, and the walnut behind them is left
plain so the brass has something quiet to sit against.

It suits the wing where things are catalogued and logged: this is a room
that looks like it is keeping track of something.
"""
import math

import lib
import style as ST

HEIGHT = 4.05
TITLE = 'Meridian'
EXPOSURE = 0.65   # measured: 0.30 gave mean 56, too dark to read the bench
AMBIENT = 0.008


def palette(p):
    p['floor'] = lib.stone('walnut-floor', (0.125, 0.072, 0.040), 0.30, bump=0.55)
    p['rug'] = lib.matte('rug-oxblood', (0.115, 0.038, 0.034), 0.92)
    p['wall'] = lib.stone('walnut-wall', (0.155, 0.090, 0.050), 0.44, bump=0.9)
    p['ceil'] = lib.matte('ceil-ink', (0.055, 0.048, 0.044), 0.84)
    p['accent'] = lib.metal('brass-warm', (0.76, 0.58, 0.27), 0.14)
    p['uph'] = lib.matte('uph-tan', (0.36, 0.24, 0.145), 0.80)
    p['seat'] = lib.matte('seat-oxblood', (0.155, 0.055, 0.048), 0.68)
    return p


def envelope(p, r, h):
    ST.arc('wall', r + 0.06, 0.0, math.tau, 0.0, h, p['wall'], thick=0.14, seg=150)
    ST.ceiling_disc(p, r, h)

    # Fluted panelling: narrow walnut staves with a brass bead between
    # them. Vertical, close-set, and the reason the wall never reads flat.
    for i in range(72):
        a = math.tau * i / 72
        lib.box('stave', (r - 0.055) * math.cos(a), (r - 0.055) * math.sin(a),
                (h - 0.30) / 2 + 0.16, 0.11, 0.055, h - 0.30, p['wall'],
                rz=a, bevel=0.012)
        b = a + math.tau / 144
        lib.box('bead', (r - 0.035) * math.cos(b), (r - 0.035) * math.sin(b),
                (h - 0.30) / 2 + 0.16, 0.035, 0.014, h - 0.30, p['accent'],
                rz=b, bevel=0.0)

    ST.arc('skirt', r - 0.02, 0.0, math.tau, 0.0, 0.16, p['accent'], thick=0.07, seg=140)
    ST.arc('cornice', r - 0.02, 0.0, math.tau, h - 0.16, h - 0.04, p['accent'],
           thick=0.09, seg=140)


def hero(p, r, h):
    # The armillary: three brass rings of different radii, each tilted on a
    # different axis, with a small lit sphere at the common centre. It is
    # the one object in the building that is purely an ornament, and it
    # earns its place by being the thing you look at when you walk in.
    cz = h - 1.15
    # Build each ring centred on the ORIGIN, tilt it there, and only then
    # lift it. light_ring bakes its height into the mesh, exactly as lib.box
    # bakes its centre, so tilting a ring that was built at head height
    # swings it about the middle of the ROOM - which put two-metre brass
    # hoops through the furniture and out across the floor.
    for rad, rx, ry in ((0.92, 0.00, 0.00), (0.74, 1.24, 0.16), (0.56, 0.40, 1.12)):
        ring = ST.light_ring(rad, 0.0, p['accent'], 0.042)
        ring.rotation_euler = (rx, ry, 0.0)
        ring.location = (0.0, 0.0, cz)
    lib.ball('core', 0.125, (0, 0, cz), lib.glow('core-lit', (1.0, 0.84, 0.52), 11.0),
             subdiv=3)
    for a in (0.6, 2.7, 4.8):
        lib.cyl('rod', 0.006, h - cz - 0.90,
                (0.92 * math.cos(a), 0.92 * math.sin(a), cz + (h - cz) / 2 + 0.44),
                p['accent'], verts_n=8)


def fill(p, r, h):
    # Behind the cornice, pointing down the flutes: brass only comes alive
    # when the light runs along it rather than at it.
    ST.light_ring(r - 0.28, h - 0.22, lib.glow('mer-graze', (1.0, 0.90, 0.72), 3.4), 0.18)
    ST.light_ring(r * 0.48, h - 0.60, lib.glow('mer-fill', (1.0, 0.92, 0.78), 1.2), 0.30)
