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

## Scale the molecule before you place it

`_molecule(scale=s)` is in bond lengths, not metres. The salt spans roughly
7 x 8.5 bond lengths, so the real size is `7s by 8.5s metres`:

| scale | size            | fits                          |
|-------|-----------------|-------------------------------|
| 0.20  | 1.4 x 1.7 m     | a vitrine, a bench piece      |
| 0.26  | 1.8 x 2.2 m     | hanging in a 4 m room         |
| 0.50  | 3.5 x 4.25 m    | a lobby, seen from 8 m back   |

Both failures in the first sign-in batch were this. Specimen put a five by
six metre molecule inside a two metre case, so the camera got a grey wedge
and nothing else; Crown asked for 3.2 x 3.9 m at `z = h + 1.05`, which is
above the ceiling, and caught one sliver of it through the slab. Neither
looked like a scale error from the code - both read as plausible numbers.

Work out the metres, then check the thing fits in the space AND in the
frame, before spending two minutes rendering it.

## A drum has no doorway

`furnish.portal` is a lit recess, not an opening, because the envelope is a
continuous arc of wall. So no camera outside the building can see into it.
The first Approach scene stood in a forecourt looking at the drum and came
back as one flat curve of unlit wall - mean luminance 26, no detail at all.
To shoot an arrival, stand just inside the threshold and look in.

## The outside campus: five traps in one afternoon

The exterior used to be a live three.js scene while every interior was a
pre-rendered Cycles cube map, and side by side the exterior lost. It is now
`rooms/campus.py`, rendered by `campusall.py` into three stills that the app
shows with clickable pins over them. Five things went wrong on the way, all
of them worth remembering.

**lib.ring takes no centre.** `ring(name, n, r_in, r_out, z0, z1, ...)`
always builds on the world origin. Every tower was given a parapet with it,
so twenty-eight parapets stacked at the middle of the campus, at their
various heights, and rendered as a cage of rings standing where the indole
ring has no atom at all. Anything off-centre has to be built from boxes, as
the mullions already were.

**_turf's noise scale is features per object, not metres.** It is driven
from Generated coordinates, which run 0..1 across each object's own bounding
box. A scale of 0.025 on a 1600 m lawn has a period of sixty-four
kilometres: perfectly flat, and the grass photographed like felt. The same
number on a two-metre shrub is fine. A lawn needs a scale three orders
larger than a leaf for the same real-world grain.

**Coplanar faces are a coin toss.** The ground box's top face sat exactly at
z = 0, and so did the underside of every path, apron and kerb laid on it.
The result was black squares scattered along the walks wherever two surfaces
shared a plane. Dropping the lawn six centimetres fixed all of them at once.

**A sun at 2.2 degrees is pathological.** The path through a Nishita sky at
that elevation is enormous and samples terribly: a dusk preview ran past
seventeen minutes at eighteen samples, where day took ten. Eight degrees is
still a low warm sun and renders in normal time.

**The emission rule, for the sixth time, and in a new disguise.** The
ground-floor glazing is a 4.5 m band round a 15 m drum - about 210 square
metres per tower. At strength 0.22 the warm light spilling onto green grass
came back as a radioactive yellow-green halo round every building. Area up,
strength down. It is never the colour that is wrong first; it is the area.

### Build once, light three times

Raising the campus is about 4,600 objects created from Python and takes
fifteen minutes. A 1920x1080 frame takes three to six. Rendering day, dusk
and night separately would therefore spend forty-five minutes building the
same thing three times.

So `build()` raises it, `relight(mode)` swaps the world and switches the
windows, and `campusall.py --blend` saves the built campus so later passes
reopen it in seconds. The windows are one material that is dark glass with
an emission strength of zero by day - which is what glass is - rather than
two materials swapped over. The three pictures also line up pixel for pixel,
so Day/Dusk/Night in the app does not jump.

### The water is derived, not chosen

The channel the succinate sits across was 42 m wide because 42 looked right,
and its centre line came from the centres of the nearest towers. But a tower
is 14 m across and stands on an apron, and there were only 21 m of clear
ground between the two banks: M2, M3 and P2 all stood in the water. It is
now measured from the apron edge nearest the gap on each bank, with a metre
of bank left over, and every tower is asserted clear of it at build time. A
layout change can narrow the canal; it can no longer flood a building.

### The pins cannot drift

`campusall.py --pins-ts` projects every tower through the finished camera
and writes `src/lab/campusPins.ts` at the moment it writes the pictures, so
the app's touch targets and the render come out of one calculation.
`tests/campusPins.test.ts` then checks every pin opens a room, every room
has a pin, and no two pins overlap.

One trap there too: `world_to_camera_view` reads `cam.matrix_world`, and
Blender does not recompute that after `.location` and `.rotation_euler` are
assigned until the depsgraph runs. Without `view_layer.update()` first, the
camera still reads as an identity matrix at the origin and every building
projects off-frame - which is exactly what the first run reported: 0 of 28.

## The entrance hall, and a cube that is inside out

`entcube.py` shoots `rooms/entrance.core()` as six faces from one standing
point. The hall is 222 objects and builds in **0.8 s**, so the cost is all
render: **8-9 min a face** at 1536 px and 110 samples, about **50 min** for
the room. The scene is built once and shot six times — raising it per face
would be six times the work for an identical room, and any drift between
builds shows as a seam where two faces meet.

Tonemapping is left to the end on purpose. `lib.tonemap` sets the scene's
image settings to WebP, and the renders in between want linear EXR for the
denoiser.

The faces come out in Blender's directions: `f` is +Y, `r` is +X, `u` is +Z.
Laying them out in CSS as the inside of a cube is where the time goes, and
the failure is quiet:

* `translateZ` **does not take a percentage**. It silently kills the whole
  transform, and six pictures sit flat on top of each other.
* A face at `rotateY(90deg) translateZ(-half)` ends up on the **left**, not
  the right: CSS looks down −Z, so the sign is the other way round from what
  reads naturally. Blender's `r` needs `rotateY(-90deg)`, `l` needs `+90`.
* The same trap flips `u` and `d`: CSS +Y is **down** the screen, so the top
  face is at −Y and wants `rotateX(-90deg)`.

Both faults look completely normal in a screenshot of a dark room, which is
why `scripts/hall-test.mjs` walks all six directions and reads the angle back
off the cube's own matrix rather than trusting a picture.

Lens: the cube is sized to the longer edge and the eye sits `0.9 ×` that
away, about **58°** across. At `0.5` the view is exactly one face wide — 90°
— and the room looks bent at the edges like a phone's ultra-wide.

## Nobody is in any of this

There are no people in the laboratory, and nothing in `render/` can put one
there. `lib.person` and `lib.figure` are deleted, the thirteen figures in
`rooms/atrium.py` are gone, and so are the two portrait frames that used to
hang above the hall's doors along with the loader that textured them from a
photograph. Above each door now is the work done beyond it, cut into a lit
plate — `RESEARCHER`, `SUPERVISOR` — set as a Blender FONT object, which is
a curve lying in the xy plane reading along +x and facing +z, so a quarter
turn about x stands it up to face a camera looking down +y.

Roles, not names: this repository is public, and a real person's name baked
into a committed render is the same permanent public address that a face is.

`tests/hall.test.ts` enforces all of it — no person helpers, no module that
calls one, and exactly one `bpy.data.images.load` in the whole stack, the one
inside `tonemap` that reads back its own EXR.

## The hole in the view, and why every room is checked for it

Six flat pictures are stood up as the six walls of a box with the viewer in
the middle. At most angles the browser draws all six. At a few it quietly
drops the wall that is only caught at its edge, and the page behind shows
through as a band down the side of the screen.

Measured in Chromium at 1100 x 760, looking at the supervision room:

| view angle | what happens |
|---|---|
| -8 to +50, 100, 130, 170, 200, 250 | whole screen is the room |
| -12 | 64 px band down the left |
| -20 | 150 px band |
| -45 | the left half of the screen is empty |
| 280 | 129 px band down the right |

It is not the pictures: every face is 1536 px and none has a dark edge.
Hiding each wall in turn at -12 shows that only the front wall is being
drawn at all. Nothing in CSS fixed it - not `backface-visibility`, not
`will-change`, not promoting the faces to their own layers. Making the
faces 6 % larger halved the band, which is the giveaway: the wall is there,
the browser is not drawing it.

Two things follow.

1. **Every room is checked.** `npm run test:rooms` counts how much of the
   arrival screen is the page's own background colour. A rendered picture
   of a lit room almost never repeats one exact colour: a good arrival
   measures about 1 %, the fault 6 % to 48 %. The check fails above 2.5 %.
   If a new room fails it, move `yaw0` in `src/lab/rooms.ts` - no re-render
   is needed, because the pictures are fine.

2. **The cure for good is overlap in the pictures themselves.** Render each
   face with a 94 degree camera instead of 90, and give `.hall-face` a
   matching `scale(1.072)`. Each wall then carries two spare degrees on
   every side, so the browser never has to draw a wall it can barely see,
   and no picture is stretched to do it. That costs nothing extra at render
   time and should be done for the eight rooms still to come.

## Proving a standing point before spending an hour on it

A room at 1536 pixels and 110 samples is a little over an hour of processor.
Finding out afterwards that the eye was a metre from a cupboard is an expensive
way to learn it. So every new standing point is now rendered once at **560
pixels, 40 samples, front face only** &mdash; two to four minutes &mdash; and looked at
before the real render is started.

That one face is enough to settle two things:

- **Is there a room there at all?** A standing point inside a bench or against
  a wall comes out black or filled by one grey slab, and no amount of turning
  afterwards fixes it.
- **Is it bright enough?** The front face's mean brightness is within a few
  points of what the finished room measures, because the tonemap exposure is
  the same.

It settles nothing about the arrival angle, because the front face is the room's
own +Y, not the angle the app arrives at. `yaw0` is chosen afterwards, in the
browser, against `scripts/room-test.mjs`.

Two exposures were raised because of this check, before any full render:

| Style | was | now | why |
|---|---|---|---|
| `meridian` | 0.30 | 0.65 | Materials measured 56; the bench front read as a flat dark band |
| `tessera` | 0.52 | 0.95 | DoE measured 47; the batching island top read as a black slab |

Both had 0.00% clipped pixels before the change, so there was headroom. (If a
surface is already clipping, exposure cannot save it &mdash; the light has to come
down instead.)

One standing point was moved: Materials was at radius 4.09 from the drum
centre, which put the eye about 1.7 m from the bench face and filled the bottom
half of the screen with worktop. At radius 2.97 the bench, the stools and the
sweep of the wall are all in the frame.
