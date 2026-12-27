"""Cryo: frosted glass, blue-white light, a room that looks cold.

Built for the wing that keeps things at four degrees. The wall is a double
skin - sandblasted glass in front of a lit cavity - so the whole drum glows
evenly and casts almost no shadow, the way a cold store does. The only warm
thing in the room is whatever you bring into it.
"""
import math

import lib
import style as ST

HEIGHT = 3.85
TITLE = 'Cryo'
EXPOSURE = 0.20
AMBIENT = 0.010


def _frosted(name='cryo-frost'):
    """Sandblasted glass: it transmits, but it scatters everything."""
    m = lib.matte(name, (0.80, 0.86, 0.92), 0.62)
    return m


def palette(p):
    p['floor'] = lib.stone('cryo-floor', (0.165, 0.185, 0.215), 0.30, bump=0.06)
    p['rug'] = lib.matte('rug-ice', (0.26, 0.30, 0.35), 0.92)
    p['wall'] = _frosted()
    p['ceil'] = lib.matte('cryo-ceil', (0.40, 0.45, 0.52), 0.70)
    p['accent'] = lib.metal('steel-cold', (0.58, 0.62, 0.68), 0.22)
    p['uph'] = lib.matte('uph-ice', (0.34, 0.39, 0.46), 0.86)
    p['seat'] = lib.matte('seat-steel', (0.20, 0.235, 0.29), 0.74)
    return p


def envelope(p, r, h):
    # The lit cavity, then the frosted skin in front of it. Order matters:
    # the glow has to be behind the glass or the glass is just a white wall.
    ST.light_ring(r + 0.16, h / 2, lib.glow('cryo-cavity', (0.72, 0.86, 1.0), 1.5), h)
    ST.arc('skin', r + 0.02, 0.0, math.tau, 0.08, h - 0.08, p['wall'],
           thick=0.045, seg=168)

    # Steel mullions at close centres: the frosted wall needs a rhythm or it
    # reads as fog rather than as a built thing.
    for i in range(36):
        a = math.tau * i / 36
        lib.box('mull', (r - 0.02) * math.cos(a), (r - 0.02) * math.sin(a),
                h / 2, 0.06, 0.035, h - 0.10, p['accent'], rz=a, bevel=0.004)
    ST.arc('head', r - 0.02, 0.0, math.tau, h - 0.14, h - 0.04, p['accent'],
           thick=0.09, seg=140)
    ST.arc('cill', r - 0.02, 0.0, math.tau, 0.0, 0.16, p['accent'], thick=0.09, seg=140)
    ST.ceiling_disc(p, r, h)


def hero(p, r, h):
    # A flat disc of light, edge-lit, hung low on four steel rods. It is the
    # ceiling of a cold cabinet, scaled up and made deliberate.
    rad = r * 0.34
    z = h - 1.05
    lib.cyl('disc', rad, 0.075, (0, 0, z), p['wall'], verts_n=72)
    ST.light_ring(rad - 0.03, z, lib.glow('disc-edge', (0.78, 0.90, 1.0), 9.0), 0.055)
    lib.cyl('disc-face', rad - 0.10, 0.02, (0, 0, z - 0.055),
            lib.glow('disc-face', (0.80, 0.90, 1.0), 2.2), verts_n=64)
    for i in range(4):
        a = math.tau * i / 4 + 0.4
        lib.cyl('rod', 0.009, h - z, ((rad - 0.25) * math.cos(a),
                                      (rad - 0.25) * math.sin(a), z + (h - z) / 2),
                p['accent'], verts_n=8)


def fill(p, r, h):
    # Almost none needed: the wall is the light. One cold ring overhead
    # stops the middle of the room going flat.
    ST.light_ring(r * 0.56, h - 0.22, lib.glow('cryo-fill', (0.84, 0.92, 1.0), 1.4), 0.30)
