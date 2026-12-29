"""DoE formulation batches: where the runs are actually made.

A design with sixteen runs in it is sixteen batches, each weighed, hydrated,
adjusted, filled and labelled the same way. So this wing is built for
repetition: one batching island with four identical stations round it, a
filling bench, and a rack where every run stands in its numbered place.
"""
import math

import benchkit as B
import furnish as F
import kit
import lib

R = 6.70
NAME = 'DoE formulation batches'
SUB = 'the runs, made the same way every time'
CAM = {'loc': (-1.55, -5.50, 1.76), 'look': (0.50, 0.60, 1.34), 'lens': 25.0}

EYES = {
    # At the batching island, looking across it.
    'batching': (0.00, -3.35, 1.62),
    # Across the drum, at the run where the batches are measured.
    'evaluation': (-4.32, 0.84, 1.62),
}


def furnish(p, r, h, style):
    # ---- the batching island: four identical stations -------------------
    B.island(p, 0.0, 0.0, rad=1.95)
    for i in range(4):
        a = math.tau * i / 4 + math.pi / 4
        x, y = 1.30 * math.cos(a), 1.30 * math.sin(a)
        kit.stirrer(p, x, y, z=B.BH, rz=a + math.pi, ml=400)
        # The overhead stirrer post, which is what makes it a batching bay.
        lib.cyl('oh-post', 0.026, 1.05, (x - 0.30 * math.cos(a), y - 0.30 * math.sin(a),
                                         B.BH + 0.53), p['steel'], verts_n=12)
        lib.box('oh-head', x - 0.30 * math.cos(a), y - 0.30 * math.sin(a), B.BH + 1.02,
                0.22, 0.16, 0.20, p['inst'], rz=a, bevel=0.012)
        lib.box('oh-set', x - 0.30 * math.cos(a), y - 0.30 * math.sin(a), B.BH + 1.02,
                0.10, 0.17, 0.05, lib.glow('rpm', (0.40, 0.85, 0.50), 2.2), rz=a, bevel=0.0)
        lib.box('run-card', x + 0.42 * math.cos(a), y + 0.42 * math.sin(a), B.BH + 0.004,
                0.20, 0.14, 0.008, p['paper'], rz=a, bevel=0.0)

    # ---- weighing and the formula ---------------------------------------
    B.run(p, r, 0.90, 2.05)
    B.services(p, r, 0.90, 2.05, z=1.30)
    B.overhead(p, r, 1.45, 2.05)
    B.instrument_at(kit.balance, p, r, 1.10, B.BD + 0.08)
    B.instrument_at(kit.balance, p, r, 1.42, B.BD + 0.08)
    B.instrument_at(kit.reagents, p, r, 1.78, B.BD + 0.16, n=6)
    B.stools(p, r, 1.00, 1.80, n=2, inset=B.BD + 0.62)

    # ---- hydration and adjustment ---------------------------------------
    B.run(p, r, 2.35, 3.55)
    B.services(p, r, 2.35, 3.55, z=1.30)
    B.instrument_at(kit.water_bath, p, r, 2.55, B.BD + 0.04)
    B.instrument_at(kit.ph_meter, p, r, 2.92, B.BD + 0.10)
    B.instrument_at(kit.stirrer, p, r, 3.24, B.BD + 0.08, ml=250)
    B.instrument_at(kit.sonicator, p, r, 3.48, B.BD + 0.08)

    # ---- filling, and the rack every run ends up in ---------------------
    B.run(p, r, 3.85, 5.00)
    B.instrument_at(kit.glassware, p, r, 4.05, B.BD + 0.14, n=6)
    rx, ry = B.at(r, 4.55, B.BD + 0.06)
    for row in range(3):
        for col in range(8):
            t = -0.72 + 1.44 * col / 7
            vx = rx - t * math.sin(4.55) + (row * 0.13 - 0.13) * math.cos(4.55)
            vy = ry + t * math.cos(4.55) + (row * 0.13 - 0.13) * math.sin(4.55)
            lib.cyl('vial', 0.019, 0.075, (vx, vy, B.BH + 0.038),
                    p['amber'] if (row + col) % 4 else p['glass'], verts_n=12)
            lib.cyl('cap', 0.020, 0.016, (vx, vy, B.BH + 0.083), p['cobalt'], verts_n=12)

    B.fume_bay(p, r, 5.55, w=1.70, depth=0.85, h=2.30)
    kit.waste(p, *B.at(r, 0.30, 0.95))
    kit.safety(p, *B.at(r, 3.70, 0.42), rz=3.70)
    # The design itself on the wall: which run is done, which is next.
    F.data_panel(p, (r - 0.30) * math.cos(5.95), (r - 0.30) * math.sin(5.95), 1.14,
                 rz=5.95 + math.pi / 2, w=2.20, h=1.10, kind='rows', legs=False)

    # ---- the parts of the room nobody photographs ------------------------
    # Added after the cube map showed what is behind you: a layout composed
    # for one camera leaves whole sectors of a round room bare. Everything
    # below stands in a sector the coverage check found empty.
    F.portal(p, r, 0.131, w=2.10, h=2.45)
    F.lockers(p, r, 0.529, 0.779)
    F.safety_station(p, r, 2.225)
    F.console(p, r, 5.105, w=2.00)
    F.coffee_point(p, r, 5.367)
