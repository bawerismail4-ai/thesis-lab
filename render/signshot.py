"""Render one sign-in option, portrait, denoised.

Same pipeline as concept.py. The exposure comes from the language the
scene is built in, which each option returns - a sign-in picture built in
Onyx has to be tonemapped like Onyx or it comes out as flat pale yellow.
"""
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bpy  # noqa: E402

import lib  # noqa: E402
import style as ST  # noqa: E402
from rooms import signin  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
DENOISE = os.path.join(HERE, 'tools', 'denoise.py')


def arg(flag, default=None):
    a = sys.argv[sys.argv.index('--') + 1:]
    return a[a.index(flag) + 1] if flag in a else default


def main():
    which = arg('--option')
    out = arg('--out')
    scratch = arg('--scratch', '/tmp/signin')
    samples = int(arg('--samples', '40'))
    wpx, hpx = int(arg('--w', '720')), int(arg('--h', '1280'))
    os.makedirs(scratch, exist_ok=True)
    os.makedirs(os.path.dirname(out), exist_ok=True)

    lib.reset()
    lib.cycles(samples=samples, res=(wpx, hpx), threshold=0.03, bounces=8)
    style = signin.OPTIONS[which]()

    lib.exr_passes(scratch, which)
    bpy.context.scene.render.filepath = os.path.join(scratch, f'{which}-raw')
    bpy.ops.render.render(write_still=True)
    for part in ('colour', 'albedo', 'normal'):
        a = os.path.join(scratch, f'{which}-{part}0001.exr')
        b = os.path.join(scratch, f'{which}-{part}.exr')
        if os.path.exists(a):
            os.replace(a, b)
    clean = os.path.join(scratch, f'{which}-clean.exr')
    subprocess.run(['python3', DENOISE, os.path.join(scratch, which), clean],
                   check=True)
    lib.reset()
    lib.tonemap(clean, out, 86, exposure=ST.EXPOSURE[style])
    print(f'{which} ({style}) -> {out}', flush=True)


main()
