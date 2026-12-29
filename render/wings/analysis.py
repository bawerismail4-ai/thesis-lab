"""Analysis: chromatography at one end, the thesis at the other.

The last wing. Samples arrive from everywhere else in the building, go
through the HPLC, and leave as numbers. Half the drum is instrument, half is
desk, and the wall between them carries the result as it comes out - which
is the only place in the campus where the data is bigger than the equipment.
"""
import math

import benchkit as B
import furnish as F
import kit
import lib

R = 6.60
NAME = 'Analysis'
SUB = 'chromatography, statistics and the write-up'
CAM = {'loc': (-1.50, -5.40, 1.76), 'look': (0.50, 0.65, 1.40), 'lens': 25.0}

EYES = {
    # In front of the two chromatographs.
    'hplc': (0.30, 4.29, 1.62),
    # At the desks, where it stops being a sample and becomes a result.
    'desk': (2.77, -3.02, 1.62),
}


def _on_the_desk(p, r, a, inset=1.00, z=0.786):
    """A cup, a pad, a pen and a plant, laid out in the desk's own directions.

    furnish.clutter spreads its things along the world's x and y, which on a
    desk turned to follow the wall puts them behind the screens or off the
    edge. Here t runs along the desk and `out` runs towards the chair.
    """
    rz = a + math.pi / 2

    def spot(t, out):
        x, y = B.at(r, a, inset + out)
        return x + t * math.cos(rz), y + t * math.sin(rz)

    lib.cyl('cup', 0.042, 0.095, (*spot(-0.52, 0.22), z + 0.048), p['cream'], verts_n=20)
    lib.box('pad', *spot(0.44, 0.24), z + 0.006, 0.26, 0.19, 0.012, p['paper'],
            rz=rz + 0.2, bevel=0.003)
    lib.box('pen', *spot(0.46, 0.21), z + 0.018, 0.13, 0.009, 0.009, p['dark'], rz=rz + 0.5)
    px, py = spot(0.80, 0.02)
    lib.cyl('pot-s', 0.055, 0.075, (px, py, z + 0.038), p['dark'], verts_n=16)
    for dx, dy, dz, rad in ((-0.02, 0.01, 0.0, 0.060), (0.02, -0.02, 0.01, 0.055),
                            (0.0, 0.02, 0.03, 0.050), (0.01, 0.0, 0.04, 0.045)):
        lib.ball('sprig', rad, (px + dx, py + dy, z + 0.11 + dz), p['leaf'], subdiv=2,
                 squash=0.8)


def furnish(p, r, h, style):
    # ---- the chromatography bench ---------------------------------------
    B.run(p, r, 0.85, 2.45)
    B.services(p, r, 0.85, 2.45, z=1.30)
    B.overhead(p, r, 1.85, 2.45)
    B.instrument_at(kit.hplc, p, r, 1.15, B.BD + 0.02)
    B.instrument_at(kit.hplc, p, r, 1.80, B.BD + 0.02)
    B.instrument_at(kit.uv_vis, p, r, 2.22, B.BD + 0.05)
    B.stools(p, r, 1.00, 2.10, n=3, inset=B.BD + 0.62)

    # ---- sample preparation ---------------------------------------------
    B.run(p, r, 2.75, 3.85)
    B.services(p, r, 2.75, 3.85, z=1.30)
    B.instrument_at(kit.centrifuge, p, r, 2.95, B.BD + 0.06)
    B.instrument_at(kit.sonicator, p, r, 3.26, B.BD + 0.08)
    B.instrument_at(kit.pipette_stand, p, r, 3.52, B.BD + 0.12)
    B.instrument_at(kit.glassware, p, r, 3.76, B.BD + 0.14, n=5)

    # ---- the solvent store, vented --------------------------------------
    B.fume_bay(p, r, 4.35, w=1.70, depth=0.85, h=2.30)

    # ---- the desks: where it stops being a sample and becomes a result --
    for a in (5.15, 5.75):
        dx, dy = B.at(r, a, 1.00)
        cx, cy = B.at(r, a, 1.95)
        F.worktable(p, dx, dy, rz=a + math.pi / 2, w=1.90, d=0.85)
        # Drawn up to the desk, looking at it, not sideways past it.
        F.lounge(p, cx, cy, rz=F.facing(cx, cy, dx, dy))
    F.monitors(p, *B.at(r, 5.15, 1.00), z=0.79, rz=5.15 + math.pi / 2, n=2, w=0.58, h=0.34)
    F.monitors(p, *B.at(r, 5.75, 1.00), z=0.79, rz=5.75 + math.pi / 2, n=1, w=0.64, h=0.38)
    _on_the_desk(p, r, 5.15)

    # ---- the middle: a bench to lay a run out on ------------------------
    B.island(p, 0.05, 0.20, rad=1.55)
    # A rack of autosampler vials, which is what a sequence looks like.
    for row in range(4):
        for col in range(8):
            lib.cyl('av', 0.014, 0.052,
                    (-0.52 + 1.04 * col / 7 + 0.05, -0.34 + 0.68 * row / 3 + 0.20,
                     B.BH + 0.026), p['glass'], verts_n=10)
            lib.cyl('av-cap', 0.015, 0.012,
                    (-0.52 + 1.04 * col / 7 + 0.05, -0.34 + 0.68 * row / 3 + 0.20,
                     B.BH + 0.058), p['cobalt'], verts_n=10)
    lib.box('rack', 0.05, 0.20, B.BH + 0.012, 1.14, 0.80, 0.024, p['steel'], bevel=0.004)

    # ---- the chromatogram, full height, where everyone can see it -------
    F.data_panel(p, (r - 0.30) * math.cos(4.90), (r - 0.30) * math.sin(4.90), 1.20,
                 rz=4.90 + math.pi / 2, w=2.40, h=1.26, kind='curve', legs=False)
    F.data_panel(p, (r - 0.30) * math.cos(0.30), (r - 0.30) * math.sin(0.30), 1.20,
                 rz=0.30 + math.pi / 2, w=2.10, h=1.10, kind='bars', legs=False)
    kit.waste(p, *B.at(r, 4.72, 1.05))
    kit.safety(p, *B.at(r, 2.58, 0.42), rz=2.58)

    # ---- the parts of the room nobody photographs ------------------------
    # Added after the cube map showed what is behind you: a layout composed
    # for one camera leaves whole sectors of a round room bare. Everything
    # below stands in a sector the coverage check found empty.
    F.portal(p, r, 0.654, w=2.05, h=2.45)
    F.safety_station(p, r, 4.058)
    F.lockers(p, r, 6.027, 6.277)
