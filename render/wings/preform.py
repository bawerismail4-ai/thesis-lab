"""Preformulation: the ladders, the gelation screen and the spray rig.

The busiest wing, because this is where most of the hands-on work happens.
Laid out the way a batch moves rather than the way a catalogue groups things:
weighing and pH at one arc, hydration at the next, gelation and rheology
beyond that, and the spray rig last, where it has room and a splash tray.
"""
import math

import benchkit as B
import furnish as F
import kit
import lib

R = 6.80
NAME = 'Preformulation'
SUB = 'ladders, gelation and sprayability'
CAM = {'loc': (-1.30, -3.95, 1.56), 'look': (0.35, 0.95, 1.18), 'lens': 29.0}


def furnish(p, r, h, style):
    # ---- weighing and pH, where a batch begins --------------------------
    B.run(p, r, 0.85, 2.15)
    B.services(p, r, 0.85, 2.15, z=1.30)
    B.overhead(p, r, 1.55, 2.15)
    B.instrument_at(kit.balance, p, r, 1.05, B.BD + 0.08)
    B.instrument_at(kit.ph_meter, p, r, 1.40, B.BD + 0.10)
    B.instrument_at(kit.microscope, p, r, 1.74, B.BD + 0.06)
    B.instrument_at(kit.oven, p, r, 2.02, B.BD + 0.02)
    B.dress(p, r, 0.88, 2.12, seed=11)

    # ---- hydration: stirrers, the 34 C bath, the sonicator --------------
    B.run(p, r, 2.45, 3.75)
    B.services(p, r, 2.45, 3.75, z=1.30)
    B.instrument_at(kit.stirrer, p, r, 2.62, B.BD + 0.08, ml=400)
    B.instrument_at(kit.stirrer, p, r, 2.92, B.BD + 0.08, ml=250)
    B.instrument_at(kit.water_bath, p, r, 3.26, B.BD + 0.04)
    B.instrument_at(kit.sonicator, p, r, 3.58, B.BD + 0.08)
    B.dress(p, r, 2.48, 3.72, seed=12)
    B.shelf_run(p, r, 2.50, 3.70, z=1.60, rows=2, seed=13)

    # ---- judging it: rheology and the gelation screen -------------------
    B.run(p, r, 4.05, 5.15)
    B.instrument_at(kit.rheometer, p, r, 4.30, B.BD + 0.02)
    B.instrument_at(kit.centrifuge, p, r, 4.72, B.BD + 0.06)
    B.instrument_at(kit.glassware, p, r, 5.02, B.BD + 0.14, n=6)
    B.dress(p, r, 4.08, 5.12, seed=14)
    B.shelf_run(p, r, 4.10, 5.10, z=1.60, rows=2, seed=15)
    B.stools(p, r, 2.55, 3.70, n=3, inset=B.BD + 0.62)
    B.stools(p, r, 1.00, 1.90, n=2, inset=B.BD + 0.62)

    # ---- the fume bay, for the enhancer ---------------------------------
    B.fume_bay(p, r, 5.70, w=1.70, depth=0.85, h=2.30)

    # ---- the middle: the ladder laid out, 0.1 to 1.0 % in ten steps -----
    B.island(p, 0.0, 0.0, rad=1.32, seed=9)
    for i in range(10):
        a = math.tau * i / 10 + 0.18
        x, y = 0.98 * math.cos(a), 0.98 * math.sin(a)
        # A beaker with progressively more gellan in it, which is the whole
        # experiment in one object.
        lib.cyl('beaker', 0.055, 0.115, (x, y, B.BH + 0.058), p['glass'], verts_n=18)
        fill = 0.025 + 0.070 * i / 9
        lib.cyl('sol', 0.049, fill, (x, y, B.BH + 0.012 + fill / 2), p['liquid'], verts_n=16)
        lib.box('label', x, y - 0.062, B.BH + 0.055, 0.045, 0.004, 0.030, p['paper'],
                rz=a, bevel=0.0)
    kit.stirrer(p, 0.0, 0.0, z=B.BH, ml=250)

    # ---- the spray rig, with room round it ------------------------------
    sx, sy = B.at(r, 6.00, 2.10)
    lib.box('rig-base', sx, sy, 0.46, 0.80, 0.80, 0.92, p['case'], rz=6.00, bevel=0.01)
    lib.box('rig-deck', sx, sy, 0.94, 0.86, 0.86, 0.04, p['top'], rz=6.00, bevel=0.008)
    for dx in (-0.32, 0.32):
        lib.cyl('rig-post', 0.022, 1.15,
                (sx + dx * math.cos(6.00), sy + dx * math.sin(6.00), 1.52), p['steel'], verts_n=12)
    lib.box('rig-head', sx, sy, 2.10, 0.70, 0.22, 0.14, p['steel'], rz=6.00, bevel=0.01)
    lib.cyl('rig-bottle', 0.035, 0.11, (sx, sy, 1.02), p['glass'], verts_n=16)
    lib.box('rig-card', sx + 0.30 * math.sin(6.00), sy - 0.30 * math.cos(6.00), 1.30,
            0.42, 0.01, 0.42, p['paper'], rz=6.00, bevel=0.0)

    kit.waste(p, *B.at(r, 0.35, 0.95))
    kit.safety(p, *B.at(r, 3.92, 0.42), rz=3.92)
    F.data_panel(p, (r - 0.30) * math.cos(5.42), (r - 0.30) * math.sin(5.42), 1.16,
                 rz=5.42 + math.pi / 2, w=2.10, h=1.05, kind='bars', legs=False)

    # ---- the parts of the room nobody photographs ------------------------
    # Added after the cube map showed what is behind you: a layout composed
    # for one camera leaves whole sectors of a round room bare. Everything
    # below stands in a sector the coverage check found empty.
    F.portal(p, r, 0.131, w=2.05, h=2.45)
    F.safety_station(p, r, 0.654)
    F.lockers(p, r, 6.027, 6.277)

    # ---- the movable half -----------------------------------------------
    # Everything above is fixed: benches, instruments, the things a fit-out
    # drawing would show. What a drawing never shows is the half that makes
    # a room look used - trolleys parked where they were last pushed, a
    # cylinder chained to the wall, bins at the end of a run, a step stool
    # nobody put away. The floor of a 13-metre drum is enormous, and with
    # nothing standing on it the room reads as a showroom.
    kit.trolley(p, *B.at(r, 1.30, 2.05), rz=1.30 + math.pi / 2, seed=21)
    kit.trolley(p, *B.at(r, 3.05, 2.35), rz=3.05 - 0.4, seed=22)
    kit.trolley(p, *B.at(r, 4.55, 2.20), rz=4.55 + math.pi / 2, seed=23, loaded=False)

    # Nitrogen for the headspace work, argon for the enhancer, both where
    # they belong: against a solid wall, near the fume bay, chained.
    kit.cylinders(p, *B.at(r, 5.38, 0.42), rz=5.38 + math.pi / 2, n=3, gas='nitrogen')
    kit.cylinders(p, *B.at(r, 5.98, 0.42), rz=5.98 + math.pi / 2, n=2, gas='argon')
    kit.solvent_store(p, *B.at(r, 5.18, 0.46), rz=5.18 + math.pi / 2)

    # Extraction over the hydration bench and over the spray rig: both
    # steps put something in the air that should not stay there.
    kit.extract_arm(p, *B.at(r, 3.10, 1.55), z=2.45, rz=3.10 + math.pi)
    kit.extract_arm(p, *B.at(r, 6.00, 2.60), z=2.45, rz=6.00 + math.pi)

    kit.bins(p, *B.at(r, 2.28, 0.62), rz=2.28 + math.pi / 2, seed=24)
    kit.bins(p, *B.at(r, 3.90, 0.62), rz=3.90 + math.pi / 2, seed=25)
    kit.step_stool(p, *B.at(r, 1.95, 2.45), rz=1.1)
    kit.step_stool(p, *B.at(r, 4.90, 2.30), rz=3.6)

    # Seats at the island, because the ladder is read sitting down. Pushed
    # out to 2.6 m: at 2.1 they stood in the walk between the island and
    # the benches, which is the one piece of floor that has to stay clear.
    for a in (0.95, 2.90, 5.55):
        kit.chair(p, 2.60 * math.cos(a), 2.60 * math.sin(a), rz=a + math.pi)

    kit.spill_kit(p, *B.at(r, 2.32, 0.30), rz=2.32 + math.pi / 2)
    kit.notice_board(p, *B.at(r, 4.46, 0.26), z=1.58, rz=4.46 + math.pi / 2)

    # A second worktable off-centre, so the middle of the room is not one
    # island marooned in open floor.
    F.worktable(p, 2.95 * math.cos(5.05), 2.95 * math.sin(5.05), rz=5.05, w=2.10, d=0.90)
    kit.glassware(p, 2.95 * math.cos(5.05) + 0.25, 2.95 * math.sin(5.05), z=0.75, n=5)
    kit.chair(p, 3.70 * math.cos(5.05), 3.70 * math.sin(5.05), rz=5.05 + math.pi)

    # The floor of a drum this size is thirteen metres of one colour, and
    # it flattens the room however much is standing on it. A darker resin
    # bay under the island, edged with a line, gives the middle an inside
    # and an outside - which is what a real lab does with floor paint for
    # exactly the same reason.
    lib.cyl('bay', 2.42, 0.004, (0, 0, 0.006), p['dark'], verts_n=72)
    lib.ring('bay-edge', 96, 2.42, 2.50, 0.004, 0.012, p['yellow'])
    lib.ring('walk-edge', 96, 4.30, 4.36, 0.004, 0.010, p['dark'])

    # Dress the two runs that had none, and shelves above the first.
    B.dress(p, r, 5.20, 5.60, seed=26)
    B.shelf_run(p, r, 0.90, 2.10, z=1.98, rows=1, seed=27)
