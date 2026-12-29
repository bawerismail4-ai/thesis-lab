"""Preformulation, room two: the instrument room.

The wet bench next door is where a batch is made - weighed, hydrated,
gelled, sprayed. This room is where it is measured, and the two do not mix.
Powder, water and solvent belong at a bench with a sink; a DSC, an FTIR and
a rheometer belong somewhere still, dry and temperature-stable, with the
samples brought to them. Keeping them apart is not decoration: it is why
the balance reads the same on Tuesday as it did on Monday.

Same design language as the wet bench, because it is the same wing. Going
clockwise from the east: sample reception and the analytical balance, the
thermal bench (DSC and the oven), the spectroscopy bench (FTIR and UV),
rheology on its own slab, microscopy, the cold and stability stores, and
the write-up desk where the numbers leave the room.
"""
import math

import benchkit as B
import furnish as F
import kit
import lib

R = 6.40
NAME = 'Preformulation instruments'
SUB = 'where a sample is measured, not made'

# Standing between the thermal bench and the rheometer slab, which is the
# one spot that sees most of the room without the island in the way.
CAM = {'loc': (-1.05, -3.70, 1.58), 'look': (0.55, 1.10, 1.20), 'lens': 28.0}


def furnish(p, r, h, style):
    # ---- sample reception, and the balance that everything starts on ----
    # On its own slab against the solid wall. An analytical balance next to
    # a door or a fan column reads the draught, not the sample.
    B.run(p, r, 0.30, 1.45)
    B.services(p, r, 0.30, 1.45, z=1.30)
    B.overhead(p, r, 0.30, 1.00)
    B.instrument_at(kit.balance, p, r, 0.62, B.BD + 0.06)
    B.instrument_at(kit.balance, p, r, 0.95, B.BD + 0.06)
    B.instrument_at(kit.ph_meter, p, r, 1.26, B.BD + 0.10)
    B.dress(p, r, 0.33, 1.42, seed=31)

    # ---- thermal: the DSC, and the oven that dries what goes in it ------
    B.run(p, r, 1.75, 2.95)
    B.services(p, r, 1.75, 2.95, z=1.30)
    B.instrument_at(kit.oven, p, r, 1.95, B.BD + 0.02)
    B.instrument_at(kit.water_bath, p, r, 2.28, B.BD + 0.04)
    # The DSC itself: a squat case with a lid and a gas line, standing on
    # the bench with its chiller underneath.
    dx, dy = B.at(r, 2.62, B.BD + 0.04)
    lib.box('dsc', dx, dy, B.BH + 0.17, 0.46, 0.42, 0.34, p['inst'], rz=2.62, bevel=0.014)
    lib.cyl('dsc-lid', 0.085, 0.07, (dx, dy, B.BH + 0.37), p['steel'], verts_n=18)
    lib.box('dsc-ui', dx + 0.19 * math.sin(2.62), dy - 0.19 * math.cos(2.62),
            B.BH + 0.22, 0.20, 0.012, 0.13, p['screen'], rz=2.62, bevel=0.0)
    lib.box('dsc-chill', dx, dy, 0.30, 0.42, 0.42, 0.40, p['dark'], rz=2.62, bevel=0.012)
    kit.cylinders(p, *B.at(r, 2.90, 0.34), rz=2.90 + math.pi / 2, n=2, gas='nitrogen')
    B.dress(p, r, 1.78, 2.60, seed=32)
    B.shelf_run(p, r, 1.80, 2.90, z=1.62, rows=2, seed=33)

    # ---- spectroscopy: FTIR and the UV, which share a dark bench --------
    B.run(p, r, 3.25, 4.40)
    B.services(p, r, 3.25, 4.40, z=1.30)
    B.instrument_at(kit.uv_vis, p, r, 3.52, B.BD + 0.04)
    # FTIR: a long low case with a sample compartment lid raised.
    fx, fy = B.at(r, 3.92, B.BD + 0.04)
    lib.box('ftir', fx, fy, B.BH + 0.15, 0.68, 0.44, 0.30, p['inst'], rz=3.92, bevel=0.014)
    lib.box('ftir-lid', fx - 0.10 * math.cos(3.92), fy - 0.10 * math.sin(3.92),
            B.BH + 0.34, 0.26, 0.30, 0.04, p['dark'], rz=3.92, bevel=0.008)
    lib.box('ftir-ui', fx + 0.21 * math.sin(3.92), fy - 0.21 * math.cos(3.92),
            B.BH + 0.19, 0.24, 0.012, 0.14, p['screen'], rz=3.92, bevel=0.0)
    lib.cyl('ftir-dry', 0.10, 0.28, (fx + 0.38 * math.cos(3.92), fy + 0.38 * math.sin(3.92),
                                     B.BH + 0.14), p['amber'], verts_n=16)
    B.instrument_at(kit.sonicator, p, r, 4.22, B.BD + 0.08)
    F.monitors(p, *B.at(r, 3.72, B.BD + 0.30), z=B.BH + 0.02, rz=3.72 + math.pi, n=2)
    B.dress(p, r, 3.28, 4.37, seed=34)
    B.stools(p, r, 3.40, 4.30, n=2, inset=B.BD + 0.62)

    # ---- rheology, on a slab of its own ---------------------------------
    # Off the bench run and on a mass block, because a rheometer measures
    # forces small enough that somebody closing a drawer shows up in the data.
    rx, ry = B.at(r, 4.85, 1.45)
    lib.box('slab', rx, ry, 0.33, 1.25, 1.00, 0.66, p['dark'], rz=4.85, bevel=0.02)
    lib.box('slab-top', rx, ry, 0.70, 1.30, 1.05, 0.08, p['top'], rz=4.85, bevel=0.012)
    kit.rheometer(p, rx, ry, z=0.74, rz=4.85 + math.pi)
    kit.chair(p, *B.at(r, 4.85, 2.70), rz=4.85)
    F.data_panel(p, *B.at(r, 4.62, 0.26), 1.42, rz=4.62 + math.pi / 2,
                 w=2.10, h=1.10, kind='curve', legs=False)
    # The wall this stands on is the one you face when you come in, and
    # above the panel it was two metres of bare plaster. Storage, a notice
    # and a run of reference shelving: all of it is what is actually on a
    # laboratory wall, and none of it is decoration.
    B.shelf_run(p, r, 4.86, 5.12, z=1.46, rows=3, seed=40)
    F.wall_art(p, r, 4.34, z=1.70, w=1.20, h=0.85)
    kit.spill_kit(p, *B.at(r, 4.44, 0.32), rz=4.44 + math.pi / 2)

    # ---- microscopy, in the dark arc ------------------------------------
    B.run(p, r, 5.15, 5.80, cupboards=True)
    B.instrument_at(kit.microscope, p, r, 5.35, B.BD + 0.06)
    B.instrument_at(kit.centrifuge, p, r, 5.66, B.BD + 0.06)
    F.monitors(p, *B.at(r, 5.50, B.BD + 0.34), z=B.BH + 0.02, rz=5.50 + math.pi, n=1, w=0.62)
    B.dress(p, r, 5.18, 5.77, seed=35)
    B.stools(p, r, 5.25, 5.70, n=2, inset=B.BD + 0.62)

    # ---- the stores: cold, and the stability chambers -------------------
    kit.cold_store(p, *B.at(r, 6.05, 0.40), rz=6.05 + math.pi / 2, h=1.90)
    B.chamber_bank(p, r, 0.00 - 0.18, 0.00 + 0.18, n=2, w=0.95, h=2.00)

    # ---- the middle: sample trays, and where the work is written up -----
    # A long island of trays - every sample in the wing passes across it on
    # its way from the wet bench to an instrument and back.
    F.worktable(p, 0.0, 0.55, rz=0.0, w=2.60, d=1.05)
    for i in range(8):
        a = math.tau * i / 8
        tx, ty = 0.92 * math.cos(a), 0.55 + 0.38 * math.sin(a)
        lib.box('tray', tx, ty, 0.78, 0.26, 0.18, 0.035, p['cobalt'], rz=a, bevel=0.006)
        for k in range(3):
            lib.cyl('vial', 0.013, 0.048,
                    (tx + (k - 1) * 0.055, ty, 0.82), p['glass'], verts_n=10)
    kit.glassware(p, -1.05, 0.55, z=0.75, n=4)
    kit.pipette_stand(p, 1.05, 0.55, z=0.75)

    # The write-up desk, over by sample reception. It started in the middle
    # of the south floor, a metre and a half in front of where you stand
    # when you walk in, and it filled a third of the view with the back of
    # a monitor. A desk belongs at the edge of a room you work across.
    F.worktable(p, 2.55, 0.35, rz=math.pi, w=2.20, d=0.90)
    F.monitors(p, 2.55, 0.35, z=0.79, rz=math.pi, n=2, w=0.58, h=0.36)
    kit.chair(p, 1.60, 0.35, rz=0.0)
    kit.chair(p, 1.62, -0.55, rz=0.2)

    # ---- the movable half, and the parts nobody photographs -------------
    kit.trolley(p, *B.at(r, 1.58, 2.10), rz=1.58 + math.pi / 2, seed=36)
    kit.trolley(p, *B.at(r, 3.08, 2.25), rz=3.08 - 0.3, seed=37, loaded=False)
    kit.bins(p, *B.at(r, 1.60, 0.58), rz=1.60 + math.pi / 2, seed=38)
    kit.bins(p, *B.at(r, 4.98, 0.58), rz=4.98 + math.pi / 2, seed=39)
    kit.step_stool(p, *B.at(r, 2.98, 2.40), rz=2.1)
    kit.spill_kit(p, *B.at(r, 3.10, 0.30), rz=3.10 + math.pi / 2)
    kit.safety(p, *B.at(r, 1.48, 0.42), rz=1.48)
    kit.notice_board(p, *B.at(r, 5.95, 0.26), z=1.58, rz=5.95 + math.pi / 2)
    F.portal(p, r, 4.52, w=2.00, h=2.42)
    F.lockers(p, r, 0.42, 0.70)

    # The floor bay, as next door: thirteen metres of one colour flattens
    # a drum however much is standing on it.
    lib.cyl('bay', 2.30, 0.004, (0, 0, 0.006), p['dark'], verts_n=72)
    lib.ring('bay-edge', 96, 2.30, 2.38, 0.004, 0.012, p['yellow'])
