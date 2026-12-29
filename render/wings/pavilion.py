"""The Succinate pavilion: theory, writing and supervision.

A drum, like every wing, and the only one with no instruments in it. The room
is arranged around one thing - a model of sumatriptan succinate standing lit
on a dais in the middle, built from the same coordinates the campus outside
is laid out on. You walk round the molecule to get anywhere, which is the
point: everything in this building is downstream of it.

Laid out for someone TURNING ON THE SPOT, not for one camera. The first
version put every piece of furniture in one arc; it photographed well and a
third of the room was bare the moment you looked behind you. Going clockwise
from the east: the writing alcove, the console wall, the readout, the
library, the way in, the supervision table, and the reading seat.
"""
import math

import furnish as F

R = 6.30
NAME = 'Succinate pavilion'
SUB = 'theory, writing and supervision'

IN = 4.35          # the way in, and where you stand when you arrive

# Standing just inside the door, looking across the dais at the molecule.
CAM = {'loc': (-1.58, -4.48, 1.76), 'look': (0.30, 0.30, 1.52), 'lens': 25.0}

# Where you can stand. Each one costs six renders, so a room gets as many as
# it earns: the door, the molecule, and the supervision table.
# Two, and far apart. The first three all stood within a metre of the door
# and showed the same half of the room three times, which is three rooms'
# worth of rendering for one room's worth of view. These two are seven
# metres apart and share almost nothing: from the library you look across
# the molecule at the writing alcove, from the table you look back at the
# shelves.
EYES = {
    'library': (-3.78, 0.94, 1.62),      # in the library arc, by the shelves
    'supervision': (0.46, -2.20, 1.62),  # two metres back from the table
}


def at(a, inset):
    return (R - inset) * math.cos(a), (R - inset) * math.sin(a)


def furnish(p, r, h, style):
    # ---- the middle: the molecule, lit, on a dais ------------------------
    # Low enough to see over, and small enough to walk round.
    #
    # It was built 3.15 m across with its atoms centred at 1.38 m, which is
    # eye height: standing two metres from it you saw nothing of the room
    # but the molecule. A thing in the middle of a round room is seen from
    # every seat in it, so it has to sit below the eye line - the top atom
    # is now at about 1.40 m, and you look over it at whoever is opposite.
    F.plinth(p, 0, 0, r=1.38, h=0.28)
    F.molecule_sculpture(p, 0, 0, 1.00, span=2.20, lift=0.28, base_z=0.32)

    # ---- 0 to 45 deg: the writing alcove, facing out ---------------------
    for a in (0.22, 0.74):
        dx, dy = at(a, 1.00)
        cx, cy = at(a, 1.92)
        F.worktable(p, dx, dy, rz=a + math.pi / 2, w=1.75, d=0.80)
        F.lounge(p, cx, cy, rz=F.facing(cx, cy, dx, dy))
    F.monitors(p, *at(0.22, 1.00), z=0.79, rz=0.22 + math.pi / 2, n=1, w=0.66, h=0.38)
    F.clutter(p, *at(0.74, 1.02), 0.79, rz=0.74)
    F.wall_art(p, r, 0.48, z=1.74, w=1.30, h=0.92)

    # ---- 45 to 90 deg: the console wall ----------------------------------
    F.console(p, r, 1.16, w=2.30)
    F.wall_art(p, r, 1.16, z=1.86, w=1.70, h=1.15)
    F.floor_lamp(p, *at(1.45, 1.05))
    F.tree(p, *at(1.55, 0.95), h=2.30, seed=3)

    # ---- 90 to 126 deg: the readout --------------------------------------
    F.data_panel(p, *at(1.95, 0.30), 1.02, rz=1.95 + math.pi / 2,
                 w=2.30, h=1.24, kind='curve', legs=False)
    F.table(p, *at(2.08, 1.45), r=0.40, h=0.42)

    # ---- 126 to 226 deg: the library -------------------------------------
    F.curved_shelves(p, r, 2.32, 3.72, h=2.00, z0=0.46, rows=5)
    # The reading chair by the shelves looks back into the room, at the
    # lit molecule on its dais, which is the thing worth looking at.
    _rx, _ry = at(2.72, 1.55)
    F.lounge(p, _rx, _ry, rz=F.facing(_rx, _ry, 0.0, 0.0))
    F.floor_lamp(p, *at(2.52, 1.15))
    F.coffee_point(p, r, 3.95)

    # ---- 226 to 261 deg: the way in --------------------------------------
    F.portal(p, r, IN, w=2.00, h=2.42)
    F.noticeboard(p, r, IN - 0.52, z=1.56, w=1.40, h=0.95)

    # ---- 261 to 304 deg: supervision -------------------------------------
    SUP = 4.92
    sx, sy = at(SUP, 2.05)
    F.worktable(p, sx, sy, rz=SUP + math.pi / 2, w=2.45, d=1.00)
    for t in (-0.62, 0.62):
        ox, oy = t * math.cos(SUP + math.pi / 2), t * math.sin(SUP + math.pi / 2)
        nx, ny = 0.82 * math.cos(SUP), 0.82 * math.sin(SUP)
        # Two people across a table, each looking at the other.
        F.lounge(p, sx + ox - nx, sy + oy - ny,
                 rz=F.facing(sx + ox - nx, sy + oy - ny, sx + ox, sy + oy))
        F.lounge(p, sx + ox + nx, sy + oy + ny,
                 rz=F.facing(sx + ox + nx, sy + oy + ny, sx + ox, sy + oy))
    F.clutter(p, sx, sy, 0.78, rz=SUP)
    F.wall_art(p, r, SUP + 0.26, z=1.78, w=1.45, h=1.00)

    # ---- 304 to 360 deg: the reading seat --------------------------------
    F.banquette(p, r, 5.42, 6.22)
    F.table(p, *at(5.82, 1.50), r=0.46, h=0.38)
    F.tree(p, *at(5.52, 0.92), h=1.95, seed=8)
    F.floor_lamp(p, *at(6.12, 1.30))
