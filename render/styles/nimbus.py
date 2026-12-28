"""Nimbus: the whole ceiling is the light, and the room floats under it.

A single luminous dome overhead with no fitting anywhere in it, so every
shadow in the room is soft and nothing glares. Under it the walls go dark -
deep bronze-grey silk in tall bays between polished bronze fins - and a
continuous slot of light at the foot of the wall lifts the floor away from
it, so the whole drum appears to hover.

The first version of this had pale walls, and a pale room under a pale
ceiling is not calm, it is a beige office with nothing in it. The calm has
to come from the absence of a light SOURCE, not the absence of contrast.
"""
import math

import lib
import style as ST

HEIGHT = 3.90
TITLE = 'Nimbus'
EXPOSURE = -0.90   # measured: 0.58 gave mean 124 and no contrast at all
AMBIENT = 0.010


def palette(p):
    p['floor'] = lib.stone('nim-floor', (0.085, 0.082, 0.080), 0.26, bump=0.06)
    p['rug'] = lib.matte('rug-smoke', (0.145, 0.140, 0.136), 0.94)
    p['wall'] = lib.matte('silk-bronze', (0.135, 0.125, 0.115), 0.86)
    p['ceil'] = lib.matte('nim-ceil', (0.105, 0.102, 0.100), 0.84)
    p['accent'] = lib.metal('bronze-polish', (0.72, 0.55, 0.32), 0.17)
    p['uph'] = lib.matte('uph-smoke', (0.195, 0.185, 0.175), 0.90)
    p['seat'] = lib.matte('seat-smoke', (0.115, 0.110, 0.105), 0.84)
    return p


def envelope(p, r, h):
    # No ceiling disc: the ceiling IS the light. A shallow luminous dome,
    # bright enough to be the only source worth counting.
    lib.ball('canopy-dome', r - 0.14, (0, 0, h - 0.06 - (r - 0.14) * 0.74),
             # 0.42, not 2.6: this dome is six metres across, and the whole
             # room is lit by it. At 2.6 it clipped to white and dragged the
             # floor up with it. Area up, strength down, exposure makes up
             # the difference.
             lib.glow('nim-dome', (1.0, 0.955, 0.90), 0.42), subdiv=4, squash=0.17)
    lib.cyl('canopy-cap', r - 0.14, 0.04, (0, 0, h - 0.04),
            lib.glow('nim-cap', (1.0, 0.96, 0.91), 0.38), verts_n=80)
    # A heavy bronze ring where the dome meets the wall: the one hard edge.
    ST.arc('canopy-rim', r - 0.14, 0.0, math.tau, h - 0.30, h - 0.05, p['accent'],
           thick=0.10, seg=150)

    # Dark silk bays between polished bronze fins, which are the only thing
    # in the room that catches the dome and throws it back.
    n = 18
    span = math.tau / n
    for i in range(n):
        a0 = span * i
        ST.arc('bay', r + 0.06, a0 + 0.030, a0 + span - 0.030, 0.22, h - 0.30,
               p['wall'], thick=0.13, seg=8)
        a = a0 + span - 0.015
        x, y = (r - 0.05) * math.cos(a), (r - 0.05) * math.sin(a)
        lib.box('fin', x, y, (h - 0.52) / 2 + 0.22, 0.13, 0.038, h - 0.52,
                p['accent'], rz=a, bevel=0.006)

    # The floor slot. The wall stops 220 mm up and light comes out of the
    # gap, which is what makes the drum look as if it is resting on nothing.
    ST.arc('float', r - 0.12, 0.0, math.tau, 0.055, 0.175,
           lib.glow('nim-float', (1.0, 0.88, 0.66), 2.6), thick=0.05, seg=150)
    ST.arc('float-lip', r + 0.02, 0.0, math.tau, 0.175, 0.235, p['accent'],
           thick=0.09, seg=150)


def hero(p, r, h):
    # Deliberately nothing hanging. The dome is the hero, and putting a
    # fitting under it would undo the only idea this language has.
    return


def fill(p, r, h):
    # One low graze so the floor keeps its texture under all that soft light.
    ST.light_ring(r - 0.60, 0.13, lib.glow('nim-graze', (1.0, 0.92, 0.80), 0.55), 0.16)
