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
import styles  # noqa: E402

# Only the combinations that can actually be built: a wing's chosen
# language, or the five it is being offered. Checking all eight wings
# against all fourteen languages was 112 dense builds and ran past its
# timeout, and most of those pairs will never exist - no two wings are
# allowed to share a language, so the full matrix is mostly fiction.
WINGS = styles.WINGS

bad = 0
pairs = [(w, n) for w in WINGS for n in styles.for_wing(w)]
clash = styles.clashes()
if clash:
    bad += len(clash)
    for name, wings in sorted(clash.items()):
        print(f'  CLASH {name}: offered to {", ".join(wings)}', flush=True)
short = styles.short()
if short:
    for wing, n in sorted(short.items()):
        print(f'  short {wing:12s} has {n} candidates, wants 5', flush=True)

for wing, name in pairs:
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
print(f'\n{len(pairs)} builds, {bad} failed', flush=True)
