"""Stage four: the preformulation laboratory.

The room the gellan ladders, the SNF gelation work and the spray testing are
actually done in. Laid out the way the work runs rather than the way a
catalogue would group the equipment: weighing and pH at one end because that
is where a batch starts, hydration in the middle, rheology and spray at the
far end because that is where it is judged.

8.0 x 6.0 m, which is a real size for a postgraduate formulation lab: enough
for a perimeter run, an island and a fume hood without any of it touching.
"""
import math

import kit
import room

W, D = 8.0, 6.0
DOOR_X = -2.60          # the way in, cut through the south wall

NAME = 'Preformulation laboratory'

# Where you can stand. The app puts you at one of these and lets you look
# anywhere; more points cost one render each, so a room gets as many as it
# earns.
EYES = {
    'a': (0.15, -2.35, 1.58),   # just inside the door, taking the room in
    'b': (-2.30, 0.95, 1.58),   # at the weighing and pH end
    'c': (1.55, -0.30, 1.58),   # at rheology and spray
}


def build(p):
    room.shell(p, W, D, door_at=DOOR_X)
    room.lighting(p, W, D, rows=2, per_row=3)
    room.signage(p, W, D)

    # ---- north wall: where a batch begins. Weighing, pH, microscopy. -----
    ny = D / 2 - kit.BENCH_D / 2
    kit.bench(p, -1.4, ny, 5.0, rz=0.0)
    kit.wall_cabinets(p, -1.4, D / 2 - 0.19, 5.0, rz=0.0)
    room.services(p, W, D, D / 2 - 0.10)
    kit.balance(p, -3.30, ny - 0.05)
    kit.ph_meter(p, -2.35, ny - 0.02)
    kit.microscope(p, -1.45, ny - 0.04)
    kit.oven(p, -0.30, ny)
    kit.glassware(p, 0.70, ny - 0.10, n=5)
    kit.reagents(p, 1.70, ny - 0.12, n=5)

    # ---- west wall: hydration. Stirrers, the 34 C bath, the sonicator. ----
    wx = -W / 2 + kit.BENCH_D / 2
    kit.bench(p, wx, -0.60, 3.6, rz=math.pi / 2)
    kit.stirrer(p, wx + 0.02, 0.70, rz=math.pi / 2, ml=600)
    kit.stirrer(p, wx + 0.02, 0.05, rz=math.pi / 2, ml=250)
    kit.water_bath(p, wx, -0.70, rz=math.pi / 2)
    kit.sonicator(p, wx, -1.55, rz=math.pi / 2)
    kit.waste(p, wx + 0.10, -2.35, colour='cobalt')
    kit.reagents(p, wx - 0.02, 1.55, rz=math.pi / 2, n=3)

    # ---- east wall: judging it. Fume hood, then rheology and spray. ------
    ex = W / 2 - 0.44
    kit.fume_hood(p, ex, 1.75, rz=-math.pi / 2)
    kit.bench(p, ex + 0.01, -0.95, 3.2, rz=-math.pi / 2)
    kit.rheometer(p, ex - 0.02, -0.25, rz=-math.pi / 2)
    kit.uv_vis(p, ex - 0.03, -1.70, rz=-math.pi / 2)
    kit.stool(p, ex - 1.05, -0.30)
    kit.stool(p, ex - 1.05, -1.70)

    # ---- the island: where you actually stand and work ------------------
    kit.bench(p, -0.30, -0.35, 2.6, rz=0.0, back=False)
    kit.pipette_stand(p, -1.25, -0.35)
    kit.glassware(p, -0.35, -0.42, n=4)
    kit.stirrer(p, 0.60, -0.40, ml=400)
    kit.stool(p, -0.90, -1.35)
    kit.stool(p, 0.25, -1.35)

    # ---- the way in, and the sink by it ---------------------------------
    kit.door(p, DOOR_X, -D / 2 - 0.09, rz=0.0, leaf=False)
    kit.safety(p, -1.35, -D / 2 + 0.09)
    kit.notice_board(p, 0.60, -D / 2 + 0.08)
    kit.sink(p, 1.90, -D / 2 + kit.BENCH_D / 2, rz=math.pi)
    kit.waste(p, 2.90, -D / 2 + 0.35, colour='yellow')
