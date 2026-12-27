# The campus renderer

The 3D lab in the app is not a game engine. Every room is **six pictures**:
front, back, left, right, up and down, taken from one standing point. The app
stitches them into a cube you can look around inside. This folder is what
makes those six pictures.

Nothing here ships to your phone. The pictures do; the Python does not.

## Why six, and not one

A single picture is a *choice of angle*. You can compose one to look superb
and have the room be empty everywhere else — and you would never know, because
the camera never turns. In the app the camera does turn, all the way round,
so the room has to hold up in every direction.

This bit us twice already, and both are worth knowing about:

1. **Looking up showed the floor.** A Blender camera points along its own
   *minus* Z, so a camera left at rotation zero is aimed at the ground. The
   `up` face had exactly that, and the `down` face had the half-turn that
   points upward. Every room came out with its ceiling and floor swapped.
   Nobody noticed for a year because a flat grey ceiling and a flat grey floor
   look much the same in a thumbnail. Put a glass dome full of stars over a
   room and it is obvious in one second.

2. **A third of each room was bare.** The layouts were composed against one
   hero camera, so all the furniture ended up in one arc. From the dais in the
   pavilion you turned left and saw nothing but glass and floor for 105
   degrees.

## The commands

Build every wing in every style, no rendering, about a second each. Run this
after any change to a layout:

```bash
blender -b -noaudio -P check.py
```

Measure how much of each room is empty. Cuts the drum into 24 sectors of
fifteen degrees and insists that every sector has something standing in the
outer half of the room. The middle may be empty; the edge may not, because
the edge is what fills your view when you turn:

```bash
blender -b -noaudio -P coverage.py -- --verbose
```

One wide picture of one wing in one style, for choosing how a wing should
look. About six minutes at full size:

```bash
blender -b -noaudio -P concept.py -- --wing pavilion --style observatory --out /tmp/x.webp
```

The six faces the app actually uses, from one standing point:

```bash
blender -b -noaudio -P concept_cube.py -- --wing pavilion --style observatory --spot b --out /tmp/cube
```

## The pieces

| file | what it holds |
| --- | --- |
| `lib.py` | Blender basics: boxes, cylinders, spheres, lights, cameras, denoising |
| `kit.py` | laboratory instruments and the base colour palette |
| `style.py` | the circular shell, shared materials, and the four original looks |
| `styles/*.py` | one module per architectural language added after those four |
| `benchkit.py` | curved laboratory furniture: benches, chambers, fume bays |
| `furnish.py` | everything that is not an instrument: seating, shelves, doors, lockers |
| `wings/*.py` | one layout per wing, each giving `R`, `CAM`, `EYES` and `furnish()` |

Every room is a **drum**, because the building outside is laid out on the
shape of the sumatriptan succinate molecule and the wings are its atoms. All
placement is in polar coordinates: an angle round the circle and an inset
from the wall.

## Adding a language

No two wings may look alike, so there are many more languages than wings.
`styles/__init__.py` lists them, records which wing has been given which in
`CHOSEN`, and `clashes()` returns any language handed to two wings — it must
always come back empty.

A new language is one file under `styles/`. It declares `HEIGHT`, `TITLE`,
`EXPOSURE`, `AMBIENT` and four functions — `palette`, `envelope`, `hero`,
`fill` — and calls `style.py` for the shared parts rather than reinventing
them. `style.py` asks the registry before falling through to its own four.

`HEIGHT`, `TITLE` and `EXPOSURE` fetch a missing language from its module on
first ask. A language module imports `style`, so `style` cannot import the
modules at the top; filling on demand is what breaks that loop.

## The trap that keeps costing objects

`lib.box` bakes its centre *and* its rotation into the mesh and leaves the
object sitting at the world origin. `lib.ring` and `style.light_ring` bake
their height the same way. Setting `rotation_euler` on what comes back
therefore pivots the thing about the middle of the **room**, not about
itself.

It has caught four things so far: the molecule's bonds (sticks thrown flat
across the floor), two chart lines inside `furnish.data_panel`, and
Meridian's armillary (two-metre brass hoops swinging down through the
island and out over the floor).

Build it at the origin, rotate it there, then set `location`. That is all
`furnish.rod` does, and it is the right pattern for anything at an angle in
space or tilted off its own axis.

## A thing eyes cannot do

Brightness. I twice compared two renders by eye, concluded a change had
done nothing, and was wrong both times. Measure it:

```bash
python3 -c "from PIL import Image; import numpy as np; print(np.asarray(Image.open('x.webp').convert('L'),dtype=float).mean())"
```

Exposure is also free to change after the fact — the EXR is linear, so
re-tonemapping an existing frame at a new value takes about a second and
needs no re-render at all.
