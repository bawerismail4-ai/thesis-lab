"""Render the entrance hall as a 360-degree standing point: six faces.

The hall is the sign-in screen, so it is the one room that is looked at
every single time the app is opened. It is built ONCE and then shot six
times from the same eye - raising it again per face would be six times the
work for an identical room, and any drift between builds would show as a
seam where two faces meet.

Tonemapping is left to the end on purpose: lib.tonemap sets the scene's
image settings to WebP, and the renders in between want to come out as
linear EXR for the denoiser.

Nothing here takes an image path. There is nobody in this hall and no way
to put anybody in it; see rooms/entrance.py.
"""
import argparse
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bpy  # noqa: E402

import lib  # noqa: E402
from rooms import entrance  # noqa: E402

FACES = ('f', 'r', 'b', 'l', 'u', 'd')
DENOISE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tools', 'denoise.py')

a = argparse.ArgumentParser()
a.add_argument('--out', required=True)
a.add_argument('--scratch', required=True)
a.add_argument('--stem', default='hall')
a.add_argument('--px', type=int, default=1536)
a.add_argument('--samples', type=int, default=110)
a.add_argument('--quality', type=int, default=86)
a.add_argument('--faces', default=''.join(FACES))
# Mid-hall, eye height. At the near wall there would be thirty-four metres
# in front and a wall against your back, which is a poor place to stand in
# a room you can turn round in.
a.add_argument('--eye', default='0,-2.0,1.70')
args = a.parse_args(sys.argv[sys.argv.index('--') + 1:])

os.makedirs(args.out, exist_ok=True)
os.makedirs(args.scratch, exist_ok=True)
eye = tuple(float(v) for v in args.eye.split(','))

import time  # noqa: E402

t0 = time.time()
lib.reset()
exposure = entrance.core()
lib.cycles(samples=args.samples, res=(args.px, args.px), threshold=0.03, bounces=8)
print('built in %.1f s, %d objects, exposure %.2f'
      % (time.time() - t0, len(bpy.data.objects), exposure), flush=True)

clean = {}
for face in args.faces:
    t = time.time()
    stem = '%s-%s' % (args.stem, face)
    lib.exr_passes(args.scratch, stem)
    lib.cube_face(eye, face, args.px)
    bpy.context.scene.render.filepath = os.path.join(args.scratch, stem + '-raw')
    bpy.ops.render.render(write_still=True)
    # The file-output node appends a frame number; the denoiser wants plain names.
    for part in ('colour', 'albedo', 'normal'):
        p = os.path.join(args.scratch, '%s-%s0001.exr' % (stem, part))
        q = os.path.join(args.scratch, '%s-%s.exr' % (stem, part))
        if os.path.exists(p):
            os.replace(p, q)
    clean[face] = os.path.join(args.scratch, stem + '-clean.exr')
    subprocess.run(['python3', DENOISE, os.path.join(args.scratch, stem), clean[face]], check=True)
    print('  %s: %.1f min' % (face, (time.time() - t) / 60.0), flush=True)

for face, exr in clean.items():
    out = os.path.join(args.out, '%s-%s.webp' % (args.stem, face))
    lib.tonemap(exr, out, args.quality, exposure=exposure)
    print('  wrote %s' % out, flush=True)
print('ALL DONE in %.1f min' % ((time.time() - t0) / 60.0), flush=True)
