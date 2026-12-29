#!/bin/bash
# Move a finished room into the app: scripts/room-in.sh <scratch-dir> <stem>
#
# The renderer writes six faces called f r b l u d into a folder of its own.
# The app wants them flat, named for the room, under public/wings, because
# that is what src/lab/rooms.ts asks for and what the service worker's
# runtime cache matches on.
set -eu
src=$1
stem=$2
out=public/wings
mkdir -p "$out"
for face in f r b l u d; do
  [ -f "$src/$face.webp" ] || { echo "missing $src/$face.webp"; exit 1; }
  cp "$src/$face.webp" "$out/$stem-$face.webp"
done
python3 - "$out" "$stem" <<'PY'
import sys
from PIL import Image
import numpy as np
out, stem = sys.argv[1], sys.argv[2]
total = 0
for face in 'frblud':
    p = f'{out}/{stem}-{face}.webp'
    im = Image.open(p)
    a = np.asarray(im.convert('L'), dtype=float)
    import os
    n = os.path.getsize(p)
    total += n
    print(f'  {face}  {im.width}x{im.height}  mean {a.mean():5.1f}  '
          f'clipped {(a > 253).mean() * 100:4.2f}%  {n:,} B')
print(f'  {stem}: {total:,} bytes')
PY
