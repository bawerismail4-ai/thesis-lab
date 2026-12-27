"""Render one wing in one style, as a single wide hero image.

Not the cube faces the app uses - this is the picture you look at to decide
whether a style is worth building. Same geometry, one camera, wide lens.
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


def arg(flag, default=None):
    a = sys.argv[sys.argv.index('--') + 1:]
    return a[a.index(flag) + 1] if flag in a else default


def main():
    wing = arg('--wing')
    name = arg('--style')
    out = arg('--out')
    scratch = arg('--scratch', '/tmp/concept')
    samples = int(arg('--samples', '160'))
    wpx = int(arg('--w', '1600'))
    hpx = int(arg('--h', '900'))
    os.makedirs(scratch, exist_ok=True)
    os.makedirs(os.path.dirname(out), exist_ok=True)

    mod = importlib.import_module(f'wings.{wing}')
    lib.reset()
    lib.cycles(samples=samples, res=(wpx, hpx), threshold=0.02, bounces=8)
    ST.world(name)
    p = ST.palette(name, kit.palette())
    h = ST.envelope(name, p, mod.R)
    ST.hero(name, p, mod.R, h)
    ST.fill(name, p, mod.R, h)
    mod.furnish(p, mod.R, h, name)

    lib.camera(mod.CAM['loc'], mod.CAM['look'], lens=mod.CAM.get('lens', 22.0))
    stem = f'{wing}-{name}'
    lib.exr_passes(scratch, stem)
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
    lib.tonemap(clean, out, 88, exposure=ST.EXPOSURE[name])
    print(f'{stem} -> {out}', flush=True)


main()
