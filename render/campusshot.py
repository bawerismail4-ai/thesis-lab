"""Render one view of the campus, in one lighting mode.

Also writes the hotspots: where each tower lands in the finished picture,
in fractions of its width and height. The app draws its touch targets from
that file, so the picture stays clickable exactly as the live scene was,
and the renderer and the app cannot drift apart about which building is
which.
"""
import argparse
import json
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bpy
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

import lib
from rooms import campus as C

DEN = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tools', 'denoise.py')

a = argparse.ArgumentParser()
a.add_argument('--out', required=True)
a.add_argument('--scratch', required=True)
a.add_argument('--mode', default='night', choices=('day', 'dusk', 'night'))
a.add_argument('--view', default='aerial')
a.add_argument('--samples', type=int, default=36)
a.add_argument('--w', type=int, default=1400)
a.add_argument('--h', type=int, default=788)
a.add_argument('--hotspots', default='')
a.add_argument('--pins-ts', default='')
args = a.parse_args(sys.argv[sys.argv.index('--') + 1:])

os.makedirs(args.scratch, exist_ok=True)
os.makedirs(os.path.dirname(args.out), exist_ok=True)

lib.reset()
lib.cycles(samples=args.samples, res=(args.w, args.h), threshold=0.03, bounces=6)
exposure = C.campus(mode=args.mode, view=args.view)

if args.hotspots:
    # world_to_camera_view reads cam.matrix_world, and Blender does not
    # recompute that after you assign .location and .rotation_euler until
    # the depsgraph runs. Without this the camera still reads as an
    # identity matrix at the origin and every building projects off-frame -
    # which is exactly what the first run reported: 0 of 28 on frame.
    bpy.context.view_layer.update()
    scene = bpy.context.scene
    cam = scene.camera
    spots = {}
    for k, (x, y, _z, note, el) in C.tower_points().items():
        co = world_to_camera_view(scene, cam, Vector((x, y, 14.0)))
        spots[k] = {'x': round(co.x, 5), 'y': round(1.0 - co.y, 5),
                    'note': note, 'element': el,
                    'on': bool(0.0 <= co.x <= 1.0 and 0.0 <= co.y <= 1.0)}
    os.makedirs(os.path.dirname(args.hotspots), exist_ok=True)
    json.dump({'view': args.view, 'spots': spots}, open(args.hotspots, 'w'),
              indent=1, sort_keys=True)
    off = [k for k, v in spots.items() if not v['on']]
    print('hotspots: %d, off-frame: %s' % (len(spots), off or 'none'), flush=True)

    # The same positions as TypeScript, written at the moment the picture is
    # written, so the app's pins and the render can never drift apart.
    if args.pins_ts:
        rows = ''.join(
            "  { key: '%s', x: %.5f, y: %.5f },\n" % (k, v['x'], v['y'])
            for k, v in sorted(spots.items()) if v['on'])
        open(args.pins_ts, 'w').write(
            '// The campus buildings, where the renderer projected them into\n'
            '// public/campus/aerial-*.webp, as a fraction of the picture\n'
            '// (0,0 top left; 1,1 bottom right).\n'
            '//\n'
            '// WRITTEN BY render/campusshot.py --pins-ts. Do not edit by hand:\n'
            '// re-render the campus and it is rewritten. The keys are the atom\n'
            '// ids in render/molecule.json, which are also the keys of\n'
            '// core/campusRooms.ts, so a pin and a room are the same building.\n'
            '\n'
            'export interface CampusPin {\n'
            '  key: string;\n'
            '  /** Across the picture, 0 to 1. */\n'
            '  x: number;\n'
            '  /** Down the picture, 0 to 1. */\n'
            '  y: number;\n'
            '}\n'
            '\n'
            'export const CAMPUS_PINS: CampusPin[] = [\n%s];\n' % rows)
        print('wrote', args.pins_ts, flush=True)

stem = '%s-%s' % (args.view, args.mode)
lib.exr_passes(args.scratch, stem)
bpy.context.scene.render.filepath = os.path.join(args.scratch, stem + '-raw')
bpy.ops.render.render(write_still=True)
for part in ('colour', 'albedo', 'normal'):
    p0 = os.path.join(args.scratch, '%s-%s0001.exr' % (stem, part))
    p1 = os.path.join(args.scratch, '%s-%s.exr' % (stem, part))
    if os.path.exists(p0):
        os.replace(p0, p1)
clean = os.path.join(args.scratch, stem + '-clean.exr')
subprocess.run(['python3', DEN, os.path.join(args.scratch, stem), clean], check=True)
lib.reset()
lib.tonemap(clean, args.out, 90, exposure=exposure)
print('wrote', args.out, flush=True)
