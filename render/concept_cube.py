"""Shoot a wing, in a style, as the six faces the app actually uses.

concept.py makes ONE picture, for choosing a style. This makes the six that
let you stand in the room and look anywhere - which is what the app does,
and the only honest way to answer "can I turn round in there".
"""
import importlib
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bpy  # noqa: E402

import kit  # noqa: E402
import lib  # noqa: E402
import style as ST  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
DENOISE = os.path.join(HERE, 'tools', 'denoise.py')
FACES = ('f', 'r', 'b', 'l', 'u', 'd')


def arg(flag, default=None):
    a = sys.argv[sys.argv.index('--') + 1:]
    return a[a.index(flag) + 1] if flag in a else default


def main():
    wing = arg('--wing')
    name = arg('--style')
    out = arg('--out')
    scratch = arg('--scratch', '/tmp/cube')
    samples = int(arg('--samples', '70'))
    px = int(arg('--px', '800'))
    faces = arg('--faces', ''.join(FACES))
    spot = arg('--spot', None)
    os.makedirs(scratch, exist_ok=True)
    os.makedirs(out, exist_ok=True)

    mod = importlib.import_module(f'wings.{wing}')
    eye = mod.EYES[spot] if spot and hasattr(mod, 'EYES') else tuple(mod.CAM['loc'][:2]) + (1.62,)

    for face in faces:
        lib.reset()
        lib.cycles(samples=samples, res=(px, px), threshold=0.03, bounces=8)
        ST.world(name)
        p = ST.palette(name, kit.palette())
        h = ST.envelope(name, p, mod.R)
        ST.hero(name, p, mod.R, h)
        ST.fill(name, p, mod.R, h)
        mod.furnish(p, mod.R, h, name)
        stem = f'{wing}-{name}-{face}'
        lib.exr_passes(scratch, stem)
        lib.cube_face(eye, face, px)
        bpy.context.scene.render.filepath = os.path.join(scratch, f'{stem}-raw')
        bpy.ops.render.render(write_still=True)
        for part in ('colour', 'albedo', 'normal'):
            a = os.path.join(scratch, f'{stem}-{part}0001.exr')
            b = os.path.join(scratch, f'{stem}-{part}.exr')
            if os.path.exists(a):
                os.replace(a, b)
        clean = os.path.join(scratch, f'{stem}-clean.exr')
        subprocess.run(['python3', DENOISE, os.path.join(scratch, stem), clean], check=True)
        lib.reset()
        lib.tonemap(clean, os.path.join(out, f'{face}.webp'), 86, exposure=ST.EXPOSURE[name])
        print(f'  face {face} done', flush=True)


main()
