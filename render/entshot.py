"""Render one entrance-hall option.

--me and --sup take image paths. They are optional on purpose: with no
paths the doors carry empty lit frames, which is what the public
repository ever renders. The preview images handed to the person are made
WITH paths and are never committed.
"""
import argparse
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bpy

import lib
from rooms import entrance

DENOISE = os.path.join(os.path.dirname(os.path.abspath(__file__)),
                       'tools', 'denoise.py')

a = argparse.ArgumentParser()
for f in ('--option', '--out', '--scratch'):
    a.add_argument(f, required=True)
a.add_argument('--me'); a.add_argument('--sup')
a.add_argument('--samples', type=int, default=30)
a.add_argument('--w', type=int, default=1280); a.add_argument('--h', type=int, default=720)
args = a.parse_args(sys.argv[sys.argv.index('--') + 1:])

os.makedirs(args.scratch, exist_ok=True)
os.makedirs(os.path.dirname(args.out), exist_ok=True)

lib.reset()
lib.cycles(samples=args.samples, res=(args.w, args.h), threshold=0.03, bounces=8)
exposure = entrance.OPTIONS[args.option](me=args.me, sup=args.sup)

# exr_passes only wires the compositor up; the render still has to be run,
# and the file-output node appends a frame number that has to come back off.
lib.exr_passes(args.scratch, args.option)
bpy.context.scene.render.filepath = os.path.join(args.scratch, args.option + '-raw')
bpy.ops.render.render(write_still=True)
for part in ('colour', 'albedo', 'normal'):
    a = os.path.join(args.scratch, '%s-%s0001.exr' % (args.option, part))
    b = os.path.join(args.scratch, '%s-%s.exr' % (args.option, part))
    if os.path.exists(a):
        os.replace(a, b)

clean = os.path.join(args.scratch, args.option + '-clean.exr')
subprocess.run(['python3', DENOISE, os.path.join(args.scratch, args.option), clean],
               check=True)
lib.reset()
lib.tonemap(clean, args.out, 88, exposure=exposure)
print('wrote', args.out, 'exposure', exposure, flush=True)
