"""Basalt: dark volcanic stone, bronze inlay, light in narrow vertical slots.

The heaviest language on the campus and the only one that is not trying to
be transparent. The wall is one continuous dark stone drum, split at long
intervals by slots of light so thin they read as cracks in it. Luxury here
is mass: the room feels cut out of something rather than built up from
nothing, which suits the wing where everything arrives and is locked away.
"""
import math

import lib
import style as ST

HEIGHT = 4.25
TITLE = 'Basalt'
EXPOSURE = 0.05
AMBIENT = 0.006


def palette(p):
    p['floor'] = lib.stone('basalt-floor', (0.065, 0.068, 0.075), 0.42, bump=0.35)
    p['rug'] = lib.matte('rug-ash', (0.11, 0.115, 0.125), 0.93)
    p['wall'] = lib.stone('basalt-wall', (0.085, 0.088, 0.095), 0.56, bump=0.8)
    p['ceil'] = lib.matte('basalt-ceil', (0.055, 0.058, 0.065), 0.80)
    p['accent'] = lib.metal('bronze-dark', (0.46, 0.30, 0.155), 0.26)
    p['uph'] = lib.matte('uph-char', (0.115, 0.118, 0.13), 0.88)
    p['seat'] = lib.matte('seat-char', (0.085, 0.088, 0.10), 0.80)
    return p


def envelope(p, r, h):
    # One unbroken stone drum. No glazing at all: this wing has nothing to
    # look at outside and everything to protect inside.
    ST.arc('wall', r + 0.07, 0.0, math.tau, 0.0, h, p['wall'], thick=0.16, seg=160)
    ST.ceiling_disc(p, r, h)

    # The slots. Thin, full height, and the only daylight-coloured thing in
    # the room - which is what makes the stone read as stone and not paint.
    slot = lib.glow('basalt-slot', (1.0, 0.86, 0.60), 5.5)
    for i in range(9):
        a = math.tau * i / 9 + 0.21
        x, y = (r - 0.05) * math.cos(a), (r - 0.05) * math.sin(a)
        lib.box('slot', x, y, h / 2 + 0.10, 0.045, 0.075, h - 0.55, slot, rz=a, bevel=0.0)
        # A bronze reveal either side, so the slot has an edge to catch.
        for t in (-0.105, 0.105):
            lib.box('slot-reveal', x - t * math.sin(a), y + t * math.cos(a),
                    h / 2 + 0.10, 0.07, 0.035, h - 0.55, p['accent'], rz=a, bevel=0.006)

    # A single bronze band at door-head height, right round the room: the
    # one horizontal in a language made entirely of verticals.
    ST.arc('band', r - 0.02, 0.0, math.tau, 2.22, 2.30, p['accent'], thick=0.05, seg=140)
    # Skirting, so the wall meets the floor rather than merging with it.
    ST.arc('skirt', r - 0.02, 0.0, math.tau, 0.0, 0.14, p['accent'], thick=0.05, seg=140)


def hero(p, r, h):
    # A ring of bronze blades hung on edge, lit from within. Dark from most
    # angles, bright when one lines up with you - the same trick as a
    # lighthouse, which is the right idea for a store room.
    n = 26
    rad = r * 0.40
    for i in range(n):
        a = math.tau * i / n
        x, y = rad * math.cos(a), rad * math.sin(a)
        lib.box('blade', x, y, h - 1.22, 0.30, 0.022, 0.46, p['accent'],
                rz=a + math.pi / 2, bevel=0.004)
    ST.light_ring(rad, h - 1.22, lib.glow('blade-core', (1.0, 0.84, 0.56), 7.0), 0.055)
    for a in (0.5, 2.6, 4.7):
        lib.cyl('rod', 0.007, 1.10, (rad * math.cos(a), rad * math.sin(a), h - 0.66),
                p['accent'], verts_n=8)


def fill(p, r, h):
    # Washing the ceiling from a hidden ring, plus a low ring that grazes
    # the floor. Nothing in between, so the stone keeps its depth.
    ST.light_ring(r * 0.50, h - 0.30, lib.glow('basalt-up', (1.0, 0.90, 0.72), 2.6), 0.30)
    ST.light_ring(r - 0.62, 0.11, lib.glow('basalt-graze', (1.0, 0.88, 0.68), 1.5), 0.16)
