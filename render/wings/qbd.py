"""Quality by Design: the room where nothing is measured.

The only wing with no instruments at all. It is a thinking room - one round
table to argue across, a wall of boards carrying the risk assessment and the
design space, and enough light to read a printout at two in the morning.
The product is a decision, so the furniture is a table and a wall.
"""
import math

import furnish as F

R = 6.00
NAME = 'Quality by Design'
SUB = 'risk, factors and the design space'
CAM = {'loc': (-1.40, -4.90, 1.76), 'look': (0.55, 0.55, 1.50), 'lens': 25.0}

EYES = {
    # Two metres back from the table, so the table is in front of you and
    # the three boards are on the wall beyond it.
    'table': (0.64, -3.03, 1.62),
}


def furnish(p, r, h, style):
    # ---- the table you argue across -------------------------------------
    F.plinth(p, 0, 0, r=1.95, h=0.09, lit=False)
    F.worktable(p, 0, 0, rz=0.0, w=3.00, d=1.40, h=0.74)
    for t, a in ((-0.85, 0), (0.0, 0), (0.85, 0)):
        # Both rows look at the table in the middle, not out at the walls.
        F.lounge(p, t, -1.15, rz=F.facing(t, -1.15, t, 0.0))
        F.lounge(p, t, 1.15, rz=F.facing(t, 1.15, t, 0.0))
    F.clutter(p, -0.55, 0.05, 0.77, rz=0.1)
    F.clutter(p, 0.80, -0.10, 0.77, rz=-0.4, seed=5)

    # ---- the wall of boards ---------------------------------------------
    # Three readouts side by side: what matters, what drives it, and where
    # the safe region is. In the app these are the real risk table, the real
    # Pareto and the real design space.
    for a, kind, wdt in ((1.08, 'rows', 2.00), (1.78, 'bars', 2.20), (2.48, 'curve', 2.00)):
        F.data_panel(p, (r - 0.30) * math.cos(a), (r - 0.30) * math.sin(a), 1.02,
                     rz=a + math.pi / 2, w=wdt, h=1.26, kind=kind, legs=False)

    # ---- the reference wall ---------------------------------------------
    F.curved_shelves(p, r, 3.30, 4.55, h=1.90, z0=0.52, rows=4, seed=33)

    # ---- somewhere to sit and read --------------------------------------
    F.banquette(p, r, 4.95, 6.05)
    F.table(p, (r - 1.60) * math.cos(5.50), (r - 1.60) * math.sin(5.50), r=0.46, h=0.38)
    F.tree(p, (r - 0.95) * math.cos(0.30), (r - 0.95) * math.sin(0.30), h=2.15, seed=4)
    F.tree(p, (r - 0.95) * math.cos(3.00), (r - 0.95) * math.sin(3.00), h=1.85, seed=9)

    # ---- the parts of the room nobody photographs ------------------------
    # Added after the cube map showed what is behind you: a layout composed
    # for one camera leaves whole sectors of a round room bare. Everything
    # below stands in a sector the coverage check found empty.
    F.portal(p, r, 6.152, w=2.00, h=2.40)
    F.console(p, r, 0.654, w=2.10)
    F.wall_art(p, r, 0.654, z=1.80, w=1.50, h=1.05)
    F.noticeboard(p, r, 1.440, w=1.80, h=1.15)
    F.coffee_point(p, r, 4.843)
