"""The stability suite: a year of someone's life, in cabinets.

Nothing happens quickly here. The drum is lined with chambers, each at its
own condition, each holding the same batches at different ages. The only
bench is the one a pull is tested on the morning it comes out, and the only
decision is whether the trend is still going where it was going last time.
"""
import math

import benchkit as B
import furnish as F
import kit
import lib

R = 6.50
NAME = 'Stability study'
SUB = 'the same batches, at four conditions, over a year'
CAM = {'loc': (-1.45, -5.30, 1.76), 'look': (0.55, 0.70, 1.40), 'lens': 25.0}

EYES = {
    # Between the long-term bank and the accelerated one, where all four
    # conditions are within one turn of the head.
    'chambers': (-3.70, 1.53, 1.62),
}


def furnish(p, r, h, style):
    # ---- the conditions, each its own colour of set-point ---------------
    # Long term, intermediate, accelerated, refrigerated. Reading the room
    # from the door should tell you what is running.
    B.chamber_bank(p, r, 0.75, 1.95, n=3, w=1.05, h=2.10, lit=(0.40, 0.85, 0.50))
    B.chamber_bank(p, r, 2.15, 3.35, n=3, w=1.05, h=2.10, lit=(0.95, 0.72, 0.25))
    B.chamber_bank(p, r, 3.55, 4.55, n=2, w=1.10, h=2.10, lit=(0.95, 0.40, 0.30))
    B.chamber_bank(p, r, 4.80, 5.55, n=2, w=1.05, h=2.10, lit=(0.35, 0.72, 1.0))

    # ---- the photostability cabinet, which is its own thing -------------
    px, py = B.at(r, 6.00, 0.52)
    lib.box('photo-cab', px, py, 1.05, 0.80, 1.10, 2.10, p['inst'], rz=6.00, bevel=0.012)
    dx, dy = B.at(r, 6.00, 0.14)
    lib.box('photo-door', dx, dy, 1.14, 0.05, 0.94, 1.60,
            lib.glazing('cab-glass', (0.72, 0.78, 0.80), 0.04), rz=6.00, bevel=0.0)
    for k in range(3):
        lib.box('photo-lamp', px, py, 0.60 + k * 0.62, 0.60, 0.05, 0.05,
                lib.glow('uvlamp', (0.78, 0.80, 1.0), 9.0), rz=6.00, bevel=0.0)
    lib.box('photo-set', dx, dy, 2.00, 0.04, 0.52, 0.14, p['dark'], rz=6.00, bevel=0.006)

    # ---- the pull bench: where a sample is tested the day it comes out --
    B.island(p, 0.10, 0.15, rad=1.70)
    kit.ph_meter(p, -0.55, 0.70, z=B.BH, rz=2.3)
    kit.uv_vis(p, 0.55, 0.55, z=B.BH, rz=-0.9)
    kit.balance(p, 0.65, -0.45, z=B.BH, rz=-2.0)
    kit.glassware(p, -0.60, -0.40, z=B.BH, n=4)
    # The pull laid out in order: time zero on the left, today on the right.
    for i in range(7):
        t = -0.78 + 1.56 * i / 6
        lib.cyl('pull', 0.022, 0.085, (t * 0.92 + 0.10, -0.95, B.BH + 0.043),
                p['amber'], verts_n=14)
        lib.cyl('pull-cap', 0.023, 0.016, (t * 0.92 + 0.10, -0.95, B.BH + 0.093),
                p['cobalt'], verts_n=12)
    kit.stool(p, -1.55, -1.60, rz=0.7)
    kit.stool(p, 1.70, -1.35, rz=-0.6)
    kit.waste(p, *B.at(r, 0.35, 1.05))

    # ---- the trend, which is the only thing anyone wants to see ---------
    F.data_panel(p, (r - 0.30) * math.cos(0.28), (r - 0.30) * math.sin(0.28), 1.18,
                 rz=0.28 + math.pi / 2, w=2.20, h=1.10, kind='curve', legs=False)

    # ---- the parts of the room nobody photographs ------------------------
    # Added after the cube map showed what is behind you: a layout composed
    # for one camera leaves whole sectors of a round room bare. Everything
    # below stands in a sector the coverage check found empty.
    F.portal(p, r, 0.654, w=2.00, h=2.40)
    F.lockers(p, r, 1.838, 2.088)
    F.noticeboard(p, r, 3.534, w=1.80, h=1.20)
    F.console(p, r, 4.058, w=2.00)
    F.safety_station(p, r, 4.581)
    F.coffee_point(p, r, 5.629)
    F.lockers(p, r, 6.027, 6.277)
