"""Build every wing in every style without rendering any of it.

A render is six minutes; a build is under a second. Any mistake in a kit
call, a missing palette key or a bad signature shows up here, and finding
thirty-two of them one render at a time is three hours of waiting.
"""
import importlib
import os
import sys
import traceback

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bpy  # noqa: E402

import kit  # noqa: E402
import lib  # noqa: E402
import style as ST  # noqa: E402

WINGS = ('pavilion', 'materials', 'qbd', 'uv', 'preform', 'doe', 'stability', 'analysis')

bad = 0
for wing in WINGS:
    for name in ST.NAMES:
        try:
            mod = importlib.import_module(f'wings.{wing}')
            lib.reset()
            lib.cycles(samples=1, res=(4, 4))
            ST.world(name)
            p = ST.palette(name, kit.palette())
            h = ST.envelope(name, p, mod.R)
            ST.hero(name, p, mod.R, h)
            ST.fill(name, p, mod.R, h)
            mod.furnish(p, mod.R, h, name)
            lib.camera(mod.CAM['loc'], mod.CAM['look'], lens=mod.CAM.get('lens', 24.0))
            n = len(bpy.context.scene.objects)
            print(f'  ok   {wing:12s} {name:12s} {n:5d} objects', flush=True)
        except Exception as e:
            bad += 1
            print(f'  FAIL {wing:12s} {name:12s} {type(e).__name__}: {e}', flush=True)
            traceback.print_exc()
print(f'\n{len(WINGS) * len(ST.NAMES)} builds, {bad} failed', flush=True)
