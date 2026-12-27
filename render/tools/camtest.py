"""Check that lib.camera actually points where it is told.

Run: blender -b -noaudio -P render/tools/camtest.py

This exists because the pitch was wrong for a year of shots and nothing
caught it: every frame so far was level, where dz = 0 and the right and wrong
formulae agree at 90 degrees. The first aerial rendered pure black - aimed at
the sky - and a bench shot showed the ceiling. Four cases here: level, steep
down, slightly down, and up.

Note the view_layer.update(). Without it matrix_world is stale in background
mode and every case fails, which looks exactly like a broken camera.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import bpy
from mathutils import Vector

import lib

CASES = [
    ('level', (0, -5, 1.6), (0, 0, 1.6)),
    ('steep down', (0, -130, 395), (0, 0, 12)),
    ('slightly down', (-0.3, -1.95, 1.44), (0.05, 0.7, 0.98)),
    ('up', (5, 5, 2), (0, 0, 8)),
    ('behind and above', (-20, 14, 30), (3, -6, 2)),
]

bad = []
for name, loc, look in CASES:
    lib.reset()
    cam = lib.camera(loc, look)
    bpy.context.view_layer.update()
    fwd = cam.matrix_world.to_quaternion() @ Vector((0, 0, -1))
    want = (Vector(look) - Vector(loc)).normalized()
    err = (fwd - want).length
    print(f'  {name:<18} error {err:.7f}  {"ok" if err < 1e-5 else "WRONG"}')
    if err >= 1e-5:
        bad.append(name)

if bad:
    print('CAMERA AIM BROKEN:', ', '.join(bad))
    sys.exit(1)
print('CAMERA AIM OK')
