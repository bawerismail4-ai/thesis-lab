"""Render one room: six faces, denoised, ready for the app.

Takes a room module that offers W, D, EYES and build(p), stands at one of its
eye points and shoots the cube. Every room goes through this, so a change to
the recipe reaches all of them at once.
"""
import importlib
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bpy  # noqa: E402

import kit  # noqa: E402
import lib  # noqa: E402

FACES = ('f', 'r', 'b', 'l', 'u', 'd')
HERE = os.path.dirname(os.path.abspath(__file__))
DENOISE = os.path.join(HERE, 'tools', 'denoise.py')


def arg(flag, default=None):
    a = sys.argv[sys.argv.index('--') + 1:]
    return a[a.index(flag) + 1] if flag in a else default


def main():
    name = arg('--room')
    spot = arg('--spot', 'a')
    px = int(arg('--px', '1280'))
    samples = int(arg('--samples', '32'))
    out = arg('--out', '/tmp')
    faces = arg('--faces', ''.join(FACES))
    scratch = arg('--scratch', '/tmp/shoot')
    os.makedirs(out, exist_ok=True)
    os.makedirs(scratch, exist_ok=True)

    mod = importlib.import_module(f'rooms.{name}')
    for face in faces:
        lib.reset()
        lib.cycles(samples=samples, res=(px, px), threshold=0.05, bounces=6)
        lib.night(0.05)
        p = kit.palette()
        mod.build(p)
        stem = f'{name}{spot}-{face}'
        lib.exr_passes(scratch, stem)
        lib.cube_face(mod.EYES[spot], face, px)
        bpy.context.scene.render.filepath = os.path.join(scratch, f'{stem}-raw')
        bpy.ops.render.render(write_still=True)
        # File Output appends the frame number; give the denoiser clean names.
        for part in ('colour', 'albedo', 'normal'):
            a = os.path.join(scratch, f'{stem}-{part}0001.exr')
            b = os.path.join(scratch, f'{stem}-{part}.exr')
            if os.path.exists(a):
                os.replace(a, b)
        clean = os.path.join(scratch, f'{stem}-clean.exr')
        subprocess.run([sys.executable.replace('blender', 'python3')
                        if False else 'python3', DENOISE,
                        os.path.join(scratch, stem), clean], check=True)
        lib.reset()
        lib.tonemap(clean, os.path.join(out, f'{stem}.webp'), 80)
        print(f'  {stem} done', flush=True)


main()
