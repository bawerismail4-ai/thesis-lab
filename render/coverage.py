"""Find the bare arcs in a round room.

A hero render is one camera, and a room composed for one camera has its
furniture in one arc and nothing behind you. In a drum you can turn the whole
way round, so "is it furnished" is not a matter of taste: it is whether every
sector of the circle has something in it.

The rule here: cut the drum into 24 sectors of fifteen degrees, ignore the
shell itself, and require each sector to hold something standing in the outer
half of the room - a bench, a seat, a cabinet, a readout. The middle of the
room is allowed to be empty; the edge of it is not, because the edge is what
fills your view when you turn.
"""
import importlib
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402

import kit  # noqa: E402
import lib  # noqa: E402
import style as ST  # noqa: E402

# The shell, the view and the light. None of it counts as furniture: a drum
# with nothing but its own wall in a sector is exactly the thing being looked
# for, and letting the wall count would hide every gap.
SHELL = (
    'floor', 'ceil', 'wall', 'drum', 'base', 'parapet', 'skirt', 'glz', 'mull',
    'head', 'cill', 'fin', 'cove', 'slot', 'halo', 'oculus', 'dl', 'lightring',
    'tower', 'ground', 'Icosphere', 'Sphere', 'Cone', 'onyx', 'flute', 'corr',
    'part-', 'coldline', 'wash', 'thread', 'droplet', 'pend', 'rod', 'solid',
    'corridor', 'sky', 'fin-wash', 'ceil-deck', 'slot-recess', 'halo-recess',
)

SECTORS = 24
WINGS = ('pavilion', 'materials', 'qbd', 'uv', 'preform', 'doe', 'stability', 'analysis')


def is_shell(name):
    n = name.lower()
    return any(n.startswith(s.lower()) for s in SHELL)


def centroid(ob):
    # lib.box bakes its position into the mesh and leaves the object at the
    # origin, so ob.location is useless here. The bounding box is not.
    pts = [ob.matrix_world @ Vector(c) for c in ob.bound_box]
    return sum(pts, Vector((0, 0, 0))) / len(pts)


def report(wing, style_name, quiet=True):
    mod = importlib.import_module(f'wings.{wing}')
    lib.reset()
    lib.cycles(samples=1, res=(4, 4))
    ST.world(style_name)
    p = ST.palette(style_name, kit.palette())
    h = ST.envelope(style_name, p, mod.R)
    ST.hero(style_name, p, mod.R, h)
    ST.fill(style_name, p, mod.R, h)
    mod.furnish(p, mod.R, h, style_name)
    bpy.context.view_layer.update()   # required before matrix_world is real

    hits = [0] * SECTORS
    for ob in bpy.context.scene.objects:
        if ob.type != 'MESH' or is_shell(ob.name):
            continue
        c = centroid(ob)
        rad = math.hypot(c.x, c.y)
        if rad < mod.R * 0.45 or rad > mod.R * 1.15:
            continue          # the middle may be empty; outside is scenery
        if c.z > 2.6:
            continue          # hung from the ceiling is not furniture
        a = math.atan2(c.y, c.x) % math.tau
        hits[int(a / math.tau * SECTORS) % SECTORS] += 1

    gaps = [i for i, n in enumerate(hits) if n == 0]
    runs, cur = [], []
    for i in list(range(SECTORS)) * 2:
        if i in gaps and (not cur or (i - cur[-1]) % SECTORS == 1):
            cur.append(i)
        elif cur:
            runs.append(len(cur))
            cur = []
        if len(runs) and sum(runs) > SECTORS:
            break
    worst = max(runs) if runs else 0
    deg = worst * (360 // SECTORS)
    mark = 'ok  ' if deg <= 45 else 'BARE'
    print(f'  {mark} {wing:11s} {len(gaps):2d}/{SECTORS} sectors empty, '
          f'worst run {deg:3d} deg', flush=True)
    if not quiet and gaps:
        print('       empty at: ' + ', '.join(f'{g * (360 // SECTORS)}' for g in gaps), flush=True)
    return deg


def main():
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    only = a[a.index('--wing') + 1] if '--wing' in a else None
    wings = (only,) if only else WINGS
    verbose = '--verbose' in a
    worst = 0
    print(f'Furniture around the drum, {360 // SECTORS} degree sectors:', flush=True)
    for w in wings:
        worst = max(worst, report(w, 'lumen', quiet=not verbose))
    print(f'\nworst bare arc anywhere: {worst} deg (want 45 or less)', flush=True)


main()
