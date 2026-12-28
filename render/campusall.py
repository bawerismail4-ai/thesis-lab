"""Render every time of day from ONE build of the campus.

Raising the campus is over five thousand Blender objects created from
Python and takes about eight minutes. Rendering a 1920x1080 frame takes
less. Building it once and relighting it three times is therefore not an
optimisation, it is the difference between a twenty-five minute job and an
hour one - and it also guarantees the three pictures line up pixel for
pixel, so switching Day/Dusk/Night in the app does not jump.
"""
import argparse
import json
import os
import subprocess
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bpy
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

import lib
from rooms import campus as C

DEN = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tools', 'denoise.py')

a = argparse.ArgumentParser()
a.add_argument('--out', required=True, help='folder for aerial-<mode>.webp')
a.add_argument('--scratch', required=True)
a.add_argument('--view', default='aerial')
a.add_argument('--samples', type=int, default=72)
a.add_argument('--w', type=int, default=1920)
a.add_argument('--h', type=int, default=1080)
a.add_argument('--quality', type=int, default=90)
a.add_argument('--pins-ts', default='')
a.add_argument('--modes', default='day,dusk,night')
a.add_argument('--blend', default='', help='save the built campus here, or reopen it')
args = a.parse_args(sys.argv[sys.argv.index('--') + 1:])

os.makedirs(args.scratch, exist_ok=True)
os.makedirs(args.out, exist_ok=True)

t0 = time.time()
if args.blend and os.path.exists(args.blend):
    bpy.ops.wm.open_mainfile(filepath=args.blend)
    C.adopt()
    print('opened %s in %.1f s, %d objects'
          % (args.blend, time.time() - t0, len(bpy.data.objects)), flush=True)
else:
    lib.reset()
    C.build(view=args.view)
    print('built in %.1f min, %d objects' % ((time.time() - t0) / 60,
                                             len(bpy.data.objects)), flush=True)
    if args.blend:
        # saved BEFORE any relight, so the file holds no sun and no sky dome
        # and every reopening starts from the same neutral campus
        bpy.ops.wm.save_mainfile(filepath=args.blend)
        print('saved', args.blend, flush=True)
lib.cycles(samples=args.samples, res=(args.w, args.h), threshold=0.03, bounces=6)

if args.pins_ts:
    # world_to_camera_view reads cam.matrix_world, and Blender does not
    # recompute that after .location and .rotation_euler are assigned until
    # the depsgraph runs. Without this every building projects off-frame.
    bpy.context.view_layer.update()
    scene = bpy.context.scene
    spots = {}
    for k, (x, y, _z, _n, _e) in C.tower_points().items():
        co = world_to_camera_view(scene, scene.camera, Vector((x, y, 14.0)))
        spots[k] = (round(co.x, 5), round(1.0 - co.y, 5),
                    0.0 <= co.x <= 1.0 and 0.0 <= co.y <= 1.0)
    on = {k: v for k, v in spots.items() if v[2]}
    print('pins on frame: %d of %d; off: %s' % (
        len(on), len(spots), sorted(set(spots) - set(on)) or 'none'), flush=True)
    rows = ''.join("  { key: '%s', x: %.5f, y: %.5f },\n" % (k, v[0], v[1])
                   for k, v in sorted(on.items()))
    open(args.pins_ts, 'w').write(
        '// The campus buildings, where the renderer projected them into\n'
        '// public/campus/aerial-*.webp, as a fraction of the picture\n'
        '// (0,0 top left; 1,1 bottom right).\n'
        '//\n'
        '// WRITTEN BY render/campusall.py --pins-ts. Do not edit by hand:\n'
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

for mode in args.modes.split(','):
    t = time.time()
    exposure = C.relight(mode)
    stem = '%s-%s' % (args.view, mode)
    lib.exr_passes(args.scratch, stem)
    bpy.context.scene.render.filepath = os.path.join(args.scratch, stem + '-raw')
    bpy.ops.render.render(write_still=True)
    for part in ('colour', 'albedo', 'normal'):
        p0 = os.path.join(args.scratch, '%s-%s0001.exr' % (stem, part))
        if os.path.exists(p0):
            os.replace(p0, os.path.join(args.scratch, '%s-%s.exr' % (stem, part)))
    clean = os.path.join(args.scratch, stem + '-clean.exr')
    subprocess.run(['python3', DEN, os.path.join(args.scratch, stem), clean], check=True)
    # tonemap resets the view settings, so the scene has to be relit for the
    # next mode; that is why relight() is at the top of the loop, not outside.
    out = os.path.join(args.out, stem + '.webp')
    lib.tonemap(clean, out, args.quality, exposure=exposure)
    print('%s: %.1f min -> %s' % (mode, (time.time() - t) / 60, out), flush=True)
print('ALL DONE in %.1f min' % ((time.time() - t0) / 60), flush=True)
