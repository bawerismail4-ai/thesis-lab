"""The Succinate pavilion: theory, writing and supervision.

A drum, like every wing, and the only one with no instruments in it. The
whole room is arranged around one thing - a model of sumatriptan succinate
standing lit on a dais in the middle, built from the same coordinates the
campus outside is laid out on. You walk round the molecule to get anywhere,
which is the point: everything in this building is downstream of it.

Reading and writing happen at the rim, facing out; supervision happens at the
long table; the library wraps the wall behind.
"""
import math

import furnish as F

R = 6.30
NAME = 'Succinate pavilion'
SUB = 'theory, writing and supervision'

# Standing just inside the door, off-centre, looking across the dais.
CAM = {'loc': (-1.85, -5.25, 1.76), 'look': (0.35, 0.30, 1.58), 'lens': 25.0}


def furnish(p, r, h, style):
    # ---- the middle: the molecule, lit, on a dais ------------------------
    F.plinth(p, 0, 0, r=1.70, h=0.28)
    F.molecule_sculpture(p, 0, 0, 1.38, span=3.15, lift=0.46, base_z=0.32)

    # ---- the library, wrapping the far wall ------------------------------
    # Not where the glazing is, in the styles that have glazing.
    F.curved_shelves(p, r, 2.30, 4.05, h=2.00, z0=0.46, rows=5)

    # ---- supervision: one long table, two chairs each side ---------------
    F.worktable(p, -2.95, 1.95, rz=-0.72, w=2.50, d=1.00)
    for t in (-0.62, 0.62):
        F.lounge(p, -2.95 + t * math.cos(-0.72) + 0.78 * math.sin(-0.72),
                 1.95 + t * math.sin(-0.72) - 0.78 * math.cos(-0.72), rz=-0.72 + math.pi)
        F.lounge(p, -2.95 + t * math.cos(-0.72) - 0.78 * math.sin(-0.72),
                 1.95 + t * math.sin(-0.72) + 0.78 * math.cos(-0.72), rz=-0.72)
    F.clutter(p, -2.95, 1.95, 0.78, rz=-0.72)

    # ---- writing, at the rim, facing out ---------------------------------
    for a in (-0.95, -0.30):
        F.worktable(p, (r - 1.05) * math.cos(a), (r - 1.05) * math.sin(a),
                    rz=a + math.pi / 2, w=1.70, d=0.78)
        F.lounge(p, (r - 1.95) * math.cos(a), (r - 1.95) * math.sin(a), rz=a)
    F.monitors(p, (r - 1.05) * math.cos(-0.95), (r - 1.05) * math.sin(-0.95),
               z=0.79, rz=-0.95 + math.pi / 2, n=1, w=0.66, h=0.38)

    # ---- the one readout, curved into the wall, not floating ------------
    F.data_panel(p, (r - 0.30) * math.cos(4.62), (r - 0.30) * math.sin(4.62), 1.02,
                 rz=4.62 + math.pi / 2, w=2.30, h=1.20, kind='curve', legs=False)

    # ---- the reading seat, and something growing -------------------------
    F.banquette(p, r, 5.10, 6.15)
    F.table(p, (r - 1.55) * math.cos(5.62), (r - 1.55) * math.sin(5.62), r=0.44, h=0.37)
    F.tree(p, (r - 0.95) * math.cos(2.08), (r - 0.95) * math.sin(2.08), h=2.30, seed=3)
    F.tree(p, (r - 0.90) * math.cos(5.72), (r - 0.90) * math.sin(5.72), h=1.95, seed=8)
