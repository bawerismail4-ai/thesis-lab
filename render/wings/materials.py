"""Materials and inventory: everything before the work starts.

What arrives, what it says on the certificate, where it is kept and whether
it is still in date. A drum lined with racking, a cold chain on one side, a
quarantine bay nobody may open, and one desk where a delivery is checked in
against its paperwork before it is allowed to become an ingredient.
"""
import math

import benchkit as B
import furnish as F
import kit

R = 6.60
NAME = 'Materials and inventory'
SUB = 'what arrives, and what it is'
CAM = {'loc': (-1.55, -5.35, 1.74), 'look': (0.60, 0.70, 1.45), 'lens': 25.0}

EYES = {
    # In the walkway facing goods-in, with the chamber bank on your right.
    'store': (-0.45, 2.97, 1.62),
}


def furnish(p, r, h, style):
    # ---- goods-in: the desk a delivery is checked at --------------------
    B.run(p, r, 1.00, 2.30)
    B.services(p, r, 1.00, 2.30, z=1.32)
    B.overhead(p, r, 1.70, 2.30)
    B.instrument_at(kit.balance, p, r, 1.22, B.BD + 0.08)
    B.instrument_at(kit.ph_meter, p, r, 1.52, B.BD + 0.10)
    B.instrument_at(kit.glassware, p, r, 1.86, B.BD + 0.14, n=5)
    B.instrument_at(kit.reagents, p, r, 2.14, B.BD + 0.16, n=5)
    B.stools(p, r, 1.10, 1.70, n=2, inset=B.BD + 0.60)

    # ---- the cold chain -------------------------------------------------
    B.chamber_bank(p, r, 2.70, 3.95, n=3, w=1.05, h=2.05, lit=(0.35, 0.72, 1.0))

    # ---- open racking: drums, sacks, boxes ------------------------------
    F.curved_shelves(p, r, 4.25, 5.65, h=2.25, z0=0.30, rows=5, seed=21)

    # ---- quarantine: a cage you can see into and not open ---------------
    B.fume_bay(p, r, 0.35, w=1.70, depth=0.80, h=2.30)

    # ---- the middle: a bench to lay a delivery out on -------------------
    B.island(p, 0.15, 0.25, rad=1.55)
    kit.glassware(p, -0.35, 0.60, z=B.BH, n=4)
    kit.reagents(p, 0.55, 0.05, z=B.BH, n=6)
    kit.reagents(p, 0.10, -0.55, z=B.BH, n=4, amber=False)
    F.clutter(p, 0.70, 0.75, B.BH, rz=0.6)
    kit.waste(p, 2.10, -2.60)
    kit.stool(p, -1.15, -1.70, rz=0.7)

    # ---- the one readout: what is in date and what is not ---------------
    F.data_panel(p, (r - 0.30) * math.cos(5.95), (r - 0.30) * math.sin(5.95), 1.14,
                 rz=5.95 + math.pi / 2, w=2.10, h=1.05, kind='rows', legs=False)
    F.tree(p, (r - 1.00) * math.cos(0.72), (r - 1.00) * math.sin(0.72), h=1.90, seed=12)

    # ---- the parts of the room nobody photographs ------------------------
    # Added after the cube map showed what is behind you: a layout composed
    # for one camera leaves whole sectors of a round room bare. Everything
    # below stands in a sector the coverage check found empty.
    F.portal(p, r, 4.058, w=2.05, h=2.45)
    F.lockers(p, r, 0.006, 0.256)
    F.safety_station(p, r, 2.487)
    F.noticeboard(p, r, 3.534)
