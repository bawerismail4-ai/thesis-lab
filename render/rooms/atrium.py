"""N1 - the atrium. Stage 2 of the thesis: Quality by Design.

The nitrogen tower: eight floors, octagonal, bronze. Stage two is Quality by
Design, so the three gates ARE the stair - three flights, three landings, a
bronze portal on each. There is no way up through this room that does not pass
them, which is the argument the room is making.

Geometry is taken from src/lab/molecule.js, not invented: N1 is 8 sides, plan
radius 10.0 m, 8 floors, and FLOOR is 4.2 m, so the void is 33.6 m tall.

  blender -b -noaudio -P render/rooms/atrium.py -- [--preview] [--out PATH]
"""

import math
import os
import random
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import bpy                                                        # noqa: E402
import lib                                                        # noqa: E402

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
PREVIEW = '--preview' in argv
OUT = argv[argv.index('--out') + 1] if '--out' in argv else '/tmp/claude-0/s/905545703542/scratchpad/atrium'
random.seed(7)

N, R_OUT, R_IN, R_VOID = 8, 10.0, 9.40, 7.00
FLOORS = 8
H = FLOORS * lib.FLOOR
ROT = math.pi / N

lib.reset()
# The atrium is one of the four tall volumes, so it is a hero frame.
R = lib.recipe('preview' if PREVIEW else 'hero')

SUN_EL, SUN_ROT = 46.0, 212.0
lib.sky(SUN_EL, SUN_ROT, 1.0)
lib.sun(SUN_EL, SUN_ROT, strength=3.6, angle=1.7)
if R['haze']:
    # Bounded to the inside of the tower. A world volume is infinite and
    # swallows the sky; this is the air in THIS room.
    lib.haze((2 * R_IN, 2 * R_IN, H + 1.0), (0, 0, H / 2), 0.0016)

travertine = lib.stone('travertine')
slabstone = lib.stone_varied('slab')
bronze = lib.metal('bronze', (0.56, 0.39, 0.22), 0.30)
bronze_d = lib.metal('bronze-dark', (0.33, 0.23, 0.14), 0.42)
steel = lib.metal('steel', (0.52, 0.53, 0.55), 0.35)
glass = lib.glazing('glass')
strip = lib.glow('strip', (1.0, 0.86, 0.68), 10.0)
lamp = lib.glow('lamp', (1.0, 0.83, 0.62), 26.0)
timber = lib.matte('timber', (0.33, 0.21, 0.12), 0.48)
leaf = lib.matte('leaf', (0.13, 0.26, 0.11), 0.62)
soil = lib.matte('soil', (0.09, 0.07, 0.06), 0.9)

# ----------------------------------------------------------------- shell ---

lib.cyl('base', R_OUT + 1.4, 0.80, (0, 0, -0.42), lib.matte('sub', (0.10, 0.10, 0.11), 0.9), N)

# The floor is laid in slabs with open joints, not poured as one surface. The
# joint lines are what give a big floor its scale, and the slight difference
# in tone from one slab to the next is what stops it reading as a texture.
S, G = 1.45, 0.016
k = int(R_IN / S) + 1
for ix in range(-k, k + 1):
    for iy in range(-k, k + 1):
        cx, cy = ix * S, iy * S
        if math.hypot(cx, cy) > R_IN - 0.9:
            continue
        lib.box('slab', cx, cy, -0.015, S - G, S - G, 0.03, slabstone, 0, bevel=0.006)

for i in range(N):
    a = ROT + 2 * math.pi * i / N
    lib.box('pier', (R_IN + 0.30) * math.cos(a), (R_IN + 0.30) * math.sin(a),
            H / 2, 1.05, 1.05, H, travertine, a, bevel=0.02)

seg = 2 * R_IN * math.sin(math.pi / N)
for i in range(N):
    a = ROT + 2 * math.pi * i / N + math.pi / N
    r = R_IN * math.cos(math.pi / N)
    lib.box('glazing', r * math.cos(a), r * math.sin(a), H / 2, 0.05, seg - 1.0, H - 0.2, glass, a, 0)
    for f in range(1, FLOORS):
        lib.box('transom', r * math.cos(a), r * math.sin(a), f * lib.FLOOR,
                0.16, seg - 1.0, 0.13, bronze, a, bevel=0.01)
    # Mullions every couple of metres. A glass wall with no mullions is a
    # drawing of a glass wall.
    for t in (-seg / 4, 0.0, seg / 4):
        lib.box('mullion', r * math.cos(a) - t * math.sin(a), r * math.sin(a) + t * math.cos(a),
                H / 2, 0.20, 0.10, H - 0.2, bronze_d, a, bevel=0.01)

for f in range(1, FLOORS):
    z = f * lib.FLOOR
    lib.ring('gallery', N, R_VOID, R_IN, z - 0.34, z, travertine, ROT)
    lib.ring('parapet', N, R_VOID - 0.08, R_VOID, z, z + 0.08, bronze, ROT, 0.01)
    lib.ring('balustrade', N, R_VOID - 0.02, R_VOID - 0.01, z + 0.08, z + 1.04, glass, ROT, 0)
    lib.ring('handrail', N, R_VOID - 0.07, R_VOID + 0.03, z + 1.04, z + 1.12, bronze, ROT, 0.015)
    lib.ring('strip', N, R_VOID + 0.12, R_VOID + 0.46, z - 0.37, z - 0.345, strip, ROT, 0)
    # Brackets under the handrail, and downlights in the soffit. Small things,
    # repeated: this is what detail density actually means.
    for j in range(N * 5):
        a = ROT + 2 * math.pi * j / (N * 5) + 0.06
        lib.box('bracket', (R_VOID - 0.05) * math.cos(a), (R_VOID - 0.05) * math.sin(a),
                z + 0.60, 0.07, 0.05, 0.44, bronze_d, a, bevel=0.008)
    for j in range(N * 3):
        a = ROT + 2 * math.pi * j / (N * 3) + 0.13
        lib.cyl('downlight', 0.055, 0.02, ((R_VOID + 0.95) * math.cos(a),
                                           (R_VOID + 0.95) * math.sin(a), z - 0.355), lamp, 10)

lib.ring('roofband', N, R_VOID - 0.2, R_IN + 0.6, H, H + 0.7, travertine, ROT)
lib.box('oculus', 0, 0, H + 0.34, 2 * R_VOID, 2 * R_VOID, 0.06, glass, ROT, bevel=0)
for i in range(N):
    a = ROT + 2 * math.pi * i / N + math.pi / N
    lib.box('beam', 0, 0, H + 0.40, 2 * R_VOID, 0.22, 0.34, bronze, a, bevel=0.01)

# ------------------------------------------------------- the three gates ---

def flight(z0, z1, a_deg, width=2.6):
    a = math.radians(a_deg)
    run, rise = 5.6, z1 - z0
    pitch = math.atan2(rise, run)
    rm = R_VOID - 1.5
    cx, cy = rm * math.cos(a), rm * math.sin(a)
    length = math.hypot(run, rise)
    sl = lib.box('flight', cx, cy, (z0 + z1) / 2 + 0.1, length + 0.3, width, 0.28, travertine, a, 0.015)
    sl.rotation_euler = (0, -pitch, a)
    g = lib.box('stringer', cx, cy, (z0 + z1) / 2 + 0.60, length, 0.07, 0.95, glass, a, 0)
    g.rotation_euler = (0, -pitch, a)
    # Treads, cut as steps on the soffit side, with a bronze nosing on each.
    n_steps = 14
    for t in range(n_steps):
        u = (t + 0.5) / n_steps - 0.5
        tx = cx + u * length * math.cos(a)
        ty = cy + u * length * math.sin(a)
        tz = (z0 + z1) / 2 + 0.26 + u * rise
        lib.box('nosing', tx, ty, tz, 0.05, width - 0.1, 0.02, bronze, a, bevel=0.004)


GATES = [(0.0, lib.FLOOR, 128.0), (lib.FLOOR, 2 * lib.FLOOR, 168.0),
         (2 * lib.FLOOR, 3 * lib.FLOOR, 208.0)]
for z0, z1, a_deg in GATES:
    flight(z0, z1, a_deg)
    a = math.radians(a_deg + 20)
    rm = R_VOID - 1.5
    lib.box('landing', rm * math.cos(a), rm * math.sin(a), z1 - 0.14, 3.0, 3.0, 0.28, travertine, a, 0.015)
    for side in (-1, 1):
        lib.box('jamb', (rm + 1.1) * math.cos(a) - side * 1.25 * math.sin(a),
                (rm + 1.1) * math.sin(a) + side * 1.25 * math.cos(a), z1 + 1.25,
                0.22, 0.26, 2.5, bronze, a, bevel=0.012)
    lib.box('lintel', (rm + 1.1) * math.cos(a), (rm + 1.1) * math.sin(a), z1 + 2.58,
            0.22, 2.76, 0.34, bronze, a, bevel=0.012)

# -------------------------------------------------- pod, lights, furniture -

POD_Z, POD_A = 11.4, math.radians(24)
pod = lib.cyl('pod', 1.62, 6.4, (1.4, 0.6, POD_Z), bronze_d, 32)
pod.rotation_euler = (0, math.pi / 2, POD_A)
for t in (-2.9, -1.45, 0.0, 1.45, 2.9):
    rib = lib.cyl('rib', 1.70, 0.12, (1.4 + t * math.cos(POD_A), 0.6 + t * math.sin(POD_A), POD_Z), bronze, 32)
    rib.rotation_euler = (0, math.pi / 2, POD_A)
for t in (-1.9, 1.9):
    g = lib.cyl('podglass', 1.66, 1.9, (1.4 + t * math.cos(POD_A), 0.6 + t * math.sin(POD_A), POD_Z), glass, 32)
    g.rotation_euler = (0, math.pi / 2, POD_A)
for t in (-2.4, 2.4):
    lib.box('rod', 1.4 + t * math.cos(POD_A), 0.6 + t * math.sin(POD_A),
            POD_Z + 1.7 + (H - POD_Z - 1.7) / 2, 0.08, 0.08, H - POD_Z - 1.7, bronze, 0, 0.01)

# Pendants hanging down the shaft at staggered heights. Lights IN the frame,
# at many depths, are most of what sells the height of a tall room.
for i in range(16):
    a = 2 * math.pi * i / 16 + 0.3
    rr = 2.4 + 2.6 * random.random()
    lib.pendant(rr * math.cos(a), rr * math.sin(a), H - 1.2,
                3.0 + 13.0 * random.random(), steel, bronze_d, lamp)

# Benches and planters: a room with nothing in it reads as computed.
for a_deg in (18, 92, 196, 300):
    a = math.radians(a_deg)
    bx, by = 4.4 * math.cos(a), 4.4 * math.sin(a)
    lib.box('bench-top', bx, by, 0.44, 2.6, 0.52, 0.09, timber, a, bevel=0.012)
    for s_ in (-1, 1):
        lib.box('bench-leg', bx + s_ * 1.0 * math.cos(a), by + s_ * 1.0 * math.sin(a),
                0.20, 0.10, 0.44, 0.40, bronze_d, a, bevel=0.01)
for a_deg in (54, 140, 250, 330):
    a = math.radians(a_deg)
    px, py = 5.5 * math.cos(a), 5.5 * math.sin(a)
    lib.box('planter', px, py, 0.26, 1.15, 1.15, 0.52, travertine, a, bevel=0.015)
    lib.cyl('soil', 0.52, 0.04, (px, py, 0.50), soil, 16)
    for _ in range(7):
        ox, oy = (random.random() - 0.5) * 0.7, (random.random() - 0.5) * 0.7
        lib.ball('shrub', 0.21 + 0.11 * random.random(),
                 (px + ox, py + oy, 0.74 + 0.22 * random.random()), leaf, 2,
                 0.8 + 0.5 * random.random())

# The desk, by the entrance side.
da = math.radians(-58)
dx, dy = 6.0 * math.cos(da), 6.0 * math.sin(da)
lib.box('desk', dx, dy, 0.53, 3.4, 0.86, 1.06, travertine, da, bevel=0.015)
lib.box('desk-top', dx, dy, 1.08, 3.6, 1.0, 0.05, timber, da, bevel=0.01)

# ------------------------------------------------------------- people ------

GROUND = [
    (-2.9, -4.1, 0.9, (0.19, 0.20, 0.24), 1.78), (-1.9, -4.5, 1.5, (0.46, 0.20, 0.19), 1.63),
    (3.1, -2.4, 2.6, (0.15, 0.16, 0.19), 1.81), (-4.9, 1.6, 5.0, (0.23, 0.25, 0.30), 1.69),
    (0.2, 4.9, 4.1, (0.13, 0.14, 0.17), 1.74), (5.2, 2.4, 3.3, (0.33, 0.33, 0.36), 1.60),
    (1.9, -5.6, 0.4, (0.21, 0.18, 0.28), 1.71), (-5.6, -2.1, 1.1, (0.12, 0.20, 0.22), 1.84),
    (4.3, -4.6, 2.2, (0.38, 0.34, 0.26), 1.66),
]
for x, y, f, c, h in GROUND:
    lib.figure(x, y, 0.0, f, c, h=h)
for a_deg, c, h, f in [(96.0, (0.18, 0.19, 0.23), 1.75, 1), (250.0, (0.41, 0.23, 0.18), 1.64, 1),
                       (300.0, (0.17, 0.17, 0.20), 1.80, 2), (40.0, (0.25, 0.27, 0.31), 1.70, 3)]:
    a = math.radians(a_deg)
    lib.figure((R_VOID - 0.75) * math.cos(a), (R_VOID - 0.75) * math.sin(a),
               f * lib.FLOOR, a + math.pi, c, h=h)

# ------------------------------------------------------------- camera ------

# Standing on the floor at the south-east, under the gallery, looking across
# and up. Very wide and shifted, so the floor, the people, the pod and the
# oculus are all in one frame with the verticals dead straight.
lib.camera((5.9, -5.4, 1.58), (-4.8, 4.4, 1.58), lens=14.0, shift=(0.0, 0.17))

bpy.context.scene.render.filepath = OUT
bpy.ops.render.render(write_still=True)
print('WROTE', OUT)
