"""Mercury: a rippled liquid-metal ceiling over a still dark room.

The ceiling is not flat. It is a field of shallow concentric swells in
polished steel, like the surface of a liquid caught a second after
something was dropped into it, and because it is polished it carries a
distorted reflection of everything below. The walls are plain dark steel
and stay out of the way entirely.

Every other language puts its idea on the wall. This one puts it overhead,
which is also the only part of a round room you can see all of at once.
"""
import math

import lib
import style as ST

HEIGHT = 4.20
TITLE = 'Mercury'
EXPOSURE = 0.44
AMBIENT = 0.008


def palette(p):
    p['floor'] = lib.stone('merc-floor', (0.072, 0.076, 0.086), 0.22, bump=0.05)
    p['rug'] = lib.matte('rug-pewter', (0.125, 0.130, 0.142), 0.93)
    p['wall'] = lib.metal('steel-flat', (0.195, 0.205, 0.225), 0.34)
    p['ceil'] = lib.metal('merc-ceil', (0.60, 0.625, 0.66), 0.075)
    p['accent'] = lib.metal('steel-pale', (0.70, 0.72, 0.75), 0.17)
    p['uph'] = lib.matte('uph-pewter', (0.185, 0.195, 0.215), 0.88)
    p['seat'] = lib.matte('seat-pewter', (0.105, 0.112, 0.125), 0.82)
    return p


def envelope(p, r, h):
    ST.arc('wall', r + 0.07, 0.0, math.tau, 0.0, h, p['wall'], thick=0.16, seg=150)

    # The ripple: concentric rings at alternating heights, polished, so the
    # ceiling has a wave in it rather than a pattern printed on it.
    rings = 13
    for k in range(rings):
        rad = r * (0.97 - 0.072 * k)
        if rad < 0.18:
            break
        swell = 0.055 * math.cos(k * 1.05)
        ST.arc('ripple', rad, 0.0, math.tau, h - 0.14 + swell, h - 0.02 + swell,
               p['ceil'], thick=r * 0.075, seg=120)
    lib.cyl('ripple-eye', 0.22, 0.10, (0, 0, h - 0.06), p['ceil'], verts_n=40)

    # Light from a hidden cove at the wall head, thrown UP into the ripple:
    # the ceiling is a mirror, so lighting it directly would only show the
    # lamps. All of this room's light arrives by reflection.
    ST.arc('cove', r - 0.26, 0.0, math.tau, h - 0.52, h - 0.44,
           lib.glow('merc-cove', (0.97, 0.98, 1.0), 4.0), thick=0.07, seg=140)
    ST.arc('cove-lip', r - 0.16, 0.0, math.tau, h - 0.56, h - 0.40, p['accent'],
           thick=0.10, seg=140)

    ST.arc('band', r - 0.02, 0.0, math.tau, 2.10, 2.18, p['accent'], thick=0.06, seg=140)
    ST.arc('skirt', r - 0.02, 0.0, math.tau, 0.0, 0.13, p['accent'], thick=0.07, seg=140)


def hero(p, r, h):
    # A low pool of light on a steel plinth: the drop that made the ripple.
    lib.cyl('plinth', 0.52, 0.26, (0, 0, 0.13), p['accent'], verts_n=44, bevel=0.015)
    lib.cyl('pool', 0.46, 0.035, (0, 0, 0.28),
            lib.glow('merc-pool', (0.94, 0.97, 1.0), 5.5), verts_n=44)
    lib.ball('drop', 0.115, (0, 0, h - 1.55), p['accent'], subdiv=3)
    lib.cyl('thread', 0.004, h - 1.55, (0, 0, (h - 1.55) / 2 + 0.78),
            p['accent'], verts_n=6)


def fill(p, r, h):
    ST.light_ring(r - 0.58, 0.11, lib.glow('merc-graze', (0.96, 0.98, 1.0), 1.0), 0.16)
