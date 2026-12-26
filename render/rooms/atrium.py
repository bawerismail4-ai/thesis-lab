"""N1 - the atrium. Stage 2 of the thesis: Quality by Design.

The nitrogen tower, eight floors, octagonal, bronze. It is the building the
plan hangs the three gates on, so the gates are the stair: you cannot get up
through this room without passing them, which is the point being made.

  blender -b -noaudio -P render/rooms/atrium.py -- [--preview] [--out PATH]

Geometry comes from src/lab/molecule.js: N1 is 8 floors, plan radius 10.0 m,
8 sides, and FLOOR is 4.2 m, so the void is 33.6 m tall.
"""

import math
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import bpy                                                        # noqa: E402
import lib                                                        # noqa: E402

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
PREVIEW = '--preview' in argv
OUT = argv[argv.index('--out') + 1] if '--out' in argv else '/tmp/claude-0/s/905545703542/scratchpad/atrium'

N = 8                 # sides, from N1.s
R_OUT = 10.0          # plan radius, from N1.r
R_IN = 9.40           # inner face of the perimeter wall
R_VOID = 7.00         # the gallery edge: the void is 14 m across
FLOORS = 8            # from N1.f
H = FLOORS * lib.FLOOR       # 33.6 m
ROT = math.pi / N            # a flat face toward the camera, not a corner

lib.reset()
lib.cycles(
    samples=48 if PREVIEW else 190,
    res=(640, 360) if PREVIEW else (1280, 720),
    threshold=0.10 if PREVIEW else 0.05,
    bounces=8 if PREVIEW else 8,
)

SUN_EL, SUN_ROT = 54.0, 205.0
lib.sky(SUN_EL, SUN_ROT, 1.0)
lib.sun(SUN_EL, SUN_ROT, strength=3.4, angle=1.6)

travertine = lib.stone('travertine')
floorstone = lib.stone('floorstone', (0.74, 0.685, 0.585), rough=0.30, bump=0.18)
bronze = lib.metal('bronze', (0.56, 0.39, 0.22), 0.30)
bronze_dark = lib.metal('bronze-dark', (0.33, 0.23, 0.14), 0.42)
glass = lib.glazing('glass')
strip = lib.glow('strip', (1.0, 0.85, 0.66), 11.0)

# ----------------------------------------------------------------- shell ---

# The floor runs out past the glass line so the eye reads a real slab edge.
lib.cyl('ground', R_OUT + 1.2, 0.60, (0, 0, -0.30), floorstone, N)

# Perimeter piers at the eight corners, full height. Between them the wall is
# glass, which is where the daylight comes from.
for i in range(N):
    a = ROT + 2 * math.pi * i / N
    lib.box('pier', (R_IN + 0.30) * math.cos(a), (R_IN + 0.30) * math.sin(a),
            H / 2, 1.05, 1.05, H, travertine, a, bevel=0.02)

# Glass curtain wall: one tall pane per face, set just inside the piers.
seg = 2 * R_IN * math.sin(math.pi / N)
for i in range(N):
    a = ROT + 2 * math.pi * i / N + math.pi / N
    r = R_IN * math.cos(math.pi / N)
    lib.box('glazing', r * math.cos(a), r * math.sin(a), H / 2,
            0.05, seg - 1.0, H - 0.2, glass, a, bevel=0)
    # Bronze transoms every floor: the thing that gives a glass wall its scale.
    for f in range(1, FLOORS):
        lib.box('transom', r * math.cos(a), r * math.sin(a), f * lib.FLOOR,
                0.16, seg - 1.0, 0.13, bronze, a, bevel=0.01)

# Galleries. Each floor is a ring cantilevering in to the void edge, with a
# parapet of bronze and glass. Level 0 is the floor you are standing on.
for f in range(1, FLOORS):
    z = f * lib.FLOOR
    lib.ring('gallery', N, R_VOID, R_IN, z - 0.34, z, travertine, ROT)
    lib.ring('parapet', N, R_VOID - 0.08, R_VOID, z, z + 0.08, bronze, ROT, 0.01)
    lib.ring('balustrade', N, R_VOID - 0.02, R_VOID - 0.01, z + 0.08, z + 1.04, glass, ROT, 0)
    lib.ring('handrail', N, R_VOID - 0.07, R_VOID + 0.03, z + 1.04, z + 1.12, bronze, ROT, 0.015)
    # A light strip in the soffit, washing the stone below. Every real atrium
    # has these; without them the lower floors go dead and look computed.
    lib.ring('strip', N, R_VOID + 0.12, R_VOID + 0.46, z - 0.37, z - 0.345, strip, ROT, 0)

# The oculus: a glazed roof over the void, on bronze beams.
lib.ring('roofband', N, R_VOID - 0.2, R_IN + 0.6, H, H + 0.7, travertine, ROT)
lib.box('oculus', 0, 0, H + 0.34, 2 * R_VOID, 2 * R_VOID, 0.06, glass, ROT, bevel=0)
for i in range(N):
    a = ROT + 2 * math.pi * i / N + math.pi / N
    lib.box('beam', 0, 0, H + 0.40, 2 * R_VOID, 0.22, 0.34, bronze, a, bevel=0.01)

# ------------------------------------------------------- the three gates ---

# Three flights, three landings. Gate one, gate two, gate three: the stair is
# the argument. The flights sit against the far side so they are seen across
# the void rather than from underneath.
def flight(z0, z1, a_deg, width=2.6):
    a = math.radians(a_deg)
    run, rise = 5.6, z1 - z0
    pitch = math.atan2(rise, run)
    rm = R_VOID - 1.5
    cx, cy = rm * math.cos(a), rm * math.sin(a)
    sl = lib.box('flight', cx, cy, (z0 + z1) / 2 + 0.1,
                 math.hypot(run, rise) + 0.3, width, 0.28, travertine, a, bevel=0.015)
    sl.rotation_euler = (0, -pitch, a)
    lib.box('stringer', cx, cy, (z0 + z1) / 2 + 0.60,
            math.hypot(run, rise), 0.07, 0.95, glass, a, bevel=0).rotation_euler = (0, -pitch, a)
    return sl


GATES = [(0.0, lib.FLOOR, 128.0), (lib.FLOOR, 2 * lib.FLOOR, 168.0),
         (2 * lib.FLOOR, 3 * lib.FLOOR, 208.0)]
for gi, (z0, z1, a_deg) in enumerate(GATES, 1):
    flight(z0, z1, a_deg)
    a = math.radians(a_deg + 20)
    rm = R_VOID - 1.5
    # The landing, and the bronze portal you step through to leave it. This is
    # gate one, two and three: no way up that does not pass through them.
    lib.box('landing', rm * math.cos(a), rm * math.sin(a), z1 - 0.14,
            3.0, 3.0, 0.28, travertine, a, bevel=0.015)
    for side in (-1, 1):
        lib.box('jamb', (rm + 1.1) * math.cos(a) - side * 1.25 * math.sin(a),
                (rm + 1.1) * math.sin(a) + side * 1.25 * math.cos(a), z1 + 1.25,
                0.22, 0.26, 2.5, bronze, a, bevel=0.012)
    lib.box('lintel', (rm + 1.1) * math.cos(a), (rm + 1.1) * math.sin(a), z1 + 2.58,
            0.22, 2.76, 0.34, bronze, a, bevel=0.012)

# ------------------------------------------------------------- the pod -----

# The capsule hanging in the void. Bronze ribs, glazed ends, held on two rods.
POD_Z = 11.4
pod = lib.cyl('pod', 1.62, 6.4, (1.4, 0.6, POD_Z), bronze_dark, 32)
pod.rotation_euler = (0, math.pi / 2, math.radians(24))
for t in (-2.9, -1.45, 0.0, 1.45, 2.9):
    rib = lib.cyl('rib', 1.70, 0.12, (1.4 + t * math.cos(math.radians(24)),
                                      0.6 + t * math.sin(math.radians(24)), POD_Z), bronze, 32)
    rib.rotation_euler = (0, math.pi / 2, math.radians(24))
for t in (-1.9, 1.9):
    g = lib.cyl('podglass', 1.66, 1.9, (1.4 + t * math.cos(math.radians(24)),
                                        0.6 + t * math.sin(math.radians(24)), POD_Z), glass, 32)
    g.rotation_euler = (0, math.pi / 2, math.radians(24))
for t in (-2.4, 2.4):
    lib.box('rod', 1.4 + t * math.cos(math.radians(24)), 0.6 + t * math.sin(math.radians(24)),
            POD_Z + 1.7 + (H - POD_Z - 1.7) / 2, 0.08, 0.08, H - POD_Z - 1.7, bronze, 0, 0.01)

# ------------------------------------------------------------- people ------

# True scale, scattered the way people actually stand: some alone, some in
# twos, nobody arranged.
for x, y, f, c in [
    (-2.6, -4.3, 0.9, (0.19, 0.20, 0.24)),
    (-1.7, -4.6, 1.4, (0.44, 0.19, 0.19)),
    (3.4, -2.2, 2.6, (0.15, 0.16, 0.19)),
    (-4.8, 1.9, 5.0, (0.22, 0.24, 0.29)),
    (0.4, 4.7, 4.1, (0.13, 0.14, 0.17)),
    (5.1, 2.6, 3.3, (0.31, 0.31, 0.34)),
]:
    lib.person(x, y, 0.0, f, c)
# Two on the first gallery, to say the galleries are used and to give the
# height something to be measured against.
for a_deg, c in [(96.0, (0.18, 0.19, 0.23)), (250.0, (0.40, 0.22, 0.18))]:
    a = math.radians(a_deg)
    lib.person((R_VOID - 0.7) * math.cos(a), (R_VOID - 0.7) * math.sin(a),
               lib.FLOOR, a + math.pi, c)

# ------------------------------------------------------------- camera ------

# Level, wide, and shifted up: verticals stay vertical, the way an architect
# photographs a room. Standing on the floor at the south-east, looking across
# and up the full 33.6 m.
lib.camera((3.4, -3.0, 1.62), (-4.6, 4.1, 1.62), lens=19.0, shift=(0.0, 0.42))

bpy.context.scene.render.filepath = OUT
bpy.ops.render.render(write_still=True)
print('WROTE', OUT)
