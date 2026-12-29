"""UV calibration: the room every number downstream leans on.

A spectrophotometer, a long run of volumetric flasks, and very little else.
It is deliberately the darkest of the working wings - stray light is the
enemy of a clean absorbance - so the bench is lit and the room is not.

The ladder of flasks on the island is the standard series: fifteen of them,
which is what the calibration section of the app asks for.
"""
import math

import benchkit as B
import furnish as F
import kit
import lib

R = 5.90
NAME = 'UV calibration'
SUB = 'the standard curve, and the method behind it'
CAM = {'loc': (-1.30, -4.75, 1.72), 'look': (0.50, 0.60, 1.30), 'lens': 25.0}

EYES = {
    # Square on to the two spectrophotometers.
    'bench': (-0.11, 3.70, 1.62),
}


def furnish(p, r, h, style):
    # ---- the instrument bench -------------------------------------------
    B.run(p, r, 0.95, 2.55)
    B.services(p, r, 0.95, 2.55, z=1.30)
    B.overhead(p, r, 1.95, 2.55)
    B.instrument_at(kit.uv_vis, p, r, 1.30, B.BD + 0.05)
    B.instrument_at(kit.uv_vis, p, r, 1.92, B.BD + 0.05)
    B.instrument_at(kit.balance, p, r, 2.32, B.BD + 0.08)
    B.stools(p, r, 1.10, 2.10, n=3, inset=B.BD + 0.62)

    # ---- preparation: pipettes, flasks, the water -----------------------
    B.run(p, r, 3.00, 4.35)
    B.services(p, r, 3.00, 4.35, z=1.30)
    B.instrument_at(kit.pipette_stand, p, r, 3.25, B.BD + 0.12)
    B.instrument_at(kit.sonicator, p, r, 3.62, B.BD + 0.10)
    B.instrument_at(kit.ph_meter, p, r, 3.98, B.BD + 0.10)
    B.instrument_at(kit.glassware, p, r, 4.25, B.BD + 0.14, n=6)

    # ---- the island: the standard ladder, fifteen flasks ----------------
    B.island(p, 0.0, 0.10, rad=1.70)
    for i in range(15):
        a = math.tau * i / 15 + 0.12
        x, y = (1.30 * math.cos(a), 0.10 + 1.30 * math.sin(a))
        # A volumetric flask: a bulb, a neck, a little of the standard in it.
        lib.ball('flask', 0.052, (x, y, B.BH + 0.052), p['glass'], subdiv=2)
        lib.cyl('flask-neck', 0.014, 0.16, (x, y, B.BH + 0.165), p['glass'], verts_n=12)
        lib.ball('flask-fill', 0.044, (x, y, B.BH + 0.048), p['amber'], subdiv=2)
        lib.cyl('flask-stop', 0.018, 0.035, (x, y, B.BH + 0.258), p['cobalt'], verts_n=10)
    kit.reagents(p, 0.0, 0.10, z=B.BH, n=3)

    # ---- the curve itself, on the wall ----------------------------------
    F.data_panel(p, (r - 0.30) * math.cos(5.30), (r - 0.30) * math.sin(5.30), 1.08,
                 rz=5.30 + math.pi / 2, w=2.30, h=1.22, kind='curve', legs=False)
    kit.waste(p, (r - 1.0) * math.cos(4.80), (r - 1.0) * math.sin(4.80))
    kit.safety(p, (r - 0.45) * math.cos(0.42), (r - 0.45) * math.sin(0.42), rz=0.42)

    # ---- the parts of the room nobody photographs ------------------------
    # Added after the cube map showed what is behind you: a layout composed
    # for one camera leaves whole sectors of a round room bare. Everything
    # below stands in a sector the coverage check found empty.
    F.portal(p, r, 4.581)
    F.lockers(p, r, 0.006, 0.256)
    F.safety_station(p, r, 0.654)
    F.noticeboard(p, r, 2.749)
    F.console(p, r, 5.890, w=1.90)
    F.coffee_point(p, r, 6.152)
